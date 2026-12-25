from __future__ import annotations

from dataclasses import dataclass

import pandas as pd
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..constants import DEFAULT_HISTORY_LIMIT, FEATURE_COLUMNS, FORMAT_DEFINITIONS
from ..db.models import PredictionRecord
from ..schemas import (
    PredictionHistoryItem,
    PredictionQueryParams,
    PredictionRequest,
    PredictionResponse,
    ProjectionResponse,
    Scenario,
    SimilarInningsResponse,
)
from .metadata import metadata_service
from .model_registry import model_registry
from .reference import get_reference


class PredictionValidationError(ValueError):
    pass


@dataclass(frozen=True)
class DerivedPredictionState:
    balls_bowled: int
    balls_left: int
    wickets_left: int
    crr: float


def derive_match_state(payload: PredictionRequest) -> DerivedPredictionState:
    config = FORMAT_DEFINITIONS[payload.format]
    total_balls = config["max_overs"] * 6
    balls_bowled = payload.overs_completed * 6 + payload.balls_this_over

    if payload.batting_team == payload.bowling_team:
        raise PredictionValidationError("Batting and bowling teams must be different.")
    if payload.last_five > payload.current_score:
        raise PredictionValidationError("Runs in last 5 overs cannot exceed current score.")
    if balls_bowled <= 0:
        raise PredictionValidationError("At least one ball must be bowled before predicting.")
    if balls_bowled >= total_balls:
        raise PredictionValidationError("Prediction is only available before the innings is complete.")
    if payload.wickets_out >= 10:
        raise PredictionValidationError("Prediction is only available while wickets remain.")

    balls_left = total_balls - balls_bowled
    wickets_left = 10 - payload.wickets_out
    crr = round(payload.current_score / (balls_bowled / 6), 4)

    return DerivedPredictionState(
        balls_bowled=balls_bowled,
        balls_left=balls_left,
        wickets_left=wickets_left,
        crr=crr,
    )


def validate_against_metadata(payload: PredictionRequest) -> None:
    format_detail = metadata_service.get_format_detail(payload.format, has_model=model_registry.has_model(payload.format))
    if payload.batting_team not in format_detail.teams:
        raise PredictionValidationError(f"'{payload.batting_team}' is not available for {payload.format}.")
    if payload.bowling_team not in format_detail.teams:
        raise PredictionValidationError(f"'{payload.bowling_team}' is not available for {payload.format}.")
    if payload.city not in format_detail.cities:
        raise PredictionValidationError(f"'{payload.city}' is not available for {payload.format}.")


def build_feature_frame(payload: PredictionRequest, derived: DerivedPredictionState) -> pd.DataFrame:
    values = {
        "batting_team": payload.batting_team,
        "bowling_team": payload.bowling_team,
        "city": payload.city,
        "current_score": payload.current_score,
        "balls_left": derived.balls_left,
        "wickets_left": derived.wickets_left,
        "crr": derived.crr,
        "last_five": payload.last_five,
    }
    return pd.DataFrame([{column: values[column] for column in FEATURE_COLUMNS}])


def predict_totals(states: list[PredictionRequest]) -> list[int]:
    """Projected totals for several states of the same format, in one model call."""
    model = model_registry.get_model(states[0].format)
    frame = pd.concat([build_feature_frame(state, derive_match_state(state)) for state in states], ignore_index=True)
    return [max(state.current_score, round(float(value))) for state, value in zip(states, model.predict(frame))]


def projection_range(payload: PredictionRequest, derived: DerivedPredictionState, predicted_total: int) -> tuple[int, int]:
    """The range 8 in 10 unseen innings finished in, at this stage of the innings."""
    _, low, high = get_reference(payload.format).error_at(derived.balls_bowled)
    return max(payload.current_score, round(predicted_total + low)), round(predicted_total + high)


def build_scenario_states(
    payload: PredictionRequest, derived: DerivedPredictionState
) -> list[tuple[str, int, int, PredictionRequest]]:
    overs = FORMAT_DEFINITIONS[payload.format]["scenario_overs"]
    if derived.balls_left <= overs * 6:
        return []
    steady = derived.crr * overs
    outcomes = [
        ("attack", round(steady * 1.4), 0),
        ("steady", round(steady), 0),
        ("one_wicket", round(steady * 0.85), 1),
        ("collapse", round(steady * 0.6), 3),
    ]
    balls = derived.balls_bowled + overs * 6
    states = []
    for code, runs, wickets in outcomes:
        if payload.wickets_out + wickets >= 10:
            continue
        if overs >= 5:
            last_five = round(runs * 5 / overs)
        else:
            last_five = round(payload.last_five * (5 - overs) / 5) + runs
        score = payload.current_score + runs
        state = payload.model_copy(
            update={
                "current_score": score,
                "overs_completed": balls // 6,
                "balls_this_over": balls % 6,
                "wickets_out": payload.wickets_out + wickets,
                "last_five": min(score, last_five),
            }
        )
        states.append((code, runs, wickets, state))
    return states


def project(payload: PredictionRequest) -> ProjectionResponse:
    """Everything the predictor screen shows for a match state. Nothing is saved."""
    validate_against_metadata(payload)
    derived = derive_match_state(payload)
    reference = get_reference(payload.format)
    scenario_states = build_scenario_states(payload, derived)
    predicted_total, *scenario_totals = predict_totals([payload, *(state for *_, state in scenario_states)])
    predicted_low, predicted_high = projection_range(payload, derived, predicted_total)
    similar = reference.similar_innings(derived.balls_bowled, payload.current_score, payload.wickets_out)
    return ProjectionResponse(
        predicted_total=predicted_total,
        predicted_low=predicted_low,
        predicted_high=predicted_high,
        typical_miss=round(reference.error_at(derived.balls_bowled)[0]),
        par_score=reference.par_at(derived.balls_bowled),
        derived=derived.__dict__,
        similar=SimilarInningsResponse(totals=similar.totals, score_window=similar.score_window),
        scenario_overs=FORMAT_DEFINITIONS[payload.format]["scenario_overs"],
        scenarios=[
            Scenario(
                code=code,
                runs=runs,
                wickets=wickets,
                score_after=state.current_score,
                wickets_after=state.wickets_out,
                predicted_total=total,
                change=total - predicted_total,
            )
            for (code, runs, wickets, state), total in zip(scenario_states, scenario_totals)
        ],
    )


def save_prediction(
    db: Session,
    session_id: str,
    payload: PredictionRequest,
    derived: DerivedPredictionState,
    predicted_total: int,
    predicted_low: int,
    predicted_high: int,
) -> PredictionRecord:
    record = PredictionRecord(
        session_id=session_id,
        format=payload.format,
        batting_team=payload.batting_team,
        bowling_team=payload.bowling_team,
        city=payload.city,
        current_score=payload.current_score,
        overs_completed=payload.overs_completed,
        balls_this_over=payload.balls_this_over,
        wickets_out=payload.wickets_out,
        last_five=payload.last_five,
        balls_bowled=derived.balls_bowled,
        balls_left=derived.balls_left,
        wickets_left=derived.wickets_left,
        crr=derived.crr,
        predicted_total=predicted_total,
        predicted_low=predicted_low,
        predicted_high=predicted_high,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def create_prediction(db: Session, session_id: str, payload: PredictionRequest) -> PredictionResponse:
    validate_against_metadata(payload)
    derived = derive_match_state(payload)
    predicted_total = predict_totals([payload])[0]
    predicted_low, predicted_high = projection_range(payload, derived, predicted_total)
    record = save_prediction(db, session_id, payload, derived, predicted_total, predicted_low, predicted_high)
    return PredictionResponse(
        prediction_id=record.id,
        format=record.format,
        predicted_total=record.predicted_total,
        predicted_low=record.predicted_low,
        predicted_high=record.predicted_high,
        derived=derived.__dict__,
        created_at=record.created_at,
    )


def list_predictions(db: Session, session_id: str, params: PredictionQueryParams) -> list[PredictionHistoryItem]:
    stmt = select(PredictionRecord).where(PredictionRecord.session_id == session_id)
    if params.format:
        stmt = stmt.where(PredictionRecord.format == params.format)
    stmt = stmt.order_by(PredictionRecord.created_at.desc(), PredictionRecord.id.desc()).limit(params.limit or DEFAULT_HISTORY_LIMIT)
    records = db.scalars(stmt).all()
    return [
        PredictionHistoryItem(
            prediction_id=record.id,
            format=record.format,
            batting_team=record.batting_team,
            bowling_team=record.bowling_team,
            city=record.city,
            current_score=record.current_score,
            overs_completed=record.overs_completed,
            balls_this_over=record.balls_this_over,
            wickets_out=record.wickets_out,
            last_five=record.last_five,
            predicted_total=record.predicted_total,
            predicted_low=record.predicted_low,
            predicted_high=record.predicted_high,
            balls_bowled=record.balls_bowled,
            balls_left=record.balls_left,
            wickets_left=record.wickets_left,
            crr=record.crr,
            actual_total=record.actual_total,
            created_at=record.created_at,
        )
        for record in records
    ]


def _get_own_record(db: Session, session_id: str, prediction_id: int) -> PredictionRecord | None:
    return db.scalar(
        select(PredictionRecord).where(PredictionRecord.id == prediction_id, PredictionRecord.session_id == session_id)
    )


def set_actual_total(db: Session, session_id: str, prediction_id: int, actual_total: int | None) -> bool:
    record = _get_own_record(db, session_id, prediction_id)
    if record is None:
        return False
    if actual_total is not None and actual_total < record.current_score:
        raise PredictionValidationError(f"Final total cannot be below the {record.current_score} already scored.")
    record.actual_total = actual_total
    db.commit()
    return True


def delete_prediction(db: Session, session_id: str, prediction_id: int) -> bool:
    record = _get_own_record(db, session_id, prediction_id)
    if record is None:
        return False
    db.delete(record)
    db.commit()
    return True


def clear_predictions(db: Session, session_id: str) -> int:
    result = db.execute(delete(PredictionRecord).where(PredictionRecord.session_id == session_id))
    db.commit()
    return int(result.rowcount or 0)

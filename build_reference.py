"""Build models/reference_<format>.npz from the *_features.pkl training data.

Each file holds two things the API needs beside the model itself:

* every past first innings, sampled at the end of each over (score, wickets) with its
  final total, team and city. This drives par scores, similar innings and the stats page.
* the model's error on innings it never saw, by stage of the innings. Rows from one
  innings are nearly identical, so the split is by innings, not by row.

Usage: python build_reference.py [--format IPL]
"""

from __future__ import annotations

import argparse
import pickle
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import ExtraTreesRegressor, RandomForestRegressor

from optimize_models import FEATURE_COLUMNS, pipeline_for_model

ROOT_DIR = Path(__file__).resolve().parent
MODELS_DIR = ROOT_DIR / "models"
TOTAL_OVERS = {"IPL": 20, "T20": 20, "ODI": 50, "Test": 90}
STAGES = 10
FOLDS = 3
SAMPLE_ROWS = 60_000


def load_features(format_name: str) -> pd.DataFrame:
    with (ROOT_DIR / f"{format_name.lower()}_features.pkl").open("rb") as handle:
        df = pickle.load(handle)
    # Rows are in ball order, so a new innings starts wherever the match state resets.
    starts = (
        (df["current_score"].diff() < 0)
        | (df["balls_left"].diff() > 5)
        | (df["batting_team"] != df["batting_team"].shift())
        | (df["innings_total"] != df["innings_total"].shift())
    )
    df["innings"] = starts.cumsum() - 1
    df["balls_bowled"] = TOTAL_OVERS[format_name] * 6 - df["balls_left"]
    return df


def build_innings(df: pd.DataFrame, format_name: str) -> dict[str, np.ndarray]:
    overs = TOTAL_OVERS[format_name]
    max_balls = overs * 6
    last = df.groupby("innings").last()
    keep = pd.Series(True, index=last.index)
    if format_name != "Test":
        # Leave out rain-shortened innings: neither all out nor bowled to the end.
        keep = (last["balls_bowled"] >= max_balls - 1) | (last["wickets_left"] <= 0)
    index = last.index[keep]

    score = np.full((len(index), overs + 1), -1, dtype=np.int16)
    wickets = np.full((len(index), overs + 1), -1, dtype=np.int8)
    score[:, 0] = 0
    wickets[:, 0] = 0
    final_balls = last.loc[index, "balls_bowled"].to_numpy()
    # Test rows after the 90th over are all clipped to the last ball, so drop them here.
    usable = df if format_name != "Test" else df[df["balls_bowled"] < max_balls]
    for over in range(1, overs + 1):
        state = usable[usable["balls_bowled"] <= over * 6].groupby("innings").last().reindex(index)
        alive = (final_balls >= over * 6) & state["current_score"].notna().to_numpy()
        score[alive, over] = state["current_score"].to_numpy()[alive]
        wickets[alive, over] = 10 - state["wickets_left"].to_numpy()[alive]
    kept = last.loc[index]
    return {
        "score": score,
        "wickets": wickets,
        "total": kept["innings_total"].to_numpy().astype(np.int16),
        "team": kept["batting_team"].to_numpy().astype(str),
        "city": kept["city"].to_numpy().astype(str),
    }


def measure_error(df: pd.DataFrame, format_name: str) -> dict[str, np.ndarray]:
    max_balls = TOTAL_OVERS[format_name] * 6
    rows = df[(df["balls_left"] > 0) & (df["balls_bowled"] > 5) & (df["wickets_left"] > 0)]
    rows = rows.sample(min(len(rows), SAMPLE_ROWS), random_state=1).reset_index(drop=True)
    actual = rows["innings_total"].to_numpy()

    with (MODELS_DIR / f"pipe_{format_name.lower()}.pkl").open("rb") as handle:
        deployed = pickle.load(handle).named_steps["model"]
    estimator = {"RandomForestRegressor": RandomForestRegressor, "ExtraTreesRegressor": ExtraTreesRegressor}[
        type(deployed).__name__
    ]

    folds = np.random.RandomState(0).randint(0, FOLDS, df["innings"].max() + 1)[rows["innings"]]
    predicted = np.zeros(len(rows))
    for fold in range(FOLDS):
        pipe = pipeline_for_model(
            estimator(
                n_estimators=deployed.n_estimators,
                max_depth=deployed.max_depth,
                min_samples_leaf=deployed.min_samples_leaf,
                random_state=1,
                n_jobs=3,
            )
        )
        pipe.fit(rows.loc[folds != fold, FEATURE_COLUMNS], actual[folds != fold])
        predicted[folds == fold] = pipe.predict(rows.loc[folds == fold, FEATURE_COLUMNS])

    error = actual - predicted
    stage = np.minimum((rows["balls_bowled"].to_numpy() / max_balls * STAGES).astype(int), STAGES - 1)
    by_stage = [error[stage == index] for index in range(STAGES)]
    return {
        "stage_miss": np.array([np.abs(values).mean() for values in by_stage]),
        "stage_low": np.array([np.quantile(values, 0.1) for values in by_stage]),
        "stage_high": np.array([np.quantile(values, 0.9) for values in by_stage]),
        "mae": np.array(np.abs(error).mean()),
        "r2": np.array(1 - (error**2).sum() / ((actual - actual.mean()) ** 2).sum()),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Build par, similar-innings and accuracy data for the API.")
    parser.add_argument("--format", choices=list(TOTAL_OVERS))
    args = parser.parse_args()
    for format_name in [args.format] if args.format else list(TOTAL_OVERS):
        df = load_features(format_name)
        innings = build_innings(df, format_name)
        errors = measure_error(df, format_name)
        path = MODELS_DIR / f"reference_{format_name.lower()}.npz"
        np.savez_compressed(path, **innings, **errors)
        print(
            f"[{format_name}] {len(innings['total']):,} innings, unseen-innings MAE {errors['mae']:.1f}, "
            f"{path.stat().st_size / 1024:.0f} KB"
        )


if __name__ == "__main__":
    main()

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.app.constants import SUPPORTED_FORMATS
from backend.app.db import database
from backend.app.db.database import get_db_session
from backend.app.main import app
from backend.app.services.reference import get_reference

IPL_STATE = {
    "format": "IPL",
    "batting_team": "Mumbai Indians",
    "bowling_team": "Chennai Super Kings",
    "city": "Mumbai",
    "current_score": 84,
    "overs_completed": 10,
    "balls_this_over": 0,
    "wickets_out": 2,
    "last_five": 41,
}


@pytest.fixture
def client(monkeypatch):
    """A client on a throwaway in-memory database, so tests never touch real history."""
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    monkeypatch.setattr(database, "engine", engine)
    database.init_database()
    make_session = sessionmaker(bind=engine)

    def override():
        with make_session() as session:
            yield session

    app.dependency_overrides[get_db_session] = override
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_projection_reports_range_par_and_comparisons_without_saving(client):
    body = client.post("/api/v1/projections", json=IPL_STATE).json()

    assert 84 <= body["predicted_low"] < body["predicted_total"] < body["predicted_high"]
    assert 60 < body["par_score"] < 100
    assert len(body["similar"]["totals"]) >= 60
    assert min(body["similar"]["totals"]) >= 84
    assert [scenario["code"] for scenario in body["scenarios"]] == ["attack", "steady", "one_wicket", "collapse"]
    assert body["scenarios"][0]["change"] > body["scenarios"][-1]["change"]
    assert client.get("/api/v1/predictions").json()["items"] == []


@pytest.mark.parametrize("format_code", SUPPORTED_FORMATS)
def test_every_format_projects_at_the_edges_of_an_innings(client, format_code):
    detail = client.get(f"/api/v1/formats/{format_code}").json()
    base = {
        "format": format_code,
        "batting_team": detail["teams"][0],
        "bowling_team": detail["teams"][1],
        "city": detail["cities"][0],
    }
    last_over = detail["max_overs"] - 1
    states = [
        {"current_score": 0, "overs_completed": 0, "balls_this_over": 1, "wickets_out": 0, "last_five": 0},
        {"current_score": 900, "overs_completed": last_over, "balls_this_over": 5, "wickets_out": 9, "last_five": 90},
    ]
    for state in states:
        response = client.post("/api/v1/projections", json={**base, **state})
        assert response.status_code == 200, response.text
        body = response.json()
        assert body["predicted_low"] >= state["current_score"]
        assert body["predicted_total"] >= state["current_score"]


def test_invalid_state_is_rejected(client):
    response = client.post("/api/v1/projections", json={**IPL_STATE, "bowling_team": "Mumbai Indians"})
    assert response.status_code == 422


def test_actual_total_and_delete_are_limited_to_the_owner(client):
    saved = client.post("/api/v1/predictions", json=IPL_STATE).json()
    path = f"/api/v1/predictions/{saved['prediction_id']}"

    assert client.patch(path, json={"actual_total": 50}).status_code == 422
    assert client.patch(path, json={"actual_total": 171}).status_code == 204
    assert client.get("/api/v1/predictions").json()["items"][0]["actual_total"] == 171

    stranger = TestClient(app)
    assert stranger.patch(path, json={"actual_total": 100}).status_code == 404
    assert stranger.delete(path).status_code == 404
    assert client.delete(path).status_code == 204
    assert client.get("/api/v1/predictions").json()["items"] == []


def test_existing_database_gains_the_actual_total_column(monkeypatch):
    engine = create_engine("sqlite://", poolclass=StaticPool)
    with engine.begin() as connection:
        connection.execute(text("CREATE TABLE predictions (id INTEGER PRIMARY KEY, session_id VARCHAR(64))"))
    monkeypatch.setattr(database, "engine", engine)
    database.init_database()
    database.init_database()
    assert "actual_total" in {column["name"] for column in inspect(engine).get_columns("predictions")}


@pytest.mark.parametrize("format_code", SUPPORTED_FORMATS)
def test_stats_cover_every_past_innings_once(client, format_code):
    stats = client.get(f"/api/v1/formats/{format_code}/stats").json()
    count = get_reference(format_code).innings_count
    for rows in (stats["grounds"], stats["teams"]):
        assert sum(row["innings"] for row in rows) == count
        assert all(row["lowest"] <= row["median_total"] <= row["highest"] for row in rows)


def test_stats_merge_renamed_teams(client):
    teams = {row["name"]: row for row in client.get("/api/v1/formats/IPL/stats").json()["teams"]}
    assert "Royal Challengers Bangalore" not in teams
    assert teams["Royal Challengers Bengaluru"]["aliases"] == ["Royal Challengers Bangalore"]


def test_par_rises_through_the_innings():
    pars = [point["par"] for point in get_reference("ODI").par_curve]
    assert len(pars) == 51
    assert pars == sorted(pars)


@pytest.mark.parametrize("path", ["/..%2f..%2fREADME.md", "/..%2f..%2frequirements.txt"])
def test_files_outside_the_frontend_build_are_not_served(client, path):
    response = client.get(path)
    assert "Cricket Score Predictor is now" not in response.text
    assert "sqlalchemy" not in response.text

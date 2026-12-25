from __future__ import annotations

from typing import Any

FORMAT_DEFINITIONS: dict[str, dict[str, Any]] = {
    "IPL": {
        "label": "Indian Premier League",
        "max_overs": 20,
        "model_filename": "pipe_ipl.pkl",
        "scenario_overs": 3,
        "description": "Indian Premier League first-innings projection.",
    },
    "ODI": {
        "label": "One-day international",
        "max_overs": 50,
        "model_filename": "pipe_odi.pkl",
        "scenario_overs": 5,
        "description": "One Day International first-innings projection.",
    },
    "T20": {
        "label": "T20 International",
        "max_overs": 20,
        "model_filename": "pipe_t20.pkl",
        "scenario_overs": 3,
        "description": "T20 international first-innings projection.",
    },
    "Test": {
        "label": "Test match",
        "max_overs": 90,
        "model_filename": "pipe_test.pkl",
        "scenario_overs": 10,
        "description": "Test first-innings projection from any point in the first 90 overs.",
    },
}

FEATURE_COLUMNS = [
    "batting_team",
    "bowling_team",
    "city",
    "current_score",
    "balls_left",
    "wickets_left",
    "crr",
    "last_five",
]

SUPPORTED_FORMATS = tuple(FORMAT_DEFINITIONS.keys())

DEFAULT_HISTORY_LIMIT = 50
MAX_HISTORY_LIMIT = 200

from __future__ import annotations

from dataclasses import dataclass
from collections import defaultdict
from functools import cached_property, lru_cache

import numpy as np

from ..config import get_settings
from ..constants import FORMAT_DEFINITIONS

MIN_SIMILAR_INNINGS = 60
SCORE_WINDOWS = (0.05, 0.08, 0.12, 0.18, 0.25)

# The source data uses old and new names for the same place or franchise. Stats count them together.
CURRENT_NAMES = {
    "Bangalore": "Bengaluru",
    "Chittagong": "Chattogram",
    "Dharmasala": "Dharamsala",
    "Port Elizabeth": "Gqeberha",
    "Delhi Daredevils": "Delhi Capitals",
    "Kings XI Punjab": "Punjab Kings",
    "Rising Pune Supergiants": "Rising Pune Supergiant",
    "Royal Challengers Bangalore": "Royal Challengers Bengaluru",
    "Swaziland": "Eswatini",
}


@dataclass(frozen=True)
class SimilarInnings:
    totals: list[int]
    score_window: int


class FormatReference:
    """Past first innings for one format, plus the model's measured error by stage."""

    def __init__(self, format_code: str) -> None:
        path = get_settings().model_dir / f"reference_{format_code.lower()}.npz"
        if not path.exists():
            raise FileNotFoundError(f"Reference data for '{format_code}' was not found. Run build_reference.py.")
        with np.load(path) as data:
            self.score = data["score"].astype(float)
            self.wickets = data["wickets"].astype(int)
            self.total = data["total"].astype(int)
            self.team = data["team"]
            self.city = data["city"]
            self.stage_miss = data["stage_miss"]
            self.stage_low = data["stage_low"]
            self.stage_high = data["stage_high"]
            self.mae = float(data["mae"])
            self.r2 = float(data["r2"])
        self.score[self.score < 0] = np.nan
        self.max_balls = FORMAT_DEFINITIONS[format_code]["max_overs"] * 6

    @property
    def innings_count(self) -> int:
        return len(self.total)

    @property
    def median_total(self) -> int:
        return int(np.median(self.total))

    @cached_property
    def par_curve(self) -> list[dict[str, int]]:
        quartiles = np.nanpercentile(self.score, [25, 50, 75], axis=0).round().astype(int)
        return [
            {"over": over, "low": int(low), "par": int(mid), "high": int(high)}
            for over, (low, mid, high) in enumerate(quartiles.T)
        ]

    def _summarise(self, names: np.ndarray) -> list[dict[str, object]]:
        totals: dict[str, list[int]] = defaultdict(list)
        aliases: dict[str, set[str]] = defaultdict(set)
        for name, total in zip(names.tolist(), self.total.tolist()):
            current = CURRENT_NAMES.get(name, name)
            totals[current].append(total)
            aliases[current].add(name)
        rows = [
            {
                "name": name,
                "aliases": sorted(aliases[name] - {name}),
                "innings": len(values),
                "median_total": int(np.median(values)),
                "highest": max(values),
                "lowest": min(values),
            }
            for name, values in totals.items()
        ]
        return sorted(rows, key=lambda row: (-row["median_total"], row["name"]))

    @cached_property
    def ground_stats(self) -> list[dict[str, object]]:
        return self._summarise(self.city)

    @cached_property
    def team_stats(self) -> list[dict[str, object]]:
        return self._summarise(self.team)

    def _scores_at(self, balls_bowled: int) -> np.ndarray:
        """Every innings' score after this many balls; NaN where it had already ended."""
        over, ball = divmod(balls_bowled, 6)
        if ball == 0:
            return self.score[:, over]
        start, end = self.score[:, over], self.score[:, over + 1]
        return start + (end - start) * ball / 6

    def par_at(self, balls_bowled: int) -> int:
        return int(round(float(np.nanmedian(self._scores_at(balls_bowled)))))

    def similar_innings(self, balls_bowled: int, score: int, wickets_out: int) -> SimilarInnings:
        """Innings with a close score and within one wicket at the same point, widening until there are enough."""
        gap = np.abs(self._scores_at(balls_bowled) - score)
        close_wickets = np.abs(self.wickets[:, balls_bowled // 6] - wickets_out) <= 1
        window, matches = 0, np.zeros(len(self.total), dtype=bool)
        for share in SCORE_WINDOWS:
            window = max(3, round(score * share))
            matches = close_wickets & (gap <= window)
            if matches.sum() >= MIN_SIMILAR_INNINGS:
                break
        # A total can never be below the runs already on the board.
        totals = np.sort(self.total[matches & (self.total >= score)])
        return SimilarInnings(totals=totals.tolist(), score_window=window)

    def error_at(self, balls_bowled: int) -> tuple[float, float, float]:
        """Typical miss, and the offsets that 8 in 10 real totals fell between."""
        centres = (np.arange(len(self.stage_miss)) + 0.5) / len(self.stage_miss)
        progress = balls_bowled / self.max_balls
        miss, low, high = (
            float(np.interp(progress, centres, values)) for values in (self.stage_miss, self.stage_low, self.stage_high)
        )
        return miss, low, high


@lru_cache(maxsize=None)
def get_reference(format_code: str) -> FormatReference:
    return FormatReference(format_code)

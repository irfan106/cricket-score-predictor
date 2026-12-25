import type { FormatCode, PredictionRequest } from "api/types";

export type MatchState = PredictionRequest;
export type MatchErrors = Partial<Record<keyof MatchState, string>>;
export type Ball = "0" | "1" | "2" | "3" | "4" | "6" | "W" | "Wd";

export const FORMAT_CODES: FormatCode[] = ["IPL", "T20", "ODI", "Test"];

export const FORMAT_NAMES: Record<FormatCode, string> = {
  IPL: "IPL",
  T20: "T20 international",
  ODI: "ODI",
  Test: "Test",
};

/** Balls covered by the "last 5 overs" input. */
const RECENT_BALLS = 30;

const STARTING_STATES: Record<FormatCode, Omit<MatchState, "format">> = {
  IPL: {
    batting_team: "Mumbai Indians",
    bowling_team: "Chennai Super Kings",
    city: "Mumbai",
    current_score: 84,
    overs_completed: 10,
    balls_this_over: 0,
    wickets_out: 2,
    last_five: 41,
  },
  T20: {
    batting_team: "India",
    bowling_team: "England",
    city: "Mumbai",
    current_score: 81,
    overs_completed: 10,
    balls_this_over: 0,
    wickets_out: 2,
    last_five: 40,
  },
  ODI: {
    batting_team: "India",
    bowling_team: "Australia",
    city: "Ahmedabad",
    current_score: 142,
    overs_completed: 28,
    balls_this_over: 0,
    wickets_out: 3,
    last_five: 26,
  },
  Test: {
    batting_team: "England",
    bowling_team: "Australia",
    city: "London",
    current_score: 164,
    overs_completed: 48,
    balls_this_over: 0,
    wickets_out: 4,
    last_five: 18,
  },
};

export function startingState(format: FormatCode): MatchState {
  return { format, ...STARTING_STATES[format] };
}

const NUMBER_FIELDS = ["current_score", "overs_completed", "balls_this_over", "wickets_out", "last_five"] as const;
const TEXT_FIELDS = ["batting_team", "bowling_team", "city"] as const;

export function stateFromSearch(search: URLSearchParams, format: FormatCode): MatchState {
  const state = startingState(format);
  for (const field of TEXT_FIELDS) {
    state[field] = search.get(field) || state[field];
  }
  for (const field of NUMBER_FIELDS) {
    const raw = search.get(field);
    if (raw !== null && /^\d{1,4}$/.test(raw)) {
      state[field] = Number(raw);
    }
  }
  return state;
}

export function stateToSearch(state: MatchState) {
  const search = new URLSearchParams();
  for (const field of [...TEXT_FIELDS, ...NUMBER_FIELDS]) {
    search.set(field, String(state[field]));
  }
  return search;
}

export function predictorUrl(state: MatchState) {
  return `/predict/${state.format}?${stateToSearch(state)}`;
}

export function ballsBowled(state: MatchState) {
  return state.overs_completed * 6 + state.balls_this_over;
}

/** In the first five overs, "last 5 overs" is the whole innings, so nobody needs to type it. */
export function lastFiveIsWholeInnings(state: MatchState) {
  return ballsBowled(state) <= RECENT_BALLS;
}

export function normalise(state: MatchState): MatchState {
  return lastFiveIsWholeInnings(state) ? { ...state, last_five: state.current_score } : state;
}

export function validate(state: MatchState, maxOvers: number): MatchErrors {
  const errors: MatchErrors = {};
  const balls = ballsBowled(state);
  if (state.batting_team === state.bowling_team) {
    errors.bowling_team = "Choose a different team from the batting side.";
  }
  if (balls === 0) {
    errors.overs_completed = "Enter at least one ball.";
  } else if (balls >= maxOvers * 6) {
    errors.overs_completed = `The innings is over at ${maxOvers} overs. Enter fewer.`;
  }
  if (state.wickets_out >= 10) {
    errors.wickets_out = "All out. Enter 9 or fewer.";
  }
  if (state.last_five > state.current_score) {
    errors.last_five = `Cannot be more than the ${state.current_score} runs scored.`;
  }
  return errors;
}

/**
 * Move the innings on by one delivery. `recentRuns` is the unrounded last-five-overs figure:
 * we don't know which runs drop out of that window, so each ball removes an average one.
 */
export function applyBall(
  state: MatchState,
  recentRuns: number,
  ball: Ball,
): { state: MatchState; recentRuns: number } {
  const isWide = ball === "Wd";
  const runs = isWide ? 1 : ball === "W" ? 0 : Number(ball);
  const balls = ballsBowled(state) + (isWide ? 0 : 1);
  const score = state.current_score + runs;
  const recent = balls <= RECENT_BALLS ? score : recentRuns * (isWide ? 1 : 1 - 1 / RECENT_BALLS) + runs;
  return {
    recentRuns: recent,
    state: {
      ...state,
      current_score: score,
      overs_completed: Math.floor(balls / 6),
      balls_this_over: balls % 6,
      wickets_out: state.wickets_out + (ball === "W" ? 1 : 0),
      last_five: Math.min(score, Math.round(recent)),
    },
  };
}

export function parseFormat(value: string | undefined): FormatCode {
  return FORMAT_CODES.find((code) => code === value) ?? "IPL";
}

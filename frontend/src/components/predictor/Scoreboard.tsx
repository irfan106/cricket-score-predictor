import type { ReactNode } from "react";

import type { Projection } from "api/types";
import { RangeBar } from "components/ui/RangeBar";
import { TeamBadge } from "components/ui/TeamBadge";
import { formatOvers, plural } from "lib/formatting";
import type { MatchState } from "lib/match-state";

interface ScoreboardProps {
  state: MatchState;
  projection: Projection;
  actions: ReactNode;
}

export function Scoreboard({ state, projection, actions }: ScoreboardProps) {
  const gap = state.current_score - projection.par_score;
  return (
    <div className="grid items-end gap-x-12 gap-y-7 text-white lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,22rem)]">
      <div className="min-w-0">
        <div className="flex items-center gap-4">
          <TeamBadge team={state.batting_team} size={60} />
          <div className="min-w-0">
            <h1 className="heading text-[1.75rem] sm:text-4xl">{state.batting_team}</h1>
            <p className="mt-1.5 flex items-baseline gap-2.5">
              <span className="score text-3xl">
                {state.current_score}/{state.wickets_out}
              </span>
              <span>{formatOvers(state.overs_completed, state.balls_this_over)} overs</span>
            </p>
          </div>
        </div>
        <p className="mt-4 flex items-center gap-2 text-[15px]">
          <TeamBadge team={state.bowling_team} size={24} />
          <span>
            {state.bowling_team} bowling, in {state.city}
          </span>
        </p>
      </div>

      <div>
        <p className="font-semibold">Projected total</p>
        <p className="score mt-2 text-[7.5rem] leading-[0.76] text-sun" aria-live="polite">
          {projection.predicted_total}
        </p>
      </div>

      <div className="space-y-4">
        <p className="text-[17px]">
          <strong className="font-semibold">
            {gap === 0 ? "Exactly par" : `${plural(Math.abs(gap), "run")} ${gap > 0 ? "above" : "below"} par`}
          </strong>
          , at {projection.derived.crr.toFixed(1)} an over
        </p>
        <RangeBar
          low={projection.predicted_low}
          high={projection.predicted_high}
          total={projection.predicted_total}
          score={state.current_score}
          max={projection.predicted_high * 1.12}
        />
        <div className="flex flex-wrap gap-2">{actions}</div>
      </div>
    </div>
  );
}

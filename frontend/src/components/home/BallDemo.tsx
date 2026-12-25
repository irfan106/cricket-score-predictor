import { BallPad } from "components/predictor/BallPad";
import { TeamBadge } from "components/ui/TeamBadge";
import { formatOvers } from "lib/formatting";
import { useInnings } from "lib/innings";
import type { MatchState } from "lib/match-state";

const DEATH_OVERS: MatchState = {
  format: "IPL",
  batting_team: "Royal Challengers Bengaluru",
  bowling_team: "Kolkata Knight Riders",
  city: "Bengaluru",
  current_score: 128,
  overs_completed: 14,
  balls_this_over: 0,
  wickets_out: 3,
  last_five: 49,
};

export function BallDemo() {
  const { state, isValid, log, addBall, undo, projection } = useInnings(() => DEATH_OVERS, 20);
  return (
    <div className="panel overflow-hidden">
      <div className="turf-stripes flex flex-wrap items-center justify-between gap-5 px-5 py-6 text-white sm:px-7">
        <div className="flex items-center gap-4">
          <TeamBadge team={state.batting_team} size={52} />
          <div>
            <p className="score text-[2.6rem]">
              {state.current_score}/{state.wickets_out}
            </p>
            <p className="mt-1">{formatOvers(state.overs_completed, state.balls_this_over)} overs</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold">Projected</p>
          <p className="score mt-1 text-[3.6rem] leading-[0.9] text-sun" aria-live="polite">
            {projection?.predicted_total ?? "…"}
          </p>
        </div>
      </div>
      <div className="min-h-[9rem] p-5 sm:p-7">
        <BallPad log={log} disabled={!isValid} onBall={addBall} onUndo={undo} hideHeading />
      </div>
    </div>
  );
}

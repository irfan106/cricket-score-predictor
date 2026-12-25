import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { getProjection } from "api/client";
import { TeamBadge } from "components/ui/TeamBadge";
import { FORMAT_NAMES, predictorUrl, type MatchState } from "lib/match-state";

/** An example innings with its real projection. Opens in the predictor. */
export function InningsCard({ title, state }: { title: string; state: MatchState }) {
  const { data: projection } = useQuery({
    queryKey: ["projection", state],
    queryFn: ({ signal }) => getProjection(state, signal),
  });
  return (
    <Link to={predictorUrl(state)} className="panel group flex flex-col p-5 hover:border-turf">
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold text-turf">{title}</span>
        <span className="text-slate">{FORMAT_NAMES[state.format]}</span>
      </p>
      <p className="mt-4 flex items-center gap-3">
        <TeamBadge team={state.batting_team} size={34} />
        <span className="min-w-0 flex-1 font-semibold leading-5">{state.batting_team}</span>
        <span className="score text-[1.7rem]">
          {state.current_score}/{state.wickets_out}
        </span>
      </p>
      <p className="mt-2.5 flex items-center gap-3 text-slate">
        <TeamBadge team={state.bowling_team} size={34} />
        <span className="min-w-0 flex-1 leading-5">{state.bowling_team}</span>
        <span className="text-sm">{state.overs_completed} overs</span>
      </p>
      <p className="mt-5 flex items-end justify-between border-t border-line pt-4">
        <span className="text-sm text-slate">
          Projected
          <br />
          {projection ? `${projection.predicted_low} to ${projection.predicted_high}` : " "}
        </span>
        <span className="score text-[2.6rem] text-turf">{projection?.predicted_total ?? "…"}</span>
      </p>
    </Link>
  );
}

import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import { getFormatDetail } from "api/client";
import type { FormatCode } from "api/types";
import { Combobox } from "components/ui/Combobox";
import { NumberField } from "components/ui/NumberField";
import { RangeBar } from "components/ui/RangeBar";
import { TeamBadge } from "components/ui/TeamBadge";
import { useInnings } from "lib/innings";
import { FORMAT_CODES, predictorUrl, startingState, type MatchState } from "lib/match-state";
import { groupTeams } from "lib/teams";

const MAX_OVERS: Record<FormatCode, number> = { IPL: 20, T20: 20, ODI: 50, Test: 90 };
const TAB_NAMES: Record<FormatCode, string> = { IPL: "IPL", T20: "T20I", ODI: "ODI", Test: "Test" };

interface HeroWidgetProps {
  format: FormatCode;
  onFormatChange: (format: FormatCode) => void;
}

export function HeroWidget({ format, onFormatChange }: HeroWidgetProps) {
  return (
    <div className="overflow-visible rounded-xl bg-white shadow-[0_24px_60px_-16px_rgba(4,30,15,0.55)]">
      <div role="group" aria-label="Match format" className="grid grid-cols-4 border-b border-line">
        {FORMAT_CODES.map((code) => (
          <button
            key={code}
            type="button"
            aria-pressed={code === format}
            onClick={() => onFormatChange(code)}
            className={`-mb-px border-b-[3px] py-3.5 text-[15px] font-semibold -outline-offset-2 ${
              code === format ? "border-turf text-turf" : "border-transparent text-slate hover:text-ink"
            }`}
          >
            {TAB_NAMES[code]}
          </button>
        ))}
      </div>
      <WidgetForm key={format} format={format} />
    </div>
  );
}

function WidgetForm({ format }: { format: FormatCode }) {
  const maxOvers = MAX_OVERS[format];
  const detailQuery = useQuery({ queryKey: ["format-detail", format], queryFn: () => getFormatDetail(format) });
  const { state, errors, isValid, change, projection, projectionQuery } = useInnings(
    () => startingState(format),
    maxOvers,
  );
  const teams = groupTeams(format, detailQuery.data?.teams ?? []);

  // This short form does not ask for the last five overs, so assume they matched the rate so far.
  function changeScore(changes: Partial<MatchState>) {
    const next = { ...state, ...changes };
    change({
      ...changes,
      last_five: Math.min(next.current_score, Math.round((next.current_score / Math.max(1, next.overs_completed)) * 5)),
    });
  }

  const swap = () => change({ batting_team: state.bowling_team, bowling_team: state.batting_team });
  const problem = Object.values(errors)[0];

  return (
    <>
      <div className="space-y-4 p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-end gap-2.5">
            <TeamBadge team={state.batting_team} size={40} />
            <div className="min-w-0 flex-1">
              <Combobox
                label="Batting"
                value={state.batting_team}
                groups={teams}
                onChange={(team) => (team === state.bowling_team ? swap() : change({ batting_team: team }))}
              />
            </div>
          </div>
          <div className="flex items-end gap-2.5">
            <TeamBadge team={state.bowling_team} size={40} />
            <div className="min-w-0 flex-1">
              <Combobox
                label="Bowling"
                value={state.bowling_team}
                groups={teams}
                onChange={(team) => (team === state.batting_team ? swap() : change({ bowling_team: team }))}
              />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <NumberField
            label="Runs"
            value={state.current_score}
            onChange={(current_score) => changeScore({ current_score })}
          />
          <NumberField
            label="Wickets"
            value={state.wickets_out}
            max={9}
            onChange={(wickets_out) => change({ wickets_out })}
          />
          <NumberField
            label="Overs"
            value={state.overs_completed}
            min={1}
            max={maxOvers - 1}
            onChange={(overs_completed) => changeScore({ overs_completed, balls_this_over: 0 })}
          />
        </div>
      </div>

      <div className="rounded-b-xl bg-turf-dark p-5 text-white sm:p-6">
        {projectionQuery.isError ? (
          <p role="alert" className="py-8">
            The projection could not load. {projectionQuery.error.message}
          </p>
        ) : !isValid ? (
          <p role="alert" className="py-8">
            {problem}
          </p>
        ) : projection ? (
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-7 gap-y-5">
            <div>
              <p className="text-sm font-semibold">Projected total</p>
              <p className="score mt-2 min-w-[3ch] text-[5.5rem] leading-[0.76] text-sun" aria-live="polite">
                {projection.predicted_total}
              </p>
            </div>
            <RangeBar
              low={projection.predicted_low}
              high={projection.predicted_high}
              total={projection.predicted_total}
              score={state.current_score}
              max={projection.predicted_high * 1.12}
            />
            <Link to={predictorUrl(state)} className="btn-sun col-span-2 h-12 text-base focus-visible:outline-white">
              See the full breakdown
            </Link>
          </div>
        ) : (
          <p className="flex h-[9.4rem] items-center">Working out the projection…</p>
        )}
      </div>
    </>
  );
}

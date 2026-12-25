import type { Projection } from "api/types";
import { NumberField } from "components/ui/NumberField";
import type { MatchState } from "lib/match-state";

interface TargetPanelProps {
  state: MatchState;
  projection: Projection;
  target: number;
  onChange: (target: number) => void;
}

export function TargetPanel({ state, projection, target, onChange }: TargetPanelProps) {
  const { totals, score_window: scoreWindow } = projection.similar;
  const reached = totals.filter((total) => total >= target).length;
  const share = totals.length ? Math.round((reached / totals.length) * 100) : 0;
  const needed = target - state.current_score;
  const rate = (needed / projection.derived.balls_left) * 6;

  return (
    <section aria-labelledby="target-heading">
      <h2 id="target-heading" className="heading text-3xl">
        Can they reach a target?
      </h2>
      <div className="mt-4 flex items-start gap-5">
        <div className="w-36 shrink-0">
          <NumberField label="Target total" value={target} step={5} min={1} max={999} onChange={onChange} />
        </div>
        {needed <= 0 ? (
          <p className="pt-7">They already have {target}. Set a higher target.</p>
        ) : (
          <div className="pt-[1.6rem]">
            <p className="score text-[2.5rem]">{totals.length ? `${share}%` : "No match"}</p>
            <p className="mt-1.5 text-sm text-slate">
              {totals.length
                ? `of similar innings got to ${target} (${reached} of ${totals.length})`
                : "No past innings looked like this one."}
            </p>
          </div>
        )}
      </div>
      {needed > 0 ? (
        <p className="mt-4 max-w-prose text-sm text-slate">
          {/* A Test innings can run past the 90 overs the model covers, so a required rate means nothing there. */}
          {state.format === "Test" ? null : (
            <>
              They need <span className="font-semibold text-ink">{rate.toFixed(1)} an over</span> from here.{" "}
            </>
          )}
          Similar means within {scoreWindow} runs and one wicket at the same point.
        </p>
      ) : null}
    </section>
  );
}

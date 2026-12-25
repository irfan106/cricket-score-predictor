import { Icon } from "components/ui/Icon";
import type { Ball } from "lib/match-state";

export interface LoggedBall {
  ball: Ball;
  /** True when this delivery finished an over. */
  endsOver: boolean;
}

const BALLS: { ball: Ball; label: string }[] = [
  { ball: "0", label: "Dot ball" },
  { ball: "1", label: "1 run" },
  { ball: "2", label: "2 runs" },
  { ball: "3", label: "3 runs" },
  { ball: "4", label: "Four" },
  { ball: "6", label: "Six" },
  { ball: "W", label: "Wicket" },
  { ball: "Wd", label: "Wide" },
];

const VISIBLE_BALLS = 6;

interface BallPadProps {
  log: LoggedBall[];
  disabled: boolean;
  onBall: (ball: Ball) => void;
  onUndo: () => void;
  /** Leave the heading out where the page already explains the pad. */
  hideHeading?: boolean;
}

export function BallPad({ log, disabled, onBall, onUndo, hideHeading = false }: BallPadProps) {
  return (
    <section aria-label="Add a ball">
      {hideHeading ? null : (
        <div className="mb-3">
          <h2 className="text-[15px] font-semibold">Following live?</h2>
          <p className="mt-0.5 text-sm text-slate">Tap each ball and everything updates.</p>
        </div>
      )}
      <div className="grid grid-cols-8 gap-1.5">
        {BALLS.map(({ ball, label }) => (
          <button
            key={ball}
            type="button"
            aria-label={label}
            title={label}
            disabled={disabled}
            onClick={() => onBall(ball)}
            className="score flex h-11 items-center justify-center rounded-md border border-line bg-white text-lg hover:border-turf hover:bg-turf-tint active:bg-turf active:text-white disabled:pointer-events-none disabled:opacity-40"
          >
            {ball === "0" ? <span className="h-1.5 w-1.5 rounded-full bg-current" /> : ball}
          </button>
        ))}
      </div>
      {log.length > 0 ? (
        <div className="mt-3 flex min-h-8 items-center justify-between gap-2">
          <ol aria-label="Balls added, latest last" className="flex min-w-0 items-center gap-1">
            {log.slice(-VISIBLE_BALLS).map((entry, index) => (
              <li
                key={log.length - Math.min(log.length, VISIBLE_BALLS) + index}
                className={`flex items-center gap-1 ${entry.endsOver ? "mr-0.5 border-r-2 border-turf/40 pr-1.5" : ""}`}
              >
                <span
                  className={`score flex h-7 w-7 items-center justify-center rounded-full text-[13px] ${
                    entry.ball === "W"
                      ? "bg-ink text-white"
                      : entry.ball === "4" || entry.ball === "6"
                        ? "bg-turf text-white"
                        : "border border-line bg-white"
                  }`}
                >
                  {entry.ball === "0" ? (
                    <span aria-label="Dot" className="h-1 w-1 rounded-full bg-current" />
                  ) : (
                    entry.ball
                  )}
                </span>
              </li>
            ))}
          </ol>
          <button type="button" className="btn-quiet h-8" onClick={onUndo}>
            <Icon name="undo" size={16} />
            Undo
          </button>
        </div>
      ) : null}
    </section>
  );
}

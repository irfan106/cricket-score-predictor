import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";

import type { ParPoint } from "api/types";
import { plural } from "lib/formatting";

interface InningsChartProps {
  maxOvers: number;
  par: ParPoint[];
  balls: number;
  score: number;
  lastFive: number;
  projection?: { total: number; low: number; high: number };
  /** Final totals of similar past innings. */
  totals: number[];
  target?: number;
  height?: number;
  stale?: boolean;
}

interface Bin {
  from: number;
  to: number;
  count: number;
}

const BIN_WIDTHS = [5, 10, 20, 25, 50];

export function binTotals(totals: number[]): Bin[] {
  if (totals.length === 0) {
    return [];
  }
  const min = Math.min(...totals);
  const max = Math.max(...totals);
  const width = BIN_WIDTHS.find((candidate) => (max - min) / candidate <= 16) ?? 50;
  const bins: Bin[] = [];
  for (let from = Math.floor(min / width) * width; from <= max; from += width) {
    bins.push({
      from,
      to: from + width - 1,
      count: totals.filter((total) => total >= from && total < from + width).length,
    });
  }
  return bins;
}

function tickStep(max: number) {
  return [20, 25, 50, 100, 200].find((step) => max / step <= 6) ?? 200;
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

/**
 * Runs against overs, with past finishes turned on their side at the right edge. Both halves
 * share the runs axis, so the projection can be read straight across to real outcomes.
 */
export function InningsChart({
  maxOvers,
  par,
  balls,
  score,
  lastFive,
  projection,
  totals,
  target,
  height = 400,
  stale = false,
}: InningsChartProps) {
  const { ref, width } = useWidth();
  const [hover, setHover] = useState<{ kind: "over" | "bin"; index: number } | null>(null);
  const bins = useMemo(() => binTotals(totals), [totals]);

  const compact = width < 560;
  const left = 36;
  const top = 14;
  const bottom = 40;
  const gap = compact ? 38 : 52;
  const finishWidth = compact ? 76 : Math.min(180, width * 0.2);
  const plotRight = Math.max(left + 60, width - finishWidth - gap);
  const finishLeft = plotRight + gap;

  const highest = Math.max(
    par[par.length - 1]?.high ?? 0,
    bins.length ? bins[bins.length - 1].to : 0,
    projection?.high ?? 0,
    target ?? 0,
    score,
  );
  const step = tickStep(highest);
  const yMax = highest * 1.06;
  const x = (over: number) => left + (over / maxOvers) * (plotRight - left);
  const y = (runs: number) => top + (1 - runs / yMax) * (height - top - bottom);

  const overNow = balls / 6;
  const known: [number, number][] =
    balls > 30
      ? [
          [0, 0],
          [overNow - 5, score - lastFive],
          [overNow, score],
        ]
      : [
          [0, 0],
          [overNow, score],
        ];
  const path = (points: [number, number][]) =>
    points.map(([over, runs], i) => `${i ? "L" : "M"}${x(over)} ${y(runs)}`).join("");
  const band =
    path(par.map((point) => [point.over, point.high])) +
    [...par]
      .reverse()
      .map((point) => `L${x(point.over)} ${y(point.low)}`)
      .join("") +
    "Z";
  const biggestBin = Math.max(1, ...bins.map((bin) => bin.count));
  const overStep = maxOvers > 50 ? 15 : maxOvers > 20 ? 10 : 5;
  const overTicks = Array.from({ length: maxOvers / overStep + 1 }, (_, i) => i * overStep);

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - box.left;
    const py = event.clientY - box.top;
    if (px >= left - 8 && px <= plotRight + 8) {
      const over = Math.round(((px - left) / (plotRight - left)) * maxOvers);
      setHover({ kind: "over", index: Math.min(maxOvers, Math.max(0, over)) });
    } else if (px >= finishLeft - 8) {
      const runs = (1 - (py - top) / (height - top - bottom)) * yMax;
      const index = bins.findIndex((bin) => runs >= bin.from && runs < bin.to + 1);
      setHover(index >= 0 ? { kind: "bin", index } : null);
    } else {
      setHover(null);
    }
  }

  const hoverPar = hover?.kind === "over" ? par[hover.index] : undefined;
  const hoverBin = hover?.kind === "bin" ? bins[hover.index] : undefined;

  return (
    <figure>
      <figcaption className="mb-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-slate">
        <LegendItem label="This innings" mark={<path d="M1 6h20" stroke="#B5213A" strokeWidth="2.5" />} />
        <LegendItem
          label="Projection and likely range"
          mark={
            <>
              <path d="M1 6h15" stroke="#B5213A" strokeWidth="2" strokeDasharray="4 3" />
              <path d="M19 1v10" stroke="#B5213A" strokeOpacity="0.3" strokeWidth="5" />
            </>
          }
        />
        <LegendItem
          label="Past innings: median and middle half"
          mark={
            <>
              <path d="M1 6h20" stroke="#F6EDD6" strokeWidth="11" />
              <path d="M1 6h20" stroke="#B8892B" strokeWidth="2" />
            </>
          }
        />
      </figcaption>
      <div ref={ref} className="relative" style={{ height }}>
        {width > 0 ? (
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={
              projection
                ? `${score} runs after ${overNow.toFixed(1)} overs, projected to finish on ${projection.total}, likely between ${projection.low} and ${projection.high}.`
                : "Runs by over, compared with past innings."
            }
            className={`touch-pan-y transition-opacity ${stale ? "opacity-60" : ""}`}
            onPointerMove={onPointerMove}
            onPointerLeave={() => setHover(null)}
          >
            {Array.from({ length: Math.floor(yMax / step) + 1 }, (_, i) => i * step).map((runs) => (
              <g key={runs}>
                <path d={`M${left} ${y(runs)}H${width}`} stroke={runs === 0 ? "#A9B4C8" : "#E6EBF3"} />
                <text x={left - 8} y={y(runs) + 4} textAnchor="end" className="fill-slate text-[12px] tabular-nums">
                  {runs}
                </text>
              </g>
            ))}
            {overTicks.map((over) => (
              <text
                key={over}
                x={x(over)}
                y={height - bottom + 18}
                textAnchor="middle"
                className="fill-slate text-[12px] tabular-nums"
              >
                {over}
              </text>
            ))}
            <text x={(left + plotRight) / 2} y={height - 4} textAnchor="middle" className="fill-slate text-[12px]">
              Overs
            </text>
            <text x={finishLeft} y={height - bottom + 18} className="fill-slate text-[12px]">
              {compact ? "Finishes" : "Where similar"}
            </text>
            {compact ? null : (
              <text x={finishLeft} y={height - 6} className="fill-slate text-[12px]">
                innings finished
              </text>
            )}

            <path d={band} fill="#F6EDD6" />
            <path
              d={path(par.map((point) => [point.over, point.par]))}
              fill="none"
              stroke="#B8892B"
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {bins.map((bin, index) => {
              const barTop = y(bin.to + 1) + 1;
              const barHeight = Math.max(1, Math.min(24, y(bin.from) - y(bin.to + 1) - 2));
              const reached = target === undefined || bin.from >= target;
              return (
                <rect
                  key={bin.from}
                  x={finishLeft}
                  y={barTop}
                  width={(bin.count / biggestBin) * finishWidth}
                  height={barHeight}
                  rx={Math.min(3, barHeight / 2)}
                  fill={reached ? "#B8892B" : "#DDBF7C"}
                  opacity={hoverBin && hover?.index !== index ? 0.55 : 1}
                />
              );
            })}
            <path d={`M${finishLeft} ${top}V${height - bottom}`} stroke="#A9B4C8" />

            {target !== undefined ? (
              <g>
                <path d={`M${left} ${y(target)}H${width}`} stroke="#525D77" strokeWidth="1.5" strokeDasharray="6 4" />
                <text x={left + 6} y={y(target) - 6} className="fill-ink text-[13px] font-medium" {...HALO}>
                  Target {target}
                </text>
              </g>
            ) : null}

            {projection ? (
              <g>
                <path
                  d={`M${x(overNow)} ${y(score)}L${plotRight} ${y(projection.total)}`}
                  stroke="#B5213A"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  className="motion-safe:transition-[d] motion-safe:duration-300"
                />
                <path
                  d={`M${plotRight} ${y(projection.low)}V${y(projection.high)}`}
                  stroke="#B5213A"
                  strokeOpacity="0.28"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                <circle cx={plotRight} cy={y(projection.total)} r="5" fill="#B5213A" stroke="#fff" strokeWidth="2" />
                <text x={plotRight + 9} y={y(projection.total) + 5} className="score fill-ink text-[17px]" {...HALO}>
                  {projection.total}
                </text>
              </g>
            ) : null}
            <path
              d={path(known)}
              fill="none"
              stroke="#B5213A"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <circle cx={x(overNow)} cy={y(score)} r="6" fill="#B5213A" stroke="#fff" strokeWidth="2" />

            {hoverPar ? <path d={`M${x(hoverPar.over)} ${top}V${height - bottom}`} stroke="#525D77" /> : null}
          </svg>
        ) : null}
        {hoverPar ? (
          <Tooltip x={x(hoverPar.over)} y={top} flip={x(hoverPar.over) > width / 2}>
            <strong className="font-semibold">Par {hoverPar.par}</strong> after {plural(hoverPar.over, "over")}
            <br />
            <span className="text-slate">
              Middle half: {hoverPar.low} to {hoverPar.high}
            </span>
          </Tooltip>
        ) : null}
        {hoverBin ? (
          <Tooltip x={finishLeft - 4} y={y(hoverBin.to)} flip>
            <strong className="font-semibold">{plural(hoverBin.count, "innings", "innings")}</strong>
            <br />
            <span className="text-slate">
              finished on {hoverBin.from} to {hoverBin.to}
            </span>
          </Tooltip>
        ) : null}
      </div>
    </figure>
  );
}

const HALO = { stroke: "#fff", strokeWidth: 4, paintOrder: "stroke", strokeLinejoin: "round" } as const;

function LegendItem({ label, mark }: { label: string; mark: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg width="22" height="12" fill="none" aria-hidden="true">
        {mark}
      </svg>
      {label}
    </span>
  );
}

function Tooltip({ x, y, flip, children }: { x: number; y: number; flip: boolean; children: React.ReactNode }) {
  return (
    <div
      className="pointer-events-none absolute z-10 whitespace-nowrap rounded-md border border-line bg-white px-3 py-2 text-[13px] leading-5 shadow-md"
      style={{ left: x, top: y, transform: `translateX(${flip ? "calc(-100% - 10px)" : "10px"})` }}
    >
      {children}
    </div>
  );
}

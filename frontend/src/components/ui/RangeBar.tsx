interface RangeBarProps {
  low: number;
  high: number;
  total: number;
  score: number;
  max: number;
}

/** Runs already scored, the likely range still to come, and the projection inside it. For use on turf. */
export function RangeBar({ low, high, total, score, max }: RangeBarProps) {
  const at = (runs: number) => `${Math.min(100, (runs / max) * 100)}%`;
  return (
    <div>
      <div className="relative h-3 rounded-full bg-white/20" aria-hidden="true">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-white transition-[width] duration-300"
          style={{ width: at(score) }}
        />
        <div
          className="absolute inset-y-0 rounded-full bg-sun/50 transition-all duration-300"
          style={{ left: at(low), width: `calc(${at(high)} - ${at(low)})` }}
        />
        <div
          className="absolute -inset-y-1 w-1.5 -translate-x-1/2 rounded-full bg-sun transition-[left] duration-300"
          style={{ left: at(total) }}
        />
      </div>
      <div className="mt-2 flex justify-between gap-4 text-sm text-white">
        <span>{score} scored</span>
        <span>
          Likely {low} to {high}
        </span>
      </div>
    </div>
  );
}

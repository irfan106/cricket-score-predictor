import type { ParPoint } from "api/types";
import { binTotals } from "components/charts/InningsChart";

/** The chart's numbers as tables, for screen readers and anyone who wants to read values off. */
export function ChartData({ par, totals }: { par: ParPoint[]; totals: number[] }) {
  return (
    <details className="mt-3 text-sm">
      <summary className="inline-block cursor-pointer text-slate hover:text-ink">Show chart data</summary>
      <div className="mt-3 grid max-h-80 gap-8 overflow-y-auto rounded-md border border-line p-4 sm:grid-cols-2">
        <DataTable
          caption="Past innings by over"
          head={["Over", "Lower quarter", "Median", "Upper quarter"]}
          rows={par.slice(1).map((point) => [point.over, point.low, point.par, point.high])}
        />
        <DataTable
          caption="Where similar innings finished"
          head={["Final total", "Innings"]}
          rows={binTotals(totals).map((bin) => [`${bin.from} to ${bin.to}`, bin.count])}
        />
      </div>
    </details>
  );
}

function DataTable({ caption, head, rows }: { caption: string; head: string[]; rows: (string | number)[][] }) {
  return (
    <table className="w-full self-start text-left tabular-nums">
      <caption className="pb-2 text-left font-semibold">{caption}</caption>
      <thead className="text-slate">
        <tr>
          {head.map((label) => (
            <th key={label} className="pb-1 pr-3 font-normal">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row[0]} className="border-t border-line">
            {row.map((cell, index) => (
              <td key={index} className="py-1 pr-3">
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

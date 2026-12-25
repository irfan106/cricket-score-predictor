import type { TotalsSummary } from "api/types";
import { TeamBadge } from "components/ui/TeamBadge";

interface TotalsTableProps {
  label: string;
  rows: TotalsSummary[];
  /** Draw a badge beside each name. */
  teams?: boolean;
}

export function TotalsTable({ label, rows, teams = false }: TotalsTableProps) {
  const longest = Math.max(1, ...rows.map((row) => row.median_total));
  return (
    <table className="w-full self-start text-left">
      <thead className="text-[13px] text-slate">
        <tr className="border-b border-line">
          <th className="py-2 font-normal">{label}</th>
          <th className="w-[34%] py-2 font-normal">Median total</th>
          <th className="py-2 pl-4 text-right font-normal">Highest</th>
          <th className="hidden py-2 pl-4 text-right font-normal sm:table-cell">Lowest</th>
          <th className="py-2 pl-4 text-right font-normal">Innings</th>
        </tr>
      </thead>
      <tbody className="tabular-nums">
        {rows.map((row) => (
          <tr key={row.name} className="border-b border-line last:border-0">
            <th scope="row" className="py-2.5 pr-3 font-semibold leading-5">
              <span className="flex items-center gap-2.5">
                {teams ? <TeamBadge team={row.name} size={26} /> : null}
                {row.name}
              </span>
            </th>
            <td className="py-2.5 pr-3">
              <span className="flex items-center gap-2.5">
                <span className="score w-10 shrink-0 text-xl">{row.median_total}</span>
                <span className="h-2.5 flex-1">
                  <span
                    className="block h-full rounded-r-[4px] bg-turf"
                    style={{ width: `${(row.median_total / longest) * 100}%` }}
                  />
                </span>
              </span>
            </td>
            <td className="py-2.5 text-right">{row.highest}</td>
            <td className="hidden py-2.5 text-right sm:table-cell">{row.lowest}</td>
            <td className="py-2.5 text-right text-slate">{row.innings}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

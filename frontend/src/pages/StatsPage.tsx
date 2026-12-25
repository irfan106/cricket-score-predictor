import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";

import { getFormats, getFormatStats } from "api/client";
import { FormatTabs } from "components/predictor/FormatTabs";
import { TotalsTable } from "components/stats/TotalsTable";
import { formatCount } from "lib/formatting";
import { usePageTitle } from "lib/hooks";
import { FORMAT_NAMES, parseFormat } from "lib/match-state";

const MINIMUMS = [5, 10, 20, 50];

export default function StatsPage() {
  const format = parseFormat(useParams().format);
  usePageTitle(`${FORMAT_NAMES[format]} first-innings stats`);
  const [search, setSearch] = useState("");
  const [minimum, setMinimum] = useState(10);

  const formatsQuery = useQuery({ queryKey: ["formats"], queryFn: getFormats });
  const statsQuery = useQuery({ queryKey: ["format-stats", format], queryFn: () => getFormatStats(format) });
  const summary = formatsQuery.data?.find((item) => item.code === format);

  const needle = search.trim().toLowerCase();
  const visible = (rows: NonNullable<typeof statsQuery.data>["grounds"]) =>
    rows.filter(
      (row) => row.innings >= minimum && [row.name, ...row.aliases].some((name) => name.toLowerCase().includes(needle)),
    );

  return (
    <>
      <div className="turf-stripes text-white">
        <div className="page pb-9 pt-5">
          <FormatTabs selected={format} base="/stats" />
          <h1 className="heading mt-7 text-5xl sm:text-6xl">First-innings totals</h1>
          <p className="mt-3 text-lg">
            {summary
              ? `${formatCount(summary.innings_count)} ${FORMAT_NAMES[format]} innings. The median total is ${summary.median_total}.`
              : "By ground and by batting team."}
          </p>
        </div>
      </div>

      <div className="page py-8 lg:py-10">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,22rem)_15rem]">
          <input
            type="search"
            aria-label="Find a ground or team"
            placeholder="Find a ground or team"
            className="field"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select
            aria-label="Minimum innings"
            className="field"
            value={minimum}
            onChange={(event) => setMinimum(Number(event.target.value))}
          >
            {MINIMUMS.map((count) => (
              <option key={count} value={count}>
                At least {count} innings
              </option>
            ))}
          </select>
        </div>

        {statsQuery.isError ? (
          <p role="alert" className="mt-6 rounded-md bg-cherry-tint px-4 py-3">
            The stats could not load. {statsQuery.error.message}
          </p>
        ) : statsQuery.data ? (
          <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
            {[
              { title: "Grounds", label: "City", rows: visible(statsQuery.data.grounds), teams: false },
              { title: "Batting teams", label: "Team", rows: visible(statsQuery.data.teams), teams: true },
            ].map((table) => (
              <section key={table.title} className="panel min-w-0 p-5 sm:p-6">
                <h2 className="heading mb-3 text-3xl">{table.title}</h2>
                {table.rows.length ? (
                  <TotalsTable label={table.label} rows={table.rows} teams={table.teams} />
                ) : (
                  <p className="text-slate">Nothing matches. Try another name or a lower innings count.</p>
                )}
              </section>
            ))}
          </div>
        ) : (
          <p className="mt-6 text-slate">Loading stats…</p>
        )}
        <p className="mt-6 max-w-prose text-sm text-slate">
          {format === "Test" ? "" : "Rain-shortened innings are left out. "}
          Renamed teams and cities are counted together under their current name.
        </p>
      </div>
    </>
  );
}

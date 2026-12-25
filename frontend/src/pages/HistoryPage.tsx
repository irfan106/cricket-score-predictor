import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { clearPredictionHistory, deletePrediction, getPredictionHistory, setActualTotal } from "api/client";
import type { FormatCode, PredictionHistoryItem } from "api/types";
import { Icon } from "components/ui/Icon";
import { TeamBadge } from "components/ui/TeamBadge";
import { useToast } from "components/ui/Toast";
import { formatOvers, formatTimestamp, plural } from "lib/formatting";
import { usePageTitle } from "lib/hooks";
import { FORMAT_CODES, FORMAT_NAMES, predictorUrl } from "lib/match-state";
import { queryClient } from "lib/queryClient";

const LIMIT = 200;
const SORTS = {
  newest: "Newest first",
  highest: "Highest projection",
  miss: "Biggest miss",
} as const;
type Sort = keyof typeof SORTS;

/** Shared by the heading row and every history row, so they line up. */
const COLUMNS = "lg:grid-cols-[minmax(0,1fr)_9rem_9rem_15rem_7.5rem]";

const miss = (item: PredictionHistoryItem) =>
  item.actual_total === null ? null : item.actual_total - item.predicted_total;
const refresh = () => queryClient.invalidateQueries({ queryKey: ["prediction-history"] });

function downloadCsv(items: PredictionHistoryItem[]) {
  const columns = [
    "created_at",
    "format",
    "batting_team",
    "bowling_team",
    "city",
    "current_score",
    "wickets_out",
    "overs_completed",
    "balls_this_over",
    "last_five",
    "predicted_total",
    "predicted_low",
    "predicted_high",
    "actual_total",
  ] as const;
  const rows = items.map((item) =>
    columns.map((column) => `"${String(item[column] ?? "").replace(/"/g, '""')}"`).join(","),
  );
  const url = URL.createObjectURL(new Blob([[columns.join(","), ...rows].join("\r\n")], { type: "text/csv" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "cricket-projections.csv";
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function HistoryPage() {
  usePageTitle("Saved projections");
  const toast = useToast();
  const clearDialog = useRef<HTMLDialogElement>(null);
  const [format, setFormat] = useState<FormatCode | "all">("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("newest");

  const historyQuery = useQuery({
    queryKey: ["prediction-history", "all"],
    queryFn: () => getPredictionHistory(undefined, LIMIT),
  });
  const all = useMemo(() => historyQuery.data?.items ?? [], [historyQuery.data]);

  const items = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const matching = all.filter(
      (item) =>
        (format === "all" || item.format === format) &&
        `${item.batting_team} ${item.bowling_team} ${item.city}`.toLowerCase().includes(needle),
    );
    if (sort === "highest") {
      matching.sort((a, b) => b.predicted_total - a.predicted_total);
    } else if (sort === "miss") {
      matching.sort((a, b) => Math.abs(miss(b) ?? -1) - Math.abs(miss(a) ?? -1));
    }
    return matching;
  }, [all, format, search, sort]);

  const finished = items.filter((item) => item.actual_total !== null);
  const averageMiss = finished.reduce((total, item) => total + Math.abs(miss(item) ?? 0), 0) / finished.length;
  const inRange = finished.filter(
    (item) => item.actual_total! >= item.predicted_low && item.actual_total! <= item.predicted_high,
  ).length;

  const onError = (error: Error) => toast(error.message);
  const actualMutation = useMutation({
    mutationFn: ({ id, total }: { id: number; total: number | null }) => setActualTotal(id, total),
    onSuccess: async (_, { total }) => {
      await refresh();
      toast(total === null ? "Final total removed" : "Final total saved");
    },
    onError,
  });
  const deleteMutation = useMutation({
    mutationFn: deletePrediction,
    onSuccess: async () => {
      await refresh();
      toast("Projection deleted");
    },
    onError,
  });
  const clearMutation = useMutation({
    mutationFn: clearPredictionHistory,
    onSuccess: async () => {
      clearDialog.current?.close();
      await refresh();
      toast("History cleared");
    },
    onError,
  });

  return (
    <>
      <div className="turf-stripes text-white">
        <div className="page flex flex-wrap items-end justify-between gap-5 py-10">
          <div>
            <h1 className="heading text-5xl sm:text-6xl">Saved projections</h1>
            <p className="mt-3 max-w-prose text-lg">
              {finished.length
                ? `Average miss of ${plural(Math.round(averageMiss), "run")} over ${plural(finished.length, "finished innings", "finished innings")}. ${inRange} landed in the likely range.`
                : "When an innings ends, add its final total to see how close the projection was."}
            </p>
          </div>
          {all.length ? (
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-secondary"
                disabled={!items.length}
                onClick={() => downloadCsv(items)}
              >
                <Icon name="download" />
                Download CSV
              </button>
              <button type="button" className="btn-secondary" onClick={() => clearDialog.current?.showModal()}>
                Clear history
              </button>
            </div>
          ) : null}
        </div>
      </div>
      <div className="page py-8">
        {historyQuery.isError ? (
          <p role="alert" className="mt-8 rounded-md bg-cherry-tint px-4 py-3">
            Your history could not load. {historyQuery.error.message}
          </p>
        ) : historyQuery.isPending ? (
          <p className="mt-8 text-slate">Loading your saved projections…</p>
        ) : all.length === 0 ? (
          <div className="panel px-6 py-14">
            <h2 className="heading text-3xl">Nothing saved yet</h2>
            <p className="mt-2 max-w-prose text-slate">
              Open the predictor, enter an innings and choose “Save projection”. It will be listed here, in this browser
              only.
            </p>
            <Link to="/predict" className="btn-primary mt-6">
              Open the predictor
            </Link>
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_12rem]">
              <input
                type="search"
                aria-label="Search by team or city"
                placeholder="Search by team or city"
                className="field"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <select
                aria-label="Format"
                className="field"
                value={format}
                onChange={(event) => setFormat(event.target.value as FormatCode | "all")}
              >
                <option value="all">All formats</option>
                {FORMAT_CODES.map((code) => (
                  <option key={code} value={code}>
                    {FORMAT_NAMES[code]}
                  </option>
                ))}
              </select>
              <select
                aria-label="Sort"
                className="field"
                value={sort}
                onChange={(event) => setSort(event.target.value as Sort)}
              >
                {Object.entries(SORTS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {items.length === 0 ? (
              <p className="mt-8 text-slate">No saved projection matches. Try another team or format.</p>
            ) : (
              <>
                <div
                  aria-hidden="true"
                  className={`mt-7 hidden gap-x-6 px-5 pb-2 text-[13px] text-slate lg:grid ${COLUMNS}`}
                >
                  <span>Match</span>
                  <span>When saved</span>
                  <span>Projected</span>
                  <span>Final total</span>
                </div>
                <ul className="panel mt-6 divide-y divide-line lg:mt-0">
                  {items.map((item) => (
                    <HistoryRow
                      key={item.prediction_id}
                      item={item}
                      onActual={(total) => actualMutation.mutate({ id: item.prediction_id, total })}
                      onDelete={() => deleteMutation.mutate(item.prediction_id)}
                    />
                  ))}
                </ul>
              </>
            )}
            {all.length === LIMIT ? (
              <p className="mt-3 text-sm text-slate">Showing your latest {LIMIT} projections.</p>
            ) : null}
          </>
        )}

        <dialog
          ref={clearDialog}
          aria-labelledby="clear-title"
          className="w-[min(26rem,calc(100vw-2rem))] rounded-lg p-6 text-ink backdrop:bg-ink/40"
        >
          <h2 id="clear-title" className="heading text-2xl">
            Clear all saved projections?
          </h2>
          <p className="mt-2 text-slate">
            Every projection and final total saved in this browser will be deleted. This cannot be undone.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => clearDialog.current?.close()}>
              Keep them
            </button>
            <button
              type="button"
              className="btn bg-cherry text-white hover:bg-cherry/90"
              disabled={clearMutation.isPending}
              onClick={() => clearMutation.mutate()}
            >
              Clear history
            </button>
          </div>
        </dialog>
      </div>
    </>
  );
}

interface HistoryRowProps {
  item: PredictionHistoryItem;
  onActual: (total: number | null) => void;
  onDelete: () => void;
}

function HistoryRow({ item, onActual, onDelete }: HistoryRowProps) {
  const [draft, setDraft] = useState(item.actual_total === null ? "" : String(item.actual_total));
  const difference = miss(item);
  const match = `${item.batting_team} v ${item.bowling_team}`;

  function commit() {
    const total = draft.trim() === "" ? null : Number(draft);
    if (total !== item.actual_total) {
      onActual(total);
    }
  }

  return (
    <li className={`grid grid-cols-2 items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-5 ${COLUMNS}`}>
      <div className="col-span-2 flex min-w-0 items-center gap-3 lg:col-span-1">
        <TeamBadge team={item.batting_team} size={36} />
        <div className="min-w-0">
          <p className="font-semibold">{match}</p>
          <p className="text-sm text-slate">
            {FORMAT_NAMES[item.format]}, {item.city}. Saved {formatTimestamp(item.created_at)}
          </p>
        </div>
      </div>
      <p>
        <span className="score text-xl">
          {item.current_score}/{item.wickets_out}
        </span>
        <span className="block text-sm text-slate">
          after {formatOvers(item.overs_completed, item.balls_this_over)} overs
        </span>
      </p>
      <p>
        <span className="score text-xl">{item.predicted_total}</span>
        <span className="block text-sm text-slate">
          likely {item.predicted_low} to {item.predicted_high}
        </span>
      </p>
      <form
        className="flex items-center gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          commit();
        }}
      >
        <input
          type="number"
          inputMode="numeric"
          min={item.current_score}
          max={1500}
          aria-label={`Final total for ${match}`}
          placeholder="Final total"
          className="field score h-10 w-28 text-lg placeholder:text-[15px] placeholder:font-normal placeholder:tracking-normal"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
        />
        <span className="text-sm leading-5 text-slate">
          {difference === null
            ? null
            : difference === 0
              ? "Spot on"
              : `${plural(Math.abs(difference), "run")} ${difference > 0 ? "more" : "fewer"}`}
        </span>
      </form>
      <div className="flex justify-end gap-1">
        <Link to={predictorUrl(item)} className="btn-secondary h-9">
          Open
        </Link>
        <button
          type="button"
          className="btn-quiet h-9 px-2.5"
          aria-label={`Delete ${match}`}
          title="Delete"
          onClick={onDelete}
        >
          <Icon name="trash" />
        </button>
      </div>
    </li>
  );
}

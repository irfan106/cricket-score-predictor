import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";

import { createPrediction, getFormatDetail, getFormatStats } from "api/client";
import type { FormatDetail } from "api/types";
import { InningsChart } from "components/charts/InningsChart";
import { BallPad } from "components/predictor/BallPad";
import { ChartData } from "components/predictor/ChartData";
import { FormatTabs } from "components/predictor/FormatTabs";
import { MatchForm } from "components/predictor/MatchForm";
import { ScenarioTable } from "components/predictor/ScenarioTable";
import { Scoreboard } from "components/predictor/Scoreboard";
import { TargetPanel } from "components/predictor/TargetPanel";
import { Icon } from "components/ui/Icon";
import { useToast } from "components/ui/Toast";
import { formatCount } from "lib/formatting";
import { usePageTitle } from "lib/hooks";
import { useInnings } from "lib/innings";
import {
  ballsBowled,
  FORMAT_NAMES,
  parseFormat,
  predictorUrl,
  startingState,
  stateFromSearch,
  stateToSearch,
} from "lib/match-state";
import { queryClient } from "lib/queryClient";

export default function PredictPage() {
  const format = parseFormat(useParams().format);
  usePageTitle(`${FORMAT_NAMES[format]} predictor`);
  const detailQuery = useQuery({ queryKey: ["format-detail", format], queryFn: () => getFormatDetail(format) });

  if (detailQuery.data) {
    return <Workspace key={format} format={detailQuery.data} />;
  }
  return (
    <>
      <div className="turf-stripes">
        <div className="page min-h-[19rem] pt-5">
          <FormatTabs selected={format} base="/predict" />
        </div>
      </div>
      <div className="page min-h-[50vh] py-8">
        {detailQuery.isError ? (
          <LoadError message={detailQuery.error.message} onRetry={() => void detailQuery.refetch()} />
        ) : (
          <p className="text-slate">Loading teams and past innings…</p>
        )}
      </div>
    </>
  );
}

function Workspace({ format }: { format: FormatDetail }) {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [chosenTarget, setChosenTarget] = useState<number | null>(null);
  const innings = useInnings(() => stateFromSearch(searchParams, format.code), format.max_overs);
  const { state, settled, errors, isValid, projection, projectionQuery } = innings;

  // The address always holds the current match, so a reload, a bookmark or a shared link restores it.
  const search = stateToSearch(settled).toString();
  const currentSearch = searchParams.toString();
  useEffect(() => {
    if (search !== currentSearch) {
      setSearchParams(search, { replace: true, preventScrollReset: true });
    }
  }, [search, currentSearch, setSearchParams]);

  const statsQuery = useQuery({ queryKey: ["format-stats", format.code], queryFn: () => getFormatStats(format.code) });
  const ground = statsQuery.data?.grounds.find(
    (row) => row.name === settled.city || row.aliases.includes(settled.city),
  );

  const saveMutation = useMutation({
    mutationFn: () => createPrediction(state),
    onSuccess: () => {
      toast("Projection saved");
      void queryClient.invalidateQueries({ queryKey: ["prediction-history"] });
    },
    onError: (error) => toast(`Not saved. ${error.message}`),
  });

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${predictorUrl(state)}`);
      toast("Link copied");
    } catch {
      toast("Copying is blocked. Copy the link from the address bar.");
    }
  }

  const target = chosenTarget ?? (projection ? Math.ceil((projection.predicted_total + 1) / 10) * 10 : 0);

  return (
    <div>
      <div id="projection" className="turf-stripes">
        <div className="page pb-9 pt-5">
          <FormatTabs selected={format.code} base="/predict" />
          <div className={`mt-7 min-h-[11rem] ${isValid ? "" : "opacity-60"}`}>
            {projection ? (
              <Scoreboard
                state={settled}
                projection={projection}
                actions={
                  <>
                    <button
                      type="button"
                      className="btn-sun focus-visible:outline-white"
                      disabled={!isValid || saveMutation.isPending}
                      onClick={() => saveMutation.mutate()}
                    >
                      Save projection
                    </button>
                    <button
                      type="button"
                      className="btn border border-white/50 text-white hover:bg-white/15 focus-visible:outline-white"
                      onClick={() => void copyLink()}
                    >
                      <Icon name="link" />
                      Copy link
                    </button>
                  </>
                }
              />
            ) : projectionQuery.isError ? null : (
              <p className="text-white">Working out the projection…</p>
            )}
          </div>
        </div>
      </div>

      <div className="page grid items-start gap-6 py-6 lg:grid-cols-[22rem_minmax(0,1fr)] lg:py-8">
        <div className="panel space-y-7 p-5 sm:p-6">
          <MatchForm format={format} state={state} errors={errors} onChange={innings.change} />
          <div className="border-t border-line pt-6">
            <BallPad log={innings.log} disabled={!isValid} onBall={innings.addBall} onUndo={innings.undo} />
          </div>
          <button
            type="button"
            className="btn-quiet -ml-2"
            onClick={() => {
              innings.change(startingState(format.code));
              setChosenTarget(null);
            }}
          >
            Reset to the example
          </button>
        </div>

        <div className="min-w-0 space-y-6">
          {!isValid ? (
            <p role="alert" className="rounded-md bg-cherry-tint px-4 py-3">
              The innings details need a fix before this can update. Check the fields marked in red.
            </p>
          ) : projectionQuery.isError ? (
            <LoadError message={projectionQuery.error.message} onRetry={() => void projectionQuery.refetch()} />
          ) : null}
          {projection ? (
            <>
              <section className={`panel p-5 sm:p-6 ${isValid ? "" : "opacity-60"}`}>
                <h2 className="heading mb-4 text-3xl">How the innings compares</h2>
                <InningsChart
                  maxOvers={format.max_overs}
                  par={format.par_curve}
                  balls={ballsBowled(settled)}
                  score={settled.current_score}
                  lastFive={settled.last_five}
                  projection={{
                    total: projection.predicted_total,
                    low: projection.predicted_low,
                    high: projection.predicted_high,
                  }}
                  totals={projection.similar.totals}
                  target={target}
                  stale={projectionQuery.isPlaceholderData}
                />
                {format.code === "Test" ? (
                  <p className="mt-2 max-w-prose text-sm text-slate">
                    Totals are for the whole innings, which can run well past 90 overs. Test totals vary far more than
                    limited-overs ones, so treat the range as the answer.
                  </p>
                ) : null}
                <ChartData par={format.par_curve} totals={projection.similar.totals} />
              </section>
              <div className={`grid gap-6 xl:grid-cols-2 ${isValid ? "" : "opacity-60"}`}>
                <div className="panel p-5 sm:p-6">
                  <TargetPanel state={settled} projection={projection} target={target} onChange={setChosenTarget} />
                </div>
                <div className="panel p-5 sm:p-6">
                  <ScenarioTable projection={projection} />
                </div>
              </div>
              <p className="max-w-prose text-sm text-slate">
                {ground
                  ? `The median first-innings total in ${ground.name} is ${ground.median_total}, from ${formatCount(ground.innings)} innings. `
                  : ""}
                About 8 in 10 innings finish inside the likely range.{" "}
                <Link to="/about" className="link">
                  How accurate is this?
                </Link>
              </p>
            </>
          ) : null}
        </div>
      </div>

      {projection ? (
        <a
          href="#projection"
          className="sticky bottom-0 z-20 flex items-baseline justify-between gap-3 bg-turf-dark px-4 py-3 text-white sm:px-6 lg:hidden"
        >
          <span className="text-sm">
            {settled.current_score}/{settled.wickets_out}, projected
          </span>
          <span className="flex items-baseline gap-3">
            <span className="score text-3xl text-sun">{projection.predicted_total}</span>
            <span className="text-sm">
              {projection.predicted_low} to {projection.predicted_high}
            </span>
          </span>
        </a>
      ) : null}
    </div>
  );
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-cherry-tint px-4 py-3">
      <p>{message}</p>
      <button type="button" className="btn-secondary h-9" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

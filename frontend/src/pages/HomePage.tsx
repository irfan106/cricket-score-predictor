import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";

import { getFormatDetail, getFormats, getFormatStats, getPredictionHistory, getProjection } from "api/client";
import type { FormatCode } from "api/types";
import { InningsChart } from "components/charts/InningsChart";
import { BallDemo } from "components/home/BallDemo";
import { HeroWidget } from "components/home/HeroWidget";
import { InningsCard } from "components/home/InningsCard";
import { TotalsTable } from "components/stats/TotalsTable";
import { Ground } from "components/ui/Ground";
import { TeamBadge } from "components/ui/TeamBadge";
import { formatCount, formatOvers } from "lib/formatting";
import { usePageTitle } from "lib/hooks";
import { ballsBowled, predictorUrl, type MatchState } from "lib/match-state";

const EXAMPLES: { title: string; state: MatchState }[] = [
  {
    title: "Flying start",
    state: {
      format: "IPL",
      batting_team: "Sunrisers Hyderabad",
      bowling_team: "Rajasthan Royals",
      city: "Hyderabad",
      current_score: 71,
      wickets_out: 0,
      overs_completed: 6,
      balls_this_over: 0,
      last_five: 62,
    },
  },
  {
    title: "Top order gone",
    state: {
      format: "T20",
      batting_team: "Pakistan",
      bowling_team: "New Zealand",
      city: "Dubai",
      current_score: 46,
      wickets_out: 4,
      overs_completed: 8,
      balls_this_over: 0,
      last_five: 26,
    },
  },
  {
    title: "Wickets in hand",
    state: {
      format: "ODI",
      batting_team: "South Africa",
      bowling_team: "Sri Lanka",
      city: "Johannesburg",
      current_score: 214,
      wickets_out: 2,
      overs_completed: 36,
      balls_this_over: 0,
      last_five: 34,
    },
  },
  {
    title: "Grinding it out",
    state: {
      format: "Test",
      batting_team: "West Indies",
      bowling_team: "England",
      city: "Bridgetown",
      current_score: 143,
      wickets_out: 3,
      overs_completed: 52,
      balls_this_over: 0,
      last_five: 12,
    },
  },
];

const CHART_STATE = EXAMPLES[0].state;

export default function HomePage() {
  usePageTitle("First-innings score projections");
  const [format, setFormat] = useState<FormatCode>("IPL");

  const formatsQuery = useQuery({ queryKey: ["formats"], queryFn: getFormats });
  const detailQuery = useQuery({ queryKey: ["format-detail", "IPL"], queryFn: () => getFormatDetail("IPL") });
  const statsQuery = useQuery({ queryKey: ["format-stats", "IPL"], queryFn: () => getFormatStats("IPL") });
  const chartQuery = useQuery({
    queryKey: ["projection", CHART_STATE],
    queryFn: ({ signal }) => getProjection(CHART_STATE, signal),
  });
  const historyQuery = useQuery({
    queryKey: ["prediction-history", "home"],
    queryFn: () => getPredictionHistory(undefined, 3),
  });

  const inningsCount = (formatsQuery.data ?? []).reduce((total, item) => total + item.innings_count, 0);
  const recent = historyQuery.data?.items ?? [];
  const chart = chartQuery.data;

  return (
    <>
      <section className="turf-stripes relative">
        <div className="absolute inset-0 overflow-hidden">
          <Ground className="absolute left-[54%] top-1/2 hidden w-[72rem] max-w-none -translate-y-1/2 lg:block" />
        </div>
        <div className="page relative grid items-center gap-x-16 gap-y-9 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,33rem)] lg:py-20">
          <div className="text-white">
            <h1 className="heading text-[3.4rem] sm:text-[4.75rem] xl:text-[5.75rem]">
              What score are they heading for?
            </h1>
            <p className="mt-6 max-w-[42ch] text-lg leading-7 sm:text-xl sm:leading-8">
              Put in the score. Get a projected first-innings total, checked against
              {inningsCount ? ` ${formatCount(inningsCount)} ` : " thousands of "}
              real innings from the IPL, T20Is, ODIs and Tests.
            </p>
          </div>
          <HeroWidget format={format} onFormatChange={setFormat} />
        </div>
      </section>

      {recent.length > 0 ? (
        <section className="border-b border-line bg-white">
          <div className="page flex flex-wrap items-center gap-x-8 gap-y-2 py-4">
            <h2 className="font-semibold">Your saved innings</h2>
            {recent.map((item) => (
              <Link
                key={item.prediction_id}
                to={predictorUrl(item)}
                className="flex items-center gap-2 hover:text-turf"
              >
                <TeamBadge team={item.batting_team} size={24} />
                <span className="score text-lg">
                  {item.current_score}/{item.wickets_out}
                </span>
                <span className="text-sm text-slate">
                  after {formatOvers(item.overs_completed, item.balls_this_over)}, projected {item.predicted_total}
                </span>
              </Link>
            ))}
            <Link to="/history" className="link ml-auto text-sm">
              See all
            </Link>
          </div>
        </section>
      ) : null}

      <section className="page py-14 lg:py-20">
        <h2 className="heading text-4xl sm:text-5xl">Try one of these innings</h2>
        <p className="mt-3 text-lg text-slate">
          Made-up match situations, real projections. Open one and change anything.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {EXAMPLES.map((example) => (
            <InningsCard key={example.title} {...example} />
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="page grid items-center gap-x-16 gap-y-9 py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:py-24">
          <div>
            <h2 className="heading text-4xl sm:text-5xl">Watching live? Tap along.</h2>
            <p className="mt-4 max-w-[48ch] text-lg leading-7 text-slate">
              Add each ball as it is bowled and watch the projection move. Hit a six and it climbs. Lose a wicket and it
              drops. Tapped the wrong one? Undo it.
            </p>
            <Link to="/predict" className="btn-primary mt-7 h-12 px-6 text-base">
              Follow an innings
            </Link>
          </div>
          <BallDemo />
        </div>
      </section>

      <section className="page grid items-center gap-x-16 gap-y-9 py-14 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:py-24">
        <div className="panel min-h-[25rem] min-w-0 p-4 sm:p-6 lg:order-first">
          {detailQuery.data && chart ? (
            <InningsChart
              height={330}
              maxOvers={20}
              par={detailQuery.data.par_curve}
              balls={ballsBowled(CHART_STATE)}
              score={CHART_STATE.current_score}
              lastFive={CHART_STATE.last_five}
              projection={{ total: chart.predicted_total, low: chart.predicted_low, high: chart.predicted_high }}
              totals={chart.similar.totals}
            />
          ) : null}
        </div>
        <div className="order-first lg:order-last">
          <h2 className="heading text-4xl sm:text-5xl">See what happened to innings like it</h2>
          <p className="mt-4 max-w-[48ch] text-lg leading-7 text-slate">
            Every projection comes with the real innings that looked the same at that point, and where each of them
            finished. Set a target and see how many got there.
          </p>
          <Link to={predictorUrl(CHART_STATE)} className="btn-primary mt-7 h-12 px-6 text-base">
            Open this innings
          </Link>
        </div>
      </section>

      <section className="border-t border-line bg-white">
        <div className="page grid gap-x-16 gap-y-9 py-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:py-24">
          <div>
            <h2 className="heading text-4xl sm:text-5xl">Where the runs are in the IPL</h2>
            <p className="mt-4 max-w-[48ch] text-lg leading-7 text-slate">
              Median first-innings totals at the highest-scoring grounds, counting those with at least 20 innings.
            </p>
            <Link to="/stats" className="btn-primary mt-7 h-12 px-6 text-base">
              All grounds and teams
            </Link>
          </div>
          <TotalsTable
            label="Ground"
            rows={(statsQuery.data?.grounds ?? []).filter((row) => row.innings >= 20).slice(0, 6)}
          />
        </div>
      </section>
    </>
  );
}

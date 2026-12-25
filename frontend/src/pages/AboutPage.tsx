import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";

import { getFormats } from "api/client";
import { useToast } from "components/ui/Toast";
import { formatCount } from "lib/formatting";
import { usePageTitle } from "lib/hooks";
import { FORMAT_CODES, FORMAT_NAMES } from "lib/match-state";

const EMAIL = "ir.irfan106@gmail.com";
const STAGES = [
  { index: 2, label: "Quarter way" },
  { index: 5, label: "Halfway" },
  { index: 7, label: "Three quarters" },
  { index: 9, label: "Final overs" },
];

export default function AboutPage() {
  usePageTitle("How it works");
  const toast = useToast();
  const { hash } = useLocation();
  const formatsQuery = useQuery({ queryKey: ["formats"], queryFn: getFormats });
  const formats = FORMAT_CODES.flatMap((code) => formatsQuery.data?.filter((format) => format.code === code) ?? []);

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    }
  }, [hash, formatsQuery.data]);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(EMAIL);
      toast("Email address copied");
    } catch {
      toast("Copying is blocked. Select the address instead.");
    }
  }

  return (
    <>
      <div className="turf-stripes text-white">
        <div className="page py-10">
          <h1 className="heading max-w-[22ch] text-5xl sm:text-6xl">How it works, and how far to trust it</h1>
        </div>
      </div>
      <div className="page space-y-4 py-8">
        <Section title="What it looks at">
          <p>
            Each format has its own model, trained ball by ball on past first innings. It uses the two teams, the city,
            the score, wickets in hand, balls left, the run rate and runs from the last five overs.
          </p>
          <p>
            It does not know the players, the pitch, the weather or the toss. If a star batter is still in, you know
            something the model does not.
          </p>
        </Section>

        <Section title="How accurate it is">
          <p>
            We hid whole innings from the model, asked it to project them, then compared. This is the typical miss, in
            runs. It is wide early on and narrows as the innings goes.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[34rem] text-left text-ink">
              <thead className="text-[13px] text-slate">
                <tr className="border-b border-line">
                  <th className="py-2 font-normal">Format</th>
                  {STAGES.map((stage) => (
                    <th key={stage.label} className="py-2 text-right font-normal">
                      {stage.label}
                    </th>
                  ))}
                  <th className="py-2 text-right font-normal">Past innings</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {formats.map((format) => (
                  <tr key={format.code} className="border-b border-line">
                    <th scope="row" className="py-3 font-medium">
                      {FORMAT_NAMES[format.code]}
                    </th>
                    {STAGES.map((stage) => (
                      <td key={stage.label} className="py-3 text-right">
                        {Math.round(format.accuracy[stage.index].typical_miss)}
                      </td>
                    ))}
                    <td className="py-3 text-right">{formatCount(format.innings_count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {formatsQuery.isError ? <p>The accuracy figures could not load. Refresh the page to try again.</p> : null}
        </Section>

        <Section title="Reading the screen">
          <dl className="space-y-4">
            {[
              ["Likely range", "Where about 8 in 10 unseen innings finished, measured at the same stage."],
              ["Par", "The median score at this point across every past innings in the format."],
              [
                "Similar innings",
                "Real innings with a close score and within one wicket at the same point. The target percentage is a plain count of these, not a model output.",
              ],
              ["Next overs", "The model run again as if those overs had already happened."],
            ].map(([term, meaning]) => (
              <div key={term}>
                <dt className="font-semibold text-ink">{term}</dt>
                <dd>{meaning}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section title="Where it falls short">
          <p>It covers first innings only. It cannot tell you who will win or whether a chase will succeed.</p>
          <p>
            Test projections are rough. The model sees only the first 90 overs, and declarations and long partnerships
            swing totals by a hundred runs or more.
          </p>
          <p>
            When you tap balls in, runs from the last five overs are estimated, because the app does not know which
            older runs dropped out. Correct the number whenever you like.
          </p>
        </Section>

        <Section title="Your saved projections">
          <p>
            There is no account. Saved projections are tied to a cookie in this browser, so they will not appear on
            another device, and clearing your cookies removes your access to them.
          </p>
        </Section>

        <Section title="Contact" id="contact">
          <p>
            For a wrong number, include the format and the innings details, or use “Copy link” in the predictor and send
            that.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a href={`mailto:${EMAIL}`} className="link">
              {EMAIL}
            </a>
            <button type="button" className="btn-secondary h-9" onClick={() => void copyEmail()}>
              Copy address
            </button>
          </div>
        </Section>
      </div>
    </>
  );
}

function Section({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="panel grid gap-x-14 gap-y-4 p-5 sm:p-8 lg:grid-cols-[16rem_minmax(0,42rem)]">
      <h2 className="heading text-3xl">{title}</h2>
      <div className="min-w-0 space-y-4 text-base leading-7 text-slate">{children}</div>
    </section>
  );
}

import type { Projection, Scenario } from "api/types";
import { plural } from "lib/formatting";

const NAMES: Record<Scenario["code"], string> = {
  attack: "They attack",
  steady: "Same rate",
  one_wicket: "Lose a wicket",
  collapse: "Collapse",
};

export function ScenarioTable({ projection }: { projection: Projection }) {
  const { scenarios, scenario_overs: overs } = projection;
  return (
    <section aria-labelledby="scenario-heading">
      <h2 id="scenario-heading" className="heading text-3xl">
        What the next {overs} overs could do
      </h2>
      {scenarios.length === 0 ? (
        <p className="mt-4 text-slate">Fewer than {overs} overs are left, so there is nothing more to project.</p>
      ) : (
        <table className="mt-3 w-full text-left">
          <thead className="text-[13px] text-slate">
            <tr className="border-b border-line">
              <th className="py-2 font-normal">If</th>
              <th className="py-2 font-normal">Next {overs} overs</th>
              <th className="py-2 text-right font-normal">New total</th>
              <th className="py-2 pl-4 text-right font-normal">Change</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {scenarios.map((scenario) => (
              <tr key={scenario.code} className="border-b border-line last:border-0">
                <th scope="row" className="py-2.5 pr-3 font-medium">
                  {NAMES[scenario.code]}
                </th>
                <td className="py-2.5 pr-3 text-slate">
                  {plural(scenario.runs, "run")}
                  {scenario.wickets ? `, ${plural(scenario.wickets, "wicket")}` : ""}
                </td>
                <td className="py-2.5 text-right font-semibold">{scenario.predicted_total}</td>
                <td className="py-2.5 pl-4 text-right">
                  {scenario.change > 0 ? `+${scenario.change}` : scenario.change < 0 ? `−${-scenario.change}` : "0"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

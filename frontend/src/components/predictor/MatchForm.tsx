import type { FormatDetail } from "api/types";
import { Combobox } from "components/ui/Combobox";
import { Icon } from "components/ui/Icon";
import { NumberField } from "components/ui/NumberField";
import { lastFiveIsWholeInnings, type MatchErrors, type MatchState } from "lib/match-state";
import { groupTeams } from "lib/teams";

interface MatchFormProps {
  format: FormatDetail;
  state: MatchState;
  errors: MatchErrors;
  onChange: (changes: Partial<MatchState>) => void;
}

export function MatchForm({ format, state, errors, onChange }: MatchFormProps) {
  const teams = groupTeams(format.code, format.teams);
  const swap = () => onChange({ batting_team: state.bowling_team, bowling_team: state.batting_team });
  const wholeInnings = lastFiveIsWholeInnings(state);

  return (
    <div className="space-y-7">
      <fieldset className="grid gap-4">
        <legend className="sr-only">Match</legend>
        <Combobox
          label="Batting"
          value={state.batting_team}
          groups={teams}
          // Picking the other side's team means the user wants them the other way round.
          onChange={(team) => (team === state.bowling_team ? swap() : onChange({ batting_team: team }))}
        />
        <div className="relative">
          <button
            type="button"
            className="btn-quiet absolute -top-1.5 right-0 z-10 h-7 px-1.5 text-[13px]"
            onClick={swap}
          >
            <Icon name="swap" size={16} />
            Swap
          </button>
          <Combobox
            label="Bowling"
            value={state.bowling_team}
            groups={teams}
            error={errors.bowling_team}
            onChange={(team) => (team === state.batting_team ? swap() : onChange({ bowling_team: team }))}
          />
        </div>
        <Combobox
          label="City"
          value={state.city}
          groups={[{ options: format.cities }]}
          onChange={(city) => onChange({ city })}
        />
      </fieldset>

      <fieldset className="grid grid-cols-2 gap-x-3 gap-y-4">
        <legend className="sr-only">Score</legend>
        <NumberField
          label="Runs"
          value={state.current_score}
          error={errors.current_score}
          onChange={(current_score) => onChange({ current_score })}
        />
        <NumberField
          label="Wickets"
          value={state.wickets_out}
          max={10}
          error={errors.wickets_out}
          onChange={(wickets_out) => onChange({ wickets_out })}
        />
        <NumberField
          label="Overs bowled"
          value={state.overs_completed}
          max={format.max_overs}
          error={errors.overs_completed}
          onChange={(overs_completed) => onChange({ overs_completed })}
        />
        <NumberField
          label="Balls this over"
          value={state.balls_this_over}
          max={5}
          onChange={(balls_this_over) => onChange({ balls_this_over })}
        />
        <div className="col-span-2">
          <NumberField
            label="Runs in the last 5 overs"
            value={state.last_five}
            disabled={wholeInnings}
            error={errors.last_five}
            hint={wholeInnings ? "Same as the score until over 5." : undefined}
            onChange={(last_five) => onChange({ last_five })}
          />
        </div>
      </fieldset>
    </div>
  );
}

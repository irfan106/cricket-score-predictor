import { useEffect, useId, useState } from "react";

import { Icon } from "./Icon";

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  error?: string;
  hint?: string;
  disabled?: boolean;
}

export function NumberField({
  label,
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
  error,
  hint,
  disabled,
}: NumberFieldProps) {
  const id = useId();
  // Typing is kept separate from the value so the box can be empty for a moment.
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);

  const clamp = (next: number) => Math.min(max, Math.max(min, next));
  const note = error ?? hint;

  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          className="field score px-7 text-center text-lg sm:px-10 sm:text-xl disabled:bg-wash disabled:text-slate"
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={draft}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={note ? `${id}-note` : undefined}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            setDraft(event.target.value);
            if (event.target.value !== "" && Number.isFinite(event.target.valueAsNumber)) {
              onChange(clamp(Math.round(event.target.valueAsNumber)));
            }
          }}
          onBlur={() => setDraft(String(value))}
        />
        {disabled ? null : (
          <>
            <StepButton
              side="left"
              label={`Decrease ${label}`}
              disabled={value <= min}
              onClick={() => onChange(clamp(value - step))}
            />
            <StepButton
              side="right"
              label={`Increase ${label}`}
              disabled={value >= max}
              onClick={() => onChange(clamp(value + step))}
            />
          </>
        )}
      </div>
      {note ? (
        <p id={`${id}-note`} className={`mt-1.5 text-[13px] leading-5 ${error ? "text-cherry" : "text-slate"}`}>
          {note}
        </p>
      ) : null}
    </div>
  );
}

function StepButton({
  side,
  label,
  disabled,
  onClick,
}: {
  side: "left" | "right";
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`absolute inset-y-px flex w-7 sm:w-9 items-center justify-center text-slate hover:bg-turf-tint hover:text-ink disabled:pointer-events-none disabled:opacity-30 ${
        side === "left" ? "left-px rounded-l-[5px]" : "right-px rounded-r-[5px]"
      }`}
    >
      <Icon name={side === "left" ? "minus" : "plus"} size={16} />
    </button>
  );
}

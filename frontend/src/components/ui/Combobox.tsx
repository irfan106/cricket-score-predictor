import { useEffect, useId, useMemo, useRef, useState } from "react";

import type { OptionGroup } from "lib/teams";
import { Icon } from "./Icon";

interface ComboboxProps {
  label: string;
  value: string;
  groups: OptionGroup[];
  onChange: (value: string) => void;
  error?: string;
}

/** A select you can type into. Some lists here have 199 entries. */
export function Combobox({ label, value, groups, onChange, error }: ComboboxProps) {
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return groups
      .map((group) => ({ ...group, options: group.options.filter((option) => option.toLowerCase().includes(needle)) }))
      .filter((group) => group.options.length > 0);
  }, [groups, query]);
  const flat = useMemo(() => filtered.flatMap((group) => group.options), [filtered]);

  useEffect(() => {
    if (open) {
      listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
    }
  }, [active, open]);

  function show() {
    setQuery("");
    setActive(Math.max(0, groups.flatMap((group) => group.options).indexOf(value)));
    setOpen(true);
  }

  function choose(option: string | undefined) {
    if (option) {
      onChange(option);
    }
    setOpen(false);
    setQuery("");
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          className="field truncate pr-9"
          role="combobox"
          autoComplete="off"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && flat[active] ? `${id}-${active}` : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          placeholder={value || "Search"}
          title={value}
          value={open ? query : value}
          onClick={() => (open ? undefined : show())}
          onBlur={() => choose(undefined)}
          onChange={(event) => {
            setOpen(true);
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              if (!open) {
                show();
              } else if (flat.length) {
                setActive((active + (event.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length);
              }
            } else if (event.key === "Enter" && open) {
              event.preventDefault();
              choose(flat[active]);
            } else if (event.key === "Escape") {
              choose(undefined);
            }
          }}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate">
          <Icon name="chevron" size={16} />
        </span>
      </div>
      {open ? (
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          // Keep focus in the input, so a click on an option is not a blur first.
          onMouseDown={(event) => event.preventDefault()}
          className="absolute z-30 mt-1 max-h-72 w-full overflow-y-auto rounded-md border border-line bg-white py-1 shadow-[0_12px_32px_-8px_rgba(22,32,58,0.28)]"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-sm text-slate">No match for “{query}”. Check the spelling.</li>
          ) : null}
          {filtered.map((group, groupIndex) => {
            const offset = filtered.slice(0, groupIndex).reduce((total, item) => total + item.options.length, 0);
            return (
              <li key={group.label ?? "all"} role="presentation">
                {group.label ? <p className="px-3 pb-1 pt-2 text-[13px] text-slate">{group.label}</p> : null}
                <ul role="group" aria-label={group.label}>
                  {group.options.map((option, index) => (
                    <li
                      key={option}
                      id={`${id}-${offset + index}`}
                      role="option"
                      aria-selected={option === value}
                      data-active={offset + index === active}
                      onMouseMove={() => setActive(offset + index)}
                      onClick={() => choose(option)}
                      className={`flex cursor-pointer items-center justify-between px-3 py-1.5 ${
                        offset + index === active ? "bg-turf-tint" : ""
                      } ${option === value ? "font-semibold" : ""}`}
                    >
                      {option}
                      {option === value ? <Icon name="check" size={16} /> : null}
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[13px] leading-5 text-cherry">
          {error}
        </p>
      ) : null}
    </div>
  );
}

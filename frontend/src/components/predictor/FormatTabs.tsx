import { Link } from "react-router-dom";

import type { FormatCode } from "api/types";
import { FORMAT_CODES, FORMAT_NAMES } from "lib/match-state";

/** Format switcher for use on turf. Each page keeps its own base path. */
export function FormatTabs({ selected, base }: { selected: FormatCode; base: "/predict" | "/stats" }) {
  return (
    <nav aria-label="Match format" className="flex gap-1.5 overflow-x-auto py-1">
      {FORMAT_CODES.map((code) => (
        <Link
          key={code}
          to={`${base}/${code}`}
          aria-current={code === selected ? "page" : undefined}
          className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold focus-visible:outline-white ${
            code === selected ? "bg-white text-turf-dark" : "text-white hover:bg-white/15"
          }`}
        >
          {FORMAT_NAMES[code]}
        </Link>
      ))}
    </nav>
  );
}

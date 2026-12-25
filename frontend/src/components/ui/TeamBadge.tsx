import { useId } from "react";

import { teamStyle } from "lib/teams";

const SHIELD = "M4 3h32v21c0 9-7 14-16 19C11 38 4 33 4 24z";
const LIGHT_KITS = new Set(["#F7C600", "#FFCD00"]);

/** A shield in the team's kit colours with its short code. */
export function TeamBadge({ team, size = 40 }: { team: string; size?: number }) {
  const { code, main, accent } = teamStyle(team);
  const clip = useId();
  return (
    <svg width={size} height={size * 1.1} viewBox="0 0 40 46" aria-hidden="true" className="shrink-0">
      <clipPath id={clip}>
        <path d={SHIELD} />
      </clipPath>
      <g clipPath={`url(#${clip})`}>
        <path d="M0 0h40v46H0z" fill={main} />
        <path d="M0 33 40 25v21H0z" fill={accent} />
      </g>
      <path d={SHIELD} fill="none" stroke="#fff" strokeWidth="2" />
      {/* Below this size the letters are a smudge, and the name is always beside the badge. */}
      {size < 30 ? null : (
        <text
          x="20"
          y="21"
          textAnchor="middle"
          fill={LIGHT_KITS.has(main) ? "#13231B" : "#fff"}
          className="score"
          fontSize={code.length > 3 ? 12 : 15}
          style={{ fontWeight: 800 }}
        >
          {code}
        </text>
      )}
    </svg>
  );
}

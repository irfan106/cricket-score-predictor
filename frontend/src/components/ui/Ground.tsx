/** A cricket ground from above: boundary rope, inner circle and pitch. */
export function Ground({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 900 760" className={className} aria-hidden="true" fill="none">
      <defs>
        <pattern id="ground-mow" width="120" height="760" patternUnits="userSpaceOnUse" patternTransform="rotate(8)">
          <path d="M0 0h60v760H0z" fill="#27955A" />
          <path d="M60 0h60v760H60z" fill="#1F8850" />
        </pattern>
      </defs>
      <ellipse cx="450" cy="380" rx="440" ry="368" fill="#0C4F2A" fillOpacity="0.35" />
      <ellipse cx="450" cy="380" rx="424" ry="352" fill="url(#ground-mow)" />
      <ellipse cx="450" cy="380" rx="408" ry="336" stroke="#fff" strokeWidth="4" />
      <path
        d="M330 380a120 150 0 0 1 240 0 120 150 0 0 1-240 0z"
        transform="translate(-108 -81) scale(1.24 1.213)"
        stroke="#fff"
        strokeOpacity="0.75"
        strokeWidth="2.500"
        strokeDasharray="10 10"
      />
      <g transform="rotate(8 450 380)">
        <path d="M424 288h52v184h-52z" fill="#DCC48F" />
        <path d="M432 288h36v184h-36z" fill="#E8D5A8" />
        <path d="M418 312h64M418 448h64M430 300h40M430 460h40" stroke="#fff" strokeWidth="3" />
        <path d="M443 300h14M443 460h14" stroke="#7A5A22" strokeWidth="5" />
      </g>
    </svg>
  );
}

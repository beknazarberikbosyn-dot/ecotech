// Lithology hatching, drawn like a printed hydrogeological legend.
// Mounted once; every inline SVG on the page can reference these ids.
export function Patterns() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        <pattern id="pat-soil" width="10" height="10" patternUnits="userSpaceOnUse">
          <rect width="10" height="10" fill="var(--soil)" />
          <path d="M2 3l2 2M4 3l-2 2M7 7l2 2M9 7l-2 2" stroke="oklch(0.3 0.05 50)" strokeWidth="0.9" />
        </pattern>
        <pattern id="pat-loam" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="9" height="9" fill="var(--loam)" />
          <line x1="0" y1="0" x2="0" y2="9" stroke="oklch(0.55 0.09 75)" strokeWidth="1.1" />
        </pattern>
        <pattern id="pat-sand" width="12" height="12" patternUnits="userSpaceOnUse">
          <rect width="12" height="12" fill="var(--aquifer-soft)" />
          <circle cx="3" cy="3" r="1.1" fill="oklch(0.45 0.12 255)" />
          <circle cx="9" cy="8" r="0.9" fill="oklch(0.45 0.12 255)" />
        </pattern>
        <pattern id="pat-clay" width="16" height="8" patternUnits="userSpaceOnUse">
          <rect width="16" height="8" fill="var(--clay)" />
          <path d="M1 4h6M9 0.5h6M9 7.5h6" stroke="oklch(0.42 0.07 155)" strokeWidth="1.1" />
        </pattern>
        <pattern id="pat-waste" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
          <rect width="8" height="8" fill="oklch(0.55 0.03 60)" />
          <line x1="0" y1="0" x2="0" y2="8" stroke="oklch(0.3 0.03 60)" strokeWidth="2" />
        </pattern>
      </defs>
    </svg>
  );
}

export function Swatch({ id }: { id: "soil" | "loam" | "sand" | "clay" }) {
  return (
    <svg viewBox="0 0 26 14" aria-hidden="true">
      <rect width="26" height="14" fill={`url(#pat-${id})`} />
    </svg>
  );
}

import type { LevelReading } from "../data/region";

/** Depth-to-water by month, drawn downward like a well log: lower line = deeper water. */
export function LevelChart({ levels, label }: { levels: LevelReading[]; label: string }) {
  if (levels.length < 2) return null;
  const W = 520, H = 200, L = 40, R = 12, T = 14, Bm = 28;
  const vals = levels.map((l) => l.depthToWater);
  const lo = Math.floor(Math.min(...vals) - 0.5);
  const hi = Math.ceil(Math.max(...vals) + 0.5);
  const x = (i: number) => L + (i / (levels.length - 1)) * (W - L - R);
  const y = (v: number) => T + ((v - lo) / (hi - lo || 1)) * (H - T - Bm);
  const d = levels.map((l, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(l.depthToWater).toFixed(1)}`).join("");
  const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((_, i, a) => a.length < 7 || i % 2 === 0);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className="num">
      <rect x={L} y={T} width={W - L - R} height={H - T - Bm} fill="url(#pat-sand)" opacity="0.35" />
      {ticks.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--line)" />
          <text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--ink-2)">
            {v} м
          </text>
        </g>
      ))}
      <path d={`${d}L${x(levels.length - 1)},${H - Bm}L${x(0)},${H - Bm}Z`} fill="var(--aquifer)" opacity="0.12" />
      <path className="water-trace" pathLength="1" d={d} fill="none" stroke="var(--aquifer)" strokeWidth="2.4" strokeLinejoin="round" />
      {levels.map((l, i) => (
        <g key={l.month}>
          <circle cx={x(i)} cy={y(l.depthToWater)} r="3.2" fill="var(--paper)" stroke="var(--aquifer)" strokeWidth="1.8" />
          {(i % 2 === 0 || levels.length < 7) && (
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--ink-2)">
              {l.month.slice(5)}.{l.month.slice(2, 4)}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

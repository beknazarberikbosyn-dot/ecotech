// Geological cross-section I–I′: landfill upslope, contamination plume moving through
// the aquifer, wells downslope. The plume isolines plot in once, like a pen plotter.
import type { RiskLevel } from "../lib/risk";
import { useT } from "../i18n";

export type SectionWell = {
  id: string;
  x: number; // 0..800 in drawing units
  depth: number | null; // m, drawn proportionally; null = unknown, drawn at 15 m
  label: string;
  score: number | null;
  level: RiskLevel;
};

const W = 800;
const H = 720;

const surface = (x: number) => 196 + x * 0.075 + 7 * Math.sin(x / 58);
const soilBottom = (x: number) => surface(x) + 16;
const loamBottom = (x: number) => surface(x) + 112 - x * 0.03 + 6 * Math.sin(x / 41);
const waterTable = (x: number) => loamBottom(x) + 26 + 3 * Math.sin(x / 70);
const clayTop = (x: number) => 560 + 12 * Math.sin(x / 92) + x * 0.02;

function line(fn: (x: number) => number, from = 0, to = W, step = 10) {
  const pts: string[] = [];
  for (let x = from; x <= to; x += step) pts.push(`${x.toFixed(1)},${fn(x).toFixed(1)}`);
  return pts;
}

function band(top: (x: number) => number, bottom: (x: number) => number) {
  const a = line(top);
  const b = line(bottom).reverse();
  return `M${a.join("L")}L${b.join("L")}Z`;
}

/** Smooth closed curve through points (Catmull–Rom → cubic Bézier). */
function smoothClosed(pts: [number, number][]) {
  const n = pts.length;
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d + "Z";
}

/** Plume isoline: an egg stretched downslope from the landfill, kept inside the aquifer. */
function plume(reach: number, thickness: number) {
  const x0 = 96;
  const pts: [number, number][] = [];
  for (let i = 0; i < 18; i++) {
    const t = (i / 18) * Math.PI * 2;
    const x = x0 + reach / 2 + (reach / 2) * Math.cos(t);
    const mid = (waterTable(x) + clayTop(x)) / 2 - 6;
    const taper = 0.55 + 0.45 * (1 - (x - x0) / Math.max(reach, 1));
    const y = mid + thickness * taper * Math.sin(t) + (x - x0) * 0.05;
    pts.push([x, Math.min(Math.max(y, waterTable(x) + 6), clayTop(x) - 6)]);
  }
  return smoothClosed(pts);
}

const LEVEL_COLOR: Record<RiskLevel, string> = {
  unknown: "var(--paper-3)",
  low: "var(--risk-low)",
  elevated: "var(--risk-mid)",
  high: "var(--risk-high)",
};

export function CrossSection({
  wells,
  selected,
  onSelect,
  strength = 1,
  showLandfill = true,
  title,
  fit = "meet",
}: {
  wells: SectionWell[];
  selected?: string | null;
  onSelect?: (id: string) => void;
  strength?: number; // 0..1.4 scales the plume reach
  showLandfill?: boolean;
  title: string;
  fit?: "meet" | "slice";
}) {
  const { t } = useT();
  const isolines = [
    { v: 30, reach: 660 * strength, th: 92 },
    { v: 60, reach: 440 * strength, th: 66 },
    { v: 120, reach: 230 * strength, th: 40 },
  ].filter((i) => i.reach > 40);

  return (
    <svg className="xsec" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={fit === "slice" ? "xMidYMid slice" : "xMidYMax meet"} role="img" aria-label={title}>
      {/* sky: map paper with faint graticule */}
      <rect width={W} height={H} fill="var(--paper)" />
      {Array.from({ length: 9 }, (_, i) => (
        <line key={i} x1={i * 100} y1="0" x2={i * 100} y2={H} stroke="var(--line)" strokeWidth="0.6" />
      ))}

      {onSelect && (
        <g aria-hidden="true" pointerEvents="none">
          <circle cx="642" cy="110" r="59" fill="#efbd54" />
          <path fill="#c2deda" d="M0 132L102 88l92 53 64-23 99 21 89-45 115 47 82-25 69 19 88-40V310H0Z" />
          <path fill="#88b6af" d="M0 168Q114 111 220 162T450 159T650 172L800 138V300H0Z" />
          <path fill="#508a88" d="M0 188Q100 161 262 195T526 196Q636 158 800 203V300H0Z" />
          {[215, 233, 244, 392, 412, 436, 556, 569, 735, 755, 769].map((x, i) => (
            <g key={x} transform={`translate(${x} ${surface(x)}) scale(${0.65 + i % 3 * 0.18})`}>
              <path d="M0 0v-42" stroke="var(--ink)" strokeWidth="3" />
              <path d="M0 -66L-11 -34h5l-9 20H15L6 -34h5Z" fill="#174d52" />
            </g>
          ))}
          <g stroke="var(--ink)" strokeWidth="2" transform="translate(599 190)">
            <path d="M0 54V14L18 0l18 14v40Z" fill="var(--paper)" />
            <path d="M18 0h36l18 14H36Z" fill="#e8af4b" />
            <path d="M36 14h36v40H36Z" fill="#bad8d5" />
            <path d="M13 54V29h10v25M48 24h12v10H48Z" fill="var(--ink)" />
          </g>
        </g>
      )}
      {/* strata */}
      <path d={band(surface, soilBottom)} fill="url(#pat-soil)" />
      <path d={band(soilBottom, loamBottom)} fill="url(#pat-loam)" />
      <path d={band(loamBottom, clayTop)} fill="url(#pat-sand)" />
      <path d={band(clayTop, () => H + 4)} fill="url(#pat-clay)" />
      {[surface, soilBottom, loamBottom, clayTop].map((f, i) => (
        <path key={i} d={`M${line(f).join("L")}`} fill="none" stroke="var(--ink)" strokeWidth={i === 0 ? 2.2 : 1.2} />
      ))}
      {/* water table */}
      <path d={`M${line(waterTable).join("L")}`} fill="none" stroke="var(--aquifer)" strokeWidth="2" strokeDasharray="10 5" />

      {/* plume isolines */}
      {isolines.map((iso, i) => (
        <g key={iso.v}>
          <path className="iso" d={plume(iso.reach, iso.th)} pathLength={1} style={{ ["--len" as string]: 1, ["--d" as string]: `${0.25 + i * 0.35}s` }} />
          <text className="iso-label num" x={96 + iso.reach - 34} y={(waterTable(96 + iso.reach) + clayTop(96 + iso.reach)) / 2 + 4} style={{ ["--d" as string]: `${0.25 + i * 0.35}s` }}>
            {iso.v}
          </text>
        </g>
      ))}

      {/* flow arrows in the aquifer */}
      {[300, 520].map((x) => {
        const y = clayTop(x) - 26;
        return <path key={x} d={`M${x} ${y}h46m-9-6l9 6-9 6`} fill="none" stroke="var(--aquifer-deep)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />;
      })}

      {/* landfill mound */}
      {showLandfill && (
        <g>
          <path
            d={`M40 ${surface(40) + 1} C70 ${surface(70) - 52} 150 ${surface(150) - 62} 200 ${surface(200) + 1} Z`}
            fill="url(#pat-waste)"
            stroke="var(--ink)"
            strokeWidth="1.8"
          />
          <path d={`M112 ${surface(112) - 50}v-58`} stroke="var(--ink)" strokeWidth="1.4" />
          <rect x="80" y={surface(112) - 136} width="122" height="30" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.5" />
          <text x="141" y={surface(112) - 116} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--ink)">
            {t("legend.landfill")}
          </text>
        </g>
      )}

      {/* wells */}
      {wells.map((w) => {
        const top = surface(w.x);
        const bottom = Math.min(top + 120 + (w.depth ?? 15) * 8, clayTop(w.x) - 4);
        const pressed = selected === w.id;
        const tagW = 132;
        const tagX = Math.min(Math.max(w.x - tagW / 2, 8), W - tagW - 8);
        const tagY = top - 104;
        return (
          <g
            key={w.id}
            className="well-hit"
            role={onSelect ? "button" : undefined}
            tabIndex={onSelect ? 0 : undefined}
            aria-pressed={onSelect ? pressed : undefined}
            aria-label={`${w.label}: ${w.score ?? "—"}`}
            onClick={() => onSelect?.(w.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect?.(w.id);
              }
            }}
          >
            <rect x={w.x - 6} y={top} width="12" height={bottom - top} fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.6" />
            <rect x={w.x - 3} y={waterTable(w.x)} width="6" height={bottom - waterTable(w.x)} fill="var(--aquifer)" />
            <path d={`M${w.x - 14} ${top}h28`} stroke="var(--ink)" strokeWidth="2.4" />
            <path d={`M${w.x} ${top}V${tagY + 48}`} stroke="var(--ink)" strokeWidth="1.2" strokeDasharray="3 3" />
            <g className="well-tag">
              <rect className="well-tag-box" x={tagX} y={tagY} width={tagW} height="48" fill="var(--paper)" stroke="var(--ink)" strokeWidth={pressed ? 2.6 : 1.5} />
              <rect x={tagX} y={tagY} width="10" height="48" fill={LEVEL_COLOR[w.level]} />
              <text x={tagX + 20} y={tagY + 19} fontSize="12.5" fontWeight="600" fill="var(--ink-2)">
                {w.label.length > 17 ? w.label.slice(0, 16) + "…" : w.label}
              </text>
              <text x={tagX + 20} y={tagY + 40} fontSize="18" fontWeight="800" fill="var(--ink)" className="num">
                {w.score ?? "—"}
                <tspan fontSize="11" fontWeight="600" fill="var(--ink-3)" dx="4">
                  / 100
                </tspan>
              </text>
            </g>
            {/* generous invisible hit area for thumbs */}
            <rect x={tagX - 4} y={tagY - 4} width={tagW + 8} height={bottom - tagY + 8} fill="transparent" />
          </g>
        );
      })}

      {/* section ends */}
      <text x="14" y="40" fontSize="22" fontWeight="800" fill="var(--ink)">I</text>
      <text x={W - 30} y="40" fontSize="22" fontWeight="800" fill="var(--ink)">I′</text>
      {/* depth scale */}
      <g fontSize="11" fill="var(--ink-2)" fontWeight="600">
        {[0, 10, 20, 30, 40].map((m, i) => (
          <g key={m}>
            <line x1={W - 18} x2={W} y1={surface(W) + i * 88} y2={surface(W) + i * 88} stroke="var(--ink)" strokeWidth="1.2" />
            <text x={W - 22} y={surface(W) + i * 88 + 4} textAnchor="end" className="num">
              {m} м
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

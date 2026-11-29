// Offline survey-sheet rendition of the sample map: IDW isolines + wells + sources.
// Pure SVG, no tiles, so it renders on the landing page even without network.
import { useMemo } from "react";
import { idwGrid, isoSegments } from "../lib/contours";
import { useAllSamples, useScores, useSources } from "../lib/data";
import type { RiskLevel } from "../lib/risk";
import { useT } from "../i18n";

const B = { south: 51.03, west: 71.31, north: 51.115, east: 71.5 };
const W = 640;
const H = 480;

const px = (lon: number) => ((lon - B.west) / (B.east - B.west)) * W;
const py = (lat: number) => H - ((lat - B.south) / (B.north - B.south)) * H;

const COLOR: Record<RiskLevel, string> = { low: "var(--risk-low)", elevated: "var(--risk-mid)", high: "var(--risk-high)" };

export function MiniMap() {
  const { t } = useT();
  const all = useAllSamples();
  const scores = useScores();
  const sources = useSources();
  const iso = useMemo(() => {
    const g = idwGrid(all.map((s) => ({ lat: s.lat, lon: s.lon, value: s.particlesPerL })), B, 40, 54);
    return [30, 60, 120].map((lv) => ({
      lv,
      d: isoSegments(g, lv)
        .map(([a, b]) => `M${px(a.lon).toFixed(1)},${py(a.lat).toFixed(1)}L${px(b.lon).toFixed(1)},${py(b.lat).toFixed(1)}`)
        .join(""),
    }));
  }, [all]);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t("map.title")} style={{ width: "100%", height: "100%" }}>
      <rect width={W} height={H} fill="var(--paper)" />
      {/* graticule */}
      {Array.from({ length: 7 }, (_, i) => (
        <line key={"v" + i} x1={(i * W) / 6} y1="0" x2={(i * W) / 6} y2={H} stroke="var(--line)" strokeWidth="0.7" />
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <line key={"h" + i} x1="0" y1={(i * H) / 4} x2={W} y2={(i * H) / 4} stroke="var(--line)" strokeWidth="0.7" />
      ))}
      {/* Esil, schematically along the north edge */}
      <path d={`M0 ${py(51.112)} C${W * 0.3} ${py(51.104)} ${W * 0.55} ${py(51.116)} ${W} ${py(51.108)}`} fill="none" stroke="var(--aquifer)" strokeWidth="5" opacity="0.8" />
      {iso.map((l, i) => (
        <path key={l.lv} d={l.d} fill="none" stroke="var(--isoline)" strokeWidth={1 + i * 0.5} opacity={0.55 + i * 0.15} />
      ))}
      {sources
        .filter((s) => !s.live)
        .map((s) => (
          <g key={s.id} transform={`translate(${px(s.lon) - 10},${py(s.lat) - 10})`}>
            <rect width="20" height="20" fill={s.kind === "landfill" ? "url(#pat-waste)" : s.kind === "farmland" ? "url(#pat-loam)" : "var(--paper-3)"} stroke="var(--ink)" strokeWidth="1.5" />
          </g>
        ))}
      {all.map((s) => {
        const r = scores.get(s.id);
        return <circle key={s.id} cx={px(s.lon)} cy={py(s.lat)} r={s.mine ? 7 : 4.5} fill={r ? COLOR[r.level] : "var(--ink)"} stroke="var(--ink)" strokeWidth="1.2" />;
      })}
      <rect x="0.75" y="0.75" width={W - 1.5} height={H - 1.5} fill="none" stroke="var(--ink)" strokeWidth="1.5" />
    </svg>
  );
}

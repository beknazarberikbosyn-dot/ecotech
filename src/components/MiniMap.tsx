// Offline survey-sheet rendition of the sample map: IDW isolines + wells + sources.
// Pure SVG, no tiles, so it renders on the landing page even without network.
import { useMemo } from "react";
import { idwGrid, isoSegments } from "../lib/contours";
import { useAllSamples, useScores, useSources } from "../lib/data";
import type { RiskLevel } from "../lib/risk";
import type { Mode, Sample } from "../data/region";
import { useT } from "../i18n";

const DEMO_BOUNDS = { south: 51.03, west: 71.31, north: 51.115, east: 71.5 };
const W = 640;
const H = 480;

/** Frame around real samples, at least ~2 km wide, with the map's own aspect ratio. */
function boundsOf(pts: Sample[]) {
  const lats = pts.map((p) => p.lat), lons = pts.map((p) => p.lon);
  const cy = (Math.min(...lats) + Math.max(...lats)) / 2, cx = (Math.min(...lons) + Math.max(...lons)) / 2;
  const kx = Math.cos((cy * Math.PI) / 180);
  const h = Math.max(0.01, (Math.max(...lats) - Math.min(...lats)) * 0.62, (Math.max(...lons) - Math.min(...lons)) * 0.62 * kx * (H / W));
  const w = (h * W) / H / kx;
  return { south: cy - h, north: cy + h, west: cx - w, east: cx + w };
}

const COLOR: Record<RiskLevel, string> = { unknown: "var(--paper-3)", low: "var(--risk-low)", elevated: "var(--risk-mid)", high: "var(--risk-high)" };

export function MiniMap({ mode, samples }: { mode?: Mode; samples?: Sample[] }) {
  const { t } = useT();
  const set = useAllSamples(mode);
  const all = samples ?? set;
  const scores = useScores(mode);
  const sources = useSources(mode);
  const demo = !all.length || all.some((s) => s.mode === "demo");
  const B = useMemo(() => (demo ? DEMO_BOUNDS : boundsOf(all)), [demo, all]);
  const px = (lon: number) => ((lon - B.west) / (B.east - B.west)) * W;
  const py = (lat: number) => H - ((lat - B.south) / (B.north - B.south)) * H;
  const iso = useMemo(() => {
    const pts = all.filter((s) => s.particlesPerL != null).map((s) => ({ lat: s.lat, lon: s.lon, value: s.particlesPerL! }));
    if (pts.length < 4) return [];
    const g = idwGrid(pts, B, 40, 54);
    const x = (lon: number) => (((lon - B.west) / (B.east - B.west)) * W).toFixed(1);
    const y = (lat: number) => (H - ((lat - B.south) / (B.north - B.south)) * H).toFixed(1);
    return [30, 60, 120].map((lv) => ({
      lv,
      d: isoSegments(g, lv)
        .map(([a, b]) => `M${x(a.lon)},${y(a.lat)}L${x(b.lon)},${y(b.lat)}`)
        .join(""),
    }));
  }, [all, B]);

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
      {demo && <path d={`M0 ${py(51.112)} C${W * 0.3} ${py(51.104)} ${W * 0.55} ${py(51.116)} ${W} ${py(51.108)}`} fill="none" stroke="var(--aquifer)" strokeWidth="5" opacity="0.8" />}
      {iso.map((l, i) => (
        <path key={l.lv} d={l.d} fill="none" stroke="var(--isoline)" strokeWidth={1 + i * 0.5} opacity={0.55 + i * 0.15} />
      ))}
      {sources
        .filter((s) => s.lat > B.south && s.lat < B.north && s.lon > B.west && s.lon < B.east)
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

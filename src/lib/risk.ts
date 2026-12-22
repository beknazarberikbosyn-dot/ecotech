// Well risk with an explanation of every point. Two INDEPENDENT mechanisms:
//   1. Alerts  — each reading against its own sanitary limit. A critical alert makes the
//                verdict "high" whatever the total is.
//   2. Index   — 0–100 over the factors that could actually be assessed, for comparing wells.
// Missing readings are never filled in. Without the key readings there is no verdict.
//
// Visible particles have no legal limit (ПДК), so that part is RELATIVE: where does this well
// sit among its neighbours. Nitrates, hardness and pH do have sanitary limits.
// NOTE: limits and weights must be validated with a sanitary specialist before field use.
import { distKm } from "./geo";
import { clamp } from "./rng";
import type { Readings, Sample, Source } from "../data/region";
import { rankSources, type RankedSource } from "./sources";
import { isUpslope, type Terrain } from "./terrain";

export const LIMITS = {
  nitrate: 45, // mg/L NO3, sanitary limit for drinking water (KZ / EAEU)
  hardness: 7, // mmol/L
  phLow: 6,
  phHigh: 9,
};

export type MeasureKey = keyof Readings;
export const MEASURES: MeasureKey[] = ["particlesPerL", "nitrate", "hardness", "ph"];
/** Without these there is no overall verdict. */
export const KEY_MEASURES: MeasureKey[] = ["particlesPerL", "nitrate"];
/** Fewer neighbours than this and particles cannot be compared. */
export const MIN_NEIGHBOURS = 5;

export type FactorKey = "particles" | "nitrate" | "source" | "chem" | "depth";

export type Factor = {
  key: FactorKey;
  points: number;
  max: number;
  /** false = no data for this factor; it is excluded from the index, not counted as zero */
  assessed: boolean;
  /** values for the i18n template */
  vars: Record<string, string | number>;
};

export type Alert = { key: "nitrate" | "ph" | "hardness"; severity: "critical" | "warning"; value: number; limit: string };

export type RiskLevel = "low" | "elevated" | "high" | "unknown";

export type Risk = {
  score: number | null; // null = not enough data for an index
  level: RiskLevel;
  alerts: Alert[];
  factors: Factor[]; // assessed first, then by points
  percentile: number | null; // particles vs neighbours, 0..1; null = not comparable
  neighbours: number;
  measured: MeasureKey[];
  missing: MeasureKey[];
  completeness: number; // 0..100
};

export function percentileAmong(value: number, values: number[]) {
  if (!values.length) return 0.5;
  const below = values.filter((v) => v < value).length;
  const equal = values.filter((v) => v === value).length;
  return (below + equal / 2) / values.length;
}

export function levelOf(score: number): RiskLevel {
  return score >= 60 ? "high" : score >= 35 ? "elevated" : "low";
}

/** Every measured reading against its own limit, independent of the total. */
export function checkLimits(r: Readings): Alert[] {
  const out: Alert[] = [];
  if (r.nitrate != null && r.nitrate > LIMITS.nitrate) out.push({ key: "nitrate", severity: "critical", value: r.nitrate, limit: `${LIMITS.nitrate}` });
  if (r.ph != null && (r.ph < LIMITS.phLow || r.ph > LIMITS.phHigh)) out.push({ key: "ph", severity: "critical", value: r.ph, limit: `${LIMITS.phLow}–${LIMITS.phHigh}` });
  if (r.hardness != null && r.hardness > LIMITS.hardness) out.push({ key: "hardness", severity: "warning", value: r.hardness, limit: `${LIMITS.hardness}` });
  return out;
}

export function assessRisk(r: Sample, all: Sample[], sources: Source[], terrain: Terrain, ranked: RankedSource[] = rankSources(sources, all, terrain)): Risk {
  const measured = MEASURES.filter((k) => r[k] != null);
  const missing = MEASURES.filter((k) => r[k] == null);
  const alerts = checkLimits(r);

  // Particles: half local (3 km), half area-wide (10 km), so a cluster of bad wells still reads as bad.
  const others = all.filter((s) => s.id !== r.id && s.particlesPerL != null).map((s) => ({ v: s.particlesPerL!, d: distKm(s, r) }));
  const area = others.filter((s) => s.d <= 10);
  const near = others.filter((s) => s.d <= 3);
  const pool = near.length >= MIN_NEIGHBOURS ? near : area;
  const pct =
    r.particlesPerL == null || pool.length < MIN_NEIGHBOURS
      ? null
      : 0.5 * percentileAmong(r.particlesPerL, pool.map((s) => s.v)) + 0.5 * percentileAmong(r.particlesPerL, area.map((s) => s.v));

  const nearSources = ranked
    .map((s) => ({ ...s, d: distKm(s.source, r) }))
    .filter((s) => s.d < 4.5 && s.index != null && isUpslope(terrain, s.source, r) !== false)
    .sort((a, b) => b.index! * Math.exp(-b.d / 3) - a.index! * Math.exp(-a.d / 3));
  const src = nearSources[0];
  const sourceKnown = ranked.some((s) => s.index != null && distKm(s.source, r) < 15);

  const hardOver = r.hardness == null ? 0 : clamp((r.hardness - LIMITS.hardness) / 4, 0, 1);
  const phOff = r.ph == null ? 0 : r.ph < 6.5 ? clamp((6.5 - r.ph) / 0.8, 0, 1) : r.ph > 8.5 ? clamp((r.ph - 8.5) / 0.8, 0, 1) : 0;

  const factors: Factor[] = [
    {
      key: "particles",
      max: 35,
      assessed: pct != null,
      points: pct == null ? 0 : Math.round(35 * clamp((pct - 0.2) / 0.6, 0, 1)),
      vars: { n: r.particlesPerL ?? "—", pct: pct == null ? "—" : Math.round(pct * 100), k: pool.length },
    },
    {
      key: "nitrate",
      max: 30,
      assessed: r.nitrate != null,
      points: r.nitrate == null ? 0 : Math.round(30 * clamp((r.nitrate - 10) / (LIMITS.nitrate - 10), 0, 1)),
      vars: { v: r.nitrate ?? "—", lim: LIMITS.nitrate },
    },
    {
      key: "source",
      max: 15,
      assessed: sourceKnown,
      points: src ? Math.round(15 * clamp((src.index! / 100) * Math.exp(-src.d / 3) * 2.2, 0, 1)) : 0,
      vars: src ? { id: src.source.id, d: src.d.toFixed(1), idx: src.index! } : { id: "", d: "—", idx: 0 },
    },
    {
      key: "chem",
      max: 10,
      assessed: r.hardness != null || r.ph != null,
      points: Math.round(10 * Math.max(hardOver, phOff)),
      vars: { h: r.hardness ?? "—", hl: LIMITS.hardness, ph: r.ph ?? "—" },
    },
    {
      key: "depth",
      max: 10,
      assessed: r.wellDepth != null,
      points: r.wellDepth == null ? 0 : Math.round(10 * clamp((18 - r.wellDepth) / 12, 0, 1)),
      vars: { d: r.wellDepth ?? "—" },
    },
  ];
  factors.sort((a, b) => Number(b.assessed) - Number(a.assessed) || b.points - a.points);

  const enough = KEY_MEASURES.every((k) => r[k] != null);
  const known = factors.filter((f) => f.assessed);
  const max = known.reduce((s, f) => s + f.max, 0);
  const score = enough && max ? Math.round((100 * known.reduce((s, f) => s + f.points, 0)) / max) : null;

  // Priority: critical limit → missing key data → limit warning → index.
  let level: RiskLevel;
  if (alerts.some((a) => a.severity === "critical")) level = "high";
  else if (score == null) level = "unknown";
  else {
    level = levelOf(score);
    if (level === "low" && alerts.length) level = "elevated";
  }

  return {
    score,
    level,
    alerts,
    factors,
    percentile: pct,
    neighbours: pool.length,
    measured,
    missing,
    completeness: Math.round((100 * measured.length) / MEASURES.length),
  };
}

/** Risk of every sample in ONE data set (never call it with demo and real samples together). */
export function scoreAll(all: Sample[], sources: Source[], terrain: Terrain) {
  const ranked = rankSources(sources, all, terrain);
  return new Map(all.map((s) => [s.id, assessRisk(s, all, sources, terrain, ranked)]));
}

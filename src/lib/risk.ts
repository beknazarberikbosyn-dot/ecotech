// Well risk index 0–100 with an explanation of every point.
// Microplastics have no legal limit (ПДК), so that part is RELATIVE: where does this well
// sit among its neighbours within 3 km. Nitrates, hardness and pH do have sanitary limits.
import { distKm } from "./geo";
import { clamp } from "./rng";
import type { Sample, Source } from "../data/region";
import { rankSources } from "./sources";

export const LIMITS = {
  nitrate: 45, // mg/L NO3, sanitary limit for drinking water (KZ / EAEU)
  hardness: 7, // mmol/L
  phLow: 6,
  phHigh: 9,
};

export type FactorKey = "particles" | "nitrate" | "source" | "chem" | "depth";

export type Factor = {
  key: FactorKey;
  points: number;
  max: number;
  /** values for the i18n template */
  vars: Record<string, string | number>;
};

export type RiskLevel = "low" | "elevated" | "high";

export type Risk = {
  score: number;
  level: RiskLevel;
  factors: Factor[]; // sorted by points, desc
  percentile: number; // particles vs neighbours, 0..1
  neighbours: number;
};

export type Reading = Pick<Sample, "lat" | "lon" | "particlesPerL" | "nitrate" | "hardness" | "ph" | "wellDepth">;

export function percentileAmong(value: number, values: number[]) {
  if (!values.length) return 0.5;
  const below = values.filter((v) => v < value).length;
  const equal = values.filter((v) => v === value).length;
  return (below + equal / 2) / values.length;
}

export function levelOf(score: number): RiskLevel {
  return score >= 60 ? "high" : score >= 35 ? "elevated" : "low";
}

export function assessRisk(r: Reading, all: Sample[], sources: Source[]): Risk {
  const near = all.filter((s) => distKm(s, r) <= 3 && !(s.lat === r.lat && s.lon === r.lon));
  const pool = near.length >= 5 ? near : all;
  // Half local (neighbours within 3 km), half area-wide: a cluster of bad wells must still read as bad.
  const pct =
    0.5 * percentileAmong(r.particlesPerL, pool.map((s) => s.particlesPerL)) +
    0.5 * percentileAmong(r.particlesPerL, all.map((s) => s.particlesPerL));

  const particles = Math.round(35 * clamp((pct - 0.2) / 0.6, 0, 1));
  const nitrate = Math.round(30 * clamp((r.nitrate - 10) / (LIMITS.nitrate - 10), 0, 1));

  const ranked = rankSources(sources, all);
  const upstream = ranked
    .map((s) => ({ ...s, d: distKm(s.source, r) }))
    .filter((s) => s.d < 4.5)
    .sort((a, b) => b.index * Math.exp(-b.d / 3) - a.index * Math.exp(-a.d / 3))[0];
  const source = upstream ? Math.round(15 * clamp((upstream.index / 100) * Math.exp(-upstream.d / 3) * 2.2, 0, 1)) : 0;

  const hardOver = clamp((r.hardness - LIMITS.hardness) / 4, 0, 1);
  const phOff = r.ph < 6.5 ? clamp((6.5 - r.ph) / 0.8, 0, 1) : r.ph > 8.5 ? clamp((r.ph - 8.5) / 0.8, 0, 1) : 0;
  const chem = Math.round(10 * Math.max(hardOver, phOff));
  const depth = Math.round(10 * clamp((18 - r.wellDepth) / 12, 0, 1));

  const factors: Factor[] = [
    { key: "particles", points: particles, max: 35, vars: { n: r.particlesPerL, pct: Math.round(pct * 100), k: pool.length } },
    { key: "nitrate", points: nitrate, max: 30, vars: { v: r.nitrate, lim: LIMITS.nitrate } },
    {
      key: "source",
      points: source,
      max: 15,
      vars: upstream ? { id: upstream.source.id, d: upstream.d.toFixed(1), idx: upstream.index } : { id: "", d: "—", idx: 0 },
    },
    { key: "chem", points: chem, max: 10, vars: { h: r.hardness, hl: LIMITS.hardness, ph: r.ph } },
    { key: "depth", points: depth, max: 10, vars: { d: r.wellDepth } },
  ];
  factors.sort((a, b) => b.points - a.points);
  const score = clamp(factors.reduce((s, f) => s + f.points, 0), 0, 100);
  return { score, level: levelOf(score), factors, percentile: pct, neighbours: pool.length };
}

/** Quick per-sample score for colouring the map (same model, cached sources ranking). */
export function scoreAll(all: Sample[], sources: Source[]) {
  return new Map(all.map((s) => [s.id, assessRisk(s, all, sources)]));
}

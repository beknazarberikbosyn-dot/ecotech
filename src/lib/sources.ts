// Source suspicion index 0–100: a HYPOTHESIS ranking, "which nearby object fits the pattern best".
// It is a spatial correlation, not proof of cause, so every index carries a confidence level.
// Three transparent components, each 0..1:
//   gradient  — do concentrations FALL as you move away from the source? (−Pearson r of distance vs. load)
//   upstream  — what share of the high-load wells within reach sit downslope of it?
//   proximity — load-weighted closeness of wells to the source
// index = 100 · (0.45·gradient + 0.30·upstream + 0.25·proximity)
// The weights are expert guesses, not calibrated on field data. Without terrain heights the
// upstream part is dropped and the other two are re-weighted.
// Load depends on the source type: particles for landfills / industry, nitrates for fields / livestock.
import { distKm } from "./geo";
import { clamp } from "./rng";
import { isUpslope, type Terrain } from "./terrain";
import type { Sample, Source, SourceKind } from "../data/region";

const REACH_KM = 4;
/** Fewer samples than this and no index is computed at all. */
export const MIN_SAMPLES = 5;

export type Confidence = "none" | "low" | "medium" | "high";
const LEVELS: Confidence[] = ["none", "low", "medium", "high"];

/** null when the reading this source type is judged by was not measured. */
export function loadFor(kind: SourceKind, s: Sample): number | null {
  const no3 = s.nitrate == null ? null : s.nitrate / 45;
  const part = s.particlesPerL == null ? null : s.particlesPerL / 120;
  switch (kind) {
    case "farmland":
    case "livestock":
      return no3;
    case "wastewater":
      return no3 == null || part == null ? null : 0.5 * no3 + 0.5 * part;
    default:
      return part;
  }
}

function pearson(xs: number[], ys: number[]) {
  const n = xs.length;
  if (n < 3) return 0;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
}

export type RankedSource = {
  source: Source;
  index: number | null; // null = too few samples
  gradient: number;
  upstream: number | null; // null = terrain unknown
  proximity: number;
  wells: number; // samples that actually entered the calculation
};

type Point = { d: number; load: number; down: boolean | null };

function pointsFor(source: Source, samples: Sample[], terrain: Terrain): Point[] {
  const out: Point[] = [];
  for (const s of samples) {
    const d = distKm(source, s);
    const load = d <= REACH_KM ? loadFor(source.kind, s) : null;
    if (load != null) out.push({ d, load, down: isUpslope(terrain, source, s) });
  }
  return out;
}

function indexOf(pts: Point[]) {
  if (pts.length < MIN_SAMPLES) return { index: null, gradient: 0, upstream: null, proximity: 0 };
  const gradient = clamp(-pearson(pts.map((p) => p.d), pts.map((p) => p.load)), 0, 1);
  const known = pts.filter((p) => p.down != null);
  const high = known.filter((p) => p.load >= 0.6);
  const upstream = !known.length ? null : high.length ? high.filter((p) => p.down).length / high.length : 0;
  const proximity = clamp(pts.reduce((a, p) => a + Math.min(p.load, 2) * Math.exp(-p.d / 1.5), 0) / pts.length, 0, 1);
  const raw = upstream == null ? (0.45 * gradient + 0.25 * proximity) / 0.7 : 0.45 * gradient + 0.3 * upstream + 0.25 * proximity;
  return { index: Math.round(100 * raw), gradient, upstream, proximity };
}

const byIndex = (a: { index: number | null }, b: { index: number | null }) => (b.index ?? -1) - (a.index ?? -1);

export function rankSources(sources: Source[], samples: Sample[], terrain: Terrain): RankedSource[] {
  return sources
    .map((source) => {
      const pts = pointsFor(source, samples, terrain);
      return { source, ...indexOf(pts), wells: pts.length };
    })
    .sort(byIndex);
}

export type Hypothesis = RankedSource & {
  confidence: Confidence;
  /** index range when any single sample is removed (leave-one-out) */
  range: [number, number] | null;
};

export type SourceAnalysis = {
  ranked: Hypothesis[];
  /** share of leave-one-out runs in which the leader stays first, 0..1 */
  leadStability: number | null;
  /** false when the runner-up is too close to call the leader "the" source */
  distinct: boolean;
};

function confidenceOf(r: RankedSource, range: [number, number] | null): Confidence {
  if (r.index == null || !range) return "none";
  let lvl = r.wells >= 20 ? 3 : r.wells >= 10 ? 2 : 1;
  const spread = range[1] - range[0];
  if (spread > 12) lvl = Math.min(lvl, 1);
  else if (spread > 6) lvl = Math.min(lvl, 2);
  // Is the fall-off with distance distinguishable from noise? (t-test, one-sided, ~2.5 %)
  const g = Math.min(r.gradient, 0.999);
  if (g * Math.sqrt((r.wells - 2) / (1 - g * g)) < 2) lvl = Math.min(lvl, 1);
  if (r.upstream == null) lvl = Math.min(lvl, 2);
  return LEVELS[lvl];
}

/** Ranking plus robustness: recompute everything with each sample left out once. */
export function analyseSources(sources: Source[], samples: Sample[], terrain: Terrain): SourceAnalysis {
  const all = sources.map((source) => ({ source, pts: samples.map((s) => pointsFor(source, [s], terrain)[0]) }));
  const step = Math.max(1, Math.ceil(samples.length / 80)); // cap the cost on large maps
  const ranked: Hypothesis[] = [];
  const runs = new Map<string, (number | null)[]>();
  for (const { source, pts } of all) {
    const used = pts.filter(Boolean);
    const base: RankedSource = { source, ...indexOf(used), wells: used.length };
    const loo: (number | null)[] = [];
    for (let i = 0; i < pts.length; i += step) loo.push(pts[i] ? indexOf(pts.filter((p, j) => p && j !== i)).index : base.index);
    runs.set(source.id, loo);
    const vals = loo.filter((v): v is number => v != null);
    const range: [number, number] | null = base.index == null || !vals.length ? null : [Math.min(base.index, ...vals), Math.max(base.index, ...vals)];
    ranked.push({ ...base, range, confidence: confidenceOf(base, range) });
  }
  ranked.sort(byIndex);
  const top = ranked[0];
  if (!top || top.index == null) return { ranked, leadStability: null, distinct: false };
  const topRuns = runs.get(top.source.id)!;
  const kept = topRuns.filter((v, i) => ranked.every((r) => r === top || (runs.get(r.source.id)![i] ?? -1) <= (v ?? -1))).length;
  return {
    ranked,
    leadStability: topRuns.length ? kept / topRuns.length : null,
    distinct: top.index - (ranked[1]?.index ?? 0) >= 10,
  };
}

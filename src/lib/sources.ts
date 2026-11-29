// Source suspicion index 0–100: "which nearby object most likely explains the contamination".
// Three transparent components, each 0..1:
//   gradient  — do concentrations FALL as you move away from the source? (−Pearson r of distance vs. load)
//   upstream  — what share of the high-load wells within reach sit downslope of it?
//   proximity — load-weighted closeness of wells to the source
// index = 100 · (0.45·gradient + 0.30·upstream + 0.25·proximity)
// Load depends on the source type: microplastics for landfills / industry, nitrates for fields / livestock.
import { distKm, isUpstream } from "./geo";
import { clamp } from "./rng";
import type { Sample, Source, SourceKind } from "../data/region";

const REACH_KM = 4;

export function loadFor(kind: SourceKind, s: Sample) {
  switch (kind) {
    case "farmland":
    case "livestock":
      return s.nitrate / 45;
    case "wastewater":
      return 0.5 * (s.nitrate / 45) + 0.5 * (s.particlesPerL / 120);
    default:
      return s.particlesPerL / 120;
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
  index: number;
  gradient: number;
  upstream: number;
  proximity: number;
  wells: number;
};

export function suspicion(source: Source, samples: Sample[]): RankedSource {
  const near = samples.map((s) => ({ s, d: distKm(source, s) })).filter((x) => x.d <= REACH_KM);
  if (near.length < 3) return { source, index: 0, gradient: 0, upstream: 0, proximity: 0, wells: near.length };
  const loads = near.map((x) => loadFor(source.kind, x.s));
  const gradient = clamp(-pearson(near.map((x) => x.d), loads), 0, 1);
  const high = near.filter((_, i) => loads[i] >= 0.6);
  const upstream = high.length ? high.filter((x) => isUpstream(source, x.s)).length / high.length : 0;
  const proximity = clamp(
    near.reduce((a, x, i) => a + Math.min(loads[i], 2) * Math.exp(-x.d / 1.5), 0) / near.length,
    0,
    1
  );
  const index = Math.round(100 * (0.45 * gradient + 0.3 * upstream + 0.25 * proximity));
  return { source, index, gradient, upstream, proximity, wells: near.length };
}

export function rankSources(sources: Source[], samples: Sample[]): RankedSource[] {
  return sources.map((s) => suspicion(s, samples)).sort((a, b) => b.index - a.index);
}

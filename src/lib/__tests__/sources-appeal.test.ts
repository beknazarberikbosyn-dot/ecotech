import { describe, expect, it } from "vitest";
import { analyseSources, MIN_SAMPLES } from "../sources";
import { SOURCES, SYNTHETIC_SAMPLES, type Sample } from "../../data/region";
import { syntheticTerrain } from "../terrain";
import { mulberry32 } from "../rng";
import { scoreAll } from "../risk";
import { buildFacts, median, readiness, templateLetter, withStatus } from "../appeal";

const near = SYNTHETIC_SAMPLES.filter((_, i) => i % 4 === 0);
const noSources = { ranked: [], leadStability: null, distinct: false };

describe("source hypotheses", () => {
  it("no index from a handful of samples", () => {
    const a = analyseSources([SOURCES[0]], near.slice(0, MIN_SAMPLES - 1), syntheticTerrain);
    expect(a.ranked[0]).toMatchObject({ index: null, confidence: "none" });
    expect(a.leadStability).toBeNull();
  });
  it("few samples → low confidence, and the range shows the wobble", () => {
    const r = analyseSources([SOURCES[0]], near.slice(0, 6), syntheticTerrain).ranked[0];
    expect(r.confidence).toBe("low");
    expect(r.range![0]).toBeLessThanOrEqual(r.index!);
    expect(r.range![1]).toBeGreaterThanOrEqual(r.index!);
  });
  it("unknown terrain drops the upslope part instead of guessing it", () => {
    const r = analyseSources([SOURCES[0]], SYNTHETIC_SAMPLES, () => null).ranked[0];
    expect(r.upstream).toBeNull();
    expect(r.confidence).not.toBe("high");
  });
  it("samples without the relevant reading are not counted", () => {
    const blank = SYNTHETIC_SAMPLES.map((s) => ({ ...s, particlesPerL: null }));
    expect(analyseSources([SOURCES[0]], blank, syntheticTerrain).ranked[0].wells).toBe(0);
  });
  it("random readings rarely earn more than low confidence", () => {
    let fooled = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const rnd = mulberry32(seed);
      const noise = SYNTHETIC_SAMPLES.map((s) => ({ ...s, particlesPerL: Math.round(20 + rnd() * 80) }));
      if (analyseSources([SOURCES[0]], noise, syntheticTerrain).ranked[0].confidence !== "low") fooled++;
    }
    expect(fooled).toBeLessThanOrEqual(5);
  });
});

describe("collective appeal", () => {
  const real = (i: number, p: Partial<Sample> = {}): Sample => ({
    id: `r${i}`, mode: "real", label: `№ ${i}`, lat: 43.2 + i * 0.002, lon: 76.9, particlesPerL: 20, nitrate: 80, hardness: 4, ph: 7.4,
    wellDepth: 20, trust: "resident", date: "2026-11-01", levels: [], owner: `o${i}`, ...p,
  });
  const run = (s: Sample[]) => readiness(s, scoreAll(s, [], () => null));

  it("needs five independent high-risk wells", () => {
    expect(run([0, 1, 2, 3].map((i) => real(i))).ready).toBe(false);
    expect(run([0, 1, 2, 3, 4].map((i) => real(i))).ready).toBe(true);
  });
  it("repeat tests of one well do not reach the threshold", () => {
    const st = run([0, 1, 2, 3, 4].map((i) => real(i, { lat: 43.2, owner: "same" })));
    expect(st).toMatchObject({ ready: false, repeats: 4 });
  });
  it("synthetic wells never do", () => {
    const st = readiness(SYNTHETIC_SAMPLES, scoreAll(SYNTHETIC_SAMPLES, SOURCES, syntheticTerrain));
    expect(st.high.length).toBeGreaterThanOrEqual(5);
    expect(st.ready).toBe(false);
  });
  it("letters are labelled and state what was not measured", () => {
    const s = [real(0, { nitrate: null, ph: 5.5 })];
    for (const lang of ["ru", "kk", "en"] as const) {
      const f = buildFacts({ lang, status: "draft", to: "", from: "", area: "A", radiusKm: 2, state: run(s), scores: scoreAll(s, [], () => null), sources: noSources, kindName: () => "" });
      const text = withStatus(f, templateLetter(f));
      expect(text.startsWith("[")).toBe(true);
      expect(text).not.toMatch(/null|undefined|NaN|микропласт|microplast/i);
      expect(f.maxNitrate).toBeNull();
    }
  });
  it("median skips gaps", () => {
    expect(median([null, 10, 20, null])).toBe(15);
    expect(median([null])).toBeNull();
  });
});

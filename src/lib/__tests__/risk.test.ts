import { describe, expect, it } from "vitest";
import { assessRisk, scoreAll } from "../risk";
import { SOURCES, SYNTHETIC_SAMPLES, type Sample } from "../../data/region";
import { syntheticTerrain } from "../terrain";
import { samplesFor } from "../data";
import { recommendFilters } from "../actions";
import { migrate, remeasure } from "../store";
import { independentWells } from "../independent";

const well = (p: Partial<Sample> = {}): Sample => ({
  id: "t1", mode: "real", label: "t", lat: 43.2, lon: 76.9, particlesPerL: null, nitrate: null, hardness: null, ph: null,
  wellDepth: null, trust: "resident", date: "2026-11-01", levels: [], mine: true, ...p,
});
const none = () => null;

describe("missing readings", () => {
  it("coordinates alone never give a favourable verdict", () => {
    const r = assessRisk(well(), [], [], none);
    expect(r.level).toBe("unknown");
    expect(r.score).toBeNull();
    expect(r.completeness).toBe(0);
    expect(recommendFilters(well(), r.percentile)).toEqual(["measure"]);
  });
  it("half measured → 50 %, no verdict", () => {
    const r = assessRisk(well({ particlesPerL: 48, ph: 7.1 }), [], [], none);
    expect(r.completeness).toBe(50);
    expect(r.level).toBe("unknown");
    expect(r.missing).toEqual(["nitrate", "hardness"]);
  });
  it("a measured zero is a result, not a gap", () => {
    const r = assessRisk(well({ particlesPerL: 0, nitrate: 0, hardness: 3, ph: 7.4 }), [], [], none);
    expect(r.completeness).toBe(100);
    expect(r.level).toBe("low");
    expect(r.percentile).toBeNull(); // nobody to compare with, and it says so
  });
});

describe("critical limits outrank the total", () => {
  it("nitrate 150 mg/L with every other factor at zero is high", () => {
    const calm = SYNTHETIC_SAMPLES.map((s) => ({ ...s, particlesPerL: 50 }));
    const s = { ...calm[0], id: "x", particlesPerL: 0, nitrate: 150, hardness: 3, ph: 7.4, wellDepth: 40 };
    const r = assessRisk(s, calm, [], none);
    expect(r.score!).toBeLessThan(60);
    expect(r.level).toBe("high");
    expect(r.alerts[0]).toMatchObject({ key: "nitrate", severity: "critical" });
  });
  it("holds even when the rest was not measured", () => {
    expect(assessRisk(well({ nitrate: 150 }), [], [], none).level).toBe("high");
    expect(assessRisk(well({ ph: 5.5 }), [], [], none).level).toBe("high");
  });
  it("the limit itself is not an excess; hardness only lifts the level to elevated", () => {
    expect(assessRisk(well({ nitrate: 45 }), [], [], none).alerts).toHaveLength(0);
    expect(assessRisk(well({ particlesPerL: 5, nitrate: 0, hardness: 7.5, ph: 7.4 }), [], [], none).level).toBe("elevated");
  });
});

describe("demo and real data never mix", () => {
  const real = well({ particlesPerL: 30, nitrate: 5, lat: 51.07, lon: 71.4 });
  const demoOwn = well({ id: "d", mode: "demo" });
  it("each mode has its own samples", () => {
    expect(samplesFor("real", [real, demoOwn], []).map((s) => s.id)).toEqual(["t1"]);
    expect(samplesFor("demo", [real, demoOwn], []).some((s) => s.mode === "real")).toBe(false);
  });
  it("a real well in the demo suburb is not compared with synthetic neighbours", () => {
    const r = scoreAll(samplesFor("real", [real], []), [], none).get("t1")!;
    expect(r.neighbours).toBe(0);
    expect(r.percentile).toBeNull();
  });
  it("a published well is not counted twice when the common map comes back", () => {
    const mine = { ...real, share: { id: "s1", key: "k", at: "" } };
    expect(samplesFor("real", [mine], [well({ id: "s1", mine: undefined })])).toHaveLength(1);
  });
  it("demo set keeps a spread of levels", () => {
    const levels = new Set([...scoreAll(SYNTHETIC_SAMPLES, SOURCES, syntheticTerrain).values()].map((r) => r.level));
    expect(levels).toEqual(new Set(["low", "elevated", "high"]));
  });
});

describe("one well, many tests", () => {
  it("re-testing keeps history and the same id", () => {
    const next = remeasure(well({ nitrate: 20 }), well({ id: "other", nitrate: 60, date: "2026-12-01" }));
    expect(next).toMatchObject({ id: "t1", nitrate: 60 });
    expect(next.history).toMatchObject([{ nitrate: 20, date: "2026-11-01" }]);
  });
  it("five entries of one well are one confirmation; two neighbours are two", () => {
    const five = Array.from({ length: 5 }, (_, i) => well({ id: `r${i}`, date: `2026-11-0${i + 1}` }));
    expect(independentWells(five)).toMatchObject([{ id: "r4" }]);
    const a = well({ id: "a", mine: undefined, owner: "A" }), b = well({ id: "b", mine: undefined, owner: "B" });
    expect(independentWells([a, b])).toHaveLength(2);
  });
});

it("v1 wells: silently filled defaults become 'not measured'", () => {
  const old = { ...well(), particlesPerL: 0, nitrate: 0, hardness: 5, ph: 7.2, mode: undefined } as unknown as Sample;
  const m = migrate({ wells: [old, { ...old, nitrate: 50, ph: 6.8 }] });
  expect(m.wells![0]).toMatchObject({ particlesPerL: null, nitrate: null, hardness: null, ph: null, mode: "real" });
  expect(m.wells![1]).toMatchObject({ nitrate: 50, ph: 6.8 });
  expect(migrate(m)).toBe(m); // runs once
});

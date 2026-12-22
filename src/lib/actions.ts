// "What to do and what it costs": filter choice by what the test found,
// and the yearly comparison with bottled water. Prices are editable estimates.
import type { Prices } from "./store";
import type { Readings } from "../data/region";
import { LIMITS } from "./risk";

export type FilterKey = "ro" | "carbon" | "softener" | "none" | "measure";

/** "No filter needed" is only said when everything was measured; otherwise: measure first. */
export function recommendFilters(r: Readings, particlePct: number | null): FilterKey[] {
  const out: FilterKey[] = [];
  if (r.nitrate != null && r.nitrate >= LIMITS.nitrate * 0.8) out.push("ro"); // only reverse osmosis / ion exchange remove nitrates
  if (particlePct != null && particlePct >= 0.6 && !out.includes("ro")) out.push("carbon"); // 0.5 µm carbon block catches most fragments
  if (r.hardness != null && r.hardness > LIMITS.hardness && !out.includes("ro")) out.push("softener");
  if ([r.nitrate, r.particlesPerL, r.hardness, r.ph].some((v) => v == null)) out.push("measure");
  return out.length ? out : ["none"];
}

export function yearlyCost(p: Prices) {
  const bottles = (p.litresPerDay * 365) / 19;
  const bottled = Math.round(bottles * p.bottle19);
  const filterFirstYear = p.filterCost + p.cartridgePerYear;
  return {
    bottled,
    filterFirstYear,
    filterNextYears: p.cartridgePerYear,
    savedFirstYear: bottled - filterFirstYear,
    paybackMonths: bottled > p.cartridgePerYear ? Math.ceil((p.filterCost / (bottled - p.cartridgePerYear)) * 12) : Infinity,
  };
}

export const fmtTenge = (n: number) => `${Math.round(n).toLocaleString("ru-RU").replace(/,/g, " ")} ₸`;

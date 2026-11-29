// "What to do and what it costs": filter choice by what the test found,
// and the yearly comparison with bottled water. Prices are editable estimates.
import type { Prices } from "./store";
import type { Reading } from "./risk";
import { LIMITS } from "./risk";

export type FilterKey = "ro" | "carbon" | "softener" | "none";

export function recommendFilters(r: Reading, particlePct: number): FilterKey[] {
  const out: FilterKey[] = [];
  if (r.nitrate >= LIMITS.nitrate * 0.8) out.push("ro"); // only reverse osmosis / ion exchange remove nitrates
  if (particlePct >= 0.6 && !out.includes("ro")) out.push("carbon"); // 0.5 µm carbon block catches most fragments
  if (r.hardness > LIMITS.hardness && !out.includes("ro")) out.push("softener");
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

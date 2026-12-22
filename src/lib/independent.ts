// "Five wells" must mean five wells. Repeated measurements by the same author at the
// same spot are one confirmation, however many times they are entered.
import { distKm } from "./geo";
import type { Sample } from "../data/region";

const SAME_SPOT_KM = 0.03;

const authorOf = (s: Sample) => (s.mine ? "me" : s.owner);

function sameWell(a: Sample, b: Sample) {
  if (a.id === b.id) return true;
  const author = authorOf(a);
  return !!author && author === authorOf(b) && distKm(a, b) < SAME_SPOT_KM;
}

/** Keeps the latest sample of every physical well. */
export function independentWells(samples: Sample[]): Sample[] {
  const out: Sample[] = [];
  for (const s of [...samples].sort((a, b) => b.date.localeCompare(a.date))) {
    if (!out.some((o) => sameWell(o, s))) out.push(s);
  }
  return out;
}

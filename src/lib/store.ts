// Everything the family enters stays on this device (localStorage).
// Nothing is uploaded unless the user publishes a well to the common map themselves.
import { useSyncExternalStore } from "react";
import type { Measurement, Mode, Sample, Source } from "../data/region";
import type { Lang } from "../i18n";

export type Prices = {
  bottle19: number; // ₸ per 19 L bottle
  litresPerDay: number; // drinking + cooking for the household
  filterCost: number; // ₸, one-off
  cartridgePerYear: number; // ₸
};

export type AppealStatus = "sent" | "registered" | "answered" | "fixed";

/** A filed appeal plus the numbers at that moment, to compare with later measurements. */
export type AppealRecord = {
  id: string;
  date: string;
  lat: number;
  lon: number;
  radiusKm: number;
  status: AppealStatus;
  before: { high: number; total: number; medianNitrate: number | null };
};

export type State = {
  version: number;
  lang: Lang;
  mode: Mode;
  wells: Sample[];
  shared: Sample[]; // last downloaded copy of the common map
  sharedAt: string | null;
  liveSources: Source[];
  elev: Record<string, number>;
  prices: Prices;
  appeals: AppealRecord[];
  owner: string; // random device id; only its hash is ever public
};

const KEY = "tamshy:v1";
const VERSION = 2;

export const randomId = () => {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
};

const DEFAULTS: State = {
  version: VERSION,
  lang: "ru",
  mode: "demo",
  wells: [],
  shared: [],
  sharedAt: null,
  liveSources: [],
  elev: {},
  // Author's estimates for the demo — editable in the passport, not quoted prices.
  prices: { bottle19: 900, litresPerDay: 10, filterCost: 85000, cartridgePerYear: 24000 },
  appeals: [],
  owner: "",
};

/**
 * v1 silently saved skipped readings as 0 / 0 / 5 / 7.2. Those numbers cannot be told apart
 * from real ones, so they become "not measured": asking to re-test is safer than a false "clean".
 */
export function migrate(parsed: Partial<State>): Partial<State> {
  if ((parsed.version ?? 1) >= 2) return parsed;
  const drop = (v: number | null, fake: number) => (v === fake ? null : v);
  return {
    ...parsed,
    version: VERSION,
    // Someone who already has wells is a real user, not a demo visitor.
    mode: parsed.wells?.length ? "real" : "demo",
    wells: (parsed.wells ?? []).map((w) => ({
      ...w,
      mode: "real" as const,
      particlesPerL: drop(w.particlesPerL, 0),
      nitrate: drop(w.nitrate, 0),
      hardness: drop(w.hardness, 5),
      ph: drop(w.ph, 7.2),
      wellDepth: drop(w.wellDepth, 15),
    })),
  };
}

function load(): State {
  let s = DEFAULTS;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = migrate(JSON.parse(raw) as Partial<State>);
      s = { ...DEFAULTS, ...parsed, prices: { ...DEFAULTS.prices, ...parsed.prices } };
    }
  } catch {
    /* no storage: start fresh, keep working in memory */
  }
  return s.owner ? s : { ...s, owner: randomId() };
}

let state: State = load();
const subs = new Set<() => void>();

export function getState() {
  return state;
}

export function setState(patch: Partial<State> | ((s: State) => Partial<State>)) {
  const p = typeof patch === "function" ? patch(state) : patch;
  state = { ...state, ...p };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
  subs.forEach((f) => f());
}

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => select(state)
  );
}

export function upsertWell(w: Sample) {
  setState((s) => ({ wells: [w, ...s.wells.filter((x) => x.id !== w.id)] }));
}

/** A new test of the same well: the previous reading moves to its history. */
export function remeasure(old: Sample, next: Sample): Sample {
  const prev: Measurement = {
    date: old.date,
    trust: old.trust,
    particlesPerL: old.particlesPerL,
    nitrate: old.nitrate,
    hardness: old.hardness,
    ph: old.ph,
    probe: old.probe,
  };
  const levels = [...old.levels.filter((l) => !next.levels.some((n) => n.month === l.month)), ...next.levels].sort((a, b) => a.month.localeCompare(b.month));
  return { ...next, id: old.id, mode: old.mode, share: old.share, levels, history: [...(old.history ?? []), prev] };
}

export function removeWell(id: string) {
  setState((s) => ({ wells: s.wells.filter((x) => x.id !== id) }));
}

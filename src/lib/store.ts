// Everything the family enters stays on this device (localStorage).
// Nothing is uploaded unless the user exports a passport or an appeal themselves.
import { useSyncExternalStore } from "react";
import type { Sample, Source } from "../data/region";
import type { Lang } from "../i18n";

export type Prices = {
  bottle19: number; // ₸ per 19 L bottle
  litresPerDay: number; // drinking + cooking for the household
  filterCost: number; // ₸, one-off
  cartridgePerYear: number; // ₸
};

export type State = {
  lang: Lang;
  wells: Sample[];
  liveSources: Source[];
  prices: Prices;
};

const KEY = "tamshy:v1";

const DEFAULTS: State = {
  lang: "ru",
  wells: [],
  liveSources: [],
  // Author's estimates for the demo — editable in the passport, not quoted prices.
  prices: { bottle19: 900, litresPerDay: 10, filterCost: 85000, cartridgePerYear: 24000 },
};

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    const parsed = JSON.parse(raw) as Partial<State>;
    return { ...DEFAULTS, ...parsed, prices: { ...DEFAULTS.prices, ...parsed.prices } };
  } catch {
    return DEFAULTS;
  }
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

export function removeWell(id: string) {
  setState((s) => ({ wells: s.wells.filter((x) => x.id !== id) }));
}

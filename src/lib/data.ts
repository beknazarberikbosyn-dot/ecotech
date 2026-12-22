import { useMemo } from "react";
import { SOURCES, SYNTHETIC_SAMPLES, type Mode, type Sample, type Source } from "../data/region";
import { useStore } from "./store";
import { scoreAll } from "./risk";
import { analyseSources } from "./sources";
import { cachedTerrain, syntheticTerrain, type Terrain } from "./terrain";
import { independentWells } from "./independent";

/**
 * One data set per mode, never a blend:
 *   demo — synthetic samples + wells the user made while trying the demo, model sources, model terrain;
 *   real — this device's real wells + the common map, OpenStreetMap sources, Copernicus heights.
 */
export function samplesFor(mode: Mode, wells: Sample[], shared: Sample[]): Sample[] {
  const own = wells.filter((w) => w.mode === mode);
  if (mode === "demo") return [...SYNTHETIC_SAMPLES, ...own];
  const mineShared = new Set(own.map((w) => w.share?.id).filter(Boolean));
  return [...own, ...shared.filter((s) => !mineShared.has(s.id))];
}

export const useMode = (): Mode => useStore((s) => s.mode);

/** All samples of a data set; the current mode by default. */
export function useAllSamples(only?: Mode): Sample[] {
  const current = useMode();
  const mode = only ?? current;
  const wells = useStore((s) => s.wells);
  const shared = useStore((s) => s.shared);
  return useMemo(() => samplesFor(mode, wells, shared), [mode, wells, shared]);
}

export function useSources(only?: Mode): Source[] {
  const current = useMode();
  const live = useStore((s) => s.liveSources);
  return (only ?? current) === "demo" ? SOURCES : live;
}

export function useTerrain(only?: Mode): Terrain {
  const current = useMode();
  const elev = useStore((s) => s.elev);
  const mode = only ?? current;
  return useMemo(() => (mode === "demo" ? syntheticTerrain : cachedTerrain(elev)), [mode, elev]);
}

export function useScores(only?: Mode) {
  const all = useAllSamples(only);
  const sources = useSources(only);
  const terrain = useTerrain(only);
  return useMemo(() => scoreAll(all, sources, terrain), [all, sources, terrain]);
}

export function useSourceAnalysis(only?: Mode) {
  const all = useAllSamples(only);
  const sources = useSources(only);
  const terrain = useTerrain(only);
  return useMemo(() => analyseSources(sources, independentWells(all), terrain), [all, sources, terrain]);
}

export function findSample(id: string, wells: Sample[], shared: Sample[] = []): Sample | undefined {
  return wells.find((w) => w.id === id) ?? SYNTHETIC_SAMPLES.find((w) => w.id === id) ?? shared.find((w) => w.id === id);
}

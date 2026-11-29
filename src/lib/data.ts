import { useMemo } from "react";
import { SOURCES, SYNTHETIC_SAMPLES, type Sample, type Source } from "../data/region";
import { useStore } from "./store";
import { scoreAll } from "./risk";
import { rankSources } from "./sources";

/** All samples on the map: synthetic demo set + this device's wells. */
export function useAllSamples(): Sample[] {
  const wells = useStore((s) => s.wells);
  return useMemo(() => [...SYNTHETIC_SAMPLES, ...wells], [wells]);
}

export function useSources(): Source[] {
  const live = useStore((s) => s.liveSources);
  return useMemo(() => [...SOURCES, ...live], [live]);
}

export function useScores() {
  const all = useAllSamples();
  const sources = useSources();
  return useMemo(() => scoreAll(all, sources), [all, sources]);
}

export function useRankedSources() {
  const all = useAllSamples();
  const sources = useSources();
  return useMemo(() => rankSources(sources, all), [all, sources]);
}

export function findSample(id: string, wells: Sample[]): Sample | undefined {
  return wells.find((w) => w.id === id) ?? SYNTHETIC_SAMPLES.find((w) => w.id === id);
}

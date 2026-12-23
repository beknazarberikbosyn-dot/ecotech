import { distKm, type LatLon } from "./geo";

// Rank candidate circles by independent high-risk wells. Never average distant settlements.
export function zones<T extends LatLon>(points: T[], radius: number) {
  const ranked = points.map(center => ({
    center, count: points.filter(p => distKm(center, p) <= radius).length
  })).sort((a,b) => b.count - a.count);
  const result: typeof ranked = [];
  for (const zone of ranked) {
    if (result.every(z => distKm(z.center, zone.center) > radius)) result.push(zone);
  }
  return result;
}

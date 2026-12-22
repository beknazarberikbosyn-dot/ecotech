// Terrain heights. Demo mode uses the synthetic slope from geo.ts; real mode uses the
// Copernicus DEM (90 m) through the free Open-Meteo elevation API, cached on the device.
// An unknown height stays null: the "upslope" component is then left out, not guessed.
import { elevation, type LatLon } from "./geo";

export type Terrain = (p: LatLon) => number | null;

export const syntheticTerrain: Terrain = (p) => elevation(p);

export const elevKey = (p: LatLon) => `${p.lat.toFixed(4)},${p.lon.toFixed(4)}`;

export const cachedTerrain =
  (cache: Record<string, number>): Terrain =>
  (p) =>
    cache[elevKey(p)] ?? null;

/** true / false when both heights are known, null otherwise. */
export function isUpslope(terrain: Terrain, src: LatLon, well: LatLon): boolean | null {
  const a = terrain(src);
  const b = terrain(well);
  return a == null || b == null ? null : a - b > 0.5;
}

export async function fetchElevations(points: LatLon[]): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (let i = 0; i < points.length; i += 100) {
    const part = points.slice(i, i + 100);
    const q = `latitude=${part.map((p) => p.lat.toFixed(4)).join(",")}&longitude=${part.map((p) => p.lon.toFixed(4)).join(",")}`;
    const res = await fetch(`https://api.open-meteo.com/v1/elevation?${q}`);
    if (!res.ok) throw new Error(`elevation ${res.status}`);
    const json = (await res.json()) as { elevation?: number[] };
    part.forEach((p, j) => {
      const h = json.elevation?.[j];
      if (typeof h === "number" && Number.isFinite(h)) out[elevKey(p)] = h;
    });
  }
  return out;
}

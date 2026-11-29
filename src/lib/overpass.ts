// Live candidate sources from OpenStreetMap via the Overpass API (works from a static site).
import type { Source, SourceKind } from "../data/region";

const ENDPOINT = "https://overpass-api.de/api/interpreter";

export async function fetchOsmSources(b: { south: number; west: number; north: number; east: number }): Promise<Source[]> {
  const bbox = `${b.south},${b.west},${b.north},${b.east}`;
  const q = `[out:json][timeout:20];
(
  nwr["landuse"="landfill"](${bbox});
  nwr["man_made"="wastewater_plant"](${bbox});
  nwr["landuse"="industrial"](${bbox});
  nwr["landuse"="farmyard"](${bbox});
  nwr["landuse"="farmland"](${bbox});
);
out center 60;`;
  const res = await fetch(ENDPOINT, { method: "POST", body: "data=" + encodeURIComponent(q), headers: { "Content-Type": "application/x-www-form-urlencoded" } });
  if (!res.ok) throw new Error(`overpass ${res.status}`);
  const json = (await res.json()) as { elements: { id: number; type: string; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[] };
  const kindOf = (t: Record<string, string>): SourceKind =>
    t.landuse === "landfill" ? "landfill" : t.man_made === "wastewater_plant" ? "wastewater" : t.landuse === "industrial" ? "industrial" : t.landuse === "farmyard" ? "livestock" : "farmland";
  return json.elements
    .map((e) => {
      const lat = e.lat ?? e.center?.lat;
      const lon = e.lon ?? e.center?.lon;
      if (lat == null || lon == null) return null;
      const t = e.tags ?? {};
      const kind = kindOf(t);
      const nm = t.name || t["name:ru"] || t["name:kk"] || "";
      const label = nm || `OSM ${e.type}/${e.id}`;
      return { id: `osm-${e.type}-${e.id}`, kind, lat, lon, live: true, name: { ru: label, kk: t["name:kk"] || label, en: t["name:en"] || label } } as Source;
    })
    .filter((x): x is Source => x !== null);
}

export type LatLon = { lat: number; lon: number };

const R = 6371; // km

/** Great-circle distance in km. */
export function distKm(a: LatLon, b: LatLon) {
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Synthetic terrain for the demo area (metres above sea level).
 * The south of the area sits higher and drains north toward the Esil river,
 * so groundwater (and anything dissolved in it) moves roughly south -> north.
 * Replace with SRTM / Copernicus DEM tiles for a real deployment.
 */
export function elevation(p: LatLon) {
  const base = 372 - (p.lat - 51.03) * 260;
  const ripple = 1.6 * Math.sin(p.lon * 90) + 1.1 * Math.cos(p.lat * 140);
  return base + ripple;
}

/** Bearing-free "is a upstream of b": a is higher and within the drainage cone. */
export function isUpstream(src: LatLon, well: LatLon) {
  return elevation(src) - elevation(well) > 0.5;
}

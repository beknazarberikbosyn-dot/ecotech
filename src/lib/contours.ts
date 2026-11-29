// Isolines from sparse wells, the way Marie Tharp drew the ocean floor from soundings:
// 1) inverse-distance-weighted (IDW, power 2) interpolation onto a regular grid,
// 2) marching squares to trace iso-concentration lines on that grid.
import type { LatLon } from "./geo";

export type Grid = {
  lat0: number;
  lon0: number;
  dLat: number;
  dLon: number;
  rows: number;
  cols: number;
  v: Float32Array;
};

export function idwGrid(
  points: (LatLon & { value: number })[],
  bounds: { south: number; west: number; north: number; east: number },
  rows = 48,
  cols = 64,
  power = 2
): Grid {
  const dLat = (bounds.north - bounds.south) / (rows - 1);
  const dLon = (bounds.east - bounds.west) / (cols - 1);
  const v = new Float32Array(rows * cols);
  const kx = Math.cos((((bounds.north + bounds.south) / 2) * Math.PI) / 180);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lat = bounds.south + r * dLat;
      const lon = bounds.west + c * dLon;
      let num = 0, den = 0, exact = NaN;
      for (const p of points) {
        const dy = p.lat - lat;
        const dx = (p.lon - lon) * kx;
        const d2 = dx * dx + dy * dy;
        if (d2 < 1e-12) { exact = p.value; break; }
        const w = 1 / Math.pow(d2, power / 2);
        num += w * p.value;
        den += w;
      }
      v[r * cols + c] = Number.isNaN(exact) ? num / den : exact;
    }
  }
  return { lat0: bounds.south, lon0: bounds.west, dLat, dLon, rows, cols, v };
}

/** Marching squares; returns line segments in lat/lon for one level. */
export function isoSegments(g: Grid, level: number): [LatLon, LatLon][] {
  const segs: [LatLon, LatLon][] = [];
  const at = (r: number, c: number) => g.v[r * g.cols + c];
  const pt = (r: number, c: number): LatLon => ({ lat: g.lat0 + r * g.dLat, lon: g.lon0 + c * g.dLon });
  const lerp = (r1: number, c1: number, r2: number, c2: number): LatLon => {
    const a = at(r1, c1), b = at(r2, c2);
    const t = a === b ? 0.5 : (level - a) / (b - a);
    const p1 = pt(r1, c1), p2 = pt(r2, c2);
    return { lat: p1.lat + t * (p2.lat - p1.lat), lon: p1.lon + t * (p2.lon - p1.lon) };
  };
  for (let r = 0; r < g.rows - 1; r++) {
    for (let c = 0; c < g.cols - 1; c++) {
      const tl = at(r + 1, c) >= level ? 8 : 0;
      const tr = at(r + 1, c + 1) >= level ? 4 : 0;
      const br = at(r, c + 1) >= level ? 2 : 0;
      const bl = at(r, c) >= level ? 1 : 0;
      const idx = tl | tr | br | bl;
      if (idx === 0 || idx === 15) continue;
      const top = () => lerp(r + 1, c, r + 1, c + 1);
      const right = () => lerp(r, c + 1, r + 1, c + 1);
      const bottom = () => lerp(r, c, r, c + 1);
      const left = () => lerp(r, c, r + 1, c);
      switch (idx) {
        case 1: case 14: segs.push([left(), bottom()]); break;
        case 2: case 13: segs.push([bottom(), right()]); break;
        case 3: case 12: segs.push([left(), right()]); break;
        case 4: case 11: segs.push([top(), right()]); break;
        case 6: case 9: segs.push([top(), bottom()]); break;
        case 7: case 8: segs.push([left(), top()]); break;
        case 5: segs.push([left(), top()], [bottom(), right()]); break;
        case 10: segs.push([left(), bottom()], [top(), right()]); break;
      }
    }
  }
  return segs;
}

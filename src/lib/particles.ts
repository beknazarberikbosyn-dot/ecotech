// Particle counter for a Nile Red–stained filter photographed under blue / UV light.
// Stained plastic fragments fluoresce orange-red; the filter background stays dark blue.
// Pipeline (all in the browser, no network):
//   1. downscale to <= 900 px on the long side
//   2. per-pixel "glow" score = red + 0.6·green − 0.9·blue  (orange vs. blue background)
//   3. threshold: Otsu's method picks it automatically, the user can nudge it
//   4. connected components (8-neighbourhood, union–find) on the binary mask
//   5. keep blobs inside a plausible size window, count them
// This is an indicative screening method, not a lab measurement.
import { mulberry32, gauss } from "./rng";

export type Blob = { x: number; y: number; area: number; r: number };

export type CountResult = {
  count: number;
  blobs: Blob[];
  threshold: number;
  width: number;
  height: number;
  rejected: number; // components outside the size window (dust, glare)
};

export function glowMap(img: ImageData): Float32Array {
  const { data, width, height } = img;
  const out = new Float32Array(width * height);
  for (let i = 0, p = 0; p < out.length; p++, i += 4) {
    const v = data[i] + 0.6 * data[i + 1] - 0.9 * data[i + 2];
    out[p] = v < 0 ? 0 : v > 255 ? 255 : v;
  }
  return out;
}

/** Otsu threshold on a 0..255 score map. */
export function otsu(score: Float32Array): number {
  const hist = new Array<number>(256).fill(0);
  for (let i = 0; i < score.length; i++) hist[score[i] | 0]++;
  const total = score.length;
  let sum = 0;
  for (let t = 0; t < 256; t++) sum += t * hist[t];
  let sumB = 0, wB = 0, best = 0, bestT = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = total - wB;
    if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) ** 2;
    if (between > best) { best = between; bestT = t; }
  }
  // Mostly-dark filters push Otsu too low; never go below a sane floor.
  return Math.max(bestT, 60);
}

export function countParticles(img: ImageData, threshold?: number, minArea = 3, maxArea = 900): CountResult {
  const { width, height } = img;
  const score = glowMap(img);
  const t = threshold ?? otsu(score);
  const n = width * height;
  const parent = new Int32Array(n).fill(-1);
  const find = (a: number): number => {
    while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; }
    return a;
  };
  const union = (a: number, b: number) => {
    const ra = find(a), rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = y * width + x;
      if (score[p] < t) continue;
      parent[p] = p;
      // Previously visited 8-neighbours: W, NW, N, NE
      if (x > 0 && parent[p - 1] >= 0) union(p, p - 1);
      if (y > 0) {
        const up = p - width;
        if (parent[up] >= 0) union(p, up);
        if (x > 0 && parent[up - 1] >= 0) union(p, up - 1);
        if (x < width - 1 && parent[up + 1] >= 0) union(p, up + 1);
      }
    }
  }
  const acc = new Map<number, { sx: number; sy: number; a: number }>();
  for (let p = 0; p < n; p++) {
    if (parent[p] < 0) continue;
    const r = find(p);
    const e = acc.get(r) ?? { sx: 0, sy: 0, a: 0 };
    e.sx += p % width;
    e.sy += (p / width) | 0;
    e.a++;
    acc.set(r, e);
  }
  const blobs: Blob[] = [];
  let rejected = 0;
  acc.forEach((e) => {
    if (e.a < minArea || e.a > maxArea) { rejected++; return; }
    blobs.push({ x: e.sx / e.a, y: e.sy / e.a, area: e.a, r: Math.sqrt(e.a / Math.PI) });
  });
  return { count: blobs.length, blobs, threshold: t, width, height, rejected };
}

/** Load a File / URL into downscaled ImageData. */
export async function loadImageData(src: File | string, maxSide = 900): Promise<{ data: ImageData; url: string }> {
  const url = typeof src === "string" ? src : URL.createObjectURL(src);
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  await img.decode();
  const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * k);
  const h = Math.round(img.naturalHeight * k);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  return { data: ctx.getImageData(0, 0, w, h), url };
}

export type DemoFilter = "clean" | "moderate" | "high";

/**
 * Synthetic filter photo for the demo (clearly labelled in the UI):
 * a round membrane under blue light with N orange specks, a little glare and dust.
 * Returns a data URL so the same counter runs on it as on a real photo.
 */
export function syntheticFilter(kind: DemoFilter, size = 720): { url: string; truth: number } {
  const truth = kind === "clean" ? 9 : kind === "moderate" ? 46 : 128;
  const rand = mulberry32(kind === "clean" ? 11 : kind === "moderate" ? 22 : 33);
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#03050d";
  ctx.fillRect(0, 0, size, size);
  const cx = size / 2, cy = size / 2, R = size * 0.42;
  const g = ctx.createRadialGradient(cx - R * 0.2, cy - R * 0.25, R * 0.1, cx, cy, R);
  g.addColorStop(0, "#1c2f86");
  g.addColorStop(1, "#0a1340");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  // membrane texture
  for (let i = 0; i < 2600; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * R;
    ctx.fillStyle = `rgba(90,120,230,${0.05 + rand() * 0.06})`;
    ctx.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.5, 1.5);
  }
  // particles: fragments + a few fibres
  for (let i = 0; i < truth; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * (R - 14);
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    const r = Math.max(1.6, Math.abs(gauss(rand, 3.2, 1.4)));
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
    glow.addColorStop(0, "rgba(255,214,150,1)");
    glow.addColorStop(0.4, "rgba(255,128,40,0.95)");
    glow.addColorStop(1, "rgba(255,90,20,0)");
    ctx.fillStyle = glow;
    if (rand() < 0.15) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand() * Math.PI);
      ctx.fillStyle = "rgba(255,150,60,0.95)";
      ctx.fillRect(-r * 3, -0.9, r * 6, 1.8);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // dust (bluish-white, should be rejected by the colour score)
  for (let i = 0; i < 14; i++) {
    const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * R;
    ctx.fillStyle = "rgba(200,215,255,0.8)";
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.2 + rand() * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  return { url: c.toDataURL("image/jpeg", 0.92), truth };
}

/** Filter area to litres: the protocol filters exactly 1 L, so count == particles per litre. */
export const LITRES_FILTERED = 1;

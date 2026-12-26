// SYNTHETIC DEMO DATA — the whole region file is generated, not measured.
// It models the private sector on the southern edge of Astana: houses with their own
// wells, a landfill and farmland upslope, and the Esil river downslope to the north.
// Source names are generic on purpose. Live OSM features can be loaded on the map page.
import { mulberry32, gauss, clamp } from "../lib/rng";
import { distKm, elevation, type LatLon } from "../lib/geo";

export type Trust = "resident" | "volunteer" | "lab";

export type SourceKind = "landfill" | "wastewater" | "industrial" | "farmland" | "livestock";

export type Source = LatLon & {
  id: string;
  kind: SourceKind;
  name: { ru: string; kk: string; en: string };
  live?: boolean; // loaded from OpenStreetMap at runtime
};

export type LevelReading = { month: string; depthToWater: number }; // metres from the rim

/** null = NOT MEASURED. Never replace it with a "typical" value: a guess would look like a result. */
export type Readings = {
  particlesPerL: number | null; // visible glowing particles counted on the filter, per litre
  nitrate: number | null; // mg/L NO3
  hardness: number | null; // mmol/L (°Ж)
  ph: number | null;
};

export type Measurement = Readings & { probe?: import("../lib/probe").Batch; date: string; trust: Trust };

/** Which data set a sample belongs to. The two are never mixed in any calculation. */
export type Mode = "demo" | "real";

/** How the particle count was obtained, so its quality travels with the number. */
export type PhotoMeta = {
  auto: number; // blobs found by the algorithm
  removed: number; // marked by the user as not a particle
  added: number; // missed by the algorithm, added by the user
  reviewed: boolean; // the user went through the whole photo by eye
  grade: "good" | "fair" | "poor";
};

export type Sample = LatLon &
  Readings & {
    id: string;
    mode: Mode;
    label: string;
    wellDepth: number | null; // m, null = unknown
    trust: Trust;
    date: string; // ISO
    levels: LevelReading[];
    history?: Measurement[]; // earlier measurements of the SAME well, oldest first
    probe?: import("../lib/probe").Batch;
    photo?: PhotoMeta;
    mine?: boolean; // created on this device
    share?: { id: string; key: string; at: string }; // published to the common map
    owner?: string; // pseudonymous author tag of a shared sample
    confirmed?: "lab" | "moderator"; // set by the server only
  };

export const REGION = {
  center: { lat: 51.072, lon: 71.405 } as LatLon,
  zoom: 12,
  sheet: "N-42-XI",
  title: { ru: "Южный пригород Астаны", kk: "Астананың оңтүстік маңы", en: "Southern edge of Astana" },
};

export const SOURCES: Source[] = [
  {
    id: "s-landfill",
    kind: "landfill",
    lat: 51.041,
    lon: 71.372,
    name: { ru: "Полигон ТБО (условный)", kk: "ҚТҚ полигоны (шартты)", en: "Landfill (model)" },
  },
  {
    id: "s-fields",
    kind: "farmland",
    lat: 51.048,
    lon: 71.452,
    name: { ru: "Поля с удобрениями", kk: "Тыңайтқышты егістік", en: "Fertilised fields" },
  },
  {
    id: "s-farm",
    kind: "livestock",
    lat: 51.066,
    lon: 71.468,
    name: { ru: "Животноводческая ферма", kk: "Мал фермасы", en: "Livestock farm" },
  },
  {
    id: "s-industrial",
    kind: "industrial",
    lat: 51.083,
    lon: 71.335,
    name: { ru: "Промзона", kk: "Өнеркәсіп аймағы", en: "Industrial zone" },
  },
  {
    id: "s-wastewater",
    kind: "wastewater",
    lat: 51.108,
    lon: 71.43,
    name: { ru: "Очистные сооружения", kk: "Тазарту құрылыстары", en: "Wastewater plant" },
  },
];

const STREETS = [
  "ул. Акжол", "ул. Ботагоз", "ул. Жибек жолы", "ул. Шугыла", "ул. Самал", "ул. Жайлау",
  "ул. Береке", "ул. Достык", "ул. Арайлы", "ул. Тулпар", "ул. Кокжиек", "ул. Орбита",
  "ул. Сарыарка", "ул. Нура", "ул. Есиль", "ул. Байтерек",
];

const MONTHS = ["2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];

/** Plume model: how strongly a source shows up in a well, decaying with distance, stronger downslope. */
function plume(src: LatLon, p: LatLon, reachKm: number) {
  const d = distKm(src, p);
  const downslope = elevation(src) - elevation(p);
  const slopeBoost = downslope > 0 ? 1 + Math.min(downslope, 12) / 10 : 0.35;
  return Math.exp(-d / reachKm) * slopeBoost;
}

function generate(): Sample[] {
  const rand = mulberry32(20261128);
  const out: Sample[] = [];
  const landfill = SOURCES[0];
  const fields = SOURCES[1];
  const farm = SOURCES[2];
  const industrial = SOURCES[3];
  for (let i = 0; i < 54; i++) {
    // Houses cluster in three settlements plus scattered dachas.
    const cluster = i % 4;
    const anchors: LatLon[] = [
      { lat: 51.062, lon: 71.385 },
      { lat: 51.078, lon: 71.43 },
      { lat: 51.092, lon: 71.37 },
      { lat: 51.07, lon: 71.405 },
    ];
    const a = anchors[cluster];
    const spread = cluster === 3 ? 0.03 : 0.012;
    const p = { lat: a.lat + gauss(rand, 0, spread * 0.7), lon: a.lon + gauss(rand, 0, spread * 1.3) };
    const wellDepth = Math.round(clamp(gauss(rand, 17, 7), 5, 42));
    const shallow = clamp((25 - wellDepth) / 20, 0, 1);

    const particles =
      14 +
      240 * plume(landfill, p, 2.4) * (0.6 + shallow) +
      70 * plume(industrial, p, 1.6) +
      Math.abs(gauss(rand, 0, 9));
    const nitrate =
      6 + 78 * plume(fields, p, 2.4) * (0.5 + shallow) + 38 * plume(farm, p, 1.4) + Math.abs(gauss(rand, 0, 4));
    const hardness = clamp(gauss(rand, 6.4, 1.6) + 2.2 * plume(industrial, p, 3), 2.5, 13);
    const ph = clamp(gauss(rand, 7.3, 0.35) - 0.4 * plume(landfill, p, 2), 6.2, 8.6);
    const r = rand();
    const trust: Trust = r < 0.12 ? "lab" : r < 0.45 ? "volunteer" : "resident";

    // Water level: deficit signal — shallow wells near the fields lose 1–3 m over the year.
    const startDepth = clamp(gauss(rand, wellDepth * 0.45, 1.2), 2, wellDepth - 1.5);
    const drift = (plume(fields, p, 3) * 2.6 + rand() * 0.6) / 12;
    const levels = MONTHS.map((month, m) => ({
      month,
      depthToWater: +(startDepth + drift * m + 0.35 * Math.sin((m / 12) * Math.PI * 2 + 1.2) + gauss(rand, 0, 0.08)).toFixed(2),
    }));

    const day = 1 + Math.floor(rand() * 27);
    out.push({
      mode: "demo",
      id: `w-${String(i + 1).padStart(3, "0")}`,
      label: `${STREETS[Math.floor(rand() * STREETS.length)]}, ${1 + Math.floor(rand() * 140)}`,
      lat: +p.lat.toFixed(5),
      lon: +p.lon.toFixed(5),
      particlesPerL: Math.round(particles),
      nitrate: +nitrate.toFixed(1),
      hardness: +hardness.toFixed(1),
      ph: +ph.toFixed(2),
      wellDepth,
      trust,
      date: `2026-${String(8 + Math.floor(rand() * 4)).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      levels,
    });
  }
  return out;
}

export const SYNTHETIC_SAMPLES: Sample[] = generate();

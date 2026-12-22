// Vercel Function: the common map of wells.
//   GET                      → visible samples (no exact address, no secrets)
//   POST {action:"upsert"}   → publish or update a well; needs the well's secret key
//   POST {action:"delete"}   → remove it; same key
//   POST {action:"review"}   → list for a lab / moderator (needs the role code)
//   POST {action:"confirm" | "unconfirm" | "hide" | "show"} → role code required
// Roles: resident / volunteer are self-declared; "lab" and "moderator" exist only on the
// server, checked against LAB_CODE / MODERATOR_CODE.
import { createHash, timingSafeEqual } from "node:crypto";
import { allow, kv, kvReady, pairs } from "./_kv.js";

const HASH = "tamshy:samples";
const MAX_SAMPLES = 5000;
const GRID = 0.002; // ≈ 220 m × 140 m: a house cannot be singled out

type Readings = { particlesPerL: number | null; nitrate: number | null; hardness: number | null; ph: number | null };
type Entry = Readings & { date: string; trust: "resident" | "volunteer" };
type Stored = Entry & {
  id: string;
  lat: number;
  lon: number;
  wellDepth: number | null;
  history: Entry[];
  owner: string;
  keyHash: string;
  confirmed?: "lab" | "moderator";
  hidden?: boolean;
};

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const same = (a: string, b: string) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
const err = (error: string, status: number) => Response.json({ error }, { status });
const snap = (x: number) => +(Math.round(x / GRID) * GRID).toFixed(3);

function num(v: unknown, lo: number, hi: number): number | null | undefined {
  if (v == null) return null;
  return typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi ? v : undefined;
}

function publicView(s: Stored) {
  const { keyHash: _k, hidden: _h, ...rest } = s;
  return rest;
}

function roleOf(code: unknown): "lab" | "moderator" | null {
  if (typeof code !== "string" || !code) return null;
  const { LAB_CODE, MODERATOR_CODE } = process.env;
  if (LAB_CODE && same(code, LAB_CODE)) return "lab";
  if (MODERATOR_CODE && same(code, MODERATOR_CODE)) return "moderator";
  return null;
}

async function all(): Promise<Stored[]> {
  const [flat] = await kv(["HGETALL", HASH]);
  return pairs(flat).map(([, v]) => JSON.parse(v) as Stored);
}

export async function GET(): Promise<Response> {
  if (!kvReady()) return err("not_configured", 503);
  try {
    return Response.json({ samples: (await all()).filter((s) => !s.hidden).map(publicView) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return err("storage", 502);
  }
}

async function upsert(b: Record<string, unknown>): Promise<Response> {
  const id = String(b.id ?? "");
  const key = String(b.key ?? "");
  const owner = String(b.owner ?? "");
  if (!/^[0-9a-f]{32}$/.test(id) || !/^[0-9a-f]{32}$/.test(key) || !/^[0-9a-f]{32}$/.test(owner)) return err("bad id", 400);
  const lat = num(b.lat, -90, 90);
  const lon = num(b.lon, -180, 180);
  const r = { particlesPerL: num(b.particlesPerL, 0, 100_000), nitrate: num(b.nitrate, 0, 2000), hardness: num(b.hardness, 0, 200), ph: num(b.ph, 0, 14) };
  const wellDepth = num(b.wellDepth, 0, 1000);
  const date = String(b.date ?? "");
  if (lat == null || lon == null || wellDepth === undefined || Object.values(r).some((v) => v === undefined) || !/^\d{4}-\d\d-\d\d$/.test(date)) return err("bad values", 400);
  if (Object.values(r).every((v) => v === null)) return err("nothing measured", 400);
  const trust = b.trust === "volunteer" ? "volunteer" : "resident"; // "lab" cannot be claimed from a phone

  const [raw, count] = await kv(["HGET", HASH, id], ["HLEN", HASH]);
  const old = raw ? (JSON.parse(raw as string) as Stored) : null;
  if (old && !same(old.keyHash, sha(key))) return err("forbidden", 403);
  if (!old && Number(count) >= MAX_SAMPLES) return err("full", 507);

  const readings = r as Readings;
  const changed = !old || old.date !== date || (Object.keys(readings) as (keyof Readings)[]).some((k) => old[k] !== readings[k]);
  const history = old?.history ?? [];
  // Same well measured again → history of one well, not another "independent" confirmation.
  if (old && old.date !== date) {
    const { particlesPerL, nitrate, hardness, ph } = old;
    history.push({ particlesPerL, nitrate, hardness, ph, date: old.date, trust: old.trust });
  }
  const next: Stored = {
    id,
    lat: snap(lat),
    lon: snap(lon),
    ...readings,
    wellDepth,
    date,
    trust,
    history: history.slice(-24),
    owner: sha(owner).slice(0, 12),
    keyHash: sha(key),
    hidden: old?.hidden,
    confirmed: changed ? undefined : old?.confirmed, // a new number must be confirmed anew
  };
  await kv(["HSET", HASH, id, JSON.stringify(next)]);
  return Response.json({ ok: true, sample: publicView(next) });
}

export async function POST(request: Request): Promise<Response> {
  if (!kvReady()) return err("not_configured", 503);
  const text = await request.text();
  if (text.length > 4000) return err("too large", 413);
  let b: Record<string, unknown>;
  try {
    b = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return err("bad json", 400);
  }
  try {
    if (!(await allow(request, "samples", 120))) return err("rate limited", 429);
    if (b.action === "upsert") return await upsert(b);

    const id = String(b.id ?? "");
    if (b.action === "delete") {
      const [raw] = await kv(["HGET", HASH, id]);
      if (!raw) return Response.json({ ok: true });
      if (!same((JSON.parse(raw as string) as Stored).keyHash, sha(String(b.key ?? "")))) return err("forbidden", 403);
      await kv(["HDEL", HASH, id]);
      return Response.json({ ok: true });
    }

    const role = roleOf(b.code);
    if (!role) return err("forbidden", 403);
    if (b.action === "review") {
      return Response.json({ role, samples: (await all()).map((s) => ({ ...publicView(s), hidden: !!s.hidden })) });
    }
    const [raw] = await kv(["HGET", HASH, id]);
    if (!raw) return err("not found", 404);
    const s = JSON.parse(raw as string) as Stored;
    if (b.action === "confirm") s.confirmed = role;
    else if (b.action === "unconfirm") s.confirmed = undefined;
    else if ((b.action === "hide" || b.action === "show") && role === "moderator") s.hidden = b.action === "hide";
    else return err("bad action", 400);
    await kv(["HSET", HASH, id, JSON.stringify(s)]);
    return Response.json({ ok: true });
  } catch {
    return err("storage", 502);
  }
}

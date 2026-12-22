// Tiny key-value layer. Production: Upstash Redis over REST (Vercel → Storage → Upstash),
// no SDK needed. Local `npm run dev`: an in-memory map, so the whole flow can be tried
// without an account. Files starting with "_" are not exposed as endpoints by Vercel.

type Cmd = (string | number)[];

const URL_ = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const MEMORY = process.env.KV_MEMORY === "1";

export const kvReady = () => MEMORY || !!(URL_ && TOKEN);

const g = globalThis as unknown as { __kv?: Map<string, Map<string, string> | string> };
const mem = (g.__kv ??= new Map());

function runMemory([name, key, ...rest]: Cmd): unknown {
  const k = String(key);
  const hash = () => {
    let h = mem.get(k);
    if (!(h instanceof Map)) mem.set(k, (h = new Map()));
    return h;
  };
  switch (name) {
    case "GET":
      return mem.get(k) ?? null;
    case "SET":
      if (rest.includes("NX") && mem.has(k)) return null;
      mem.set(k, String(rest[0]));
      return "OK";
    case "INCR": {
      const n = Number(mem.get(k) ?? 0) + 1;
      mem.set(k, String(n));
      return n;
    }
    case "EXPIRE":
      return 1;
    case "HGET":
      return hash().get(String(rest[0])) ?? null;
    case "HSET":
      for (let i = 0; i < rest.length; i += 2) hash().set(String(rest[i]), String(rest[i + 1]));
      return rest.length / 2;
    case "HDEL":
      return rest.filter((f) => hash().delete(String(f))).length;
    case "HLEN":
      return hash().size;
    case "HGETALL":
      return [...hash()].flat();
    default:
      throw new Error(`memory kv: ${name} not supported`);
  }
}

/** Runs commands in order; throws if any of them failed, so callers never report a false success. */
export async function kv(...cmds: Cmd[]): Promise<unknown[]> {
  if (MEMORY) return cmds.map(runMemory);
  if (!URL_ || !TOKEN) throw new Error("kv not configured");
  const res = await fetch(`${URL_.replace(/\/$/, "")}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify(cmds),
  });
  if (!res.ok) throw new Error(`kv ${res.status}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  const bad = out.find((r) => r.error);
  if (bad) throw new Error(`kv: ${bad.error}`);
  return out.map((r) => r.result ?? null);
}

/** HGETALL comes back as a flat [field, value, …] list. */
export function pairs(flat: unknown): [string, string][] {
  const a = (flat as string[]) ?? [];
  const out: [string, string][] = [];
  for (let i = 0; i + 1 < a.length; i += 2) out.push([a[i], a[i + 1]]);
  return out;
}

/** Fixed-window limit per client. Returns false when the caller should get a 429. */
export async function allow(request: Request, scope: string, perHour: number): Promise<boolean> {
  const ip = (request.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const key = `rl:${scope}:${ip}:${Math.floor(Date.now() / 3_600_000)}`;
  const [n] = await kv(["INCR", key], ["EXPIRE", key, 3700]);
  return Number(n) <= perHour;
}

// Client of the common map (/api/samples). Publishing is opt-in per well. The address label
// never leaves the phone and the position is rounded to a ~200 m grid before it is sent.
import type { Sample } from "../data/region";
import { getState, randomId, setState, upsertWell } from "./store";

const GRID = 0.002;
export const snap = (x: number) => +(Math.round(x / GRID) * GRID).toFixed(3);

export type ShareResult = "ok" | "offline" | "unavailable" | "error";

const API = () => `${import.meta.env.BASE_URL}api/samples`;

async function call(init?: RequestInit): Promise<{ status: ShareResult; json?: Record<string, unknown> }> {
  if (!navigator.onLine) return { status: "offline" };
  try {
    const res = await fetch(API(), init);
    const isJson = res.headers.get("content-type")?.includes("json");
    // 404 / HTML = static hosting without functions, 503 = no database connected.
    if (!isJson || res.status === 404 || res.status === 503) return { status: "unavailable" };
    const json = (await res.json()) as Record<string, unknown>;
    return { status: res.ok ? "ok" : "error", json };
  } catch {
    return { status: "error" };
  }
}

export const post = (body: object) => call({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

type Remote = Omit<Sample, "mode" | "label" | "levels">;

export const fromRemote = (r: Remote): Sample => ({ ...r, mode: "real", label: `№ ${r.id.slice(0, 6)}`, levels: [] });

/** Download the common map; the last copy stays available offline. */
export async function refreshShared(): Promise<ShareResult> {
  const { status, json } = await call();
  if (status === "ok") setState({ shared: ((json?.samples as Remote[]) ?? []).map(fromRemote), sharedAt: new Date().toISOString() });
  return status;
}

export async function publishWell(w: Sample): Promise<ShareResult> {
  if (w.mode !== "real") return "error"; // demo wells never leave the device
  const share = w.share ?? { id: randomId(), key: randomId(), at: "" };
  const { status } = await post({
    action: "upsert",
    id: share.id,
    key: share.key,
    owner: getState().owner,
    lat: snap(w.lat),
    lon: snap(w.lon),
    particlesPerL: w.particlesPerL,
    nitrate: w.nitrate,
    hardness: w.hardness,
    ph: w.ph,
    wellDepth: w.wellDepth,
    date: w.date,
    trust: w.trust,
  });
  if (status === "ok") {
    upsertWell({ ...w, share: { ...share, at: new Date().toISOString() } });
    await refreshShared();
  }
  return status;
}

export async function unpublishWell(w: Sample): Promise<ShareResult> {
  if (!w.share) return "ok";
  const { status } = await post({ action: "delete", id: w.share.id, key: w.share.key });
  if (status === "ok") {
    upsertWell({ ...w, share: undefined });
    await refreshShared();
  }
  return status;
}

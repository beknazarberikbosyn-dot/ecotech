import { beforeAll, describe, expect, it, vi } from "vitest";

vi.stubEnv("KV_MEMORY", "1");
vi.stubEnv("LAB_CODE", "lab-1");
vi.stubEnv("MODERATOR_CODE", "mod-1");
let api: typeof import("../../../api/samples");
beforeAll(async () => {
  api = await import("../../../api/samples");
});

const hex = (c: string) => c.repeat(32);
const body = (p: object = {}) => ({
  action: "upsert", id: hex("a"), key: hex("b"), owner: hex("c"), lat: 43.23567, lon: 76.94512, particlesPerL: 30, nitrate: 60,
  hardness: null, ph: 7.4, wellDepth: null, date: "2026-11-01", trust: "lab", ...p,
});
const post = async (b: object) => {
  const r = await api.POST(new Request("http://x/api/samples", { method: "POST", body: JSON.stringify(b) }));
  return { status: r.status, json: await r.json() };
};
const list = async () => (await (await api.GET()).json()).samples;

describe("common map API", () => {
  it("stores a sample others can read, without exact place or secrets", async () => {
    expect((await post(body())).status).toBe(200);
    const [s] = await list();
    expect(s).toMatchObject({ lat: 43.236, lon: 76.946, nitrate: 60, hardness: null });
    expect(s.trust).toBe("resident"); // "lab" cannot be claimed
    expect(JSON.stringify(s)).not.toContain(hex("b"));
    expect(s).not.toHaveProperty("keyHash");
    expect(s.owner).not.toBe(hex("c"));
  });
  it("a foreign key can neither change nor delete it", async () => {
    expect((await post(body({ key: hex("d"), nitrate: 0 }))).status).toBe(403);
    expect((await post({ action: "delete", id: hex("a"), key: hex("d") })).status).toBe(403);
  });
  it("a new test becomes history, not a second well, and drops the confirmation", async () => {
    expect((await post({ action: "confirm", id: hex("a"), code: "wrong" })).status).toBe(403);
    expect((await post({ action: "confirm", id: hex("a"), code: "lab-1" })).status).toBe(200);
    expect((await list())[0].confirmed).toBe("lab");
    await post(body({ nitrate: 20, date: "2026-12-01" }));
    const all = await list();
    expect(all).toHaveLength(1);
    expect(all[0].confirmed).toBeUndefined();
    expect(all[0].history).toMatchObject([{ nitrate: 60, date: "2026-11-01" }]);
  });
  it("only a moderator hides", async () => {
    expect((await post({ action: "hide", id: hex("a"), code: "lab-1" })).status).toBe(400);
    await post({ action: "hide", id: hex("a"), code: "mod-1" });
    expect(await list()).toHaveLength(0);
  });
  it("rejects nonsense and empty readings", async () => {
    expect((await post(body({ ph: 99 }))).status).toBe(400);
    expect((await post(body({ particlesPerL: null, nitrate: null, ph: null }))).status).toBe(400);
  });
});

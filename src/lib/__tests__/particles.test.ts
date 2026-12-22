import { describe, expect, it } from "vitest";
import { agreement, correctedCount, countParticles, NO_EDITS, photoQuality, toggleAt } from "../particles";

/** Dark-blue disc on black with orange dots; `blur` softens the dots, `gain` scales brightness. */
function photo({ size = 480, dots = 20, blur = 0.6, gain = 1, radius = 0.42, bg = 0 } = {}): ImageData {
  const data = new Uint8ClampedArray(size * size * 4);
  const pts = Array.from({ length: dots }, (_, i) => ({ x: size * (0.3 + 0.1 * (i % 5)), y: size * (0.3 + 0.1 * Math.floor(i / 5)) }));
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const inside = 1 / (1 + Math.exp((Math.hypot(x - size / 2, y - size / 2) - size * radius) / blur));
      let g = 0;
      for (const p of pts) {
        const d = Math.hypot(x - p.x, y - p.y);
        if (d < 30) g = Math.max(g, 1 / (1 + Math.exp((d - 4) / blur)));
      }
      const base = [3 + 17 * inside, 5 + 30 * inside, 13 + 97 * inside];
      const i = (y * size + x) * 4;
      [255, 170, 60].forEach((c, k) => (data[i + k] = bg + gain * (base[k] * (1 - g) + c * g)));
      data[i + 3] = 255;
    }
  return { data, width: size, height: size, colorSpace: "srgb" } as ImageData;
}

describe("photo quality", () => {
  it("accepts a sharp, dark, close photo", () => {
    expect(photoQuality(photo()).grade).toBe("good");
  });
  it("flags blur, bad light, bright background and a tiny filter separately", () => {
    expect(photoQuality(photo({ blur: 7 })).checks.sharp).toBe(false);
    expect(photoQuality(photo({ gain: 0.1 })).checks.light).toBe(false);
    expect(photoQuality(photo({ bg: 130 })).checks.background).toBe(false);
    expect(photoQuality(photo({ radius: 0.15 })).checks.scale).toBe(false);
  });
});

describe("manual correction", () => {
  const r = countParticles(photo());
  it("finds the drawn dots", () => expect(r.count).toBe(20));
  it("tap removes, second tap restores, empty tap adds", () => {
    const b = r.blobs[0];
    const e1 = toggleAt(r, NO_EDITS, { x: b.x + 1, y: b.y });
    expect(correctedCount(r, e1)).toMatchObject({ auto: 20, removed: 1, count: 19 });
    expect(correctedCount(r, toggleAt(r, e1, { x: b.x, y: b.y })).count).toBe(20);
    expect(correctedCount(r, toggleAt(r, NO_EDITS, { x: 5, y: 5 }))).toMatchObject({ added: 1, count: 21 });
  });
  it("measures agreement only on reviewed photos", () => {
    const a = agreement([
      { auto: 20, removed: 5, added: 5, reviewed: true },
      { auto: 100, removed: 100, added: 0, reviewed: false },
    ]);
    expect(a).toEqual({ photos: 1, precision: 0.75, recall: 0.75 });
  });
});

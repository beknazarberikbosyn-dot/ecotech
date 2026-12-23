import { expect, it } from "vitest";
import { zones } from "../zones";
it("keeps distant settlements separate and selects the densest first", () => {
  const points = [51, 51.4, 51.401, 51.402, 51.001].map(lat => ({lat,lon:71}));
  expect(zones(points,2).map(z => z.count)).toEqual([3,2]);
  expect(zones([],2)).toEqual([]);
});

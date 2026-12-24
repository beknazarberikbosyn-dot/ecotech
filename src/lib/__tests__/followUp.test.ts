import { expect, it } from "vitest";
import { followUp } from "../followUp";

it("keeps high risk first even without a complete index", () => {
  expect(followUp({ level: "high", missing: ["particlesPerL"], neighbours: 0 })).toEqual(["lab", "photo"]);
});
it("does not confuse missing readings with zero or count the well itself", () => {
  expect(followUp({ level: "unknown", missing: ["nitrate"], neighbours: 4 })).toEqual(["nitrate", "nearby"]);
  expect(followUp({ level: "low", missing: [], neighbours: 5 })).toEqual(["repeat"]);
});

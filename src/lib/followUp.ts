import { MIN_NEIGHBOURS, type Risk } from "./risk";

export function followUp(risk: Pick<Risk, "level" | "missing" | "neighbours">) {
  const actions: ("lab" | "nitrate" | "photo" | "nearby" | "repeat")[] = [];
  if (risk.level === "high") actions.push("lab");
  if (risk.missing.includes("nitrate")) actions.push("nitrate");
  if (risk.missing.includes("particlesPerL")) actions.push("photo");
  else if (risk.neighbours < MIN_NEIGHBOURS) actions.push("nearby");
  if (!actions.length) actions.push("repeat");
  return actions;
}

import type { RiskLevel } from "../lib/risk";
import { useT } from "../i18n";

/** `alone`: there were no neighbours to compare with, so "below neighbours" would be untrue. */
export function Stamp({ level, alone, children }: { level: RiskLevel; alone?: boolean; children?: React.ReactNode }) {
  const { t } = useT();
  return <span className={`stamp ${level}`}>{children ?? t(alone && level === "low" ? "pass.level.lowAlone" : (`pass.level.${level}` as const))}</span>;
}

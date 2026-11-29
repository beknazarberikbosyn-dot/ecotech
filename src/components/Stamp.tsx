import type { RiskLevel } from "../lib/risk";
import { useT } from "../i18n";

export function Stamp({ level, children }: { level: RiskLevel; children?: React.ReactNode }) {
  const { t } = useT();
  return <span className={`stamp ${level}`}>{children ?? t(`pass.level.${level}` as const)}</span>;
}

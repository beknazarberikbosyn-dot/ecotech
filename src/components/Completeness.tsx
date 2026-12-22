import type { Readings } from "../data/region";
import { KEY_MEASURES, MEASURES, type MeasureKey } from "../lib/risk";
import { useT, type Key } from "../i18n";
import { IconCheck, IconWarn } from "./Icons";

export const MEASURE_LABEL: Record<MeasureKey, Key> = {
  particlesPerL: "pass.particles",
  nitrate: "pass.nitrate",
  hardness: "pass.hardness",
  ph: "pass.ph",
};

/** What was measured, what was not, and whether that is enough for a verdict. */
export function Completeness({ readings }: { readings: Readings }) {
  const { t } = useT();
  const done = MEASURES.filter((k) => readings[k] != null);
  const missingKey = KEY_MEASURES.filter((k) => readings[k] == null);
  const pct = Math.round((100 * done.length) / MEASURES.length);
  return (
    <div className="complete">
      <div className="range-row">
        <strong>{t("complete.title")}</strong>
        <span className="num">{pct}%</span>
      </div>
      <div className="complete-bar" role="img" aria-label={`${t("complete.title")}: ${pct}%`}>
        {MEASURES.map((k) => (
          <i key={k} className={readings[k] != null ? "on" : ""} />
        ))}
      </div>
      <ul>
        {MEASURES.map((k) => (
          <li key={k} className={readings[k] == null ? "off" : ""}>
            {readings[k] == null ? <IconWarn size={15} /> : <IconCheck size={15} />} {t(MEASURE_LABEL[k])}: {readings[k] == null ? t("complete.no") : t("complete.yes")}
          </li>
        ))}
      </ul>
      {missingKey.length > 0 && <p className="muted">{t("complete.need", { list: missingKey.map((k) => t(MEASURE_LABEL[k]).toLowerCase()).join(", ") })}</p>}
    </div>
  );
}

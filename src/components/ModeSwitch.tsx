import { useT } from "../i18n";
import { useMode } from "../lib/data";
import { setState } from "../lib/store";
import type { Mode } from "../data/region";

/** Demo data and real measurements are two separate worlds; this is the only door between them. */
export function ModeSwitch() {
  const { t } = useT();
  const mode = useMode();
  return (
    <div className="mode-switch" role="group" aria-label={t("mode.label")}>
      {(["demo", "real"] as Mode[]).map((m) => (
        <button key={m} type="button" aria-pressed={mode === m} onClick={() => setState({ mode: m })}>
          {t(`mode.${m}` as const)}
        </button>
      ))}
    </div>
  );
}

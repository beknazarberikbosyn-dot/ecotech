import { Link } from "react-router-dom";
import { useT } from "../i18n";
import { useStore } from "../lib/store";
import { useMode, useScores } from "../lib/data";
import { Stamp } from "../components/Stamp";
import { IconArrow } from "../components/Icons";
import { SYNTHETIC_SAMPLES } from "../data/region";

export function Wells() {
  const { t } = useT();
  const mode = useMode();
  const every = useStore((s) => s.wells);
  const wells = every.filter((w) => w.mode === mode);
  const elsewhere = every.length - wells.length;
  const scores = useScores();
  const demo = SYNTHETIC_SAMPLES[7];
  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{t("wells.title")}</h1>
        <Link className="btn btn-primary btn-sm" to="/check">
          {t("nav.check")}
        </Link>
      </div>
      {wells.length === 0 ? (
        <div className="empty">
          <p className="lede" style={{ marginTop: 0 }}>
            {t("wells.empty")}
          </p>
          <div className="row">
            <Link className="btn btn-primary" to="/check">
              {t("hero.cta")} <IconArrow />
            </Link>
            <Link className="btn" to={`/passport/${demo.id}`}>
              {t("wells.demo")}
            </Link>
          </div>
        </div>
      ) : (
        <ul className="well-list">
          {wells.map((w) => {
            const r = scores.get(w.id);
            return (
              <li key={w.id}>
                <Link to={`/passport/${w.id}`}>
                  <span>
                    <strong>{w.label}</strong>
                    <span className="muted num" style={{ display: "block" }}>
                      {w.date} · {w.particlesPerL ?? "—"} шт/л · NO₃ {w.nitrate ?? "—"}
                      {r ? ` · ${t("complete.title")} ${r.completeness}%` : ""}
                      {w.share ? ` · ${t("share.badge")}` : ""}
                    </span>
                  </span>
                  {r && <Stamp level={r.level} alone={r.percentile == null} />}
                  <strong className="num" style={{ fontSize: "1.6rem" }}>
                    {r?.score ?? "—"}
                  </strong>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {elsewhere > 0 && (
        <p className="muted" style={{ marginTop: 18 }}>
          {t(mode === "demo" ? "wells.inReal" : "wells.inDemo", { n: elsewhere })}
        </p>
      )}
    </div>
  );
}

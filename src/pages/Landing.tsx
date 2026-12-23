import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useT } from "../i18n";
import { CrossSection, type SectionWell } from "../components/CrossSection";
import { ParticleCounter } from "../components/ParticleCounter";
import { Swatch } from "../components/Patterns";
import { IconArrow, IconMap, SourceSymbol } from "../components/Icons";
import { Stamp } from "../components/Stamp";
import { REGION, SOURCES, SYNTHETIC_SAMPLES } from "../data/region";
import { distKm } from "../lib/geo";
import { useScores, useSourceAnalysis } from "../lib/data";
import { MiniMap } from "../components/MiniMap";

export function Landing() {
  const { t, lang } = useT();
  // The landing page explains the method on the demo set in either mode; it is labelled as such.
  const scores = useScores("demo");
  const { ranked } = useSourceAnalysis("demo");
  const [sel, setSel] = useState<string | null>(null);

  // Three real wells from the (synthetic) set at growing distance from the landfill:
  // the section shows the model's actual scores, not decoration.
  const heroWells: SectionWell[] = useMemo(() => {
    const lf = SOURCES[0];
    const sorted = [...SYNTHETIC_SAMPLES].sort((a, b) => distKm(lf, a) - distKm(lf, b));
    const picks = [sorted[2], sorted[Math.floor(sorted.length * 0.35)], sorted[sorted.length - 4]];
    return picks.map((s, i) => {
      const r = scores.get(s.id)!;
      return { id: s.id, x: [330, 520, 700][i], depth: s.wellDepth, label: s.label, score: r.score, level: r.level };
    });
  }, [scores]);

  const selected = SYNTHETIC_SAMPLES.find((s) => s.id === sel);
  const selRisk = sel ? scores.get(sel) : undefined;

  return (
    <>
      {/* ---------- hero: sheet + section I–I′ ---------- */}
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <div className="cartouche" aria-label="Tamshy">
              <span>Tamshy</span>
              <span>{t("brand.meaning")}</span>
              <span>{lang === "en" ? "Sheet" : lang === "kk" ? "Парақ" : "Лист"}</span>
              <span className="num">
                {REGION.sheet} · {REGION.title[lang]}
              </span>
            </div>
            <h1>{t("hero.title")}</h1>
            <p className="lede" style={{ marginTop: 0 }}>
              {t("hero.lead")}
            </p>
            <div className="hero-actions">
              <Link viewTransition to="/check" className="btn btn-primary">
                {t("hero.cta")} <IconArrow />
              </Link>
              <Link viewTransition to="/map" className="btn">
                <IconMap /> {t("hero.cta2")}
              </Link>
            </div>
            <p className="hero-note">{t("hero.note")}</p>
          </div>
          <figure className="hero-section">
            <CrossSection wells={heroWells} selected={sel} onSelect={(id) => setSel((s) => (s === id ? null : id))} title={t("section.caption")} />
            <figcaption>
              <div className="xsec-caption" aria-live="polite">
                {selected && selRisk ? (
                  <span key={selected.id} className="row" style={{ gap: 12 }}>
                    <Stamp level={selRisk.level} />
                    <span>
                      <strong>{selected.label}</strong> · <span className="num">{selected.particlesPerL}</span> шт/л · NO₃{" "}
                      <span className="num">{selected.nitrate}</span> · <Link viewTransition to={`/passport/${selected.id}`}>{t("map.open")}</Link>
                    </span>
                  </span>
                ) : (
                  <>
                    <span>{t("section.caption")}</span>
                    <span>{t("section.tap")}</span>
                  </>
                )}
              </div>
              <div className="legend">
                <span className="legend-item">
                  <Swatch id="soil" /> {t("legend.soil")}
                </span>
                <span className="legend-item">
                  <Swatch id="loam" /> {t("legend.loam")}
                </span>
                <span className="legend-item">
                  <Swatch id="sand" /> {t("legend.sand")}
                </span>
                <span className="legend-item">
                  <Swatch id="clay" /> {t("legend.clay")}
                </span>
                <span className="legend-item">
                  <svg viewBox="0 0 26 14" aria-hidden="true" style={{ border: 0 }}>
                    <path d="M1 7h24" stroke="var(--aquifer)" strokeWidth="2" strokeDasharray="5 3" />
                  </svg>
                  {t("legend.table")}
                </span>
                <span className="legend-item">
                  <svg viewBox="0 0 26 14" aria-hidden="true" style={{ border: 0 }}>
                    <path d="M1 10C8 2 18 2 25 10" fill="none" stroke="var(--isoline)" strokeWidth="1.8" />
                  </svg>
                  {t("legend.plume")}
                </span>
              </div>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ---------- loam: the field protocol ---------- */}
      <section className="stratum s-loam" aria-labelledby="how-h">
        <div className="stratum-depth" aria-hidden="true">
          <span>0 м</span>
          <span>2 м</span>
        </div>
        <div className="wrap how-grid">
          <div>
            <h2 id="how-h">{t("how.title")}</h2>
            <p className="lede">{t("how.lead")}</p>
          </div>
          <ol className="protocol">
            {(["how.1", "how.2", "how.3", "how.4"] as const).map((k, i) => (
              <li key={k}>
                <span className="step-n num">{i + 1}</span>
                <span>{t(k)}</span>
                <span className="step-time num">{["15 мин", "10 мин", "2 мин", "1 мин"][i]}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- aquifer: live counter ---------- */}
      <section className="stratum s-aquifer" aria-labelledby="demo-h">
        <div className="stratum-depth" aria-hidden="true">
          <span>12 м</span>
          <span>30 м</span>
        </div>
        <div className="wrap demo-grid">
          <div>
            <h2 id="demo-h">{t("demo.title")}</h2>
            <p className="lede">{t("demo.lead")}</p>
            <div className="hero-actions" style={{ marginTop: 28 }}>
              <Link viewTransition to="/check" className="btn">
                {t("hero.cta")} <IconArrow />
              </Link>
            </div>
          </div>
          <ParticleCounter initial="moderate" />
        </div>
      </section>

      {/* ---------- paper: map + suspicion ranking ---------- */}
      <section className="stratum s-paper" aria-labelledby="map-h">
        <div className="wrap teaser-grid">
          <div>
            <h2 id="map-h">{t("mapteaser.title")}</h2>
            <p className="lede">{t("mapteaser.lead")}</p>
            <h3 style={{ marginTop: 36, marginBottom: 12, fontSize: "1rem" }}>{t("mapteaser.rank")}</h3>
            <ol className="rank">
              {ranked.slice(0, 5).map((r) => (
                <li key={r.source.id}>
                  <SourceSymbol kind={r.source.kind} />
                  <span>
                    {r.source.name[lang]}
                    <span className="kind">{t("map.wells", { n: r.wells })} · {t(`conf.${r.confidence}` as const)}</span>
                  </span>
                  <span className="bar" aria-hidden="true">
                    <i style={{ width: `${r.index ?? 0}%` }} />
                  </span>
                  <strong className="num" style={{ textAlign: "right" }}>
                    {r.index ?? "—"}
                  </strong>
                </li>
              ))}
            </ol>
            <p className="muted" style={{ marginTop: 10 }}>
              {t("map.formula")}
            </p>
            <div className="hero-actions" style={{ marginTop: 24 }}>
              <Link viewTransition to="/map" className="btn btn-primary">
                <IconMap /> {t("hero.cta2")}
              </Link>
            </div>
          </div>
          <Link viewTransition to="/map" className="teaser-map" aria-label={t("hero.cta2")}>
            <MiniMap mode="demo" />
          </Link>
        </div>
      </section>

      {/* ---------- clay: honesty ---------- */}
      <section className="stratum s-clay" aria-labelledby="honest-h">
        <div className="wrap">
          <h2 id="honest-h">{t("honest.title")}</h2>
          <div className="honest-grid">
            {([1, 2, 3] as const).map((n) => (
              <div key={n}>
                <h3>{t(`honest.${n}t` as const)}</h3>
                <p>{t(`honest.${n}` as const)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- bedrock: close ---------- */}
      <section className="stratum s-ink" aria-labelledby="close-h">
        <div className="wrap close-grid">
          <div>
            <h2 id="close-h">{t("close.title")}</h2>
            <p className="lede">{t("close.lead")}</p>
          </div>
          <div className="hero-actions" style={{ justifyContent: "flex-start" }}>
            <Link viewTransition to="/check" className="btn btn-primary">
              {t("hero.cta")} <IconArrow />
            </Link>
            <Link viewTransition to="/appeal" className="btn">
              {t("nav.appeal")}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

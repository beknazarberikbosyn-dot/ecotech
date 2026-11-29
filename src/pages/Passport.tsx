import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useT, type Key } from "../i18n";
import { findSample, useAllSamples, useScores, useSources } from "../lib/data";
import { removeWell, setState, upsertWell, useStore } from "../lib/store";
import { recommendFilters, yearlyCost, fmtTenge } from "../lib/actions";
import { distKm } from "../lib/geo";
import { CrossSection } from "../components/CrossSection";
import { LevelChart } from "../components/LevelChart";
import { Stamp } from "../components/Stamp";
import { IconFilter, IconFlask, IconLetter, IconMap, IconPrint, IconTrash, IconCheck } from "../components/Icons";
import type { Factor } from "../lib/risk";

export function Passport() {
  const { id = "" } = useParams();
  const { t, lang } = useT();
  const nav = useNavigate();
  const wells = useStore((s) => s.wells);
  const prices = useStore((s) => s.prices);
  const all = useAllSamples();
  const scores = useScores();
  const sources = useSources();
  const w = findSample(id, wells);
  const risk = w ? scores.get(w.id) : undefined;
  const [newLevel, setNewLevel] = useState("");

  const highNearby = useMemo(() => {
    if (!w) return 0;
    return all.filter((s) => distKm(s, w) <= 2 && scores.get(s.id)?.level === "high").length;
  }, [all, scores, w]);

  if (!w || !risk) {
    return (
      <div className="wrap page">
        <div className="empty">
          <h1 style={{ fontSize: "2rem" }}>{t("pass.title")}</h1>
          <p>{t("pass.notFound")}</p>
          <Link className="btn btn-primary" to="/check">
            {t("nav.check")}
          </Link>
        </div>
      </div>
    );
  }

  const filters = recommendFilters(w, risk.percentile);
  const cost = yearlyCost(prices);
  const maxCost = Math.max(cost.bottled, cost.filterFirstYear, 1);
  const levels = w.levels;
  const drop = levels.length > 1 ? levels[levels.length - 1].depthToWater - levels[0].depthToWater : 0;

  const factorText = (f: Factor) => {
    if (f.key === "source") {
      const src = sources.find((s) => s.id === f.vars.id);
      return src ? t("factor.source", { ...f.vars, name: src.name[lang] }) : t("factor.sourceNone");
    }
    return t(`factor.${f.key}` as Key, f.vars);
  };

  return (
    <div className="wrap page">
      <div className="page-head">
        <div>
          <p className="muted num" style={{ marginBottom: 6 }}>
            {t("pass.title")} · {w.id} · {w.date} · {t(`trust.${w.trust}` as Key)}
            {!w.mine && ` · ${t("map.synthetic")}`}
          </p>
          <h1>{w.label}</h1>
        </div>
        <div className="row no-print">
          <button className="btn btn-sm" onClick={() => window.print()}>
            <IconPrint /> {t("pass.print")}
          </button>
          <Link className="btn btn-sm" to={`/map?focus=${w.id}`}>
            <IconMap /> {t("pass.onmap")}
          </Link>
          {w.mine && (
            <button
              className="btn btn-sm btn-ghost"
              onClick={() => {
                removeWell(w.id);
                nav("/wells");
              }}
            >
              <IconTrash /> {t("pass.delete")}
            </button>
          )}
        </div>
      </div>

      <div className="pass-grid">
        <div className="stack">
          <section className="sheet sheet-pad" aria-labelledby="risk-h">
            <h2 id="risk-h" className="block-title">
              {t("pass.risk")}
              <span className="muted" style={{ fontWeight: 500 }}>
                {t("pass.indicative")}
              </span>
            </h2>
            <div className="score">
              <span className="score-num num">{risk.score}</span>
              <div>
                <Stamp level={risk.level} />
                <div className="score-scale" aria-hidden="true">
                  <i style={{ left: `${risk.score}%` }} />
                </div>
                <div className="score-ticks num" aria-hidden="true">
                  <span>0</span>
                  <span>35</span>
                  <span>60</span>
                  <span>100</span>
                </div>
              </div>
            </div>
            <h3 style={{ margin: "26px 0 6px", fontSize: "1rem" }}>{t("pass.why")}</h3>
            <ul className="factors">
              {risk.factors.map((f) => (
                <li key={f.key} className={f.points === 0 ? "zero" : ""}>
                  <span>{factorText(f)}</span>
                  <span className="fbar" aria-hidden="true">
                    <i style={{ width: `${(f.points / f.max) * 100}%` }} />
                  </span>
                  <span className="pts num">
                    +{f.points}
                    <span className="muted" style={{ fontWeight: 500 }}>
                      /{f.max}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <section className="sheet" aria-labelledby="sec-h">
            <h2 id="sec-h" className="block-title sheet-pad" style={{ paddingBottom: 0, marginBottom: 8 }}>
              {t("pass.section")}
            </h2>
            <div style={{ aspectRatio: "16 / 10", borderTop: "1.5px solid var(--ink)", overflow: "hidden", display: "grid" }}>
              <CrossSection
                title={t("pass.section")}
                fit="slice"
                strength={Math.min(1.35, 0.35 + risk.percentile)}
                wells={[{ id: w.id, x: 560, depth: w.wellDepth, label: w.label, score: risk.score, level: risk.level }]}
              />
            </div>
          </section>

          <section className="sheet sheet-pad" aria-labelledby="read-h">
            <h2 id="read-h" className="block-title">
              {t("pass.readings")}
            </h2>
            <dl className="readings">
              <div>
                <dt>{t("pass.particles")}</dt>
                <dd className="num">
                  {w.particlesPerL} <small>шт/л</small>
                </dd>
              </div>
              <div>
                <dt>{t("pass.nitrate")}</dt>
                <dd className="num">
                  {w.nitrate} <small>мг/л</small>
                </dd>
              </div>
              <div>
                <dt>{t("pass.hardness")}</dt>
                <dd className="num">
                  {w.hardness} <small>ммоль/л</small>
                </dd>
              </div>
              <div>
                <dt>{t("pass.ph")}</dt>
                <dd className="num">{w.ph}</dd>
              </div>
              <div>
                <dt>{t("pass.depth")}</dt>
                <dd className="num">
                  {w.wellDepth} <small>м</small>
                </dd>
              </div>
              <div>
                <dt>{t("pass.trust")}</dt>
                <dd style={{ fontSize: "1rem" }}>{t(`trust.${w.trust}` as Key)}</dd>
              </div>
            </dl>
            <p className="muted" style={{ marginTop: 12 }}>
              {t("pass.relative", { p: Math.round(risk.percentile * 100), k: risk.neighbours })}
            </p>
          </section>

          <section className="sheet sheet-pad levels" aria-labelledby="lvl-h">
            <h2 id="lvl-h" className="block-title">
              {t("pass.levels")}
              {levels.length > 1 && (
                <span className="muted num" style={{ fontWeight: 500 }}>
                  {drop > 0.4 ? t("pass.levelsTrend", { d: drop.toFixed(1) }) : t("pass.levelsStable")}
                </span>
              )}
            </h2>
            <LevelChart levels={levels} label={t("pass.levels")} />
            {w.mine && (
              <form
                className="row no-print"
                style={{ marginTop: 14 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  const v = Number(newLevel);
                  if (!newLevel || Number.isNaN(v)) return;
                  const month = new Date().toISOString().slice(0, 7);
                  upsertWell({ ...w, levels: [...w.levels.filter((l) => l.month !== month), { month, depthToWater: v }].sort((a, b) => a.month.localeCompare(b.month)) });
                  setNewLevel("");
                }}
              >
                <label className="visually-hidden" htmlFor="nl">
                  {t("level.depth")}
                </label>
                <input id="nl" className="input num" style={{ maxWidth: 180 }} type="number" step="0.1" inputMode="decimal" placeholder={t("level.depth")} value={newLevel} onChange={(e) => setNewLevel(e.target.value)} />
                <button className="btn btn-sm" type="submit">
                  {t("pass.addLevel")}
                </button>
              </form>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="sheet sheet-pad" aria-labelledby="todo-h">
            <h2 id="todo-h" className="block-title">
              {t("pass.todo")}
            </h2>
            <ul className="todo">
              {filters.map((f) => (
                <li key={f}>
                  {f === "none" ? <IconCheck /> : <IconFilter />}
                  <span>{t(`todo.${f}` as Key)}</span>
                </li>
              ))}
              {risk.level === "high" && (
                <li>
                  <IconFlask />
                  <span>{t("todo.lab")}</span>
                </li>
              )}
              {highNearby >= 3 && (
                <li>
                  <IconLetter />
                  <span>
                    {t("todo.appeal", { n: highNearby })} <Link to={`/appeal?lat=${w.lat}&lon=${w.lon}`}>{t("nav.appeal")}</Link>
                  </span>
                </li>
              )}
            </ul>
          </section>

          <section className="sheet sheet-pad" aria-labelledby="cost-h">
            <h2 id="cost-h" className="block-title">
              {t("pass.cost")}
            </h2>
            <div className="costs">
              <div className="cost-row">
                <span>{t("pass.bottled")}</span>
                <strong className="num">{fmtTenge(cost.bottled)}</strong>
                <span className="cost-bar" aria-hidden="true">
                  <i style={{ width: `${(cost.bottled / maxCost) * 100}%`, background: "var(--stamp)" }} />
                </span>
              </div>
              <div className="cost-row">
                <span>{t("pass.filter")}</span>
                <strong className="num">{fmtTenge(cost.filterFirstYear)}</strong>
                <span className="cost-bar" aria-hidden="true">
                  <i style={{ width: `${(cost.filterFirstYear / maxCost) * 100}%`, background: "var(--aquifer)" }} />
                </span>
              </div>
              <div className="cost-row">
                <span>{t("pass.filterNext")}</span>
                <strong className="num">{fmtTenge(cost.filterNextYears)}</strong>
                <span className="cost-bar" aria-hidden="true">
                  <i style={{ width: `${(cost.filterNextYears / maxCost) * 100}%`, background: "var(--clay)" }} />
                </span>
              </div>
              <p style={{ marginTop: 6, fontWeight: 650 }}>{Number.isFinite(cost.paybackMonths) ? t("pass.payback", { n: cost.paybackMonths }) : t("pass.noPayback")}</p>
            </div>
            <details className="prices no-print">
              <summary>{t("pass.prices")}</summary>
              <div className="two">
                {(
                  [
                    ["bottle19", "pass.bottle19"],
                    ["litresPerDay", "pass.lpd"],
                    ["filterCost", "pass.filterCost"],
                    ["cartridgePerYear", "pass.cartridge"],
                  ] as const
                ).map(([k, label]) => (
                  <div className="field" key={k}>
                    <label htmlFor={`p-${k}`}>{t(label)}</label>
                    <input
                      id={`p-${k}`}
                      className="input num"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={prices[k]}
                      onChange={(e) => setState((s) => ({ prices: { ...s.prices, [k]: Math.max(0, Number(e.target.value) || 0) } }))}
                    />
                  </div>
                ))}
              </div>
            </details>
          </section>
        </div>
      </div>
    </div>
  );
}

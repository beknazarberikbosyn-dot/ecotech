import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useT, type Key } from "../i18n";
import { findSample, useAllSamples, useScores, useSources } from "../lib/data";
import { removeWell, setState, upsertWell, useStore } from "../lib/store";
import { recommendFilters, yearlyCost, fmtTenge } from "../lib/actions";
import { distKm } from "../lib/geo";
import { agreement } from "../lib/particles";
import { PassportCode } from "../components/PassportCode";
import { Readout } from "../components/Probe";
import { refreshShared, publishWell, unpublishWell, type ShareResult } from "../lib/share";
import { Completeness } from "../components/Completeness";
import { CrossSection } from "../components/CrossSection";
import { LevelChart } from "../components/LevelChart";
import { Stamp } from "../components/Stamp";
import { IconFilter, IconFlask, IconLetter, IconMap, IconPrint, IconTrash, IconCheck, IconWarn } from "../components/Icons";
import type { Factor } from "../lib/risk";

import { followUp } from "../lib/followUp";
import { MIN_NEIGHBOURS } from "../lib/risk";

const actions = {
  lab: { ru: "Приоритет — лабораторная проверка. До уточнения используйте проверенный источник питьевой воды.", kk: "Алдымен зертханада тексертіңіз. Нәтиже шыққанша тексерілген ауыз су көзін пайдаланыңыз.", en: "Prioritize lab testing. Use a verified drinking water source until results are clear." },
  nitrate: { ru: "Измерьте нитраты в мг/л. Фото фильтра их не показывает.", kk: "Нитраттарды мг/л өлшеңіз. Сүзгі суретінен олар көрінбейді.", en: "Measure nitrate in mg/L. A filter photo cannot show it." },
  photo: { ru: "Добавьте подсчёт видимых частиц на литр. Их состав определяет лаборатория.", kk: "Бір литрдегі көрінетін бөлшектер санын қосыңыз. Құрамын зертхана анықтайды.", en: "Add a visible particle count per litre. Composition requires lab testing." },
  nearby: { ru: "Для сравнения частиц нужны соседние пробы в радиусе 10 км. Не хватает", kk: "Бөлшектерді салыстыру үшін 10 км ішіндегі көрші сынамалар қажет. Жетіспейді", en: "Particle comparison requires nearby samples within 10 km. Still needed" },
  repeat: { ru: "Повторите замер в тех же условиях и сравните отдельные показатели в истории.", kk: "Өлшемді сол жағдайда қайталап, тарихтағы жеке көрсеткіштерді салыстырыңыз.", en: "Repeat under the same conditions and compare individual readings in the history." },
};

export function Passport() {
  const { id = "" } = useParams();
  const { t, lang } = useT();
  const nav = useNavigate();
  const wells = useStore((s) => s.wells);
  const prices = useStore((s) => s.prices);
  const shared = useStore((s) => s.shared);
  const w = findSample(id, wells, shared) ?? wells.find(item=>item.share?.id===id);
  useEffect(()=>{ if (!w && navigator.onLine) void refreshShared(); },[id,!!w]);
  // The passport always uses the data set its well belongs to, whatever the switch says.
  const mode = w?.mode ?? "demo";
  const all = useAllSamples(mode);
  const scores = useScores(mode);
  const sources = useSources(mode);
  const [share, setShare] = useState<ShareResult | "busy" | null>(null);
  useEffect(() => {
    if (w) setState((s) => (s.mode === w.mode ? {} : { mode: w.mode }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when another passport is opened
  }, [id,w?.mode]);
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
  const agr = agreement(wells.filter((x) => x.mode === mode && x.photo).map((x) => x.photo!));
  const cost = yearlyCost(prices);
  const maxCost = Math.max(cost.bottled, cost.filterFirstYear, 1);
  const levels = w.levels;
  const drop = levels.length > 1 ? levels[levels.length - 1].depthToWater - levels[0].depthToWater : 0;

  const factorText = (f: Factor) => {
    if (!f.assessed) {
      if (f.key === "particles" && w.particlesPerL != null) return t("factor.particlesAlone", { n: w.particlesPerL });
      return t(`factor.${f.key}Off` as Key);
    }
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
            {w.mode === "demo" && ` · ${t("map.synthetic")}`}
            {w.confirmed && ` · ${t(`confirmed.${w.confirmed}` as Key)}`}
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
            <Link className="btn btn-sm" to={`/check?well=${w.id}`}>
              <IconFlask /> {t("pass.again")}
            </Link>
          )}
          {w.mine && (
            <button
              className="btn btn-sm btn-ghost"
              onClick={async () => {
                if (w.share && (await unpublishWell(w)) !== "ok") return setShare("error");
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
              <span className="score-num num">{risk.score ?? "—"}</span>
              <div>
                <Stamp level={risk.level} alone={risk.percentile == null} />
                <div className="score-scale" aria-hidden="true">
                  {risk.score != null && <i style={{ left: `${risk.score}%` }} />}
                </div>
                <div className="score-ticks num" aria-hidden="true">
                  <span>0</span>
                  <span>35</span>
                  <span>60</span>
                  <span>100</span>
                </div>
              </div>
            </div>
            <p className="muted">
              {{ru:"Вес учтённых факторов",kk:"Ескерілген факторлардың салмағы",en:"Assessed factor weight"}[lang]}: {risk.factors.reduce((n,f)=>n+(f.assessed ? f.max : 0),0)}/100.{" "}
              {{ru:"Сравнивайте в истории отдельные замеры. Состав факторов и соседних проб меняет индекс.",kk:"Тарихтағы жеке өлшемдерді салыстырыңыз. Индекс факторлар мен көрші сынамаларға тәуелді.",en:"Compare individual readings in history. Available factors and neighbouring samples affect the index."}[lang]}
            </p>
            {risk.alerts.map((a) => (
              <div key={a.key} className="notice" role="alert" style={{ marginTop: 14 }}>
                <IconWarn />
                <span>{t(`alert.${a.key}` as Key, { v: a.value, lim: a.limit })}</span>
              </div>
            ))}
            {risk.score == null && <p style={{ marginTop: 14, fontWeight: 650 }}>{t(risk.level === "high" ? "pass.noIndexHigh" : "pass.noIndex")}</p>}
            <Completeness readings={w} />
            {w.probe && <Readout value={w.probe} />}
            {w.share ? <PassportCode id={w.share.id}/> : !w.mine && <PassportCode id={w.id}/>}
            <section style={{ marginTop: 18 }}>
              <h3>{{ru:"Что проверить дальше", kk:"Келесі тексеріс", en:"What to check next"}[lang]}</h3>
              <ol>
                {followUp(risk).map(step => (
                  <li key={step}>{actions[step][lang]}{step === "nearby" && `: ${MIN_NEIGHBOURS - risk.neighbours}`}</li>
                ))}
              </ol>
              <p className="muted">{{ru:"Индекс не подтверждает пригодность воды для питья.", kk:"Индекс судың ішуге жарамдылығын растамайды.", en:"The index cannot certify drinking water safety."}[lang]}</p>
            </section>
            <h3 style={{ margin: "26px 0 6px", fontSize: "1rem" }}>{t("pass.why")}</h3>
            <ul className="factors">
              {risk.factors.map((f) => (
                <li key={f.key} className={!f.assessed || f.points === 0 ? "zero" : ""}>
                  <span>{factorText(f)}</span>
                  <span className="fbar" aria-hidden="true">
                    <i style={{ width: `${(f.points / f.max) * 100}%` }} />
                  </span>
                  <span className="pts num">
                    {f.assessed ? (
                      <>
                        +{f.points}
                        <span className="muted" style={{ fontWeight: 500 }}>
                          /{f.max}
                        </span>
                      </>
                    ) : (
                      "—"
                    )}
                  </span>
                </li>
              ))}
            </ul>
            {risk.score != null && risk.factors.some((f) => !f.assessed) && (
              <p className="muted" style={{ marginTop: 10 }}>
                {t("pass.partial", { n: risk.factors.filter((f) => f.assessed).length })}
              </p>
            )}
          </section>

          <section className="sheet" aria-labelledby="sec-h">
            <h2 id="sec-h" className="block-title sheet-pad" style={{ paddingBottom: 0, marginBottom: 8 }}>
              {t("pass.section")}
              <span className="muted" style={{ fontWeight: 500 }}>
                {t("pass.sectionNote")}
              </span>
            </h2>
            <div style={{ aspectRatio: "16 / 10", borderTop: "1.5px solid var(--ink)", overflow: "hidden", display: "grid" }}>
              <CrossSection
                title={t("pass.section")}
                fit="slice"
                showLandfill={mode === "demo"}
                strength={mode === "demo" ? Math.min(1.35, 0.35 + (risk.percentile ?? 0)) : 0}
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
                  <Val v={w.particlesPerL} unit="шт/л" />
                </dd>
              </div>
              <div>
                <dt>{t("pass.nitrate")}</dt>
                <dd className="num">
                  <Val v={w.nitrate} unit="мг/л" />
                </dd>
              </div>
              <div>
                <dt>{t("pass.hardness")}</dt>
                <dd className="num">
                  <Val v={w.hardness} unit="ммоль/л" />
                </dd>
              </div>
              <div>
                <dt>{t("pass.ph")}</dt>
                <dd className="num">
                  <Val v={w.ph} />
                </dd>
              </div>
              <div>
                <dt>{t("pass.depth")}</dt>
                <dd className="num">
                  <Val v={w.wellDepth} unit="м" none={t("complete.unknown")} />
                </dd>
              </div>
              <div>
                <dt>{t("pass.trust")}</dt>
                <dd style={{ fontSize: "1rem" }}>{t(`trust.${w.trust}` as Key)}</dd>
              </div>
            </dl>
            <p className="muted" style={{ marginTop: 12 }}>
              {risk.percentile != null ? t("pass.relative", { p: Math.round(risk.percentile * 100), k: risk.neighbours }) : t("pass.noNeighbours", { k: risk.neighbours })}
            </p>
            {w.particlesPerL != null && <p className="muted">{t("photo.notPlastic")}</p>}
            {w.photo && (
              <p className="muted num">
                {t("pass.photo", { a: w.photo.auto, r: w.photo.removed, n: w.photo.added })} {t(`photo.grade.${w.photo.grade}` as Key)}.{" "}
                {agr.photos > 0 && agr.precision != null && agr.recall != null && t("pass.agreement", { k: agr.photos, p: Math.round(agr.precision * 100), r: Math.round(agr.recall * 100) })}
              </p>
            )}
          </section>

          {!!w.history?.length && (
            <section className="sheet sheet-pad" aria-labelledby="hist-h">
              <h2 id="hist-h" className="block-title">
                {t("pass.history")}
              </h2>
              <div className="table-scroll">
                <table className="data">
                  <thead>
                    <tr>
                      <th>{t("pass.date")}</th>
                      <th className="r">{t("pass.particles")}</th>
                      <th className="r">NO₃</th>
                      <th className="r">{t("pass.hardness")}</th>
                      <th className="r">pH</th>
                      <th className="r">°C</th>
                      <th className="r">EC · µS/cm</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...w.history, w].map((m, i, a) => (
                      <tr key={i}>
                        <td className="num">{m.date} · {t(`trust.${m.trust}` as Key)}</td>
                        {(["particlesPerL", "nitrate", "hardness", "ph"] as const).map((k) => {
                          const before = a[i - 1]?.[k];
                          const v = m[k];
                          return (
                            <td key={k} className="r">
                              {v ?? "—"}
                              {v != null && before != null && v !== before && <span className="muted"> Δ {v > before ? "+" : ""}{Number((v-before).toFixed(3))}</span>}
                            </td>
                          );
                        })}
                        <td className="r">{m.probe?.temp ?? "—"}</td>
                        <td className="r">{m.probe?.ec ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="muted" style={{ marginTop: 8 }}>
                {t("pass.historyNote")}
                {" " }{{ru:"Δ — разница с предыдущим замером в тех же единицах. Пометка лаборатории указывает источник записи и сама по себе не подтверждает результат.",kk:"Δ — алдыңғы өлшемнен айырма. Зертхана белгісі дереккөзді көрсетеді, нәтиженің расталғанын білдірмейді.",en:"Δ is the change from the prior reading in the same units. A lab source label alone does not verify a result."}[lang]}
              </p>
            </section>
          )}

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
                  {f === "none" ? <IconCheck /> : f === "measure" ? <IconFlask /> : <IconFilter />}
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

          {w.mine && w.mode === "real" && (
            <section className="sheet sheet-pad no-print" aria-labelledby="share-h">
              <h2 id="share-h" className="block-title">
                {t("share.title")}
              </h2>
              <p>{t(w.share ? "share.on" : "share.off")}</p>
              <p className="muted">{t("share.privacy")}</p>
              <button
                className={`btn btn-sm ${w.share ? "" : "btn-primary"}`}
                disabled={share === "busy" || risk.measured.length === 0}
                onClick={async () => {
                  setShare("busy");
                  setShare(await (w.share ? unpublishWell(w) : publishWell(w)));
                }}
              >
                {t(w.share ? "share.remove" : "share.publish")}
              </button>
              {share && share !== "busy" && share !== "ok" && (
                <p role="alert" className="muted" style={{ marginTop: 8 }}>
                  {t(`share.${share}` as Key)}
                </p>
              )}
            </section>
          )}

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

/** A reading, or an explicit "not measured". */
function Val({ v, unit, none }: { v: number | null; unit?: string; none?: string }) {
  const { t } = useT();
  if (v == null) return <span className="not-measured">{none ?? t("complete.no")}</span>;
  return (
    <>
      {v} {unit && <small>{unit}</small>}
    </>
  );
}

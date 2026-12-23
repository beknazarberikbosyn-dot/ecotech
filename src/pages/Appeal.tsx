import { useRef, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useT, type Key, type Lang } from "../i18n";
import { useAllSamples, useMode, useScores, useSourceAnalysis } from "../lib/data";
import { zones } from "../lib/zones";
import { distKm, type LatLon } from "../lib/geo";
import { buildFacts, draftLetter, median, readiness, THRESHOLD } from "../lib/appeal";
import { setState, useStore, type AppealStatus } from "../lib/store";
import { REGION } from "../data/region";
import type { Risk } from "../lib/risk";
import { MiniMap } from "../components/MiniMap";
import { IconCheck, IconCopy, IconLetter, IconPrint, IconWarn } from "../components/Icons";
import { Stamp } from "../components/Stamp";

const rank = (r?: Risk) => (r?.level === "high" ? 1000 : 0) + (r?.score ?? -1);

export function Appeal() {
  const { t, lang } = useT();
  const [params] = useSearchParams();
  const all = useAllSamples();
  const scores = useScores();
  const sources = useSourceAnalysis();
  const mode = useMode();
  const wells = useStore((s) => s.wells);
  const records = useStore((s) => s.appeals);

  const [radius, setRadius] = useState(2);
  const [selected, select] = useState("");
  const groups = useMemo(() => zones(readiness(all, scores).high, radius), [all, scores, radius]);
  const lat = Number(params.get("lat")), lon = Number(params.get("lon"));
  const pin = params.has("lat") && params.has("lon") && Number.isFinite(lat) && Number.isFinite(lon);
  const defaultCenter = groups.find(g => g.center.id === selected)?.center ??
    (pin ? {lat, lon} : groups[0]?.center ?? wells.find(w => w.mode === mode) ?? REGION.center);
  const [place, setPlace] = useState("");
  const [to, setTo] = useState("");
  const [from, setFrom] = useState("");
  const [letterLang, setLetterLang] = useState<Lang>(lang);
  const [text, setText] = useState("");
  const [ai, setAi] = useState<boolean | null>(null);
  const [status, setStatus] = useState<"draft" | "final">("draft");
  const [filed, setFiled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const inRange = useMemo(() => all.filter((s) => distKm(s, defaultCenter) <= radius), [all, defaultCenter, radius]);
  const state = useMemo(() => readiness(inRange, scores), [inRange, scores]);
  const { high, ready, demo } = state;
  const area = `${mode === "demo" ? REGION.title[letterLang] : place.trim() || t("appeal.placeEmpty")} (${defaultCenter.lat.toFixed(3)}, ${defaultCenter.lon.toFixed(3)})`;

  const revision = useRef(0);
  // A letter belongs to the data it was written from.
  useEffect(() => {
    revision.current++;
    setBusy(false);
    setText("");
    setFiled(false);
  }, [mode, radius, defaultCenter.lat, defaultCenter.lon, letterLang, from, to, place, all, scores]);

  async function generate(kind: "draft" | "final") {
    if (kind === "final" && !ready) return;
    const version = ++revision.current;
    setBusy(true);
    setFiled(false);
    setStatus(kind);
    const facts = buildFacts({
      lang: letterLang,
      to,
      from,
      area,
      radiusKm: radius,
      state,
      status: kind,
      scores,
      sources,
      kindName: (s) => t(`kind.${s.kind}` as Key),
    });
    const r = await draftLetter(facts);
    if (revision.current !== version) return;
    setText(r.text);
    setAi(r.ai);
    setBusy(false);
  }

  const snapshot = (at: LatLon, km: number) => {
    const st = readiness(all.filter((s) => distKm(s, at) <= km), scores);
    return { high: st.high.length, total: st.wells.length, medianNitrate: median(st.wells.map((s) => s.nitrate)) };
  };

  function file() {
    const now = new Date();
    setState((s) => ({
      appeals: [
        { id: now.getTime().toString(36), date: now.toISOString().slice(0, 10), lat: defaultCenter.lat, lon: defaultCenter.lon, radiusKm: radius, status: "sent", before: snapshot(defaultCenter, radius) },
        ...s.appeals,
      ],
    }));
    setFiled(true);
  }

  return (
    <div className="wrap page">
      <div className="page-head">
        <div>
          <h1>{t("appeal.title")}</h1>
          <p className="lede" style={{ marginTop: 10 }}>
            {t("appeal.lead")}
          </p>
        </div>
      </div>

      <div className="pass-grid">
        <div className="stack">
          <section className="sheet sheet-pad" aria-labelledby="ap-area">
            <h2 id="ap-area" className="block-title">
              {t("appeal.area")}
              <span className="muted num" style={{ fontWeight: 500 }}>
                {defaultCenter.lat.toFixed(4)}, {defaultCenter.lon.toFixed(4)}
              </span>
            </h2>
            {groups.length > 0 && <label>
              {{ru:"Зоны высокого риска · число колодцев",kk:"Қауіпті аймақтар · құдық саны",en:"High-risk areas · well count"}[lang]}
              <select value={groups.some(g=>g.center.id===selected) ? selected : ""} onChange={e=>select(e.target.value)} style={{maxWidth:"100%"}}>
                <option value="">{pin ? "📍" : "Auto"}</option>
                {groups.map(g=><option key={g.center.id} value={g.center.id}>{g.center.label} · {g.count}</option>)}
              </select>
            </label>}
            <div className="range" style={{ maxWidth: 420 }}>
              <div className="range-row">
                <label htmlFor="rad">{t("appeal.radius")}</label>
                <span className="num">{radius} км</span>
              </div>
              <input id="rad" type="range" min={0.5} max={5} step={0.5} value={radius} onChange={(e) => setRadius(Number(e.target.value))} />
            </div>
            <p style={{ marginTop: 14, fontWeight: 650 }} className="num">
              {t("appeal.count", { h: high.length, n: state.wells.length })}
            </p>
            <p className="muted num">
              {t("appeal.confirmed", { n: state.confirmed })}
              {state.repeats > 0 && ` · ${t("appeal.repeats", { n: state.repeats })}`}
            </p>
            <div className={`notice ${ready ? "ok" : ""}`} style={{ marginTop: 10 }} role="status">
              {ready ? <IconCheck /> : <IconWarn />}
              <span>{ready ? t("appeal.ready") : demo ? t("appeal.demoOnly") : t("appeal.notReady", { n: THRESHOLD - high.length })}</span>
            </div>
          </section>

          <section className="sheet sheet-pad" aria-labelledby="ap-letter">
            <h2 id="ap-letter" className="block-title">
              <span>
                <IconLetter style={{ display: "inline", verticalAlign: "-4px", marginRight: 8 }} />
                {t("nav.appeal")}
              </span>
            </h2>
            {mode === "real" && (
              <div className="field" style={{ marginBottom: 14 }}>
                <label htmlFor="place">{t("appeal.place")}</label>
                <input id="place" className="input" value={place} placeholder={t("appeal.placePh")} onChange={(e) => setPlace(e.target.value)} />
              </div>
            )}
            <div className="two">
              <div className="field">
                <label htmlFor="to">{t("appeal.to")}</label>
                <input id="to" className="input" value={to} placeholder={t("appeal.toPh")} onChange={(e) => setTo(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="from">{t("appeal.from")}</label>
                <input id="from" className="input" value={from} placeholder={t("appeal.fromPh")} onChange={(e) => setFrom(e.target.value)} />
              </div>
            </div>
            <div className="row" style={{ marginTop: 16, justifyContent: "space-between" }}>
              <div className="seg" role="group" aria-label={t("appeal.lang")} style={{ color: "var(--ink)" }}>
                {(["kk", "ru", "en"] as Lang[]).map((l) => (
                  <button key={l} type="button" aria-pressed={letterLang === l} onClick={() => setLetterLang(l)}>
                    <span style={letterLang === l ? { color: "var(--paper)" } : undefined}>{l === "kk" ? "Қаз" : l === "ru" ? "Рус" : "Eng"}</span>
                  </button>
                ))}
              </div>
              <div className="row">
                <button className="btn" onClick={() => generate("draft")} disabled={busy || inRange.length === 0}>
                  {busy && status === "draft" ? t("appeal.generating") : t("appeal.generate")}
                </button>
                <button className="btn btn-primary" onClick={() => generate("final")} disabled={busy || !ready} aria-describedby="final-why">
                  {busy && status === "final" ? t("appeal.generating") : t("appeal.final")}
                </button>
              </div>
            </div>
            <p id="final-why" className="muted" style={{ marginTop: 10 }}>
              {t("appeal.finalWhy", { n: THRESHOLD })}
            </p>
            {text && (
              <div className="stack" style={{ marginTop: 18, gap: 12 }}>
                <p className="muted" role="status">
                  {ai ? t("appeal.ai") : t("appeal.template")}
                </p>
                {demo && (
                  <div className="notice">
                    <IconWarn />
                    <span>{t("appeal.synthetic")}</span>
                  </div>
                )}
                <label className="visually-hidden" htmlFor="letter">
                  {t("nav.appeal")}
                </label>
                <textarea id="letter" className="input letter" value={text} onChange={(e) => setText(e.target.value)} />
                <div className="row no-print">
                  <button className="btn btn-sm" onClick={() => window.print()}>
                    <IconPrint /> {t("appeal.print")}
                  </button>
                  <button
                    className="btn btn-sm"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(text);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 1800);
                      } catch {
                        /* clipboard blocked */
                      }
                    }}
                  >
                    {copied ? <IconCheck /> : <IconCopy />} {copied ? t("appeal.copied") : t("appeal.copy")}
                  </button>
                  {status === "final" && ready && (
                    <button className="btn btn-sm" onClick={file} disabled={filed}>
                      <IconCheck /> {t(filed ? "appeal.filed" : "appeal.file")}
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>

          {mode === "real" && records.length > 0 && (
            <section className="sheet sheet-pad no-print" aria-labelledby="ap-track">
              <h2 id="ap-track" className="block-title">
                {t("track.title")}
              </h2>
              <ul className="todo">
                {records.map((r) => {
                  const now = snapshot(r, r.radiusKm);
                  return (
                    <li key={r.id} style={{ gridTemplateColumns: "1fr" }}>
                      <div className="row" style={{ justifyContent: "space-between" }}>
                        <strong className="num">{r.date}</strong>
                        <select
                          className="input"
                          style={{ width: "auto" }}
                          aria-label={t("track.status")}
                          value={r.status}
                          onChange={(e) => setState((s) => ({ appeals: s.appeals.map((x) => (x.id === r.id ? { ...x, status: e.target.value as AppealStatus } : x)) }))}
                        >
                          {(["sent", "registered", "answered", "fixed"] as AppealStatus[]).map((x) => (
                            <option key={x} value={x}>
                              {t(`track.${x}` as Key)}
                            </option>
                          ))}
                        </select>
                      </div>
                      <span className="num">{t("track.compare", { h0: r.before.high, n0: r.before.total, m0: r.before.medianNitrate ?? "—", h1: now.high, n1: now.total, m1: now.medianNitrate ?? "—" })}</span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        <div className="stack">
          <section className="sheet" aria-label={t("map.title")}>
            <div style={{ aspectRatio: "4 / 3" }}>
              <MiniMap samples={state.wells} />
            </div>
          </section>
          <section className="sheet sheet-pad" aria-labelledby="ap-table">
            <h2 id="ap-table" className="block-title">
              {t("appeal.table")}
            </h2>
            <div className="table-scroll">
              <table className="data">
                <thead>
                  <tr>
                    <th>{t("pass.title")}</th>
                    <th className="r">{t("pass.particles")}</th>
                    <th className="r">NO₃</th>
                    <th className="r">{t("pass.risk")}</th>
                  </tr>
                </thead>
                <tbody>
                  {[...state.wells]
                    .sort((a, b) => rank(scores.get(b.id)) - rank(scores.get(a.id)))
                    .slice(0, 14)
                    .map((s) => {
                      const r = scores.get(s.id)!;
                      return (
                        <tr key={s.id}>
                          <td>{s.label}</td>
                          <td className="r">{s.particlesPerL ?? "—"}</td>
                          <td className="r">{s.nitrate ?? "—"}</td>
                          <td className="r">{r.level === "high" ? <Stamp level="high">{r.score ?? "!"}</Stamp> : (r.score ?? "—")}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
            {!state.wells.length && (
              <p className="muted" style={{ marginTop: 10 }}>
                {t("appeal.empty")} <Link to="/check">{t("nav.check")}</Link>
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

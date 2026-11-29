import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useT, type Key, type Lang } from "../i18n";
import { useAllSamples, useRankedSources, useScores } from "../lib/data";
import { distKm, type LatLon } from "../lib/geo";
import { buildFacts, draftLetter } from "../lib/appeal";
import { REGION } from "../data/region";
import { MiniMap } from "../components/MiniMap";
import { IconCheck, IconCopy, IconLetter, IconPrint, IconWarn } from "../components/Icons";
import { Stamp } from "../components/Stamp";

const THRESHOLD = 5;

export function Appeal() {
  const { t, lang } = useT();
  const [params] = useSearchParams();
  const all = useAllSamples();
  const scores = useScores();
  const ranked = useRankedSources();

  // Default centre: centroid of high-risk wells; or the well the user came from.
  const defaultCenter: LatLon = useMemo(() => {
    const lat = Number(params.get("lat"));
    const lon = Number(params.get("lon"));
    if (lat && lon) return { lat, lon };
    const high = all.filter((s) => scores.get(s.id)?.level === "high");
    if (!high.length) return REGION.center;
    return { lat: high.reduce((a, s) => a + s.lat, 0) / high.length, lon: high.reduce((a, s) => a + s.lon, 0) / high.length };
  }, [all, scores, params]);

  const [radius, setRadius] = useState(2);
  const [to, setTo] = useState("");
  const [from, setFrom] = useState("");
  const [letterLang, setLetterLang] = useState<Lang>(lang);
  const [text, setText] = useState("");
  const [ai, setAi] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const inRange = useMemo(() => all.filter((s) => distKm(s, defaultCenter) <= radius), [all, defaultCenter, radius]);
  const high = inRange.filter((s) => scores.get(s.id)?.level === "high");
  const ready = high.length >= THRESHOLD;
  const area = `${REGION.title[letterLang]} (${defaultCenter.lat.toFixed(3)}, ${defaultCenter.lon.toFixed(3)})`;

  async function generate() {
    setBusy(true);
    const facts = buildFacts({
      lang: letterLang,
      to,
      from,
      area,
      radiusKm: radius,
      inRange,
      scores,
      ranked,
      kindName: (s) => t(`kind.${s.kind}` as Key),
    });
    const r = await draftLetter(facts);
    setText(r.text);
    setAi(r.ai);
    setBusy(false);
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
            <div className="range" style={{ maxWidth: 420 }}>
              <div className="range-row">
                <label htmlFor="rad">{t("appeal.radius")}</label>
                <span className="num">{radius} км</span>
              </div>
              <input id="rad" type="range" min={0.5} max={5} step={0.5} value={radius} onChange={(e) => setRadius(Number(e.target.value))} />
            </div>
            <p style={{ marginTop: 14, fontWeight: 650 }} className="num">
              {t("appeal.count", { h: high.length, n: inRange.length })}
            </p>
            <div className={`notice ${ready ? "ok" : ""}`} style={{ marginTop: 10 }} role="status">
              {ready ? <IconCheck /> : <IconWarn />}
              <span>{ready ? t("appeal.ready") : t("appeal.notReady", { n: THRESHOLD - high.length })}</span>
            </div>
          </section>

          <section className="sheet sheet-pad" aria-labelledby="ap-letter">
            <h2 id="ap-letter" className="block-title">
              <span>
                <IconLetter style={{ display: "inline", verticalAlign: "-4px", marginRight: 8 }} />
                {t("nav.appeal")}
              </span>
            </h2>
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
              <button className="btn btn-primary" onClick={generate} disabled={busy || inRange.length === 0}>
                {busy ? t("appeal.generating") : t("appeal.generate")}
              </button>
            </div>
            {text && (
              <div className="stack" style={{ marginTop: 18, gap: 12 }}>
                <p className="muted" role="status">
                  {ai ? t("appeal.ai") : t("appeal.template")}
                </p>
                {inRange.some((s) => !s.mine) && (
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
                </div>
              </div>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="sheet" aria-label={t("map.title")}>
            <div style={{ aspectRatio: "4 / 3" }}>
              <MiniMap />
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
                  {[...inRange]
                    .sort((a, b) => (scores.get(b.id)?.score ?? 0) - (scores.get(a.id)?.score ?? 0))
                    .slice(0, 14)
                    .map((s) => {
                      const r = scores.get(s.id)!;
                      return (
                        <tr key={s.id}>
                          <td>{s.label}</td>
                          <td className="r">{s.particlesPerL}</td>
                          <td className="r">{s.nitrate}</td>
                          <td className="r">{r.level === "high" ? <Stamp level="high">{r.score}</Stamp> : r.score}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

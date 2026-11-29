import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useT, type Key } from "../i18n";
import { PickMap } from "../components/PickMap";
import { ParticleCounter } from "../components/ParticleCounter";
import { IconArrow, IconBack, IconCheck, IconGps } from "../components/Icons";
import { STRIPS } from "../lib/strips";
import { LIMITS } from "../lib/risk";
import { upsertWell } from "../lib/store";
import type { Trust } from "../data/region";
import type { LatLon } from "../lib/geo";
import type { CountResult } from "../lib/particles";

type Draft = {
  name: string;
  pos: LatLon | null;
  depth: number;
  trust: Trust;
  particles: number | null;
  nitrate: number | null;
  hardness: number | null;
  ph: number | null;
  level: number | null;
};

const STEP_KEYS: Key[] = ["check.s1", "check.s2", "check.s3", "check.s4", "check.s5"];

export function Check() {
  const { t } = useT();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>({ name: "", pos: null, depth: 15, trust: "resident", particles: null, nitrate: null, hardness: null, ph: null, level: null });
  const [gpsErr, setGpsErr] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    head.current?.focus();
  }, [step]);

  const set = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const canNext = step === 0 ? !!d.pos : true;

  function finish() {
    const now = new Date();
    const id = `my-${now.getTime().toString(36)}`;
    const month = now.toISOString().slice(0, 7);
    upsertWell({
      id,
      label: d.name.trim() || `${t("pass.title")} ${now.toLocaleDateString()}`,
      lat: d.pos!.lat,
      lon: d.pos!.lon,
      particlesPerL: d.particles ?? 0,
      nitrate: d.nitrate ?? 0,
      hardness: d.hardness ?? 5,
      ph: d.ph ?? 7.2,
      wellDepth: d.depth,
      trust: d.trust,
      date: now.toISOString().slice(0, 10),
      levels: d.level != null ? [{ month, depthToWater: d.level }] : [],
      mine: true,
    });
    nav(`/passport/${id}`);
  }

  function gps() {
    setGpsErr(false);
    if (!navigator.geolocation) return setGpsErr(true);
    navigator.geolocation.getCurrentPosition(
      (p) => set({ pos: { lat: +p.coords.latitude.toFixed(5), lon: +p.coords.longitude.toFixed(5) } }),
      () => setGpsErr(true),
      { enableHighAccuracy: true, timeout: 12000 }
    );
  }

  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>{t("check.title")}</h1>
        <span className="num muted">{t("check.step", { n: step + 1, total: 5 })}</span>
      </div>

      <ol className="steps" aria-label={t("check.title")}>
        {STEP_KEYS.map((k, i) => (
          <li key={k} aria-current={i === step ? "step" : undefined} className={i < step ? "done" : ""}>
            <span className="dot num">{i < step ? <IconCheck size={14} /> : i + 1}</span>
            <span className="lbl">{t(k)}</span>
          </li>
        ))}
      </ol>

      <section className="sheet sheet-pad" aria-labelledby="step-h">
        <h2 id="step-h" ref={head} tabIndex={-1} style={{ fontSize: "1.7rem", marginBottom: 18, outline: "none" }}>
          {t(STEP_KEYS[step])}
        </h2>

        <div className="wiz-body">
          {step === 0 && (
            <>
              <div className="field">
                <label htmlFor="wname">{t("check.name")}</label>
                <input id="wname" className="input" value={d.name} placeholder={t("check.namePh")} onChange={(e) => set({ name: e.target.value })} maxLength={80} />
              </div>
              <div className="field">
                <span className="label">{t("check.where")}</span>
                <span className="hint">{t("check.whereHint")}</span>
                <PickMap value={d.pos} onChange={(pos) => set({ pos })} label={t("check.where")} />
                <div className="row">
                  <button type="button" className="btn btn-sm" onClick={gps}>
                    <IconGps /> {t("check.gps")}
                  </button>
                  {d.pos && (
                    <span className="num muted">
                      {d.pos.lat.toFixed(5)}, {d.pos.lon.toFixed(5)}
                    </span>
                  )}
                </div>
                {gpsErr && <p role="alert" className="muted">{t("check.gpsErr")}</p>}
              </div>
              <div className="two">
                <div className="field">
                  <label htmlFor="wdepth">{t("check.depth")}</label>
                  <input id="wdepth" className="input num" type="number" inputMode="decimal" min={2} max={200} value={d.depth} onChange={(e) => set({ depth: Math.max(1, Number(e.target.value) || 0) })} />
                  <span className="hint">{t("check.depthHint")}</span>
                </div>
                <fieldset className="field choice" style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend className="label" style={{ marginBottom: 6 }}>
                    {t("check.trust")}
                  </legend>
                  {(["resident", "volunteer", "lab"] as Trust[]).map((tr) => (
                    <label key={tr}>
                      <input type="radio" name="trust" checked={d.trust === tr} onChange={() => set({ trust: tr })} />
                      {t(`trust.${tr}` as const)}
                    </label>
                  ))}
                </fieldset>
              </div>
            </>
          )}

          {step === 1 && <FieldTest />}

          {step === 2 && (
            <>
              <p className="lede" style={{ marginTop: 0 }}>
                {t("photo.lead")}
              </p>
              <div className="photo-grid">
                <ParticleCounter initial={null} allowUpload tone="paper" onResult={(r: CountResult | null) => set({ particles: r ? r.count : null })} />
                <div className="stack">
                  <div className="notice ok" style={{ display: d.particles == null ? "none" : undefined }}>
                    <IconCheck />
                    <span className="num">{t("photo.perL", { n: d.particles ?? 0 })}</span>
                  </div>
                  {d.particles == null && <p className="muted">{t("photo.none")}</p>}
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <p className="lede" style={{ marginTop: 0 }}>
                {t("strips.lead")}
              </p>
              {STRIPS.map((s) => {
                const cur = d[s.key];
                const lim = s.key === "nitrate" ? `${LIMITS.nitrate}` : s.key === "hardness" ? `${LIMITS.hardness}` : "6–9";
                return (
                  <div className="strip" key={s.key} role="group" aria-label={t(`strips.${s.key}` as const)}>
                    <div className="strip-head">
                      <strong>{t(`strips.${s.key}` as const)}</strong>
                      <span className="muted">
                        {s.unit} · {t("strips.limit", { v: lim })}
                      </span>
                    </div>
                    <div className="swatches">
                      {s.steps.map((st) => {
                        const over = s.key === "nitrate" ? st.value > LIMITS.nitrate : s.key === "hardness" ? st.value > LIMITS.hardness : st.value < 6 || st.value > 9;
                        return (
                          <button key={st.value} type="button" className={`swatch ${over ? "over" : ""}`} aria-pressed={cur === st.value} onClick={() => set({ [s.key]: st.value } as Partial<Draft>)}>
                            <i style={{ background: st.color }} />
                            <span className="num">{st.value}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {step === 4 && (
            <>
              <p className="lede" style={{ marginTop: 0 }}>
                {t("level.lead")}
              </p>
              <div className="field" style={{ maxWidth: 320 }}>
                <label htmlFor="lvl">{t("level.depth")}</label>
                <input
                  id="lvl"
                  className="input num"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min={0}
                  max={200}
                  value={d.level ?? ""}
                  onChange={(e) => set({ level: e.target.value === "" ? null : Number(e.target.value) })}
                />
                <span className="hint">{t("level.skip")}</span>
              </div>
            </>
          )}
        </div>

        <div className="wiz-nav">
          <button type="button" className="btn" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
            <IconBack /> {t("check.back")}
          </button>
          {step < 4 ? (
            <button type="button" className="btn btn-primary" disabled={!canNext} onClick={() => setStep((s) => s + 1)}>
              {t("check.next")} <IconArrow />
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={finish}>
              {t("check.finish")} <IconArrow />
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

function fmt(s: number) {
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}

/** Field protocol with a real timer for the dye wait. */
function FieldTest() {
  const { t } = useT();
  const [done, setDone] = useState<boolean[]>([false, false, false, false, false]);
  const [left, setLeft] = useState(600);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setLeft((l) => {
        if (l <= 1) {
          setRunning(false);
          setDone((d) => d.map((v, i) => (i === 3 ? true : v)));
          try {
            navigator.vibrate?.([200, 100, 200]);
          } catch {
            /* not supported */
          }
          return 0;
        }
        return l - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const keys: Key[] = ["field.t1", "field.t2", "field.t3", "field.t4", "field.t5"];
  return (
    <>
      <p className="lede" style={{ marginTop: 0 }}>
        {t("field.lead")}
      </p>
      <ol className="timers">
        {keys.map((k, i) => (
          <li key={k} className={done[i] ? "done" : ""}>
            <span className="t-n num">{i + 1}</span>
            <span className="t-text">{t(k)}</span>
            <span className="t-ctl">
              {i === 3 && (
                <>
                  <span className="t-clock num" aria-live="off">
                    {fmt(left)}
                  </span>
                  <button type="button" className="btn btn-sm" onClick={() => setRunning((r) => !r)} disabled={left === 0}>
                    {running ? t("field.pause") : t("field.start")}
                  </button>
                  {left !== 600 && !running && (
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => setLeft(600)}>
                      {t("field.reset")}
                    </button>
                  )}
                </>
              )}
              <button type="button" className="check" aria-pressed={done[i]} aria-label={t("field.done")} onClick={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))}>
                {done[i] && <IconCheck size={18} />}
              </button>
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}

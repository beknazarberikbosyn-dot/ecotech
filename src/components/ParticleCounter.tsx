import { useEffect, useMemo, useRef, useState } from "react";
import {
  correctedCount,
  countParticles,
  isRemoved,
  loadImageData,
  NO_EDITS,
  photoQuality,
  syntheticFilter,
  toggleAt,
  type DemoFilter,
  type Edits,
  type PhotoCheck,
} from "../lib/particles";
import { useT } from "../i18n";
import type { PhotoMeta } from "../data/region";
import { IconCamera, IconCheck, IconWarn } from "./Icons";

type Source = { kind: "demo"; demo: DemoFilter } | { kind: "file"; file: File };

export type PhotoResult = PhotoMeta & { count: number };

export function ParticleCounter({
  initial = "moderate",
  allowUpload = false,
  examples = true,
  onResult,
  tone = "dark",
}: {
  initial?: DemoFilter | null;
  allowUpload?: boolean;
  /** Synthetic photos; switched off for a real measurement so they cannot end up in it. */
  examples?: boolean;
  onResult?: (r: PhotoResult | null) => void;
  tone?: "dark" | "paper";
}) {
  const { t } = useT();
  const [src, setSrc] = useState<Source | null>(initial ? { kind: "demo", demo: initial } : null);
  const [img, setImg] = useState<{ data: ImageData; url: string; truth?: number } | null>(null);
  const [manual, setManual] = useState<number | null>(null);
  const [edits, setEdits] = useState<Edits>(NO_EDITS);
  const [reviewed, setReviewed] = useState(false);
  const [diameter, setDiameter] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef(onResult);
  cb.current = onResult;

  // load source
  useEffect(() => {
    let cancelled = false;
    if (!src) return;
    setBusy(true);
    setError(false);
    (async () => {
      try {
        let next;
        if (src.kind === "demo") {
          const f = syntheticFilter(src.demo);
          next = { ...(await loadImageData(f.url)), truth: f.truth };
        } else next = await loadImageData(src.file);
        if (cancelled) return;
        setImg(next);
        setManual(null);
        setEdits(NO_EDITS);
        setReviewed(false);
      } catch {
        if (!cancelled) {
          setError(true);
          setImg(null);
          cb.current?.(null);
        }
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [src]);

  const res = useMemo(() => (img ? countParticles(img.data, manual ?? undefined) : null), [img, manual]);
  const quality = useMemo(() => (img ? photoQuality(img.data) : null), [img]);
  const total = useMemo(() => (res ? correctedCount(res, edits) : null), [res, edits]);

  useEffect(() => {
    if (total && quality) cb.current?.({ ...total, reviewed, grade: quality.grade });
  }, [total, quality, reviewed]);

  // overlay
  useEffect(() => {
    const c = canvas.current;
    if (!c || !res) return;
    c.width = res.width;
    c.height = res.height;
    const ctx = c.getContext("2d")!;
    const lw = Math.max(1.5, res.width / 360);
    ctx.lineWidth = lw;
    for (const b of res.blobs) {
      const off = isRemoved(b, edits);
      const r = Math.max(5, b.r * 2.6);
      ctx.strokeStyle = off ? "rgba(160,170,200,0.75)" : "rgba(255,236,170,0.95)";
      ctx.beginPath();
      ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
      if (off) {
        ctx.moveTo(b.x - r, b.y - r);
        ctx.lineTo(b.x + r, b.y + r);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(120,240,190,0.95)";
    for (const p of edits.added) ctx.strokeRect(p.x - 7, p.y - 7, 14, 14);
  }, [res, edits]);

  /** Tap → image coordinates (the canvas is letterboxed by object-fit: contain). */
  function tap(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!res) return;
    const box = e.currentTarget.getBoundingClientRect();
    const k = Math.min(box.width / res.width, box.height / res.height);
    const x = (e.clientX - box.left - (box.width - res.width * k) / 2) / k;
    const y = (e.clientY - box.top - (box.height - res.height * k) / 2) / k;
    if (x < 0 || y < 0 || x > res.width || y > res.height) return;
    setEdits((ed) => toggleAt(res, ed, { x, y }));
  }

  const demos: DemoFilter[] = ["clean", "moderate", "high"];
  const checks: PhotoCheck[] = ["sharp", "light", "background", "scale"];
  const mm = Number(diameter.replace(",", "."));
  const edited = !!(edits.added.length || edits.removed.length);

  return (
    <div className={`counter ${tone === "paper" ? "paperish" : ""}`}>
      {allowUpload && (
        <label className="upload">
          <IconCamera />
          <span>{t("photo.take")}</span>
          <input
            className="visually-hidden"
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setSrc({ kind: "file", file: f });
            }}
          />
        </label>
      )}
      {examples && (
        <div className="row" style={{ justifyContent: "space-between" }}>
          <span className="muted">{t("photo.examples")}</span>
          <div className="seg" role="group" aria-label={t("photo.examples")}>
            {demos.map((d) => (
              <button key={d} type="button" aria-pressed={src?.kind === "demo" && src.demo === d} onClick={() => setSrc({ kind: "demo", demo: d })}>
                <span>{t(`demo.${d}` as const)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {(img || busy || examples) && (
        <div className="counter-stage" aria-busy={busy}>
          {img && <img src={img.url} alt="" />}
          <canvas ref={canvas} onClick={tap} className={res ? "tappable" : ""} aria-label={t("photo.editHint")} />
          {src?.kind === "demo" && <span className="tag">{t("demo.synthetic")}</span>}
          {busy && (
            <span className="tag" style={{ left: "auto", right: 10 }}>
              {t("photo.analyzing")}
            </span>
          )}
        </div>
      )}
      {error && <p role="alert">{t("photo.error")}</p>}
      {res && total && quality && (
        <>
          <div className="counter-readout" aria-live="polite">
            <span className="counter-big num">{total.count}</span>
            <span>
              {t("photo.count", { n: total.count })} · <strong className="num">{t("photo.perL", { n: total.count })}</strong>
            </span>
          </div>
          <p className="muted">{t("photo.notPlastic")}</p>

          <div className={`quality ${quality.grade}`} role="status">
            <strong>{t(`photo.grade.${quality.grade}` as const)}</strong>
            <ul>
              {checks.map((k) => (
                <li key={k}>
                  {quality.checks[k] ? <IconCheck size={16} /> : <IconWarn size={16} />}
                  <span>{t(`photo.q.${k}.${quality.checks[k] ? "ok" : "bad"}` as const)}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="row" style={{ justifyContent: "space-between" }}>
            <span className="muted" style={{ flex: "1 1 240px" }}>
              {edited ? t("photo.edited", { a: total.auto, r: total.removed, n: total.added }) : t("photo.editHint")}
            </span>
            {edited && (
              <button type="button" className="btn btn-sm" onClick={() => setEdits(NO_EDITS)}>
                {t("photo.editReset")}
              </button>
            )}
          </div>
          {allowUpload && (
            <label className="review-check">
              <input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} />
              <span>{t("photo.reviewed")}</span>
            </label>
          )}

          <div className="range">
            <div className="range-row">
              <label htmlFor="thr">{t("photo.threshold")}</label>
              <span className="num">
                {res.threshold}
                {manual == null ? ` · ${t("photo.auto")}` : ""}
              </span>
            </div>
            <input id="thr" type="range" min={40} max={230} value={manual ?? res.threshold} onChange={(e) => setManual(Number(e.target.value))} />
          </div>
          {allowUpload && (
            <div className="row">
              <label htmlFor="fdiam" className="muted">
                {t("photo.diameter")}
              </label>
              <input id="fdiam" className="input num" style={{ width: 90 }} inputMode="decimal" value={diameter} onChange={(e) => setDiameter(e.target.value)} />
              {mm > 0 && quality.extentPx > 0 && (
                <span className="muted num">{t("photo.scale", { n: Math.round(((mm * 1000) / quality.extentPx) * 2) })}</span>
              )}
            </div>
          )}
          <p className="muted">
            {t("photo.rejected", { n: res.rejected })}
            {img?.truth != null ? ` · ${t("photo.truth", { n: img.truth })}` : ""}
          </p>
        </>
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { countParticles, loadImageData, syntheticFilter, type CountResult, type DemoFilter } from "../lib/particles";
import { useT } from "../i18n";
import { IconCamera } from "./Icons";

type Source = { kind: "demo"; demo: DemoFilter } | { kind: "file"; file: File };

export function ParticleCounter({
  initial = "moderate",
  allowUpload = false,
  onResult,
  tone = "dark",
}: {
  initial?: DemoFilter | null;
  allowUpload?: boolean;
  onResult?: (r: CountResult | null, demo: DemoFilter | null) => void;
  tone?: "dark" | "paper";
}) {
  const { t } = useT();
  const [src, setSrc] = useState<Source | null>(initial ? { kind: "demo", demo: initial } : null);
  const [img, setImg] = useState<{ data: ImageData; url: string; truth?: number } | null>(null);
  const [manual, setManual] = useState<number | null>(null);
  const [res, setRes] = useState<CountResult | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef(onResult);
  cb.current = onResult;

  // load source
  useEffect(() => {
    let cancelled = false;
    if (!src) {
      setImg(null);
      setRes(null);
      cb.current?.(null, null);
      return;
    }
    setBusy(true);
    setError(false);
    (async () => {
      try {
        if (src.kind === "demo") {
          const f = syntheticFilter(src.demo);
          const loaded = await loadImageData(f.url);
          if (!cancelled) setImg({ ...loaded, truth: f.truth });
        } else {
          const loaded = await loadImageData(src.file);
          if (!cancelled) setImg(loaded);
        }
        if (!cancelled) setManual(null);
      } catch {
        if (!cancelled) {
          setError(true);
          setImg(null);
        }
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [src]);

  // count + draw overlay
  useEffect(() => {
    if (!img) return;
    const r = countParticles(img.data, manual ?? undefined);
    setRes(r);
    cb.current?.(r, src?.kind === "demo" ? src.demo : null);
    const c = canvas.current;
    if (!c) return;
    c.width = r.width;
    c.height = r.height;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.lineWidth = Math.max(1.5, r.width / 360);
    ctx.strokeStyle = "rgba(255,236,170,0.95)";
    for (const b of r.blobs) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, Math.max(5, b.r * 2.6), 0, Math.PI * 2);
      ctx.stroke();
    }
  }, [img, manual, src]);

  const demos: DemoFilter[] = ["clean", "moderate", "high"];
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
      <div className="counter-stage" aria-busy={busy}>
        {img && <img src={img.url} alt="" />}
        <canvas ref={canvas} aria-hidden="true" />
        {src?.kind === "demo" && <span className="tag">{t("demo.synthetic")}</span>}
        {busy && (
          <span className="tag" style={{ left: "auto", right: 10 }}>
            {t("photo.analyzing")}
          </span>
        )}
      </div>
      {error && <p role="alert">{t("photo.error")}</p>}
      {res && (
        <>
          <div className="counter-readout" aria-live="polite">
            <span className="counter-big num">{res.count}</span>
            <span>
              {t("photo.count", { n: res.count })} · <strong className="num">{t("photo.perL", { n: res.count })}</strong>
            </span>
          </div>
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
          <p className="muted">
            {t("photo.rejected", { n: res.rejected })}
            {img?.truth != null ? ` · ${t("photo.truth", { n: img.truth })}` : ""}
          </p>
        </>
      )}
    </div>
  );
}

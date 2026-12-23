import { distKm } from "../lib/geo";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import L from "leaflet";
import { useT, type Key } from "../i18n";
import { useAllSamples, useMode, useScores, useSourceAnalysis } from "../lib/data";
import { idwGrid, isoSegments } from "../lib/contours";
import { fetchOsmSources } from "../lib/overpass";
import { setState, useStore } from "../lib/store";
import { elevKey, fetchElevations } from "../lib/terrain";
import { refreshShared } from "../lib/share";
import { REGION, type SourceKind, type Trust } from "../data/region";
import type { RiskLevel } from "../lib/risk";
import { SourceSymbol } from "../components/Icons";

const RISK_HEX: Record<RiskLevel, string> = { unknown: "#d9d6cc", low: "#3f9c7f", elevated: "#e0a63a", high: "#d2402b" };
const INK = "#1B2340";
const ISO = "#8a3fae";
const NITRO = "#3a7d4f";

const SRC_SVG: Record<SourceKind, string> = {
  landfill: `<path d="M3 22l6-10 5 6 4-5 7 9z" fill="#8c8170" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M6 20l3-5M12 21l3-4M18 21l2-3" stroke="${INK}" stroke-width="1.2"/>`,
  wastewater: `<circle cx="14" cy="14" r="10" fill="#eef3f4" stroke="${INK}" stroke-width="1.6"/><circle cx="14" cy="14" r="5" fill="#2747a0"/>`,
  industrial: `<path d="M4 23V12l6 4v-4l6 4v-4l6 4V5h3v18z" fill="#6c7391" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`,
  farmland: `<rect x="3" y="5" width="22" height="18" fill="#e5c36a" stroke="${INK}" stroke-width="1.6"/><path d="M7 19v-6M12 19v-8M17 19v-6M22 19v-8" stroke="#3c6b2f" stroke-width="1.6"/>`,
  livestock: `<path d="M4 23V12l10-7 10 7v11z" fill="#f1e2a7" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M10 23v-6h8v6" fill="none" stroke="${INK}" stroke-width="1.6"/>`,
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Layers = { samples: boolean; isolines: boolean; nitrate: boolean; sources: boolean; levels: boolean };

export default function MapPage() {
  const { t, lang } = useT();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const all = useAllSamples();
  const scores = useScores();
  const mode = useMode();
  const { ranked, leadStability, distinct } = useSourceAnalysis();
  const elev = useStore((s) => s.elev);
  const sharedAt = useStore((s) => s.sharedAt);
  const [shareState, setShareState] = useState<string | null>(null);
  const [layers, setLayers] = useState<Layers>({ samples: true, isolines: true, nitrate: false, sources: true, levels: false });
  const [trust, setTrust] = useState<Record<Trust, boolean>>({ resident: true, volunteer: true, lab: true });
  const [osm, setOsm] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [osmN, setOsmN] = useState(0);

  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const groups = useRef<Record<keyof Layers, L.LayerGroup> | null>(null);
  const markers = useRef(new Map<string, L.CircleMarker>());

  const [since, setSince] = useState("");
  const visible = useMemo(() => all.filter((s) => trust[s.trust] && (!since || s.date >= since)), [all, trust, since]);
  // Prefer an existing sampling site with few neighbours, breaking ties by age.
  const sparse = useMemo(() => visible.map(site => ({
    site, nearby: visible.filter(other => other.id !== site.id && distKm(site, other) <= 3).length
  })).sort((a,b)=>a.nearby-b.nearby || a.site.date.localeCompare(b.site.date))[0], [visible]);
  const highCount = visible.filter((s) => scores.get(s.id)?.level === "high").length;
  const mineCount = all.filter((s) => s.mine).length;

  // init map once
  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { zoomControl: true, preferCanvas: false }).setView([REGION.center.lat, REGION.center.lon], REGION.zoom);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, className: "basemap", attribution: "© OpenStreetMap" }).addTo(m);
    L.control.scale({ imperial: false, position: "bottomleft" }).addTo(m);
    const g = {
      samples: L.layerGroup(),
      isolines: L.layerGroup(),
      nitrate: L.layerGroup(),
      sources: L.layerGroup(),
      levels: L.layerGroup(),
    };
    // draw order: isolines under samples
    g.isolines.addTo(m);
    g.nitrate.addTo(m);
    g.levels.addTo(m);
    g.sources.addTo(m);
    g.samples.addTo(m);
    groups.current = g;
    map.current = m;
    // In-app navigation from popup links
    m.on("popupopen", (e) => {
      const node = e.popup.getElement();
      node?.querySelectorAll<HTMLAnchorElement>("a[data-to]").forEach((a) =>
        a.addEventListener("click", (ev) => {
          ev.preventDefault();
          nav(a.dataset.to!);
        })
      );
    });
    return () => {
      m.remove();
      map.current = null;
      groups.current = null;
    };
  }, [nav]);

  // samples
  useEffect(() => {
    const g = groups.current?.samples;
    if (!g) return;
    g.clearLayers();
    markers.current.clear();
    for (const s of visible) {
      const r = scores.get(s.id)!;
      const mk = L.circleMarker([s.lat, s.lon], {
        radius: s.mine ? 10 : 7,
        color: INK,
        weight: s.trust === "lab" || s.confirmed ? 3.5 : s.trust === "volunteer" ? 2 : 1.2,
        dashArray: s.trust === "resident" && !s.confirmed ? "2 2" : undefined,
        fillColor: RISK_HEX[r.level],
        fillOpacity: 0.95,
      });
      mk.bindPopup(
        `<div class="pop"><h4>${esc(s.label)}</h4><span class="num">${s.date}</span> · ${esc(t(`trust.${s.trust}` as Key))}${s.mode === "demo" ? ` · ${esc(t("map.synthetic"))}` : ""}${s.confirmed ? ` · ${esc(t(`confirmed.${s.confirmed}` as Key))}` : ""}
        <dl class="num"><dt>${esc(t("pass.risk"))}</dt><dd>${r.score == null ? esc(t(`pass.level.${r.level}` as Key)) : `${r.score}/100`}</dd><dt>${esc(t("pass.particles"))}</dt><dd>${s.particlesPerL == null ? esc(t("complete.no")) : `${s.particlesPerL} шт/л`}</dd><dt>${esc(t("pass.nitrate"))}</dt><dd>${s.nitrate == null ? esc(t("complete.no")) : `${s.nitrate} мг/л`}</dd><dt>${esc(t("pass.depth"))}</dt><dd>${s.wellDepth == null ? esc(t("complete.unknown")) : `${s.wellDepth} м`}</dd></dl>
        <a href="#" data-to="/passport/${s.id}">${esc(t("map.open"))} →</a></div>`
      );
      const radius = mk.getRadius();
      mk.on("popupopen", () => mk.setRadius(radius + 4).bringToFront());
      mk.on("popupclose", () => mk.setRadius(radius));
      mk.addTo(g);
      markers.current.set(s.id, mk);
    }
  }, [visible, scores, t]);

  // isolines (particles + nitrates)
  useEffect(() => {
    const gp = groups.current?.isolines;
    const gn = groups.current?.nitrate;
    if (!gp || !gn) return;
    gp.clearLayers();
    gn.clearLayers();
    if (visible.length < 4) return;
    const lats = visible.map((s) => s.lat), lons = visible.map((s) => s.lon);
    const b = { south: Math.min(...lats) - 0.01, north: Math.max(...lats) + 0.01, west: Math.min(...lons) - 0.015, east: Math.max(...lons) + 0.015 };
    const draw = (g: L.LayerGroup, key: "particlesPerL" | "nitrate", levels: number[], color: string, dash?: string) => {
      const pts = visible.filter((s) => s[key] != null).map((s) => ({ lat: s.lat, lon: s.lon, value: s[key]! }));
      if (pts.length < 4) return; // nothing to interpolate honestly
      const grid = idwGrid(pts, b, 54, 72);
      levels.forEach((lv, i) => {
        const segs = isoSegments(grid, lv).map(([p, q]) => [
          [p.lat, p.lon],
          [q.lat, q.lon],
        ]) as L.LatLngExpression[][];
        L.polyline(segs, { color, weight: 1.2 + i * 0.7, opacity: 0.85, dashArray: dash, interactive: false }).addTo(g);
      });
    };
    draw(gp, "particlesPerL", [30, 60, 120], ISO);
    draw(gn, "nitrate", [20, 45], NITRO, "6 4");
  }, [visible]);

  // sources
  useEffect(() => {
    const g = groups.current?.sources;
    if (!g) return;
    g.clearLayers();
    for (const r of ranked) {
      const s = r.source;
      const icon = L.divIcon({
        className: "src-icon",
        html: `<svg width="28" height="28" viewBox="0 0 28 28">${SRC_SVG[s.kind]}</svg>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      L.marker([s.lat, s.lon], { icon, keyboard: true, title: s.name[lang] })
        .bindPopup(
          `<div class="pop"><h4>${esc(s.name[lang])}</h4>${esc(t(`kind.${s.kind}` as Key))}${s.live ? " · OSM" : ` · ${esc(t("map.synthetic"))}`}
          <dl class="num"><dt>${esc(t("map.idx"))}</dt><dd>${r.index ?? "—"}</dd><dt>${esc(t("conf.label"))}</dt><dd>${esc(t(`conf.${r.confidence}` as Key))}</dd><dt>${esc(t("map.grad"))}</dt><dd>${Math.round(r.gradient * 100)}%</dd><dt>${esc(t("map.up"))}</dt><dd>${r.upstream == null ? "—" : `${Math.round(r.upstream * 100)}%`}</dd><dt>${esc(t("map.prox"))}</dt><dd>${Math.round(r.proximity * 100)}%</dd></dl>
          <span>${esc(t("map.wells", { n: r.wells }))}</span></div>`
        )
        .addTo(g);
    }
  }, [ranked, lang, t]);

  // water level trend
  useEffect(() => {
    const g = groups.current?.levels;
    if (!g) return;
    g.clearLayers();
    for (const s of visible) {
      if (s.levels.length < 2) continue;
      const drop = s.levels[s.levels.length - 1].depthToWater - s.levels[0].depthToWater;
      if (drop < 0.8) continue;
      const size = Math.min(26, 12 + drop * 5);
      const icon = L.divIcon({
        className: "well-icon",
        html: `<svg width="${size}" height="${size}" viewBox="0 0 20 20"><path d="M2 3h16L10 18z" fill="#2747a0" stroke="#eef3f4" stroke-width="1.5"/></svg>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });
      L.marker([s.lat, s.lon], { icon, interactive: false }).addTo(g);
    }
  }, [visible]);

  // layer visibility
  useEffect(() => {
    const m = map.current, g = groups.current;
    if (!m || !g) return;
    (Object.keys(layers) as (keyof Layers)[]).forEach((k) => {
      if (layers[k] && !m.hasLayer(g[k])) g[k].addTo(m);
      if (!layers[k] && m.hasLayer(g[k])) m.removeLayer(g[k]);
    });
  }, [layers]);

  // Real mode: open where the real wells are, not in the demo suburb.
  useEffect(() => {
    const m = map.current;
    if (!m || params.get("focus")) return;
    if (mode === "demo" || !all.length) m.setView([REGION.center.lat, REGION.center.lon], REGION.zoom);
    else m.fitBounds(L.latLngBounds(all.map((s) => [s.lat, s.lon] as [number, number])).pad(0.3), { maxZoom: 14 });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refit on mode change and when the number of wells changes
  }, [mode, all.length]);

  // Real mode: terrain heights for wells and sources (Copernicus DEM), once per point.
  const heights = useRef(false);
  useEffect(() => {
    if (mode !== "real" || heights.current || !navigator.onLine) return;
    const need = [...all, ...ranked.map((r) => r.source)].filter((p) => elev[elevKey(p)] == null);
    if (!need.length || !ranked.length) return;
    heights.current = true; // one attempt per visit: without heights the upslope part is simply left out
    fetchElevations(need.slice(0, 300))
      .then((h) => setState((s) => ({ elev: { ...s.elev, ...h } })))
      .catch(() => {});
  }, [mode, all, ranked, elev]);

  // ?focus=<id>
  useEffect(() => {
    const id = params.get("focus");
    if (!id) return;
    const mk = markers.current.get(id);
    if (mk && map.current) {
      map.current.setView(mk.getLatLng(), 15);
      mk.openPopup();
    }
  }, [params, visible]);

  async function loadOsm() {
    const m = map.current;
    if (!m) return;
    setOsm("loading");
    try {
      const b = m.getBounds();
      const found = await fetchOsmSources({ south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() });
      setState({ liveSources: found.slice(0, 60) });
      heights.current = false;
      setOsmN(found.length);
      setOsm("done");
    } catch {
      setOsm("error");
    }
  }

  const toggle = (k: keyof Layers) => setLayers((l) => ({ ...l, [k]: !l[k] }));
  const layerRows: [keyof Layers, Key][] = [
    ["samples", "map.l.samples"],
    ["isolines", "map.l.isolines"],
    ["nitrate", "map.l.nitrate"],
    ["sources", "map.l.sources"],
    ["levels", "map.l.levels"],
  ];

  return (
    <div className="map-layout">
      <div className="map-canvas">
        <div ref={el} style={{ position: "absolute", inset: 0 }} role="application" aria-label={t("map.title")} />
      </div>
      <aside className="map-side" aria-label={t("map.title")}>
        <section>
          <h1 style={{ fontSize: "1.9rem" }}>{t("map.title")}</h1>
          <p className="muted num" style={{ marginTop: 6 }}>
            {t("map.stats", { n: visible.length, h: highCount, m: mineCount })}
          </p>
          <p className={`notice ${mode === "real" ? "ok" : ""}`} style={{ marginTop: 10 }}>
            {t(mode === "real" ? (all.length ? "map.modeReal" : "map.emptyReal") : "map.modeDemo")}
          </p>
          {mode === "real" && (
            <div className="row" style={{ marginTop: 10 }}>
              <button
                className="btn btn-sm"
                onClick={async () => {
                  setShareState("busy");
                  setShareState(await refreshShared());
                }}
                disabled={shareState === "busy"}
              >
                {t("share.refresh")}
              </button>
              <span className="muted" role="status">
                {shareState && shareState !== "busy" && shareState !== "ok" ? t(`share.${shareState}` as Key) : sharedAt ? t("share.updated", { d: new Date(sharedAt).toLocaleString() }) : ""}
              </span>
            </div>
          )}
        </section>
        <section>
          <h3>{t("map.layers")}</h3>
          <div className="toggles">
            {layerRows.map(([k, label]) => (
              <label key={k}>
                <input type="checkbox" checked={layers[k]} onChange={() => toggle(k)} />
                {t(label)}
              </label>
            ))}
          </div>
        </section>
        <section>
          <label>{{ru:"Показывать замеры с",kk:"Өлшемдердің бастапқы күні",en:"Show readings since"}[lang]}
            <input type="date" value={since} onChange={e=>setSince(e.target.value)}/>
          </label>
          {since && <button className="chip" onClick={()=>setSince("")}>{{ru:"Все даты",kk:"Барлық күндер",en:"All dates"}[lang]}</button>}
          {sparse && sparse.nearby < 5 && <p>
            {{ru:"Где нужны ещё пробы? Видимых соседей в 3 км",kk:"Қосымша сынама қажет аймақ. 3 км ішіндегі көршілер",en:"Sampling gap · visible neighbours within 3 km"}[lang]}: {sparse.nearby}{" "}
            <button type="button" className="chip" onClick={()=>map.current?.setView([sparse.site.lat,sparse.site.lon],14)}>{sparse.site.label}</button>
          </p>}
          <h3>{t("map.trustFilter")}</h3>
          <div className="chips">
            {(["resident", "volunteer", "lab"] as Trust[]).map((tr) => (
              <button key={tr} className="chip" aria-pressed={trust[tr]} onClick={() => setTrust((x) => ({ ...x, [tr]: !x[tr] }))}>
                {t(`trust.${tr}` as Key)}
              </button>
            ))}
          </div>
          <h3 style={{ marginTop: 16, marginBottom: 0 }}>{t("map.legendRisk")}</h3>
          <div className="riskscale" aria-hidden="true">
            <i style={{ background: RISK_HEX.low, flex: 35 }} />
            <i style={{ background: RISK_HEX.elevated, flex: 25 }} />
            <i style={{ background: RISK_HEX.high, flex: 40 }} />
          </div>
          <div className="score-ticks num">
            <span>0 · {t("pass.level.low")}</span>
            <span>60+ · {t("pass.level.high")}</span>
          </div>
          <p className="muted" style={{ marginTop: 6 }}>
            <span className="risk-dot" style={{ background: RISK_HEX.unknown }} /> {t("pass.level.unknown")}
          </p>
        </section>
        <section>
          <h3>{t("map.sources")}</h3>
          <p className="muted" style={{ marginBottom: 10 }}>
            {t("map.hypo")}
          </p>
          {!ranked.length && <p className="muted">{t("map.noSources")}</p>}
          {ranked.length > 0 && ranked[0].index == null && <p className="muted">{t("map.fewSamples")}</p>}
          {ranked[0]?.index != null && (
            <p className="muted num" style={{ marginBottom: 10 }}>
              {t(distinct ? "map.distinct" : "map.notDistinct")} {leadStability != null && t("map.stability", { p: Math.round(leadStability * 100) })}
            </p>
          )}
          <ol className="rank" style={{ borderTopWidth: 1.5 }}>
            {ranked.slice(0, 8).map((r) => (
              <li
                key={r.source.id}
                tabIndex={0}
                onClick={() => map.current?.setView([r.source.lat, r.source.lon], 14)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") map.current?.setView([r.source.lat, r.source.lon], 14);
                }}
              >
                <SourceSymbol kind={r.source.kind} size={24} />
                <span>{r.source.name[lang]}</span>
                <strong className="num" style={{ textAlign: "right" }}>
                  {r.index ?? "—"}
                </strong>
                <span className="comp num">
                  <strong>
                    {t("conf.label")}: {t(`conf.${r.confidence}` as Key)}
                  </strong>{" "}
                  · {t("map.samplesN", { n: r.wells })}
                  {r.range && r.range[0] !== r.range[1] ? ` · ${t("map.range", { a: r.range[0], b: r.range[1] })}` : ""}
                  <br />
                  {t("map.grad")} {Math.round(r.gradient * 100)}% · {t("map.up")} {r.upstream == null ? "—" : `${Math.round(r.upstream * 100)}%`} · {t("map.prox")} {Math.round(r.proximity * 100)}%
                </span>
              </li>
            ))}
          </ol>
          <p className="muted" style={{ marginTop: 10, fontSize: "0.78rem" }}>
            {t("map.formula")}
          </p>
          {mode === "real" && (
            <button className="btn btn-sm" style={{ marginTop: 14 }} onClick={loadOsm} disabled={osm === "loading"}>
              {osm === "loading" ? t("map.osmLoading") : t("map.osm")}
            </button>
          )}
          {osm === "done" && <p className="muted" role="status">{t("map.osmDone", { n: osmN })}</p>}
          {osm === "error" && <p className="muted" role="alert">{t("map.osmErr")}</p>}
        </section>
      </aside>
    </div>
  );
}


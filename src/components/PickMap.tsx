import { useEffect, useRef } from "react";
import type { Map as LMap, CircleMarker } from "leaflet";
import { REGION } from "../data/region";
import type { LatLon } from "../lib/geo";
import { getState } from "../lib/store";

/** Small Leaflet map: tap to place the well. Leaflet loads lazily. */
export function PickMap({ value, onChange, label }: { value: LatLon | null; onChange: (p: LatLon) => void; label: string }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const marker = useRef<CircleMarker | null>(null);
  const cb = useRef(onChange);
  cb.current = onChange;

  useEffect(() => {
    let disposed = false;
    import("leaflet").then((L) => {
      if (disposed || !el.current || map.current) return;
      const start = getState().wells.find((w) => w.mode === getState().mode) ?? REGION.center;
      const m = L.map(el.current, { zoomControl: true, attributionControl: true }).setView([start.lat, start.lon], 12);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18,
        className: "basemap",
        attribution: "© OpenStreetMap",
      }).addTo(m);
      m.on("click", (e) => cb.current({ lat: +e.latlng.lat.toFixed(5), lon: +e.latlng.lng.toFixed(5) }));
      map.current = m;
    });
    return () => {
      disposed = true;
      map.current?.remove();
      map.current = null;
      marker.current = null;
    };
  }, []);

  useEffect(() => {
    if (!value) return;
    import("leaflet").then((L) => {
      const m = map.current;
      if (!m) return;
      if (!marker.current) {
        marker.current = L.circleMarker([value.lat, value.lon], { radius: 10, color: "#1B2340", weight: 2.5, fillColor: "#D2402B", fillOpacity: 1 }).addTo(m);
      } else marker.current.setLatLng([value.lat, value.lon]);
      if (!m.getBounds().contains([value.lat, value.lon])) m.setView([value.lat, value.lon], 14);
    });
  }, [value]);

  return <div ref={el} className="pickmap" role="application" aria-label={label} />;
}

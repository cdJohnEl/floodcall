"use client";
import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import type { GeoJSONSource, Map as MLMap, StyleSpecification } from "maplibre-gl";
import rivers from "@/data/rivers.json";
import { communities, pointById } from "@/lib/data";
import { STATUS } from "./Marks";
import type { Community, Level, Status } from "@/lib/types";

export interface MapHouse { id: string; lat: number; lon: number; status: Status; community: string }
interface Props {
  levels: Record<string, Level>; counts?: Record<string, Record<Status, number>>; houses?: MapHouse[]; selected?: string | null; onSelect?: (id: string) => void;
  onHouse?: (id: string) => void; flow?: number; focus?: { lat: number; lon: number; zoom: number; key: string | number } | null; mode?: "calls" | "check"; label: string;
}
if (typeof window !== "undefined") maplibregl.setWorkerUrl("/map/maplibre-gl-worker.mjs");
const ORDER: Status[] = ["needs_help", "called", "heard", "helped", "not_called"];
const MAJOR = ["lokoja", "makurdi", "idah", "onitsha", "yenagoa", "aboh", "loko", "onyedega", "patani"];
const HOME: [[number, number], [number, number]] = [[5.75, 4.65], [8.75, 8.35]];

const style: StyleSpecification = {
  version: 8, glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    omt: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
    rivers: { type: "geojson", data: rivers as unknown as GeoJSON.FeatureCollection, attribution: "River flow: Copernicus GloFAS via Open-Meteo" },
    houses: { type: "geojson", data: { type: "FeatureCollection", features: [] } }, links: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    names: { type: "geojson", data: { type: "FeatureCollection", features: communities.map((c) => ({ type: "Feature", properties: { name: c.name, id: c.id, major: MAJOR.includes(c.id) }, geometry: { type: "Point", coordinates: [c.lon, c.lat] } })) } },
    safe: { type: "geojson", data: { type: "FeatureCollection", features: communities.map((c) => ({ type: "Feature", properties: { name: "High ground" }, geometry: { type: "Point", coordinates: [c.safe.lon, c.safe.lat] } })) } },
  },
  layers: [
    { id: "bg", type: "background", paint: { "background-color": "#0a3037" } },
    { id: "wood", type: "fill", source: "omt", "source-layer": "landcover", paint: { "fill-color": "#0c383d", "fill-opacity": 0.7 } },
    { id: "built", type: "fill", source: "omt", "source-layer": "landuse", filter: ["==", ["get", "class"], "residential"], paint: { "fill-color": "#15454c" } },
    { id: "water", type: "fill", source: "omt", "source-layer": "water", paint: { "fill-color": "#17606c" } },
    { id: "creeks", type: "line", source: "omt", "source-layer": "waterway", paint: { "line-color": "#17606c", "line-width": 1 } },
    { id: "border", type: "line", source: "omt", "source-layer": "boundary", filter: ["<=", ["get", "admin_level"], 4], paint: { "line-color": "#3c6f78", "line-width": 1, "line-dasharray": [4, 3] } },
    { id: "roads", type: "line", source: "omt", "source-layer": "transportation", minzoom: 7, filter: ["match", ["get", "class"], ["motorway", "trunk", "primary", "secondary"], true, false], paint: { "line-color": "#3a656c", "line-width": ["interpolate", ["linear"], ["zoom"], 7, 0.6, 14, 4] } },
    { id: "streets", type: "line", source: "omt", "source-layer": "transportation", minzoom: 11.5, filter: ["match", ["get", "class"], ["tertiary", "minor", "track", "path"], true, false], paint: { "line-color": "#2c555c", "line-width": ["interpolate", ["linear"], ["zoom"], 12, 0.6, 16, 3] } },
    { id: "river", type: "line", source: "rivers", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#8be9e6", "line-width": 3, "line-opacity": ["interpolate", ["linear"], ["zoom"], 9, 1, 12, 0.35] } },
    { id: "links", type: "line", source: "links", paint: { "line-color": "#f0f6f1", "line-width": 1.6, "line-dasharray": [2, 2] } },
    { id: "safe", type: "symbol", source: "safe", minzoom: 10.5, layout: { "icon-image": "safe", "icon-size": 0.5, "icon-allow-overlap": true, "text-field": ["get", "name"], "text-font": ["Noto Sans Regular"], "text-size": 12, "text-offset": [0, 1.3], "text-anchor": "top" }, paint: { "text-color": "#f0f6f1", "text-halo-color": "#05262c", "text-halo-width": 1.5 } },
    { id: "houses", type: "symbol", source: "houses", minzoom: 10.8, layout: { "icon-image": ["get", "status"], "icon-size": ["interpolate", ["linear"], ["zoom"], 11, 0.32, 14, 0.62], "icon-allow-overlap": true, "icon-ignore-placement": true } },
    { id: "names", type: "symbol", source: "names", filter: ["any", ["get", "major"], [">=", ["zoom"], 8]], layout: { "text-field": ["get", "name"], "text-font": ["Noto Sans Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 6, 11, 12, 15], "text-variable-anchor": ["left", "right", "top", "bottom"], "text-radial-offset": 1.35, "text-justify": "auto" }, paint: { "text-color": "#f0f6f1", "text-halo-color": "#05262c", "text-halo-width": 1.6 } },
  ],
};

function icon(s: Status | "safe") {
  const n = 40, cv = document.createElement("canvas"); cv.width = cv.height = n;
  const g = cv.getContext("2d")!; g.lineWidth = 4.5; g.lineJoin = "round"; g.strokeStyle = "#05262c";
  const tick = (c: string) => { g.strokeStyle = c; g.lineWidth = 4.5; g.beginPath(); g.moveTo(12, 21); g.lineTo(18, 27); g.lineTo(29, 14); g.stroke(); };
  if (s === "safe") { g.fillStyle = "#f0f6f1"; g.beginPath(); g.moveTo(3, 35); g.lineTo(16, 10); g.lineTo(23, 22); g.lineTo(27, 16); g.lineTo(38, 35); g.closePath(); g.stroke(); g.fill(); return g.getImageData(0, 0, n, n); }
  g.fillStyle = STATUS[s].color; g.beginPath();
  if (s === "called") { g.moveTo(20, 3); g.lineTo(37, 20); g.lineTo(20, 37); g.lineTo(3, 20); g.closePath(); }
  else if (s === "needs_help") { g.moveTo(20, 3); g.lineTo(38, 36); g.lineTo(2, 36); g.closePath(); }
  else if (s === "helped") g.rect(5, 5, 30, 30); else g.arc(20, 20, s === "not_called" ? 12 : 16, 0, 7);
  g.stroke(); g.fill();
  if (s === "heard" || s === "helped") tick("#05262c");
  if (s === "needs_help") { g.strokeStyle = "#05262c"; g.beginPath(); g.moveTo(20, 15); g.lineTo(20, 25); g.moveTo(20, 28.5); g.lineTo(20, 32.5); g.stroke(); }
  return g.getImageData(0, 0, n, n);
}

/** Ring of household states around each community. */
function donut(counts: Record<Status, number> | undefined, level: Level, on: boolean) {
  const size = level >= 2 ? 31 : 24, R = 11, C = 2 * Math.PI * R, total = counts ? ORDER.reduce((s, k) => s + counts[k], 0) : 0;
  let off = 0;
  const arcs = total ? ORDER.map((k) => { const f = counts![k] / total; if (!f) return ""; const a = `<circle r="${R}" cx="16" cy="16" fill="none" stroke="${STATUS[k].color}" stroke-width="6" stroke-dasharray="${f * C} ${C}" stroke-dashoffset="${-off * C}" transform="rotate(-90 16 16)"/>`; off += f; return a; }).join("")
    : `<circle r="${R}" cx="16" cy="16" fill="none" stroke="#93a9ac" stroke-width="6"/>`;
  const bars = [0, 1, 2].map((i) => `<rect x="${12.5}" y="${18 - i * 3.6}" width="7" height="2.6" fill="${level > i ? "#8be9e6" : "#2b6470"}"/>`).join("");
  return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true" style="display:block"><circle cx="16" cy="16" r="15.4" fill="#05262c" stroke="${on ? "#fff" : "none"}" stroke-width="1.8"/>${arcs}${bars}</svg>`;
}

export default function MapView({ levels, counts, houses, selected, onSelect, onHouse, flow = 0.3, focus, mode = "calls", label }: Props) {
  const el = useRef<HTMLDivElement>(null), map = useRef<MLMap | null>(null), marks = useRef<Record<string, HTMLButtonElement>>({});
  const cb = useRef({ onSelect, onHouse }); useEffect(() => { cb.current = { onSelect, onHouse }; });
  const [ready, setReady] = useState(false), [failed, setFailed] = useState(false);

  useEffect(() => {
    let m: MLMap;
    try { m = new maplibregl.Map({ container: el.current!, style, bounds: HOME, fitBoundsOptions: { padding: 24 }, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, maxZoom: 16, minZoom: 5 }); }
    catch { queueMicrotask(() => setFailed(true)); return; }
    map.current = m; m.touchZoomRotate.disableRotation();
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    m.on("style.load", () => {
      for (const s of [...ORDER, "safe"] as const) if (!m.hasImage(s)) m.addImage(s, icon(s));
      setReady(true);
    });
    m.on("click", "houses", (e) => { const id = e.features?.[0]?.properties?.id; if (id) cb.current.onHouse?.(String(id)); });
    m.on("mouseenter", "houses", () => { m.getCanvas().style.cursor = "pointer"; });
    m.on("mouseleave", "houses", () => { m.getCanvas().style.cursor = ""; });
    for (const c of communities) {
      const b = document.createElement("button"); b.type = "button"; b.style.cssText = "background:none;border:0;padding:5px;border-radius:50%";
      b.onclick = (e) => { e.stopPropagation(); cb.current.onSelect?.(c.id); };
      new maplibregl.Marker({ element: b }).setLngLat([c.lon, c.lat]).addTo(m); marks.current[c.id] = b;
    }
    const fade = () => { const hide = m.getZoom() > 11.4; for (const b of Object.values(marks.current)) b.style.visibility = hide && mode === "calls" ? "hidden" : ""; };
    m.on("zoom", fade);
    const ro = new ResizeObserver(() => m.resize()); ro.observe(el.current!);
    return () => { ro.disconnect(); m.remove(); map.current = null; marks.current = {}; };
  }, [mode]);

  useEffect(() => {
    for (const c of communities) {
      const b = marks.current[c.id]; if (!b) continue;
      const key = JSON.stringify([counts?.[c.id], levels[c.id], selected === c.id]);
      if (b.dataset.k === key) continue;
      b.dataset.k = key; b.innerHTML = donut(counts?.[c.id], levels[c.id] ?? 0, selected === c.id);
      const n = counts?.[c.id]?.needs_help ?? 0;
      b.setAttribute("aria-label", `${c.name}, ${["normal", "watch", "warning", "danger"][levels[c.id] ?? 0]}${n ? `, ${n} need help` : ""}`);
      (b.style as CSSStyleDeclaration).zIndex = String((levels[c.id] ?? 0) + (selected === c.id ? 5 : 0));
    }
  }, [levels, counts, selected, ready]);

  useEffect(() => {
    if (!ready) return;
    (map.current?.getSource("houses") as GeoJSONSource | undefined)?.setData({ type: "FeatureCollection", features: (houses ?? []).map((h) => ({ type: "Feature", properties: { id: h.id, status: h.status }, geometry: { type: "Point", coordinates: [h.lon, h.lat] } })) });
  }, [houses, ready]);

  useEffect(() => {
    if (!ready) return;
    const line = (a: [number, number], b: [number, number]) => ({ type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: [a, b] } });
    const f = mode === "check" ? communities.map((c: Community) => line([c.lon, c.lat], [pointById[c.point].lon, pointById[c.point].lat])) : [];
    (map.current?.getSource("links") as GeoJSONSource | undefined)?.setData({ type: "FeatureCollection", features: f });
  }, [ready, mode]);

  useEffect(() => { if (ready) map.current?.setPaintProperty("river", "line-width", ["interpolate", ["linear"], ["zoom"], 6, 1.5 + flow * 7, 12, 3 + flow * 14]); }, [flow, ready]);

  useEffect(() => {
    if (!ready || !map.current) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (focus) map.current.flyTo({ center: [focus.lon, focus.lat], zoom: focus.zoom, duration: calm ? 0 : 1400 });
    else map.current.fitBounds(HOME, { padding: 24, duration: calm ? 0 : 1200 });
  }, [focus, ready]);

  return (
    <div className="absolute inset-0">
      <div ref={el} role="region" aria-label={label} className="h-full w-full" />
      {failed && <p className="absolute inset-0 grid place-items-center p-6 text-center text-soft">This browser can&apos;t draw the map. The lists on this page show the same information.</p>}
    </div>
  );
}

import fs from "node:fs";
import { REPLAY_START, callDays, levelSeries, rawLevel, thresholdCertainty } from "../lib/alerts";
import type { Community, Household, RiverPoint } from "../lib/types";
const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`../data/${f}.json`, import.meta.url), "utf8"));
export function seedRows(): [string, Record<string, unknown>[]][] {
  const P = read("river").points as RiverPoint[], C = read("communities") as Community[], H = read("households") as Household[];
  const date = (d: number) => new Date(Date.parse(REPLAY_START) + d * 864e5).toISOString().slice(0, 10);
  return [
    ["river_points", P.map((p) => ({ id: p.id, lat: p.lat, lon: p.lon, river: p.river, threshold_2y: p.thresholds[0], threshold_5y: p.thresholds[1], threshold_20y: p.thresholds[2], years_used: p.years, confidence: p.confidence, detail: { annual: p.annual } }))],
    ["communities", C.map((c) => ({ id: c.id, name: c.name, state: c.state, lga: c.lga, lat: c.lat, lon: c.lon, osm_id: c.osm, river_point_id: c.point, snap_km: c.snap_km, safe: c.safe }))],
    ["households", H.map((h) => ({ id: h.id, session_id: "00000000-0000-0000-0000-000000000000", community_id: h.community, name: h.name, language: h.language, adults: h.adults, children: h.children, elderly: h.elderly, disabled: h.disabled, livestock: h.livestock, boat: h.boat, lat: h.lat, lon: h.lon, safe_km: h.safe_km, dir: h.dir, is_fictional: true }))],
    ["alerts", C.flatMap((c) => { const p = P.find((x) => x.id === c.point)!, d = callDays(levelSeries(p.replay, p.thresholds)); return ([["warning", 2], ["danger", 3]] as const).filter(([k]) => d[k] !== null).map(([k, level]) => { const day = d[k]!, flow = p.replay[day]; return { community_id: c.id, mode: "replay", fired_on: date(day), level, flow, certainty: thresholdCertainty(flow, rawLevel(flow, p.thresholds), p.pct), certainty_kind: "threshold" }; }); })],
  ];
}

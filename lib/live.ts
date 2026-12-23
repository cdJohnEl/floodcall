import { points } from "./data";
import { liveLevel } from "./alerts";
export interface LivePoint { id: string; level: 0 | 1 | 2 | 3; count: number; total: number; peakDay: number; now: number; low: number[]; mid: number[]; high: number[] }
export interface Live { fetched: string; from: string; days: string[]; points: LivePoint[]; saved?: boolean }
type Raw = { daily: Record<string, (number | null)[]> & { time: string[] } };
const q = (a: number[], f: number) => { const s = [...a].sort((x, y) => x - y); return Math.round(s[Math.min(s.length - 1, Math.floor(f * (s.length - 1) + 0.5))]); };

export async function fetchLive(): Promise<Live> {
  const u = new URL("https://flood-api.open-meteo.com/v1/flood");
  u.search = new URLSearchParams({ latitude: points.map((p) => p.lat).join(), longitude: points.map((p) => p.lon).join(), daily: "river_discharge", ensemble: "true", forecast_days: "10", timezone: "GMT" }).toString();
  const r = await fetch(u, { signal: AbortSignal.timeout(20_000), cache: "no-store" });
  if (!r.ok) throw new Error(`Open-Meteo answered ${r.status}`);
  const raw = (await r.json()) as Raw[];
  if (!Array.isArray(raw) || raw.length !== points.length) throw new Error("Unexpected forecast");
  const out = points.map((p, i) => {
    const d = raw[i].daily, m = Object.keys(d).filter((k) => k.includes("member")).map((k) => d[k] as (number | null)[]).filter((x) => x.every((v) => v !== null)) as number[][];
    if (!m.length) throw new Error("Forecast has no ensemble members");
    const at = (f: number) => d.time.map((_, k) => q(m.map((x) => x[k]), f));
    return { id: p.id, ...liveLevel(m, p.thresholds), now: at(0.5)[0], low: at(0.1), mid: at(0.5), high: at(0.9) };
  });
  return { fetched: new Date().toISOString(), from: "Copernicus GloFAS v4 via Open-Meteo", days: raw[0].daily.time, points: out };
}

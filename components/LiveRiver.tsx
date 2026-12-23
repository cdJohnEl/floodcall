"use client";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { communities, pointById } from "@/lib/data";
import { LEVEL_NAME } from "@/lib/alerts";
import type { Live } from "@/lib/live";
import type { Level } from "@/lib/types";
import { LevelTag } from "./Marks";
const MapView = dynamic(() => import("./MapView"), { ssr: false });
const short = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export function LiveRiver() {
  const [live, setLive] = useState<Live | null>(null), [bad, setBad] = useState(false), [cid, setCid] = useState("lokoja");
  useEffect(() => { fetch("/api/river/live").then((r) => (r.ok ? r.json() : Promise.reject())).then(setLive).catch(() => setBad(true)); }, []);
  const by = useMemo(() => Object.fromEntries((live?.points ?? []).map((p) => [p.id, p])), [live]);
  const levels = useMemo(() => Object.fromEntries(communities.map((c) => [c.id, (by[c.point]?.level ?? 0) as Level])), [by]);
  const c = communities.find((x) => x.id === cid)!, p = by[c.point], t = pointById[c.point].thresholds, max = Math.max(...levels ? Object.values(levels) : [0]) as Level;
  const top = p ? Math.max(t[0] * 1.08, ...p.high) : 1, x = (i: number) => (i / 9) * 600, y = (v: number) => 190 - (v / top) * 180;
  const line = (a: number[]) => a.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join("");
  return (
    <div className="page">
      <h1>{!live ? (bad ? "The river forecast didn't load" : "Loading the river forecast") : max === 0 ? "The rivers are calm for the next 10 days" : `Highest level in the next 10 days: ${LEVEL_NAME[max]}`}</h1>
      <p className="mt-2 max-w-[68ch] text-soft">{live ? `${live.saved ? "Saved copy, because the forecast service is not answering. " : ""}Forecast from ${new Date(live.fetched).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" })}. ${max === 0 ? "This is normal outside the flood season. To see alerts fire, open the 2022 replay." : ""}` : bad ? "Check your connection and reload the page. The 2022 replay still works." : "Asking Open-Meteo for 50 forecasts at 28 river points."}</p>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_27rem]">
        <div className="relative h-80 overflow-hidden rounded-lg border border-line lg:h-[33rem]"><MapView levels={levels} selected={cid} onSelect={setCid} flow={(by[communities[0].point]?.now ?? 3000) / 31000} mode="calls" label="Map of live river levels" /></div>
        <section>
          <label htmlFor="com" className="text-sm text-soft">Community</label>
          <select id="com" className="field mt-1" value={cid} onChange={(e) => setCid(e.target.value)}>{communities.map((k) => <option key={k.id} value={k.id}>{k.name}, {k.state}</option>)}</select>
          {p && live && <>
            <p className="mt-5"><LevelTag level={p.level} big /></p>
            <p className="mt-1 text-lg">{p.level ? `${p.count} of ${p.total} forecasts reach ${LEVEL_NAME[p.level]} within 10 days.` : `${p.count} of ${p.total} forecasts stay below Watch for 10 days.`}</p>
            <p className="num mt-1 text-soft">Now {p.now.toLocaleString("en")} m³/s. Watch starts at {t[0].toLocaleString("en")}.</p>
            <svg viewBox="0 0 600 215" className="mt-5 w-full" role="img" aria-label={`Ten-day forecast for ${c.name}: from ${p.now} to ${p.mid[9]} cubic metres per second`}>
              <path d={`${line(p.high)}${p.low.map((v, i) => `L${x(9 - i)} ${y(p.low[9 - i])}`).join("")}Z`} fill="var(--color-water)" />
              <path d={line(p.mid)} fill="none" stroke="var(--color-river)" strokeWidth="3" />
              {t.filter((v) => v <= top).map((v, i) => <g key={i}><line x1="0" x2="600" y1={y(v)} y2={y(v)} stroke="var(--color-text)" strokeDasharray="7 5" /><text x="0" y={y(v) + 18} fill="var(--color-text)" fontSize="15">{LEVEL_NAME[i + 1]}</text></g>)}
              <line x1="0" x2="600" y1="190" y2="190" stroke="var(--color-line)" /><text x="0" y="210" fill="var(--color-soft)" fontSize="15">{short(live.days[0])}</text><text x="600" y="210" textAnchor="end" fill="var(--color-soft)" fontSize="15">{short(live.days[9])}</text>
            </svg>
            <p className="mt-2 text-sm text-soft">The line is the middle forecast. The band holds 8 out of 10 forecasts.</p>
            <p className="mt-4 text-sm text-soft">An alert fires when at least half the forecasts cross a level, or the river is already there. Live view never places calls in this demo.</p>
          </>}
        </section>
      </div>
      <p className="mt-6 text-sm text-soft">River forecast: Copernicus GloFAS, via Open-Meteo. Free for non-commercial use.</p>
    </div>
  );
}

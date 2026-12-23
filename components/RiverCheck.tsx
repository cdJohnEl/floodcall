"use client";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { communities, communityById, pointById } from "@/lib/data";
import { update, useSession } from "@/lib/store";
const MapView = dynamic(() => import("./MapView"), { ssr: false });
const GROUND = { good: "Clear high ground", limited: "Little high ground nearby", tree_cover: "Uncertain: tree cover can look like high ground" };

export function RiverCheck() {
  const s = useSession(), [sel, setSel] = useState<string | null>(null), ok = communities.filter((c) => s.approved[c.id]).length;
  const focus = useMemo(() => { const c = sel && communityById[sel]; return c ? { lat: (c.lat + pointById[c.point].lat) / 2, lon: (c.lon + pointById[c.point].lon) / 2, zoom: 10.6, key: c.id } : null; }, [sel]);
  const levels = useMemo(() => ({}), []);
  return (
    <div className="page">
      <h1>Is each community reading the right river?</h1>
      <p className="mt-2 max-w-[68ch] text-soft">The river model works in cells about 5 km wide. A town&apos;s own cell often holds only a creek, so the code picks the nearest cell that carries the main river. A dashed line joins each community to its cell. Check that it ends on the big river, then approve it.</p>
      <p className="num mt-3 font-semibold">{ok} of {communities.length} approved by you</p>
      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_27rem]">
        <div className="relative h-[24rem] overflow-hidden rounded-lg border border-line lg:sticky lg:top-4 lg:h-[36rem]"><MapView mode="check" levels={levels} selected={sel} onSelect={setSel} focus={focus} flow={0.35} label="Map of communities and their river cells" /></div>
        <ul className="divide-y divide-line border-y border-line">
          {communities.map((c) => { const p = pointById[c.point]; return (
            <li key={c.id} className={`flex items-center gap-3 px-2 py-3 ${sel === c.id ? "bg-raised" : ""}`}>
              <button type="button" onClick={() => setSel(c.id)} className="min-h-11 min-w-0 flex-1 text-left">
                <span className="block font-semibold">{c.name}, {c.state}</span>
                <span className="num block text-sm text-soft">{p.river} cell {p.lat}, {p.lon}, {c.snap_km} km away. Watch at {p.thresholds[0].toLocaleString("en")} m³/s.</span>
                <span className="num block text-sm text-soft">{GROUND[c.safe.quality]}, {c.safe.gain_m} m higher, {c.safe.km} km {c.safe.dir}.</span>
              </button>
              <label className="flex min-h-11 cursor-pointer items-center gap-2 px-1 text-sm"><input type="checkbox" className="h-5 w-5 accent-[#8be9e6]" checked={!!s.approved[c.id]} onChange={(e) => { const v = e.target.checked; update((q) => ({ approved: { ...q.approved, [c.id]: v } })); }} />Approve<span className="sr-only"> {c.name}</span></label>
            </li>); })}
        </ul>
      </div>
    </div>
  );
}

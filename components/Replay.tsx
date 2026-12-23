"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DAYS, callsByPoint, communityById, households, pointById, seriesByPoint } from "@/lib/data";
import { LEVEL_NAME, dayLabel, rawLevel, thresholdCertainty } from "@/lib/alerts";
import { LANG_NAME } from "@/lib/lang";
import { getSession, resetSession, sync, update, useSession } from "@/lib/store";
import { useView } from "@/lib/view";
import { unlock } from "@/lib/sound";
import type { AlertKind, Answer, Household, Status } from "@/lib/types";
import { Hydrograph, StaffGauge } from "./Hydrograph";
import { LevelTag, STATUS, StatusMark } from "./Marks";
import { Phone } from "./Phone";

const MapView = dynamic(() => import("./MapView"), { ssr: false });
const STATES: Status[] = ["not_called", "called", "heard", "needs_help"];
/** Households whose phone rings by itself during the replay. */
const RINGS = ["loko-1:warning", "lokoja-1:warning", "atani-1:warning", "sagbama-1:warning", "lokoja-2:danger"].map((key) => { const [id, kind] = key.split(":") as [string, AlertKind], h = households.find((x) => x.id === id)!; return { h, kind, key, day: callsByPoint[communityById[h.community].point][kind]! }; });

export function Replay() {
  const s = useSession(), day = s.day, view = useView(s, day);
  const [playing, setPlaying] = useState(false), [picked, setPicked] = useState<string | null>(null), [call, setCall] = useState<{ h: Household; kind: AlertKind; resume: boolean } | null>(null);
  const [focus, setFocus] = useState<{ lat: number; lon: number; zoom: number; key: string } | null>(null);
  const cid = picked ?? "lokoja", c = communityById[cid], point = pointById[c.point], level = seriesByPoint[c.point][day], flow = point.replay[day];
  const cv = view.coms.find((x) => x.c.id === cid)!;

  const zoomTo = useCallback((id: string | null) => {
    setPicked(id); const k = id && communityById[id];
    setFocus(k ? { lat: k.lat, lon: k.lon, zoom: 13, key: id! } : null);
  }, []);
  const ring = useCallback((h: Household, kind: AlertKind, resume: boolean) => { setPlaying(false); zoomTo(h.community); setCall({ h, kind, resume }); }, [zoomTo]);

  const step = useCallback(() => {
    const st = getSession(); if (st.day >= DAYS - 1) { setPlaying(false); return; }
    const next = st.day + 1; update(() => ({ day: next }));
    const due = RINGS.find((r) => r.day === next && !st.press[r.key]); if (due) ring(due.h, due.kind, true);
  }, [ring]);
  useEffect(() => { if (!playing) return; const t = setInterval(step, 520); return () => clearInterval(t); }, [playing, step]);

  const done = (a: Answer | null) => {
    if (!call) return;
    if (a) { update((x) => ({ press: { ...x.press, [`${call.h.id}:${call.kind}`]: { key: a, day: x.day } } })); sync("/api/calls", { household: call.h.id, kind: call.kind, answer: a, day }); }
    const resume = call.resume; setCall(null);
    if (resume) setTimeout(() => { setPlaying(true); setFocus(null); }, 1900);
  };
  const play = () => { unlock(); if (day >= DAYS - 1) update(() => ({ day: 14, press: {} })); setFocus(null); setPlaying(!playing); };
  const levels = useMemo(() => Object.fromEntries(view.coms.map((x) => [x.c.id, x.level])), [view]);
  const counts = useMemo(() => Object.fromEntries(view.coms.map((x) => [x.c.id, x.counts])), [view]);
  const houses = useMemo(() => view.coms.flatMap((x) => x.houses.map((v) => ({ id: v.h.id, lat: v.h.lat, lon: v.h.lon, status: v.status, community: x.c.id }))), [view]);
  const alerts = view.coms.filter((x) => x.level >= 2).sort((a, b) => b.level - a.level || b.counts.needs_help - a.counts.needs_help);
  const sure = thresholdCertainty(flow, rawLevel(flow, point.thresholds), point.pct);
  const callHouse = (id: string) => { const v = cv.houses.find((x) => x.h.id === id) ?? view.coms.flatMap((x) => x.houses).find((x) => x.h.id === id); if (v?.kind) ring(v.h, v.kind, false); };

  return (
    <div className="grid flex-1 lg:h-[calc(100dvh-57px)] lg:grid-cols-[1fr_23.5rem] lg:grid-rows-[minmax(0,1fr)_auto] lg:flex-none">
      <h1 className="sr-only">Replay of the 2022 flood on the Niger and Benue</h1>
      <div className="relative h-[44dvh] min-h-72 lg:h-auto">
        <MapView levels={levels} counts={counts} houses={houses} selected={picked} onSelect={zoomTo} onHouse={callHouse} flow={pointById[communityById.lokoja.point].replay[day] / 31000} focus={focus} label="Map of riverside communities" />
        <div className="pointer-events-none absolute left-3 top-3 sm:left-5 sm:top-4">
          <p className="num text-3xl font-bold leading-none sm:text-5xl" style={{ fontStretch: "82%", textShadow: "0 0 12px #05262c, 0 0 4px #05262c" }}>{dayLabel(day, { day: "numeric", month: "long" })}</p>
          <p className="mt-1 font-semibold" style={{ textShadow: "0 0 8px #05262c, 0 0 3px #05262c" }}>2022, replayed</p>
        </div>
        {focus && <button type="button" className="btn absolute bottom-9 left-3 sm:left-5" onClick={() => zoomTo(null)}>Show whole river</button>}
      </div>

      <aside className="border-line bg-panel max-lg:order-3 lg:row-span-2 lg:min-h-0 lg:overflow-y-auto lg:border-l" aria-label="What is happening">
        <ul className="grid grid-cols-2 border-b border-line">
          {STATES.map((k, i) => (
            <li key={k} className={`px-4 py-3 ${i % 2 ? "border-l border-line" : ""} ${i > 1 ? "border-t border-line" : ""}`}>
              <span className="flex items-center gap-2.5"><StatusMark s={k} size={20} /><span className="num text-3xl font-bold leading-none">{k === "heard" ? view.total.heard + view.total.helped : view.total[k]}</span></span>
              <span className="mt-1 block text-sm text-soft">{STATUS[k].label}</span>
            </li>
          ))}
        </ul>
        <p className="border-b border-line px-4 py-2 text-sm text-soft">Fictional households. Answers are simulated until you press a key.</p>

        <section className="border-b border-line p-4">
          <div className="flex gap-4">
            <div className="flex-1">
              <h2>{c.name}</h2><p className="text-sm text-soft">{c.state} State, on the {point.river}</p>
              <p className="mt-3"><LevelTag level={level} big /></p>
              <p className="num mt-1 text-sm">{flow.toLocaleString("en")} m³/s</p>
              <p className="mt-2 text-sm text-soft">{sure === null ? "Below every alert line." : rawLevel(flow, point.thresholds) < level ? "Falling. The alert stays on until the river is lower for 3 days." : `Above the ${LEVEL_NAME[level]} line in ${Math.round(sure * 100)}% of 1,000 threshold estimates.`}</p>
            </div>
            <StaffGauge point={point} day={day} level={level} />
          </div>
          {point.confidence === "lower" && <p className="mt-3 text-sm text-soft">Lower confidence: the river model doesn&apos;t split the Niger into its delta branches.</p>}
          <ul className="mt-3 divide-y divide-line">
            {cv.houses.map(({ h, status, kind }) => (
              <li key={h.id} className="flex items-center gap-3 py-1.5">
                <StatusMark s={status} /><span className="min-w-0 flex-1 leading-tight"><span className="block truncate font-medium">{h.name}</span><span className="text-sm text-soft">{LANG_NAME[h.language]}, {STATUS[status].label.toLowerCase()}</span></span>
                <button type="button" className="btn px-3 text-sm" disabled={!kind} onClick={() => callHouse(h.id)} aria-label={`Play the call to ${h.name}`} title={kind ? undefined : "Calls start at Warning"}>Play call</button>
              </li>
            ))}
          </ul>
        </section>

        <section className="p-4">
          <h2>{alerts.length ? `${alerts.length} communities on alert` : "No community on alert"}</h2>
          {!alerts.length && <p className="mt-1 text-sm text-soft">Calls start when the river reaches Warning. Press play to move through 2022.</p>}
          <ul className="mt-2 divide-y divide-line">
            {alerts.map((x) => (
              <li key={x.c.id}><button type="button" onClick={() => zoomTo(x.c.id)} className="flex min-h-12 w-full items-center gap-3 py-1.5 text-left hover:bg-raised">
                <span className="flex-1 font-medium">{x.c.name}</span>
                {x.counts.needs_help > 0 && <span className="num flex items-center gap-1.5 text-sm font-semibold"><StatusMark s="needs_help" size={15} />{x.counts.needs_help}<span className="sr-only"> need help</span></span>}
                <span className="w-24"><LevelTag level={x.level} /></span>
              </button></li>
            ))}
          </ul>
          {view.help.length > 0 && <Link href="/officials" className="btn mt-4 w-full no-underline">Open the help list ({view.help.length})</Link>}
        </section>
      </aside>

      <section className="border-t border-line bg-ink max-lg:order-2" aria-label="Replay controls">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5 sm:px-5">
          <button type="button" onClick={play} className="btn btn-main min-w-32">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>{playing ? <path d="M2 1h4v14H2zM10 1h4v14h-4z" /> : <path d="M3 0l12 8-12 8z" />}</svg>{playing ? "Pause" : "Play 2022"}
          </button>
          <button type="button" className="btn" onClick={() => { setPlaying(false); resetSession(); zoomTo(null); }}>Start over</button>
          <p className="min-w-52 flex-1 text-sm leading-snug text-soft">River flow at {c.name}. Modelled by GloFAS, not gauge readings and not the forecast available in 2022.</p>
        </div>
        <Hydrograph point={point} day={day} place={c.name} onDay={(d) => { setPlaying(false); update(() => ({ day: d })); }} />
      </section>
      {call && <Phone key={`${call.h.id}:${call.kind}`} house={call.h} kind={call.kind} plans={s.plans} onDone={done} />}
    </div>
  );
}

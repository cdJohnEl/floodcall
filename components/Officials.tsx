"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { callsByPoint, communityById, pointById } from "@/lib/data";
import { LEVEL_NAME, dayLabel, thresholdCertainty } from "@/lib/alerts";
import { LANG_NAME } from "@/lib/lang";
import { sync, update, useSession } from "@/lib/store";
import { useView } from "@/lib/view";
import type { Status } from "@/lib/types";
import { LevelTag, STATUS, StatusMark } from "./Marks";

const MapView = dynamic(() => import("./MapView"), { ssr: false });
const sentence = (r: string[]) => r.map((x, i) => (i && !x.startsWith("River") ? x[0].toLowerCase() + x.slice(1) : x)).join(", ");
const STATES: Status[] = ["needs_help", "called", "heard", "helped", "not_called"];

export function Officials() {
  const s = useSession(), day = s.day, view = useView(s, day);
  const [state, setState] = useState("All states"), [show, setShow] = useState(20), [picked, setPicked] = useState<string | null>(null);
  const states = ["All states", ...new Set(view.coms.map((x) => x.c.state))];
  const list = view.help.filter((x) => (state === "All states" || x.c.state === state) && (!picked || x.c.id === picked));
  const alerts = view.coms.filter((x) => { const d = callsByPoint[x.c.point]; return d.warning !== null && day >= d.warning; });
  const levels = useMemo(() => Object.fromEntries(view.coms.map((x) => [x.c.id, x.level])), [view]);
  const counts = useMemo(() => Object.fromEntries(view.coms.map((x) => [x.c.id, x.counts])), [view]);
  const houses = useMemo(() => view.coms.flatMap((x) => x.houses.map((v) => ({ id: v.h.id, lat: v.h.lat, lon: v.h.lon, status: v.status, community: x.c.id }))), [view]);
  const focus = useMemo(() => { const c = picked && communityById[picked]; return c ? { lat: c.lat, lon: c.lon, zoom: 13, key: c.id } : null; }, [picked]);
  const reached = view.total.heard + view.total.helped + view.total.needs_help, called = reached + view.total.called;

  return (
    <div className="page">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1>Who still needs help leaving</h1><p className="num mt-1 text-soft">{dayLabel(day)}, from the replay. {called ? `${reached} of ${called} called households have answered.` : "No calls have gone out yet."}</p></div>
        <div className="flex gap-2"><Link href="/" className="btn no-underline">Change the date</Link><Link href="/officials/export" className="btn btn-main no-underline">One-page report</Link></div>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_25rem]">
        <section className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2>{list.length} {list.length === 1 ? "household" : "households"}{picked ? ` in ${communityById[picked].name}` : ""}</h2>
            <div className="flex items-center gap-2">
              {picked && <button type="button" className="btn text-sm" onClick={() => setPicked(null)}>Show all</button>}
              <label className="sr-only" htmlFor="state">State</label>
              <select id="state" className="field w-auto" value={state} onChange={(e) => { setState(e.target.value); setPicked(null); }}>{states.map((x) => <option key={x}>{x}</option>)}</select>
            </div>
          </div>
          <p className="mt-1 text-sm text-soft">Highest risk first. Plain code scores each household from the reasons shown.</p>
          {!list.length && <div className="mt-4 rounded-lg border border-line p-6"><p className="font-semibold">{called ? "Nobody here is waiting for help." : "Calls start when the river reaches Warning."}</p><p className="mt-1 text-soft">{called ? "New requests appear here as soon as someone presses 2." : "Move the replay to September to see the list fill up."}</p>{!called && <button type="button" className="btn mt-4" onClick={() => update(() => ({ day: 55 }))}>Go to 25 September</button>}</div>}
          <ol className="mt-3 divide-y divide-line border-y border-line">
            {list.slice(0, show).map((x) => (
              <li key={x.h.id} className="grid grid-cols-[3.1rem_1fr] items-center gap-x-3 gap-y-2 py-3 sm:grid-cols-[3.4rem_1fr_auto]">
                <span className="num flex flex-col items-center leading-none"><StatusMark s="needs_help" size={20} /><span className="mt-1 text-lg font-bold">{x.score}</span><span className="sr-only">risk score</span></span>
                <div className="min-w-0"><p className="font-semibold">{x.h.name}, {x.c.name}{x.real && <span className="ml-2 font-normal text-river">pressed 2 in this demo</span>}</p><p className="text-sm text-soft">{sentence(x.reasons)}</p><p className="text-sm text-soft">Speaks {LANG_NAME[x.h.language]}. High ground {x.h.safe_km} km {{ N: "north", NE: "north-east", E: "east", SE: "south-east", S: "south", SW: "south-west", W: "west", NW: "north-west" }[x.h.dir]}.</p></div>
                <button type="button" className="btn col-start-2 justify-self-start text-sm sm:col-start-3" onClick={() => { update((p) => ({ helped: { ...p.helped, [x.h.id]: day } })); sync("/api/calls", { household: x.h.id, kind: x.kind, answer: "helped", day }); }} aria-label={`Mark ${x.h.name}, ${x.c.name} as helped`}>Mark as helped</button>
              </li>
            ))}
          </ol>
          {list.length > show && <button type="button" className="btn mt-4 w-full" onClick={() => setShow(show + 30)}>Show more ({list.length - show} left)</button>}
        </section>

        <aside className="grid gap-6 lg:sticky lg:top-4">
          <div>
            <div className="relative h-80 overflow-hidden rounded-lg border border-line lg:h-[26rem]"><MapView levels={levels} counts={counts} houses={houses} selected={picked} onSelect={(id) => { setPicked(id === picked ? null : id); setState("All states"); }} focus={focus} flow={0.6} label="Map of households by call state" /></div>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">{STATES.map((k) => <li key={k} className="flex items-center gap-2"><StatusMark s={k} size={16} /><span className="num font-semibold">{view.total[k]}</span><span className="text-soft">{STATUS[k].label}</span></li>)}</ul>
          </div>
        </aside>
      </div>

      <section className="mt-12">
        <h2>Alerts, and whether the flood came</h2>
        <p className="mt-1 max-w-[68ch] text-soft">Record what happened after each alert. That is how false alarms get counted and the levels get tuned.</p>
        {!alerts.length ? <p className="mt-4 text-soft">No alert has fired yet.</p> : (
          <div className="mt-4 overflow-x-auto"><table className="num w-full min-w-[46rem] text-left">
            <thead className="text-sm text-soft"><tr className="border-b border-line"><th className="py-2 pr-4 font-medium">Community</th><th className="pr-4 font-medium">Level now</th><th className="pr-4 font-medium">First call</th><th className="pr-4 font-medium">How sure</th><th className="font-medium">What happened</th></tr></thead>
            <tbody className="divide-y divide-line">{alerts.map((x) => {
              const p = pointById[x.c.point], d = callsByPoint[x.c.point], top = Math.max(...p.replay.slice(0, day + 1)), lv = d.danger !== null && day >= d.danger ? 3 : 2, sure = thresholdCertainty(top, lv, p.pct)!;
              return <tr key={x.c.id}><td className="py-2 pr-4 font-medium">{x.c.name}</td><td className="pr-4"><LevelTag level={x.level} /></td><td className="pr-4">{dayLabel(d.warning!, { day: "numeric", month: "short" })}</td><td className="pr-4 text-sm">Peak above {LEVEL_NAME[lv]} in {Math.round(sure * 100)}% of estimates</td>
                <td><select aria-label={`What happened in ${x.c.name}`} className="field my-1 w-auto text-sm" value={s.outcomes[x.c.id] ?? ""} onChange={(e) => { const v = e.target.value as "flooded" | "no_flood" | ""; update((q) => { const o = { ...q.outcomes }; if (v) o[x.c.id] = v; else delete o[x.c.id]; return { outcomes: o }; }); sync("/api/outcomes", { community: x.c.id, outcome: v || "unknown" }); }}><option value="">Not known yet</option><option value="flooded">It flooded</option><option value="no_flood">No flood (false alarm)</option></select></td></tr>;
            })}</tbody></table></div>)}
        {Object.keys(s.outcomes).length > 0 && <p className="num mt-3">{Object.values(s.outcomes).filter((x) => x === "no_flood").length} false alarms out of {Object.keys(s.outcomes).length} recorded.</p>}
      </section>
    </div>
  );
}

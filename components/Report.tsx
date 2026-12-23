"use client";
import Link from "next/link";
import { dayLabel, LEVEL_NAME } from "@/lib/alerts";
import { LANG_NAME } from "@/lib/lang";
import { useSession } from "@/lib/store";
import { useView } from "@/lib/view";

const TOP = 16;
export function Report() {
  const s = useSession(), v = useView(s, s.day), t = v.total, answered = t.heard + t.helped + t.needs_help;
  const on = v.coms.filter((x) => x.level >= 2).sort((a, b) => b.counts.needs_help - a.counts.needs_help);
  const byState = [...new Set(v.coms.map((x) => x.c.state))].map((st) => { const c = v.coms.filter((x) => x.c.state === st), n = (k: "needs_help" | "called" | "heard" | "helped") => c.reduce((a, x) => a + x.counts[k], 0); return { st, on: c.filter((x) => x.level >= 2).length, all: c.length, help: n("needs_help"), wait: n("called"), ok: n("heard") + n("helped") }; });
  const cell = "border-b border-[#b9c6c6] py-[3px] pr-3 text-left align-top";
  return (
    <div className="page max-w-[52rem] print:p-0">
      <div className="noprint mb-5 flex flex-wrap items-center gap-2"><button type="button" className="btn btn-main" onClick={() => print()}>Print or save as PDF</button><Link href="/officials" className="btn no-underline">Back to the help list</Link></div>
      <article className="num overflow-x-auto bg-white p-6 text-[13px] leading-snug text-black sm:p-8 print:p-0 print:text-[11px]">
        <header className="flex items-start justify-between gap-6 border-b-4 border-black pb-3">
          <div><h1 className="text-2xl">Flood call report</h1><p className="mt-1 text-base">Situation on {dayLabel(s.day)}</p></div>
          <p className="max-w-[15rem] text-right font-semibold">Demonstration only. Households are fictional. Not an official report.</p>
        </header>
        <p className="mt-4 text-[1.15em]"><strong>{t.needs_help} households need help leaving.</strong> {answered} of {answered + t.called} called households have answered. {t.called} have not picked up. {on.length} of {v.coms.length} communities are at Warning or Danger.</p>
        <h2 className="mt-4 text-base">By state</h2>
        <table className="mt-1 w-full"><thead><tr>{["State", "Communities on alert", "Need help", "No answer yet", "Heard or helped"].map((h) => <th key={h} className={cell}>{h}</th>)}</tr></thead>
          <tbody>{byState.map((x) => <tr key={x.st}><td className={cell}>{x.st}</td><td className={cell}>{x.on} of {x.all}</td><td className={`${cell} font-bold`}>{x.help}</td><td className={cell}>{x.wait}</td><td className={cell}>{x.ok}</td></tr>)}</tbody></table>
        <h2 className="mt-4 text-base">Help first</h2>
        {v.help.length ? <table className="mt-1 w-full"><thead><tr>{["Risk", "Household", "Community", "Why", "Language", "To high ground"].map((h) => <th key={h} className={cell}>{h}</th>)}</tr></thead>
          <tbody>{v.help.slice(0, TOP).map((x) => <tr key={x.h.id}><td className={`${cell} font-bold`}>{x.score}</td><td className={cell}>{x.h.name}</td><td className={cell}>{x.c.name}</td><td className={cell}>{x.reasons.filter((r) => !r.includes("km") && !r.startsWith("River")).join(", ").toLowerCase().replace(/^./, (a) => a.toUpperCase()) || "Asked for help"}</td><td className={cell}>{LANG_NAME[x.h.language]}</td><td className={cell}>{x.h.safe_km} km {x.h.dir}</td></tr>)}</tbody></table> : <p className="mt-1">Nobody is waiting for help on this date.</p>}
        {v.help.length > TOP && <p className="mt-1">{v.help.length - TOP} more households are on the full list in FloodCall.</p>}
        <h2 className="mt-4 text-base">Communities on alert</h2>
        <p>{on.length ? on.map((x) => `${x.c.name} (${LEVEL_NAME[x.level]}, ${x.counts.needs_help} need help)`).join("; ") + "." : "None."}</p>
        <footer className="mt-4 border-t border-black pt-2 text-[0.92em]">River flow is modelled by Copernicus GloFAS, served by Open-Meteo. It is not a gauge reading, and the 2022 replay does not use the forecast available at the time. Alert levels are set by plain code from 1997 to 2021 history. High ground comes from terrain data and has not been checked on the ground.</footer>
      </article>
    </div>
  );
}

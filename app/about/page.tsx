import type { Metadata } from "next";
import Link from "next/link";
import { communities, communityById, households, pointById } from "@/lib/data";
import { LEVEL_NAME, rawLevel } from "@/lib/alerts";
export const metadata: Metadata = { title: "About" };

const Src = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} target="_blank" rel="noreferrer" className="text-river">{children}</a>;
const lokoja = pointById[communityById.lokoja.point], years = Object.entries(lokoja.annual), fitted = years.filter(([y]) => +y <= 2021);
const count = (l: number) => fitted.filter(([, v]) => rawLevel(v, lokoja.thresholds) >= l).length;

export default function About() {
  const top = Math.max(...years.map(([, v]) => v));
  return (
    <div className="page max-w-[64rem]">
      <h1 className="max-w-[24ch]">Flood warnings exist. FloodCall makes sure they reach the family by the river.</h1>
      <p className="mt-4 max-w-[62ch] text-lg text-soft">In their language, with a plan, in time. It phones each household on the phone they already have, then shows officials who still needs help leaving.</p>

      <section className="mt-12 grid gap-x-12 gap-y-6 md:grid-cols-2">
        <h2 className="md:col-span-2">Why it matters</h2>
        <p>The 2022 floods killed more than 600 people and displaced about 1.3 million, according to the federal government. <Src href="https://leadership.ng/2022-flood-603-dead-1-3m-displaced-across-nigeria-federal-govt/">Leadership</Src></p>
        <p>The 2026 Annual Flood Outlook put 14,118 communities in 266 local government areas, across 33 states and the capital territory, at high risk. <Src href="https://www.thisdaylive.com/2026/04/16/fg-unveils-2026-outlook-14000-communities-across-266-lgas-in-33-states-face-high-flood-risk/">ThisDay</Src></p>
        <p>The hard part is the last mile. Many households hear a warning, but few act on it, because they lack resources, clear options or support to leave. Clear evacuation plans are part of the fix. <Src href="https://www.preventionweb.net/drr-community-voices/early-warning-early-action-how-nigerias-flood-forecasts-can-save-lives">PreventionWeb</Src></p>
        <p>Nigeria already has a flood dashboard and a smartphone app from its hydrology agency, NIHSA, and aid group alerts in Adamawa. FloodCall adds the part for basic phones: a call with a plan for that household.</p>
      </section>

      <section className="mt-12">
        <h2>How a warning becomes a call</h2>
        <ol className="mt-4 grid max-w-[68ch] list-decimal gap-3 pl-5 marker:font-bold marker:text-river">
          <li><strong>Read the river.</strong> Daily flow from the GloFAS model at {new Set(communities.map((c) => c.point)).size} points on the Niger and Benue.</li>
          <li><strong>Set the level.</strong> Plain code compares it with that river&apos;s own history. Watch is a 1-in-2-year flow, Warning 1-in-5, Danger 1-in-20.</li>
          <li><strong>Write the plan.</strong> Claude writes for one household: who moves first, and what they need. It never writes a place, distance or deadline. Code fills those in and checks the result.</li>
          <li><strong>Ring the phone.</strong> The family hears it in Hausa, Yoruba, Igbo, Pidgin or English, then presses 1 or 2.</li>
          <li><strong>Send help.</strong> Everyone who pressed 2 goes on one list, with the highest risk first.</li>
        </ol>
        <p className="mt-5 flex flex-wrap gap-3"><Link href="/" className="btn btn-main no-underline">Watch the 2022 replay</Link><Link href="/officials" className="btn no-underline">See the help list</Link></p>
      </section>

      <section className="mt-12">
        <h2>How often would it have called Lokoja?</h2>
        <p className="mt-2 max-w-[68ch] text-soft">Highest river flow each year. From 1997 to 2021 the river reached Watch in {count(1)} of {fitted.length} years, Warning in {count(2)} and Danger in {count(3)}. Calls start only at Warning, because calling more than half of all years would teach people to ignore the phone. The year 2022 was kept out when the levels were set, so it is a fair test.</p>
        <div className="mt-5 overflow-x-auto">
          <div className="relative flex h-60 min-w-[40rem] items-end gap-1.5 pr-16" role="img" aria-label={`Yearly peak flow at Lokoja. Warning or higher in ${years.filter(([, v]) => rawLevel(v, lokoja.thresholds) >= 2).map(([y]) => y).join(", ")}.`}>
            {lokoja.thresholds.map((t, i) => <div key={i} className="absolute inset-x-0 border-t border-dashed border-text/60" style={{ bottom: `${(t / top) * 88 + 10}%` }}><span className="absolute right-0 -top-2.5 bg-ink pl-1.5 text-sm">{LEVEL_NAME[i + 1]}</span></div>)}
            {years.map(([y, v]) => { const l = rawLevel(v, lokoja.thresholds); return <div key={y} className="flex h-full flex-1 flex-col justify-end"><div className={l >= 2 ? "bg-river" : "bg-water"} style={{ height: `${(v / top) * 88}%` }} /><span className={`num h-[10%] pt-1 text-center text-xs ${l >= 2 ? "font-bold" : "text-soft"}`}>{y.slice(2)}</span></div>; })}
          </div>
        </div>
        <p className="mt-3 max-w-[68ch] text-sm text-soft">We have sources for floods at Lokoja in 2012 and 2022 (<Src href="https://cablefoundation.org/?p=969">Cable Foundation</Src>). We have not confirmed what happened in the other Warning years, so we do not call them hits or false alarms.</p>
      </section>

      <section className="mt-12">
        <h2>What this demo does not prove</h2>
        <ul className="mt-4 grid max-w-[72ch] list-disc gap-3 pl-5 marker:text-river">
          <li><strong>The replay is not a proven lead time.</strong> It uses river flows modelled by GloFAS after the event. They are not gauge readings, and not the forecast people had in 2022. It shows how alerts would have been triggered.</li>
          <li><strong>All {households.length} households are fictional,</strong> and their answers are simulated until you press a key.</li>
          <li><strong>The translations and AI voices need review</strong> by native speakers before any real use. Families who speak Ijaw, Igala, Nupe, Tiv or other languages would need their own.</li>
          <li><strong>High ground comes from terrain data.</strong> It is not an official shelter, and nobody has walked the route. In the delta, tree cover can look like high ground.</li>
          <li><strong>The delta is less certain.</strong> The model carries the whole Niger in one channel there, instead of splitting it.</li>
          <li><strong>History is short.</strong> The data service returns nothing before 1997, so the 1-in-20-year level leans on 25 years.</li>
          <li><strong>Calls need a working network.</strong> Floods can take phone masts down, so calls have to go out early.</li>
          <li><strong>Dam releases and local rain</strong> can flood a place without showing up well in this model.</li>
        </ul>
      </section>

      <section className="mt-12">
        <h2>Using AI with care</h2>
        <ul className="mt-4 grid max-w-[72ch] list-disc gap-3 pl-5 marker:text-river">
          <li>Plain code decides when to call. The AI has no say in it.</li>
          <li>Every AI plan must pass checks for the high ground, the deadline, true facts and made-up names. If it fails twice, a fixed template is used.</li>
          <li>Every alert shows how sure it is, and officials record whether the flood came.</li>
          <li>Real use needs each family&apos;s consent and a partner such as a state emergency agency.</li>
          <li>This demo cannot place real phone calls.</li>
        </ul>
      </section>

      <section className="mt-12">
        <h2>Built with</h2>
        <p className="mt-2 max-w-[72ch] text-soft">Claude (planning, code, plans and translations), YarnGPT2 and Meta MMS voices, Copernicus GloFAS and the Open-Meteo Flood API, OpenStreetMap, OpenFreeMap and OpenMapTiles, AWS Terrain Tiles, MapLibre GL, Next.js, React, Tailwind CSS, Supabase, Zod, Python, NumPy, Encode Sans and Andika.</p>
      </section>
    </div>
  );
}

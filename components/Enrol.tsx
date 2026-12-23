"use client";
import { useEffect, useRef, useState } from "react";
import { communities, communityById, planFor } from "@/lib/data";
import { LANG_NAME } from "@/lib/lang";
import { checkPlan, renderPlan } from "@/lib/plan";
import { getSession, sync, update, useSession } from "@/lib/store";
import type { Answer, Household, Lang } from "@/lib/types";
import { Phone } from "./Phone";

const Num = ({ id, label, min = 0, max, value = 0 }: { id: string; label: string; min?: number; max: number; value?: number }) => <div><label htmlFor={id} className="mb-1 block font-medium">{label}</label><input id={id} name={id} type="number" inputMode="numeric" min={min} max={max} defaultValue={value} required className="field" /></div>;

export function Enrol() {
  const s = useSession(), [id, setId] = useState<string | null>(null), [ai, setAi] = useState(false), [busy, setBusy] = useState(false), [note, setNote] = useState(""), [ring, setRing] = useState(false), [err, setErr] = useState("");
  const out = useRef<HTMLHeadingElement>(null);
  useEffect(() => { fetch("/api/health").then((r) => r.json()).then((h) => setAi(!!h.claude)).catch(() => {}); }, []);
  useEffect(() => { if (id) out.current?.focus(); }, [id]);
  const h = s.added.find((x) => x.id === id) ?? null, c = h && communityById[h.community];
  const p = h && planFor(h, "warning", s.plans), text = h && c && p && renderPlan(p.plan, h, c, "warning");

  const add = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget), n = (k: string) => Number(f.get(k)), com = communityById[String(f.get("community"))], name = String(f.get("name")).trim();
    if (!/^[\p{L}\p{M}' -]{2,30}$/u.test(name)) { setErr("Use 2 to 30 letters for the name."); document.getElementById("name")?.focus(); return; }
    setErr(""); const k = getSession().added.length + 1, spin = k * 2.4;
    const hh: Household = { id: `${com.id}-new-${Date.now().toString(36)}`, community: com.id, name, language: f.get("language") as Lang, adults: n("adults"), children: n("children"), elderly: n("elderly"), disabled: n("disabled"),
      livestock: String(f.get("livestock")) || null, boat: f.get("boat") === "on", safe_km: Number(n("safe_km").toFixed(1)), dir: com.safe.dir, lat: com.lat + Math.cos(spin) * 0.0022, lon: com.lon + Math.sin(spin) * 0.0022, enrolled: true, sim: { warning: "no_answer", danger: "no_answer" } };
    update((q) => ({ added: [...q.added, hh] })); setId(hh.id); setNote("");
    const { sim, enrolled, ...send } = hh; void sim; void enrolled; sync("/api/households", { household: send });
  };
  const write = async () => {
    if (!h) return; setBusy(true); setNote("");
    try {
      const { sim, enrolled, hero, ...send } = h; void sim; void enrolled; void hero;
      const r = await fetch("/api/plans", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ session: getSession().id, kind: "warning", household: send }) }), d = await r.json();
      if (!r.ok) setNote(d.error);
      else if (d.source === "claude") { update((q) => ({ plans: { ...q.plans, [`${h.id}:warning`]: d.plan } })); setNote("Claude wrote this plan and it passed every check."); }
      else setNote(`Claude's plan failed the checks, so the fixed template stays. ${d.problems.join(" ")}`);
    } catch { setNote("The server didn't answer. The fixed template still works."); } finally { setBusy(false); }
  };
  const done = (a: Answer | null) => { setRing(false); if (h && a) { update((q) => ({ press: { ...q.press, [`${h.id}:warning`]: { key: a, day: 0 } } })); sync("/api/calls", { household: h.id, kind: "warning", answer: a, day: s.day }); setNote(a === "needs_help" ? "Pressed 2. This household joins the help list once its community reaches Warning in the replay." : a === "heard" ? "Pressed 1. This household shows as heard once its community reaches Warning in the replay." : ""); } };

  return (
    <div className="page grid items-start gap-10 lg:grid-cols-2">
      <div>
        <h1>Enrol a household</h1>
        <p className="mt-2 max-w-[60ch] text-soft">Community leaders do this once, before the rains. This is a demo, so use made-up details, not a real family&apos;s.</p>
        <form onSubmit={add} className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><label htmlFor="name" className="mb-1 block font-medium">Family name (made up)</label><input id="name" name="name" required autoComplete="off" maxLength={30} className="field" aria-describedby={err ? "name-err" : undefined} aria-invalid={!!err} />{err && <p id="name-err" className="mt-1 text-help">{err}</p>}</div>
          <div><label htmlFor="community" className="mb-1 block font-medium">Community</label><select id="community" name="community" defaultValue="lokoja" className="field">{communities.map((x) => <option key={x.id} value={x.id}>{x.name}, {x.state}</option>)}</select></div>
          <div><label htmlFor="language" className="mb-1 block font-medium">Language for the call</label><select id="language" name="language" defaultValue="pcm" className="field">{Object.entries(LANG_NAME).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <Num id="adults" label="Adults" min={1} max={20} value={2} /><Num id="children" label="Children" max={20} value={2} /><Num id="elderly" label="Elderly" max={10} /><Num id="disabled" label="Disabled" max={10} />
          <div><label htmlFor="livestock" className="mb-1 block font-medium">Animals</label><select id="livestock" name="livestock" className="field"><option value="">None</option><option value="goats">Goats</option><option value="chickens">Chickens</option><option value="sheep">Sheep</option><option value="cattle">Cattle</option></select></div>
          <div><label htmlFor="safe_km" className="mb-1 block font-medium">Distance to high ground (km)</label><input id="safe_km" name="safe_km" type="number" inputMode="decimal" step="0.1" min="0.1" max="30" defaultValue="1.5" required className="field" /></div>
          <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="boat" className="h-5 w-5 accent-[#8be9e6]" />They have a boat</label>
          <label className="flex min-h-11 items-start gap-3 sm:col-span-2"><input type="checkbox" name="consent" required className="mt-1 h-5 w-5 shrink-0 accent-[#8be9e6]" /><span>These details are made up. In real use, this box would record that the family agreed to be called.</span></label>
          <button className="btn btn-main sm:col-span-2">Enrol household</button>
        </form>
      </div>
      <section aria-live="polite" className="rounded-lg border border-line bg-panel p-5 md:p-6">
        {!h || !p || !text || !c ? <><h2>The call plan appears here</h2><p className="mt-2 text-soft">Enrol a household to see what it would hear at Warning, in its own language and in English.</p></> : <>
          <h2 ref={out} tabIndex={-1}>{h.name} household is enrolled in {c.name}</h2>
          <h3 className="mt-5">In {LANG_NAME[h.language]}</h3><p lang={h.language} className="voice mt-1 text-[17px]">{text.spoken} {text.menu}</p>
          {h.language !== "en" && <><h3 className="mt-4">In English</h3><p className="mt-1 text-soft">{text.english} {text.englishMenu}</p></>}
          <p className="mt-4 text-sm text-soft">{p.source === "claude" ? "Written by Claude." : "Written from the fixed template."} {checkPlan(p.plan, h).length ? "Needs attention." : "Passed every code check: high ground, deadline, no made-up places."} {h.language !== "en" && "Not yet reviewed by a native speaker."}</p>
          <div className="mt-5 flex flex-wrap gap-3"><button type="button" className="btn btn-main" onClick={() => setRing(true)}>Ring this phone</button><button type="button" className="btn" disabled={!ai || busy} onClick={write}>{busy ? "Claude is writing" : "Rewrite with Claude"}</button></div>
          {!ai && <p className="mt-3 text-sm text-soft">Rewriting needs a Claude API key on the server.</p>}
          {note && <p className="mt-3">{note}</p>}
        </>}
      </section>
      {ring && h && <Phone house={h} kind="warning" plans={s.plans} onDone={done} />}
    </div>
  );
}

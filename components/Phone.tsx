"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { LANG_NAME } from "@/lib/lang";
import { audio, communityById, planFor } from "@/lib/data";
import { renderPlan } from "@/lib/plan";
import { keyTone, ringOnce, unlock } from "@/lib/sound";
import type { AlertKind, Answer, Household, Plan } from "@/lib/types";

type Step = "ringing" | "talking" | "waiting" | "done";
const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

export function Phone({ house: h, kind, plans, onDone }: { house: Household; kind: AlertKind; plans?: Record<string, Plan>; onDone: (a: Answer | null) => void }) {
  const dlg = useRef<HTMLDialogElement>(null), snd = useRef<HTMLAudioElement>(null), over = useRef(false);
  const [step, setStep] = useState<Step>("ringing"), [sec, setSec] = useState(0), [last, setLast] = useState(""), [answer, setAnswer] = useState<Answer | null>(null), [prog, setProg] = useState(0), [noSound, setNoSound] = useState(false);
  const c = communityById[h.community], { plan, source } = planFor(h, kind, plans), text = renderPlan(plan, h, c, kind);
  const clip = audio[`${h.id}:${kind}`];

  useEffect(() => { const d = dlg.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  useEffect(() => {
    if (step !== "ringing") return;
    ringOnce(); const t = setInterval(ringOnce, 1200); return () => clearInterval(t);
  }, [step]);
  useEffect(() => { if (step !== "talking" && step !== "waiting") return; const t = setInterval(() => setSec((s) => s + 1), 1000); return () => clearInterval(t); }, [step]);

  const finish = useCallback((a: Answer | null) => { if (over.current) return; over.current = true; snd.current?.pause(); onDone(a); }, [onDone]);
  const pick = () => {
    unlock();
    if (!clip) { setStep("waiting"); return; }
    setStep("talking"); snd.current?.play().catch(() => { setNoSound(true); setStep("waiting"); });
  };
  const press = useCallback((k: string) => {
    if (step !== "talking" && step !== "waiting") return;
    keyTone(k); setLast(k);
    if (k !== "1" && k !== "2") return;
    snd.current?.pause(); const a: Answer = k === "1" ? "heard" : "needs_help"; setAnswer(a); setStep("done");
    setTimeout(() => finish(a), 2300);
  }, [step, finish]);
  const hangUp = () => { if (answer) finish(answer); else finish(step === "ringing" ? null : "no_answer"); };
  useEffect(() => { const f = (e: KeyboardEvent) => { if (KEYS.includes(e.key)) press(e.key); }; addEventListener("keydown", f); return () => removeEventListener("keydown", f); }, [press]);

  const sentences = (s: string) => s.split(/(?<=[.!?])\s+/), en = sentences(`${text.english} ${text.englishMenu}`), local = sentences(`${text.spoken} ${text.menu}`);
  const at = step === "talking" && clip ? prog : 1;
  // mark the sentence being spoken, judged by how much of the text has gone by
  const now = (() => { if (step !== "talking" || !clip) return -1; const tot = local.reduce((s, x) => s + x.length + 6, 0); let a = 0; return local.findIndex((x) => (a += x.length + 6) / tot >= at); })();

  return (
    <dialog ref={dlg} onCancel={(e) => { e.preventDefault(); hangUp(); }} aria-label={`Phone call to the ${h.name} household, ${c.name}`}
      className="m-auto max-h-[100dvh] w-full max-w-[56rem] overflow-y-auto overscroll-contain bg-transparent p-3 text-text">
      {clip && <audio ref={snd} src={clip.src} preload="auto" onTimeUpdate={(e) => setProg(e.currentTarget.currentTime / (e.currentTarget.duration || 1))} onEnded={() => setStep((s) => (s === "talking" ? "waiting" : s))} />}
      <div className="grid items-center gap-5 md:grid-cols-[17.5rem_1fr] md:gap-8">
        <div className="relative mx-auto">
          {step === "ringing" && <span className="halo absolute inset-x-8 top-24 -z-10 aspect-square rounded-full border-4 border-called" aria-hidden />}
          <div className={`relative w-[15.5rem] rounded-[2.4rem_2.4rem_3.4rem_3.4rem] border-2 border-[#5c7074] bg-[#26363a] px-4 pb-5 pt-4 md:w-[17rem] ${step === "ringing" ? "ringing" : ""}`} style={{ boxShadow: "inset 0 2px 0 #82969a, inset 0 -10px 18px #142124, 0 22px 44px rgb(0 0 0 / .5)" }}>
            <span className="mx-auto mb-3 block h-1.5 w-14 rounded-full bg-[#0c1719]" aria-hidden />
            <div className="flex h-32 flex-col justify-between rounded-md border-[6px] border-[#0f1c1f] bg-[#c3d8a4] px-3 py-2 text-[#15240f] md:h-36" aria-live="polite">
              {step === "ringing" && <><p className="text-sm font-semibold">Incoming call</p><p className="text-2xl font-bold leading-tight" style={{ fontStretch: "85%" }}>FloodCall</p><p className="text-sm">{c.name}</p></>}
              {(step === "talking" || step === "waiting") && <><p className="num flex justify-between text-sm font-semibold"><span>FloodCall</span><span>{Math.floor(sec / 60)}:{String(sec % 60).padStart(2, "0")}</span></p><p className="text-[15px] font-bold leading-snug">1 Heard it<br />2 Need help leaving</p><p className="num h-5 text-sm">{last && `Pressed ${last}`}</p></>}
              {step === "done" && <><p className="text-sm font-semibold">Answer sent</p><p className="text-lg font-bold leading-tight">{answer === "heard" ? "You heard the warning" : "Help request sent to officials"}</p><p className="text-sm">Pressed {last}</p></>}
            </div>
            <div className="mt-3 flex justify-between gap-3">
              <button type="button" autoFocus onClick={pick} disabled={step !== "ringing"} aria-label="Answer the call" className="grid h-12 flex-1 place-items-center rounded-l-3xl rounded-r-lg bg-[#2fae68] text-[#04190d] active:translate-y-px">
                <Handset />
              </button>
              <button type="button" onClick={hangUp} aria-label={step === "ringing" ? "Decline the call" : "Hang up"} className="grid h-12 flex-1 place-items-center rounded-l-lg rounded-r-3xl bg-[#d8483b] text-[#210503] active:translate-y-px">
                <span className="rotate-[135deg]"><Handset /></span>
              </button>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {KEYS.map((k) => {
                const hot = (k === "1" || k === "2") && (step === "talking" || step === "waiting");
                return <button key={k} type="button" onClick={() => press(k)} aria-label={k === "1" ? "1, heard it" : k === "2" ? "2, need help leaving" : k} className={`h-11 rounded-xl text-xl font-bold active:translate-y-px md:h-12 ${hot ? (k === "1" ? "bg-heard text-ink" : "bg-help text-ink") : "bg-[#3b4f54] text-text"}`} style={{ boxShadow: "inset 0 1px 0 rgb(255 255 255 / .22), inset 0 -2px 0 rgb(0 0 0 / .3)" }}>{k}</button>;
              })}
            </div>
          </div>
        </div>

        <section className="rounded-lg border border-line bg-panel p-4 md:p-6">
          <h2>{h.name} household, {c.name}</h2>
          <p className="mt-1 text-soft">{[`${h.adults} adult${h.adults > 1 ? "s" : ""}`, h.children && `${h.children} child${h.children > 1 ? "ren" : ""}`, h.elderly && `${h.elderly} elderly`, h.disabled && `${h.disabled} disabled`, h.livestock, h.boat ? "has a boat" : "no boat", `${h.safe_km} km to high ground`].filter(Boolean).join(", ")}</p>
          {step === "ringing" ? (
            <p className="mt-5 text-lg">The river at {c.name} has reached {kind === "danger" ? "Danger" : "Warning"}. Press the green key to answer in {LANG_NAME[h.language]}.</p>
          ) : (
            <>
              <h3 className="mt-5">{h.language === "en" ? "What the family hears" : `In ${LANG_NAME[h.language]}`}</h3>
              <p lang={h.language} className="voice mt-1 text-[17px]">{local.map((s, i) => <span key={i} className={i === now ? "bg-river text-ink" : ""}>{s} </span>)}</p>
              {h.language !== "en" && <><h3 className="mt-4">In English</h3><p className="mt-1 text-[15px] text-soft">{en.join(" ")}</p></>}
              <p className="mt-4 border-t border-line pt-3 text-sm text-soft">
                {source === "claude" ? "Plan written by Claude and passed by code checks. " : "Plan from the fixed template. "}
                {h.language !== "en" && "Not yet reviewed by a native speaker. "}
                {clip ? `AI voice: ${clip.voice}. ` : "No voice recorded for this household, so the plan is shown as text. "}
                {noSound && "Your browser blocked the sound. "}Fictional household.
              </p>
            </>
          )}
        </section>
      </div>
    </dialog>
  );
}
const Handset = () => <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.2.4 2.4.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 013 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.6.1.3 0 .7-.2 1z" /></svg>;

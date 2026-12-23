/* MMS was clearest in our listening test. It has no Igbo voice, so Igbo uses YarnGPT2.
   Writes the exact spoken text of each AI-written plan to data/voice_jobs.json for jobs/make_audio.py */
import fs from "node:fs";
import { checkPlan, renderPlan } from "../lib/plan";
import type { AlertKind, Community, Household, Plan } from "../lib/types";
const read = <T,>(f: string): T => JSON.parse(fs.readFileSync(`data/${f}.json`, "utf8"));
const H = read<Household[]>("households"), C = read<Community[]>("communities"), P = read<Record<string, Plan>>("hero_plans");
const VOICE = { ha: ["mms", "hau"], yo: ["mms", "yor"], pcm: ["mms", "pcm"], ig: ["igbo", "igbo_female2"], en: ["mms", "eng"] } as const;
const jobs = Object.entries(P).map(([key, plan]) => {
  const [id, kind] = key.split(":"), h = H.find((x) => x.id === id)!, c = C.find((x) => x.id === h.community)!;
  const bad = checkPlan(plan, h); if (bad.length) throw new Error(`${key}: ${bad.join(" ")}`);
  const r = renderPlan(plan, h, c, kind as AlertKind);
  return { key, text: `${r.spoken} ${r.menu}`, lang: VOICE[h.language][0], voice: VOICE[h.language][1], out: `${id}-${kind}` };
});
fs.writeFileSync("data/voice_jobs.json", JSON.stringify(jobs, null, 1)); console.log(jobs.length, "voice jobs");

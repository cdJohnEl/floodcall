import { describe, expect, test, vi } from "vitest";
import fs from "node:fs";
import { audio, communityById, heroPlans, households } from "@/lib/data";
import { checkPlan, renderPlan, templatePlan } from "@/lib/plan";
import { writePlan } from "@/lib/claude";
import type { Household } from "@/lib/types";
const H = (id: string) => households.find((h) => h.id === id)!;
const musa = H("lokoja-2"), good = heroPlans["lokoja-2:danger"];

describe("recorded calls", () => {
  test("every AI plan has a clip on disk, 30 to 50 seconds with the menu", () => { for (const k of Object.keys(heroPlans)) { expect(fs.existsSync(`public${audio[k].src}`)).toBe(true); expect(audio[k].seconds).toBeGreaterThan(30); expect(audio[k].seconds).toBeLessThan(50); } });
});
describe("code checks", () => {
  test("every stored AI plan passes", () => { for (const [k, p] of Object.entries(heroPlans)) expect([k, checkPlan(p, H(k.split(":")[0]))]).toEqual([k, []]); });
  test("every template plan passes, in every language, and leaves no token behind", () => {
    for (const h of households) for (const language of ["ha", "yo", "ig", "pcm", "en"] as const) for (const k of ["warning", "danger"] as const) {
      const x = { ...h, language }, p = templatePlan(x, k), r = renderPlan(p, x, communityById[h.community], k);
      expect(checkPlan(p, x)).toEqual([]); expect(r.spoken + r.english).not.toMatch(/[{}]|undefined/); expect(r.spoken).toContain(communityById[h.community].name);
    }
  });
  test("catches a made-up place", () => expect(checkPlan({ ...good, closing: "Go to the hall at Unity School." }, musa).join()).toMatch(/made-up name: Unity/));
  test("catches a missing deadline, a number and an unknown token", () => { const e = checkPlan({ ...good, safe_point_line: "Reach {{SAFE_POINT}} by 5. {{SHELTER}}" }, musa).join(); expect(e).toMatch(/Missing \{\{DEADLINE/); expect(e).toMatch(/number/); expect(e).toMatch(/Unknown token/); });
  test("catches facts that are not true and a boat they do not have", () => { const e = checkPlan({ ...good, facts_used: [...good.facts_used, "boat"], english_gloss: `${good.english_gloss} Use your boat.` }, musa).join(); expect(e).toMatch(/Not true/); expect(e).toMatch(/boat this household/); });
  test("catches a promise of rescue", () => expect(checkPlan({ ...good, english_gloss: `${good.english_gloss} A rescue team is coming.` }, musa).join()).toMatch(/Promises help/));
});
describe("Claude writer", () => {
  const fake = (...out: string[]) => { const create = vi.fn(); out.forEach((t) => create.mockResolvedValueOnce({ content: [{ type: "text", text: t }] })); return { client: { messages: { create } } as never, create }; };
  test("keeps a good plan", async () => { const f = fake(JSON.stringify(good)); expect((await writePlan(musa, "danger", f.client)).source).toBe("claude"); expect(f.create).toHaveBeenCalledTimes(1); });
  test("retries once with the problems, then accepts", async () => { const f = fake("not json", JSON.stringify(good)); expect((await writePlan(musa, "danger", f.client)).source).toBe("claude"); expect(f.create.mock.calls[1][0].messages[0].content).toMatch(/failed these checks/); });
  test("falls back to the template after two bad plans", async () => { const bad = JSON.stringify({ ...good, closing: "Meet at Unity School." }), r = await writePlan(musa as Household, "danger", fake(bad, bad).client); expect(r.source).toBe("template"); expect(checkPlan(r.plan, musa)).toEqual([]); });
});

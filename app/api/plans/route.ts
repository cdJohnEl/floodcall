import { z } from "zod";
import { allow, body, database, fail, ipOf } from "@/lib/server";
import { householdInput, session } from "@/lib/input";
import { writePlan } from "@/lib/claude";
import type { Household } from "@/lib/types";

export const maxDuration = 60;
const input = z.object({ session, kind: z.enum(["warning", "danger"]), household: householdInput });
export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return fail(503, "No Claude API key is set on this server, so the fixed template is used.");
  const p = input.safeParse(await body(req)); if (!p.success) return fail(400, "Check the household details.");
  if (!allow(`plan:${ipOf(req)}`, 5, 36e5) || !allow("plan:all", 60, 864e5)) return fail(429, "Plan limit reached. The fixed template still works.");
  try {
    const { household, kind } = p.data, r = await writePlan({ ...household, sim: { warning: "no_answer", danger: "no_answer" } } as Household, kind);
    await database()?.from("plans").upsert({ session_id: p.data.session, household_id: household.id, kind, language: household.language, plan: r.plan, source: r.source, problems: r.problems });
    return Response.json(r);
  } catch (e) { console.error("plan failed", e instanceof Error ? e.message : e); return fail(502, "Claude could not write the plan. The fixed template still works."); }
}

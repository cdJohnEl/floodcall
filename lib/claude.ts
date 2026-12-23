import Anthropic from "@anthropic-ai/sdk";
import { PLAN_SCHEMA, checkPlan, planPrompt, templatePlan } from "./plan";
import type { AlertKind, Household, Plan } from "./types";

export const MODEL = process.env.CLAUDE_MODEL || "claude-sonnet-5-6";
/** Ask Claude for a plan, check it, retry once with the problems listed, then fall back to the fixed template. */
export async function writePlan(h: Household, kind: AlertKind, client = new Anthropic({ timeout: 25_000, maxRetries: 1 })): Promise<{ plan: Plan; source: "claude" | "template"; problems: string[] }> {
  const { system, user } = planPrompt(h, kind); let problems: string[] = [];
  for (let i = 0; i < 2; i++) {
    const res = await client.messages.create({
      model: MODEL, max_tokens: 4000, system,
      messages: [{ role: "user", content: problems.length ? `${user}\n\nYour last plan failed these checks. Fix them all:\n- ${problems.join("\n- ")}` : user }],
      output_config: { format: { type: "json_schema", schema: PLAN_SCHEMA } },
    });
    try {
      const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join(""), plan = JSON.parse(text) as Plan;
      problems = checkPlan(plan, h); if (!problems.length) return { plan, source: "claude", problems };
    } catch { problems = ["The answer was not complete JSON."]; }
  }
  return { plan: templatePlan(h, kind), source: "template", problems };
}

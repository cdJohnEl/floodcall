/* Optional: ask Claude for a plan for every household (or the first N) and save the ones that pass.
   npm run plans -- 10        costs API credit, so start small. */
import fs from "node:fs";
import { writePlan } from "../lib/claude";
import type { Household, Plan } from "../lib/types";
if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");
if (!process.env.ANTHROPIC_API_KEY) { console.error("Set ANTHROPIC_API_KEY in .env.local first."); process.exit(1); }
const F = "data/hero_plans.json", H = JSON.parse(fs.readFileSync("data/households.json", "utf8")) as Household[], P = JSON.parse(fs.readFileSync(F, "utf8")) as Record<string, Plan>;
const todo = H.flatMap((h) => (["warning", "danger"] as const).map((k) => ({ h, k }))).filter(({ h, k }) => !P[`${h.id}:${k}`]).slice(0, Number(process.argv[2] ?? 10));
(async () => { for (const { h, k } of todo) { const r = await writePlan(h, k); if (r.source === "claude") { P[`${h.id}:${k}`] = r.plan; fs.writeFileSync(F, JSON.stringify(P, null, 1)); } console.log(h.id, k, r.source, r.problems.join(" ")); } })();

import communitiesJson from "@/data/communities.json";
import householdsJson from "@/data/households.json";
import riverJson from "@/data/river.json";
import heroJson from "@/data/hero_plans.json";
import audioJson from "@/data/audio.json";
import type { AlertKind, Community, Household, Plan, RiverPoint } from "./types";
import { callDays, levelSeries } from "./alerts";
import { templatePlan } from "./plan";

export const communities = communitiesJson as Community[];
export const households = householdsJson as unknown as Household[];
export const points = riverJson.points as unknown as RiverPoint[];
export const heroPlans = heroJson as unknown as Record<string, Plan>;
export const audio = audioJson as Record<string, { src: string; seconds: number; voice: string }>;
export const DAYS = points[0].replay.length;

export const pointById = Object.fromEntries(points.map((p) => [p.id, p]));
export const communityById = Object.fromEntries(communities.map((c) => [c.id, c]));
export const seriesByPoint = Object.fromEntries(points.map((p) => [p.id, levelSeries(p.replay, p.thresholds)]));
export const callsByPoint = Object.fromEntries(points.map((p) => [p.id, callDays(seriesByPoint[p.id])]));

export type PlanSource = "claude" | "template";
export function planFor(h: Household, kind: AlertKind, extra?: Record<string, Plan>): { plan: Plan; source: PlanSource } {
  const p = extra?.[`${h.id}:${kind}`] ?? heroPlans[`${h.id}:${kind}`];
  return p ? { plan: p, source: "claude" } : { plan: templatePlan(h, kind), source: "template" };
}

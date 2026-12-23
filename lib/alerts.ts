import type { AlertKind, Answer, Community, Household, Level, RiverPoint, Status } from "./types";

export const LEVEL_NAME = ["Normal", "Watch", "Warning", "Danger"] as const;
export const REPLAY_START = "2022-08-01";
export const CALM_DAYS = 3;

export const rawLevel = (flow: number, t: number[]): Level => (flow >= t[2] ? 3 : flow >= t[1] ? 2 : flow >= t[0] ? 1 : 0);

/** Levels rise at once. They step down only after 3 days in a row below the line, so alerts do not flicker. */
export function levelSeries(flows: number[], t: number[]): Level[] {
  let cur: Level = 0, below = 0, peak: Level = 0;
  return flows.map((f) => {
    const raw = rawLevel(f, t);
    if (raw >= cur) { cur = raw; below = 0; peak = 0; }
    else {
      below++; peak = Math.max(peak, raw) as Level;
      if (below >= CALM_DAYS) { cur = peak; below = 0; peak = 0; }
    }
    return cur;
  });
}

/** Share of the 1,000 refitted thresholds that this flow is above. This is threshold certainty, not forecast certainty. */
export function thresholdCertainty(flow: number, level: Level, pct: number[][]): number | null {
  if (level === 0) return null;
  const p = pct[level - 1];
  if (flow < p[0]) return 0;
  if (flow >= p[p.length - 1]) return 1;
  const i = p.findIndex((v) => v > flow), a = p[i - 1], b = p[i];
  return ((i - 1 + (flow - a) / Math.max(1, b - a)) * 2) / 100;
}

/** Live rule: a level fires when at least half of the forecast members reach it, or today's flow already has. */
export function liveLevel(members: number[][], t: number[]): { level: Level; share: number; count: number; total: number; peakDay: number } {
  const total = members.length, peaks = members.map((m) => Math.max(...m));
  const hit = (v: number) => peaks.filter((p) => p >= v).length;
  let level: Level = 0;
  if (total) for (const l of [1, 2, 3] as Level[]) {
    const now = members.reduce((s, m) => s + m[0], 0) / total;
    if (hit(t[l - 1]) / total >= 0.5 || now >= t[l - 1]) level = l;
  }
  const count = level ? hit(t[level - 1]) : total - hit(t[0]);
  const days = members[0]?.length ?? 0;
  const mean = Array.from({ length: days }, (_, d) => members.reduce((s, m) => s + m[d], 0) / total);
  return { level, count, total, share: total ? count / total : 0, peakDay: mean.indexOf(Math.max(...mean)) };
}

/** First day of each call round. Watch never triggers calls. */
export function callDays(levels: Level[]): { warning: number | null; danger: number | null } {
  const w = levels.findIndex((l) => l >= 2), d = levels.findIndex((l) => l === 3);
  return { warning: w < 0 ? null : w, danger: d < 0 ? null : d };
}

export type Press = { key: Answer; day: number };
export function statusOn(day: number, days: ReturnType<typeof callDays>, h: Household, press: Record<string, Press | undefined>, helped?: number): { status: Status; kind: AlertKind | null; since: number | null; real: boolean } {
  const kind: AlertKind | null = days.danger !== null && day >= days.danger ? "danger" : days.warning !== null && day >= days.warning ? "warning" : null;
  if (!kind) return { status: "not_called", kind, since: null, real: false };
  const start = days[kind]!, p = press[`${h.id}:${kind}`];
  const as = (a: Answer): Status => (a === "no_answer" ? "called" : a);
  const prev = kind === "danger" && days.warning !== null && days.warning < start ? press[`${h.id}:warning`]?.key ?? h.sim.warning : null;
  const earlier = kind === "danger" ? press[`${h.id}:warning`] : undefined; // a real answer at Warning still stands at Danger
  let status: Status, real = false;
  if (p && day >= p.day) { status = as(p.key); real = true; }
  else if (earlier && earlier.key !== "no_answer" && day > start) { status = as(earlier.key); real = true; }
  else if (day === start) status = prev === "needs_help" ? "needs_help" : "called"; // the call goes out today, answers arrive tomorrow
  else status = as(h.sim[kind]);
  if (status === "needs_help" && helped !== undefined && day >= helped) status = "helped";
  return { status, kind, since: start, real };
}

/** Order for the help list. Every point has a reason officials can read. */
export function risk(h: Household, level: Level): { score: number; reasons: string[] } {
  let score = 0; const reasons: string[] = [];
  const add = (n: number, why: string) => { score += n; reasons.push(why); };
  if (h.disabled) add(3 * h.disabled, h.disabled > 1 ? `${h.disabled} disabled members` : "Disabled member");
  if (h.elderly) add(2 * h.elderly, h.elderly > 1 ? `${h.elderly} elderly` : "1 elderly");
  if (h.children) add(Math.min(4, h.children), h.children > 1 ? `${h.children} children` : "1 child");
  if (!h.boat) add(3, "No boat");
  if (h.safe_km > 5) add(4, `${h.safe_km} km to safety`); else if (h.safe_km > 2) add(2, `${h.safe_km} km to safety`);
  if (level === 3) add(3, "River at Danger");
  return { score, reasons };
}

export const dayLabel = (day: number, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) =>
  new Date(Date.parse(REPLAY_START) + day * 864e5).toLocaleDateString("en-GB", { timeZone: "UTC", ...opts });

export const pointOf = (c: Community, pts: RiverPoint[]) => pts.find((p) => p.id === c.point)!;

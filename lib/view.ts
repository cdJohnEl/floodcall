"use client";
import { useMemo } from "react";
import { callsByPoint, communities, communityById, households, pointById, seriesByPoint } from "./data";
import { risk, statusOn } from "./alerts";
import type { Session } from "./store";
import type { Community, Household, Level, Status } from "./types";

export interface HouseView { h: Household; c: Community; status: Status; real: boolean; kind: "warning" | "danger" | null; since: number | null; score: number; reasons: string[] }
export interface ComView { c: Community; level: Level; flow: number; counts: Record<Status, number>; houses: HouseView[] }
export const EMPTY = (): Record<Status, number> => ({ not_called: 0, called: 0, heard: 0, needs_help: 0, helped: 0 });

/** The whole picture on one day: every community, every household, and the help list in order. */
export function buildView(s: Session, day: number) {
  const by = new Map<string, HouseView[]>();
  for (const h of [...households, ...s.added]) {
    const c = communityById[h.community]; if (!c) continue;
    const st = statusOn(day, callsByPoint[c.point], h, s.press, s.helped[h.id]);
    const v: HouseView = { h, c, ...st, ...risk(h, seriesByPoint[c.point][day]) };
    by.set(c.id, [...(by.get(c.id) ?? []), v]);
  }
  const total = EMPTY();
  const coms: ComView[] = communities.map((c) => {
    const houses = by.get(c.id) ?? [], counts = EMPTY();
    houses.forEach((x) => { counts[x.status]++; total[x.status]++; });
    return { c, level: seriesByPoint[c.point][day], flow: pointById[c.point].replay[day], counts, houses };
  });
  const help = coms.flatMap((x) => x.houses).filter((x) => x.status === "needs_help").sort((a, b) => b.score - a.score || b.h.safe_km - a.h.safe_km);
  return { coms, total, help };
}
export const useView = (s: Session, day: number) => useMemo(() => buildView(s, day), [s, day]);
export type View = ReturnType<typeof buildView>;

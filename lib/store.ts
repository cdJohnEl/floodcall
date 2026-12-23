"use client";
import { useSyncExternalStore } from "react";
import type { Household, Plan } from "./types";
import type { Press } from "./alerts";

/* One visitor's demo session. Kept in this browser, and copied to the database when one is connected. */
export interface Session {
  id: string; day: number; press: Record<string, Press>; helped: Record<string, number>; added: Household[];
  plans: Record<string, Plan>; outcomes: Record<string, "flooded" | "no_flood">; approved: Record<string, boolean>;
}
const KEY = "floodcall-session-v1", START_DAY = 14;
const blank = (id = ""): Session => ({ id, day: START_DAY, press: {}, helped: {}, added: [], plans: {}, outcomes: {}, approved: {} });
const server = blank();
let state: Session | null = null;
const subs = new Set<() => void>();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep it in memory */ } };
const uuid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (+c ^ (Math.random() * 16 >> (+c / 4))).toString(16)));

function read(): Session {
  if (!state) {
    try { state = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) ?? "null") }; } catch { /* start fresh */ }
    if (!state) state = blank();
    if (!state.id) { state = { ...state, id: uuid() }; save(); }
  }
  return state;
}
export const getSession = read;
export function update(f: (s: Session) => Partial<Session>) {
  const s = read(); state = { ...s, ...f(s) }; save(); subs.forEach((x) => x());
}
export const resetSession = () => { state = blank(uuid()); save(); subs.forEach((x) => x()); };
export function useSession(): Session {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, read, () => server);
}
/** Copy to the database if there is one. The demo never waits for this. */
export function sync(path: string, body: object) {
  fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ session: read().id, ...body }) }).catch(() => {});
}

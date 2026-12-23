import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Database is optional. Without these two variables the app keeps everything in the visitor's browser. */
let db: SupabaseClient | null | undefined;
export function database() {
  if (db === undefined) { const u = process.env.SUPABASE_URL, k = process.env.SUPABASE_SERVICE_ROLE_KEY; db = u && k ? createClient(u, k, { auth: { persistSession: false } }) : null; }
  return db;
}
const hits = new Map<string, number[]>();
/** Sliding-window limit, held in memory per server instance. */
export function allow(key: string, max: number, windowMs: number) {
  const now = Date.now(), list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.size > 5000) hits.clear();
  if (list.length >= max) { hits.set(key, list); return false; }
  hits.set(key, [...list, now]); return true;
}
export const ipOf = (r: Request) => r.headers.get("x-real-ip") ?? r.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
export const fail = (status: number, error: string) => Response.json({ error }, { status });
/** Read a small JSON body. Returns null when it is missing, too big or not JSON. */
export async function body(r: Request): Promise<unknown> {
  try { const t = await r.text(); return t.length > 8000 ? null : JSON.parse(t); } catch { return null; }
}

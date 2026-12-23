import { z } from "zod";
import { allow, body, database, fail, ipOf } from "@/lib/server";
import { session } from "@/lib/input";
import { communityById } from "@/lib/data";
const input = z.object({ session, community: z.string().refine((x) => Object.hasOwn(communityById, x)), outcome: z.enum(["flooded", "no_flood", "unknown"]) });
export async function POST(req: Request) {
  const p = input.safeParse(await body(req)); if (!p.success) return fail(400, "Bad outcome.");
  if (!allow(`write:${ipOf(req)}`, 120, 6e4)) return fail(429, "Too many requests.");
  const db = database(); if (!db) return Response.json({ saved: false });
  const { error } = await db.from("alert_outcomes").upsert({ session_id: p.data.session, community_id: p.data.community, outcome: p.data.outcome });
  if (error) { console.error("outcomes", error.message); return fail(502, "Not saved."); }
  return Response.json({ saved: true });
}

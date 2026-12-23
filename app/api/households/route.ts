import { z } from "zod";
import { allow, body, database, fail, ipOf } from "@/lib/server";
import { householdInput, session } from "@/lib/input";
const input = z.object({ session, household: householdInput });
export async function POST(req: Request) {
  const p = input.safeParse(await body(req)); if (!p.success) return fail(400, "Check the household details.");
  if (!allow(`write:${ipOf(req)}`, 120, 6e4)) return fail(429, "Too many requests.");
  const db = database(); if (!db) return Response.json({ saved: false });
  const { community, ...h } = p.data.household;
  const { error } = await db.from("households").insert({ ...h, community_id: community, session_id: p.data.session, is_fictional: true });
  if (error) { console.error("households", error.message); return fail(502, "Not saved."); }
  return Response.json({ saved: true });
}

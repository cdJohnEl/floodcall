import { z } from "zod";
import { allow, body, database, fail, ipOf } from "@/lib/server";
import { session } from "@/lib/input";
const input = z.object({ session, household: z.string().regex(/^[a-z0-9-]{3,60}$/), kind: z.enum(["warning", "danger"]), answer: z.enum(["heard", "needs_help", "no_answer", "helped"]), day: z.number().int().min(0).max(91) });
export async function POST(req: Request) {
  const p = input.safeParse(await body(req)); if (!p.success) return fail(400, "Bad call result.");
  if (!allow(`write:${ipOf(req)}`, 120, 6e4)) return fail(429, "Too many requests.");
  const db = database(); if (!db) return Response.json({ saved: false });
  const { session: session_id, household: household_id, ...rest } = p.data;
  const { error } = await db.from("calls").insert({ session_id, household_id, ...rest });
  if (error) { console.error("calls", error.message); return fail(502, "Not saved."); }
  return Response.json({ saved: true });
}

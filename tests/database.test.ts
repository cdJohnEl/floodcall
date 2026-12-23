import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { expect, test } from "vitest";
import { seedRows } from "@/scripts/seed-rows";
test("schema runs twice, takes the seed and locks out browsers", async () => {
  const db = new PGlite(), sql = fs.readFileSync("supabase/schema.sql", "utf8");
  await db.exec(sql); await db.exec(sql);
  for (const [table, rows] of seedRows()) for (const r of rows) { const k = Object.keys(r); await db.query(`insert into ${table} (${k.join()}) values (${k.map((_, i) => `$${i + 1}`).join()})`, k.map((x) => (r[x] && typeof r[x] === "object" ? JSON.stringify(r[x]) : r[x]))); }
  const n = async (t: string) => (await db.query<{ n: number }>(`select count(*)::int n from ${t}`)).rows[0].n;
  expect(await n("communities")).toBe(32); expect(await n("households")).toBe(192); expect(await n("alerts")).toBeGreaterThan(32);
  const s = "11111111-1111-4111-8111-111111111111";
  await db.query("insert into calls (session_id,household_id,kind,answer,day) values ($1,'loko-1','warning','needs_help',28)", [s]);
  await expect(db.query("insert into calls (session_id,household_id,kind,answer,day) values ($1,'loko-1','warning','maybe',28)", [s])).rejects.toThrow();
  await db.exec("create role anon; grant select on all tables in schema public to anon; set role anon"); expect(await n("households")).toBe(0);
}, 60000);

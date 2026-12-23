/* Copies river points, communities, fictional households and replay alerts into Supabase. Safe to run again. */
import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { seedRows } from "./seed-rows";
if (fs.existsSync(".env.local")) process.loadEnvFile(".env.local");
const { SUPABASE_URL: u, SUPABASE_SERVICE_ROLE_KEY: k } = process.env;
if (!u || !k) { console.error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first."); process.exit(1); }
const db = createClient(u, k, { auth: { persistSession: false } });
(async () => { for (const [table, rows] of seedRows()) { const { error } = await db.from(table).upsert(rows); if (error) { console.error(table, error.message); process.exit(1); } console.log(table, rows.length); } })();

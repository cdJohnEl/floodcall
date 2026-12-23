import { database } from "@/lib/server";
export const dynamic = "force-dynamic";
export const GET = () => Response.json({ ok: true, claude: !!process.env.ANTHROPIC_API_KEY, database: !!database() });

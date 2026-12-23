import snapshot from "@/data/live_snapshot.json";
import { fetchLive, type Live } from "@/lib/live";
export const dynamic = "force-dynamic"; export const maxDuration = 30;
const FRESH = 6 * 36e5; let memo: Live | null = null, pending: Promise<Live> | null = null, blockedUntil = 0;
/** One shared fetch every 6 hours. If the river service is down, serve the last good copy and say so. */
export async function GET() {
  const headers = { "cache-control": "public, s-maxage=3600, stale-while-revalidate=21600" };
  if (memo && Date.now() - Date.parse(memo.fetched) < FRESH) return Response.json(memo, { headers });
  if (Date.now() > blockedUntil) try { pending ??= fetchLive().finally(() => { pending = null; }); memo = await pending; return Response.json(memo, { headers }); }
  catch (e) { blockedUntil = Date.now() + 5 * 6e4; console.error("live river", e instanceof Error ? e.message : e); }
  return Response.json({ ...(memo ?? (snapshot as Live)), saved: true }, { headers: { "cache-control": "public, s-maxage=300" } });
}

import { database } from "@/lib/database";
import { desk, round, sweep } from "@/lib/wish-desk";
import { firstThisHour } from "@/lib/wishes";

export const maxDuration = 120;
/** Vercel calls this once a day, so that old addresses and Fix-it cards are deleted even when nobody visits. Anyone may call it: it does its work once an hour at most, and says nothing about what it did. */
export async function GET() {
  const done = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  try {
    const base = await database();
    if (!base) return done(503);
    if (await firstThisHour(base)) { const d = await desk(); await (d ? round(d) : sweep(base)); }
    return done(204);
  } catch (e) { console.error("The daily round:", e instanceof Error ? e.message : ""); return done(503); }
}

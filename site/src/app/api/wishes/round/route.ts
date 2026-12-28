import { desk, round } from "@/lib/wish-desk";
import { firstThisHour } from "@/lib/wishes";

export const maxDuration = 120;
/** Vercel calls this once a day, so that old addresses are deleted even when nobody visits. Anyone may call it: it does its work once an hour at most, and says nothing about what it did. */
export async function GET() {
  const done = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  try {
    const d = await desk();
    if (!d) return done(503);
    if (await firstThisHour(d)) await round(d);
    return done(204);
  } catch (e) { console.error("The daily round:", e instanceof Error ? e.message : ""); return done(503); }
}

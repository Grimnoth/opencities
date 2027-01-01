import { totalFrom } from "@/lib/explorers";

// How many people have explored OpenCities, for the home page. PostHog adds it up at a saved endpoint, which is all the key can read.
// It needs POSTHOG_READ_KEY. Without it, as in forks and local copies, the home page leaves the line out.
// It is asked when somebody visits and not while the site is built, because a build on GitHub has no key and would leave the number out for an hour.
export const dynamic = "force-dynamic";
const HOUR = 3600, TOTAL = "https://us.posthog.com/api/projects/844238/endpoints/explorers_total/run?version=1";
/** Vercel keeps a good answer for an hour, and gives the old one for up to a day while it asks again or when PostHog is down. */
const KEEP = { "Cache-Control": `public, max-age=0, s-maxage=${HOUR}, stale-while-revalidate=${24 * HOUR}, stale-if-error=${24 * HOUR}` };

export async function GET() {
  const key = process.env.POSTHOG_READ_KEY;
  if (!key) return Response.json({ total: null }, { headers: { "Cache-Control": "no-store" } });
  try {
    const r = await fetch(TOTAL, { headers: { Authorization: `Bearer ${key}` }, next: { revalidate: HOUR }, signal: AbortSignal.timeout(20_000) });
    const total = r.ok ? totalFrom(await r.json()) : null;
    if (total === null) throw new Error(`PostHog answered ${r.status} without a total`);
    return Response.json({ total }, { headers: KEEP });
  } catch (e) {
    console.warn("The number of explorers is missing:", e);
    return Response.json({ total: null }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}

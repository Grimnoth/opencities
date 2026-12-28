import { after } from "next/server";
import { LANGUAGES } from "@/lib/language";
import { cities, desk, round } from "@/lib/wish-desk";
import { addressOf, ask, firstThisHour, wanted, WEEKLY } from "@/lib/wishes";

const no = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export const maxDuration = 120;
/** The most wanted cities: a number for each, and nothing about anyone. Everybody shares an answer for 5 minutes. Once an hour, the first answer also starts a look for cities that went live. */
export async function GET(request: Request) {
  if (new URL(request.url).search) return no(400);
  const d = await desk().catch(() => null);
  if (!d) return no(503);
  after(async () => { try { if (await firstThisHour(d)) await round(d); } catch (e) { console.error("The hourly round:", e instanceof Error ? e.message : ""); } });
  try {
    const known = await cities();
    return Response.json({ wanted: (await wanted(d, 20)).flatMap(({ city, people }) => { const c = known.get(city); return c ? [{ city, people, name: c.name }] : []; }).slice(0, 10) }, { headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=3600" } });
  } catch (e) { console.error("The most wanted cities:", e instanceof Error ? e.message : ""); return no(503); }
}

/** Someone wants an email when a city is here. */
export async function POST(request: Request) {
  const d = await desk().catch(() => null);
  if (!d) return no(503);
  // Only our own pages may ask, so another site can't do it in a visitor's name.
  if (request.headers.get("Sec-Fetch-Site") !== "same-origin" || Number(request.headers.get("Content-Length") ?? 0) > 1000) return no(403);
  const body = (await request.json().catch(() => null)) as { email?: unknown; city?: unknown; language?: unknown } | null, email = addressOf(body?.email), city = String(body?.city), language = String(body?.language);
  if (!email || !Object.hasOwn(LANGUAGES, language) || (city === WEEKLY ? process.env.NEXT_PUBLIC_WEEKLY !== "1" : !(await cities()).has(city))) return no(400);
  try { return no((await ask(d, { email, city, language, from: request.headers.get("x-real-ip") ?? "" })) === "often" ? 429 : 202); } catch (e) { console.error("A city request:", e instanceof Error ? e.message : ""); return no(503); }
}

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getCache } from "@vercel/functions";
import type { Listed } from "@/lib/brand";
import { type Forecast, type Hours, hoursOf, reportAt } from "@/lib/weather";

// The weather over a place now, for people who choose "Live". It comes from MET Norway, free and without a key, under CC BY 4.0.
// Their rules (https://api.met.no/doc/TermsOfService): say who asks, at most 4 decimals, never again before `Expires`, and visitors' browsers don't ask them directly.
const FROM = "https://api.met.no/weatherapi/locationforecast/2.0/compact", WHO = "opencities.dev https://github.com/william-wei-zhu/opencities";
/** Kept for half a day, so the map still has a forecast when their server is down. */
type Kept = { hours: Hours; until: number; changed: string | null };
const no = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request) {
  const url = new URL(request.url), place = url.searchParams.get("place") ?? "";
  // One address per place, so extra words can't get around the kept copy.
  if (!/^[a-z]{2}\/[a-z\d-]{1,60}$/.test(place) || url.search !== `?${new URLSearchParams({ place })}`) return no(400);
  if (request.headers.get("sec-fetch-site") === "cross-site") return no(403);
  const listed = (JSON.parse(await readFile(join(/*turbopackIgnore: true*/ process.cwd(), "public/places/index.json"), "utf8")) as Listed[]).find((p) => p.id === place);
  if (!listed) return no(404);
  const cache = getCache({ namespace: "weather" }), now = Date.now();
  let kept = await cache.get(place).catch(() => null) as Kept | null;
  if (!kept || now >= kept.until) try {
    const [lat, lon] = listed.center.map((x) => x.toFixed(2)), r = await fetch(`${FROM}?${new URLSearchParams({ lat, lon })}`, { headers: { "User-Agent": WHO, ...(kept?.changed && { "If-Modified-Since": kept.changed }) }, cache: "no-store", signal: AbortSignal.timeout(6000) });
    if (!r.ok && r.status !== 304) throw new Error(`MET Norway answered ${r.status}`);
    const until = Math.max(now + 600_000, Date.parse(r.headers.get("expires") ?? "") || 0);
    kept = r.status === 304 && kept ? { ...kept, until } : { hours: hoursOf(await r.json() as Forecast), until, changed: r.headers.get("last-modified") };
    await cache.set(place, kept, { ttl: 43_200 }).catch(() => {});
  } catch (error) { console.warn(`No new weather for ${place}.`, error); }
  const report = kept && reportAt(kept.hours, now);
  return report ? Response.json(report, { headers: { "Cache-Control": "public, max-age=300, s-maxage=600" } }) : no(503);
}

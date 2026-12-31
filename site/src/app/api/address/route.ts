import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { getCache } from "@vercel/functions";
import { type Answer, type Hit, hitsOf, LEAST, LONGEST, type Map3D } from "@/lib/address";
import { LANGUAGES } from "@/lib/language";

// Finds addresses with Geoapify while somebody types. Without its key there is no address search, and the box finds only what is in our own lists.
// The words come in the body, because an address of a page is written into logs. The key stays on this server.
/** Its free plan answers 3,000 questions a day, and each counts, so we stop a little before that. */
const DAILY = Number(process.env.GEOAPIFY_DAILY ?? 2900), DAY = 86_400;
const no = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site"), key = process.env.GEOAPIFY_API_KEY;
  if (site && site !== "same-origin") return no(403);
  if (!key) return no(503);
  const { q, place, language } = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  if (typeof q !== "string" || typeof place !== "string" || typeof language !== "string" || !Object.hasOwn(LANGUAGES, language)) return no(400);
  const words = q.trim().replace(/\s+/g, " ");
  if (words.length < LEAST || words.length > LONGEST) return no(400);
  const maps = JSON.parse(await readFile(join(/*turbopackIgnore: true*/ process.cwd(), "public/places/regions.json"), "utf8")) as Map3D[], here = maps.find((m) => m.id === place);
  if (!here) return no(404);
  const kept = getCache({ namespace: "address" }), id = createHash("sha256").update(JSON.stringify([words.toLowerCase(), place, language])).digest("hex");
  let answers = (await kept.get(id).catch(() => null)) as Answer[] | null;
  if (!answers) {
    const today = `asked-${new Date().toISOString().slice(0, 10)}`, asked = Number(await kept.get(today).catch(() => 0)) || 0;
    if (asked >= DAILY) return no(429);
    await kept.set(today, asked + 1, { ttl: DAY }).catch(() => {});
    try {
      const [lat, lon] = here.center, r = await fetch(`https://api.geoapify.com/v1/geocode/autocomplete?${new URLSearchParams({ text: words, format: "json", limit: "8", lang: language, bias: `proximity:${lon},${lat}`, apiKey: key })}`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
      if (!r.ok) throw new Error(`Geoapify answered ${r.status}`);
      // Only what is read from it, so nothing else is kept.
      answers = ((await r.json()) as { results: Answer[] }).results.map(({ lat, lon, name, address_line1, housenumber, street, city, state, country, country_code, result_type }) => ({ lat, lon, name, address_line1, housenumber, street, city, state, country, country_code, result_type }));
      await kept.set(id, answers, { ttl: DAY }).catch(() => {});
    } catch (error) { console.warn("No answer about an address.", error instanceof Error ? error.message : ""); return no(502); }
  }
  const hits: Hit[] = hitsOf(answers, maps, place).slice(0, 5);
  return Response.json(hits, { headers: { "Cache-Control": "no-store" } });
}

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { improved } from "@/lib/contributors";
import { database } from "@/lib/database";
import { allPlaces } from "@/lib/places";
import { REPORTS } from "@/lib/report";
import { wrong } from "@/lib/reports";

/** The most reported buildings of all places, for Contribute. One answer serves everybody for five minutes. */
export const dynamic = "force-dynamic";
const none = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
type Named = Record<string, { name?: string }>;
const read = async <T,>(f: string): Promise<T | null> => readFile(join(/*turbopackIgnore: true*/ process.cwd(), "public/places", f), "utf8").then((t) => JSON.parse(t) as T, () => null);

export async function GET() {
  if (!REPORTS) return none(404);
  try {
    const base = await database();
    if (!base) return none(503);
    const known = new Set((await allPlaces()).map((p) => p.id)), list = (await wrong(base.store, await improved())).filter((w) => known.has(w.place)), names = new Map<string, Named>();
    // What contributors call a building comes first, as on its page.
    const works = (await read<Record<string, { id: string; name: string }>>("works.json")) ?? {}, given = new Map(Object.entries(works).map(([path, w]) => [`${path.split("/").slice(0, 2).join("/")} ${w.id}`, w.name]));
    for (const place of new Set(list.map((w) => w.place))) names.set(place, { ...(await read<Named>(`${place}/facts.json`)), ...(await read<{ sights: Named }>(`${place}/sights.json`))?.sights });
    return Response.json(list.map((w) => ({ ...w, name: given.get(`${w.place} ${w.on}`) ?? names.get(w.place)?.[w.on]?.name ?? null })), { headers: { "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=3600" } });
  } catch (e) { console.error("The reported buildings:", e instanceof Error ? e.message : ""); return none(503); }
}

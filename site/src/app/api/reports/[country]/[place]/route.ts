import { improved } from "@/lib/contributors";
import { database } from "@/lib/database";
import { allPlaces } from "@/lib/places";
import { REPORTS } from "@/lib/report";
import { reported } from "@/lib/reports";

/** What people reported in one place, for the pages of its buildings: only tags, and how often each was sent. One answer serves everybody for five minutes. */
export const dynamic = "force-dynamic";
const none = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(_: Request, { params }: { params: Promise<{ country: string; place: string }> }) {
  if (!REPORTS) return none(404);
  const { country, place } = await params, id = `${country}/${place}`;
  if (!(await allPlaces()).some((p) => p.id === id)) return none(404);
  try {
    const base = await database();
    if (!base) return none(503);
    return Response.json(await reported(base.store, id, await improved(id)), { headers: { "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=3600" } });
  } catch (e) { console.error("The reports of a place:", e instanceof Error ? e.message : ""); return none(503); }
}

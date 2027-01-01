import { database } from "@/lib/database";
import { allPlaces } from "@/lib/places";
import { REPORTS } from "@/lib/report";
import { receive } from "@/lib/reports";

/** Someone reports what is wrong with a building. What a building's page shows of them comes from `[country]/[place]`. See docs/reports.md. */
export async function POST(request: Request) {
  const no = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  if (!REPORTS) return no(503);
  try { return no(await receive(request, await database(), async () => new Set((await allPlaces()).map((p) => p.id)))); } catch (e) { console.error("A report:", e instanceof Error ? e.message : ""); return no(503); }
}

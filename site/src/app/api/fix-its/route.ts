import { database } from "@/lib/database";
import { receive } from "@/lib/fix-its";
import { allPlaces } from "@/lib/places";

/** Someone sends a Fix-it card. Nobody can read one here. See docs/fix-it-cards.md. */
export async function POST(request: Request) {
  const no = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  if (process.env.NEXT_PUBLIC_FIX_IT !== "1") return no(503);
  try { return no(await receive(request, await database(), async () => new Set((await allPlaces()).map((p) => p.id)))); } catch (e) { console.error("A Fix-it card:", e instanceof Error ? e.message : ""); return no(503); }
}

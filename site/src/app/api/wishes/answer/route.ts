import { desk } from "@/lib/wish-desk";
import { answer, fits } from "@/lib/wishes";

/** Confirms a request or ends it. Only the link in the email has the key. Mail programs use it too, for one-click unsubscribing, so it also answers other sites. Opening a link changes nothing, because some mail programs open every link by themselves. */
export async function POST(request: Request) {
  const d = await desk().catch(() => null), q = new URL(request.url).searchParams, id = q.get("w") ?? "", key = q.get("k") ?? "", headers = { "Cache-Control": "no-store" };
  if (!d) return new Response(null, { status: 503, headers });
  if (!fits(d.secret, id, key)) return Response.json({ now: "old" }, { headers });
  try { return Response.json({ now: await answer(d, id, q.get("stop") === "1") }, { headers }); } catch (e) { console.error("An answer to a city request:", e instanceof Error ? e.message : ""); return new Response(null, { status: 503, headers }); }
}

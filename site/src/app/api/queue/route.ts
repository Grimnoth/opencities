import { live } from "@/lib/decided";
import { isOld } from "@/lib/queue";

// Where every open pull request stands now, for a review queue that stays open. It only says what GitHub shows anyone.
// Everybody shares an answer for 30 seconds, or 10 while its list is old and a new one is on its way, so GitHub is asked about 4 questions each time, 2 of its 5,000 points an hour for each, however many people look.
export const dynamic = "force-dynamic";
const no = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request) {
  // One address, and none of the headers that Vercel never answers from its kept copy, so nobody can get around it.
  if (new URL(request.url).search || request.headers.has("authorization") || request.headers.has("range")) return no(400);
  if (!process.env.GITHUB_TOKEN) return no(503);
  try { const now = await live(); return Response.json(now, { headers: { "Cache-Control": isOld(now.read, Date.now()) ? "public, max-age=5, s-maxage=10" : "public, max-age=15, s-maxage=30" } }); } catch (e) { console.warn(`/api/queue: ${(e as Error).message}`); return no(503); }
}

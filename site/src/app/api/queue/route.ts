import { live } from "@/lib/decided";

// Where every open pull request stands now, for a review queue that stays open. It only says what GitHub shows anyone.
// Everybody shares an answer for 30 seconds, so GitHub is asked about 4 questions each time, 2 of its 5,000 points an hour for each, however many people look.
export const dynamic = "force-dynamic";
const no = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request) {
  // One address, and none of the headers that Vercel never answers from its kept copy, so nobody can get around it.
  if (new URL(request.url).search || request.headers.has("authorization") || request.headers.has("range")) return no(400);
  if (!process.env.GITHUB_TOKEN) return no(503);
  try { return Response.json(await live(), { headers: { "Cache-Control": "public, max-age=15, s-maxage=30" } }); } catch (e) { console.warn(`/api/queue: ${(e as Error).message}`); return no(503); }
}

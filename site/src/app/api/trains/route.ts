import { trains } from "@/lib/decided";

// Where the merge trains are now, for a merge queue that stays open. It only says what GitHub shows anyone.
// Everybody shares an answer for 30 seconds, so GitHub is asked about 6 questions each time, however many people look.
export const dynamic = "force-dynamic";
const no = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(request: Request) {
  // One address, and none of the headers that Vercel never answers from its kept copy, so nobody can get around it.
  if (new URL(request.url).search || request.headers.has("authorization") || request.headers.has("range")) return no(400);
  if (!process.env.GITHUB_TOKEN) return no(503);
  try { return Response.json(await trains(), { headers: { "Cache-Control": "public, max-age=15, s-maxage=30" } }); } catch (e) { console.warn(`/api/trains: ${(e as Error).message}`); return no(503); }
}

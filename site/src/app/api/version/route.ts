// Which commit this build of the site was made from, so the scripts can tell whether a merge is live. Nothing else.
// Asked every time and never stored, because an old answer would name an old commit.
export const dynamic = "force-dynamic";

export function GET() {
  // Written in when the site is built (next.config.ts). Local copies and forks without Vercel's variable say null.
  const commit = process.env.LIVE_COMMIT ?? "";
  return Response.json({ commit: /^[0-9a-f]{40}$/.test(commit) ? commit : null }, { headers: { "Cache-Control": "no-store" } });
}

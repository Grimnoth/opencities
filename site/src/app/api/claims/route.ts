import { readClaims } from "@/lib/claims";
import { github, graph } from "@/lib/github";

// The places people are building now, so two people don't build the same one. GitHub is the only list, and nothing is kept here.
export const dynamic = "force-static", revalidate = 900;
// Only the finished list is kept, for those 15 minutes. Vercel charges for everything that is kept, so GitHub's own answers aren't.
const ask = <T,>(path: string) => github<T>(path, { cache: "no-store" });

export async function GET() {
  try {
    return Response.json(await readClaims(ask, graph, Date.now()));
  } catch (e) {
    // While building, go on without them, and say that they are unknown. Later, failing keeps the last good list.
    if (process.env.NEXT_PHASE !== "phase-production-build") throw e;
    console.warn("Built without the places being built:", e);
    return Response.json(null);
  }
}

import { readClaims } from "@/lib/claims";
import { github } from "@/lib/github";

// The places people are building now, so two people don't build the same one. GitHub is the only list, and nothing is kept here.
export const dynamic = "force-static", revalidate = 900;
const ask = <T,>(path: string) => github<T>(path, { next: { revalidate } });

export async function GET() {
  try {
    return Response.json(await readClaims(ask, Date.now()));
  } catch (e) {
    // While building, go on without them, and say that they are unknown. Later, failing keeps the last good list.
    if (process.env.NEXT_PHASE !== "phase-production-build") throw e;
    console.warn("Built without the places being built:", e);
    return Response.json(null);
  }
}

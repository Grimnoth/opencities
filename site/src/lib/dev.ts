import { unstable_cache } from "next/cache";
import { github, graph } from "./github.ts";
import { coverageOf, gainHighlights, placeHighlights, realismOf, timedOf, WINDOWS, type Gain, type Machine, type Merged, type Million, type Place, type Region, type Snapshot, type Timing } from "./dashboard.ts";
import { measured } from "./measured.ts";
import { built, readPulse } from "./metrics.ts";
import million from "../data/million.json";
import realism from "../data/realism.json";
import builtTimings from "../data/timings.json";
import type { Listed } from "./brand.ts";
import { allPlaces } from "./places.ts";
import { readQueue } from "./queue.ts";

// What /dev/approvals-queue, /dev/merge-queue and /dev/metrics show, read on the server and shared by every visitor for a while, so GitHub is asked once per while however many people look.
// A failed answer isn't kept, so the next visit asks again. Neither page starts a build of the site.
// Visitors who come while a server is already asking wait for that answer instead of asking again.

/** One question at a time from this server: everyone who asks while it runs shares its answer. */
export function once<T>(read: () => Promise<T>): () => Promise<T> {
  let running: Promise<T> | null = null;
  return () => (running ??= read().finally(() => { running = null; }));
}

/**
 * What `read` found, kept for `seconds` under `key`. After that the old answer still goes out at once, and GitHub is asked again behind it.
 * Next.js puts the text of the function into the name of what it keeps, and the build writes that text differently for a page than for /api, so each would keep a copy of its own. A bound function has the same text everywhere.
 */
export const keptFor = <T,>(key: string, seconds: number, read: () => Promise<T>) => unstable_cache(once(read).bind(null), [key], { revalidate: seconds });
/** The queue, kept for 5 minutes. Change its key whenever its shape changes: a kept answer outlives a release. About 10 questions to GitHub's GraphQL, at most 22. Needs GITHUB_TOKEN, as GraphQL does. */
export const queue = keptFor("review-queue-cleared", 300, async () => {
  const places = await allPlaces(), ids = new Set(places.map((p) => p.id));
  return readQueue(graph, (id) => ids.has(id), new Date(), places);
});

/** The pulse, kept for an hour. About 10 questions to GitHub's REST answers, at most 36, and it works without a token. */
export const pulse = keptFor("dev-pulse", 3600, () => readPulse(<T,>(path: string) => github<T>(path, { cache: "no-store" })).then((p) => ({ at: new Date().toISOString(), ...p })));

/**
 * The three numbers at the top, from the files of this build and the snapshots in src/data, and the highlights of every window, so switching windows asks for nothing new.
 * Newer rounds come from the branch `measurements`, see measured.ts. Kept for an hour.
 */
export const dashboard = unstable_cache(async () => {
  const now = new Date(), [{ timings, machines, snapshots }, places, regions, merged] = await Promise.all([measured(builtTimings as { timings: Timing[]; machines: Record<string, Machine> }, realism.snapshots as Snapshot[]), built("index.json") as Promise<Place[]>, built("regions.json") as Promise<Region[]>, (built("merged.json") as Promise<Merged[]>).catch(() => [] as Merged[])]);
  const cities = million.cities as Million[], gains = realism.gains as Gain[];
  return {
    at: now.toISOString(), coverage: coverageOf(places, regions, cities, merged, now), load: timedOf(timings, "open", machines), frames: timedOf(timings, "frame", machines), freezes: timedOf(timings, "freeze", machines), realism: realismOf(snapshots), all: places.length,
    places: Object.fromEntries(WINDOWS.map((w) => [w, placeHighlights(places, regions, cities, merged, w, now)])), gains: Object.fromEntries(WINDOWS.map((w) => [w, gainHighlights(gains, w, now)])),
    // Enough of each place to name it in any language, never with its country.
    slugs: Object.fromEntries((places as (Place & Pick<Listed, "names" | "within">)[]).map((p) => [p.id, { id: p.id, slug: p.id.split("/")[1], name: p.name, region: p.region, country: p.country, kind: p.kind, center: p.center, buildings: p.buildings, edits: 0, names: p.names, within: p.within } as Listed & { slug: string }])),
  };
}, ["dev-dashboard-measured"], { revalidate: 3600 });

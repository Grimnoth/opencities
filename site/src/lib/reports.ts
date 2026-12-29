import type { Data, Store } from "./firestore.ts";
import { type Base, code, DAY, HOUR, limitsOf } from "./limits.ts";
import { parse, type Report, type Reported, type Wrong } from "./report.ts";

/**
 * The reports that people sent from a building's page, in the list `reports`. How often a connection sent one is in `limits`, under a code made from it, for a day.
 */
export const KEPT = 180 * DAY;
/** How many reports one connection may send in an hour and in a day, and everybody together in a day. */
export const LIMITS = { hour: 10, day: 30, all: 500 };
const HEAVIEST = 2000;

const json = (x: string) => { try { return JSON.parse(x) as unknown; } catch { return null; } };
/** Which places a report in the database may name. It was compared with the list when it came in. */
const LISTED = { has: (id: string) => /^[a-z]{2}\/[a-z0-9-]+$/.test(id) };

async function keep(base: Base, { id, place, on, tags, note, version }: Report, from: string): Promise<"sent" | "often" | "already"> {
  const { store } = base, now = base.now(), limits = limitsOf(base), day = Math.floor(now / DAY), path = `reports/${id}`, own = `limits/${code(base.secret, `report ${from} ${place} ${on} ${day}`)}`, counted: string[] = [];
  if (await store.get(path)) return "sent";
  // One connection counts once a day for each building, so nobody can make a mistake look bigger than it is.
  if (await store.get(own)) return "already";
  // It counts before it is kept, so many at once can't get past a limit. One that is refused counts nowhere.
  for (const [what, most] of [[`report ${from} ${Math.floor(now / HOUR)}`, LIMITS.hour], [`report ${from} day ${day}`, LIMITS.day], [`reports ${day}`, LIMITS.all]] as const) {
    // A connection that is over its limit is stopped by reading alone.
    if (!(await limits.room(what, most))) { if (counted.length) await limits.back(...counted); return "often"; }
    counted.push(what);
    if (!(await limits.take(what, most))) { await limits.back(...counted); return "often"; }
  }
  if (await store.commit([{ add: path, data: { place, on, tags: tags.join(" "), ...(note ? { note } : {}), version, at: now } }, { add: own, data: { at: now } }])) return "sent";
  // The same report, or another one about this building, arrived at the same moment. The other one is kept, and nothing counts twice.
  await limits.back(...counted);
  return (await store.get(path)) ? "sent" : "already";
}

/** Takes a report from our own page, and gives the number to answer with. `places` lists the ids of every place on the map. */
export async function receive(request: Request, base: Base | null, places: () => Promise<{ has(id: string): boolean }>): Promise<202 | 400 | 403 | 409 | 429 | 503> {
  if (!base) return 503;
  // Only our own pages may send one, so another site can't do it in a visitor's name.
  if (request.headers.get("Sec-Fetch-Site") !== "same-origin" || Number(request.headers.get("Content-Length") ?? 0) > HEAVIEST) return 403;
  const text = await request.text().catch(() => "");
  if (text.length > HEAVIEST) return 403;
  const report = parse(json(text), await places());
  if (!report) return 400;
  return ({ sent: 202, already: 409, often: 429 } as const)[await keep(base, report, request.headers.get("x-real-ip") ?? "")];
}

const read = ({ id, data }: { id: string; data: Data }) => { const report = parse({ ...data, id, tags: String(data.tags).split(" ") }, LISTED); return report ? [{ report, at: Number(data.at) }] : []; };
/** An improvement is live a little after its pull request was merged. Until then, people still report what they see. */
const LATER = HOUR / 2;
/** What people reported in one place: how often each tag was sent for each building. A report from before the building was last improved is left out. */
export async function reported(store: Pick<Store, "find">, place: string, improved: Map<string, number>, most = 1000): Promise<Reported> {
  const all: Reported = {};
  for (const { report: r, at } of (await store.find("reports", "place", "EQUAL", place, most)).flatMap(read)) {
    if (at < (improved.get(r.on) ?? -Infinity) + LATER) continue;
    const one = (all[r.on] ??= {});
    for (const t of r.tags) one[t] = (one[t] ?? 0) + 1;
  }
  return all;
}

/** The buildings that people reported, the most reported first, without their names. An improved one is left out, and so is one with only "Something else", because its page can't say what to fix. */
export async function wrong(store: Pick<Store, "find">, improved: Map<string, number>, most = 100): Promise<Omit<Wrong, "name">[]> {
  const all = new Map<string, Omit<Wrong, "name">>();
  for (const { report: r, at } of await newest(store, 1000)) {
    if (at < (improved.get(r.on) ?? -Infinity) + LATER) continue;
    const key = `${r.place} ${r.on}`, one = all.get(key) ?? { place: r.place, on: r.on, n: 0, tags: {} };
    one.n++;
    for (const t of r.tags) one.tags[t] = (one.tags[t] ?? 0) + 1;
    all.set(key, one);
  }
  return [...all.values()].filter((w) => Object.keys(w.tags).some((t) => t !== "other")).sort((a, b) => b.n - a.n).slice(0, most);
}

/** The newest reports. One that can't be read any more is left out. */
export async function newest(store: Pick<Store, "find">, most: number) {
  return (await store.find("reports", "at", "GREATER_THAN", 0, most, true)).flatMap(read);
}

/** Deletes reports after 180 days. */
export async function clean({ store, now }: Pick<Base, "store" | "now">, most = 300) {
  let gone = 0;
  for (const { id } of await store.find("reports", "at", "LESS_THAN", now() - KEPT, most)) if (await store.commit([{ drop: `reports/${id}` }])) gone++;
  return gone;
}

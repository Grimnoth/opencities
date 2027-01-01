import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Pull } from "./merged.ts";

// The project's metrics at /dev/metrics: its daily pulse from GitHub, and how much of the world is on the map from the files of this version of the site.
// The pulse is what site/scripts/pulse.mjs measured first, and the ground is coverage.mjs's sum, from each map's center and reach alone.

/** Days the pulse's charts show, today included. */
export const DAYS = 14;
/** Days of closed pull requests the pulse reads: enough to set a week beside the week before it. */
export const READ = 15;
/** A pull request as GitHub's REST list gives it, with only what is used here. */
export type RestPull = { number: number; created_at: string; merged_at: string | null; closed_at: string | null; updated_at: string; user: { login: string; type: string } | null; labels: { name: string }[] };
export type Day = { day: string; opened: number; merged: number; places: number; people: number };
export type Pulse = { days: Day[]; opened: number; merged: number; closed: number; byItself: number; hours: number | null; people: number | null; open: number; ages: [number, number, number, number]; oldest: { number: number; created: string } | null; /** Not every open pull request was read, so `open` is at least this many, and nobody knows their ages. */ openMore: boolean };
export type Ground = { cities: number; parks: number; buildings: number; km2: number };
/** What happened to pull requests in a stretch of time. What GitHub wasn't asked about that far back is null. */
export type Flow = { opened: number | null; merged: number; closed: number | null; byItself: number | null; hours: number | null; people: number | null };
/** A window of the pulse, and the one of the same length before it, which began at `since`. Either is null when nothing says what happened then, and the one before is null when the project didn't exist for all of it. */
export type Flows = { now: Flow | null; before: Flow | null; since: string | null };

const dayOf = (iso: string) => iso.slice(0, 10), H = 3600_000;
const median = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/** The last `DAYS` days in UTC, oldest first. */
export const daysTo = (now: Date) => Array.from({ length: DAYS }, (_, i) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (DAYS - 1 - i))).toISOString().slice(0, 10));

/** The pulse of the last `DAYS` days: pull requests opened and merged each day, how long a merge took, people whose first pull request merged, and the open ones by age. `saved` is every pull request merged before this version of the site was built, to tell who is new. Without it nobody can tell, so `people` is null. Only people count, not bots. */
export function pulseOf(open: RestPull[], closed: RestPull[], saved: Pull[] | null, places: { added?: string | null }[], now: Date, read = new Date(0), openMore = false): Pulse {
  // A day that was only partly read would look quiet, so it is left out.
  const days = daysTo(now).filter((d) => Date.parse(`${d}T00:00:00Z`) >= read.getTime()), from = days[0] ?? "9999", people = (p: RestPull) => p.user?.type === "User";
  const all = [...new Map([...open, ...closed].filter(people).map((p) => [p.number, p])).values()];
  const merged = all.filter((p) => p.merged_at && dayOf(p.merged_at) >= from), closedOnly = all.filter((p) => !p.merged_at && p.closed_at && dayOf(p.closed_at) >= from);
  // Between the end of the saved list and the first that was read, someone could have merged for the first time.
  const joins = !!saved && (!read.getTime() || Math.max(...saved.map((s) => Date.parse(s.merged_at))) >= read.getTime());
  // Someone is new on the day of their first merge, by the saved list and what merged since.
  const first = new Map<string, string>();
  for (const p of [...(saved ?? []).map((s) => ({ login: s.user.login, at: s.merged_at })), ...all.filter((p) => p.merged_at).map((p) => ({ login: p.user!.login, at: p.merged_at! }))]) {
    const k = p.login.toLowerCase(), was = first.get(k);
    if (!was || p.at < was) first.set(k, p.at);
  }
  const newPeople = [...first.values()].filter((at) => dayOf(at) >= from);
  const ages: Pulse["ages"] = [0, 0, 0, 0], waiting = open.filter(people);
  for (const p of waiting) { const d = (now.getTime() - Date.parse(p.created_at)) / (24 * H); ages[d < 1 ? 0 : d < 3 ? 1 : d < 7 ? 2 : 3]++; }
  const oldest = [...waiting].sort((a, b) => a.created_at.localeCompare(b.created_at))[0];
  return {
    days: days.map((day) => ({ day, opened: all.filter((p) => dayOf(p.created_at) === day).length, merged: merged.filter((p) => dayOf(p.merged_at!) === day).length, places: places.filter((p) => p.added === day).length, people: newPeople.filter((at) => dayOf(at) === day).length })),
    opened: all.filter((p) => dayOf(p.created_at) >= from).length, merged: merged.length, closed: closedOnly.length,
    byItself: merged.filter((p) => p.labels.some((l) => l.name === "merged-by-itself")).length,
    hours: median(merged.map((p) => (Date.parse(p.merged_at!) - Date.parse(p.created_at)) / H)), people: joins ? newPeople.length : null,
    open: waiting.length, openMore, ages, oldest: oldest && !openMore ? { number: oldest.number, created: oldest.created_at } : null,
  };
}

/**
 * Pull requests opened, merged and closed in a window that ends now, and in the window of the same length before it, so the page can say whether it got faster.
 * `days` is the window's length, or Infinity for all time. `read` is the earliest moment the closed pull requests were read from.
 * Before that only the saved list knows what merged and whose it was, so what was opened and how long a merge took are left out rather than half counted.
 * Pull request #1 opened since then means the whole history was read. Once it is older, the windows no longer need it.
 */
export function flowsOf(open: RestPull[], closed: RestPull[], saved: Pull[] | null, days: number, now: Date, read: Date): Flows {
  const everyone = [...new Map([...open, ...closed].map((p) => [p.number, p])).values()], all = everyone.filter((p) => p.user?.type === "User");
  const first = everyone.find((p) => p.number === 1), end = now.getTime(), known = saved?.length ? saved : null;
  // When the project began, or null when that was before everything read here.
  const start = first ? Date.parse(first.created_at) : known ? Math.min(...known.map((s) => Date.parse(s.merged_at)), ...everyone.map((p) => Date.parse(p.created_at))) : null;
  // The saved list ends when the site was built. If that was before `read`, nobody knows what merged in between.
  const whole = !!first && Date.parse(first.created_at) >= read.getTime(), joins = !!known && Math.max(...known.map((s) => Date.parse(s.merged_at))) >= read.getTime();
  const firstMerge = new Map<string, number>();
  for (const p of [...(saved ?? []).map((s) => ({ login: s.user.login, at: s.merged_at })), ...all.filter((p) => p.merged_at).map((p) => ({ login: p.user!.login, at: p.merged_at! }))]) {
    const k = p.login.toLowerCase(), t = Date.parse(p.at);
    if (!(t >= (firstMerge.get(k) ?? Infinity))) firstMerge.set(k, t);
  }
  const people = (from: number, to: number) => whole || joins ? [...firstMerge.values()].filter((t) => t >= from && t < to).length : null;
  const flow = (from: number, to: number): Flow => {
    const inside = (iso: string | null) => iso !== null && Date.parse(iso) >= from && Date.parse(iso) < to, merged = all.filter((p) => inside(p.merged_at));
    return {
      opened: all.filter((p) => inside(p.created_at)).length, merged: merged.length, closed: all.filter((p) => !p.merged_at && inside(p.closed_at)).length,
      byItself: merged.filter((p) => p.labels.some((l) => l.name === "merged-by-itself")).length,
      hours: median(merged.map((p) => (Date.parse(p.merged_at!) - Date.parse(p.created_at)) / H)), people: people(from, to),
    };
  };
  // Further back than GitHub was asked: every merge until this version of the site was built, and those read since.
  const far = (from: number, to: number): Flow => {
    const merges = new Map([...known!.filter((s) => s.user.type !== "Bot"), ...all.filter((p) => p.merged_at)].map((p) => [p.number, Date.parse(p.merged_at!)]));
    return { opened: null, merged: [...merges.values()].filter((t) => t >= from && t < to).length, closed: null, byItself: null, hours: null, people: people(from, to) };
  };
  const of = (from: number, to: number) => whole || from >= read.getTime() ? flow(from, to) : joins ? far(from, to) : null;
  const from = Number.isFinite(days) ? end - days * 24 * H : (start ?? NaN), back = Number.isFinite(days) ? from - days * 24 * H : NaN;
  const before = Number.isFinite(back) && (start === null ? back >= read.getTime() : back >= start) ? of(back, from) : null;
  return { now: Number.isFinite(from) ? of(from, end + 1) : null, before, since: before && new Date(back).toISOString() };
}

/** As in builder/geo.mjs: meters in a degree of latitude. North to south, the ground is counted in strips this many meters high. */
const METERS = 111320, STRIP = 10;
/** As `halfOf` in builder/scene.mjs: from a map's center to its edge. A map is a square of twice this. */
export const halfOf = (reach: number) => Math.round(reach * 1.05);
/** The ground of all maps together in km², so ground that two maps share counts once. Exact east to west, in strips of 10 m north to south. */
export function groundOf(maps: { center: [number, number]; reach: number }[]): number {
  const strips = new Map<number, [number, number][]>();
  for (const { center: [lat, lon], reach } of maps) {
    const half = halfOf(reach), wide = half / (METERS * Math.cos((lat * Math.PI) / 180));
    for (let s = Math.ceil((lat * METERS - half) / STRIP - 0.5); (s + 0.5) * STRIP < lat * METERS + half; s++) { if (!strips.has(s)) strips.set(s, []); strips.get(s)!.push([lon - wide, lon + wide]); }
  }
  let m2 = 0;
  for (const [s, spans] of strips) {
    let degrees = 0, end = -Infinity;
    for (const [a, b] of spans.sort((p, q) => p[0] - q[0])) if (b > end) { degrees += b - Math.max(a, end); end = b; }
    m2 += degrees * METERS * Math.cos((((s + 0.5) * STRIP) / METERS) * (Math.PI / 180)) * STRIP;
  }
  return m2 / 1e6;
}

type Listed = { kind?: string; added?: string | null; buildings?: number | null };
type Region = { id: string; center: [number, number]; reach: number; link?: boolean };
/** Places and buildings from the list of places, and the ground from where each map is. Joining maps, which only link two places, aren't places. */
export const groundFrom = (places: Listed[], regions: Region[]): Ground => ({
  cities: places.filter((p) => p.kind !== "park").length, parks: places.filter((p) => p.kind === "park").length,
  buildings: places.reduce((n, p) => n + (p.buildings ?? 0), 0), km2: groundOf(regions.filter((r) => !r.link)),
});

// Files that this version of the site was built with. next.config.ts lists them for /dev.
export const built = async (f: string) => JSON.parse(await readFile(join(/*turbopackIgnore: true*/ process.cwd(), "public/places", f), "utf8"));

/** Pages of closed pull requests the pulse may read, 100 on each. */
const PAGES = 30;
/** Every page of open pull requests, and the closed ones updated in the last `READ` days, newest first. A merge in that time updated it then too, so this misses none. One request for each 100, about 10 now, at most 36.
 * When there are more than that, it keeps what it read. Both lists come newest first, so `read` says from when on nothing is missing, and `more` that it is later than asked. */
export async function readPulls(get: <T>(path: string) => Promise<T>, now: Date): Promise<{ open: RestPull[]; closed: RestPull[]; read: Date; more: boolean; openMore: boolean }> {
  const asked = now.getTime() - READ * 24 * H, from = new Date(asked).toISOString(), open: RestPull[] = [], closed: RestPull[] = [];
  let read = asked, openMore = false;
  // Something else can have happened in the same second as the first one that was left out, so that second isn't complete.
  const after = (iso: string) => { if (Date.parse(iso) >= asked) read = Math.max(read, Date.parse(iso) + 1000); };
  for (let page = 1; page <= 4; page++) { const some = await get<RestPull[]>(`pulls?state=open&per_page=100&page=${page}`); open.push(...some); if (some.length < 100) break; if (page === 4) { const [next] = await get<RestPull[]>("pulls?state=open&per_page=1&page=401"); if (next) { openMore = true; after(next.created_at); } } }
  for (let page = 1; page <= PAGES; page++) {
    const some = await get<RestPull[]>(`pulls?state=closed&sort=updated&direction=desc&per_page=100&page=${page}`);
    closed.push(...some);
    if (some.length < 100 || some.at(-1)!.updated_at < from) break;
    if (page === PAGES) { const [next] = await get<RestPull[]>(`pulls?state=closed&sort=updated&direction=desc&per_page=1&page=${PAGES * 100 + 1}`); if (next) after(next.updated_at); }
  }
  return { open, closed, read: new Date(read), more: read > asked, openMore };
}

/** The pulse from GitHub. It fails when GitHub refuses, so the page says so and the next visit asks again. */
export async function readPulse(get: <T>(path: string) => Promise<T>, now = new Date()): Promise<{ pulse: Pulse; flows: Record<"1d" | "7d" | "30d" | "all", Flows>; /** From when on nothing is missing, when that is later than the page asks for. */ from: string | null }> {
  const [places, saved, { open, closed, read, more, openMore }] = await Promise.all([built("index.json") as Promise<Listed[]>, (built("merged.json") as Promise<Pull[]>).catch(() => null), readPulls(get, now)]);
  const flows = (days: number) => flowsOf(open, closed, saved, days, now, read);
  return { pulse: pulseOf(open, closed, saved, places, now, read, openMore), from: more ? read.toISOString() : null, flows: { "1d": flows(1), "7d": flows(7), "30d": flows(30), all: flows(Infinity) } };
}
/** What is on the map in this version of the site, and the places added each day of the pulse. Needs nothing from GitHub. */
export async function readGround(now = new Date()): Promise<{ ground: Ground; days: { day: string; places: number }[] }> {
  const [places, regions] = await Promise.all([built("index.json") as Promise<Listed[]>, built("regions.json") as Promise<Region[]>]);
  return { ground: groundFrom(places, regions), days: daysTo(now).map((day) => ({ day, places: places.filter((p) => p.added === day).length })) };
}

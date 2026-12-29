import { groundOf } from "./metrics.ts";

// The four numbers at the top of /dev/metrics, coverage, load time, smoothness and realism, and how each changed over a window of time.
// Everything here is worked out from files in this version of the site, so the page asks nobody for them.

export * from "./window.ts";
import { addDays, dayOf, median, NOISE, startOf, timeOf, WINDOWS, type Point, type Window } from "./window.ts";

// --- Coverage ---

/** A place as the list of places gives it, with only what is used here. */
export type Place = { id: string; name: string; region: string | null; country: string; kind: "city" | "park"; center: [number, number]; buildings: number | null; picture?: boolean; added?: string; /** The moment it went live, where the list of places knows it. */ joined?: string };
export type Region = { id: string; center: [number, number]; reach: number; link?: boolean };
/** A city of a million people or more: name, latitude, longitude and millions of people. */
export type Million = [string, number, number, number];
/** A merged pull request as merged.json keeps it. */
export type Merged = { number: number; merged_at: string; user: { login: string }; files: string[] };

const plainName = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
/** Kilometers between two spots, near enough at these distances. */
const km = (a: number, b: number, c: number, d: number) => Math.hypot(a - c, ((((b - d + 540) % 360) - 180) * Math.cos((a * Math.PI) / 180))) * 111.2;
/** Whether a place on the map stands for a big city: the same name within 40 km, or any place within 9 km of its center. As the leaderboard in pull request #1059 decides. */
export const covers = (p: Pick<Place, "name" | "center">, [name, lat, lon]: Million) => { const d = km(p.center[0], p.center[1], lat, lon); return d < 9 || (d < 40 && plainName(p.name) === plainName(name)); };

/** When each place came: the merge of the pull request that added it, or noon on its `added` day, or the first day of all for the oldest places, which have neither. */
export function joinedAt(places: Place[], merged: Merged[]): (p: Place) => string {
  const by = new Map<string, string>(), first = places.map((p) => p.added).filter(Boolean).sort()[0] ?? "2026-01-01";
  for (const m of merged) for (const f of m.files) { const id = /^\+places\/([^/]+\/[^/]+)\/place\.json$/.exec(f)?.[1]; if (id && (!by.has(id) || m.merged_at < by.get(id)!)) by.set(id, m.merged_at); }
  // One way of writing every moment, so that comparing them as text compares the times.
  const iso = (s: string) => new Date(Date.parse(s.length > 10 ? s : `${s}T12:00:00Z`)).toISOString();
  return (p) => iso(p.joined ?? by.get(p.id) ?? p.added ?? first);
}

export type Measure = "cities" | "places" | "parks" | "buildings" | "km2";
export type Coverage = { now: Record<Measure, Point[]>; days: Record<Measure, Point[]>; of: number; since: string };
/**
 * Every coverage number as it grew. `now` has a point each time a place came, for the changes, and `days` one for the end of each day, for the charts.
 * The buildings a place has now count from when it came, so earlier values are close, not exact. Ground that two maps share counts once.
 */
export function coverageOf(places: Place[], regions: Region[], million: Million[], merged: Merged[], now: Date): Coverage {
  const on = joinedAt(places, merged), region = new Map(regions.filter((r) => !r.link).map((r) => [r.id, r])), time = now.toISOString();
  const came = places.map((p) => ({ p, at: on(p) })).filter((x) => x.at <= time).sort((a, b) => a.at.localeCompare(b.at) || a.p.id.localeCompare(b.p.id));
  const covered = million.map((c) => came.find((x) => x.p.kind !== "park" && covers(x.p, c))?.at ?? null);
  const valueAt = (t: string, km2: boolean): Record<Measure, number> => {
    const here = came.filter((x) => x.at <= t).map((x) => x.p);
    return { cities: covered.filter((at) => at !== null && at <= t).length, places: here.filter((p) => p.kind !== "park").length, parks: here.filter((p) => p.kind === "park").length, buildings: here.reduce((n, p) => n + (p.buildings ?? 0), 0), km2: km2 ? groundOf(here.flatMap((p) => region.get(p.id) ?? [])) : 0 };
  };
  const measures: Measure[] = ["cities", "places", "parks", "buildings", "km2"], out: Coverage = { now: { cities: [], places: [], parks: [], buildings: [], km2: [] }, days: { cities: [], places: [], parks: [], buildings: [], km2: [] }, of: million.length, since: dayOf(came[0]?.at ?? time) };
  const put = (into: Record<Measure, Point[]>, day: string, v: Record<Measure, number>) => { for (const m of measures) into[m].push({ day, value: v[m] }); };
  // The ground is slow to add up, so the changes have it only on the first day, where a window can begin, and now.
  const starts = new Set(WINDOWS.filter((w) => w !== "all").map((w) => startOf(w, now)));
  for (let i = 0; i < came.length; i++) {
    const at = came[i].at, next = came[i + 1]?.at;
    if (next === at) continue;
    const before = [...starts].some((s) => at <= s && (!next || next > s));
    put(out.now, at, valueAt(at, before || !next || !out.now.km2.some((p) => p.value > 0)));
  }
  out.now.km2 = out.now.km2.filter((p, i, all) => p.value > 0 || i === all.length - 1);
  for (let day = out.since; day <= dayOf(time); day = addDays(day, 1)) put(out.days, day, valueAt(day === dayOf(time) ? time : `${day}T23:59:59.999Z`, true));
  return out;
}

export type Highlight = { id: string; name: string; region: string | null; picture: string | null; at: string; by: string | null; pr: number | null; buildings: number; km2: number; big: [string, number] | null };
/**
 * The places that came in a window, the three that added most first: a city of a million or more that wasn't on the map yet, the biggest first;
 * then most buildings drawn; then most ground; then by id, so the same files always give the same three.
 */
export function placeHighlights(places: Place[], regions: Region[], million: Million[], merged: Merged[], w: Window, now: Date, n = 3): Highlight[] {
  const on = joinedAt(places, merged), from = startOf(w, now), time = now.toISOString(), region = new Map(regions.map((r) => [r.id, r])), pr = new Map<string, Merged>();
  for (const m of merged) for (const f of m.files) { const id = /^\+places\/([^/]+\/[^/]+)\/place\.json$/.exec(f)?.[1]; if (id && (!pr.has(id) || m.merged_at < pr.get(id)!.merged_at)) pr.set(id, m); }
  // A big city counts for the first place that covers it only.
  const firstFor = new Map<Million, string>();
  for (const p of [...places].sort((a, b) => on(a).localeCompare(on(b)) || a.id.localeCompare(b.id))) if (p.kind !== "park") for (const c of million) if (!firstFor.has(c) && covers(p, c)) firstFor.set(c, p.id);
  return places.flatMap((p): Highlight[] => {
    const at = on(p);
    if (at <= from || at > time) return [];
    const r = region.get(p.id), big = million.filter((c) => firstFor.get(c) === p.id).sort((a, b) => b[3] - a[3])[0], m = pr.get(p.id);
    return [{ id: p.id, name: p.name, region: p.region, picture: p.picture ? `/places/${p.id}/preview-small.webp` : null, at, by: m?.user.login ?? null, pr: m?.number ?? null, buildings: p.buildings ?? 0, km2: r ? groundOf([r]) : 0, big: big ? [big[0], big[3]] : null }];
  }).sort((a, b) => (b.big?.[1] ?? 0) - (a.big?.[1] ?? 0) || b.buildings - a.buildings || b.km2 - a.km2 || a.id.localeCompare(b.id)).slice(0, n);
}

// --- Load time and smoothness ---

/** What did the measuring. `null` where nobody wrote it down. `limits` is whether the limits in BUILDING.md are meant for it. */
export type Machine = { name: string; system: string | null; browser: string | null; graphics: string | null; limits: boolean };
/** `open` is the time until a place shows, `frame` what 1 frame in 20 goes over, and `freeze` the longest stop while it opens. */
export type Metric = "open" | "frame" | "freeze";
export type Timing = { place: string; metric: Metric; value: number; machine: string; date: string; commit: string; runs: number; /** Every visit, where they were kept. */ each?: number[] };
export type Row = { place: string; value: number; date: string; runs: number; each: number[] | null };
export type Timed = { machine: Machine; /** The first and last day of `rows`, and their fewest and most visits. */ dates: [string, string]; runs: [number, number]; rows: Row[]; slowest: Point[]; /** Visits that took over twice as long as the middle one, of all that were kept. */ stalled: number; visits: number };
/**
 * One metric on each computer that measured it, the latest first. Computers are never mixed, since a time on one says nothing about another.
 * `rows` are each place's latest timing, slowest first, and `slowest` is the slowest place of each round, a day on which all of
 * them were timed. Readings from different days are never put together, so `rows` compare with it only when they are from one day. Lower is better.
 */
export function timedOf(timings: Timing[], metric: Metric, machines: Record<string, Machine>): Timed[] {
  return [...Map.groupBy(timings.filter((t) => t.metric === metric), (t) => t.machine)].map(([id, all]): Timed => {
    const days = [...new Set(all.map((t) => t.date))].sort();
    // Each place's newest timing as of a day.
    const asOf = (day: string) => [...new Map(all.filter((t) => t.date <= day).sort((a, b) => a.date.localeCompare(b.date)).map((t) => [t.place, t])).values()].sort((a, b) => b.value - a.value);
    const now = asOf(days.at(-1)!), dates = now.map((t) => t.date).sort(), runs = now.map((t) => t.runs), kept = now.filter((t) => t.each?.length);
    const rounds = days.flatMap((day) => { const then = asOf(day); return then.length === now.length && then.every((t) => t.date === day) ? [{ day, value: then[0].value }] : []; });
    return {
      machine: machines[id] ?? { name: id, system: null, browser: null, graphics: null, limits: false }, dates: [dates[0], dates.at(-1)!], runs: [Math.min(...runs), Math.max(...runs)],
      rows: now.map((t) => ({ place: t.place, value: t.value, date: t.date, runs: t.runs, each: t.each?.length ? [...t.each].sort((a, b) => a - b) : null })), slowest: rounds,
      stalled: kept.reduce((n, t) => n + t.each!.filter((x) => x > 2 * t.value).length, 0), visits: kept.reduce((n, t) => n + t.each!.length, 0),
    };
  }).sort((a, b) => b.dates[1].localeCompare(a.dates[1]));
}

// --- Realism ---

export type Scored = { place: string; id: string; name: string; score: number; commit: string };
export type Snapshot = { date: string; judge: string; method: string; note: string; landmarks: Scored[] };
export type Gain = { pr: number; place: string; id: string; name: string; before: number; after: number; date: string; merged: string | null; by: string | null };
export type Realism = { median: Point[]; snapshot: Snapshot | null; places: number; low: number; high: number; lowest: { place: string; score: number; n: number }[]; highest: { place: string; score: number; n: number }[]; worst: Scored[] };
/** The median score of each snapshot, and the latest one's places and landmarks from worst to best. Higher is better. */
export function realismOf(snapshots: Snapshot[], n = 3): Realism {
  const sorted = [...snapshots].sort((a, b) => a.date.localeCompare(b.date)), last = sorted.at(-1) ?? null, marks = last?.landmarks ?? [];
  const byPlace = [...Map.groupBy(marks, (m) => m.place)].map(([place, ms]) => ({ place, score: median(ms.map((m) => m.score)), n: ms.length })).sort((a, b) => a.score - b.score || a.place.localeCompare(b.place));
  const scores = marks.map((m) => m.score);
  return {
    median: sorted.filter((s) => s.landmarks.length).map((s) => ({ day: s.date, value: median(s.landmarks.map((m) => m.score)) })), snapshot: last, places: byPlace.length,
    low: scores.length ? Math.min(...scores) : 0, high: scores.length ? Math.max(...scores) : 0,
    lowest: byPlace.slice(0, n), highest: byPlace.slice(-n).reverse(), worst: [...marks].sort((a, b) => a.score - b.score || a.id.localeCompare(b.id)).slice(0, n),
  };
}
/** The landmarks whose likeness rose most in a window, by when their pull request merged. Open pull requests aren't shown. */
export const gainHighlights = (gains: Gain[], w: Window, now: Date, n = 3) => {
  const from = startOf(w, now);
  return gains.filter((g) => g.merged && timeOf(g.merged) > (from ? timeOf(from) : -Infinity) && timeOf(g.merged) <= now.getTime()).sort((a, b) => b.after - b.before - (a.after - a.before) || a.id.localeCompare(b.id)).slice(0, n).map((g) => ({ ...g, noise: g.after - g.before < NOISE }));
};

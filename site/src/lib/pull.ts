/** Each contributed file, by its path without `places/` and `.json`, as prepare.mjs lists them. */
export type Works = Record<string, { name: string; /** The same thing in two files, such as a building's facts and its 3D model, counts once. */ id: string; /** How much detail it has. */ size: number; /** Who made it. */ by?: string; /** It came from its maker's own project, so whoever opened the pull request only brought it here. */ imported?: boolean }>;
export type Changed = { filename: string; status: string };
type Place = { id: string; name: string };
/** What a postcard of a pull request should show, so the picture is of the thing its words name: one thing (`work` is its file without `places/` and `.json`), a new place's opening view, or nothing in particular among the places it changed. */
export type Shows = { place: string; work?: string } | { places: string[] };
/** The words on one pull request's certificate, the place it shows, and what a postcard of it should show. */
export type Told = { title: string; made: string; told: string; place: string | null; shows: Shows };

const KINDS = { buildings: ["building", "buildings"], models: ["building", "buildings"], bridges: ["bridge", "bridges"], businesses: ["business", "businesses"] } as const;
const short = (t: string, most = 84) => (t.length <= most ? t : `${t.slice(0, most).replace(/\s+\S*$/, "")}…`);
const list = (names: string[]) => (names.length < 3 ? names.join(" and ") : `${names[0]}, ${names[1]} and ${names.length - 2} more`);

/** A pull request's title without a prefix for programmers, such as `fix(roam):`. */
export const plain = (title: string) => title.trim().replace(/^(?:feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(?:\([^)]*\))?!?:\s*(\S)/i, (_, first: string) => first.toUpperCase());

type Maker = { user: string; pulls: unknown[]; places: { place: { id: string }; did: { added?: number } }[] };
/** Leaves out places that other people made. When someone brings their branch up to date, GitHub can list the places that came in with it as theirs. A place stays if its credit names them, or a name that no pull request came from, which may be theirs spelled differently. */
export function ownOf(user: string, files: Changed[], people: Maker[]): Changed[] {
  const foreign = files.flatMap((f) => (f.status === "added" && f.filename.match(/^places\/[^/]+\/[^/]+\/(?=place\.json$)/)?.[0]) || []).filter((folder) => {
    const makers = people.filter((c) => c.places.some((p) => p.did.added && folder === `places/${p.place.id}/`));
    return makers.length && makers.every((c) => c.pulls.length && c.user.toLowerCase() !== user.toLowerCase());
  });
  return files.filter((f) => !foreign.some((folder) => f.filename.startsWith(folder)));
}

const WORK = /^places\/[^/]+\/[^/]+\/(?:buildings|models|bridges|businesses)\/[^/]+\.json$/;
/** What a pull request's author did themselves: without the buildings that they imported, whose makers get the credit. Null when nothing else is left. */
export function withoutImports(user: string, files: Changed[], works: Works): Changed[] | null {
  const own = files.filter(({ filename: f, status }) => { const w = status === "added" && WORK.test(f) ? works[f.slice(7, -5)] : undefined; return !(w?.imported && w.by?.toLowerCase() !== user.toLowerCase()); });
  if (own.length === files.length) return files;
  return own.some((f) => !f.filename.startsWith("places/") || WORK.test(f.filename) || (f.status === "added" && f.filename.endsWith("/place.json"))) ? own : null;
}

/** Says what one merged pull request did, from the files it changed. */
export function tell(user: string, title: string, files: Changed[], works: Works, places: Place[]): Told {
  const kept = files.filter((f) => f.status !== "removed"), done = (did: string, made: string, place: string, work?: string): Told => ({ title: `${user} ${did}`, made, told: `${user} ${did} on OpenCities, the open-source 3D map.`, place, shows: { place, ...(work && { work }) } });
  const things = new Map<string, { place: string; kind: keyof typeof KINDS; name: string; size: number; fresh: boolean; file: string }>();
  for (const f of kept) {
    const [, place, kind] = f.filename.match(/^places\/([^/]+\/[^/]+)\/(buildings|models|bridges|businesses)\/[^/]+\.json$/) ?? [], work = works[f.filename.slice(7, -5)];
    if (!place || !work) continue;
    const key = `${place} ${work.id}`, old = things.get(key);
    const bigger = !(old && old.size > work.size);
    things.set(key, { place, kind: old?.kind ?? (kind as keyof typeof KINDS), name: bigger ? work.name : old.name, size: Math.max(old?.size ?? 0, work.size), fresh: (old?.fresh ?? true) && f.status === "added", file: bigger ? f.filename.slice(7, -5) : old.file });
  }
  // The most detailed work comes first, so it is the one named.
  const work = [...things.values()].sort((a, b) => b.size - a.size);
  const added = places.filter((p) => kept.some((f) => f.status === "added" && f.filename === `places/${p.id}/place.json`));
  if (added.length) {
    const own = work.filter((w) => w.place === added[0].id), rest = own.length - 1;
    return done(`put ${list(added.map((p) => p.name))} on the map`, own.length ? `${own[0].name}${rest ? ` and ${rest} more` : ""}, in 3D` : "A whole new place, in 3D", added[0].id);
  }
  const touched = places.filter((p) => kept.some((f) => f.filename.startsWith(`places/${p.id}/`))), main = work.length ? places.find((p) => p.id === work[0].place) : undefined;
  if (main) {
    const verb = work.every((w) => w.kind === "businesses") ? "added" : work.every((w) => w.fresh) ? "built" : work.some((w) => w.fresh) ? "improved" : "polished";
    if (work.length === 1) return done(`${verb} ${work[0].name}`, `${main.name}, in 3D`, main.id, work[0].file);
    const kinds = new Set(work.map((w) => KINDS[w.kind][1])), where = new Set(work.map((w) => w.place)).size === 1 ? ` in ${main.name}` : "";
    // The first one named is the most detailed, and the picture shows it.
    return done(`${verb} ${work.length} ${kinds.size === 1 ? [...kinds][0] : "landmarks"}${where}`, `${list(work.map((w) => w.name))}, in 3D`, main.id, work[0].file);
  }
  // Only one place's map changed, and nothing else.
  if (touched.length === 1 && kept.every((f) => f.filename.startsWith("places/"))) return { ...done(`improved ${touched[0].name}`, short(title), touched[0].id), shows: { places: [touched[0].id] } };
  return { title: `${user} improved OpenCities`, made: short(title), told: `${user} improved OpenCities, the open-source 3D map: ${short(title)}.`, place: null, shows: { places: touched.map((p) => p.id) } };
}

/** The largest letters that leave room on a certificate for the logo above and a line or two below, for a name of any length. */
export function sizeOf(user: string, did: string) {
  for (const size of [92, 78, 70, 62, 54, 48, 42, 36]) {
    // Letters are about half as wide as they are tall, on lines 640 wide.
    const most = 640 / (size * 0.49);
    let lines = 1, used = 0;
    for (const { length } of did.split(/\s+/)) { if (used && used + 1 + length > most) { lines++; used = length; } else used += (used ? 1 : 0) + length; if (used > most) lines = 99; }
    if (Math.min(size * 1.22, 1320 / user.length) + lines * size <= 330) return size;
  }
  return 30;
}

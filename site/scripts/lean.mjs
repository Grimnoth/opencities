// Downloads only the places that a check of a pull request needs, because all of them together are over 4 GB. The merge trains build every place, and the full check before a release checks them all too.
//   node site/scripts/lean.mjs places FROM TO   the places that changed, and the maps that they overlap
//   node site/scripts/lean.mjs build FROM TO    the places that changed, SAMPLE, and a place for each kind that SAMPLE lacks
//   node site/scripts/lean.mjs these ID...      these places
// Run it from the top of a checkout made with `sparse-checkout`. It tells the next steps on GitHub which places they are, and downloads everything when it can't tell.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { placesTouched } from "../../packages/opencities/src/changed.mjs";
import { touch } from "./check-neighbors.mjs";

/** Built for every pull request, so a change to the code meets each kind of place: the largest city, tunnels, lights, cherry trees, a park, a mountain, metro viaducts, an inside, trains from a script of their own, a sunken square, a contributed shop, footpaths and swimming pools, a part of a city, and a container port. Warsaw has much of this, but its models take minutes. `kindsLeft` adds a place for a newer kind by itself, so nobody has to change this list when they add a city. */
export const SAMPLE = ["us/new-york", "us/san-francisco", "us/las-vegas", "us/washington", "us/yosemite", "np/sagarmatha-everest", "fr/paris", "it/rome", "gb/durham", "fr/rouen", "fr/elven", "kr/songpa", "fr/metz", "us/oakland"];
/** What is read from every place, also when others are checked. */
const ALWAYS = ["place.json", "border.json", "style.json", "buildings/*"];
const ID = /^[a-z0-9-]+\/[a-z0-9-]+$/;

const folders = (path) => readdirSync(path, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

/** What a check needs: `whole` places, or null for all of them. A name that isn't plain also means all, so nothing is left out unseen. */
export function need(kind, files) {
  const changed = [...new Set(files.flatMap((f) => /^places\/([^/]+\/[^/]+)\//.exec(f)?.[1] ?? []))].sort();
  if (!changed.every((id) => ID.test(id))) return null;
  if (kind === "build") return [...new Set([...changed, ...SAMPLE])];
  if (kind === "places") return placesTouched(files) && !files.some((f) => /^site\/scripts\/(check-neighbors|lean)\.mjs$/.test(f)) ? changed : null;
  throw new Error("Use places, build or these");
}
/** What only the commands that make a place read, so the site is built the same with and without it. */
const UNSEEN = /\.md$|^(?:\.DS_Store|completed|unfinished|private|elevation|most|heights|photoSpots|layers\.json)$/;
/** The places to build besides `whole`, so each kind of file and setting that `COMMON` places or more have is built at least once. `all` holds the `id` of each place, its `kinds`, and its `size` in files. A place with several missing kinds comes first, then a small one. */
export function kindsLeft(all, whole) {
  const by = new Map(), added = [];
  for (const p of all) for (const k of new Set(p.kinds)) if (!UNSEEN.test(k)) by.set(k, (by.get(k) ?? 0) + 1);
  const left = new Set([...by].filter(([, n]) => n >= COMMON).map(([k]) => k));
  const drop = (p) => { for (const k of p.kinds) left.delete(k); }, gains = (p) => new Set(p.kinds.filter((k) => left.has(k))).size;
  for (const p of all) if (whole.includes(p.id)) drop(p);
  while (left.size) {
    const [next] = [...all].sort((a, b) => gains(b) - gains(a) || a.size - b.size || (a.id < b.id ? -1 : 1));
    added.push(next.id); drop(next);
  }
  return added;
}
const COMMON = 5;
/** The lines for `git sparse-checkout`: everything but the places, a little of every place, and all of some. The last line that fits a file counts. */
export const lines = (whole = [], scenes = []) => ["/*", "!/places/*/*/*", ...ALWAYS.map((f) => `/places/*/*/${f}`), ...scenes.map((id) => `/places/${id}/scene.json`), ...whole.map((id) => `/places/${id}/**`)];
/** The other places whose maps overlap one of these. */
export function around(whole, maps) {
  const own = maps.filter((m) => whole.includes(m.id));
  return maps.filter((m) => !whole.includes(m.id) && own.some((o) => touch(o.place, m.place))).map((m) => m.id);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [kind, ...args] = process.argv.slice(2), root = process.cwd();
  const git = (list, input) => execFileSync("git", list, { cwd: root, input, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["pipe", "pipe", "inherit"] });
  const only = (list) => git(["sparse-checkout", "set", "--no-cone", "--stdin"], `${list.join("\n")}\n`);
  if (kind === "these" && !args.every((id) => ID.test(id))) throw new Error("That isn't the name of a place");
  let whole = kind === "these" ? args : need(kind, git(["diff", "--name-only", "--no-renames", "-z", ...args, "--"]).split("\0").filter(Boolean));
  if (!whole) {
    git(["sparse-checkout", "disable"]);
    console.log("This can change every place, so all of them are here.");
  } else {
    only(lines());
    const maps = folders(join(root, "places")).flatMap((c) => folders(join(root, "places", c)).map((n) => `${c}/${n}`)).filter((id) => existsSync(join(root, "places", id, "place.json"))).map((id) => ({ id, place: JSON.parse(readFileSync(join(root, "places", id, "place.json"), "utf8")) }));
    if (kind === "build") {
      const files = new Map(maps.map((m) => [m.id, []]));
      for (const f of git(["ls-tree", "-r", "-z", "--name-only", "HEAD", "places/"]).split("\0")) { const [, a, b, ...rest] = f.split("/"); files.get(`${a}/${b}`)?.push(rest[0]); }
      // What changed doesn't count, so the sample is the same for everybody.
      const more = kindsLeft(maps.map((m) => ({ id: m.id, kinds: [...files.get(m.id), ...Object.keys(m.place)], size: files.get(m.id).length })), SAMPLE);
      if (more.length) console.log(`Built too, because SAMPLE lacks a kind of file or setting that they have: ${more.join(", ")}`);
      whole = [...new Set([...whole, ...more])];
    }
    // A place is made with the ground of the maps beside it, so the two agree where they meet.
    only(lines(whole, around(whole, maps)));
    const here = whole.filter((id) => existsSync(join(root, "places", id, "place.json")));
    console.log(`Of ${maps.length} places, ${here.length} are here in full: ${here.join(", ") || "none"}`);
    if (process.env.GITHUB_ENV) appendFileSync(process.env.GITHUB_ENV, kind === "places" ? `NEIGHBORS_OF=${here.join(" ")}\n` : `PREPARE_ONLY=${here.join(" ") || "none"}\n`);
  }
}

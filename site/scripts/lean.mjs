// Downloads only the places that a check of a pull request needs, because all of them together are over 4 GB. The merge trains build every place, and the full check before a release checks them all too.
//   node site/scripts/lean.mjs places FROM TO   the places that changed, and the maps that they overlap
//   node site/scripts/lean.mjs build FROM TO    the places that changed, and SAMPLE
//   node site/scripts/lean.mjs sizes FROM TO    the places that sizes.mjs measures
//   node site/scripts/lean.mjs these ID...      these places
// Run it from the top of a checkout made with `sparse-checkout`. It tells the next steps on GitHub which places they are, and downloads everything when it can't tell.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { placesTouched } from "../../packages/opencities/src/changed.mjs";
import { touch } from "./check-neighbors.mjs";
import { measured } from "./sizes.mjs";

/** Built for every pull request, so a change to the code meets each kind of place: the largest city, tunnels, lights, cherry trees, a park, a mountain, metro viaducts, an inside, trains from a script of their own, a sunken square, a contributed shop, a part of a city, and a container port. Warsaw has much of this, but its models take minutes. lean.test.mjs says when a new kind is missing. */
export const SAMPLE = ["us/new-york", "us/san-francisco", "us/las-vegas", "us/washington", "us/yosemite", "np/sagarmatha-everest", "fr/paris", "it/rome", "gb/durham", "fr/rouen", "fr/elven", "kr/songpa", "us/oakland"];
/** What is read from every place, also when others are checked. */
const ALWAYS = ["place.json", "border.json", "style.json", "buildings/*"];
const ID = /^[a-z0-9-]+\/[a-z0-9-]+$/;

const folders = (path) => readdirSync(path, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

/** What a check needs: `whole` places, or null for all of them. A name that isn't plain also means all, so nothing is left out unseen. */
export function need(kind, files) {
  const changed = [...new Set(files.flatMap((f) => /^places\/([^/]+\/[^/]+)\//.exec(f)?.[1] ?? []))].sort();
  if (!changed.every((id) => ID.test(id))) return null;
  if (kind === "sizes") return measured(files);
  if (kind === "build") return [...new Set([...changed, ...SAMPLE])];
  if (kind === "places") return placesTouched(files) && !files.some((f) => /^site\/scripts\/(check-neighbors|lean)\.mjs$/.test(f)) ? changed : null;
  throw new Error("Use places, build, sizes or these");
}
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
  const whole = kind === "these" ? args : need(kind, git(["diff", "--name-only", "--no-renames", "-z", ...args, "--"]).split("\0").filter(Boolean));
  if (!whole) {
    git(["sparse-checkout", "disable"]);
    console.log("This can change every place, so all of them are here.");
  } else {
    only(lines());
    const maps = folders(join(root, "places")).flatMap((c) => folders(join(root, "places", c)).map((n) => `${c}/${n}`)).filter((id) => existsSync(join(root, "places", id, "place.json"))).map((id) => ({ id, place: JSON.parse(readFileSync(join(root, "places", id, "place.json"), "utf8")) }));
    only(lines(whole, kind === "places" ? around(whole, maps) : []));
    const here = whole.filter((id) => existsSync(join(root, "places", id, "place.json")));
    console.log(`Of ${maps.length} places, ${here.length} are here in full: ${here.join(", ") || "none"}`);
    if (process.env.GITHUB_ENV) appendFileSync(process.env.GITHUB_ENV, kind === "places" ? `NEIGHBORS_OF=${here.join(" ")}\n` : `PREPARE_ONLY=${here.join(" ") || "none"}\n`);
  }
}

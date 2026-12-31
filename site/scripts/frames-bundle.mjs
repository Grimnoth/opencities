// What `.github/workflows/frames.yml` does around `prepare.mjs`, with Node alone. Run it from the top of the checkout to work on.
//   git diff --name-only --no-renames BASE...HEAD | node frames-bundle.mjs plan    what to build and what to count
//   node frames-bundle.mjs scope                   gives an older `prepare.mjs` the `PREPARE_ONLY` list, if it lacks it
//   node frames-bundle.mjs manifest OUT            copies the viewer and the benchmark places to OUT, with a manifest.json
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const BENCHMARKS = ["fr/paris", "gb/london", "gb/fareham"];
/** What goes into the viewer bundle or the prepared files of a place. */
const VIEWER = [
  /^packages\/opencities\/src\/engine\//,
  /^packages\/opencities\/src\/(weight|look|streamed)\.mjs$/,
  /^packages\/opencities\/src\/builder\/(about|geo|languages|models|site-model|sites|tour)\.mjs$/,
  /^packages\/opencities\/package\.json$/,
  /^package(-lock)?\.json$/,
  /^site\/package\.json$/,
  /^site\/scripts\/(kept|place|prepare|scenery|shared-decks)\.mjs$/,
  /^site\/public\/drive\//,
];
const TYPES = new Set([".bin", ".jpg", ".js", ".json", ".webp", ".woff2"]);

/** At most this many places are counted. A change to every city once started 97 jobs, and every merge waited behind them. */
const MOST = 12;
/** `count` is the changed places, or some from all over the list when there are many, in groups of one job each. */
export function plan(changed, root) {
  const build = changed.some((file) => VIEWER.some((path) => path.test(file)));
  // Names come from the pull request and reach a shell, so only plain ones pass.
  const places = changed.map((file) => /^places\/([a-z0-9-]+\/[a-z0-9-]+)\//.exec(file)?.[1])
    .filter((id) => id && existsSync(join(root, "places", id, "place.json")));
  const always = build ? BENCHMARKS : [], every = [...new Set(places)].filter((id) => !always.includes(id)), room = Math.min(MOST - always.length, every.length), size = 3, count = [];
  const all = [...Array.from({ length: room }, (_, i) => every[Math.floor((i * every.length) / room)]), ...always];
  for (let i = 0; i < all.length; i += size) count.push(all.slice(i, i + size).join(" "));
  return { build, count };
}

const LOOP = "for (const [id, folder] of source) {\n";
/** The same line as in `prepare.mjs`, for a base from before it had one. */
const ONLY = '  if (process.env.PREPARE_ONLY && !process.env.PREPARE_ONLY.split(" ").includes(id)) continue;\n';

export function scope(root) {
  const file = join(root, "site/scripts/prepare.mjs"), code = readFileSync(file, "utf8");
  if (code.includes("process.env.PREPARE_ONLY")) return;
  const parts = code.split(LOOP);
  if (parts.length !== 2) throw new Error("Can't tell where prepare.mjs goes through the places");
  writeFileSync(file, parts.join(LOOP + ONLY));
}

function filesIn(root, path) {
  const stat = lstatSync(join(root, path));
  if (stat.isDirectory()) return readdirSync(join(root, path)).flatMap((name) => filesIn(root, `${path}/${name}`));
  if (!stat.isFile() || !TYPES.has(extname(path))) throw new Error(`Not a plain file of a known type: ${path}`);
  return [path];
}

export function manifest(root, out, { run, attempt, head, base, side }) {
  if (![run, attempt].every((n) => Number.isSafeInteger(n) && n > 0) || ![head, base].every((sha) => /^[0-9a-f]{40}$/.test(sha)) || !["base", "head"].includes(side)) {
    throw new Error("Give the run, attempt, head, base and side");
  }
  const paths = ["site/public/opencities.js", "site/public/viewer", "site/public/drive", ...BENCHMARKS.map((id) => `site/public/places/${id}`)];
  const surfaces = "site/public/places/surfaces.webp";
  if (existsSync(join(root, surfaces))) paths.push(surfaces);
  rmSync(out, { recursive: true, force: true });
  const files = paths.flatMap((path) => filesIn(root, path)).sort().map((path) => {
    const to = join(out, path);
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(join(root, path), to);
    const data = readFileSync(to);
    return { path, size: data.length, sha256: createHash("sha256").update(data).digest("hex") };
  });
  const made = { run, attempt, head, base, side, files };
  writeFileSync(join(out, "manifest.json"), JSON.stringify(made));
  return made;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, ...args] = process.argv.slice(2), root = process.cwd(), env = process.env;
  if (command === "plan") {
    const { build, count } = plan(readFileSync(0, "utf8").split("\n"), root);
    console.log(`build=${build}\ncount=${JSON.stringify(count)}`);
  } else if (command === "scope") {
    scope(root);
  } else if (command === "manifest" && args[0]) {
    const { files } = manifest(root, args[0], { run: Number(env.GITHUB_RUN_ID), attempt: Number(env.GITHUB_RUN_ATTEMPT), head: env.HEAD_SHA, base: env.BASE_SHA, side: env.SIDE });
    console.log(`${files.length} files, ${Math.round(files.reduce((n, f) => n + f.size, 0) / 1e6)} MB`);
  } else throw new Error("Use plan, scope or manifest");
}

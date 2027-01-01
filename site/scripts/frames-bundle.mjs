// What `.github/workflows/frames.yml` does around `prepare.mjs`, with Node alone. Run it from the top of the checkout to work on.
//   git diff --name-only --no-renames BASE...HEAD | node frames-bundle.mjs plan    what to count
//   git diff --name-only --no-renames BASE...HEAD | node frames-bundle.mjs decide FOLDER    what to time, from the counts in that folder
//   node frames-bundle.mjs scope                   gives an older `prepare.mjs` the `PREPARE_ONLY` list, if it lacks it
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { decide, EVERYWHERE, place, seenIn, words } from "./speed-plan.mjs";

/** What goes into the viewer or the prepared files of every place, besides the drawing code. */
const VIEWER = [
  /^packages\/opencities\/src\/(weight|look|streamed)\.mjs$/,
  /^packages\/opencities\/src\/builder\/(about|geo|languages|models|site-model|sites|tour)\.mjs$/,
  /^packages\/opencities\/package\.json$/,
  /^package(-lock)?\.json$/,
  /^site\/package\.json$/,
  /^site\/scripts\/(kept|makers?|place|prepare|scenery|shared-decks)\.mjs$/,
  /^site\/public\/drive\//,
  // A change to the counting tries itself out, or nobody would see that it broke until the next change to a map.
  /^site\/scripts\/(frames|frames-bundle|frame-stats|frame-sandbox|new-shaders)\.mjs$/,
  /^site\/scripts\/prepare-both\.sh$/,
  /^\.github\/workflows\/frames\.yml$/,
];

/** At most this many places are counted, two in a job. A change to every city once started 97 jobs, and every merge waited behind them. */
const MOST = 8, SIZE = 2;
/** The places to count, in groups of one job each: where the change can be seen, and the changed places, or some from all over the list when there are many. */
export function plan(changed, root) {
  // Names come from the pull request and reach a shell, so only plain ones pass.
  const known = (id) => place(id) && existsSync(join(root, "places", id, "place.json"));
  const always = [...new Set([...seenIn(changed).places, ...(changed.some((file) => VIEWER.some((path) => path.test(file))) ? EVERYWHERE : [])])].filter(known);
  const every = [...new Set(changed.map((file) => /^places\/([a-z0-9-]+\/[a-z0-9-]+)\//.exec(file)?.[1]).filter(known))].filter((id) => !always.includes(id));
  const room = Math.min(MOST - always.length, every.length), all = [...always, ...Array.from({ length: room }, (_, i) => every[Math.floor((i * every.length) / room)])], count = [];
  for (let i = 0; i < all.length; i += SIZE) count.push(all.slice(i, i + SIZE).join(" "));
  return { count };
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, ...args] = process.argv.slice(2), root = process.cwd(), env = process.env;
  const changed = () => readFileSync(0, "utf8").split("\n").filter(Boolean);
  if (command === "plan") {
    console.log(`count=${JSON.stringify(plan(changed(), root).count)}`);
  } else if (command === "decide" && args[0]) {
    // A job that failed left no file, and then its places are named as missing.
    const asked = JSON.parse(env.COUNT).flatMap((group) => group.split(" "));
    if (!asked.every(place) || new Set(asked).size !== asked.length) throw Error("Invalid or repeated place in the plan");
    const rows = !existsSync(args[0]) ? [] : readdirSync(args[0], { recursive: true }).filter((f) => f.endsWith(".json")).flatMap((f) => JSON.parse(readFileSync(join(args[0], f), "utf8")).results);
    const counted = rows.filter((row) => {
      if (!place(row?.place) || !["a", "b"].includes(row.side)) throw Error("Invalid place or side in the counts");
      return asked.includes(row.place);
    });
    if (new Set(counted.map((r) => `${r.place}:${r.side}`)).size !== counted.length) throw Error("Repeated count for one place and side");
    const answer = decide(changed(), counted, asked), text = words(answer, counted);
    console.log(text);
    if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, text);
    // For the job that packs both versions for the Mac mini. A place that couldn't be counted couldn't be packed either.
    const time = answer.places.filter((id) => counted.some((r) => r.place === id && r.side === "b"));
    if (env.GITHUB_OUTPUT && time.length) appendFileSync(env.GITHUB_OUTPUT, `time=${JSON.stringify({ places: time, walk: answer.walk, night: answer.night })}\n`);
  } else if (command === "scope") {
    scope(root);
  } else throw new Error("Use plan, decide or scope");
}

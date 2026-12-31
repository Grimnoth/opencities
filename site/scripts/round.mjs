// The daily round of load time and smoothness for /dev/metrics, on the computer whose earlier rounds it is compared with.
//   PREPARE_ONLY="pl/warsaw fr/paris gb/london" npm run prepare-data -w site
//   MACHINE=mac-mini OUT=round.json node site/scripts/round.mjs
// It serves site/public itself, so it needs no running site. The computer should do nothing else meanwhile. It always times the same places,
// because the page compares only days on which all of them were timed. Outside a checkout, COMMIT says which version of main the files are from.
// The lines it writes go into `timings` on the branch `measurements`: `add` checks them and puts them in. src/lib/measured.ts reads that branch.
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "./frames.mjs";

export const PLACES = ["pl/warsaw", "fr/paris", "gb/london"], RUNS = 9;
const middle = (list) => { const s = [...list].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const tenth = (n) => Math.round(n * 10) / 10;

/** A round as lines of timings.json. `rows` are from speed.mjs, one for each visit, and `results` from frames.mjs. Throws when a visit is missing, so half a round never counts. */
export function linesOf(rows, results, { machine, date, commit }) {
  const line = (place, metric, each) => {
    if (each.length !== RUNS || !each.every((n) => Number.isFinite(n) && n >= 0)) throw new Error(`${place} ${metric}: ${each.length} good visits, not ${RUNS}`);
    const kept = each.map(tenth);
    return { place, metric, value: tenth(middle(kept)), machine, date, commit, runs: RUNS, each: kept };
  };
  return PLACES.flatMap((place) => {
    const mine = rows.filter((r) => r.place === place), visits = results.find((r) => r.place === place)?.visits ?? [];
    return [
      line(place, "open", mine.map((r) => r["opens ms"])),
      line(place, "freeze", mine.map((r) => r["longest freeze ms"])),
      // What 1 frame in 20 goes over, on the worst of the three movements.
      line(place, "frame", visits.map((v) => Math.max(...Object.values(v.parts).map((p) => p.p95)))),
    ];
  });
}

const METRICS = ["open", "freeze", "frame"], MOST_MS = 600_000;

/** Clean copies of a round's lines, with nothing but the known fields. Throws unless it is one whole round of one day, computer and version of main. */
export function checked(lines) {
  if (!Array.isArray(lines) || lines.length !== PLACES.length * METRICS.length) throw new Error("Not a whole round");
  const { machine, date, commit } = lines[0] ?? {}, day = typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(date) : NaN;
  if (typeof machine !== "string" || !/^[a-z0-9-]{1,40}$/.test(machine)) throw new Error("Not a computer's name");
  if (Number.isNaN(day) || new Date(day).toISOString().slice(0, 10) !== date) throw new Error("Not a day");
  if (typeof commit !== "string" || !/^[0-9a-f]{40}$/.test(commit)) throw new Error("Not a full commit");
  return PLACES.flatMap((place) => METRICS.map((metric) => {
    const t = lines.find((x) => x?.place === place && x.metric === metric), each = t?.each;
    if (!t || t.machine !== machine || t.date !== date || t.commit !== commit) throw new Error(`${place} ${metric}: missing, or from another round`);
    if (!Array.isArray(each) || each.length !== RUNS || !each.every((n) => typeof n === "number" && n >= 0 && n <= MOST_MS && n === tenth(n))) throw new Error(`${place} ${metric}: not ${RUNS} times in milliseconds`);
    return { place, metric, value: tenth(middle(each)), machine, date, commit, runs: RUNS, each: [...each] };
  }));
}

/** The text of `timings.json` on the branch with a round added. `text` is the file as it is, or null before the first round. A second round of the same day and computer takes the first one's place. */
export function add(text, lines) {
  const round = checked(lines), old = text === null ? [] : JSON.parse(text).timings;
  if (!Array.isArray(old)) throw new Error("The file on the branch has no timings");
  const kept = old.filter((t) => t.machine !== round[0].machine || t.date !== round[0].date);
  return `{\n "timings": [\n${[...kept, ...round].map((t) => `  ${JSON.stringify(t)}`).join(",\n")}\n ]\n}\n`;
}

async function main() {
  const { MACHINE: machine, OUT: out } = process.env;
  if (!machine || !out) throw new Error("Say which computer this is and where the round goes: MACHINE=mac-mini OUT=round.json");
  const root = fileURLToPath(new URL("../..", import.meta.url)), git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  if (!process.env.COMMIT && git("status", "--porcelain", "--untracked-files=no")) throw new Error("This checkout has changes of its own, so its times wouldn't be those of main");
  const date = new Date().toISOString().slice(0, 10), commit = process.env.COMMIT || git("rev-parse", "HEAD"), folder = mkdtempSync(join(tmpdir(), "round-")), server = await serve(root);
  // Without what would make this round another kind of test than the ones before.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !["SLOW", "DESKTOP", "FIRST", "TOUR", "WALK", "SIZES", "A", "B", "PHONE", "NIGHT", "RAF", "COUNTS", "STEPS", "ANGLE"].includes(k)));
  const run = async (name, places, more) => {
    const file = join(folder, `${name}.json`), child = spawn(process.execPath, [join(root, "site/scripts", `${name}.mjs`), ...places], { cwd: root, stdio: "inherit", env: { ...env, ...more, OUT: file } });
    const signal = await new Promise((done, fail) => child.once("error", fail).once("exit", (_, s) => done(s)));
    // speed.mjs also ends with an error when a place is over a limit, and those times count like any others.
    if (signal || !existsSync(file)) throw new Error(`${name}.mjs didn't finish`);
    return JSON.parse(readFileSync(file, "utf8"));
  };
  try {
    // The places take turns, so a computer that warms up doesn't slow only the last one.
    const speed = await run("speed", Array.from({ length: RUNS }, () => PLACES).flat(), { SITE: `http://127.0.0.1:${server.address().port}` }), frames = await run("frames", PLACES, { RUNS: String(RUNS) });
    writeFileSync(out, `${JSON.stringify({ about: speed.about, timings: checked(linesOf(speed.rows, frames.results, { machine, date, commit })) }, null, 1)}\n`);
    console.log(`Wrote ${out}`);
  } finally { server.close(); server.closeAllConnections(); rmSync(folder, { recursive: true, force: true }); }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();

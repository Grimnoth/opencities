// The speed test itself, on the Mac mini, in the account `ocspeed`. That account has no sign-in and can't read the other accounts' files.
// It unpacks what GitHub built, lets frames.mjs time it in Chrome's sandbox without a network, and prints only the times. fetch.mjs starts it.
// With `round` it times the daily round of main instead, with the programs in the pack.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HOME = "/Library/OpenCitiesSpeed", LARGEST = 4e9, RUNS = 5;
/** The parts of a report by frames.mjs that count: one number for each visit, main in `a` and the branch in `b`. */
export function timesOf(results) {
  const places = {};
  for (const { place, side, visits } of results) {
    const parts = (places[place] ??= { place, parts: {} }).parts, put = (name, list) => { (parts[name] ??= {})[side] = list; };
    put("opens", visits.map((v) => v.opens));
    put("freeze", visits.map((v) => v.freeze));
    for (const name of Object.keys(visits[0].parts)) put(name, visits.map((v) => v.parts[name].middle));
  }
  return Object.values(places);
}

/** What the list of a zip says it holds, in bytes. */
export const sizeOf = (list) => Number(/^\s*(\d+)\s.*\bfiles?\s*$/m.exec(list.trimEnd().split("\n").at(-1))?.[1] ?? NaN);

function main() {
  const zip = join(HOME, "in/bundle.zip"), work = join(process.env.HOME, "work"), out = join(process.env.HOME, "frames.json");
  rmSync(work, { recursive: true, force: true });
  rmSync(out, { force: true });
  mkdirSync(work, { recursive: true });
  try {
    const size = sizeOf(execFileSync("/usr/bin/unzip", ["-l", zip], { encoding: "utf8", maxBuffer: 1 << 26 }));
    if (!(size < LARGEST)) throw new Error("The files are too large");
    execFileSync("/usr/bin/unzip", ["-q", zip, "-d", work], { timeout: 300_000 });
    const plan = JSON.parse(readFileSync(join(work, "plan.json"), "utf8")), env = { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR, PLAYWRIGHT_BROWSERS_PATH: join(HOME, "browsers"), OUT: out };
    if (process.argv[2] === "round") {
      execFileSync(process.execPath, [join(work, "site/scripts/round.mjs")], { stdio: ["ignore", 2, 2], env: { ...env, COMMIT: plan.commit, MACHINE: "mac-mini" } });
      return console.log(JSON.stringify({ timings: JSON.parse(readFileSync(out, "utf8")).timings }));
    }
    const { base, places, walk, night } = plan;
    if (!Array.isArray(places) || !places.length || places.length > 4 || !places.every((p) => /^[a-z]{2}\/[a-z0-9-]+$/.test(p))) throw new Error("The plan has wrong places");
    // Nothing that frames.mjs says goes to the answer, only to the log.
    execFileSync(process.execPath, [join(dirname(fileURLToPath(import.meta.url)), "../frames.mjs"), ...places], {
      stdio: ["ignore", 2, 2],
      env: { ...env, A: join(work, "a"), B: join(work, "b"), AVATARS: join(HOME, "avatars"), RUNS: String(RUNS), ...(walk === true && { WALK: "1" }), ...(night === true && { NIGHT: "1" }) },
    });
    console.log(JSON.stringify({ base, night: night === true, places: timesOf(JSON.parse(readFileSync(out, "utf8")).results) }));
  } finally { rmSync(work, { recursive: true, force: true }); }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();

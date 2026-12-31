// Looks at the map of a new place before a person does, with scene-check.mjs, and adds what it finds to Claude's review.
// A likely fault, such as a landmark under the ground, goes back to the author. A warning is only for the reviewer, because about half of the good places have one.
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const CHECK = fileURLToPath(new URL("scene-check.mjs", import.meta.url));
/** The settings that git and gh need, also behind a proxy. */
const NEEDS = /^(PATH|HOME|GH_TOKEN|GIT_SSL_CAINFO|SSL_CERT_(FILE|DIR)|(HTTPS?|NO)_PROXY)$/i;
/** How many findings of a place the comment names. */
const SHOWN = 8;

/** Whether a pull request may bring a new place. A list that isn't whole may leave out the file that says so. */
export const mayAddPlace = (files, all) => !all || files.some((f) => /^places\/[^/]+\/[^/]+\/place\.json$/.test(f.filename) && f.status === "added");

/** Runs the check on the new places alone, because one pull request can also change hundreds of others. It is a program of its own, which gets none of our keys, and is stopped after three minutes: a map can be made to take forever. */
async function lookAt(number, sha, env = process.env) {
  const { stdout } = await promisify(execFile)(process.execPath, [CHECK, String(number), "--head", sha, "--new", "--json", "-"], { timeout: 180_000, killSignal: "SIGKILL", maxBuffer: 1 << 26, env: Object.fromEntries(Object.entries(env).filter(([k]) => NEEDS.test(k))) })
    // It also ends badly when one of several places couldn't be read, and then it still says what it found.
    .catch((e) => { if (e.stdout && !e.killed) return e; throw e; });
  return JSON.parse(stdout);
}

/** One look at a time. Reviews run side by side in one folder, and git can't fetch two pull requests into it at once: the second one fails on a lock. */
export function inTurn(look) {
  let last = Promise.resolve();
  return (...of) => { const mine = last.then(() => look(...of)); last = mine.catch(() => {}); return mine; };
}
const lookInTurn = inTurn(lookAt);

/** What the check says about the new places of a pull request: `faults` for the author, and `notes` for the reviewer. */
export async function mapRead(number, sha, files, all, look = lookInTurn) {
  if (!mayAddPlace(files, all)) return { faults: [], notes: [] };
  let places;
  try { places = (await look(number, sha)).places.filter((p) => p.new); } catch (e) {
    console.log(`No look at the map: ${e.killed ? "it took too long" : e.message}`);
    return { faults: [], notes: ["The map check couldn't run, so please look for buildings in the air, in the ground and in water yourself."] };
  }
  const told = (f) => `${f.name ?? f.id ?? "a building"}${f.at ? ` at ${f.at.join(", ")}` : ""} ${f.text}`, faults = [], notes = [];
  for (const { place, findings, problem } of places) {
    if (problem) { notes.push(`The map check couldn't read ${place}: ${problem}.`); continue; }
    const of = (severity) => { const l = findings.filter((f) => f.severity === severity), more = l.length - SHOWN; return l.length ? `${l.slice(0, SHOWN).map(told).join("; ")}${more > 0 ? `; and ${more} more` : ""}` : null; }, wrong = of("error"), odd = of("warning");
    if (wrong) faults.push({ file: `${place}/scene.json`, problem: `The map check found what is most likely a fault: ${wrong}.`, change: "Look at each spot on the running site and correct it. If one is right as it is, say why here, and a person decides." });
    if (odd) notes.push(`Worth a look on the map of ${place}: ${odd}.`);
  }
  return { faults, notes };
}

/** Adds the likely faults to a review's answer. They stop the pull request, whatever Claude said about the rest. */
export const withMap = (answer, { faults }) => (faults.length ? { ...answer, verdict: "stop", findings: [...faults, ...answer.findings] } : answer);

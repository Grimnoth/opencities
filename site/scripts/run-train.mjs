// The three jobs of a merge train, for .github/workflows/train.yml and its two lanes. The rules are in train.mjs, and docs/reviewing.md explains them.
//   node site/scripts/run-train.mjs compose          joins whatever is ready, and gives the train to the next jobs
//   node site/scripts/run-train.mjs confirm FOLDER   builds the train of TRAIN again in that folder, and refuses unless it is the same one
//   node site/scripts/run-train.mjs land [--go]      asks everything again and says what would go on main. Only --go pushes it
// Everything here runs the code on main. The files of a pull request are only read, and never run.
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { TRAIN, OWNER, ask, askAll, broken, forTrain, label, mergers, minutesLeft, placesAt, push, readOne, readPull, smallOnes, still, thankFor } from "./auto-merge.mjs";
import { rulesOnce } from "./by-rule.mjs";
import { must, REPO, run } from "./pull-request.mjs";
import { textBetween } from "./only-text.mjs";
import { thank } from "./thank.mjs";
import { isMain, mainChecks, newestFirst } from "./release.mjs";
import { blame, fullFor, mends, noteOf, standing } from "./take-back.mjs";
import { failsAlone } from "./alone.mjs";
import { alsoChanged, confirm, git, historyOf, isBack, joinCars, joinsAs, keyOf, laneOf, LANES, makeTrain, nameOf, readTrain, MOST, waitsFor } from "./train.mjs";

/** The lane whose train this is. The two never wait for each other. */
const LANE = LANES.find((l) => l === process.env.LANE) ?? null;
const HERE = process.env.GITHUB_RUN_ID ? `https://github.com/${REPO}/actions/runs/${process.env.GITHUB_RUN_ID}` : "", LAND = process.env.TRAINS?.toLowerCase() === "land";
/** Whether the repository variable TAKE_BACK is on. Without it, no pull request that takes something back lands, even one opened before it was switched off. */
const taking = () => process.env.TAKE_BACK?.toLowerCase() === "on", OFF = "taking changes back is switched off";
const EVERY = /^\d{1,4}$/.test(process.env.TRAIN_MINUTES ?? "") ? Number(process.env.TRAIN_MINUTES) : 60;
/** What this job said about its train, and why each pull request stays out, for the page /dev/merge-queue. */
const notes = [], reasons = new Map(), later = [];
const staysOut = (number, why, words = "stays out") => { reasons.set(number, why); say(`- #${number} ${words}: ${why}`); };
/** That as one line of JSON. The job shows it as a notice, which anybody can read from GitHub as an annotation of the job, so no job needs a right to write. Titles and other words of a pull request can't end the line or start another command. */
export function noticeOf({ job, lane, notes: said, reasons: out, later: next = [] }) {
  const short = (t) => t.replace(/\p{Cc}+/gu, " ").slice(0, 300), text = JSON.stringify({ v: 1, job, lane, notes: said.slice(-5).map(short), out: [...out].slice(0, 100).map(([number, why]) => ({ number, why: short(why) })), later: next.slice(0, 100).map(({ number, why }) => ({ number, why })) });
  return `::notice title=Merge train::${text.replaceAll("%", "%25")}`;
}
/** Says it in the log and in the summary of the run. */
const say = (words) => { const line = words.replace(/\p{Cc}+/gu, " "); if (!line.startsWith("- ")) notes.push(line); console.log(line); if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n`); };
const give = (values) => { for (const [k, v] of Object.entries(values)) if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`); };
const newest = async (cwd) => { await git(cwd, "fetch", "-q", "--no-tags", "origin", "+refs/heads/main:refs/remotes/origin/main"); return git(cwd, "rev-parse", "refs/remotes/origin/main"); };

/** Whether main's own workflow ran it. A pull request that changes the workflow can start one of the same name. */
export const ours = (r) => r.checkSuite?.branch?.name === "main" && ["push", "schedule", "workflow_run", "workflow_dispatch"].includes(r.checkSuite.workflowRun?.event);
/** What the trains of this lane did within the last day, newest first. Until January 2027 that includes those from before there were lanes. Only runs with a train have more than five jobs, so only those are read in full, because every answer counts toward GitHub's limit. Ten at a time: GitHub gives up on a question after about 10 seconds, and 29 trains at once took longer. */
async function history() {
  const trains = [], runs = [], day = Date.now() - 86_400_000;
  for (const file of [LANE && `${LANE}-lane`, "auto-merge"].filter(Boolean)) for (let after = "null", left = 50; after && left; left--) {
    const { resource } = await askAll(`resource(url: "https://github.com/${REPO}/actions/workflows/${file}.yml") { ... on Workflow { runs(first: 100, after: ${after}) { nodes { createdAt updatedAt checkSuite { id branch { name } workflowRun { event } checkRuns { totalCount } } } pageInfo { hasNextPage endCursor } } } }`);
    if (!resource?.runs) throw new Error("GitHub didn't say what earlier trains did.");
    const recent = resource.runs.nodes.filter((r) => Date.parse(r.createdAt) > day);
    trains.push(...recent.filter((r) => ours(r) && r.checkSuite.checkRuns.totalCount > 5));
    after = recent.length === resource.runs.nodes.length && resource.runs.pageInfo.hasNextPage ? JSON.stringify(resource.runs.pageInfo.endCursor) : null;
  }
  trains.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  for (let i = 0; i < trains.length; i += 10) {
    const some = trains.slice(i, i + 10), { nodes } = await askAll(`nodes(ids: ${JSON.stringify(some.map((r) => r.checkSuite.id))}) { ... on CheckSuite { checkRuns(first: 20) { nodes { name conclusion steps(first: 12) { nodes { name conclusion } } } } } }`);
    runs.push(...some.map((r, n) => ({ at: Date.parse(r.updatedAt), checks: (nodes[n]?.checkRuns.nodes ?? []).map((c) => ({ ...c, steps: c.steps?.nodes })) })));
  }
  return historyOf(runs);
}
/** The newest clear answer of the checks on main itself, from the runs that a push to main starts and from the full checks before a release. The very newest commit is usually still being checked, so an older answer counts until then: "success", "failure" or undefined. */
export const mainSays = (runs) => runs.filter((r) => isMain(r) && /^(success|failure)$/.test(r.conclusion)).sort(newestFirst)[0]?.conclusion;
const RED = "the checks on main itself fail", readBack = async (number) => (await ask(`pullRequest(number: ${number}) { body state isDraft baseRefName lastEditedAt headRefName headRefOid labels(first: 100) { nodes { name } } author { __typename login } }`)).pullRequest;
/** While the checks on main fail, a train may carry only the pull request that takes back the merge that broke them, and nothing with it, so main can work again. It lands only on the version of main that it was checked on, so `moved` stops it. Null when `cars` is just that, or why not.
 *  What it let through goes into `grant`, with the main it was asked on as `base`, and only that lets `stands` push while main fails. `read` and `found` are only for the tests. */
export async function whileRed(cwd, cars, { moved = false, read = readBack, found = () => blame(cwd), on = taking(), grant = {}, base = null, ...who } = {}) {
  if (cars.length !== 1) return RED;
  if (!on) return `${RED}, and ${OFF}`;
  if (moved) return `${RED}, and main moved after #${cars[0].number} was checked on it, so the next train checks it again`;
  const pr = await read(cars[0].number), why = pr?.headRefOid !== cars[0].sha ? "it has just changed" : await mends(cwd, pr, await found().catch(() => null), who);
  if (why) return `${RED}, and #${cars[0].number} can't mend them: ${why}`;
  const note = noteOf(pr.body);
  Object.assign(grant, { number: cars[0].number, sha: cars[0].sha, run: note.run, attempt: note.attempt, base, branch: pr.headRefName, body: pr.body });
  return null;
}

const PASS = "the checks on main pass now, so nothing needs taking back";
/** What the checks on main allow these cars, from their newest clear answer `main`. A pull request that takes something back goes only while the failure that it mends still stands. */
export const byMain = async (cwd, cars, main, at = {}) => main === "success" ? (cars.some(isBack) && `${PASS}, and ${cars.filter(isBack).map((c) => `#${c.number}`).join(", ")} would take a change back`) || null : main ? await whileRed(cwd, cars, at) : "the checks on main gave no answer yet";
const mainRuns = () => mainChecks();
/** Asked last, right before the push, because each can change while the others are asked: the failed check that a take-back mends is still that very attempt, finished and failed, too many were not taken back meanwhile, and the newest clear answer of the checks on main still fails for a take-back and passes for anything else. From that same last list of the checks on main, the failed check that a take-back mends must still be the first failure after the newest pass, at that attempt, so a rerun started meanwhile, or a newer version that passed, stops it even when a later one fails too. Every car is read, so a branch with another name can't slip past, and one that was closed, made a draft or got the label "hold" meanwhile lands nothing. While main fails, only `grant`, what `whileRed` let through on the main `base` in this same try, may go. Null when all of it stands, or why not. The other options are only for the tests. */
export async function stands(cars, { grant = null, base = null, read = readBack, runOf = async (id) => JSON.parse(await must("gh", ["api", `repos/${REPO}/actions/runs/${id}`])), halt = () => broken(), cap = (pr, c) => fullFor(pr.author?.login, c.number), runsOf = mainRuns, first = () => standing(process.cwd()), on = taking() } = {}) {
  // Only what `whileRed` let through in this same try may land while main fails. Nothing in a pull request's own text counts for that, as somebody can change it.
  if (grant && (cars.length !== 1 || cars[0].number !== grant.number || cars[0].sha !== grant.sha || !base || grant.base !== base)) return `#${grant.number} changed after it was checked`;
  const back = [];
  for (const c of cars) {
    const pr = await read(c.number).catch(() => null);
    if (!pr) return `GitHub couldn't say whether #${c.number} takes a change back`;
    if (!c.sha || pr.headRefOid !== c.sha) return `#${c.number} changed after it was checked`;
    if (pr.state !== "OPEN" || pr.isDraft !== false || pr.baseRefName !== "main" || !Array.isArray(pr.labels?.nodes) || pr.labels.nodes.some((l) => l.name === "hold")) return `#${c.number} was closed or put on hold after it was checked`;
    if (!grant && !noteOf(pr.body ?? "") && !isBack(c) && !pr.headRefName?.startsWith("take-back/")) continue;
    back.push(`#${c.number}`);
    if (!on) return `${OFF}, and #${c.number} would take a change back`;
    if (!grant) continue;
    if (pr.lastEditedAt !== null || pr.headRefName !== grant.branch || pr.body !== grant.body) return `#${c.number} changed after it was checked`;
    const r = await runOf(grant.run).catch(() => null);
    if (!r || r.id !== grant.run || r.run_attempt !== grant.attempt || r.status !== "completed" || r.conclusion !== "failure") return `the failed check that #${c.number} mends doesn't stand as it was any more`;
    const most = await Promise.resolve().then(() => cap(pr, c)).catch(() => "GitHub couldn't say how many were taken back within a day");
    if (most) return `#${c.number} has to wait: ${most}`;
  }
  const stop = await Promise.resolve().then(halt).catch(() => "GitHub couldn't say how many were taken back");
  if (stop) return stop.replace(/\.$/, "");
  // Main and its pushes are read before the list of checks, which comes last, so nothing can change between that list and the answer.
  const judge = grant ? await Promise.resolve().then(first).catch(() => null) : null;
  const runs = await runsOf().catch(() => null), now = Array.isArray(runs) ? mainSays(runs) : undefined;
  const blocked = judge && Array.isArray(runs) ? await judge(runs).catch(() => null) : null;
  if (grant && (blocked?.id !== grant.run || blocked.attempt !== grant.attempt)) return `the failed check that #${grant.number} mends doesn't stand as it was any more`;
  if (back.length) return now === "failure" && grant ? null : `${now === "success" ? PASS : now === "failure" ? "nothing that was checked in this try lets it mend them" : "GitHub couldn't say whether the checks on main still fail"}, and ${back.join(", ")} would take a change back`;
  return now === "success" ? null : now ? RED : "the checks on main gave no answer now";
}

/** Why no train with these cars may leave or land now, or null. Every push to main builds the site, so trains keep the owner's limit too. Once the site follows the branch "release", TRAIN_MINUTES can be 0. */
async function mainStops(cwd, cars, at) {
  const halt = await broken(cwd);
  if (halt) return halt.replace(/\.$/, "");
  let wait = LAND ? await minutesLeft(cwd, Date.now(), EVERY) : 0;
  // A train of the other lane may just have landed. This one is checked already, so it waits these few minutes instead of being lost.
  if (at?.landing && wait > 0 && wait <= 5) { await new Promise((done) => setTimeout(done, wait * 60_000)); wait = await minutesLeft(cwd, Date.now(), EVERY); }
  if (wait) return `main was updated less than ${EVERY} minutes ago, and it has to wait ${wait} more`;
  return await byMain(cwd, cars, mainSays(await mainRuns()), at);
}

async function compose(cwd) {
  give({ cars: "" });
  // Who may clear comes from the main that this train starts from, and again from the one it lands on.
  let ready = [];
  const base = await newest(cwd), places = await placesAt(base, cwd), table = () => mergers(base, cwd), rules = rulesOnce(table, ask);
  for (const number of await smallOnes({ trains: true, rules })) {
    // Who cleared it may clear exactly what joining it changes, from git, as landing asks. GitHub lists at most 60 files, and never where a renamed one was.
    const p = await readOne(number, async (n) => {
      const { sha, changed } = await joinsAs(cwd, base, n), lane = laneOf({ changed }, places);
      // Most are in the slow lane, so the fast one doesn't ask GitHub about them.
      if (LANE === "fast" && lane !== LANE) return { number: n, lane };
      const r = await forTrain(n, table, changed, { main: base, cwd, rules });
      return { ...r, lane: laneOf({ changed, back: r.back }, places), ...(r.sha === sha ? {} : { why: "it has just changed" }) };
    });
    if (LANE && p.lane && p.lane !== LANE) continue;
    if (p.why) staysOut(number, p.why, "waits for a person"); else ready.push(p);
    if (p.kinds && !p.why) say(`- #${number} is ready by itself, because people chose that for its kind: ${p.kinds.join(", ")}`);
  }
  if (!ready.length) return say(`Nothing is ready${LANE ? ` in the ${LANE} lane` : ""}, so no train leaves.`);
  let stops = await mainStops(cwd, ready);
  // While main fails, only the pull request that takes back what broke it may leave, alone.
  if (stops?.startsWith(RED) && ready.length > 1) for (const p of ready.filter((p) => /\/take-back\/\d+$/.test(p.from))) if (!(await mainStops(cwd, [p]))) { ready = [p]; stops = null; say(`The checks on main fail, so only #${p.number} leaves: it takes back the merge that broke them.`); break; }
  // Once main passes, nothing needs taking back, and the others may go without it.
  if (stops?.startsWith(PASS)) { for (const p of ready.filter(isBack)) staysOut(p.number, PASS); ready = ready.filter((p) => !isBack(p)); stops = ready.length ? await mainStops(cwd, ready) : "nothing else is ready"; }
  if (stops) return say(`No train leaves: ${stops}.`);
  const before = await history();
  // A train that only reports lands nothing, so the same ones would be checked again and again.
  if (!LAND) ready = ready.filter((p) => { const seen = before.find((t) => t.cars.includes(keyOf(p)))?.result === "passed"; if (seen) say(`- #${p.number} passed in its last train, and trains only report for now`); return !seen; });
  const waits = LANE === "slow" && ready.length ? waitsFor(ready, before) : null;
  if (waits) { for (const { number } of ready) later.push({ number, why: "the slow lane waits for more" }); return say(`No train leaves the slow lane yet: ${waits}.`); }
  // What a person cleared is held to the files that git, not GitHub, lists for it, and those may only become ordinary files or programs, or go.
  const make = (cars) => makeTrain(cwd, { base, ready: cars.map(({ number, sha, title, from, files, cleared, back }) => ({ number, sha, title, from, ...(cleared ? { cleared } : { files, back }) })), history: before, at: Math.floor(Date.now() / 1000) });
  const alone = new Map(), tried = new Set();
  let made = await make(ready);
  // Each is checked once by itself, on the main that the train starts from, so one that a new rule stops doesn't take the others with it.
  for (let fresh; (fresh = (made.train?.cars ?? []).filter((c) => !tried.has(c.number))).length;) {
    for (const c of fresh) tried.add(c.number);
    const bad = await failsAlone(cwd, base, fresh, say);
    if (!bad.size) break;
    for (const [number, why] of bad) alone.set(number, why);
    made = await make(ready.filter((p) => !alone.has(p.number)));
  }
  const { train } = made, out = new Map([...alone, ...made.out]);
  for (const [number, why] of out) staysOut(number, why, "stays out of this train");
  if (!train) return say("Nothing is left, so no train leaves.");
  for (const { number } of ready) if (!out.has(number) && !train.cars.some((c) => c.number === number)) later.push({ number, why: train.cars.length >= MOST ? "the train is full" : "it goes in a train of its own group, because one of them failed" });
  if (later.length) say(`Ready too, but they go in a later train: ${later.map((p) => `#${p.number}`).join(", ")}`);
  say(`A train of ${train.cars.length} leaves from ${train.base.slice(0, 12)} as ${train.tip.slice(0, 12)}: ${train.cars.map((c) => `#${c.number}`).join(", ")}`);
  give({ train: JSON.stringify(train), cars: nameOf(train.cars), text: await textBetween(cwd, train.base, train.tip) });
}

/** The cars of a checked train that still fit on a newer `main`, joined to it, and why each of the others stays out. `first` is what each changed when it was checked.
 *  Every file has to be the same as then. Main can hold it unchanged and still give git another starting point, so the results are compared too. That also leaves out one that shares a file with another that stays out. */
async function fitting(cwd, train, main, first) {
  const out = new Map();
  for (let stays = train.cars; ; ) {
    const joined = stays.length ? await joinCars(cwd, { ...train, cars: stays, base: main, moved: true }) : null;
    for (const [n, why] of joined?.out ?? []) out.set(n, why);
    if (!joined?.out.size) for (const [n, now] of joined?.changed ?? []) {
      const files = [...first.get(n), ...now], twice = await alsoChanged(cwd, train.base, main, files) ?? await alsoChanged(cwd, train.tip, joined.train.tip, files);
      if (twice) out.set(n, `${twice} changed there too`);
    }
    const left = stays.filter((c) => !out.has(c.number));
    if (left.length === stays.length) return { joined, stays, out };
    stays = left;
  }
}

/** Puts a checked train on main, or only says that it would. Every rule is asked again right before each push. One that no longer holds stops all of it, because what is left was never checked without it.
 *  When main moved, the same versions join the newest main and land if they still fit (Andy, December 28, 2026). That exact mix is checked on main afterwards, not before, and no train lands while those checks fail.
 *  One that no longer joins, or whose file changed on main too, stays out, and the others land without it, because one merge by hand would otherwise throw away the work of a whole train.
 *  Nobody has checked those two edits together, so the next train does. Any other reason to wait still stops all of it.
 *  `why` asks about one car, with what joining it changes on main and "Who can merge" as it is on the main that the push goes onto, and `before`, the train up to that car, so a car that a person read waits once an earlier one changed its files.
 *  It also gets `rules`, what people chose for each kind, which every try asks anew and once for all cars.
 *  Gives the merge of each number that landed, or null when nothing went in. */
export async function land(cwd, train, { go = false, why = (c, changed, main, before, alone, rules) => still(c, changed, (n, files) => forTrain(n, () => mergers(main, cwd), files, { main: before, cwd, rules }), alone), warm = async (_) => {}, stops = mainStops, last = stands, tell = say } = {}) {
  const first = await confirm(cwd, train);
  const later = (reason) => { tell(`Nothing landed: ${reason}. The next train tries again.`); return null; };
  // The files are read first, so that the questions right before the push take a moment.
  await Promise.all(train.cars.map((c) => warm(c)));
  let base = null, tip = null, cars = train.cars;
  for (let left = 4; ; left--) {
    const main = await newest(cwd);
    // A push can work even when its answer gets lost.
    if (tip && (await run("git", ["merge-base", "--is-ancestor", tip, main], { cwd })).ok) break;
    if (main === base) throw new Error("The push didn't work, and main didn't move.");
    if (!left) return later("main kept moving during the push");
    const { joined, stays, out } = main === train.base ? { joined: { train, changed: first }, stays: train.cars, out: new Map() } : await fitting(cwd, train, main, first);
    for (const [n, r] of out) reasons.set(n, r);
    const missed = [...out].map(([n, r]) => `#${n} stays out because ${r}`).join(", ");
    if (!stays.length) return later(`main moved, and ${missed}`);
    cars = stays;
    const list = cars.map((c) => `#${c.number}`).join(", ");
    // What may land while main fails is asked afresh in every try, on this very main.
    const grant = {}, halt = await stops(cwd, cars, { landing: true, moved: main !== train.base || joined.train.tip !== train.tip, base: main, grant });
    if (halt) return later(halt);
    const steps = [main, ...(await git(cwd, "rev-list", "--first-parent", "--reverse", `${main}..${joined.train.tip}`)).split("\n")];
    const rules = rulesOnce(() => mergers(main, cwd), ask);
    const waiting = (await Promise.all(cars.map(async (c, i) => [c.number, await why(c, joined.changed.get(c.number), main, steps[i], train.cars.length === 1, rules)]))).filter(([, r]) => r);
    if (waiting.length) { for (const [n, r] of waiting) reasons.set(n, r); return later(waiting.map(([n, r]) => `#${n} has to wait because ${r}`).join(", ")); }
    const gone = await last(cars, { grant: grant.number ? grant : null, base: main });
    if (gone) return later(gone);
    const mix = main === train.base ? "exactly as it was checked" : `on ${main.slice(0, 12)}, because main moved. The checks on main will say whether that mix works${missed && `. ${missed}, and the next train checks it`}`;
    if (!go) { tell(`This train would land now as ${joined.train.tip.slice(0, 12)}: ${list}, ${mix}. Trains only report for now, so nothing was pushed.`); return null; }
    base = main; tip = joined.train.tip;
    const r = await push(cwd, main, tip);
    if (r.ok) { tell(`Pushed ${tip.slice(0, 12)} ${mix}.`); break; }
    console.log(`The push didn't work: ${r.out.split("\n")[0]}`);
  }
  const merges = (await git(cwd, "rev-list", "--first-parent", "--reverse", `${base}..${tip}`)).split("\n");
  return new Map(cars.map((c, i) => [c.number, merges[i]]));
}

async function finish(cwd, go) {
  const train = readTrain(process.env.TRAIN), rules = rulesOnce(() => mergers("HEAD", cwd), ask), merged = await land(cwd, train, { go, warm: (c) => readOne(c.number, (n) => readPull(n, { quick: true, rules, cwd })) });
  if (!merged) return;
  const landed = train.cars.filter((c) => merged.has(c.number));
  say(`A train landed ${landed.map((c) => `#${c.number}`).join(", ")} on main with one push.`);
  const note = `${TRAIN} ${HERE}`.trim();
  // A label comes first, because it is what counts how many were taken back. What fails here, `auto-merge.mjs --thanks` does later.
  for (const { number } of landed) await label(number);
  for (const { number, sha } of landed) {
    const login = (await ask(`pullRequest(number: ${number}) { author { login } }`)).pullRequest.author?.login;
    if (login && login !== OWNER) await thankFor(number, login, merged.get(number), sha, note);
    else console.log(`#${number} ${await thank({ number: String(number), user: login ?? "", own: note, me: "github-actions", cwd })}`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [what, folder] = process.argv.slice(2), cwd = process.cwd();
  // Said even when the job fails halfway, because then somebody wants to know why.
  try {
    if (what === "compose") await compose(cwd);
    else if (what === "confirm" && folder) { await confirm(folder, readTrain(process.env.TRAIN)); console.log("It is the same train."); }
    else if (what === "land") await finish(cwd, process.argv.includes("--go") && LAND);
    else throw new Error("Say compose, confirm FOLDER or land.");
  } finally { if (process.env.GITHUB_ACTIONS && (notes.length || reasons.size)) console.log(noticeOf({ job: what, lane: LANE, notes, reasons, later })); }
}

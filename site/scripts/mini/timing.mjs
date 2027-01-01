import { draws, MOST_TIMED } from "../speed-plan.mjs";
import { place } from "./request.mjs";

const workflow = ".github/workflows/frames.yml";
// Protect the answer, counting harness, imports and installation. lean decides
// what is counted. prepare.mjs, place.mjs, builder and engine are measured,
// not trusted tools, except for modules directly in the tools' import graph.
const inputs = new Set([
  workflow, "site/scripts/prepare-both.sh", "package.json", "package-lock.json", "npm-shrinkwrap.json", ".npmrc",
  "site/package.json", "packages/opencities/package.json", "live/package.json",
  "packages/opencities/src/changed.mjs", "packages/opencities/src/builder/languages.mjs",
  "packages/opencities/src/engine/sea.mjs",
  ...["speed-plan", "frames-bundle", "frames", "frame-sandbox", "frame-stats", "new-shaders", "lean", "check-neighbors"].map((name) => `site/scripts/${name}.mjs`),
]);
const needs = (why) => ({ state: "needs a reason", why });
const timestamp = (s) => typeof s === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s) ? Date.parse(s) : NaN;
const pending = (status) => ["queued", "in_progress", "waiting", "pending", "requested"].includes(status);

function newest(runs) {
  if (!Array.isArray(runs) || !runs.length) return;
  for (const entry of runs) {
    const run = entry?.run;
    if (!Number.isFinite(timestamp(run?.created_at)) || !Number.isSafeInteger(run.run_attempt) || run.run_attempt < 1) return;
  }
  const created = runs.reduce((max, { run }) => Math.max(max, timestamp(run.created_at)), -Infinity);
  const latest = runs.filter(({ run }) => timestamp(run.created_at) === created);
  // Attempt numbers order reruns, never separate runs created in the same second.
  if (latest.some(({ run }) => run.id !== latest[0].run.id)) return;
  const [first, second] = latest.sort((a, b) => b.run.run_attempt - a.run.run_attempt);
  if (first.run.run_attempt !== second?.run.run_attempt) return first;
}

/**
 * For one validated opening job. The caller supplies the current PR, all files,
 * and all Frames pull_request runs for B as { run, jobs, checkId, annotations }.
 * Only the newest needs job and notice data; never fall back to an older answer.
 * mergeBase is independently resolved from main and B, not the requested A.
 * openHeads counts all open PRs with head B across branches and forks.
 * lastBaseChange is the latest timestamp across BaseRefChangedEvent and
 * AutomaticBaseChangeSucceededEvent, null only when GitHub confirmed neither.
 * Frames selects work for B, not evidence about the requested baseline A.
 * A decision is not permission to run: writer and fork approval apply to every kind.
 */
export function timing({ pr, b }, job, { pull, openHeads, lastBaseChange, mergeBase, files, runs } = {}) {
  if (job.kind !== "opening") throw Error("Expected an opening job");
  if (job.reason) return { state: "time", measure: job.measure, places: job.places, walk: job.walk ?? false, night: job.night ?? false, reason: job.reason.trim() };
  if (!pr || pull?.number !== pr || pull.state !== "open" || pull.base?.ref !== "main" || pull.head?.sha !== b) return needs("Not the current pull request head");
  if (openHeads !== 1) return needs("No unique open pull request for this head");
  if (!Array.isArray(files) || files.length !== pull.changed_files || new Set(files.map((f) => f?.filename)).size !== files.length) return needs("Incomplete changed files");
  for (const file of files) {
    if (!file?.filename || typeof file.filename !== "string" ||
        ((file.status === "renamed" || file.previous_filename !== undefined) && (!file.previous_filename || typeof file.previous_filename !== "string"))) return needs("Incomplete changed files");
    if (inputs.has(file.filename) || inputs.has(file.previous_filename)) return needs("The pull request changes the speed check");
  }
  const latest = newest(runs);
  if (!latest) return needs("No unique newest Frames run");
  const { run, jobs, checkId, annotations } = latest;
  if (run.path !== workflow || run.event !== "pull_request" || run.head_sha !== b || !Number.isSafeInteger(run.id) ||
      !pull.head.repo?.id || run.head_repository?.id !== pull.head.repo.id ||
      !pull.head.ref || run.head_branch !== pull.head.ref || !Array.isArray(run.pull_requests) ||
      run.pull_requests.length > 1 || (run.pull_requests.length && run.pull_requests[0]?.number !== pr)) return needs("No matching Frames run");
  if (!Array.isArray(jobs)) return needs("Missing jobs for the newest run");
  const answers = jobs.filter((j) => j?.name === "Speed test needed?");
  // GitHub may not list the answer until plan and counts have finished.
  if (!answers.length && pending(run.status)) return { state: "waiting for the check", run: run.id };
  const [answer] = answers;
  if (answers.length !== 1 || answer.head_sha !== b || answer.run_id !== run.id || answer.run_attempt !== run.run_attempt ||
      !Number.isSafeInteger(answer.id)) return needs("No unique speed check");
  if (pending(answer.status)) return { state: "waiting for the check", run: run.id };
  if (answer.status !== "completed" || answer.conclusion !== "success" || answer.id !== checkId) return needs("No successful speed check");
  // GitHub rebuilds run.pull_requests at read time and omits forks. Only the
  // answer job's comparison notice records which diff the decision describes.
  const named = (title) => Array.isArray(annotations) ? annotations.filter((a) => a?.title === title && a.annotation_level === "notice") : [];
  const comparison = named("Speed comparison");
  if (!comparison.length) return needs("the check didn't record what it compared");
  if (typeof mergeBase !== "string" || !/^[0-9a-f]{40}$/.test(mergeBase) || comparison.length !== 1 ||
      comparison[0].message !== `${pr} main ${mergeBase} ${b}`) return needs("No matching speed comparison");
  const notices = named("Speed test");
  if (notices.length !== 1 || typeof notices[0].message !== "string") return needs("No unique speed notice");
  const { message } = notices[0];
  if (message === "No speed test needed") {
    const record = run.pull_requests[0];
    if (pull.base.repo?.id !== pull.head.repo.id || record?.base?.ref !== "main" || record.base.repo?.id !== pull.head.repo.id || record.head?.sha !== b) {
      return needs("Missing same-repository association");
    }
    if (!(lastBaseChange === null || timestamp(lastBaseChange) < timestamp(run.created_at))) {
      return needs("Missing or changed base history");
    }
    // Rely on base history and a unique open head, plus this partial guard:
    // draws cannot see a jump in counts.
    if (files.some((f) => draws(f.filename) || (f.previous_filename && draws(f.previous_filename)))) return needs("Drawing code changed");
    return { state: "skipped", run: run.id };
  }
  const match = /^Speed test needed in (.+?)(?:, (on foot too(?: and after dark)?|after dark))?$/.exec(message);
  if (!match) return needs("No automatic speed decision");
  const places = match[1].split(", "), how = match[2] ?? "";
  if (places.length > MOST_TIMED || !places.every(place) || new Set(places).size !== places.length) return needs("Invalid speed check places");
  return { state: "time", measure: job.measure, run: run.id, places, walk: how.startsWith("on foot"), night: how.endsWith("after dark") };
}

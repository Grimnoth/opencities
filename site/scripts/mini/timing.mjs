import { MOST_TIMED } from "../speed-plan.mjs";
import { place } from "./request.mjs";

const workflow = ".github/workflows/frames.yml";
// Frames checks out its tools from the proposed change. Include the count,
// preparation and install steps, not the viewer code that they measure.
const inputs = new Set([
  workflow, "site/scripts/prepare-both.sh", "package.json", "package-lock.json", ".npmrc",
  "site/package.json", "packages/opencities/package.json", "live/package.json",
  "packages/opencities/src/changed.mjs", "packages/opencities/src/builder/languages.mjs",
  ...["speed-plan", "frames-bundle", "frames", "frame-sandbox", "frame-stats", "new-shaders", "lean", "check-neighbors",
    "prepare", "place", "scenery", "bring", "maps", "kept", "makers", "joined", "parts", "cities", "shared-decks"].map((name) => `site/scripts/${name}.mjs`),
]);
const needs = (why) => ({ state: "needs a reason", why });

/**
 * For one validated opening job. The caller supplies the current PR, all files,
 * latest Frames run for B, its current attempt's jobs and the answer's annotations.
 * Frames selects work for B, not evidence about the requested baseline A.
 * A decision is not permission to run: writer and fork approval apply to every kind.
 */
export function timing({ pr, b }, job, { pull, files, run, jobs, checkId, annotations } = {}) {
  if (job.kind !== "opening") throw Error("Expected an opening job");
  if (job.reason) return { state: "time", measure: job.measure, places: job.places, walk: job.walk ?? false, night: job.night ?? false, reason: job.reason.trim() };
  if (!pr || pull?.number !== pr || pull.state !== "open" || pull.base?.ref !== "main" || pull.head?.sha !== b) return needs("Not the current pull request head");
  if (!Array.isArray(files) || files.length !== pull.changed_files || new Set(files.map((f) => f?.filename)).size !== files.length) return needs("Incomplete changed files");
  for (const file of files) {
    if (!file?.filename || typeof file.filename !== "string" ||
        (file.status === "renamed" && (!file.previous_filename || typeof file.previous_filename !== "string"))) return needs("Incomplete changed files");
    if (inputs.has(file.filename) || inputs.has(file.previous_filename)) return needs("The pull request changes the speed check");
  }
  if (run?.path !== workflow || run.event !== "pull_request" || run.head_sha !== b || !Number.isSafeInteger(run.id) ||
      !Number.isSafeInteger(run.run_attempt) || !pull.head.repo?.id || run.head_repository?.id !== pull.head.repo.id ||
      !pull.head.ref || run.head_branch !== pull.head.ref || !Array.isArray(run.pull_requests) ||
      (run.pull_requests.length && !run.pull_requests.some((p) => p?.number === pr))) return needs("No matching Frames run");
  if (["queued", "in_progress", "waiting", "pending", "requested"].includes(run.status)) return { state: "waiting for the check", run: run.id };
  if (run.status !== "completed" || run.conclusion !== "success") return needs("Frames did not pass");
  const answers = Array.isArray(jobs) ? jobs.filter((j) => j?.name === "Speed test needed?") : [];
  const [answer] = answers;
  if (answers.length !== 1 || answer.head_sha !== b || answer.run_id !== run.id || answer.run_attempt !== run.run_attempt ||
      !Number.isSafeInteger(checkId) || answer.id !== checkId || answer.conclusion !== "success") return needs("No unique successful speed check");
  const notices = Array.isArray(annotations) ? annotations.filter((a) => a?.title === "Speed test" && a.annotation_level === "notice") : [];
  if (notices.length !== 1 || typeof notices[0].message !== "string") return needs("No unique speed notice");
  const { message } = notices[0];
  if (message === "No speed test needed") return { state: "skipped", run: run.id };
  const match = /^Speed test needed in (.+?)(?:, (on foot too(?: and after dark)?|after dark))?$/.exec(message);
  if (!match) return needs("No automatic speed decision");
  const places = match[1].split(", "), how = match[2] ?? "";
  if (places.length > MOST_TIMED || !places.every(place) || new Set(places).size !== places.length) return needs("Invalid speed check places");
  return { state: "time", measure: job.measure, run: run.id, places, walk: how.startsWith("on foot"), night: how.endsWith("after dark") };
}

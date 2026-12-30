// Says whether a pull request that adds a place, or changes one place, could merge without a person, and every reason it couldn't. It is a trial only: it merges nothing, clears nothing, sets no status or label and writes no comment. See docs/proposals/place-lane.md.
//   node site/scripts/place-lane.mjs 31 32          says it about these pull requests, as they are now
//   node site/scripts/place-lane.mjs --open         about every open one
//   node site/scripts/place-lane.mjs --history 31   for a merged one, with --main a later main (origin/main by default): the first version that would have passed, and what people said and did after it. For the backtest
//   add --json for one line of JSON each, and --main REF for the main to compare with (the checked-out HEAD by default)
// It reads a pull request's files with git as data and never runs or checks them out. It needs a copy of the repository with main's history, which may lack the files' contents.
import { spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { ask, CHECKS, ownReview, ownRuns } from "./auto-merge.mjs";
import { closed } from "./buildings-lane.mjs";
import { UNSURE } from "./clearing.mjs";
import { privateIn } from "./findings.mjs";
import { REPO } from "./pull-request.mjs";

const PLACE = /^places\/([a-z]{2})\/([a-z0-9-]+)\/(.+)$/;
/** The files that `npm run check` knows, as `checkPlace` in packages/opencities/src/check.mjs reads them. Anything else is something no check reads. */
const DATA = /^(?:(?:place|scene|facts|street|furniture|signs|road-facts|about|border|sights|sites|christmas|rails|lifts|postboxes|gardens|stairs|fences|piers|style|lights)\.json|trees\.bin|lights-[a-z]+(?:-small)?\.webp|(?:near|mid|far|beyond)(?:-small)?\.webp|preview(?:-small\.webp|\.jpg)|(?:SOURCES|LESSONS)\.md|(?:buildings|businesses|bridges|models)\/[a-z0-9-]+\.json|near\/[a-z0-9-]+\.bin|interiors\/[a-z0-9-]+\.(?:json|glb))$/;
/** Code that only one place uses, as AGENTS.md prescribes: its file for the builder, and its drawing scripts, which start with its name. */
export const ownCode = (path, country, name) => path === `packages/opencities/src/builder/cities/${country}-${name}.mjs` || new RegExp(`^site/scripts/art/${name}(?:-[a-z0-9-]+)?\\.(?:mjs|json)$`).test(path);
/** Where the checks start. What they import, file by file, is the code that decides the limits. */
const RULES = ["packages/opencities/src/check.mjs", "site/scripts/check-neighbors.mjs"];
/** What the checks read besides code: the workflow, the packages and the data that ships with the code. */
const ALSO = [".github/workflows/check.yml", "packages/opencities/bin/opencities.mjs", "package.json", "package-lock.json", "packages/opencities/package.json", "examples/links.json", ":(glob)packages/opencities/src/**/*.json"];
const FROM = `pull_request /${REPO}/actions/workflows/check.yml`;
const HOME = /\bprivate(ly owned)? (home|house|residence)\b|\bresidence of\b|\bhome of the [\w' -]+ family\b|\blives (here|in this)\b/i;
/** Generated files with no free text that people type. They are read by `npm run check` already, and are the largest. */
const UNREAD = /^places\/[^/]+\/[^/]+\/(?:scene|road-facts|border|sites|rails|trees)\.(?:json|bin)$/;

/** What a machine can't decide about any place, so a person has to, today. */
export const CANT = [
  "how the place looks: floating, sunk or misplaced buildings, blocks across roads or in water, trains or roads through buildings, wrong colours, gaps at a border",
  "whether the sources are right, and whether a height matches its source",
  "whether the opening view and the walk start show the best-known landmark",
  "whether the five landmarks are the ones visitors know best, and whether each page opens and names the right building",
  "whether a detailed model is drawn from an open source and shows nothing invented, such as people or logos",
  "speed in a browser: timings differ from run to run, so no limit on them can be exact",
  "which buildings with an address from the map are or may be homes, whose addresses come out",
  "whether a recent building or statue is protected by copyright where the place is, so it must stay plain",
  "whether a name or a Wikidata number is the right one, and not a neighbouring place's",
];

/** Where a pull request's files are and why that alone needs a person. `files` have a path, a change (ADDED, MODIFIED, DELETED) and a mode. `live(id)` says whether main has that place. */
export function pathReasons(files, live) {
  const reasons = [], inside = files.map((f) => PLACE.exec(f.path)), places = [...new Set(inside.filter(Boolean).map((m) => `${m[1]}/${m[2]}`))];
  if (!files.length) return { reasons: ["it changes no file"] };
  if (places.length !== 1) return { reasons: [places.length ? `it changes ${places.length} places: ${places.slice(0, 4).join(", ")}` : "it changes no place"] };
  const [id] = places, [country, name] = id.split("/"), fresh = !live(id);
  for (const [i, f] of files.entries()) {
    const m = inside[i];
    if (f.path.split("/").some((p) => p === "." || p === "..")) reasons.push(`${f.path} has an odd path`);
    else if (m && !DATA.test(m[3])) reasons.push(`${f.path} is a kind of file that no check reads`);
    else if (!m && !ownCode(f.path, country, name)) reasons.push(`it changes ${f.path}, outside the place`);
    else if (!m && f.change !== "ADDED") reasons.push(`it changes ${f.path}, which other pull requests made`);
    if (f.change !== "DELETED" && f.mode !== "100644") reasons.push(`${f.path} is a link or a program`);
    if (fresh && m && f.change !== "ADDED") reasons.push(`${f.path} is ${f.change.toLowerCase()} in a place that main doesn't have yet`);
    else if (m && f.change === "DELETED") reasons.push(`it deletes ${f.path}, and deletions go to a person`);
  }
  if (fresh && !files.some((f) => f.path === `places/${id}/place.json`)) reasons.push("a new place without place.json");
  const code = files.filter((f, i) => !inside[i] && ownCode(f.path, country, name)).map((f) => f.path);
  // A builder file is imported by every build and every check, so whatever it does runs for every place. A machine can't tell that it only does what it should.
  for (const path of code) reasons.push(`${path} ${path.includes("/builder/") ? "is code that runs in every build and check" : "belongs to a drawing script"}, so a person reads it`);
  return { id, country, name, fresh, code, reasons };
}

/** The box of a builder file for one place, as [south, west, north, east], or null. */
export function boxOf(text) {
  const m = /\bbox:\s*\[\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\]/.exec(text ?? "");
  const box = m?.slice(1).map(Number);
  return box && box.every(Number.isFinite) && box[0] < box[2] && box[1] < box[3] ? box : null;
}
const holds = ([s, w, n, e], [lat, lon]) => lat >= s && lat <= n && lon >= w && lon <= e;
const meet = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
/** Why a new builder file's box doesn't belong to its place alone, or null. `boxes` are main's, by file, and `centers` main's places, by id. */
export function boxReason(text, center, boxes, centers) {
  const box = boxOf(text);
  if (!box) return "its builder file has no box that can be read as four numbers";
  if (!center || !holds(box, center)) return "its builder file's box doesn't hold the place's center";
  const other = Object.entries(centers).find(([, c]) => holds(box, c));
  if (other) return `its builder file's box holds ${other[0]} too`;
  const touched = Object.entries(boxes).find(([, b]) => meet(box, b));
  return touched ? `its builder file's box touches the box of ${touched[0]}` : null;
}

const regionName = (lang, country) => { try { return new Intl.DisplayNames([lang], { type: "region" }).of(country.toUpperCase()); } catch { return null; } };
/** Translations that are the country's name rather than the place's, such as "Singapore" given as the country of Singapore. A landmark may name its country, as a national congress does, so only the place's name counts, and only when the English one has no country in it. */
export function countryNames(place, country) {
  const english = regionName("en", country), names = place?.names;
  if (!names || typeof names !== "object" || (english && String(place.name ?? "").includes(english))) return [];
  return Object.entries(names).flatMap(([lang, said]) => {
    const c = regionName(lang, country);
    said = typeof said === "object" ? said?.name : said;
    if (!c || c === country.toUpperCase() || typeof said !== "string") return [];
    const bare = said.trim().replace(/^(?:the )?(?:country|republic|state) of /i, ""), tail = said.trim().split(/[,，、(（]/).slice(1).map((t) => t.replace(/[)）]/g, "").trim());
    return bare === c || tail.includes(c) ? [`the place's name in "${lang}" is or ends with the country: ${said}`] : [];
  });
}

/** Why the files' contents need a person. `files` have a path and text, the ones that weren't read have none. */
export function dataReasons(files, { id, fresh, author, country, before }) {
  const reasons = [], read = new Map(files.filter((f) => typeof f.text === "string").map((f) => [f.path, f.text])), json = (path) => { try { return JSON.parse(read.get(path)); } catch { return undefined; } };
  const placePath = `places/${id}/place.json`, place = read.has(placePath) ? json(placePath) : undefined;
  if (read.has(placePath) && !place) reasons.push("place.json can't be read");
  if (place) {
    if (fresh && !(Array.isArray(place.maintainers) && place.maintainers.length && place.maintainers.every((m) => m?.toLowerCase() === author?.toLowerCase()))) reasons.push(`"maintainers" isn't only the pull request's author`);
    if (!Array.isArray(place.landmarks) || place.landmarks.length !== 5) reasons.push("place.json doesn't list five landmarks");
    reasons.push(...countryNames(place, country));
    // Another place that shares a style is checked against the places that use it, and "places" only checks the changed ones.
    if (!fresh && before && before.style !== place.style) reasons.push("it changes the place's style, which other places' checks depend on");
  }
  for (const [path, text] of read) {
    if (!path.startsWith("places/")) continue;
    // facts, about and street come from OpenStreetMap through a command, where a shop's own website may be a closed map's page. That isn't a source anyone used.
    const link = !MADE.test(path) && closed(text)[0];
    if (link) reasons.push(`${path} links to a closed map or site: ${link}`);
    if (HOME.test(text)) reasons.push(`${path} may be about a private home`);
    if (!path.endsWith(".json")) continue;
    const data = json(path);
    if (data === undefined) { reasons.push(`${path} can't be read`); continue; }
    const found = privateIn(data);
    if (found.length) reasons.push(`${path} may have a phone number or an email address, at ${found[0][0]}`);
    if (/\/(buildings|bridges|businesses|models)\//.test(path) && data?.by !== undefined && String(data.by).toLowerCase() !== author?.toLowerCase()) reasons.push(`"by" in ${path} isn't the pull request's author`);
  }
  return reasons;
}

const MADE = /^places\/[^/]+\/[^/]+\/(facts|about|street|sights|road-facts)\.json$/;
/** Why GitHub's checks and Claude's review don't let it through, or an empty list. `checks` have a name, result, app and from, `review` is the state of claude-review, and `said` its words. */
export function statusReasons({ checks, review, said, draft, labels = [], conflicts, mergeable, asked = [], base = "main" }) {
  const reasons = [];
  if (base !== "main") reasons.push("it isn't meant for main");
  if (draft) reasons.push("it is a draft");
  if (labels.includes("hold")) reasons.push("it has the label hold");
  if (conflicts) reasons.push("it doesn't join main cleanly");
  else if (mergeable !== undefined && mergeable !== "MERGEABLE") reasons.push("GitHub hasn't said that it joins main cleanly");
  if (asked.length) reasons.push(`a review asks for changes (${asked.length})`);
  for (const name of CHECKS) { const all = checks.filter((c) => c.name === name && c.app === "github-actions" && c.from === FROM); if (!all.length || all.some((c) => c.result !== "SUCCESS")) reasons.push(`the check "${name}" ${all.length ? "didn't pass" : "didn't run"}`); }
  if (review !== "SUCCESS") reasons.push(`claude-review: ${!review ? "no status" : review === "FAILURE" ? "asks for a change" : said === UNSURE ? "unsure" : "not finished"}`);
  return reasons;
}

// --- Reading GitHub and git. Nothing below writes anywhere but the job summary.
const git = (cwd, args, input, env) => { const r = spawnSync("git", args, { cwd, input, env: env && { ...process.env, ...env }, maxBuffer: 1 << 30, encoding: input === undefined ? "utf8" : "buffer" }); if (r.status !== 0) throw new Error(`git ${args.slice(0, 3).join(" ")}: ${String(r.stderr).trim().split("\n").at(-1)}`); return r.stdout; };
const ROLLUP = `statusCheckRollup { contexts(first: 100) { nodes { ... on CheckRun { name conclusion completedAt checkSuite { app { slug } workflowRun { event workflow { resourcePath } } } } ... on StatusContext { context state description createdAt creator { login } } } } }`;
const PULL = `number title url state isDraft mergeable baseRefName createdAt mergedAt headRefOid headRefName headRepository { nameWithOwner } timelineItems(itemTypes: [BASE_REF_CHANGED_EVENT, AUTOMATIC_BASE_CHANGE_SUCCEEDED_EVENT]) { filteredCount } author { login } labels(first: 100) { totalCount nodes { name } } latestOpinionatedReviews(first: 100) { totalCount nodes { state } } mergeCommit { oid parents(first: 1) { nodes { oid } } }
  commits(last: 60) { totalCount nodes { commit { oid committedDate authors(first: 3) { nodes { user { login } } } ${ROLLUP} } } }
  comments(first: 100) { nodes { author { login } authorAssociation createdAt body } } reviews(first: 100) { nodes { author { login } authorAssociation state submittedAt body comments(first: 30) { nodes { body createdAt path } } } }`;
const checksOf = (commit) => (commit?.statusCheckRollup?.contexts.nodes ?? []).filter((c) => c.name).map((c) => ({ name: c.name, result: c.conclusion, at: c.completedAt, app: c.checkSuite?.app?.slug, from: `${c.checkSuite?.workflowRun?.event} ${c.checkSuite?.workflowRun?.workflow?.resourcePath}` }));
const claudeOf = (commit) => (commit?.statusCheckRollup?.contexts.nodes ?? []).find((c) => c.context === "claude-review" && c.creator?.login === "github-actions");

/** The files that `npm run check` and `npm run neighbors` run, following their imports, so a change to any of them means a pull request's checks ran with other rules. */
export function importsOf(read, starts) {
  const seen = new Set(), todo = [...starts];
  while (todo.length) {
    const path = todo.pop();
    if (seen.has(path)) continue;
    const text = read(path);
    if (text == null) continue;
    seen.add(path);
    for (const [, a, b] of text.matchAll(/(?:^|\s)(?:import|export)\b[^;'"]*?from\s*["'](\.{1,2}\/[^"']+)["']|\bimport\(\s*["'](\.{1,2}\/[^"']+)["']\s*\)/gm)) {
      const parts = [...path.split("/").slice(0, -1), ...(a ?? b).split("/")], out = [];
      for (const p of parts) p === ".." ? out.pop() : p !== "." && out.push(p);
      todo.push(out.join("/"));
    }
  }
  return [...seen];
}
const rulesCache = new Map();
function rulesAt(cwd, ref) {
  if (!rulesCache.has(ref)) {
    const rows = git(cwd, ["ls-tree", "-r", ref, "--", "packages/opencities/src", "site/scripts"]).split("\n").filter((r) => /\.(mjs|ts|js)$/.test(r) && !r.includes("/builder/cities/")).map((r) => r.split(/\s+/)), oids = Object.fromEntries(rows.map((r) => [r[3], r[2]]));
    prefetch(cwd, Object.values(oids));
    const paths = Object.keys(oids), texts = Object.fromEntries(readBlobs(cwd, paths.map((p) => oids[p])).map((t, i) => [paths[i], t]));
    rulesCache.set(ref, importsOf((p) => texts[p] ?? null, RULES));
  }
  return rulesCache.get(ref);
}

/** Main as it is at `ref`: which places it has, their centers, and the boxes of builder files. */
function mainAt(cwd, ref) {
  const rows = git(cwd, ["ls-tree", "-r", ref, "--", "places", "packages/opencities/src/builder/cities"]).split("\n").filter(Boolean).map((r) => r.split(/\s+/));
  const tree = rows.map((r) => r[3]), oids = Object.fromEntries(rows.map((r) => [r[3], r[2]]));
  const placeFiles = tree.filter((p) => /^places\/[a-z]{2}\/[a-z0-9-]+\/place\.json$/.test(p)), cityFiles = tree.filter((p) => /cities\/[a-z]{2}-[a-z0-9-]+\.mjs$/.test(p));
  prefetch(cwd, [...placeFiles, ...cityFiles].map((p) => oids[p]));
  const texts = readBlobs(cwd, [...placeFiles, ...cityFiles].map((p) => `${ref}:${p}`));
  const centers = {}, boxes = {}, styles = {};
  placeFiles.forEach((p, i) => { try { const { center: c, style } = JSON.parse(texts[i]), id = p.split("/").slice(1, 3).join("/"); styles[id] = style; if (Array.isArray(c)) centers[id] = c; } catch { /* a broken place.json is its own pull request's business */ } });
  cityFiles.forEach((p, i) => { const b = boxOf(texts[placeFiles.length + i]); if (b) boxes[p] = b; });
  return { ref, live: (id) => id in centers || placeFiles.includes(`places/${id}/place.json`), centers, boxes, styles };
}
/** Fetches the contents that a copy without them lacks, in one go instead of one by one. */
function prefetch(cwd, oids) {
  const missing = git(cwd, ["cat-file", "--batch-check"], Buffer.from(oids.join("\n") + "\n"), { GIT_NO_LAZY_FETCH: "1" }).toString().split("\n").filter((l) => / missing$/.test(l)).map((l) => l.split(" ")[0]);
  for (let i = 0; i < missing.length; i += 2000) { try { git(cwd, ["-c", "fetch.negotiationAlgorithm=noop", "fetch", "-q", "--no-tags", "--no-write-fetch-head", "--filter=blob:none", `https://github.com/${REPO}.git`, ...missing.slice(i, i + 2000)]); } catch { /* git fetches what is still missing one by one when it reads it */ } }
}
/** Reads many files at once. With a copy that lacks contents, git fetches them all in one go first. */
function readBlobs(cwd, specs) {
  if (!specs.length) return [];
  const out = git(cwd, ["cat-file", "--batch"], Buffer.from(specs.join("\n") + "\n")), texts = [];
  for (let at = 0; texts.length < specs.length;) {
    const end = out.indexOf(10, at), head = out.subarray(at, end).toString();
    if (/ missing$/.test(head)) { texts.push(null); at = end + 1; continue; }
    const size = Number(head.split(" ")[2]);
    texts.push(out.subarray(end + 1, end + 1 + size).toString("utf8"));
    at = end + 1 + size + 1;
  }
  return texts;
}
/** The files a commit changes since it left `main`, as GitHub would list them, with their texts where a rule needs one. */
function filesOf(cwd, sha, mainRef) {
  const base = git(cwd, ["merge-base", mainRef, sha]).trim(), raw = git(cwd, ["diff", "--raw", "--no-renames", "-z", "--no-abbrev", base, sha]).split("\0").filter(Boolean);
  const files = [];
  for (let i = 0; i < raw.length; i += 2) { const [, , mode, , oid, status] = raw[i].split(/[: ]/); files.push({ path: raw[i + 1], oid, mode: status === "D" ? "" : mode, change: { A: "ADDED", M: "MODIFIED", D: "DELETED", T: "MODIFIED" }[status] ?? status }); }
  const wanted = files.filter((f) => f.change !== "DELETED" && /\.(json|md|mjs)$/.test(f.path) && !UNREAD.test(f.path));
  prefetch(cwd, wanted.map((f) => f.oid));
  const texts = readBlobs(cwd, wanted.map((f) => `${sha}:${f.path}`));
  wanted.forEach((f, i) => { f.text = texts[i] ?? undefined; f.unread = texts[i] == null; });
  const stale = git(cwd, ["diff", "--name-only", base, mainRef, "--", ...rulesAt(cwd, mainRef), ...ALSO]).split("\n").filter(Boolean);
  return { base, files, stale };
}
/** Brings a pull request's commits into the copy as a ref of their own. They are only read, never checked out. */
function fetchPull(cwd, number) { git(cwd, ["fetch", "-q", "--no-tags", "--filter=blob:none", `https://github.com/${REPO}.git`, `+refs/pull/${number}/head:refs/place-lane/${number}`]); }

/** Every reason about one version of a pull request against main at `main`. */
export function judgeVersion({ files, stale, main, author, status }) {
  const path = pathReasons(files, main.live);
  if (!path.id) return { inLane: false, reasons: path.reasons, kinds: { path: path.reasons } };
  const center = (() => { try { return JSON.parse(files.find((f) => f.path === `places/${path.id}/place.json`)?.text ?? "null")?.center; } catch { return null; } })() ?? main.centers[path.id];
  const boxes = path.code.filter((p) => p.includes("/builder/")).map((p) => boxReason(files.find((f) => f.path === p)?.text, center, main.boxes, Object.fromEntries(Object.entries(main.centers).filter(([k]) => k !== path.id)))).filter(Boolean);
  const kinds = { path: [...path.reasons, ...boxes], data: dataReasons(files, { ...path, author, before: { style: main.styles?.[path.id] } }), status: statusReasons(status), rules: stale.length ? [`main changed the rules since it branched off (${stale.slice(0, 3).join(", ")}${stale.length > 3 ? ", …" : ""}), so its checks have to run again on main`] : [] };
  const unread = files.filter((f) => f.unread).map((f) => f.path);
  if (unread.length) kinds.data.push(`couldn't read ${unread.length} of its files (${unread.slice(0, 3).join(", ")}${unread.length > 3 ? ", …" : ""}), so nothing can be said about them`);
  const reasons = Object.values(kinds).flat();
  return { place: path.id, fresh: path.fresh, code: path.code, inLane: !reasons.length, reasons, kinds };
}

async function readPr(number) { return (await ask(`pullRequest(number: ${number}) { ${PULL} }`)).pullRequest; }
const statusAt = (pr, commit, open) => ({ checks: checksOf(commit), review: claudeOf(commit)?.state, said: claudeOf(commit)?.description, base: pr.baseRefName, ...(open ? { draft: pr.isDraft, labels: pr.labels.nodes.map((l) => l.name), conflicts: pr.mergeable === "CONFLICTING", mergeable: pr.mergeable, asked: pr.latestOpinionatedReviews.nodes.filter((r) => r.state === "CHANGES_REQUESTED") } : {}) });

/** The verdict on an open pull request as it is now. */
export async function now(number, { cwd, mainRef }) {
  const pr = await readPr(number), head = pr.commits.nodes.at(-1)?.commit;
  if (pr.state !== "OPEN") return { number, inLane: false, reasons: ["it isn't open"] };
  fetchPull(cwd, number);
  const main = mainAt(cwd, mainRef), { files, stale } = filesOf(cwd, pr.headRefOid, mainRef);
  const judged = judgeVersion({ files, stale, main, author: pr.author?.login, status: statusAt(pr, head, true) });
  const cut = [pr.labels.totalCount > pr.labels.nodes.length && "its labels", pr.latestOpinionatedReviews.totalCount > pr.latestOpinionatedReviews.nodes.length && "its reviews"].filter(Boolean);
  if (cut.length) Object.assign(judged, { inLane: false, reasons: [...judged.reasons, `couldn't read all of ${cut.join(" and ")}`] });
  // The same tests that let a building merge by itself: the checks and Claude's answer were for this very pull request, and nothing else shares its version.
  if (judged.inLane) {
    const why = [await ownRuns(pr), await ownRuns(pr, undefined, undefined, true), await ownReview(pr)].filter(Boolean);
    if (why.length) Object.assign(judged, { inLane: false, reasons: [...judged.reasons, ...why], kinds: { ...judged.kinds, own: why } });
  }
  return { number, sha: pr.headRefOid, ...judged };
}

/** For the backtest: walks a merged pull request's versions from the first, and finds the first that this lane would have let through, with main as it was right before the merge. Then lists what people said and did after that moment, for a person or a model to read. */
export async function history(number, { cwd, laterMain }) {
  const pr = await readPr(number), author = pr.author?.login;
  if (!pr.mergedAt || !pr.mergeCommit) return { number, title: pr.title, merged: false };
  fetchPull(cwd, number);
  // GitHub's merge commit is sometimes a review branch's or a train's, so main is the parent of the first commit on main's own line that holds this one's head.
  // When a maintainer merged a rewritten branch, its head isn't in main, and the merge's own words name the pull request.
  const into = git(cwd, ["rev-list", "--first-parent", "--ancestry-path", `${pr.headRefOid}..${laterMain}`]).trim().split("\n").filter(Boolean).at(-1)
    ?? git(cwd, ["log", "--first-parent", "--format=%H %s", laterMain]).split("\n").filter((l) => new RegExp(`(pull requests? |\\(|, | and )#${number}\\b`).test(l)).at(-1)?.split(" ")[0];
  if (!into) return { number, title: pr.title, merged: pr.mergedAt, error: "main's own line doesn't hold its head" };
  const mainRef = git(cwd, ["rev-parse", `${into}^1`]).trim();
  const main = mainAt(cwd, mainRef), versions = [];
  for (const [i, { commit }] of pr.commits.nodes.entries()) {
    const checks = checksOf(commit);
    if (!checks.length && !claudeOf(commit) && i < pr.commits.nodes.length - 1) continue; // Pushed together with a later one, so nothing ran on it
    let judged;
    try { const { files, stale } = filesOf(cwd, commit.oid, mainRef); judged = judgeVersion({ files, stale, main, author, status: statusAt(pr, commit, false) }); } catch (e) { judged = { inLane: false, reasons: [`git can't read it: ${e.message}`], kinds: {} }; }
    const at = Math.max(...checks.map((c) => Date.parse(c.at) || 0), Date.parse(claudeOf(commit)?.createdAt) || 0);
    versions.push({ sha: commit.oid, at: new Date(at || Date.parse(commit.committedDate)).toISOString(), ...judged });
  }
  const pass = versions.find((v) => v.inLane), withoutClaude = versions.find((v) => !v.inLane && v.reasons.every((r) => /^claude-review:/.test(r)));
  const moment = Date.parse(pass?.at ?? withoutClaude?.at ?? "");
  const others = (who) => who && who.toLowerCase() !== author?.toLowerCase() && !/\[bot\]$|^github-actions$|^claude$/i.test(who);
  const laterFrom = (moment) => Number.isFinite(moment) ? {
    said: [...pr.comments.nodes.filter((c) => others(c.author?.login) && Date.parse(c.createdAt) > moment).map((c) => ({ who: c.author.login, at: c.createdAt, text: c.body.slice(0, 1500) })),
      ...pr.reviews.nodes.filter((r) => others(r.author?.login) && Date.parse(r.submittedAt) > moment).map((r) => ({ who: r.author.login, at: r.submittedAt, state: r.state, text: [r.body, ...r.comments.nodes.map((c) => `${c.path}: ${c.body}`)].join("\n").slice(0, 1500) }))],
    commits: pr.commits.nodes.filter(({ commit }) => Date.parse(commit.committedDate) > moment).map(({ commit }) => ({ sha: commit.oid.slice(0, 10), by: commit.authors.nodes.map((a) => a.user?.login).filter(Boolean) })),
  } : null;
  const last = versions.at(-1);
  return { number, title: pr.title, author, merged: pr.mergedAt, versions: versions.length, place: last?.place, fresh: last?.fresh, code: last?.code, wouldPass: pass ? { sha: pass.sha, at: pass.at } : null, passWithoutClaude: !pass && withoutClaude ? { sha: withoutClaude.sha, at: withoutClaude.at } : null, firstReasons: versions[0]?.reasons, lastReasons: last?.reasons, lastKinds: last?.kinds, all: versions.map((v) => ({ sha: v.sha, at: v.at, reasons: v.reasons })), later: laterFrom(Number.isFinite(moment) ? moment : Date.parse(versions.find((v) => v.reasons.every((r) => /^claude-review:|belongs to a drawing script|runs in every build/.test(r)))?.at ?? "")) };
}

/** Every open pull request's number, oldest first. */
async function openNumbers() {
  const all = [];
  for (let after = "null"; after;) { const { pullRequests: p } = await ask(`pullRequests(first: 100, after: ${after}, states: OPEN, orderBy: { field: CREATED_AT, direction: ASC }) { nodes { number } pageInfo { hasNextPage endCursor } }`); all.push(...p.nodes.map((n) => n.number)); after = p.pageInfo.hasNextPage ? JSON.stringify(p.pageInfo.endCursor) : null; }
  return all;
}
/** A pull request's paths and reasons are its author's words: one line each, and nothing that the log or the summary would read as a command or a table. */
const plain = (t) => String(t).replace(/\p{Cc}+/gu, " ").replace(/::/g, ": :").replace(/[<>|`[\]\\]/g, (c) => `&#${c.charCodeAt(0)};`);
const line = (r) => `#${r.number} ${r.inLane ? "matches the trial rules" : r.unread ? "couldn't be read" : "needs a person"}${r.place ? ` (${r.fresh ? "new" : "live"} place ${r.place})` : ""}${r.reasons?.length ? `\n${r.reasons.map((x) => `  - ${plain(x)}`).join("\n")}` : ""}`;
/** The job summary: one table, then every reason. It names no person and asks nothing of anyone. */
export function summaryOf(results) {
  const passing = results.filter((r) => r.inLane), places = results.filter((r) => r.place), unread = results.filter((r) => r.unread);
  return [`## Place lane, a trial that merges nothing`, ``, `${passing.length} of ${places.length} open pull requests about one place match the trial rules. ${results.length - places.length - unread.length} others are about no single place.`, ``,
    ...(unread.length ? [`**Incomplete:** ${unread.length} couldn't be read, so this summary doesn't cover them: ${unread.map((r) => `#${r.number} (${plain(r.reasons[0])})`).join(", ")}`, ``] : []),
    `| Pull request | Place | Verdict | Reasons |`, `|---|---|---|---|`,
    ...places.map((r) => `| #${r.number} | ${r.place} ${r.fresh ? "(new)" : ""} | ${r.inLane ? "matches the trial rules" : "a person"} | ${r.reasons.map(plain).join("<br>")} |`), ``,
    `What no rule here can decide, so a person still does:`, ...CANT.map((c) => `- ${c}`), ``].join("\n");
}

async function cli(args) {
  const json = args.includes("--json"), at = args.indexOf("--main"), mainRef = at >= 0 ? args[at + 1] : "HEAD", cwd = process.cwd(), numbers = args.filter((a, i) => /^\d+$/.test(a) && args[i - 1] !== "--main").map(Number);
  if (args.includes("--history")) { for (const n of numbers) { try { console.log(JSON.stringify(await history(n, { cwd, laterMain: git(cwd, ["rev-parse", at >= 0 ? args[at + 1] : "origin/main"]).trim() }))); } catch (e) { console.log(JSON.stringify({ number: n, error: e.message })); } } return; }
  const list = args.includes("--open") ? await openNumbers() : numbers, results = [];
  for (const n of list) {
    let r;
    try { r = await now(n, { cwd, mainRef: git(cwd, ["rev-parse", mainRef]).trim() }); } catch (e) { r = { number: n, inLane: false, unread: true, reasons: [`it couldn't be read: ${e.message.split("\n").at(-1)}`] }; }
    results.push(r);
    console.log(json ? JSON.stringify(r) : line(r));
  }
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summaryOf(results));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await cli(process.argv.slice(2));

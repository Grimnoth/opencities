// Merges small changes to one place by itself, once GitHub's checks have passed, and thanks people right after. All that are ready go in together, at most once an hour, because every push to main builds the site, and builds cost money. Nobody looks at them afterwards. `docs/reviewing.md` has the rules.
//   node site/scripts/auto-merge.mjs          says what it would do with every open pull request
//   node site/scripts/auto-merge.mjs --go     does it. Only the job in .github/workflows/auto-merge.yml runs this
// It only reads the files of a pull request and never runs any of them.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { closed } from "./buildings-lane.mjs";
import { privateIn } from "./findings.mjs";
import { must, REPO, run } from "./pull-request.mjs";
import { thank, thanked } from "./thank.mjs";

/** Files with plain data that only one place uses. A place's map, facts and detailed models aren't here: those need a person. */
export const SMALL = /^places\/([a-z]{2}\/[a-z0-9-]+)\/(?:(?:buildings|bridges|businesses)\/[a-z0-9-]+\.json|postboxes\.json|SOURCES\.md|LESSONS\.md)$/;
const OWNER = REPO.split("/")[0], MOST = 40, EVERY = 60, BYTES = 2_000_000, CHECKS = ["places", "tests", "build"];
const HOME = /\bprivate(ly owned)? (home|house|residence)\b|\bresidence of\b|\bhome of the [\w' -]+ family\b|\blives (here|in this)\b/i;

/** Why a person has to look at this pull request first, or null when it can go in by itself. `files` have a path, change, mode and text. */
export function reasonFor({ draft, conflicts, labels, touched, checks, review, files }) {
  if (draft) return "it is a draft";
  if (labels.includes("hold")) return "it has the label hold";
  if (touched) return `${touched} has started on it`;
  if (!files.length || files.length > MOST) return `it changes ${files.length} files`;
  const other = files.find((f) => !SMALL.test(f.path));
  if (other) return `it changes ${other.path}`;
  if (new Set(files.map((f) => SMALL.exec(f.path)[1])).size > 1) return "it changes more than one place";
  if (files.some((f) => !["ADDED", "MODIFIED"].includes(f.change) || f.mode !== "100644")) return "it deletes or renames a file, or adds a link or a program";
  if (files.reduce((n, f) => n + Buffer.byteLength(f.text), 0) > BYTES) return "its files are large";
  for (const f of files) {
    const link = closed(f.text)[0];
    if (link) return `it links to a closed map or site: ${link}`;
    if (HOME.test(f.text)) return `${f.path} may be about a private home`;
    if (!f.path.endsWith(".json")) continue;
    let data;
    try { data = JSON.parse(f.text); } catch { return `${f.path} can't be read`; }
    if (privateIn(data).length) return `${f.path} may have a phone number or an email address`;
  }
  if (conflicts) return "it doesn't join main cleanly";
  const missing = CHECKS.find((name) => !checks.some((c) => c.name === name && c.app === "github-actions" && c.result === "SUCCESS"));
  if (missing) return `the check "${missing}" hasn't passed`;
  return review === "SUCCESS" ? null : review === "FAILURE" ? "Claude found something to change" : "Claude hasn't passed it";
}
/** Two of the last ten taken back means that something is wrong with the rules, so everything waits for a person. */
export const stopped = (labels) => labels.slice(0, 10).filter((l) => l.includes("taken-back")).length >= 2;

const names = (list) => (list?.nodes ?? []).map((l) => l.name);
const FIELDS = `number title isDraft mergeable headRefOid author { login } labels(first: 20) { nodes { name } }
  comments(last: 50) { nodes { author { login } authorAssociation } } reviews(last: 20) { nodes { author { login } } }
  files(first: 60) { totalCount nodes { path changeType } }
  commits(last: 1) { nodes { commit { oid statusCheckRollup { contexts(first: 60) { nodes { ... on CheckRun { name conclusion checkSuite { app { slug } } } ... on StatusContext { context state creator { login } } } } } } } }`;
/** Asks GitHub, up to three times, because a big question sometimes fails for a moment. */
async function ask(inside) {
  const [owner, name] = REPO.split("/"), question = `query={ repository(owner: "${owner}", name: "${name}") { ${inside} } }`;
  for (let left = 2; ; left--) {
    const r = await run("gh", ["api", "graphql", "-f", question]);
    if (r.ok) return JSON.parse(r.said).data.repository;
    if (!left) throw new Error(`GitHub didn't answer: ${r.out.split("\n").at(-1)}`);
    await new Promise((done) => setTimeout(done, 10_000));
  }
}

/** Reads them in a folder of its own. A short download into the repository would leave its history cut off there. */
async function readFiles(pr) {
  const cwd = mkdtempSync(join(tmpdir(), "auto-merge-"));
  try {
    await must("git", ["init", "-q"], { cwd });
    await must("git", ["fetch", "-q", "--depth=1", "--filter=blob:none", `https://github.com/${REPO}.git`, `refs/pull/${pr.number}/head`], { cwd });
    if (await must("git", ["rev-parse", "FETCH_HEAD"], { cwd }) !== pr.headRefOid) return [];
    await must("git", ["remote", "add", "origin", `https://github.com/${REPO}.git`], { cwd });
    await must("git", ["config", "remote.origin.promisor", "true"], { cwd });
    const list = pr.files.nodes, said = await must("git", ["ls-tree", "-r", "-z", pr.headRefOid, "--", ...list.map((f) => f.path)], { cwd });
    const modes = new Map(said.split("\0").filter(Boolean).map((l) => { const [head, path] = l.split("\t"); return [path, head.split(" ")[0]]; }));
    const files = [];
    for (const f of list) files.push({ path: f.path, change: f.changeType, mode: modes.get(f.path) ?? "", text: modes.has(f.path) ? await must("git", ["show", `${pr.headRefOid}:${f.path}`], { cwd }) : "" });
    return files;
  } finally { rmSync(cwd, { recursive: true, force: true }); }
}

/** Merges exactly the commits that were read, and pushes them all at once, so that they make one build. GitHub then closes the pull requests as merged by itself. Never forces: when main moved meanwhile, it joins them again. Gives the merge of each number, and the reason for each that stayed out. */
export async function joinMain(cwd, pulls) {
  const git = (...a) => must("git", a, { cwd }), out = new Map(), good = [];
  for (const p of pulls) {
    try {
      await git("fetch", "-q", "origin", `refs/pull/${p.number}/head`);
      if (await git("rev-parse", "FETCH_HEAD") === p.sha) good.push(p); else out.set(p.number, "it has just changed");
    } catch (e) { out.set(p.number, e.message.split("\n").at(-1)); }
  }
  for (let left = 2; ; left--) {
    await git("fetch", "-q", "origin", "main");
    const main = await git("rev-parse", "FETCH_HEAD"), merged = new Map(), clash = new Map();
    let tip = main;
    for (const { number, sha, title } of good) {
      const joined = await run("git", ["merge-tree", "--write-tree", tip, sha], { cwd });
      if (!joined.ok) { clash.set(number, /CONFLICT/.test(joined.out) ? "it doesn't join main cleanly" : joined.out.split("\n").at(-1)); continue; }
      tip = await git("-c", "user.name=github-actions[bot]", "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com", "commit-tree", joined.said.split("\n")[0], "-p", tip, "-p", sha, "-m", `Merge pull request #${number}: ${title}`);
      merged.set(number, tip);
    }
    const pushed = merged.size ? await run("git", ["push", "-q", "origin", `${tip}:refs/heads/main`], { cwd }) : { ok: true };
    if (pushed.ok) return { merged, out: new Map([...out, ...clash]) };
    if (!left) throw new Error(pushed.out.split("\n")[0]);
  }
}
/** How many minutes the next batch still has to wait. The last one is the newest merge on main that this job made. */
export async function minutesLeft(cwd, now = Date.now()) {
  await must("git", ["fetch", "-q", "origin", "main"], { cwd });
  const last = Number(await must("git", ["log", "-1", "--format=%ct", "--fixed-strings", "--author=github-actions[bot]", "--grep=Merge pull request #", "FETCH_HEAD"], { cwd }));
  return Math.max(0, Math.ceil(EVERY - (now / 1000 - last) / 60));
}

/** Which merged ones nobody has thanked for yet, without those that were taken back and the owner's own. */
export const toThank = (merged) => merged.filter((p) => p.author && p.author.login !== OWNER && p.mergeCommit && !names(p.labels).includes("taken-back") && !thanked(p.comments.nodes, p.author.login, p.number, ""));
/** Right after the merge, before the change is live. When it fails, a later round does it. */
async function thankFor(number, user, commit, head) {
  try { console.log(`#${number} ${await thank({ number: String(number), user, commit, head, cwd: process.cwd(), me: "github-actions", soon: true })}`); } catch (e) { console.log(`✗ #${number} not thanked yet: ${e.message.split("\n").at(-1)}`); process.exitCode = 1; }
}
/** Everybody whom an earlier round didn't thank. `now` are the ones that this round has just merged and thanked, because GitHub may not show those comments yet. */
async function thankRest(go, now) {
  const { merged } = await ask(`merged: pullRequests(first: 30, states: MERGED, labels: ["merged-by-itself"], orderBy: { field: UPDATED_AT, direction: DESC }) { nodes { number headRefOid mergeCommit { oid } author { login } labels(first: 20) { nodes { name } } comments(last: 50) { nodes { body author { login } } } } }`);
  await must("git", ["fetch", "-q", "origin", "main"]);
  for (const { number, headRefOid, mergeCommit, author } of toThank(merged.nodes).filter((p) => !now.has(p.number))) {
    if (go) await thankFor(number, author.login, mergeCommit.oid, headRefOid); else console.log(`✓ would thank ${author.login} for #${number}`);
  }
}

async function main(go, now) {
  const { merged } = await ask(`merged: pullRequests(first: 50, states: MERGED, labels: ["merged-by-itself"], orderBy: { field: CREATED_AT, direction: DESC }) { nodes { labels(first: 20) { nodes { name } } } }`);
  if (stopped(merged.nodes.map((p) => names(p.labels)))) return console.log("Stopped: two of the last ten were taken back. A person has to look at the rules first.");
  const wait = await minutesLeft(process.cwd());
  if (wait && go) return console.log(`The next batch goes in ${wait} minutes from now at the earliest.`);
  const open = [], ready = [];
  for (let after = "null"; after;) {
    const { pullRequests: p } = await ask(`pullRequests(first: 50, after: ${after}, states: OPEN) { nodes { number files(first: 60) { totalCount nodes { path } } } pageInfo { hasNextPage endCursor } }`);
    open.push(...p.nodes);
    after = p.pageInfo.hasNextPage ? JSON.stringify(p.pageInfo.endCursor) : null;
  }
  // Most need a person because of their files, so GitHub isn't asked anything more about those.
  for (const { number } of open.filter((p) => p.files?.totalCount && p.files.totalCount <= MOST && p.files.nodes.every((f) => SMALL.test(f.path)))) {
    const { pullRequest: pr } = await ask(`pullRequest(number: ${number}) { ${FIELDS} }`);
    if (!pr.author || !pr.files?.totalCount || pr.files.nodes.some((f) => !SMALL.test(f.path))) continue;
    const { login } = pr.author, commit = pr.commits.nodes[0]?.commit, place = SMALL.exec(pr.files.nodes[0].path)[1];
    const helper = pr.comments.nodes.find((c) => /^(OWNER|MEMBER|COLLABORATOR)$/.test(c.authorAssociation) && c.author?.login !== login && c.author?.login !== "github-actions") ?? pr.reviews.nodes.find((r) => r.author?.login !== login);
    const why = commit?.oid !== pr.headRefOid ? "it has just changed" : !(await run("git", ["cat-file", "-e", `HEAD:places/${place}/place.json`])).ok ? "its place isn't on the map yet" : reasonFor({
      draft: pr.isDraft, conflicts: pr.mergeable === "CONFLICTING", labels: names(pr.labels), touched: helper?.author?.login,
      checks: (commit.statusCheckRollup?.contexts.nodes ?? []).filter((c) => c.name).map((c) => ({ name: c.name, result: c.conclusion, app: c.checkSuite?.app?.slug })), files: await readFiles(pr),
      // Only GitHub's own job may say so. See claude-review.mjs.
      review: commit.statusCheckRollup?.contexts.nodes.find((c) => c.context === "claude-review" && c.creator?.login === "github-actions")?.state,
    });
    if (why) { console.log(`- #${pr.number} waits for a person: ${why}`); continue; }
    if (!go) { console.log(`✓ #${pr.number} would go in by itself`); continue; }
    ready.push({ number: pr.number, sha: pr.headRefOid, title: pr.title, login });
  }
  if (!ready.length) return;
  // GitHub often doesn't know yet whether they join main cleanly, because main changes all the time. Joining them here tells.
  const { merged: joined, out } = await joinMain(process.cwd(), ready);
  for (const [number, why] of out) console.log(`- #${number} stays out of this batch: ${why}`);
  for (const { number, sha, login } of ready.filter((p) => joined.has(p.number))) {
    console.log(`✓ #${number} merged`);
    now.add(number);
    try { await must("gh", ["pr", "edit", String(number), "-R", REPO, "--add-label", "merged-by-itself"]); } catch (e) { console.log(`✗ #${number} has no label: ${e.message.split("\n").at(-1)}`); process.exitCode = 1; }
    if (login !== OWNER) await thankFor(number, login, joined.get(number), sha);
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const go = process.argv.includes("--go"), now = new Set();
  try { await main(go, now); } finally { await thankRest(go, now); }
}

// Everything after the decision to merge: merges a reviewed pull request, pushes, waits for the deploy, checks the live pages and cleans up.
//   npm run finish -- 67
//   npm run finish -- 67 --thanks thanks.md       posts this comment instead of the usual thank-you, once the live pages work
//   npm run finish -- 67 --trailer "Key: value"   a line for the end of the merge's message, as often as needed
//   npm run finish -- 67 --train --at COMMIT      pushes nothing and runs none of its code: after `npm run review -- 67 --train`, it clears this exact commit, all 40 characters, once GitHub's checks passed on it, and the next merge train lands it
//   npm run finish -- 67 --not                    takes that back
// Only the people in "Who can merge" in docs/reviewing.md can push to main. Run it again if it stops halfway: it goes on from where it was.
import { existsSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { MARK, clearWords, forTrain, mayClear, mergers, placesAt, pullUrl, ranOn, still, twinsNow } from "./auto-merge.mjs";
import { changesOf } from "./findings.mjs";
import { askMerge, checks, cleanUp, gently, mustGently, handedOver, isLive, mainRemote, mergeOf, must, newCode, REPO, run, stillRead, watch } from "./pull-request.mjs";
import { thank } from "./thank.mjs";
import { changes, sinceRead } from "./train.mjs";

const SITE = "https://opencities.dev", HOUR = 3600_000, stop = (m) => { console.error(m); process.exit(1); }, wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
const { values, positionals: [number, ...more] } = parseArgs({ allowPositionals: true, options: { thanks: { type: "string" }, trailer: { type: "string", multiple: true }, train: { type: "boolean" }, at: { type: "string" }, not: { type: "boolean" }, mark: { type: "string" } } });
if (!/^\d+$/.test(number ?? "") || more.length) stop("Name one pull request that you reviewed, such as: npm run finish -- 31");
if ((values.train || values.not) && (values.thanks || values.trailer || values.train === values.not)) stop("Use --train or --not alone. A train writes the merge's message itself, and your own thank-you goes with the last run, after the merge.");
const whole = /^[0-9a-f]{40}$/.test(values.at ?? "");
if (values.not ? (values.at !== undefined || values.mark !== undefined) && !(whole && /^\d+$/.test(values.mark ?? "")) : values.mark !== undefined) stop(`To take back only one mark, give its whole commit and its id: npm run finish -- ${number} --not --at COMMIT --mark ID`);
if (!values.not && (!values.train !== (values.at === undefined) || (values.train && !whole))) stop(`--train needs the whole commit that the maintainer said yes to, all 40 characters: npm run finish -- ${number} --train --at COMMIT`);
const thanks = values.thanks && readFileSync(values.thanks, "utf8").trim();
if (values.thanks && !thanks) stop(`${values.thanks} is empty.`);
const root = dirname(await must("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: import.meta.dirname })), tree = resolve(root, `../opencities-pr-${number}`), cache = join(root, ".cache/review", number), at = { cwd: tree }, top = { cwd: root };
const read = async () => JSON.parse(await must("gh", ["pr", "view", number, "-R", REPO, "--json", "title,author,state,headRefOid,headRefName,mergeCommit,comments"], top));
let pr = await read();
const user = pr.author.login, branch = `review-${number}`;
// One mark can go from a closed one too: it would count again if somebody reopens it at the same commit.
if (pr.state === "CLOSED" && !values.mark) stop(`#${number} was closed without a merge.`);

/** Says on GitHub whether trains may take this exact commit of this pull request. Only a mark from somebody in "Who can merge" that names this pull request counts. */
const mark = (state, words, sha = pr.headRefOid) => must("gh", ["api", `repos/${REPO}/statuses/${sha}`, "-f", `state=${state}`, "-f", `context=${MARK}`, "-f", `target_url=${pullUrl(number)}`, "-f", `description=${words}`], top);
if (values.train && pr.state === "MERGED") stop(`#${number} is merged already. Do what is left with: npm run finish -- ${number}`);
if (values.not) {
  if (pr.state === "MERGED") stop(`#${number} is merged already, so it can't be taken back this way. Revert it instead: see docs/reviewing.md.`);
  // With --mark it takes back that one mark, on its own commit, whatever is pushed meanwhile. GitHub can't compare and mark in one step, so it asks for the newest one right before.
  if (values.mark) {
    const newest = JSON.parse(await must("gh", ["api", `repos/${REPO}/commits/${values.at}/statuses?per_page=100`], top)).find((s) => s.context === MARK);
    if (String(newest?.id) !== values.mark) stop(`The newest mark on ${values.at} isn't ${values.mark}, so nothing was taken back. Look at who changed it.`);
  }
  await mark("failure", `#${number} isn't cleared for a merge train any more`, values.at);
  if (values.mark) { console.log(`✓ Mark ${values.mark} on ${values.at} doesn't count any more, and trains leave that commit of #${number} out. One that was landing this very moment can still have taken it.`); process.exit(0); }
  console.log(`✓ #${number} is no longer cleared, and trains leave it out. One that was landing this very moment can still have taken it. The label "hold" keeps a pull request out of everything that merges by itself.`);
  process.exit(0);
}
const remote = await mainRemote(root).catch((e) => stop(e.message)), base = `refs/remotes/${remote}/main`, fetchMain = ["fetch", "-q", "--no-tags", remote, `+refs/heads/main:${base}`];

if (pr.state === "OPEN" && values.train) {
  // A train takes only a review where nothing of it ran, and where what was read is the pull request itself joined with main by git, and nothing else.
  const passed = handedOver(cache, number, pr.headRefOid, true), git = (a) => must("git", a, top), withMain = async (m) => { const r = await run("git", ["merge-tree", "--write-tree", m, passed.sha], top); return r.ok ? r.said.split("\n")[0] : null; };
  if (passed.why) stop(passed.why);
  if (values.at !== pr.headRefOid) stop(`#${number} is at ${pr.headRefOid} now, not at ${values.at}, so nothing was cleared. Check the new commit and ask the maintainer again.`);
  await git([...fetchMain, `refs/pull/${number}/head`]);
  const unread = await stillRead(root, tree, passed);
  if (unread) stop(`Nothing was cleared: ${unread}. Review it again: npm run review -- ${number} --train`);
  if (await git(["diff", "--no-renames", "--name-only", `${base}...${passed.sha}`, "--", ".github"])) stop(`#${number} changes .github, and trains never take that. Merge it yourself: npm run review -- ${number}, then npm run finish -- ${number}`);
  const main = await git(["rev-parse", base]), now = await withMain(main);
  if (!now) stop(`Main moved, and #${number} doesn't join it cleanly any more. The contributor brings in the newest main, and then it is reviewed again.`);
  // The pull request is read again. The mark goes on the commit that was read and on no other, once GitHub's own checks passed on it.
  pr = await read();
  if (pr.state !== "OPEN" || pr.headRefOid !== passed.sha || pr.headRefOid !== values.at) stop(`#${number} changed meanwhile, so nothing was cleared. Look at it, then review it again: npm run review -- ${number} --train`);
  const me = await must("gh", ["api", "user", "-q", ".login"], top), people = await mergers(base, root);
  // What joining it changes on main, from git, so that a renamed file counts where it came from as well as where it goes. Trains ask the same.
  const joined = await changes(root, main, now);
  if (!mayClear(people, me, user, joined.map((c) => c.path), await placesAt(main, root))) stop(`${me} can't clear #${number}, so trains wouldn't count it. "Who can merge" in docs/reviewing.md says who can: only those who merge everything clear their own, or anything but places with their own scripts and the shared code that builds maps.`);
  // The mark names the main that was read. Trains wait once main changes one of its files after that, and so does this.
  const seen = passed.main.slice(0, 12), since = await sinceRead(root, seen, main, passed.sha, joined);
  if (since) stop(`Nothing was cleared: ${since}. Review it again: npm run review -- ${number} --train`);
  const ran = await ranOn(number, passed.sha);
  if (ran) stop(`Nothing was cleared: ${ran}. Wait for GitHub's checks on ${passed.sha.slice(0, 12)}, then run this again.`);
  const twins = await twinsNow(number, passed.sha);
  if (twins) stop(`Nothing was cleared: ${twins}. A mark is on a commit, so trains take only a pull request whose newest commit is its own.`);
  const { id } = JSON.parse(await mark("success", clearWords(number, me, seen), passed.sha));
  console.log(`✓ #${number} is cleared at ${passed.sha.slice(0, 12)}. It isn't merged yet. A new commit, or a comment from a maintainer, means that it has to be cleared again.`);
  console.log(`To take back exactly this mark: npm run finish -- ${number} --not --at ${passed.sha} --mark ${id}`);
  const why = await still({ number, sha: passed.sha }, joined, (n, files) => forTrain(n, async () => people, files, { main, cwd: root })), { ok, said } = await run("gh", ["api", `repos/${REPO}/actions/variables/TRAINS`, "-q", ".value"], top);
  if (why) console.log(`! It still waits: ${why}.`);
  if (!ok || said.toLowerCase() !== "land") console.log(`! ${ok ? "Trains only report for now" : "GitHub didn't say whether trains land"}. Until TRAINS is "land", merge it yourself: npm run review -- ${number}, then npm run finish -- ${number}`);
  console.log(`Once it is merged, run: npm run finish -- ${number}`);
  process.exit(0);
}
if (pr.state === "OPEN") {
  // A merge takes only a review whose checks passed here.
  const passed = handedOver(cache, number, pr.headRefOid);
  if (!existsSync(tree)) stop(`Review it first: npm run review -- ${number}`);
  if (passed.why) stop(passed.why);
  if (await must("git", ["status", "--porcelain"], at)) stop(`${tree} has changes that aren't in a commit. Commit them first.`);
  if (!(await run("git", ["merge-base", "--is-ancestor", "HEAD", branch], at)).ok) stop(`${tree} has commits that aren't on its branch ${branch}. Put them there first: git -C ${tree} checkout -B ${branch}`);
  await mustGently(tree, "checkout", "-q", branch);
  if (!(await run("git", ["merge-base", "--is-ancestor", pr.headRefOid, "HEAD"], at)).ok) stop(`${tree} doesn't hold the pull request's newest commit.`);
  await must("git", fetchMain, at);
  // Code was read joined with one main. Once main changes one of its files, what would merge isn't what was read.
  const since = passed.code && (!passed.changed ? "the review is from before it recorded what joining it changes" : await sinceRead(root, passed.main?.slice(0, 12), await must("git", ["rev-parse", base], at), passed.sha, passed.changed.map((path) => ({ path }))));
  if (since) stop(`Nothing was merged: ${since}. Review it again: npm run review -- ${number}`);
  const merged = await gently(tree, "merge", "--no-edit", base);
  if (!merged.ok) stop(`Main moved, and doesn't merge cleanly any more. Fix it in ${tree}, keep both sides' intent, commit, and run this again:\n${merged.out}`);

  // The same commit was checked in the review. Anything newer is checked here, because two good changes can break each other.
  const head = await must("git", ["rev-parse", "HEAD"], at), main = await must("git", ["rev-parse", base], at);
  // A fix made after the review is run here, so code in it has to be read first.
  const fresh = head !== passed.head && await newCode(tree, passed.head, main);
  if (fresh) stop(`Nothing was merged: ${fresh} can run, and it changed since the review. Review it again: npm run review -- ${number}`);
  if (head !== passed.head || Date.now() - passed.at > HOUR) {
    console.log("Something changed since the review, so the checks run again.");
    const changed = changesOf(await must("git", ["diff", "--no-renames", "--name-status", "-z", main, "HEAD"], at), ""), places = [...new Set(changed.map((c) => /^places\/([^/]+\/[^/]+)\//.exec(c.file)?.[1]).filter((p) => p && existsSync(join(tree, "places", p, "place.json"))))];
    await must("npm", ["ci", "--no-audit", "--no-fund"], { ...at, bare: true });
    const bad = (await checks(tree, places, { BASE: main, AUTHOR: user })).filter((r) => !r.ok);
    if (bad.length) stop(bad.map((r) => `\n${r.name}\n${r.out.split("\n").slice(-30).join("\n")}`).join("\n"));
  }
  const text = [`Merge pull request #${number} from ${user}/${pr.headRefName}`, pr.title, values.trailer?.join("\n")].filter(Boolean).join("\n\n");
  await mustGently(tree, "checkout", "-q", "--detach", main);
  await mustGently(tree, "merge", "-q", "--verify", "--no-ff", "-m", text, head);
  const pushed = await run("git", ["push", remote, "HEAD:refs/heads/main"], at);
  await mustGently(tree, "checkout", "-q", branch);
  if (!pushed.ok) stop(`Nothing was pushed. If someone else pushed first, run this again.\n${pushed.out}`);
  console.log("✓ merged and pushed");
  // GitHub closes it within seconds. All sessions share its limits, so look only twice.
  for (const s of [6, 30]) if (pr.state !== "MERGED") { await wait(s); pr = await read(); }
  if (pr.state !== "MERGED") stop("It is on main, but GitHub hasn't closed the pull request yet. Run this again in a minute.");
}

await must("git", [...fetchMain, `refs/pull/${number}/head`], top);
// A squashed pull request has no such commit, and then GitHub's answer is right.
const commit = (await mergeOf(pr.headRefOid, base, root, number)) ?? pr.mergeCommit?.oid;
if (!commit) stop("GitHub doesn't name the merge yet. Run this again in a minute.");
const files = (await must("git", ["diff", "--name-only", "-z", `${commit}^1`, commit], top)).split("\0"), places = [...new Set(files.map((f) => /^places\/([^/]+\/[^/]+)\//.exec(f)?.[1]).filter(Boolean))];
/** Asks our own site again until there is an answer, or the time is up. Never use it for GitHub: `watch` asks that far less often. */
const until = async (minutes, ask) => { for (const end = Date.now() + minutes * 60_000; ;) { const a = await ask(); if (a || Date.now() > end) return a; await wait(6); } };
// GitHub repeats the checks on main while the site deploys. The live site can be built from a later commit than the merge, so the site itself says when the merge is there.
let state, known = false;
/** The later commit whose checks speak for the merge, when it has none of its own.
 * @type {string | undefined} */
let from;
/** Every question about the live site goes through this, so one answer that names a commit is never forgotten. */
const askLive = async () => { const now = await isLive(commit, root); known ||= now !== "unknown"; return now; };
const github = watch(async () => { const a = await askMerge(commit, base, root); from = a?.from; return a && state === "live" ? { ...a, deploy: a.deploy ?? "live" } : a; });
await until(8, async () => { state = await askLive(); return state === "live"; });
if (known && state !== "live") stop("It is merged, but not live yet, so nothing was posted or cleaned up. The live site only moves on when the checks on main pass. Run this again later.");
// A site that never said anything, as before its first deploy with this address, is judged by the merge's own deploy and its pages.
const deploy = state === "live" || (await github.deploy);
console.log(state === "live" ? "✓ live" : `! The site can't say which commit is live. The deploy says "${deploy ?? "nothing yet"}", so the live pages decide.`);

const get = async (path) => { try { const r = await fetch(`${SITE}/${path}`, { signal: AbortSignal.timeout(20_000), headers: { "cache-control": "no-cache" } }); return { ok: r.ok, text: await r.text() }; } catch { return { ok: false, text: "" }; } };
const certificate = `contributors/${user}/${number}`, live = [...places.map((p) => p.split("/").at(-1)), certificate];
let good = true;
for (const path of live) { const ok = await until(2, async () => { const r = await get(path); return r.ok && (path !== certificate || r.text.includes(`/certificates/${user}/${number}.jpg`)); }); good &&= Boolean(ok); console.log(`${ok ? "✓" : "✗"} ${SITE}/${path}`); }
console.log((await get("contributors")).text.includes(`${user}/${number}`) ? "✓ on the contributors page" : "! Not on the contributors page yet. It updates itself, usually within an hour. William's own work on the site never shows there.");
if (!good) stop("A live page doesn't work, so nothing was posted or cleaned up. Look at it, then run this again.");

/** Asks the site once more right before something that can't be undone, because it can go back to an older version while this runs. Only a site that never named a commit gets past without one. */
const stillLive = async (what) => { const now = await askLive(); if (known && now !== "live") stop(`The live site doesn't say anymore that it has this, so nothing was ${what}. Look at it, then run this again.`); };
console.log(await thank({ number, user, commit, head: pr.headRefOid, cwd: root, own: thanks }, { live: askLive, before: () => stillLive("posted or cleaned up") }));

const main = await github.checks, red = main?.filter((c) => !/^(success|skipped|neutral)$/.test(c.result));
if (!main || red.length) stop(main ? `✗ A check on main failed${from ? `, on the later commit ${from.slice(0, 9)}` : ""}: ${red.map((c) => `${c.name} (${c.result || "no result"})`).join(", ")}. Nothing was cleaned up.` : "The checks on main haven't finished. Run this again later to clean up.");
console.log(`✓ checks on main${from ? `, from the later commit ${from.slice(0, 9)}, because the merge has none of its own` : ""}`);
await stillLive("cleaned up");
if (existsSync(tree)) {
  await must("git", fetchMain, top);
  // GitHub keeps the commits of a pull request that it squashed, and what they changed is on main.
  const own = await cleanUp(root, tree, branch, [base, pr.headRefOid]);
  if (own.length) stop(`${tree} has work that isn't on main, so it stays:\n${own.map((c) => `  ${c}`).join("\n")}`);
}
rmSync(cache, { recursive: true, force: true });
console.log("✓ cleaned up");

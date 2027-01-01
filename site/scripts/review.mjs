// Prepares a review of a pull request: a worktree with the newest main merged in, every check, pictures of the landmarks and one report.
//   npm run review -- 31
//   npm run review -- 56 59 63               several that only change buildings, checked together in a minute or two
//   npm run review -- buildings              every open pull request that only changes buildings
//   npm run review -- 31 --read 1a2b3c4d5e6f:0a1b2c3d4e5f   after reading its code joined with that main, because running it is running someone else's program
//   npm run review -- 31 --train             for a merge train: everything to read, and none of its code runs here. GitHub and the train run it. Then: npm run finish -- 31 --train --at COMMIT
// It never pushes, merges or comments.
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { readPull, reviewBuildings } from "./buildings-lane.mjs";
import { changesOf, privateIn, sharedOf, slowsOthers } from "./findings.mjs";
import { NO_HOOKS, backToPull, cell, diffCommand, gently, checks, isCode, contributed, mainRemote, missing, must, readForTrain, pictures, placeAt, REPO, REVIEW, run, sheet, speedOf, tour, withSite } from "./pull-request.mjs";
import { split } from "./split.mjs";
import { readAs, readRaw, readWord, skillLink } from "./train.mjs";

const train = process.argv.includes("--train"), asked = process.argv.slice(2).filter((a) => a !== "--train"), flag = asked.indexOf("--read"), read = flag < 0 ? null : asked[flag + 1], numbers = [...new Set(flag < 0 ? asked : asked.slice(0, flag))], number = numbers[0], all = asked.join() === "buildings", stop = (m) => { console.error(m); process.exit(1); };
if (!all && (!numbers.length || !numbers.every((n) => /^\d+$/.test(n)) || ((read || train) && numbers.length > 1))) stop("Name a pull request, such as: npm run review -- 31");
if (all && train) stop("A train takes one pull request at a time, such as: npm run review -- 31 --train");
// The project's main folder, also when this runs in a worktree.
const root = dirname(await must("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: import.meta.dirname }));
const remote = await mainRemote(root).catch((e) => stop(e.message)), base = `refs/remotes/${remote}/main`, fetchMain = ["fetch", "-q", "--no-tags", remote, `+refs/heads/main:${base}`];

if (!read && !train) {
  await must("git", fetchMain, { cwd: root });
  const wanted = all ? JSON.parse(await must("gh", ["pr", "list", "-R", REPO, "--state", "open", "--limit", "200", "--json", "number,isDraft"], { cwd: root })).filter((p) => !p.isDraft).map((p) => String(p.number)).sort((a, b) => a - b) : numbers, pulls = [];
  for (const n of wanted) pulls.push(await readPull(root, n));
  const fast = pulls.filter((p) => p.files), full = pulls.filter((p) => !p.files);
  if (all && !fast.length) stop("No open pull request changes only buildings.");
  if (fast.length) {
    if (full.length) console.log(`These need a full review, one at a time: ${full.map((p) => `#${p.number}`).join(", ")}`);
    try { process.exit((await reviewBuildings(root, fast)) ? 0 : 1); } catch (e) { stop(e.message); }
  }
  if (numbers.length > 1) stop("None of these changes only buildings. Review them one at a time.");
}

const tree = resolve(root, `../opencities-pr-${number}`), out = join(root, ".cache/review", number), at = { cwd: tree };

const pr = JSON.parse(await must("gh", ["pr", "view", number, "-R", REPO, "--json", "title,author,state,createdAt,headRefOid,headRefName,url"], { cwd: root })), sha = pr.headRefOid;
console.log(`#${number} ${pr.title}, by ${pr.author.login} (${pr.state.toLowerCase()})`);
await must("git", [...fetchMain, `refs/pull/${number}/head`], { cwd: root });
/** Whether git's changes in `range` add a symbolic link. Only one to our own skill of the same name may come in. */
const linksIn = async (range) => readRaw(await must("git", ["diff", "--raw", "--no-abbrev", "--no-renames", "-z", ...range], at)).some((c) => c.mode === "120000" && !skillLink(c));
const LINK = "This pull request adds a symbolic link that isn't .claude/skills/NAME leading to ../../.agents/skills/NAME. Look at it by hand.";
let readTree = null, r;
if (train) {
  // What a person reads for a train is the pull request's own commit joined with main by git, and nothing that a review or anybody added on this computer.
  r = await readForTrain(root, tree, number, sha, base);
  if (r.why) stop(r.why);
  readTree = r.tree;
} else {
  if (!existsSync(tree)) await must("git", [...NO_HOOKS, "worktree", "add", "-q", "-b", `review-${number}`, tree, sha], { cwd: root });
  // A review for a train leaves the worktree on what it read, without a branch.
  else if ((r = await backToPull(root, tree, number, sha, base))) stop(r);
  else if (!(await run("git", ["merge-base", "--is-ancestor", sha, "HEAD"], at)).ok) stop(`The pull request has newer commits than ${tree}. Merge ${sha.slice(0, 8)} there, or remove that worktree, then run this again.`);
  if (await must("git", ["status", "--porcelain"], at)) stop(`${tree} has changes that aren't in a commit, or a merge to finish. Commit them, then run this again.`);
  // A link is refused before anything writes files by what the pull request says.
  if (await linksIn([`${base}...HEAD`])) stop(LINK);
  // Older pull requests add their city to lists that are now one file for each city.
  const sorted = await split(tree, base).catch((e) => stop(e.message));
  if (sorted?.moved.length) console.log(`Moved its lines into ${sorted.moved.join(", ")}`);
  for (const l of sorted?.look ?? []) console.log(`Look at ${l}`);
  const merged = await gently(tree, "merge", "--no-edit", base);
  if (!merged.ok) stop(`Main doesn't merge cleanly. Fix these in ${tree}, keep both sides' intent, commit, and run this again:\n${(await run("git", ["diff", "--name-only", "--diff-filter=U"], at)).out || merged.out}`);
}

const main = await must("git", ["rev-parse", base], at), changed = (await must("git", ["diff", "--no-renames", "--name-only", "-z", main, "HEAD"], at)).split("\0").filter(Boolean);
// Data and words can't run. Everything else can, also a script or a symbolic link in a place's folder.
const links = await linksIn([main, "HEAD"]);
const code = changed.filter(isCode), places = [...new Set(changed.map((f) => /^places\/([^/]+\/[^/]+)\//.exec(f)?.[1]).filter((p) => p && existsSync(join(tree, "places", p, "place.json"))))];
const diff = (how) => must("git", ["diff", "--no-renames", how, "-z", main, "HEAD"], at), changes = changesOf(await diff("--name-status"), await diff("--numstat")), shared = sharedOf(changes), timed = slowsOthers(changes).length > 0;
const sharedList = shared.map((c) => `${cell(c.file)} (+${c.added} -${c.removed})`);
if (links) stop(LINK);
// What was read is the pull request joined with one main. Once main changes one of its files, that is shown again.
const unread = code.length && await readAs(root, read, sha, main, changed.map((path) => ({ path })));
if (unread) {
  if (read) console.log(`\nShown again: ${unread}.`);
  console.log(`\nCode lane: it changes ${code.length} files that can run on your computer. Nothing has run yet. Read them first:\n${code.map((f) => `  ${JSON.stringify(f).slice(1, -1)}`).join("\n")}${sharedList.length ? `\n\nThese can change every city, so read every line of them:\n${sharedList.map((f) => `  ${f}`).join("\n")}` : ""}\n\n  ${diffCommand(tree, main.slice(0, 12), code)}\n\nThen run: npm run review -- ${number}${train ? " --train" : ""} --read ${readWord(sha, main)}`);
  process.exit(2);
}
console.log(code.length ? "Code lane: you have read its code." : "Data lane: it changes no code.");
if (train) console.log("For a train: none of it runs here. GitHub's checks and the train run it.");
// Also a map that belongs to a city, in examples/<name>/map.
// Read from git and not from the folder, so a file that isn't there can't pass unseen.
const listed = (await must("git", ["diff", "--no-renames", "--name-only", "--diff-filter=d", "-z", main, "HEAD"], at)).split("\0").filter((f) => /^(places\/[^/]+\/[^/]+|examples\/[^/]+\/map)\/(facts|street|about)\.json$/.test(f)), found = [];
for (const f of listed) for (const [where, what] of privateIn(JSON.parse(await must("git", ["show", `HEAD:${f}`], at)))) found.push(`${f.replace(/^places\//, "")}, ${where}: ${what}`);
for (const f of found) console.log(`! Maybe a private detail: ${f}`);
if (!train) { console.log("Installing..."); await must("npm", ["ci", "--no-audit", "--no-fund"], { ...at, bare: true }); }
const results = train ? [] : await checks(tree, places, { BASE: main, AUTHOR: pr.author.login }), rows = [], shots = {}, speeds = {}, tours = {}, lacks = (p) => missing(shots[p], placeAt(tree, p).landmarks ?? []);
rmSync(out, { recursive: true, force: true });
if (places.length && !train) try {
  await withSite(tree, places[0], async (site) => {
    // One place at a time, and never while something else is measured. What the pictures don't take is left for the next place.
    let left = REVIEW;
    for (const p of places) {
      // A city that changes nothing shared needs no speed test. See "Speed" in docs/reviewing.md.
      if (timed) speeds[p] = await speedOf(tree, p, site, { bare: true });
      if (speeds[p]) console.log(`${speeds[p].ok ? "✓" : "✗"} speed ${p}${speeds[p].problem ? `: ${speeds[p].problem}` : ""}`);
      const stops = placeAt(tree, p).landmarks ?? [], folder = join(out, p.replace("/", "-"));
      const began = Date.now();
      shots[p] = await pictures(site, p, stops, folder, { until: began + left });
      left -= Date.now() - began;
      for (const s of lacks(p)) console.log(`✗ picture of ${s.name} in ${p}: ${s.problem}`);
      if (stops.length) { tours[p] = await tour(site, p, stops.length, folder); console.log(tours[p].ok ? `✓ tour ${p}` : `✗ tour ${p}, after ${tours[p].seen} stops: ${tours[p].problem}`); }
      const files = [...shots[p].filter((s) => s.file).map((s) => s.file), ...(existsSync(join(folder, "tour.jpg")) ? ["tour.jpg"] : [])];
      if (files.length) await sheet(files.map((f) => join(folder, f)), join(folder, "sheet.jpg"));
    }
  });
} catch (e) { console.log(`! No pictures or speed: ${e.message.split("\n")[0]}`); }

mkdirSync(out, { recursive: true });
for (const p of places) {
  const dir = `places/${p}/`, works = contributed(join(tree, "places", p), (f) => changed.includes(dir + f));
  rows.push(`## ${p}`, "", ...(train ? [] : [`**Everything on one sheet:** [sheet.jpg](${p.replace("/", "-")}/sheet.jpg)`, ""]), tours[p] ? (tours[p].ok ? "The tour works, up to the badge." : `**The tour stopped after ${tours[p].seen} stops:** ${cell(tours[p].problem)}`) : "The tour wasn't flown.", "", ...(shots[p] ?? []).filter((s) => s.file).flatMap((s) => [`**${cell(s.name)}**`, "", `![](${p.replace("/", "-")}/${s.file})`, ""]), ...(train ? [] : lacks(p)).flatMap((s) => [`**${cell(s.name)}**: no picture (${cell(s.problem)})`, ""]),
    "### Heights to compare with their sources", "", "| Shape | Height | Height from | Shape from | Notes |", "| --- | --- | --- | --- | --- |",
    ...works.map((w) => `| ${cell(w.name)} | ${w.height === undefined ? "none given" : `${cell(w.height)} m`} | ${cell(w.source)} | ${w.shape.map(cell).join(" ")} | ${cell(w.notes)} |`), "", "```", speeds[p]?.out ?? (timed ? "Speed not measured" : "Speed not measured: it changes nothing that can make other cities slower"), "```", "");
}
const file = join(out, "report.md");
writeFileSync(file, `# Review of #${number}: ${cell(pr.title)}

${pr.url}, by ${pr.author.login}, opened ${pr.createdAt}. Main ${main.slice(0, 8)} is merged in ${tree}.

## Shared by every city

${sharedList.length ? `These can change every city, so read every line of them before any of it is merged:\n\n${sharedList.map((f) => `- ${f}`).join("\n")}` : "Nothing. It changes only its own place."}

## Phone numbers and email addresses

${found.length ? `Look at each one, and leave out what is private:\n\n${found.map((f) => `- ${cell(f)}`).join("\n")}` : "None found."}

## Checks

${train ? "None ran here. GitHub's checks and the train's own run it, and `npm run finish -- " + number + " --train` waits for GitHub's." : results.map((r) => `- ${r.ok ? "✓" : "✗"} ${r.name}`).join("\n")}

${results.filter((r) => !r.ok || /^ {4}!/m.test(r.out)).map((r) => `### ${r.name}\n\n\`\`\`\n${r.out.split("\n").slice(-40).join("\n").replaceAll("```", "'''")}\n\`\`\``).join("\n\n")}

## Code outside places

${code.length ? code.map((f) => `- ${cell(f)}`).join("\n") : "None."}

${rows.join("\n")}
## Left for you

- [ ] No height is plainly wrong. A small difference is fine
${train ? `- [ ] You read every file of code above, and it does nothing it shouldn't

When it is good: npm run finish -- ${number} --train --at ${sha}` : `- [ ] The landmarks look right. A simple shape is fine, and can get better later
- [ ] The sheet shows nothing plainly broken

When it is good: npm run finish -- ${number}`}
`);
const bad = train ? 0 : results.filter((r) => !r.ok).length + (timed ? places.filter((p) => !speeds[p]?.ok).length : 0) + places.flatMap(lacks).length + places.filter((p) => !tours[p]?.ok && placeAt(tree, p).landmarks?.length).length;
// What passed, so that npm run finish merges exactly this. For a train, only which commit a person read, joined with which main into which files: nothing passed here.
const head = await must("git", ["rev-parse", "HEAD"], at);
writeFileSync(join(out, train ? "read.json" : "passed.json"), JSON.stringify(train ? { train, sha, main, tree: readTree, head, at: Date.now() } : { ok: !bad, sha, head, main, code: code.length > 0, changed, at: Date.now() }));
console.log(`\n${train ? "Nothing ran." : bad ? `${bad} to fix.` : "Every check passes."} Report: ${file}\nWorktree: ${tree}`);
// Ends here and now, because what is left of a browser that hung can keep the command waiting forever.
process.exit(bad ? 1 : 0);

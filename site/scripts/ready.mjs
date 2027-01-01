// Gets a place ready for a pull request: compares with the newest rules, fills in names, runs every check, takes pictures and writes the description. It measures the speed only when code that other places use changed.
//   npm run ready -- us/portland
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { nameInFacts } from "../../packages/opencities/src/builder/tour.mjs";
import { namesToRead } from "../../packages/opencities/src/private.mjs";
import { changesOf, slowsOthers } from "./findings.mjs";
import { cell, checks, clear, contributed, missing, must, pictures, placeAt, REPO, run, speedOf, tooSlow, withSite } from "./pull-request.mjs";

const root = resolve(import.meta.dirname, "../.."), id = process.argv[2]?.replace(/^places\/|\/$/g, "");
if (!/^[a-z]{2}\/[a-z0-9-]+$/.test(id ?? "") || !existsSync(join(root, "places", id, "place.json"))) { console.error("Name a place that you have built, such as: npm run ready -- us/portland"); process.exit(1); }
const at = { cwd: root }, folder = join(root, "places", id), out = join(root, ".cache/ready", id.replace("/", "-"));

console.log("Reading the newest rules...");
await must("git", ["fetch", "-q", `https://github.com/${REPO}.git`, "main"], at);
const main = await must("git", ["rev-parse", "FETCH_HEAD"], at);
if (!(await run("git", ["merge-base", "--is-ancestor", main, "HEAD"], at)).ok) {
  console.error(`\nMain has changed since you started, and every pull request follows the newest rules. Save your work in a commit, then run:\n\n  git pull --no-rebase https://github.com/${REPO}.git main\n  npm install\n  npm run ready -- ${id}`);
  process.exit(1);
}
const named = nameInFacts(folder);
if (named.length) console.log(`✓ added the missing name of ${named.join(", ")}`);
const author = (await run("gh", ["api", "user", "--jq", ".login"], at)), names = await run("npm", ["run", "-s", "languages", "--", `places/${id}`], at);
console.log(names.ok ? "✓ names in every language" : `! Names couldn't be read. Try again later: npm run languages -- places/${id}`);
// Main may have gained a layer since a new place was built. An older place keeps what it has, so a change to one of its buildings stays small.
if (!(await run("git", ["cat-file", "-e", `${main}:places/${id}/place.json`], at)).ok) {
  const filled = await run("npm", ["run", "-s", "layers", "--", `places/${id}`], at), added = filled.said.match(/ gets (.+)\.$/m)?.[1];
  console.log(filled.ok ? `✓ every layer that main has${added ? `. It lacked ${added}, so commit what changed` : ""}` : `! Some layers couldn't be made. Try again later: npm run layers -- places/${id}`);
}

// The pictures of the last run show the place as it was then.
clear(out);
const results = await checks(root, [id], { BASE: main, ...(author.ok && { AUTHOR: author.said }) }), place = placeAt(root, id), landmarks = place.landmarks ?? [];
/** @type {{ ok: boolean, out: string, problem?: string } | undefined} */
let speed;
/** Only a change that other places can feel has to stay within the speed limits. For the place itself they are goals. See "Speed" in BUILDING.md. */
const diff = (how) => must("git", ["diff", "--no-renames", how, "-z", main], at), timed = slowsOthers(changesOf(await diff("--name-status"), await diff("--numstat"))).length > 0;
let shots = [];
if (results[0].ok) try {
  // Speed comes first and alone, so nothing else slows it down.
  await withSite(root, id, async (site) => {
    if (timed) {
      speed = await speedOf(root, id, site);
      console.log(`${speed.ok ? "✓" : "✗"} speed${speed.problem ? `: ${speed.problem}` : ""}`);
    }
    shots = await pictures(site, id, landmarks, out);
  }, { reuse: "http://localhost:3517" });
} catch (e) { console.log(`! ${e.message.split("\n")[0]}\n  ${timed ? "Pictures and speed need" : "Pictures need"} a browser: npx playwright-core install chromium, or set CHANNEL=chrome`); }

const works = contributed(folder), c = place.counts ?? {};
mkdirSync(out, { recursive: true });
/** The names that are new since main and could say who lives in a home. Only somebody who reads them can tell. */
const now = (f) => (existsSync(join(folder, f)) ? JSON.parse(readFileSync(join(folder, f), "utf8")) : {});
const before = async (f) => { const r = await run("git", ["show", `${main}:places/${id}/${f}`], at); return r.ok ? JSON.parse(r.said) : {}; };
const read = namesToRead({ facts: now("facts.json"), shops: now("street.json").shops }, { facts: await before("facts.json"), shops: (await before("street.json")).shops });
const toRead = read.homes.length + read.shops.length, list = join(out, "names.txt"), lines = (l) => l.map((n) => `${n.id}\t${n.kind}\t${n.name}`).join("\n");
writeFileSync(list, `Buildings that can be a home:\n${lines(read.homes)}\n\nShops:\n${lines(read.shops)}\n`);
const file = join(out, "pull-request.md");
writeFileSync(file, `## What this adds

${[place.name, place.region].filter(Boolean).join(", ")}: ${c.drawn ?? "?"} buildings, ${c.recorded ?? "?"} with a recorded height, ${c.floors ?? "?"} from their floors and ${c.guessed ?? "?"} estimated.

<!-- Anything a reviewer should know: what you improved, what you changed outside places/ and why, and what you weren't sure of. -->

## Picture

<!-- Drag in the pictures from ${out} -->

## Five landmarks

${landmarks.map((l, i) => `${i + 1}. ${cell(l.name)}`).join("\n")}

## Heights and sources

| Shape | Height | Height from | Shape from |
| --- | --- | --- | --- |
${works.map((w) => `| ${cell(w.name)} | ${w.height === undefined ? "" : `${cell(w.height)} m`} | ${cell(w.source)} | ${w.shape.map(cell).join(" ")} |`).join("\n")}

${timed ? `## Load speed\n\n\`\`\`\n${speed?.out ?? "Not measured"}\n\`\`\`\n\n` : ""}## What I learned

<!-- One or two lines that would help the next person, or leave it empty. -->

## Checks

${results.map((r) => `- [${r.ok ? "x" : " "}] ${r.name}`).join("\n")}
${timed ? `- [${speed?.ok ? "x" : " "}] speed\n` : ""}${toRead ? `- [ ] I read all ${toRead} new names of homes and shops, and none says who lives in a home\n` : ""}- [ ] I took the whole tour on the running site, and looked from far away and up close
- [ ] I opened every source and found the number there
- [ ] Nothing was copied or traced from Google, Apple, Bing, Yelp or Tripadvisor
`);
if (toRead) console.log(`\nRead every name in ${list} yourself, ${read.homes.length} on buildings that can be a home and ${read.shops.length} on shops. A script can't tell a family's name. "Keep private homes out" in AGENTS.md says what to do with one.`);
const failed = results.filter((r) => !r.ok), lacks = missing(shots, landmarks, true, out), hint = tooSlow(lacks);
for (const r of failed) console.log(`\n✗ ${r.name}\n${r.out.split("\n").slice(-25).join("\n")}`);
if (speed && !speed.ok) console.log(`\n✗ speed\n${speed.out}`);
const notes = results[0].out.split("\n").filter((l) => /^ {4}(!|An idea)/.test(l));
if (notes.length && results[0].ok) console.log(`\nWorth a look:\n${notes.join("\n")}`);
for (const s of lacks) console.log(`! No picture of ${s.name}: ${s.problem}`);
if (hint) console.log(`\n${hint}`);
const rest = !failed.length && (!timed || speed?.ok), done = rest && !lacks.length;
console.log(`\n${done ? "Ready. Take the tour once yourself, then open the pull request." : rest && hint ? "Everything else is ready. Only the pictures are missing." : "Not ready yet. Fix the lines above and run it again."}\nPictures and description: ${out}`);
// Ends here and now, because what is left of a browser that hung can keep the command waiting forever.
process.exit(done ? 0 : 1);

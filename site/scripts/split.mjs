// Moves a pull request's own lines out of the lists that every city used to share, into the files that belong to its city.
//   npm run split -- ../opencities-pr-116   a folder with the pull request's branch checked out, before main is merged in
// `npm run review` does this by itself. It makes one commit there, and never pushes. Whatever it can't place stays where it was, and it says so.
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { must, run } from "./pull-request.mjs";
import { blocksOf, cityFile, creditedIn, gained, importsOf, placeOf, readRecords, uses, writeRecords } from "./split-lists.mjs";

const BUILDER = "packages/opencities/src/builder/", RECORDS = `${BUILDER}records.mjs`, LICENSE = "DATA-LICENSE.md", LESSONS = "BUILDING.md", CREDITS = "## Sources under other terms";
const NOTE = "These parts of the map are under other terms than the rest of the city data. See [DATA-LICENSE.md](../../../DATA-LICENSE.md).";

const placesIn = (at) => readdirSync(join(at, "places"), { withFileTypes: true }).filter((c) => c.isDirectory()).flatMap((c) => readdirSync(join(at, "places", c.name)).map((p) => join(at, "places", c.name, p, "place.json")).filter((f) => existsSync(f)).map((f) => JSON.parse(readFileSync(f, "utf8"))));
/** The credits in the license, between their heading and the next one. */
function creditsIn(text) {
  const lines = text.split("\n"), from = lines.indexOf(CREDITS) + 1, to = lines.findIndex((l, i) => i >= from && l.startsWith("## "));
  return { above: lines.slice(0, from), blocks: blocksOf(lines.slice(from, to < 0 ? undefined : to)), below: to < 0 ? [] : lines.slice(to) };
}
/** Bullets that `git diff -U0` only adds, each with the heading it stood under. A change to an older line isn't one. */
export function lessonsIn(diff, after) {
  const lines = after.split("\n"), found = [];
  for (const [, count, start, size] of diff.matchAll(/^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) {
    if (count !== "0") continue;
    const from = Number(start) - 1, own = lines.slice(from, from + Number(size ?? 1)), text = own.filter((l) => l.trim());
    if (!text.length || !text.every((l) => /^\s*- /.test(l))) continue;
    const step = Math.min(...text.map((l) => /^\s*/.exec(l)[0].length));
    found.push({ from, size: own.length, under: lines.slice(0, from).findLast((l) => l.startsWith("## "))?.slice(3) ?? "", text: text.map((l) => l.slice(step)).join("\n") });
  }
  return found;
}

/** Where file `f` is inside folder `at`, or an error when its name leads outside, or through a symbolic link on the way, since names here come from the pull request. */
export function within(at, f) {
  const top = realpathSync(at), rel = relative(top, resolve(top, f));
  if (!rel || rel.startsWith("..") || isAbsolute(rel)) throw new Error(`${f} is outside ${at}, so nothing was written there.`);
  let p = top;
  for (const part of rel.split(sep)) if (lstatSync((p = join(p, part)), { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error(`${f} goes through a symbolic link, so nothing was written there.`);
  return p;
}
/** Returns what it moved, and what a person still has to look at. Null when the branch already has a file for each city. */
export async function split(at, main = "origin/main") {
  if (existsSync(join(at, BUILDER, "cities"))) return null;
  if (await must("git", ["status", "--porcelain"], { cwd: at })) throw new Error(`${at} has changes that aren't in a commit.`);
  const base = await must("git", ["merge-base", "HEAD", main], { cwd: at }), moved = [], look = [], places = placesIn(at);
  const now = (f) => readFileSync(join(at, f), "utf8"), was = async (f) => (await run("git", ["show", `${base}:${f}`], { cwd: at })).out + "\n";
  const save = (f, text) => { const to = within(at, f); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, text); };
  const changed = (await must("git", ["diff", "--name-only", base, "HEAD"], { cwd: at })).split("\n");

  if (changed.includes(RECORDS)) {
    const old = readRecords(await was(RECORDS)), own = readRecords(now(RECORDS)), imports = importsOf(own.head), left = [...old.entries];
    for (const entry of own.entries.filter((e) => !old.entries.includes(e))) {
      const place = placeOf(entry, places), before = place && old.entries.findIndex((e) => placeOf(e, places)?.id === place.id);
      if (!place) { left.push(entry); look.push(`${RECORDS}: no place stands inside the box of this entry:\n${entry.slice(0, 200)}`); continue; }
      const file = `${BUILDER}cities/${place.id.replace("/", "-")}.mjs`;
      save(file, cityFile(entry, imports));
      moved.push(file);
      if (before >= 0) look.push(`${file}: changes an entry that main has too, so compare the two`);
    }
    for (const e of old.entries) if (!own.entries.includes(e) && !moved.some((f) => f.endsWith(`/${placeOf(e, places)?.id.replace("/", "-")}.mjs`))) look.push(`${RECORDS}: the pull request takes out the entry of ${placeOf(e, places)?.id ?? e.slice(0, 80)}`);
    // Imports that only the moved entries needed go with them.
    const rest = [...left, ...own.tail].join("\n"), had = new Set(old.head);
    const head = own.head.flatMap((l) => { const m = /^import \{ (.+) \} from (.+)$/.exec(l); if (!m || had.has(l)) return [l]; const old = importsOf([...had]), keep = m[1].split(", ").filter((n) => old.has(n) || uses(rest, n)); return keep.length ? [`import { ${keep.join(", ")} } from ${m[2]}`] : []; });
    save(RECORDS, writeRecords({ head, entries: left, tail: own.tail }));
  }

  if (changed.includes(LICENSE)) {
    const text = now(LICENSE), own = creditsIn(text), old = creditsIn(await was(LICENSE)), news = gained(old.blocks, own.blocks), out = new Map();
    let blocks = own.blocks;
    for (const { block, instead } of news) {
      const place = creditedIn(block, places);
      if (!place) { look.push(`${LICENSE}: this credit isn't for one place, so it stays: ${block.slice(0, 90)}`); continue; }
      // A place's older credits come along, so its new file is complete.
      if (!out.has(place)) out.set(place, own.blocks.filter((b) => creditedIn(b, places)?.id === place.id));
      blocks = instead ? blocks.map((b) => (b === block ? instead : b)) : blocks.filter((b) => b !== block);
    }
    for (const [place, list] of out) { const file = `places/${place.id}/SOURCES.md`; save(file, `# Sources for ${place.name}\n\n${NOTE}\n\n${list.join("\n")}\n`); moved.push(file); }
    save(LICENSE, [...own.above, ...blocks, ...own.below].join("\n"));
  }

  if (changed.includes(LESSONS)) {
    const fresh = [...new Set((await must("git", ["diff", "--name-only", "--diff-filter=A", base, "HEAD", "--", "places/*/*/place.json"], { cwd: at })).split("\n").filter(Boolean).map((f) => f.split("/").slice(1, 3).join("/")))];
    const text = now(LESSONS), found = lessonsIn(await must("git", ["diff", "-U0", base, "HEAD", "--", LESSONS], { cwd: at }), text);
    if (fresh.length === 1 && found.length) {
      const place = places.find((p) => p.id === fresh[0]), lines = text.split("\n"), by = new Map(), file = `places/${place.id}/LESSONS.md`;
      for (const l of found) by.set(l.under, [...(by.get(l.under) ?? []), l.text]);
      for (const l of found.toReversed()) lines.splice(l.from, l.size);
      save(file, `# What we learned building ${place.name}\n\n${[...by].map(([under, list]) => `## ${under}\n\n${list.join("\n")}\n`).join("\n")}`);
      save(LESSONS, lines.join("\n"));
      moved.push(file);
    } else if (found.length) look.push(`${LESSONS}: ${found.length} new lessons stay, because the pull request doesn't add exactly one place`);
  }
  if (!moved.length) return { moved, look };
  await must("git", ["add", "-A"], { cwd: at });
  await must("git", ["commit", "-q", "-m", "Move this place's lines into its own files"], { cwd: at });
  return { moved, look };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const at = resolve(process.argv[2] ?? "."), done = await split(at, process.argv[3]);
  if (!done) console.log("This branch already has a file for each city.");
  else { console.log(done.moved.length ? `Moved into:\n${done.moved.map((f) => `- ${f}`).join("\n")}` : "Nothing to move."); if (done.look.length) console.log(`Look at these:\n${done.look.map((f) => `- ${f}`).join("\n")}`); }
}

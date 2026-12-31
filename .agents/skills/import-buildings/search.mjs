// Lists GitHub projects that may have open 3D buildings and that you haven't seen yet. It only reads, and it contacts nobody.
//   node .agents/skills/import-buildings/search.mjs [--days 10] [--seen .cache/import-buildings/seen.json] [--only 2]
// The searches are in searches.txt. --only runs just the first few, to try it out. What it prints is added to the list of seen projects, so the next run shows only new ones.
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";

const DAY = 86400000, isoDay = (t) => new Date(t).toISOString().slice(0, 10);

/** The projects in `found` that are new, with the most stars first. Forks are left out. */
export function fresh(found, seen) {
  const known = new Set(seen), by = new Map();
  for (const r of found) if (!r.fork && !known.has(r.full_name)) by.set(r.full_name, r);
  return [...by.values()].sort((a, b) => b.stargazers_count - a.stargazers_count);
}
export const line = (r) => `${r.full_name} | ${r.license?.spdx_id ?? "no license"} | ${r.stargazers_count} stars | ${(r.description ?? "").replace(/\s+/g, " ").slice(0, 140)}`;
/** From when to search. A few days overlap, because GitHub's search can lag. */
export const since = (last, days, now = Date.now()) => isoDay(last ? Date.parse(last) - 3 * DAY : now - days * DAY);

async function main() {
  const { values } = parseArgs({ options: { days: { type: "string", default: "3650" }, seen: { type: "string", default: ".cache/import-buildings/seen.json" }, only: { type: "string" } } });
  const had = existsSync(values.seen) ? JSON.parse(readFileSync(values.seen, "utf8")) : { last: null, names: [] };
  const from = since(had.last, Number(values.days)), all = readFileSync(join(import.meta.dirname, "searches.txt"), "utf8").split("\n").map((q) => q.trim()).filter(Boolean), list = values.only ? all.slice(0, Number(values.only)) : all;
  const found = [], failed = [], call = promisify(execFile);
  for (const q of list) {
    const start = Date.now();
    // By the last push and not by age: an old project can gain a license or its first building.
    try { found.push(...JSON.parse((await call("gh", ["api", "-X", "GET", "search/repositories", "-f", `q=${q} pushed:>=${from}`, "-f", "per_page=100"], { maxBuffer: 1 << 26 })).stdout).items); } catch { failed.push(q); }
    // GitHub allows 30 searches a minute.
    await new Promise((done) => { setTimeout(done, Math.max(0, 2100 - (Date.now() - start))); });
  }
  const news = fresh(found, had.names);
  for (const r of news) console.log(line(r));
  console.log(`${news.length} new since ${from}. ${failed.length} of ${list.length} searches failed.`);
  for (const q of failed) console.log(`Failed: ${q}`);
  if (failed.length === list.length) process.exit(1);
  // Only a full run moves the date on, so nothing is missed after a failure or a trial.
  mkdirSync(dirname(resolve(values.seen)), { recursive: true });
  writeFileSync(values.seen, JSON.stringify({ last: failed.length || values.only ? had.last : isoDay(Date.now()), names: [...new Set([...had.names, ...news.map((r) => r.full_name)])].sort() }, null, 1));
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();

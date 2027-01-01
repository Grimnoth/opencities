import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, beforeEach, test } from "node:test";
import { build } from "esbuild";
import { filesOf, isGood, keep, listToSave, readMerged, SAVED } from "../src/lib/merged.ts";

const pull = (number, user = "ada", more = {}) => ({ number, title: `Add tower ${number}`, merged_at: `2026-12-${String(10 + (number % 18)).padStart(2, "0")}T00:00:00Z`, user: { login: user, type: "User" }, files: ["+site/a.ts"], ...more });
const refused = async () => { throw new Error("GitHub answered 403"); };
const late = async () => { throw new DOMException("The operation was aborted due to timeout", "TimeoutError"); };
const site = (answer, status = 200) => async () => Response.json(answer, { status });
const quiet = { say: () => {}, wait: async () => {} };

const files = (nodes, next) => ({ pageInfo: { hasNextPage: Boolean(next), endCursor: next ?? null }, nodes: nodes.map(([path, changeType]) => ({ path, changeType })) });
const node = (number, more = {}) => ({ number, title: `Add tower ${number}`, mergedAt: "2026-12-10T00:00:00Z", author: { __typename: "User", login: "ada" }, ...more });
const listed = (nodes, next) => ({ repository: { pullRequests: { pageInfo: { hasNextPage: Boolean(next), endCursor: next ?? null }, nodes } } });
/** What GitHub says when it is asked for the files of some pull requests, or null for any other question. `first` has those that aren't one new file. */
const filesFor = (q, first = {}) => { const asked = [...q.matchAll(/p(\d+):pullRequest/g)].map((m) => m[1]); return asked.length ? { repository: Object.fromEntries(asked.map((n) => [`p${n}`, { files: first[n] ?? files([["site/a.ts", "ADDED"]]) }])) } : null; };

test("the list is read page by page, and one refused page fails it all", async () => {
  const ask = async (q) => filesFor(q) ?? (q.includes('after:"two"') ? listed([node(3, { author: { __typename: "Bot", login: "robot" } }), node(4, { author: null }), node(5)]) : listed([node(1), node(2)], "two"));
  const all = await readMerged(ask);
  assert.deepEqual(all.map((p) => p.number), [1, 2, 5]);
  assert.ok(isGood(all));
  assert.deepEqual(all[0].files, ["+site/a.ts"]);
  for (const page of ["after:", "p5:"]) await assert.rejects(readMerged(async (q) => (q.includes(page) ? refused() : ask(q))), /403/);
});

test("a long list of files is read to its end, but only once", async () => {
  let asked = 0;
  const ask = async (q) => { asked++; return filesFor(q, { 7: files([["places/fi/turku/buildings/w1.json", "MODIFIED"]], "more") }) ?? (q.includes("pullRequest(number:7)") ? { repository: { pullRequest: { files: files([["places/fi/turku/buildings/w2.json", "ADDED"]]) } } } : listed([node(7)])); };
  const [first] = await readMerged(ask);
  assert.deepEqual([first.files, asked], [["places/fi/turku/buildings/w1.json", "+places/fi/turku/buildings/w2.json"], 3]);
  assert.deepEqual([await readMerged(ask, [first]), asked], [[first], 4]);
});

test("files are asked for only where they aren't known, 25 pull requests at a time, and titles and names are always new", async () => {
  const questions = [], ask = async (q) => { questions.push(q); return filesFor(q) ?? listed(Array.from({ length: 40 }, (_, i) => node(i + 1))); };
  const all = await readMerged(ask), of = (q) => [...q.matchAll(/p(\d+):/g)].length;
  assert.deepEqual([all.length, ...questions.map(of)], [40, 0, 25, 15]);
  questions.length = 0;
  const known = all.filter((p) => p.number !== 3).map((p) => ({ ...p, title: "An old title", user: { login: "old-name", type: "User" }, files: ["+kept"] }));
  const again = await readMerged(ask, known);
  assert.deepEqual(questions.map(of), [0, 1]);
  assert.match(questions[1], /p3:pullRequest\(number:3\)/);
  assert.ok(again.every((p) => p.title === `Add tower ${p.number}` && p.user.login === "ada" && p.files[0] === (p.number === 3 ? "+site/a.ts" : "+kept")));
});

test("only the files that a certificate needs are kept", () => {
  const all = [["places/fi/turku/scene.json", "modified"], ["places/fi/turku/facts.json", "modified"], ["places/fi/turku/place.json", "added"], ["places/fi/turku/models/a.json", "added"], ["places/fi/turku/near/a.bin", "added"], ["places/fi/turku/buildings/w9.json", "removed"], ["site/a.ts", "modified"], ["site/b.ts", "modified"]].map(([filename, status]) => ({ filename, status }));
  assert.deepEqual(keep(all), ["places/fi/turku/scene.json", "+places/fi/turku/place.json", "+places/fi/turku/models/a.json", "site/a.ts"]);
  assert.deepEqual(filesOf(keep(all))[1], { filename: "places/fi/turku/place.json", status: "added" });
});

test("a refusal, an error or an empty list is never good", () => {
  for (const bad of [[], null, undefined, { message: "API rate limit exceeded" }, "", [pull(1), {}], [pull(1, "ada", { title: undefined })], [pull(1, "ada", { files: undefined })]]) assert.equal(isGood(bad), false);
  assert.equal(isGood([pull(1)]), true);
});

test("a new version takes the live site's list when GitHub refuses, is late or sends nothing", async () => {
  for (const ask of [refused, late, async () => listed([])]) assert.deepEqual(await listToSave({ own: true, ask, get: site([pull(7)]), ...quiet }), [pull(7)]);
  assert.deepEqual(await listToSave({ own: true, ask: async (q) => filesFor(q) ?? listed([node(8)]), get: site([pull(7)]), ...quiet }), [pull(8, "ada", { merged_at: "2026-12-10T00:00:00Z" })]);
});

test("without any good list, nothing is saved, and GitHub is asked again only after a wait", async () => {
  const waits = [];
  for (const get of [site([]), site({ error: "not found" }, 404), late]) assert.equal(await listToSave({ own: true, ask: refused, get, say: () => {}, wait: async (ms) => { waits.push(ms); } }), null);
  assert.deepEqual(waits, [60_000, 60_000, 60_000]);
});

test("a test or a fork asks the live site and leaves GitHub alone", async () => {
  let asked = 0;
  assert.deepEqual(await listToSave({ own: false, ask: async () => { asked++; return [pull(8)]; }, get: site([pull(7)]), ...quiet }), [pull(7)]);
  assert.equal(asked, 0);
});

// The real code behind the certificates, in a small folder of its own.
const home = mkdtempSync(join(tmpdir(), "merged-")), data = join(home, "public/places"), before = process.cwd(), real = globalThis.fetch;
mkdirSync(data, { recursive: true });
const write = (file, value) => writeFileSync(join(data, file), JSON.stringify(value));
write("index.json", []); write("credits.json", []); write("works.json", {});
await build({ entryPoints: [join(import.meta.dirname, "../src/lib/contributors.ts")], bundle: true, platform: "node", format: "esm", outfile: join(home, "contributors.mjs"), logLevel: "error" });
const { findCertificate, contributors, generalOf, changes } = await import(join(home, "contributors.mjs"));
process.chdir(home);
let asked = [];
/** Everything outside, where `answer` says what GitHub sends for a path. */
const github = (answer) => { asked = []; globalThis.fetch = async (url) => { asked.push(String(url)); return answer(String(url)); }; };
beforeEach(() => { write(SAVED, [pull(7)]); });
after(() => { globalThis.fetch = real; process.chdir(before); rmSync(home, { recursive: true, force: true }); });

test("certificates, the contributors and what they added never ask GitHub", async () => {
  github(refused);
  assert.equal((await findCertificate("ada/7")).path, "ada/7");
  assert.equal(await findCertificate("ada/turku"), undefined);
  const [ada] = await contributors();
  assert.deepEqual([ada.user, ada.pulls], ["ada", [{ number: 7, title: "Add tower 7" }]]);
  await generalOf(ada);
  assert.deepEqual(asked, []);
});

test("the news shows work on places, the place somebody added before the ones they built in", async () => {
  write("index.json", [{ id: "fi/turku", name: "Turku" }, { id: "fi/oulu", name: "Oulu" }]);
  write(SAVED, [
    pull(9, "eve", { files: ["places/fi/turku/buildings/w1.json", "+places/fi/oulu/place.json", "+places/fi/oulu/buildings/w2.json"] }),
    pull(8, "ada", { files: ["site/a.ts", "places/fi/turku/place.json", "places/xx/gone/buildings/w1.json"] }),
    pull(7, "ada", { files: ["places/fi/turku/buildings/w1.json", "+places/fi/turku/bridges/b.json"] }),
  ]);
  const all = await changes();
  assert.deepEqual(all.filter((n) => n.when && n.place).map((n) => [n.path, n.user, n.place, n.did]).sort().reverse(), [["eve/9", "eve", "fi/oulu", { added: 1, buildings: 1 }], ["ada/7", "ada", "fi/turku", { buildings: 1, bridges: 1 }]]);
  // A change to the site itself is there too, with its title.
  assert.ok(all.some((n) => n.path === "ada/8" && !n.place && n.title));
  write("index.json", []);
});

test("a certificate that is newer than this version of the site comes from GitHub", async () => {
  github((url) => (/\/pulls\/9\/files/.test(url) ? Response.json([{ filename: "site/a.ts", status: "added" }]) : /\/pulls\/9$/.test(url) ? Response.json({ ...pull(9), files: undefined }) : /\/pulls\/10$/.test(url) ? Response.json({ ...pull(10), merged_at: null }) : new Response(null, { status: 404 })));
  assert.equal((await findCertificate("ada/9")).path, "ada/9");
  assert.equal(await findCertificate("eve/9"), undefined);
  assert.equal(await findCertificate("ada/10"), undefined);
  assert.equal(await findCertificate("ada/99"), undefined);
});

test("while GitHub refuses or is late, a new certificate is ready soon, never missing", async () => {
  const warn = console.warn; console.warn = () => {};
  for (const answer of [() => new Response(null, { status: 403 }), late]) { github(answer); assert.equal(await findCertificate("ada/9"), "soon"); }
  console.warn = warn;
});

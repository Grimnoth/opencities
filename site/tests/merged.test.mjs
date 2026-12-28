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
const node = (number, more = {}) => ({ number, title: `Add tower ${number}`, mergedAt: "2026-12-10T00:00:00Z", author: { __typename: "User", login: "ada" }, files: files([["site/a.ts", "ADDED"]]), ...more });
const listed = (nodes, next) => ({ repository: { pullRequests: { pageInfo: { hasNextPage: Boolean(next), endCursor: next ?? null }, nodes } } });

test("the list is read page by page, and one refused page fails it all", async () => {
  const ask = async (q) => (q.includes('after:"two"') ? listed([node(3, { author: { __typename: "Bot", login: "robot" } }), node(4, { author: null }), node(5)]) : listed([node(1), node(2)], "two"));
  const all = await readMerged(ask);
  assert.deepEqual(all.map((p) => p.number), [1, 2, 5]);
  assert.ok(isGood(all));
  await assert.rejects(readMerged(async (q) => (q.includes("after:") ? refused() : ask(q))), /403/);
});

test("a long list of files is read to its end, but only once", async () => {
  let asked = 0;
  const ask = async (q) => { asked++; return q.includes("pullRequest(number:7)") ? { repository: { pullRequest: { files: files([["places/fi/turku/buildings/w2.json", "ADDED"]]) } } } : listed([node(7, { files: files([["places/fi/turku/buildings/w1.json", "MODIFIED"]], "more") })]); };
  const [first] = await readMerged(ask);
  assert.deepEqual([first.files, asked], [["places/fi/turku/buildings/w1.json", "+places/fi/turku/buildings/w2.json"], 2]);
  assert.deepEqual([await readMerged(ask, [first]), asked], [[first], 3]);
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
  assert.deepEqual(await listToSave({ own: true, ask: async () => listed([node(8)]), get: site([pull(7)]), ...quiet }), [pull(8, "ada", { merged_at: "2026-12-10T00:00:00Z" })]);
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
const { findCertificate, contributors, generalOf } = await import(join(home, "contributors.mjs"));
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

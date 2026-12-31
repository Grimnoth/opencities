import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { bucketOf, isLarge, sendMaps } from "../scripts/maps.mjs";
import { clean, unused } from "../scripts/clean-maps.mjs";
import { pretendR2 } from "../scripts/pretend-r2.mjs";

const FILES = { "place.json": '{"id":"aa/one"}', "facts.json": "{}", "preview.jpg": "p", "about/0.json": "{}", "scene.json": '{"a":1}', "trees.bin": "trees", "near-small.webp": "photo", "squares/abc/base.json": "{}", "near/w1.bin": "near" };
const read = (f) => JSON.parse(readFileSync(f, "utf8"));

async function around(work, hooks = {}) {
  const dir = mkdtempSync(join(tmpdir(), "maps-")), store = join(dir, "store"), to = join(dir, "places");
  mkdirSync(store);
  const make = (id, files = FILES) => { for (const [f, text] of Object.entries(files)) { mkdirSync(join(to, id, f, ".."), { recursive: true }); writeFileSync(join(to, id, f), text); } };
  const server = pretendR2(store, hooks); await new Promise((go) => server.listen(0, "127.0.0.1", go));
  const url = `http://127.0.0.1:${server.address().port}`, env = { MAPS_URL: url, R2_ENDPOINT: `${url}/bucket`, R2_ACCESS_KEY_ID: "k", R2_SECRET_ACCESS_KEY: "s" };
  try { await work({ store, to, make, url, env }); } finally { server.close(); server.closeAllConnections(); rmSync(dir, { recursive: true }); }
}

test("only the files that the site's own pages don't read are moved", () => {
  for (const f of ["scene.json", "street.json", "furniture.json", "signs.json", "road-facts.json", "trees.bin", "christmas.json", "lights.json", "lights-signs.webp", "far.webp", "mid-first.webp", "beyond-small.webp", "squares/ab/base.json", "near/w1-small.bin"]) assert.ok(isLarge(f), f);
  for (const f of ["place.json", "facts.json", "edits.json", "edits-light.json", "sights.json", "about/0.json", "preview.jpg", "preview-small.webp"]) assert.ok(!isLarge(f), f);
});

test("without settings nothing changes", () => around(async ({ to, make }) => {
  make("aa/one"); await sendMaps(to, ["aa/one"], {}, () => {});
  assert.equal(read(join(to, "aa/one/place.json")).files, undefined);
}));

test("a new version sends only the places that changed, and the site can drop its copy", () => around(async ({ store, to, make, url, env }) => {
  const said = [], say = (s) => said.push(s), at = (id) => read(join(to, id, "place.json")).files;
  make("aa/one"); make("aa/two"); await sendMaps(to, ["aa/one", "aa/two"], env, say);
  assert.match(said.at(-1), /^2 places use R2, 2 of them/);
  const first = at("aa/one");
  assert.equal(await (await fetch(`${first}/scene.json`)).text(), FILES["scene.json"]);
  assert.ok(existsSync(join(to, "aa/one/scene.json")), "the site keeps its copy at first");
  make("aa/one"); make("aa/two", { ...FILES, "trees.bin": "more trees" }); await sendMaps(to, ["aa/one", "aa/two"], { ...env, MAPS_ONLY: "1" }, say);
  assert.match(said.at(-1), /^2 places use R2, 1 of them/);
  assert.equal(at("aa/one"), first);
  assert.deepEqual(readdirSync(join(to, "aa/one")).sort(), ["about", "facts.json", "place.json", "preview.jpg"]);
  // A preview has no key, and uses what is there already.
  make("aa/one"); make("aa/two", { ...FILES, "trees.bin": "other" }); await sendMaps(to, ["aa/one", "aa/two"], { MAPS_URL: url, MAPS_ONLY: "1" }, say);
  assert.equal(at("aa/one"), first);
  assert.equal(at("aa/two"), undefined);
  assert.ok(existsSync(join(to, "aa/two/trees.bin")));
  assert.equal(readdirSync(join(store, "builds")).length, 2);
}));

test("a place that can't be sent stays on the site", () => around(async ({ to, make, env }) => {
  const said = []; make("aa/one"); make("aa/two");
  await sendMaps(to, ["aa/one", "aa/two"], { ...env, MAPS_ONLY: "1" }, (s) => said.push(s));
  assert.equal(read(join(to, "aa/two/place.json")).files, undefined);
  assert.ok(existsSync(join(to, "aa/two/squares/abc/base.json")));
  assert.ok(read(join(to, "aa/one/place.json")).files);
  assert.match(said[0], /aa\/two keeps its large files/);
}, { fail: (method, key) => method === "PUT" && key.startsWith("aa/two") && key.endsWith("trees.bin") ? 403 : 0 }));

test("a place that can't be looked up stays on the site, and the others still move", () => around(async ({ store, to, make, env }) => {
  const said = [], ids = Array.from({ length: 20 }, (_, n) => `aa/n${n}`); for (const id of ids) make(id, { ...FILES, "trees.bin": id });
  await sendMaps(to, ids, { ...env, MAPS_ONLY: "1" }, (s) => said.push(s));
  assert.equal(read(join(to, "aa/n7/place.json")).files, undefined);
  assert.ok(existsSync(join(to, "aa/n7/scene.json")));
  for (const id of ids.filter((id) => id !== "aa/n7")) assert.ok(read(join(to, id, "place.json")).files.includes(`/${id}/`), id);
  assert.match(said.at(-1), /^19 places use R2, 19 of them new or changed. 1 stay/);
  const [list] = readdirSync(join(store, "builds"));
  assert.deepEqual(read(join(store, "builds", list)).map((at) => at.split("/").slice(0, 2).join("/")), ids.filter((id) => id !== "aa/n7"), "the list keeps the order of the places");
}, { fail: (method, key) => method === "HEAD" && key.startsWith("aa/n7/") ? 403 : 0 }));

test("cleaning up keeps every folder that a recent version uses", () => around(async ({ store, to, make, env }) => {
  const quiet = () => {}, old = new Date(Date.now() - 40 * 86400_000), folder = () => readdirSync(join(store, "aa/one"));
  const age = (dir) => { for (const f of readdirSync(dir, { recursive: true, withFileTypes: true })) if (f.isFile()) utimesSync(join(f.parentPath, f.name), old, old); };
  make("aa/one"); await sendMaps(to, ["aa/one"], env, quiet); const [gone] = folder(); age(store);
  make("aa/one", { ...FILES, "trees.bin": "new" }); await sendMaps(to, ["aa/one"], env, quiet);
  mkdirSync(join(store, "music/places"), { recursive: true }); writeFileSync(join(store, "music/places/x.m4a"), "tune"); age(join(store, "music"));
  assert.deepEqual(await clean(bucketOf(env), false, quiet), [`aa/one/${gone}`]);
  assert.equal(folder().length, 2, "it only lists them");
  await clean(bucketOf(env), true, quiet);
  assert.ok(!existsSync(join(store, "aa/one", gone, "done")));
  assert.deepEqual(await clean(bucketOf(env), true, quiet), []);
  assert.ok(existsSync(join(store, "music/places/x.m4a")));
  assert.deepEqual(unused(new Map([["aa/one/x", { at: 0 }]]), []), [], "with no list of versions, nothing goes");
}, { page: 3 }));

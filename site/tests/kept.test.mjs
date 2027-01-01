import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { build as bundled } from "esbuild";
import { bundle, fingerprintOf, keeperOf, keptOrMade, unbundle } from "../scripts/kept.mjs";
import { pretendR2 } from "../scripts/pretend-r2.mjs";

async function around(work, hooks = {}) {
  const dir = mkdtempSync(join(tmpdir(), "kept-")), store = join(dir, "store"), asked = [];
  mkdirSync(store);
  const server = pretendR2(store, { ...hooks, fail: (method, key) => { asked.push(`${method} ${key}`); return hooks.fail?.(method, key); } }); await new Promise((go) => server.listen(0, "127.0.0.1", go));
  const url = `http://127.0.0.1:${server.address().port}`, env = { MAPS_URL: url, R2_ENDPOINT: `${url}/bucket`, R2_ACCESS_KEY_ID: "k", R2_SECRET_ACCESS_KEY: "s" };
  /** One build of these places, each with what it is made from. It tells which were made, what the site got and what was said. */
  const build = async (from, { settings = env, sample = 0, make = (id) => `${id} from ${from[id]}` } = {}) => {
    const made = [], got = {}, said = [];
    await keptOrMade(Object.entries(from).map(([id, fingerprint]) => ({ id, fingerprint })), async (id) => { made.push(id); return { files: new Map([["place.json", make(id)], ["squares/ab/1.json", Buffer.from([0, 255, 7])]]), facts: { size: from[id].length } }; },
      async (id, { files, facts }) => { assert.equal(got[id], undefined, "each place is used once"); got[id] = [String(files.get("place.json")), [...files.get("squares/ab/1.json")], facts.size]; }, { keeper: keeperOf(settings), sample, say: (s) => said.push(s) });
    return { made: made.sort(), got, said };
  };
  try { await work({ store, env, build, asked }); } finally { server.close(); server.closeAllConnections(); rmSync(dir, { recursive: true }); }
}
const whole = (from) => Object.fromEntries(Object.entries(from).map(([id, f]) => [id, [`${id} from ${f}`, [0, 255, 7], f.length]]));

test("only the places that changed are made, and the site gets the same files", () => around(async ({ build }) => {
  const one = { "aa/one": "1", "aa/two": "2", "bb/new": "3" }, two = { ...one, "aa/two": "22" };
  const first = await build(one);
  assert.deepEqual(first.made, ["aa/one", "aa/two", "bb/new"]);
  assert.deepEqual(first.got, whole(one));
  const second = await build(two);
  assert.deepEqual(second.made, ["aa/two"]);
  assert.deepEqual(second.got, whole(two));
  assert.match(second.said.at(-1), /^2 places are unchanged and were reused, 1 were made/);
  assert.deepEqual((await build(two)).made, []);
  // Going back to an older version makes it again, because only the newest result is kept.
  assert.deepEqual((await build(one)).got, whole(one));
}));

test("without settings every place is made, and a preview reads but never writes", () => around(async ({ build, env, store }) => {
  const from = { "aa/one": "1", "aa/two": "2" }, preview = { MAPS_URL: env.MAPS_URL };
  assert.deepEqual((await build(from, { settings: {} })).made, ["aa/one", "aa/two"]);
  assert.deepEqual((await build(from, { settings: preview })).got, whole(from));
  assert.ok(!existsSync(join(store, "kept")));
  await build(from);
  const changed = { ...from, "aa/two": "of a pull request" };
  assert.deepEqual((await build(changed, { settings: preview })).made, ["aa/two"]);
  assert.deepEqual((await build(from)).made, []);
  assert.deepEqual((await build(from, { settings: { ...env, FRESH: "1" } })).made, ["aa/one", "aa/two"]);
}));

test("when a saved result is wrong, no saved result is used", () => around(async ({ build }) => {
  const from = { "aa/one": "1", "aa/two": "2", "aa/three": "3" };
  await build(from);
  assert.deepEqual((await build(from, { sample: 2 })).got, whole(from));
  // Something that the fingerprint misses changed, so the same place now comes out differently.
  const make = (id) => `${id}, now different`, { got, said } = await build(from, { sample: 2, make });
  for (const id of Object.keys(from)) assert.equal(got[id][0], make(id));
  assert.match(said[0], /came out differently than its saved result/);
  assert.deepEqual((await build(from, { sample: 3, make })).said.length, 1, "the new results were saved over the wrong ones");
}));

test("a damaged result is made again", () => around(async ({ build, store }) => {
  const from = { "aa/one": "1", "aa/two": "2" }, file = join(store, "kept/aa/one");
  await build(from);
  for (const wrong of [readFileSync(file).subarray(0, 60), Buffer.alloc(0), Buffer.from("something else that is a lot longer than a checksum")]) {
    writeFileSync(file, wrong);
    const { made, got, said } = await build(from);
    assert.deepEqual(made, ["aa/one"]);
    assert.deepEqual(got, whole(from));
    assert.match(said[0], /aa\/one: it is damaged/);
  }
}));

test("when R2 is down, everything is made without asking it for every place", () => {
  const from = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`aa/p${i}`, `${i}`]));
  return around(async ({ build, asked }) => {
    const { got, made } = await build(from, { sample: 3 });
    assert.equal(made.length, 40);
    assert.deepEqual(got, whole(from));
    assert.ok(asked.length < 15, `${asked.length} questions`);
  }, { fail: () => 403 });
});

test("a fingerprint changes with every file, name and thing handed in, and with nothing else", () => {
  const dir = mkdtempSync(join(tmpdir(), "finger-")), of = (...rest) => fingerprintOf(dir, {}, ...rest);
  try {
    mkdirSync(join(dir, "buildings"));
    writeFileSync(join(dir, "place.json"), "{}"); writeFileSync(join(dir, "buildings/w1.json"), "a");
    const seen = [of("code", { near: [] })];
    assert.equal(of("code", { near: [] }), seen[0]);
    seen.push(of("other code", { near: [] }), of("code", { near: [{ id: "w2" }] }));
    writeFileSync(join(dir, "buildings/w1.json"), "b"); seen.push(of("code", { near: [] }));
    writeFileSync(join(dir, "buildings/w3.json"), ""); seen.push(of("code", { near: [] }));
    rmSync(join(dir, "buildings/w1.json")); seen.push(of("code", { near: [] }));
    assert.equal(new Set(seen).size, seen.length);
  } finally { rmSync(dir, { recursive: true }); }
});

test("a saved result can't write outside its place", () => {
  for (const name of ["../two/place.json", "/etc/hosts", "about/../../x"]) assert.throws(() => unbundle(bundle("f", { files: new Map([[name, "x"]]), facts: {} })), /outside the place/);
  assert.throws(() => unbundle(bundle("f", { files: new Map([["a", "long"]]), facts: {} }).subarray(0, -1)), /isn't complete/);
});

test("the site's words and pages aren't a part of any place, so changing them makes none again", async () => {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const { metafile: { inputs } } = await bundled({ entryPoints: [join(root, "site/scripts/place.mjs")], absWorkingDir: root, bundle: true, format: "esm", platform: "node", write: false, metafile: true });
  assert.deepEqual(Object.keys(inputs).filter((f) => f.startsWith("site/")).sort(), ["site/scripts/parts.mjs", "site/scripts/place.mjs", "site/scripts/shared-decks.mjs", "site/src/lib/shops.ts"]);
});

test("what makes a place still loads as one bundle, as prepare.mjs uses it", async () => {
  const { outputFiles: [maker] } = await bundled({ entryPoints: [fileURLToPath(new URL("../scripts/place.mjs", import.meta.url))], bundle: true, minify: true, format: "esm", platform: "node", write: false });
  const { makePlace } = await import(`data:text/javascript;base64,${Buffer.from(maker.contents).toString("base64")}`);
  assert.equal(typeof makePlace, "function");
});

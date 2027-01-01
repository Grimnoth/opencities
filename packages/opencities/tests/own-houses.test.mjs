import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { offStreets, addHouses, clearTrees, loadOf, missing, roofsFrom, withHeights } from "../src/builder/houses.mjs";
import { listed, mappedOf } from "../src/builder/overture.mjs";
import { buildScene } from "../src/builder/scene.mjs";

const M = 1 / 111320, square = (x, y, w = 10) => [[x, y], [x + w, y], [x + w, y + w], [x, y + w]];
/** A house of 10 m whose corner is x meters east and y north of the center of a map at 0, 0. */
const house = (i, x, y, more = {}) => ({ id: `w${i}`, ring: square(x, y).map(([e, n]) => [e * M, n * M]), ...more });
const way = (i, x, y, w = 10) => ({ type: "way", id: i, tags: { building: "house" }, geometry: [...square(x, y, w), [x, y]].map(([e, n]) => ({ lat: n * M, lon: e * M })) });
/** Streets of ten houses, 100 m apart, out to the edge of the map. */
const town = (n) => Array.from({ length: n }, (_, i) => [i + 1, (i % 10) * 12 - 60, Math.floor(i / 10) * 100 - 900]);
const row = (id, high, ring) => [id, high * 2, ...ring.flat().map((v) => v * 2)];

test("a map with more houses than it can draw joins them, so no street far from the center stands empty", () => {
  const build = (most, own) => buildScene({ center: [0, 0], reach: 1000, kind: "city", map: { buildings: town(180).map((h) => way(...h)), parts: [], ground: [] }, most, own }).scene;
  const streets = (scene) => new Set(scene.buildings.flatMap((b) => b.filter((_, i) => i > 1 && i % 2).map((y) => Math.round(y / 200)))).size;
  // Three times as many as fit. The far streets were dropped before.
  const joined = build(60);
  assert.equal(streets(joined), 18);
  assert.ok(joined.buildings.some((b) => b[0] === 0));
  // Those around the center keep their own shape, as they always did.
  const near = new Set(joined.buildings.map((b) => b[0]));
  assert.ok(town(180).filter(([, x, y]) => Math.hypot(x + 5, y + 5) < 390).every(([i]) => near.has(`w${i}`)));
  // A few too many: the smallest go, and every other house keeps its shape.
  const spare = build(160);
  assert.equal(spare.joinedFrom, undefined);
  assert.ok(spare.buildings.length >= 160 && spare.buildings.every((b) => b[0]));
  // A place can ask for a neighborhood to keep every outline.
  const kept = new Set(build(60, [{ at: [-900 * M, 0], reach: 130 }]).buildings.map((b) => b[0]));
  assert.ok(Array.from({ length: 20 }, (_, i) => `w${i + 1}`).every((id) => kept.has(id)));
});

test("only houses that aren't on the map count as missing", () => {
  const scene = { buildings: [row("w1", 6, square(0, 0))], parts: [[12, 0, 0, 0, 0, 0, "", "", 1, "w2", ...square(40, 0).flat().map((v) => v * 2)]], roads: [] };
  const all = [house(1, 0, 0), house(2, 40, 0), house(3, 2, 2), house(4, 80, 0), house(5, 81, 1), house(6, 120, 0), { id: "w7", ring: square(160, 0, 3).map(([e, n]) => [e * M, n * M]) }, house(8, 5000, 0)];
  // 3 stands on 1, 5 on 4, 6 is one to leave out, 7 is a shed and 8 lies outside the map.
  assert.deepEqual(missing(scene, all, { center: [0, 0], half: 1050, skip: ["w6"] }).map((b) => b.id), ["w4"]);
});

test("a house gets the scan's height, then the map's, then the usual one nearby, and one that the scan finds gone stays out", () => {
  const scene = { buildings: Array.from({ length: 24 }, (_, i) => row(`w${i + 1}`, 7, square(i * 12, 0))) }, at = (id, more) => ({ id, ring: square(0, 40).map((q) => q.map((v) => v * 2)), c: [10, 90], size: 100, ...more });
  const { houses, counts } = withHeights([at("w101"), at("w102", { m: 9 }), at("w103", { floors: 2 }), at("w104"), at("w105")], scene, (b) => ({ w101: 5, w104: null })[b.id]);
  assert.deepEqual(houses.map((b) => [b.id, b.height]), [["w101", 5], ["w102", 9], ["w103", 6.6], ["w105", 7]]);
  assert.deepEqual(counts, { measured: 1, known: 2, guessed: 1, gone: 1 });
});

test("a scan says how high a roof is, that nothing stands there, or that it never looked", () => {
  const half = 20, n = 40, flat = (v) => new Int16Array(n * n).fill(v), hills = { half, across: 2, low: 0, steps: [100, 0, 0, 0] }, b = { ring: square(-5, -5).map((q) => q.map((v) => v * 2)), c: [0, 0], size: 100 };
  assert.ok(Math.abs(roofsFrom({ roof: flat(170), ground: flat(-32768), half, n }, hills)(b) - 7) < 0.01);
  assert.equal(roofsFrom({ roof: flat(-32768), ground: flat(100), half, n }, hills)(b), null);
  assert.equal(roofsFrom({ roof: flat(-32768), ground: flat(-32768), half, n }, hills)(b), undefined);
  // A map that was never measured has no ground of its own to count from, so the scan's ground beside the house is used.
  const ground = flat(120), roof = flat(-32768);
  for (let r = 15; r < 25; r++) for (let c = 15; c < 25; c++) { ground[r * n + c] = -32768; roof[r * n + c] = 180; }
  assert.ok(Math.abs(roofsFrom({ roof, ground, half, n })(b) - 6) < 0.01);
});

test("houses go into a finished map, trees inside them go, and a second run changes nothing", async () => {
  const folder = mkdtempSync(join(tmpdir(), "houses-")), all = town(60).map(([i, x, y]) => house(i, x, y, { m: 6 })), first = [row("w1", 6, square(-60, -900))];
  writeFileSync(join(folder, "place.json"), JSON.stringify({ name: "Here", country: "Nowhere", center: [0, 0], reach: 1000, most: 10, ownHouses: [{ at: [-800 * M, 0], reach: 90 }], counts: { mapped: 60, drawn: 1, trees: 2, mappedTrees: 1 } }, null, 2));
  writeFileSync(join(folder, "scene.json"), JSON.stringify({ buildings: first, roads: [] }));
  const trees = Buffer.alloc(12);
  [[-42 * 2, -795 * 2, 1], [0, 0, 1]].flat().forEach((v, i) => trees.writeInt16LE(v, i * 2));
  writeFileSync(join(folder, "trees.bin"), trees);
  const run = () => addHouses(folder, () => {}, { read: async () => all, load: () => 0 }), open = () => readFileSync(join(folder, "scene.json"), "utf8");
  const made = await run(), once = open(), scene = JSON.parse(once);
  assert.deepEqual([made.own, made.joined], [10, 49]);
  assert.deepEqual(scene.buildings[0], first[0]);
  assert.equal(scene.joinedFrom, 11);
  assert.ok(scene.buildings.slice(11).every((b) => b[0] === 0) && scene.buildings.length > 11);
  assert.equal(readFileSync(join(folder, "trees.bin")).length, 6);
  const counts = () => JSON.parse(readFileSync(join(folder, "place.json"), "utf8")).counts, told = counts();
  assert.deepEqual(told, { mapped: 60, drawn: 11, trees: 1, mappedTrees: 0, joined: 49, blocks: made.blocks, ownHouses: 10 });
  await run();
  assert.equal(open(), once);
  assert.deepEqual(counts(), told);
  // A map that joined its houses when it was built needs nothing.
  writeFileSync(join(folder, "scene.json"), JSON.stringify({ ...scene, filled: undefined }));
  await assert.rejects(run(), /already has all its houses/);
});

test("a tree beside a house stays", () => {
  const trees = Buffer.alloc(6);
  trees.writeInt16LE(50, 0);
  assert.equal(clearTrees(trees, [square(0, -5)]).length, 6);
});

test("Overture's copy of OpenStreetMap gives each building its map id, and its bucket lists its files", () => {
  const ring = [[0, 0], [1, 0], [1, 1], [0, 0]], from = (record_id, more) => mappedOf({ sources: [{ dataset: "OpenStreetMap", record_id }], geometry: { type: "Polygon", coordinates: [ring] }, ...more });
  assert.deepEqual(from("w123@4", { height: 7, num_floors: 2 }), [{ id: "w123", kind: "yes", ring: ring.slice(0, -1), m: 7, floors: 2 }]);
  // A height that Overture took from elsewhere isn't the map's.
  assert.deepEqual(mappedOf({ sources: [{ dataset: "OpenStreetMap", record_id: "w5@1" }, { dataset: "Microsoft ML Buildings", property: "/properties/height" }], height: 7, geometry: { type: "Polygon", coordinates: [ring] } }), [{ id: "w5", kind: "yes", ring: ring.slice(0, -1) }]);
  assert.deepEqual(from("w123@4", { is_underground: true }), []);
  assert.deepEqual(mappedOf({ sources: [{ dataset: "Google Open Buildings", record_id: "x" }], geometry: { type: "Polygon", coordinates: [ring] } }), []);
  assert.deepEqual(listed("<Key>a/b.parquet</Key><Key>a/c.txt</Key><Prefix>release/2026-12-16.0/</Prefix><NextContinuationToken>q</NextContinuationToken>"), { folders: ["2026-12-16.0"], files: ["a/b.parquet"], next: "q" });
});

test("a map that would grow too heavy gets plainer blocks, and only the steps that may fit are measured", async () => {
  const folder = mkdtempSync(join(tmpdir(), "plain-")), all = town(400).map(([i, x, y]) => house(i, x, y, { m: 6 }));
  writeFileSync(join(folder, "place.json"), JSON.stringify({ name: "Here", country: "Nowhere", center: [0, 0], reach: 1000, most: 300, counts: { mapped: 400, drawn: 1 } }));
  writeFileSync(join(folder, "scene.json"), JSON.stringify({ buildings: [row("w1", 6, square(-60, -900))], roads: [] }));
  const corners = (scene) => scene.buildings.reduce((sum, b) => sum + b.length / 2 - 1, 0), told = [];
  const run = (limit) => addHouses(folder, () => {}, { read: async () => all, load: (_, scene) => { told.push(corners(scene)); return (corners(scene) / limit) * 0.97; } });
  await run(1e9);
  const [first] = told.splice(0), limit = Math.round(first * 0.6);
  await run(limit);
  assert.equal(told[0], first);
  assert.equal(told[1], 4, "the map without any block");
  assert.ok(told.at(-1) <= limit, `${told} for ${limit}`);
  assert.ok(told.length <= 5, `${told}`);
  const before = readFileSync(join(folder, "scene.json"), "utf8");
  assert.equal(await addHouses(folder, () => {}, { read: async () => all, load: (_, scene) => 0.96 + corners(scene) / 1e4 }), null);
  // Without blocks there is room, but even the plainest ones are too heavy.
  assert.equal(await addHouses(folder, () => {}, { read: async () => all, load: (_, scene) => (corners(scene) > 4 ? 1.5 : 0.5) }), null);
  assert.equal(readFileSync(join(folder, "scene.json"), "utf8"), before, "a map without room stays as it is");
});

test("a house that a street runs through is left out", () => {
  const rows = [[1, 10, 0, 0, 20, 0, 20, 20, 0, 20], [0, 10, 40, 0, 60, 0, 60, 20, 40, 20], [0, 10, 200, 90, 230, 90, 230, 120, 200, 120]];
  assert.deepEqual(offStreets(rows, [[8, 50, -100, 50, 100], [2, 10, -100, 10, 100]]), [rows[0], rows[2]], "a path of 2 m may pass");
  assert.deepEqual(offStreets(rows, [[8, 0, 105, 400, 105]]), rows.slice(0, 2));
});

test("the share of its limits that a real map takes falls with its buildings", async () => {
  const folder = fileURLToPath(new URL("../../../places/gb/aldershot/", import.meta.url)), scene = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
  const all = await loadOf(folder, scene), fewer = await loadOf(folder, { ...scene, buildings: scene.buildings.slice(0, scene.filled) });
  assert.ok(all < 1 && fewer > 0 && fewer < all, `${fewer} and ${all}`);
});

import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { addPools, dryTrees, poolsFrom } from "../src/builder/pools.mjs";
import { checkPools } from "../src/check.mjs";
import { buildPools, floorOf, lay, thrown, waterOf, wider } from "../src/engine/pools.ts";
import { ripplesOf } from "../src/engine/ripples.ts";

const place = { center: [37.52, 126.93], reach: 1000 }, KX = 111320 * Math.cos((37.52 * Math.PI) / 180);
/** A spot some meters east and north of the middle, and back again as meters east and south. */
const at = (east, north) => [37.52 + north / 111320, 126.93 + east / KX], spot = ([lat, lon]) => [(lon - 126.93) * KX, -(lat - 37.52) * 111320];
const box = (x0, y0, x1, y1) => [at(x0, y0), at(x1, y0), at(x1, y1), at(x0, y1)];
const way = (id, tags, points) => ({ type: "way", id, tags, geometry: [...points, points[0]].map(([lat, lon]) => ({ lat, lon })) });
const flat = () => 0, pool = { id: "plaza", basins: [{ ring: box(-20, -10, 20, 10), depth: 0.15, rim: 0.2, floor: "granite" }], stones: [{ ring: box(5, -1, 7, 1), top: 0.5 }, { ring: box(-8, -12, 8, -10), top: [0, 0, 1, 1] }], jets: [[...at(-5, 0), 2, 3, 90]] };
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what ?? ""} ${a} is not ${b}`);

test("a wave runs as fast as a real one at that depth", () => {
  for (const depth of [0.15, 0.6]) {
    const w = ripplesOf(128, 0.1, () => depth); w.center(0, 0);
    // A straight wave, 1 m from crest to crest on each side, so it doesn't spread out as it goes.
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) w.high[j * 128 + i] = 0.02 * Math.exp(-(((i - 64) * 0.1) ** 2) / 0.25);
    w.push(100, 100, 0.1, 0);
    const time = 1.2; for (let t = 0; t < time - 1e-9; t += 1 / 60) w.step(1 / 60);
    let best = 0, where = 0; for (let i = 70; i < 126; i++) { const h = w.high[64 * 128 + i]; if (h > best) { best = h; where = (i - 64) * 0.1; } }
    near(where / time, Math.sqrt(9.8 * depth), 0.15, `depth ${depth}`);
  }
});
test("water stays in the pool, comes back from its walls and calms down", () => {
  const w = ripplesOf(96, 0.1, (x, z) => (Math.abs(x) < 3 && Math.abs(z) < 3 ? 0.2 : 0)); w.center(0, 0);
  const total = () => w.high.reduce((s, h) => s + h, 0), loud = () => Math.max(...w.high.map(Math.abs));
  w.push(2.4, 0, 0.3, -0.08);
  near(total(), 0, 0.001, "nothing is lost");
  for (let i = 0; i < 90; i++) w.step(1 / 60);
  assert.ok(Math.abs(w.at(-0.5, 0)) > 1e-5, "the wave came back from the wall beside it");
  for (let j = 0; j < 96; j++) for (let i = 0; i < 96; i++) if (!w.deep[j * 96 + i]) assert.equal(w.high[j * 96 + i], 0);
  near(total(), 0, 0.05, "still nothing is lost");
  for (let i = 0; i < 900; i++) { w.step(1 / 60); assert.ok(w.high.every(Number.isFinite)); }
  assert.ok(loud() < 0.002, `calm after a while, not ${loud()}`);
  assert.equal(w.step(1 / 60), false, "still water takes no work");
});
test("the water stays where it is when the square goes along", () => {
  const w = ripplesOf(96, 0.1, () => 0.2); w.center(0, 0); w.push(1, 1, 0.3, -0.05);
  const before = w.at(1, 1); w.center(2, 1.5);
  assert.equal(w.at(1, 1), before);
});
test("a slow frame can't make the water explode", () => {
  const w = ripplesOf(64, 0.11, () => 0.6); w.center(0, 0);
  for (let i = 0; i < 200; i++) { w.wade(0, 0, Math.sin(i), Math.cos(i), 0.4, 0.5, 1); w.step(0.5); }
  assert.ok(w.high.every((h) => Number.isFinite(h) && Math.abs(h) <= 0.6 * 0.8 + 1e-6));
});
test("feet stand on the floor under the water, on its edge and on stones", () => {
  const laid = lay([pool], spot, flat), y = laid[0].level;
  near(floorOf(laid, -10, 0, 0), y, 1e-6, "the floor");
  near(floorOf(laid, 20.2, 0, 0), y + 0.35, 1e-6, "the edge");
  near(floorOf(laid, 6, 0, 0), y + 0.5, 1e-6, "a stone");
  near(floorOf(laid, 0, 0, 11), y + 0.5, 0.01, "halfway up a slope");
  assert.equal(floorOf(laid, 30, 0, 0), null);
  assert.equal(floorOf(laid, 6, -2, 0), null, "too high for a step");
  near(waterOf(laid, -10, 0).depth, 0.15, 1e-6); assert.equal(waterOf(laid, 6, 0), null); assert.equal(waterOf(laid, 30, 0), null);
});
test("the order of the corners makes no difference", () => {
  const turned = { ...pool, basins: [{ ...pool.basins[0], ring: [...pool.basins[0].ring].reverse() }] }, [a] = lay([pool], spot, flat), [b] = lay([turned], spot, flat);
  a.box.forEach((v, i) => near(v, b.box[i], 1e-6)); near(a.box[2], 20.35, 0.01);
});
test("a pool lies on the highest ground under it, and none stands on a steep slope", () => {
  assert.ok(lay([pool], spot, (x) => x * 0.03)[0].level > 0.6);
  assert.equal(lay([pool], spot, (x) => x * 0.2).length, 0);
});
test("an outline grows on every side", () => {
  const ring = wider([{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 4 }, { x: 0, z: 4 }], 1);
  assert.deepEqual(ring.map((p) => [Math.round(p.x), Math.round(p.z)]), [[-1, -1], [5, -1], [5, 5], [-1, 5]]);
});
test("a jet rises as high and lands as far away as it says", () => {
  const j = thrown(2, 3, 90), top = j.y / 9.8;
  near(j.y * top - 4.9 * top * top, 2, 1e-6); near(j.x * j.time, 3, 1e-6); near(j.z, 0, 1e-6);
  const down = thrown(2, 3, 90, 1); near(down.y * down.time - 4.9 * down.time ** 2, -1, 1e-6);
});
/** Makes chance the same in every run of a test, because the jets throw their drops at random. Node puts the real one back after the test. */
const sameChance = (t, seed = 1) => { let n = seed; t.mock.method(Math, "random", () => { n = (n * 48271) % 2147483647; return n / 2147483647; }); };
test("steps and landings move the water, and throw up drops that fall back", (t) => {
  sameChance(t);
  const skin = { defines: {}, uniforms: {} }, pools = buildPools({ source: "", read: "", pools: [pool] }, spot, flat, skin, false), me = { id: "me", x: -12, y: pools.laid[0].level, z: 4, r: 0.35, tall: 1.8, air: false };
  const go = (n, move) => { for (let i = 0; i < n; i++) { move?.(i); pools.wade([{ ...me }], 1 / 60); pools.update(1 / 60); } }, drops = () => { let n = 0; for (let i = 3; i < pools.drops.length; i += 4) if (pools.drops[i]) n++; return n; }, loud = () => pools.water.high.reduce((s, h) => Math.max(s, Math.abs(h)), 0);
  go(30, () => { me.x += 5 / 60; });
  assert.ok(loud() > 0.01, `waves of ${loud()} m`); assert.ok(drops() > 5, `${drops()} drops`);
  go(200); const calm = loud(); assert.ok(drops() < 5);
  me.air = true; go(20, (i) => { me.y += (10 - i) * 0.02; }); me.y = pools.laid[0].level; me.air = false; go(2);
  assert.ok(loud() > calm * 3 && drops() > 30, "a landing splashes");
  // Whoever stands in a jet stops it.
  const jet = pools.laid[0].jets[0]; me.x = jet.x + 0.7; me.z = jet.z; go(1); go(5);
  const way = pools.group.children.flatMap((c) => (c.geometry.getAttribute("aLit") ? [c.geometry.getAttribute("aWay").array] : []))[0];
  assert.ok(way[3] < 1); me.x -= 9; go(120); assert.equal(way[3], 1);
  pools.dispose();
});
test("the map says where pools and fountains are, and none indoors, on a roof or private", () => {
  const got = poolsFrom([way(1, { amenity: "fountain", height: "3" }, box(0, 0, 10, 10)), way(2, { leisure: "swimming_pool", swimming_pool: "kids", depth: "0.3" }, box(20, 0, 30, 10)), way(3, { playground: "splash_pad" }, box(40, 0, 50, 10)),
    way(4, { amenity: "fountain", location: "roof" }, box(0, 0, 9, 9)), way(5, { amenity: "fountain", access: "private" }, box(0, 0, 9, 9)), way(6, { amenity: "fountain" }, box(0, 0, 1, 1)), way(7, { amenity: "fountain" }, box(2000, 0, 2010, 10)), way(8, { leisure: "swimming_pool" }, box(0, 0, 9, 9))], place);
  assert.deepEqual(got.map((p) => [p.id, p.basins[0].depth, p.jets?.length ?? 0]), [["w1", 0.4, 1], ["w2", 0.3, 0], ["w3", 0.04, 25]]);
  assert.equal(got[0].jets[0][2], 3);
  const two = poolsFrom([{ type: "relation", id: 9, tags: { type: "multipolygon", amenity: "fountain", fountain: "splash_pad" }, members: [box(0, 0, 40, 20), box(50, 0, 70, 20)].map((r) => ({ role: "outer", geometry: way(0, {}, r).geometry })) }], place);
  assert.deepEqual(two.map((p) => [p.id, p.basins.length]), [["r9", 2]]);
  assert.deepEqual(checkPools({ source: "OpenStreetMap contributors", read: "2026-12-30", pools: got }, place), []);
});
test("the command keeps the pools that someone built by hand", async () => {
  const folder = mkdtempSync(join(tmpdir(), "pools-")), file = join(folder, "pools.json"), mine = { ...pool, by: "someone", sources: [{ url: "https://example.org", checked: "2026-12-30" }], replaces: ["w1"] };
  try {
    writeFileSync(join(folder, "place.json"), JSON.stringify({ ...place, name: "Here" }));
    await addPools(folder, () => {}, { read: async () => [] }); assert.equal(existsSync(file), false);
    writeFileSync(file, JSON.stringify({ source: "OpenStreetMap contributors", read: "2026-12-30", pools: [mine] }));
    await addPools(folder, () => {}, { read: async () => [way(1, { amenity: "fountain" }, box(0, 0, 10, 10)), way(2, { amenity: "fountain" }, box(0, 0, 10, 10))] });
    const made = JSON.parse(readFileSync(file, "utf8")); assert.deepEqual(made.pools.map((p) => p.id), ["plaza", "w2"]); assert.deepEqual(checkPools(made, place), []);
  } finally { rmSync(folder, { recursive: true }); }
});
test("the check finds pools that can't be right", () => {
  const file = (p) => checkPools({ source: "OpenStreetMap contributors", read: "2026-12-30", pools: [p] }, place).length, w = { id: "w1", basins: pool.basins };
  assert.equal(file(w), 0); assert.equal(file(pool), 1); assert.equal(file({ ...w, basins: [] }), 1); assert.equal(file({ ...w, basins: [{ ...pool.basins[0], depth: 9 }] }), 1);
  assert.equal(file({ ...w, stones: [{ ring: box(0, 0, 1, 1), top: [1, 2] }] }), 1); assert.equal(file({ ...w, jets: [[0, 0, 1]] }), 1); assert.equal(checkPools({ pools: [] }, place).length, 1);
});

test("no tree stands in a pool", () => {
  const center = [10, 20], m = 1 / 111320, basin = { ring: [[10, 20], [10 + 10 * m, 20], [10 + 10 * m, 20 + 10 * m], [10, 20 + 10 * m]], depth: 0.1 };
  const rows = Int16Array.from([8, -8, 5, 8, 8, 5, -40, 0, 7]), left = dryTrees(rows, [{ basins: [basin] }], center);
  assert.equal(left.length, 6);
  assert.deepEqual([...left.slice(3)], [-40, 0, 7]);
});
test("a tree on a lawn between paving stays, and one on the paving or a grass bank goes", () => {
  const center = place.center, ground = { ring: box(-20, -20, 20, 20), top: 0.07 }, lawn = { ring: box(0, 0, 10, 10), top: 0.16, grass: true }, bank = { ring: box(30, 0, 40, 10), top: [0, 0, 1, 1], grass: true };
  // In half meters east and north: on the lawn, on the paving, and on the bank.
  const rows = Int16Array.from([10, 10, 1, -20, -20, 2, 70, 10, 3]);
  assert.deepEqual([...dryTrees(rows, [{ basins: [], stones: [ground, lawn, bank] }], center)], [10, 10, 1]);
});

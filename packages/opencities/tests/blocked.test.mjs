import assert from "node:assert/strict";
import { test } from "node:test";
import { blockedRoads, clearRaised, clearRoads, offDecks } from "../src/builder/blocked.mjs";
import { project } from "../src/builder/geo.mjs";

// A bridge of 600 m from west to east, with a road 40 m up and another right under it, 30 m up.
const center = [40, -75], p = project(center), at = (x, y = 0) => { const q = p.from([x * 2, y * 2]); return [q.lat, q.lon]; };
const bridge = { width: 20, ends: [at(-300), at(300)] }, ring = (x, wide = 20) => [x * 2 - 40, -wide * 2, x * 2 + 40, -wide * 2, x * 2 + 40, wide * 2, x * 2 - 40, wide * 2];
const decks = () => [[12, -600, 0, 80, 600, 0, 80], [12, -600, 0, 60, 600, 0, 60]];

test("a block that a scan drew as high as the road above it ends below the lowest road", () => {
  const scene = { decks: decks(), buildings: [["w1", 82, ...ring(0)], ["w2", 82, ...ring(900)], ["w3", 40, ...ring(100)], ["w4", 200, ...ring(-200)]], parts: [[90, 0, 0, 0, 0, 0, "", "", 1, "w5", ...ring(200)]] };
  assert.deepEqual(blockedRoads(scene, [bridge], center), ["w1", "w4", "w5"]);
  assert.equal(clearRoads(scene, [bridge], center), 2);
  assert.deepEqual(scene.buildings.map((r) => r[1]), [56, 82, 40, 200], "far away, under the road and a tower stay as they are");
  assert.equal(scene.parts[0][0], 56);
  assert.deepEqual(blockedRoads(scene, [bridge], center), ["w4"], "a tower has to be drawn with an opening");
  assert.equal(clearRoads(scene, [bridge], center), 0, "the second time there is nothing to do");
});

test("heights count from the ground a block stands on", () => {
  const half = 1000, across = 3, hills = { half, across, steps: [100, 0, 0, 0, 0, 0, 0, 0, 0] }, scene = { hills, decks: decks(), buildings: [["w1", 62, ...ring(0)], ["w2", 36, ...ring(100)]] };
  assert.equal(clearRoads(scene, [bridge], center), 1);
  assert.deepEqual(scene.buildings.map((r) => r[1]), [36, 36]);
});

test("an anchorage with an opening for its lower road blocks nobody", () => {
  const scene = { decks: decks(), buildings: [["w1", 78, ...ring(0)]] }, box = (y0, y1) => [at(-20, y0), at(20, y0), at(20, y1), at(-20, y1)];
  const solid = { id: "w1", name: "Anchorage", sections: [{ outline: box(-20, 20), top: 39 }] };
  const open = { ...solid, sections: [{ outline: box(-20, 20), top: 28 }, { outline: box(-20, -10), base: 28, top: 39 }, { outline: box(10, 20), base: 28, top: 39 }, { outline: box(-10, 10), base: 35, top: 39 }] };
  assert.deepEqual(blockedRoads(scene, [bridge], center, [solid]), ["Anchorage"]);
  assert.deepEqual(blockedRoads(scene, [bridge], center, [open]), []);
});

test("a block that the roads cover from end to end is the bridge's own approach, however high the scan says it is", () => {
  // The road comes down to 4 m, 100 m beyond the end of the bridge, and leaves no room for a house under it.
  const road = [18, 600, 0, 30, 1000, 0, 8], scene = { decks: [road], buildings: [["w1", 90, ...ring(450, 9)], ["w2", 90, ...ring(450, 40)]] };
  assert.deepEqual(blockedRoads(scene, [bridge], center), ["w1", "w2"]);
  assert.equal(clearRoads(scene, [bridge], center), 1);
  assert.deepEqual(scene.buildings[1][1], 90, "a tower beside the road stays, and the check names it");
  assert.ok(scene.buildings[0][1] / 2 < 6);
  assert.deepEqual(blockedRoads(scene, [bridge], center), ["w2"]);
});

test("a house that stands up through any raised road ends below it, without a described bridge near", () => {
  const road = [12, -600, 0, 20, 600, 0, 20], scene = { decks: [road, [3, -600, 400, 20, 600, 400, 20]], buildings: [
    ["house", 28, ...ring(0)], ["hall", 28, ...ring(150, 60)], ["tower", 90, ...ring(-150)], ["drawn", 28, ...ring(250)], ["low", 12, ...ring(-250)], ["footbridge", 28, ...ring(0).map((v, i) => (i % 2 ? v + 400 : v))]] };
  assert.equal(clearRaised(scene, new Set(["drawn"])), 1);
  assert.deepEqual(scene.buildings.map((r) => r[1]), [16, 28, 90, 28, 12, 28]);
  assert.equal(clearRaised(scene), 1, "without a drawing of its own the fourth is a plain house too");
  assert.equal(clearRaised(scene), 0);
  assert.equal(clearRaised({ decks: [road], banks: [0], buildings: [["house", 28, ...ring(0)]] }), 0, "a road on a bank has nothing under it");
});

test("a bridge tower among added houses goes, and a house under the road ends below it", () => {
  const rows = [["w1", 82, ...ring(0)], ["w2", 200, ...ring(-200)], ["w3", 40, ...ring(100)], ["w4", 82, ...ring(900)]];
  assert.deepEqual(offDecks(rows, { decks: decks() }).map((r) => [r[0], r[1]]), [["w1", 56], ["w3", 40], ["w4", 82]]);
  assert.deepEqual(offDecks([["w5", 30, ...ring(0)]], { decks: [[12, -600, 0, 8, 600, 0, 8]] }), [], "nothing fits under a road 4 m up");
  assert.deepEqual(offDecks(rows, {}), rows, "without raised roads nothing changes");
});

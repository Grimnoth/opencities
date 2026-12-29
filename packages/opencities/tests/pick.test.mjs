import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { siteModel } from "../src/builder/site-model.mjs";
import { groundOf } from "../src/engine/hills.ts";
import { apart, beside, blocksOf, only, pick, seenOf, solidsOf, wallsInSteps } from "../src/engine/pick.ts";
import { cut, listed } from "../src/engine/squares.ts";

const tower = (id, x, z, high) => ({ id, low: 0, high, ring: [[-5, -5], [5, -5], [5, 5], [-5, 5]].map(([a, b]) => new THREE.Vector2(x + a, -z + b)), box: new THREE.Box3(new THREE.Vector3(x - 5, 0, z - 5), new THREE.Vector3(x + 5, high, z + 5)) });
const north = (up = 0) => new THREE.Ray(new THREE.Vector3(0, 2, 0), new THREE.Vector3(0, up, -1).normalize());

test("finds the building in front, also from the street", () => {
  assert.equal(pick(north(), [tower("far", 0, -100, 80), tower("near", 0, -40, 30)]).id, "near");
  assert.equal(pick(north(0.6), [tower("far", 0, -100, 80), tower("near", 0, -40, 10)]).id, "far");
});
test("someone can go into a building from any side, but only into one with an inside", () => {
  const solids = () => [tower("hall", 0, 0, 30), tower("shop", 60, 0, 30)], hall = { id: "hall", reach: 10, door: [0, -5] }, at = (x, y, list = [hall]) => beside(list, (b) => b.door, solids, x, y)?.id;
  for (const [x, y] of [[0, -20], [0, 29], [29, 0], [-29, 0], [0, 0]]) assert.equal(at(x, y), "hall", `${x}, ${y}`);
  for (const [x, y] of [[0, 31], [60, 8], [600, 0]]) assert.equal(at(x, y), undefined, `${x}, ${y}`);
  // Between two, the closer one, whichever is listed first.
  assert.equal(at(40, 0, [hall, { id: "shop", reach: 10, door: [60, -5] }]), "shop");
  // Its door is enough while the walls are loading.
  assert.equal(beside([hall], (b) => b.door, () => [], 0, -12)?.id, "hall");
});
test("a building behind a hill can't be chosen", () => {
  const far = [tower("far", 0, -200, 80)], hill = (_, z) => (z < -80 && z > -120 ? 40 : 0);
  assert.equal(pick(north(), far, () => 0).id, "far");
  assert.equal(pick(north(), far, hill), null);
  assert.equal(pick(north(0.36), far, hill)?.id, undefined);
});
test("a building that stands in a slope still can", () => assert.equal(pick(north(), [tower("up", 0, -60, 30)], (_, z) => (z < -52 ? 6 : 0)).id, "up"));

test("a site arrives with its square as one tappable shape, and its fence has the same id", () => {
  const hills = { half: 34.5, across: 7, steps: Array(7).fill([0, 0, 40, -40, 0, 0, 0]).flat() }, ground = groundOf(hills);
  const model = siteModel("w9", [[-40, 20], [40, 20], [40, 60], [-40, 60]], ground);
  const ray = new THREE.Ray(new THREE.Vector3(-11.5, 5, 0), new THREE.Vector3(0, 0, -1));
  for (const stream of [false, true]) {
    const { base, rows } = cut({ buildings: [], models: [model], hills }, [51, 0], undefined, undefined, stream);
    assert.equal(solidsOf(base, ground).length, 0);
    const data = { ...base, ...listed([...rows.values()][0]) }, mine = solidsOf(data, ground).filter((s) => s.id === model.id);
    assert.equal(mine.length, 1);
    assert.ok(mine[0].site && mine[0].shape && pick(ray, mine) === mine[0]);
    const walls = solidsOf(data, ground, true), fence = pick(ray, walls);
    assert.equal(walls.length, 5);
    assert.ok(walls.every((s) => s.site && !s.rough && s.id === model.id));
    assert.equal(fence.low, 0);
    assert.equal(fence.high, 6.3);
    assert.equal(fence.box.max.y, fence.high);
    assert.equal(fence.box.max.z - fence.box.min.z, 0.5);
    const over = new THREE.Ray(new THREE.Vector3(-1, 5, 0), ray.direction);
    assert.equal(pick(over, walls, ground), null, "above the low end of the fence");
  }
});

// A deck 100 m to the north, 40 to 50 m up, running east to west. Half meters stand in for degrees.
const deck = blocksOf([{ id: "bridge", shape: [{ ends: [[200, -400], [200, 400]], width: 20, low: 40, high: 50 }] }, { id: "house" }], ([lat, lon]) => [lon, lat]);
const from = (y, up) => new THREE.Ray(new THREE.Vector3(0, y, 0), new THREE.Vector3(0, up, -1).normalize());
test("a bridge is clicked on its deck, not in the empty space below it", () => {
  assert.equal(deck.length, 1);
  assert.equal(pick(from(45, 0), deck)?.id, "bridge");
  assert.equal(pick(from(2, 0), deck), null);
  assert.equal(pick(from(2, 0), [...deck, tower("behind", 0, -200, 80)]).id, "behind");
});
test("someone standing on a bridge can click what they see from it", () => {
  const on = new THREE.Ray(new THREE.Vector3(0, 45, -100), new THREE.Vector3(0, 0, -1));
  assert.equal(pick(on, [...deck, tower("behind", 0, -200, 80)]).id, "behind");
});
test("how far a spot is from a building counts from its walls", () => {
  const { ring } = tower("t", 0, 0, 10);
  assert.equal(apart(ring, 0, 0), 0);
  assert.equal(apart(ring, 25, 0), 20);
  assert.equal(apart(ring, 8, 9), 5);
});
test("every building of a landmark counts as seen, and only others hide it", () => {
  const eye = new THREE.Vector3(0, 40, 0), spots = [-60, 0, 60].map((x) => new THREE.Vector3(x, 30, -100)), three = [tower("main", -60, -100, 60), tower("second", 0, -100, 60), tower("third", 60, -100, 60)];
  assert.equal(seenOf(eye, spots, three, new Set(["main", "second", "third"])), 1);
  assert.equal(seenOf(eye, spots, three, new Set(["main"])), 1 / 3);
  assert.equal(seenOf(eye, spots, [...three, tower("other", 0, -40, 60)], new Set(["main", "second", "third"])), 2 / 3);
});

test("the houses of a row that is one model are buildings, not construction sites", () => {
  const house = (id, x) => [id, 120, x, 0, x + 80, 0, x + 80, 100, x, 100], row = { id: "w1", foot: 0, corners: [0, 0, 0, 160, 0, 0, 0, 0, 100], faces: [["#cdc3b1", "stone", 0, 1, 2]], houses: [house("w1", 0), house("w2", 80)] };
  for (const all of [false, true]) {
    const solids = solidsOf({ buildings: [], models: [row] }, () => 0, all);
    assert.deepEqual(solids.map((s) => s.id), ["w1", "w2"]);
    assert.ok(solids.every((s) => s.rough && !s.site));
  }
});

test("a few buildings have the same tap shapes when the rest isn't worked out", () => {
  const ring = (x) => [x, 0, x + 40, 0, x + 40, 40, x, 40], section = (x, nth, id) => [30, 0, 0, 0, 0, 1, "", "", nth, id, ...ring(x)];
  const rows = { b: [[0, "w1", 20, ...ring(0)], [1, "w2", 30, ...ring(100)], [2, 0, 9, ...ring(200)]], p: [section(300, 3, "w3"), section(400, 4, "r4")], t: [[...section(500, 5, "w2")]] }, ground = groundOf({ half: 300, across: 7, steps: Array(49).fill(0) });
  const all = solidsOf(listed(rows), ground), ids = new Set(["w2", "r4", "w99"]), few = solidsOf(listed(only(rows, ids)), ground);
  assert.ok(few.length >= 3 && few.length < all.length);
  assert.deepEqual(few, all.filter((s) => ids.has(s.id)));
});

test("walls that change while they are read are read again, and nobody gets the old ones", async () => {
  const rows = [["a"], ["plain"], ["b"]], read = (row) => row.map((id) => ({ id }));
  let version = 0, pauses = 0;
  const pause = async () => { if (++pauses === 2) { rows[1] = ["detailed", "tower"]; version++; } };
  const ids = (await wallsInSteps(rows, read, () => version, () => false, pause, 0)).map((s) => s.id);
  assert.deepEqual(ids, ["a", "detailed", "tower", "b"]);
  assert.equal(await wallsInSteps(rows, read, () => version, () => pauses > 6, pause, 0), null);
});

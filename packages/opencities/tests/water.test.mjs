import assert from "node:assert/strict";
import test from "node:test";
import { levelled, seaOf, settleWater, wetOf } from "../src/builder/water.mjs";
import { finerOf } from "../src/engine/fine.ts";

/** A map 2 km wide with a height every 20 m. `up` gives the height at [east, north] in meters, and outlines are in meters too. */
const ACROSS = 101, HALF = 1000, box = (w, s, e, n) => [w, s, e, s, e, n, w, n].map((v) => v * 2);
const steps = (list) => { let before = 0; return list.map((v) => { const d = Math.round(v * 10), s = d - before; before = d; return s; }); };
const grid = (up) => Array.from({ length: ACROSS ** 2 }, (_, k) => up((k % ACROSS) * 20 - HALF, HALF - Math.floor(k / ACROSS) * 20));
const map = (up, more = {}) => ({ hills: { half: HALF, across: ACROSS, low: 0, steps: steps(grid(up)), ...more.hills }, ...more, ...(more.hills && { hills: { half: HALF, across: ACROSS, low: 0, steps: steps(grid(up)), ...more.hills } }) });
const heights = ({ hills }) => { let s = 0; return hills.steps.map((v) => (s += v) / 10); };
const at = (list, east, north) => list[Math.round((HALF - north) / 20) * ACROSS + Math.round((east + HALF) / 20)];
/** Land in the west and sea in the east. */
const coast = { land: [box(-1000, -1000, 0, 1000)] };
const hill = (x, y, e, n, high, wide) => Math.max(0, high - (Math.hypot(e - x, n - y) * high) / wide);

test("false hills in the sea go, up to the edge of the map, and hills on land stay", () => {
  const scene = map((e, n) => (e <= 0 ? 4 + hill(-500, 0, e, n, 80, 300) : hill(60, 200, e, n, 12, 150) + hill(900, -1000, e, n, 40, 200)), coast), was = heights(scene);
  assert.equal(settleWater(scene), true);
  const now = heights(scene);
  for (let n = -1000; n <= 1000; n += 100) for (let e = 20; e <= 1000; e += 20) assert.equal(at(now, e, n), 0, `${e}, ${n}`);
  for (let n = -1000; n <= 1000; n += 100) for (let e = -1000; e <= -40; e += 20) assert.equal(at(now, e, n), at(was, e, n));
});
test("the sea stands where the tide was, and at its real height where a map holds the seabed", () => {
  assert.equal(seaOf(Array(100).fill(1.3), -3.3), 1.3);
  // Heights stop at 5 m below the sea, so this is the seabed.
  assert.equal(seaOf([...Array(70).fill(0), ...Array(30).fill(4)], -5), 5);
  assert.equal(seaOf([...Array(90).fill(5), ...Array(10).fill(0)], -5), 5);
  assert.equal(seaOf([], 0), null);
  // Most of this sea stands far above where the real one would be, so its heights count from somewhere else.
  assert.equal(seaOf(Array.from({ length: 100 }, (_, i) => 15 + i / 10), 0), null);
});
test("no land lies lower than the sea beside it", () => {
  const scene = map((e) => (e <= -100 ? 8 : 0), { ...coast, hills: { low: -5 } });
  settleWater(scene);
  assert.equal(at(heights(scene), 0, 0), 5); assert.equal(at(heights(scene), 100, 0), 5);
});
test("a river keeps its fall and its weir, and loses the towers on its banks", () => {
  const river = { inland: true, water: [box(-1000, -50, 1000, 50)] }, fall = (e) => 20 - e / 200 - (e > 500 ? 4 : 0);
  const scene = map((e, n) => fall(e) + hill(0, 60, e, n, 15, 100), river);
  settleWater(scene);
  const now = heights(scene);
  for (let e = -780; e <= 780; e += 20) if (Math.abs(e - 510) > 40) assert.ok(Math.abs(at(now, e, 0) - fall(e)) < 0.35, `${e}: ${at(now, e, 0)} for ${fall(e)}`);
});
test("a pond is level, an island in it stays, and a steep stream keeps its own heights", () => {
  const pond = map((e, n) => 10 + hill(300, 0, e, n, 6, 200) + (Math.abs(e) <= 40 && Math.abs(n) <= 40 ? 9 : 0), { inland: true, water: [box(-400, -400, 400, 400)], islands: [box(-50, -50, 50, 50)] });
  settleWater(pond);
  const now = heights(pond);
  assert.equal(at(now, 300, 0), 10); assert.equal(at(now, 0, 0), 19);
  const stream = map((e) => 100 - e / 10, { inland: true, water: [box(-600, -30, 600, 30)] }), was = heights(stream);
  settleWater(stream); assert.deepEqual(heights(stream), was);
});
test("a ship moves with its water, and a bridge whose piers reach down doesn't", () => {
  const model = (name, low) => ({ name, near: [600, 0], foot: 100, corners: [600, low, 0, 0, 20, 0], faces: [] }), scene = { ...map((e, n) => (e <= 0 ? 4 : hill(60, 0, e, n, 10, 150)), coast), models: [model("ship", 100), model("bridge", -30)] };
  settleWater(scene, (name) => name === "ship");
  assert.deepEqual(scene.models.map((m) => [m.foot, m.corners[1], m.corners[4]]), [[0, 0, 20], [100, -30, 20]]);
});
test("the water stays under a landmark that stands in it, and comes down gently around it", () => {
  const pier = { name: "pier", near: [6000, 0], foot: 60, corners: [6000, 60, 0, 0, 300, 0], faces: [] }, scene = { ...map((e, n) => (e <= 0 ? 4 : hill(600, 0, e, n, 10, 250)), coast), models: [pier] };
  settleWater(scene);
  const now = heights(scene);
  assert.ok(at(now, 600, 0) >= 5.8 && at(now, 600, 0) <= 10, String(at(now, 600, 0)));
  for (let e = 600; e < 900; e += 20) assert.ok(at(now, e, 0) - at(now, e + 20, 0) < 1.5 && at(now, e, 0) <= hill(600, 0, e, 0, 10, 250) + 0.1, `${e}: ${at(now, e, 0)}`);
  assert.equal(at(now, 950, 0), 0);
  assert.deepEqual([pier.foot, pier.corners[1]], [60, 60]);
});
test("the sea never rises over the landmarks on its shore", () => {
  const quay = { name: "quay", near: [0, 0], foot: 22, corners: Array.from({ length: 8 }, (_, i) => (i ? [0, 0, 100] : [600, 22, -400])).flat(), faces: [] }, seabed = () => map((e) => (e <= 0 ? 8 : e < 200 ? 2.2 : 0), { ...coast, hills: { low: -5 } });
  const alone = seabed(), scene = { ...seabed(), models: [quay] };
  settleWater(alone); settleWater(scene);
  assert.equal(at(heights(alone), 500, 0), 5); assert.ok(at(heights(scene), 500, 0) <= 2.3, String(at(heights(scene), 500, 0)));
});
test("real hills that the outlines take for sea can be kept", () => {
  const make = () => map((e, n) => (e <= 0 ? 4 : hill(500, 0, e, n, 90, 200)), coast), one = make(), two = make();
  settleWater(one); settleWater(two, undefined, [[500, 0, 300]]);
  assert.equal(at(heights(one), 500, 0), 0); assert.equal(at(heights(two), 500, 0), 90);
  assert.equal(at(heights(two), 900, 0), 0);
});
test("finer ground follows its water and keeps its banks", () => {
  const n = 4, square = 50 * ACROSS + 49, fine = { across: n, squares: [square], steps: steps(Array.from({ length: n * n }, (_, i) => (i % n) + 3)) };
  // This square runs from 20 m west of the shore to the shore, and the next one is sea.
  const scene = map((e, m) => (e <= 0 ? 4 : hill(20, 0, e, m, 9, 100)), { land: [box(-1000, -1000, -8, 1000)], hills: { fine } });
  settleWater(scene);
  const up = heights(scene), own = finerOf(scene.hills, up).get(square);
  assert.equal(own[1 * (n + 1) + 1], 4); assert.ok(own[1 * (n + 1) + 3] <= 1.1, String(own[8]));
});
test("a flat map, one drawn as level and one without water stay as they are", () => {
  assert.equal(settleWater({ water: [box(0, 0, 100, 100)] }), false);
  assert.equal(settleWater(map(() => 3, { ...coast, hills: { level: true } })), false);
  assert.equal(settleWater(map(() => 3, { inland: true, water: [] })), false);
  assert.equal(levelled(Float32Array.of(1, 2, 3, 4), new Uint8Array(4), { half: 10, across: 2 }).level, null);
});

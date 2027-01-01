import assert from "node:assert/strict";
import { test } from "node:test";
import girona, { SHEDS, cutTo, downhill } from "../src/builder/cities/es-girona.mjs";
import { inside } from "../src/builder/geo.mjs";

/** The middle of the map and how far it reaches, in meters, as in the command that builds it. */
const [LAT, LON] = [41.983, 2.826], REACH = 5200;

test("the box of Girona holds its whole map, with room around it", () => {
  const [s, w, n, e] = girona.box, up = REACH / 111320, side = up / Math.cos((LAT * Math.PI) / 180);
  assert.ok(s < LAT - up && n > LAT + up && w < LON - side && e > LON + side);
});

test("Girona reads both squares of WorldCover, which meet at 42 degrees north inside the city", () => {
  const [s, , n] = girona.box;
  assert.ok(s < 42 && n > 42);
  for (const square of ["N39E000", "N42E000"]) assert.ok(girona.greenery.cover.some((c) => c.endsWith(square)), square);
});

/** A hillside that climbs 1 m in every 10 to the north, and an outline from meters east and north of the middle. */
const kx = 111320 * Math.cos((LAT * Math.PI) / 180), hill = (lat) => 100 + ((lat - LAT) * 111320) / 10;
const house = (id, wide, deep, tags = {}, more = {}) => ({ type: "way", id, tags: { building: "yes", height: "6", ...tags }, geometry: [[0, 0], [wide, 0], [wide, deep], [0, deep], [0, 0]].map(([x, y]) => ({ lon: LON + x / kx, lat: LAT + y / 111320 })), ...more });
const sizeOf = (ring) => Math.abs(ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + ((x - LON) * (b - LAT) - (a - LON) * (y - LAT)) * kx * 111320; }, 0)) / 2;

test("a long building on a hillside comes in steps, so the hill doesn't come up through its roof", () => {
  const list = [house(1, 40, 180), house(2, 40, 40)], steps = downhill(list, hill);
  assert.deepEqual(list.map((b) => b.id), [2]);
  assert.ok(steps.length >= 7, `${steps.length} steps`);
  assert.ok(Math.abs(steps.reduce((s, h) => s + sizeOf(h.ring), 0) - 7200) < 20);
  for (const { ring, m } of steps) { const up = ring.map((p) => hill(p[1])); assert.equal(m, 6); assert.ok(Math.max(...up) < up.reduce((s, v) => s + v, 0) / up.length + m); }
});

/** Whether an outline has the shape's ground on just one side of each of its edges. `clipBox` joins the loose parts of a bent shape by an edge that has it on neither, which stands on the map as a thin wall. */
const honest = (ring, shape) => ring.every((a, i) => {
  const b = ring[(i + 1) % ring.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]), [u, v] = [(b[1] - a[1]) / long / 100, (a[0] - b[0]) / long / 100], mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  return long > 0 && inside([mid[0] + u, mid[1] + v], ring) !== inside([mid[0] - u, mid[1] - v], ring) && inside([mid[0] + u, mid[1] + v], shape) + inside([mid[0] - u, mid[1] - v], shape) > 0;
});
const sizeIn = (ring) => Math.abs(ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0)) / 2;

test("a bent shape that a square cuts into loose parts comes as separate outlines", () => {
  const comb = [[0, 0], [50, 0], [50, 30], [40, 30], [40, 10], [30, 10], [30, 30], [20, 30], [20, 10], [10, 10], [10, 30], [0, 30]];
  for (const shape of [comb, comb.toReversed()]) {
    const top = cutTo(shape, [-5, 15, 60, 40]);
    assert.equal(top.length, 3);
    for (const r of top) { assert.equal(sizeIn(r), 150); assert.ok(honest(r, shape), JSON.stringify(r)); }
    assert.deepEqual(cutTo(shape, [12, 12, 18, 25]), []);
    assert.deepEqual(cutTo(shape, [-5, -5, 60, 40]).map(sizeIn), [1100]);
    // Squares side by side cover all of it once, also when their sides run along its own
    for (const step of [7, 10]) { let sum = 0; for (let x = 0; x < 50; x += step) for (let y = 0; y < 30; y += step) for (const r of cutTo(shape, [x, y, x + step, y + step])) { sum += sizeIn(r); assert.ok(honest(r, shape), JSON.stringify(r)); } assert.ok(Math.abs(sum - 1100) < 1e-6, `${sum}`); }
  }
});

test("a long bent building on a hillside comes in steps without thin walls between its wings", () => {
  const shape = [[0, 0], [60, 0], [60, 180], [48, 180], [48, 12], [36, 12], [36, 180], [30, 180], [30, 12], [12, 12], [12, 180], [0, 180]], list = [{ ...house(5, 1, 1), geometry: [...shape, shape[0]].map(([x, y]) => ({ lon: LON + x / kx, lat: LAT + y / 111320 })) }];
  const steps = downhill(list, hill).map((h) => h.ring.map(([x, y]) => [(x - LON) * kx, (y - LAT) * 111320]));
  assert.ok(steps.length > 14, `${steps.length} steps`);
  assert.ok(Math.abs(steps.reduce((s, r) => s + sizeIn(r), 0) - sizeIn(shape)) < 40);
  for (const r of steps) assert.ok(honest(r, shape), JSON.stringify(r.map((p) => p.map(Math.round))));
});

test("a building with a name or a courtyard keeps its own outline on a hillside", () => {
  const yard = { type: "relation", id: 4, tags: { building: "yes", height: "6" }, members: [{ role: "outer", geometry: house(4, 40, 180).geometry }, { role: "inner", geometry: house(4, 10, 10).geometry }] };
  const list = [house(3, 40, 180, { name: "Museu" }), yard];
  assert.deepEqual(downhill(list, hill), []);
  assert.equal(list.length, 2);
});

test("the false hills under Girona's large sheds are taken out of the ground", () => {
  const across = 101, half = 800, cell = 16;
  for (const shed of SHEDS) {
    const mid = [0, 1].map((k) => shed.reduce((s, p) => s + p[k], 0) / 4), center = [mid[1], mid[0]], spot = (k) => [mid[0] + ((k % across) * cell - half) / kx, mid[1] + (half - Math.floor(k / across) * cell) / 111320];
    const up = Array.from({ length: across * across }, (_, k) => (inside(spot(k), shed) ? 62 : 50)), got = girona.settle(up, across, half, center);
    assert.ok(Math.max(...got) < 52, `${Math.max(...got).toFixed(1)} m at ${mid}`);
  }
});

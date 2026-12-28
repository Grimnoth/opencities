import assert from "node:assert/strict";
import { test } from "node:test";
import { placer, squares, toMtm, whole, floored } from "../src/builder/quebec.mjs";
import { METERS } from "../src/builder/geo.mjs";
import { EMPTY } from "../src/builder/scotland.mjs";

test("a spot in Quebec City lands on the province's grid", () => {
  const [east, north] = toMtm(7)(46.8128, -71.2045);
  assert.ok(Math.abs(east - 251037.15) < 0.1 && Math.abs(north - 5186158.53) < 0.1);
});

test("a map asks for every square of 1 km that it touches, and no other", () => {
  assert.deepEqual(squares([46.8128, -71.2045], 350, { zone: 7 }), ["2505185F07", "2505186F07", "2515185F07", "2515186F07"]);
});

test("a point is placed where the map has it, moved by the offset", () => {
  const center = [46.8135, -71.2165], kx = METERS * Math.cos((center[0] * Math.PI) / 180), at = [46.8123, -71.2047], [east, north] = toMtm(7)(...at);
  const [x, y] = placer("https://example.org/25_2515186F07_DC.laz", center, 7, [-0.35, 1])(east, north);
  assert.ok(Math.abs(x - ((at[1] - center[1]) * kx - 0.35)) < 0.02);
  assert.ok(Math.abs(y - ((at[0] - center[0]) * METERS + 1)) < 0.02);
});

test("bare ground is drawn across under a house, and water stays empty", () => {
  const n = 40, ground = new Int16Array(n * n).fill(100), top = new Int16Array(n * n).fill(100);
  // A house of 20 m, and a corner of a lake that the laser never came back from.
  for (let r = 10; r < 30; r++) for (let c = 10; c < 30; c++) { ground[r * n + c] = EMPTY; top[r * n + c] = 180; }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) ground[r * n + c] = top[r * n + c] = EMPTY;
  const out = whole(ground, top, n);
  assert.equal(out[20 * n + 20], 100);
  assert.equal(out[0], EMPTY);
});

test("a cliff stays a cliff beside a house at its foot", () => {
  const n = 60, ground = Int16Array.from({ length: n * n }, (_, k) => (k % n < 30 ? 560 : 60)), top = ground.slice();
  for (let r = 20; r < 40; r++) for (let c = 32; c < 48; c++) { ground[r * n + c] = EMPTY; top[r * n + c] = 180; }
  const out = whole(ground, top, n);
  assert.equal(out[30 * n + 40], 60);
  assert.equal(out[30 * n + 29], 560);
});

test("a boardwalk that the survey leaves out of the ground becomes ground, and higher ground stays", () => {
  const n = 40, half = 20, ground = new Int16Array(n * n).fill(400), center = [46.8, -71.2], kx = 111320 * Math.cos((46.8 * Math.PI) / 180), at = (x, y) => [46.8 + y / 111320, -71.2 + x / kx];
  ground[20 * n + 20] = 600;
  floored({ ground, n, half }, center, [{ height: 56.2, ring: [at(-5, -5), at(5, -5), at(5, 5), at(-5, 5)] }]);
  assert.equal(ground[22 * n + 22], 562);
  assert.equal(ground[20 * n + 20], 600);
  assert.equal(ground[5 * n + 5], 400);
});

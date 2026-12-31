import assert from "node:assert/strict";
import { test } from "node:test";
import { fillAreas } from "../src/builder/england.mjs";
import { finerGround, waterIn } from "../src/builder/finer.mjs";

// Seven by seven heights, 16 m apart, on a town at 25 m above the sea. A river 40 m wide runs north to south at 16 m, between upright walls.
const center = [51, 0], K = 111320, KX = K * Math.cos((51 * Math.PI) / 180), spot = (x, y) => [51 + y / K, x / KX];
const hills = { half: 48, across: 7, low: 10, steps: [150, ...Array(48).fill(0)] }, ring = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => { const [lat, lon] = spot(x, y); return { lat, lon }; });
const river = [{ tags: { natural: "water" }, geometry: ring(-20, 20, -200, 200) }];
const read = (up) => async ([lat, lon]) => (x, y) => up(x + lon * KX, y + (lat - 51) * K);
/** The finer height nearest a spot, in meters above the map's zero, or undefined where the ground is still coarse. */
const at = ({ fine, half, across }, x, y) => {
  const cell = (2 * half) / (across - 1), small = cell / fine.across, c = Math.floor((x + half) / cell), r = Math.floor((half - y) / cell), squares = []; fine.squares.reduce((s, v) => { squares.push(s + v); return s + v; }, 0);
  const n = squares.indexOf(r * across + c), heights = []; if (n < 0) return undefined; fine.steps.reduce((s, v) => { heights.push((s + v) / 10); return s + v; }, 0);
  return heights[n * fine.across ** 2 + Math.floor((half - y - r * cell) / small) * fine.across + Math.floor((x + half - c * cell) / small)];
};

test("a river between quay walls keeps its walls", async () => {
  const now = await finerGround(hills, center, [[51, 0, 40]], read((x) => (Math.abs(x) < 20 ? 16 : 25)), { water: waterIn(river) });
  assert.equal(at(now, 0, 0), 6); assert.equal(at(now, 28, 0), 15); assert.equal(now.fine.across, 8);
});
test("a bridge that the survey kept as ground doesn't dam the river", async () => {
  const now = await finerGround(hills, center, [[51, 0, 40]], read((x, y) => (Math.abs(x) < 20 && Math.abs(y) > 4 ? 16 : 25)), { water: waterIn(river) });
  assert.equal(at(now, 0, 1), 6);
});
test("the ground comes up to a bridge's road on the bank, and not in the water", async () => {
  const now = await finerGround(hills, center, [[51, 0, 40]], read((x) => (Math.abs(x) < 24 ? 16 : 25)), { water: waterIn(river), roads: (x, y) => (Math.abs(y) < 5 ? 15 : undefined) });
  assert.equal(at(now, 22.5, 1), 15); assert.equal(at(now, 0, 1), 6);
});
test("a basin has a flat floor at its own height", async () => {
  const now = await finerGround(hills, center, [[51, 0, 40]], read(() => 25), { basins: [{ up: 18.5, corners: [spot(-9, -9), spot(9, -9), spot(9, 9), spot(-9, 9)] }] });
  assert.equal(at(now, 1, 1), 8.5); assert.equal(at(now, 13, 1), 15);
});
test("a street passes under a bridge on the floor of a basin", async () => {
  const now = await finerGround(hills, center, [[51, 0, 40]], read(() => 25), { roads: (x, y) => (Math.abs(y) < 5 ? 20 : undefined), basins: [{ up: 24, corners: [spot(-9, -20), spot(9, -20), spot(9, 20), spot(-9, 20)] }] });
  assert.equal(at(now, 1, 1), 14); assert.equal(at(now, 13, 1), 20);
});
test("a city can keep the small bumps that the usual limit smooths away", async () => {
  // 20 cm of waves on level ground: less than flat ground may miss by, unless the city sets `rough` to 0.
  const bumpy = read((x) => 25 + 0.2 * Math.sin(x));
  assert.equal(await finerGround(hills, center, [[51, 0, 40]], bumpy), hills);
  assert.equal(await finerGround(hills, center, [[51, 0, 40]], bumpy, { rough: undefined }), hills, "a city that sets nothing keeps the usual limit");
  assert.ok((await finerGround(hills, center, [[51, 0, 40]], bumpy, { rough: 0 })).fine.squares.length > 0);
});
test("flat ground stays as it is", async () => assert.equal(await finerGround(hills, center, [[51, 0, 40]], read(() => 25)), hills));

test("the yard in front of a basement is filled up to the street, and a slope isn't", () => {
  const n = 40, up = new Int16Array(n * n).fill(250), last = up.slice(); // cells of 4 m: a terrace, with a yard one cell wide along its front
  for (let r = 0; r < n; r++) for (let c = 18; c < 22; c++) { up[r * n + c] = 220; last[r * n + c] = c === 18 ? 220 : 380; }
  fillAreas(up, last, n); assert.equal(up[20 * n + 18], 250); assert.equal(up[20 * n + 20], 250);
  const hill = Int16Array.from({ length: n * n }, (_, k) => 200 + (k % n) * 4), same = hill.slice(); fillAreas(hill, hill.slice(), n); assert.deepEqual(hill, same);
});

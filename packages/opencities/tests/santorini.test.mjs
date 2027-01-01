import assert from "node:assert/strict";
import { test } from "node:test";
import { caveHouses, flight } from "../src/builder/cities/gr-santorini.mjs";
import { usualHeightsIn } from "../src/builder/records.mjs";

const KY = 111320, KX = KY * Math.cos((36.43 * Math.PI) / 180), LAT = 36.46, LON = 25.375, at = (x, y) => [LON + x / KX, LAT + y / KY], box = (w, d) => [at(0, 0), at(w, 0), at(w, d), at(0, d)];
/** Ground that rises toward the north, `grade` meters for each meter. */
const slope = (grade) => (lat) => 100 + (lat - LAT) * KY * grade;

test("a large outline down a cliff only marks where houses stand, and one on flat ground or a small one is a building", () => {
  assert.ok(flight(box(28, 18), slope(0.6)));
  assert.ok(!flight(box(28, 18), slope(0.05)));
  assert.ok(!flight(box(8, 8), slope(0.6)));
});

test("small houses stand only on steep white ground, above the lowest height and off the paths", () => {
  const area = [LAT, LON, LAT + 80 / KY, LON + 80 / KX], run = (grade, white, above = 50, paths = []) => caveHouses({ box: area, above }, slope(grade), () => white, [], paths);
  assert.ok(run(0.6, 250).length > 30);
  assert.equal(run(0.6, 180).length, 0);
  assert.equal(run(0.1, 250).length, 0);
  assert.equal(run(0.6, 250, 500).length, 0);
  assert.deepEqual(run(0.6, 250), run(0.6, 250));
  const path = [at(0, 40), at(80, 40)], near = run(0.6, 250, 50, [path]);
  assert.ok(near.every((r) => r.every((q) => Math.abs((q[1] - LAT) * KY - 40) > 0.6)));
});

test("houses with an unknown height are lower here than elsewhere", () => {
  assert.deepEqual(usualHeightsIn([36.4335, 25.405]), [4.5, 6, 7.5]);
  assert.equal(usualHeightsIn([41.88, -87.62]), undefined);
});

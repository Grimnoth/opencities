import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { catalonia, fileOf, placer, roofColor, squares } from "../src/builder/catalonia.mjs";
import barcelona from "../src/builder/cities/es-barcelona.mjs";
import badalona from "../src/builder/cities/es-badalona.mjs";

test("each square kilometer of Catalonia has its own file", () => {
  assert.ok(fileOf(437, 4588).endsWith("/full10km4358/lidar-territorial-full1km437588.laz"));
  assert.ok(fileOf(402, 4603).endsWith("/full10km4060/lidar-territorial-full1km402603.laz"));
  assert.deepEqual(squares([41.446, 2.2478], 100), [fileOf(437, 4588)]);
});

test("the survey's meters land on the right spot of the map", () => {
  // The seaward corner of the Anís del Mono factory, in both grids.
  const [east, north] = placer(fileOf(437, 4588), [41.44245, 2.24648])(437053, 4588149);
  assert.ok(Math.hypot(east, north) < 1.5, `${east}, ${north}`);
});

test("a clay roof stays clay when half of it is in the shade", () => {
  const spot = (r, g, b) => r | (g << 8) | (b << 16);
  assert.match(roofColor([...Array(10).fill(spot(60, 60, 66)), ...Array(10).fill(spot(170, 115, 90))]), /^#(94553f|a65f45|b56b4e)$/);
  assert.equal(roofColor([]), "");
});

test("a town's own file gives every kind of measurement", () => {
  const scan = catalonia({ area: { center: [41.4485, 2.2375], half: 100 } });
  for (const k of ["ground", "roofs", "decks"]) assert.equal(typeof scan[k], "function");
  assert.equal(typeof scan.trees({}), "function");
});

test("Badalona and Barcelona don't share a spot", () => assert.ok(barcelona.box[2] <= badalona.box[0]));

test("no street or path in Badalona has a step where a bridge meets the next piece of road", () => {
  // Every deck is its width and then x, y and height, in half meters.
  const { decks } = JSON.parse(readFileSync(new URL("../../../places/es/badalona/scene.json", import.meta.url), "utf8"));
  for (const [, ...p] of decks) for (let i = 0; i + 5 < p.length; i += 3) {
    const far = Math.hypot(p[i + 3] - p[i], p[i + 4] - p[i + 1]), up = Math.abs(p[i + 5] - p[i + 2]);
    assert.ok(up <= 1 || up / far < 0.3, `${up / 2} m in ${far / 2} m at ${p[i] / 2}, ${p[i + 1] / 2}`);
  }
});

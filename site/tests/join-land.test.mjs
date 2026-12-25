import assert from "node:assert/strict";
import { test } from "node:test";
import { METERS } from "../../packages/opencities/src/builder/geo.mjs";
import { joinLand } from "../scripts/join-land.mjs";

function hills(low, height, across = 21, half = 100) {
  const steps = Array(across * across).fill(0);
  steps[0] = (height - low) * 10;
  return { low, half, across, steps };
}

function map(id, east, scene) {
  return { id, reach: 100, center: [0, east / METERS], scene };
}

function height({ scene: { hills: { steps, across, low = 0 } } }, column, row = 10) {
  return low + steps.slice(0, row * across + column + 1).reduce((a, b) => a + b, 0) / 10;
}

test("joins elevations in common meters while preserving the interior and both datums", () => {
  const a = map("a", 0, { hills: hills(3, 11) });
  const b = map("b", 100, { hills: hills(9, 13) });
  const result = joinLand(a, b);
  assert.ok(result.terrain > 0);
  assert.equal(height(a, 15), 12);
  assert.equal(height(b, 5), 12);
  assert.equal(height(a, 20), 13);
  assert.equal(height(b, 0), 11);
  assert.equal(height(a, 5), 11);
  assert.equal(height(b, 15), 13);
  assert.equal(a.scene.hills.low, 3);
  assert.equal(b.scene.hills.low, 9);
  assert.ok(a.scene.hills.steps.every(Number.isInteger));
});

test("leaves terrain under fixed decks and major height differences for review", () => {
  const decks = [[6, 100, -100, 24, 100, 100, 24]];
  const a = map("a", 0, { hills: hills(0, 13), decks });
  const b = map("b", 100, { hills: hills(0, 11) });
  joinLand(a, b);
  assert.equal(height(a, 15), 13);
  assert.equal(height(a, 15, 18), 12);
  assert.equal(a.scene.decks, decks);

  const low = map("low", 0, { hills: hills(0, 13) });
  const high = map("high", 100, { hills: hills(0, 73) });
  const before = structuredClone(low.scene.hills);
  const { terrain, warnings } = joinLand(low, high);
  assert.equal(terrain, 0);
  assert.deepEqual(low.scene.hills, before);
  assert.match(warnings.join(" "), /terrain.*60[.\d]* m/i);
});

test("respects the local floor when the other map starts lower", () => {
  const a = map("a", 0, { hills: hills(4, 4) });
  const b = map("b", 100, { hills: hills(0, 2) });
  joinLand(a, b);
  assert.equal(height(a, 15), 4);
  assert.equal(height(b, 5), 4);
});

test("aligns nearby water and coastal geometry and retains separate islands", () => {
  const a = map("a", 0, {
    water: [[126, -50, 190, -50, 190, -10, 126, -10]],
    land: [[-210, -210, 180, -210, 180, 0, 180, 210, -210, 210]],
    islands: [[150, -40, 160, -40, 160, -30, 150, -30]],
  });
  const b = map("b", 100, {
    water: [[-74, -50, -8, -49, -8, -9, -74, -10]],
    land: [[-210, -210, -18, -210, -18, 1, -18, 210, -210, 210]],
    islands: [[-50, -40, -40, -40, -40, -30, -50, -30]],
  });
  assert.ok(joinLand(a, b).water > 0);
  assert.deepEqual(a.scene.water[0].slice(2, 6), [192, -49, 192, -9]);
  assert.deepEqual(a.scene.land[0].slice(4, 6), [182, 1]);
  assert.deepEqual(a.scene.land[0].slice(2, 4), [180, -210]);
  assert.deepEqual(a.scene.islands, [[150, -40, 160, -40, 160, -30, 150, -30]]);
  assert.deepEqual(b.scene.islands, [[-50, -40, -40, -40, -40, -30, -50, -30]]);
});

test("leaves a narrow island separate from a nearby shoreline", () => {
  const water = [[120, -40, 180, -40, 180, -10, 120, -10]];
  const islands = [[155, -13, 160, -13, 160, -11, 155, -11]];
  const a = map("a", 0, { water, islands });
  const b = map("b", 100, { water: [[-80, -40, -20, -40, -20, -13, -80, -13]] });
  joinLand(a, b);
  assert.equal(a.scene.water[0][5], -10);
  assert.equal(a.scene.water[0][7], -10);
  assert.deepEqual(a.scene.islands, islands);
});

test("leaves terrain and shoreline within a third map for its own join", () => {
  const water = [[120, -40, 180, -40, 180, -10, 120, -10]];
  const a = map("a", 0, { hills: hills(0, 4), water });
  const b = map("b", 100, { hills: hills(0, 2), water: [[-80, -40, -20, -40, -20, -13, -80, -13]] });
  a.others = [{ center: [0, 75 / METERS], reach: 20 }];
  joinLand(a, b);
  assert.equal(height(a, 18), 4);
  assert.equal(height(b, 8), 2);
  assert.equal(a.scene.water[0][5], -10);
  assert.ok(height(a, 15) < 4);
});

test("reports missing water without extending it beyond the evidence", () => {
  const a = map("a", 0, { water: [[20, -80, 180, -80, 180, 80, 20, 80]] });
  const b = map("b", 100, { water: [] });
  const { water, warnings } = joinLand(a, b);
  assert.equal(water, 0);
  assert.match(warnings.join(" "), /b.*missing.*water/i);
  assert.deepEqual(b.scene.water, []);
});

test("does not change maps without a shared area", () => {
  const a = map("a", -110, { hills: hills(0, 11), water: [[0, 0, 20, 0, 20, 20]] });
  const b = map("b", 100, { hills: hills(0, 13), water: [] });
  const before = structuredClone([a, b]);
  assert.deepEqual(joinLand(a, b), { terrain: 0, water: 0, warnings: [] });
  assert.deepEqual([a, b], before);
});

test("a legacy height grid uses the place elevation when it has no low", () => {
  const a = map("a", 0, { hills: hills(181, 191) });
  const b = map("b", 100, { hills: hills(189, 193) });
  a.elevation = 181;
  delete a.scene.hills.low;
  assert.ok(joinLand(a, b).terrain > 0);
  assert.equal(height(a, 15) + a.elevation, 192);
  assert.equal(height(b, 5), 192);
});

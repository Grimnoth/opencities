import assert from "node:assert/strict";
import { test } from "node:test";
import { area, inside } from "../src/builder/geo.mjs";
import { lagoonWater } from "../src/builder/lagoon.mjs";
import { buildScene } from "../src/builder/scene.mjs";

const VENICE = [45.4385, 12.3375], LAKE = [47.05, 8.3];
const square = (x, y, w, h = w) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** What the builder draws for a square lagoon with an island of 400 m, and a canal across the island. */
function drawn(center, wide = 1200, beyond = false) {
  const kx = 111320 * Math.cos((center[0] * Math.PI) / 180), line = (ring) => [...ring, ring[0]].map(([x, y]) => ({ lon: center[1] + x / kx, lat: center[0] + y / 111320 })), tags = { natural: "water" };
  const lagoon = { type: "relation", id: 1, tags, members: [{ type: "way", role: "outer", geometry: line(square(-wide / 2, -wide / 2, wide)) }, { type: "way", role: "inner", geometry: line(square(-200, -200, 400)) }] };
  const canal = { type: "way", id: 2, tags, geometry: line(square(-200, -10, 400, 20)) };
  return buildScene({ center, reach: 1000, kind: "city", map: { buildings: [], parts: [], ground: [lagoon, canal], beyond } }).scene;
}
const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2] / 2, flat[i * 2 + 1] / 2]), wet = (scene, at) => scene.water.some((r) => inside(at, pairs(r)));

test("a canal on an island in the lagoon stays open, and the island is bare ground", () => {
  const scene = drawn(VENICE);
  assert.deepEqual(scene.islands ?? [], []);
  assert.ok(wet(scene, [50, 0]), "the canal");
  assert.ok(wet(scene, [400, 100]), "the lagoon");
  assert.ok(!wet(scene, [50, 100]), "a square on the island");
});

test("the lagoon goes on past the edge, as far as the ground does", () => {
  const far = (beyond) => Math.max(...drawn(VENICE, 5000, beyond).water.flat().map(Math.abs)) / 2, edge = far(false);
  assert.ok(edge < 1100, `${edge}`);
  assert.equal(far(true), edge * 2);
});

test("elsewhere an island in a lake is still filled on top of the water", () => {
  assert.equal(drawn(LAKE).islands.length, 1);
});

test("a lagoon loses exactly its islands, but a tiny islet stays water", () => {
  const sea = square(0, 0, 1000), isles = [square(100, 100, 200), square(500, 150, 100, 300), square(600, 700, 50).reverse()], [ring] = lagoonWater([sea], [...isles, square(50, 900, 10)]);
  // Corners are in half meters, and an area in square meters.
  assert.equal(Math.abs(area(ring)), (1e6 - 4e4 - 3e4 - 2500) / 4);
  for (const [x, y] of [[200, 200], [550, 300], [625, 725]]) assert.ok(!inside([x, y], ring));
  for (const [x, y] of [[55, 905], [450, 501], [900, 900]]) assert.ok(inside([x, y], ring));
});

test("salt marshes and fields in a lagoon are green and stay without trees, and mud is bare", () => {
  const field = (id, x, tags) => { const kx = 111320 * Math.cos((VENICE[0] * Math.PI) / 180), r = square(x, 0, 80); return { type: "way", id, tags, geometry: [...r, r[0]].map(([a, b]) => ({ lon: VENICE[1] + a / kx, lat: VENICE[0] + b / 111320 })) }; };
  const greens = (center, tags) => { const scene = buildScene({ center, reach: 1000, kind: "city", map: { buildings: [], parts: [], ground: [field(1, 0, tags)] } }).scene; return [scene.green.length, scene.trees?.length ?? 0]; };
  assert.deepEqual(greens(VENICE, { natural: "wetland", wetland: "saltmarsh" }), [1, 0]);
  assert.deepEqual(greens(VENICE, { landuse: "farmland" }), [1, 0]);
  assert.deepEqual(greens(VENICE, { natural: "mud" }), [0, 0]);
});

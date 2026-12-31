import assert from "node:assert/strict";
import test from "node:test";
import { buildScene } from "../src/builder/scene.mjs";
import { fullerIn, usualHeightsIn, widestIn } from "../src/builder/records.mjs";

const camotes = [10.601, 124.395], elsewhere = [0.5, 0.5], step = 0.0002;
const square = (id, [lat, lon], wide, tags) => ({ type: "way", id, tags, geometry: [[0, 0], [0, wide], [wide, wide], [wide, 0], [0, 0]].map(([a, b]) => ({ lat: lat + a, lon: lon + b })) });

test("a place's own usual heights win over the few floors that the map counts", () => {
  // Forty houses, of which 25 have two floors on the map: enough for the others to follow them, unless the place says otherwise.
  const heights = ([lat, lon]) => {
    const buildings = Array.from({ length: 40 }, (_, i) => square(i + 1, [lat + (i % 8) * step, lon + Math.floor(i / 8) * step], step / 2, { building: "house", ...(i < 25 && { "building:levels": "2" }) }));
    return buildScene({ center: [lat, lon], reach: 1000, kind: "city", map: { buildings, parts: [], ground: [] } }).scene.buildings.map((b) => b[1] / 2).sort((a, b) => a - b);
  };
  const [low] = heights(camotes), [usual] = heights(elsewhere);
  assert.ok(low >= 3.5 && low <= 5, `${low} m`);
  assert.ok(usual > 6, `${usual} m`);
  assert.equal(usualHeightsIn(elsewhere), undefined);
});

test("a place can name more spots where its woods stay full", () => {
  assert.ok(fullerIn(camotes).length > 1);
  assert.deepEqual(fullerIn(elsewhere), []);
});

test("a place can cap how wide its roads are, and other places keep theirs", () => {
  const widths = ([lat, lon]) => {
    const roads = ["primary", "secondary", "residential"].map((highway, i) => ({ type: "way", id: i + 1, tags: { highway }, geometry: [{ lat: lat + i * step * 5, lon: lon - 0.003 }, { lat: lat + i * step * 5, lon: lon + 0.003 }] }));
    return buildScene({ center: [lat, lon], reach: 1000, kind: "city", map: { buildings: [], parts: [], ground: roads } }).scene.roads.map((r) => r[0]).sort((a, b) => b - a);
  };
  assert.deepEqual(widths(camotes), [9, 9, 6]);
  assert.deepEqual(widths(elsewhere), [13, 11, 6]);
  assert.equal(widestIn(elsewhere), Infinity);
});

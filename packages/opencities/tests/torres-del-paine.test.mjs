import assert from "node:assert/strict";
import { test } from "node:test";
import park, { mended, SUMMITS } from "../src/builder/cities/cl-torres-del-paine.mjs";
import { PHOTOS, photoKey } from "../src/builder/ground.mjs";
import { TREELINE } from "../src/builder/sections.mjs";

const north = (lat, m) => lat + m / 111320;

test("the summits of Torres del Paine stand at their published heights, and the ground around them stays", () => {
  for (const { name, at: [lat, lon], up, seen = 1800, foot } of SUMMITS) {
    assert.equal(mended(lat, lon, seen, seen), up, name);
    const beside = SUMMITS.every((s) => s.name === name || Math.hypot((north(lat, foot + 5) - s.at[0]) * 111320, (lon - s.at[1]) * 70000) > s.foot);
    if (beside) assert.equal(mended(north(lat, foot + 5), lon, 1000, 1000), 1000, name);
  }
});

test("the heights and spots are the published ones, written here once more so a slip in the list is found", () => {
  for (const [lat, lon, seen, up] of [[-50.953, -72.9893, 1800, 2500], [-50.9497, -72.9875, 1800, 2460], [-50.945, -72.985, 1800, 2260], [-51.0028, -73.0109, 2006, 2110], [-50.9981, -73.0195, 1884, 2200], [-51.002, -73.0009, 1802, 2000], [-51.0001, -73.095, 2652, 2884]]) assert.equal(mended(lat, lon, seen, seen), up);
  // 100 m east of Torre Sur is still on the tower. A degree of longitude is shorter here than one of latitude.
  assert.ok(mended(-50.953, -72.9893 + 0.001426, 1000, 1000) > 2100);
  assert.equal(TREELINE["cl/torres-del-paine"], 800);
});

test("the ground is only ever raised, and the usual heights count only around Cerro Paine Grande", () => {
  assert.equal(mended(-50.953, -72.9893, 3000, 0), 3000);
  assert.equal(mended(-51.0028, -73.0109, 2300, 0), 2300);
  assert.equal(mended(-50.9925, -73.098, 1500, 2200), 2200);
  assert.equal(mended(-50.9925, -73.098, 1500, 900), 1500);
  assert.equal(mended(-51.09, -73.03, 32, 60), 32);
});

test("the park's photo covers its own map and no other place", () => {
  assert.equal(photoKey("cl", [-51.02, -73.065]), "paine");
  assert.deepEqual(PHOTOS.paine.area, park.box);
  for (const [name, spot] of [["Punta Arenas", [-53.16, -70.91]], ["Puerto Natales", [-51.73, -72.5]], ["Valdivia", [-39.81, -73.24]], ["Santiago", [-33.45, -70.66]]]) assert.notEqual(photoKey("cl", spot), "paine", name);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { filled, readTile, remeasured, toUtm, trusted, withoutTrees } from "../src/builder/lidarbc.mjs";
import { METERS } from "../src/builder/geo.mjs";
import { EMPTY } from "../src/builder/scotland.mjs";
import victoria from "../src/builder/cities/ca-victoria.mjs";

const center = [48.43, -123.36], n = 100, half = 50, kx = METERS * Math.cos((center[0] * Math.PI) / 180);
/** A square on the map between two corners, in meters east and north of the center. */
const square = (west, south, east, north) => [[west, south], [east, south], [east, north], [west, north], [west, south]].map(([x, y]) => ({ lat: center[0] + y / METERS, lon: center[1] + x / kx }));
/** A grid of heights in decimeters, from what stands at each spot. */
const grid = (at) => Int16Array.from({ length: n * n }, (_, k) => at((k % n) + 0.5 - half, half - Math.floor(k / n) - 0.5));

test("a spot lands on the UTM grid where it should", () => {
  // The middle line of zone 10 is 123° west, and lies 500 km east by definition. On it, one degree of latitude is about 111.2 km.
  const [e, north] = toUtm(48, -123, 10), [, further] = toUtm(49, -123, 10);
  assert.ok(Math.abs(e - 500000) < 0.001);
  assert.ok(Math.abs((further - north) / 0.9996 - 111200) < 60);
  assert.ok(toUtm(48.43, -123.36, 10)[0] < 500000);
});

test("a file that isn't a tile of heights is refused", () => assert.throws(() => readTile(Buffer.from("not a picture at all, just some text"))));

test("ground under a new tower isn't taken from the pit it was built in", () => {
  const hole = (x, y) => Math.abs(x) < 15 && Math.abs(y) < 15, own = grid((x, y) => (hole(x, y) ? EMPTY : 200)), pit = grid((x, y) => (hole(x, y) ? 30 : 200)), middle = half * n + half;
  assert.equal(filled(own, pit, grid((x, y) => (hole(x, y) ? 950 : 200)), n)[middle], 200);
  // Nothing stands there, so the low ground is real: a dock or the sea.
  assert.equal(filled(own, pit, grid((x, y) => (hole(x, y) ? 30 : 200)), n)[middle], 30);
  // A gentle difference is the older survey's own reading.
  assert.equal(filled(own, grid(() => 190), grid(() => 950), n)[middle], 190);
});

test("a flat section takes its measured height, and one with a roof shape keeps the map's", () => {
  const up = grid(() => 300), part = (tags) => ({ tags: { "building:part": "yes", ...tags }, geometry: square(-10, -10, 10, 10) }), flat = part({ height: "20" }), floors = part({ "building:levels": "12" }), shaped = part({ height: "20", "roof:shape": "dome" }), taller = part({ height: "60" });
  remeasured([flat, floors, shaped, taller], { up, n, half, center });
  assert.equal(flat.tags.height, "30.0");
  assert.deepEqual([floors.tags.height, floors.tags["building:levels"]], ["30.0", undefined]);
  assert.equal(shaped.tags.height, "20");
  assert.equal(taller.tags.height, "60", "it may have been built since the scan");
});

test("a tower on a wide base is left to the scan, and gets its floors back", () => {
  const up = grid((x) => (x < -14 ? 600 : 80)), tower = { id: 7, tags: { height: "62", "building:levels": "20" }, geometry: square(-20, -20, 20, 20) }, newer = { id: 8, tags: { height: "62", "building:levels": "20" }, geometry: square(-10, -20, 20, 20) };
  const back = trusted([tower, newer], { up, n, half, center });
  assert.equal(tower.tags.height, undefined);
  assert.equal(newer.tags.height, "62", "the scan sees nothing that tall");
  back([{ id: 700, tags: { height: "60" } }]);
  assert.equal(tower.tags["building:levels"], "20");
  assert.equal(tower.middle, "rough");
  assert.equal(newer.middle, undefined);
});

test("a tree over a house is no spire, but a church keeps its own", () => {
  const bumpy = grid((x, y) => 150 + ((Math.floor(x + half) * 7 + Math.floor(y + half) * 13) % 5) * 25), top = (id) => ({ id: id * 100 + 1, tags: { height: "20", min_height: "8" }, geometry: square(-6, -6, 6, 6) });
  const list = [{ id: 1, tags: { building: "house" } }, { id: 2, tags: { building: "church" } }];
  assert.deepEqual(withoutTrees([top(1), top(2)], list, { up: bumpy, n, half, center }).map((s) => s.id), [201]);
  assert.equal(withoutTrees([top(1)], list, { up: grid(() => 200), n, half, center }).length, 1);
});

test("Victoria's own file covers its map", () => {
  const [s, w, north, e] = victoria.box;
  for (const [lat, lon] of [[48.392, -123.421], [48.472, -123.299]]) assert.ok(lat > s && lat < north && lon > w && lon < e);
  assert.equal(victoria.trees.every, true);
});

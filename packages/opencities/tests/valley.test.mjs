import assert from "node:assert/strict";
import { test } from "node:test";
import { EMPTY } from "../src/builder/scotland.mjs";
import { lacking, slopesCredit, withoutCrowns, withSlopes, woodsBeyond } from "../src/builder/valley.mjs";

const center = [50, -120], METERS = 111320, WIDE = METERS * Math.cos((50 * Math.PI) / 180), half = 30, n = 60;
/** A building from `x0` to `x1` and `y0` to `y1`, in meters from the center. */
const house = (x0, y0, x1, y1, tags = {}, id = 1) => ({ type: "way", id, tags: { building: "yes", ...tags }, geometry: [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => ({ lat: center[0] + y / METERS, lon: center[1] + x / WIDE })) });
/** A scan of 60 by 60 m in tenths of a meter, from what stands at each spot east and north of the center. */
const scan = (height) => { const up = new Int16Array(n * n); for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) up[r * n + c] = height(c - half + 0.5, half - r - 0.5); return { up, n, half, center }; };
const at = (grid, x, y) => grid.up[Math.floor(half - y) * n + Math.floor(x + half)];
const spruce = (x, y) => 100 + Math.round(90 * Math.abs(Math.sin(x * 7.1 + y * 3.3)));

test("a spruce over a cabin doesn't make it a tower, and the scan is put back afterward", () => {
  const grid = scan((x, y) => (Math.abs(x) < 10 && Math.abs(y) < 7 ? (x > 4 ? spruce(x, y) : 50) : 0)), was = [...grid.up];
  const back = withoutCrowns([house(-10, -7, 10, 7)], grid);
  assert.equal(back.cleared, 1);
  assert.equal(at(grid, 7.5, 0.5), 50);
  assert.equal(at(grid, -5.5, 0.5), 50);
  back();
  assert.deepEqual([...grid.up], was);
});

test("a roof that nobody can see under the trees has no height", () => {
  const grid = scan((x, y) => (Math.abs(x) < 10 && Math.abs(y) < 7 ? 200 + spruce(x, y) : 0));
  assert.equal(withoutCrowns([house(-10, -7, 10, 7)], grid).hidden, 1);
  assert.equal(at(grid, 0.5, 0.5), EMPTY);
});

test("a church keeps its spire, and a big roof loses only what no roof in town reaches", () => {
  const spire = scan((x, y) => (Math.abs(x) < 10 && Math.abs(y) < 7 ? (x > 6 ? 250 : 80) : 0));
  withoutCrowns([house(-10, -7, 10, 7, { building: "church" })], spire);
  assert.equal(at(spire, 8.5, 0.5), 250);
  const hotel = scan((x) => (x > 18 ? 400 : x > 10 ? 180 : 120));
  withoutCrowns([house(-20, -25, 20, 25)], hotel, { largest: 900, tallest: 22 });
  assert.equal(at(hotel, 12.5, 0.5), 180);
  assert.equal(at(hotel, 19.5, 0.5), 120);
});

test("trees are planted only where the scan saw nothing and a satellite sees a forest", () => {
  const size = 20, red = new Float32Array(size * size).fill(0.02), infrared = new Float32Array(size * size).fill(0.2), box = [50, -120, 50.01, -119.99];
  // The lower half is a ski run: grass is brighter than needles.
  for (let k = (size * size) / 2; k < size * size; k++) infrared[k] = 0.4;
  const trees = woodsBeyond({ size, red, infrared }, box, (lat, lon) => lon < -119.995, () => 1, 1000);
  assert.ok(trees.length > 50);
  assert.ok(trees.every((t) => t.lat >= 50.0045 && t.lon >= -119.995 && t.tall >= 12 && t.tall <= 26));
  assert.ok(woodsBeyond({ size, red, infrared }, box, () => false, () => 1, 40).length < 80);
});

test("buildings the map lacks come from the scan first, then from Microsoft, and only where something stands", async () => {
  const ring = (lat, lon, d = 0.0002) => [[lon, lat], [lon + d, lat], [lon + d, lat + d], [lon, lat + d]], at = (r) => r.map(([lon, lat]) => [lat, lon]);
  const mapped = { type: "way", id: 9, tags: { building: "yes" }, geometry: [...ring(49.1, -122.8), ring(49.1, -122.8)[0]].map(([lon, lat]) => ({ lat, lon })) };
  const found = [ring(49.1, -122.8), ring(49.101, -122.8), ring(49.102, -122.8), ring(49.103, -122.8, 0.00005), ring(49.104, -122.8)].map((r) => ({ ring: r, main: true, found: "Microsoft" }));
  // Only Microsoft is credited, so nothing of Google's may come along.
  found.push({ ring: ring(49.105, -122.8), main: true, found: "Google" });
  const lacked = await lacking([mapped], null, { center: [49.1, -122.8], settled: async (p) => p, pieces: async () => found, seen: [{ outline: at(ring(49.101, -122.8)), height: 90 }] });
  // The mapped one, the copy of the traced one and the shed are left out.
  assert.equal(lacked.houses.length, 3);
  lacked.houses[0].tags.height = "60";
  lacked.houses[1].tags.height = "7";
  const out = lacked.standing();
  assert.deepEqual(out.map((q) => q.m), [90, 7]);
  assert.deepEqual(out.map((q) => Boolean(q.own)), [true, false]);
});

test("without the satellite the scan's trees stay, and with it the slopes are planted and credited", async () => {
  const size = 20, box = [50, -120, 50.01, -119.99], light = { size, red: new Float32Array(size * size).fill(0.02), infrared: new Float32Array(size * size).fill(0.2) };
  const day = ["S2C_MSIL2A_20250823T183941_R070_T11UPQ_20250824T000120"], said = [], asked = [], seen = async (most) => { asked.push(most); return [{ lat: 50.001, lon: -119.999, tall: 20 }]; };
  const options = { box, known: (lat, lon) => lon > -119.995, near: () => 1, most: 1000, say: (m) => said.push(m) };
  const bare = await withSlopes(seen, async () => { throw new Error("the server is away"); }, options);
  assert.deepEqual(bare, [{ lat: 50.001, lon: -119.999, tall: 20 }]);
  assert.equal(asked[0], 1000, "the scan's trees take the room that is left");
  assert.match(said[0], /the server is away/);
  assert.deepEqual(slopesCredit(bare, day), []);
  const both = await withSlopes(seen, async () => light, options), far = both.filter((t) => t.beyond);
  assert.ok(far.length > 50 && both.length === far.length + 1);
  assert.equal(asked[1], 1000 - far.length);
  assert.equal(slopesCredit(both, day)[0].name, "Contains modified Copernicus Sentinel data 2025");
});

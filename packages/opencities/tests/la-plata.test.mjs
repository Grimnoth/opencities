import assert from "node:assert/strict";
import { test } from "node:test";
import { leveled } from "../src/builder/cities/ar-la-plata.mjs";

const [LAT, LON] = [-34.9138575, -57.989049], KX = 111320 * Math.cos((LAT * Math.PI) / 180);
const at = (ground, east, north) => ground(LAT + north / 111320, LON + east / KX);
const far = (lat, lon) => Math.hypot((lat - LAT) * 111320, (lon - LON) * KX);

test("La Plata's stadium stands level with the land around it, without the hill of its roof", () => {
  const ground = leveled((lat, lon) => 10 + Math.max(0, 33 * (1 - far(lat, lon) / 180)));
  for (const [east, north] of [[0, 0], [50, 0], [0, -90], [-100, 100], [120, 0]]) assert.ok(Math.abs(at(ground, east, north) - 10) < 0.01);
  for (let d = 0; d < 260; d += 10) assert.ok(at(ground, d, 0) < 12, `${d} m away is ${at(ground, d, 0)} m high`);
});

test("the big halls of La Plata stand level too, each at the height of its own surroundings", () => {
  const [lat, lon] = [-34.854331, -57.9409], kx = 111320 * Math.cos((lat * Math.PI) / 180);
  const land = (a, o) => (a > -34.88 ? 5 : 22), hall = (a, o) => Math.abs(a - lat) * 111320 < 255 && Math.abs(o - lon) * kx < 75;
  const ground = leveled((a, o) => land(a, o) + (hall(a, o) ? 17 : 0));
  for (const [east, north] of [[0, 0], [0, 230], [50, -200]]) assert.ok(Math.abs(ground(lat + north / 111320, lon + east / kx) - 5) < 0.01);
  assert.equal(ground(-34.944579, -57.977389), 22);
});

test("the land away from La Plata's stadium keeps its own height", () => {
  const land = (lat, lon) => 10 + (lon - LON) * 500, ground = leveled(land);
  for (const [east, north] of [[215, 0], [0, 400], [-3000, 1000]]) assert.equal(at(ground, east, north), at(land, east, north));
  assert.equal(leveled(() => null)(LAT, LON), null);
});

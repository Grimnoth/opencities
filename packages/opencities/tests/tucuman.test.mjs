import assert from "node:assert/strict";
import { test } from "node:test";
import { afloat, bare, leveled } from "../src/builder/cities/ar-san-miguel-de-tucuman.mjs";

// A hall of 283 by 126 m whose long side lies 74 degrees from the east, one of the roofs with a false hill.
const [LAT, LON, TURN] = [-26.88306, -65.2085, (74 * Math.PI) / 180], KY = 111320, KX = KY * Math.cos((LAT * Math.PI) / 180);
const spot = (east, north) => [LAT + north / KY, LON + east / KX];
const along = (long, wide) => spot(long * Math.cos(TURN) - wide * Math.sin(TURN), long * Math.sin(TURN) + wide * Math.cos(TURN));
/** Land that rises 2 m every 100 m to the west, as the plain does toward the mountains. */
const slope = (lat, lon) => 430 - (lon - LON) * KX * 0.02;
const roof = (lat, lon) => {
  const x = (lon - LON) * KX, y = (lat - LAT) * KY, u = Math.abs(x * Math.cos(TURN) + y * Math.sin(TURN)) - 283 / 2, v = Math.abs(y * Math.cos(TURN) - x * Math.sin(TURN)) - 126 / 2;
  return 12 * Math.max(0, 1 - Math.hypot(Math.max(0, u), Math.max(0, v)) / 60);
};

test("a wide roof of Tucumán stands on the slope of the land, without its false hill", () => {
  const ground = leveled((lat, lon) => slope(lat, lon) + roof(lat, lon));
  for (const [long, wide] of [[0, 0], [130, 0], [-130, 50], [100, -55]]) {
    const at = along(long, wide);
    assert.ok(Math.abs(ground(...at) - slope(...at)) < 0.3, `${long}, ${wide} is ${(ground(...at) - slope(...at)).toFixed(1)} m too high`);
  }
  for (let wide = 0; wide < 220; wide += 10) { const at = along(0, wide); assert.ok(Math.abs(ground(...at) - slope(...at)) < 3, `${wide} m to the side`); }
});

test("the land away from the wide roofs keeps its own height, and unknown ground stays unknown", () => {
  const land = (lat, lon) => slope(lat, lon) + 5 * Math.sin(lat * 4000), ground = leveled(land);
  for (const at of [spot(400, 0), spot(0, -600), [-26.83046, -65.20387]]) assert.equal(ground(...at), land(...at));
  assert.equal(leveled(() => null)(LAT, LON), null);
});

test("three huts that a satellite saw in a big pool are left out, and the ones on its shore stay", () => {
  const hut = (lat, lon) => ({ ring: [[lon, lat], [lon + 0.00004, lat], [lon, lat + 0.00004]] });
  for (const [lat, lon] of [[-26.80268, -65.22183], [-26.8027, -65.22169], [-26.80272, -65.22149]]) assert.ok(afloat(hut(lat, lon)));
  for (const [lat, lon] of [[-26.80239, -65.22182], [-26.80243, -65.22148]]) assert.ok(!afloat(hut(lat, lon)));
});

test("a huge outline where the satellite heights found nothing is a grove or a pitch, not a building", () => {
  const field = (long, wide, m) => ({ ring: [[0, 0], [long, 0], [long, wide], [0, wide]].map(([x, y]) => [LON + x / KX, LAT + y / KY]), ...(m && { m }) });
  assert.ok(bare(field(350, 140)), "a citrus grove below the mountains");
  assert.ok(bare(field(52, 98)), "a hockey pitch");
  assert.ok(!bare(field(350, 140, 9)), "a hall that the satellite measured");
  assert.ok(!bare(field(40, 60)), "a smaller roof, which may be newer than the heights");
});

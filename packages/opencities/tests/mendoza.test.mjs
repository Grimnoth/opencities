import assert from "node:assert/strict";
import { test } from "node:test";
import { afloat, evened, leveled } from "../src/builder/cities/ar-mendoza.mjs";

const K = 111320, meters = (lat0, lon0) => (lat, lon) => [(lon - lon0) * K * Math.cos((lat0 * Math.PI) / 180), (lat - lat0) * K];

test("a false hill under a wide roof goes, and the slope of the land stays", () => {
  // The hypermarket: 181 by 319 m, on land that falls to the east.
  const [lat0, lon0] = [-32.929118, -68.855937], at = meters(lat0, lon0);
  const land = (lat, lon) => 830 - at(lat, lon)[0] * 0.03, hill = (lat, lon) => { const [x, y] = at(lat, lon); return land(lat, lon) + (Math.abs(x) < 90 && Math.abs(y) < 160 ? 10 : 0); };
  const now = leveled(hill);
  for (const [dx, dy] of [[0, 0], [-80, 0], [80, 0], [0, 150], [60, -140]]) { const p = [lat0 + dy / K, lon0 + dx / (K * Math.cos((lat0 * Math.PI) / 180))]; assert.ok(Math.abs(now(...p) - land(...p)) < 0.3, `${dx}, ${dy}`); }
  assert.equal(now(-32.89, -68.84), hill(-32.89, -68.84));
});

test("ground that is lower than the land around a roof is never raised", () => {
  const [lat0, lon0] = [-32.929118, -68.855937], dip = (lat, lon) => (Math.hypot(...meters(lat0, lon0)(lat, lon)) < 40 ? 820 : 830);
  assert.equal(leveled(dip)(lat0, lon0), 820);
  assert.equal(leveled(() => null)(lat0, lon0), null);
});

test("shapes that a satellite saw in a pool or a pond are no houses", () => {
  const house = (lat, lon) => ({ ring: [[0, 0], [1e-4, 0], [1e-4, 1e-4], [0, 1e-4]].map(([a, b]) => [lon + a, lat + b]) });
  for (const spot of [[-32.872032, -68.787212], [-32.799911, -68.759152], [-32.876183, -68.841578]]) assert.ok(afloat(house(...spot)));
  assert.ok(!afloat(house(-32.8895, -68.8446)));
});

const SQUARES = [[-32.97978, -68.886856, 940.5, 942, 951.9, 941.8], [-32.994602, -68.901833, 965.8, 967, 967.1, 963.1], [-32.89489, -68.833367, 753.7, 753.4, 756.7, 750.9]];
// The square beside the second one was nearly flat enough, and moving a shared corner must not bend it.
const BESIDE = [-32.993704, -68.900763, 965.1, 966.3, 966.6, 963.1];

test("the squares of ground under three sunken bridges are nearly flat, so their two triangles don't stand above the road", () => {
  // The world's heights at the corners of the worst square under each: northwest, northeast, southwest, southeast.
  for (const [lat, lon, ...corners] of [...SQUARES, BESIDE]) {
    const spots = [[lat, lon], [lat, lon + 0.000535], [lat - 0.000449, lon], [lat - 0.000449, lon + 0.000535]];
    const land = (a, b) => corners[spots.map(([y, x]) => Math.hypot(...meters(y, x)(a, b))).reduce((m, v, i, all) => (v < all[m] ? i : m), 0)];
    const over = (ground) => { const [a, b, c, d] = spots.map((q) => ground(...q)); return (b + c - a - d) / 4; };
    if (lat !== BESIDE[0]) assert.ok(over(land) > 0.8, `${lat}: it sinks`);
    assert.ok(over(evened(land)) < 0.4, `${lat}: ${over(evened(land))}`);
  }
  const flat = () => 800;
  assert.equal(evened(flat)(-32.98, -68.88), 800);
  assert.equal(evened(() => null)(-32.97978, -68.886856), null);
});

test("the ground stays under two more roofs and doesn't bury the stands of a ground on a hillside", () => {
  for (const [lat0, lon0] of [[-32.939226, -68.777661], [-32.945711, -68.764195]]) {
    const hill = (lat, lon) => 760 + (Math.hypot(...meters(lat0, lon0)(lat, lon)) < 45 ? 8 : 0);
    assert.ok(Math.abs(leveled(hill)(lat0, lon0) - 760) < 0.3);
  }
  // The land falls 9 m from west to east across this one. The higher side is cut down to the middle height, and the lower side and the hill behind stay.
  const [lat0, lon0] = [-32.884208, -68.863724], at = meters(lat0, lon0), kx = K * Math.cos((lat0 * Math.PI) / 180), slope = (lat, lon) => 790 - at(lat, lon)[0] * 0.06, now = leveled(slope), east = (x) => [lat0, lon0 + x / kx];
  assert.ok(Math.abs(now(...east(-60)) - 790) < 0.5);
  assert.equal(now(...east(60)), slope(...east(60)));
  assert.equal(now(...east(-140)), slope(...east(-140)));
});

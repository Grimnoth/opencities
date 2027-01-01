import assert from "node:assert/strict";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import leon, { WHOLE, googleHouses, leveled, sampled, singled, steps, unrepeated } from "../src/builder/cities/mx-leon.mjs";

const row = (lat, lon, score, d = 0.0001) => `${lat},${lon},120.5,${score},"POLYGON((${lon} ${lat}, ${lon + d} ${lat}, ${lon + d} ${lat + d}, ${lon} ${lat + d}, ${lon} ${lat}))",76F2XXXX+XX`;

test("León reads the outlines inside its box from Google's file, without the repeated corner", async () => {
  const rows = [row(21.12, -101.68, 0.71), row(21.9, -101.68, 0.95), row(21.13, -101.67, 0.9), "", "broken,row"].join("\n");
  const found = await googleHouses([21.1, -101.7, 21.2, -101.6], async () => gzipSync(rows));
  assert.equal(found.length, 2);
  assert.deepEqual(found[0].ring, [[-101.68, 21.12], [-101.68 + 0.0001, 21.12], [-101.68 + 0.0001, 21.12 + 0.0001], [-101.68, 21.12 + 0.0001]]);
  assert.deepEqual([found[0].found, found[0].main, found[0].confidence], ["Google", true, 0.71]);
});

test("León's box holds its map", () => {
  const [s, w, n, e] = leon.box;
  assert.ok(s < 21.1225 - 0.057 && n > 21.1225 + 0.057 && w < -101.6828 - 0.061 && e > -101.6828 + 0.061);
});

test("León keeps Google's file only when all of it arrived", async () => {
  let asked;
  await googleHouses([21.1, -101.7, 21.2, -101.6], async (url, options) => { asked = options; return gzipSync(row(21.12, -101.68, 0.71)); });
  assert.equal(asked.whole({ length: WHOLE }), true);
  assert.equal(asked.whole({ length: WHOLE - 1 }), false);
  assert.equal(asked.whole({ length: 0 }), false);
});

const KY = 111320, KX = KY * Math.cos((21.16 * Math.PI) / 180), spot = ([x, y]) => [-101.74 + x / KX, 21.16 + y / KY];
/** Square meters inside an outline. */
const size = (ring) => Math.abs(ring.map(([lon, lat]) => [(lon + 101.74) * KX, (lat - 21.16) * KY]).reduce((s, [x, y], i, all) => { const [a, b] = all[(i + 1) % all.length]; return s + x * b - a * y; }, 0)) / 2;

test("A row of houses on a slope is cut into steps, and the hill comes through none of them", () => {
  const row = { ring: [[0, 0], [30, 0], [30, 120], [0, 120]].map(spot), m: 5, own: true }, slope = (lat) => (lat - 21.16) * KY * 0.12;
  const cut = steps(row, slope);
  assert.ok(cut.length >= 3);
  assert.ok(Math.abs(cut.reduce((s, q) => s + size(q.ring), 0) - 3600) < 1);
  for (const q of cut) {
    const up = q.ring.map(([, lat]) => slope(lat));
    assert.ok(Math.max(...up) < up.reduce((a, b) => a + b, 0) / up.length + q.m);
    assert.deepEqual([q.m, q.own], [5, true]);
  }
});

test("A house on flat ground, or on ground that nobody knows, stays whole", () => {
  const house = { ring: [[0, 0], [30, 0], [30, 120], [0, 120]].map(spot), m: 5 };
  assert.deepEqual(steps(house, () => 0), [house]);
  assert.deepEqual(steps(house, () => null), [house]);
  // Some of Microsoft's houses come without a height.
  const { m, ...unknown } = house;
  assert.deepEqual(steps(unknown, () => 0), [unknown]);
  assert.deepEqual(singled([{ ring: [[0, 0], [9, 0], [9, 9], [0, 9]].map(spot) }], () => 0, { most: 0 }).map((q) => q.own), [false]);
});

test("A large hall stands on one level floor, which runs out into the slope around it", () => {
  const slope = (lat) => (lat - 21.16) * KY * 0.1, ground = leveled(slope, [[21.16, -101.74, 0, 80, 60]]), at = (x, y) => { const [lon, lat] = spot([x, y]); return ground(lat, lon); };
  for (const [x, y] of [[0, 0], [39, 29], [-39, -29]]) assert.ok(Math.abs(at(x, y)) < 0.01);
  assert.ok(at(0, 55) > 0 && at(0, 55) < 5.5);
  assert.ok(Math.abs(at(0, 90) - 9) < 0.01);
  assert.equal(leveled(() => null, [[21.16, -101.74, 0, 80, 60]])(21.16, -101.74), null);
});

test("Large halls, steps and houses on steep ground keep their own walls, and the rest of the room goes to the houses nearest the sights", () => {
  const box = (x, y, wide, m, more) => ({ ring: [[x, y], [x + wide, y], [x + wide, y + wide], [x, y + wide]].map(spot), m, ...more });
  // The ground is flat, but climbs steeply from 3 km north.
  const ground = (lat) => Math.max(0, (lat - 21.16) * KY - 3000) * 0.4;
  const houses = [box(900, 0, 10, 4), box(100, 0, 10, 4), box(5000, 0, 40, 9), box(0, 3100, 10, 4), box(2000, 0, 10, 4, { step: true }), box(300, 0, 10, 4)];
  const own = singled(houses, ground, { sights: [[21.16, -101.74]], most: 5 });
  assert.deepEqual(own.map((q) => q.own), [false, true, true, true, true, true]);
  assert.ok(own.every((q) => !("step" in q)));
});

test("A house mostly inside a larger one is left out, and neighbors that share a wall stay", () => {
  const box = (x, y, wide, name) => ({ ring: [[x, y], [x + wide, y], [x + wide, y + wide], [x, y + wide]].map(spot), name });
  const houses = [box(5, 5, 10, "part of the hall"), box(0, 0, 40, "hall"), box(40, 0, 10, "next door"), box(100, 0, 10, "alone"), box(100.5, 0.2, 9.8, "the same again")];
  assert.deepEqual(unrepeated(houses).map((q) => q.name), ["hall", "next door", "alone"]);
});

test("The sampled ground follows a slope, asks for each height once, and doesn't know what nobody knows", () => {
  let asked = 0;
  const ground = sampled((lat) => { asked++; return (lat - 21.16) * KY; }, [21.16, -101.74]);
  for (const [x, y] of [[5, 7], [20, 31], [1, 1]]) { const [lon, lat] = spot([x, y]); assert.ok(Math.abs(ground(lat, lon) - y) < 1e-6); }
  assert.equal(asked, 4);
  assert.equal(sampled(() => null, [21.16, -101.74])(21.161, -101.739), null);
});

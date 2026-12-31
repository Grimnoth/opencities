import assert from "node:assert/strict";
import { test } from "node:test";
import { flownIn, footOf, groundFrom, isHeight, isSea, oldGrid, poolEdge, readSolids, roofIn, roofLevels, shoreOf, steady, withoutTypos } from "../src/builder/sicily.mjs";

const KY = 111320, KX = KY * Math.cos((37.06 * Math.PI) / 180), at = (x, y) => [15.29 + x / KX, 37.06 + y / KY], box = (x0, y0, x1, y1) => [at(x0, y0), at(x0, y1), at(x1, y1), at(x1, y0)];
const near = (a, b, off = 0.1) => assert.ok(Math.abs(a - b) <= off, `${a} is not ${b}`);

test("a shape gives the height of every corner, and one far away is skipped", () => {
  const ring = [[0, 0, 5], [0, 9, 6], [9, 9, 7], [0, 0, 5]], body = Buffer.alloc(44 + 4 + 4 * 16 + 16 + 4 * 8);
  body.writeInt32LE(15, 0); body.writeInt32LE(1, 36); body.writeInt32LE(4, 40);
  ring.forEach(([x, y, z], i) => { body.writeDoubleLE(x, 48 + i * 16); body.writeDoubleLE(y, 56 + i * 16); body.writeDoubleLE(z, 48 + 64 + 16 + i * 8); });
  const head = Buffer.alloc(8); head.writeInt32BE(body.length / 2, 4);
  const all = Buffer.concat([Buffer.alloc(100), head, body]);
  assert.deepEqual([...readSolids(all)], [[0, [ring]]]);
  assert.deepEqual([...readSolids(all, () => false)], []);
});

test("Italy's old grid lands on Ortigia", () => {
  const [lon, lat] = oldGrid([2020002.7, -2.4])(2546100, 4101600);
  assert.ok(lon > 15.28 && lon < 15.31 && lat > 37.04 && lat < 37.08, `${lat}, ${lon}`);
});

test("a room on a roof says nothing about the ground", () => {
  const house = { ring: box(0, 0, 30, 30), ground: 4, m: 12 }, room = { ring: box(10, 10, 14, 14), ground: 16, m: 3 }, far = { ring: box(200, 0, 220, 20), ground: 15, m: 8 };
  assert.deepEqual(footOf([house, room, far]).map((q) => q[2]).sort((a, b) => a - b), [4, 15]);
});

test("the ground counts a contour line once, however many corners it has", () => {
  const line = Array.from({ length: 40 }, (_, i) => [...at(20 + i, 0), 30, true]), spots = [[...at(-20, 0), 10], ...line], ground = groundFrom(spots);
  near(ground(...at(0, 0).reverse()), 20, 1);
  assert.equal(ground(38, 15.29), undefined);
});

test("the shore is at 0, the sea is wet, and the edge of a map sheet is not a shore", () => {
  const { line, wet } = shoreOf([[...box(0, 0, 100, 400), at(0, 0)]]), xs = line.map(([lon]) => (lon - 15.29) * KX);
  assert.ok(line.every((p) => p[2] === 0) && line.length > 20);
  assert.ok(xs.some((x) => x > 40 && x < 60), "the short sides are shore");
  assert.ok(!line.some(([, lat]) => (lat - 37.06) * KY > 20 && (lat - 37.06) * KY < 380), "the long sides are not");
  assert.equal(wet(...at(50, 200).reverse()), true);
  assert.equal(wet(...at(150, 200).reverse()), false);
});

test("a contour line without a height doesn't pull a mountain down to the sea", () => {
  assert.deepEqual([0, 108, -1.4, 0.5, 9999].map(isHeight), [false, true, true, true, false]);
});

test("a mistyped contour line is left out, and the lines around it stay", () => {
  const line = (north, z) => [0, 10, 20, 30].map((east) => [12.57 + east / 87700, 38.02 + north / 111320, z, true]), good = [...line(0, 176), ...line(8, 178), ...line(16, 182)];
  assert.deepEqual(withoutTypos([...good, ...line(12, 18)]), good);
  assert.equal(withoutTypos([...line(0, 100), ...line(30, 170)]).length, 8);
});

test("a pond keeps the height of its own water", () => {
  const edge = poolEdge([[12.6, 38.03, 177], [12.6, 38.0305, 177], [12.6005, 38.0305, 177], [12.6, 38.03, 177]]);
  assert.ok(edge.length > 10 && edge.every(([, , z, line]) => z === 177 && line));
  assert.ok(edge.every((p, i) => !i || Math.hypot((p[0] - edge[i - 1][0]) * 87700, (p[1] - edge[i - 1][1]) * 111320) < 8.1));
});

test("a pond on a hill and the outline of an island aren't the sea", () => {
  assert.equal(isSea({ code: "C005", name: "MARE IONIO", area: 61_847 }), true);
  assert.equal(isSea({ code: "C005", name: "", area: 31_397_974 }), true);
  assert.equal(isSea({ code: "C004", name: "LAGO", area: 89 }), false);
  assert.equal(isSea({ code: "C005", name: "ISOLA", area: 1638 }), false);
  assert.equal(isSea({ code: "C005", name: "", area: 607 }), false);
});

test("one wild corner is dropped, and two that agree stay", () => {
  const roof = [[0, 0, 40], [0, 9, 41], [9, 9, 89], [9, 0, 42]];
  assert.deepEqual(steady([roof])[0].map((p) => p[2]), [40, 41, 42]);
  assert.equal(steady([[...roof, [12, 9, 90]]])[0].length, 5);
});

test("in a block drawn as one shape, the corners beside a house decide", () => {
  const block = { ring: [[...at(0, 0), 20], [...at(0, 20), 20], [...at(60, 20), 45], [...at(60, 0), 45]], holes: [] }, level = roofLevels([block]);
  assert.equal(level(box(1, 1, 15, 19)), 20);
  assert.equal(level(box(45, 1, 59, 19)), 45);
  assert.equal(level(box(300, 0, 320, 20)), null);
});

test("tiles go on churches and on low houses in the old town", () => {
  const roof = roofIn([box(0, 0, 100, 100)], "canal"), house = box(10, 10, 20, 20);
  assert.deepEqual(roof({ building: "yes" }, house, 12), { eaves: 12, roof: "canal", wall: null, year: null });
  assert.equal(roof({ building: "yes" }, house, 30).roof, "flat");
  assert.equal(roof({ building: "warehouse" }, house, 8).roof, "flat");
  assert.equal(roof({ building: "church" }, box(500, 0, 520, 20), 30).church, true);
});

test("a building newer than the flight keeps its floors", () => {
  assert.equal(flownIn(2012)({ building: "yes", start_date: "2018" }, 12), true);
  assert.equal(flownIn(2012)({ building: "palace", "building:levels": "3" }, 26), false);
});

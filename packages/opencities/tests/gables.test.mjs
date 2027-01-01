import assert from "node:assert/strict";
import test from "node:test";
import { roofParts } from "../src/builder/gables.mjs";
import { inside } from "../src/builder/geo.mjs";

/** Spots half a meter apart inside boxes [x0, y0, x1, y1], with the height that `up` gives. */
const scan = (boxes, up) => boxes.flatMap(([x0, y0, x1, y1]) => { const spots = []; for (let x = x0 + 0.25; x < x1; x += 0.5) for (let y = y0 + 0.25; y < y1; y += 0.5) spots.push([x, y, up(x, y)]); return spots; });
/** Square meters inside an outline in meters. */
const size = (ring) => Math.abs(ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0)) / 2;
const near = (a, b, by = 0.4) => assert.ok(Math.abs(a - b) <= by, `${a} is not near ${b}`);

test("a house with two slopes gets its gutter and ridge", () => {
  const [p, ...more] = roofParts([[0, 0], [12, 0], [12, 8], [0, 8]], scan([[0, 0, 12, 8]], (_, y) => 6 + 4 * (1 - Math.abs(y - 4) / 4)));
  assert.equal(more.length, 0); assert.equal(p.kind, 3); near(p.eaves, 6); near(p.rise, 4);
});

test("four slopes, one slope and a level roof are told apart", () => {
  const box = [[0, 0], [9, 0], [9, 9], [0, 9]], kind = (up) => roofParts(box, scan([[0, 0, 9, 9]], up))[0];
  assert.equal(kind((x, y) => 5 + 4 * (1 - Math.max(Math.abs(x - 4.5), Math.abs(y - 4.5)) / 4.5)).kind, 1);
  const lean = kind((x) => 5 + x / 3); assert.equal(lean.kind, 4); near(lean.turn, 270, 5); near(lean.rise, 3);
  const flat = kind(() => 7); assert.equal(flat.kind, 0); near(flat.eaves, 7);
});

test("an L-shaped house is cut into its two wings", () => {
  const ring = [[0, 0], [20, 0], [20, 7], [7, 7], [7, 18], [0, 18]], long = (_, y) => 6 + 4 * (1 - Math.abs(y - 3.5) / 3.5), wing = (x) => 6 + 4 * (1 - Math.abs(x - 3.5) / 3.5);
  const parts = roofParts(ring, scan([[0, 0, 20, 7]], long).concat(scan([[0, 7, 7, 18]], wing)));
  assert.ok(parts.length > 1); assert.ok(parts.every((p) => p.kind === 3 || p.kind === 0 || p.kind === 1 || p.kind === 4)); near(parts.reduce((s, p) => s + size(p.ring), 0), size(ring), 1);
});

test("a cut along a house's own wall gives that wall to one part only", () => {
  const around = (ring) => ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + Math.hypot(a - x, b - y); }, 0);
  for (const degrees of [0, 3, 10, 27, 45, 62, 80]) {
    // The lower wing is 20 by 7 meters and the upper one 7 by 11. The map keeps corners in half meters.
    const c = Math.cos(degrees * Math.PI / 180), s = Math.sin(degrees * Math.PI / 180), turn = ([x, y]) => [x * c - y * s, x * s + y * c], round = (q) => turn(q).map((v) => Math.round(v * 2) / 2);
    const ring = [[0, 0], [20, 0], [20, 7], [7, 7], [7, 18], [0, 18]].map(round), spots = scan([[0, 0, 20, 7], [0, 7, 7, 18]], (_, y) => (y < 7 ? 5 : 9)).map(([x, y, h]) => [...turn([x, y]), h]);
    const parts = roofParts(ring, spots); assert.equal(parts.length, 2, `${degrees} degrees`);
    near(parts.reduce((sum, p) => sum + size(p.ring), 0), size(ring), 0.1);
    near(parts.reduce((sum, p) => sum + around(p.ring), 0), around(ring) + 2 * 7, 2);
    near(around(parts.find((p) => p.eaves > 7).ring), 36, 2);
  }
});

test("a cut never leaves the house where a wall has a small step", () => {
  // The wall along the cut steps back half a meter at [12, 7], and [10.5, 6.9] lies outside it.
  const ring = [[0, 0], [20, -0.5], [20, 7], [12, 7], [12, 6.5], [6, 7.5], [6, 18], [0, 18]], spots = scan([[0, 0, 20, 18]], (x, y) => (y + x / 40 < 7 ? 5 : 9)).filter((q) => inside(q, ring));
  const parts = roofParts(ring, spots); assert.equal(parts.length, 2); near(parts.reduce((sum, p) => sum + size(p.ring), 0), size(ring), 0.1);
  assert.ok(!inside([10.5, 6.9], ring)); assert.ok(parts.every((p) => !inside([10.5, 6.9], p.ring)));
});

test("the wall of a taller neighbor isn't taken for a steep roof", () => {
  const parts = roofParts([[0, 0], [6, 0], [6, 6], [0, 6]], scan([[0, 0, 6, 6]], (x) => (x > 5 ? 20 : 5)));
  assert.ok(parts.every((p) => p.rise < 10));
});

test("a single slope is never as steep as a wall", () => {
  const parts = roofParts([[0, 0], [8, 0], [8, 8], [0, 8]], scan([[0, 0, 8, 8]], (x) => 4 + x * 1.2));
  assert.ok(parts.every((p) => p.kind !== 4 || p.rise < 4.5));
});

test("a house in a row has no slope toward its neighbor", () => {
  const box = [[0, 0], [9, 0], [9, 9], [0, 9]], tip = scan([[0, 0, 9, 9]], (x, y) => 5 + 4 * (1 - Math.max(Math.abs(x - 4.5), Math.abs(y - 4.5)) / 4.5));
  assert.equal(roofParts(box, tip)[0].kind, 1); assert.ok(roofParts(box, tip, { hips: false }).every((p) => p.kind !== 1));
});

test("a small roof that the scan can't read keeps its measured ridge", () => {
  const box = [[0, 0], [8, 0], [8, 6], [0, 6]], rough = scan([[0, 0, 8, 6]], (x, y) => 6 + 5 * Math.abs(Math.sin(x * 12.9 + y * 78.2)));
  const [p] = roofParts(box, rough, { typical: true, hips: false, most: 1 }); assert.equal(p.kind, 3); near(p.eaves + p.rise, 11, 0.6);
  assert.equal(roofParts(box, rough, { hips: false, most: 1 })[0].kind, 0);
});

test("a house of 12 by 6 m on two levels is cut between them", () => {
  const parts = roofParts([[0, 0], [12, 0], [12, 6], [0, 6]], scan([[0, 0, 12, 6]], (x) => (x < 6 ? 5 : 9)));
  assert.equal(parts.length, 2); for (const p of parts) near(size(p.ring), 36, 1);
  assert.deepEqual(parts.map((p) => Math.round(p.eaves)).sort(), [5, 9]);
});

test("no part is smaller than 12 square meters", () => {
  const parts = roofParts([[0, 0], [12, 0], [12, 4], [0, 4]], scan([[0, 0, 12, 4]], (x) => (x < 2.5 ? 5 : 9)));
  assert.ok(parts.every((p) => size(p.ring) >= 12));
});

test("only a small house gets a usual pitch where the scan can't read its roof", () => {
  const kind = (w, h) => roofParts([[0, 0], [w, 0], [w, h], [0, h]], scan([[0, 0, w, h]], (x, y) => 6 + 5 * Math.abs(Math.sin(x * 12.9 + y * 78.2))), { typical: true, hips: false, most: 1 })[0].kind;
  assert.equal(kind(16, 12), 3); assert.equal(kind(20, 12), 0);
});

test("a U-shaped house is never cut across both arms at once", () => {
  // Both arms stand higher than the part between them, so one cut across the two would fit best.
  const ring = [[0, 0], [20, 0], [20, 18], [13, 18], [13, 7], [7, 7], [7, 18], [0, 18]], boxes = [[0, 0, 20, 7], [0, 7, 7, 18], [13, 7, 20, 18]];
  const parts = roofParts(ring, scan(boxes, (_, y) => (y < 9 ? 5 : 9))), gap = ([x, y]) => x > 7.01 && x < 12.99 && y > 7.01;
  assert.ok(parts.length > 1); near(parts.reduce((s, p) => s + size(p.ring), 0), size(ring), 1);
  for (const { ring: r } of parts) r.forEach((a, i) => { const b = r[(i + 1) % r.length]; assert.ok(![0.25, 0.5, 0.75].some((t) => gap([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])), "a wall crosses the yard"); });
});

test("heights that aren't numbers and outlines without any area give no roof", () => {
  const box = [[0, 0], [9, 0], [9, 9], [0, 9]], bad = scan([[0, 0, 9, 9]], () => NaN);
  assert.equal(roofParts(box, bad), null); assert.equal(roofParts([[0, 0], [9, 0], [4, 0]], scan([[0, 0, 9, 9]], () => 5)), null);
  const [p] = roofParts(box, bad.concat(scan([[0, 0, 9, 9]], () => 7))); near(p.eaves, 7);
});

test("too few measured spots give no roof", () => assert.equal(roofParts([[0, 0], [9, 0], [9, 9]], [[1, 1, 5]]), null));

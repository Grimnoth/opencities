import assert from "node:assert/strict";
import { test } from "node:test";
import { seamOf } from "../src/builder/meet.mjs";
import { smoothPlace } from "../src/builder/smooth.mjs";
import { groundOf } from "../src/engine/hills.ts";

const K = 111320;
/** Heights on a grid of `across` spots over 2,000 m, from what `up` says at meters east and north of [0, 0]. */
const map = (id, east, across, up, zero = 0) => {
  const half = 1000, cell = 2000 / (across - 1);
  let last = 0;
  const steps = Array.from({ length: across ** 2 }, (_, k) => { const v = Math.round(10 * (up((k % across) * cell - half + east, half - Math.floor(k / across) * cell) - zero)), s = v - last; last = v; return s; });
  return { id, center: [0, east / K], reach: 1000, zero, hills: { half, across, steps } };
};
const hill = (x, y) => 60 + 12 * Math.sin(x / 70) + 9 * Math.cos(y / 60);
/** Nearer their north and south edges, both maps are as deep, and the first one draws it all. The largest step between two maps at the spots `off` meters from the line halfway between them. */
const step = (a, b, off = 0) => { const [f, g] = [a, b].map((m) => groundOf(m.hills)), mid = (a.center[1] + b.center[1]) * K / 2 + off; let most = 0; for (let z = -500; z <= 500; z += 7) most = Math.max(most, Math.abs(f(mid - a.center[1] * K, z) + a.zero - g(mid - b.center[1] * K, z) - b.zero)); return most; };
const met = (a, b, free) => { const hills = seamOf(a, [b]).meet(a.hills, free); return hills ? { ...a, hills } : a; };

test("two maps have the same ground on both sides of the line between them", () => {
  // One measures every 40 m, the other every 25 m, and their zeros differ.
  const west = map("aa/west", 0, 51, hill), east = map("aa/east", 1200, 81, (x, y) => hill(x, y) + 1.5, 20);
  assert.ok(step(west, east) > 1.5);
  const a = met(west, east), b = met(east, west);
  assert.equal(a, west, "the wider grid keeps its ground");
  for (const off of [-40, -20, 0, 20, 40]) assert.ok(step(a, b, off) < 0.35, `${step(a, b, off)} m apart ${off} m from the line`);
  // Further on, the other one has its own ground again.
  const [was, now] = [east, b].map((m) => groundOf(m.hills));
  for (let z = -900; z <= 900; z += 50) assert.equal(now(0, z), was(0, z));
  // It fades back without a new step.
  for (let z = -900; z <= 900; z += 50) for (let x = -590; x < -400; x += 5) assert.ok(Math.abs((now(x + 5, z) - was(x + 5, z)) - (now(x, z) - was(x, z))) < 0.8);
});

test("the other map follows the ground past the edge of the one it takes over from", () => {
  // The first one owns everything as far as it goes, and its ground goes on for 200 m. People see the line up to half a square of 45 m from the true one.
  const box = [[[-0.1, -0.1], [-0.1, 0.1], [0.1, 0.1], [0.1, -0.1]]], a = { ...map("aa/a", 0, 51, hill), reach: 800, border: box }, b = map("aa/b", 1200, 81, (x, y) => hill(x, y) + 3), after = met(b, a);
  const [f, was, now] = [a, b, after].map((m) => groundOf(m.hills));
  for (let z = -500; z <= 500; z += 7) for (const x of [780, 795, 805, 822]) {
    assert.ok(Math.abs(f(x, z) - was(x - 1200, z)) > 1.5);
    assert.ok(Math.abs(f(x, z) - now(x - 1200, z)) < 0.35, `${x}, ${z}`);
  }
});

test("of two maps with the same grid, exactly one changes", () => {
  const a = map("aa/a", 0, 51, hill), b = map("aa/b", 1200, 51, (x, y) => hill(x, y) + 1), [p, q] = [met(a, b), met(b, a)];
  assert.equal(p, a); assert.notEqual(q, b);
  assert.ok(step(p, q) < 0.35);
  const fine = { ...b, hills: { ...b.hills, fine: { across: 4, squares: [], steps: [] } } };
  assert.equal(met(fine, a), fine, "one with finer ground keeps it"); assert.notEqual(met(a, fine), a);
});

test("ground that may not move stays, and a map without a neighbor's ground changes nothing", () => {
  const a = map("aa/a", 0, 51, hill), b = map("aa/b", 1200, 81, (x, y) => hill(x, y) + 1);
  const held = met(b, a, () => 0), [was, now] = [b, held].map((m) => groundOf(m.hills));
  for (let z = -900; z <= 900; z += 10) assert.ok(Math.abs(was(-600, z) - now(-600, z)) < 0.06);
  assert.equal(seamOf(b, [{ ...a, zero: undefined }]).meet(b.hills), null);
});

test("the ground under a railway beside the line may sink but not bury it, and a ramp follows the ground at its foot", () => {
  const a = map("aa/a", 0, 51, () => 10), b = map("aa/b", 1200, 81, () => 12), scene = () => ({ hills: b.hills, roads: [], decks: [[10, -1200, 400, 24, -1100, 400, 34, -1000, 400, 44]] });
  const place = { center: b.center }, seam = () => seamOf(b, [a]), plain = scene(), railed = scene();
  smoothPlace(plain, place, { groundOf, seam: seam() });
  assert.ok(Math.abs(groundOf(plain.hills)(-600, 0) - 10) < 0.1);
  assert.ok(Math.abs(plain.decks[0][3] / 2 - 10) < 0.2, "the foot of the ramp");
  // A track along the line, in tenths of a meter. The viewer lays its bank down to the ground, so the two maps still meet.
  const rails = { tracks: [[0, -6000, -9000, 125, 0, 18000, 0]] };
  smoothPlace(railed, place, { groundOf, seam: seam(), rails });
  assert.ok(Math.abs(groundOf(railed.hills)(-600, 0) - 10) < 0.1);
  // Beside a higher map the ground rises, but stays under the rails.
  const higher = scene(), top = map("aa/a", 0, 51, () => 16);
  smoothPlace(higher, place, { groundOf, seam: seamOf(b, [top]), rails });
  const up = groundOf(higher.hills);
  assert.ok(Math.abs(up(-600, 0) - 12) < 0.1, `${up(-600, 0)}`); assert.ok(up(-570, 0) > 15);
  // Under a railway on a bridge it rises all the way.
  const under = scene();
  smoothPlace(under, place, { groundOf, seam: seamOf(b, [top]), rails: { tracks: [[3, -6000, -9000, 200, 0, 18000, 0]] } });
  assert.ok(Math.abs(groundOf(under.hills)(-600, 0) - 16) < 0.1);
});

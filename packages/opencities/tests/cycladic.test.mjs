import assert from "node:assert/strict";
import test from "node:test";
import { cycladic } from "../src/engine/fronts/cycladic.ts";

/** Draws a front wall. `spots` are the corners of the level surfaces in front of it, which hold nobody up. */
const drawn = (under, gap = 5) => {
  const found = [], panels = [], nothing = () => {}, k = new Proxy({}, { get: (_, name) => (name === "quad" ? (...a) => { if (a[5]?.[1] === 1 && a[0][2] > 0) found.push(a.slice(0, 4)); } : name === "panel" ? (u0, u1, h0, h1) => panels.push([u0, u1, h0, h1]) : nothing) });
  cycladic({ k, len: 6, eaves: 7, wall: [1, 1, 1], roof: [1, 1, 1], roll: () => 0.5, front: true, street: true, beside: 0, gap, shop: false, fine: true, walk: 0, lift: 2, under });
  return { spots: found.flat(), panels };
};
const paved = (...a) => drawn(...a).spots;

test("the paving in front of a door lies on the ground, so nobody sinks into it", () => {
  const slope = (u, v) => 1.5 + 0.1 * u - 0.2 * v, spots = paved(slope);
  assert.ok(spots.length > 0);
  for (const [u, h, v] of spots) assert.ok(Math.abs(h - slope(u, v)) < 0.06, `${h}`);
});

test("a steep slope and a house beside the sidewalk have no paving", () => {
  assert.equal(paved((u, v) => 2 - 0.6 * v).length, 0);
  assert.equal(paved(() => 0, 1).length, 0);
});

test("a door stands on the ground and the windows stay above the floor", () => {
  const lowest = (ground) => Math.min(...drawn(() => ground).panels.map((p) => p[2]));
  for (const ground of [0, 1, 2, 3]) assert.ok(Math.abs(lowest(ground) - ground) < 0.1, `${ground}: ${lowest(ground)}`);
  assert.ok(drawn(() => 0).panels.filter((p) => p[2] > 0.1 && p[2] < 2).every((p) => p[3] < 2.4));
});

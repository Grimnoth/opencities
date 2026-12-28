import assert from "node:assert/strict";
import { test } from "node:test";
import { besideOf, ROOM } from "../src/engine/explore/beside.ts";

const them = { x: 10, y: 2, z: 20, turn: 0, air: false }, flat = () => 2;

test("whoever comes to someone arrives in front of them, a few steps away", () => {
  const p = besideOf(them, flat);
  assert.ok(Math.abs(p.far - ROOM) < 0.01);
  assert.ok(Math.abs(p.x - 10) < 0.01 && Math.abs(p.z - 28) < 0.01);
});
test("a wall ahead sends them to a side, and never through it", () => {
  const p = besideOf(them, (q) => { q.z = Math.min(q.z, 22); return 2; });
  assert.ok(p.z <= 22 && p.far > ROOM * 0.8, JSON.stringify(p));
});
test("in a corner they stand as far away as there is room", () => {
  const p = besideOf(them, (q) => { q.x = Math.max(9, Math.min(11, q.x)); q.z = Math.max(19, Math.min(23, q.z)); return 2; });
  assert.ok(p.far > 2.9 && p.far < 3.3, JSON.stringify(p));
});
test("nobody arrives below the bridge that the other person is on", () => {
  // The bridge goes east and west, and is 4 meters wide.
  const p = besideOf(them, (q) => (Math.abs(q.z - 20) <= 2 ? 2 : -10));
  assert.equal(p.y, 2);
  assert.ok(Math.abs(p.z - 20) <= 2, JSON.stringify(p));
});
test("in the air there is no floor to follow", () => {
  const p = besideOf({ ...them, y: 90, air: true }, flat);
  assert.equal(p.y, 90);
  assert.ok(p.far > ROOM * 0.8);
});
test("a slope is followed on foot", () => {
  const p = besideOf(them, (q) => 2 + (q.z - 20) * 0.2);
  assert.ok(Math.abs(p.y - 3.6) < 0.01, JSON.stringify(p));
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fillMadero, pierced, underRoofs } from "../scripts/art/buenos-aires-fixes.mjs";

const scene = JSON.parse(readFileSync(new URL("../../places/ar/buenos-aires/scene.json", import.meta.url), "utf8"));
const heights = ({ steps }) => { let sum = 0; return steps.map((s) => (sum += s)); };
/** Flat ground of 5 m with one corner of 13 m, on squares of 16 m. */
const hill = () => { let before = 0; return { half: 80, across: 11, low: 0, steps: Array.from({ length: 121 }, (_, k) => { const v = k === 60 ? 130 : 50, s = v - before; before = v; return s; }) }; };
const hall = (h) => ["w1", h * 2, -40, -40, 40, -40, 40, 40, -40, 40];

test("the ground goes down where it came through a low roof, and only there", () => {
  const old = { hills: hill(), buildings: [hall(6)], parts: [] };
  assert.equal(pierced(old).length, 1);
  const now = underRoofs(old), was = heights(old.hills), up = heights(now.hills);
  assert.equal(pierced(now).length, 0);
  assert.deepEqual(up.flatMap((v, k) => (v === was[k] ? [] : [k])), [60]);
  assert.ok(up[60] < was[60] && up[60] > 50);
  assert.deepEqual(underRoofs(now), now);
});
test("a roof over 7 m lies a meter under the top of its walls, like the map draws it", () => {
  const old = { hills: hill(), buildings: [hall(7.5)], parts: [] };
  assert.equal(pierced(old).length, 1);
  assert.equal(pierced(underRoofs(old)).length, 0);
});
test("a hill under a tall enough building stays", () => {
  const old = { hills: hill(), buildings: [hall(12)], parts: [] };
  assert.deepEqual(underRoofs(old), old);
});
test("no ground comes through a roof in Buenos Aires", () => assert.deepEqual(pierced(scene).map((b) => b.id), []));
test("the glass floors of Madero Office fill the space between its sides", () => {
  assert.ok(scene.parts.some((p) => p[9] === "w123416487" && p[0] === 240 && p[1] === 0 && p[6] === "#839eb5"));
  assert.deepEqual(fillMadero(scene), scene);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { isWindowless, withoutWindows } from "../src/builder/windowless.mjs";
import { checkWindowless } from "../src/check.mjs";
import { numbersOf } from "../src/engine/squares.ts";

test("piers, tanks and shafts have no windows, and homes in an old gasometer do", () => {
  for (const t of [{ building: "yes", "bridge:support": "pier" }, { building: "storage_tank" }, { building: "yes", man_made: "water_tower", tourism: "attraction" }, { building: "air_shaft" }]) assert.ok(isWindowless(t), JSON.stringify(t));
  for (const t of [{}, { building: "yes" }, { building: "office" }, { building: "apartments", man_made: "gasometer" }, { building: "yes", man_made: "water_tower", tourism: "hotel" }, { building: "bunker", amenity: "nightclub" }, { building: "yes", "bridge:support": "no" }, { building: "bridge" }]) assert.ok(!isWindowless(t), JSON.stringify(t));
});

test("a windowless building gets plain walls, and every other one keeps its number", () => {
  const ring = [0, 0, 20, 0, 20, 20, 0, 20], scene = { buildings: [["w1", 10, ...ring], ["w2", 80, ...ring], ["w3", 12, ...ring], [0, 9, ...ring]], joinedFrom: 4, gone: [1], parts: [[30, 0, 0, 0, 0, 0, "", "", 7, "w4", ...ring], [30, 0, 0, 0, 0, 1, "", "", 7, "w4", ...ring], [30, 0, 0, 0, 0, 0, "", "", 8, "w5", ...ring]] };
  const was = numbersOf(4, scene.gone), out = withoutWindows(scene, ["w2", "w4"]);
  assert.deepEqual(out.buildings.map((b) => b[0]), ["w1", "w3", 0]);
  assert.deepEqual(numbersOf(3, out.gone), [was[0], was[2], was[3]]);
  assert.deepEqual(out.parts.map((p) => [p[9], p[5]]), [["w4", 3], ["w4", 1], ["w5", 0], ["w2", 3]]);
  assert.equal(out.parts.at(-1)[0], 80);
  assert.equal(scene.parts[0][5], 0);
});

test("the list holds map ids, each one once", () => {
  assert.deepEqual(checkWindowless(["r3", "w1"]), []);
  for (const bad of [[], ["w1", "w1"], ["n1"], {}]) assert.equal(checkWindowless(bad).length, 1);
});

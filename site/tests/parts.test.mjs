import assert from "node:assert/strict";
import { test } from "node:test";
import { mapFor } from "../../packages/opencities/src/engine/area-window.ts";
import { drawerOf } from "../../packages/opencities/src/engine/beside.ts";
import { factsText, spotsOf, wholeSquare, withOther } from "../scripts/parts.mjs";

test("each map of a city on two maps knows the buildings of the other, and where they stand", () => {
  const scene = { buildings: [["w1", 10, 0, 0, 40, 0, 40, 40, 0, 40], ["w2", 10, 0, 0, 4, 0, 4, 4]], parts: [[9, 0, 0, 0, 0, 0, "", "", 1, "w3", -22264, 0, -22264, 0, -22264, 0]] };
  const facts = { w1: { name: "Mill" }, w3: { name: "Beach House" } }, spots = spotsOf(scene, [0, 0], facts);
  assert.deepEqual(spots, { w1: [0.00009, 0.00009], w3: [0, -0.1] });
  const city = withOther({ w1: { name: "Our Mill" } }, { ...facts, w9: { name: "Drawn nowhere" } }, spots);
  // A building on both maps keeps its own facts, and nothing leads to one that isn't drawn.
  assert.deepEqual(city, { w1: { name: "Our Mill" }, w3: { name: "Beach House", at: [0, -0.1] } });
  assert.deepEqual(JSON.parse(factsText(city)), city);
});

test("a building that a 3D model stands in for has a spot too", () => {
  const models = [{ id: "w5", corners: [-22264, 0, 11132, 200, 300, 0, 0, 0, 200] }, { id: "w6", corners: [0, 0, 0] }];
  // The middle of the model, 2,216.4 m west and 1,123.2 m north of the center. One without facts has no page to lead to.
  assert.deepEqual(spotsOf({ buildings: [], models }, [0, 0], { w5: { name: "Beach Hotel" } }), { w5: [0.01009, -0.01991] });
});

test("people on either map of a city are on the one that draws the ground under them", () => {
  // The city's border reaches past its first map, over all of the second one.
  const first = { id: "city", center: [37.8, -122.425], reach: 6000, border: [[[37.7, -122.6], [37.9, -122.6], [37.9, -122.35], [37.7, -122.35]]] };
  const rest = { id: "rest", center: [37.7722, -122.509], reach: 1950, link: true, part: "city" }, areas = [first, { ...rest, preferred: wholeSquare(rest) }];
  // West to east along a street, and back.
  for (const way of [1, -1]) {
    let now = null, apart = 0;
    for (let i = 0; i <= 400; i++) {
      const at = [37.7655, -122.5 + (way > 0 ? i : 400 - i) * 0.0001];
      now = areas.find((a) => a.id === mapFor(areas, now, at));
      if (now !== areas[drawerOf(areas, at)]) apart++;
    }
    // Each step is 9 m, and the map changes a meter past the line on the way out.
    assert.ok(apart <= 1, `${apart} steps apart`);
  }
});

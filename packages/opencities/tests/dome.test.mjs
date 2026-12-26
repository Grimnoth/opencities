import assert from "node:assert/strict";
import { test } from "node:test";
import { isDome } from "../src/builder/scene.mjs";

test("a stadium named after its dome has a roof", () => {
  for (const name of ["Caesars Superdome", "Alamodome", "Tokyo Dome"]) assert.equal(isDome({ name }), true);
  assert.equal(isDome({ name: "東京ドーム", "name:en": "Tokyo Dome" }), true);
  for (const name of ["Soldier Field", "Domenico Stadium", undefined]) assert.equal(isDome({ name }), false);
});

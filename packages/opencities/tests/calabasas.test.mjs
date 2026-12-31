import assert from "node:assert/strict";
import { test } from "node:test";
import { trueFloorsIn, underTreesIn } from "../src/builder/records.mjs";

const CALABASAS = [34.12, -118.68];

test("a shed under branches keeps its one floor when the scan is read", () => {
  const floors = trueFloorsIn(CALABASAS), kept = underTreesIn(CALABASAS);
  for (const id of ["w412370127", "w412371888", "w414598574", "w414598839", "w430139784", "w430571726", "w430794187", "w431003809", "w461780830", "w461852263"]) {
    assert.equal(floors[id], 1);
    assert.ok(kept.has(id), id);
  }
});

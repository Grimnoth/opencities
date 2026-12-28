import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { BELFAST, DOCKS } from "../src/builder/belfast.mjs";

const place = JSON.parse(readFileSync(new URL("../../../places/gb/belfast/place.json", import.meta.url), "utf8"));

test("the ground is cut open over the same dry docks that the builder fills in", () => {
  assert.deepEqual(place.pits.map((p) => [p.name, p.edge]), DOCKS.map((d) => [d.name, d.ring]));
  for (const [i, { floor, quay, ring }] of DOCKS.entries()) {
    assert.ok(floor < quay - 3, "a dry dock is deep");
    assert.ok(place.pits[i].floor.flat().every((q) => q[2] === floor));
    assert.ok(ring.every(([lat, lon]) => lat > BELFAST[0] && lat < BELFAST[2] && lon > BELFAST[1] && lon < BELFAST[3]));
  }
});

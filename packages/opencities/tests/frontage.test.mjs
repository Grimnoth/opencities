import test from "node:test";
import assert from "node:assert/strict";
import { signedBay, takesShops } from "../src/engine/explore/frontage.ts";

test("a sign spanning two bays reserves both, leaving the next bay clear", () => {
  const wall = { x: 10, z: -5, dx: 1, dz: 0 };
  const plate = { x: 15, z: -5, wide: 1.5 };
  assert.equal(signedBay(wall, 0, 5, [plate]), true);
  assert.equal(signedBay(wall, 5, 10, [plate]), true);
  assert.equal(signedBay(wall, 10, 15, [plate]), false);
  assert.equal(signedBay(wall, 0, 5, [{ ...plate, z: 2 }]), false);
});

test("only a change in occupied bays invalidates the frontage batch", async () => {
  const { frontageBays } = await import("../src/engine/explore/frontage.ts");
  const bays = frontageBays();
  const wall = { x: 0, z: 0, dx: 1, dz: 0 };
  const plate = { x: 3, z: 0, wide: 1 };
  bays.reset([plate]);
  assert.equal(bays.occupied(wall, 0, 6), true);
  assert.equal(bays.occupied(wall, 6, 12), false);
  assert.equal(bays.changed([{ ...plate }, { ...plate, x: 100 }]), false);
  assert.equal(bays.changed([]), true);
  assert.equal(bays.changed([plate, { ...plate, x: 8 }]), true);
  bays.reset([]);
  assert.equal(bays.changed([plate]), false);
});

test("only a building with a shop gets drawn shopfronts, never a landmark or a home", () => {
  const landmarks = new Set(["w40086417", "w1"]);
  assert.equal(takesShops("w40086417", "museum", landmarks), false);
  assert.equal(takesShops("w1", "retail", landmarks), false);
  assert.equal(takesShops("w2", "terrace", landmarks), false);
  assert.equal(takesShops("w3", "retail", landmarks), true);
  assert.equal(takesShops("w4", "apartments;retail", landmarks), true);
  assert.equal(takesShops("w5", undefined, landmarks), false);
});

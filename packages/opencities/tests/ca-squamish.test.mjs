import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { groundFrom } from "../src/builder/bridges.mjs";
import { drawsFalls, groundStep } from "../src/builder/records.mjs";

test("Squamish draws its waterfalls, and Vancouver has none", () => {
  assert.ok(drawsFalls([49.715, -123.145]));
  assert.equal(drawsFalls([49.28, -123.12]), false);
});

test("Squamish's ground is light enough not to freeze the page, and finer at its bridges", () => {
  const { hills } = JSON.parse(readFileSync(new URL("../../../places/ca/squamish/scene.json", import.meta.url), "utf8")), squares = hills.fine.squares.length;
  // Three corners of 4 bytes for each of a square's two triangles. A square that is cut finer has 64 times as many. Lists over about 10 MB froze the page.
  assert.ok(((hills.across - 1) ** 2 + squares * 63) * 24 < 10_300_000);
  assert.ok(squares > 100);
  assert.equal(groundStep([49.715, -123.145]), 20);
});

test("no track in Squamish lies under the ground", () => {
  const read = (name) => JSON.parse(readFileSync(new URL(`../../../places/ca/squamish/${name}.json`, import.meta.url), "utf8")), up = groundFrom(read("scene").hills, true), under = [];
  // Each track is its kind, then its first point, then the steps from one point to the next, in decimeters.
  for (const [, ...steps] of read("rails").tracks) {
    let last = null, at = [0, 0, 0];
    for (let i = 0; i < steps.length; i += 3) {
      at = at.map((v, k) => v + steps[i + k]);
      const far = last ? Math.max(1, Math.ceil(Math.hypot(at[0] - last[0], at[1] - last[1]) / 80)) : 1;
      for (let s = 1; s <= far; s++) {
        const [x, y, z] = at.map((v, k) => (last ? last[k] + ((v - last[k]) * s) / far : v) / 10);
        if (z < up([2 * x, 2 * y]) - 0.3) under.push([x, y]);
      }
      last = at;
    }
  }
  assert.deepEqual(under, []);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { blueLakes } from "../src/builder/ground.mjs";
import { corrected } from "../src/builder/leafy.mjs";
import { inOrder, withoutRoofs } from "../src/builder/lidarbc.mjs";

test("older surveys are left out, and the newest is written last", () => {
  const tile = (maptile, year, zone = 10) => ({ maptile, year, projection: `utm${zone}` }), all = [tile("b", 2025), tile("old", 2016), tile("next", 2025, 11), tile("a", 2025), tile("c", 2024)];
  assert.deepEqual(inOrder(all, { zone: 10, since: 2024 }).map((t) => t.maptile), ["c", "a", "b"]);
  assert.deepEqual(inOrder(all, { zone: 10 }).map((t) => t.maptile), ["old", "c", "a", "b"]);
});

test("a tower that isn't built yet is left out, and a glass one gets its known height", () => {
  const glass = { id: 1, tags: { "building:part": "yes", "building:levels": "26", height: "84" } }, rising = { id: 2, tags: { "building:part": "yes", height: "149.2" } }, other = { id: 3, tags: { "building:part": "yes", height: "30" } };
  corrected([glass, rising, other], { known: new Map([[1, 101]]), unfinished: [2] });
  assert.deepEqual(glass.tags, { "building:part": "yes", height: "101" });
  assert.deepEqual(rising.tags, { "building:part": "no" });
  assert.equal(other.tags.height, "30");
});

test("a roof that the scan calls bare ground is taken out of the ground, and new earth stays", () => {
  const n = 60, old = new Int16Array(n * n).fill(100), own = old.slice();
  // An arena with a flat roof 11 m up, and a heap of earth 6 m high with sides that slope.
  for (let y = 5; y < 25; y++) for (let x = 5; x < 25; x++) own[y * n + x] = 210;
  for (let y = 30; y < 58; y++) for (let x = 30; x < 58; x++) own[y * n + x] = 100 + Math.min(60, 6 * Math.min(x - 29, 58 - x, y - 29, 58 - y));
  const bare = withoutRoofs(own, old, n);
  assert.equal(bare[15 * n + 15], -32768);
  assert.equal(bare[44 * n + 44], own[44 * n + 44]);
  assert.equal(bare[2 * n + 2], 100);
});

test("a large level lake beyond the edge gets the map's water color, up to its dark shore, and a small one doesn't", () => {
  const across = 41, half = 4000, up = Array.from({ length: across * across }, (_, k) => { const x = k % across, y = Math.floor(k / across); return (x < 15 ? 0 : (x - 14) * 40) + (x > 28 && x < 34 && y > 28 && y < 34 ? 5000 - (x - 14) * 40 : 0); });
  const steps = up.map((v, k) => v - (k ? up[k - 1] : 0)), rgb = new Uint8Array(across * across * 3).fill(150);
  for (let k = 0; k < up.length; k++) if (k % across < 16) rgb.set([10, 20, 30], k * 3);
  const at = (x, y) => [...blueLakes(rgb, across, { half, across, steps }).slice((y * across + x) * 3, (y * across + x) * 3 + 3)];
  assert.deepEqual(at(5, 20), [61, 98, 120]);
  assert.deepEqual(at(15, 20), [61, 98, 120]);
  assert.deepEqual(at(16, 20), [150, 150, 150]);
  assert.deepEqual(at(31, 31), [150, 150, 150]);
});

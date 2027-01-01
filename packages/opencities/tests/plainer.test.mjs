import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { makePlainer, straighten } from "../src/builder/plainer.mjs";

// A house of 20 by 10 m with a bay of half a meter in one wall, in half meters.
const house = (id, x) => [id, 20, x, 0, x + 40, 0, x + 40, 20, x + 25, 20, x + 25, 21, x + 15, 21, x + 15, 20, x, 20];

test("a bay goes, and named buildings, those near the center and the order stay", () => {
  const all = [house("w1", 100), house("w2", 9000), house("w3", 9100)], now = straighten(all, { stray: 0.5, near: 1500, keep: new Set(["w3"]) });
  assert.deepEqual(now.map((b) => b[0]), ["w1", "w2", "w3"]);
  assert.equal(now[0], all[0]);
  assert.equal(now[2], all[2]);
  assert.equal(now[1].length, 10, "four corners");
  assert.equal(now[1][1], 20, "the same height");
});

test("only a block of joined houses becomes a rectangle", () => {
  // Its cut corner is 2 m wide, more than the outline may stray.
  const cut = (id) => [id, 12, 9000, 0, 9040, 0, 9040, 16, 9036, 20, 9000, 20], now = straighten([cut("w1"), cut(0)], { stray: 0.5, box: 0.8, near: 1500 });
  assert.deepEqual(now[0], cut("w1"));
  assert.equal(now[1].length, 10);
});

test("a place gets only as plain as it must, and one that fits doesn't change", async () => {
  const folder = mkdtempSync(join(tmpdir(), "plainer-")), scene = { buildings: [house("w1", 9000), house("w2", 9100), house("w3", 9200)] }, tried = [];
  writeFileSync(join(folder, "place.json"), "{}"); writeFileSync(join(folder, "facts.json"), JSON.stringify({ w2: { name: "Hall" } })); writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
  mkdirSync(join(folder, "buildings")); writeFileSync(join(folder, "buildings", "w3.json"), JSON.stringify({ id: "w3" }));
  const size = (_, s) => { const n = s.buildings.reduce((sum, b) => sum + b.length, 0); tried.push(n); return n; }, full = scene.buildings.reduce((sum, b) => sum + b.length, 0);
  assert.equal(await makePlainer(folder, () => {}, { most: full, size }), null);
  assert.deepEqual(JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")), scene);
  assert.deepEqual(await makePlainer(folder, () => {}, { most: full - 1, size }), { changed: 1, stray: 0.5, was: full, now: full - 8 });
  const now = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")).buildings;
  assert.deepEqual(now.slice(1), scene.buildings.slice(1), "the hall and the contributed building");
  assert.equal(tried.length, 3);
  rmSync(folder, { recursive: true });
});

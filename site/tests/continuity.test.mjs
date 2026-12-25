import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { joinTrees, pairsOf } from "../scripts/continuity.mjs";

const map = (id, east = 0, north = 0, reach = 1000) => ({ id, center: [north / 111320, east / 111320], reach });
test("only overlaps, once, in the same order even with a connector and an isolated place", () => {
  const maps = [map("west"), map("link", 1650), map("east", 3200), map("far", 0, 2100)];
  const pairs = (list, id) => pairsOf(list, id).map((p) => p.map((m) => m.id));
  assert.deepEqual(pairs(maps), [["east", "link"], ["link", "west"]]);
  assert.deepEqual(pairs(maps.toReversed()), pairs(maps));
  assert.deepEqual(pairs(maps, "west"), [["link", "west"]]);
});

test("match a tree within the half-meter survey grid, never a cluster or a different canopy", () => {
  const forest = (m, points) => ({ ...m, trees: Buffer.from(new Int16Array(points.flat()).buffer) });
  const a = forest(map("a"), [[0, 0, 90], [0, 40, 80], [0, 60, 120]]);
  const b = forest(map("b", 500), [[-999, 0, 96], [-1000, 40, 82], [-1001, 40, 84], [-1000, 60, 200]]);
  assert.equal(joinTrees(a, b), 1);
  assert.deepEqual([4, 10, 16].map((i) => a.trees.readInt16LE(i)), [93, 80, 120]);
  assert.equal(b.trees.readInt16LE(4), 93);
  assert.equal(joinTrees(map("c"), a), 0);
});

test("a new place automatically gets the same neighbor report as CI", () => {
  const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url)));
  assert.equal(pkg.scripts.postnew, "npm run neighbors");
  const run = (id) => execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/check-neighbors.mjs", import.meta.url)), id], { encoding: "utf8" });
  const report = run("places/us/camden");
  assert.match(report, /us\/camden \+ us\/philadelphia/);
  assert.match(report, /[1-9]\d* roads, [1-9]\d* decks, [1-9]\d* ground samples, [1-9]\d* shoreline outlines/);
  assert.match(report, /2 trips/);
  assert.doesNotMatch(report, /oakland/);
});

test("two conflicting landmarks cannot silently switch halfway through a building", async () => {
  const { checkBuildings } = await import("../scripts/continuity.mjs");
  const a = { buildings: [{ id: "w1", sections: [{ top: 32 }] }, { id: "w2" }] };
  assert.deepEqual(checkBuildings(a, structuredClone(a)), []);
  const b = { buildings: [{ id: "w1", sections: [{ top: 47 }] }] };
  assert.match(checkBuildings(a, b).join(" "), /w1/);
});

test("a tree projected outside the other grid cannot alias one 32,768 meters away", () => {
  const a = map("a", 0, 0, 12000), b = map("b", 0, 17000, 12000);
  a.trees = Buffer.from(new Int16Array([1, -20000, 90]).buffer);
  b.trees = Buffer.from(new Int16Array([0, 11536, 98]).buffer);
  assert.equal(joinTrees(a, b), 0);
  assert.equal(a.trees.readInt16LE(4), 90);
});

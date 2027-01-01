import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { speciesAdvice } from "../src/check.mjs";
import { checkRegions, checkWoods, pick, plantWoods, regionOf, REGIONS, unnamedIn, woodsOf } from "../src/builder/woods.mjs";
import { CONE, PALM, shapeIn, USUAL, withShape } from "../src/engine/tree-shapes.mjs";

const seen = { source: "https://example.org/trees", checked: "2026-12-31" };
const square = [[10, 100], [10, 101], [9, 101], [9, 100]];
const palms = { id: "test-palms", name: "a test coast", country: "Testland", kind: "city", about: "All estimated.", area: square, woods: [{ mix: { "Cocos nucifera": 1 }, ...seen }] };
const treesOf = (shapes) => { const b = Buffer.alloc(shapes.length * 6); shapes.forEach((s, i) => { b.writeInt16LE(i * 20, i * 6); b.writeInt16LE(i * 10, i * 6 + 2); b.writeInt16LE(withShape(80, s), i * 6 + 4); }); return b; };

test("a place gets the first region of its country and kind that holds its center, and its own woods come first", () => {
  const park = { ...palms, id: "test-park", kind: "park", woods: [{ mix: { "Pinus kesiya": 1 }, ...seen }] }, list = [park, palms];
  assert.equal(regionOf({ country: "Testland", kind: "city", center: [9.5, 100.5] }, list).id, "test-palms");
  assert.equal(regionOf({ country: "Testland", kind: "park", center: [9.5, 100.5] }, list).id, "test-park");
  assert.equal(regionOf({ country: "Testland", kind: "city", center: [8, 100.5] }, list), null);
  assert.equal(regionOf({ country: "Elsewhere", kind: "city", center: [9.5, 100.5] }, list), null);
  const own = [{ mix: { "Tectona grandis": 1 }, ...seen }];
  assert.equal(woodsOf({ country: "Testland", kind: "city", center: [9.5, 100.5], woods: own }, list), own);
  assert.equal(woodsOf({ country: "Testland", kind: "city", center: [9.5, 100.5] }, list), palms.woods);
});

test("the shared list passes its own check, and Thailand's coast, plain, plateau and hills get different trees", () => {
  assert.deepEqual(checkRegions(), []);
  const thai = (kind, center) => regionOf({ country: "Thailand", kind, center })?.id;
  assert.equal(thai("city", [18.584, 99.009]), "th-north");
  assert.equal(thai("city", [14.594, 100.45]), "th-central");
  assert.equal(thai("city", [16.4335, 102.8345]), "th-northeast");
  assert.equal(thai("city", [12.93, 100.885]), "th-east-coast");
  assert.equal(thai("city", [7.838, 98.345]), "th-south");
  assert.equal(thai("city", [13.1053, 99.9475]), "th-west-gulf");
  assert.equal(thai("park", [18.517, 98.535]), "th-north-park");
  const mixes = REGIONS.filter((r) => r.country === "Thailand").map((r) => JSON.stringify(r.woods.map((w) => w.mix)));
  assert.equal(new Set(mixes).size, mixes.length);
});

test("a region needs an area, its woods, a source for them and a word on what is estimated", () => {
  assert.deepEqual(checkRegions([palms]), []);
  assert.equal(checkRegions([palms, palms]).length, 1);
  assert.equal(checkRegions([{ ...palms, about: "" }]).length, 1);
  assert.equal(checkRegions([{ ...palms, area: [[1, 2]] }]).length, 1);
  assert.equal(checkRegions([{ ...palms, woods: [{ mix: { "Nosuchia plantus": 1 }, ...seen }] }]).length, 1);
  assert.equal(checkRegions([{ ...palms, woods: [{ ...palms.woods[0], bare: true }] }]).length, 1);
  // Each page can name some of the plants.
  assert.deepEqual(checkWoods([{ mix: { "Cocos nucifera": 1 }, source: [seen.source, "https://example.org/more"], checked: seen.checked }]), []);
  assert.equal(checkWoods([{ mix: { "Cocos nucifera": 1 }, source: [seen.source, "example.org"], checked: seen.checked }]).length, 1);
  assert.equal(checkWoods([{ mix: { "Cocos nucifera": 1 }, source: [], checked: seen.checked }]).length, 1);
});

test("the region's trees go only to trees without a species, and a place without woods or a region is left alone", async () => {
  const folder = mkdtempSync(join(tmpdir(), "regional-")), put = (n, v) => writeFileSync(join(folder, n), typeof v === "string" || Buffer.isBuffer(v) ? v : JSON.stringify(v));
  try {
    // Thailand's south has coconuts, and a pine from a city's own list keeps its shape.
    put("place.json", { id: "th/test", country: "Thailand", kind: "city", center: [7.838, 98.345] });
    // A coastal tree can stand below sea level even without an elevation rule.
    put("scene.json", { hills: { half: 5000, across: 2, low: -2, steps: [0, 0, 0, 0] } });
    put("trees.bin", treesOf([USUAL, CONE, ...Array(200).fill(USUAL)]));
    const counts = await plantWoods(folder);
    const after = readFileSync(join(folder, "trees.bin")), shapes = Array.from({ length: after.length / 6 }, (_, i) => shapeIn(after.readInt16LE(i * 6 + 4)));
    assert.equal(shapes[1], CONE);
    assert.ok(!shapes.includes(USUAL));
    assert.ok(shapes.includes(PALM) && counts["Cocos nucifera"] > 0);
    put("place.json", { id: "xx/test", country: "Nowhere", kind: "city", center: [0, 0] });
    put("trees.bin", treesOf([USUAL, USUAL]));
    assert.equal(await plantWoods(folder, () => {}, { needed: false }), null);
    assert.deepEqual(unnamedIn(readFileSync(join(folder, "trees.bin"))), { none: 2, all: 2 });
    await assert.rejects(plantWoods(folder), /regional-trees\.json/);
  } finally { rmSync(folder, { recursive: true, force: true }); }
});

test("the check says so when nearly all of a place's trees have no species, and only then", () => {
  const thai = { country: "Thailand", kind: "city", center: [18.584, 99.009] };
  assert.match(speciesAdvice(thai, treesOf(Array(1000).fill(USUAL)), "places/th/lamphun"), /1,000 of its 1,000 trees .*npm run woods -- places\/th\/lamphun/);
  assert.match(speciesAdvice({ country: "Nowhere", kind: "city", center: [0, 0] }, treesOf(Array(1000).fill(USUAL)), "places/xx/y"), /regional-trees\.json/);
  assert.equal(speciesAdvice(thai, treesOf([...Array(900).fill(USUAL), ...Array(100).fill(CONE)]), "places/th/lamphun"), null);
  assert.equal(speciesAdvice(thai, treesOf(Array(100).fill(USUAL)), "places/th/lamphun"), null);
});

test("each plant gets the share that its mix gives it, the common ones and the rare", () => {
  const mix = { a: 0.4, b: 0.3, c: 0.2, d: 0.08, e: 0.02 }, counts = { a: 0, b: 0, c: 0, d: 0, e: 0 };
  for (let x = -10000; x < 10000; x += 67) for (let y = -10000; y < 10000; y += 71) counts[pick(mix, x, y)]++;
  const all = Object.values(counts).reduce((s, n) => s + n, 0);
  for (const [name, share] of Object.entries(mix)) assert.ok(Math.abs(counts[name] / all - share) < 0.15 * share + 0.005, `${name}: ${(counts[name] / all).toFixed(3)} instead of ${share}`);
});

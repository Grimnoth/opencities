import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

// Made-up answers go in a folder of their own, so no later build reads them.
const cache = mkdtempSync(join(tmpdir(), "lyon-")), before = process.env.OPENCITIES_CACHE;
process.env.OPENCITIES_CACHE = cache;
const { default: lyon, others, standing, twice, whole } = await import("../src/builder/cities/fr-lyon.mjs");
const { LIDAR } = await import("../src/builder/france.mjs"), { shapeOf } = await import("../src/builder/plants.mjs"), { groundCredit, needsCalm, wholeGround } = await import("../src/builder/records.mjs");
if (before === undefined) delete process.env.OPENCITIES_CACHE; else process.env.OPENCITIES_CACHE = before;
after(() => rmSync(cache, { recursive: true, force: true }));

const tree = (codegenre, essence, m, at = [4.835, 45.7578]) => ({ geometry: at && { type: "Point", coordinates: at }, properties: { codegenre, essence, hauteurtotale_m: m } });

test("Lyon stands on the laser scan's ground, with level rivers", () => {
  assert.equal(groundCredit([45.7578, 4.832]), LIDAR);
  assert.ok(wholeGround([45.7578, 4.832]));
  assert.ok(needsCalm([45.7578, 4.832]));
});

test("empty spots and stumps in Lyon's list are no trees", () => {
  const found = standing([tree(2, "Platanus x hispanica", 18), tree(0, "Emplacement libre", 0), tree(1, "Souche", 0), tree(2, "Tilia cordata", 0), tree(2, "Acer", 180), tree(2, "Celtis", 2), tree(2, "Celtis", 9, null)]);
  assert.deepEqual(found.map((t) => t.tall), [18, 6, 6, 3]);
  assert.equal(found[0].shape, shapeOf("Platanus"));
  assert.deepEqual([found[0].lat, found[0].lon], [45.7578, 4.835]);
});

test("a tree in the scan that the city lists already is drawn once", () => {
  const box = [45.75, 4.82, 45.77, 4.85], east = (m) => 4.835 + m / (111320 * Math.cos((45.76 * Math.PI) / 180)), at = (m, tall = 10) => ({ lat: 45.76, lon: east(m), tall });
  const plane = [{ ...at(0), shape: shapeOf("Platanus") }], lime = [{ ...at(0), shape: shapeOf("Tilia") }];
  // A plane tree's crown is wide, so the scan's top can be far from the trunk.
  assert.equal(others([at(9), at(14)], plane, box, 10).length, 1);
  assert.equal(others([at(3), at(9), at(14)], lime, box, 10).length, 2);
  // With little room, the middle of the map comes first, and then the tallest.
  assert.deepEqual(others([{ lat: 45.7501, lon: 4.8201, tall: 30 }, at(20, 5), at(40, 12)], [], box, 2).map((t) => t.tall), [12, 5]);
  assert.equal(others([at(20)], [], box, -5).length, 0);
});

test("Lyon's trees reach the corners of the map", () => {
  const bytes = readFileSync(new URL("../../../places/fr/lyon/trees.bin", import.meta.url)), { reach } = JSON.parse(readFileSync(new URL("../../../places/fr/lyon/scene.json", import.meta.url), "utf8")), corners = [0, 0, 0, 0];
  // The builder cuts what is over the limit from the edge inwards, so a full list has lost some.
  assert.ok(bytes.length / 6 < lyon.mostTrees, `${bytes.length / 6} trees`);
  // Positions are in half meters. A corner is what lies farther from the middle than any side does.
  for (let i = 0; i < bytes.length; i += 6) { const x = bytes.readInt16LE(i) / 2, y = bytes.readInt16LE(i + 2) / 2; if (Math.hypot(x, y) > reach * 1.05) corners[(x > 0) + 2 * (y > 0)]++; }
  for (const n of corners) assert.ok(n > 500, `${corners} trees in the corners`);
});

test("a building that is on the map twice is drawn once", () => {
  // Squares and other boxes, in meters east and north of one spot.
  const ring = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]].map(([e, n]) => ({ lat: 45.76 + n / 111320, lon: 4.85 + e / (111320 * Math.cos((45.76 * Math.PI) / 180)) }));
  const way = (id, at, tags = {}, eaves) => ({ type: "way", id, geometry: ring(...at), tags: { building: "yes", ...tags }, ...(eaves && { official: { eaves } }) }), group = (id, tags, ...lines) => ({ type: "relation", id, members: lines.map(([role, ...at]) => ({ type: "way", role, geometry: ring(...at) })), tags: { building: "yes", ...tags } });
  const gone = (...list) => twice(list).map((b) => b.id);
  // The same outline: a Wikidata entry counts most, then a name.
  assert.deepEqual(gone(way(1, [0, 0, 40, 40], { name: "Tour Part-Dieu", wikidata: "Q5270" }), way(2, [0, 0, 40, 41], { name: "La Tour Part-Dieu" }), way(3, [100, 0, 40, 40])), [2]);
  assert.deepEqual(gone(way(1, [0, 0, 40, 40]), way(2, [0, 0, 40, 40], { name: "Patinoire" })), [1]);
  // The one that leaves the courtyard open stays, and so do the pieces of an outline.
  assert.deepEqual(gone(way(1, [0, 0, 40, 40]), group(2, { type: "multipolygon" }, ["outer", 0, 0, 40, 40], ["inner", 14, 14, 12, 12])), [1]);
  assert.deepEqual(gone(way(1, [0, 0, 80, 40]), way(2, [0, 0, 40, 40]), way(3, [40, 0, 40, 40])), [1]);
  // A relation that only groups buildings goes, even with a name.
  assert.deepEqual(gone(way(1, [0, 0, 40, 40]), group(2, { type: "site", name: "Cité" }, ["outer", 0, 0, 40, 40])), [2]);
  // A tower on a low hall is a building of its own. Without a name and with the hall's height, it is a piece of the hall.
  assert.deepEqual(gone(way(1, [0, 0, 80, 80], {}, 10), way(2, [10, 10, 20, 20], {}, 45)), []);
  assert.deepEqual(gone(way(1, [0, 0, 80, 80], {}, 10), way(2, [10, 10, 20, 20], {}, 10)), [2]);
  assert.deepEqual(gone(way(1, [0, 0, 80, 80], {}, 10), way(2, [10, 10, 20, 20], { name: "Gare" }, 10)), []);
  // Neighbors share a wall, and a bare roof covers nothing.
  assert.deepEqual(gone(way(1, [0, 0, 40, 40]), way(2, [40, 0, 40, 40]), way(3, [0, 0, 40, 40], { building: "roof" })), []);
  // The builder leaves out what is marked so.
  const towers = [way(1, [0, 0, 40, 40]), way(2, [0, 0, 40, 40], { name: "Tour" })];
  lyon.houseRoofs(towers);
  assert.deepEqual(towers.map((b) => b.tags.building), ["no", "yes"]);
});

test("Lyon's trees can be read without a box, as the command for tree shapes does", async (t) => {
  let answer; const asked = [];
  t.mock.method(globalThis, "fetch", async (url) => { asked.push(String(url)); return new Response(JSON.stringify(answer)); });
  answer = { numberMatched: 1, features: [tree(2, "Platanus", 18)] };
  const read = await lyon.trees.read();
  assert.deepEqual(read.map((q) => q.tall), [18]);
  assert.match(decodeURIComponent(asked[0]), /BBOX=45\.69,4\.75,45\.82,4\.93,/);
  // One request: the laser scan isn't read for shapes.
  assert.equal(asked.length, 1);
});

test("a list of trees that was cut off is not kept", () => {
  const said = (numberMatched) => Buffer.from(JSON.stringify({ numberMatched, features: [tree(2, "Platanus", 18)] }));
  assert.ok(whole(said(1)));
  assert.equal(whole(said(2)), false);
  assert.throws(() => whole(said(1).subarray(0, 40)));
});

test("a list of trees that was cut off is asked for again", async (t) => {
  rmSync(cache, { recursive: true, force: true });
  let asked = 0;
  t.mock.method(globalThis, "setTimeout", (go) => { go(); });
  t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ numberMatched: 2, features: [tree(2, "Platanus", 18), tree(2, "Celtis", 9)].slice(0, ++asked) })));
  assert.equal((await lyon.trees.read()).length, 2);
  assert.equal(asked, 2);
});

test("hollow tiles are red, and barges are no plaster houses", () => {
  const houses = [{ id: 7, tags: { building: "yes" }, official: { roof: "canal", likely: "canal" } }, { id: 8, tags: { building: "yes" }, official: { roof: "slate" } }, { id: 9, tags: { building: "houseboat" } }, { id: 10, tags: { building: "boat", "building:colour": "red" } }];
  lyon.houseRoofs(houses);
  assert.deepEqual(houses[0].official, { roof: "terracotta", likely: "terracotta" });
  assert.deepEqual(houses[1].official, { roof: "slate" });
  assert.equal(houses[1].tags["building:colour"], undefined);
  assert.match(houses[2].tags["building:colour"], /^#/);
  assert.equal(houses[2].tags["roof:shape"], "flat");
  assert.equal(houses[3].tags["building:colour"], "red");
});

test("ruins that the ground already has are no blocks", () => {
  const ruins = [{ id: 1, tags: { building: "tier", layer: "-1" } }, { id: 2, tags: { building: "temple", ruins: "yes", layer: "-1" } }, { id: 3, tags: { building: "yes", surface: "grass" } }, { id: 4, tags: { building: "yes", ruins: "yes" } }, { id: 5, tags: { building: "temple" } }];
  lyon.houseRoofs(ruins);
  assert.deepEqual(ruins.map((b) => b.tags.building), ["no", "no", "no", "yes", "temple"]);
});

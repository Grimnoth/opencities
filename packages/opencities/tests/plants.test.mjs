import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { checkPlants, entryIn, from, plantOf, PLANTS, shapeFrom, shapeOf, STAND_INS } from "../src/builder/plants.mjs";
import { COLUMN, CONE, OVAL, PALM, RED, ROUND, SHAPES, SPREADING, USUAL } from "../src/engine/tree-shapes.mjs";

const maple = { id: "acer", name: "Maple", scientific: "Acer" };
const saysOf = (...plants) => checkPlants(plants.map((p) => [`${p.id}.json`, p])).join("\n");

test("the names that Washington, New York, Paris and Sydney use give the shapes we expect", () => {
  const names = JSON.parse(readFileSync(new URL("./fixtures/tree-names.json", import.meta.url), "utf8"));
  for (const [shape, list] of Object.entries(names)) for (const name of list) assert.equal(SHAPES[shapeOf(name)], shape, name);
});

test("a plant without an entry looks like the one most similar to it, and a misspelled genus still counts", () => {
  for (const [name, like] of [["Koelreuteria paniculata", "gleditsia"], ["Acacia longifolia", "acacia-melanoxylon"], ["Acacia dealbata", "acacia-baileyana"], ["Prunus laurocerasus", "laurus"], ["Patanus acerifolia", "platanus-x-hispanica"], ["Gingko biloba", "ginkgo"], ["Casurina stricta", "agonis"]]) assert.equal(plantOf(name)?.id, like, name);
  assert.equal(plantOf("Notaplant imaginaria"), null);
  for (const [like, names] of Object.entries(STAND_INS)) { assert.ok(PLANTS.has(like), like); for (const n of names) assert.equal(plantOf(n)?.id, like, n); }
});

test("the catalog passes its own check", () => assert.deepEqual(checkPlants(), []));

test("the most exact entry wins, and a plant takes what it lacks from its parent", () => {
  assert.equal(plantOf("Prunus 'Okame'").id, "prunus-okame");
  assert.equal(plantOf("Prunus Okame").id, "prunus-okame");
  assert.equal(plantOf("Prunus serrulata 'Kwanzan'").id, "prunus-kanzan");
  assert.equal(plantOf("Prunus sargentii").id, "prunus");
  assert.equal(plantOf("Phoenix canariensis").shape, "palm");
  assert.equal(shapeOf("Fagus sylvatica 'Purpurea Pendula'"), RED);
  assert.equal(shapeOf("Fagus sylvatica"), OVAL);
});

test("a name that starts with the common one is found, and rows without a tree have no shape", () => {
  assert.equal(shapeOf("Longleaf pine Pinus palustris"), CONE);
  for (const name of [undefined, null, "", "Unknown - Unknown", "Non spécifié", "No Tree"]) assert.equal(shapeOf(name), USUAL, `${name}`);
  assert.equal(shapeOf("Notaplant imaginaria"), ROUND);
});

test("OpenStreetMap's species come first, then the kind of leaves", () => {
  assert.equal(shapeFrom({ species: "Populus nigra", "taxon:cultivar": "Italica" }), COLUMN);
  assert.equal(shapeFrom({ leaf_type: "broadleaved", species: "Platanus x hispanica" }), SPREADING);
  assert.equal(shapeFrom({ leaf_type: "needleleaved" }), CONE);
  assert.equal(shapeFrom({ leaf_type: "palm" }), PALM);
  assert.equal(shapeFrom({ leaf_type: "broadleaved" }), ROUND);
  assert.equal(shapeFrom({ natural: "tree" }), USUAL);
});

test("Valdivia's trees are found, and a cabbage tree looks like a palm", () => {
  for (const [name, shape] of [["Nothofagus dombeyi", OVAL], ["Nothofagus obliqua", OVAL], ["Drimys winteri", OVAL], ["Fitzroya cupressoides", CONE], ["Cordyline australis", PALM], ["Luma apiculata", ROUND], ["Embothrium coccineum", ROUND]]) {
    assert.ok(plantOf(name), name);
    assert.equal(shapeOf(name), shape, name);
  }
});

test("an entry that would break the catalog is refused", () => {
  assert.equal(saysOf(maple), "");
  assert.match(saysOf({ ...maple, parent: "sapindaceae" }), /parent "sapindaceae" isn't in the catalog/);
  assert.match(saysOf({ ...maple, parent: "b" }, { id: "b", name: "B", scientific: "B", parent: "acer" }), /its own parent/);
  assert.match(saysOf(maple, { id: "maple", name: "Maple", scientific: "Maplus", alsoCalled: ["Acer sp."] }), /"Acer sp\." already belongs to acer/);
  assert.match(saysOf({ ...maple, shape: "square" }), /"shape" must be one of round/);
  assert.match(saysOf({ ...maple, shape: "red" }), /"shape" must be one of/);
  assert.match(saysOf({ ...maple, leaves: "blue" }), /"leaves" must be/);
  assert.match(saysOf({ ...maple, bloom: "pink" }), /"bloom" isn't a field/);
  assert.match(saysOf({ ...maple, name: "" }), /needs "name"/);
  assert.match(checkPlants([["maple.json", maple]]).join(), /match the file name/);
});

test("a file with a typo is named instead of stopping the check", () => {
  assert.deepEqual(entryIn('{ "id": "acer", }'), null);
  for (const p of [null, [], "acer", 3]) assert.match(checkPlants([["acer.json", p]]).join(), /^plants\/acer\.json: isn't valid JSON/);
  assert.match(saysOf({ ...maple, scientific: 3 }), /needs "scientific"/);
  for (const alsoCalled of [{}, 3, "Acer rubrum", [3], null]) assert.match(saysOf({ ...maple, alsoCalled }), /"alsoCalled" must be a list of names/);
});

test("plants that are each other's parent can't make a build wait forever", () => {
  const plants = new Map([["a", { id: "a", parent: "b" }], ["b", { id: "b", parent: "a", shape: "cone" }]]);
  assert.equal(from(plants.get("a"), "shape", plants), "cone");
  assert.equal(from(plants.get("a"), "leaves", plants), undefined);
});

test("every plant ends at a shape the map can draw", () => {
  for (const id of PLANTS.keys()) assert.ok(shapeOf(PLANTS.get(id).scientific) > USUAL, id);
});

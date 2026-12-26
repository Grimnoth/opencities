import assert from "node:assert/strict";
import test from "node:test";
import { BIRCH, COLUMN, CONIFER, kindFrom, kindIn, kindOf, PALM, PLANE, ROUND, tallOf, TREES, USUAL, WILLOW, withKind } from "../src/engine/tree-kinds.mjs";
import { nameTrees } from "../src/builder/species.mjs";
import { treeGeometry, treeShapes } from "../src/engine/detail.ts";

test("a tree's height and kind share one number, and a file without kinds reads as before", () => {
  for (const [tall, kind] of [[30, USUAL], [360, PLANE], [999, WILLOW]]) assert.deepEqual([tallOf(withKind(tall, kind)), kindIn(withKind(tall, kind))], [tall, kind]);
  assert.equal(withKind(85), 85);
  assert.equal(withKind(85, undefined), 85);
  // Three numbers a tree are kept as whole numbers up to 32767.
  assert.ok(withKind(999, TREES.length - 1) < 32768);
});

test("species get their kind from names as lists write them", () => {
  const names = { "Platanus x acerifolia - London planetree": PLANE, "Platanus × hispanica": PLANE, "Pinus strobus - eastern white pine": CONIFER, "Pinus pinea": ROUND, "x Hesperotropsis leylandii": CONIFER, "Betula pendula": BIRCH, "Betula nigra - river birch": ROUND, "Salix babylonica": WILLOW, "Salix caprea": ROUND, "Cupressus sempervirens": COLUMN, "Cupressus arizonica": CONIFER, "Populus nigra Italica": COLUMN, "Populus nigra": ROUND, "Livistona australis": PALM, Acer: ROUND, "Unknown - Unknown": USUAL, "Non spécifié": USUAL, "": USUAL };
  for (const [name, kind] of Object.entries(names)) assert.equal(kindOf(name), kind, name);
  assert.equal(kindOf(undefined), USUAL);
  assert.equal(kindFrom({ leaf_type: "needleleaved" }), CONIFER);
  assert.equal(kindFrom({ leaf_type: "broadleaved", species: "Platanus x hispanica" }), PLANE);
  assert.equal(kindFrom({ natural: "tree" }), USUAL);
});

test("only the kind of a tree changes, and only where a known one is close", () => {
  const rows = Int16Array.from([0, 0, 120, 100, 100, 90, -7, 4, 2085]), named = nameTrees(rows, [[2, 1, PLANE], [5, 1, PALM], [-7, 4, USUAL], [110, 100, PALM]]);
  assert.deepEqual([...named], [0, 0, 120 + 7000, 100, 100, 90, -7, 4, 85]);
});

test("every kind has a shape one meter tall, no heavier than the usual tree", () => {
  const most = treeGeometry(true).attributes.position.count;
  for (let kind = 1; kind < TREES.length; kind++) {
    const g = treeGeometry(true, kind);
    g.computeBoundingBox();
    assert.ok(g.boundingBox.min.y > -0.02 && g.boundingBox.max.y > 0.9 && g.boundingBox.max.y < 1.1, `${TREES[kind]} reaches from ${g.boundingBox.min.y} to ${g.boundingBox.max.y}`);
    assert.ok(g.attributes.position.count <= most, `${TREES[kind]} has ${g.attributes.position.count} corners, over ${most}`);
    assert.ok([...g.attributes.normal.array].every(Number.isFinite));
  }
});

test("trees are sorted by shape, and a place without kinds is still drawn in one go", () => {
  const spots = (...tall) => Float32Array.from(tall.flatMap((t, i) => [i, i, t, 0.5])), feet = (n) => new Float32Array(n * 3);
  for (const conifers of [false, true]) {
    const [near, far] = treeShapes(conifers).sort(spots(10, 12, 9), feet(3));
    assert.deepEqual([near.length, far.length, near[0].count], [1, 1, 3]);
    assert.deepEqual([...near[0].spots.array], [...spots(10, 12, 9)]);
  }
  const [near, far] = treeShapes().sort(spots(10, 712, 109, 310), feet(4));
  // The round tree the file names joins the usual ones. From far away all four share a shape.
  assert.deepEqual([near.map((g) => g.count).sort(), far.length], [[1, 1, 2], 1]);
  assert.equal(near.find((g) => g.count === 2).spots.array[6], 9);
  assert.equal(treeShapes(true).sort(spots(10, 110), feet(2))[1].length, 2);
});

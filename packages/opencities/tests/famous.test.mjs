import assert from "node:assert/strict";
import test from "node:test";
import { linesOf, nameFamous, rowsAlong } from "../src/builder/famous.mjs";
import { checkFamousTrees } from "../src/check.mjs";
import { CHERRY, JACARANDA, PALM, ROUND, shapeIn, tallOf, withShape } from "../src/engine/tree-shapes.mjs";

const center = [0, 0], square = (x0, y0, x1, y1) => [x0, y0, x1, y0, x1, y1, x0, y1];
const map = {
  center, roadFacts: { names: ["", "Main Street", "Twin Way"], roads: { name: [1, 0, 2, 2] } },
  scene: { roads: [[8, 0, 0, 400, 0], [8, 200, -200, 200, 200], [10, 0, 1000, 400, 1000], [10, 0, 1030, 400, 1030]], buildings: [["w1", 90, ...square(60, 5, 120, 60)]], water: [], green: [square(1000, 1000, 1400, 1400), square(1100, 1100, 1200, 1200)] },
};
const kinds = (rows) => { const all = []; for (let i = 2; i < rows.length; i += 3) all.push(shapeIn(rows[i])); return all; };

test("trees without a species take the street's, and the others keep theirs", () => {
  const rows = [50, 12, 80, 90, -12, withShape(70, ROUND), 50, 300, 90];
  const { rows: out } = nameFamous(rows, [{ species: "Jacaranda mimosifolia", streets: ["Main Street"] }], map);
  assert.deepEqual(kinds(out), [JACARANDA, ROUND, 0]);
  assert.equal(tallOf(out[2]), 80);
});

test("a row fills both sides, but not a building or a crossing, and never twice", () => {
  const entry = { species: "Jacaranda", streets: ["Main Street"], rows: true, apart: 10, tall: 10 };
  const { rows: out, said } = nameFamous([], [entry], map);
  assert.ok(said[0].planted > 25 && said[0].planted < 40, `${said[0].planted}`);
  for (let i = 0; i < out.length; i += 3) {
    assert.ok(!(out[i] >= 60 && out[i] <= 120 && out[i + 1] > 0), "in the building");
    // A road's number is its width in meters, and positions are in half meters.
    assert.ok(Math.abs(out[i] - 200) > 8 && Math.abs(out[i + 1]) > 8, "in the road");
  }
  assert.equal(nameFamous(out, [entry], map).said[0].planted, 0);
});

test("a middle row stands halfway between the two directions, and a single road gets none", () => {
  const { rows: out } = nameFamous([], [{ species: "Phoenix canariensis", streets: ["Twin Way"], rows: "middle", apart: 10 }], map);
  assert.ok(out.length > 30);
  for (let i = 1; i < out.length; i += 3) assert.equal(out[i], 1015);
  assert.equal(rowsAlong([{ wide: 16, line: [[0, 0], [400, 0]] }], 20, true).length, 0);
});

test("a count is the most a park gets, the large park counts, and a second run changes nothing", () => {
  const rows = []; for (let x = 1010; x < 1390; x += 20) for (let y = 1010; y < 1390; y += 20) rows.push(x, y, 80);
  const at = [1150 / 2 / 111320, 1150 / 2 / 111320];
  for (const [entry, many] of [[{ count: 100 }, 100], [{ share: 0.5 }, Math.round(rows.length / 6)]]) {
    const list = [{ species: "Prunus x yedoensis", parks: [at], ...entry }], once = nameFamous(rows, list, map).rows;
    assert.equal(kinds(once).filter((k) => k === CHERRY).length, many);
    assert.deepEqual(nameFamous(once, list, map).rows, once);
  }
});

test("the city's own list plants what the map left out", () => {
  const { rows: out } = nameFamous([50, 12, 80], [{ listed: true, streets: ["Main Street"] }], map, [[51, 12, PALM, 9], [150, 12, PALM, 12], [150, 500, PALM, 12]]);
  assert.deepEqual([...out], [50, 12, withShape(80, PALM), 150, 12, withShape(120, PALM)]);
  // The list may put a tree a meter inside the drawn road, and then it moves to the edge.
  const { rows: [, y] } = nameFamous([], [{ listed: true, streets: ["Main Street"] }], map, [[150, 6, PALM, 12]]);
  assert.ok(y > 8 && y < 12, `${y}`);
});

test("`between` keeps only a stretch of a street", () => {
  const m = 1 / 2 / 111320, [line] = linesOf({ streets: ["Main Street"], between: [[0, 100 * m], [0, 300 * m]] }, map);
  assert.deepEqual(line.line, [[100, 0], [300, 0]]);
});

test("the check names what is missing", () => {
  const good = { species: "Jacaranda", streets: ["Main Street"], source: "https://example.org/trees", checked: "2026-12-28" };
  assert.deepEqual(checkFamousTrees([good]), []);
  assert.match(checkFamousTrees([{ ...good, species: "Xyzzy" }]).join(), /species/);
  assert.match(checkFamousTrees([{ ...good, streets: undefined }]).join(), /"streets"/);
  assert.match(checkFamousTrees([{ ...good, source: "a book" }]).join(), /source/);
  assert.match(checkFamousTrees([{ ...good, share: 3 }]).join(), /share/);
});

test("a walk without a name gets a row on each side, or one row on the walk itself", () => {
  const at = (x, y) => [y / 2 / 111319.49, x / 2 / 111319.49], walks = [{ line: [at(0, 2000), at(400, 2000)], wide: 10 }];
  const rows = (entry) => { const { rows: out } = nameFamous([], [{ species: "Ginkgo biloba", walks, apart: 10, ...entry }], map); return [...new Set([...out].filter((_, i) => i % 3 === 1))].sort((a, b) => a - b); };
  assert.deepEqual(rows({ rows: true }), [1987, 2013]);
  assert.deepEqual(rows({ rows: "middle" }), [2000]);
  const good = { species: "Ginkgo biloba", walks: [{ line: [[1, 1], [1, 1.001]], wide: 10 }], rows: true, source: "https://example.org/trees", checked: "2026-12-28" };
  assert.deepEqual(checkFamousTrees([good]), []);
  assert.ok(checkFamousTrees([{ ...good, walks: [{ line: [[1, 1]] }] }]).length);
});

test("`only` also names the trees that the map just calls broad-leaved, but no palm", () => {
  const rows = [50, 12, withShape(90, ROUND), 80, -12, withShape(70, PALM)], entry = { species: "Jacaranda mimosifolia", streets: ["Main Street"], only: true };
  assert.deepEqual(kinds(nameFamous(rows, [entry], map).rows), [JACARANDA, PALM]);
});

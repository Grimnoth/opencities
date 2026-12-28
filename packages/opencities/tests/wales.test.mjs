import assert from "node:assert/strict";
import { test } from "node:test";
import { groundAt, treesIn } from "../src/builder/scotland.mjs";
import { filesOf } from "../src/builder/wales.mjs";
import cardiff from "../src/builder/cities/gb-cardiff.mjs";

const square = (name, date) => ({ properties: { date, dtm_link: `example.org/dtm_${name}_${date}.tif`, dsm_link: `example.org/dsm_${name}_${date}.tif` } });

test("each square kilometer of Wales has its ground and its surface, from the later flight", () => {
  const files = filesOf([square("318176", "25-11-2020"), square("318176", "03-02-2022"), square("318176", "26-11-2021"), square("319176", "25-11-2020"), { properties: { date: "25-11-2020", dtm_link: null } }]);
  assert.deepEqual([...files.keys()].sort(), ["318000 176000", "319000 176000"]);
  assert.deepEqual(files.get("318000 176000"), { ground: "https://example.org/dtm_318176_03-02-2022.tif", top: "https://example.org/dsm_318176_03-02-2022.tif" });
});

test("the ground is read from the grid, and is unknown out at sea", () => {
  const half = 50, n = 100, up = new Int16Array(n * n).fill(123), at = groundAt({ up, n, half }, [51.48, -3.18]);
  assert.equal(at(51.48, -3.18), 12.3);
  assert.equal(at(51.49, -3.18), undefined);
});

test("a rough crown is a tree, and a flat roof isn't", () => {
  const half = 40, n = 80, up = new Int16Array(n * n);
  for (let j = 10; j < 30; j++) for (let i = 10; i < 30; i++) up[j * n + i] = 90;
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) up[(55 + j) * n + 55 + i] = 120 - 22 * Math.hypot(i, j) + ((i * 7 + j * 13) % 5) * 6;
  const trees = treesIn({ up, n, half }, [51.48, -3.18]);
  assert.equal(trees.length, 1);
  assert.ok(Math.abs(trees[0].lat - (51.48 - 15.5 / 111320)) < 2e-5 && trees[0].lon > -3.18);
});

test("Cardiff's low land is one even level", () => {
  assert.equal(cardiff.level, true);
  const [s, w, n, e] = cardiff.box;
  assert.ok(s < 51.474 && n > 51.474 && w < -3.183 && e > -3.183);
});

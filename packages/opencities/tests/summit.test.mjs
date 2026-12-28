import assert from "node:assert/strict";
import { test } from "node:test";
import { framedOn } from "../src/engine/summit.ts";

const summit = { foot: 270, middle: 276, ground: 110, distance: 150 }, plain = { foot: 11, middle: 25, ground: 10, distance: 150 };

test("a building on a summit is framed at its own height", () => assert.deepEqual(framedOn(null, summit), { aloft: 166, distance: 150, lone: true }));

test("a building on ordinary ground is framed as before", () => {
  assert.equal(framedOn(null, plain), null);
  assert.equal(framedOn(null, { ...plain, foot: 70, middle: 84 }), null);
  const landmark = { aloft: 40, distance: 900 };
  assert.equal(framedOn(landmark, plain), landmark);
});

test("an ordinary building chosen after one on a summit goes back to the ordinary framing", () => assert.equal(framedOn(framedOn(null, summit), plain), null));

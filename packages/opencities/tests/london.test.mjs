import assert from "node:assert/strict";
import test from "node:test";
import { metersIn } from "../src/builder/cities/gb-london.mjs";

test("a council's note becomes meters, and anything else is unknown", () => {
  for (const [note, m] of [["12 m", 12], ["7.5 m", 7.5], ["05 to 10 m", 7.5], ["<5 m", 3.5]]) assert.equal(metersIn(note), m);
  for (const note of ["Not recorded", "8 cm", "0 m", "1200 m", "", undefined]) assert.equal(metersIn(note), null);
});

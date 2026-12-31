import assert from "node:assert/strict";
import test from "node:test";
import { STARTS, styleFor } from "../src/builder/starting-style.mjs";
import { STYLES } from "../src/engine/styles.ts";

test("a new city starts with the colors of its region", () => {
  assert.equal(styleFor("us", "Ohio"), "midwest");
  assert.equal(styleFor("ca", "Alberta"), "prairies");
  assert.equal(styleFor("th", "Surin Province"), "isan");
  assert.equal(styleFor("th", "Buri Ram"), "isan");
  assert.equal(styleFor("th", "Phang Nga Province"), "southern-thailand");
  assert.equal(styleFor("np", "Gandaki Province"), "nepal");
  assert.equal(styleFor("np", null), "nepal");
});
test("a region without a style that fits starts with the plain colors", () => {
  assert.equal(styleFor("us", "Arizona"), "city");
  assert.equal(styleFor("us", null), "city");
  assert.equal(styleFor("fr", "Ontario"), "city");
  assert.equal(styleFor("xx", undefined), "city");
});
test("every style that a new city can start with exists", () => {
  for (const style of STARTS) assert.ok(STYLES[style], style);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { groundCredit, hasMountains, keepsHills } from "../src/builder/records.mjs";
import { SWEDEN } from "../src/builder/sweden.mjs";

test("Stockholm reads Sweden's laser scan and keeps its hills", () => {
  assert.equal(groundCredit([59.3262, 18.0716]), SWEDEN);
  assert.ok(keepsHills([59.3262, 18.0716]));
  assert.ok(!hasMountains([59.3262, 18.0716]));
  assert.notEqual(groundCredit([60.45, 22.27]), SWEDEN, "Turku, across the sea, has its own");
});

test("Linköping reads the same scan", () => {
  assert.equal(groundCredit([58.4095, 15.608]), SWEDEN);
  assert.ok(!hasMountains([58.4095, 15.608]));
});

test("Visby reads the same scan and keeps its cliff", () => {
  assert.equal(groundCredit([57.6395, 18.296]), SWEDEN);
  assert.ok(keepsHills([57.6395, 18.296]));
});

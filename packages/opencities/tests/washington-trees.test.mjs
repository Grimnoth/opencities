import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

test("Washington's list leaves out dead trees and spots where no tree stands", async () => {
  const folder = mkdtempSync(join(tmpdir(), "dc-trees-")), real = globalThis.fetch, before = process.env.OPENCITIES_CACHE;
  process.env.OPENCITIES_CACHE = folder;
  const row = (OBJECTID, TBOX_STAT, CONDITION) => ({ attributes: { OBJECTID, SCI_NM: "Quercus rubra", DBH: 10, MAX_CROWN_HEIGHT: 40, TBOX_STAT, CONDITION }, geometry: { x: -77 - OBJECTID / 1000, y: 38.9 } });
  const rows = [row(1, "Plant", "Good"), row(2, "Plant", "Dead"), row(3, "Retired", "Good"), row(4, "Proposed", "Excellent"), row(5, "Open", "Good"), row(6, "Delete", "Fair"), row(7, "Conflict", "Fair"), row(8, "Plant", null)];
  globalThis.fetch = async (url) => new Response(JSON.stringify({ features: /OBJECTID%3E0\+/.test(url) ? rows : [] }));
  try {
    const { default: city, grounds } = await import("../src/builder/cities/us-washington.mjs");
    assert.deepEqual((await city.trees.read([38.899, -77.1, 39, -76.9])).map((t) => Math.round((-77 - t.lon) * 1000)), [1, 7, 8]);
    const all = await city.trees.read([38.8, -77.1, 39, -76.9]);
    assert.equal(all.length, 3 + grounds.trees().length, "the trees on the White House grounds come from our own list");
  } finally {
    globalThis.fetch = real; rmSync(folder, { recursive: true });
    if (before === undefined) delete process.env.OPENCITIES_CACHE; else process.env.OPENCITIES_CACHE = before;
  }
});

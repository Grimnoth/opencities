import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

test("Benimaclet keeps empty sites as unnamed neighbors and only matches nearby trees once", async () => {
  const folder = mkdtempSync(join(tmpdir(), "benimaclet-")), before = process.env.OPENCITIES_CACHE, real = globalThis.fetch;
  process.env.OPENCITIES_CACHE = folder;
  const row = (objectid, estado_gral, nom_botanico = "Phoenix dactylifera") => ({ properties: { objectid, estado_gral, nom_botanico }, geometry: { coordinates: [-0.36, 39.484] } });
  const pages = [[row(1, "Bueno"), row(2, "Seco")], [row(3, "Tocón"), row(4, "Falta"), row(5, "Bueno", "Falta")]];
  globalThis.fetch = async (url) => {
    const offset = Number(new URL(url).searchParams.get("resultOffset"));
    return Response.json({ features: pages[offset / 2], exceededTransferLimit: offset === 0 });
  };
  try {
    const { default: city } = await import("../src/builder/cities/es-valencia.mjs");
    const { shapeTrees } = await import("../src/builder/tree-shapes.mjs");
    const trees = await city.survey.read();
    assert.deepEqual(trees.map((t) => t.shape), [3, 0, 0, 0, 0]);
    const rows = [0, 1, 50, 0, 2, 60, 0, 20, 70];
    const named = shapeTrees(rows, [[0, 0, trees[0].shape], [0, 27, trees[0].shape]], true);
    assert.deepEqual([...named], [0, 1, 3050, 0, 2, 60, 0, 20, 70]);
  } finally {
    globalThis.fetch = real;
    rmSync(folder, { recursive: true });
    if (before === undefined) delete process.env.OPENCITIES_CACHE; else process.env.OPENCITIES_CACHE = before;
  }
});

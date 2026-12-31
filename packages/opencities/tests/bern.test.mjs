import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

test("a piece of a height file that was cut off is asked for again and never kept", async () => {
  const folder = mkdtempSync(join(tmpdir(), "bern-")), real = globalThis.fetch, wait = globalThis.setTimeout, had = process.env.OPENCITIES_CACHE;
  process.env.OPENCITIES_CACHE = folder;
  let asked = 0, kept = -1;
  globalThis.setTimeout = (f) => wait(f, 0);
  globalThis.fetch = async () => { if (asked === 1) kept = readdirSync(folder).length; return new Response(Buffer.alloc(asked++ ? 100 : 40, 7), { status: 206 }); };
  try {
    const { piece } = await import("../src/builder/bern.mjs");
    assert.equal((await piece("https://example.org/a.tif", 0, 100, 1000)).length, 100);
    assert.deepEqual([asked, kept], [2, 0]);
    assert.equal((await piece("https://example.org/a.tif", 0, 100, 1000)).length, 100);
    assert.equal(asked, 2, "the whole piece is kept");
  } finally { globalThis.fetch = real; globalThis.setTimeout = wait; if (had === undefined) delete process.env.OPENCITIES_CACHE; else process.env.OPENCITIES_CACHE = had; rmSync(folder, { recursive: true }); }
});

test("a photo that was cut off isn't whole", async () => {
  const { wholeJpeg } = await import("../src/builder/bern.mjs");
  assert.equal(wholeJpeg(Buffer.from([0xff, 0xd8, 1, 2, 0xff, 0xd9])), true);
  assert.equal(wholeJpeg(Buffer.from([0xff, 0xd8, 1, 2])), false);
  assert.equal(wholeJpeg(Buffer.alloc(0)), false);
});

test("only Bern uses Bern's photos", async () => {
  const { photoKey, photosAt } = await import("../src/builder/ground.mjs");
  assert.equal(photoKey("ch", [46.948, 7.447]), "bern");
  assert.equal(photosAt("ch", [46.948, 7.447]).source.url, "https://www.swisstopo.admin.ch/en/orthoimage-swissimage-10");
  assert.notEqual(photoKey("ch", [46.2044, 6.1432]), "bern", "Geneva");
});

test("each product of the survey office has an address of its own, and roofs and trees share one credit", async () => {
  const { GROUND, SURFACE, BERN_PHOTO } = await import("../src/builder/bern.mjs"), { default: bern } = await import("../src/builder/cities/ch-bern.mjs");
  assert.equal(new Set([GROUND, SURFACE, BERN_PHOTO.source].map((s) => s.url)).size, 3);
  assert.deepEqual(bern.source, bern.trees.source);
});

import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { after } from "node:test";
import sharp from "sharp";

// The made-up photo below stays out of the real cache, or the next build would plant its trees.
const cache = process.env.OPENCITIES_CACHE = mkdtempSync(join(tmpdir(), "cologne-"));
after(() => rmSync(cache, { recursive: true }));
const { COLOGNE_PHOTO, cologneRoof, readTree, slate, treetopsBeside } = await import("../src/builder/cologne.mjs"), { photoKey, PHOTOS } = await import("../src/builder/ground.mjs");

const tree = (properties, at = [356560, 5645300]) => readTree({ properties, geometry: at && { type: "Point", coordinates: at } });

test("a tree on Cologne's list stands beside the cathedral, with its own height and shape", () => {
  const t = tree({ "Höhe_-_m": "14", "Botanischer_Name": "Platanus x acerifolia" });
  assert.ok(Math.abs(t.lat - 50.9414) < 0.001 && Math.abs(t.lon - 6.958) < 0.001, `${t.lat}, ${t.lon}`);
  assert.equal(t.tall, 14);
});
test("a tree that nobody measured gets a usual height, and one without a spot is left out", () => {
  for (const h of ["0", undefined, "940"]) { const { tall } = tree({ "Höhe_-_m": h }); assert.ok(tall >= 7 && tall <= 11, `${h}: ${tall}`); }
  assert.equal(tree({ "Höhe_-_m": "9" }, null), null);
});
test("only Cologne reads the city's photos, and the rest of the state keeps its own", () => {
  assert.equal(photoKey("de", [50.9413, 6.9583]), "cologne");
  assert.equal(PHOTOS.cologne, COLOGNE_PHOTO);
  assert.equal(photoKey("de", [51.2254, 6.7763]), "nrw");
  assert.equal(photoKey("de", [51.826, 8.146]), "nrw");
});
test("trees that the list lacks stand under the treetops of the city's infrared photo, away from the listed ones", async () => {
  // Leaves in the west half, as rough bright dots, and a bare square in the east.
  const n = 1024, pixels = Buffer.alloc(n * n * 3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 3; pixels[i] = x < n / 2 ? ((x + y) % 2 ? 230 : 120) : 90; pixels[i + 1] = x < n / 2 ? 40 : 90; pixels[i + 2] = 60; }
  const photo = await sharp(pixels, { raw: { width: n, height: n, channels: 3 } }).png().toBuffer(), before = globalThis.fetch, asked = [];
  globalThis.fetch = async (url) => { asked.push(String(url)); return new Response(photo); };
  try {
    const box = [50.9322, 6.9438, 50.9504, 6.9728], mine = { lat: 50.9413, lon: 6.95 }, found = await treetopsBeside(box, [mine], 500);
    assert.ok(asked.every((u) => u.includes("luftbild_ir_2020")), asked.join("\n"));
    assert.equal(found.length, 500);
    assert.ok(found.every((t) => t.scanned && t.tall > 5 && t.tall < 17 && t.lon < 6.9586), "a tree stands on the bare square");
    const far = (t) => Math.hypot((t.lon - mine.lon) * 70160, (t.lat - mine.lat) * 111320);
    assert.ok((await treetopsBeside(box, [mine], Infinity)).every((t) => far(t) >= 6), "a tree stands inside a listed one");
  } finally { globalThis.fetch = before; }
});

/** A house of `wide` by `deep` meters, as [longitude, latitude] corners. */
const house = (lat, lon, wide, deep) => [[0, 0], [wide, 0], [wide, deep], [0, deep], [0, 0]].map(([x, y]) => [lon + x / 70160, lat + y / 111320]);
test("a narrow house in the old town keeps its outline and gets a slate gable on its measured walls", () => {
  const line = house(50.938, 6.961, 7, 14), roof = cologneRoof({ building: "yes" }, line, 12);
  assert.equal(slate({ building: "yes" }, line).keep, true);
  assert.deepEqual([roof.eaves, roof.shape, Math.round(roof.rise * 10) / 10], [12, 3, 3.5]);
  assert.match(roof.color, /^#[0-9a-f]{6}$/);
});
test("no roof is made up for a church, a large building, a recorded roof or a house elsewhere", () => {
  const home = house(50.938, 6.961, 7, 14);
  assert.equal(slate({ building: "church" }, home), null);
  assert.equal(slate({ building: "yes" }, house(50.938, 6.961, 40, 60)), null);
  assert.equal(slate({ building: "yes" }, house(50.95, 6.93, 7, 14)), null);
  assert.equal(cologneRoof({ building: "yes", "roof:shape": "flat" }, home, 12).rise, undefined);
  assert.equal(cologneRoof({ building: "yes" }, house(50.95, 6.93, 7, 14), 12).rise, undefined);
});

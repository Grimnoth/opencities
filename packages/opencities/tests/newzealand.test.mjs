import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import sharp from "sharp";

const folder = mkdtempSync(join(tmpdir(), "newzealand-")), before = process.env.OPENCITIES_CACHE, real = globalThis.fetch;
process.env.OPENCITIES_CACHE = folder;
const { endsAtBorder, PHOTOS, photosAt } = await import("../src/builder/ground.mjs");
const { leafy, levelsOf, lightUp, nztm, openSurvey, roofOf, sheetAt, trust } = await import("../src/builder/newzealand.mjs");
if (before === undefined) delete process.env.OPENCITIES_CACHE; else process.env.OPENCITIES_CACHE = before;
after(() => { globalThis.fetch = real; rmSync(folder, { recursive: true }); });

test("a spot lands where New Zealand's own grid puts it", () => {
  // The grid's origin is 173 degrees east, 1,600 km from its false edge, and it shrinks by 0.9996 along that line.
  assert.deepEqual(nztm(0, 173), [1600000, 10000000]);
  // Meridian distance from the equator to 41 degrees south on GRS80 is 4,540,574.29 m.
  assert.ok(Math.abs(nztm(-41, 173)[1] - (10000000 - 0.9996 * 4540574.29)) < 1);
  // The same distance either side of the middle.
  const [a, b] = [nztm(-44, 172), nztm(-44, 174)];
  assert.ok(Math.abs(a[0] + b[0] - 3200000) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6);
});

test("each spot is looked up in the file that covers it", () => {
  // Corners of files whose own descriptions give these boxes.
  assert.equal(sheetAt(1194401, 5045999, 10000), "CB08_10000_0104");
  assert.equal(sheetAt(1180001, 5045999), "CB08");
  assert.equal(sheetAt(1180001, 5046001), "CA08");
});

/** A tiny picture's description, with two sizes. */
function tiff() {
  const b = Buffer.alloc(600), level = (at, next, wide) => {
    const tags = [[256, 4, 1, wide], [257, 4, 1, wide], [259, 3, 1, 34887], [322, 3, 1, 512], [324, 4, 1, 9000 + wide], [325, 4, 1, 77], ...(at === 8 ? [[33550, 12, 3, 400], [33922, 12, 6, 440]] : [])];
    b.writeUInt16LE(tags.length, at);
    tags.forEach(([tag, kind, count, v], i) => { const p = at + 2 + i * 12; b.writeUInt16LE(tag, p); b.writeUInt16LE(kind, p + 2); b.writeUInt32LE(count, p + 4); kind === 3 ? b.writeUInt16LE(v, p + 8) : b.writeUInt32LE(v, p + 8); });
    b.writeUInt32LE(next, at + 2 + tags.length * 12);
  };
  b.write("II", 0, "latin1"); b.writeUInt16LE(42, 2); b.writeUInt32LE(8, 4);
  level(8, 200, 512); level(200, 0, 256);
  b.writeDoubleLE(1, 400); b.writeDoubleLE(1194400, 440 + 24); b.writeDoubleLE(5046000, 440 + 32);
  return b;
}
test("a survey file says how large its pixels are at each size", async () => {
  const levels = await levelsOf(tiff());
  assert.deepEqual(levels.map((l) => [l.cell, l.west, l.north, l.starts[0]]), [[1, 1194400, 5046000, 9512], [2, 1194400, 5046000, 9256]]);
  await assert.rejects(levelsOf(Buffer.from("not a picture")), /another form/);
});

test("the laser scan fades out toward its edge", () => {
  const known = (e) => e >= 0;
  assert.equal(trust(known, 500, 0), 1);
  assert.ok(trust(known, 40, 0) > 0 && trust(known, 40, 0) < 1);
  assert.equal(trust(known, -10, 0), 0);
});

test("a roof is measured inside its walls, and only where the scan knows it", () => {
  const ring = [[0, 0], [12, 0], [12, 8], [0, 8]];
  // A tall tree over one corner doesn't make the building taller.
  assert.equal(roofOf(ring, (x, y) => (x < 3 && y < 3 ? 25 : 4.2)), 4.2);
  assert.equal(roofOf(ring, (x) => (x < 3 ? 4 : null)), null);
  assert.equal(roofOf(ring, () => 0.3), null);
});

test("deep shade turns green where the satellite saw forest, sunlight stays as it is, and snow doesn't burn out", () => {
  assert.deepEqual(lightUp([110, 104, 90], [30, 60, 25]), [110, 104, 90]);
  const snow = lightUp([250, 250, 245], null);
  assert.ok(snow[0] < 200 && snow[0] > 150);
  const [r, g, b] = lightUp([10, 26, 30], [30, 60, 25]);
  assert.ok(g > r && g > b && g > 40);
  assert.ok(leafy([40, 70, 35]) && !leafy([150, 140, 120]) && !leafy([20, 40, 60]));
});

test("Milford's photos reach past the map, and are used nowhere else in New Zealand", () => {
  assert.equal(photosAt("nz", [-44.655, 167.905]), PHOTOS.nz);
  assert.equal(photosAt("nz", [-41.29, 174.78]), null);
  assert.notEqual(photosAt("nz", [-36.85, 174.76]), PHOTOS.nz);
  assert.deepEqual([PHOTOS.nz, PHOTOS.br, PHOTOS.us, null].map(endsAtBorder), [false, true, false, false]);
});

/** A photo file of one tile, 512 pixels of 1 m, whose corner is at a spot on the grid. */
function photoFile(west, north, tile) {
  const head = Buffer.alloc(1024), tags = [[256, 4, 1, 512], [257, 4, 1, 512], [259, 3, 1, 50001], [322, 3, 1, 512], [324, 4, 1, 40000], [325, 4, 1, tile.length], [33550, 12, 3, 400], [33922, 12, 6, 440]];
  head.write("II", 0, "latin1"); head.writeUInt16LE(42, 2); head.writeUInt32LE(8, 4); head.writeUInt16LE(tags.length, 8);
  tags.forEach(([tag, kind, count, v], i) => { const p = 10 + i * 12; head.writeUInt16LE(tag, p); head.writeUInt16LE(kind, p + 2); head.writeUInt32LE(count, p + 4); if (kind === 3) head.writeUInt16LE(v, p + 8); else head.writeUInt32LE(v, p + 8); });
  head.writeDoubleLE(1, 400); head.writeDoubleLE(west, 440 + 24); head.writeDoubleLE(north, 440 + 32);
  return Buffer.concat([head, Buffer.alloc(40000 - head.length), tile]);
}

test("another survey is read by its description, and a tile that was cut off is asked for again", async () => {
  const spot = [-41.29, 174.78], [east, north] = nztm(...spot), tile = await sharp({ create: { width: 512, height: 512, channels: 3, background: { r: 200, g: 90, b: 40 } } }).webp({ lossless: true }).toBuffer();
  const file = photoFile(Math.floor(east) - 256, Math.floor(north) + 256, tile), asked = [];
  let cut = 1;
  globalThis.fetch = async (url, { headers }) => {
    const [from, to] = headers.Range.match(/\d+/g).map(Number), whole = file.subarray(from, to + 1);
    asked.push([String(url), from]);
    return new Response(from === 40000 && cut-- > 0 ? whole.subarray(0, whole.length >> 1) : whole, { status: 206 });
  };
  const at = await openSurvey({ from: "https://example.org/wellington", scale: 1000, cell: 1, photo: true }, [spot[0] - 0.0002, spot[1] - 0.0002, spot[0] + 0.0002, spot[1] + 0.0002], 1);
  globalThis.fetch = real;
  assert.deepEqual(at(east, north).map(Math.round), [200, 90, 40]);
  assert.equal(at(east + 5000, north), null);
  assert.ok(asked.every(([url]) => url === `https://example.org/wellington/${sheetAt(east, north, 1000)}.tiff`), asked.join(" "));
  assert.equal(asked.filter(([, from]) => from === 40000).length, 2);
});

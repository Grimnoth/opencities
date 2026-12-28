import assert from "node:assert/strict";
import { test } from "node:test";
import { noSpikes } from "../src/builder/ground.mjs";
import { folds, roofRow } from "../src/builder/mansard.mjs";
import { buildScene } from "../src/builder/scene.mjs";
import { lowered, quarterOf, roughness, unpack } from "../src/builder/scotland.mjs";

test("each quarter of a 10 km square has its own file", () => {
  assert.equal(quarterOf(325100, 673500), "NT27SE");
  assert.equal(quarterOf(324900, 673500), "NT27SW");
  assert.equal(quarterOf(326700, 676900), "NT27NE");
  assert.equal(quarterOf(259000, 665000), "NS56NE");
  assert.equal(quarterOf(264900, 664900), "NS66SW");
});

/** Packs bytes the way the survey's files are, with a table that is cleared when it is full. */
function pack(bytes) {
  const out = [];
  let held = 0, bits = 0, width = 9, next = 258, table = new Map(), before = "";
  const put = (code) => { held = (held << width) | code; bits += width; while (bits >= 8) { out.push((held >> (bits - 8)) & 255); bits -= 8; } held &= (1 << bits) - 1; }, codeOf = (s) => (s.length === 1 ? s.charCodeAt(0) : table.get(s));
  put(256);
  for (const b of bytes) {
    const c = String.fromCharCode(b), both = before + c;
    if (!before || table.has(both)) { before = both; continue; }
    put(codeOf(before));
    table.set(both, next++);
    if (next === 4095) { put(256); table = new Map(); next = 258; width = 9; } else if (next > (1 << width) - 1) width++;
    before = c;
  }
  put(codeOf(before)); put(257);
  if (bits) out.push((held << (8 - bits)) & 255);
  return Uint8Array.from(out);
}

test("a packed piece of the scan comes back as it was, through every width of code", () => {
  const plain = Uint8Array.from({ length: 40_000 }, (_, i) => (i < 9000 ? 7 : Math.floor(Math.abs(Math.sin(i * 12.9898) * 43758.5453)) % 61)), out = new Uint8Array(plain.length);
  assert.equal(unpack(pack(plain), out), plain.length);
  assert.deepEqual(out, plain);
});

test("a crown of leaves is rough, and a steep roof is not", () => {
  const n = 20, grid = (up) => Int16Array.from({ length: n * n }, (_, k) => up(k % n, Math.floor(k / n))), middle = 10 * n + 10;
  assert.equal(roughness(grid((c) => 60 + 12 * c), n, middle), 0);
  assert.ok(roughness(grid((c) => 100 - 10 * Math.abs(c - 10)), n, middle) < 3.5);
  assert.ok(roughness(grid((c, r) => 120 + ((c * 7 + r * 13) % 11) * 3), n, middle) > 3.5);
});

test("one wrong height is taken out, and a real hill stays", () => {
  const flat = (k, tall) => Array.from({ length: 25 }, (_, i) => (i === k ? tall : 10));
  assert.deepEqual(noSpikes(flat(12, 884), 5), flat(12, 10));
  assert.deepEqual(noSpikes(flat(0, 884), 5), flat(0, 10));
  assert.deepEqual(noSpikes(flat(12, 250), 5), flat(12, 250));
});

test("where the scan holds every tree, none are made up for a wood, and none stand on a railway", () => {
  const at = ([lat, lon]) => ({ lat, lon }), build = ([lat, lon], more) => {
    const wood = { type: "way", id: 1, tags: { natural: "wood" }, geometry: [[lat, lon], [lat, lon + 0.004], [lat + 0.003, lon + 0.004], [lat + 0.003, lon], [lat, lon]].map(at) };
    const rail = { type: "way", id: 2, tags: { railway: "rail" }, geometry: [[lat - 0.002, lon - 0.004], [lat - 0.002, lon + 0.004]].map(at) };
    return buildScene({ center: [lat, lon], reach: 1000, kind: "city", map: { buildings: [], parts: [], ground: [wood, rail] }, planted: [-0.002, -0.004].map((d) => ({ lat: lat + d, lon, tall: 8, scanned: true })), ...more }).counts.trees;
  };
  assert.equal(build([55.95, -3.19]), 1);
  assert.ok(build([0, 0]) > 100);
  // The same on a wide map, which knows where people look from.
  assert.equal(build([55.95, -3.19], { looked: [[55.95, -3.19]] }), 1);
  assert.ok(build([0, 0], { looked: [[0, 0]] }) > 50);
});

test("in Scotland a measured roof is lower where its slopes would run into each other, and elsewhere it stays as measured", () => {
  const plain = [[0, 0], [60, 0], [60, 60], [0, 60]], bays = [...Array(6)].flatMap((_, i) => [[i * 10, 0], [i * 10 + 5, 0], [i * 10 + 5, 6], [i * 10 + 10, 6]]), wavy = [...bays, [60, 60], [0, 60]];
  assert.deepEqual([folds(plain, 0, 9), folds(wavy, 0, 9), folds(wavy, 0, 1)], [false, true, false]);
  const house = (ring) => ({ ring, box: [0, 0, 60, 60], size: 900, typical: true, how: 2, height: 20, official: { eaves: 20, rise: 9, shape: 5, color: "" } }), row = (b) => roofRow(b, () => 0, 0.5).slice(0, 4);
  const scottish = (ring) => { const b = house(ring); assert.equal(lowered([b, {}], "kept"), "kept"); return b; };
  assert.deepEqual([row(house(plain)), row(house(wavy)), row(scottish(plain))], Array(3).fill([58, 0, 5, 18]));
  assert.ok(row(scottish(wavy))[0] < 58);
});

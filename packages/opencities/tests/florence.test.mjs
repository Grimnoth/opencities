import assert from "node:assert/strict";
import { test } from "node:test";
import { constants, deflateRawSync } from "node:zlib";
import { groundStep, wholeGround } from "../src/builder/records.mjs";
import sharp from "sharp";
import { fromGrid, greenAt, lowRoofs, readGrid, toGrid, treeless, warmShade } from "../src/builder/florence.mjs";
import { photoKey } from "../src/builder/ground.mjs";
import { inflate64 } from "../src/builder/inflate64.mjs";

test("the scan's own way of packing is unpacked", () => {
  // Short repeats are packed the same way in both kinds of Deflate.
  const text = Buffer.from(Array.from({ length: 4000 }, (_, i) => `${((i * 7919) % 9973) / 100} `).join(""));
  for (const strategy of [constants.Z_DEFAULT_STRATEGY, constants.Z_FIXED, constants.Z_HUFFMAN_ONLY]) assert.deepEqual(inflate64(deflateRawSync(text, { strategy }), text.length), text);
  assert.deepEqual(inflate64(deflateRawSync(text, { level: 0 }), text.length), text);
  // One "a" and then 1,000 more, which only this kind can write as a single repeat: its length stands in 16 bits.
  const bits = [], low = (v, n) => { for (let i = 0; i < n; i++) bits.push((v >> i) & 1); }, code = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  low(1, 1); low(1, 2); code(48 + 97, 8); code(192 + 285 - 280, 8); low(1000 - 3, 16); code(0, 5); code(0, 7);
  const packed = Buffer.alloc(Math.ceil(bits.length / 8)); bits.forEach((b, i) => { packed[i >> 3] |= b << (i & 7); });
  assert.equal(inflate64(packed, 1001).toString(), "a".repeat(1001));
  assert.throws(() => inflate64(packed, 500), /damaged|longer/);
  assert.throws(() => inflate64(packed, 2000), /cut off/);
});

test("a packed piece that was cut off is never taken for a whole one", () => {
  const zeros = Buffer.alloc(5000), text = Buffer.from(Array.from({ length: 4000 }, (_, i) => `${((i * 7919) % 9973) / 100} `).join("")), cut = (b, n) => b.subarray(0, b.length - n);
  // Bytes stored as they are, whose end is missing although their length says that they are there.
  const stored = deflateRawSync(zeros, { level: 0 });
  assert.deepEqual(inflate64(stored, 5000), zeros);
  for (const n of [1, 100, 4999, 5003]) assert.throws(() => inflate64(cut(stored, n), 5000), /cut off/);
  const wrong = Buffer.from(stored); wrong[3] ^= 1;
  assert.throws(() => inflate64(wrong, 5000), /damaged/);
  for (const strategy of [constants.Z_DEFAULT_STRATEGY, constants.Z_FIXED, constants.Z_HUFFMAN_ONLY]) {
    const packed = deflateRawSync(text, { strategy });
    for (const n of [1, 2, 3, 50, packed.length >> 1]) assert.throws(() => inflate64(cut(packed, n), text.length), /cut off|damaged|longer/);
  }
});

test("a square of the scan gives its heights, row by row from the north", () => {
  const head = "NCOLS 3\r\nNROWS 2\r\nXLLCENTER 681500.25\r\nYLLCENTER 4849000.25\r\nCELLSIZE 0.5\r\nNODATA_VALUE -9999\r\n", { up, ...rest } = readGrid(Buffer.from(`${head}48.25 49 -9999\r\n50.5 51.125 52\r\n`));
  assert.deepEqual(rest, { cols: 3, rows: 2, cell: 0.5, east: 681500.25, north: 4849000.25 });
  assert.deepEqual([...up], [48.25, 49, -9999, 50.5, 51.125, 52]);
  assert.throws(() => readGrid(Buffer.from("<html>\n<body>\n\n\n\n\n1 2 3")), /another form/);
});

test("a spot goes to the scan's grid and back", () => {
  // Brunelleschi's dome.
  const [east, north] = toGrid(43.77315, 11.25695), [lon, lat] = fromGrid(east, north);
  assert.ok(Math.abs(lat - 43.77315) < 1e-7 && Math.abs(lon - 11.25695) < 1e-7, `${lat} ${lon}`);
  assert.ok(Math.abs(east - 681640) < 25 && Math.abs(north - 4849150) < 25, `${east} ${north}`);
});

test("Florence has its own scan and photo, and Rome and Milan keep theirs", () => {
  assert.equal(photoKey("it", [43.77, 11.25]), "florence");
  // Rome and Milan, and then the nearest cities: Prato, Pistoia, Siena, Pisa, Arezzo and Bologna.
  for (const spot of [[41.89, 12.49], [45.46, 9.19], [43.88, 11.1], [43.93, 10.92], [43.32, 11.33], [43.72, 10.4], [43.46, 11.88], [44.49, 11.34]]) assert.notEqual(photoKey("it", spot), "florence");
  assert.ok(wholeGround([43.77, 11.25]));
  assert.equal(groundStep([43.77, 11.25]), 12);
  assert.ok(!wholeGround([41.89, 12.49]));
});

test("low clay roofs get no steep attic, and a flat roof that isn't clay stays flat", () => {
  const center = [43.77, 11.25], n = 100, half = 50, photo = new Uint8Array(n * n * 3).fill(120), way = (id, east, tags) => ({ type: "way", id, tags, geometry: [[east, 0], [east + 14, 0], [east + 14, 14], [east, 14], [east, 0]].map(([x, y]) => ({ lat: center[0] + y / 111320, lon: center[1] + x / (111320 * Math.cos((center[0] * Math.PI) / 180)) })) });
  for (let r = 0; r < n; r++) for (let c = 0; c < 80; c++) photo.set([165, 115, 95], (r * n + c) * 3);
  const palace = { ...way(1, -40, { building: "yes" }), official: { eaves: 12, rise: 5.3, shape: 5, color: "#b56b4e" } }, church = { ...way(2, -20, { building: "church" }), official: { eaves: 12, rise: 8, shape: 5, church: true } };
  const house = way(3, 0, { building: "house", height: "11.3" }), terrace = way(4, 32, { building: "house", height: "11.3" });
  lowRoofs([palace, church, house, terrace], { n, half, photo }, center);
  // The middle of the measured roof stays where it was.
  assert.deepEqual([palace.official.eaves, palace.official.rise], [14, 1.3]);
  assert.equal(church.official.rise, 8);
  assert.deepEqual([house.official.eaves + house.official.rise, house.official.shape], [11.3, 5]);
  assert.equal(terrace.official, undefined);
});

test("shade in the photo loses its blue, and sunlit ground keeps its color", async () => {
  const photo = await sharp(Buffer.from([45, 50, 80, 180, 150, 130]), { raw: { width: 2, height: 1, channels: 3 } }).png().toBuffer(), [r, g, b, ...sun] = await sharp(await warmShade(photo)).raw().toBuffer();
  assert.ok(Math.max(r, g, b) - Math.min(r, g, b) < 12 && r + g + b > 175, `${r} ${g} ${b}`);
  assert.deepEqual(sun, [180, 150, 130]);
});

test("a treetop is green, and a mast isn't", () => {
  const n = 6, photo = new Uint8Array(n * n * 3).fill(60), infrared = new Uint8Array(n * n * 3).fill(60);
  for (let r = 0; r < n; r++) infrared.fill(150, r * n * 3, (r * n + 3) * 3);
  const green = greenAt(photo, infrared, n);
  assert.ok(green(1, 3)); assert.ok(!green(4, 3)); assert.ok(green(0, 0));
  // Piazza della Signoria, and the Boboli Gardens.
  assert.ok(treeless(43.7694, 11.2556)); assert.ok(!treeless(43.7625, 11.2484));
});

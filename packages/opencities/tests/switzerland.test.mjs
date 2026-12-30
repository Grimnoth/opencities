import assert from "node:assert/strict";
import { test } from "node:test";
import { fromGrid, newest, roofColor, roofPaint, sizesOf, spotOf, swissPhotos, toGrid } from "../src/builder/switzerland.mjs";

test("a spot lands on the national grid where the survey office puts it, and comes back", () => {
  // From the office's own converter at geodesy.geo.admin.ch/reframe: the grid's origin in Bern, a spot in Ticino, and Zurich's old town.
  for (const [spot, at] of [[[46.951082818, 7.438632495], [2600000, 1200000]], [[46.0441306, 8.7304972], [2700000.01, 1100000.03]], [[47.37, 8.544], [2683488.377, 1247160.98]]]) {
    toGrid(...spot).forEach((v, i) => assert.ok(Math.abs(v - at[i]) < 0.1, `${v} is not ${at[i]}`));
    fromGrid(...at).forEach((v, i) => assert.ok(Math.abs(v - spot[i]) < 2e-6, `${v} is not ${spot[i]}`));
  }
});

const item = (year, square) => ({ id: `swissimage-dop10_${year}_${square}`, assets: Object.fromEntries(["0.1", "2"].map((cell) => [cell, { href: `https://example.test/${year}/${square}_${cell}_2056.tif` }])) });
test("each square kilometer uses its newest file, or the newest up to a year", () => {
  const list = [item(2019, "2683-1247"), item(2025, "2683-1247"), item(2022, "2683-1247"), item(2019, "2684-1247")];
  assert.deepEqual([...newest(list, "0.1")], [["2683-1247", { year: 2025, url: "https://example.test/2025/2683-1247_0.1_2056.tif" }], ["2684-1247", { year: 2019, url: "https://example.test/2019/2684-1247_0.1_2056.tif" }]]);
  assert.equal(newest(list, "0.1", 2023).get("2683-1247").year, 2022);
  assert.equal(newest(list, "0.1", 2010).size, 0);
});

/** The start of a file with two sizes of the picture, written the way the survey's are. */
function header() {
  const b = Buffer.alloc(1024), sizes = [[2000, 512], [1000, 512]];
  b.write("II", 0, "latin1"); b.writeUInt16LE(42, 2); b.writeUInt32LE(8, 4);
  let at = 8, more = 600;
  sizes.forEach(([wide, side], k) => {
    const many = Math.ceil(wide / side) ** 2, lists = [324, 325].map((tag, i) => { const p = more; for (let n = 0; n < many; n++) b.writeUInt32LE((i ? 100 : 5000) + n + k * 1000, p + n * 4); more += many * 4; return [tag, 4, many, p]; }), tags = [[256, 3, 1, wide], [259, 3, 1, 5], [322, 3, 1, side], ...lists];
    b.writeUInt16LE(tags.length, at);
    tags.forEach(([tag, type, n, v], i) => { const p = at + 2 + i * 12; b.writeUInt16LE(tag, p); b.writeUInt16LE(type, p + 2); b.writeUInt32LE(n, p + 4); if (type === 3) b.writeUInt16LE(v, p + 8); else b.writeUInt32LE(v, p + 8); });
    at += 2 + tags.length * 12;
    b.writeUInt32LE(k ? 0 : at + 4, at); at += 4;
  });
  return b;
}
test("the start of a file says where each size of the picture keeps its pieces", () => {
  const [fine, coarse] = sizesOf(header());
  assert.deepEqual([fine.wide, fine.side, fine.packing, fine.starts.length, fine.starts[1], fine.bytes[15], fine.cell], [2000, 512, 5, 16, 5001, 115, 1]);
  assert.deepEqual([coarse.wide, coarse.starts, coarse.cell], [1000, [6000, 6001, 6002, 6003], 2]);
  assert.throws(() => sizesOf(Buffer.from("MM\0*0000")), /another form/);
  assert.throws(() => sizesOf(header().subarray(0, 640)), /longer than expected/);
});

test("only a picture wider than 20 km comes from the satellite", async () => {
  const asked = [], read = swissPhotos((box, size) => (asked.push([box, size]), []));
  const { length } = await read([8.3, 47.2, 8.8, 47.5], 16);
  assert.ok(length > 0);
  assert.deepEqual(asked, [[[8.3, 47.2, 8.8, 47.5], 16]]);
});

test("fine ground is read by meters east and north of its center, and has nothing past its edge", () => {
  // Two rows of a quay at 408.2 m, above two rows of water at 405.9 m. One spot of the quay was never measured.
  const at = spotOf({ up: Int16Array.of(4082, 4082, 4082, -32768, 4082, 4082, 4082, 4082, 4059, 4059, 4059, 4059, 4059, 4059, 4059, 4059), n: 4, half: 2 });
  assert.deepEqual([at(-1.5, 0.5), at(0, -0.5), at(1.9, -1.9)], [408.2, 405.9, 405.9]);
  assert.deepEqual([at(1.5, 1.5), at(2.5, 0), at(0, -2.5)], [undefined, undefined, undefined]);
});

const red = (color) => { const [r, , b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)); return r - b; };
test("a slope of old brown tiles is clay, and gravel and slate stay gray", () => {
  // As measured in Zurich's photo of 2022: the Town Hall's old tiles, new red tiles, the station's flat roof and the opera's metal.
  assert.ok(red(roofColor([169, 165, 149])) > 15);
  assert.ok(red(roofColor([170, 110, 85])) > red(roofColor([169, 165, 149])));
  assert.ok(Math.abs(red(roofColor([169, 165, 152], false))) < 8);
  for (const gray of [[143, 145, 147], [134, 138, 140]]) assert.ok(Math.abs(red(roofColor(gray))) < 12);
});

test("skylights don't make a clay roof gray, and a flat roof needs more than a warm tint", () => {
  const n = 10, photo = new Uint8Array(n * n * 3), spots = [];
  for (let k = 0; k < n * n; k++) { photo.set(k % 3 ? [150, 144, 130] : [200, 205, 215], k * 3); spots.push([k % n, Math.floor(k / n), 100 + (k % n) * 5]); }
  assert.ok(red(roofPaint(photo, n)(spots)) > 15);
  assert.ok(Math.abs(red(roofPaint(photo, n)(spots.map(([c, r]) => [c, r, 100])))) < 8);
});

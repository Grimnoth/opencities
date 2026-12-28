import assert from "node:assert/strict";
import { test } from "node:test";
import { PIECE, settled, sheetOf, sizesOf, toAtlas } from "../src/builder/canada.mjs";
import { EMPTY, treesIn } from "../src/builder/scotland.mjs";

test("a spot lands where PROJ puts it on Canada's atlas grid", () => {
  for (const [spot, at] of [[[47.5668, -52.70775], [2970173.29, 865688.03]], [[49.2827, -123.1207], [-1977819.54, 475889.53]], [[62.454, -114.3718], [-954914.25, 1616319.09]]]) toAtlas(...spot).forEach((v, i) => assert.ok(Math.abs(v - at[i]) < 0.01, `${v} is not ${at[i]}`));
});

test("each square of 500 km has its own file, and the country's edges use the one beside them", () => {
  assert.equal(sheetOf(2970173, 865688), "11_4");
  assert.equal(sheetOf(-1977820, 475890), "2_3");
  assert.equal(sheetOf(-954914, 1616319), "4_6");
  assert.equal(sheetOf(3010000, 900000), "11_4");
  assert.equal(sheetOf(-200000, -20000), "5_3");
});

/** The start of a file with two sizes of the picture, written the way the survey's are. */
function header({ packing = 5 } = {}) {
  const b = Buffer.alloc(1024), long = (at, v) => b.writeBigUInt64LE(BigInt(v), at), TIE = 900;
  b.write("II", 0, "latin1"); b.writeUInt16LE(43, 2); b.writeUInt16LE(8, 4); long(8, 16);
  let at = 16;
  [[550_000, 500_000], [275_000, 250_000]].forEach(([wide, high], k) => {
    const tags = [[256, 4, wide], [257, 4, high], [258, 3, 32], [259, 3, packing], [322, 3, PIECE], [323, 3, PIECE], [324, 16, 5000 + k], [325, 16, 9000 + k], ...(k ? [] : [[33922, 12, TIE]])];
    long(at, tags.length);
    tags.forEach(([tag, type, v], i) => { const p = at + 8 + i * 20; b.writeUInt16LE(tag, p); b.writeUInt16LE(type, p + 2); long(p + 4, tag === 33922 ? 6 : 1); if (type === 3) b.writeUInt16LE(v, p + 12); else if (type === 4) b.writeUInt32LE(v, p + 12); else long(p + 12, v); });
    at += 8 + tags.length * 20;
    long(at, k ? 0 : at + 8); at += 8;
  });
  b.writeDoubleLE(2_500_000, TIE + 24); b.writeDoubleLE(1_000_000, TIE + 32);
  return b;
}

test("the start of a file says where each size of the picture keeps its pieces", () => {
  const [fine, coarse] = sizesOf(header());
  assert.deepEqual(fine, { wide: 550_000, high: 500_000, across: 1075, starts: 5000, bytes: 9000, cell: 1, west: 2_500_000, top: 1_000_000 });
  assert.deepEqual([coarse.cell, coarse.across, coarse.starts, coarse.west, coarse.top], [2, 538, 5001, 2_500_000, 1_000_000]);
  assert.throws(() => sizesOf(header({ packing: 8 })), /another form/);
});

test("a crown is a tree where the scan has one, a roof is not, and nothing stands where it has nothing", () => {
  const n = 60, up = Int16Array.from({ length: n * n }, (_, k) => {
    const x = k % n, y = Math.floor(k / n), away = Math.hypot(x - 15, y - 15);
    if (away < 5) return Math.round(90 - away * 6 + ((x * 7 + y * 13) % 5) * 9);
    return x > 35 && x < 50 && y > 35 && y < 50 ? 60 + Math.min(x - 35, 50 - x) * 6 : x > 55 ? EMPTY : 0;
  }), trees = treesIn({ up, n, half: n / 2 }, [47.5668, -52.70775]);
  assert.ok(trees.length >= 1 && trees.every((t) => t.lat > 47.5668 && t.lon < -52.70775 && t.tall > 6), JSON.stringify(trees));
});

test("outlines from other photos land on the roofs, each neighborhood by its own shift", () => {
  const half = 1500, n = half * 2, up = new Int16Array(n * n), center = [47.5, -52.7], kx = 111320 * Math.cos((center[0] * Math.PI) / 180), pieces = [];
  // Two neighborhoods of houses 5 m high. The outlines of the first lie 2.5 m too far east, those of the second 2 m too far north.
  for (const [x0, y0, east, north] of [[-1100, 100, 2.5, 0], [200, 100, 0, 2]]) for (let i = 0; i < 60; i++) {
    const x = x0 + (i % 10) * 30, y = y0 + Math.floor(i / 10) * 30;
    for (let r = half - y - 9; r < half - y; r++) up.fill(50, r * n + x + half, r * n + x + half + 13);
    pieces.push({ m: i, off: [x, y], ring: [[x, y], [x + 13, y], [x + 13, y + 9], [x, y + 9]].map(([a, b]) => [center[1] + (a + east) / kx, center[0] + (b + north) / 111320]) });
  }
  const moved = settled(pieces, { up, n, half }, center);
  assert.equal(moved.length, 120);
  for (const { m, off, ring } of moved) { const [x, y] = [(ring[0][0] - center[1]) * kx, (ring[0][1] - center[0]) * 111320]; assert.ok(m >= 0 && Math.abs(x - off[0]) <= 0.6 && Math.abs(y - off[1]) <= 0.6, `${x} and ${y} are not ${off}`); }
});

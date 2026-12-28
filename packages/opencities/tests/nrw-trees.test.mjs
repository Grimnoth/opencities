import assert from "node:assert/strict";
import { test } from "node:test";
import { gridOf, isTree, KEPT, readHeights, treetopsOf, withoutMasts, withoutTwins } from "../src/builder/nrw-trees.mjs";
import { onRoads, standing, within } from "../src/builder/standing.mjs";

const GROUND = 80, N = 2000;
/** A flat square kilometer with a point every meter, and whatever stands on it. A crown is a cone of twigs: every pulse has three echoes. */
function scan(...things) {
  const points = [];
  for (let x = 0.5; x < 1000; x++) for (let y = 0.5; y < 1000; y++) points.push([x, y, GROUND, 2, 1]);
  for (const thing of things) points.push(...thing);
  return gridOf(points.length, (on) => points.forEach((p) => on(...p)));
}
const crown = (x, y, tall, wide = 3) => { const out = []; for (let i = -wide; i <= wide; i += 0.3) for (let j = -wide; j <= wide; j += 0.3) if (Math.hypot(i, j) < wide) out.push([x + i, y + j, GROUND + tall - Math.hypot(i, j), 1, 3]); return out; };
const roof = (x, y, tall, echoes = 1) => { const out = []; for (let i = 0; i < 12; i += 0.4) for (let j = 0; j < 10; j += 0.4) out.push([x + i, y + j, GROUND + tall, 20, echoes]); return out; };
const list = (tops) => Array.from({ length: tops.length / KEPT }, (_, i) => [...tops.subarray(i * KEPT, (i + 1) * KEPT)]);

test("trees are found where they stand, with their height, and roofs are not", () => {
  const found = list(treetopsOf(scan(crown(200, 300, 12), crown(210, 300, 8), roof(400, 400, 7), crown(600, 100, 2.8)))).filter(isTree);
  assert.equal(found.length, 2);
  for (const [x, y, tall] of [[200, 300, 12], [210, 300, 8]]) {
    const one = found.find((t) => Math.hypot(t[0] / 10 - x, t[1] / 10 - y) < 1);
    assert.ok(one && Math.abs(one[2] / 10 - tall) < 0.4, `a tree at ${x}, ${y}`);
  }
});

test("what is gone in summer isn't a tree, such as wires over a field", () => {
  const summer = new Float32Array(N * N).fill(-9999), points = scan(crown(200, 300, 12), crown(300, 300, 5));
  for (let r = 1390; r < 1410; r++) for (let c = 390; c < 410; c++) summer[r * N + c] = 11.5;
  const found = list(treetopsOf(points, summer)).filter(isTree);
  assert.deepEqual(found.map((t) => Math.round(t[0] / 100)), [20]);
});

test("the edge of a roof isn't a tree", () => {
  assert.equal(isTree([0, 0, 70, 70, 24, 20]), false);
  assert.equal(isTree([0, 0, 70, 70, 40, 5]), true);
  assert.equal(isTree([0, 0, 70, 70, 12, 0]), false);
});

test("a height model is read row by row, and another kind of picture is refused", () => {
  const rows = 2000, body = 8 + N * N * 4, tags = [[256, 3, 1, N], [257, 3, 1, N], [258, 3, 1, 32], [259, 3, 1, 1], [273, 4, rows, body], [278, 3, 1, 1], [339, 3, 1, 3]], b = Buffer.alloc(body + rows * 4 + 2 + tags.length * 12 + 4), at = body + rows * 4;
  b.write("II", 0, "latin1"); b.writeUInt16LE(42, 2); b.writeUInt32LE(at, 4);
  for (let r = 0; r < rows; r++) b.writeUInt32LE(8 + r * N * 4, body + r * 4);
  b.writeFloatLE(7.25, 8 + (3 * N + 5) * 4);
  b.writeUInt16LE(tags.length, at);
  tags.forEach(([tag, kind, count, value], i) => { const p = at + 2 + i * 12; b.writeUInt16LE(tag, p); b.writeUInt16LE(kind, p + 2); b.writeUInt32LE(count, p + 4); if (kind === 3) b.writeUInt16LE(value, p + 8); else b.writeUInt32LE(value, p + 8); });
  assert.equal(readHeights(b)[3 * N + 5], 7.25);
  b.writeUInt16LE(5, at + 2 + 3 * 12 + 8);
  assert.throws(() => readHeights(b), /another form/);
});

test("a crown on the edge of two files is one tree, the taller one", () => {
  assert.deepEqual(withoutTwins([[999.5, 10, 8], [1000.5, 10, 9], [1004, 10, 7]]), [[1000.5, 10, 9], [1004, 10, 7]]);
});

const square = (x, y, w) => [[x, y], [x + w, y], [x + w, y + w], [x, y + w]];
test("a pylon alone in a field isn't a tree, and an old oak or a tall wood is", () => {
  const pylon = [[0, 0, 39], [6, 0, 24]], oak = [[500, 0, 22]], wood = [[900, 0, 32], [908, 0, 30], [900, 12, 28]];
  assert.deepEqual(withoutMasts([...pylon, ...oak, ...wood]), [[6, 0, 24], ...oak, ...wood]);
});

test("no tree stands in a house or on a street", () => {
  const house = within([square(0, 0, 20), square(100, 0, 20)]), street = onRoads([[6, [[0, 50], [200, 50]]]]);
  assert.deepEqual([[10, 10], [110, 5], [50, 10]].map(house), [true, true, false]);
  assert.deepEqual([[100, 50], [100, 56], [100, 58], [300, 50]].map(street), [true, true, false, false]);
});

test("no tree stands in a house or on a road, and a small one under a big crown is left out", () => {
  const house = within([[[-10, -10], [10, -10], [10, 10], [-10, 10]]]), street = onRoads([[6, [[100, -500], [100, 500]]]]);
  const all = [[0, 0, 9], [104, 0, 9], [30, 1, 8], [500, 500, 20], [505, 500, 6], [560, 500, 6]];
  assert.deepEqual(standing(all, { room: 10, closed: (q) => house(q) || street(q), away: () => 0 }), [[500, 500, 20], [30, 1, 8], [560, 500, 6]]);
});

test("a wood gets thinner evenly when a map has no room, and single trees stay", () => {
  const wood = Array.from({ length: 2500 }, (_, i) => [(i % 50) * 12, Math.floor(i / 50) * 12, 20 + (i % 7) / 10]), garden = [[5000, 5000, 6], [5100, 5000, 7]];
  const kept = standing([...wood, ...garden], { room: 600, closed: () => false, away: () => 0 }), parts = [0, 0, 0, 0];
  for (const [x, y] of kept) if (x < 1000) parts[(x < 294 ? 0 : 1) + (y < 294 ? 0 : 2)]++;
  assert.ok(kept.length <= 600 && kept.length > 400, `${kept.length} are left`);
  assert.ok(Math.min(...parts) > Math.max(...parts) * 0.7, `the quarters hold ${parts}`);
  assert.equal(kept.filter(([x]) => x > 1000).length, 2);
});

test("far from where people look, trees stand further apart and small ones are left out", () => {
  const all = [0, 12000].flatMap((x) => Array.from({ length: 900 }, (_, i) => [x + (i % 30) * 10, Math.floor(i / 30) * 10, 12])), away = ([x]) => (x < 6000 ? 0 : 6000);
  const kept = standing([...all, [0, 5000, 5], [12000, 5000, 5]], { room: 5000, closed: () => false, away });
  assert.ok(kept.filter(([x]) => x < 6000).length > kept.filter(([x]) => x > 6000).length * 2);
  assert.deepEqual(kept.filter((t) => t[2] === 5), [[0, 5000, 5]]);
});

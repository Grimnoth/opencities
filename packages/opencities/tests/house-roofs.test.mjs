import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { partGeometry, pitched, ROOF } from "../src/engine/parts.ts";
import { tilesOf } from "../src/engine/house-roofs.ts";
import { cut } from "../src/engine/squares.ts";

const look = JSON.parse(readFileSync(new URL("../../../places/br/sao-paulo/style.json", import.meta.url), "utf8")), usual = { ...look, clay: undefined }, tiles = tilesOf(look);
const houses = Array.from({ length: 256 }, (_, i) => {
  const x = i % 16 * 38, y = (i >> 4) * 37, width = i % 3 ? 12 : 22;
  return ["w" + (73415 + i), 8, x, y, x + 27, y, x + 27, y + width, x, y + width];
});
/** Every corner, as where it is and what its wall or roof says. */
const corners = (parts, style = look) => { const g = partGeometry(parts, () => 0, () => 0, style), [p, w] = ["position", "aWall"].map((k) => g.attributes[k].array); return Array.from({ length: p.length / 3 }, (_, i) => ({ x: p[i * 3], up: p[i * 3 + 1], y: -p[i * 3 + 2], u: w[i * 2], v: w[i * 2 + 1] })); };
const least = (list, k) => Math.min(...list.map((c) => c[k])), most = (list, k) => Math.max(...list.map((c) => c[k]));

test("only small low houses get the clay shapes, on the same outline and walls, and never higher than the usual roof", () => {
  const bigger = houses.map(([id, , ...ring]) => [id, 18, ...ring]);
  assert.deepEqual(pitched(bigger, tiles), pitched(bigger, usual.tiles));
  // Narrow houses, where a clay pitch would round up past the usual roof.
  const narrow = houses.map(([id, , x, y], i) => { const w = 10 + (i % 5); return [id, 16, x, y, x + 27, y, x + 27, y + w, x, y + w]; });
  for (const rows of [houses, narrow]) {
    const basic = pitched(rows, usual.tiles), actual = pitched(rows, tiles);
    assert.deepEqual([actual.flat, actual.numbers], [basic.flat, basic.numbers]);
    actual.tiled.forEach((p, i) => {
      const before = basic.tiled[i];
      assert.deepEqual(p.slice(8), before.slice(8));
      assert.equal(p[0] - p[3], before[0] - before[3]);
      assert.ok(p[3] >= 1 && p[0] <= before[0]);
    });
  }
  const { tiled } = pitched(houses, tiles);
  assert.deepEqual(new Set(tiled.map((p) => p[2])), new Set([ROOF.point, ROOF.gable, ROOF.slope]));
  assert.deepEqual(new Set(tiled.map((p) => p[7])), new Set(look.clay));
});

test("a style with a plain list of colors keeps the usual peaked roof", () => {
  const [ring, count] = [[0, 0, 20, 0, 20, 16, 0, 16], 40], { flat, tiled, numbers } = pitched(Array.from({ length: count }, (_, i) => ["w" + i, 8, ...ring]), ["#111111"]);
  assert.equal(flat.length + tiled.length, count);
  assert.equal(numbers.length, flat.length);
  for (const p of tiled) assert.deepEqual(p.slice(0, 8), [11, 0, ROOF.point, 3, 0, 0, "", "#111111"]);
});

test("each clay shape has eaves, rows of tiles down its slope and walls that meet it", () => {
  const { tiled } = pitched(houses, tiles);
  for (const kind of [ROOF.point, ROOF.gable, ROOF.slope]) {
    const part = tiled.find((p) => p[2] === kind && p[3] >= 2), all = corners([part]), roofs = all.filter((c) => c.v < 0), walls = all.filter((c) => c.v >= 0);
    const xs = part.slice(10).filter((_, i) => !(i % 2)).map((v) => v / 2), ys = part.slice(10).filter((_, i) => i % 2).map((v) => v / 2), top = part[0] / 2, eaves = (part[0] - part[3]) / 2;
    assert.ok(Math.min(...xs) - least(roofs, "x") > 0.1 || Math.min(...ys) - least(roofs, "y") > 0.1, `roof ${kind} has no eaves`);
    assert.ok(most(all, "up") <= top + 1e-4 && least(roofs, "up") < eaves);
    const [low, high] = [least(roofs, "up"), most(roofs, "up")];
    for (const c of roofs) assert.ok(Math.abs(c.u - (high - c.up)) < 1e-3 && Math.abs(-1 - c.v - (c.up - low)) < 1e-3);
    const above = (x, y) => most(walls.filter((c) => Math.hypot(c.x - x, c.y - y) < 1e-3), "up"), tops = xs.map((x, i) => above(x, ys[i])).sort((a, b) => a - b);
    const wanted = kind === ROOF.slope ? [eaves, eaves, top, top] : [eaves, eaves, eaves, eaves];
    tops.forEach((up, i) => assert.ok(Math.abs(up - wanted[i]) < 0.1, `roof ${kind}: ${tops} instead of ${wanted}`));
    if (kind === ROOF.gable) assert.ok(top - most(walls, "up") < 0.1);
  }
});

test("local and streamed houses get the same roofs", () => {
  const data = { buildings: houses, reach: 2000 }, center = [-23.906, -46.705];
  const parts = (style, stream) => [...cut(data, center, tilesOf(style), () => 0, stream).rows.values()].flatMap((q) => q.t).sort((a, b) => a[8] - b[8]);
  assert.deepEqual(parts(look, false), parts(JSON.parse(JSON.stringify(look)), true));
});

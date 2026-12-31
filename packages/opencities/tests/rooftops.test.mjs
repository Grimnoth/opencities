import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { cornersOf } from "../src/engine/corners.ts";
import { groundOf } from "../src/engine/hills.ts";
import { partGeometry } from "../src/engine/parts.ts";
import { furnishes, furnishRoofs, holds, plantOf } from "../src/engine/rooftops.ts";
import { lookOf } from "../src/engine/styles.ts";

const ground = groundOf(undefined), look = lookOf({ style: "city", id: "kr/seoul" });
const outline = (x, y, wide, deep) => [x, y, x + wide, y, x + wide, y + deep, x, y + deep].map((v) => v * 2);
/** Forty rows of forty houses, 12 by 10 m and about 12 m high. */
const town = { b: Array.from({ length: 1600 }, (_, i) => [i, 0, 20 + (i % 9), ...outline((i % 40) * 14 - 280, Math.floor(i / 40) * 12 - 240, 12, 10)]), p: [], t: [] };
const run = (rows, x = 0, z = 0, usual, stood, panels) => {
  const mesh = cornersOf({ position: 3, normal: 3, aWall: 2, aBuild: 4, aPaint: 3 }), steps = furnishRoofs(mesh, rows, ground, x, z, look, usual, stood, panels);
  let step, longest = 0;
  do { const at = performance.now(); step = steps.next(); longest = Math.max(longest, performance.now() - at); } while (!step.done);
  return { drew: step.value, g: step.value ? mesh.done() : null, longest };
};

test("roofs get the same things on every visit", () => {
  const a = run([town]).g, b = run([town]).g;
  assert.deepEqual(a.attributes.position.array, b.attributes.position.array);
  assert.ok(a.attributes.position.array.every(Number.isFinite));
});
test("a roof with solar panels keeps only its edge, on plain and on detailed buildings", () => {
  const ring = outline(0, 0, 60, 40), tops = (g) => { const p = g.attributes.position; let high = 0; for (let i = 0; i < p.count; i++) high = Math.max(high, p.getY(i)); return high; };
  for (const rows of [{ b: [[7, "w1", 60, ...ring]], p: [], t: [] }, { b: [], p: [[60, 0, 0, 1, 0, 0, "", "", 7, "w1", ...ring]], t: [] }]) {
    const bare = run([rows]), sunny = run([rows], 0, 0, undefined, undefined, new Set([7]));
    assert.ok(tops(bare.g) > 30.5, `${tops(bare.g)}`);
    assert.ok(!sunny.g || tops(sunny.g) < 30.1);
  }
});
test("everything stays on its own roof", () => {
  const ring = outline(0, 0, 12, 10), { g } = run([{ b: Array.from({ length: 300 }, (_, i) => [i, 0, 24, ...ring]), p: [], t: [] }]), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), -p.getZ(i)];
    assert.ok(x > -0.01 && x < 12.01 && z > -0.01 && z < 10.01, `${x}, ${z} is off the roof`);
    assert.ok(y > 10.9 && y < 18, `${y} m is not on a roof 11 m high`);
  }
});
test("the number of pieces has a limit, and far roofs get none", () => {
  const { g } = run([town]);
  assert.ok(g.index.count / 6 <= 9200, `${g.index.count / 6} pieces`);
  assert.equal(run([town], 3000, 0).drew, false);
});
test("large roofs keep their lift housing and air handlers inside the edge", () => {
  const ring = [[0, 0], [60, 0], [60, 40], [0, 40]].map(([x, y]) => new THREE.Vector2(x, y)), { boxes } = plantOf(7, ring, 2400, 30);
  assert.ok(boxes.length > 1);
  for (const [x, y] of boxes) assert.ok(holds(ring, x, y));
  assert.equal(plantOf(7, ring, 2400, 30, false).boxes.length, 1);
  assert.equal(plantOf(7, ring, 200, 30).boxes.length, 0);
});

test("a sloped roof without a recorded color gets the local tiles, never the paint of flat roofs", () => {
  const box = [0, 0, 40, 0, 40, 30, 0, 30];
  const tiles = look.tiles.map((c) => new THREE.Color(c).toArray().map((v) => v.toFixed(3)).join());
  const paints = (roof, wall, color, style, high = 12, group = 7) => {
    const { aPaint, normal } = partGeometry([[high, 0, roof, 4, 0, 0, wall, color, group, "w1", ...box]], () => 0, ground, style).attributes, out = new Set();
    for (let i = 0; i < aPaint.count; i++) if (normal.getY(i) > 0.2) out.add([aPaint.getX(i), aPaint.getY(i), aPaint.getZ(i)].map((v) => v.toFixed(3)).join());
    return [...out];
  };
  const [own, ...more] = paints(3, "", "", look);
  assert.ok(tiles.includes(own) && !more.length);
  // Low houses differ, but temples and towers all get the plainest.
  const many = (high) => new Set(Array.from({ length: 40 }, (_, i) => paints(1, "", "", look, high, i + 1)[0]));
  assert.equal(many(20).size, tiles.length);
  assert.deepEqual([...many(60)], [tiles[0]]);
  // A flat roof takes the paint in the shader, and so do places without roofs of their own.
  assert.deepEqual(paints(0, "", "", look), ["-1.000,-1.000,-1.000"]);
  assert.deepEqual(paints(3, "", "", lookOf({ id: "us/boston", style: "city" })), ["-1.000,-1.000,-1.000"]);
  // A recorded color always wins.
  assert.ok(!tiles.includes(paints(3, "", "#ff0000", look)[0]));
});

/** A detailed house: its height and base in meters, its roof kind and its look, then its outline. */
const section = (top, base, ring, { group = 7, roof = 0, look: own = 0, id = "w1" } = {}) => [top * 2, base * 2, roof, 0, 0, own, "", "", group, id, ...ring];
const spots = ({ g }) => { const p = g.attributes.position; return Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), -p.getZ(i)]); };

test("detailed buildings get things on every bare flat section, and none inside a higher one", () => {
  let low = 0, high = 0;
  for (let group = 1; group < 60; group++) {
    const drawn = run([{ b: [], p: [section(12, 0, outline(0, 0, 40, 30), { group }), section(30, 12, outline(0, 0, 20, 30), { group })], t: [] }]);
    for (const [x, y, z] of spots(drawn)) {
      assert.ok(x > -0.01 && x < 40.01 && z > -0.01 && z < 30.01, `${x}, ${z} is off the roof`);
      if (y < 28.9) { low++; assert.ok(x > 19.6, `${x}, ${y}, ${z} is inside the higher part`); } else { high++; assert.ok(x < 20.01); }
    }
  }
  assert.ok(low > 1000 && high > 1000);
});
test("a contributor's roof, a plain wall, a lift housing and a church stay as they are", () => {
  const ring = outline(0, 0, 20, 20), one = (p, usual) => run([{ b: [], p: [p], t: [] }], 0, 0, usual).drew;
  assert.equal(one(section(20, 0, ring)), true);
  assert.equal(one(section(20, 0, ring, { group: 1_000_123 })), false);
  assert.equal(one(section(20, 0, ring, { look: 3 })), false);
  assert.equal(one(section(20, 0, ring, { roof: 3 })), false);
  assert.equal(one(section(24, 20, outline(0, 0, 9, 9))), false);
  assert.equal(one(section(20, 0, ring), (id) => id !== "w1"), false);
  assert.equal(run([{ b: [[1, "w1", 40, ...ring]], p: [], t: [] }], 0, 0, () => false).drew, false);
  assert.deepEqual(["church", "tower", "apartments", undefined].map(furnishes), [false, false, true, true]);
});
test("nothing stands in what a famous city's roofs have already", () => {
  for (let group = 1; group < 60; group++) {
    const part = section(20, 0, outline(0, 0, 24, 24), { group }), { g, drew } = run([{ b: [], p: [part], t: [] }], 0, 0, undefined, new Map([[part, { housed: true, taken: [[12, 12, 7]] }]]));
    if (drew) for (const [x, , z] of spots({ g })) assert.ok(Math.hypot(x - 12, z - 12) > 6.5, `${x}, ${z} is in the housing`);
  }
});
test("many detailed buildings stay within the same limit, in short steps", () => {
  const p = Array.from({ length: 1600 }, (_, i) => section(10 + (i % 9), 0, outline((i % 40) * 14 - 280, Math.floor(i / 40) * 12 - 240, 12, 10), { group: i + 1 }));
  assert.ok(run([{ ...town, p }]).g.index.count / 6 <= 9200);
});

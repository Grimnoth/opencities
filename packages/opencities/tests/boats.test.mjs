import assert from "node:assert/strict";
import test from "node:test";
import { Vector3 } from "three";
import { boatsOf } from "../src/builder/boats.mjs";
import { piersFrom } from "../src/builder/piers.mjs";
import { BOATS } from "../src/engine/boat-kinds.mjs";
import { boatShape } from "../src/engine/boat-shapes.ts";
import { aboard, buildBoats } from "../src/engine/boats.ts";

const place = { center: [21.28, -157.84], reach: 1000 }, KX = 111320 * Math.cos((21.28 * Math.PI) / 180);
const at = ([east, north]) => ({ lat: 21.28 + north / 111320, lon: -157.84 + east / KX });
const way = (id, tags, points) => ({ type: "way", id, tags, geometry: points.map(at) });
const dock = (id, points) => way(id, { man_made: "pier", floating: "yes" }, points);
const marina = way(99, { leisure: "marina" }, [[-50, -50], [250, -50], [250, 50], [-50, 50], [-50, -50]]);
/** Water from 400 m west to 400 m east, in the half meters of a map. */
const sea = { inland: true, water: [[-800, -800, 800, -800, 800, 800, -800, 800]] };
const comb = [marina, dock(1, [[0, 0], [100, 0]]), ...[0, 1, 2, 3, 4, 5].map((i) => dock(10 + i, [[10 + i * 16, 0], [10 + i * 16, 12]]))];
const boats = (list, scene = sea) => boatsOf(piersFrom(list, place), scene, place);
/** The four corners of a boat, in meters. */
const corners = ([x, y, turn, l, kind]) => { const a = (turn * Math.PI) / 180, u = [Math.cos(a), Math.sin(a)], long = l / 20, wide = long * BOATS[kind].wide; return [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [x / 10 + u[0] * i * long - u[1] * j * wide, y / 10 + u[1] * i * long + u[0] * j * wide]); };
const apart = (a, b) => [a, b].some((r) => [0, 1].some((i) => { const n = [r[i + 1][1] - r[i][1], r[i][0] - r[i + 1][0]], on = (q) => q.map((p) => p[0] * n[0] + p[1] * n[1]), [p, q] = [on(a), on(b)]; return Math.max(...p) <= Math.min(...q) || Math.max(...q) <= Math.min(...p); }));

test("boats lie along the fingers and at right angles to the main dock, and none touch", () => {
  const all = boats(comb), fingers = all.filter((b) => b[1] > 0), stern = all.filter((b) => b[1] < 0);
  assert.ok(fingers.length >= 6 && stern.length >= 8, `${fingers.length} and ${stern.length}`);
  for (const [, , turn] of all) assert.ok([90, 270].includes(turn), String(turn));
  const shapes = all.map(corners);
  shapes.forEach((a, i) => shapes.slice(i + 1).forEach((b) => assert.ok(apart(a, b))));
  for (const s of shapes) { assert.ok(apart(s, [[0, -1.1], [100, -1.1], [100, 1.1], [0, 1.1]])); for (let i = 0; i < 6; i++) assert.ok(apart(s, [[10 + i * 16 - 0.6, 0], [10 + i * 16 + 0.6, 0], [10 + i * 16 + 0.6, 12], [10 + i * 16 - 0.6, 12]])); }
});
test("they are the same on every visit", () => assert.deepEqual(boats(comb), boats(comb)));
test("there are none outside a marina, on land, on an island or in a house", () => {
  assert.equal(boats(comb.slice(1)).length, 0);
  assert.equal(boats(comb, { inland: true, water: [] }).length, 0);
  assert.equal(boats(comb, { ...sea, islands: sea.water }).length, 0);
  assert.equal(boats(comb, { ...sea, buildings: [["w1", 5, -100, -100, 500, -100, 500, 100, -100, 100]] }).length, 0);
  // By the sea, everything that isn't land is water.
  assert.ok(boats(comb, { water: [], land: [[2000, 2000, 2200, 2000, 2200, 2200]] }).length > 0);
  assert.equal(boats(comb, { water: [], land: sea.water }).length, 0);
});
test("a dock drawn as an outline has boats on its outer side only", () => {
  const all = boats([marina, dock(1, [[0, 0], [100, 0], [100, 3], [0, 3], [0, 0]])]);
  assert.ok(all.length > 10);
  for (const b of all) assert.ok(corners(b).every(([, y]) => y < 0) || corners(b).every(([, y]) => y > 3));
});
test("someone can step onto a boat, and it points the way it says", () => {
  const top = aboard({ boats: [[0, 0, 90, 100, 2, 1]] }, () => 0);
  assert.ok(top(0, -4) > 1 && top(0, 4) > 1);
  for (const [x, z] of [[4, 0], [0, -6], [0, 6], [1.7, -4.8]]) assert.equal(top(x, z), -Infinity);
});
test("every kind is a light shape about 1 m long, and all boats are drawn", () => {
  for (const { name, wide } of BOATS) {
    for (const fine of [false, true]) {
      const g = boatShape(name, false, fine); g.computeBoundingBox();
      const { min, max } = g.boundingBox, count = g.attributes.position.count / 3;
      assert.ok(Math.abs(max.z - min.z - 1) < 0.1 && Math.abs(max.x - min.x - wide) < 0.045, `${name} ${max.z - min.z} ${max.x - min.x}`);
      assert.ok(count < (fine ? 6000 : 200), `${name} ${count}`);
      assert.ok(g.attributes.normal.array.every(Number.isFinite), name);
    }
  }
  const list = boats(comb), made = buildBoats({ boats: list }, () => 0, { defines: {}, uniforms: {} }), hulls = made.group.children.filter((m) => m.geometry.attributes.position.array.some((v, i) => i % 3 === 1 && v < 0));
  assert.equal(hulls.reduce((n, m) => n + m.count, 0), list.length);
  const hill = (x, z) => Math.max(0, 5 - Math.hypot(x - 20, z) / 5);
  assert.equal(buildBoats({ boats: [[200, 0, 0, 100, 0, 1]] }, hill, { defines: {}, uniforms: {} }).group.children.length, 0);
  // Beside a dock, the nearest boats are drawn once more with their detail, and only those.
  const before = made.group.children.length;
  made.follow(500, new Vector3(0, 400, 300)); assert.equal(made.group.children.length, before);
  made.follow(60, new Vector3(0, 2, 0));
  assert.equal(made.group.children.slice(before).filter((m) => m.count && m.geometry.attributes.position.array.some((v, i) => i % 3 === 1 && v < 0)).reduce((n, m) => n + m.count, 0), list.filter(([x, y]) => Math.hypot(x / 10, 2, y / 10) < 83).length);
  made.follow(9000); assert.equal(made.group.visible, false);
  made.dispose();
});

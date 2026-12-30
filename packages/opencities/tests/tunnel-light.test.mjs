import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { deckGeometry } from "../src/engine/hills.ts";
import { darkens, daylightAt, tubesOf, tunnelLight } from "../src/engine/tunnel-light.ts";

const bore = (from, to) => ({ from, to, width: 16, levels: [0] });
const car = (x, z = 0, y = 0) => ({ x, y, z, sin: 1, cos: 0, pitch: 0, long: 2 });

test("daylight fades from both mouths, and only inside", () => {
  const tubes = tubesOf([bore([0, 0, 10], [400, 0, 18])]), day = (x, y, z = 0) => daylightAt(tubes, x, y, z).day;
  assert.equal(day(-5, 11), 1);
  assert.ok(day(5, 11) > 0.5 && day(20, 11) < 0.2 && day(200, 15) < 0.01);
  assert.ok(Math.abs(day(5, 11) - day(395, 19)) < 1e-9);
  assert.equal(day(200, 40), 1, "on the hill above");
  assert.equal(day(200, 15, 12), 1, "beside the tunnel");
});

test("no daylight enters where two pieces of one tunnel meet", () => {
  const tubes = tubesOf([bore([0, 0, 0], [70, 0, 0]), bore([70, 0, 0], [140, 5, 0])]);
  assert.ok(daylightAt(tubes, 69, 1, 0).day < 0.03);
  assert.ok(Math.abs(daylightAt(tubes, 69.9, 1, 0).day - daylightAt(tubes, 70.1, 1, 0).day) < 0.01);
});

test("a place without tunnels compiles nothing and looks at no cars", () => {
  const light = tunnelLight();
  assert.deepEqual(darkens(light.uniforms), {});
  light.follow(new THREE.Vector3(), [car(1)]);
  assert.equal(light.uniforms.uBeamCount.value, 0);
  light.dig([bore([0, 0, 0], [100, 0, 0])]);
  assert.deepEqual(darkens(light.uniforms), { TUNNELED: 1 });
});

test("the nearest headlights inside count, with one's own car first", () => {
  const light = tunnelLight();
  light.dig([bore([0, 0, 0], [300, 0, 0])]);
  light.own = car(52);
  light.follow(new THREE.Vector3(50, 2, 0), [car(60), car(70), car(80), car(90), car(100), car(110), car(60, 30), car(60, 0, 40)]);
  assert.equal(light.uniforms.uBeamCount.value, 5);
  assert.equal(light.uniforms.uBeams.value[0].x, 54);
  assert.ok(light.uniforms.uBeams.value.every((b) => b.z === 0 && b.w > 0 && b.w <= 1));
});

test("only the nearest tubes are drawn, and every one of them is known", () => {
  const light = tunnelLight(), all = Array.from({ length: 9 }, (_, i) => bore([i * 1000, 0, 0], [i * 1000 + 100, 0, 0]));
  light.dig(all);
  light.follow(new THREE.Vector3(8050, 2, 0), []);
  assert.equal(light.uniforms.uTubes.value, 4);
  assert.ok(light.uniforms.uTubeFrom.value.some((t) => t.x === 8000));
  assert.ok(light.at(50, 1, 0).day < 0.1);
});

test("the top of a raised road leans with it, so it is never drawn as an underside", () => {
  const g = deckGeometry([[14, 0, 0, 0, 200, 0, 10]], "#444444"), n = g.attributes.normal, w = g.attributes.aWall;
  const top = Array.from({ length: n.count }, (_, i) => i).filter((i) => w.getY(i) === -1);
  assert.ok(top.length);
  for (const i of top) assert.ok(n.getY(i) > 0.99 && n.getX(i) < -0.04);
});

test("only shapes that reach into a tunnel carry its light, and the shader looks no farther than its box", () => {
  const light = tunnelLight(), box = (x, y, z) => new THREE.Box3(new THREE.Vector3(x, y, z), new THREE.Vector3(x + 50, y + 5, z + 50));
  light.dig([bore([0, 0, 10], [400, 0, 18])]);
  assert.ok(light.reach(box(100, 10, -20)));
  assert.ok(!light.reach(box(100, 40, -20)), "on the hill above");
  assert.ok(!light.reach(box(100, 10, 60)), "beside the tunnel");
  assert.deepEqual(light.uniforms.uTubeBox.value.toArray(), [-16, -16, 416, 16]);
  for (const unused of light.uniforms.uTubeFrom.value.slice(1)) assert.ok(unused.y > 1e6);
});

test("no daylight comes through the wedge on the outer side of a bend", () => {
  const tubes = tubesOf([bore([0, 0, 0], [70, 0, 0]), bore([70, 0, 0], [139, 12, 0])]), day = (x, z) => daylightAt(tubes, x, 1, z).day;
  assert.ok(day(70.4, -7) < 0.03);
  assert.equal(day(-0.4, 0), 1, "before the first mouth");
});

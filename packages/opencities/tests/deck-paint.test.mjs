import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { deckPaint, stripsOf } from "../src/engine/explore/deck-paint.ts";
import { decksOf } from "../src/engine/hills.ts";
import { boxesOf } from "../src/engine/own-lines.ts";
import { marksOf } from "../src/engine/road-marks.ts";

const main = [12, -400, 0, 40, 0, 0, 40, 400, 40, 44], ramp = [7, 0, 0, 40, 100, -300, 4], path = [3, -400, 90, 40, 400, 90, 40];

test("raised roads get lines, and paths and models don't", () => {
  assert.equal(stripsOf([main, ramp, path]).length, 2);
  assert.equal(stripsOf([main, ramp], undefined, { 0: "model" }).length, 1);
});

test("one-way roads come from the list, or from their width where there is none", () => {
  assert.deepEqual(stripsOf([main, ramp], new Set([1])).map((s) => s.oneWay), [0, 1]);
  assert.deepEqual(stripsOf([[16, 0, 0, 40, 200, 0, 40], main]).map((s) => s.oneWay), [1, 0]);
});

test("the paint lies 3 cm over the road and ends 5 cm inside its edge, and its lines stop where a ramp joins", () => {
  const scene = new THREE.Scene(), paint = deckPaint(scene, [main, ramp], { defines: { PITS: 4, HILLS: 1 }, uniforms: {} }, marksOf("us/boston"));
  try {
    paint.follow(0, 0);
    const { position, aRoad } = paint.mesh.geometry.attributes, road = decksOf([main, ramp], "#333333")().getAttribute("position");
    assert.ok(paint.mesh.visible && !("PITS" in paint.mesh.material.defines) && paint.mesh.material.defines.HILLS === 1);
    assert.ok(position.array.every(Number.isFinite) && paint.mesh.geometry.index.array.every((i) => i < position.count));
    const free = Array.from({ length: aRoad.count }, (_, i) => aRoad.getZ(i) / 128);
    assert.ok(free.includes(6) && free.includes(99));
    // The first corner of the paint is 5 cm from a corner of the road below it.
    const [x, y, z] = [position.getX(0), position.getY(0), position.getZ(0)];
    const near = Array.from({ length: road.count }, (_, i) => Math.hypot(road.getX(i) - x, road.getY(i) - (y - 0.03), road.getZ(i) - z));
    assert.ok(Math.abs(Math.min(...near) - 0.05) < 0.01, String(Math.min(...near)));
    paint.follow(5000, 5000);
    assert.equal(paint.mesh.visible, false);
  } finally { paint.dispose(); }
  assert.equal(scene.children.length, 0);
});

test("ramps get asphalt but no lines, and roads that meet overlap a little", () => {
  const [a, b, ramp] = stripsOf([[12, 0, 0, 40, 200, 0, 40], [12, 200, 0, 40, 400, 60, 40], [7, 0, 300, 40, 200, 300, 40]]);
  assert.deepEqual([a.lined, b.lined, ramp.lined], [true, true, false]);
  assert.deepEqual([a.line[0].x, a.line[1].x, a.at[1]], [0, 100.5, 100.5]);
  assert.equal(b.at[0], -0.5);
  assert.equal(ramp.line[1].x, 100);
});

test("a bridge that paints its own lines gets asphalt only", () => {
  // Corners are east, up and north in decimeters, each as the change from the one before: a bridge 200 m long, askew.
  const box = [-1000, 0, -1100, 2000, 0, 2000, 0, 0, 200, -2000, 0, -2000], own = { name: "golden-gate-middle", corners: box }, other = { ...own, name: "some-bridge" };
  assert.equal(boxesOf([own, other]).length, 1);
  assert.equal(boxesOf([other]), undefined);
  const lines = (models) => {
    const paint = deckPaint(new THREE.Scene(), [[12, -400, -400, 40, 400, 400, 40]], { defines: {}, uniforms: {} }, marksOf("us/boston"), { ownLines: boxesOf(models) });
    try { paint.follow(0, 0); const { aRoad, position } = paint.mesh.geometry.attributes; return Array.from({ length: aRoad.count }, (_, i) => [Math.round((position.getX(i) + -position.getZ(i)) / 2), aRoad.getZ(i) / 128]); } finally { paint.dispose(); }
  };
  assert.ok(lines([other]).every(([, free]) => free === 99));
  const at = lines([own]);
  assert.ok(at.some(([, free]) => free === 6) && at.filter(([, free]) => free === 6).every(([spot]) => Math.abs(spot) <= 106));
  assert.ok(at.filter(([spot]) => Math.abs(spot) > 110).every(([, free]) => free === 99));
});

test("a piece that carries on from a one-way road is one-way too, up to the next junction", () => {
  const road = (from, to, width = 12) => [width, from, 0, 40, to, 0, 40], side = [12, 600, 0, 40, 600, 300, 40];
  assert.deepEqual(stripsOf([road(0, 200), road(200, 400), road(400, 600), road(600, 800), side], new Set([0])).map((s) => s.oneWay), [1, 1, 1, 0, 0]);
  assert.deepEqual(stripsOf([road(0, 200), road(200, 400, 9)], new Set([0])).map((s) => s.oneWay), [1, 0]);
});

test("the paint reaches the edge beside another raised road, and nowhere else", () => {
  // How far the paint reaches to each side of the first road, along it.
  const reach = (...decks) => {
    const paint = deckPaint(new THREE.Scene(), decks, { defines: {}, uniforms: {} }, marksOf("us/boston"));
    try { paint.follow(0, 0); const { position } = paint.mesh.geometry.attributes; return Array.from({ length: position.count }, (_, i) => [position.getX(i), -position.getZ(i)]).filter(([, n]) => Math.abs(n) < 6.82); } finally { paint.dispose(); }
  };
  const near = (value, wanted) => assert.ok(Math.abs(value - wanted) < 0.001, `${value}, not ${wanted}`), road = [12, -200, 0, 40, 200, 0, 40];
  // A road beside it along its eastern half, with both edges on one line.
  const beside = [12, 0, 27.2, 40, 200, 27.2, 40];
  for (const [x, north] of reach(road, beside)) near(Math.abs(north), north > 0 && x >= 0 && x <= 100 ? 6.8 : 6.75);
  // One that passes under it at a lower level, and one that only carries on.
  for (const [, north] of reach(road, [12, 0, 27.2, 36, 200, 27.2, 36])) near(Math.abs(north), 6.75);
  for (const [, north] of reach(road, [12, 200, 0, 40, 400, 0, 40])) near(Math.abs(north), 6.75);
});

test("the paint takes the light of a tunnel, in a place that has one", () => {
  const defines = (uTubes) => { const paint = deckPaint(new THREE.Scene(), [main], { defines: {}, uniforms: { uTubes: { value: uTubes } } }, marksOf("us/boston")); try { return paint.mesh.material.defines; } finally { paint.dispose(); } };
  assert.equal(defines(1).TUNNELED, 1);
  assert.ok(!("TUNNELED" in defines(0)));
});

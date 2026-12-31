import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { airfieldGeometry } from "../src/engine/airfield.ts";
import { groundOf } from "../src/engine/hills.ts";
import { isAirfield } from "../src/check.mjs";

test("pavement patches keep drawing order and restart their coordinates for each color", () => {
  const layers = [
    [0x123456, 4, 100, 200, 100, 0, 0, 100, -100, 0, 3, 0, 0, 100, 0, 0, 100],
    [0xffaa00, 3, -100, 0, 100, 0, 0, 100],
  ];
  const { attributes: { position, aPaint }, index } = airfieldGeometry(layers, (x, z) => x - z);
  assert.deepEqual([...index.array], [0, 1, 2, 0, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual([position.getX(4), position.getZ(4), position.getX(7)], [1, -3, -1]);
  assert.ok(Math.abs(position.getY(4) - 4.035) < 0.001);
  assert.deepEqual([...aPaint.array.slice(18, 24)], [18, 52, 86, 255, 170, 0]);
  assert.equal(aPaint.normalized, true);
});

test("a short or incomplete patch cannot consume the next color", () => {
  for (const count of [2, 3, -1]) {
    assert.throws(() => airfieldGeometry([[0, count, 0, 0, 100, 100]], () => 0), /Invalid airfield patch/);
  }
});

test("Campo de Marte paving and markings stay just above the terrain between corners", () => {
  const scene = JSON.parse(readFileSync(new URL("../../../places/br/sao-paulo/scene.json", import.meta.url)));
  const ground = groundOf(scene.hills);
  const geometry = airfieldGeometry(scene.airfield, ground);
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  assert.ok(max.x - min.x > 1500 && min.x > 1400 && max.x < 3300);
  assert.ok(min.z > -6200 && max.z < -5100);
  const { attributes: { position }, index } = geometry;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    const mean = (k) => (position.getComponent(a, k) + position.getComponent(b, k) + position.getComponent(c, k)) / 3;
    assert.ok(Math.abs(mean(1) - ground(mean(0), mean(2)) - 0.035) < 0.002);
  }
});

test("the check refuses pavement that the viewer could not draw", () => {
  const good = [0x123456, 3, 0, 0, 100, 0, 0, 100];
  assert.ok(isAirfield([good, [0, 4, 0, 0, 100, 0, 0, 100, -100, 0]]));
  for (const bad of [[0], [0, 2, 0, 0, 1, 1], [0, 3, 0, 0, 100, 0], [0, 3, 0, 0, "100", 0, 0, 100], [0, 3, 1e41, 0, 100, 0, 0, 100], [0x1000000, ...good.slice(1)], [...good, 3, 0], {}]) assert.equal(isAirfield([bad]), false, JSON.stringify(bad));
});

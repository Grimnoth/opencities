import assert from "node:assert/strict";
import test from "node:test";
import { besideRoads, buildMasts } from "../src/engine/masts.ts";

test("no lamp stands in the middle of another street", () => {
  // One street runs east, 10 m wide. Another crosses it, 12 m wide. Roads are in half meters.
  const roads = [[10, -400, 0, 400, 0], [12, 0, -400, 0, 400]], lamp = (x, z) => [x, 8, z, 10, 0, 1];
  assert.deepEqual(besideRoads([lamp(50, 5), lamp(2, 5), lamp(-6.2, 5)], roads).map((l) => l[0]), [50, -6.2]);
  assert.equal(besideRoads([lamp(50, 5)], []).length, 1);
});

test("posts stand near the view after dark, and never more than fit", () => {
  const lamps = Array.from({ length: 4000 }, (_, i) => [i * 2, 8, 0, 10, 0, 1]), masts = buildMasts(lamps, { value: 1 }, { value: 1000 }, true), { mesh } = masts;
  masts.follow(0, 0, false);
  assert.equal(mesh.visible, false);
  assert.equal(mesh.geometry.instanceCount, 0);
  masts.follow(0, 0, true);
  assert.equal(mesh.visible, true);
  assert.equal(mesh.geometry.instanceCount, 401 - 1);
  masts.follow(4000, 0, true);
  // The nearest ones that fit, to within the width of a ring.
  const n = mesh.geometry.instanceCount, away = Array.from({ length: n }, (_, i) => Math.abs(mesh.geometry.attributes.aAt.getX(i) - 4000));
  assert.ok(n > 490 && n <= 500, String(n));
  assert.ok(Math.max(...away) <= 505);
  assert.equal(mesh.geometry.attributes.aAt.getY(0), 0);
});

test("sorting lamps into a grid leaves out the same ones as looking at every street", () => {
  let seed = 7;
  const next = (n) => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - 0.5) * n; };
  const roads = Array.from({ length: 300 }, () => { const x = next(4000), y = next(4000); return [6 + Math.abs(next(30)), x, y, x + next(900), y + next(900), x + next(900), y + next(900)]; });
  const lamps = Array.from({ length: 1500 }, () => [next(1600), 8, next(1600), 10, 0, 1]);
  const under = ([x, , z]) => roads.some(([wide, ...l]) => [0, 2].some((i) => {
    const ax = l[i] / 2, az = -l[i + 1] / 2, dx = l[i + 2] / 2 - ax, dz = -l[i + 3] / 2 - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t) < wide / 2 - 0.6;
  }));
  const kept = besideRoads(lamps, roads);
  assert.ok(kept.length > 100 && kept.length < 1450);
  assert.deepEqual(kept, lamps.filter((l) => !under(l)));
  assert.deepEqual(besideRoads([], roads), []);
});

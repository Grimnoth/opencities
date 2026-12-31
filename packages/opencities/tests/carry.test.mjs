import test from "node:test";
import assert from "node:assert/strict";
import { carryOf, roofAt } from "../src/engine/explore/carry.ts";
import { thingsOf } from "../src/engine/explore/things.ts";
import { KINDS, topOf } from "../src/engine/fleet-kinds.ts";
import { spotOf } from "../src/engine/lanes.ts";
import { buildRails, carShape, carTop } from "../src/engine/rails.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";

const near = (a, b, by = 0.01) => assert.ok(Math.abs(a - b) < by, `${a} isn't ${b}`);
const paint = ["#ffffff", "#2b8fd0", "#1f4f9e", "#c9ced2"];
const rails = (more = {}, ground = () => 0) => buildRails({
  period: 120, cars: { end: { long: 20, paint, nose: 2 } }, trains: { short: { cars: ["end", "-end"], speed: 20 } },
  tracks: [], platforms: [], routes: [{ name: "a", line: [0, 0, 0, 10000, 0, 100], long: 1000, speed: 20, stops: [], hidden: [[500, 700]] }], trips: [[0, "short", 0]], ...more,
}, ground, { defines: {}, uniforms: {} }, async () => {});
/** Drops someone at a spot and lets them land, as the walk does. */
const land = (atop, p, movers) => { atop.look(p, movers); p.y = atop.floor(p.x, p.y, p.z, 0); atop.stand(p, false); };

test("someone who drops onto a moving train stands on its roof and rides along", async () => {
  const made = await rails(), atop = carryOf();
  made.clock(20);
  const car = made.movers[0], p = { x: car.x - 3, y: 30, z: car.z + 0.3 };
  land(atop, p, made.movers);
  assert.ok(atop.riding);
  near(p.y - car.y, 3.9 - 0.03, 0.05);
  const from = p.x;
  for (let i = 0; i < 60; i++) { made.update(1 / 60); atop.look(p, made.movers); assert.equal(atop.along(p, 1 / 60), 0); p.y = atop.floor(p.x, p.y, p.z, 0); atop.stand(p, false); }
  near(p.x - from, 20, 0.2);
  near(atop.pace.x, 20, 0.2);
  near(p.x - car.x, -3);
  // Walking to the other car crosses the gap between them.
  for (let i = 0; i < 100; i++) { p.x -= 0.2; p.y = atop.floor(p.x, p.y, p.z, 0); assert.ok(p.y > car.y - 1 && (atop.stand(p, false), atop.riding), `fell off after ${i} steps`); }
  assert.ok(Math.abs(p.x - made.movers[1].x) < 10);
  // A station's roof doesn't lift them off, and a hill does.
  assert.equal(atop.floor(p.x, p.y, p.z, p.y + 1), atop.floor(p.x, p.y, p.z, 0));
  assert.equal(atop.floor(p.x, p.y, p.z, p.y + 9), p.y + 9);
  // In the air, nothing takes them along.
  atop.stand(p, true);
  assert.equal(atop.riding, false);
  // And nobody rides into a tunnel.
  made.clock(20); land(atop, Object.assign(p, { x: car.x, y: 30, z: car.z }), made.movers);
  made.clock(32); atop.look(p, made.movers); atop.along(p, 1 / 60);
  assert.equal(atop.riding, false);
  made.dispose();
});

test("the roof people stand on is the one that is drawn", () => {
  for (const car of [{ long: 20, paint }, { long: 20, paint, nose: 2 }, { long: 25, paint, nose: 8 }, { long: 14, paint, look: "wagon" }]) {
    const p = carShape(car).attributes.position;
    let seen = 0;
    for (let i = 0; i < p.count; i++) {
      // Corners of the upper half of the shell.
      const top = carTop(car, p.getZ(i), p.getX(i));
      if (top === null || p.getY(i) < top - 0.02) continue;
      assert.ok(p.getY(i) <= top + 0.02, `${p.getY(i)} is above ${top}`); seen++;
    }
    assert.ok(seen > 10);
    assert.equal(carTop(car, 0, 1.6), null);
  }
});

test("a curve turns whoever rides it, and a car that starts its road again leaves them behind", () => {
  const car = Object.assign(spotOf({ kind: 5, seed: 0 }), { x: 0, y: 0, z: 0 }), atop = carryOf(), p = { x: 0, y: 9, z: 4 };
  land(atop, p, [car]);
  near(p.y, 3.08);
  Object.assign(car, { sin: 1, cos: 0, x: 1 });
  near(atop.along(p, 0.05), Math.PI / 2);
  near(p.x, 5); near(p.z, 0);
  // Someone who was put somewhere else stays there.
  p.x += 1; car.x += 1;
  assert.equal(atop.along(p, 0.05), 0);
  assert.equal(p.x, 6); assert.equal(atop.riding, false);
  land(atop, p, [car]); assert.ok(atop.riding);
  car.x += 200; atop.along(p, 0.05);
  assert.equal(p.x, 6); assert.equal(atop.riding, false);
});

test("people stand on every kind of vehicle, and its sides still stop them", () => {
  const things = thingsOf(() => 0, roadsOf([]));
  for (const [kind, k] of KINDS.entries()) {
    const car = Object.assign(spotOf({ kind, seed: 0 }), { x: 0, y: 0, z: 0 });
    for (let z = -k.long + 0.1; z < k.long; z += 0.2) { const top = topOf(k, z, 0); assert.ok(top > 0.4 && top < k.tall + 0.1, `${k.body} ${z}: ${top}`); }
    things.drive([car]);
    const hood = k.long - 0.6, on = { x: 0, y: roofAt(car, 0, hood), z: hood };
    assert.equal(things.push(on, 0.35, 1.8), false);
    assert.equal(things.push({ x: k.wide, y: 0, z: 0 }, 0.35, 1.8), true);
  }
});

test("someone on the cabin of an aerial lift stays on the same one, also up a cliff and back", async () => {
  const slope = (x) => Math.max(0, Math.min(1, x / 330)) * 220;
  for (const [lift, ground, seconds] of [[{ points: [[0, 0, 1], [400, 0, 0], [800, 0, 1]] }, () => 0, 400], [{ points: [[-20, 0, 1], [350, 0, 1]] }, slope, 200], [{ points: [[-20, 0, 1], [350, 0, 1]], shuttle: 6, holds: 6 }, slope, 200], [{ points: [[-20, 0, 1], [350, 0, 1]], shuttle: 1, holds: 60 }, slope, 200]]) {
    const made = await rails({ gondolas: [{ id: 1, ...lift }] }, ground), atop = carryOf();
    made.clock(3);
    const cabin = made.movers.filter((m) => m.long < 4 && m.y > -100).at(-1), roof = cabin.top(0, 0), p = { x: cabin.x, y: cabin.y + 5, z: cabin.z };
    land(atop, p, made.movers);
    assert.ok(atop.riding);
    for (let i = 0; i < seconds * 20; i++) { made.update(0.05); atop.look(p, made.movers); atop.along(p, 0.05); assert.ok(atop.riding, `lost after ${i} steps`); }
    near(p.x, cabin.x); near(p.y, cabin.y + roof);
    made.dispose();
  }
});

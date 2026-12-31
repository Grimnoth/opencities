import assert from "node:assert/strict";
import test from "node:test";
import { roofsNear, roofsOf } from "../src/engine/explore/roofs.ts";
import { streetNear } from "../src/engine/explore/street-near.ts";
import { pavedOn, worldOf } from "../src/engine/explore/collide.ts";
import { driveOf } from "../src/engine/explore/drive.ts";
import { solidsOf } from "../src/engine/pick.ts";
import { siteModel } from "../src/builder/site-model.mjs";

/** A 20 meter square building with its middle at 0, 0. Outlines are east and north. */
const box = (low, high, r = 10) => ({ id: "w1", low, high, ring: [[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, y]) => ({ x, y })), box: { min: { x: -r, y: low, z: -r }, max: { x: r, y: high, z: r } } });

/** Only the fence of a building site, or with `whole` its dirt too. */
const yard = (ground, site = [[-45, 0], [45, 0], [45, -40], [-45, -40]], whole = false) => {
  const model = whole ? siteModel("w1", site, ground) : { id: "w1", open: true, site, corners: [], faces: [] };
  const walls = solidsOf({ buildings: [], models: [model] }, ground, true);
  return worldOf(walls, ground, [], (_, x, z) => ground(x, z));
};

test("walkers, runners, bikes and cars cross the fence only at the gate, from either side", () => {
  for (const ground of [() => 0, (x, z) => 10 + x * 0.15 + z * 0.1]) for (const whole of [false, true]) {
    const world = yard(ground, undefined, whole);
    for (const dir of [-1, 1]) for (const mode of ["walk", "run", "bike", "car"]) {
      const go = (x, angle) => {
        const p = { x, z: -4 * dir, y: ground(x, -4 * dir) }, heading = (dir < 0 ? Math.PI : 0) + angle;
        const ride = mode === "bike" || mode === "car" ? driveOf(world, mode) : null, step = mode === "run" ? 0.25 : 0.1;
        ride?.set(40, heading);
        for (let i = 0; i < (ride ? 20 : 8 / step); i++) {
          if (ride) ride.step(p, heading, 0.05, { gas: 1, boost: true, steer: 0, air: false });
          else { p.x += Math.sin(heading) * step; p.z += Math.cos(heading) * step; world.push(p, 0.35, 1.8); }
          p.y = ride ? ride.floor(p, heading) : world.floor(p.x, p.y, p.z);
        }
        return p.z * dir;
      };
      assert.ok(go(-11, 0) < -0.59 && go(-11, 0.25) < -0.59, mode);
      assert.ok(go(0, 0) > 2, mode);
    }
  }
});

test("a jump clears the local fence top and a landing in the fence leaves room to move", () => {
  const ground = (x) => x / 5 + 10, world = yard(ground), y = ground(-10);
  const p = { x: -10, y: y + 2.31, z: 2 };
  for (let i = 0; i < 16; i++) { p.z -= 0.25; world.push(p, 0.35, 1.8); }
  assert.equal(p.z, -2);
  assert.equal(world.floor(p.x, y, 0), y);
  assert.equal(world.floor(p.x, y + 3, 0), y + 2.3);
  for (const z of [-0.25, -0.1, 0, 0.1, 0.25]) {
    const at = { x: -10, y, z };
    world.push(at, 0.35, 1.8);
    assert.ok(Math.abs(at.z) >= 0.59);
    for (const ride of ["car", "bike"]) {
      const drive = driveOf(world, ride), at = { x: -10, y, z };
      assert.ok(drive.settle(at, 0) && Math.abs(at.z) > drive.ends[0] + drive.radius, ride);
    }
  }
});

test("running into a sharp corner cannot squeeze someone through either fence", () => {
  const world = yard(() => 0, [[0, 0], [160, 8], [160, -8]]), p = { x: 30, y: 0, z: 0 };
  for (let i = 0; i < 200; i++) { p.x -= 0.25; world.push(p, 0.35, 1.8); }
  assert.ok(p.x >= 12 && p.x < 13 && Math.abs(p.z) < 0.01);
  for (let i = 0; i < 20; i++) { p.x += 0.25; world.push(p, 0.35, 1.8); }
  assert.ok(p.x > 16);
});

test("a wall stops someone, who slides along it", () => {
  const world = worldOf([box(0, 30)], () => 0, []), at = { x: -14, y: 0, z: 0 };
  for (let i = 0; i < 100; i++) { at.x += 0.1; at.z += 0.05; world.push(at, 0.35, 1.8); }
  assert.ok(Math.abs(at.x + 10.35) < 0.01, `stopped at ${at.x}`);
  assert.ok(at.z > 4.9);
});
test("someone who starts inside a building is moved out", () => {
  const world = worldOf([box(0, 30)], () => 0, []), at = { x: 8, y: 0, z: 1 };
  world.push(at, 0.35, 1.8);
  assert.ok(at.x >= 10.3);
});
test("people walk under something high, and stand on a roof", () => {
  const under = worldOf([box(6, 30)], () => 0, []), at = { x: 0, y: 0, z: 0 };
  assert.equal(under.push(at, 0.35, 1.8), false);
  const roof = worldOf([box(0, 30)], () => 0, []);
  assert.equal(roof.floor(0, 30.2, 0), 30);
  assert.equal(roof.floor(0, 0, 0), 0);
});
test("a bridge holds someone on it, and not someone below it", () => {
  // Data is in half meters: a flat road 10 meters up, going east.
  const world = worldOf([], () => 0, [[8, -200, 0, 20, 200, 0, 20]]);
  assert.equal(world.floor(0, 10, 0), 10);
  assert.equal(world.floor(0, 0, 0), 0);
  assert.equal(world.floor(0, 10, 30), 0);
});
test("a hill carries someone up", () => {
  const world = worldOf([], (x) => x * 0.2, []);
  assert.equal(world.floor(10, 1.9, 0), 2);
});
test("choosing a spot leads to the sidewalk of the nearest street, or onto a bridge", () => {
  // A street going north at 0, 0, and a bridge going east 100 meters north of it, 10 meters up.
  const roads = [[10, 0, -100, 0, 100]], decks = [[10, -400, 200, 20, 400, 200, 20]];
  const street = streetNear(roads, decks, 8, 5), bridge = streetNear(roads, decks, 90, -95);
  assert.ok(Math.abs(Math.abs(street.x) - 6.6) < 1e-6 && street.z === 5 && street.y === undefined);
  assert.equal(bridge.y, 10);
  assert.ok(Math.abs(bridge.z + 100) < 5);
});
test("people walk through a gate under a wall, slide along its sides, and are stopped beside it", () => {
  // A wall 4 m thick and 8 m tall across the way, with a gate 4 m wide.
  const wall = { ...box(0, 8, 10), ring: [[-2, -10], [2, -10], [2, 10], [-2, 10]].map(([x, y]) => ({ x, y })), box: { min: { x: -2, y: 0, z: -10 }, max: { x: 2, y: 8, z: 10 } }, rough: true, gates: [{ ax: -3, az: 0, bx: 3, bz: 0, half: 2, top: 4.5 }] };
  const world = worldOf([wall], () => 0, [], (s, x) => (Math.abs(x) <= 2 ? 8 : -Infinity)), walk = (x, z, dx, dz, y = 0) => { const p = { x, y, z }; for (let i = 0; i < 100; i++) { p.x += dx; p.z += dz; world.push(p, 0.35, 1.8); } return p; };
  assert.ok(walk(-5, 0.5, 0.1, 0).x > 4.9);
  assert.ok(walk(5, 0.5, -0.1, 0).x < -4.9);
  const side = walk(0, 0, 0, 0.1);
  assert.ok(Math.abs(side.x) < 1e-6 && Math.abs(side.z - 1.65) < 1e-6, `slid to ${side.x}, ${side.z}`);
  assert.ok(walk(-5, 5, 0.1, 0).x < -2.3);
  assert.ok(walk(-5, 0.5, 0.1, 0, 5).x < -2.3, "over the gate there is a wall");
});
test("people stand on the roof that is drawn: a flat one inside its edge, and a slope", () => {
  const flat = [-10, 29, -10, 10, 29, -10, 10, 29, 10, -10, 29, -10, 10, 29, 10, -10, 29, 10];
  const deck = worldOf([box(0, 30)], () => 0, [], roofsOf([flat])), at = { x: 0, y: 29, z: 0 };
  assert.equal(deck.floor(0, 29.5, 0), 29);
  assert.equal(deck.push(at, 0.35, 1.8), false);
  // Rises from 30 meters in the west to 33 in the east, above the recorded height.
  const slope = [-10, 30, -10, 10, 33, -10, 10, 33, 10, -10, 30, -10, 10, 33, 10, -10, 30, 10];
  const roof = worldOf([box(0, 30)], () => 0, [], roofsOf([slope]));
  assert.ok(Math.abs(roof.floor(0, 32, 2) - 31.5) < 1e-9);
  const low = { x: -10.1, y: 0, z: 0 };
  assert.equal(roof.push(low, 0.35, 1.8), true);
  assert.equal(roof.floor(0, 0, 0), 0);
});

test("someone who walks into the next step of a cliff stays there, and isn't put down at its foot", () => {
  // Ten meters high in the west and twenty in the east, with a sheer wall between them.
  const level = (x0, x1, y) => [x0, y, -10, x1, y, -10, x1, y, 10, x0, y, -10, x1, y, 10, x0, y, 10];
  const world = worldOf([box(0, 20)], () => 0, [], roofsOf([[...level(-10, 0, 10), ...level(0, 10, 20)]])), at = { x: -4, y: 10, z: 0 };
  for (let i = 0; i < 60; i++) { at.x += 0.25; world.push(at, 0.35, 1.8); at.y = world.floor(at.x, at.y, at.z); }
  assert.equal(at.y, 10);
  assert.ok(at.x > -1 && at.x <= 0 && Math.abs(at.z) < 9, `stands at ${at.x}, ${at.z}`);
});

test("roofs are only worked out around a person, and give the same height", () => {
  let made = 0;
  const slab = (x, up) => [x, up, 0, x + 40, up, 0, x + 40, up, 40, x, up, 0, x + 40, up, 40, x, up, 40], piece = (x, up) => ({ x0: x, z0: 0, x1: x + 40, z1: 40, corners: () => { made++; return slab(x, up); } });
  const roof = roofsNear(Array.from({ length: 30 }, (_, i) => piece(i * 50, 20 + i))), solid = { id: "w1", ring: [], low: 0, high: 60, box: null };
  assert.equal(roof(solid, 10, 10), 20);
  assert.equal(roof(solid, 60, 10), 21);
  assert.equal(roof(solid, 61, 11), 21);
  assert.equal(made, 2);
  // Between the pieces nothing is drawn, so the recorded height counts.
  assert.equal(roof(solid, 45, 10), 60);
});

test("a spot under more pieces than are remembered makes each of them only once", () => {
  let made = 0;
  const piece = (up) => ({ x0: 0, z0: 0, x1: 40, z1: 40, corners: () => { made++; return [0, up, 0, 40, up, 0, 40, up, 40, 0, up, 0, 40, up, 40, 0, up, 40]; } });
  const roof = roofsNear(Array.from({ length: 30 }, (_, i) => piece(20 + i))), solid = { id: "w1", ring: [], low: 0, high: 60, box: null };
  for (let i = 0; i < 5; i++) assert.equal(roof(solid, 10 + i, 10), 49);
  assert.equal(made, 30);
});

test("a joint on a slope follows the road instead of holding the car up until the end of its radius", () => {
  const road = [20, -80, 0, 16, 0, 0, 20, 80, 0, 24];
  const world = worldOf([], () => 0, [road]);
  for (let x = -15; x <= 15; x++) assert.ok(Math.abs(world.floor(x, 11, 2) - (10 + x / 20)) < 1e-9, `at ${x} m`);
  assert.equal(world.floor(-42, 8, 0), 8); // still joins the next road
  const corner = worldOf([], () => 0, [[10, -40, 0, 18, 0, 0, 20, 0, 40, 22]]);
  assert.equal(corner.floor(2, 10, 2), 10); // outside of a bend
});

test("inside the outline of a palace with a courtyard, a wall stops people instead of throwing them across it", () => {
  // The outline is 100 m wide, and only its eastern wing stands: x from 30 to 50.
  const ring = [[-50, -50], [50, -50], [50, 50], [-50, 50]].map(([x, y]) => ({ x, y })), palace = { id: "w1", ring, low: 0, high: 12, rough: true, box: { min: { x: -50, y: 0, z: -50 }, max: { x: 50, y: 12, z: 50 } } };
  const world = worldOf([palace], () => 0, [], (s, x) => (x >= 30 && x <= 50 ? 12 : -Infinity)), p = { x: 0, y: 0, z: 5 };
  for (let i = 0; i < 200; i++) { const before = p.x; p.x += 0.3; world.push(p, 0.35, 1.7); assert.ok(Math.abs(p.x - before) < 1.5, `leaped from ${before} to ${p.x}`); }
  assert.ok(p.x > 28 && p.x < 30.5, `stopped at ${p.x}`);
});

test("a model stops the camera where it draws a wall or a ceiling, and not at its outline over a lawn or under an arch", () => {
  const quad = (a, b, c, d) => [...a, ...b, ...c, ...a, ...c, ...d], level = (x0, x1, y) => quad([x0, y, -9], [x1, y, -9], [x1, y, 9], [x0, y, 9]), upright = (x, high) => quad([x, 0, -9], [x, high, -9], [x, high, 9], [x, 0, 9]);
  // From the west: a wall 12 m high at -48 m, a lawn 1 m high, a vault 9 m high from 10 to 30 m with a roof at 12 m, and a porch 3 m high from 35 m.
  const drawn = [...upright(-48, 12), ...level(-48, 50, 1), ...level(10, 30, 9), ...level(10, 30, 12), ...level(35, 50, 3)];
  const world = worldOf([{ ...box(0, 12, 50), rough: true }], () => 0, [], roofsOf([drawn])), way = (x, y) => { const l = Math.hypot(x, y); return { x: x / l, y: y / l, z: 0 }; };
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} instead of ${b}`), at = (x) => ({ x, y: 2.5, z: 0.3 });
  assert.equal(world.reach(at(0), way(1, 0.1), 5), Infinity, "over the lawn");
  assert.equal(world.reach(at(0), way(1, -0.5), 5), Infinity, "down to the lawn, which the ground's own check handles");
  assert.equal(world.reach(at(20), way(-1, 0.1), 5), Infinity, "under the arch");
  near(world.reach(at(-46), way(-1, 0), 5), 2);
  near(world.reach(at(-46), way(-1, -0.2), 5), 2 * Math.hypot(1, 0.2));
  near(world.reach(at(40), way(1, 1), 5), 0.5 * Math.SQRT2);
  assert.equal(world.reach(at(-42), way(-1, 0), 5), Infinity, "too far from the wall");
  // Only the pieces around the camera are made, and the answer is the same.
  let made = 0;
  const pieces = [0, 200].map((x) => ({ x0: x - 50, z0: -9, x1: x + 50, z1: 9, corners: () => { made++; return drawn; } }));
  near(roofsNear(pieces).reach(at(-46), way(-1, 0), 5), 2);
  assert.equal(made, 1);
});

test("someone walks on the paving that a landmark's model draws over the ground", () => {
  const slope = (x) => Math.min(0, -x), paved = pavedOn(slope, [[4, 0, -40, 1, 0, 40, 1], [4, 9, -40, 1, 9, 40, 1]]), world = worldOf([], paved, []);
  assert.equal(paved(0, 0), 0.5);
  assert.equal(world.floor(5, paved(5, 0), 0), 0.5, "where the ground under it is far lower");
  assert.equal(paved(20, 0), -20, "beside it");
  assert.equal(pavedOn(slope), slope);
});

test("whether someone fits beside a wall never asks for its roof, which takes long to work out", () => {
  const world = worldOf([{ ...box(0, 20), rough: true }], () => 0, [], () => assert.fail("asked for a roof"));
  assert.ok(world.fits(11.5, 0, 0, 1.4, 1.8));
  assert.ok(!world.fits(11.3, 0, 0, 1.4, 1.8));
  assert.ok(!world.fits(0, 0, 0, 0.35, 1.8));
  // Under a building that starts higher up, and through a gate.
  assert.ok(worldOf([box(5, 20)], () => 0, []).fits(0, 0, 0, 0.35, 1.8));
  const gate = { ax: -11, az: 0, bx: 11, bz: 0, half: 2, top: 4 };
  const wall = worldOf([{ ...box(0, 20), gates: [gate] }], () => 0, []);
  assert.ok(wall.fits(0, 0, 1, 0.35, 1.8));
  assert.ok(!wall.fits(0, 0, 1.8, 0.35, 1.8));
});

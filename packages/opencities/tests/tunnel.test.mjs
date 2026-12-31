import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { groundOf } from "../src/engine/hills.ts";
import { driveOf } from "../src/engine/explore/drive.ts";
import { clearWalls, tunnelLevel } from "../src/engine/tunnel.ts";
import { worldOf } from "../src/engine/explore/collide.ts";
import { sunk } from "../src/engine/pit.ts";
test("a car or walker stays on either deck under a hill, a flyer can land on top", () => {
  const bores = [{from:[0,0,50],to:[100,0,49],width:20,levels:[0,10]}];
  const decks = [[20,0,0,100,200,0,98],[20,0,0,120,200,0,118]];
  const world = worldOf([],()=>90,decks,undefined,bores);
  assert.equal(world.floor(50,50,0),49.5);
  assert.equal(world.floor(50,60,0),59.5);
  assert.equal(world.floor(50,110,0),90);
  assert.equal(tunnelLevel(bores,50,53,9),49.5);
  assert.equal(tunnelLevel(bores,50,53,14),null);
});
test("the camera stays clear of a tunnel's walls", () => {
  const bores = [{from:[0,0,50],to:[60,80,50],width:10,levels:[0]}];
  // 30 m in and 4.7 m to either side of the middle. It keeps 90 cm from the wall, whose face is 4.8 m out.
  for (const side of [-1, 1]) {
    const eye = { x: 18 + 0.8 * 4.7 * side, z: 24 - 0.6 * 4.7 * side };
    assert.equal(clearWalls(bores, eye, 51), true);
    assert.ok(Math.abs(eye.x - (18 + 0.8 * 3.9 * side)) < 1e-9 && Math.abs(eye.z - (24 - 0.6 * 3.9 * side)) < 1e-9);
  }
  const middle = { x: 18, z: 24 }, outside = { x: -6, z: -8 };
  assert.equal(clearWalls(bores, middle, 51), true); assert.deepEqual(middle, { x: 18, z: 24 });
  assert.equal(clearWalls(bores, outside, 51), false); assert.deepEqual(outside, { x: -6, z: -8 });
});
test("the opening follows each deck and ends at the portal", async () => {
  const { openings } = await import("../src/engine/tunnel.ts");
  const bores = [{from:[0,0,50],to:[100,0,49],width:20,levels:[0,10]}];
  const second = openings(bores)[1];
  assert.deepEqual(second.from,[0,0,60]);
  assert.deepEqual(second.to,[100,0,59]);
  assert.equal(tunnelLevel(bores,-40,51,0,0),null);
});

// The Yerba Buena Tunnel has two decks whose edges do not quite line up with the walls.
const bay = (name) => JSON.parse(readFileSync(new URL(`../../../examples/bay/bridge/${name}.json`, import.meta.url), "utf8"));
const { center: [lat, lon], tunnels: [opening] } = bay("place");
const { hills, decks } = bay("scene");
const local = ([a, b, up]) => [(b - lon) * 111320 * Math.cos(lat * Math.PI / 180), (lat - a) * 111320, up - (hills.low ?? 0)];
const tunnel = { ...opening, from: local(opening.from), to: local(opening.to) };
const { from: a, to: b, width } = tunnel;
const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
const dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length;
const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
const across = (p) => (p.x - x) * dz - (p.z - z) * dx;
const ground = groundOf(hills);
const world = worldOf([], ground, decks, undefined, [tunnel]);

const heights = world.levels(x, z);
assert.equal(heights.length, tunnel.levels.length);

for (const [level, height] of heights.entries()) {
  for (const side of [-1, 1]) {
    test(`walking into side ${side} of the Yerba Buena deck ${level + 1} stays under the hill`, () => {
      const at = { x, y: height, z };
      for (let i = 0; i < 100; i++) {
        at.x += side * dz * 0.25;
        at.z -= side * dx * 0.25;
        world.push(at, 0.35, 1.8);
        at.y = world.floor(at.x, at.y, at.z);
        assert.ok(Math.abs(at.y - height) < 0.5, `left the deck at ${across(at).toFixed(2)} m sideways and ${at.y.toFixed(2)} m high`);
      }
      assert.ok(side * across(at) >= 9 && side * across(at) <= width / 2 - 0.35);
    });

    test(`driving into side ${side} of the Yerba Buena deck ${level + 1} stays under the hill`, () => {
      const at = { x, y: height, z }, drive = driveOf(world);
      const heading = Math.atan2(side * dz, -side * dx);
      for (let i = 0; i < 100; i++) {
        drive.step(at, heading, 0.05, { gas: 1, steer: 0, air: false, boost: false });
        at.y = drive.floor(at, heading);
        assert.ok(Math.abs(at.y - height) < 0.5, `left the deck at ${across(at).toFixed(2)} m sideways and ${at.y.toFixed(2)} m high`);
      }
      assert.ok(side * across(at) >= 7 && side * across(at) + 1.45 + 0.95 <= width / 2);
    });
  }
}

test("the hill stays walkable above the Yerba Buena Tunnel", () => {
  const offset = width / 2;
  const at = { x: x + dz * offset, z: z - dx * offset, y: 0 };
  at.y = ground(at.x, at.z);
  assert.equal(world.push(at, 0.35, 1.8), false);
  assert.equal(world.floor(at.x, at.y, at.z), at.y);
  assert.equal(world.floor(at.x, at.y + 12, at.z), at.y);
});

test("either Yerba Buena deck can be crossed from portal to portal", () => {
  for (const offset of tunnel.levels) {
    for (let t = -0.15; t <= 1.15; t += 0.005) {
      const at = { x: a[0] + (b[0] - a[0]) * t, y: a[2] + (b[2] - a[2]) * t + offset, z: a[1] + (b[1] - a[1]) * t };
      assert.equal(world.push(at, 0.95, 1.4), false);
      assert.ok(Math.abs(world.floor(at.x, at.y, at.z) - at.y) < 1);
    }
  }
});
test("a tunnel that starts in a pit is open from its portal on, and walkers can go in", () => {
  // The hill is 60 m high. A pit at 50 m leads to the portal at x = 0.
  const bores = [{ from: [0, 0, 50], to: [100, 0, 50], width: 16, levels: [0], approach: 1.5, bare: true }];
  const pits = [{ edge: [[-40, -12], [0, -12], [0, 12], [-40, 12]], floor: [[[-40, -12, 50], [0, -12, 50], [0, 12, 50], [-40, 12, 50]]] }];
  assert.equal(tunnelLevel(bores, -10, 50, 0), null);
  assert.equal(tunnelLevel(bores, 5, 50, 0), 50);
  const world = worldOf([], sunk(() => 60, pits), [], undefined, bores, pits);
  const go = (z) => { const p = { x: -20, y: 50, z }; for (let i = 0; i < 200; i++) { p.x += 0.2; world.push(p, 0.35, 1.8); p.y = world.floor(p.x, p.y, p.z); } return p; };
  assert.ok(go(0).x > 19 && go(0).y === 50);
  assert.ok(go(10).x < 0);
});

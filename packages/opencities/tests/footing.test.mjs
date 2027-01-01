import test from "node:test";
import assert from "node:assert/strict";
import { worldOf } from "../src/engine/explore/collide.ts";
import { footingOf } from "../src/engine/footing.ts";
import { buildRails } from "../src/engine/rails.ts";

// A track to the east with a platform 4 m wide north of it, all in decimeters. `up` is the height of the rails in meters.
const station = (up, kind = 0) => ({ tracks: [[kind, 0, 0, up * 10, 4000, 0, 0]], platforms: [[1000, 17, up * 10 + 8, 1000, 0, 0, 0, 40, 0, -1000, 0, 0]] });
const worldAt = (up, kind) => { const footing = footingOf(station(up, kind)); return worldOf([], () => 0, [], undefined, [], [], undefined, () => footing); };
const near = (a, b, by = 0.05) => assert.ok(Math.abs(a - b) < by, `${a} isn't ${b}`);
/** Walks a straight line in small steps, as the avatar does. */
const walk = (world, p, dx, dz, meters) => { for (let i = 0; i < meters * 4; i++) { p.x += dx / 4; p.z += dz / 4; world.push(p, 0.35, 1.8); p.y = world.floor(p.x, p.y, p.z); } return p; };

test("someone steps up onto a platform from the ground, and off it again", () => {
  const world = worldAt(0.3), p = walk(world, { x: 150, y: 0, z: -12 }, 0, 1, 8);
  near(p.y, 1.1); near(p.z, -4);
  near(walk(world, p, 0, 1, 4).y, 0.1);
});
test("the wall of a high platform stops someone on the ground beside it, and nobody on it sinks in", () => {
  const world = worldAt(5), p = walk(world, { x: 150, y: 0, z: -20 }, 0, 1, 20);
  assert.ok(p.z < -5.6, `stopped at ${p.z}`);
  near(world.floor(150, 5.8, -4), 5.8); near(world.floor(150, 0, -4), 5.8);
});
test("a railway bank carries people up to its track", () => {
  const world = worldAt(5);
  near(world.floor(50, 0, 0), 4.8); near(world.floor(50, 0, 1.9 + 3), 4.8 - 3 * 0.64); assert.equal(world.floor(50, 0, 30), 0);
});
test("a bank ends where its track goes onto a bridge, so a street under the bridge stays flat", () => {
  // A bank up to 100 m, a bridge of 15 m, and a bank with a bend after it.
  const footing = footingOf({ tracks: [[0, 0, 0, 60, 1000, 0, 0], [4, 1000, 0, 60, 150, 0, 0], [0, 1150, 0, 60, 500, 0, 0, 0, 500, 0]], platforms: [] }), world = worldOf([], () => 0, [], undefined, [], [], undefined, () => footing);
  for (let z = -20; z <= 20; z += 1) for (const x of [101, 104, 107, 114]) assert.equal(world.floor(x, 0, z), 0);
  // Its end is a wall for someone in the street, and its side a slope.
  for (const z of [0, 4]) { const p = walk(world, { x: 107, y: 0, z }, -1, 0, 12); near(p.y, 0); assert.ok(p.x > 100.4, `${p.x}`); }
  near(walk(world, { x: 107, y: 0, z: 1 }, 1, 0, 12).y, 0);
  near(walk(world, { x: 50, y: 0, z: 14 }, 0, -1, 13).y, 5.8);
  near(walk(world, { x: 90, y: 5.8, z: 0 }, 1, 0, 40).y, 5.8, 0.4);
  near(world.floor(98, 0, 0), 5.8); near(world.floor(166, 0, 2), 5.8 - (Math.hypot(1, 2) - 1.9) * 0.64);
});
test("people walk under a platform on a viaduct, and along it", () => {
  const world = worldAt(7, 2);
  near(walk(world, { x: 150, y: 0, z: -12 }, 0, 1, 24).y, 0);
  near(walk(world, { x: 100, y: 6.8, z: 0 }, 1, 0, 50).y, 6.8);
  near(walk(world, { x: 150, y: 6.8, z: 0 }, 0, -1, 4).y, 7.8);
});
test("the ground stays as it is until the railways are there", () => {
  let footing = null;
  const world = worldOf([], () => 0, [], undefined, [], [], undefined, () => footing);
  assert.equal(world.floor(150, 0, -4), 0);
  footing = footingOf(station(0.3)); near(world.floor(150, 0, -4), 1.1);
});
test("a platform has walls down to the ground, or posts beside a bridge", async () => {
  const lowest = async (up, kind) => {
    const { group } = await buildRails({ period: 60, cars: {}, trains: {}, routes: [], trips: [], ...station(up, kind) }, () => 0, { defines: {}, uniforms: {} }, async () => {}), low = [];
    // The outer side of the platform is 5.7 m from the track.
    group.traverse((o) => { const p = o.geometry?.attributes.position; if (p) for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i) + 5.7) < 0.01) low.push(p.getY(i)); });
    return Math.min(...low);
  };
  // The bank is 2.6 m high there, and hides what is below it.
  const wall = await lowest(5, 0); assert.ok(wall < 2.6 && wall > 1.5, `${wall}`);
  near(await lowest(7, 2), 7.8 - 1.4);
});
test("people stand in the stations of a metro viaduct, and walk under it", () => {
  const footing = footingOf({ tracks: [[6, 0, 0, 80, 4000, 0, 0]], platforms: [], viaducts: [{ line: [0, 0, 80, 4000, 0, 0], raised: [0, 4000], posts: [], halls: [[1000, 1700]] }] }), world = worldOf([], () => 0, [], undefined, [], [], undefined, () => footing);
  for (const side of [-5, 5]) { near(world.floor(130, 8.2, side), 8.74); near(world.floor(130, 0, side), 0); assert.equal(world.floor(50, 8.2, side), 0); }
  near(world.floor(130, 8.2, 0), 7.8);
});

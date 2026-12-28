import assert from "node:assert/strict";
import test from "node:test";
import { backOn, BREAKS, ESCAPE, pace, rollStep, skiStep, start, startBall, TOP } from "../src/engine/explore/ski.ts";

/** Ground that drops `down` meters for each meter toward +z, with a cliff at `edge` if there is one. */
const slope = (down, edge = Infinity, drop = 0) => ({ floor: (x, y, z) => -z * down - (z > edge ? drop : 0), push: () => false });
const none = { steer: 0, tuck: false, brake: false, hop: false };
/** Skis for some seconds, and tells whether they fell. */
const run = (r, world, seconds, keys = {}) => {
  let fell = false;
  for (let t = 0; t < seconds; t += 1 / 60) fell = skiStep(r, { ...none, ...keys }, world, 1 / 60) || fell;
  return fell;
};
const skier = () => start(0, 0, 0, 0);

test("they speed up downhill, and faster when tucked", () => {
  const upright = skier(), tucked = skier();
  run(upright, slope(0.3), 5);
  run(tucked, slope(0.3), 5, { tuck: true });
  assert.ok(upright.speed > 8 && tucked.speed > upright.speed && upright.meters > 20);
  assert.equal(upright.air, false);
});

test("braking and hard turns take speed away", () => {
  // Below the speed where a sharp turn throws them.
  const straight = skier(), braking = skier(), turned = skier();
  for (const r of [straight, braking, turned]) r.speed = 20;
  run(straight, slope(0), 1);
  run(braking, slope(0), 1, { brake: true });
  run(turned, slope(0), 1, { steer: 1 });
  assert.ok(braking.speed < turned.speed && turned.speed < straight.speed);
  // Right of someone who faces +z is -x.
  assert.ok(turned.x < -1);
});

test("flat ground brings them to a stop, and uphill sooner", () => {
  const flat = skier(), climbing = skier();
  flat.speed = climbing.speed = 5;
  run(flat, slope(0), 30);
  run(climbing, slope(-0.2), 1.5);
  assert.equal(flat.speed, 0);
  assert.ok(climbing.speed < 3);
});

test("on flat ground they can push off", () => {
  const r = skier();
  run(r, slope(0), 3, { tuck: true });
  assert.ok(r.speed > 4);
});

test("standing across a slope, the skis swing to point down it", () => {
  const r = start(0, 0, 0, Math.PI / 2);
  run(r, slope(0.4), 3);
  assert.ok(Math.cos(r.heading) > 0.5 && r.z > 1);
});

test("there is a top speed", () => {
  const r = skier();
  run(r, slope(2), 30, { tuck: true });
  assert.ok(r.speed <= TOP && r.speed > 30);
});

test("a hop leaves the snow and comes back down", () => {
  const r = skier();
  r.speed = 10;
  skiStep(r, { ...none, hop: true }, slope(0), 1 / 60);
  assert.equal(r.air, true);
  assert.equal(run(r, slope(0), 2), false);
  assert.ok(!r.air && r.y === 0);
});

test("a high drop throws them down", () => {
  const r = skier();
  r.speed = 15;
  assert.equal(run(r, slope(0, 10, 30), 5), true);
  assert.ok(r.y === -30 && !r.air);
});

test("only the speed straight into the snow makes a landing hard", () => {
  // Coming down at 17 m/s is a hard hit on the flat, but only 12 of it goes into a slope of 45 degrees.
  const drop = () => Object.assign(skier(), { y: 0.1, vy: -17, air: true });
  assert.equal(run(drop(), slope(0), 0.1), true);
  assert.equal(run(drop(), slope(1), 0.1), false);
  // The same across the slope.
  assert.equal(run(drop(), { floor: (x) => -x, push: () => false }, 0.02), false);
});

test("out of a snowball they keep its speed, and nothing throws them down for a moment", () => {
  const b = ball(20), r = backOn(b, 0);
  assert.equal(r.speed, 20);
  const tree = { floor: () => 0, push: (p) => (p.z > 5 ? ((p.z = 5), true) : false) };
  assert.equal(run(r, tree, 1), false);
  // The moment passes.
  run(r, slope(0), 1);
  r.speed = 20; r.z = 0;
  assert.equal(run(r, tree, 1), true);
});

test("a sharp bump doesn't lift them off the snow, and a crest throws them less far than it would", () => {
  const kink = { floor: (x, y, z) => (z < 10 ? 0 : -(z - 10) * 0.4), push: () => false };
  const r = Object.assign(skier(), { speed: 30, z: 9 });
  run(r, kink, 0.2);
  assert.equal(r.air, false);
  // Up one side of a hill and down the other.
  const hill = { floor: (x, y, z) => 3 - Math.abs(z - 10) * 0.3, push: () => false };
  const s = Object.assign(skier(), { speed: 15, y: 0 });
  let peak = 0;
  for (let t = 0; t < 2; t += 1 / 60) { skiStep(s, none, hill, 1 / 60); peak = Math.max(peak, s.y - hill.floor(s.x, s.y, s.z)); }
  assert.ok(peak < 2.5, String(peak));
});

test("breaking out in midair, they don't bounce up, and land safely however long it takes", () => {
  const b = Object.assign(ball(10), { y: 40, vy: 8, air: true }), r = backOn(b, 0);
  assert.equal(r.vy, 0);
  assert.equal(run(r, slope(0), 4), false);
  assert.equal(r.air, false);
});

test("skiing into a tree fast throws them down, and slowly only stops them", () => {
  const tree = { floor: () => 0, push: (p) => (p.z > 5 ? ((p.z = 5), true) : false) };
  const fast = skier(), slow = skier();
  fast.speed = 20; slow.speed = 5;
  assert.equal(run(fast, tree, 1), true);
  assert.equal(run(slow, tree, 3), false);
  assert.ok(fast.z <= 5 && slow.z <= 5);
});

test("a long sharp turn throws them down when very fast, but not a short one, a gentle one or a slow one", () => {
  // Already going down the slope, not starting out level and flying off it.
  const at = (speed) => Object.assign(skier(), { speed, vy: -0.6 * speed });
  assert.equal(run(at(36), slope(0.6), 2, { steer: 1 }), true);
  assert.equal(run(at(36), slope(0.6), 0.9, { steer: 1 }), false);
  assert.equal(run(at(36), slope(0.6), 2, { steer: 0.5 }), false);
  assert.equal(run(at(22), slope(0), 2, { steer: 1 }), false);
});

test("meeting a trunk squarely throws them down, but clipping its edge doesn't", () => {
  /** A round trunk 5 m ahead, `aside` meters off their line. They touch it within 0.55 m. */
  const trunk = (aside) => ({ floor: () => 0, push: (p) => { const dx = p.x - aside, dz = p.z - 5, far = Math.hypot(dx, dz); if (far >= 0.55) return false; p.x = aside + (dx / far) * 0.55; p.z = 5 + (dz / far) * 0.55; return true; } });
  const fast = () => Object.assign(skier(), { speed: 20 });
  assert.equal(run(fast(), trunk(0.1), 1), true);
  assert.equal(run(fast(), trunk(0.45), 1), false);
});

/** Rolls a ball for up to some seconds, and tells when it broke. */
const roll = (b, world, seconds, out = false) => {
  for (let t = 0; t < seconds; t += 1 / 60) if (rollStep(b, world, out, 1 / 60)) return t;
  return null;
};
const ball = (speed = 0) => startBall(Object.assign(skier(), { speed }));

test("a snowball rolls downhill whichever way the skis pointed, and grows", () => {
  const b = startBall(Object.assign(start(0, 0, 0, Math.PI / 2), { speed: 6 }));
  assert.equal(roll(b, slope(0.4), 20), null);
  assert.ok(b.z > 100 && b.vz > 10, `${b.z} ${b.vz}`);
  assert.equal(b.radius, 1.8);
});

test("on flat ground it slows and breaks, but not at once", () => {
  const moving = ball(8), stopped = ball(0);
  const after = roll(moving, slope(0), 30);
  assert.ok(after > 4 && pace(moving) < BREAKS);
  assert.ok(roll(stopped, slope(0), 5) > 0.9);
});

test("someone can break out, but only after a while", () => {
  const b = ball(10);
  assert.equal(roll(b, slope(0.4), ESCAPE - 0.5, true), null);
  assert.ok(roll(b, slope(0.4), 1, true) !== null);
});

test("a snowball bounces off a wall, and loses speed", () => {
  const wall = { floor: () => 0, push: (p, r) => (p.z > 5 - r ? ((p.z = 5 - r), true) : false) };
  const b = ball(15);
  roll(b, wall, 0.5);
  assert.ok(b.vz < 0 && pace(b) < 8 && b.z < 4.2, `${b.vz} ${b.z}`);
});

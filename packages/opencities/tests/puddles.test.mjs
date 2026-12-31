import assert from "node:assert/strict";
import test from "node:test";
import { lieOf, rooftops, nightSources, nearbyLights, mirrorOf } from "../src/engine/explore/puddles.ts";
import { streetFragment } from "../src/engine/shaders.ts";

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

test("level ground is level, and a slope says which way it rises", () => {
  lieOf(() => 12, 40, 7).forEach((v) => near(v, 0));
  const [east, south, sunken] = lieOf((x, z) => 0.2 * x - 0.05 * z, 100, -30);
  near(east, 0.2); near(south, -0.05); near(sunken, 0);
});
test("a dip gathers water, and the top of a rise, which is just as level, doesn't", () => {
  const [e1, s1, dip] = lieOf((x, z) => 0.01 * (x * x + z * z), 0, 0), [e2, s2, top] = lieOf((x, z) => -0.01 * (x * x + z * z), 0, 0);
  for (const v of [e1, s1, e2, s2]) near(v, 0);
  assert.ok(dip > 0.1 && top < -0.1);
});
test("puddles mirror buildings where they stand, at their height, and nothing beside them", () => {
  // 40 meters wide from east to west and 20 deep, 60 meters east and 100 north of the middle. Outlines are east and north.
  const box = (low, high, more) => ({ id: "w1", low, high, ring: [[40, 90], [80, 90], [80, 110], [40, 110]].map(([x, y]) => ({ x, y })), box: { min: { x: 40, y: low, z: -110 }, max: { x: 80, y: high, z: -90 } }, ...more });
  const at = (roofs, x, z) => roofs[Math.floor((z + 256) / 4) * 128 + Math.floor((x + 256) / 4)], roofs = rooftops([box(5, 35), box(5, 20)], 0, 0);
  assert.equal(at(roofs, 60, -100), 35);
  for (const [x, z] of [[60, 100], [30, -100], [90, -100], [60, -80]]) assert.ok(at(roofs, x, z) < -100);
  assert.equal(roofs.filter((h) => h > 0).length, 50);
  // A portal is open, and what is too far away isn't drawn.
  assert.ok(rooftops([box(5, 35, { open: true })], 0, 0).every((h) => h < 0));
  assert.ok(rooftops([box(5, 35)], 900, 0).every((h) => h < 0));
});

test("boards, fronts and screens give puddles colored sources, regardless of board names", () => {
  const board = { at: [10, 20], out: 90, up: 5, size: [2, 4], hang: "wall", look: "plain", colors: ["#ff0000", "#ffffff"] };
  const lights = { boards: [board, { ...board, name: "Mapped name" }], fronts: [{ from: [2, 4], to: [6, 4], high: 4, color: "#00ff00" }], screens: [{ from: [3, 5], to: [7, 5], low: 2, high: 8, colors: ["#0000ff"] }, { from: [3, 9], to: [4, 9], low: 1, high: 2, colors: ["#ffffff"], quiet: true }] };
  const found = nightSources(lights, (at) => at, () => 10);
  assert.equal(found.length, 3);
  assert.deepEqual(nightSources({ boards: [board] }, (at) => at, () => 10), nightSources({ boards: [{ ...board, name: "Mapped name" }] }, (at) => at, () => 10));
  near(found[0].x, 10.14); near(found[0].y, 17); near(found[0].z, 20);
  assert.equal(found[1].color.g, 1); assert.equal(found[2].color.b, 1);
});

test("a stack of signs is one light in its strong color, and signs win over nearer shop windows", () => {
  const board = (x, up, color) => ({ at: [x, 0], out: 0, up, size: [1, 2], hang: "wall", look: "plain", colors: [color, "#000000"] });
  const [stack, ...rest] = nightSources({ boards: [board(5, 4, "#ffffff"), board(5, 7, "#ff0000"), board(5, 10, "#ffffff")] }, (at) => at, () => 0);
  assert.equal(rest.length, 0);
  assert.ok(stack.color.r > 2 * stack.color.g && stack.y > 5 && stack.y < 11);
  const front = (x) => ({ from: [x, 0], to: [x + 2, 0], high: 3, color: "#ffcc88" });
  const chosen = nearbyLights(nightSources({ boards: [20, 24, 28].map((x) => board(x, 4, "#ff0000")), fronts: [12, 14, 16, 18, 20, 22].map(front) }, (at) => at, () => 0), [], 0, 0);
  assert.equal(chosen.filter((s) => s.color.r > 5 * s.color.b).length, 3);
});

test("nearby reflections are bounded and headlights must point toward the viewer", () => {
  const fixed = nightSources({ boards: Array.from({ length: 10 }, (_, x) => ({ at: [x + 1, 0], out: 0, up: 2, size: [1, 1], hang: "wall", look: "plain", colors: ["#ffffff", "#000000"] })) }, (at) => at, () => 0);
  const car = (x, cos) => ({ x, y: 0, z: 5, sin: 0, cos, long: 4, pitch: 0 });
  const selected = nearbyLights(fixed, [car(0, -1), car(0, 1), car(90, -1)], 0, 0);
  assert.equal(selected.length, 7);
  // Half the car is 4 meters long, and its lamps sit just inside the front.
  near(selected.at(-1).z, 1.14); near(selected.at(-1).y, 0.65);
  const [uphill] = nearbyLights([], [{ ...car(0, -1), pitch: 0.2 }], 0, 0);
  assert.ok(uphill.y > 1.3 && uphill.z > 1.14 && uphill.z < 1.5);
  const mirror = mirrorOf();
  mirror.lights(selected);
  assert.equal(mirror.uniforms.uNightCount.value, 7);
  mirror.dark();
  assert.equal(mirror.uniforms.uNightCount.value, 0);
  mirror.dispose();
});

test("a light fades out before another takes its place", () => {
  const row = Array.from({ length: 12 }, (_, i) => ({ i, x: i * 5, y: 3, z: 0, width: 1, color: nightSources({ screens: [{ from: [0, 0], to: [1, 0], low: 0, high: 1, colors: ["#ffffff"] }] }, (at) => at, () => 0)[0].color }));
  let was = null, changed = 0;
  for (let x = 10; x < 45; x += 0.05) {
    const now = new Map(nearbyLights(row, [], x, 0).map((s) => [s.i, s.color.r]));
    assert.ok(now.size <= 6 && Math.max(...now.values()) === 1);
    if (was) for (let i = 0; i < 12; i++) { const a = was.get(i) ?? 0, b = now.get(i) ?? 0; if (was.has(i) !== now.has(i)) changed++; assert.ok(Math.abs(a - b) < 0.06, `${i} jumps from ${a} to ${b}`); }
    was = now;
  }
  assert.ok(changed > 4);
  assert.equal(row[0].color.r, 1);
});

test("only glowing marquee boxes contribute their own color", () => {
  const found = nightSources({ pylons: [{ at: [10, 20], turn: 90, boxes: [
    { x: 2, y: 3, w: 4, d: 1, low: 2, high: 6, color: "#ff0000", glow: 0.5 },
    { w: 4, d: 1, low: 2, high: 6, color: "#ffffff" },
  ] }] }, (at) => at, () => 10);
  assert.equal(found.length, 1);
  near(found[0].x, 13); near(found[0].z, 18); near(found[0].y, 14); near(found[0].color.r, 0.5);
});

test("phones get none of the night lights", () => {
  const wet = (small) => {
    const mirror = mirrorOf(small), names = Object.keys(mirror.uniforms).filter((n) => n.startsWith("uNight"));
    mirror.dispose();
    return names;
  };
  assert.equal(wet(false).length, 3);
  assert.deepEqual(wet(true), []);
  // Everything about these lights in the shader sits between the guards that a phone leaves out.
  assert.doesNotMatch(streetFragment.replace(/#ifndef SMALL[\s\S]*?#endif/g, ""), /uNight(Sources|Colors|Count)|reflectedLights|clearTo/);
});

test("a building on the way hides a light, wherever it stands, but never the one a sign hangs on", () => {
  // The shader's own lines, run here with small stand-ins for the parts of GLSL they use.
  const body = streetFragment.match(/float clearTo\(vec3 at, vec3 to\) \{([\s\S]*?)\n  \}\n/)[1]
    .replace("length(to.xz - at.xz)", "Math.hypot(to.x - at.x, to.z - at.z)").replace(/float\(k\)/g, "k").replace("roofAt(p.xz)", "roofAt(p.x, p.z)").replace(/\b(int|float|vec3) (?=\w+ =)/g, "let ");
  const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
  const clear = (from, to, roofs) => new Function("at", "to", "roofAt", "mix", body)(from, to, (x, z) => {
    // Between the middles of its cells a picture is blended, as the graphics card does.
    const u = (x + 256) / 4 - 0.5, v = (z + 256) / 4 - 0.5, i = Math.floor(u), j = Math.floor(v), at = (a, b) => roofs[b * 128 + a], fu = u - i, fv = v - j;
    return (at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv;
  }, mix);
  const block = (west, east) => ({ id: "w1", low: 0, high: 20, ring: [[west, -20], [east, -20], [east, 20], [west, 20]].map(([x, y]) => ({ x, y })), box: { min: { x: west, y: 0, z: -20 }, max: { x: east, y: 20, z: 20 } } });
  const eye = { x: 0, y: 0, z: 0 };
  for (let west = 8; west <= 60; west += 0.5) assert.equal(clear(eye, { x: 78, y: 6, z: 1 }, rooftops([block(west, west + 9)], 0, 0)), 0, `missed the building at ${west} m`);
  // It hangs in front of its own wall.
  for (let wall = 7; wall <= 75; wall += 0.5) assert.equal(clear(eye, { x: wall - 0.14, y: 6, z: 1 }, rooftops([block(wall, wall + 12)], 0, 0)), 1, `hid the sign at ${wall} m`);
  assert.equal(clear(eye, { x: 60, y: 30, z: 1 }, rooftops([block(40, 50)], 0, 0)), 1);
});

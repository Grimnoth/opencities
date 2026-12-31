import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import SIZES from "../src/engine/explore/bird-sizes.json" with { type: "json" };
import PLACES from "../src/engine/explore/wildlife-places.json" with { type: "json" };
import { LOOKS } from "../src/engine/explore/bird-looks.ts";
import { NAMES } from "../src/engine/explore/bird-names.ts";
import { crownTop, seatsOf, spacing } from "../src/engine/explore/bird-seats.ts";
import { birdShape } from "../src/engine/explore/bird-shape.ts";
import { membersOf } from "../src/engine/explore/bird-ways.ts";
import { animalsOf, wildlifeOf } from "../src/engine/explore/wildlife.ts";
import { Stage } from "../src/engine/stage.ts";
import { SQUIRRELS } from "../src/engine/explore/squirrel.ts";

// The same chances in every run.
let seed = Number(process.env.SEED ?? 7);
Math.random = () => { let t = (seed = (seed + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// A park of 400 m with a street through it, a house of 8 m beside the street, trees, lamps and a pond.
const square = (x, z, r) => [x - r, z - r, x + r, z - r, x + r, z + r, x - r, z + r].map((v, i) => (i % 2 ? -v * 2 : v * 2));
const house = (x, z) => x > 6 && x < 26 && z > -40 && z < 40, ground = () => 0;
const world = { ground, bridge: () => -Infinity, brim: (x, y) => y + 1, push: ({ x, z }) => house(x, z), floor: (x, y, z) => (house(x, z) && y > 6 ? 8 : 0) };
const trees = Array.from({ length: 40 }, (_, i) => ({ x: -40 + (i % 8) * 6, z: -60 + Math.floor(i / 8) * 24, r: 0.2, tall: 4, high: 9, shape: 0, turn: i }));
const things = { clear: (x, z, half = 0) => trees.every((t) => Math.hypot(t.x - x, t.z - z) > 1.2 + half), treesNear: (x, z) => trees.filter((t) => Math.hypot(t.x - x, t.z - z) < 32), standing: Array.from({ length: 10 }, (_, i) => ({ x: -4.5, z: i * 20 - 100, r: 0.1, tall: 8 })) };
const land = { green: [square(0, 0, 200)], water: [square(-50, 0, 20)], land: [], islands: [], inland: true };
const uniforms = (night = 0) => Object.fromEntries(["uSun", "uBeam", "uShade", "uHorizon", "uStorm", "uFar", "uNight"].map((k) => [k, { value: k === "uNight" ? night : 1 }]));
function here(animals, night = 0, scene = new THREE.Scene(), wires) {
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 1000), life = wildlifeOf(scene, world, { edge: (x) => Math.abs(x) - 4 }, things, uniforms(night), land, false, animals, undefined, undefined, wires);
  camera.position.set(0, 2, 0); camera.updateMatrixWorld();
  const me = { x: -10, y: 0, z: 0 };
  return { life, me, run(seconds, each, others) { for (let i = 0; i < seconds * 30; i++) { life.follow(1 / 30, me, 0, camera, others); each?.(life.flocks.filter((l) => l.on)); } return life.flocks.filter((l) => l.on); } };
}
const between = (a, b) => a + Math.random() * (b - a);
const sound = (b) => [b.x, b.y, b.z, b.yaw, b.pitch, b.bank, b.look, b.down, b.beat].every(Number.isFinite);

test("every bird has a shape with real sizes", () => {
  for (const [id, look] of Object.entries(LOOKS)) {
    assert.ok(SIZES[look.like ?? id], `${id} has no measurements`);
    for (const plain of [true, false]) { const { geometry, measures: m } = birdShape(id, look, plain); assert.ok(geometry.attributes.position.array.every(Number.isFinite), id); assert.ok(m.tip > 0.05 && m.tip < 1.8 && m.tall > 0.03 && m.tall < 1.9, `${id}: ${m.tip} by ${m.tall}`); }
  }
});
test("cities list only birds and squirrels that we draw", () => {
  for (const place of Object.keys(PLACES)) {
    const { birds, squirrel } = animalsOf(place), said = PLACES[place].birds.split(" ");
    assert.equal(birds.length, said.length, place); assert.equal(new Set(birds.map(([id]) => id)).size, birds.length, place);
    for (const [id, n] of birds) assert.ok(n > 0 && membersOf(id, 8).every((b) => LOOKS[b]), `${place}: ${id}`);
    assert.ok(!squirrel || SQUIRRELS[squirrel]);
  }
  for (const id of Object.keys(NAMES)) assert.ok(membersOf(id, 3).every((b) => LOOKS[b]), id);
});
test("birds come down on the ground, roof edges, trees, lamps and water, never on the road", () => {
  const { run } = here({ birds: [["pigeon", 5], ["mallard", 4], ["common-myna", 4], ["great-tit", 4], ["herring-gull", 4]] }), found = new Set();
  run(240, (on) => { for (const l of on) for (const b of l.birds) {
    assert.ok(sound(b), l.id);
    if (b.how !== "stand") { if (b.y < 7.4) assert.ok(!(b.x > 6.6 && b.x < 25.4 && Math.abs(b.z) < 39.4), "through a house"); continue; }
    found.add(b.seat);
    if (b.seat === "roof") { assert.equal(b.y, 9); assert.ok(Math.min(b.x - 6, 26 - b.x, b.z + 40, 40 - b.z) < 0.4, "at the edge"); }
    else if (b.seat === "ground" || b.seat === "lawn" || b.seat === "shore") assert.ok(Math.abs(b.x) > 4.2 && b.y === 0, "on the road");
    else if (b.seat === "water") assert.ok(b.x < -30 && b.x > -70, "off the pond");
  } });
  for (const s of ["ground", "lawn", "roof", "tree", "lamp", "water"]) assert.ok(found.has(s), s);
});
test("a flock flees from whoever comes close, also from others, and comes down elsewhere", () => {
  for (const other of [false, true]) {
    const { run, me } = here({ birds: [["pigeon", 1]] }), l = run(3).find((f) => f.birds.every((b) => b.how === "stand") && f.birds[0].seat !== "roof" && f.birds[0].seat !== "tree"), was = { ...l.birds[0] };
    const near = { x: was.x + 0.6, y: was.y, z: was.z };
    if (other) run(1, null, [near]); else { Object.assign(me, near); run(1); }
    assert.ok(l.birds.every((b) => b.how !== "stand" || Math.hypot(b.x - near.x, b.z - near.z) > 1.9), "still there");
    run(60, null, other ? [near] : []);
    for (const b of l.birds) if (b.how === "stand") assert.ok(Math.hypot(b.x - near.x, b.z - near.z) > 1.5);
  }
});
test("nobody runs through a hen, also when they keep after her", () => {
  let hits = 0;
  for (let n = 0; n < 40; n++) {
    const { run, me, life } = here({ birds: [["chicken", 1]] }), l = run(3)[0], hen = l.birds[0], a = Math.random() * 6.28, camera = new THREE.PerspectiveCamera();
    l.birds.length = 1; l.wait = 0; for (const o of life.flocks) if (o !== l) { o.on = false; o.birds = []; o.wait = 1e9; }
    Object.assign(hen, { how: "stand", x: -12, y: 0, z: 0, aim: null, seat: "lawn", home: { x: -12, y: 0, z: 0 } });
    let dx = Math.sin(a), dz = Math.cos(a), under = 0; Object.assign(me, { x: -12 - dx * 14, z: -dz * 14 });
    // As fast as an avatar walks, and always toward her.
    for (let t = 0; t < 3; t += 1 / 60) {
      const x = hen.x - me.x, z = hen.z - me.z, d = Math.hypot(x, z) || 1; dx += (x / d - dx) * 0.06; dz += (z / d - dz) * 0.06;
      me.x += (dx * 16) / 60; me.z += (dz * 16) / 60; life.follow(1 / 60, me, 16, camera);
      if (Math.hypot(hen.x - me.x, hen.z - me.z) < 0.45 && hen.y < 1) under += 1 / 60;
    }
    if (under > 0.2) hits++;
  }
  assert.ok(hits < 4, `${hits} of 40 times under someone's feet`);
});
test("birds stay on top of a path that is laid under them", () => {
  let laid = 0; const floor = world.floor; world.floor = (x, y, z) => Math.max(floor(x, y, z), laid);
  try {
    const { run } = here({ birds: [["pigeon", 1]] }); run(3); laid = 0.08;
    const birds = run(3).flatMap((l) => l.birds).filter((b) => b.how === "stand" && !b.aim && (b.seat === "ground" || b.seat === "lawn"));
    assert.ok(birds.length > 3); for (const b of birds) assert.ok(Math.abs(b.y - 0.08) < 0.03, `at ${b.y}`);
  } finally { world.floor = floor; }
});
test("chickens run first, and owls come out only at night", () => {
  const { run, me } = here({ birds: [["chicken", 1]] }), l = run(3)[0], b = l.birds[0]; l.birds.length = 1; Object.assign(me, { x: b.x + 2, y: 0, z: b.z }); run(1);
  assert.ok(b.y < 0.1); assert.ok(Math.hypot(b.x - me.x, b.z - me.z) > 2.05);
  const animals = { birds: [["tawny-owl", 1], ["pigeon", 9]] };
  assert.ok(here(animals).run(20).every(({ id }) => id === "pigeon"));
  const night = here(animals, 1).run(20); assert.ok(night.length && night.every(({ id, birds: [o] }) => id === "tawny-owl" && ["tree", "roof", "lamp"].includes(o.seat)));
});
test("birds on a roof sit in small groups with gaps between them, and look different ways", () => {
  for (let k = 0; k < 200; k++) {
    const at = spacing(8, 0.2), gaps = at.slice(1).map((v, i) => v - at[i]);
    assert.ok(gaps.every((g) => g >= 0.2 - 1e-9)); assert.ok(Math.max(...gaps) > 1.5 * Math.min(...gaps), gaps.join());
  }
  const { find, read } = seatsOf(world, { edge: (x) => Math.abs(x) - 4 }, things, land); while (!read(50));
  const rows = Array.from({ length: 400 }, () => find("roof", 5, between(-20, 20), 8, 0.33, () => false)).filter((r) => r?.length === 8), yaws = rows.flat().map((p) => p.yaw);
  assert.ok(rows.length > 20); assert.ok(yaws.some((y) => Math.abs(y - yaws[0]) > 2));
});
test("a small bird rises out of a lawn, and sits on the stems of tall grass, which larger birds avoid", () => {
  const camera = new THREE.PerspectiveCamera(60, 1.6, 0.1, 1000); camera.position.set(-10, 2, 0); camera.updateMatrixWorld();
  const turf = wildlifeOf(new THREE.Scene(), world, { edge: (x) => Math.abs(x) - 4 }, things, uniforms(), land, false, { birds: [["house-sparrow", 1]] }, undefined, () => 0.085);
  for (let i = 0; i < 90; i++) turf.follow(1 / 30, { x: -10, y: 0, z: 0 }, 0, camera);
  const lifts = turf.flocks.filter((l) => l.on).flatMap((l) => l.birds).filter((b) => b.how === "stand" && ["lawn", "ground"].includes(b.seat)).map((b) => b.lift);
  assert.ok(Math.max(...lifts) > 0.03 && Math.max(...lifts) < 0.085, `${lifts}`);
  const grass = { tall: (x) => (x < -6 ? 0.5 : 0), stem: (x, z) => ({ x, y: 0.45, z }) }, { find, read, footing } = seatsOf(world, { edge: (x) => Math.abs(x) - 4 }, things, land, grass); while (!read(50));
  assert.equal(footing(-12, 5, 0.6), null); assert.equal(find("lawn", -12, 5, 4, 0.8, () => false), null);
  const small = find("lawn", -12, 5, 4, 0.12, () => false); assert.ok(small.length > 1 && small.every((p) => p.stem && p.y === 0.45));
});
test("a treetop is on the crown", () => {
  for (let shape = 0; shape < 17; shape++) { const tops = Array.from({ length: 40 }, (_, k) => crownTop({ x: 5, z: 5, r: 0.2, tall: 4, high: 10, shape, turn: 20 }, 2, k)).filter(Boolean); assert.ok(tops.length, `${shape}`); for (const t of tops) assert.ok(t.y > 5 && t.y <= 12.6 && Math.hypot(t.x - 5, t.z - 5) < 7, `${shape}: ${t.y}`); }
});
test("a bird keeps its far shape until its near one is ready", async () => {
  // A near shape has over 1,000 corners.
  let near;
  const stage = new Stage((what) => what.children.some((o) => o.geometry.attributes.position.count > 1000) ? new Promise((done) => { near = done; }) : Promise.resolve());
  const waiting = () => { let n = 0; for (const part of stage.children) if (!part.visible) part.traverse((o) => { n += o.count ?? 0; }); return n; };
  const { run, me, life } = here({ birds: [["pigeon", 1]] }, 0, stage), wait = () => new Promise(setImmediate);
  run(3);
  // Whoever stands beside a bird that the camera sees gets its near shape, here while the far one is still getting ready.
  for (let i = 0; i < 30; i++) { const b = life.flocks.filter((l) => l.on).flatMap((l) => l.birds).find((b) => b.how === "stand"); if (b) { Object.assign(b, { x: -5, y: 0, z: -12, aim: null }); Object.assign(me, { x: 0, z: -12 }); } run(1 / 30); }
  await wait(); run(1 / 30);
  assert.ok(near, "no near shape was made"); assert.equal(waiting(), 0, "birds are drawn with a shape that nobody sees yet");
});
test("it stays light: under a millisecond a frame", () => {
  const { run, life } = here({ birds: [["pigeon", 5], ["starling", 4], ["great-tit", 4], ["swift", 4]] }); run(10);
  const t = performance.now(); run(20); const each = (performance.now() - t) / 600; life.dispose();
  assert.ok(each < 1, `${each.toFixed(2)} ms`);
});

test("wire seats stay near the chosen span point, face across the line, and avoid roofs", () => {
  const wires = (x) => [{ length: 200, along: x + 100, at: (d) => ({ x: d - 100, y: 6, z: 0 }), yaw: 0, present: () => true }];
  const { find } = seatsOf(world, { edge: (x) => Math.abs(x) - 4 }, things, land, undefined, wires);
  const row = find("wire", 0, 0, 4, 0.3, () => false);
  assert.ok(row?.length === 4);
  assert.ok(row.every((p) => p.y === 6 && p.z === 0 && Math.abs(Math.sin(p.yaw)) < 0.25));
  assert.ok(row.slice(1).every((p, i) => p.x - row[i].x >= 0.54));
  const near = find("wire", 70, 0, 1, 0.3, () => false);
  assert.ok(near && Math.abs(near[0].x - 70) < 3);
  assert.equal(find("wire", 15, 0, 1, 0.3, () => false), null, "a wire through a roof is not a perch");
  assert.equal(find("wire", 0, 0, 1, 0.3, () => true), null, "taken wire seats are skipped");
});

test("pigeons sit together on a line and leave when it disappears", () => {
  let visible = true;
  const wires = (_x, z) => visible ? [{ length: 200, along: 100 + z, yaw: Math.PI / 2, present: () => visible, at: (d) => ({ x: 0, y: 8, z: d - 100 }) }] : [];
  const { run, life } = here({ birds: [["pigeon", 1]] }, 0, new THREE.Scene(), wires);
  const perched = (l) => l.birds.filter((b) => b.seat === "wire" && b.how === "stand");
  let row;
  for (let i = 0; i < 120 && !row; i++) row = run(1).map(perched).find((birds) => birds.length >= 2);
  assert.ok(row?.every((b) => b.x === 0 && b.y === 8));
  visible = false;
  assert.equal(run(1).flatMap(perched).length, 0);
  life.dispose();
});

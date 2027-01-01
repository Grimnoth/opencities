import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { WebGLPrograms } from "three/src/renderers/webgl/WebGLPrograms.js";
import { buildCity } from "../src/engine/build.ts";
import { STYLES } from "../src/engine/styles.ts";
import { trainInView } from "../src/engine/train-follow.ts";

globalThis.matchMedia = () => ({ matches: false });
globalThis.innerWidth = 1200;

/** three.js's own answer to which program a shape is drawn with. */
const renderer = { getRenderTarget: () => null, state: { buffers: { depth: { getReversed: () => false } } }, toneMapping: 0, shadowMap: { enabled: false }, outputColorSpace: "srgb", xr: { enabled: false } };
const programs = new WebGLPrograms(renderer, { get: () => null }, { has: () => true, get: () => null }, { precision: "highp", getMaxPrecision: (p) => p, logarithmicDepthBuffer: false }, {}, { numPlanes: 0, numIntersection: 0 });
const lights = new Proxy({}, { get: (_, k) => (k === "probe" || k === "hash" ? {} : []) });
const programOf = (mesh) => programs.getProgramCacheKey(programs.getParameters(mesh.material, lights, [], new THREE.Scene(), mesh, []));

const empty = { reach: 4000, buildings: [], stadiums: [], roads: [], green: [], water: [], land: [], piers: [], islands: [], decks: [], posts: [] };
const tracks = () => ({
  period: 120, cars: { end: { long: 20, paint: ["#ffffff", "#2b8fd0", "#1f4f9e", "#c9ced2"], nose: 2 } }, trains: { short: { cars: ["end", "-end"], speed: 20 } },
  tracks: [[0, 0, 0, 0, 10000, 0, 0]], platforms: [], roofs: [], masts: [100, 30, 0, 0],
  routes: [{ name: "a", line: [0, 0, 0, 10000, 0, 0], long: 1000, speed: 20, stops: [[300, 30]], hidden: [] }], trips: [[0, "short", 0]],
});
const lifts = { lifts: [{ id: 1, points: [[0, 0, 1], [0, 0.001, 0], [0, 0.002, 1]] }] };
const partsOf = (group) => { const out = []; group.traverse((o) => { if (o.material) out.push(o); }); return out; };

test("tracks, posts, trains and lifts come one after another, each once the graphics chip is free, and all of them come", async (t) => {
  const city = await buildCity(empty, STYLES.city, { base: "", photos: null }, async () => {});
  t.after(city.dispose);
  let whole = 0;
  const seen = [], shown = () => partsOf(city.scene).filter((o) => whole.has(o));
  await city.addRails(tracks(), lifts, [0, 0], async () => {}, async (group) => { whole = new Set(partsOf(group)); }, undefined, async () => { seen.push(shown()); });
  assert.equal(shown().length, whole.size, "nothing is left out");
  assert.ok(seen.length >= 5, `${seen.length} steps`);
  const known = new Set();
  for (const [i, parts] of seen.entries()) {
    const fresh = new Set(parts.map(programOf).filter((k) => !known.has(k)));
    // The lifts have ropes and cabins of their own, and nothing before them is as heavy as a track.
    if (i < seen.length - 1) assert.ok(fresh.size <= 1, `step ${i} asks for ${fresh.size} new programs`);
    for (const k of fresh) known.add(k);
  }
  assert.ok(seen[0].every((o) => o.renderOrder === 7), "the beds come first");
});

test("a cutting gets its floor and both stencil passes together before the overlays", async (t) => {
  const city = await buildCity(empty, STYLES.city, { base: "", photos: null }, async () => {});
  t.after(city.dispose);
  const data = tracks();
  data.tracks[0][3] = -50;
  let group;
  const turns = [];
  await city.addRails(data, null, [0, 0], async () => {}, async (g) => { group = g; }, undefined, async () => {
    turns.push(partsOf(group).filter((o) => o.material.depthWrite || o.material.stencilWrite || o.material.colorWrite).map((o) => o.renderOrder));
  });
  const opening = turns.findIndex((orders) => orders.some((n) => n < 7));
  assert.ok(opening > 0);
  assert.deepEqual(turns[opening].filter((n) => n < 7).sort(), [6.8, 6.9, 6.92]);
  assert.ok(turns.findIndex((orders) => orders.includes(8)) > opening);
});

test("a map that closes meanwhile gets no more parts", async () => {
  const city = await buildCity(empty, STYLES.city, { base: "", photos: null }, async () => {});
  let group, steps = 0;
  await city.addRails(tracks(), null, [0, 0], async () => {}, async (g) => { group = g; }, undefined, async () => { if (++steps === 2) city.dispose(); });
  assert.equal(steps, 2);
  assert.equal(group.parent, null);
});

test("a map that loses its tracks and gets them again draws them once", async (t) => {
  const city = await buildCity(empty, STYLES.city, { base: "", photos: null }, async () => {});
  t.after(city.dispose);
  const groups = [];
  let steps = 0, again;
  const add = (free) => city.addRails(tracks(), null, [0, 0], async () => {}, async (g) => { groups.push(g); }, undefined, free);
  await add(async () => { if (++steps === 2) { city.restore({}, () => {}); again = add(async () => {}); } });
  await again;
  assert.equal(steps, 2, "the first ones stop");
  assert.equal(groups[0].parent, null);
  assert.ok(groups[1].parent, "and the second ones are all there");
});

test("beds and posts share one program", async (t) => {
  const { buildRails } = await import("../src/engine/rails.ts");
  const made = await buildRails(tracks(), () => 0, { defines: {}, uniforms: {} }, async () => {}, "", { color: "#b8ad9c", paint: { uPaint: { value: null }, uHalf: { value: 1 } } });
  t.after(() => made.dispose());
  const bed = made.group.children.find((m) => m.renderOrder === 7), post = made.group.children.find((m) => m.renderOrder === 11 && m.count === 1 && m.material.uniforms.uLooks);
  assert.ok(bed && post);
  assert.equal(programOf(bed), programOf(post));
  assert.deepEqual([...bed.instanceMatrix.array], new THREE.Matrix4().elements);
});

test("a tap doesn't reach a train through the tracks above it, and a train in the open doesn't hide itself", async (t) => {
  const { buildRails } = await import("../src/engine/rails.ts");
  const made = await buildRails(tracks(), () => 0, { defines: {}, uniforms: {} }, async () => {}, "", { color: "#b8ad9c" });
  t.after(() => made.dispose());
  made.group.updateMatrixWorld(true);
  const down = new THREE.Ray(new THREE.Vector3(500, 50, 0), new THREE.Vector3(0, -1, 0)), inView = (distance) => trainInView(down, distance, [], () => -100, made.group);
  assert.equal(inView(60), false, "a train 10 m under the tracks");
  assert.equal(inView(45), true, "a train on them");
});

test("Chicago's own signals, platforms and crossing lights come in turn too", async (t) => {
  const { readFileSync } = await import("node:fs"), read = (name) => JSON.parse(readFileSync(new URL(`../../../places/us/chicago/${name}.json`, import.meta.url), "utf8"));
  const { buildRails } = await import("../src/engine/rails.ts"), center = read("place").center;
  const made = await buildRails(read("rails"), () => 0, { defines: {}, uniforms: {} }, async () => {}, "us", { color: "#b8ad9c" }, { id: "us/chicago", center, roads: read("scene").roads });
  t.after(() => made.dispose());
  made.cross([]);
  const later = new Set(made.inTurn.flat());
  assert.deepEqual(made.group.children.filter((o) => !later.has(o) && o.renderOrder !== 7), []);
  assert.ok(made.group.children.filter((o) => o.isGroup).length >= 4);
  made.clock(542.51);
  const ray = new THREE.Ray(new THREE.Vector3(-949.73, 100, 3002.44), new THREE.Vector3(0, -1, 0));
  assert.equal(made.pickTrain(ray)?.name, "Red");
  made.group.remove(...later);
  assert.equal(made.pickTrain(ray), undefined);
  for (const turn of made.inTurn) made.group.add(...turn);
  assert.equal(made.pickTrain(ray)?.name, "Red");
});

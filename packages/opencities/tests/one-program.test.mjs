import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { buildCity } from "../src/engine/build.ts";
import { buildHills } from "../src/engine/hills.ts";
import { STONES } from "../src/engine/shaders.ts";
import { STYLES } from "../src/engine/styles.ts";
import { WebGLPrograms } from "three/src/renderers/webgl/WebGLPrograms.js";

globalThis.matchMedia = () => ({ matches: false });
globalThis.innerWidth = 1200;

/** three.js's own answer to which program a shape is drawn with. It depends on the material and also on the shape, such as whether it has normals. */
const renderer = { getRenderTarget: () => null, state: { buffers: { depth: { getReversed: () => false } } }, toneMapping: 0, shadowMap: { enabled: false }, outputColorSpace: "srgb", xr: { enabled: false } };
const programs = new WebGLPrograms(renderer, { get: () => null }, { has: () => true, get: () => null }, { precision: "highp", getMaxPrecision: (p) => p, logarithmicDepthBuffer: false }, {}, { numPlanes: 0, numIntersection: 0 });
const lights = new Proxy({}, { get: (_, k) => (k === "probe" || k === "hash" ? {} : []) });
const programOf = (mesh) => programs.getProgramCacheKey(programs.getParameters(mesh.material, lights, [], new THREE.Scene(), mesh, []));
const square = (x, y, side) => [x, y, x + side, y, x + side, y + side, x, y + side];
const empty = { reach: 4000, buildings: [], stadiums: [], roads: [], green: [], water: [], land: [], piers: [], islands: [], decks: [], posts: [] };
const slope = { half: 10, across: 3, steps: new Array(9).fill(0) };

test("the floors and walls of cut-open ground are drawn with the ground's own program, and nothing is cut out of them", (t) => {
  const edge = [[-5, -5], [-4, -5], [-4, -4], [-5, -4]];
  const { mesh } = buildHills({ ...slope, pits: [{ edge, floor: [edge.map(([x, z]) => [x, z, -2])] }] }, [], {});
  const [under] = mesh.children;
  t.after(() => { for (const m of [mesh, under]) { m.geometry.dispose(); m.material.dispose(); } });
  assert.equal(programOf(under), programOf(mesh));
  assert.equal(mesh.material.uniforms.uPitBox.value.length, under.material.uniforms.uPitBox.value.length);
  assert.ok(mesh.material.uniforms.uPitBox.value.every((b) => b.x < b.z && b.y < b.w), "the ground is cut");
  assert.ok(under.material.uniforms.uPitBox.value.every((b) => b.x > b.z && b.y > b.w), "its floors aren't");
});

for (const [where, sand] of [["with a beach", [square(-300, -300, 60)]], ["without one", []]]) test(`the sea shares the program of a shore ${where}`, async (t) => {
  const city = await buildCity({ ...empty, land: [square(-300, -300, 600)], sand, hills: slope }, STYLES.city, { base: "", photos: null }, async () => {});
  t.after(city.dispose);
  const flat = city.scene.children.filter((m) => m.material?.uniforms?.uWater && m.material.uniforms.uLamp);
  const sea = flat.find((m) => m.material.uniforms.uWater.value === 1), shore = flat.find((m) => m !== sea && m.material.stencilZPass === THREE.ReplaceStencilOp);
  assert.ok(sea && shore);
  assert.equal(shore.material.defines.SHORE, sand.length ? 1 : undefined);
  assert.equal(programOf(sea), programOf(shore));
  assert.equal(sea.material.uniforms.uPaint, shore.material.uniforms.uPaint);
});

test("pit floors take their colors from the photo beyond the edge, as the cliffs around them do", async (t) => {
  const edge = [[-5, -5], [-4, -5], [-4, -4], [-5, -4]], pits = [{ edge, floor: [edge.map(([x, z]) => [x, z, -2])] }];
  const city = await buildCity({ ...empty, inland: true, hills: { ...slope, pits }, beyond: { half: 40, across: 5, steps: new Array(25).fill(0), ring: 0 } }, { ...STYLES.city, stone: Object.keys(STONES)[0], rock: "#888888" }, { base: "", photos: null }, async () => {});
  t.after(city.dispose);
  const ground = city.scene.children.find((m) => m.children[0]?.material?.uniforms?.uPitBox), [under] = ground.children;
  assert.ok(ground.material.uniforms.uBeyond);
  for (const k of ["uBeyond", "uSeen", "uBeyondHalf"]) assert.equal(under.material.uniforms[k], ground.material.uniforms[k], k);
  assert.equal(programOf(under), programOf(ground));
});

// The scripts of the import-buildings skill: other people's materials get our names, flags come off, and the search shows only what is new.
import assert from "node:assert/strict";
import { test } from "node:test";
import { kindOf, rename } from "../../../.agents/skills/import-buildings/materials.mjs";
import { fresh, line, since } from "../../../.agents/skills/import-buildings/search.mjs";
import { readGlb, surfaceOf } from "../src/builder/glb.mjs";

/** A .glb with one triangle for each material, each in a mesh and a node of its own. */
function glb(materials) {
  const bin = Buffer.from(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]).buffer);
  const json = Buffer.from(JSON.stringify({ asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: materials.map((_, i) => i) }], nodes: materials.map((_, mesh) => ({ mesh })), meshes: materials.map((_, material) => ({ primitives: [{ attributes: { POSITION: 0 }, material }] })), materials, accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: "VEC3", min: [0, 0, 0], max: [1, 1, 0] }], bufferViews: [{ buffer: 0, byteLength: bin.length }], buffers: [{ byteLength: bin.length }] }));
  const j = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]), h = Buffer.alloc(20), b = Buffer.alloc(8);
  h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + j.length + bin.length, 8); h.writeUInt32LE(j.length, 12); h.writeUInt32LE(0x4e4f534a, 16);
  b.writeUInt32LE(bin.length, 0); b.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([h, j, b, bin]);
}
const jsonOf = (b) => JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12)));

test("a material's usual name picks our surface, and only that one", () => {
  for (const [name, kind] of [["wall", "stone"], ["window_lit", "glass"], ["gold", "gold"], ["led", "lamp"], ["floodlit", "flood"], ["frame", "metal"], ["roof", "roof"], ["blue2", "paint"], ["flagstone", "paint"], ["flagpole", "paint"]]) assert.equal(kindOf(name), kind, name);
  const { glb: out } = rename(glb([{ name: "window_frame_metal" }, { name: "roof_glass" }, { name: "blue" }]));
  assert.deepEqual(jsonOf(out).materials.map((m) => surfaceOf(m)), [8, 3, 4]);
});

test("your own names win, also over a flag", () => {
  assert.equal(kindOf("wall", { wall: "brick" }), "brick");
  assert.equal(kindOf("wall", { wall: null }), null);
  assert.equal(kindOf("flag", { flag: "paint" }), "paint");
});

test("a flag comes off, and what is left is still a model that we can read", async () => {
  const { glb: out, said } = rename(glb([{ name: "wall" }, { name: "flag" }, { name: "led", emissiveFactor: [1, 1, 1] }, { name: "blue", emissiveFactor: [1, 1, 1] }])), g = jsonOf(out);
  assert.deepEqual(said[1], ["flag", null]);
  assert.equal(out.readUInt32LE(8), out.length);
  assert.deepEqual(g.nodes.map((n) => n.mesh), [0, undefined, 1, 2]);
  assert.deepEqual(g.meshes.map((m) => m.primitives[0].material), [0, 2, 3]);
  assert.deepEqual([g.materials[2].emissiveFactor, g.materials[3].emissiveFactor], [[1, 1, 1], undefined]);
  await readGlb(out);
});

test("a file that isn't a .glb is refused", () => assert.throws(() => rename(Buffer.from("not a model, just some words")), /isn't a \.glb/));

test("the search shows each new project once, without forks", () => {
  const r = (full_name, stargazers_count, more) => ({ full_name, stargazers_count, fork: false, license: null, description: "a\n city", ...more });
  assert.deepEqual(fresh([r("a/one", 1), r("b/two", 5), r("a/one", 1), r("c/seen", 9), r("d/fork", 9, { fork: true })], ["c/seen"]).map((x) => x.full_name), ["b/two", "a/one"]);
  assert.equal(line(r("a/one", 1)), "a/one | no license | 1 stars | a city");
  assert.equal(since("2026-12-31", 10), "2026-12-28");
  assert.equal(since(null, 10, Date.parse("2026-12-31T05:00:00Z")), "2026-12-21");
});

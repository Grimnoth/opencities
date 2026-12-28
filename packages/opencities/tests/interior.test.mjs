import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { checkInterior, checkInteriorModel } from "../src/check.mjs";
import { lightsOf } from "../src/engine/room.ts";

const pantheon = JSON.parse(readFileSync(new URL("../../../places/it/rome/interiors/r3374342.json", import.meta.url), "utf8"));
const check = (change, building) => checkInterior({ ...pantheon, ...change }, "r3374342.json", new Set(["r3374342"]), building);

test("only public places get an inside", () => {
  assert.deepEqual(check({}, { use: "temple" }), []);
  assert.match(check({ public: undefined })[0], /"public"/);
  assert.match(check({ public: { source: "https://example.org/visit" } })[0], /"public"/);
  assert.match(check({}, { homes: ["r3374342"] })[0], /private home/);
  for (const use of ["house", "apartments", "residential"]) assert.match(check({}, { use })[0], /people live/);
  for (const use of ["police", "prison", "diplomatic", "military"]) assert.match(check({}, { use })[0], /secured place/);
});

test("people arrive on the floor", () => {
  for (const at of [[0, 40], pantheon.columns[0].slice(0, 2)]) assert.match(check({ start: { at, facing: 0 } }).join(), /on the floor/);
});

test("a room's light is its own, and dims at night without one for it", () => {
  const { night, ...light } = pantheon.light;
  assert.deepEqual(check({ light }), []);
  assert.match(check({ light: { day: { ...light.day, sky: "white" } } }).join(), /light\.day/);
  assert.match(check({ light: { day: light.day, night: { ...night, fill: 9 } } }).join(), /light\.night/);
  const [day, dark] = lightsOf({ light });
  assert.ok(dark.fill < day.fill && dark.spots.length === 0);
  assert.ok(lightsOf({})[0].fill > 0);
});

/** A .glb that holds only its description. */
const glb = (json) => {
  const text = Buffer.from(JSON.stringify(json)), head = Buffer.alloc(20);
  head.write("glTF"); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + text.length, 8); head.writeUInt32LE(text.length, 12); head.write("JSON", 16);
  return Buffer.concat([head, text]);
};

test("a room's model holds everything itself, in plain shapes", () => {
  assert.deepEqual(checkInteriorModel(readFileSync(new URL("../../../places/it/rome/interiors/r3374342.glb", import.meta.url))), []);
  assert.match(checkInteriorModel(Buffer.from("not a model"))[0], /isn't a glTF/);
  assert.match(checkInteriorModel(glb({ buffers: [{ uri: "https://example.org/a.bin" }] }))[0], /another file/);
  assert.match(checkInteriorModel(glb({ images: [{ bufferView: 0 }] }))[0], /pictures/);
  assert.match(checkInteriorModel(glb({ extensionsRequired: ["KHR_draco_mesh_compression"] }))[0], /extensions/);
  assert.match(checkInteriorModel(glb({ nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ indices: 0 }] }], accessors: [{ count: 200_000 }] }))[0], /triangles/);
});

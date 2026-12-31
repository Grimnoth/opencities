import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";

// Just enough of a page to draw a name on.
const nothing = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : nothing), apply: () => nothing, set: () => true });
globalThis.matchMedia = () => ({ matches: false });
globalThis.document = { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => nothing }), fonts: { load: async () => [], ready: Promise.resolve() } };
const { othersOf } = await import("../src/engine/explore/others.ts");

test("birds learn where the other people nearby are, and how fast they move", () => {
  const others = othersOf({ scene: new THREE.Scene(), light: {}, renderer: {}, ground: () => 0, folder: "", car: "", named: () => false }), camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1000);
  const at = (x) => ({ x, y: 0, z: 0, turn: 0, air: false, way: "walk" });
  assert.deepEqual(others.around(130), []);
  for (let t = 0; t <= 1; t += 0.1) { others.set("near", "a", at(5 + t * 2), "", t); others.set("far", "a", at(900), "", t); others.step(0.1, new THREE.Vector3(), camera, 1, null, null, t); }
  const found = others.around(130, 1);
  assert.equal(found.length, 1, "only who is close");
  assert.ok(found[0].x > 5 && found[0].x < 8 && found[0].speed > 0.5 && found[0].speed < 4, JSON.stringify(found[0]));
});

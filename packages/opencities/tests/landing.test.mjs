import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { landingsOf } from "../src/engine/explore/landing.ts";

// A street along z at x = 0, a river from x = 100 to 300 with a bridge over it at z = 0, and the next city past z = 400. Map files count in half meters, north up.
const square = (x0, z0, x1, z1) => [x0, z0, x1, z0, x1, z1, x0, z1].map((v, i) => (i % 2 ? -v * 2 : v * 2));
const data = { reach: 500, roads: [[10, 0, 1000, 0, -1000]], decks: [[12, 160, 0, 40, 640, 0, 40]], water: [square(100, -500, 300, 500)], land: [], islands: [square(190, 190, 210, 210)], piers: [] };
const lands = landingsOf(data, () => 0, (_, z) => z < 400);
const wall = (x0, z0, x1, z1, high) => ({ id: "w1", ring: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => new THREE.Vector2(x, -z)), low: 0, high, box: new THREE.Box3(new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x1, high, z1)) });
/** Looks at a spot from above and to the south, as the map does. */
const at = (x, z, y = 0) => { const from = new THREE.Vector3(x, 300, z + 400); return new THREE.Ray(from, new THREE.Vector3(x, y, z).sub(from).normalize()); };
const near = (a, b, off = 0.5) => assert.ok(Math.abs(a - b) < off, `${a} is not near ${b}`);

test("on open ground people land exactly there", () => {
  const s = lands.under(at(-60, 50), []);
  near(s.x, -60); near(s.z, 50); near(s.ring.x, -60);
  assert.ok(!s.street);
});
test("a roof or a wall leads to the street beside the building", () => {
  const house = wall(-50, -20, -20, 20, 30);
  for (const s of [lands.under(at(-35, 0, 30), [house]), lands.under(at(-35, 20, 15), [house])]) { assert.ok(s.street); assert.ok(Math.abs(s.ring.x) < 10, `${s.ring.x}`); }
});
test("a building behind a hill is out of sight", () => {
  const hilly = landingsOf(data, (_, z) => (z > 60 && z < 100 ? 200 : 0), () => true), s = hilly.under(at(-35, 0, 10), [wall(-50, -20, -20, 20, 30)]);
  assert.ok(!s.street && s.z > 50, JSON.stringify(s));
});
test("just off the shore people come to the street or the bridge, and far out nobody lands", () => {
  assert.equal(lands.under(at(200, 150), []), null);
  const s = lands.under(at(200, 40), []);
  assert.ok(s.street); near(s.ring.y, 20);
  assert.ok(!lands.under(at(200, 200), []).street, "an island is dry");
});
test("on a bridge people land on its road, not in the water behind it", () => {
  const s = lands.under(at(200, 0, 20), []);
  assert.ok(s.street); near(s.x, 200); near(s.z, 0); near(s.ring.y, 20);
});
test("nobody lands in the sky, off the map or in the next city", () => {
  assert.equal(lands.under(new THREE.Ray(new THREE.Vector3(0, 300, 0), new THREE.Vector3(0, 0.1, -1).normalize()), []), null);
  assert.equal(lands.under(at(-700, 0), []), null);
  assert.equal(lands.under(at(-60, 450), []), null);
  assert.equal(lands.under(at(-35, 450, 30), [wall(-50, 430, -20, 470, 30)]), null);
});
test("with the sea in view, everything outside the land is water", () => {
  const coast = landingsOf({ ...data, water: [], decks: [], land: [square(-500, -500, 50, 500)] }, () => 0, () => true);
  assert.equal(coast.under(at(200, 0), []), null);
  assert.ok(coast.under(at(55, 0), []).street);
});

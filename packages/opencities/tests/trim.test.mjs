import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { solidsOf } from "../src/engine/pick.ts";
import { partGeometry, ROOF } from "../src/engine/parts.ts";
import { CONTRIBUTED } from "../src/engine/data.ts";
import { worldOf } from "../src/engine/explore/collide.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { trimOf } from "../src/engine/explore/trim.ts";
import { STYLES } from "../src/engine/styles.ts";
import { withLook } from "../src/look.mjs";
import { fileURLToPath } from "node:url";

const { bordeaux } = STYLES;
const own = (place) => withLook(fileURLToPath(new URL(`../../../places/${place}/`, import.meta.url)), {}).look;
const edinburgh = own("gb/edinburgh"), paris = own("fr/paris");
const ground = () => 0;
const road = roadsOf([[6, -200, -16, 200, -16]]);
function house(height = 16, ring = [0, 0, 24, 0, 24, 20, 0, 20]) {
  const row = ["w1", height * 2, ...ring];
  const [solid] = solidsOf({ buildings: [row] }, ground, true, { flat: [[1, ...row]], ordinary: () => true });
  return solid;
}
function street(walls, small = false, style = STYLES.city, roads = road) {
  const scene = new THREE.Scene(), world = worldOf(walls, ground, []);
  const trim = trimOf(scene, world, roads, style, {}, small);
  trim.follow(new THREE.Vector3(6, 0, 8), walls);
  return { trim, scene, world, mesh: scene.children[0] };
}
function bounds(mesh) {
  return Array.from({ length: mesh.count }, (_, i) => {
    const matrix = new THREE.Matrix4();
    mesh.getMatrixAt(i, matrix);
    return new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(), new THREE.Vector3(1, 1, 1)).applyMatrix4(matrix);
  });
}

test("trim faces the road in either winding, clears signs and rests on the actual roof deck", () => {
  for (const ring of [[0, 0, 24, 0, 24, 20, 0, 20], [0, 20, 24, 20, 24, 0, 0, 0]]) {
    const { mesh, trim, world } = street([house(16, ring)]);
    const pieces = bounds(mesh), front = pieces.filter((b) => b.max.z > 0);
    assert.equal(front.filter((b) => b.max.y < 3.6).length, 3);
    assert.equal(front.filter((b) => b.min.y > 15).length, 2);
    const vent = pieces.filter((b) => b.max.z < 0);
    assert.equal(vent.length, 2);
    assert.ok(Math.abs(Math.min(...vent.map((b) => b.min.y)) - 15) < 1e-5);
    assert.equal(world.push({ x: 6, y: 0, z: 0.3 }, 0.2, 1.8), false);
    trim.dispose();
  }
});

test("no invented entrance on a low wall, vent over a notch or trim on nonordinary walls", () => {
  const low = street([house(10)]);
  assert.ok(bounds(low.mesh).every((b) => b.min.y >= 9 - 1e-5));
  low.trim.dispose();
  const notched = street([house(16, [0, 0, 24, 0, 24, 20, 16, 20, 16, 4, 8, 4, 8, 20, 0, 20])]);
  assert.ok(bounds(notched.mesh).every((b) => b.max.z > 0));
  notched.trim.dispose();
  const plain = house();
  delete plain.flat;
  const skipped = street([plain, house(50)]);
  assert.equal(skipped.mesh.count, 0);
  skipped.trim.dispose();
});

test("one bounded batch follows movement and streamed wall replacement and leaves no mesh behind", () => {
  for (const small of [true, false]) {
    const walls = Array.from({ length: 150 }, () => house());
    const { scene, trim, mesh, world } = street(walls, small);
    assert.equal(scene.children.length, 1);
    assert.ok(mesh.count > 0 && mesh.count <= (small ? 192 : 384));
    trim.follow(new THREE.Vector3(300, 0, 0), walls);
    assert.equal(mesh.count, 0);
    trim.follow(new THREE.Vector3(6, 0, 8), walls);
    assert.ok(mesh.count > 0);
    world.setSolids([], () => 0);
    trim.follow(new THREE.Vector3(6, 0, 8), []);
    assert.equal(mesh.count, 0);
    trim.dispose();
    assert.equal(scene.children.length, 0);
  }
});

const mansard = (mask = 14, rise = 9, group = 1) => [44, 0, ROOF.mansard, rise, mask, 4, "", "", group, "w2", 0, 0, 32, 0, 32, 24, 0, 24];
const roofWalls = (parts, terrain = ground, ordinary = () => true) => solidsOf({ buildings: [], parts }, terrain, true, { flat: [], ordinary });

test("the hovering camera prioritizes visible eaves over a full batch behind it and refreshes on turns", () => {
  const back = mansard(11);
  back.splice(10, 8, 0, -60, 32, -60, 32, -36, 0, -36);
  const front = mansard();
  front.splice(10, 8, 0, 110, 32, 110, 32, 134, 0, 134);
  const walls = [...Array.from({ length: 40 }, () => roofWalls([back])[0]), ...roofWalls([front])];
  const { trim, mesh } = street(walls, true);
  const camera = new THREE.PerspectiveCamera(55, 1.6, 1, 60000);
  camera.position.set(8, 47, 7);
  camera.lookAt(8, 45.5, 0);
  camera.updateMatrixWorld();
  trim.follow(camera, walls);
  const roof = new THREE.Mesh(partGeometry([front], () => 0, ground, STYLES.city), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster();
  const heads = bounds(mesh).filter((b) => b.max.z < -55 && b.min.y > 17.5 && b.max.x - b.min.x > 1);
  assert.ok(heads.length >= 3);
  for (const head of heads) {
    const center = head.getCenter(new THREE.Vector3());
    assert.ok(Math.abs(center.clone().project(camera).y) < 1);
    ray.set(camera.position, center.sub(camera.position).normalize());
    const hit = ray.intersectObject(mesh)[0];
    assert.ok(hit.distance > 64 && hit.distance < ray.intersectObject(roof)[0].distance);
  }
  camera.lookAt(8, 17.5, 18);
  camera.updateMatrixWorld();
  trim.follow(camera, walls);
  assert.ok(mesh.count > 0 && bounds(mesh).every((b) => b.min.z > 0));
  camera.position.y += 120;
  camera.updateMatrixWorld();
  trim.follow(camera, walls);
  assert.equal(mesh.count, 0);
  trim.dispose();
  roof.geometry.dispose();
  roof.material.dispose();
});

test("mansard eaves share the rendered group footing and dormers follow the actual attic bays", () => {
  const parts = [mansard(), [54, 0, 0, 0, 0, 4, "", "", 1, "w2", 32, 0, 64, 0, 64, 24, 32, 24]];
  const terrain = (x) => x * 0.05;
  const geometry = partGeometry(parts, () => 0, terrain, STYLES.city);
  const { position, aWall } = geometry.attributes;
  const eave = position.getY(0), bay = position.getX(1) / aWall.getX(1);
  const walls = roofWalls(parts, terrain), { trim, mesh } = street(walls);
  const pieces = bounds(mesh);
  assert.ok(Math.abs(pieces[0].max.y - eave) < 1e-5);
  assert.ok(pieces[0].max.z > 0);
  const heads = pieces.filter((b) => b.min.y > eave && b.max.x - b.min.x > 1);
  assert.ok(heads.length >= 3);
  heads.forEach((b, i) => {
    assert.ok(Math.abs((b.min.x + b.max.x) / 2 - (i + 0.5) * bay) < 1e-5);
    assert.ok(b.max.z < 0 && b.max.y < walls[0].high);
  });
  assert.equal(walls[0].high, 22.4);
  trim.dispose();
  geometry.dispose();
});

test("only free mansard slopes get trim; clipped attic panes get no surrounds", () => {
  for (const walls of [roofWalls([mansard(15)]), roofWalls([mansard(14, 9, CONTRIBUTED)]), roofWalls([mansard()], ground, () => false)]) {
    const { mesh, trim } = street(walls);
    assert.equal(mesh.count, 0);
    trim.dispose();
  }
  const { mesh, trim } = street(roofWalls([mansard(14, 6)]));
  assert.equal(mesh.count, 2);
  assert.ok(bounds(mesh).every((b) => b.max.y <= 19.00001));
  trim.dispose();
});

test("a tapered mansard follows the two sloping triangles without exceeding the shared batch", () => {
  const { mesh, trim } = street(roofWalls([mansard(12)]));
  const pieces = bounds(mesh);
  const heads = pieces.filter((b) => b.min.y > 17.5 && b.max.y - b.min.y < 0.4 && b.max.x - b.min.x > 1 && b.min.z > -2);
  assert.ok(heads.length >= 3);
  assert.ok(heads[0].max.x - heads[0].min.x < heads.at(-1).max.x - heads.at(-1).min.x);
  trim.dispose();
  for (const small of [true, false]) {
    const dense = street(roofWalls(Array.from({ length: 80 }, (_, i) => mansard(0, 9, i))), small);
    assert.ok(dense.mesh.count <= (small ? 192 : 384));
    dense.trim.dispose();
  }
});

const balconies = (mesh) => bounds(mesh).filter((b) => b.max.z > 0.9 && b.min.y > 5);
test("a balcony spans whole central bays under the highest complete row and leaves with the street", () => {
  const walls = roofWalls([mansard()]), boulevard = roadsOf([[13, -200, -70, 200, -70]]);
  const { mesh, trim } = street(walls, false, paris, boulevard);
  const [slab, lower, upper, ...rails] = balconies(mesh);
  const floor = (22 - 5.8) / 5;
  assert.ok(Math.abs(slab.max.y - (4.6 + (3 + paris.front.sill) * floor - 0.1)) < 1e-5);
  assert.ok(Math.abs(slab.min.x - 3.5) < 1e-5 && Math.abs(slab.max.x - 12.5) < 1e-5);
  assert.ok(slab.min.z < 0 && slab.max.z > 1 && slab.max.z < 1.1);
  assert.ok(lower.min.y > slab.max.y && upper.max.y < 17.5);
  assert.ok(rails.some((b) => b.min.z <= 0.01));
  assert.ok(rails.some((b) => Math.abs(b.min.y - slab.max.y) < 1e-5 && b.max.y >= upper.min.y));
  trim.follow(new THREE.Vector3(130, 0, 8), walls);
  assert.equal(mesh.count, 0);
  trim.dispose();
});

test("balconies require an opted-in facade, enough floors and a clear street ahead", () => {
  const blocked = house(16, [0, -4, 32, -4, 32, -8, 0, -8]);
  delete blocked.flat;
  const ribbon = mansard();
  ribbon[5] = 2;
  for (const sample of [
    street([house()], false, edinburgh),
    street([house(10)], false, paris),
    street(roofWalls([ribbon]), false, paris),
    street(roofWalls([mansard()]), false, paris, roadsOf([[6, 0, -20, 0, 20]])),
    street([...roofWalls([mansard()]), blocked], false, paris),
  ]) {
    assert.equal(balconies(sample.mesh).length, 0);
    sample.trim.dispose();
  }
});

test("a balcony never reaches past its wall, even where one wide bay fills it", () => {
  const narrow = mansard();
  narrow.splice(10, 8, 0, 0, 20, 0, 20, 24, 0, 24);
  const boulevard = roadsOf([[13, -200, -70, 200, -70]]);
  for (const [bay, some] of [[3.2, true], [4.6, true], [10, false]]) {
    const { mesh, trim } = street(roofWalls([narrow]), false, { ...paris, front: { ...paris.front, bay } }, boulevard);
    const pieces = balconies(mesh);
    assert.equal(pieces.length > 0, some);
    assert.ok(pieces.every((b) => b.min.x >= 0 && b.max.x <= 10));
    trim.dispose();
  }
});

test("a nearly full batch never cuts a balcony off after the slab or midway through the rails", () => {
  for (const small of [true, false]) {
    const one = street([house()], small, bordeaux), size = balconies(one.mesh).length;
    assert.ok(size > 6);
    one.trim.dispose();
    const dense = street(Array.from({ length: 60 }, () => house()), small, bordeaux);
    const pieces = balconies(dense.mesh);
    assert.ok(pieces.length > size);
    assert.equal(pieces.length, size * pieces.filter((b) => b.min.z < -0.01).length);
    assert.ok(dense.mesh.count <= (small ? 192 : 384));
    dense.trim.dispose();
  }
});

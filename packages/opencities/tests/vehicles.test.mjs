import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { gunzipSync } from "node:zlib";
import * as THREE from "three";
import { WebGLGeometries } from "three/src/renderers/webgl/WebGLGeometries.js";
import { levelOf, paintOf, vehiclesOf } from "../src/engine/explore/vehicles.ts";
import { KINDS } from "../src/engine/fleet-kinds.ts";
import { spotOf } from "../src/engine/lanes.ts";
import { buildLight } from "../src/engine/light.ts";

const folder = new URL("../../../site/public/drive/", import.meta.url);
const read = (name) => readFileSync(new URL(name, folder));
const bodies = ["saloon", "hatchback", "pickup", "offroad", "bus"];

test("street traffic holds only the five bodies and fits in 700 KB", () => {
  const names = readdirSync(folder).filter((name) => name.startsWith("traffic"));
  assert.deepEqual(names.sort(), ["traffic.bin"]);
  assert.ok(names.reduce((bytes, name) => bytes + read(name).length, 0) <= 700000);
  const file = gunzipSync(read("traffic.bin")), end = 4 + file.readUInt32LE();
  const { cars } = JSON.parse(file.toString("utf8", 4, end));
  assert.deepEqual(cars.map((c) => c.id).sort(), [...bodies].sort());
  for (const { id, lods } of cars) {
    assert.equal(lods.length, 3);
    assert.ok(lods[0].index[1] > lods[1].index[1] && lods[1].index[1] > lods[2].index[1]);
    assert.ok(lods[2].index[1] / 3 <= 720, id);
  }
});

test("paint stays with a car and most buses are white", () => {
  const colors = new Set();
  let white = 0;
  for (let i = 0; i < 100; i++) {
    const seed = i / 100, color = paintOf(0, seed).getHex();
    if (paintOf(5, seed).getHex() === paintOf(5, 0).getHex()) white++;
    assert.equal(paintOf(0, seed).getHex(), color);
    colors.add(color);
  }
  assert.ok(colors.size > 6 && white >= 70);
});

test("small movements at each boundary don't change the level back and forth", () => {
  for (const [small, edges] of [[false, [22, 80, 260]], [true, [8, 80, 180]]]) {
    for (const [level, edge] of edges.entries()) {
      assert.equal(levelOf(edge - 0.1, level + 1, small), level);
      assert.equal(levelOf(edge + 0.1, level, small), level);
      assert.equal(levelOf(edge + 7, level, small), level + 1);
      assert.equal(levelOf(edge + 0.1, level + 1, small), level + 1);
    }
  }
});

/** Use the real file and meshes. */
const files = (t, fail = false) => t.mock.method(globalThis, "fetch", async (url) => { if (fail) { fail = false; return new Response("", { status: 503 }); } return new Response(read(url)); });

/** Let Three decide which buffers it would delete, without a graphics context. */
function buffersOf() {
  const freed = new Set(), info = { memory: { geometries: 0 } };
  const gpu = WebGLGeometries({}, { remove(attribute) { freed.add(attribute); } }, info, { releaseStatesOfGeometry() {} });
  return { freed, info, gpu };
}

function upload(fleet, scene, camera, gpu) {
  const waiting = new Set(scene.children);
  while (waiting.size) {
    fleet.show(camera);
    const before = waiting.size;
    for (const m of scene.children) if (m.visible) {
      assert.equal(m.count, 0);
      gpu?.get(m, m.geometry);
      m.onAfterRender();
      waiting.delete(m);
    }
    assert.ok(waiting.size < before);
  }
}

test("the wheels and the lower nose face +z at all three distances", async (t) => {
  files(t);
  const scene = new THREE.Scene();
  const cars = KINDS.map((_, kind) => spotOf({ kind, seed: 0.5 }));
  const fleet = await vehiclesOf(scene, new THREE.InstancedMesh(undefined, undefined, cars.length), cars, buildLight().uniforms, { value: 3000 }, { value: 0 }, true, "traffic");
  for (const [kind, car] of KINDS.entries()) for (let level = 0; level < 3; level++) {
    const { position, hub, part } = scene.children[kind * 3 + level].geometry.attributes;
    let nose = 0, rear = 0, roof = 0;
    const wheels = new Set();
    for (let i = 0; i < part.count; i++) {
      const y = position.getY(i) / 4000 * car.along, z = position.getZ(i) / 4000 * car.along;
      if (part.getX(i) === 2 || part.getX(i) === 3) {
        const axle = hub.getY(i) / 4000 * car.along;
        assert.ok(Math.abs(axle - (z > 0 ? car.front : -car.rear)) < 0.02, car.body);
        assert.ok(Math.abs(hub.getX(i) / 4000 * car.along - car.wheel) < 0.002);
        wheels.add(`${Math.sign(position.getX(i))},${Math.sign(z)}`);
      } else if (part.getX(i) < 2) {
        if (z > car.long * 0.88) nose = Math.max(nose, y);
        if (z < -car.long * 0.88) rear = Math.max(rear, y);
        if (Math.abs(z) < car.long * (car.body === "bus" ? 1 : 0.36)) roof = Math.max(roof, y);
      }
    }
    assert.equal(wheels.size, 4);
    assert.ok(nose > 0 && (car.body === "bus" || roof > nose + 0.25) && roof > car.tall * 0.9, `${car.body} level ${level}`);
    if (!level && car.body !== "bus") assert.ok(rear > nose + 0.05, car.body);
  }
  fleet.dispose();
});

test("the saloon's light strip runs unbroken around the front corner", async (t) => {
  files(t);
  const scene = new THREE.Scene(), cars = [spotOf({ kind: 0, seed: 0.5 })];
  const fleet = await vehiclesOf(scene, new THREE.InstancedMesh(undefined, undefined, 1), cars, buildLight().uniforms, { value: 3000 }, { value: 0 }, false, "traffic");
  const { index, attributes: { position, part } } = scene.children[0].geometry;
  const links = new Map();
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i);
    if (part.getX(a) !== 7 || position.getZ(a) < 0 || position.getX(a) < 0) continue;
    const face = [a, index.getX(i + 1), index.getX(i + 2)];
    for (const v of face) {
      if (!links.has(v)) links.set(v, []);
      links.get(v).push(...face);
    }
  }
  const strip = new Set([...links.keys()].filter((v) => position.getX(v) < 0.52 * 4000));
  for (const v of strip) for (const next of links.get(v)) strip.add(next);
  assert.ok([...strip].some((v) => position.getX(v) > 0.84 * 4000));
  fleet.dispose();
});

test("every body is closed at all three distances, so nobody sees through a gap", async (t) => {
  files(t);
  const scene = new THREE.Scene(), cars = KINDS.map((_, kind) => spotOf({ kind, seed: 0.5 }));
  const fleet = await vehiclesOf(scene, new THREE.InstancedMesh(undefined, undefined, cars.length), cars, buildLight().uniforms, { value: 3000 }, { value: 0 }, true, "traffic");
  for (const [kind, car] of KINDS.entries()) for (let level = 0; level < 3; level++) {
    const { index, attributes: { position, part } } = scene.children[kind * 3 + level].geometry, edges = new Map();
    const spot = (i) => `${position.getX(i)},${position.getY(i)},${position.getZ(i)}`;
    for (let i = 0; i < index.count; i += 3) {
      const corners = [0, 1, 2].map((k) => index.getX(i + k));
      // Door lines lie on the body, so they have open edges.
      if (part.getX(corners[0]) === 11) continue;
      for (let k = 0; k < 3; k++) {
        const a = spot(corners[k]), b = spot(corners[(k + 1) % 3]);
        if (a !== b) { const key = a < b ? `${a} ${b}` : `${b} ${a}`; edges.set(key, (edges.get(key) ?? 0) + (a < b ? 1 : -1)); }
      }
    }
    // Two triangles meet at every edge and run along it in opposite directions.
    assert.deepEqual([...edges].filter(([, sum]) => sum).map(([key]) => key).slice(0, 3), [], `${car.body} level ${level}`);
  }
  fleet.dispose();
});

test("after dark every car in view gets its glow, and those nearby light the road", async (t) => {
  files(t);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 1, 0.1, 500), light = buildLight().uniforms;
  const cars = [-10, -100, -200].map((z) => ({ ...spotOf({ kind: 0, seed: 0.5 }), y: 0, z }));
  const traffic = new THREE.InstancedMesh(undefined, undefined, cars.length), before = traffic.instanceMatrix.array.slice();
  const fleet = await vehiclesOf(scene, traffic, cars, light, { value: 3000 }, { value: 0 }, false, "traffic");
  upload(fleet, scene, camera);
  const [glow, beam] = scene.children.slice(-2);
  for (const [night, counts] of [[0, [0, 0]], [1, [3, 2]]]) {
    light.uNight.value = night;
    traffic.instanceMatrix.array.set(before);
    fleet.show(camera);
    assert.deepEqual([glow.count, beam.count], counts);
  }
  fleet.dispose();
});

test("weather scatters only traffic headlights, without changing clear lamps or their gates", async (t) => {
  files(t);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 1, 0.1, 500);
  const light = buildLight().uniforms, storm = { value: 0 }, far = { value: 3000 };
  const cars = [-10, -100, -200, -300].map((z) => ({ ...spotOf({ kind: 0, seed: 0.5 }), y: 0, z }));
  const traffic = new THREE.InstancedMesh(undefined, undefined, cars.length), before = traffic.instanceMatrix.array.slice();
  const fleet = await vehiclesOf(scene, traffic, cars, light, far, storm, false, "traffic");
  upload(fleet, scene, camera);
  const [glow, beam] = scene.children.slice(-2), material = glow.material;
  assert.equal(material.uniforms.uStorm, storm);
  assert.equal(material.uniforms.uFar, far);
  assert.equal(material.uniforms.uNight, light.uNight);

  // Evaluate the shader's scalar expressions, rather than a separate copy of the formula.
  const expression = (shader, pattern, names) => {
    const match = shader.match(pattern);
    assert.ok(match);
    return new Function(...names, `return ${match[1]};`);
  };
  const mist = expression(material.vertexShader, /vMist = ([^;]+);/, ["corner", "uStorm", "away", "uFar", "clamp", "smoothstep", "max"]);
  const spread = expression(material.vertexShader, /size \*= ([^;]+);/, ["vMist"]);
  const core = expression(material.fragmentShader, /float core = ([^;]+);/, ["d", "vMist", "pow", "max"]);
  const alpha = expression(material.fragmentShader, /vec4\(vGlow, ([^)]+)\)/, ["core", "vMist", "halo"]);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const scatter = (back, weather, distance, visibility) => mist({ w: back }, weather, distance, visibility, clamp, smoothstep, Math.max);
  const clear = scatter(0, 0, 100, 3000), wet = scatter(0, 1, 100, 3000);
  assert.equal(clear, 0);
  assert.equal(scatter(1, 1, 100, 3000), 0);
  assert.equal(scatter(0, 1, 0, 3000), 0);
  assert.ok(wet > scatter(0, 1, 20, 3000));
  assert.ok(scatter(0, 1, 100, 500) > wet);
  assert.ok(scatter(0, 5, 10000, 0) <= 1);
  assert.equal(spread(clear), 1);
  assert.ok(spread(wet) > 1);
  assert.equal(core(0.5, clear, Math.pow, Math.max), Math.pow(0.5, 2.6));
  assert.ok(Math.abs(core(0.5 / spread(wet), wet, Math.pow, Math.max) - core(0.5, clear, Math.pow, Math.max)) < 1e-12);
  const outer = (1 + 1 / spread(wet)) / 2;
  assert.equal(core(outer, wet, Math.pow, Math.max), 0);
  assert.ok(alpha(0, wet, 1 - outer) > 0);

  for (const [night, weather, counts] of [[0, 1, [0, 0]], [1, 0, [3, 2]], [1, 1, [3, 2]]]) {
    light.uNight.value = night; storm.value = weather;
    traffic.instanceMatrix.array.set(before);
    fleet.show(camera);
    assert.deepEqual([glow.count, beam.count], counts);
  }
  fleet.dispose();
});

test("only visible cars replace plain ones, and the closest eight get full detail", async (t) => {
  files(t);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 1, 0.1, 500);
  const cars = [-10, -11, -12, -13, -14, -15, -16, -17, -18, -6, -7, -100, -400, 30].map((z) => ({ ...spotOf({ kind: 0, seed: 0.5 }), z, y: 0 }));
  const traffic = new THREE.InstancedMesh(undefined, undefined, cars.length), plain = traffic.instanceMatrix.array;
  plain[13] = -10000;
  const fleet = await vehiclesOf(scene, traffic, cars, buildLight().uniforms, { value: 3000 }, { value: 0 }, false, "traffic");
  upload(fleet, scene, camera);
  const before = plain.slice();
  fleet.show(camera);
  const [near, mid, far] = scene.children, shadow = scene.children.at(-3);
  assert.deepEqual([near.count, mid.count, far.count, shadow.count], [8, 2, 1, 10]);
  assert.deepEqual([mid.instanceMatrix.array[14], mid.instanceMatrix.array[30]], [-17, -18]);
  assert.equal(plain[29], -10000);
  assert.equal(plain[12 * 16 + 13], 0);
  assert.equal(plain[13 * 16 + 13], 0);
  plain.set(before);
  fleet.show(camera, 300);
  assert.equal(mid.count, 3);
  assert.equal(plain[13 * 16 + 13], -10000);
  fleet.dispose();
  assert.deepEqual(plain, before);
  assert.equal(scene.children.length, 0);
});

test("all 900 cars can share a view, with wheels, brakes and shadows following each car", async (t) => {
  files(t);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(65, 1, 0.1, 500);
  const cars = Array.from({ length: 900 }, (_, i) => {
    const kind = i % KINDS.length, car = spotOf({ kind, seed: i / 900 });
    return { ...car, x: i % 11, y: 1, z: -25 - i % 40, pitch: 0.12, rolled: KINDS[kind].wheel * Math.PI / 2, brake: 0.75 };
  });
  const traffic = new THREE.InstancedMesh(undefined, undefined, cars.length);
  const fleet = await vehiclesOf(scene, traffic, cars, buildLight().uniforms, { value: 3000 }, { value: 0 }, false, "traffic");
  upload(fleet, scene, camera);
  fleet.show(camera);
  const shadow = scene.children.at(-3);
  assert.equal(shadow.count, cars.length);
  for (let kind = 0; kind < KINDS.length; kind++) {
    const m = scene.children[kind * 3 + 1], drive = m.geometry.attributes.drive;
    assert.equal(m.count, 150);
    assert.ok(Math.abs(drive.getX(0)) < 0.001 && drive.getY(0) === 1);
    assert.equal(drive.getZ(0), 0.75);
    assert.ok(Math.abs(m.instanceMatrix.array[9] - Math.sin(cars[kind].pitch)) < 0.001);
    assert.ok(shadow.instanceMatrix.array[kind * 16 + 9] > 0);
  }
  fleet.dispose();
});

test("an empty road loads and draws nothing", async (t) => {
  const fetch = t.mock.method(globalThis, "fetch", () => assert.fail("unexpected download"));
  const scene = new THREE.Scene(), traffic = new THREE.InstancedMesh(undefined, undefined, 0);
  const fleet = await vehiclesOf(scene, traffic, [], buildLight().uniforms, { value: 3000 }, { value: 0 }, false, "traffic");
  fleet.show(new THREE.PerspectiveCamera());
  assert.equal(fetch.mock.callCount(), 0);
  assert.equal(scene.children.length, 0);
  fleet.dispose();
});

test("neighbors share shape buffers but move and light their own cars", async (t) => {
  const fetch = files(t), a = new THREE.Scene(), b = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const load = (scene) => vehiclesOf(scene, new THREE.InstancedMesh(undefined, undefined, 1), [{ ...spotOf({ kind: 0, seed: 0.4 }), y: 0, z: -5 }], buildLight().uniforms, { value: 3000 }, { value: 0 }, false, "traffic");
  const [first, second] = await Promise.all([load(a), load(b)]);
  assert.deepEqual(fetch.mock.calls.map((call) => call.arguments[0]).sort(), ["traffic.bin"]);
  const { freed, info, gpu } = buffersOf();
  upload(first, a, camera, gpu);
  upload(second, b, camera, gpu);
  const buffers = new Set();
  for (const [i, m] of a.children.slice(0, -3).entries()) {
    const n = b.children[i];
    assert.notEqual(n.material, m.material);
    assert.notEqual(n.material.uniforms.uSun, m.material.uniforms.uSun);
    assert.notEqual(n.instanceColor, m.instanceColor);
    assert.notEqual(n.instanceMatrix, m.instanceMatrix);
    assert.notEqual(n.geometry.attributes.drive, m.geometry.attributes.drive);
    assert.equal(n.geometry.index, m.geometry.index);
    buffers.add(m.geometry.index);
    for (const name of ["position", "bend", "part", "hub"]) {
      assert.equal(n.geometry.attributes[name], m.geometry.attributes[name]);
      buffers.add(m.geometry.attributes[name]);
    }
  }
  const drive = a.children[0].geometry.attributes.drive;
  first.dispose();
  assert.ok(freed.has(drive));
  for (const item of buffers) assert.ok(!freed.has(item));
  second.show(camera);
  assert.equal(b.children[0].count, 1);
  assert.equal(b.children[0].instanceMatrix.array[14], -5);
  second.dispose();
  for (const item of buffers) assert.ok(freed.has(item));
  assert.equal(info.memory.geometries, 0);
});

test("a neighbor that leaves before its first frame can release the last copy", async (t) => {
  files(t);
  const scene = new THREE.Scene();
  const load = () => vehiclesOf(scene, new THREE.InstancedMesh(undefined, undefined, 1), [spotOf({ kind: 0, seed: 0 })], buildLight().uniforms, { value: 3000 }, { value: 0 }, false, "traffic");
  const first = await load(), { freed, gpu } = buffersOf();
  upload(first, scene, new THREE.PerspectiveCamera(), gpu);
  const index = scene.children[0].geometry.index;
  const waiting = load();
  first.dispose();
  assert.ok(!freed.has(index));
  const second = await waiting;
  second.dispose();
  assert.ok(freed.has(index));
});

test("a failed download leaves the plain traffic alone and allows a retry", async (t) => {
  const fetch = files(t, true), scene = new THREE.Scene(), traffic = new THREE.InstancedMesh(undefined, undefined, 1);
  const load = () => vehiclesOf(scene, traffic, [spotOf({ kind: 1, seed: 0 })], buildLight().uniforms, { value: 3000 }, { value: 0 }, false, "traffic");
  await Promise.all([assert.rejects(load(), /503/), assert.rejects(load(), /503/)]);
  assert.equal(scene.children.length, 0);
  assert.equal(traffic.instanceMatrix.array[13], 0);
  assert.equal(fetch.mock.callCount(), 1);
  const retry = await load();
  assert.equal(fetch.mock.callCount(), 2);
  retry.dispose();
});

test("rain dims every vehicle through the map's own weather", async (t) => {
  files(t);
  const scene = new THREE.Scene(), storm = { value: 0 };
  const cars = KINDS.map((_, kind) => ({ ...spotOf({ kind, seed: 0.4 }), y: 0, z: -5 }));
  const fleet = await vehiclesOf(scene, new THREE.InstancedMesh(undefined, undefined, cars.length), cars, buildLight().uniforms, { value: 3000 }, storm, false, "traffic");
  const bodies = scene.children.map((m) => m.material).filter((m) => m.uniforms.uLamps);
  assert.ok(bodies.length >= KINDS.length);
  for (const m of bodies) assert.equal(m.uniforms.uStorm, storm);
  fleet.dispose();
});

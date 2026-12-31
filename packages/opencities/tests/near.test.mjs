import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync, gzipSync } from "node:zlib";
import * as THREE from "three";
import { checkNear } from "../src/check.mjs";
import { apart, nearby, readNear, ROOM } from "../src/engine/near.ts";
import { lawn, patches } from "../src/engine/lawn.ts";

test("the phone patch stays bounded even on a park-sized triangle, and never grows on a planting bed", () => {
  const place = new Uint16Array([0, 0, 0, 14, 50000, 0, 0, 14, 0, 0, 50000, 14]);
  const normal = new Int8Array(12).fill(124);
  const make = () => lawn(new Uint32Array([0, 1, 2]), place, normal, new Uint8Array(12), new THREE.Vector3(), 0.01, patches.small, { uSnow: { value: 0 } });
  const grass = make();
  grass.follow(new THREE.Vector3(100, 0, 100), 0.016);
  const g = grass.mesh.geometry;
  assert.ok(g.instanceCount > 0 && g.instanceCount * g.index.count / 3 < 26000);
  assert.ok(g.instanceCount <= g.getAttribute("root").count);
  assert.equal(g.getAttribute("root").count * g.index.count / 3, patches.small.cost.triangles);
  grass.follow(new THREE.Vector3(300, 0, 300), 0.016);
  assert.equal(grass.mesh.visible, false);
  grass.dispose();
  place[3] = place[7] = place[11] = 15;
  assert.equal(make(), undefined);
  place[3] = place[7] = place[11] = 14;
  normal.fill(0);
  assert.equal(make(), undefined);
});

test("walking over a sloping lawn keeps roots fixed and leaves the raised path clear", () => {
  const place = new Uint16Array([
    0, 0, 0, 14, 400, 40, 0, 14, 0, 0, 400, 14,
    0, 3, 0, 1, 100, 13, 0, 1, 0, 3, 100, 1,
  ]);
  const index = new Uint32Array([0, 1, 2, 3, 4, 5]), normal = new Int8Array(24).fill(124);
  const snow = { value: 0 }, at = new THREE.Vector3();
  const grass = lawn(index, place, normal, new Uint8Array(24), at.clone(), 0.01, patches.large, { uSnow: snow });
  const { geometry, material } = grass.mesh, roots = geometry.getAttribute("root");
  grass.follow(at, 0.016);
  assert.ok(geometry.instanceCount > 500);
  for (let i = 0; i < geometry.instanceCount; i++) {
    const x = roots.getX(i), z = roots.getZ(i);
    assert.ok(x >= 0 && z >= 0 && x + z >= 0.99999 && x + z <= 4.00001);
    assert.ok(Math.abs(roots.getY(i) - x * 0.1) < 1e-6);
    assert.ok(Math.abs(geometry.getAttribute("slope").getX(i) - 0.1) < 1 / 127);
    assert.equal(geometry.getAttribute("slope").getY(i), 0);
  }
  const first = roots.array.slice(0, geometry.instanceCount * 4);
  assert.ok(grass.hasBlades());
  grass.follow(new THREE.Vector3(0, 8, 0), 0.016);
  assert.ok(geometry.instanceCount > 0 && !grass.hasBlades());
  grass.follow(at, 0);
  grass.follow(at.set(1, 0, 0), 0.016);
  assert.deepEqual(roots.array.slice(0, geometry.instanceCount * 4), first);
  const trail = material.uniforms.uTrail.value;
  assert.ok(trail.x > 0 && trail.x < 1);
  grass.follow(at.set(1.2, 0, 0), 0);
  assert.deepEqual(trail, at);
  grass.follow(at.set(1, 0, 0), 0.016);
  grass.follow(at, 1);
  assert.ok(Math.abs(trail.x - 1) < 0.01);
  grass.follow(undefined, 0);
  assert.equal(grass.mesh.visible, false);
  snow.value = 1;
  grass.follow(at, 0.1);
  assert.equal(grass.mesh.visible, false);
  grass.dispose();
});

test("a phone lawn survives jumps, cancels on drop and yields to neighboring detail", async (t) => {
  const data = readFileSync(new URL("../../../places/pl/warsaw/near/saxon-garden-small.bin", import.meta.url));
  t.mock.method(globalThis, "fetch", async () => new Response(data));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), at = new THREE.Vector3();
  const box = new THREE.Box3().setFromCenterAndSize(at, new THREE.Vector3(10, 10, 10));
  const spots = [{ index: 0, name: "garden", at, box }];
  const pending = Promise.withResolvers(), patches = [], taught = new Set(), untaught = [];
  const renderer = { info: {}, async compileAsync(mesh) {
    if (!taught.has(mesh)) untaught.push(mesh);
    if (blades(mesh)) { patches.push(mesh); await pending.promise; }
  } };
  let loaded = Promise.withResolvers();
  const remove = t.mock.fn();
  const close = nearby(spots, "/near", {
    scene, small: true, skin: { defines: {}, uniforms: { uSun: { value: at }, uSnow: { value: 0 } } },
    swap() {}, sections: () => remove,
  }, () => loaded.resolve(), (mesh) => taught.add(mesh));
  t.after(() => close.dispose());
  close.step(renderer, camera);
  await loaded.promise;
  const feet = new THREE.Vector3(0, 0, 11.8);
  close.step(renderer, camera, feet);
  assert.equal(patches.length, 1);
  assert.equal(patches[0].parent, null);
  const disposed = t.mock.fn();
  patches[0].material.addEventListener("dispose", disposed);
  camera.position.x = 2000;
  close.step(renderer, camera, feet);
  pending.resolve();
  await new Promise(setImmediate);
  assert.equal(disposed.mock.callCount(), 1);
  assert.equal(patches[0].parent, null);
  loaded = Promise.withResolvers();
  camera.position.x = 0;
  close.step(renderer, camera);
  await loaded.promise;
  close.step(renderer, camera, feet);
  await new Promise(setImmediate);
  assert.equal(patches[1].parent, scene);
  close.step(renderer, camera, feet.clone().setY(15));
  assert.equal(patches[1].parent, scene);
  close.step(renderer, camera, feet);
  assert.equal(patches.length, 2);
  assert.equal(patches[1].visible, true);
  const get = t.mock.fn(async () => []);
  spots.push({ index: 1, name: "neighbor", at, box: box.clone().translate(new THREE.Vector3(0, 0, -30)), sections: { triangles: 52000, known: 0, get } });
  close.step(renderer, camera, feet);
  await new Promise(setImmediate);
  close.step(renderer, camera, feet);
  assert.equal(patches[1].parent, null);
  close.step(renderer, camera, feet);
  assert.equal(patches.length, 2);
  assert.equal(remove.mock.callCount(), 0);
  assert.equal(get.mock.callCount(), 1);
  assert.equal(untaught.length, 0);
});

test("Warsaw keeps blades beside loaded landmarks with little room to spare", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => new Response(readFileSync(new URL(`../../../places/pl/warsaw${url}`, import.meta.url))));
  const renderer = { info: {}, async compileAsync() {} };
  for (const [name, feet, spare] of [
    ["saxon-garden", new THREE.Vector3(0, 0.13, 11.8), 662],
    ["lazienki-chopin", new THREE.Vector3(-79, 11.5, 23), 106622],
  ]) for (const small of [false, true]) {
    const scene = new THREE.Scene(), at = new THREE.Vector3(), camera = new THREE.PerspectiveCamera();
    const box = new THREE.Box3().setFromCenterAndSize(at, new THREE.Vector3(500, 60, 500));
    const spots = [{ index: 0, name, at, box }];
    const ready = Promise.withResolvers(), remove = t.mock.fn();
    const close = nearby(spots, "/near", {
      scene, small, skin: { defines: {}, uniforms: { uSun: { value: at }, uSnow: { value: 0 } } },
      swap() {}, sections: () => remove,
    }, ready.resolve);
    close.step(renderer, camera);
    await ready.promise;
    const landmark = scene.children[0], room = ROOM[small ? "small" : "large"];
    const left = small ? 662 : spare;
    const triangles = room.triangles - landmark.geometry.index.count / 3 - left;
    const get = t.mock.fn(async () => []);
    spots.push({ index: 1, name: "neighbor", at, box, sections: { triangles, known: 0, get } });
    for (let i = 0; i < 3; i++) {
      close.step(renderer, camera, feet);
      await new Promise(setImmediate);
    }
    assert.equal(landmark.parent, scene);
    assert.equal(get.mock.callCount(), 1);
    assert.equal(remove.mock.callCount(), 0);
    const mesh = scene.children.find((m) => blades(m));
    assert.ok(mesh?.visible, `${name}, small=${small}`);
    const g = mesh.geometry, roots = g.getAttribute("root");
    assert.ok(roots.count * g.index.count / 3 <= left);
    if (left === 106622) assert.equal(roots.count, patches.large.capacity);
    assert.ok(g.instanceCount > 0 && g.instanceCount <= roots.count);
    assert.ok(Array.from({ length: g.instanceCount }, (_, i) => new THREE.Vector3().fromBufferAttribute(roots, i))
      .some((p) => p.distanceTo(feet) < mesh.material.uniforms.uRadius.value));
    close.dispose();
  }
});

test("near a lawn the smallest-looking landmark gives its room to the grass once, and turning around loads nothing", async (t) => {
  const data = readFileSync(new URL("../../../places/pl/warsaw/near/saxon-garden-small.bin", import.meta.url));
  t.mock.method(globalThis, "fetch", async () => new Response(data));
  const at = new THREE.Vector3(), box = new THREE.Box3().setFromCenterAndSize(at, new THREE.Vector3(10, 10, 10)), feet = new THREE.Vector3(0, 0, 11.8);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), renderer = { info: {}, async compileAsync() {} };
  const away = t.mock.fn(), gets = [], loaded = Promise.withResolvers();
  const house = (index, z) => ({ index, name: `house ${index}`, at, box: box.clone().translate(new THREE.Vector3(0, 0, z)), sections: { triangles: 20000, known: 0, get: t.mock.fn(async () => { gets.push(index); return []; }) } });
  const spots = [{ index: 0, name: "garden", at, box }, house(1, -100), house(2, 300)];
  const close = nearby(spots, "/near", { scene, small: true, skin: { defines: {}, uniforms: { uSun: { value: at }, uSnow: { value: 0 } } }, swap() {}, sections: (index) => () => away(index) }, () => { if (scene.children.length) loaded.resolve(); });
  const steps = async (n, feet) => { for (let i = 0; i < n; i++) { close.step(renderer, camera, feet, 0.016); await new Promise(setImmediate); } };
  await steps(3);
  await loaded.promise;
  await steps(4);
  assert.deepEqual(gets.toSorted(), [1, 2]);
  await steps(3, feet);
  assert.deepEqual(away.mock.calls.map((c) => c.arguments[0]), [2]);
  const grass = scene.children.find((m) => blades(m));
  assert.equal(grass.geometry.getAttribute("root").count, patches.small.capacity);
  for (let i = 0; i < 24; i++) {
    camera.rotation.y += Math.PI / 6;
    camera.updateMatrixWorld();
    await steps(2, feet);
  }
  assert.equal(gets.length, 2);
  assert.equal(away.mock.callCount(), 1);
  assert.equal(grass.parent, scene);
  // It comes back when nobody walks there anymore.
  await steps(3);
  assert.equal(gets.length, 3);
  close.dispose();
});

test("a large building outranks a park across the water, and the park doesn't come and go", async (t) => {
  const data = readFileSync(new URL("../../../places/pl/warsaw/near/saxon-garden-small.bin", import.meta.url));
  const fetches = t.mock.method(globalThis, "fetch", async () => new Response(data));
  const at = new THREE.Vector3(), box = new THREE.Box3().setFromCenterAndSize(at, new THREE.Vector3(10, 10, 10));
  const { grass, head } = readNear(new Uint8Array(gunzipSync(data)).buffer), feet = new THREE.Vector3(0, 0, grass.max.z * head.step + head.low[2] + 60);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), renderer = { info: {}, async compileAsync() {} }, away = t.mock.fn(), get = t.mock.fn(async () => []);
  const palace = { index: 1, name: "palace", at, box: new THREE.Box3().setFromCenterAndSize(feet, new THREE.Vector3(80, 12, 30)).translate(new THREE.Vector3(0, 0, 60)), sections: { triangles: 70000, known: 0, get } };
  const spots = [{ index: 0, name: "garden", at, box }];
  let loaded = Promise.withResolvers();
  const close = nearby(spots, "/near", { scene, small: true, skin: { defines: {}, uniforms: { uSun: { value: at }, uSnow: { value: 0 } } }, swap() {}, sections: () => away }, () => { if (scene.children.length) loaded.resolve(); });
  close.step(renderer, camera);
  await loaded.promise;
  camera.position.copy(feet);
  spots.push(palace);
  for (let i = 0; i < 60; i++) {
    camera.rotation.y += Math.PI / 6;
    camera.updateMatrixWorld();
    close.step(renderer, camera, feet, 0.016);
    await new Promise(setImmediate);
  }
  assert.equal(get.mock.callCount(), 1);
  assert.equal(away.mock.callCount(), 0);
  assert.equal(fetches.mock.callCount(), 1);
  close.dispose();
});

test("overlapping Saxon lawns share a patch through jumps and small steps in either order", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) => new Response(readFileSync(new URL(`../../../places/pl/warsaw${url}`, import.meta.url))));
  const feet = new THREE.Vector3(-281.6, 39.86, -166.7), camera = new THREE.PerspectiveCamera();
  camera.position.copy(feet);
  const box = new THREE.Box3().setFromCenterAndSize(feet, new THREE.Vector3(500, 60, 500));
  const models = [
    { index: 0, name: "wodozbior-saxon-garden", at: new THREE.Vector3(-253.6, 40.1, -138.7), box },
    { index: 1, name: "saxon-garden", at: new THREE.Vector3(-52.6, 40.2, -88.2), box },
  ];
  for (const spare of [662, 106622, 6000]) for (const spots of [[...models], [...models].reverse()]) {
    const small = spare === 6000, scene = new THREE.Scene(), compiled = [];
    const renderer = { info: {}, async compileAsync(mesh) { if (blades(mesh)) compiled.push(mesh); } };
    let ready;
    const close = nearby(spots, "/near", {
      scene, small, skin: { defines: {}, uniforms: { uSun: { value: new THREE.Vector3() }, uSnow: { value: 0 } } },
      swap() {}, sections: () => () => {},
    }, () => ready.resolve());
    for (let i = 0; i < 3; i++) {
      if (i === 2) {
        const used = scene.children.reduce((sum, m) => sum + m.geometry.index.count / 3, 0);
        const triangles = ROOM[small ? "small" : "large"].triangles - used - spare;
        spots.push({ index: 2, name: "neighbor", at: feet, box, sections: { triangles, known: 0, get: async () => [] } });
      }
      ready = Promise.withResolvers();
      close.step(renderer, camera);
      await ready.promise;
    }
    close.step(renderer, camera, feet, 0.016);
    await new Promise(setImmediate);
    for (let i = 0; i < 20; i++) {
      close.step(renderer, camera, feet, 0.016);
      await new Promise(setImmediate);
      assert.equal(compiled.length, 1);
      const [mesh] = compiled;
      assert.equal(mesh.parent, scene);
      assert.ok(mesh.visible && mesh.geometry.instanceCount > 0);
      assert.ok(mesh.geometry.getAttribute("root").count * mesh.geometry.index.count / 3 <= spare);
    }
    for (const height of [3.5, 15]) {
      const jump = feet.clone();
      for (let i = 0; i <= 60; i++) {
        close.step(renderer, camera, jump.setY(feet.y + height * (1 - (i / 30 - 1) ** 2)), 0.016);
      }
      close.step(renderer, camera, feet, 0.016);
      assert.equal(compiled.length, 1);
      assert.ok(compiled[0].visible);
    }
    const edge = new THREE.Vector3(-224.6, 39.86, -157.9);
    for (let i = 0; i < 10; i++) {
      close.step(renderer, camera, edge.setX(-224.6 + (i % 2 ? 0.3 : -0.3)), 0.016);
      await new Promise(setImmediate);
    }
    assert.ok(compiled.length <= 2);
    const mound = new THREE.Vector3(-242.6, 44.65, -138.7);
    close.step(renderer, camera, mound, 0.016);
    await new Promise(setImmediate);
    const active = scene.children.filter((m) => blades(m) && m.visible);
    assert.equal(active.length, 1);
    assert.ok(active[0] !== compiled[0], `mound handoff at ${spare} spare`);
    close.dispose();
  }
});

test("one phone patch follows the walker across Mesa's two lawns in either loading order", async (t) => {
  const names = ["grounds", "north-gardens"];
  t.mock.method(globalThis, "fetch", async (url) => new Response(readFileSync(new URL(`../../../places/us/mesa/near/mesa-arizona-temple-${url.split("/").at(-1)}`, import.meta.url))));
  const at = new THREE.Vector3(), camera = new THREE.PerspectiveCamera();
  const renderer = { info: {}, async compileAsync() {} };
  for (const order of [names, [...names].reverse()]) {
    const scene = new THREE.Scene(), box = new THREE.Box3().setFromCenterAndSize(at, new THREE.Vector3(500, 10, 500));
    const spots = order.map((name, index) => ({ name, index, at, box }));
    let loaded = Promise.withResolvers();
    const close = nearby(spots, "/near", {
      scene, small: true, skin: { defines: {}, uniforms: { uSun: { value: at }, uSnow: { value: 0 } } },
      swap() {},
    }, () => loaded.resolve());
    for (let i = 0; i < spots.length; i++) {
      loaded = Promise.withResolvers();
      close.step(renderer, camera);
      await loaded.promise;
    }
    const faces = scene.children.reduce((n, m) => n + m.geometry.index.count / 3, 0);
    assert.ok(faces + patches.small.cost.triangles <= ROOM.small.triangles && faces + 2 * patches.small.cost.triangles > ROOM.small.triangles);
    for (const z of [-58, -72, -80, -58]) {
      const feet = new THREE.Vector3(-20, -1, z);
      close.step(renderer, camera, feet);
      await new Promise(setImmediate);
      close.step(renderer, camera, feet);
      const visible = scene.children.filter((m) => blades(m) && m.visible && m.geometry.instanceCount > 0);
      assert.equal(visible.length, 1, `${order[0]} first, z=${z}`);
      assert.equal(scene.children.length, 3);
    }
    const current = scene.children.find((m) => blades(m));
    for (let i = 0; i < 20; i++) {
      close.step(renderer, camera, new THREE.Vector3(-20, -1, i % 2 ? -64 : -65.2));
      assert.equal(current.parent, scene);
      assert.ok(current.visible && current.geometry.instanceCount > 0);
    }
    close.dispose();
  }
});

/** Whether this is a patch of grass. A landmark has a list of materials. */
const blades = (mesh) => [mesh.material].flat()[0].defines.BLADES;
const file = (f) => readFileSync(new URL(`../../../places/gb/london/near/${f}`, import.meta.url));
const buffer = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);

function phone(t, boxes) {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const camera = new THREE.PerspectiveCamera(55, 1.5, 0.3, 2000), shown = new Set(), requests = [];
  const spots = boxes.map(([index, x, z, width, height, depth = 10]) => {
    const at = new THREE.Vector3(x, 0, z), box = new THREE.Box3().setFromCenterAndSize(at, new THREE.Vector3(width, height, depth));
    return { index, at, box, sections: { triangles: 80_000, get: async () => { requests.push(index); return []; } } };
  });
  const renderer = { compileAsync: async () => {}, info: { programs: [] } };
  let wake;
  const loader = nearby(spots, "", {
    small: true, scene: new THREE.Scene(), skin: { defines: {}, uniforms: { uSun: { value: new THREE.Vector3() } } },
    swap(index, detailed) { if (detailed) shown.add(index); else shown.delete(index); },
    sections(index) { shown.add(index); return () => shown.delete(index); },
  }, () => wake?.());
  t.after(() => loader.dispose());
  const step = async (ms = 0) => { t.mock.timers.tick(ms); loader.step(renderer, camera); await Promise.resolve(); };
  const awakened = () => new Promise((resolve) => { wake = resolve; });
  return { camera, shown, requests, spots, step, awakened, loader };
}

const palace = [2, 0, -300, 280, 100], behind = [3, 0, 50, 60, 40], edge = [4, 180, -100, 200, 120];
test("a landmark keeps its detail through a quick turn but yields when the view settles", async (t) => {
  const { camera, shown, requests, step } = phone(t, [[1, 0, -100, 10, 10], palace, behind, edge]);
  await step();
  await step();
  assert.deepEqual(requests, [2]);
  assert.deepEqual([...shown], [2]);
  for (let i = 1; i <= 24; i++) {
    camera.rotation.y = i * Math.PI / 6;
    await step(100);
  }
  assert.deepEqual(requests, [2]);
  camera.rotation.y = Math.PI;
  await step();
  await step(400);
  assert.deepEqual(requests, [2, 3]);
  assert.deepEqual([...shown], [3]);
  camera.rotation.y = 0;
  await step();
  await step(350);
  assert.deepEqual(requests, [2, 3, 2]);
  assert.deepEqual([...shown], [2]);
});

test("moving 25 meters back to a landmark restores detail after the normal wait", async (t) => {
  const { camera, requests, step } = phone(t, [[4, 0, -15, 10, 10], [5, 25, -15, 10, 10]]);
  await step();
  camera.position.x = 25;
  await step();
  await step(350);
  assert.deepEqual(requests, [4, 5]);
  camera.position.x = 0;
  await step();
  await step(350);
  assert.deepEqual(requests, [4, 5, 4]);
});

for (const speed of [5, 20]) test(`a steady ${speed} degree per second pan can replace detail without stopping`, async (t) => {
  const { camera, shown, step } = phone(t, [palace, behind]);
  await step();
  for (let i = 1; i <= 1800 / speed; i++) {
    camera.rotation.y = i * speed * Math.PI / 1800;
    await step(100);
  }
  assert.deepEqual([...shown], [3]);
});

test("reordering the same two residents doesn't restart the eviction wait", async (t) => {
  const { camera, shown, spots, step } = phone(t, [[6, -40, 100, 20, 30], [7, 40, 100, 20, 30], palace]);
  spots[0].sections.triangles = spots[1].sections.triangles = 60_000;
  spots[2].sections.triangles = 90_000;
  camera.rotation.y = Math.PI;
  await step();
  await step();
  assert.deepEqual([...shown].sort(), [6, 7]);
  camera.rotation.y = 0;
  for (let i = 0; i < 5; i++) {
    camera.position.x = i % 2 ? -0.05 : 0.05;
    await step(100);
  }
  assert.deepEqual([...shown], [2]);
});

test("a delayed download can finish when two winners keep trading the lead", async (t) => {
  const { camera, shown, step, spots } = phone(t, [behind, [8, -40, -100, 20, 30], [9, 40, -100, 20, 30]]);
  let downloads = 0;
  for (const spot of spots.slice(1)) spot.sections.get = () => {
    downloads++;
    return new Promise((resolve) => setTimeout(() => resolve([]), 250));
  };
  camera.rotation.y = Math.PI;
  await step();
  assert.deepEqual([...shown], [3]);
  camera.rotation.y = 0;
  for (let i = 0; i < 40; i++) {
    camera.position.x = i % 2 ? -0.05 : 0.05;
    await step(250);
  }
  assert.ok(shown.has(8) || shown.has(9));
  assert.equal(downloads, 1);
});

test("different-sized winners share a deadline while one resident keeps losing", async (t) => {
  const { camera, shown, spots, step } = phone(t, [behind, [6, 0, 150, 30, 30], [8, -40, -100, 20, 30], [9, 40, -100, 20, 30]]);
  spots[0].sections.triangles = spots[1].sections.triangles = 60_000;
  spots[2].sections.triangles = 70_000;
  spots[3].sections.triangles = 90_000;
  camera.rotation.y = Math.PI;
  await step();
  await step();
  assert.deepEqual([...shown].sort(), [3, 6]);
  camera.rotation.y = 0;
  for (let i = 0; i < 34; i++) {
    camera.position.x = i % 2 ? -0.05 : 0.05;
    await step(250);
  }
  assert.ok(!shown.has(6));
  assert.ok(shown.has(8) || shown.has(9));
});

test("a download into spare room finishes once despite swaying across its loading radius", async (t) => {
  const { camera, shown, spots, step } = phone(t, [[4, 0, -570, 20, 20]]);
  const get = t.mock.method(spots[0].sections, "get", () => new Promise((resolve) => setTimeout(() => resolve([]), 600)));
  for (let i = 0; i < 5; i++) {
    camera.position.z = -0.05;
    await step();
    await step(500);
    camera.position.z = 0.05;
    await step();
    await step(500);
  }
  assert.equal(get.mock.callCount(), 1);
  assert.deepEqual([...shown], [4]);
});

test("a committed download outside reach stays closed even when the resident leaves", async (t) => {
  const { camera, shown, spots, step, awakened } = phone(t, [behind, palace]);
  const pending = Promise.withResolvers();
  spots[1].sections.get = () => pending.promise;
  camera.rotation.y = Math.PI;
  await step();
  assert.deepEqual([...shown], [3]);
  camera.rotation.y = 0;
  await step();
  await step(8000);
  camera.position.z = -970;
  await step();
  const finished = awakened();
  pending.resolve([]);
  await finished;
  assert.equal(shown.size, 0);
});

test("a discarded download wakes a still viewer to load the new winner", async (t) => {
  const { camera, spots, step, shown, awakened } = phone(t, [palace, behind, [9, -50, 0, 30, 40]]);
  const pending = Promise.withResolvers();
  spots[1].sections.get = () => pending.promise;
  await step();
  camera.rotation.y = Math.PI;
  await step();
  await step(400);
  camera.rotation.y = Math.PI / 2;
  await step();
  const finished = awakened();
  pending.resolve([]);
  await finished;
  assert.deepEqual([...shown], [2]);
  await step(400);
  assert.deepEqual([...shown], [9]);
});

test("a lighter landmark can use spare room while the leading replacement waits", async (t) => {
  const { camera, shown, step, spots } = phone(t, [palace, behind, [9, 0, 150, 10, 10]]);
  spots[2].sections.triangles = 40_000;
  await step();
  camera.rotation.y = Math.PI;
  await step();
  assert.deepEqual([...shown], [2, 9]);
  await step(400);
  assert.deepEqual([...shown].sort(), [3, 9]);
});

async function underestimated(t) {
  const state = phone(t, [palace]), { shown, step, spots, awakened } = state;
  spots[0].sections.triangles = 90_000;
  await step();
  const at = new THREE.Vector3(0, 0, -50);
  spots.push({ index: 10, name: "county-hall", at, box: new THREE.Box3().setFromCenterAndSize(at, new THREE.Vector3(80, 60, 10)) });
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(file("county-hall-small.bin")));
  const decoded = awakened();
  await step();
  await decoded;
  assert.deepEqual([...shown], [2]);
  return { ...state, fetch };
}

test("a model that only seemed to fit waits before eviction without downloading twice", async (t) => {
  const { shown, step, awakened, fetch } = await underestimated(t);
  await step(100);
  assert.deepEqual([...shown], [2]);
  t.mock.timers.tick(400);
  const mounted = awakened();
  await step();
  await mounted;
  assert.deepEqual([...shown], [10]);
  assert.equal(fetch.mock.callCount(), 1);
});

test("parking keeps resident detail but releases the pending model and restarts its wait", async (t) => {
  const { loader, step, shown, awakened, fetch } = await underestimated(t);
  await step();
  loader.park();
  await step(500);
  assert.deepEqual([...shown], [2]);
  assert.equal(fetch.mock.callCount(), 1);
  t.mock.timers.tick(400);
  const mounted = awakened();
  await step();
  await mounted;
  assert.equal(fetch.mock.callCount(), 2);
  assert.deepEqual([...shown], [10]);
});

test("losing the lead during a spare download cancels the pending model and its wait", async (t) => {
  const { camera, spots, step, shown, awakened, fetch } = await underestimated(t);
  const spare = Promise.withResolvers();
  spots.push({ index: 9, box: spots[0].box, sections: { triangles: 40_000, get: () => spare.promise } });
  await step();
  camera.position.x = 700;
  await step(100);
  camera.position.x = 0;
  await step(400);
  spare.resolve([]);
  await step();
  await step();
  assert.deepEqual([...shown], [2, 9]);
  t.mock.timers.tick(400);
  const mounted = awakened();
  await step();
  await mounted;
  assert.equal(fetch.mock.callCount(), 2);
  assert.ok(shown.has(10));
});

test("a sliver crossing the edge of the screen repeatedly doesn't displace steady detail", async (t) => {
  const { camera, requests, step } = phone(t, [edge, [5, 0, -500, 10, 10]]);
  for (let i = 0; i < 12; i++) {
    camera.position.x = i % 2 ? -1.95 : -2.05;
    await step(100);
  }
  assert.deepEqual(requests, [5]);
});

test("lingering at the screen edge doesn't swap a narrow sliver with a visible landmark", async (t) => {
  const { camera, requests, spots, step } = phone(t, [edge, [5, 0, -500, 10, 10], behind]);
  spots[0].sections.triangles = 85_000;
  spots[1].sections.triangles = 65_000;
  camera.position.x = 10;
  await step();
  for (let i = 0; i < 10; i++) {
    camera.position.x = i % 2 ? -1.95 : -2.05;
    await step(100);
    await step(400);
  }
  assert.deepEqual(requests, [4, 5]);
  camera.position.x = 10;
  await step(10_000);
  await step(400);
  assert.deepEqual(requests, [4, 5, 4]);
});

for (const [sway, period] of [[0.05, 1000], [0.05, 1200], [0.2, 1400]]) test(`a ${sway} m sway every ${period} ms doesn't keep downloading both models`, async (t) => {
  const { camera, requests, step } = phone(t, [[4, 12.5, -5, 10, 20], [5, 0, -100, 10, 10]]);
  for (let i = 0; i < Math.floor(20_000 / period); i++) {
    camera.position.x = i % 2 ? -sway : sway;
    await step(period / 2 - 400);
    await step(400);
  }
  assert.deepEqual(requests, [4, 5]);
});

test("a replacement that loses during download backs off, then wakes a still viewer", async (t) => {
  const { camera, spots, shown, requests, step, awakened } = phone(t, [palace, behind]);
  spots[1].sections.get = () => {
    requests.push(3);
    return new Promise((resolve) => setTimeout(() => resolve([]), 250));
  };
  await step();
  for (let i = 0; i < 10; i++) {
    camera.rotation.y = Math.PI;
    await step();
    await step(350);
    camera.rotation.y = 0;
    await step(150);
    await step(100);
    await step(400);
  }
  assert.deepEqual(requests, [2, 3]);
  assert.deepEqual([...shown], [2]);
  camera.rotation.y = Math.PI;
  await step();
  const ready = awakened();
  t.mock.timers.tick(600);
  await ready;
  await step();
  await step(350);
  await step(250);
  assert.deepEqual(requests, [2, 3, 3]);
  assert.deepEqual([...shown], [3]);
});

test("a recently evicted landmark can still take spare room", async (t) => {
  const { camera, requests, step } = phone(t, [[4, 0, -550, 80, 80], [5, 0, 550, 80, 80]]);
  await step();
  camera.rotation.y = Math.PI;
  await step();
  await step(400);
  assert.deepEqual(requests, [4, 5]);
  camera.position.z = -500;
  camera.rotation.y = 0;
  await step();
  assert.deepEqual(requests, [4, 5, 4]);
});

test("looking down the length of an enclosing landmark counts more than its distant end", async (t) => {
  const { requests, step } = phone(t, [palace, [6, 0, -49.5, 2, 4, 101]]);
  await step();
  assert.deepEqual(requests, [6]);
});

test("looking out from the edge of a loose box still favors the palace across the river", async (t) => {
  const { requests, step } = phone(t, [palace, [7, 0, 65, 240, 58, 135]]);
  await step();
  assert.deepEqual(requests, [2]);
});

test("a long wall beside the camera fills the right side even when its near end is behind us", async (t) => {
  const { requests, step } = phone(t, [palace, [8, 6, -45, 10, 12, 110]]);
  await step();
  assert.deepEqual(requests, [8]);
});

test("a detailed landmark unpacks to its real size", () => {
  const n = readNear(buffer(gunzipSync(file("elizabeth-tower.bin")))), box = new THREE.Box3();
  for (let i = 0; i < n.head.corners; i++) box.expandByPoint(new THREE.Vector3(...[0, 1, 2].map((j) => n.head.low[j] + n.place[i * 4 + j] * n.head.step)));
  assert.ok(Math.abs(box.max.y - 96) < 2, `${box.max.y} m tall`);
  assert.ok(n.index.every((v) => v < n.head.corners));
  assert.equal(String.fromCharCode(...n.image.slice(8, 12)), "WEBP");
});
test("a landmark is drawn in two parts, and of two surfaces in the same spot the same one stays on top", () => {
  const read = (name) => readNear(buffer(gunzipSync(readFileSync(new URL(`../../../places/${name}.bin`, import.meta.url)))));
  // The tower's file starts with its walls and has more of them after its clock faces. The monument's starts with its paving, which lies exactly on the granite border.
  for (const [name, solid] of [["gb/london/near/elizabeth-tower", true], ["pl/warsaw/near/prince-jozef-poniatowski-monument-small", false]]) {
    const { index, place } = read(name), before = index.slice(), { sorted, parts } = apart(index, place);
    const triangles = (list, wanted) => { const found = []; for (let i = 0; i < list.length; i += 3) if ([0, 1, 2].some((j) => [10, 11].includes(place[list[i + j] * 4 + 3] & 15)) !== wanted) found.push(list.slice(i, i + 3).join()); return found; };
    assert.deepEqual(parts.map((p) => p.solid), [solid, !solid], name);
    for (const p of parts) assert.deepEqual(triangles(sorted.subarray(p.start, p.start + p.count), p.solid), triangles(index, p.solid), name);
    assert.equal(parts[0].count + parts[1].count, index.length);
    assert.deepEqual(index, before, "the lawn still needs the first order");
  }
  const { index, place } = read("pl/warsaw/near/prince-jozef-poniatowski-monument-small");
  assert.equal(apart(index, place).sorted, index);
});
test("a file that is cut short is refused", () => {
  const b = gunzipSync(file("elizabeth-tower-small.bin")).subarray(0, 90_000);
  assert.throws(() => readNear(buffer(b)), /cut short/);
  assert.match(checkNear(["a"], ["a.bin", "a-small.bin"], () => gzipSync(b)).join(), /cut short/);
});
test("each detailed landmark needs a full file and a small one, and nothing else", () => {
  assert.match(checkNear(["a"], ["a.bin", "b.bin"], () => file("tower-bridge.bin")).join(), /b\.bin belongs to no model.*a-small\.bin is missing/);
});

import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { buildCity } from "../src/engine/build.ts";
import { KINDS } from "../src/engine/fleet-kinds.ts";
import { placement, spotOf } from "../src/engine/lanes.ts";
import { carVertex } from "../src/engine/shaders.ts";
import { STYLES } from "../src/engine/styles.ts";
import { copyTraffic } from "../src/engine/traffic.ts";

globalThis.matchMedia = () => ({ matches: false });
globalThis.innerWidth = 1200;

async function cityOf(t, country) {
  const roads = [[14, 0, 0, 40000, 0], [11, 0, 60, 20000, 60]];
  for (let i = 1; i <= 30; i++) roads.push([14, 0, -60 * i, 798, -60 * i]);
  const data = { reach: 4000, buildings: [], stadiums: [], roads, green: [], water: [], land: [], piers: [], islands: [] };
  const city = await buildCity(data, STYLES.city, { base: "", photos: null, country }, async () => {});
  t.after(city.dispose);
  return city;
}

test("the same roads get the same fleet, and the original draws still put every car and the rain in place", async (t) => {
  const city = await cityOf(t, "us"), other = await cityOf(t, "us"), cars = city.trafficState;
  const traffic = city.scene.children.find((m) => m.material?.vertexShader === carVertex), matrix = new THREE.Matrix4();
  assert.ok(copyTraffic(other.trafficState, cars));
  assert.deepEqual(city.cars, other.cars);
  const buses = cars.filter((c) => KINDS[c.kind].body === "bus");
  assert.ok(buses.length && buses.every((c) => c.route === 0));
  let random = 7;
  const rand = () => (random = (random * 16807) % 2147483647) / 2147483647;
  city.update(0.05);
  for (const [i, c] of cars.entries()) {
    const distance = rand() * (30000 + 30 * 399), at = rand() * c.total, way = rand() > 0.5 ? 1 : -1, speed = 9 + rand() * 7;
    assert.equal(c.route, distance < 20000 ? 0 : distance < 30000 ? 1 : 2 + Math.floor((distance - 30000) / 399));
    assert.equal(c.speed, speed * way);
    assert.ok(Math.abs(c.at - at - way * Math.min(9.175, speed) * 0.05) < 1e-8);
    traffic.getMatrixAt(i, matrix);
    assert.equal(matrix.elements[12], Math.fround(c.total - c.at));
    assert.equal(matrix.elements[14], Math.fround(-c.points[0].y - way * (c.route === 1 ? 2.75 : 1.75)));
    const widthScale = new THREE.Vector3().setFromMatrixScale(matrix).x;
    if (c.route === 1) assert.equal(widthScale, 1);
    else assert.ok(widthScale * 1.9 < 1.75 && widthScale * 1.9 > KINDS[c.kind].wide);
    assert.equal(matrix.getMaxScaleOnAxis(), 1);
  }
  const rain = city.scene.children.find((m) => m.isLineSegments && m.geometry.attributes.aEnd);
  assert.deepEqual(Array.from(rain.geometry.attributes.position.array.slice(0, 3)), [(rand() - 0.5) * 1000, rand() * 320, (rand() - 0.5) * 1000].map(Math.fround));
  city.close(true);
  for (const [i, c] of cars.entries()) {
    traffic.getMatrixAt(i, matrix);
    assert.equal(city.cars[i].z, -c.points[0].y - Math.sign(c.speed) * (c.route === 1 ? 2.75 : 1.75));
    assert.equal(matrix.elements[14], Math.fround(city.cars[i].z));
  }
  const i = cars.indexOf(buses[0]), p = city.cars[i];
  traffic.getMatrixAt(i, matrix);
  const scale = new THREE.Vector3().setFromMatrixScale(matrix);
  assert.ok(Math.abs(scale.z * 9 - 11.8) < 1e-5 && Math.abs(scale.x * 3.64 - 2.55) < 1e-5 && Math.abs(scale.y * 2.86 - p.tall) < 1e-5);
  city.close(false);
  city.update(0);
  traffic.getMatrixAt(i, matrix);
  assert.equal(matrix.getMaxScaleOnAxis(), 1);
});

test("changing the country changes the mix but not the routes", async (t) => {
  const a = await cityOf(t, "us"), b = await cityOf(t, "jp");
  const pickups = (city) => city.cars.filter((p) => KINDS[p.kind].body === "pickup").length;
  assert.ok(pickups(a) > 100 && pickups(b) === 0);
  assert.deepEqual(a.trafficState.map((c) => [c.at, c.speed, c.route]), b.trafficState.map((c) => [c.at, c.speed, c.route]));
});

test("only a street view with a model address asks for traffic, once per visit on failure", async (t) => {
  const city = await cityOf(t, "us"), camera = new THREE.PerspectiveCamera(), url = "/drive/traffic";
  const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
  let request = Promise.withResolvers();
  const fetch = t.mock.method(globalThis, "fetch", async (file) => { request.resolve(file); throw new Error("Unavailable"); });
  city.showTraffic(camera, url);
  await tick();
  city.close(true);
  city.showTraffic(camera);
  await tick();
  assert.equal(fetch.mock.callCount(), 0);
  for (let i = 1; i <= 2; i++) {
    city.close(true);
    city.showTraffic(camera, url);
    assert.equal(fetch.mock.callCount(), i - 1);
    assert.equal(await request.promise, `${url}.bin`);
    city.update(0.05);
    city.showTraffic(camera, url);
    await tick();
    assert.equal(fetch.mock.callCount(), i);
    city.close(false);
    request = Promise.withResolvers();
  }
});

const car = (speed, kind = 0) => ({
  points: [{ x: -50, y: 0 }, { x: 0, y: 0 }, { x: 0, y: -50 }], lengths: [50, 50], total: 100, at: 0,
  speed, now: Math.abs(speed), route: 0, offset: 2.25, kind, seed: 0.2, rolled: 0, brake: 0,
});

test("both sides of a bend turn smoothly, including both lanes of a one-way road", () => {
  for (const left of [false, true]) for (const speed of [10, -10]) for (const lane of [undefined, 1, -1]) {
    if (lane && speed < 0) continue;
    const c = { ...car(speed), lane }, p = spotOf(c), place = placement([c], () => 0, left);
    const way = Math.sign(speed), side = (lane ?? way) * (left ? -1 : 1);
    for (let i = 0; i <= 2000; i++) {
      const { x, z, sin, cos } = p;
      c.at = 50 + way * (i * 0.05 - 50);
      place(0, p, i ? 0.005 : 0);
      if (i) {
        assert.ok(Math.hypot(x - p.x, z - p.z) < 0.08);
        assert.ok(Math.hypot(sin - p.sin, cos - p.cos) < 0.025);
      }
      const edge = Math.min(Math.hypot(Math.max(0, p.x), p.z), Math.hypot(p.x, Math.min(0, p.z)));
      assert.ok(edge + p.wide < 4.5, `${p.x}, ${p.z}`);
      assert.ok((p.x + p.z < 0 ? p.z : -p.x) * side > 1);
      if (!i || i === 2000) assert.ok(Math.abs(edge - 2.25) < 0.01);
    }
    assert.ok(p.rolled > 90 && p.rolled < 110);
  }
});

test("the inside lane of a London hairpin turns without a sudden swing", () => {
  const points = [[972, 948], [966, 944], [961.5, 942.5], [945, 937], [923, 931], [915.5, 928.5], [907.5, 927], [904, 928.5], [905.5, 932.5], [964.5, 949], [972, 948]].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const lengths = points.slice(1).map((b, i) => b.distanceTo(points[i]));
  const road = points.slice(1).map((b, i) => new THREE.Line3(points[i], b)), here = new THREE.Vector3(), near = new THREE.Vector3();
  for (const kind of KINDS.keys()) {
    const c = { ...car(10, kind), lane: -1, points, lengths, total: lengths.reduce((a, b) => a + b) };
    const p = spotOf(c), place = placement([c], () => 0, true);
    let turn = 0, edge = 0;
    for (let i = 0; i <= 400; i++) {
      const { x, z, sin, cos } = p;
      c.at = 50 + i / 10;
      place(0, p, i ? 0.01 : 0);
      const now = Math.abs(Math.atan2(p.sin * cos - p.cos * sin, p.sin * sin + p.cos * cos));
      if (i) turn = Math.max(turn, now / Math.hypot(p.x - x, p.z - z));
      here.set(p.x, -p.z, 0);
      edge = Math.max(edge, Math.min(...road.map((line) => line.closestPointToPoint(here, true, near).distanceTo(here))));
    }
    assert.ok(turn < 1.5 && edge < 3.6, `${kind}: ${turn} radians per meter, ${edge} m from the road`);
  }
});

test("rounding the inside of a bend leaves room to the curb on a narrow street", () => {
  for (const angle of [Math.PI / 6, Math.PI / 4, Math.PI / 3, Math.PI / 2]) {
    const c = car(10, 3), p = spotOf(c), dx = Math.cos(angle), dz = Math.sin(angle);
    c.points[2] = { x: 50 * dx, y: -50 * dz };
    const place = placement([c], () => 0);
    for (c.at = 35; c.at < 65; c.at += 0.1) {
      place(0, p, 0);
      const edge = Math.min(p.z, p.z * dx - p.x * dz);
      assert.ok(edge > p.wide && edge + p.wide < 4.5, `${angle}: ${edge}`);
    }
  }
});

test("the axle heights set the pitch and middle on a hill and past the end of a bridge", () => {
  for (const speed of [10, -10]) {
    const c = car(speed, 3), p = spotOf(c), { front, rear } = KINDS[c.kind], way = Math.sign(speed);
    c.at = 25;
    const hill = (x) => (x + 25) ** 2 / 10;
    placement([c], hill)(0, p, 0);
    assert.ok(Math.abs(p.x + 25) < 1e-6);
    assert.ok(Math.abs(p.y + Math.tan(p.pitch) * front - hill(p.x + way * front)) < 1e-6);
    assert.ok(Math.abs(p.y - Math.tan(p.pitch) * rear - hill(p.x - way * rear)) < 1e-6);
    c.heights = [10, 15, 25]; c.at = 99.9;
    placement([c], () => assert.fail("the bridge leaves the ground"))(0, p, 0);
    assert.ok(Math.abs(p.y - 24.98) < 1e-6 && Math.abs(p.pitch - way * Math.atan(0.2)) < 1e-6);
  }
});

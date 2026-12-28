// The parts of the npm package that other people's code builds on.
import assert from "node:assert/strict";
import test from "node:test";
import { listPlaces, loadCityData } from "../npm/index.ts";
import { clip, clipLine } from "../npm/source.ts";
import { loadCity } from "../npm/three.ts";
import * as THREE from "three";

const BOX = [-200, -200, 200, 200];
const place = { id: "us/test", name: "Test", center: [40, -75], reach: 1000, style: "city", kind: "city", elevation: 12, sources: [{ name: "OpenStreetMap contributors", license: "ODbL-1.0", url: "https://www.openstreetmap.org/copyright", used: "" }, { name: "<img onerror=x>", license: "CC BY 4.0", url: "javascript:alert(1)", used: "" }, { name: "USGS", license: "Public domain", url: "https://usgs.gov", used: "" }] };
const square = (x, y, half) => [x - half, y - half, x + half, y - half, x + half, y + half, x - half, y + half];
const scene = {
  reach: 1000, stadiums: [], roads: [[8, -2000, 0, 2000, 0]], green: [square(0, 100, 60)], water: [], land: [], piers: [], islands: [],
  buildings: [["w1", 40, ...square(40, 60, 20)], ["w2", 60, ...square(1600, 0, 20)], ["w3", 20, ...square(-100, 0, 20)]],
  parts: [[200, 0, 0, 0, 0, 0, "#aa5544", "", 9, "w4", ...square(100, -100, 20)]],
};
const files = {
  "place.json": place, "scene.json": scene, "facts.json": { w1: { name: "One Hall", use: "office" } },
  "edits.json": { buildings: { w3: { id: "w3", name: "New Tower", by: "someone", sections: [{ outline: [[40, -75.0007], [40, -75.0005], [40.0002, -75.0005]], top: 90 }] } }, businesses: [] },
};
const serve = (t, more = {}) => t.mock.method(globalThis, "fetch", async (url) => {
  const name = String(url).split("/").at(-1), own = { ...files, ...more }[name];
  if (name === "trees.bin") return new Response(new Int16Array([20, 20, 120, 1900, 0, 90]).buffer);
  return own ? Response.json(own) : new Response("", { status: 404 });
});

test("outlines and lines are cut off at the square", () => {
  assert.deepEqual(clip(square(200, 0, 50), BOX).filter((_, i) => i % 2 === 0).map((x) => x <= 200), [true, true, true, true]);
  assert.equal(clip(square(900, 0, 50), BOX), null);
  assert.deepEqual(clipLine([-400, 0, 400, 0], BOX, 2), [[-200, 0, 200, 0]]);
  // It leaves and comes back.
  assert.equal(clipLine([0, 0, 300, 0, 300, 50, 0, 50], BOX, 2).length, 2);
  assert.deepEqual(clipLine([-400, 0, 0, 400, 0, 40], BOX, 3), [[-200, 0, 10, 200, 0, 30]]);
});

test("plain data holds the buildings of the area, with contributors' shapes and heights in meters", async (t) => {
  serve(t);
  const city = await loadCityData("us/test", { radius: 200 });
  assert.deepEqual(city.buildings.map((b) => [b.id, b.name, b.height]).sort(), [["w1", "One Hall", 20], ["w3", "New Tower", 90], ["w4", undefined, 100]]);
  assert.deepEqual(city.roads.map((r) => r.line), [[[-200, 0], [200, 0]]]);
  assert.deepEqual(city.trees, [{ center: [10, 10], height: 12 }]);
  assert.equal(city.land, null);
  assert.equal(city.elevation, 12);
  const [lat, lon] = city.toLatLon(city.toMeters([40.001, -75.002]));
  assert.ok(Math.abs(lat - 40.001) < 1e-9 && Math.abs(lon + 75.002) < 1e-9);
});

test("a tower that narrows smoothly is listed too", async (t) => {
  serve(t, { "scene.json": { ...scene, tapers: [{ color: "#e6e9ea", levels: [[0, ...square(0, -100, 30)], [600, ...square(0, -100, 10)]] }] } });
  const city = await loadCity("us/test", { radius: 200 }), tower = city.buildingAt(new THREE.Vector3(0, 100, 50));
  assert.deepEqual([tower.id, tower.height], [null, 300]);
});

test("a contributed building keeps its own windows in every style, and an ordinary one follows its city", async (t) => {
  const row = [24, 0, 0, 0, 0, 4, "", "", 9, "w4", 0, 0, 120, 0, 120, 20, 0, 20];
  const windows = async (style, buildings) => {
    t.mock.restoreAll();
    serve(t, { "place.json": { ...place, style }, "scene.json": { ...scene, buildings: [], parts: [row] }, "edits.json": { buildings, businesses: [] } });
    return Array.from((await loadCity("us/test", { radius: 200 })).layers.buildings.geometry.attributes.uv.array);
  };
  const w4 = { id: "w4", name: "Old Market", by: "someone" };
  assert.notDeepEqual(await windows("london", {}), await windows("tokyo", {}));
  assert.deepEqual(await windows("london", { w4 }), await windows("tokyo", { w4 }));
});

test("the zero point moves to `at`", async (t) => {
  serve(t);
  const city = await loadCityData("us/test", { at: [40.0002, -75], radius: 100 }), whole = await loadCityData("us/test");
  const [a, b] = [city, whole].map((c) => c.buildings.find((x) => x.id === "w1"));
  assert.ok(Math.abs(a.center[1] - (b.center[1] - 0.0002 * 111320)) < 1e-6);
  assert.ok(Math.abs(a.at[0] - b.at[0]) < 1e-9);
  await assert.rejects(loadCityData("us/test", { at: [50, 0], radius: 100 }), /outside the map/);
  await assert.rejects(loadCityData("../etc"), /not a place/);
});

test("the credit names every source that asks for it, and no contributor's text turns into HTML", async (t) => {
  serve(t);
  const { credit } = await loadCityData("us/test");
  assert.match(credit.text, /OpenCities.*OpenStreetMap contributors.*ODbL/);
  assert.doesNotMatch(credit.text, /USGS/);
  assert.doesNotMatch(credit.html, /<img|javascript:/);
});

test("a city for three.js stands where its latitude and longitude say, and knows its buildings", async (t) => {
  serve(t);
  const before = THREE.ColorManagement.enabled, city = await loadCity("us/test", { radius: 200 });
  assert.equal(THREE.ColorManagement.enabled, before);
  for (const mesh of Object.values(city.layers)) for (const own of Object.values(mesh.geometry.attributes)) assert.ok(own.array.every(Number.isFinite));
  const spot = city.toScene(city.buildings.find((b) => b.id === "w1").at, 500);
  city.group.position.set(1000, 0, 0);
  city.group.updateMatrixWorld(true);
  const hit = new THREE.Raycaster(spot.clone().setX(spot.x + 1000), new THREE.Vector3(0, -1, 0)).intersectObject(city.layers.buildings)[0];
  assert.ok(Math.abs(hit.point.y - 20) < 6);
  assert.equal(city.buildingAt(hit.point).name, "One Hall");
  assert.equal(city.buildingAt(new THREE.Vector3(5000, 0, 0)), null);
  city.dispose();
});

test("on hills, streets and parks lie on the ground that is drawn", async (t) => {
  const across = 21, up = Array.from({ length: across * across }, (_, i) => Math.round(Math.sin(i % across) * 100 + Math.floor(i / across) * 40));
  serve(t, { "scene.json": { ...scene, hills: { half: 1000, across, steps: up.map((v, i) => v - (up[i - 1] ?? 0)) } } });
  const city = await loadCity("us/test", { radius: 400 }), at = city.layers.roads.geometry.attributes.position;
  let most = 0, least = 1;
  for (let i = 0; i < at.count; i++) { const over = at.getY(i) - city.ground(at.getX(i), at.getZ(i)); most = Math.max(most, over); least = Math.min(least, over); }
  assert.ok(least > 0 && most < 1, `${least} to ${most}`);
});

test("the sea is level and only the land has its color, whatever the height data says", async (t) => {
  const across = 21, up = Array.from({ length: across * across }, () => 80);
  serve(t, { "scene.json": { ...scene, land: [[-3000, -3000, 0, -3000, 0, 3000, -3000, 3000]], hills: { half: 1000, across, steps: up.map((v, i) => v - (up[i - 1] ?? 0)) } } });
  const city = await loadCity("us/test", { radius: 500 });
  assert.equal(city.ground(-300, 0), 8);
  assert.equal(city.ground(300, 0), 0);
  const { position, color } = city.layers.ground.geometry.attributes, tones = [new Set(), new Set()];
  for (let i = 0; i < position.count; i++) if (Math.abs(position.getX(i)) > 100) tones[position.getX(i) > 0 ? 1 : 0].add(color.getX(i).toFixed(3));
  assert.deepEqual(tones.map((s) => s.size), [1, 1]);
  assert.notDeepEqual([...tones[0]], [...tones[1]]);
});

test("the list of places leaves out what isn't promised", async (t) => {
  t.mock.method(globalThis, "fetch", async () => Response.json([{ id: "us/test", name: "Test", region: "Ohio", kind: "city", center: [40, -75], buildings: 3, names: {}, country: "x" }]));
  assert.deepEqual(await listPlaces(), [{ id: "us/test", name: "Test", region: "Ohio", kind: "city", center: [40, -75], buildings: 3 }]);
});

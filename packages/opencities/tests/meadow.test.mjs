import assert from "node:assert/strict";
import * as THREE from "three";
import test from "node:test";
import { paintTall, tallFrom, wildFrom } from "../src/builder/gardens.mjs";
import { checkGardens, checkTallGrass, checkWildGrass } from "../src/check.mjs";
import { plantsOf } from "../src/engine/explore/garden.ts";
import { flatGeometry } from "../src/engine/build.ts";
import { pairs } from "../src/engine/facades.ts";
import { golden, wildColor } from "../src/engine/garden-kinds.mjs";
import { choosing, DESKTOP, fromEdge, meadowOf, meadowsOf, PHONE, roomFor, share, sidesOf, within } from "../src/engine/explore/meadow.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { drySummer, unpack } from "../src/engine/garden-kinds.mjs";

const place = { center: [48.86, 2.33], reach: 1000 }, KX = 111320 * Math.cos((48.86 * Math.PI) / 180);
const at = ([east, north]) => ({ lat: 48.86 + north / 111320, lon: 2.33 + east / KX }), spot = ([lat, lon]) => [(lon - 2.33) * KX, -(lat - 48.86) * 111320];
const square = (x, z, n) => [[x - n, z - n], [x + n, z - n], [x + n, z + n], [x - n, z + n], [x - n, z - n]].map(at);
const relation = { type: "relation", id: 7, members: [{ type: "way", role: "outer", geometry: square(0, 0, 60) }, { type: "way", role: "inner", geometry: square(20, 20, 10) }, { type: "way", role: "outer", geometry: square(150, 0, 20) }] };
const listed = { id: "r7", kind: "meadow", high: 0.6, source: "https://example.org/hay", checked: "2026-12-30" };
const file = { plants: tallFrom([relation], [listed], place) }, open = () => 9;
const chosen = (meadows, { x = 0, z = 0, size = DESKTOP, ground = () => 0, room = open, known = new Map(), most = roomFor(size) } = {}) => {
  const out = { root: new Float32Array(most * 4), look: new Uint8Array(most * 4), slope: new Int8Array(most * 4), count: 0 };
  for (const _ of choosing(meadows, x, z, size, out, known, ground, room));
  return { ...out, spots: Array.from({ length: out.count }, (_, i) => [...out.root.subarray(i * 4, i * 4 + 4)]) };
};

test("a meadow keeps its holes and its separate parts", () => {
  const [m] = meadowsOf(file, spot);
  assert.equal(m.high, 0.6);
  for (const [x, north, is] of [[0, 0, true], [20, 20, false], [-20, 20, true], [150, 0, true], [100, 0, false], [70, 0, false], [55, 55, true]]) assert.equal(within(m, x, -north), is, `${x} ${north}`);
  assert.ok(Math.abs(fromEdge(m, 59, 0) - 1) < 0.1);
  assert.equal(fromEdge(m, 0, 0), 3);
});
test("hedges and beds leave the tall grass to its own drawing", () => assert.equal(plantsOf(file, spot).length, 0));
test("an outline that the map no longer has stops the command", () => assert.throws(() => tallFrom([], [listed], place), /r7/));
test("tufts stand on the ground, inside the outline and out of the way of streets", () => {
  const meadows = meadowsOf(file, spot), { spots } = chosen(meadows, { x: 40, z: -20, ground: (x) => x / 10, room: (x) => Math.abs(x - 40) - 1 });
  assert.ok(spots.length > 3000);
  for (const [x, y, z, tall] of spots) {
    assert.ok(within(meadows[0], x, z) && Math.abs(x - 40) >= 1.2 - 1e-4);
    assert.ok(Math.abs(y - x / 10) < 1e-3 && tall > 0.15 && tall < 0.75);
  }
});
test("the number of tufts stays within its limit, and phones draw far fewer", () => {
  const everywhere = [{ prairie: false, high: 0.6, box: [-999, -999, 999, 999], sides: sidesOf([[-999, -999], [999, -999], [999, 999], [-999, 999]]) }];
  for (const [size, limit] of [[DESKTOP, 17_000], [PHONE, 4_500]]) for (const x of [0, 7.3]) { const { count } = chosen(everywhere, { size, x }); assert.ok(count < roomFor(size) && roomFor(size) < limit, `${count} of ${roomFor(size)}`); }
});
test("a step forward moves no tuft, and shows none before the next choice", () => {
  const meadows = meadowsOf(file, spot), known = new Map(), a = chosen(meadows, { known }), asked = [], b = chosen(meadows, { x: 2, known, room: (x) => { asked.push(x); return 9; } });
  const key = ([x, , z]) => `${x},${z}`, before = new Set(a.spots.map(key)), shared = b.spots.filter((s) => before.has(key(s)));
  assert.ok(shared.length > a.count * 0.9);
  // Only what came into reach is looked at.
  assert.ok(asked.length < a.count * 0.2);
  // Seen from up to 3 m away from the middle, no tuft that should show is missing.
  const wide = chosen(meadows, { x: 2.5 }), seen = (s) => share(Math.hypot(s[0] - 2.5, s[2]), DESKTOP);
  wide.spots.forEach((s, i) => { if (seen(s) > wide.look[i * 4 + 2] / 255 + 0.01) assert.ok(before.has(key(s)), key(s)); });
});
test("the grass is made near a meadow and put away again", () => {
  const scene = new THREE.Scene(), world = { ground: () => 0, near: () => [], decksBy: () => [], push: () => false }, meadow = meadowOf(scene, roadsOf([]), world, { defines: {}, uniforms: {} }, file, spot, true);
  meadow.follow(new THREE.Vector3(500, 0, 0), 0.016);
  assert.equal(scene.children.length, 0);
  for (let i = 0; i < 3000 && !scene.children.some((m) => m.visible); i++) meadow.follow(new THREE.Vector3(0, 0, 0), 0.016);
  assert.equal(scene.children.filter((m) => m.visible).length, 1);
  meadow.follow(new THREE.Vector3(500, 0, 0), 0.016);
  assert.equal(scene.children.filter((m) => m.visible).length, 0);
  meadow.dispose();
  assert.equal(scene.children.length, 0);
});
test("the ground under tall grass has its color, once, and farmland stays", () => {
  const farm = [1, 0, 0, 10, 0, 10, 10], old = [3, 0, 0, 1, 0, 1, 1], painted = paintTall({ green: [], fields: [farm, old] }, file.plants, place.center);
  assert.deepEqual(painted.fields[0], farm);
  assert.equal(painted.fields.length, 3);
  // Its hole and its separate part too: 120 m square without 20 m square, and 40 m square, in half meters.
  const g = flatGeometry(painted.fields.slice(1).map((r) => pairs(r.slice(1)))), at = g.getAttribute("position"), index = g.index?.array ?? Array.from({ length: at.count }, (_, i) => i);
  let area = 0;
  for (let i = 0; i < index.length; i += 3) { const [a, b, c] = [0, 1, 2].map((n) => [at.getX(index[i + n]), at.getZ(index[i + n])]); area += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; }
  assert.ok(Math.abs(area - (120 * 120 - 20 * 20 + 40 * 40)) < 200, area);
  assert.deepEqual(paintTall({ green: [] }, [], place.center), { green: [] });
  // Wild grass is painted too, in a color of its own that the rain gives it, and it goes again with the grass.
  const hill = paintTall({ green: [], fields: [farm] }, file.plants.map(([id, , ...r]) => [id, "wild", ...r]), place.center, 583);
  assert.ok(hill.rain === 583 && hill.fields.length > 1 && hill.fields.slice(1).every(([shade]) => shade === 4));
  assert.deepEqual(paintTall(hill, [], place.center), { green: [], fields: [farm] });
  assert.notEqual(wildColor(300), wildColor(1300));
});
test("the check compares the list with what was planted", () => {
  assert.deepEqual(checkGardens({ source: "OpenStreetMap contributors", read: "2026-12-30", ...file }, place), []);
  assert.deepEqual(checkTallGrass([listed], file.plants), []);
  assert.equal(checkTallGrass([{ ...listed, high: 0.8 }], file.plants).length, 1);
  assert.equal(checkTallGrass([{ ...listed, id: "r8" }], file.plants).length, 2);
  assert.equal(checkTallGrass([{ id: "n1", kind: "lawn", high: 9 }], []).length, 6);
  assert.equal(checkTallGrass({}).length, 1);
});
const hill = { type: "way", id: 9, tags: { natural: "grassland" }, geometry: square(900, 0, 300) }, dry = { rain: [112, 111, 80, 41, 18, 5, 0, 2, 3, 24, 66, 121], high: 0.5, source: "https://example.org/rain", checked: "2026-12-30" };
test("open grassland grows wild only where a place gives its rain, and ends at the edge of the map", async () => {
  assert.deepEqual(await wildFrom([hill], place), []);
  const [[id, kind, line, high]] = await wildFrom([hill, { ...hill, id: 10, tags: { landuse: "grass" } }, { ...hill, id: 11, tags: { natural: "grassland", golf: "rough" } }], { ...place, wildGrass: dry }, { cover: () => 10 });
  assert.deepEqual([id, kind, high], ["w9", "wild", 0.5]);
  assert.ok(unpack(line).every((p) => spot(p)[0] < 1000.5));
  assert.deepEqual(await wildFrom([hill], { ...place, wildGrass: dry, tallGrass: [{ id: "w9" }] }, { cover: () => 10 }), []);
});
test("grass that satellites see grows wild on a hill, but not on flat ground, a lawn, a mown park or beside a building", async () => {
  // Grass everywhere: the west is flat, the middle rises 1 in 10 and the east 3 in 10.
  const up = ([x]) => (Math.max(0, x + 400) * 0.1 + Math.max(0, x - 400) * 0.2) / 2, seen = { up, cover: () => 30 }, dryPlace = { ...place, wildGrass: dry };
  const covers = (rows, x, y) => rows.some(([, , line]) => { const r = unpack(line).map(spot); let inside = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) inside = !inside; return inside; });
  const all = await wildFrom([], dryPlace, seen);
  assert.ok(all.length && all.every(([id, kind]) => /^s\d+$/.test(id) && kind === "wild"));
  assert.deepEqual([[-600, 0], [0, 0], [600, 0]].map(([x, y]) => covers(all, x, y)), [false, true, true]);
  assert.deepEqual(checkGardens({ source: "OpenStreetMap contributors; ESA WorldCover 2021", read: "2026-12-30", plants: all }, place), []);
  const mapped = (id, tags, x) => ({ type: "way", id, tags, geometry: square(x, 0, 100) });
  const less = await wildFrom([mapped(1, { landuse: "grass" }, 0), mapped(2, { leisure: "park" }, -250), mapped(3, { leisure: "park" }, 600)], { ...place, wildGrass: { ...dry, parks: ["w3"] } }, { ...seen, homes: [[[1100, -700], [1300, -700], [1300, -500], [1100, -500]]] });
  assert.deepEqual([[0, 0], [-250, 0], [0, 300], [600, 0], [600, 300]].map(([x, y]) => covers(less, x, y)), [false, false, true, true, false]);
});
test("only a dry summer counts, on both sides of the equator", () => {
  const turned = [...dry.rain.slice(6), ...dry.rain.slice(0, 6)];
  assert.ok(drySummer(dry.rain, 37.8) && drySummer(turned, -33.9));
  assert.ok(!drySummer(dry.rain, -33.9) && !drySummer(Array(12).fill(50), 51.5));
  const planted = { rain: 583, plants: [] };
  assert.deepEqual(checkWildGrass(dry, 37.8, planted), []);
  assert.equal(checkWildGrass(dry, -37.8, planted).length, 1);
  assert.equal(checkWildGrass(dry, 37.8, null).length, 1);
  assert.equal(checkWildGrass({}, 37.8, planted).length, 4);
});
test("less rain makes wild grass more golden, and other tall grass keeps its own mark", () => {
  assert.ok(golden(300) === 1 && golden(583) > 0.8 && golden(900) < golden(583) && golden(1300) === 0);
  const marks = (kind) => new Set(chosen(meadowsOf({ plants: [["w1", kind, file.plants[0][2], 0.6]] }, spot)).look.filter((_, i) => i % 4 === 3).slice(0, 3000));
  for (const [kind, mark] of [["meadow", 0], ["prairie", 255], ["wild", 128]]) assert.deepEqual([...marks(kind)], [mark]);
});

test("the edge of distant wild grass is 8 to 16 meters soft on a map of any size", async () => {
  const { softSize } = await import("../src/engine/hills.ts");
  for (const half of [1000, 3200, 6400, 9000, 15000]) { const wide = (2 * half) / softSize(half); assert.ok(wide > 7.9 && wide <= 16, `${half}: ${wide}`); }
});

test("a trail that is mixed with wild grass in the painted ground still counts as a street", async () => {
  // The same steps as pavedOn in shaders.ts, because no shader runs here.
  const { terrainFragment } = await import("../src/engine/shaders.ts");
  assert.match(terrainFragment, /#ifdef STRAW[^#]*pavedOn\(uWildColor, plain\.rgb\)/);
  assert.ok(terrainFragment.indexOf("uniform vec3 uRoadColor") < terrainFragment.indexOf("float pavedOn(vec3 ground, vec3 plain)"), "the shader has its own pavedOn, after the colors");
  assert.ok(terrainFragment.includes("float pavedOn(vec3 ground, vec3 plain)"));
  const soft = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0), less = (a, b) => a.map((v, i) => v - b[i]);
  const road = rgb("#67676b"), land = rgb("#a19d96"), lawn = rgb("#647b4c");
  const pavedOn = (ground, plain) => { const across = less(road, ground), part = Math.min(1, Math.max(0, dot(less(plain, ground), across) / dot(across, across))); return soft(0.08, 0.4, part) * (1 - soft(0.04, 0.09, Math.hypot(...less(plain, mix(ground, road, part))) / Math.max(part, 0.08))); };
  for (const rain of [200, 583, 900, 1500]) {
    const wild = rgb(wildColor(rain));
    assert.ok(pavedOn(wild, mix(wild, road, 0.4)) > 0.9, `${rain}: a trail`);
    for (const beside of [land, lawn]) for (const t of [0, 0.25, 0.5, 0.75, 1]) assert.ok(pavedOn(wild, mix(wild, beside, t)) < 0.05, `${rain}: no trail along the edge`);
  }
});

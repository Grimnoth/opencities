import assert from "node:assert/strict";
import { test } from "node:test";
import { decksIn, flight, squareOf, toGrid } from "../src/builder/england.mjs";
import { fitRoofs, levelsOf, linesOf } from "../src/builder/prague.mjs";
import { buildScene, withinAny } from "../src/builder/scene.mjs";

const deg = (d, m, s) => d + m / 60 + s / 3600;

test("a spot on the National Grid is where Ordnance Survey's own example puts it", () => {
  // Caister Water Tower, from "A guide to coordinate systems in Great Britain".
  const [east, north] = toGrid(deg(52, 39, 27.2531), deg(1, 43, 4.5177));
  assert.ok(Math.abs(east - 651409.903) < 0.01 && Math.abs(north - 313177.27) < 0.01);
});

test("each 5 km square has its own name", () => {
  assert.equal(squareOf(334000, 390300), "SJ3090");
  assert.equal(squareOf(530991, 177771), "TQ3075");
  assert.equal(squareOf(383900, 398100), "SJ8095");
  assert.equal(squareOf(356400, 173100), "ST5570");
  assert.equal(squareOf(384000, 400500), "SD8000");
  assert.equal(squareOf(425000, 564000), "NZ2560");
});

test("a newer flight has a year and layers of its own, and is credited with that year", () => {
  const { year, layers, source } = flight(2023);
  assert.equal(year, 2023);
  assert.deepEqual(Object.keys(layers), ["ground", "last", "first"]);
  assert.match(source.name, /2023/);
  assert.match(source.notice, /2023/);
});

const flat = (up) => { const n = 60, grid = new Int16Array(n * n), spots = [], at = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) grid[r * n + c] = up(c, r); for (let r = 10; r < 40; r++) for (let c = 10; c < 50; c++) { spots.push([r * n + c, [c, r]]); at.push([c * 2, -r * 2, grid[r * n + c]]); } return levelsOf(spots, grid, n, at); };

test("a tower on a wide base becomes a base and a tower, and not one tall block or a tent", () => {
  const r = flat((c) => (c < 40 ? 120 : 600));
  assert.equal(r.eaves, 12);
  assert.equal(r.rise, 0);
  assert.equal(r.raised.up, 60);
});

test("a flat roof with a small plant room stays one block, and a pitched roof is left to its slopes", () => {
  assert.deepEqual(flat((c, r) => (c === 20 && r === 20 ? 150 : 120)), { eaves: 12, rise: 0, raised: null });
  assert.equal(flat((c, r) => 100 + 6 * Math.abs(r - 25)), null);
});

test("a tree that only the scan saw is found on a roof, and not in the courtyard or beside the building", () => {
  // A ring around a courtyard, as the builder writes it, with a slit between the outside and the inside.
  const ring = [[0, 0], [900, 0], [900, 900], [0, 900], [0, 0], [300, 300], [300, 600], [600, 600], [600, 300], [300, 300]], on = withinAny([ring, [[5000, 0], [5100, 0], [5100, 100], [5000, 100]]]);
  assert.ok(on([100, 450]) && on([800, 100]) && on([5050, 50]));
  assert.ok(!on([450, 450]) && !on([950, 450]) && !on([5050, 150]) && !on([-9000, 0]));
});

/** A square building of 60 by 60 m, or of another size, around a spot, as the map gives it. */
const square = (tags, [lat, lon], side = 60) => { const dy = side / 2 / 111320, dx = dy / Math.cos((lat * Math.PI) / 180); return { type: "way", id: 1216848400, tags: { building: "yes", ...tags }, geometry: [[-dy, -dx], [-dy, dx], [dy, dx], [dy, -dx], [-dy, -dx]].map(([a, b]) => ({ lat: lat + a, lon: lon + b })) }; };

test("a tower finished after the scan keeps the floors that the map gives it", () => {
  const center = [53.478, -2.248], n = 200, up = new Int16Array(n * n).fill(60);
  const fitted = (tags) => { const b = square(tags, center); fitRoofs([b], { up, n, half: n / 2, center, newer: true }); return parseFloat(b.tags.height); };
  assert.ok(Number.isNaN(fitted({ "building:levels": "50" })));
  assert.equal(fitted({ "building:levels": "2" }), 6);
});

test("a tower on a podium stands on it, where the map has one height or number of floors for both", () => {
  const center = [52.48, -1.9], n = 200, up = new Int16Array(n * n).fill(120);
  for (let r = 80; r < 105; r++) for (let c = 80; c < 105; c++) up[r * n + c] = 1000;
  for (const tags of [{ height: "102" }, { "building:levels": "33" }]) {
    const b = square(tags, center), { sections } = fitRoofs([b], { up, n, half: n / 2, center, newer: true, stepped: true });
    assert.equal(parseFloat(b.tags.height), 12);
    assert.deepEqual(sections.map((s) => parseFloat(s.tags.height)), [100]);
  }
});

test("an outline that the map draws as several lines is one outline", () => {
  const [a, b, c, d] = [[0, 0], [0, 1], [1, 1], [1, 0]].map(([lat, lon]) => ({ lat, lon })), way = (role, ...geometry) => ({ role, geometry });
  const rings = linesOf({ type: "relation", members: [way("outer", a, b, c), way("outer", a, d, c), way("inner", a, b, c, a)] }, "outer");
  assert.equal(rings.length, 1);
  assert.equal(rings[0].length, 5);
  assert.deepEqual(rings[0][0], rings[0][4]);
});

test("an arena with a roof is a building, though the map calls it a stadium", () => {
  const made = (center) => buildScene({ center, reach: 1000, kind: "city", map: { buildings: [square({ building: "stadium", leisure: "stadium", height: "30" }, center, 120)], parts: [], ground: [] } }).scene.stadiums.length;
  assert.equal(made([53.478, -2.248]), 0);
  assert.equal(made([0, 0]), 1);
});

test("no tree grows on a football pitch, and some grow in the park around it", () => {
  const field = (leisure, side, id) => ({ ...square({}, [0, 0], side), id, tags: { leisure } });
  const { trees } = buildScene({ center: [0, 0], reach: 1000, kind: "city", map: { buildings: [], parts: [], ground: [field("park", 600, 1), field("pitch", 200, 2)] } });
  const spots = Array.from({ length: trees.length / 6 }, (_, i) => Math.max(Math.abs(trees.readInt16LE(i * 6)), Math.abs(trees.readInt16LE(i * 6 + 2))) / 2);
  assert.ok(spots.length > 20 && spots.every((far) => far > 95));
});

test("the masts over a raised railway are not trees, though a tree beside it is", () => {
  const line = [-0.004, 0, 0.004].map((lon) => ({ lat: 0, lon })), rail = { type: "way", id: 3, nodes: [1, 2, 3], tags: { bridge: "viaduct", layer: "1", highway: "rail", across: 3.5 }, geometry: line };
  const { counts } = buildScene({ center: [0, 0], reach: 1000, kind: "city", map: { buildings: [], parts: [], ground: [rail] }, planted: [0, 0.00002, 0.0003].map((lat) => ({ lat, lon: 0.001, tall: 9, scanned: true })) });
  assert.equal(counts.mappedTrees, 1);
});

test("a raised road is as high as the scan shows, and a tall building or empty ground beside its line is not the road", () => {
  const n = 200, half = n / 2, ground = { n, up: new Int16Array(n * n).fill(900) }, last = { n, up: new Int16Array(n * n).fill(900) };
  // A road 9 m wide and 15 m up runs from west to east, past a tower of 80 m.
  for (let r = 96; r < 105; r++) for (let c = 0; c < n; c++) last.up[r * n + c] = 1050;
  for (let r = 40; r < 60; r++) for (let c = 40; c < 60; c++) last.up[r * n + c] = 1700;
  const at = decksIn(ground, last, { half, low: 80 });
  assert.equal(at(0, 0, 17), 25);
  // The map's line is a little beside the bridge.
  assert.equal(at(0, 3, 17), 25);
  assert.equal(at(-50, 50, 17), null);
  assert.equal(at(50, -50, 17), null);
  assert.equal(at(500, 0, 17), null);
  // A city with bridges that high says so.
  assert.equal(decksIn(ground, last, { half, low: 80, tallest: 90 })(-50, 50, 17), 90);
});

test("a scanned height of an overpass goes before the usual one", () => {
  const way = (id, nodes, tags, geometry) => ({ type: "way", id, nodes, tags: { highway: "motorway", across: 12, ...tags }, geometry: geometry.map(([lat, lon]) => ({ lat, lon })) });
  const ground = [way(1, [1, 2], {}, [[-0.004, 0], [-0.001, 0]]), way(2, [2, 3], { bridge: "yes", layer: "1" }, [[-0.001, 0], [0.001, 0]]), way(3, [3, 4], {}, [[0.001, 0], [0.004, 0]]), way(4, [5, 6], {}, [[0, -0.004], [0, 0.004]])];
  const top = (raised) => { const { scene } = buildScene({ center: [0, 0], reach: 1000, kind: "city", map: { buildings: [], parts: [], ground }, raised }); return Math.max(...scene.decks.flatMap((d) => d.filter((_, i) => i && i % 3 === 0))) / 2; };
  const usual = top(), scanned = top(Object.assign((x, y) => (Math.abs(y) < 90 ? 14 : null), { doubt: true }));
  assert.ok(usual < 10, `${usual}`);
  assert.ok(Math.abs(scanned - 14) < 1.5, `${scanned}`);
});

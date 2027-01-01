import assert from "node:assert/strict";
import { test } from "node:test";
import { groundFrom, knownBridges } from "../src/builder/bridges.mjs";
import { project, simplify } from "../src/builder/geo.mjs";
import { cornersOf, coverOf, heightsAlong, heldBy, isOpen, overModels, placeModel, replacedBy, roadsOver, toMiddle } from "../src/builder/models.mjs";
import { layOut, levels } from "../src/builder/roads.mjs";
import { buildScene } from "../src/builder/scene.mjs";
import { clipLine } from "../src/builder/shapes.mjs";
import { checkModel, lowestOf, outlinesOf } from "../src/check.mjs";
import * as THREE from "three";
import { pick, solidsOf } from "../src/engine/pick.ts";

// Points are written in meters east and north of the center.
const center = [40, -75], p = project(center), at = (x, y) => { const q = p.from([x * 2, y * 2]); return [q.lat, q.lon]; };
const ring = (x, y, w) => [[x, y], [x + w, y], [x + w, y + w], [x, y + w], [x, y]].map(([a, b]) => p.from([a * 2, b * 2]));
const block = (id, x, y, w, tags = {}) => ({ type: "way", id, tags: { building: "yes", height: "9", name: `Block ${id}`, ...tags }, geometry: ring(x, y, w) });
// A pyramid 20 m wide and 30 m tall, in decimeters, each corner counted from the one before.
const points = [[-100, 0, -100], [100, 0, -100], [100, 0, 100], [-100, 0, 100], [0, 300, 0]];
const corners = points.flatMap((c, i) => c.map((v, j) => v - (points[i - 1]?.[j] ?? 0)));
const model = { id: "old-hall", name: "Old Hall", building: "w1", by: "someone", at: at(10, 10), source: "https://example.org/shapes/hall", license: "MIT", replaces: ["w2"], notes: "Simplified.", corners, faces: [["#cdc3b1", "stone", 0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4]] };
const map = () => ({ buildings: [block(1, 0, 0, 20), block(2, 30, 0, 10), block(3, 60, 0, 20)], parts: [], ground: [] });
const build = (models) => buildScene({ center, reach: 1000, kind: "city", map: map(), models });

test("a model fitted to a slope keeps downhill ledges above local ground", () => {
  const slope = ([x]) => x / 2;
  const ledge = { ...model, corners: [-100, -40, 0, 0, -80, 0] };
  const heights = (m) => cornersOf(placeModel(m, center, slope)).map((c) => c[1]);
  assert.deepEqual(heights({ ...ledge, terrainFit: true }), [60, -20]);
  assert.deepEqual(heights(ledge), [-3, -20]);
});

test("contributed models are checked", () => {
  const about = { center, reach: 1000, outlines: new Map([["w1", []], ["n7", []]]) }, check = (change) => checkModel({ ...model, ...change }, "old-hall.json", about).join("; ");
  assert.equal(check({}), "");
  assert.match(check({ license: "All rights reserved" }), /license/);
  assert.match(check({ source: "https://maps.google.com/x" }), /can't be maps\.google\.com/);
  assert.match(check({ building: "w9" }), /map id on this map/);
  assert.equal(check({ building: "n7" }), "", "a landmark the map counts as a node, not a building");
  assert.match(check({ at: at(5000, 0) }), /outside this map/);
  assert.match(check({ notes: undefined }), /notes/);
  assert.match(check({ faces: [["#cdc3b1", "stone", 0, 1, 9]] }), /in threes/);
  assert.match(check({ faces: [["#cdc3b1", "marble", 0, 1, 4]] }), /must be plain/);
  assert.match(check({ corners: [0, 9000, 0, 1, 0, 0, 0, 0, 1], faces: [["#cdc3b1", "stone", 0, 1, 2]] }), /taller/);
  assert.match(check({ corners: corners.slice(1) }), /three for each/);
  assert.match(check({ road: { height: 12 } }), /road/);
  const road = { height: 12, width: 16, ends: [at(-50, 0), at(50, 0)] };
  assert.equal(check({ road: { ...road, along: [[...at(-50, 0), 12], [...at(50, 0), 13]] } }), "");
  assert.match(check({ road: { ...road, along: [at(-50, 0), at(50, 0)] } }), /along/);
  assert.match(check({ land: "yes" }), /true or false/);
  assert.match(check({ script: "x" }), /isn't a field/);
});

test("a bridge's road is counted from the city's lowest ground, not from the sea", () => {
  assert.equal(lowestOf(undefined), 0);
  assert.equal(lowestOf({ steps: [2200, -52, 300] }), 214.8);
  const check = (h, low) => checkModel({ ...model, road: { height: h, width: 16, ends: [at(-50, 0), at(50, 0)], along: [[...at(-50, 0), h], [...at(50, 0), h]] } }, "old-hall.json", { center, reach: 1000, outlines: new Map([["w1", []]]), low });
  assert.deepEqual(check(235, 214.8), []);
  // Too high over the river, under the ground, and an inland height on a map by the sea.
  for (const [h, low] of [[415, 214.8], [12, 214.8], [235, 0]]) assert.equal(check(h, low).length, 2);
});

test("a model takes the place of its blocks and leaves the rest", () => {
  const ids = ({ scene }) => [...scene.buildings.map((b) => b[0]), ...scene.parts.map((q) => q[9])].filter(Boolean).sort();
  assert.deepEqual(ids(build([])), ["w1", "w2", "w3"]);
  const made = build([model]);
  assert.deepEqual(ids(made), ["w3"]);
  assert.equal(made.scene.models.length, 1);
  assert.equal(made.scene.models[0].id, "w1");
  assert.equal(made.facts.w1.name, "Old Hall");
  assert.equal(made.facts.w1.height, undefined, "9 m is the block's height, not the landmark's");
  assert.equal(made.facts.w3.height, 9);
});

test("a house without a map id that stands under a model is left out", () => {
  const house = (x) => ({ m: 5, ring: [[x, 0], [x + 12, 0], [x + 12, 12], [x, 12]].map(([e, n]) => at(e, n).reverse()) });
  const joined = (models) => buildScene({ center, reach: 1000, kind: "city", map: { buildings: [], parts: [], ground: [] }, models, more: [house(4), house(300)], most: 2 }).scene.buildings.length;
  assert.equal(joined([]), 2);
  assert.equal(joined([model]), 1);
  assert.equal(joined([{ ...model, land: true }]), 2, "a house on a model of the land itself is real");
});

test("a house without a map id drawn around a small model on a low terrace is left out", () => {
  const plaza = (x) => ({ m: 5, ring: [[x - 14, -11], [x + 16, -11], [x + 16, 15], [x - 14, 15]].map(([e, n]) => at(e, n).reverse()) });
  const spot = model.at, statue = { ...model, corners: [-5, 0, -5, 10, 70, 0, -5, 0, 10], faces: [["#2c2927", "plain", 0, 1, 2]], at: spot };
  const joined = (models, more) => buildScene({ center, reach: 1000, kind: "city", map: { buildings: [], parts: [], ground: [] }, models, more, most: 2 }).scene.buildings.length;
  const [lat, lon] = spot, around = { m: 5, ring: [[-14, -11], [16, -11], [16, 15], [-14, 15]].map(([e, n]) => [lon + (at(e, n)[1] - at(0, 0)[1]), lat + (at(e, n)[0] - at(0, 0)[0])]) };
  assert.equal(joined([], [around, plaza(300)]), 2);
  assert.equal(joined([statue], [around, plaza(300)]), 1);
});

test("a model of one wing keeps the rest of its building's facts and covers only its own ground", () => {
  assert.ok(!replacedBy([{ ...model, partly: true }]).has("w1"));
  const over = coverOf(model, center);
  assert.ok(over([20, 20]) && !over([80, 20]));
});

test("a model of one wing keeps the plain block of a building without sections, and never brings it back beside drawn ones", () => {
  const box = (x, w) => [[x, 0], [x + w, 0], [x + w, 20], [x, 20], [x, 0]].map(([a, b]) => p.from([a * 2, b * 2])), hall = { ...block(1, 0, 0, 20), geometry: box(0, 40) };
  const part = (id, x) => ({ type: "way", id, tags: { "building:part": "yes", height: "12" }, geometry: box(x, 20) }), wing = part(8, 0), rest = part(9, 20);
  const made = (parts, more) => buildScene({ center, reach: 1000, kind: "city", map: { buildings: [hall], parts, ground: [] }, models: more ? [{ ...model, replaces: [], ...more }] : [] }).scene;
  const drawn = ({ buildings, parts }) => [buildings.filter((b) => b[0] === "w1"), parts.filter((q) => q[9] === "w1")], plain = drawn(made([]));
  assert.deepEqual(plain.map((l) => l.length), [1, 0]);
  assert.deepEqual(drawn(made([], { partly: true })), plain);
  assert.deepEqual(drawn(made([wing], { partly: true })), plain, "its only section is under the model, so the block is all that's left");
  assert.deepEqual(drawn(made([wing, rest], { partly: true })), [[], drawn(made([wing, rest]))[1].slice(1)], "the section beside the model stands for the rest");
  for (const parts of [[], [wing, rest]]) assert.deepEqual(drawn(made(parts, {})), [[], []], "a model of the whole building replaces all of it");
});

test("a model stands on the ground", () => {
  const placed = placeModel(model, center, () => 12), up = cornersOf(placed).map((c) => c[1]);
  assert.equal(placed.foot, 120);
  assert.equal(Math.max(...up), 420);
  assert.ok(Math.min(...up) <= 120);
  assert.equal(groundFrom(null)([0, 0]), 0);
});

test("a road runs level through the towers of a contributed bridge", () => {
  const road = { height: 13, width: 16, ends: [at(-160, 0), at(160, 0)] }, known = knownBridges(roadsOver([{ road }]), p);
  const way = (id, tags, ...xs) => ({ id, tags: { highway: "primary", ...tags }, nodes: xs, geometry: xs.map((x) => p.from([x * 2, 0])) });
  const passage = { tunnel: "building_passage" }, over = { bridge: "yes", layer: "1" };
  const ways = [way(1, {}, -900, -150), way(2, over, -150, -45), way(3, passage, -45, -35), way(4, over, -35, 35), way(5, passage, 35, 45), way(6, over, 45, 150), way(7, {}, 150, 900)];
  assert.ok(isOpen(ways[2], known, p) && !isOpen(ways[2], [], p), "only on a contributed bridge");
  assert.ok(!isOpen(way(8, { tunnel: "yes" }, -45, -35), known, p));
  const r = levels(ways.filter((w) => isOpen(w, known, p)), { to: (q) => p.to(q).map((v) => v / 2), ground: ([x]) => (Math.abs(x) < 100 ? 4 : 9), wet: ([x]) => Math.abs(x) < 100, known });
  const middle = r.lines.flatMap((l) => l.path).filter((v) => Math.abs(r.V[v].x) < 45).map((v) => r.h[v]);
  assert.ok(middle.length > 4 && middle.every((v) => Math.abs(v - 13) < 0.5), String(middle));
});

test("people walk through a contributed bridge, and can still tap it", () => {
  const road = { height: 13, width: 16, ends: [at(-160, 0), at(160, 0)] }, solids = (m, all) => solidsOf({ buildings: [], models: [placeModel(m, center, () => 0)] }, () => 0, all).length;
  assert.deepEqual([solids({ ...model, road }, false), solids({ ...model, road }, true)], [1, 0]);
  assert.deepEqual([solids(model, false), solids(model, true)], [1, 1]);
});

test("each house of a row that is one model can be tapped", () => {
  const box = (x, y, w, d) => [at(x, y), at(x + w, y), at(x + w, y + d), at(x, y + d)], houses = [{ building: "w1", outline: box(0, 0, 10, 20) }, { building: "w2", outline: box(10, 0, 10, 20) }], about = { center, reach: 1000, outlines: new Map([["w1", []]]) }, check = (h) => checkModel({ ...model, houses: h }, "old-hall.json", about).join("; ");
  assert.equal(check(houses), "");
  assert.match(check([{ ...houses[0], building: "w3" }]), /stands in for/);
  assert.match(check([houses[1]]), /must include w1/);
  // Two flat roofs, 12 and 18 m above the spot.
  const roofs = [[-100, 120, -100], [0, 120, -100], [0, 120, 100], [-100, 120, 100], [0, 180, -100], [100, 180, -100], [100, 180, 100], [0, 180, 100]];
  const row = { ...model, houses, corners: roofs.flatMap((c, i) => c.map((v, j) => v - (roofs[i - 1]?.[j] ?? 0))), faces: [["#cdc3b1", "stone", 0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]] };
  const scene = { buildings: [], models: [placeModel(row, center, () => 5)] }, solids = solidsOf(scene, () => 5);
  assert.deepEqual(solids.map((s) => [s.id, s.high]), [["w1", 17], ["w2", 23]]);
  const down = (x, y) => pick(new THREE.Ray(new THREE.Vector3(x, 100, -y), new THREE.Vector3(0, -1, 0)), solids)?.id;
  assert.deepEqual([down(5, 5), down(15, 5), down(25, 5)], ["w1", "w2", undefined]);
  assert.deepEqual([...outlinesOf(scene).keys()], ["w1", "w2"]);
  const plain = placeModel(model, center, () => 5);
  assert.ok(!("houses" in plain), "a model without houses is placed as before");
});

test("a house inside a hollow model can be tapped, and so can the model itself", () => {
  // A wall along the south and the west, 10 m high, whose rough outline takes in a house of 6 m.
  const wall = (x0, y0, x1, y1) => [[x0, 0, y0], [x1, 0, y1], [x1, 100, y1], [x0, 100, y0]], corners = [...wall(-500, -500, 500, -500), ...wall(-500, -500, -500, 500)], last = [0, 0, 0];
  const l = { ...model, building: "w9", hollow: true, corners: corners.flatMap((c) => c.map((v, j) => { const d = v - last[j]; last[j] = v; return d; })), faces: [["#cdc3b1", "plain", 0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]] };
  const tap = (m, x, up, z) => pick(new THREE.Ray(new THREE.Vector3(x, 100 + up, z + 100), new THREE.Vector3(0, -1, -1).normalize()), solidsOf({ buildings: [["w2", 12, -40, -40, -20, -40, -20, -20, -40, -20]], models: [placeModel(m, center, () => 0)] }, () => 0), () => 0)?.id;
  assert.equal(tap(l, -15, 6, 15), "w2");
  assert.equal(tap({ ...l, hollow: undefined }, -15, 6, 15), "w9", "without it, the whole outline counts");
  assert.equal(tap(l, 0, 5, 40), "w9");
  assert.equal(tap(l, 20, 0, 20), undefined);
});

test("a row of drawn fronts gives the tap to the building right behind it", () => {
  // A front 10 m high that stands 30 cm before the south wall of a house, and goes on past it and around a corner.
  const last = [0, 0, 0], corners = [[-500, 0, -403], [500, 0, -403], [500, 100, -403], [-500, 100, -403], [-500, 0, -600], [-500, 100, -600]].flatMap((c) => c.map((v, j) => { const d = v - last[j]; last[j] = v; return d; })), row = { ...model, building: "w9", hollow: true, open: true, at: at(0, 0), corners, faces: [["#cdc3b1", "plain", 0, 1, 2, 0, 2, 3, 4, 0, 3, 4, 3, 5]] };
  const tap = (m, x) => pick(new THREE.Ray(new THREE.Vector3(x, 5, 100), new THREE.Vector3(0, 0, -1)), solidsOf({ buildings: [["w2", 20, -40, -80, 40, -80, 40, -40, -40, -40]], models: [placeModel(m, center, () => 0)] }, () => 0), () => 0)?.id;
  assert.equal(tap(row, 0), "w2");
  assert.equal(tap({ ...row, open: undefined }, 0), "w9", "a hollow model that isn't a front keeps its own taps");
  assert.equal(tap(row, 40), "w9", "where no building stands behind it, the front itself opens");
});

test("sections drawn from Google's pictures are left out, with the rest of that building's sections", () => {
  const part = (id, x, tags) => ({ type: "way", id, tags: { "building:part": "yes", height: "12", ...tags }, geometry: ring(x, 0, 10) }), wide = { ...block(1, 0, 0, 20), geometry: [[0, 0], [20, 0], [20, 10], [0, 10], [0, 0]].map(([a, b]) => p.from([a * 2, b * 2])) };
  const made = (tags) => buildScene({ center, reach: 1000, kind: "city", map: { buildings: [wide], parts: [part(8, 0, {}), part(9, 10, tags)], ground: [] }, models: [] }).scene;
  assert.equal(made({ note: "measured on site" }).parts.filter((q) => q[9] === "w1").length, 2);
  for (const tags of [{ note: "lähde googlen kuvat" }, { source: "Google Earth" }]) {
    const scene = made(tags);
    assert.equal(scene.parts.length, 0);
    assert.deepEqual(scene.buildings.map((b) => b[0]), ["w1"]);
  }
});

test("a path that stands for a bridge closed to cars follows the line of its model, and still starts on the street", () => {
  const road = { height: 9, width: 8, ends: [at(-50, 0), at(50, 0)], along: [[...at(-50, 0), 6], [...at(0, 20), 9], [...at(50, 0), 6]] }, path = (points, tags) => ({ type: "way", tags: { highway: "pedestrian", bridge: "yes", ...tags }, geometry: points.map(([x, y]) => p.from([x * 2, y * 2])) });
  const ways = [path([[62, 2], [0, 24], [-62, 2]], { loose: true }), path([[62, 2], [-62, 2]], {}), path([[62, 40], [-62, 40]], { loose: true })];
  const [over, street, other] = overModels(ways, [{ road }, {}], p), east = over.geometry.map((q) => Math.round(p.to(q)[0] / 2));
  assert.deepEqual(east, [62, 50, 0, -50, -62]);
  assert.equal(over.tags.across, 8);
  assert.ok(street === ways[1] && other === ways[2], "streets and other bridges stay as the map has them");
  // A line with ramps of its own starts and ends beyond the map's path, which must not fold back over them.
  const [ramped] = overModels([path([[42, 1], [-42, 1]], { loose: true })], [{ road }], p);
  assert.deepEqual(ramped.geometry.map((q) => Math.round(p.to(q)[0] / 2)), [50, 0, -50]);
});

test("a bridge's measured heights carry the map's road, and its own piers replace the map's posts", () => {
  const road = { height: 20, width: 20, ends: [at(-150, 0), at(150, 0)], along: [[...at(-250, 0), 12], [...at(-150, 0), 18], [...at(0, 0), 20], [...at(150, 0), 18], [...at(250, 0), 12]] }, models = [{ road }];
  // Without measured heights nothing changes, so no other bridge is touched.
  assert.equal(heightsAlong([{ road: { ...road, along: undefined } }, {}], p), undefined);
  assert.deepEqual(roadsOver(models), []);
  const up = heightsAlong(models, p), held = heldBy(models, p);
  assert.ok(Math.abs(up(75, 4) - 19) < 0.05);
  assert.equal(up(75, 14), undefined);
  assert.equal(up(300, 0), undefined);
  assert.ok(held(100, 0) && !held(200, 0) && !held(100, 14));
  const way = (points, tags = {}) => ({ type: "way", tags: { highway: "primary", ...tags }, nodes: points.map(String), geometry: points.map(([x, y]) => p.from([x * 2, y * 2])) });
  const ways = [way([[-900, 0], [-250, 0]]), way([[-250, 0], [250, 0]], { bridge: "yes", layer: "1" }), way([[250, 0], [900, 0]])];
  const solved = levels(ways, { to: (q) => p.to(q).map((v) => v / 2), seen: up }), over = solved.lines.find((l) => l.bridge);
  for (const v of over.path) if (Math.abs(solved.V[v].x) < 150) assert.ok(Math.abs(solved.h[v] - up(solved.V[v].x, 0)) < 0.3);
  const lay = (more) => layOut(solved, { wet: () => false, h: 4200, clip: clipLine, simplify, ...more }).posts.map(([x]) => Math.abs(x / 2));
  assert.ok(lay({}).some((x) => x < 150));
  assert.ok(lay({ held }).length > 0 && lay({ held }).every((x) => x >= 149));
  // With houses along the road, it reaches under them, but only on the bridge that says so.
  const widest = (more) => Math.max(...layOut(solved, { wet: () => false, h: 4200, clip: clipLine, simplify, held: heldBy([{ road: { ...road, along: [[...at(-260, 0), 12], ...road.along.slice(1, -1), [...at(260, 0), 12]], ends: [at(-255, 0), at(255, 0)], ...more } }], p) }).decks.map(([w]) => w));
  assert.equal(widest({ across: 27 }), 27);
  assert.ok(widest({}) < 20);
  // The road moves to the middle of a bridge that says so, and stays where it is beyond the model's ends.
  const points = [{ x: 0, y: 3 }, { x: 170, y: 3 }], where = () => points.map(({ y }) => Math.round(y * 10) / 10);
  toMiddle(points, [{ road }], p);
  assert.deepEqual(where(), [3, 3]);
  toMiddle(points, [{ road: { ...road, across: 27 } }], p);
  assert.deepEqual(where(), [0, 3]);
});

test("a road that the map leaves flat on the water is raised onto a wharf", () => {
  // The wharf bends halfway, and the map doesn't say that its road is a bridge.
  const line = [[0, 0], [300, 0], [300, -200]], road = { height: 7, width: 20, raised: true, ends: [at(0, 0), at(300, -200)], along: line.map(([x, y], i) => [...at(x, y), 5 + i]) }, models = [{ road }];
  const way = (points) => ({ type: "way", tags: { highway: "service" }, nodes: points.map(String), geometry: points.map(([x, y]) => p.from([x * 2, y * 2])) });
  const ways = [way([[-400, 0], [0, 0]]), way(line), way([[-400, 300], [400, 300]])];
  const solve = (all) => { const s = levels(ways, { to: (q) => p.to(q).map((v) => v / 2), wet: ([x]) => x > 20, known: knownBridges(roadsOver(all), p), seen: heightsAlong(all, p) }); return (x, y) => { const v = s.V.map((q, i) => [Math.hypot(q.x - x, q.y - y), i]).sort((a, b) => a[0] - b[0])[0][1]; return s.h[v]; }; };
  const up = solve(models);
  assert.ok(Math.abs(up(300, 0) - 6) < 0.3 && Math.abs(up(300, -100) - 6.5) < 0.3, `${up(300, 0)}, ${up(300, -100)}`);
  assert.ok(up(400, 300) < 0.1 && up(-400, 0) < 0.1);
  assert.ok(solve([{ road: { ...road, raised: undefined } }])(300, 0) < 0.1, "only when the model asks for it");
});

test("a measured path may have a width of its own", async () => {
  const { measuredPaths } = await import("../src/builder/records.mjs"), munnar = [10.112, 77.085], tags = { highway: "primary", bridge: "yes" }, geometry = [{ lat: 10.10678, lon: 77.12333 }, { lat: 10.10578, lon: 77.12461 }];
  const dam = { type: "way", id: 289022441, tags, geometry }, street = { type: "way", id: 1, tags, geometry };
  measuredPaths(munnar, [dam, street]);
  assert.equal(dam.tags.across, 7);
  assert.equal(street.tags, tags);
});

test("a street follows the deck that a model measured, also where the map would leave it in the river", () => {
  const p = project([54.776, -1.578]), way = (points, tags = {}) => ({ type: "way", tags: { highway: "pedestrian", ...tags }, nodes: points.map(String), geometry: points.map(([x, y]) => p.from([x * 2, y * 2])) });
  // The banks are as high as the deck, and the ground between them drops 10 m to the water.
  const ground = ([x]) => (Math.abs(x) < 30 ? 20 : 30), ways = [way([[-200, 0], [-40, 0]]), way([[-40, 0], [0, 0], [40, 0]], { bridge: "yes" }), way([[40, 0], [200, 0]])];
  const middle = (more) => { const { V, h, lines } = levels(ways, { to: (q) => p.to(q).map((v) => v / 2), ground, ...more }); return h[lines.find((l) => l.bridge).path.find((v) => Math.abs(V[v].x) < 1)]; };
  assert.ok(Math.abs(middle({ told: (x) => (Math.abs(x) <= 45 ? 31 : undefined) }) - 31) < 0.3);
});

test("an approach that a model measured keeps its height, and a street under the bridge doesn't get it", () => {
  const p = project(center), way = (points, tags = {}) => ({ tags: { highway: "residential", ...tags }, geometry: points.map((q) => p.from(q.map((v) => v * 2))) });
  const ways = [way([[-200, 0], [-40, 0]]), way([[-40, 0], [40, 0]], { bridge: "yes" }), way([[40, 0], [200, 0]]), way([[0, -200], [0, 200]])], told = (x, y, inside) => (Math.abs(y) < 4 && Math.abs(x) < (inside ? 80 : 84) ? 8 : undefined);
  const { V, h, lines } = levels(ways, { to: (q) => p.to(q).map((v) => v / 2), told }), at = (x, y, is) => { const v = lines.filter(is).flatMap((l) => l.path).sort((a, b) => Math.hypot(V[a].x - x, V[a].y - y) - Math.hypot(V[b].x - x, V[b].y - y))[0]; return h[v]; };
  assert.ok(Math.abs(at(-70, 0, (l) => !l.bridge) - 8) < 0.1);
  assert.ok(at(-150, 0, (l) => !l.bridge) < 5);
  assert.ok(at(0, 1, (l) => !l.bridge) < 1);
});

test("a footbridge that crosses no road gets its measured height, unless the scan saw a roof", () => {
  const p = project(center), ways = [{ tags: { highway: "pedestrian", bridge: "yes", loose: true }, geometry: [[-30, 0], [30, 0]].map((q) => p.from(q.map((v) => v * 2))) }];
  const middle = (up) => { const { V, h, lines } = levels(ways, { to: (q) => p.to(q).map((v) => v / 2), seen: () => up }); return h[lines[0].path.find((v) => Math.abs(V[v].x) < 7)]; };
  assert.ok(Math.abs(middle(6) - 6) < 0.1);
  assert.ok(middle(18) < 6);
});

test("a named footbridge comes back when a place's roads are read again", async () => {
  const { bridgesIn, CLOSED } = await import("../src/builder/scene.mjs"), p = project(center), path = { type: "way", id: 7, tags: { highway: "footway", bridge: "yes", name: "High Bridge" }, geometry: [[0, 0], [90, 0]].map((q) => p.from(q)) };
  const { readStreets } = await import("../src/builder/streets.mjs"), asked = [], { found } = await readStreets("nowhere", { center, reach: 1000 }, async (_, filters) => { asked.push(...filters); return [path]; });
  assert.ok(CLOSED.every((f) => asked.includes(f)));
  assert.deepEqual(found.map((w) => [w.id, w.tags.highway, w.tags.loose]), bridgesIn([path], "city", p).map((w) => [w.id, "pedestrian", true]));
  assert.equal(found.length, 1);
});

test("a footbridge that a city's file lists has the line, the width and the heights that somebody measured", async () => {
  const { measuredPaths, pathsAlong } = await import("../src/builder/records.mjs"), town = [37, -122.015], p = project(town), ends = [{ lat: 36.976551, lon: -122.001808 }, { lat: 36.975953, lon: -122.000919 }];
  const gulch = { type: "way", id: 47174882, nodes: [1, 2], tags: { highway: "pedestrian", bridge: "yes", loose: true }, geometry: ends }, other = { ...gulch, id: 1 };
  measuredPaths(town, [gulch, other]);
  assert.ok(gulch.geometry.length > 2 && gulch.tags.across === 3 && !gulch.nodes);
  assert.equal(other.geometry, ends);
  // The ground lies several meters below the deck.
  const { h, lines } = levels([gulch], { to: (q) => p.to(q).map((v) => v / 2), ground: () => 10, told: heightsAlong(pathsAlong(town), p) }), up = lines[0].path.map((v) => h[v]);
  assert.ok(Math.abs(up[up.length >> 1] - 18.5) < 0.6 && Math.abs(up[0] - 17.6) < 0.1, `${up}`);
  assert.deepEqual(pathsAlong([0, 0]), []);
});

test("a footbridge whose deck was measured by hand gets its line, width and heights from the city's file", async () => {
  const { measuredPaths, roadSurveyIn } = await import("../src/builder/records.mjs"), bristol = [51.4527, -2.6005], p = project(bristol), way = { type: "way", id: 126353353, nodes: [1, 2], tags: { highway: "pedestrian", bridge: "yes", loose: true }, geometry: [{ lat: 51.445805, lon: -2.585544 }, { lat: 51.445531, lon: -2.585184 }] };
  const street = { ...way, id: 1, tags: { ...way.tags } };
  measuredPaths(bristol, [way, street]);
  assert.ok(way.geometry.length > 2 && way.tags.across === 3 && !way.nodes);
  assert.equal(street.geometry.length, 2);
  const { V, h, lines } = levels([way], { to: (q) => p.to(q).map((v) => v / 2), ground: () => 13, surveyed: roadSurveyIn(bristol, p, -5) }), top = Math.max(...lines[0].path.map((v) => h[v]));
  assert.ok(V.length > 2 && Math.abs(top - 16.3) < 0.3, `${top}`);
  assert.equal(roadSurveyIn(bristol, p, -5)(1, 0, 0), undefined);
});

test("a street follows the deck that a model measured, also where the map would leave it in the river", () => {
  const p = project([54.776, -1.578]), way = (points, tags = {}) => ({ type: "way", tags: { highway: "pedestrian", ...tags }, nodes: points.map(String), geometry: points.map(([x, y]) => p.from([x * 2, y * 2])) });
  // The banks are as high as the deck, and the ground between them drops 10 m to the water.
  const ground = ([x]) => (Math.abs(x) < 30 ? 20 : 30), ways = [way([[-200, 0], [-40, 0]]), way([[-40, 0], [0, 0], [40, 0]], { bridge: "yes" }), way([[40, 0], [200, 0]])];
  const middle = (more) => { const { V, h, lines } = levels(ways, { to: (q) => p.to(q).map((v) => v / 2), ground, ...more }); return h[lines.find((l) => l.bridge).path.find((v) => Math.abs(V[v].x) < 1)]; };
  assert.ok(Math.abs(middle({ told: (x) => (Math.abs(x) <= 45 ? 31 : undefined) }) - 31) < 0.3);
  // It also counts over a scan of every bridge, which may have read the trees above it.
  assert.ok(Math.abs(middle({ told: (x) => (Math.abs(x) <= 45 ? 31 : undefined), seen: Object.assign(() => 48, { sure: true }) }) - 31) < 0.3);
});

test("a path over a small arched bridge follows the curve of its model, and not a flat plank under the arch", () => {
  const arch = (x) => 0.1 + 3 * (1 - (x / 15) ** 2), along = Array.from({ length: 11 }, (_, i) => [...at(i * 3 - 15, 0), arch(i * 3 - 15)]), models = [{ road: { width: 4, ends: [at(-15, 0), at(15, 0)], along } }], told = heightsAlong(models, p);
  const way = (points, tags = {}) => ({ type: "way", tags: { highway: "footway", ...tags }, nodes: points.map(String), geometry: points.map(([x, y]) => p.from([x * 2, y * 2])) });
  const ways = [way([[-200, 0], [-13, 0]]), way([[-13, 0], [13, 0]], { bridge: "yes", layer: "1" }), way([[13, 0], [200, 0]])], to = (q) => p.to(q).map((v) => v / 2);
  const { V, h, lines } = levels(ways, { to, told }), over = lines.find((l) => l.bridge).path;
  assert.ok(over.length > 7);
  for (const v of over) assert.ok(Math.abs(h[v] - arch(V[v].x)) < 0.2, `${V[v].x}: ${h[v]}`);
  // The model draws the path, so the map's own is only there to walk on.
  const made = layOut(levels(ways, { to, told }), { wet: () => false, h: 4200, clip: clipLine, simplify, held: () => true });
  assert.deepEqual(Object.entries(made.deckPaths).map(([i, kind]) => [made.decks[i].length > 10, kind]), [[true, "model"]]);
  assert.equal(layOut(levels(ways, { to }), { wet: () => false, h: 4200, clip: clipLine, simplify, held: () => true }).deckPaths, undefined);
  // When the map calls only the part over the water a bridge, the path still starts on the ground, where people can step onto it.
  for (const middle of [[[-8, 0], [8, 0]], [[8, 0], [-8, 0]]]) {
    const [[, ...deck]] = layOut(levels(overModels([way(middle, { bridge: "yes", layer: "1", loose: true })], models, p), { to, told }), { wet: () => false, h: 4200, clip: clipLine, simplify, held: () => true }).decks;
    for (const i of [0, deck.length - 3]) assert.ok(Math.abs(Math.abs(deck[i]) - 30) <= 1 && deck[i + 2] / 2 < 0.4, `${deck}`);
  }
});

test("a street follows the deck that a model measured, also where the map would leave it in the river", () => {
  const p = project([54.776, -1.578]), way = (points, tags = {}) => ({ type: "way", tags: { highway: "pedestrian", ...tags }, nodes: points.map(String), geometry: points.map(([x, y]) => p.from([x * 2, y * 2])) });
  // The banks are as high as the deck, and the ground between them drops 10 m to the water.
  const ground = ([x]) => (Math.abs(x) < 30 ? 20 : 30), ways = [way([[-200, 0], [-40, 0]]), way([[-40, 0], [0, 0], [40, 0]], { bridge: "yes" }), way([[40, 0], [200, 0]])];
  const middle = (more) => { const { V, h, lines } = levels(ways, { to: (q) => p.to(q).map((v) => v / 2), ground, ...more }); return h[lines.find((l) => l.bridge).path.find((v) => Math.abs(V[v].x) < 1)]; };
  assert.ok(Math.abs(middle({ told: (x) => (Math.abs(x) <= 45 ? 31 : undefined) }) - 31) < 0.3);
});

test("trees that fill a park evenly stay off a model's low terrace", () => {
  const ring = [[-150, -150], [150, -150], [150, 150], [-150, 150], [-150, -150]].map(([e, n]) => { const [lat, lon] = at(e, n); return { lat, lon }; });
  const wood = { type: "way", id: 9, tags: { natural: "wood" }, geometry: ring }, spot = at(0, 0);
  const terrace = { ...model, id: "terrace", building: "n9", at: spot, corners: [-400, 0, -400, 0, 9, 0, 800, 0, 0, 0, 0, 800, -800, 0, 0], faces: [["#b9bab8", "stone", 1, 2, 3, 1, 3, 4]] };
  const near = (models) => { const { trees } = buildScene({ center, reach: 1000, kind: "city", map: { buildings: [], parts: [], ground: [wood] }, models }), t = new Int16Array(trees.buffer.slice(trees.byteOffset, trees.byteOffset + trees.length)); let n = 0; for (let i = 0; i < t.length; i += 3) if (Math.abs(t[i]) < 70 && Math.abs(t[i + 1]) < 70) n++; return n; };
  assert.ok(near([]) > 5);
  assert.equal(near([terrace]), 0);
});

test("a partial road survey keeps the estimated bridge approaches", () => {
  const way = (id, y) => ({ id, tags: { highway: "motorway", bridge: "yes" }, nodes: [`west-${id}`, `east-${id}`], geometry: [{ lon: -400, lat: y }, { lon: 400, lat: y }] });
  const ways = [way(1, 0), way(2, 70)], to = (q) => [q.lon, q.lat];
  const before = levels(ways, { to });
  const after = levels(ways, { to, surveyed: (id, east) => id === 1 && Math.abs(east) < 70 ? 12 : undefined });
  for (const line of after.lines) for (const point of line.path) {
    const east = Math.abs(after.V[point].x);
    if (line.id === 1 && east < 70) assert.equal(after.h[point], 12);
    if (line.id === 2 || east > 250) assert.equal(after.h[point], before.h[point]);
  }
  assert.ok(after.h.some((height, index) => after.V[index].y === 0 && after.V[index].x > 250 && height > 0));
});

test("a court is paving, which counts only when asked for", async () => {
  const { coverOf } = await import("../src/builder/models.mjs");
  const court = { at: [0, 0], corners: [0, 0, 0, 200, 0, 0, 0, 0, 200], faces: [["#b4694a", 0, 0, 1, 2]] };
  assert.equal(coverOf(court, [0, 0])([5, 5]), false);
  assert.equal(coverOf(court, [0, 0], true)([5, 5]), true);
  assert.deepEqual(coverOf(court, [0, 0], true).box, [0, 0, 40, 40]);
});

test("a tower whose low wings alone are drawn as sections stays, and one drawn in full gives way to its sections", () => {
  const box = (x, w) => [[x, 0], [x + w, 0], [x + w, 20], [x, 20], [x, 0]].map(([a, b]) => p.from([a * 2, b * 2])), part = (id, x, w, levels) => ({ type: "way", id, tags: { "building:part": "yes", "building:levels": levels }, geometry: box(x, w) });
  const tops = (parts, levels = "13") => { const { scene } = buildScene({ center, reach: 1000, kind: "city", map: { buildings: [{ type: "way", id: 1, tags: { building: "hospital", "building:levels": levels }, geometry: box(0, 40) }], parts, ground: [] }, models: [] }); return [...scene.buildings.map((b) => b[1] / 2), ...scene.parts.map((q) => q[0] / 2)]; };
  // The wings cover 70% of the ground.
  const wings = part(8, 0, 28, "3");
  assert.ok(Math.max(...tops([wings])) > 40, String(tops([wings])));
  assert.equal(tops([wings, part(9, 28, 12, "13")]).length, 2);
  assert.ok(Math.max(...tops([wings], "4")) < 16);
});

test("a podium stays low when its tower is mapped as a building of its own", () => {
  const box = (x, w) => [[x, 0], [x + w, 0], [x + w, 20], [x, 20], [x, 0]].map(([a, b]) => p.from([a * 2, b * 2]));
  const tower = { type: "way", id: 2, tags: { building: "office", height: "216", "building:min_level": "13" }, geometry: box(28, 10) }, podium = { type: "way", id: 1, tags: { building: "commercial", height: "216" }, geometry: box(0, 40) };
  const { scene } = buildScene({ center, reach: 1000, kind: "city", map: { buildings: [podium, tower], parts: [{ type: "way", id: 8, tags: { "building:part": "yes", height: "50" }, geometry: box(0, 28) }], ground: [] }, models: [] });
  const tops = (id) => [...scene.buildings.filter((q) => q[0] === id).map((q) => q[1] / 2), ...scene.parts.filter((q) => q[9] === id).map((q) => q[0] / 2)];
  assert.deepEqual(tops("w1"), [50]);
  assert.deepEqual(tops("w2"), [216]);
});

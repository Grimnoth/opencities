import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { paintOf, furnitureFrom, furnitureText, KINDS, mayFill, ownBins } from "../src/builder/furniture.mjs";
import { checkFurniture } from "../src/check.mjs";
import { worldOf } from "../src/engine/explore/collide.ts";
import { AROUND, facing, furniturePlan, inWalkway, nearCrossing, placeItem } from "../src/engine/explore/furniture.ts";
import { furnitureShape } from "../src/engine/explore/furniture-shapes.ts";
import { postsOf } from "../src/engine/explore/posts.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { streetFurniture } from "../src/engine/explore/street-furniture.ts";
import { thingsOf } from "../src/engine/explore/things.ts";

const place = { kind: "city", center: [0, 0], reach: 1000 };
const node = (id, tags = {}) => ({ type: "node", id, lat: 0, lon: 0, tags: { amenity: "bench", ...tags } });
const read = (list) => furnitureFrom(list, place).file;
const many = (n, tags) => Array.from({ length: n }, (_, i) => node(i + 1, tags));

test("a local bearing fills gaps and modeled seats are skipped", () => {
  const list = [node(1), node(2, { direction: "N" }), node(3)];
  const rules = { builtIn: new Set(["n3"]), benchFacing: () => 180 };
  const { file } = furnitureFrom(list, place, rules);
  assert.deepEqual(file.spots.bench.map(row => row[3]), [180, 0]);
  assert.equal(read(list).spots.bench.length, 3);
});

test("local bearings preserve line geometry and accept only finite angles", () => {
  const values = [NaN, Infinity, -Infinity, "90", -90, 360, 0];
  const points = values.map((_, i) => node(i + 1));
  const line = { type: "way", id: 8, tags: { amenity: "bench" },
    geometry: [{ lat: 0, lon: 0 }, { lat: 0, lon: 0.001 }] };
  const { file } = furnitureFrom([...points, line], place, {
    benchFacing: id => id === "w8" ? 90 : values[Number(id.slice(1)) - 1],
  });
  assert.deepEqual(file.spots.bench.map(row => row[3]), [null, null, null, null, 270, 0, 0, 180]);
  assert.deepEqual(JSON.parse(furnitureText(file)), file);
});

test("keep outdoor public furniture at street level, including a covered seat", () => {
  const skip = [
    ...["yes", "area", "room"].map((indoor) => ({ indoor })),
    ...["indoor", "underground", "roof", "rooftop", "bridge"].map((location) => ({ location })),
    ...["private", "no", "customers", "residents", "permit"].map((access) => ({ access })),
    { tunnel: "yes" }, { layer: "-1" }, { level: "1;2" }, { level: "1", covered: "yes" },
    { disused: "yes" }, { abandoned: "yes" }, { removed: "yes" }, { demolished: "yes" }, { "disused:amenity": "bench" },
  ];
  const file = read([...skip.map((tags, i) => node(i + 10, tags)), node(2, { level: "1; 0", layer: "0", covered: "yes" }),
    { ...node(3), lat: 0.01 }, node(4, { tunnel: "no", indoor: "no" }), node(5, { amenity: "waste_basket" }),
    node(6, { amenity: undefined, man_made: "planter" }), node(7, { amenity: undefined, barrier: "planter" })]);
  assert.deepEqual(file.spots.bench.map(([id]) => id), ["n2", "n4"]);
  assert.deepEqual(file.spots.bin, [["n5", 0, 0]]);
  assert.deepEqual(file.spots.planter, [["n6", 0, 0], ["n7", 0, 0]]);
});

test("a square whose model has its own benches gets no second set", () => {
  const valdivia = { center: [-39.813994, -73.245798], reach: 3000 };
  const at = (id, lat, lon, tags) => ({ ...node(id, tags), lat, lon });
  const list = [at(1, -39.8141, -73.2458), at(2, -39.8155, -73.2458), at(3, -39.8142, -73.2459, { amenity: "waste_basket" })];
  const { file } = furnitureFrom(list, valdivia);
  assert.deepEqual(file.spots.bench.map(([id]) => id), ["n2"]);
  assert.deepEqual(file.spots.bin, []);
});

test("a pillar is visible even in Paris. Filling in and assuming an untyped hydrant stands up take different shares", () => {
  function hydrants(pillars, others) {
    const tags = (type) => ({ emergency: "fire_hydrant", "fire_hydrant:type": type });
    const list = many(pillars, tags("pillar"));
    for (let i = 0; i < others; i++) list.push(node(list.length + 1, tags(["underground", "wall", "pipe", "pond", "other"][i % 5])));
    for (let i = 0; i < 30; i++) list.push(node(list.length + 1, tags()));
    const file = read(list);
    assert.deepEqual(checkFurniture(file, place), []);
    return [file.spots.hydrant.length, file.fill];
  }
  assert.deepEqual(hydrants(60, 5226), [60, []]);
  assert.deepEqual(hydrants(20, 20), [20, []]);
  assert.deepEqual(hydrants(20, 19), [20, ["hydrant"]]);
  assert.deepEqual(hydrants(18, 2), [48, ["hydrant"]]);
  assert.deepEqual(hydrants(19, 0), [19, []]);
  assert.deepEqual(hydrants(0, 0), [0, []]);
});

test("a seat faces across the middle segment of a way unless the map gives its direction", () => {
  const geometry = [{ lat: 0, lon: 0 }, { lat: 0.001, lon: 0 }, { lat: 0.001, lon: 0.005 }];
  const way = { type: "way", id: 2, geometry, tags: { amenity: "bench", backrest: "yes" } };
  const list = [way, { ...way, id: 3, geometry: [...geometry, geometry[0]] },
    { type: "relation", id: 1, tags: { barrier: "planter" }, members: [{ geometry }, { type: "node", lat: -0.001, lon: 0.001 }] },
    { type: "relation", id: 2, tags: { man_made: "planter" }, bounds: { minlat: 0, maxlat: 0.002, minlon: 0, maxlon: 0.008 } },
    node(12, { direction: "NW", backrest: "no" }), node(4, { direction: "359", backrest: "sometimes" }),
    node(1, { direction: "360" }), node(2, { direction: "90 east" }), { ...way, id: 5, tags: { ...way.tags, direction: "N" } }];
  const text = furnitureText(read(list)), file = JSON.parse(text);
  assert.equal(text, furnitureText(read(list.reverse())));
  assert.match(text, /^\["w2",0\.001000,0\.002000,180,1\],$/m);
  assert.deepEqual(file.spots.bench, [["n1", 0, 0, null, null], ["n2", 0, 0, null, null], ["n4", 0, 0, 359, null],
    ["n12", 0, 0, 315, 0], ["w2", 0.001, 0.002, 180, 1], ["w3", 0.0005, 0.0025, null, 1], ["w5", 0.001, 0.002, 0, 1]]);
  assert.deepEqual(file.spots.planter, [["r1", 0, 0.0025], ["r2", 0.001, 0.004]]);
  assert.deepEqual(checkFurniture(file, place), []);
});

test("only kept spots count toward twenty, and the file must keep its ids, counts and valid rows", () => {
  const file = read(many(20));
  assert.deepEqual(file.fill, ["bench"]);
  assert.deepEqual(read([...many(19), node(20, { indoor: "yes" })]).fill, []);
  for (const bad of [{ source: "guess" }, { read: "today" }, { license: "" }, { typed: 4, pillars: 5 }, { fill: ["chair"] },
    { paint: "plaid" }, { fill: ["bin"] }, { fill: ["bench", "bench"] }, { spots: { ...file.spots, chair: [] } },
    { spots: { ...file.spots, bin: [["n1", 0, 0]] } }]) assert.ok(checkFurniture({ ...file, ...bad }, place).length);
  for (const row of [["b1", 0, 0, null, null], ["n0", 0, 0, null, 1], ["w1", 0, 3, null, 0], ["r3", 0, 0, 360, 1], ["n7", 0, 0, -1, 1], ["n2", 0, 0, 90, "yes"]])
    assert.ok(checkFurniture({ ...file, fill: [], spots: { ...file.spots, bench: [row] } }, place).length);
  const pillars = read(many(20, { emergency: "fire_hydrant", "fire_hydrant:type": "pillar" }));
  assert.ok(checkFurniture({ ...pillars, typed: 40 }, place).length);
});

test("a kind is only filled in where the map has enough of it for its size", () => {
  // A reach of 6 km is 144 square kilometers.
  assert.ok(!mayFill("bin", 295, 6000, 0, 0) && !mayFill("bin", 719, 6000, 0, 0) && mayFill("bin", 720, 6000, 0, 0));
  assert.ok(!mayFill("planter", 57, 6000, 0, 0) && mayFill("planter", 58, 6000, 0, 0));
  assert.ok(mayFill("hydrant", 720, 6000, 20, 11) && !mayFill("hydrant", 719, 6000, 20, 11));
  assert.ok(!mayFill("planter", 19, 1000, 0, 0));
  const list = many(30), wide = { ...place, reach: 1300 }, file = furnitureFrom(list, wide).file;
  assert.deepEqual(file.fill, []);
  assert.deepEqual(checkFurniture(file, wide), []);
  assert.ok(checkFurniture({ ...file, fill: ["bench"] }, wide).length);
});

const flat = () => 0, none = roadsOf([]), spot = (p) => p;
const land = { reach: 1000, green: [], water: [], islands: [], land: [] };
const crossing = (x, w = 10) => [[w, x * 2 - 60, 0, x * 2, 0, x * 2 + 60, 0], [w, x * 2, -60, x * 2, 0, x * 2, 60]];
const file = (spots, fill = []) => ({ fill, spots: { hydrant: [], bench: [], bin: [], planter: [], ...spots } });
function finish(steps) {
  for (;;) { const s = steps.next(); if (s.done) return s.value; }
}
function planFor(roads, data = file({}, KINDS), map = land, shops = [], country = false) {
  const plan = furniturePlan(data, roads, spot, map, shops, country);
  finish(plan.index());
  return plan;
}
function placed(plan, roads, start = 0, world = worldOf([], flat, []), paths) {
  finish(plan.prepare(start, 0, 110)); finish(plan.prepare(0, 0, 110));
  const things = thingsOf(world.ground, roads), out = [];
  for (const item of plan.near(0, 0, 110)) if (item.corner && plan.wanted(item)) {
    const p = finish(placeItem(item, world, roads, things, plan, paths));
    if (p) out.push([item.kind, p.x, p.z]);
  }
  return out.sort();
}

test("estimates agree from both ends of the street and across a different order of roads and kinds", () => {
  const lines = [-84, -56, -28, 0, 28, 56, 84].flatMap((x) => crossing(x));
  const a = roadsOf(lines), b = roadsOf(lines.reverse()), first = placed(planFor(a), a, -240);
  const apart = { hydrant: 40, bin: 16, bench: 9, planter: 8 };
  assert.ok(first.length >= 12);
  assert.deepEqual(placed(planFor(b, file({}, [...KINDS].reverse())), b, 240), first);
  for (const [kind, x, z] of first) {
    assert.ok(a.edge(x, z) >= 0.5);
    for (const [other, u, v] of first) if (kind === other && (x !== u || z !== v)) assert.ok(Math.hypot(x - u, z - v) >= apart[kind]);
  }
});

test("the same kind within 40 m, a walking lane, a park, water, ramps and a narrow sidewalk rule out filling in", () => {
  const roads = roadsOf(crossing(0)), bins = file({}, ["bin"]), plan = planFor(roads, bins);
  const all = placed(plan, roads), [[, x, z]] = all;
  assert.ok(all.length > 1 && all.every(([kind]) => kind === "bin"));
  /** Whether the first one still stands on its stretch of curb. */
  const here = (list) => list.some(([, u, v]) => Math.abs(u - x) <= 3 && Math.abs(v - z) <= 3);
  const mapped = (d) => placed(planFor(roads, file({ bin: [["n2", x + d, z]] }, ["bin"])), roads);
  assert.ok(!here(mapped(39.9)) && here(mapped(40.1)));
  for (const d of [0, 12, 39.9, 40.1]) for (const [, u, v] of mapped(d)) assert.ok(Math.hypot(u - x - d, v - z) >= 40);
  const square = [[-80, -80, 80, -80, 80, 80, -80, 80]];
  for (const patch of [{ green: square }, { water: square }, { land: [[300, 300, 400, 300, 400, 400]] }])
    assert.deepEqual(placed(planFor(roads, bins, { ...land, ...patch }), roads), []);
  assert.deepEqual(placed(planFor(roads, bins, land, [], true), roads), []);
  for (const w of [7, 16]) {
    const net = roadsOf(crossing(0, w));
    assert.deepEqual(placed(planFor(net), net), []);
  }
  assert.ok(!here(placed(plan, roads, 0, undefined, { net: roadsOf([[2, -100, -2 * z, 100, -2 * z]]), walks: 1 })));
  const wall = (gap) => {
    const y = -z + gap + 0.28, ring = [[x - 15, y], [x + 15, y], [x + 15, y + 5], [x - 15, y + 5]].map(([x, y]) => new THREE.Vector2(x, y));
    const box = new THREE.Box3().setFromPoints(ring.map((p) => new THREE.Vector3(p.x, 0, -p.y)));
    return worldOf([{ ring, box, low: 0, high: 10 }], flat, []);
  };
  assert.ok(!here(placed(plan, roads, 0, wall(1.49))) && here(placed(plan, roads, 0, wall(1.51))));
  assert.ok(!here(placed(plan, roads, 0, worldOf([], flat, [[6, -80, -z * 2, 8, 80, -z * 2, 8]]))));
  const doors = placed(planFor(roads, bins, land, [{ at: [x, z] }]), roads);
  for (const [, u, v] of doors) assert.ok(Math.hypot(u - x, v - z) >= 1.5);
});

test("leave the stripes and stop line clear beyond the edge of the wider street", () => {
  const c = { x: 0, z: 0, half: 6.5, arms: [{ dx: 1, dz: 0, width: 6 }] };
  assert.ok(nearCrossing(c, 9, 3.6));
  assert.ok(nearCrossing(c, 12, 3.6));
  assert.ok(!nearCrossing(c, 12.5, 3.6));
});

test("a mapped bin stays in a park, slides out of a road or away from a trunk, and never moves over 3 m", () => {
  const roads = roadsOf([[6, -100, 0, 100, 0]]), things = thingsOf(flat, roads), world = worldOf([], flat, []);
  const park = { ...land, green: [[-200, -200, 200, -200, 200, 200, -200, 200]] };
  const plan = planFor(roads, file({ bin: [["n1", 0, 70], ["n2", 10, 2], ["n3", 20, 0]] }, ["bin"]), park);
  const at = (x, z) => finish(placeItem(plan.near(x, z, 1).next().value, world, roads, things, plan));
  assert.equal(at(0, 70).z, 70);
  const curb = at(10, 2);
  assert.ok(roads.edge(curb.x, curb.z) >= 0.28 && Math.hypot(curb.x - 10, curb.z - 2) <= 3);
  assert.equal(at(20, 0), null);
  things.plant(new Int16Array([0, -140, 100]));
  const p = at(0, 70), moved = Math.hypot(p.x, p.z - 70);
  assert.ok(moved >= 1.2 && moved <= 3);
});

test("a mapped bench faces the closest path or street, tilts with a gentle hill and stays out of a steep one", () => {
  const roads = roadsOf([[6, -300, 200, 300, 200]]), path = roadsOf([[2, 20, -80, 20, 80]]);
  assert.equal(finish(facing(0, 0, roads)), 0);
  assert.equal(finish(facing(0, 0, roads, path)), -Math.PI / 2);
  const data = file({ bench: [["w1", 0, 0, null, null], ["w2", 10, 0, 90, 0]] }), plan = planFor(roads, data);
  const [bench, seat] = plan.near(0, 0, 20), things = thingsOf(flat, roads);
  const on = (slope) => finish(placeItem(bench, worldOf([], (x) => slope * x, []), roads, things, plan));
  const p = on(0.1);
  assert.deepEqual([p.x, p.z], [0, 0]);
  assert.ok(Math.abs(Math.tan(p.tilt) - 0.1) < 1e-6);
  assert.equal(on(0.16), null);
  assert.equal(p.posts.length, 3);
  const s = finish(placeItem(seat, worldOf([], flat, []), roads, things, plan));
  assert.equal(s.turn, -Math.PI / 2);
  assert.ok(s.posts.every((p) => p.tall < 0.5));
  things.furnish([{ ...s, kind: "bench" }]);
  assert.ok(things.push({ x: 10, y: 0, z: 0.84 }, 0.1, 1.8));
  assert.ok(!things.push({ x: 10, y: 0.5, z: 0 }, 0.35, 1.8));
  assert.ok(things.clear(10, 0, 0, true));
});

test("late New York street plates clear a hydrant and the end of a bench without moving the camera", () => {
  const things = thingsOf(flat, none), scene = new THREE.Scene(), walls = [], world = worldOf(walls, flat, []);
  const posts = postsOf(scene, none, world, {}, [], () => {}, false, things.stand);
  const data = file({ hydrant: [["n1", 0, 0]], bench: [["n2", 10, 0, 0, 1]] });
  const drawn = streetFurniture(scene, world, none, things, data, spot, {}, false, { land, id: "us/new-york" }, false, []);
  const follow = () => { posts.follow(0, 0, 0); for (let i = 0; i < 40; i++) drawn.follow(0, 0, walls); };
  follow();
  assert.deepEqual(things.furniture.map((p) => p.x), [0, 10]);
  posts.named(() => [{ x: 0, z: 0 }, { x: 11.5, z: 0 }]);
  follow();
  assert.deepEqual(things.furniture.map((p) => p.kind), ["hydrant", "bench"]);
  for (const item of things.furniture) for (const p of item.posts) {
    for (const x of [0, 11.5]) assert.ok(Math.hypot(p.x - x, p.z) >= 1.2);
  }
  posts.named(() => []); follow();
  assert.deepEqual(things.furniture.map((p) => p.x), [0, 10]);
  drawn.dispose(); posts.dispose();
});

test("a post that comes late moves only its neighbor, then gives the spot back. Lamps, walls and leaving work too", () => {
  const things = thingsOf(flat, none), scene = new THREE.Scene(), walls = [], world = worldOf(walls, flat, []);
  const data = file({ bin: [["n1", 0, 0], ["n2", 40, 0]] });
  const drawn = streetFurniture(scene, world, none, things, data, spot, {}, false, { land, id: "us/boston" }, false, []);
  const follow = (x = 0, contact = walls) => { for (let i = 0; i < 40; i++) drawn.follow(x, 0, contact); };
  follow();
  const near = scene.children.find((m) => m.geometry.attributes.position.count > 500), far = scene.children.find((m) => m !== near);
  const version = far.instanceMatrix.version, at = () => Math.hypot(near.instanceMatrix.array[12], near.instanceMatrix.array[14]);
  assert.equal(near.count, 1); assert.equal(far.count, 1);
  const sign = { x: 0, z: 0, r: 0.04, tall: 3 };
  things.stand([sign]); follow();
  assert.ok(!things.clear(0, 0, 0, true));
  assert.ok(at() >= 1.2 && at() <= 3);
  assert.equal(far.instanceMatrix.version, version);
  things.stand([]); follow(); assert.equal(at(), 0);
  things.stand([sign]); follow(); assert.ok(at() >= 1.2);
  const stamp = near.instanceMatrix.version;
  things.stand([{ ...sign }, { ...sign, x: 70 }]); follow();
  assert.equal(near.instanceMatrix.version, stamp);
  things.stand([]); follow(); assert.equal(at(), 0);
  const ring = [[-5, -5], [5, -5], [5, 5], [-5, 5]].map(([x, y]) => new THREE.Vector2(x, y));
  const next = [{ ring, box: new THREE.Box3(new THREE.Vector3(-5, 0, -5), new THREE.Vector3(5, 8, 5)), low: 0, high: 8 }];
  world.setSolids(next, (s) => s.high); follow(0, next); assert.equal(near.count, 0);
  world.setSolids([], (s) => s.high); follow(); assert.equal(near.count, 1);
  follow(-27); assert.equal(near.count, 1);
  follow(-30); assert.equal(near.count, 0); assert.equal(far.count, 2);
  follow(-150); assert.equal(far.count, 0);
  follow(); assert.ok(things.push({ x: 0, y: 0, z: 0 }, 0.35, 1.8));
  drawn.dispose();
  assert.equal(scene.children.length, 0);
  assert.ok(!things.push({ x: 0, y: 0, z: 0 }, 0.35, 1.8));
});

test("a phone keeps the closest instances and leaves unchanged buffers alone", () => {
  const hydrant = Array.from({ length: 60 }, (_, i) => [`n${i + 1}`, i, 0]), data = file({ hydrant, planter: [["w1", 85, 0]] });
  const scene = new THREE.Scene(), walls = [], things = thingsOf(flat, none);
  const drawn = streetFurniture(scene, worldOf(walls, flat, []), none, things, data, spot, {}, true, { land, id: "us/boston" }, false, []);
  for (let i = 0; i < 60; i++) drawn.follow(0, 0, walls);
  const visible = scene.children.filter((m) => m.count);
  assert.equal(visible.length, 2);
  assert.ok(visible.reduce((n, m) => n + m.count, 0) < hydrant.length);
  assert.ok(things.push({ x: 1, y: 0, z: 0 }, 0.3, 1.8));
  // All of them stop people, also the ones too far away to draw.
  assert.ok(things.push({ x: 59, y: 0, z: 0 }, 0.3, 1.8));
  assert.equal(things.furniture.length, 61);
  const versions = () => visible.map((m) => [m.instanceMatrix.version, m.instanceColor.version]);
  const first = versions();
  drawn.follow(0, 0, walls);
  assert.deepEqual(versions(), first);
  drawn.dispose();
});

test("the back is behind the seat and the hydrant outlet faces -z, at both levels of detail", () => {
  for (const kind of [...KINDS, "seat"]) for (const plain of [false, true]) {
    const g = finish(furnitureShape(kind, plain)), p = g.attributes.position;
    // A Wallace fountain is a 2.71 m sculpture, instanced only where mapped; it gets a larger budget.
    assert.ok(p.count / 3 <= (kind === "wallace" ? (plain ? 650 : 1200) : plain ? 180 : 800), kind);
    g.computeBoundingBox();
    if (kind === "bench") {
      const back = Array.from({ length: p.count }, (_, i) => i).filter((i) => p.getY(i) > 0.74);
      assert.ok(back.length && back.every((i) => p.getZ(i) > 0.15));
    }
    if (kind === "seat") assert.ok(g.boundingBox.max.y < 0.5);
    if (kind === "hydrant") assert.ok(g.boundingBox.min.z < -0.19 && g.boundingBox.max.z < 0.16);
    if (kind === "planter") assert.ok(g.boundingBox.max.y > 0.9);
    if (kind === "wallace") assert.ok(Math.abs(g.boundingBox.max.y - 2.71) < 0.02);
    g.dispose();
  }
});

test("Wallace fountains stand only where the map tags them, never estimated", () => {
  const wallace = (id, tags = {}) => ({ type: "node", id, lat: 0, lon: 0,
    tags: { amenity: "drinking_water", fountain: "wallace", ...tags } });
  const file = read([wallace(1), wallace(2, { note: "Petit modèle" }),
    wallace(3, { name: "Petite Fontaine Wallace" }), node(4, { amenity: "drinking_water", fountain: undefined })]);
  assert.deepEqual(file.spots.wallace.map(row => row[0]), ["n1"]);
  assert.ok(!file.fill.includes("wallace"));
  assert.equal(mayFill("wallace", 500, 1000, 0, 0), false);
});

test("hydrants take the color most of them have on the map", () => {
  const some = (n, colour) => Array.from({ length: n }, () => ({ colour }));
  assert.equal(paintOf([...some(15, "White"), ...some(6, "white;red"), ...some(9, "yellow"), ...some(50)]), "white");
  assert.equal(paintOf(some(19, "white")), null);
  assert.equal(paintOf([...some(12, "white"), ...some(12, "yellow")]), null);
  assert.equal(paintOf([...some(3, "white"), ...some(40, "#ff0000")]), null);
  assert.equal(paintOf([]), null);
});

test("of two things on the same spot the first stays and the other makes room, but benches stay back to back", () => {
  const roads = roadsOf(crossing(0)), world = worldOf([], flat, []), things = thingsOf(world.ground, roads);
  const pair = (z, kind = "bench") => {
    const plan = planFor(roads, file({ bench: [["n1", 30, 30, 0, 1], ...(kind === "bench" ? [["n2", 30, z, 180, 1]] : [])], ...(kind === "bin" && { bin: [["n3", 30, z]] }) }));
    return [...plan.near(30, 30, 3)].sort((a, b) => a.order - b.order).map((item) => finish(placeItem(item, world, roads, things, plan)));
  };
  const back = pair(30.7);
  assert.deepEqual(back.map((p) => p.z), [30, 30.7]);
  for (const kind of ["bench", "bin"]) {
    // Bins come before benches in the file.
    const [first, other] = pair(30.3, kind), z = kind === "bin" ? 30.3 : 30;
    assert.deepEqual([first.x, first.z], [30, z]);
    assert.ok(Math.hypot(other.x - 30, other.z - z) >= 1.8 && Math.hypot(other.x - 30, other.z - 60.3 + z) <= 3.01);
  }
});

test("a mapped thing moves up to 1.5 m out of people's way, or keeps its spot", () => {
  const main = roadsOf([[10, -200, 0, 200, 0]]), side = roadsOf([[6, -200, 0, 200, 0]]), world = worldOf([], flat, []);
  const put = (z, roads, paths) => { const plan = planFor(roads, file({ bin: [["n1", 0, z]] })); return finish(placeItem(plan.near(0, z, 1).next().value, world, roads, thingsOf(flat, roads), plan, paths)); };
  for (const [z, roads] of [[7, main], [4.3, side]]) {
    const p = put(z, roads);
    assert.ok(Math.hypot(p.x, p.z - z) > 0 && Math.hypot(p.x, p.z - z) <= 1.51);
    assert.ok(inWalkway(0, z, 0.28, roads) && !inWalkway(p.x, p.z, 0.28, roads));
    assert.deepEqual(put(z, roads), p);
  }
  assert.equal(put(8.5, main).z, 8.5);
  assert.equal(put(5.6, main).z, 5.6);
  const way = { net: roadsOf([[3, -200, -80, 200, -80], [3, -200, -160, 200, -160]]), walks: 1 };
  assert.ok(inWalkway(0, 40, 0.28, main, way) && !inWalkway(0, 41.8, 0.28, main, way) && !inWalkway(0, 80, 0.28, main, way));
});

test("estimates stay in the strip by the curb, out of people's way", () => {
  for (const w of [6, 8, 10, 14]) {
    const roads = roadsOf([-112, -56, 0, 56, 112].flatMap((x) => crossing(x, w))), plan = planFor(roads), list = [];
    finish(plan.prepare(0, 0, 150));
    const world = worldOf([], flat, []), things = thingsOf(flat, roads);
    for (const item of plan.near(0, 0, 150)) if (plan.wanted(item)) { const p = finish(placeItem(item, world, roads, things, plan)); if (p) list.push(...p.posts); }
    assert.ok(list.length);
    for (const p of list) assert.ok(roads.edge(p.x, p.z) + p.r <= (w >= 9 ? 2 : 1.2) + 1e-6 && !inWalkway(p.x, p.z, p.r, roads));
  }
});

test("reading the surroundings first, then the rest, plans the same as reading it all at once", () => {
  const roads = roadsOf([-900, -400, 0, 60, 400, 900].flatMap((x) => crossing(x, 10))), bin = Array.from({ length: 41 }, (_, i) => [`n${i + 1}`, i * 50 - 1000, 6]);
  const square = (x, r) => [x - r, -r, x + r, -r, x + r, r, x - r, r], map = { ...land, green: [square(0, 20), square(1800, 60), square(700, 1400)] };
  const data = file({ bin }, ["bench"]), shops = [{ at: [2, 7] }, { at: [905, 7] }], whole = furniturePlan(data, roads, spot, map, shops, false), parts = furniturePlan(data, roads, spot, map, shops, false);
  const all = (plan, x, r) => { finish(plan.prepare(x, 0, r)); return [...plan.near(x, 0, r)].filter((i) => plan.wanted(i)).map((i) => [i.kind, i.x, i.z, i.order, i.corner && plan.allowed(i.x, i.z)]).sort((a, b) => a[1] - b[1] || a[2] - b[2] || (a[0] < b[0] ? -1 : 1)); };
  finish(whole.index()); finish(parts.index({ x: 0, z: 0 }));
  assert.ok([...parts.near(0, 0, 1000)].every((i) => Math.abs(i.x) <= AROUND));
  assert.ok(all(whole, 0, 156).length > 10);
  assert.deepEqual(all(parts, 0, 156), all(whole, 0, 156));
  finish(parts.index());
  for (const x of [0, 900, -900]) assert.deepEqual(all(parts, x, 156), all(whole, x, 156));
});

test("the nearest things stand before the far ones, and someone who races off waits for the rest of the map", () => {
  const bin = Array.from({ length: 101 }, (_, i) => [`n${i + 1}`, i * 10 - 500, 0]), things = thingsOf(flat, none);
  let clock = 0;
  const real = performance.now;
  // Each look at the clock takes 0.5 ms, so a frame does only a few steps.
  performance.now = () => (clock += 0.5);
  try {
    const drawn = streetFurniture(new THREE.Scene(), worldOf([], flat, []), none, things, file({ bin }), spot, {}, true, { land, id: "us/boston" }, false, []);
    const xs = () => things.furniture.map((p) => p.x), walls = [];
    for (let i = 0; i < 500 && !things.furniture.length; i++) drawn.follow(0, 0, walls);
    assert.ok(xs().length && xs().every((x) => Math.abs(x) <= 40));
    for (let i = 0; i < 2000; i++) drawn.follow(0, 0, walls);
    assert.equal(xs().length, 31);
    for (let i = 0; i < 2000; i++) drawn.follow(450, 0, walls);
    assert.deepEqual([Math.min(...xs()), Math.max(...xs())], [300, 500]);
    drawn.dispose();
  } finally { performance.now = real; }
});

test("furniture hears about postboxes and street signs, and keeps clear of them", () => {
  const things = thingsOf(() => 0, roadsOf([])), at = (x) => ({ x, z: 0, r: 0.1, tall: 2 });
  things.stand([at(0)]); things.box([at(10)]);
  const seen = things.revision, before = things.changes;
  things.stand([at(20)], true);
  assert.equal(things.revision, seen, "signs don't have to look again because of themselves");
  assert.ok(things.changes > before);
  assert.deepEqual(things.standing.map((p) => p.x), [0, 10, 20]);
  for (const x of [0, 10, 20]) assert.ok(!things.clear(x, 0.5, 0, true));
  assert.ok(things.clear(20, 0.5) && things.clear(30, 0, 0, true));
});

test("a city's own list of bins takes the place of the map's, and nothing is added to it", () => {
  const source = { name: "The city", license: "CC0", url: "https://example.org/bins" }, map = read(many(30, { amenity: "waste_basket" }));
  assert.deepEqual(map.fill, ["bin"]);
  const file = ownBins(map, { source, rows: [[7, 1, 1], [7, 0.001, 0], [3, 0, 0.001], [3, 0, 0.002], [9, 1, 1], ["x", 0, 0]] }, place);
  assert.deepEqual([file.fill, file.spots.bin], [[], [["c3", 0, 0.001], ["c7", 0.001, 0]]]);
  assert.deepEqual(checkFurniture(JSON.parse(furnitureText(file)), place), []);
  assert.equal(checkFurniture({ ...file, bins: undefined }, place).length, 2);
  assert.equal(checkFurniture({ ...file, bins: { ...source, url: "" } }, place).length, 1);
});

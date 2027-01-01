import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { streetPaths } from "../src/builder/copenhagen-streets.mjs";
import { knownBridges } from "../src/builder/bridges.mjs";
import { project } from "../src/builder/geo.mjs";
import { betweenWalls, isPaved, leavesStreets, outsideOf, overBridge, pavedPaths, pavingOf, withHoles } from "../src/builder/paved.mjs";
import { CITIES, pavedWalkIn, pavesWalks, surfacedIn } from "../src/builder/records.mjs";
import { roadsOf as roadsAgain } from "../src/builder/refresh.mjs";
import { buildScene } from "../src/builder/scene.mjs";
import { readStreets } from "../src/builder/streets.mjs";
import { solidsOf } from "../src/engine/pick.ts";
import { worldOf } from "../src/engine/explore/collide.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { hang, shopStreets } from "../src/engine/explore/shops.ts";

const CHICAGO = [41.8789, -87.6359];
/** No city on `main` asks for paving yet. This one does, on the open sea, so the builder runs as it will for a real one. */
const SEA = [0, 0], sea = project(SEA), asks = { box: [-0.05, -0.05, 0.05, 0.05], paved: true };
const paving = async (run) => { CITIES.push(asks); try { return await run(); } finally { CITIES.splice(CITIES.indexOf(asks), 1); } };
/** A spot on that sea, in meters east and north of its center. The map itself counts in half meters. */
const spot = ([x, y]) => sea.from([x * 2, y * 2]);
const SETT = { highway: "pedestrian", surface: "sett" };
const way = (id, tags, geometry = [[0, 0], [40, 0]]) => ({ type: "way", id, tags, geometry: geometry.map(([lon, lat]) => ({ lat, lon })) });
// The test's map is already in half meters.
const paths = (found) => pavedPaths(found, (ways) => streetPaths(ways, { to: ({ lat, lon }) => [lon, lat] }, 1000));
const box = (x, y, size) => [x, y, x + size, y, x + size, y + size, x, y + size];
/** The area that the viewer fills, which cuts an outline into triangles the same way. */
function filled(flat) {
  const ring = []; for (let i = 0; i < flat.length; i += 2) ring.push(new THREE.Vector2(flat[i], flat[i + 1]));
  return THREE.ShapeUtils.triangulateShape(ring, []).reduce((sum, [a, b, c]) => sum + Math.abs((ring[b].x - ring[a].x) * (ring[c].y - ring[a].y) - (ring[c].x - ring[a].x) * (ring[b].y - ring[a].y)) / 2, 0);
}

test("only a walking street that the map says is paved with stones counts as paved, with small setts or with slabs", () => {
  assert.equal(pavingOf({ highway: "pedestrian", surface: "sett" }), "setts");
  assert.equal(pavingOf({ highway: "pedestrian", surface: "cobblestone" }), "setts");
  assert.equal(pavingOf({ highway: "pedestrian", surface: "paving_stones:30" }), "slabs");
  assert.equal(pavingOf({ highway: "pedestrian", surface: "bricks" }), "slabs");
  assert.equal(isPaved({ highway: "pedestrian", surface: "asphalt" }), false);
  assert.equal(isPaved({ highway: "pedestrian", surface: "paved" }), false);
  assert.equal(isPaved({ highway: "pedestrian" }), false);
  assert.equal(isPaved({ highway: "living_street", surface: "sett" }), false);
});

test("a paved walking street leaves the streets for cars, and what isn't on the ground, a square and asphalt stay", () => {
  const streets = [way(1, SETT), way(2, { ...SETT, bridge: "yes" }), way(3, { highway: "pedestrian", surface: "asphalt" }), way(4, { highway: "residential", surface: "sett" }), way(5, { ...SETT, area: "yes" }),
    way(6, { ...SETT, layer: "1" }), way(7, { ...SETT, layer: "-1" }), way(8, { ...SETT, tunnel: "yes" }), way(9, { ...SETT, indoor: "yes" }), way(10, { ...SETT, access: "private" }), way(11, { ...SETT, access: "no" }),
    way(12, { ...SETT, tunnel: "building_passage" }), way(13, { ...SETT, bridge: "no", layer: "0" }),
    // The map has more words for indoors than `yes`, and only `no` says that it is outdoors.
    way(14, { ...SETT, indoor: "area" }), way(15, { ...SETT, indoor: "corridor" }), way(16, { ...SETT, indoor: "room" }), way(17, { ...SETT, indoor: "no" })];
  assert.deepEqual(streets.filter((w) => leavesStreets(w.tags)).map((w) => w.id), [1, 12, 13, 17]);
  // A city that doesn't ask for it keeps every street.
  assert.equal(pavesWalks(CHICAGO), false);
  assert.deepEqual(streets.filter(pavedWalkIn(CHICAGO)), []);
});

test("a city's file can name the paving of walking streets where the map gives none", () => {
  const city = { ...asks, surfaces: { 1: "sett", 2: "sett", 3: "sett", 4: "sett" } }, streets = [way(1, { highway: "pedestrian" }), way(2, { highway: "pedestrian", surface: "paved" }), way(3, { highway: "pedestrian", surface: "asphalt" }), way(4, { highway: "residential" }), way(5, { highway: "pedestrian" })];
  CITIES.push(city);
  try {
    assert.deepEqual(streets.map((w) => surfacedIn(SEA)(w).tags.surface), ["sett", "sett", "asphalt", "sett", undefined]);
    assert.deepEqual(streets.filter(pavedWalkIn(SEA, [], sea)).map((w) => w.id), [1, 2]);
  } finally { CITIES.splice(CITIES.indexOf(city), 1); }
  // Relations have ids of their own, and a city without the list changes nothing.
  assert.equal(surfacedIn(CHICAGO)(streets[0]), streets[0]);
});

test("houses on the two sides of a paved walking street stay apart, though it is no street for cars", async () => {
  // Two houses of 10 m with 4 m between them, and room on the map for one building only.
  const house = (x) => ({ m: 6, ring: [[x, -5], [x + 10, -5], [x + 10, 5], [x, 5]].map(spot).map(({ lat, lon }) => [lon, lat]) });
  const street = (tags) => ({ type: "way", id: 9, tags, geometry: [[0, -100], [0, 100]].map(spot) });
  const built = (ground) => { const { scene } = buildScene({ center: SEA, reach: 1000, kind: "city", map: { buildings: [], parts: [], ground }, more: [house(-12), house(2)], most: 1 }); return [scene.buildings.length, scene.roads.length]; };
  // Without a street between them they are joined into one building over it.
  assert.deepEqual(built([]), [1, 0]);
  assert.deepEqual(built([street(SETT)]), [2, 1]);
  await paving(() => {
    assert.equal(pavesWalks(SEA), true);
    assert.deepEqual(built([street(SETT)]), [2, 0]);
    // Asphalt and a bridge stay streets for cars. A bridge is a road and its deck.
    assert.deepEqual(built([street({ highway: "pedestrian", surface: "asphalt" })]), [2, 1]);
    assert.ok(built([street({ ...SETT, bridge: "yes" })])[1] > 0);
  });
});

test("ways that were read before keep their paved walking streets, marked for the roads, and the list that was given stays as it was", async () => {
  const ways = [{ type: "way", id: 1, tags: SETT, geometry: [[0, -100], [0, 100]].map(spot) }, { type: "way", id: 2, tags: { highway: "residential" }, geometry: [[50, -100], [50, 100]].map(spot) }, { type: "node", id: 3, lat: 0, lon: 0 }];
  // Any other city gets its own list back.
  assert.equal((await readStreets("no-folder", { center: CHICAGO, reach: 1000 }, undefined, ways)).found, ways);
  await paving(async () => {
    const { found } = await readStreets("no-folder", { center: SEA, reach: 1000 }, undefined, ways);
    assert.deepEqual(found.map((w) => [w.id, w.tags?.walked]), [[1, true], [2, undefined], [3, undefined]]);
    assert.deepEqual(found.slice(1), ways.slice(1));
    assert.deepEqual(ways[0].tags, SETT);
  });
});

test("a bridge over a paved walking street stays as high as over any street, and only the street's strip on the ground leaves the roads", async () => {
  // A bridge of 100 m from west to east on a level of its own, and a walking street that runs north under its middle.
  const bridge = { type: "way", id: 1, tags: { highway: "residential", bridge: "yes", layer: "1" }, geometry: [[-50, 0], [50, 0]].map(spot) };
  const street = (tags) => ({ type: "way", id: 2, tags, geometry: [[0, -100], [0, 100]].map(spot) });
  /** How many roads lie on the ground, and how high the highest raised road is, in meters. */
  const told = ({ roads, decks = [] }) => [roads.length, Math.max(0, ...decks.flatMap(([, ...f]) => f.filter((_, i) => i % 3 === 2))) / 2];
  const built = (ground) => buildScene({ center: SEA, reach: 1000, kind: "city", map: { buildings: [], parts: [], ground } }).scene;
  // Over nothing it lies on the ground, and over a street it clears it by 6.6 m.
  assert.deepEqual(told(built([bridge])), [1, 0]);
  const plain = built([bridge, street(SETT)]);
  assert.deepEqual(told(plain), [1, 6.6]);
  // Only the builder's own mark takes a street off the ground. A tag called `walked` on the map itself changes nothing, in any city.
  for (const walked of ["yes", "no", "true"]) assert.deepEqual(told(built([bridge, street({ ...SETT, walked })])), [1, 6.6], walked);
  // A wide bridge of 200 m stands on two rows of posts, and here the street runs under it at a shallow angle.
  const wide = { ...bridge, tags: { ...bridge.tags, highway: "primary" }, geometry: [[-100, 0], [100, 0]].map(spot) }, slanted = { ...street(SETT), geometry: [[-120, -12], [120, 12]].map(spot) }, posts = built([wide, slanted]).posts;
  assert.ok(posts.length > 0);
  await paving(async () => {
    const scene = built([bridge, street(SETT)]);
    assert.deepEqual(told(scene), [0, 6.6]);
    assert.deepEqual(scene.decks, plain.decks);
    assert.deepEqual(scene.posts, plain.posts);
    // No post stands on the paving, just as none stood on the street.
    assert.deepEqual(built([wide, slanted]).posts, posts);
    // `npm run roads` reads the streets again and gets the same roads.
    const { found, known } = await readStreets("no-folder", { center: SEA, reach: 1000 }, undefined, [bridge, street(SETT)]), again = roadsAgain(found, scene, sea, { known });
    assert.deepEqual([again.roads, again.decks, again.posts], [scene.roads, scene.decks, scene.posts]);
    assert.equal(again.counts.crossings, 1);
    // A street of asphalt stays a road under the bridge.
    assert.deepEqual(told(built([bridge, street({ highway: "pedestrian", surface: "asphalt" })])), [1, 6.6]);
  });
});

test("a walking street that lies on a contributed bridge stays a street, and one that only passes under it is paved", async () => {
  // A bridge of 100 m from south to north, which the map doesn't call a bridge. Only one that is `whole` raises a road that the map leaves on the ground.
  const tower = (q) => { const { lat, lon } = spot(q); return { at: [lat, lon] }; }, bridge = { deck: 12, width: 10, towers: [tower([0, -50]), tower([0, 50])] };
  const known = knownBridges([{ ...bridge, whole: true }], sea), bridged = overBridge(known, sea);
  const over = { type: "way", id: 1, tags: SETT, geometry: [[0, -40], [0, 0], [0, 40]].map(spot) }, under = { type: "way", id: 2, tags: SETT, geometry: [[-100, 0], [0, 0], [100, 0]].map(spot) };
  const square = { type: "relation", id: 3, tags: { ...SETT, type: "multipolygon" }, members: [{ type: "way", role: "outer", geometry: [[-3, -10], [3, -10], [3, 10], [-3, 10], [-3, -10]].map(spot) }] };
  assert.deepEqual([over, under, square].map(bridged), [true, false, true]);
  assert.equal(overBridge([], sea)(over), false);
  assert.equal(overBridge(knownBridges([bridge], sea), sea)(over), false);
  await paving(() => assert.deepEqual([over, under].map(pavedWalkIn(SEA, known, sea)), [false, true]));
});

test("street.json gets the paved streets and squares alone, the small setts first, also under a building, and no cycle tracks", () => {
  const square = [[0, 100], [20, 100], [20, 120], [0, 120], [0, 100]];
  const made = paths([
    way(1, { highway: "pedestrian", surface: "paving_stones" }, [[0, 200], [40, 200]]),
    way(2, { highway: "pedestrian", surface: "sett", name: "Rue du Gros-Horloge" }),
    way(3, { highway: "pedestrian", surface: "sett", tunnel: "building_passage" }, [[40, 0], [60, 0]]),
    way(4, { highway: "pedestrian", surface: "asphalt" }, [[0, 30], [40, 30]]),
    way(5, { highway: "pedestrian", surface: "paving_stones", area: "yes" }, square),
    way(6, { highway: "pedestrian", surface: "sett", tunnel: "yes" }, [[0, 60], [40, 60]]),
    way(7, { highway: "cycleway" }, [[0, 90], [40, 90]]),
  ]);
  assert.deepEqual(made.walk, [[7, 0, 0, 40, 0], [4, 40, 0, 60, 0], [4, 0, 200, 40, 200]]);
  assert.equal(made.plazas.length, 1);
  assert.deepEqual(made.setts, [2, 0]);
  assert.deepEqual([made.cycles, made.blue], [[], []]);
});

test("a square with lawns in it is paved around them, also when another lawn lies between one and the nearest corner", () => {
  const outer = box(0, 0, 100), far = box(40, 40, 20), near = box(10, 10, 20);
  // The nearest corner of the edge to the far lawn is behind the near one, so its cut starts from the near lawn.
  for (const holes of [[far, near], [near, far]]) {
    const ring = withHoles(outer, holes);
    assert.equal(ring.length / 2, 4 + 2 * 6);
    assert.equal(filled(ring), 100 * 100 - 2 * 20 * 20);
  }
  // The same from the map, where the square is a relation of an edge and a lawn.
  const ring = (flat, role) => ({ type: "way", role, geometry: [...Array(flat.length / 2 + 1).keys()].map((i) => ({ lon: flat[(i * 2) % flat.length], lat: flat[(i * 2 + 1) % flat.length] })) });
  const made = paths([{ type: "relation", id: 1, tags: { type: "multipolygon", highway: "pedestrian", surface: "sett" }, members: [ring(outer, "outer"), ring(near, "inner")] }]);
  assert.deepEqual(made.setts, [0, 1]);
  assert.equal(filled(made.plazas[0]), 100 * 100 - 20 * 20);
  // A square on a bridge, on a level of its own, indoors or private isn't paved at street level, whether it is a relation or one outline.
  const square = (tags) => [{ type: "relation", id: 1, tags: { type: "multipolygon", ...SETT, ...tags }, members: [ring(outer, "outer")] }, way(2, { ...SETT, area: "yes", ...tags }, [[200, 0], [220, 0], [220, 20], [200, 20], [200, 0]])];
  for (const tags of [{ bridge: "yes" }, { tunnel: "yes" }, { layer: "1" }, { indoor: "yes" }, { indoor: "area" }, { indoor: "corridor" }, { indoor: "room" }, { access: "private" }, { access: "no" }]) assert.deepEqual(paths(square(tags)).plazas, [], JSON.stringify(tags));
  for (const tags of [{}, { bridge: "no" }, { layer: "0" }, { indoor: "no" }, { tunnel: "building_passage" }]) assert.equal(paths(square(tags)).plazas.length, 2, JSON.stringify(tags));
});

test("a walking street stops at the edge of a paved square, whose own paving counts inside it", () => {
  const square = box(0, 0, 20);
  assert.deepEqual(outsideOf([[7, -10, 10, 30, 10]], [square]), [[7, -10, 10, 0, 10], [7, 20, 10, 30, 10]]);
  assert.deepEqual(outsideOf([[7, 5, 5, 15, 15]], [square]), []);
  assert.deepEqual(outsideOf([[7, 40, 0, 60, 0]], [square]), [[7, 40, 0, 60, 0]]);
});

test("between houses the paving runs from wall to wall, and an open side stays as it is", () => {
  // Houses 4.7 m north of the middle line and 2.7 m south of it, along a street that the map gives 7 m.
  const north = [0, 9.4, 100, 9.4, 100, 40, 0, 40], south = [0, -5.4, 100, -5.4, 100, -40, 0, -40], street = [7, 0, 0, 100, 0];
  // It moves 1 m north and becomes 8 m wide: from 0.3 m inside one wall to 0.3 m inside the other.
  assert.deepEqual(betweenWalls([street], [north, south]), [[8, 0, 2, 100, 2]]);
  // With houses on the north side alone, the south side keeps its 3.5 m.
  assert.deepEqual(betweenWalls([street], [north]), [[8.5, 0, 2, 100, 2]]);
  // Walls far away, or along less than half of it, change nothing.
  assert.deepEqual(betweenWalls([street], [[0, 30, 100, 30, 100, 40, 0, 40]]), [street]);
  assert.deepEqual(betweenWalls([street], [[0, 9.4, 30, 9.4, 30, 40, 0, 40]]), [street]);
  assert.deepEqual(betweenWalls([street], []), [street]);
});

test("a shop keeps its sign on a walking street or a paved square, though cars drive past another wall", () => {
  // A block of 20 m, in half meters. Cars drive along its east wall, and people walk along its south wall. The shop is just inside the south wall.
  const ground = () => 0, world = worldOf(solidsOf({ buildings: [["w1", 20, 0, 0, 40, 0, 40, 40, 0, 40]] }, ground, true), ground, []);
  const cars = [[6, 52, -200, 52, 200]], shop = { id: "n1", kind: "cafe", name: "Cafe", at: [0, 0] }, none = { walk: [], plazas: [], cycles: [], blue: [] };
  const faces = (roads) => { const s = hang(world, roads, shop, [4, -1], new Map()); return [Math.round(s.nx) + 0, Math.round(s.nz) + 0]; };
  // With the streets for cars alone, it would turn to them.
  assert.deepEqual(faces(roadsOf(cars)), [1, 0]);
  // A walking street 8 m wide from wall to wall, and then a square whose edge runs half a meter from the wall.
  const street = shopStreets(cars, { ...none, walk: [[8, -40, -8, 80, -8]] });
  assert.deepEqual(faces(street), [0, 1]);
  assert.deepEqual(faces(shopStreets(cars, { ...none, plazas: [[-40, -60, 80, -60, 80, -1, -40, -1]] })), [0, 1]);
  // The street has no width for them, so an awning 1.1 m deep still fits over it.
  assert.ok(street.edge(4, 1.1) > 0.35);
});

test("a city's list of map ids paves walks that the map doesn't call paved", () => {
  const walked = pavedWalkIn([37.4275, -122.1697]), plain = { highway: "pedestrian" };
  assert.equal(walked({ type: "way", id: 696250800, tags: plain, geometry: [] }), true);
  assert.equal(walked({ type: "way", id: 1, tags: plain, geometry: [] }), false);
});

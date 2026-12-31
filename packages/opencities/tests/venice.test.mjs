import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import venice from "../src/builder/cities/it-venice.mjs";
import { copenhagenWays } from "../src/builder/copenhagen-streets.mjs";
import { project } from "../src/builder/geo.mjs";
import { measuredPaths } from "../src/builder/records.mjs";
import { layOut } from "../src/builder/roads.mjs";
import { buildScene } from "../src/builder/scene.mjs";
import { bridgesIn, decksAt, dropTwins, isWhole, opened, placeRoofs, readHeights, roofOf, touches, volumesIn } from "../src/builder/veneto.mjs";

const CENTER = [45.4385, 12.3375], p = project(CENTER), at = (x, y) => p.from([x * 2, y * 2]), lonlat = ([x, y]) => { const { lat, lon } = at(x, y); return [lon, lat]; };
const square = (x, y, w, h = w) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** A layer of made-up shapes with heights, as the two files that the region gives. */
function layer(rows, fields) {
  const shapes = rows.map(({ rings, up = 0 }, i) => {
    const points = rings.flat(), body = Buffer.alloc(44 + rings.length * 4 + points.length * 24 + 16), first = 44 + rings.length * 4, head = Buffer.alloc(8), xs = points.map((q) => q[0]), ys = points.map((q) => q[1]);
    body.writeInt32LE(15, 0); [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].forEach((v, k) => body.writeDoubleLE(v, 4 + k * 8)); body.writeInt32LE(rings.length, 36); body.writeInt32LE(points.length, 40);
    let n = 0; rings.forEach((r, k) => { body.writeInt32LE(n, 44 + k * 4); n += r.length; });
    points.forEach(([x, y], k) => { body.writeDoubleLE(x, first + k * 16); body.writeDoubleLE(y, first + 8 + k * 16); body.writeDoubleLE(up[k] ?? 0, first + points.length * 16 + 16 + k * 8); });
    head.writeInt32BE(i + 1, 0); head.writeInt32BE(body.length / 2, 4); return Buffer.concat([head, body]);
  });
  const shp = Buffer.concat([Buffer.alloc(100), ...shapes]); shp.writeInt32BE(shp.length / 2, 24);
  const names = Object.keys(fields), head = Buffer.alloc(32 + names.length * 32 + 1), wide = 10; head.writeUInt32LE(rows.length, 4); head.writeUInt16LE(head.length, 8); head.writeUInt16LE(1 + names.length * wide, 10); head[head.length - 1] = 13;
  names.forEach((n, k) => { head.write(n, 32 + k * 32, "latin1"); head[48 + k * 32] = wide; });
  return [shp, Buffer.concat([head, Buffer.from(rows.map((r) => ` ${names.map((n) => String(r[fields[n]] ?? "").padEnd(wide)).join("")}`).join(""), "latin1")])];
}
const FIELDS = { UN_VOL_POR: "kind", UN_VOL_QB: "foot", UN_VOL_QG: "gutter", UN_VOL_QE: "top" }, ringOf = (s) => [...s, s[0]].map(lonlat), BOX = [45.4, 12.2, 45.5, 12.4];

test("a layer or a zip that was cut short stops the build", () => {
  const [shp, dbf] = layer([{ rings: [ringOf(square(0, 0, 10))], kind: "01", foot: 1, gutter: 9, top: 11 }], FIELDS);
  assert.doesNotThrow(() => opened(shp, dbf));
  assert.throws(() => opened(shp.subarray(0, -40), dbf, "UN_VOL"), /UN_VOL was cut short/);
  assert.throws(() => opened(shp, dbf.subarray(0, -5)), /cut short/);
  const zip = Buffer.alloc(2e6); zip.writeUInt32LE(0x04034b50, 0);
  assert.equal(isWhole(zip), false);
  zip.writeUInt32LE(0x06054b50, zip.length - 22);
  assert.equal(isWhole(zip), true);
  assert.equal(isWhole(Buffer.from("<html>Log in</html>".padEnd(2e6))), false);
});

test("heights count from the street, also for rooms over a passage", () => {
  const [shp, dbf] = layer([
    { rings: [ringOf(square(0, 0, 10)), ringOf(square(4, 4, 2).toReversed())], kind: "01", foot: 1.2, gutter: 10.2, top: 12.4 },
    { rings: [ringOf(square(10, 0, 4))], kind: "04", foot: 4.2, gutter: 9.2, top: 10.2 },
    { rings: [ringOf(square(20, 0, 4))], kind: "08", foot: -3, gutter: 1.2, top: 1.2 },
  ], FIELDS), all = volumesIn(opened(shp, dbf), BOX);
  assert.deepEqual(all.map((q) => [q.m, q.top, q.holes.length]), [[9, 11.2, 1], [8, 9, 0]]);
  assert.deepEqual(volumesIn(opened(shp, dbf), [44, 12, 45, 12.1]), []);
});

test("the outline says which shape a measured roof has", () => {
  const roof = (ring, m, top, holes) => roofOf({ m, top, ring: ring.map(lonlat), holes }), circle = Array.from({ length: 24 }, (_, i) => [10 * Math.cos((i / 24) * 2 * Math.PI), 10 * Math.sin((i / 24) * 2 * Math.PI)]);
  assert.deepEqual(roof(square(0, 0, 8, 14), 9, 11.2), { shape: "gabled", rise: 2.2, top: 11.2 });
  assert.equal(roof(square(0, 0, 20, 30), 12, 16).shape, "hipped");
  assert.equal(roof(square(0, 0, 6), 40, 52).shape, "hipped");
  assert.equal(roof(circle, 30, 45).shape, "dome");
  assert.deepEqual(roof(square(0, 0, 8, 14), 9, 9.3), { shape: "flat", rise: 0, top: 9.3 });
  // An outline with many small corners still gets a ridge where it fills most of its box.
  assert.equal(roof([[0, 0], [8, 0], [8, 3], [8.4, 3], [8.4, 5], [8, 5], [8, 14], [5, 14], [5, 13.6], [3, 13.6], [3, 14], [0, 14]], 9, 11.2).shape, "gabled");
  // An L has no simple ridge, so it gets a low rim of tiles and half of its height.
  assert.deepEqual(roof([[0, 0], [20, 0], [20, 6], [6, 6], [6, 20], [0, 20]], 9, 12), { shape: "mansard", rise: 1.3, top: 11.2 });
});

const way = (id, s, tags = {}) => ({ type: "way", id, tags: { building: "yes", ...tags }, geometry: [...s, s[0]].map(([x, y]) => at(x, y)) });
const volume = (s, m, top) => ({ m, top, kind: "01", ring: s.map(lonlat), holes: [] });
test("a row that the map draws as one house is drawn as the survey's houses", () => {
  const row = way(1, square(0, 0, 30, 10)), known = way(2, square(100, 0, 10), { height: "30" }), bare = way(3, square(200, 0, 10)), open = way(4, square(0, 0, 30, 10), { building: "roof" });
  const out = placeRoofs([row, known, bare, open], [volume(square(0, 0, 10), 9, 11), volume(square(10, 0, 10), 12, 14), volume(square(20, 0, 10), 6, 6.2), volume(square(100, 0, 10), 8, 10)], { center: CENTER, walls: ["#c98f6b", "#d8b48a"], tiles: ["#a9684a"] });
  assert.deepEqual(out.sections.map((s) => [s.tags.height, s.tags["roof:height"]]), [["11", "2"], ["14", "2"], ["6.2", undefined]]);
  assert.ok(out.sections.every((s) => /^#/.test(s.tags["building:colour"])));
  // Only a roof that rises has tiles.
  assert.deepEqual(out.sections.map((s) => s.tags["roof:colour"]), ["#a9684a", "#a9684a", undefined]);
  assert.equal(row.tags.height, "14");
  // The map's own height stays, and one far from the survey is named. What the survey doesn't have stays without a height.
  assert.equal(known.tags.height, "30"); assert.equal(out.differ.length, 1); assert.match(out.differ[0], /w2 .*map 30 m, survey 10 m/);
  assert.equal(bare.tags.height, undefined); assert.equal(open.tags.height, undefined);
  assert.equal(out.added, 1);
});

test("a tall narrow house in a row has separate windows, and a church none", () => {
  const kinds = (building) => {
    const row = way(1, square(0, 0, 30, 6), { building }), { sections } = placeRoofs([row], [0, 10, 20].map((x, i) => volume(square(x, 0, 10, 6), 24 + i * 2, 26 + i * 2)), { center: CENTER });
    return buildScene({ center: CENTER, reach: 1000, kind: "city", map: { buildings: [row], parts: sections, ground: [] } }).scene.parts.map((q) => q[5]);
  };
  assert.deepEqual(kinds("yes"), [4, 4, 4]);
  assert.deepEqual(kinds("church"), [3, 3, 3]);
});

test("the map's own sections and a tall flat house get separate windows too, but not a garage", () => {
  const part = (x) => ({ type: "way", id: 900 + x, tags: { "building:part": "yes", height: "22" }, geometry: [...square(x, 0, 10), [x, 0]].map(([a, b]) => at(a, b)) });
  const list = [way(1, square(0, 0, 10)), way(2, square(50, 0, 10), { building: "industrial" }), way(3, square(100, 0, 10)), way(4, square(150, 0, 10))], drawn = [part(0), part(50)];
  const { sections } = placeRoofs(list, [volume(square(0, 0, 10), 22, 22), volume(square(50, 0, 10), 22, 22), volume(square(100, 0, 10), 21, 21), volume(square(150, 0, 10), 12, 12)], { center: CENTER, drawn });
  assert.deepEqual(drawn.map((e) => Boolean(e.separate)), [true, false]);
  assert.deepEqual(sections.map((e) => [e.tags.height, e.separate]), [["21", true]]);
  const kinds = buildScene({ center: CENTER, reach: 1000, kind: "city", map: { buildings: list, parts: [...drawn, ...sections], ground: [] } }).scene.parts.map((q) => [q[9], q[5]]);
  assert.deepEqual(kinds.filter(([id]) => id !== "w2"), [["w1", 4], ["w3", 4]]);
});

test("a survey half a meter outside the map's outline still gives the house its sections", () => {
  const house = way(1, square(0, 0, 20, 10)), { sections } = placeRoofs([house], [volume(square(-0.5, -0.5, 10.5, 11), 9, 11), volume(square(10, -0.5, 10.5, 11), 12, 14)], { center: CENTER });
  const { parts, buildings } = buildScene({ center: CENTER, reach: 1000, kind: "city", map: { buildings: [house], parts: sections, ground: [] } }).scene;
  assert.equal(buildings.length, 0); assert.deepEqual(parts.map((q) => q[0] / 2).sort((a, b) => a - b), [11, 14]);
  for (const q of parts) for (let i = 10; i < q.length; i += 2) assert.ok(q[i] >= 0 && q[i] <= 40 && q[i + 1] >= 0 && q[i + 1] <= 20, q.slice(10).join());
});

test("a bell tower from the map stays whole: over its church's wall, without a height, or outside every building", () => {
  const tower = (id, x, y, tags = {}) => ({ type: "way", id, tags: { "building:part": "yes", man_made: "tower", ...tags }, geometry: [...square(x, y, 6), [x, y]].map(([a, b]) => at(a, b)) });
  const church = way(1, square(0, 0, 30), { building: "church", height: "20" }), list = [church];
  // The first stands a meter over the wall at two corners, the second is in the middle of the church, and the third is on its own.
  const drawn = [tower(11, -1, 5, { height: "55" }), tower(12, 15, 15), tower(13, 60, 0)];
  const { sections } = placeRoofs(list, [volume(square(0, 0, 30), 20, 20), volume(square(15, 15, 6), 38, 40), volume(square(60, 0, 6), 30, 33)], { center: CENTER, drawn });
  const { parts } = buildScene({ center: CENTER, reach: 1000, kind: "city", map: { buildings: list, parts: [...drawn, ...sections], ground: [] } }).scene;
  assert.deepEqual(parts.map((q) => [q[9], q[0] / 2]).sort((p, q) => p[1] - q[1]), [["w1", 20], ["w13", 33], ["w1", 40], ["w1", 55]]);
});

test("the path over the Rialto Bridge is left to its model, and drawn as usual without one", () => {
  const city = venice.footbridges[450089490], ways = [{ type: "way", id: 450089490, tags: { highway: "footway", bridge: "yes", name: "Ponte" }, geometry: [] }];
  assert.ok(city.model);
  measuredPaths(CENTER, ways);
  const path = copenhagenWays(ways).find((w) => w.id === 450089490);
  assert.equal(path.tags.surfaceKind, "model"); assert.equal(path.tags.across, 4.6);
  const V = [{ x: 0, y: 0, g: 0 }, { x: 30, y: 0, g: 0 }], line = { path: [0, 1], kind: "pedestrian", surfaceKind: "model", bridge: true, width: 4.6, segs: [], layer: 1 };
  const kinds = (held) => layOut({ V, h: [6, 6], lines: [line], flat: [] }, { wet: () => false, h: 1000, clip: (l) => [l], simplify: (l) => l, held }).deckPaths;
  assert.deepEqual([kinds(() => ({})), kinds(() => false)], [{ 0: "model" }, { 0: "walk" }]);
});

/** The same house as a group, as the map often draws it a second time. */
const group = (id, corners, tags = { building: "yes" }) => ({ type: "relation", id, tags, members: [{ type: "way", role: "outer", geometry: way(id, corners).geometry }] });
const drawnFrom = (buildings, parts) => { const { scene } = buildScene({ center: CENTER, reach: 1000, kind: "city", map: { buildings, parts, ground: [] } }); return { plain: scene.buildings.map((q) => [q[0], q[1] / 2]), parts: scene.parts.map((q) => [q[9], q[0] / 2]).sort((p, q) => p[1] - q[1] || (p[0] < q[0] ? -1 : 1)) }; };

test("a house that the map draws twice is drawn once, as the copy with a name", () => {
  const list = [way(1, square(0, 0, 20, 10), { building: "yes", name: "Ca' Uno" }), group(2, square(0, 0, 20, 10)), way(3, square(50, 0, 20, 10)), group(4, square(50, 0, 20, 10), { building: "yes", wikidata: "Q1" })];
  const volumes = [0, 50].flatMap((x) => [volume(square(x, 0, 10), 9, 11), volume(square(x + 10, 0, 10), 12, 14)]), { sections } = placeRoofs(list, volumes, { center: CENTER });
  assert.deepEqual(list.map((b) => b.id), [1, 4]);
  assert.deepEqual(drawnFrom(list, sections), { plain: [], parts: [["r4", 11], ["w1", 11], ["r4", 14], ["w1", 14]] });
});

test("a volume that the survey has twice counts once, and a chapel without a volume of its own stands clear of the roof around it", () => {
  const [shapes, table] = layer([1, 2].map(() => ({ rings: [ringOf(square(0, 0, 10))], kind: "01", foot: 1, gutter: 10, top: 12 })), FIELDS);
  assert.equal(volumesIn(opened(shapes, table), BOX).length, 1);
  const list = [way(1, square(0, 0, 40, 10)), way(2, square(4, 2, 6), { building: "yes", name: "Oratorio" })];
  placeRoofs(list, [volume(square(0, 0, 40, 10), 12, 12)], { center: CENTER });
  assert.deepEqual(list.map((b) => [b.id, b.tags.height]), [[2, "12.5"], [1, "12"]]);
});

test("one outline around several houses gives way to them, and a church inside a block keeps its own roof", () => {
  const row = [group(1, square(0, 0, 30, 10)), way(2, square(0, 0, 10)), way(3, square(10, 0, 10)), way(4, square(20, 0, 10))];
  dropTwins(row);
  assert.deepEqual(row.map((b) => b.id), [2, 3, 4]);
  const block = [way(5, square(0, 0, 40, 10), { building: "yes" }), way(6, square(0, 0, 10), { building: "yes", name: "Oratorio" }), way(7, square(30, 0, 10))];
  const { sections } = placeRoofs(block, [volume(square(0, 0, 10), 20, 23), volume(square(10, 0, 15, 10), 9, 11), volume(square(25, 0, 15, 10), 12, 14)], { center: CENTER });
  assert.deepEqual(block.map((b) => b.id), [6, 5]);
  assert.deepEqual(drawnFrom(block, sections).parts.filter(([id]) => id === "w5"), [["w5", 11], ["w5", 14]]);
});

test("a boat stop, a pier and a hut without a height stay low between palaces, as estimates", () => {
  const palaces = Array.from({ length: 30 }, (_, i) => way(100 + i, square((i % 6) * 14, Math.floor(i / 6) * 14, 12), { building: "yes", height: "20" }));
  const low = [way(1, square(-14, 0, 12), { building: "transportation", public_transport: "platform" }), way(2, square(-14, 14, 12), { building: "yes", man_made: "pier" }), way(3, square(-14, 28, 8), { building: "hut" })], list = [...palaces, ...low];
  placeRoofs(list, [], { center: CENTER });
  const { scene, counts } = buildScene({ center: CENTER, reach: 1000, kind: "city", map: { buildings: list, parts: [], ground: [] } });
  for (const id of ["w1", "w2", "w3"]) { const [, up] = scene.buildings.find((q) => q[0] === id); assert.ok(up / 2 >= 2.5 && up / 2 <= 4.5, `${id} is ${up / 2} m high`); }
  assert.equal(counts.guessed, 3);
});

test("the survey corrects a section that the map draws too high, and adds a church's missing lantern", () => {
  const church = way(1, square(0, 0, 30), { building: "church" }), list = [church], part = (id, x, y, w, tags) => ({ ...way(id, square(x, y, w)), tags: { "building:part": "yes", ...tags } });
  const drawn = [part(11, 0, 0, 30, { height: "20" }), part(12, 2, 2, 6, { height: "71", min_height: "18", "roof:shape": "pyramidal", "roof:height": "14" })];
  const { sections } = placeRoofs(list, [volume(square(0, 0, 30), 18, 20), volume(square(2, 2, 6), 57, 65.1), volume(square(20, 20, 4), 26, 29)], { center: CENTER, drawn, measured: { 12: [18, 65.1, 8.1] } });
  assert.deepEqual(drawnFrom(list, [...drawn, ...sections]).parts, [["w1", 20], ["w1", 29], ["w1", 65]]);
});

test("sections that somebody drew on the map win over the survey's", () => {
  const house = way(1, square(0, 0, 30, 10)), part = { ...way(9, square(5, 2, 5)), tags: { "building:part": "yes", height: "12" } };
  const out = placeRoofs([house], [volume(square(0, 0, 10), 9, 11), volume(square(10, 0, 10), 12, 14), volume(square(20, 0, 10), 6, 8)], { center: CENTER, drawn: [part] });
  assert.deepEqual(out.sections, []); assert.equal(house.official, undefined); assert.equal(house.tags.height, "11");
});

const path = (id, nodes, points, tags) => ({ type: "way", id, nodes, geometry: points.map(([x, y]) => at(x, y)), tags });
const deck = (s, up) => ({ ring: s.map(lonlat), up: s.map(() => up) });
test("a bridge climbs its stairs to the measured deck, and both ends lie on the street", () => {
  const ways = [path(11, [1, 2], [[0, 0], [5, 0]], { highway: "steps", bridge: "yes" }), path(12, [2, 3], [[5, 0], [8, 0]], { highway: "footway", bridge: "yes", name: "Ponte" }), path(13, [4, 3], [[14, 0], [8, 0]], { highway: "steps" })];
  const area = { geometry: [...square(4, -2, 5, 4), [4, -2]].map(([x, y]) => at(x, y)) }, { lines, measured, bridges } = bridgesIn(ways, [area], [deck(square(4, -2, 5, 4), 3.2)], p);
  // The last flight has no bridge tag of its own.
  assert.deepEqual(Object.keys(lines), ["12"]); assert.equal(bridges, 1); assert.equal(measured, 1);
  assert.deepEqual(lines[12].line.map((q) => q[2]), [0, 2, 2, 0]);
  assert.equal(lines[12].name, undefined); assert.ok(Math.abs(lines[12].width - 4) < 0.3, String(lines[12].width));
});

test("a path beside the cars is as high as their bridge, and leaves it on a ramp", () => {
  const road = (lat, lon) => { const [x] = p.exact({ lat, lon }).map((v) => v / 2); return x > 7 && x < 13 ? 9.4 : x > 27 && x < 33 ? 7.4 : undefined; };
  const { lines } = bridgesIn([path(31, [1, 2, 3, 4, 5, 6], [[0, 0], [8, 0], [12, 0], [20, 0], [28, 0], [80, 0]], { highway: "footway", bridge: "yes" })], [], [], p, road), up = Object.values(lines)[0].line.map(([lat, lon, h]) => [Math.round(p.exact({ lat, lon })[0] / 2), h]), high = (x) => up.find(([at]) => at === x)[1];
  assert.equal(high(8), 9.4); assert.equal(high(12), 9.4); assert.equal(high(28), 7.4);
  assert.ok(Math.abs(high(20) - 8.4) < 0.05, `${high(20)} between two decks`);
  assert.ok(Math.abs(high(0) - 5) < 0.05, `${high(0)} on the ramp`); assert.equal(high(80), 0);
});
test("a bridge without a survey, a name or stairs still gets a gentle arch", () => {
  const { lines, measured } = bridgesIn([path(21, [1, 2], [[0, 0], [20, 0]], { highway: "footway", bridge: "yes" })], [], [], p), [[id, one]] = Object.entries(lines), up = one.line.map((q) => q[2]);
  assert.equal(id, "900000000021"); assert.equal(one.name, "Footbridge"); assert.equal(measured, 0);
  assert.equal(up[0], 0); assert.equal(up.at(-1), 0); assert.equal(Math.max(...up), 1.6); assert.equal(up.length, 9);
});

test("landings on the way up lie between the street and the deck", () => {
  const xs = [0, 5, 7, 12, 16, 21, 23, 28], kinds = ["steps", "footway", "steps", "footway", "steps", "footway", "steps"], ways = kinds.map((highway, i) => path(31 + i, [i, i + 1], [[xs[i], 0], [xs[i + 1], 0]], { highway, bridge: "yes" }));
  const { lines, steepest } = bridgesIn(ways, [], [deck(square(-1, -3, 30, 6), 5.2)], p), up = Object.values(lines)[0].line.map((q) => q[2]);
  assert.ok(up[1] > 1.5 && up[1] < 2.3 && Math.abs(up[2] - up[1]) < 0.2, String(up)); assert.equal(up[3], 4); assert.equal(up[4], 4);
  assert.ok(steepest[0][0] < 0.56, String(steepest));
});

test("heights of corners are read beside their spots", () => {
  const ring = ringOf(square(0, 0, 10)), [shp] = layer([{ rings: [ring], up: [3, 3.1, 0, 0, 3] }], FIELDS), [[row, rings, up]] = [...readHeights(shp, () => true)];
  assert.equal(row, 0); assert.deepEqual(rings, [ring]); assert.deepEqual(up, [[3, 3.1, 0, 0, 3]]);
  assert.deepEqual([...readHeights(shp, () => false)], []);
});

test("a road bridge that starts outside the map still counts, at the height of its nearest corner", () => {
  const [shp] = layer([{ rings: [ringOf(square(-9000, 0, 9500, 20))], up: [3, 3.2, 3.2, 0, 3] }, { rings: [ringOf(square(20000, 0, 10))] }], FIELDS), found = [...readHeights(shp, touches(BOX))];
  assert.deepEqual(found.map(([row]) => row), [0]);
  const [[, [ring], [up]]] = found, deck = decksAt([{ ring: ring.slice(0, -1), up: up.slice(0, -1) }]), on = (x, y) => { const { lat, lon } = at(x, y); return deck(lat, lon); };
  assert.ok(Math.abs(on(480, 10) - 2) < 1e-9);
  // A corner that is written as 0 is no deck, so the next one counts.
  assert.ok(on(-8990, 19) > 1.7);
  assert.equal(on(480, 40), undefined);
});

test("every bridge in Venice's table stays over the street, at a height that the survey has", () => {
  const table = JSON.parse(readFileSync(new URL("../src/builder/cities/it-venice-bridges.json", import.meta.url), "utf8")), all = Object.entries(table);
  assert.ok(all.length > 600);
  for (const [id, { line, width }] of all) {
    // The highest is a path on the flyover to the port, which the survey has at 9.7 m.
    assert.ok(line.length > 1 && line.every((q) => q.length === 3 && q.every(Number.isFinite) && q[2] >= 0 && q[2] < 9.8), id);
    assert.ok(width >= 1.4 && width <= 12, id);
  }
});

test("reading only the streets again keeps every measured footbridge in sight", async () => {
  const { readStreets } = await import("../src/builder/streets.mjs"), table = JSON.parse(readFileSync(new URL("../src/builder/cities/it-venice-bridges.json", import.meta.url), "utf8")), rialto = [450089490, 121674081, 450089491], lines = [...Object.entries(table), ...rialto.map((id) => [id, { line: [[45.438, 12.3359], [45.4381, 12.336]] }])];
  // The map answers with the bridges that have a name of their own. The table names the others.
  const mapped = lines.filter(([, v]) => !v.name).map(([id, { line }]) => ({ type: "way", id: +id, tags: { highway: "footway", bridge: "yes", name: "Ponte" }, geometry: line.map(([lat, lon]) => ({ lat, lon })) }));
  assert.ok(mapped.length < lines.length);
  const { found } = await readStreets("nowhere", { center: CENTER, reach: 3000 }, async () => mapped);
  assert.deepEqual(found.map((w) => w.id).sort(), lines.map(([id]) => +id).sort());
  // The Rialto Bridge has a model, which shows its steps.
  for (const w of found) assert.equal(w.tags.surfaceKind, rialto.includes(w.id) ? "model" : "walk", `${w.id} would be walked on, but not seen`);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { arches, BERLIN, deckOver, drawn, fromGrid, joined, LEVEL, plainer, readGrid, readHouses, readTree, repainted, scanned, squaresIn, tallSections, toGrid, tooTall, trued } from "../src/builder/berlin.mjs";

const list = (ring) => `<gml:posList srsDimension="3">${[...ring, ring[0]].flat().join(" ")}</gml:posList>`, ring = (r) => `<gml:LinearRing>${list(r)}</gml:LinearRing>`;
const surface = (kind, outer, ...yards) => `<bldg:${kind} gml:id="s"><bldg:lod2MultiSurface><gml:Polygon gml:id="p"><gml:exterior>${ring(outer)}</gml:exterior>${yards.map((y) => `<gml:interior>${ring(y)}</gml:interior>`).join("")}</gml:Polygon></bldg:lod2MultiSurface></bldg:${kind}>`;
const from = (source) => `<gen:stringAttribute name="DatenquelleDachhoehe"> <gen:value>${source}</gen:value></gen:stringAttribute>`;
const square = (x, y, s, z) => [[x, y, z], [x + s, y, z], [x + s, y + s, z], [x, y + s, z]];

test("Berlin's grid turns into places and back", () => {
  // The Brandenburg Gate, where the laser scan has it too.
  const [e, n] = toGrid(52.5163, 13.3777), [lon, lat] = fromGrid(e, n);
  assert.deepEqual([Math.round(e / 10), Math.round(n / 10)], [38992, 581970]);
  assert.ok(Math.abs(lat - 52.5163) < 1e-7 && Math.abs(lon - 13.3777) < 1e-7);
  const all = new Set(squaresIn(BERLIN).map(String));
  for (const a of [BERLIN[0], BERLIN[2]]) for (const b of [BERLIN[1], BERLIN[3]]) assert.ok(all.has(toGrid(a, b).map((v) => Math.floor(v / 1000)).join()));
});

test("each part of a building keeps its own height, and a height that was only supposed is left out", () => {
  const part = (id, x, top) => `<bldg:BuildingPart gml:id="${id}">${from("5000")}${surface("GroundSurface", square(x, 0, 10, 35))}${surface("RoofSurface", square(x, 0, 10, top))}</bldg:BuildingPart>`;
  const whole = (id, source, top) => `<bldg:Building gml:id="${id}">${from(source)}${surface("GroundSurface", square(0, 0, 10, 35))}${surface("RoofSurface", square(0, 0, 10, top))}</bldg:Building>`;
  const all = readHouses(`<bldg:Building gml:id="a">${part("a1", 0, 55)}${part("a2", 10, 41)}</bldg:Building>${whole("b", "3000", 50)}${whole("c", "5000", 36)}${whole("d", "5000", 47)}`);
  assert.deepEqual(all.map((h) => [h.id, h.m, h.planes.length]), [["a1", 20, 1], ["a2", 6, 1], ["d", 12, 1]]);
});

test("a flat roof around a courtyard becomes one line, so the yard stays open", () => {
  const [house] = readHouses(`<bldg:Building gml:id="a">${from("5000")}${surface("GroundSurface", square(0, 0, 40, 35))}${surface("RoofSurface", square(0, 0, 40, 57), square(12, 12, 16, 57).reverse())}</bldg:Building>`);
  const [plane] = house.planes, area = Math.abs(plane.ring.reduce((t, [x, y], i) => { const [a, b] = plane.ring[(i + 1) % plane.ring.length]; return t + x * b - a * y; }, 0)) / 2;
  assert.equal(plane.holes, undefined);
  assert.ok(Math.abs(area - (1600 - 256)) < 40, `${area} square meters`);
});

test("a roof stands where the newer laser scan saw it, and a building that is gone is left out", () => {
  const plane = (x, lo, hi) => ({ ring: square(x, 0, 10, 0).map(([a, b]) => [a, b]), size: 100, lo, hi, tilt: 0, faces: 0 }), house = { id: "a", m: 95.7, planes: [plane(0, 95.7, 95.7), plane(10, 10, 14)] };
  const now = trued(house, (x) => (x < 10 ? 62 : 13));
  assert.deepEqual([now.m, now.planes.map((p) => [p.lo, p.hi])], [62, [[62, 62], [10, 14]]]);
  assert.equal(trued(house, () => 0), null);
  assert.equal(trued(house, () => null), house);
  // A steep spire narrows to its top, so most of its plane is low. It is where the scan has it, and stays.
  const spire = { id: "b", m: 80, planes: [{ ring: [[0, 0], [20, 0], [10, 10]], size: 100, lo: 40, hi: 80, tilt: 76, faces: 180 }] };
  assert.equal(trued(spire, (x, y) => 40 + y * 4), spire);
  assert.equal(trued(spire, (x, y) => 30 + y * 4).m, 70);
});

test("an outline loses its smallest steps and keeps its shape", () => {
  const steps = [[0, 0], [10, 0], [10, 0.3], [12, 0.3], [12, 0], [30, 0], [30, 15], [18, 15], [18, 9], [0, 9]];
  assert.deepEqual(plainer(steps), [[0, 0], [30, 0], [30, 15], [18, 15], [18, 9], [0, 9]]);
  assert.deepEqual(plainer(steps.slice(0, 4)), steps.slice(0, 4));
});

test("a file of heights fills its own square only", () => {
  const up = readGrid(Buffer.from("388000.500 5818000.500 35.46\n388001.500 5818000.500 -1.20\r\n388000.500 5818001.500 368.04\n390000.500 5818000.500 40.00\n"), 388_000, 5_818_000, 4);
  assert.deepEqual([...up.slice(0, 6)], [355, 0, 0, 0, 3680, 0]);
});

test("a section with only floors, or with a height far too low, gets its measured height", () => {
  const line = [[0, 0], [0, 4e-4], [2e-4, 4e-4], [2e-4, 0], [0, 0]].map(([a, b]) => ({ lat: 52.5 + a, lon: 13.32 + b })), part = (tags) => ({ tags: { "building:part": "yes", ...tags }, geometry: line });
  const all = [part({ "building:levels": "20" }), part({ "building:levels": "20", height: "70" }), part({ "building:levels": "4" }), part({ "building:levels": "20", min_height: "10" })];
  tallSections(all, () => 101.96);
  assert.deepEqual(all.map((p) => p.tags.height), ["102.0", "102.0", "102.0", undefined]);
  // Alexanderplatz: a round roof from 16 to 26 m.
  const hall = part({ "roof:shape": "round", "building:min_level": "1" }), [, n0] = toGrid(52.5, 13.32);
  tallSections([hall], (e, n) => 16 + 10 * Math.sin(Math.min(1, Math.max(0, (n - n0) / 22)) * Math.PI));
  assert.ok(Math.abs(hall.tags.height - 25.8) < 0.5 && Math.abs(hall.tags["roof:height"] - 9) < 1, JSON.stringify(hall.tags));
});

test("a height above anything in the scan is a mistake, but a spire isn't", () => {
  const geometry = [[0, 0], [0, 4e-4], [2e-4, 4e-4], [2e-4, 0], [0, 0]].map(([a, b]) => ({ lat: 52.5 + a, lon: 13.32 + b })), one = (tags) => ({ tags, geometry });
  const all = [one({ building: "hotel", height: "95.7" }), one({ building: "church", height: "84" }), one({ building: "office", height: "66" })];
  assert.equal(tooTall(all, () => 62.7), 1);
  assert.deepEqual(all.map((b) => b.tags.height), ["62.7", "84", "66"]);
});

test("a building without a height gets the scan's, and a roof color that the photo contradicts goes", () => {
  const geometry = [[0, 0], [0, 4e-4], [2e-4, 4e-4], [2e-4, 0], [0, 0]].map(([a, b]) => ({ lat: 52.5 + a, lon: 13.32 + b })), one = (tags) => ({ tags, geometry });
  const all = [one({ building: "museum" }), one({ building: "office", height: "20" }), one({ building: "roof" })];
  assert.equal(scanned(all, () => 3.9), 1);
  assert.deepEqual(all.map((b) => b.tags.height), ["3.9", "20", undefined]);
  assert.equal(scanned([one({ building: "yes" })], () => 0.4), 0);
  const ring = geometry.slice(0, 4).map((p) => toGrid(p.lat, p.lon)), roofs = [one({ building: "hotel", "roof:colour": "#33619d" }), one({ building: "hotel", "roof:colour": "#a0a8a0" })];
  assert.equal(repainted(roofs, [{ ring, color: "#b4bab4" }]), 1);
  assert.deepEqual(roofs.map((b) => b.tags["roof:colour"]), [undefined, "#a0a8a0"]);
});

test("a tree beside a tower keeps the height that the city wrote down", () => {
  const [tree] = joined([], [{ e: 100, n: 200, said: 12, shape: 7 }], () => 52);
  assert.equal(tree.m, 12);
});

test("the tracks lie on the brick arches, not in them", () => {
  const geometry = [[0, 0], [0, 4e-4], [2e-4, 4e-4], [2e-4, 0], [0, 0]].map(([a, b]) => ({ lat: 52.5 + a, lon: 13.32 + b })), arch = (id, tags) => ({ type: "way", id, tags, geometry });
  const all = [arch(1, { building: "viaduct", height: "8", min_height: "2" }), arch(2, { building: "house", height: "8" })];
  assert.deepEqual(arches(all, () => 6.3), ["w1"]);
  assert.deepEqual(all.map((b) => [b.tags.height, b.tags.min_height]), [["5.5", undefined], ["8", undefined]]);
  // Under the roof of a station.
  assert.deepEqual(arches([arch(1, { building: "viaduct", height: "8" })], () => 22), []);
});

test("the valley is level, and the hills keep their height", () => {
  assert.equal(drawn(31), LEVEL); assert.equal(drawn(38), LEVEL); assert.equal(drawn(66), 66);
  for (let z = 30; z < 60; z += 0.1) assert.ok(drawn(z + 0.1) >= drawn(z) && drawn(z + 0.1) - drawn(z) < 0.3);
});

test("a bridge over the river is no higher than its streets make it", () => {
  // The Oberbaum Bridge: the road at 38 m, the ground under the water at 32 m, and streets at 35 m.
  assert.equal(deckOver(38, 32, [32, 32, 35, 35, 35, 35, null]), LEVEL + 3);
  assert.equal(deckOver(42, 35, [35, 35, 35]), LEVEL + 7);
  // On a hill it stands over the ground right under it.
  assert.equal(deckOver(56, 50, [35, 35]), 56);
});

test("a listed tree keeps its kind and takes the measured height, and no treetop stands in its crown", () => {
  const t = readTree({ geometry: { coordinates: [100, 200] }, properties: { art_bot: "Tilia cordata", baumhoehe: 12 } });
  assert.equal(t.shape, readTree({ geometry: { coordinates: [0, 0] }, properties: { gattung: "Tilia" } }).shape);
  assert.equal(readTree({ geometry: null, properties: {} }), null);
  const gone = { ...t, e: 300, said: 15 }, young = { ...t, e: 400, said: 3 }, all = joined([[101, 201, 18], [120, 200, 14]], [t, gone, young], (e) => (e === 100 ? 17 : 0));
  assert.deepEqual(all.map((q) => [q.e, q.m]), [[100, 17], [400, 4], [120, 14]]);
});

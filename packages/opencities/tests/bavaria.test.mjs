import assert from "node:assert/strict";
import { test } from "node:test";
import { addRoofs, colorOf, drawnIn, facesOf, filesFor, joinFlat, readHouses, roofOf, toGrid, topsOf } from "../src/builder/bavaria.mjs";

const house = (m) => `<bldg:Building gml:id="a"><bldg:measuredHeight uom="urn:adv:uom:m">${m}</bldg:measuredHeight><bldg:boundedBy><bldg:WallSurface gml:id="w"><gml:exterior><gml:LinearRing><gml:posList>1 1 1 2 2 2 3 3 3 1 1 1</gml:posList></gml:LinearRing></gml:exterior></bldg:WallSurface></bldg:boundedBy><bldg:boundedBy><bldg:GroundSurface gml:id="g"><gml:exterior>\n<gml:LinearRing><gml:posList>692000 5394000 386 692010 5394000 386 692010 5394010 386 692000 5394000 386</gml:posList></gml:LinearRing></gml:exterior></bldg:GroundSurface></bldg:boundedBy></bldg:Building>`;

test("a house gives its height, and the outline of its floor, not of a wall", () => {
  const [b, ...rest] = readHouses(house(11.77) + house(0.4));
  assert.equal(rest.length, 0);
  assert.equal(b.m, 11.77);
  assert.equal(b.ring.length, 3);
  // Compared with PROJ, from EPSG:25832 to EPSG:4258.
  assert.ok(Math.abs(b.ring[0][0] - 11.60791593) < 2e-7 && Math.abs(b.ring[0][1] - 48.66950916) < 2e-7, `${b.ring[0]}`);
});

test("a box finds the files that cover it", () => {
  assert.deepEqual(filesFor([48.684, 11.613, 48.6845, 11.614]), ["692_5394"]);
});

test("a roof gives its shape, height and direction", () => {
  // 10 m from west to east and 20 m from south to north, with eaves at 5 m and a top at 9 m.
  const floor = [[0, 0, 0], [10, 0, 0], [10, 20, 0], [0, 20, 0]];
  const along = [[[0, 0, 5], [5, 0, 9], [5, 20, 9], [0, 20, 5]], [[5, 0, 9], [10, 0, 5], [10, 20, 5], [5, 20, 9]]];
  assert.deepEqual(roofOf("3100", floor, along), { "roof:shape": "gabled", "roof:height": "4.0" });
  const across = [[[0, 0, 5], [10, 0, 5], [10, 10, 9], [0, 10, 9]], [[0, 10, 9], [10, 10, 9], [10, 20, 5], [0, 20, 5]]];
  assert.equal(roofOf("3100", floor, across)["roof:orientation"], "across");
  // It is high in the west, so it faces east.
  assert.deepEqual(roofOf("2100", floor, [[[0, 0, 8], [10, 0, 5], [10, 20, 5], [0, 20, 8]]]), { "roof:shape": "skillion", "roof:height": "3.0", "roof:direction": "90" });
  assert.deepEqual(roofOf("1000", floor, [[[0, 0, 5], [10, 0, 5], [10, 20, 5], [0, 20, 5]]]), {});
});

test("a single house gives the building its roof, and a row becomes sections", () => {
  const M = 1e-5, box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => [11.6 + a * M, 48.68 + b * M]);
  const mapped = (id, ring) => ({ type: "way", id, tags: { building: "yes" }, geometry: [...ring, ring[0]].map(([lon, lat]) => ({ lon, lat })) });
  const roof = { "roof:shape": "gabled", "roof:height": "4.0" }, houses = [{ m: 9, ring: box(0, 0, 20, 10), roof }, { m: 9, ring: box(100, 0, 10, 10), roof }, { m: 12, ring: box(110, 0, 12, 10), roof: {} }];
  const one = mapped(1, box(0, 0, 20, 10)), row = mapped(2, box(100, 0, 20, 10)), alone = mapped(3, box(300, 0, 20, 10)), sections = addRoofs(houses, [one, row, alone]);
  assert.equal(one.tags["roof:shape"], "gabled");
  assert.equal(row.tags["roof:shape"], undefined);
  assert.deepEqual(sections.map((s) => s.tags.height), ["9.0", "12.0"]);
  // The second house sticks out of the map's outline, so its corners move onto it.
  assert.ok(sections[1].geometry.every((q) => q.lon <= 11.6 + 120 * M));
  assert.deepEqual(alone.tags, { building: "yes" });
});

test("a survey's triangles become one slope again", () => {
  const slope = [[[0, 0, 5], [10, 0, 5], [10, 6, 8]], [[0, 0, 5], [10, 6, 8], [0, 6, 8]]], other = [[0, 6, 8], [10, 6, 8], [10, 12, 5], [0, 12, 5]];
  const joined = joinFlat([...slope, other]);
  assert.equal(joined.length, 2);
  assert.ok(joined.every((r) => r.length === 4));
  // Faces of one house that only touch stay apart.
  assert.equal(joinFlat([slope[0], slope[1].map(([x, y, z]) => [x + 40, y, z])]).length, 2);
});

test("a roof of several slopes is read face by face", () => {
  // The first slope rises toward the north, so it faces south. The second is a flat dormer, and the third a wall.
  const faces = facesOf([[[0, 0, 105], [10, 0, 105], [10, 6, 108], [0, 6, 108]], [[0, 6, 109], [10, 6, 109], [10, 9, 109], [0, 9, 109]], [[0, 6, 108], [10, 6, 108], [10, 6.1, 109], [0, 6.1, 109]]], 100);
  assert.deepEqual(faces.map((f) => [f.m, f.wide, f.roof]), [[8, 60, { "roof:shape": "skillion", "roof:height": "3.0", "roof:direction": "180" }], [9, 30, {}]]);
  // One that reaches into the ground is a mistake.
  assert.deepEqual(facesOf([[[0, 0, 60], [10, 0, 60], [10, 6, 108], [0, 6, 108]]], 100), []);
});

const surface = (kind, ring) => `<bldg:boundedBy><bldg:${kind}><gml:exterior><gml:LinearRing><gml:posList>${[...ring, ring[0]].map(([x, y, z]) => `${692000 + x} ${5394000 + y} ${z}`).join(" ")}</gml:posList></gml:LinearRing></gml:exterior></bldg:${kind}></bldg:boundedBy>`;
const part = (x, m, type, w, h) => { const floor = [[x, 0, 100], [x + w, 0, 100], [x + w, h, 100], [x, h, 100]], half = x + w / 2; return `<bldg:roofType>${type}</bldg:roofType><bldg:measuredHeight uom="urn:adv:uom:m">${m}</bldg:measuredHeight>${surface("GroundSurface", floor)}${surface("RoofSurface", [[x, 0, 96 + m], [half, 0, 100 + m], [half, h, 100 + m], [x, h, 96 + m]])}${surface("RoofSurface", [[half, 0, 100 + m], [x + w, 0, 96 + m], [x + w, h, 96 + m], [half, h, 100 + m]])}`; };
const inParts = (use, ...parts) => `<bldg:Building gml:id="a"><bldg:function>${use}</bldg:function>${parts.map((p) => `<bldg:consistsOfBuildingPart><bldg:BuildingPart gml:id="p">${p}</bldg:BuildingPart></bldg:consistsOfBuildingPart>`).join("")}</bldg:Building>`;

test("each part of a building has its own roof, and a mixed one gives its slopes", () => {
  const [a, b, ...rest] = readHouses(inParts("31001_1000", part(0, 9, 3100, 10, 12), part(20, 8, 5000, 10, 12)));
  assert.equal(rest.length, 0);
  assert.deepEqual([a.m, a.roof["roof:shape"], a.faces], [9, "gabled", undefined]);
  assert.deepEqual(b.faces.map((f) => f.roof["roof:direction"]).sort(), ["270", "90"]);
  assert.equal(readHouses(inParts("51002_1220", part(0, 9, 3100, 10, 12)), { skip: /_?51002/ }).length, 0);
});

test("one steep roof over a whole hospital is drawn flat, and a church keeps its own", () => {
  const [hospital] = readHouses(inParts("31001_3051", part(0, 29, 3100, 40, 40))), [church] = readHouses(inParts("31001_3041", part(0, 29, 3100, 40, 40)));
  assert.deepEqual([hospital.m, hospital.roof], [25, {}]);
  assert.equal(church.roof["roof:shape"], "gabled");
});

test("a gable with its ridge off the middle is drawn slope by slope", () => {
  const ridge = (at, low) => `<bldg:roofType>3100</bldg:roofType><bldg:measuredHeight uom="urn:adv:uom:m">9</bldg:measuredHeight>${surface("GroundSurface", [[0, 0, 100], [10, 0, 100], [10, 12, 100], [0, 12, 100]])}${surface("RoofSurface", [[0, 0, 105], [at, 0, 109], [at, 12, 109], [0, 12, 105]])}${surface("RoofSurface", [[at, 0, 109], [10, 0, low], [10, 12, low], [at, 12, 109]])}`;
  const [even, off, low] = readHouses(inParts("31001_1000", ridge(5, 105), ridge(3, 105), ridge(5, 102)));
  assert.equal(even.faces, undefined);
  for (const q of [off, low]) assert.deepEqual([q.roof["roof:shape"], q.faces.length], ["gabled", 2]);
});

test("an outline drawn in stays inside, and a narrow one stays as it is", () => {
  const near = (a, b) => a.flat().every((v, i) => Math.abs(v - b.flat()[i]) < 1e-9), ring = [[0, 0], [10, 0], [10, 6], [0, 6]], inner = [[1, 1], [9, 1], [9, 5], [1, 5]];
  assert.ok(near(drawnIn(ring, 1), inner));
  assert.ok(near(drawnIn([...ring].reverse(), 1), [...inner].reverse()));
  const strip = [[0, 0], [10, 0], [10, 1], [0, 1]];
  assert.equal(drawnIn(strip, 0.7), strip);
});

test("a wing that the survey lacks goes on as high as the lowest gutter", () => {
  const M = 1e-5, box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => [11.6 + a * M, 48.68 + b * M]), whole = box(0, 0, 80, 20);
  const mapped = { type: "way", id: 1, tags: { building: "yes" }, geometry: [...whole, whole[0]].map(([lon, lat]) => ({ lon, lat })) };
  const sections = addRoofs([{ m: 9, ring: box(0, 0, 30, 20), roof: { "roof:shape": "gabled", "roof:height": "4.0" } }, { m: 7, ring: box(30, 0, 30, 20), roof: {} }], [mapped]);
  assert.deepEqual(sections.map((s) => [s.tags.height, s.tags["roof:shape"]]), [["9.0", "gabled"], ["7.0", undefined], ["5.0", undefined]]);
});

test("a spot goes to the survey's grid and back", () => {
  const [e, n] = toGrid(48.66950916, 11.60791593);
  assert.ok(Math.hypot(e - 692000, n - 5394000) < 0.02, `${e} ${n}`);
});

test("a roof takes its color from the sunny half of the photo, not from a tree above it", () => {
  const ring = [[0, 0], [12, 0], [12, 12], [0, 12]], at = (x, y) => (y > 9 ? [60, 110, 50] : x < 6 ? [190, 135, 115] : [70, 55, 50]);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colorOf(ring, at).slice(i, i + 2), 16));
  assert.ok(r > g + 40 && g > b, `${r} ${g} ${b}`);
  assert.equal(colorOf(ring, () => null), undefined);
});

test("a treetop is the highest spot of a crown, and a crane or a lamp has none", () => {
  const wide = 60, up = new Float32Array(wide * wide), put = (x, y, m, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) up[(y + j) * wide + x + i] = m - Math.hypot(i, j) * 0.5; };
  put(12, 12, 14, 4); put(40, 40, 35, 1); put(12, 45, 2, 2);
  assert.deepEqual(topsOf(up, wide, wide), [[12, 12, 14]]);
  assert.deepEqual(topsOf(up, wide, wide, () => false), []);
});

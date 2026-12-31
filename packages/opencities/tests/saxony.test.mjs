import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { crc32, deflateRawSync } from "node:zlib";
import sharp from "sharp";
import dresden, { isOld, measured, oldFronts, onlyOnce, openGate, ownGround, tuckedIn, terraceAt, towers, withoutDoubles, withoutMemorials, zwingerAt } from "../src/builder/cities/de-dresden.mjs";
import { fromGrid, toGrid } from "../src/builder/berlin.mjs";
import { photoKey, PHOTOS } from "../src/builder/ground.mjs";
import { clear, deckFrom, fitted, joinedUp, lowSections, overstated, readHeights, readSaxon, ridges, shareAt, shrunk, squaresIn, unzipped } from "../src/builder/saxony.mjs";

/** A zip with one file. */
function zip(name, data) {
  const packed = deflateRawSync(data), n = Buffer.from(name), head = Buffer.alloc(30), list = Buffer.alloc(46), end = Buffer.alloc(22);
  head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(8, 8); head.writeUInt16LE(n.length, 26);
  list.writeUInt32LE(0x02014b50, 0); list.writeUInt16LE(8, 10); list.writeUInt32LE(crc32(data), 16); list.writeUInt32LE(packed.length, 20); list.writeUInt32LE(data.length, 24); list.writeUInt16LE(n.length, 28);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 10); end.writeUInt32LE(30 + n.length + packed.length, 16);
  return Buffer.concat([head, n, packed, list, n, end]);
}

/** A TIFF of decimal numbers, `side` wide and high, like the survey's heights. */
function floats(side, values) {
  const tags = [[256, 3, side], [257, 3, side], [258, 3, 32], [259, 3, 1], [262, 3, 1], [273, 4, 134], [277, 3, 1], [278, 3, side], [279, 4, values.length * 4], [339, 3, 3]], out = Buffer.alloc(134 + values.length * 4);
  out.write("II"); out.writeUInt16LE(42, 2); out.writeUInt32LE(8, 4); out.writeUInt16LE(tags.length, 8);
  tags.forEach(([tag, kind, v], i) => { const at = 10 + i * 12; out.writeUInt16LE(tag, at); out.writeUInt16LE(kind, at + 2); out.writeUInt32LE(1, at + 4); out.writeUInt32LE(v, at + 8); });
  values.forEach((v, i) => out.writeFloatLE(v, 134 + i * 4));
  return out;
}

test("the squares around a place are named by their southwest corner, in even kilometers", () => {
  // The Frauenkirche and the Neumarkt.
  assert.deepEqual(squaresIn([51.0515, 13.741, 51.052, 13.742]), ["410_5656"]);
  assert.deepEqual(squaresIn([51.05, 13.755, 51.0501, 13.7551]), ["412_5656"]);
  assert.equal(new Set(squaresIn(dresden.box)).size, squaresIn(dresden.box).length);
});

test("a file of the survey opens, and one that was cut off is an error", () => {
  const file = zip("lod2_33410_5656_2_sn.gml", Buffer.from("walls and roofs ".repeat(200)));
  assert.equal(unzipped(file, ".gml").length, 3200);
  assert.throws(() => unzipped(file.subarray(0, file.length - 60), ".gml"));
  assert.throws(() => unzipped(file, ".tif"), /nothing that ends in \.tif/);
});

test("heights come as decimeters from the northwest, with 0 where nothing was measured", async () => {
  const tif = floats(2, [113.94, 104.26, -9999, 126]);
  assert.deepEqual([...await readHeights(tif, 2)], [1139, 1043, 0, 1260]);
  await assert.rejects(readHeights(tif, 3), /another form/);
});

test("the photo is made smaller with its infrared as the first color of the second picture", async () => {
  const wide = 40, px = Buffer.alloc(wide * wide * 4);
  for (let i = 0; i < wide * wide; i++) px.set([40, 90, 60, 200], i * 4);
  const { rgb, cir } = await shrunk(await sharp(px, { raw: { width: wide, height: wide, channels: 4 } }).tiff({ compression: "lzw" }).toBuffer(), wide);
  const a = await sharp(rgb).raw().toBuffer({ resolveWithObject: true }), b = await sharp(cir).raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([a.info.width, b.info.width], [20, 8]);
  for (const [seen, color] of [[a.data, [40, 90, 60]], [b.data, [200, 40, 90]]]) color.forEach((v, c) => assert.ok(Math.abs(seen[c] - v) <= 3, `${seen[c]} instead of ${v}`));
});

test("a bridge in the survey's list of buildings is no house", () => {
  const ring = (z) => `<gml:exterior><gml:LinearRing><gml:posList srsDimension="3">0 0 ${z} 10 0 ${z} 10 10 ${z} 0 10 ${z} 0 0 ${z}</gml:posList></gml:LinearRing></gml:exterior>`;
  const one = (id, use) => `<bldg:Building gml:id="${id}"><gen:stringAttribute name="DatenquelleDachhoehe"><gen:value>1000</gen:value></gen:stringAttribute><bldg:function>${use}</bldg:function>${[["Ground", 110], ["Roof", 125]].map(([k, z]) => `<bldg:${k}Surface gml:id="${k}"><bldg:lod2MultiSurface><gml:Polygon gml:id="p">${ring(z)}</gml:Polygon></bldg:lod2MultiSurface></bldg:${k}Surface>`).join("")}</bldg:Building>`;
  assert.deepEqual(readSaxon(one("house", "31001_1000") + one("bridge", "53001_1800") + one("last", "31001_2000")).map((h) => [h.id, h.m]), [["house", 15], ["last", 15]]);
  // A wing that belongs to the building itself stands beside the building's parts. A tower without ground of its own does not come twice.
  const tower = one("tower", "").replaceAll("bldg:Building ", "bldg:BuildingPart ").replace("</bldg:Building>", "</bldg:BuildingPart>");
  assert.deepEqual(readSaxon(one("castle", "31001_3031").replace("</bldg:Building>", `${tower}</bldg:Building>`)).map((h) => h.id), ["castle", "tower"]);
  assert.deepEqual(readSaxon(`<bldg:Building gml:id="shell"><bldg:function>31001_3031</bldg:function>${tower}</bldg:Building>`).map((h) => h.id), ["tower"]);
});

test("a road over the river stands where the scan has it, and one that is gone gets no height", () => {
  const all = (z) => Array(25).fill(z);
  // The Blue Wonder: a deck at 119 m, with steel over some of the spots.
  assert.equal(deckFrom([...all(119).slice(0, 20), 131, 131, 132, 133, 135], 105.9, 118), 119);
  assert.equal(deckFrom(all(106), 105.9, 118), null);
  assert.equal(deckFrom(all(140), 105.9, 118), null);
  assert.equal(deckFrom(all(119), null, 118), null);
  assert.equal(deckFrom(all(119).slice(0, 5), 105.9, 118), null);
});

test("Brühl's Terrace is high ground, and the street below it isn't", () => {
  assert.equal(terraceAt(411_720, 5_656_530), 118.8);
  assert.equal(terraceAt(411_650, 5_656_540), 119.7);
  assert.equal(terraceAt(411_720, 5_656_556), undefined);
  // The Neumarkt.
  assert.equal(terraceAt(411_750, 5_656_350), undefined);
});

test("Dresden uses Saxony's photo, and other places nearby don't", () => {
  assert.equal(photoKey("de", [51.05, 13.755]), "dresden");
  assert.equal(photoKey("de", [51.34, 12.37]), "de");
  assert.match(PHOTOS.dresden.source.name, /GeoSN, dl-de\/by-2-0/);
});

test("the dull, bluish photo comes out lighter and warmer, and stays within a picture's colors", () => {
  const [r, g, b] = clear([120, 122, 126]);
  assert.ok(r > 120 && r >= b, `${[r, g, b]}`);
  for (const v of [...clear([0, 0, 0]), ...clear([255, 255, 255])]) assert.ok(v >= 0 && v <= 255);
});

test("a tower far above the surface model gets the model's height, and a fine spire or a new building keeps the map's", () => {
  const [lat, lon] = [51.05, 13.755], [e0, n0] = toGrid(lat, lon), d = 0.00008, line = [[-1, -1], [-1, 1], [1, 1], [1, -1], [-1, -1]].map(([a, b]) => ({ lat: lat + a * d * 0.6, lon: lon + b * d }));
  const heightOf = (height, over, ring = { geometry: line }) => { const b = { tags: { height, man_made: "tower" }, ...ring }; overstated([b], over); return b.tags.height; };
  assert.equal(heightOf("75", () => 48), "48.0");
  assert.equal(heightOf("75", () => 48, { members: [{ role: "outer", geometry: line }] }), "48.0");
  // Only the middle of a spire is high.
  assert.equal(heightOf("92", (e, n) => (Math.hypot(e - e0, n - n0) < 2 ? 86 : 30)), "92");
  assert.equal(heightOf("40", () => 0), "40");
});

test("a recent memorial is taken off the builder's own list of buildings", () => {
  const list = [{ type: "way", id: 1 }, { type: "way", id: 195540504 }, { type: "relation", id: 195540504 }];
  assert.equal(withoutMemorials(list), list);
  assert.deepEqual(list.map((b) => b.id), [1, 195540504]);
});

test("sections of an old building get separate windows and its stone, and a modern one is left alone", () => {
  const square = (d) => [[-d, -d], [-d, d], [d, d], [d, -d], [-d, -d]].map(([a, b]) => ({ lat: 51.05 + a, lon: 13.74 + b }));
  const castle = { type: "relation", id: 5, tags: { historic: "castle", "building:material": "sandstone" }, members: [{ role: "outer", geometry: square(0.001) }] };
  const hall = { type: "way", id: 6, tags: { heritage: "yes", "building:architecture": "modernism", start_date: "1969" }, geometry: square(0.002) };
  const wing = { tags: { "building:part": "yes", height: "20" }, geometry: square(0.0002) }, painted = { tags: { "building:colour": "#ffffff" }, geometry: square(0.0002) }, far = { tags: {}, geometry: square(0.0001).map((p) => ({ ...p, lat: p.lat + 0.0015 })) };
  const made = [{ id: 5003, tags: {} }, { id: 6001, tags: {} }];
  oldFronts([castle, hall], [wing, painted, far], made);
  assert.deepEqual([wing, painted, far, ...made].map((q) => q.tags.windows), ["separate", "separate", undefined, "separate", undefined]);
  assert.equal(wing.tags["building:material"], "sandstone");
  assert.equal(painted.tags["building:material"], undefined);
  // A piece that the survey counts to the house next door, but stands on the castle.
  const across = { id: 7001, tags: {}, geometry: square(0.0001) };
  oldFronts([castle], [], [across]);
  assert.equal(across.tags["building:material"], "sandstone");
  assert.equal(isOld({ heritage: "yes", start_date: "1928..1930" }), false);
  assert.equal(isOld({ building: "yes" }), false);
});

test("the castle's steep roofs are red and have no rows of windows", () => {
  const line = [[0, 0], [0, 1], [1, 1], [0, 0]].map(([a, b]) => ({ lat: 51.053 + a / 1e4, lon: 13.737 + b / 1e4 })), slope = (rise) => ({ id: 5764001, geometry: line, tags: { "roof:shape": "skillion", "roof:height": rise, "roof:colour": "#484854" } });
  const [steep, low] = [slope("17.5"), slope("4")];
  oldFronts([{ type: "relation", id: 5764, tags: { historic: "castle" }, members: [] }], [], [steep, low]);
  assert.deepEqual([steep, low].map((q) => [q.tags["roof:colour"], q.tags.historic]), [["#a5604c", "monument"], ["#a5604c", undefined]]);
});

test("a building that is on the map twice is drawn once, and keeps its name", () => {
  const house = (id, tags, w, s, e, n) => ({ type: "way", id, tags: { building: "yes", ...tags }, geometry: [[s, w], [s, e], [n, e], [n, w], [s, w]].map(([a, b]) => ({ lat: 51.05 + a / 1e4, lon: 13.73 + b / 1e4 })) });
  const left = (list, ...more) => { withoutDoubles(list, ...more); return list.map((b) => b.id); };
  // The same outline twice: a name stays, then the one with more sections.
  assert.deepEqual(left([house(1, {}, 0, 0, 10, 10), house(2, { name: "Hotel" }, 0, 0, 10, 9.6)]), [2]);
  assert.deepEqual(left([house(1, {}, 0, 0, 10, 10), house(2, {}, 0, 0, 10, 9.6)], [{ id: 2000 }, { id: 2001 }]), [2]);
  assert.deepEqual(left([house(1, {}, 0, 0, 10, 10), house(2, {}, 0, 0, 10, 10)]).length, 1);
  // A relation that only groups the sections of a building goes, and hands over its name.
  const tower = house(7, { height: "37" }, 0, 0, 10, 10), group = { type: "relation", id: 8, tags: { type: "building", building: "yes", name: "Tower" }, members: [{ role: "outline", geometry: tower.geometry }, { role: "part", geometry: house(0, {}, 0, 0, 5, 5).geometry }] };
  assert.deepEqual([left([group, tower]), tower.tags.name], [[7], "Tower"]);
  // A wing that is part of the bigger outline goes, and hands over its name.
  const plant = house(3, { height: "31" }, 0, 0, 20, 10);
  assert.deepEqual(left([plant, house(4, { height: "30", name: "Plant", wikidata: "Q1", operator: "x" }, 1, 1, 9, 9)]), [3]);
  assert.deepEqual([plant.tags.name, plant.tags.wikidata, plant.tags.operator], ["Plant", "Q1", undefined]);
  // A tower on a podium, two houses with names, neighbors, a house in a courtyard and a landmark all stay, and so does a roof over a yard.
  assert.deepEqual(left([house(1, {}, 0, 0, 20, 10), house(2, { building: "roof" }, 1, 1, 9, 9)]), [1, 2]);
  assert.deepEqual(left([house(1, { height: "6" }, 0, 0, 20, 10), house(2, { height: "40" }, 1, 1, 9, 9)]), [1, 2]);
  assert.deepEqual(left([house(1, { name: "A" }, 0, 0, 20, 10), house(2, { name: "B" }, 1, 1, 9, 9)]), [1, 2]);
  assert.deepEqual(left([house(1, {}, 0, 0, 10, 10), house(2, {}, 8, 0, 18, 10)]), [1, 2]);
  const court = { type: "relation", id: 5, tags: { building: "yes" }, members: [{ role: "outer", geometry: house(0, {}, 0, 0, 20, 20).geometry }, { role: "inner", geometry: house(0, {}, 5, 5, 15, 15).geometry }] };
  assert.deepEqual(left([court, house(6, {}, 6, 6, 14, 14)]), [5, 6]);
  assert.deepEqual(left([house(1, {}, 0, 0, 20, 10), house(2, {}, 1, 1, 9, 9)], [], new Set(["w2"])), [1, 2]);
});

test("trees stand closest around the sights, and a tenth of them stays at the edge of the map", () => {
  assert.equal(shareAt(0, 1.2), 1);
  assert.ok(shareAt(900, 1.2) > shareAt(1800, 1.2));
  assert.equal(shareAt(9000, 0.9), 0.1);
});

test("a flat section that a mapper drew already with the same height isn't drawn again", () => {
  const ring = (w, s, e, n) => [[s, w], [s, e], [n, e], [n, w], [s, w]].map(([a, b]) => ({ lat: 51.05 + a / 1e4, lon: 13.73 + b / 1e4 })), section = (tags, ...box) => ({ id: 1, tags, geometry: ring(...box) });
  const gallery = { type: "relation", id: 9, tags: { "building:part": "yes", height: "9" }, members: [{ role: "outer", geometry: ring(0, 0, 20, 20) }, { role: "inner", geometry: ring(5, 5, 15, 15) }] };
  const again = section({ height: "9.2" }, 0, 0, 4, 20), higher = section({ height: "12" }, 0, 0, 4, 20), roof = section({ height: "9", "roof:shape": "skillion" }, 0, 0, 4, 20), inHole = section({ height: "9" }, 6, 6, 14, 14), beside = section({ height: "9" }, 18, 0, 40, 20);
  assert.deepEqual(onlyOnce([gallery], [again, higher, roof, inHole, beside]), [higher, roof, inHole, beside]);
  assert.deepEqual(onlyOnce([], [again]), [again]);
  // Its several rings get the stone and the windows too.
  oldFronts([{ type: "relation", id: 4283218, tags: {}, members: [{ role: "outer", geometry: ring(-1, -1, 21, 21) }] }], [gallery]);
  assert.deepEqual([gallery.tags.windows, gallery.tags["building:material"]], ["separate", "sandstone"]);
});

test("the galleries of the Zwinger end where the model of its gate begins", () => {
  // Meters from the moat to the courtyard, and along the moat, turned by 31 degrees around the gate.
  const at = ([x, y]) => { const a = (31 * Math.PI) / 180, [lon, lat] = fromGrid(411_197.5 + x * Math.cos(a) - y * Math.sin(a), 5_656_448.5 + x * Math.sin(a) + y * Math.cos(a)); return { lat, lon }; };
  const part = (...ring) => ({ type: "way", id: 5, tags: { "building:part": "yes", height: "9" }, geometry: [...ring, ring[0]].map(at) });
  const galleries = part([-5, -70], [60, -70], [60, -60], [5, -60], [5, 0], [5, 60], [60, 60], [60, 70], [-5, 70], [-5, 10], [-5, -10]), beside = part([20, 0], [30, 0], [30, 10], [20, 10]);
  const left = openGate([galleries, beside]), along = left.map((q) => q.geometry.map((p) => { const [e, n] = toGrid(p.lat, p.lon), a = (31 * Math.PI) / 180; return Math.round((n - 5_656_448.5) * Math.cos(a) - (e - 411_197.5) * Math.sin(a)); }));
  assert.deepEqual(along.map((y) => [Math.min(...y), Math.max(...y)]).sort((p, q) => p[0] - q[0]), [[-70, -50], [49, 70]]);
  assert.ok(left.every((q) => q.tags.height === "9" && q.geometry[0].lat === q.geometry.at(-1).lat));
  assert.deepEqual([galleries.tags["building:part"], beside.tags["building:part"]], ["no", "yes"]);
  // The terrace under one half of the gallery, which ends before the gate.
  assert.equal(openGate([part([-6, -70], [40, -70], [40, -60], [4, -60], [4, -12], [-6, -12])]).length, 1);
  assert.deepEqual(openGate([part([-20, -90], [70, -90], [70, -80], [-20, -80])]), []);
});

test("the castle's tower ends in a thin spire instead of a wide box", () => {
  const box = { type: "way", id: 23057821, tags: { height: "100.27", "roof:shape": "pyramidal" } }, other = { type: "way", id: 1, tags: { height: "9" } }, [spire] = towers([box, other]);
  assert.equal(box.tags.height, "77");
  assert.equal(other.tags.height, "9");
  assert.equal(spire.tags.height, "100.27");
  assert.equal(spire.geometry.length, 9);
  assert.deepEqual(spire.geometry[0], spire.geometry[8]);
});

/** A square outline around a spot of the map, `wide` meters on each side. */
const squareOf = (wide, lat = 51.05, lon = 13.755) => { const a = wide / 2 / 111_320, b = a / Math.cos((lat * Math.PI) / 180); return [[-1, -1], [-1, 1], [1, 1], [1, -1], [-1, -1]].map(([y, x]) => ({ lat: lat + y * a, lon: lon + x * b })); };

test("a height far above what stood there in 2024 comes down, and small sheds stay low", () => {
  const made = [], tagsAfter = (tags, wide, over, more = {}) => { const b = { type: "way", id: 1, tags: { ...tags }, geometry: squareOf(wide), ...more }; fitted([b], made, over, { before: new Map(more.mapped ? [[b, tags.height]] : []) }); return b; }, height = (...all) => tagsAfter(...all).tags.height;
  // A carport, a greenhouse and a shed without a height, one of them under a tree.
  assert.equal(height({ building: "carport" }, 8, () => 2.8), "2.8");
  assert.equal(height({ building: "greenhouse" }, 20, () => 3.1), "3.1");
  assert.equal(height({ building: "shed" }, 5, () => 9), "4.5");
  assert.equal(height({ building: "yes" }, 5, () => 3.3), "3.3");
  assert.equal(height({ building: "yes" }, 5, () => 29), "4.5");
  assert.equal(height({ building: "yes", man_made: "storage_tank" }, 5, () => 29), "29.0");
  // A plot with one house on a third of it.
  assert.equal(height({ building: "yes" }, 40, (e) => (e < toGrid(51.05, 13.755)[0] - 7 ? 13 : 0)), undefined);
  // The survey's 21 m for a shed, and 23.6 m for a house beside a taller one.
  assert.equal(height({ building: "shed", height: "20.8" }, 5, () => 4), "4.0");
  assert.equal(height({ building: "yes", height: "23.6" }, 22, () => 9.2), "9.2");
  // The house next door is no reason for a high garage.
  assert.equal(height({ building: "garage", height: "9" }, 8, (e) => (e > toGrid(51.05, 13.755)[0] + 4.2 ? 12 : 2.6)), "2.6");
  // A measured roof comes down with its building.
  const chapel = tagsAfter({ building: "chapel", height: "17" }, 8, () => 5.2, { official: { eaves: 4, rise: 13, shape: 5 } });
  assert.deepEqual([chapel.tags.height, chapel.official.eaves + chapel.official.rise, chapel.official.rise], ["5.2", 5.2, 2.6]);
  // A hall that is higher than its survey says.
  assert.equal(height({ building: "commercial", height: "4.5" }, 40, () => 12), "12.0");
  // What a mapper wrote, a height that fits, and a new building stay.
  assert.equal(height({ building: "yes", height: "23.6" }, 22, () => 9.2, { mapped: true }), "23.6");
  assert.equal(height({ building: "yes", height: "10.5" }, 22, () => 9.2), "10.5");
  assert.equal(height({ building: "yes", height: "20" }, 22, () => 0), "20");
  assert.equal(height({ building: "apartments" }, 22, () => 0), undefined);
  // A garage that nobody had built in 2024 has one floor.
  assert.deepEqual(tagsAfter({ building: "garage" }, 5, () => 0).tags, { building: "garage", "building:levels": "1" });
});

test("a section of the survey comes down to what stands there, and one with nothing under it goes", () => {
  const [e0] = toGrid(51.05, 13.755), section = (id, height, lon) => ({ id, tags: { height, "roof:shape": "skillion", "roof:height": "15" }, geometry: squareOf(6, 51.05, lon) });
  const house = { type: "way", id: 7, tags: { building: "yes", height: "12" }, geometry: squareOf(40) }, right = section(7000, "11", 13.755), high = section(7001, "19", 13.7551), gone = section(7002, "19", 13.75475), made = [right, high, gone];
  assert.equal(fitted([house], made, (e) => (e < e0 - 10 ? 0 : 10)), 1);
  assert.deepEqual(made, [right, high]);
  assert.deepEqual([right.tags.height, high.tags.height, high.tags["roof:height"]], ["11", "10.0", "5.0"]);
  const kept = section(7001, "19", 13.7551); fitted([house], [kept], () => 10, { keep: new Set(["w7"]) });
  assert.equal(kept.tags.height, "19");
});

test("a steep roof on an outline with many corners keeps the height of its ridge", () => {
  // A house with a bay on one side, which leaves no room for a roof 11 m high.
  const at = (x, y) => ({ lat: 51.05 + y / 111_320, lon: 13.755 + x / (111_320 * Math.cos((51.05 * Math.PI) / 180)) }), outline = [[0, 0], [14, 0], [14, 5], [17, 5], [17, 9], [14, 9], [14, 14], [0, 14], [0, 0]].map((c) => at(...c));
  const house = () => ({ type: "way", id: 3, tags: { building: "house", height: "15.5" }, geometry: outline, official: { eaves: 4.5, rise: 11, shape: 5, lowered: true } }), steep = house(), low = { ...house(), official: { eaves: 14, rise: 1.5, shape: 5, lowered: true } };
  assert.equal(ridges([steep], () => 12, [51.05, 13.755]), 1);
  assert.ok(steep.official.rise < 11 && Math.abs(steep.official.eaves + steep.official.rise - 15.5) < 1e-9, JSON.stringify(steep.official));
  assert.equal(ridges([low], () => 12, [51.05, 13.755]), 0);
  // The builder would draw the wall of a garage 3 m high, and its roof on top of that.
  const garage = { ...house(), tags: { building: "garage", height: "2.5" }, official: { eaves: 0.3, rise: 8.5, shape: 3, lowered: true, color: "#9c9c9c" } }, hut = { ...garage, tags: { height: "6" } };
  ridges([garage, hut], () => 2.5, [51.05, 13.755]);
  assert.deepEqual([garage.official, garage.tags["roof:colour"], hut.official.eaves, hut.official.rise], [undefined, "#9c9c9c", 3, 3]);
});

test("an outline that the map draws as several lines is one", () => {
  const [a, b, c, d] = squareOf(40), yard = squareOf(10), house = { type: "relation", id: 1, tags: { building: "yes", height: "4.5" }, members: [{ type: "way", role: "outer", geometry: [a, b, c] }, { type: "way", role: "inner", geometry: yard }, { type: "way", role: "outer", geometry: [a, d, c] }] }, plain = { type: "relation", id: 2, members: [{ type: "way", role: "outer", geometry: yard }] };
  joinedUp([house, plain, { type: "way", id: 3, geometry: yard }]);
  assert.deepEqual(house.members.map((m) => [m.role, m.geometry.length]), [["outer", 5], ["inner", 5]]);
  assert.equal(plain.members[0].geometry, yard);
  fitted([house], [], () => 12);
  assert.equal(house.tags.height, "12.0");
});

test("a low section under a raised one keeps the height that its mapper gave it", () => {
  const part = (id, tags, wide) => ({ type: "way", id, tags: { "building:part": "yes", ...tags }, geometry: squareOf(wide) }), floor = part(1, { height: "4.5" }, 30), roof = part(2, { height: "19.3", min_height: "17.2" }, 40), alone = part(3, { height: "4.5" }, 30);
  assert.deepEqual(lowSections([floor, roof]), [[floor, "4.5"]]);
  assert.deepEqual(lowSections([alone]), []);
});

test("a block in the open ground floor of a high-rise is no second building", () => {
  const house = (id, tags, wide) => ({ type: "way", id, tags: { building: "apartments", ...tags }, geometry: squareOf(wide) }), left = (...list) => { withoutDoubles(list); return list.map((b) => b.id); };
  assert.deepEqual(left(house(1, { height: "45", min_height: "5.8" }, 30), house(2, { height: "22" }, 29)), [1]);
  // A kiosk that ends below it stays, and so does the raised one inside a bigger block.
  assert.deepEqual(left(house(1, { height: "45", min_height: "5.8" }, 30), house(2, { height: "4" }, 20)), [1, 2]);
  assert.deepEqual(left(house(1, { height: "45", min_height: "5.8" }, 20), house(2, { height: "22" }, 40)), [1, 2]);
  // The same as a relation, whose outline has another name, and no height at all.
  assert.deepEqual(left(house(1, { height: "45", min_height: "5.8" }, 30), { type: "relation", id: 2, tags: { type: "building", building: "apartments" }, members: [{ role: "outline", geometry: squareOf(29) }] }), [1]);
});

test("a building counts as high as its highest section, and equally high ones overlap at three quarters", () => {
  const box = (id, tags, w, e) => ({ type: "way", id, tags: { building: "yes", ...tags }, geometry: [[0, w], [0, e], [10, e], [10, w], [0, w]].map(([a, b]) => ({ lat: 51.05 + a / 1e4, lon: 13.73 + b / 1e4 })) }), left = (list, made) => { withoutDoubles(list, made); return list.map((b) => b.id); };
  assert.deepEqual(left([box(1, { height: "20" }, 0, 20), box(2, { height: "23" }, 2, 8)], [{ id: 1000, tags: { height: "23" } }]), [1]);
  assert.deepEqual(left([box(1, { height: "20" }, 0, 20), box(2, { height: "23" }, 2, 8)], []), [1, 2]);
  const plain = box(1, { height: "21.5" }, 0, 20); assert.deepEqual(left([plain, box(2, { height: "21.4", name: "School" }, 12, 22)]), [1]);
  assert.equal(plain.tags.name, "School");
  assert.deepEqual(left([box(1, { height: "12" }, 0, 20), box(2, { height: "9" }, 12, 22)]), [1, 2]);
});

test("a building whose section covers the one next door is drawn by its own outline", () => {
  const house = (id, w, e) => ({ type: "way", id, tags: { building: "yes" }, geometry: ring(w, e) }), ring = (w, e) => [[0, w], [0, e], [4, e], [4, w], [0, w]].map(([a, b]) => ({ lat: 51.05 + a / 1e4, lon: 13.73 + b / 1e4 })), one = (id, w, e) => ({ id, tags: { height: "23" }, geometry: ring(w, e) });
  const [wide, small, fits] = [one(1000, 0, 9), one(1001, 0, 1), one(2000, 6, 10)];
  const first = house(1, 0, 6); assert.deepEqual(ownGround([first, house(2, 6, 10)], [wide, small, fits]), [fits]);
  assert.equal(first.tags.height, "23.0");
  const known = house(1, 0, 6); known.tags.height = "9"; ownGround([known, house(2, 6, 10)], [wide]); assert.equal(known.tags.height, "9");
  // Nothing stands on the rest of it, or only a sliver lies next door.
  assert.deepEqual(ownGround([house(1, 0, 6)], [wide]), [wide]);
  const sliver = one(1000, 0, 7); assert.deepEqual(ownGround([house(1, 0, 6), house(2, 6, 10)], [sliver]), [sliver]);
});

test("a wall in the front of a taller section moves into it", () => {
  const box = (w, s, e, n) => [[s, w], [s, e], [n, e], [n, w], [s, w]].map(([y, x]) => ({ lat: 51.05 + y / 111_320, lon: 13.73 + x / 70_000 })), part = (id, height, geometry, tags = {}) => ({ type: "way", id, tags: { "building:part": "yes", height: String(height), ...tags }, geometry });
  const metres = (q) => { const y = q.geometry.map((p) => (p.lat - 51.05) * 111_320), x = q.geometry.map((p) => (p.lon - 13.73) * 70_000); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)].map((v) => Math.round(v * 2) / 2); };
  const gallery = { type: "relation", id: 1, tags: { "building:part": "yes", height: "25" }, members: [{ type: "way", role: "outer", geometry: box(0, 0, 60, 20) }] };
  // One runs along its front and on past its end, one is the wall under a roof, and three only touch it, hang over it or are taller.
  const [hall, slope, beside, roof, tower] = [part(2, 17, box(30, 0, 90, 20)), part(3, 27, box(0, 0, 60, 10), { "roof:shape": "gabled", "roof:height": "3" }), part(4, 9, box(0, 20, 60, 30)), part(5, 28, box(10, 0, 60, 20), { min_height: "25" }), part(6, 40, box(0, -10, 10, 0))];
  assert.equal(tuckedIn([gallery, hall, slope, beside, roof, tower]), 2);
  assert.deepEqual([beside, roof, tower].map(metres), [[0, 20, 60, 30], [10, 0, 60, 20], [0, -10, 10, 0]]);
  assert.deepEqual(metres(hall).slice(2), [90, 20]);
  const [w, s, e, n] = metres(slope); assert.ok(w >= 0.5 && s >= 0.5 && e <= 59.5 && n >= 9.5, String([w, s, e, n]));
  assert.equal(slope.geometry.length, 5);
  // A terrace with a courtyard that starts below the ground.
  const terrace = { type: "relation", id: 7, tags: { "building:part": "yes", height: "1.5", min_height: "-3" }, members: [{ type: "way", role: "outer", geometry: box(0, 0, 60, 20) }, { type: "way", role: "inner", geometry: box(20, 5, 40, 15) }] };
  assert.equal(tuckedIn([gallery, terrace]), 1);
  assert.deepEqual(metres(terrace.members[1]), [20, 5, 40, 15]);
  const [left, , right] = metres(terrace.members[0]); assert.ok(left >= 0.5 && right <= 59.5);
});

test("a section that the survey or a mapper has twice is drawn once", () => {
  const ring = (w, e) => [[0, w], [0, e], [20, e], [20, w], [0, w]].map(([a, b]) => ({ lat: 51.05 + a / 1e4, lon: 13.73 + b / 1e4 })), one = (id, tags, w, e) => ({ type: "way", id, tags, geometry: ring(w, e) });
  const [a, b, c] = [one(1000, { height: "19.2" }, 0, 20), one(1001, { height: "19.2" }, 0, 20), one(1002, { height: "14" }, 0, 20)];
  assert.deepEqual(onlyOnce([], [a, b, c]), [a, c]);
  const slope = (id, turn) => one(id, { height: "12", "roof:shape": "skillion", "roof:height": "4", "roof:direction": turn }, 0, 9), [d, e, f] = [slope(1, "90"), slope(2, "90"), slope(3, "270")];
  assert.deepEqual(onlyOnce([], [d, e, f]), [d, f]);
  const part = (id, more, w, e2) => one(id, { "building:part": "yes", height: "25", ...more }, w, e2), [whole, inner, low, hung] = [part(1, {}, 0, 20), part(2, {}, 1, 12), part(3, { height: "9" }, 1, 12), part(4, { min_height: "20" }, -30, 40)];
  onlyOnce([inner, whole, low, hung], []);
  assert.deepEqual([whole, inner, low, hung].map((q) => q.tags["building:part"]), ["yes", "no", "yes", "yes"]);
  const small = part(5, {}, 1, 12), big = one(6000, { height: "25" }, 0, 20); assert.deepEqual(onlyOnce([small], [big]), [big]);
  assert.equal(small.tags["building:part"], "no");
});

test("the Zwinger's moat is level up to its wall, and its courtyard stays level at the walls", () => {
  const at = (x, y) => { const a = (31 * Math.PI) / 180; return [411_197.5 + x * Math.cos(a) - y * Math.sin(a), 5_656_448.5 + x * Math.sin(a) + y * Math.cos(a)]; };
  assert.equal(zwingerAt(...at(-9, 30), 109), 106.7);
  assert.equal(zwingerAt(...at(2, 30), 111.2), 110.6);
  assert.equal(zwingerAt(...at(60, 47), 113.7), 110.7);
  assert.equal(zwingerAt(...at(60, 0), 110.3), 110.3);
  assert.equal(zwingerAt(...at(11, 30), 109.9), 110.6);
  assert.ok(Math.abs(zwingerAt(...at(16, 30), 109.9) - 110.25) < 0.01);
  // The far bank, and the hill of the Wallpavillon.
  assert.equal(zwingerAt(...at(-33, 0), 109), 109);
  assert.equal(zwingerAt(...at(20, 80), 117.4), 117.4);
  assert.equal(zwingerAt(...at(2, 30), undefined), undefined);
});

test("two heights without a source come from the surface model", () => {
  const list = [{ type: "way", id: 19072130, tags: { height: "39", "roof:height": "15" } }, { type: "way", id: 1, tags: { height: "39" } }];
  assert.deepEqual(measured(list).map((b) => [b.tags.height, b.tags["roof:height"]]), [["34.7", "10.7"], ["39", undefined]]);
});

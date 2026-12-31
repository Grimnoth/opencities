import assert from "node:assert/strict";
import { test } from "node:test";
import { addMeasured, ashore, lowerGround, missingFrom, onlyRoofs, readSheet, sheetsFor, topsFrom, wholeSheet } from "../src/builder/spain.mjs";

/** A sheet of whole meters in strips of two rows, as the mapping agency sends it. Its northwest corner is at 234000, 4142000. */
function sheet(rows, cell = 2.5) {
  const w = rows[0].length, h = rows.length, strips = Math.ceil(h / 2), tags = [[256, 3, 1, w], [257, 3, 1, h], [258, 3, 1, 16], [259, 3, 1, 1], [273, 4, strips, 200], [278, 3, 1, 2], [279, 4, strips, 260], [339, 3, 1, 2], [33550, 12, 3, 320], [33922, 12, 6, 344]];
  const b = Buffer.alloc(400 + w * h * 2);
  b.write("II", 0, "latin1"); b.writeUInt16LE(42, 2); b.writeUInt32LE(8, 4); b.writeUInt16LE(tags.length, 8);
  tags.forEach(([tag, kind, count, v], i) => { const at = 10 + i * 12; b.writeUInt16LE(tag, at); b.writeUInt16LE(kind, at + 2); b.writeUInt32LE(count, at + 4); if (kind === 3) b.writeUInt16LE(v, at + 8); else b.writeUInt32LE(count === 1 ? 400 : v, at + 8); });
  for (let s = 0; s < strips; s++) { b.writeUInt32LE(400 + s * w * 4, 200 + s * 4); b.writeUInt32LE(w * 4, 260 + s * 4); }
  [cell, cell, 0].forEach((v, i) => b.writeDoubleLE(v, 320 + i * 8));
  [0, 0, 0, 234000, 4142000, 0].forEach((v, i) => b.writeDoubleLE(v, 344 + i * 8));
  rows.flat().forEach((v, i) => b.writeInt16LE(v, 400 + i * 2));
  return b;
}
const field = (w, h, paint) => Array.from({ length: h }, (_, r) => Array.from({ length: w }, (_, c) => paint(c, r)));
/** A building of the map over cells c0 to c1 and r0 to r1 of a sheet, without the last ones. */
const house = (tops, [c0, r0, c1, r1], tags = {}) => { const ring = [[c0, r0], [c1, r0], [c1, r1], [c0, r1], [c0, r0]].map(([c, r]) => tops.spot(234000 + c * 2.5, 4142000 - r * 2.5)); return { type: "way", id: 1, tags: { building: "yes", ...tags }, geometry: ring.map(([lon, lat]) => ({ lon, lat })) }; };

test("a sheet of building heights, with its place on the ground", () => {
  const s = readSheet(sheet([[0, 5, 6], [7, 8, 9], [1, 2, 3]]));
  assert.deepEqual([s.width, s.height, s.cell, s.west, s.north], [3, 3, 2.5, 234000, 4142000]);
  assert.deepEqual([...s.up], [0, 5, 6, 7, 8, 9, 1, 2, 3]);
  assert.throws(() => readSheet(Buffer.from("<html>an error page</html>")), /another form/);
});

test("the sheets that cover a box, 2 km wide, on the one grid of the whole country", () => {
  assert.deepEqual(sheetsFor([37.38, -5.993, 37.381, -5.992]), [[234000, 4140000]]);
  // Girona and Vigo lie in zones 31 and 29, but the service counts their meters in zone 30 too.
  assert.deepEqual(sheetsFor([41.985, 2.82, 41.986, 2.821]), [[982000, 4664000]]);
  assert.deepEqual(sheetsFor([42.235, -8.715, 42.236, -8.714]), [[28000, 4690000]]);
});

test("a sheet that was cut off on its way isn't whole, wherever it was cut", () => {
  const b = sheet(field(8, 8, () => 5));
  assert.equal(wholeSheet(b), true);
  for (const size of [0, 2, 9, 60, 330, 402, b.length >> 1, b.length - 1]) assert.equal(wholeSheet(b.subarray(0, size)), false, `${size} of ${b.length} bytes`);
});

test("a building without a height gets the one measured inside its outline", () => {
  const tops = topsFrom([readSheet(sheet(field(40, 40, (c, r) => (c >= 10 && c < 20 && r >= 10 && r < 20 ? 12 : 0))))]), b = house(tops, [10, 10, 20, 20]);
  assert.equal(addMeasured([b], tops), 1);
  assert.equal(b.tags.height, "12");
});

test("a measured height is better than counted floors, but not where the building is newer than the flight", () => {
  const tops = topsFrom([readSheet(sheet(field(40, 40, () => 14)))]);
  const old = house(tops, [10, 10, 20, 20], { "building:levels": "4" }), tower = house(tops, [10, 10, 20, 20], { "building:levels": "20" }), dated = house(tops, [10, 10, 20, 20], { start_date: "2019" }), said = house(tops, [10, 10, 20, 20], { height: "13.2" });
  assert.equal(addMeasured([old, tower, dated, said], tops), 1);
  assert.deepEqual([old, tower, dated, said].map((b) => b.tags.height), ["14", undefined, undefined, "13.2"]);
});

test("a building that the survey saw as empty ground stays without a height", () => {
  const tops = topsFrom([readSheet(sheet(field(40, 40, () => 0)))]), b = house(tops, [10, 10, 20, 20]);
  assert.equal(addMeasured([b], tops), 0);
  assert.equal(b.tags.height, undefined);
});

test("a building that the map lacks gets an outline and a height, and one that it has doesn't", () => {
  const tops = topsFrom([readSheet(sheet(field(60, 40, (c, r) => (r >= 10 && r < 20 && c >= 5 && c < 15 ? 9 : r >= 10 && r < 22 && c >= 30 && c < 50 ? 7 : 0))))]);
  const found = missingFrom(tops, [house(tops, [5, 10, 15, 20])]);
  assert.equal(found.length, 1);
  const [{ ring, m, main }] = found, xy = ring.map((p) => tops.flat(p));
  assert.equal(m, 7);
  assert.equal(main, true);
  assert.ok(ring.length >= 4 && ring.length <= 6, `${ring.length} corners`);
  const span = [0, 1].map((k) => Math.max(...xy.map((p) => p[k])) - Math.min(...xy.map((p) => p[k])));
  assert.ok(Math.abs(span[0] - 50) < 1 && Math.abs(span[1] - 30) < 1, `${span}`);
});

test("the edge of a building that the map draws a little smaller is no building of its own", () => {
  const tops = topsFrom([readSheet(sheet(field(60, 40, (c, r) => (r >= 8 && r < 30 && c >= 8 && c < 40 ? 9 : 0))))]);
  assert.deepEqual(missingFrom(tops, [house(tops, [10, 10, 38, 28])]), []);
});

test("sheds under 60 square meters and tents of a fair are left out", () => {
  const tops = topsFrom([readSheet(sheet(field(60, 40, (c, r) => (r >= 10 && r < 13 && c >= 5 && c < 8 ? 4 : r >= 10 && r < 20 && c >= 30 && c < 40 ? 4 : 0))))]);
  assert.deepEqual(missingFrom(tops, [house(tops, [30, 10, 40, 20], { building: "tent", temporary: "yes" })]), []);
});

test("Seville leaves out the tents of its April Fair, and nothing else", async () => {
  const { default: seville } = await import("../src/builder/cities/es-seville.mjs");
  const { isUndrawn } = await import("../src/builder/undrawn.mjs");
  assert.equal(typeof seville.roofs, "function");
  const { withoutFair } = await import("../src/builder/cities/es-seville.mjs");
  const list = [{ tags: { building: "tent", temporary: "yes" } }, { tags: { building: "tent" } }, { tags: { building: "yes" } }];
  withoutFair(list);
  assert.deepEqual(list.map((b) => isUndrawn(b.tags)), [true, false, false]);
});

test("a boat or a bridge that the survey took for a building is left out, and a house on an island isn't", () => {
  const at = ([x0, y0, x1, y1]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [-6 + x / 1e4, 37 + y / 1e4]), line = (r) => [...r, r[0]].map(([lon, lat]) => ({ lon, lat }));
  const boat = { ring: at([10, 10, 12, 12]) }, onIsland = { ring: at([50, 50, 52, 52]) }, onLand = { ring: at([200, 60, 203, 62]) }, onRoad = { ring: at([300, 10, 303, 12]) };
  const ground = [
    { type: "relation", tags: { natural: "water" }, members: [{ type: "way", role: "outer", geometry: line(at([0, 0, 100, 100])) }, { type: "way", role: "inner", geometry: line(at([40, 40, 60, 60])) }] },
    { type: "way", tags: { highway: "primary", bridge: "yes" }, geometry: [{ lon: -5.971, lat: 37.0011 }, { lon: -5.968, lat: 37.0011 }] },
    { type: "way", tags: { highway: "primary" }, geometry: [{ lon: -5.981, lat: 37.0061 }, { lon: -5.978, lat: 37.0061 }] },
  ];
  assert.deepEqual(ashore([boat, onIsland, onLand, onRoad], ground), [onIsland, onLand]);
});

test("Seville draws the Giralda from its six bodies, and the Plaza de España in brick", async () => {
  const { dressed } = await import("../src/builder/cities/es-seville.mjs");
  const spot = (lat, lon) => [{ lat, lon }], whole = { type: "way", id: 310065910, tags: { "building:part": "cathedral", height: "87.00" }, geometry: spot(37.3862, -5.9925) }, body = { type: "way", id: 378015533, tags: { "building:part": "yes" }, geometry: spot(37.3862, -5.9925) };
  const tower = { type: "way", id: 442264001, tags: { "building:part": "yes" }, geometry: spot(37.3779, -5.988) }, gray = { type: "way", id: 2, tags: { "building:part": "yes", "building:colour": "#eeeeee" }, geometry: spot(37.3779, -5.988) };
  const wing = { type: "relation", id: 3, tags: { "building:part": "yes", "roof:colour": "#C3707E" }, members: [{ type: "way", role: "outer", geometry: spot(37.377, -5.986) }] };
  dressed([whole, body, tower, gray, wing]);
  assert.deepEqual([wing.tags["building:colour"], wing.tags["roof:colour"]], ["#c39a80", "#b5735c"]);
  assert.deepEqual([whole, body].map((p) => p.tags["building:part"]), ["no", "yes"]);
  assert.deepEqual([body, tower, gray].map((p) => p.tags["building:colour"]), [undefined, "#c39a80", "#eeeeee"]);
});

test("the walls and towers of Málaga's castles aren't added as houses, and the houses beside them are", async () => {
  const { outsideWalls } = await import("../src/builder/cities/es-malaga.mjs");
  const house = (lat, lon) => ({ m: 9, ring: [[lon - 5e-5, lat - 5e-5], [lon + 5e-5, lat - 5e-5], [lon + 5e-5, lat + 5e-5], [lon - 5e-5, lat + 5e-5]] });
  const keep = house(36.71931, -4.4201), hotel = house(36.7228, -4.4108);
  // The keep of the Alcazaba, the long walls up the hill, and the northern gate of Gibralfaro
  const walls = [house(36.72155, -4.41515), house(36.7224, -4.4137), house(36.7239, -4.4110)];
  assert.deepEqual(outsideWalls([walls[0], keep, walls[1], hotel, walls[2]]), [keep, hotel]);
});

test("what stands in any water that the map draws is left out, by how much of it is wet", () => {
  const at = ([x0, y0, x1, y1]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [-6 + x / 1e4, 37 + y / 1e4]), way = (r, tags) => ({ type: "way", tags, geometry: [...at(r), at(r)[0]].map(([lon, lat]) => ({ lon, lat })) });
  const ground = [way([0, 0, 40, 40], { waterway: "dock" }), way([100, 0, 110, 10], { leisure: "swimming_pool" }), way([200, 0, 210, 10], { leisure: "swimming_pool", location: "indoor" }), way([300, 0, 340, 40], { natural: "water", intermittent: "yes" }), way([400, 0, 440, 40], { natural: "water" })];
  const pontoon = { ring: at([10, 10, 20, 12]) }, tent = { ring: at([99, 0, 110, 11]) }, baths = { ring: at([199, 0, 211, 11]) }, drySpell = { ring: at([310, 10, 320, 20]) };
  // Many corners on the bank and few in the water, and the other way round.
  const mostlyWet = { ring: [...at([398, 0, 430, 20]), ...[18, 16, 14, 12, 10, 8, 6, 4, 2].map((y) => [-6 + 398 / 1e4, 37 + y / 1e4])] }, mostlyDry = { ring: at([360, 0, 410, 20]) };
  assert.deepEqual(ashore([pontoon, tent, baths, drySpell, mostlyWet, mostlyDry], ground), [baths, drySpell, mostlyDry]);
});

test("a ship in the harbor is left out, because the sea has only a coastline on the map", () => {
  const box = [36.98, -6.02, 37.02, -5.98], at = ([x0, y0, x1, y1]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [-6 + x / 1e4, 37 + y / 1e4]), way = (points, tags) => ({ type: "way", tags, geometry: points.map(([lon, lat]) => ({ lon, lat })) }), closed = (r) => [...at(r), at(r)[0]];
  // Land lies on the left of a coastline: north of the first one, and inside the island.
  const coast = [way([[-6.05, 37], [-6, 37]], { natural: "coastline" }), way([[-6, 37], [-5.95, 37]], { natural: "coastline" }), way(closed([50, -80, 80, -50]), { natural: "coastline" })];
  const pier = way(closed([-60, -40, -40, 0]), { man_made: "pier" });
  const ship = { ring: at([0, -40, 4, -10]) }, house = { ring: at([0, 10, 4, 14]) }, quay = { ring: at([10, -2, 14, 6]) }, islander = { ring: at([60, -70, 64, -66]) }, onPier = { ring: at([-55, -30, -45, -10]) };
  assert.deepEqual(ashore([ship, house, quay, islander, onPier], [...coast, pier], box), [house, quay, islander, onPier]);
  // A pier can also be a bent line, and the water inside its bend stays water.
  const bent = way([[-6 - 5 / 1e4, 37 - 50 / 1e4], [-6 - 5 / 1e4, 37 - 5 / 1e4], [-6 + 10 / 1e4, 37 - 5 / 1e4], [-6 + 10 / 1e4, 37 - 50 / 1e4]], { man_made: "pier" });
  assert.deepEqual(ashore([ship, house], [...coast, bent], box), [house]);
  // A coast that never reaches the map says nothing about it.
  assert.deepEqual(ashore([ship, house], [way([[-6.05, 36.9], [-5.95, 36.9]], { natural: "coastline" })], box), [ship, house]);
});

test("large sheds in Málaga whose roofs stayed in the bare ground stand on the ground around them", async () => {
  const { default: malaga } = await import("../src/builder/cities/es-malaga.mjs");
  const center = [36.7072, -4.4204], half = 640, cell = 16, across = (2 * half) / cell + 1;
  // A gentle slope, with the roof of w808778958 on it as a table 13 m high, and a real hill 500 m away.
  const spot = (k) => [(k % across) * cell - half, half - Math.floor(k / across) * cell], slope = ([x]) => 5 + x / 100, shed = ([x, y]) => Math.abs(x) < 40 && Math.abs(y) < 62, hill = ([x, y]) => Math.max(0, 30 - Math.hypot(x + 500, y) / 4);
  const up = Array.from({ length: across * across }, (_, k) => slope(spot(k)) + (shed(spot(k)) ? 13 : 0) + hill(spot(k)));
  const out = malaga.settle(up, across, half, center);
  out.forEach((v, k) => {
    const q = spot(k);
    if (Math.hypot(...q) < 100) assert.ok(Math.abs(v - slope(q)) < 2, `${q}: ${v} on ground of ${slope(q)}`);
    if (Math.hypot(...q) > 300) assert.ok(Math.abs(v - up[k]) < 1e-6, `${q}: ${v}, not ${up[k]}`);
  });
});

test("rooms on a roof stand on the measured roof, not on the floors that the map counts", async () => {
  const { onRoofs } = await import("../src/builder/spain.mjs");
  const box = (tags, [x0, y0, x1, y1]) => ({ type: "way", tags, geometry: [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => ({ lon: -4 + x / 1e4, lat: 36 + y / 1e4 })) });
  // Ten floors measured at 29 m, and a base of three floors with a tower on it.
  const flats = { ...box({ building: "apartments", "building:levels": "10", height: "29" }, [0, 0, 4, 4]), middle: true }, base = { ...box({ building: "yes", "building:levels": "3", height: "9" }, [10, 0, 16, 6]), middle: true }, known = box({ building: "yes", "building:levels": "10", height: "29" }, [20, 0, 24, 4]);
  const part = (levels, min, at, more) => box({ "building:part": "yes", "building:levels": String(levels), ...(min && { "building:min_level": String(min) }), ...more }, at);
  const room = part(11, 10, [1, 1, 2, 2]), tank = part(12, 11, [1.2, 1.2, 1.8, 1.8]), tower = part(12, 0, [11, 1, 14, 4]), above = part(13, 12, [12, 2, 13, 3]), said = part(11, 10, [2.5, 2.5, 3.5, 3.5], { min_height: "33", height: "36" }), other = part(11, 10, [21, 1, 22, 2]);
  const keep = [tower, above, said, other].map((p) => ({ ...p.tags }));
  onRoofs([tank, room, tower, above, said, other], [flats, base, known]);
  assert.equal(parseFloat(room.tags.min_height), 29);
  assert.ok(Math.abs(room.tags.height - 33) < 0.1);
  assert.equal(tank.tags.min_height, room.tags.height);
  // A tower keeps its own top, and so do a height that the map gives and a building that wasn't measured here.
  assert.deepEqual([tower, above, said, other].map((p) => p.tags), keep);
});

test("ground that stands on a forgotten roof comes down to the agency's own model, and hills keep theirs", () => {
  // A plain at 8 m, with a hill from the 30th column on, in cells of 5 m.
  const own = topsFrom([readSheet(sheet(field(60, 40, (c) => (c < 30 ? 8 : 8 + (c - 30) * 2)), 5))]), spot = (c, r) => own.spot(234000 + c * 5, 4142000 - r * 5);
  const scan = (lat, lon) => { const [x] = own.flat([lon, lat]), c = (x - 234000) / 5; return c < 5 ? null : c > 10 && c < 20 ? 21.4 : c < 30 ? 8.3 : 8.7 + (c - 30.5) * 2; }, ground = lowerGround(scan, own);
  const at = (c, r) => { const [lon, lat] = spot(c, r); return ground(lat, lon); };
  assert.ok(Math.abs(at(15, 20) - 8) < 0.01, `under the roof: ${at(15, 20)}`);
  assert.ok(Math.abs(at(25, 20) - 8.3) < 0.01, `on the plain: ${at(25, 20)}`);
  assert.ok(Math.abs(at(45, 20) - 37.7) < 0.01, `on the hill: ${at(45, 20)}`);
  assert.equal(at(2, 20), null, "water stays water");
  // Under a road on a bank, the agency keeps some of the bank. Half a wall would be worse than a whole one.
  const bank = topsFrom([readSheet(sheet(field(60, 40, (c, r) => (c > 27 && c < 33 && r % 6 < 3 ? 40 : 10)), 5))]);
  assert.equal(lowerGround(() => 40, bank)(...spot(30, 22).reverse()), 40, "a bank stays whole");
  const sea = topsFrom([readSheet(sheet(field(60, 40, () => 0), 5))]);
  assert.equal(lowerGround(() => 2.6, sea)(...spot(15, 20).reverse()), 2.6, "a quay stays above the sea");
  // Without a sheet there, the agency says nothing and the scan stays.
  assert.equal(lowerGround(() => 21.4, topsFrom([]))(...spot(15, 20).reverse()), 21.4);
});

test("the agency's ground takes out roofs, not land that was dug or filled between the flights", () => {
  const box = [36.7, -4.45, 36.72, -4.42], kx = 111320 * Math.cos((36.71 * Math.PI) / 180);
  /** A square of 200 m on a side, by meters east and north of the southwest corner. */
  const within = (lat, lon, x, y) => { const [u, v] = [(lon + 4.45) * kx, (lat - 36.7) * 111320]; return u > x && u < x + 200 && v > y && v < y + 200; };
  const scan = (lat, lon) => (lat < 36.7001 ? null : within(lat, lon, 500, 500) ? 30 : 10), low = (lat, lon) => (lat < 36.7001 ? null : within(lat, lon, 1500, 1200) ? -5 : 10);
  const ground = onlyRoofs(scan, low, box), at = (x, y) => ground(36.7 + y / 111320, -4.45 + x / kx);
  assert.equal(at(600, 600), 10, "a roof is taken out");
  assert.equal(at(1600, 1300), 10, "a pit that only the agency has stays out");
  assert.equal(at(1000, 1000), 10);
  assert.equal(at(600, 2), null, "water stays water");
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { PHOTOS, photosAt } from "../src/builder/ground.mjs";
import { heightsFrom, roofsFrom } from "../src/builder/records.mjs";
import { fromUtm, groundUnder, paint, pointsOn, floorsIn, newerBy, readGround, readRoofs, rebuiltAt, riseOf, squaresIn, surveyedAt, tileOf, toUtm, treetopsIn } from "../src/builder/schleswigholstein.mjs";

const surface = (kind, list) => `<bldg:${kind} gml:id="s"><gml:exterior>\n<gml:LinearRing><gml:posList srsDimension="3">${list}</gml:posList></gml:LinearRing></gml:exterior></bldg:${kind}>`;
const house = (m, type) => `<bldg:Building gml:id="a"><bldg:roofType>${type}</bldg:roofType><bldg:measuredHeight uom="urn:adv:uom:m">${m}</bldg:measuredHeight>${surface("RoofSurface", "546000 5937000 11 546010 5937000 11 546010 5937005 15 546000 5937005 15 546000 5937000 11")}${surface("GroundSurface", "546000 5937000 5 546010 5937000 5 546010 5937010 5 546000 5937010 5 546000 5937000 5")}</bldg:Building>`;

// The Roland of Wedel is at 32U 546195 5937457, or 53° 35.036' north and 9° 41.868' east.
test("UTM becomes longitude and latitude", () => {
  const [lon, lat] = fromUtm(546195, 5937457);
  assert.ok(Math.abs(lat - 53.583933) < 2e-5, `${lat}`);
  assert.ok(Math.abs(lon - 9.6978) < 2e-5, `${lon}`);
  assert.deepEqual(fromUtm(500000, 0), [9, 0]);
});

test("a building gives its height, outline and roof", () => {
  const [b, flat, ...rest] = readRoofs(house(10, 3100) + house(10, 1000) + house(1, 3100));
  assert.equal(rest.length, 0);
  assert.equal(b.m, 10);
  assert.equal(b.ring.length, 4);
  assert.equal(b.roof, "gabled");
  assert.equal(b.rise, 4);
  assert.equal(flat.roof, undefined);
});

test("a roof counts only for a building of its own size", () => {
  const pieces = readRoofs(house(10, 3100)), line = [...pieces[0].ring, pieces[0].ring[0]], wide = line.map(([x, y]) => [x + (x - line[0][0]) * 3, y]);
  assert.equal(heightsFrom(pieces)(line), 10);
  assert.equal(roofsFrom(pieces)(line, 10).roof, "gabled");
  assert.equal(roofsFrom(pieces)(wide, 10), null);
  // Bavaria and North Rhine-Westphalia describe a roof by its tags, which `addRoofs` reads.
  assert.equal(roofsFrom(pieces.map((q) => ({ ...q, roof: { "roof:shape": q.roof } })))(line, 10), null);
});

test("the squares around Wedel are found", () => {
  const all = squaresIn([53.541, 9.6395, 53.613, 9.7605]).map(String);
  for (const q of ["542,5939", "546,5937", "550,5935"]) assert.ok(all.includes(q), q);
  assert.ok(all.length < 120, `${all.length}`);
});

test("photos cover Wedel only, with the far shore below", () => {
  assert.equal(photosAt("de", [53.577, 9.7]), PHOTOS.wedel);
  assert.equal(photosAt("de", [48.68, 11.61]), PHOTOS.de);
  assert.equal(photosAt("de", [50.2, 10.08]), null);
  const [south, north] = PHOTOS.wedel.at([9.63, 53.53, 9.76, 53.61], 2048);
  assert.match(south, /niedersachsen/);
  assert.match(north, /gdi-sh.*BBOX=53\.53%2C9\.63%2C53\.61%2C9\.76/);
});

test("roofs take their color from a photo", () => {
  const red = (hex) => parseInt(hex.slice(1, 3), 16) - parseInt(hex.slice(5, 7), 16);
  assert.ok(red(tileOf([150, 95, 78])) > 50, "clay");
  assert.ok(red(tileOf([95, 96, 100])) < 10, "slate");
  const width = 100, height = 100, data = Buffer.alloc(width * height * 3, 98);
  // The house stands in the lower left corner, and only its spot is red.
  for (let j = 88; j < 100; j++) for (let i = 0; i < 12; i++) data.set([150, 95, 78], (j * width + i) * 3);
  const [q] = paint(readRoofs(house(10, 3100)), { data, width, height, channels: 3 }, [546000, 5937000], 100);
  assert.ok(red(q.colour) > 50, q.colour);
});

test("the ground follows the survey's heights under a building, and the world's away from it", () => {
  const floors = floorsIn(house(10, 3100)).flat().map(([e, n, z]) => { const [lon, lat] = fromUtm(e, n); return [lat, lon, z]; }), at = (e, n, world) => { const [lon, lat] = fromUtm(e, n); return groundUnder(floors)(lat, lon, world); };
  assert.ok(floors.length > 4);
  assert.ok(Math.abs(at(546005, 5937005, 0) - 5) < 1e-6);
  // One square of the grid away, over what the survey takes for water, it still carries the whole building.
  assert.ok(Math.abs(at(546027, 5937005, 0) - 5) < 1e-6);
  assert.equal(at(546035, 5937005, 0), undefined);
  const between = at(546038, 5937005, 2);
  assert.ok(between > 2 && between < 5, `${between}`);
  assert.equal(at(546200, 5937005, 2), undefined);
});

test("a house on a slope is no newer than the ground, and one on a new quay is", () => {
  const [points] = floorsIn(house(10, 3100)), slope = ([e]) => 5 + (e - 546000) / 2;
  assert.equal(newerBy(points, slope), 0);
  assert.equal(newerBy(points, () => 5.5), 0);
  assert.equal(newerBy(points, () => 2), 3);
  assert.equal(newerBy(points, () => 9), -4);
  assert.equal(newerBy(points, () => undefined), 0);
});

test("a filled harbor has its new height, and the water beside it keeps its own", () => {
  const places = [{ z: 3.6, ring: [[0, 0], [10, 0], [10, 10], [0, 10]] }];
  assert.equal(rebuiltAt(5, 5, places), 3.6);
  assert.equal(rebuiltAt(15, 5, places), undefined);
});

test("a dike keeps its height between the survey's points, and fades out where the survey ends", () => {
  // Two squares side by side. A dike runs north to south, 450 meters into the first one.
  const line = (e, n) => `${(e + 0.5).toFixed(2)} ${(n + 0.5).toFixed(2)} ${(Math.max(1, 8 - Math.abs(e - 546450) / 3)).toFixed(2)}`, squares = new Map();
  for (const x of [546, 547]) { const rows = []; for (let n = 0; n < 1000; n += 5) for (let e = 0; e < 1000; e += 5) rows.push(line(x * 1000 + e, 5937000 + n)); squares.set(`${x},5937`, readGround(rows.join("\r\n"), x, 5937)); }
  const at = (e, n, world = 3) => surveyedAt(squares, e, n, world);
  assert.ok(Math.abs(at(546450.5, 5937500.5) - 8) < 1e-6);
  assert.ok(Math.abs(at(546453, 5937500) - 8 + 2.5 / 3) < 0.01);
  // Across the seam between the squares.
  assert.ok(Math.abs(at(547000, 5937500) - 1) < 1e-6);
  assert.ok(Math.abs(at(547950, 5937500) - 2) < 1e-6);
  assert.equal(at(548100, 5937500), undefined);
});

test("longitude and latitude become UTM again", () => {
  const [e, n] = toUtm(fromUtm(546195, 5937457));
  assert.ok(Math.hypot(e - 546195, n - 5937457) < 0.01, `${e} ${n}`);
});

test("a stadium in a hollow is level from end to end", () => {
  const p = pointsOn({ at: [100, 200], along: [1, 0], straight: 42, curve: 44, z: 5.5 }), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  assert.ok(p.every((q) => q[2] === 5.5) && p.length > 80);
  assert.deepEqual([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], [14, 186, 156, 244]);
});

test("a sliver near the ground doesn't pull a hall's roof down to it", () => {
  const e = 545000, n = 5936000, side = (y0, y1) => [[0, y0, 10.2], [80, y0, 10.2], [80, y1, 12.4], [0, y1, 12.4], [0, y0, 10.2]].flatMap(([x, y, z]) => [e + x, n + y, z]);
  const porch = [[0, 48, 5.8], [40, 48, 5.8], [40, 52, 10.1], [0, 52, 10.1], [0, 48, 5.8]].flatMap(([x, y, z]) => [e + x, n + y, z]), sliver = [0, 0, 5.2, 3, 0, 5.2, 3, 3, 5.2, 0, 0, 5.2].map((v, i) => v + [e, n, 0][i % 3]);
  assert.ok(Math.abs(riseOf([side(0, 24), side(48, 24), porch, sliver]) - 2.2) < 1e-6);
  assert.equal(riseOf([sliver]), 0);
});

test("a tower's roof that only lets the rain off is flat", () => {
  // The corner of a house rises 4 meters over 5. Here it rises 1.
  const low = (m) => readRoofs(house(m, 3200).replaceAll(" 15 ", " 12 "))[0];
  assert.equal(low(26).roof, undefined);
  assert.equal(low(10).rise, 1);
  assert.equal(readRoofs(house(26, 3200))[0].rise, 4);
});

test("a treetop is green and rough all over, unlike a lawn, its edge or a gravel yard", () => {
  // Four squares: leaves, lawn, gravel, and lawn beside a white path.
  const n = 120, photo = new Uint8Array(n * n * 3), put = (x, y, c) => photo.set(c, (y * n + x) * 3);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = ((x * 73 + y * 151 + x * y * 31) % 81) - 40, left = x < 60, top = y < 60;
    put(x, y, top && left ? [75 + v, 88 + v, 60 + v] : top ? [90, 120, 60] : left ? [130 + v, 128 + v, 124 + v] : x > 88 && x < 92 ? [230, 230, 225] : [90, 120, 60]);
  }
  const t = treetopsIn(photo, n), at = (x, y) => t[(y >> 1) * (n >> 1) + (x >> 1)];
  assert.deepEqual([at(30, 30), at(90, 30), at(30, 90), at(86, 90), at(90, 90)], [1, 0, 0, 0, 0]);
});

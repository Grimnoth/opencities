import assert from "node:assert/strict";
import test from "node:test";
import { awayFrom, fillHoles, fitPieces, isGone, photoShare, piecesOf, suburb, summer, treeOf } from "../src/builder/melbourne.mjs";
import { project } from "../src/builder/geo.mjs";
import { photoKey, PHOTOS } from "../src/builder/ground.mjs";
import { measuredPaths, roadSurveyIn } from "../src/builder/records.mjs";

const CENTER = [-37.8145, 144.9605], KX = 111320 * Math.cos((CENTER[0] * Math.PI) / 180);
/** A box from [x0, y0] to [x1, y1] in meters from the center, as [longitude, latitude] corners. */
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => [CENTER[1] + x / KX, CENTER[0] + y / 111320]);
const piece = (at, base, top, more = {}) => ({ properties: { footprint_type: "Structure", structure_id: "1", roof_type: "Flat", footprint_min_elevation: base, footprint_max_elevation: top, structure_min_elevation: 10, ...more }, geometry: { type: "Polygon", coordinates: [box(...at)] } });
const building = (id, at, tags = { building: "yes" }) => ({ type: "way", id, tags: { ...tags }, geometry: box(...at).map(([lon, lat]) => ({ lat, lon })) });
const fit = (buildings, pieces, more) => fitPieces(buildings, pieces.flatMap(piecesOf), { center: CENTER, half: 200, ground: () => 10, ...more });

test("a tower keeps its podium and its setback, and its height is above the street", () => {
  const tower = building(1, [0, 0, 60, 60]), { added, sections } = fit([tower], [piece([0, 0, 60, 60], 10, 30), piece([10, 10, 50, 50], 30, 160)]);
  assert.equal(added, 1);
  assert.equal(tower.tags.height, "150.0");
  assert.deepEqual(sections.map((s) => [s.tags.height, s.tags.min_height]), [["20.0", undefined], ["150.0", "20.0"]]);
});
test("the edge of the tower next door does not raise a low building", () => {
  const low = building(1, [0, 0, 30, 30]);
  fit([low, building(2, [30, 0, 70, 40])], [piece([0, 0, 30, 30], 10, 22), piece([28, 0, 70, 40], 10, 210, { structure_id: "2" })]);
  assert.ok(Number(low.tags.height) < 13, low.tags.height);
});
test("a building finished after the survey keeps the map's height", () => {
  const fresh = building(1, [0, 0, 30, 30], { building: "yes", height: "180" }), { added } = fit([fresh], [piece([0, 0, 30, 30], 10, 24)]);
  assert.deepEqual([added, fresh.tags.height], [0, "180"]);
});
test("a house of two floors is not 65 m tall, whatever the map says", () => {
  const house = building(1, [0, 0, 20, 20], { building: "house", height: "65", "building:levels": "2" });
  fit([house], [piece([0, 0, 20, 20], 10, 19)]);
  assert.equal(house.tags.height, "9.0");
});
test("a cottage lower than the ground around it keeps its own height", () => {
  const cottage = building(1, [0, 0, 8, 8]);
  fit([cottage], [piece([0, 0, 8, 8], 10, 15)], { ground: () => 13.5 });
  assert.equal(cottage.tags.height, "5.0");
});
test("a church's spire comes to a point, and an office tower's lift does not", () => {
  const parts = [piece([0, 0, 20, 50], 10, 28), piece([7, 40, 13, 46], 28, 80)];
  const roofs = (kind) => fit([building(1, [0, 0, 20, 50], { building: kind })], parts).sections.map((s) => s.tags["roof:shape"]);
  assert.deepEqual(roofs("church"), [undefined, "pyramidal"]);
  assert.deepEqual(roofs("office"), [undefined, undefined]);
});
test("Eureka Tower's highest floors are gold", () => {
  const { sections } = fit([building(13307317, [0, 0, 40, 40])], [piece([0, 0, 40, 40], 10, 40), piece([5, 5, 35, 35], 40, 307)]), high = sections.filter((s) => s.tags.min_height === "262.0");
  assert.equal(high.length, 1);
  assert.notEqual(high[0].tags["building:colour"], sections[0].tags["building:colour"]);
  assert.ok(sections.some((s) => s.tags.height === "262"));
});
test("120 Collins Street gets its mast, and its height reaches the mast's top", () => {
  const tower = building(66210449, [770, 60, 810, 100]), { sections } = fit([tower], [piece([770, 60, 810, 100], 10, 40), piece([775, 65, 805, 95], 40, 245)], { half: 900 }), mast = sections.at(-1).tags;
  assert.deepEqual([mast.min_height, mast.height, tower.tags.height], ["235.0", "279.3", "279.3"]);
});
test("a thin steel needle gets a point", () => {
  const hall = building(1, [0, 0, 50, 50]), { sections } = fit([hall], [piece([0, 0, 50, 50], 10, 30), piece([22, 22, 28, 28], 30, 160)]), needle = sections.at(-1).tags;
  assert.deepEqual([needle.height, needle["roof:shape"]], ["150.0", "pyramidal"]);
  assert.ok(sections.slice(0, -1).every((s) => s.tags["roof:shape"] !== "pyramidal"));
});
test("bridges and broken entries are not buildings", () => {
  assert.deepEqual(piecesOf(piece([0, 0, 9, 9], 10, 20, { footprint_type: "Bridge" })), []);
  assert.deepEqual(piecesOf(piece([0, 0, 9, 9], 20, 20)), []);
});
test("a tree gets a height from its trunk or its age, and planter boxes are left out", () => {
  const at = { scientific_name: "Platanus x acerifolia", latitude: -37.81, longitude: 144.96 };
  const thin = treeOf({ ...at, diameter_breast_height: 10 }, 5), thick = treeOf({ ...at, diameter_breast_height: 90 }, 5);
  assert.ok(thin.tall >= 3 && thin.tall < thick.tall && thick.tall <= 32);
  assert.equal(treeOf({ ...at, age_description: "Planter box" }), null);
});
test("a treetop beside a listed tree is not planted twice", () => {
  const listed = { lat: -37.81, lon: 144.96 }, near = { lat: -37.81002, lon: 144.96 }, far = { lat: -37.8102, lon: 144.96 };
  assert.deepEqual(awayFrom([near, far], [listed], 7), [far]);
});
test("orange leaves turn green, and roof tiles, sand and grass keep their color", () => {
  const [r, g] = summer(150, 85, 40);
  assert.ok(g > r, `${r}, ${g}`);
  const [red, green] = summer(80, 28, 22);
  assert.ok(green > red, `${red}, ${green}`);
  for (const color of [[172, 100, 80], [205, 185, 150], [90, 120, 60], [120, 120, 120]]) assert.deepEqual(summer(...color), color);
});
test("deep purple shade becomes a dull gray", () => {
  const [r, g, b] = summer(20, 8, 24);
  assert.ok(Math.min(r, g, b) > 30 && Math.max(r, g, b) - Math.min(r, g, b) < 12, `${r}, ${g}, ${b}`);
});
test("the city's photo ends where the ground is white, but a white roof stays", () => {
  const n = 400, rgba = new Uint8Array(n * n * 4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < 200; x++) if (!(x > 80 && x < 90 && y > 80 && y < 90)) rgba.set([90, 90, 90], (y * n + x) * 4);
  const share = photoShare(rgba, n, 20);
  assert.equal(share(85, 85), 1);
  assert.equal(share(350, 200), 0);
});
test("only Melbourne reads the city's photo", () => {
  assert.equal(photoKey("au", CENTER), "melbourne");
  assert.ok(PHOTOS.melbourne.source.url.startsWith("https://"));
  for (const at of [[-33.8568, 151.2153], [-27.4705, 153.026]]) assert.notEqual(photoKey("au", at), "melbourne");
});
test("a dark lawn is brighter and still green", () => {
  const [r, g, b] = summer(28, 45, 20);
  assert.ok(g > 70 && g > r && r > b, `${r}, ${g}, ${b}`);
});
test("streets seen by the satellite lose some brown, and parks stay green", () => {
  const street = suburb(130, 112, 95), park = suburb(60, 90, 50);
  assert.ok(street[0] - street[2] < 20, street.join());
  assert.deepEqual(park, [60, 90, 50]);
});
test("Central Pier and the bridges are taken out of the photo, and the shore beside them stays", () => {
  for (const at of [[-37.8163, 144.9435], [-37.8194, 144.9683]]) assert.equal(isGone(...at), true);
  for (const at of [[-37.8163, 144.9456], [-37.8180, 144.9430], [-37.8145, 144.9440]]) assert.equal(isGone(...at), false);
});
test("Princes Bridge runs high over the river, at the height that the city measured", () => {
  const p = project(CENTER), [x, y] = p.exact({ lat: -37.8193, lon: 144.96822 }).map((v) => v / 2), up = roadSurveyIn(CENTER, p, -5)(52137279, x, y);
  assert.ok(up > 15 && up < 16.2, `${up}`);
  assert.equal(roadSurveyIn(CENTER, p, -5)(1, x, y), undefined);
});
test("a footbridge without a name on the map is added once, with its measured line", () => {
  const ways = [];
  measuredPaths(CENTER, ways);
  assert.deepEqual(ways.map((w) => w.tags.name).sort(), ["Evan Walker Bridge", "Sandridge Bridge", "Seafarers Bridge"]);
  assert.ok(ways.every((w) => w.geometry.length > 3 && w.tags.bridge));
  measuredPaths(CENTER, ways);
  assert.equal(ways.length, 3);
});
test("a hole in the ground is filled evenly from its rim, and the rest stays", () => {
  const slope = (lon) => 30 - lon * 1000, read = (lat, lon) => (Math.abs(lon - 0.01) < 0.002 && lat > 0.004 ? 0 : slope(lon)), up = fillHoles(read, [0, 0, 0.01, 0.02]);
  for (const [lat, lon] of [[0.008, 0.01], [0.006, 0.0085], [0.009, 0.0115]]) assert.ok(Math.abs(up(lat, lon) - slope(lon)) < 1, `${up(lat, lon)}, ${slope(lon)}`);
  assert.equal(up(0.001, 0.01), slope(0.01));
  assert.equal(up(0.5, 0.5), read(0.5, 0.5));
});

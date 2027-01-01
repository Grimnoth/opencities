import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { addSolar, solarFrom, whereOf } from "../src/builder/solar.mjs";
import { checkSolar } from "../src/check.mjs";
import { cut } from "../src/engine/squares.ts";
import { lookOf } from "../src/engine/styles.ts";
import { buildSolar } from "../src/engine/solar.ts";
import { likely, planesOf, planSolar } from "../src/engine/solar-plan.ts";
import { KIND, packSheets, unpackSheets } from "../src/engine/solar-sheets.ts";
import { COUNTRIES, PLACES, REGIONS, shareOf } from "../src/solar-shares.mjs";

const LAT = 40, KX = 111320 * Math.cos((LAT * Math.PI) / 180), place = { center: [LAT, -80], reach: 1000 }, flat = () => 0;
const at = (east, north) => ({ lat: LAT + north / 111320, lon: -80 + east / KX });
const way = (id, tags, points) => ({ type: "way", id, tags, geometry: [...points, points[0]].map(([x, y]) => at(x, y)) });
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const SUN = { power: "generator", "generator:source": "solar" };
const box = (id, high, ring) => [id, high * 2, ...ring.flatMap(([x, y]) => [x * 2, y * 2])];
const map = (buildings, parts = []) => ({ buildings, parts, stadiums: [], roads: [], green: [], water: [], land: [], piers: [], islands: [] });
const plan = (elements, buildings, more = {}, parts) => {
  const { spots, rows, details } = cut(map(buildings, parts), place.center);
  const made = planSolar({ map: solarFrom(elements, place), center: place.center, spots, rows, details, ground: flat, look: lookOf(place), ...more });
  return { ...made, sheets: Object.values(made.file.squares).flatMap(unpackSheets) };
};
const panels = (sheets) => sheets.filter((s) => s.kind !== KIND.steel);

test("the map says where panels are", () => {
  assert.equal(whereOf({ location: "roof" }), "roof");
  assert.equal(whereOf({ "generator:place": "roof" }), "roof");
  assert.equal(whereOf({ power: "plant" }), "ground");
  assert.equal(whereOf({ amenity: "parking" }), "cover");
  assert.equal(whereOf({ building: "roof" }), "cover");
  assert.equal(whereOf({}), "");
});
test("only solar panels that are really there are read, and a plant's fence gives way to its panels", () => {
  const read = (...e) => solarFrom(e, place).panels.map((p) => p[0]);
  assert.deepEqual(read(way(1, SUN, rect(0, 0, 9, 4)), way(2, { power: "generator", "generator:source": "wind" }, rect(0, 0, 9, 4)), way(3, { ...SUN, location: "underground" }, rect(0, 0, 9, 4)), way(4, SUN, rect(5000, 0, 9, 4)), { type: "node", id: 5, ...at(3, 3), tags: SUN }), ["n5", "w1"]);
  const plant = way(9, { power: "plant", "plant:source": "solar" }, rect(0, 0, 200, 200));
  assert.deepEqual(read(plant), ["w9"]);
  assert.deepEqual(read(plant, way(1, SUN, rect(50, 50, 30, 4))), ["w1"]);
});
test("sheets come back as they went in", () => {
  const list = [{ x: 1.23, y: 9.5, z: -400.01, face: Math.PI, tilt: 0.3, across: 5.25, up: 3.5, cols: 5, rows: 2, kind: KIND.black }, { x: -3, y: 0, z: 0, face: 0, tilt: 0, across: 1, up: 1, cols: 1, rows: 1, kind: KIND.steel }];
  unpackSheets(packSheets(list)).forEach((s, i) => { for (const k of Object.keys(s)) assert.ok(Math.abs(s[k] - list[i][k]) < 0.006, `${k} ${s[k]}`); });
});
test("panels on a flat roof stand in rows on it, inside their outline, and lean toward the sun", () => {
  const { sheets, file, counts } = plan([way(1, { ...SUN, location: "roof" }, rect(2, 2, 12, 10))], [box("w7", 12, rect(0, 0, 17, 14))]);
  assert.equal(counts.roofs, 1);
  assert.ok(sheets.length >= 5);
  for (const s of sheets) {
    assert.ok(s.x > 2 && s.x < 14 && -s.z > 2 && -s.z < 12);
    assert.ok(Math.abs(s.face - Math.PI) < 0.01, "south");
    // The deck of a tall building is a meter below the top of its wall.
    assert.ok(s.y > 11 && s.y < 11.5, `${s.y}`);
  }
  assert.deepEqual(file.on, [0]);
});
test("a detailed building with panels is listed too, so the viewer puts nothing else on it", () => {
  const over = [way(1, { ...SUN, location: "roof" }, rect(2, 2, 12, 10))], part = [[12, 0, 0, 4, 0, 0, "", "", 5, "w7", ...rect(0, 0, 17, 14).flat().map((v) => v * 2)]];
  const { file, counts } = plan(over, [], {}, part);
  assert.equal(counts.roofs, 1);
  assert.deepEqual(file.on, [5]);
});
test("south of the equator panels face north", () => {
  const roof = planesOf([-9, 5, -9, 9, 5, -9, 9, 5, 9, -9, 5, 9], [0, 2, 1, 0, 3, 2]);
  assert.ok(likely(roof, -33, 0, 1, 12).every((s) => Math.cos(s.face) > 0.99));
  assert.ok(likely(roof, 33, 0, 1, 12).every((s) => Math.cos(s.face) < -0.99));
});
/** How far the four corners of a sheet are above a roof. */
const gaps = (s, high) => [-1, 1].flatMap((side) => [-1, 1].map((end) => {
  const u = (side * s.across) / 2, v = ((end * s.up) / 2) * Math.cos(s.tilt), x = s.x + u * Math.cos(s.face) - v * Math.sin(s.face);
  return s.y + ((end * s.up) / 2) * Math.sin(s.tilt) - high(x);
}));
test("on a nearly flat roof far from the center of the map they stay just above it", () => {
  // It drops 2 degrees to the east, from 10 m over its middle, 6 km east and 3 km north of the center.
  const east = 6000, north = 3000, slope = Math.tan((2 * Math.PI) / 180), high = (x) => 10 - (x - east) * slope, corner = (x, y) => [east + x, high(east + x), -north - y];
  const roof = planesOf([corner(-9, 9), corner(9, 9), corner(9, -9), corner(-9, -9)].flat(), [0, 2, 1, 0, 3, 2]), made = likely(roof, -27, 0, 1, 12);
  assert.ok(made.length);
  for (const s of made) assert.ok(gaps(s, high).every((gap) => gap > 0.1 && gap < 0.8), gaps(s, high).join());
});
test("the two sides of a nearly flat gable keep their own slopes", () => {
  // 2 degrees to each side of a ridge that runs north to south over the center of the map.
  const slope = Math.tan((2 * Math.PI) / 180), high = (x) => 10 - Math.abs(x) * slope, corner = (x, y) => [x, high(x), -y];
  const roof = planesOf([corner(-12, 9), corner(0, 9), corner(0, -9), corner(-12, -9), corner(12, 9), corner(12, -9)].flat(), [0, 2, 1, 0, 3, 2, 1, 5, 4, 1, 2, 5]);
  assert.equal(roof.planes.length, 2);
  for (const x of [-10, 10]) assert.ok(Math.abs(roof.heightOn(roof.topAt(x, 0), x, 0) - high(x)) < 0.01);
  const made = likely(roof, -27, 0, 1, 12);
  assert.ok(made.length);
  for (const s of made) assert.ok(gaps(s, high).every((gap) => gap > 0.1 && gap < 0.8), gaps(s, high).join());
});
test("on a pitched roof they lie flush on the sunny slope", () => {
  // A roof whose ridge runs east to west, 5 m to the eaves and 8 m to the top.
  const roof = planesOf([-6, 5, 5, 6, 5, 5, 6, 8, 0, -6, 8, 0, -6, 5, -5, 6, 5, -5], [0, 1, 2, 0, 2, 3, 3, 2, 5, 3, 5, 4]), made = likely(roof, 45, 0, 3, 14);
  assert.ok(made.length);
  for (const s of made) {
    assert.ok(s.z > 0, "the south side");
    assert.ok(Math.abs(s.tilt - Math.atan2(3, 5)) < 0.01);
    assert.ok(s.y - (8 - s.z * 0.6) > 0.05 && s.y - (8 - s.z * 0.6) < 0.3);
    assert.ok(Math.abs(s.x) + s.across / 2 < 6 && s.z + (s.up / 2) * Math.cos(s.tilt) < 5);
  }
});
test("each home in a row gets its own panels, and they never overlap", () => {
  const nodes = [4, 14, 24, 34].map((x, i) => ({ type: "node", id: i + 1, ...at(x, 5), tags: { ...SUN, location: "roof" } })), { sheets, counts } = plan(nodes, [box("w7", 6, rect(0, 0, 40, 10))]);
  assert.equal(counts.roofs, 4);
  for (const a of sheets) for (const b of sheets) if (a !== b) assert.ok(Math.abs(a.x - b.x) >= (a.across + b.across) / 2 - 0.02 || Math.abs(a.z - b.z) >= 1);
});
test("a field has rows on posts, a canopy one roof high enough to park under, and neither covers a building", () => {
  const field = plan([way(1, { ...SUN, location: "ground" }, rect(0, 0, 60, 60))], [box("w7", 6, rect(20, 20, 20, 20))]);
  assert.equal(field.counts.ground, 1);
  assert.ok(field.sheets.some((s) => s.kind === KIND.steel));
  for (const s of panels(field.sheets)) assert.ok(!(s.x > 20 && s.x < 40 && -s.z > 20 && -s.z < 40) && s.y > 0.7 && s.y < 3);
  const cover = panels(plan([way(1, { ...SUN, amenity: "parking" }, rect(0, 0, 30, 10))], []).sheets);
  assert.ok(cover.length && cover.every((s) => s.y > 2.5 && s.tilt < 0.1));
});
test("a roof that isn't drawn has no panels in the air", () => {
  assert.equal(plan([way(1, { ...SUN, location: "roof" }, rect(0, 0, 20, 10)), way(2, SUN, rect(0, 40, 8, 5)), { type: "node", id: 3, ...at(80, 80), tags: SUN }], []).sheets.length, 0);
});
test("homes get the share that is known, less what the map has, and never landmarks, named buildings or historic districts", () => {
  const homes = Array.from({ length: 900 }, (_, i) => box(`w${i + 1}`, 5, rect((i % 30) * 30 - 450, Math.floor(i / 30) * 30 - 450, 12, 12)));
  const with40 = plan([], homes, { share: 0.4 });
  assert.equal(with40.counts.homes, 900);
  assert.ok(with40.counts.likely > 300 && with40.counts.likely < 420, `${with40.counts.likely}`);
  assert.deepEqual(plan([], homes, { share: 0.4 }).file, with40.file);
  assert.equal(plan([], homes, {}).counts.likely, 0);
  // The map already has all of them.
  const mapped = homes.slice(0, 400).map(([id], i) => ({ type: "node", id: i + 1, ...at((i % 30) * 30 - 444, Math.floor(i / 30) * 30 - 444), tags: { ...SUN, location: "roof" } }));
  assert.equal(plan(mapped, homes, { share: 0.4 }).counts.likely, 0);
  const old = plan([way(5, { historic: "district" }, rect(-900, -900, 1800, 1800))], homes, { share: 0.4 });
  assert.equal(old.counts.likely, 0);
  assert.equal(plan([], homes, { share: 1, facts: Object.fromEntries(homes.map(([id]) => [id, { name: "A museum" }])) }).counts.homes, 0);
  assert.equal(plan([], homes, { share: 1, landmarks: homes.map(([id]) => id) }).counts.homes, 0);
});
test("every share names a page and a day, and comes from the closest area", () => {
  for (const s of [...Object.values(PLACES), ...Object.values(REGIONS.us), ...Object.values(COUNTRIES)]) assert.ok(s.share > 0 && s.share < 1 && /^https:\/\/\S+\/\S+/.test(s.source) && /^\d{4}-\d\d-\d\d$/.test(s.checked) && s.about);
  assert.equal(shareOf({ id: "us/honolulu", region: "Hawaii" }).share, 0.49);
  assert.equal(shareOf({ id: "us/oakland", region: "California" }).share, 0.2444);
  assert.equal(shareOf({ id: "de/berlin" }).share, 0.34);
  assert.equal(shareOf({ id: "fr/paris" }), undefined);
  for (const id of Object.keys(PLACES)) assert.ok(existsSync(new URL(`../../../places/${id}/place.json`, import.meta.url)), id);
  const regions = new Set(readdirSync(new URL("../../../places/us", import.meta.url)).map((f) => JSON.parse(readFileSync(new URL(`../../../places/us/${f}/place.json`, import.meta.url))).region));
  assert.ok(regions.has("California") && regions.has("District of Columbia"));
});
test("the check finds a file that something else wrote", () => {
  const file = { source: "OpenStreetMap contributors", license: "ODbL", read: "2026-12-30" }, good = solarFrom([way(1, SUN, rect(0, 0, 9, 4)), way(2, { historic: "district" }, rect(0, 0, 500, 500))], place);
  assert.deepEqual(checkSolar({ ...file, ...good }, place), []);
  assert.equal(checkSolar({ ...file, panels: [["w1", "wall", [40000000, -80000000]], ["w1", "roof", [40000000, -80000000]], ["x3", "roof", [40000000, -80000000]], ["w4", "roof", [1, 2]], ["w5", "roof", []]], old: [] }, place).length, 5);
  assert.equal(checkSolar({ panels: [], old: [] }, place).length, 1);
  for (const odd of [{ note: "hello" }, { source: "OpenStreetMap contributors, and me" }, { license: "MIT" }, { read: ["2026-12-30"] }]) assert.deepEqual(checkSolar({ ...file, ...good, ...odd }, place), ["must be made with npm run solar"]);
});
test("a place without any has no file", async () => {
  const folder = mkdtempSync(join(tmpdir(), "solar-"));
  try {
    writeFileSync(join(folder, "place.json"), JSON.stringify({ ...place, name: "Here" }));
    await addSolar(folder, () => {}, { read: () => [way(1, SUN, rect(0, 0, 9, 4))] });
    assert.deepEqual(checkSolar(JSON.parse(readFileSync(join(folder, "solar.json"))), place), []);
    await addSolar(folder, () => {}, { read: () => [] });
    assert.ok(!existsSync(join(folder, "solar.json")));
  } finally { rmSync(folder, { recursive: true }); }
});
test("all panels are drawn in a few pieces, and only over squares that are up", () => {
  const sheet = { x: 0, y: 5, z: 0, face: Math.PI, tilt: 0.3, across: 5, up: 3.5, cols: 5, rows: 2, kind: 0 }, data = { squares: { a: packSheets([sheet, { ...sheet, x: 9 }]), b: packSheets([{ ...sheet, x: 3000 }]), "": packSheets([sheet]) }, on: [4] };
  const skin = { defines: {}, uniforms: {} }, whole = buildSolar(data, skin), squares = buildSolar(data, skin, true);
  assert.equal(whole.group.children.length, 2);
  assert.ok(whole.on.has(4));
  squares.show((key) => key === "b");
  assert.deepEqual(squares.group.children.map((m) => m.visible), [false, true, true]);
  whole.dispose(); squares.dispose();
});

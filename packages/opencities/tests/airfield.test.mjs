import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { airfieldGeometry } from "../src/engine/airfield.ts";
import { groundOf } from "../src/engine/hills.ts";
import { downloadOfPlace, isAirfield } from "../src/check.mjs";
import { weightOfPlace } from "../src/weight.mjs";
import { airports, airportsFrom, coverage, records, runwayEnds } from "../src/builder/airports.mjs";
import { dueLayers, LAYERS, layersOfNew } from "../src/builder/layers.mjs";
import { airportPaving } from "../src/builder/pavement.mjs";
import { METERS } from "../src/builder/geo.mjs";

const place = { id: "test", center: [0, 0], reach: 1000 };
const point = (east, north) => [north / METERS, east / METERS];
const strip = { id: 1, ends: [point(-400, -300), point(400, 300)], labels: ["04L", "22R"], width: 40, length: 1000, offsets: [0, 0] };
const airport = { id: "ABCD", scheduled: true, at: place.center, runways: [strip] };
const way = (id, points, tags) => ({ id, geometry: points.map(([lat, lon]) => ({ lat, lon })), tags: { aeroway: "runway", surface: "asphalt", width: "40", ref: "04L/22R", ...tags } });

test("airport tables use named columns and keep quoted commas and blank fields", () => {
  assert.deepEqual(records('\uFEFFcode,name,other\r\nA,"One, ""Two""",\r\n,B,C', ["name", "other"]), [['One, "Two"', ""], ["B", "C"]]);
  for (const csv of ['code,name\nA,"B', "code,name\nA", "code\nA"]) assert.throws(() => records(csv, ["name"]), /OurAirports/);
});

test("displaced thresholds extend only the missing length, never a second time or on an ambiguous end", () => {
  const displaced = { ...strip, offsets: [100, 50] };
  assert.deepEqual(runwayEnds(displaced, place.center), strip.ends);
  const ends = runwayEnds({ ...displaced, ends: [point(-320, -240), point(360, 270)] }, place.center);
  ends.forEach((end, i) => end.forEach((v, j) => assert.ok(Math.abs(v - strip.ends[i][j]) * METERS < 0.01)));
  assert.equal(runwayEnds({ ...strip, length: 1100, offsets: [100, 100] }, place.center), null);
  assert.equal(runwayEnds({ ...strip, ends: [null, strip.ends[1]] }, place.center), null);
});

test("reversed OSM pieces match one strip, not its parallel neighbor, even with rounded catalog coordinates", () => {
  const a = point(-400, -260), b = point(400, 340), m = point(0, 40);
  const parallel = way(3, [point(400, 100), point(-400, -500)], { ref: "04R/22L" });
  const ways = [way(2, [b, m]), way(1, [a, m]), parallel, way(4, [a, b], { surface: "grass" })];
  const { runways } = airportsFrom(place, [airport], ways);
  assert.equal(runways.length, 2);
  assert.deepEqual(runways[0].ways, ["w1", "w2"]);
  for (const end of runways[0].ends) {
    const [north, east] = end.map((v) => v * METERS);
    assert.ok(Math.abs(north - 0.75 * east - 40) < 0.02);
  }
  assert.deepEqual(runways[1].labels, ["22L", "04R"]);
  assert.deepEqual(airportsFrom(place, [], ways.slice(0, 2)).runways[0].ends, [a, b]);
});

test("a reversed mapped axis keeps the catalog span, width and thresholds without stranding taxiways", () => {
  const row = { ...strip, ends: [point(-500, 0), point(500, 0)], offsets: [0, 110] };
  const junction = point(300, 65), ways = [
    way(1, [point(390, 69.5), junction, point(-500, 25)], { width: "30" }),
    way(2, [point(300, 160), junction], { aeroway: "taxiway" }),
  ];
  const { runways: [r], taxiways } = airportsFrom(place, [{ ...airport, runways: [row] }], ways);
  assert.deepEqual([r.width, r.labels, r.offsets, r.record], [40, row.labels, [0, 110], row.id]);
  const [[y, x], [v, u]] = r.ends.map((q) => q.map((n) => n * METERS));
  assert.ok(x < 300 && u > 300 && Math.abs(Math.hypot(u - x, v - y) - 1000) < 0.02);
  const [north, east] = taxiways[0].points.at(-1).map((n) => n * METERS);
  assert.ok(Math.abs(y + (v - y) * (east - x) / (u - x) - north) < 0.02);
});

test("mapped pavement reaches taxiways past the catalog ends without moving runway markings", () => {
  const row = { ...strip, ends: [point(-500, 0), point(500, 0)], offsets: [80, 0] };
  const junction = point(-620, 0);
  const data = airportsFrom(place, [{ ...airport, runways: [row] }], [
    way(1, [point(530, 0), point(-500, 0), junction]),
    way(2, [point(-620, 100), junction], { aeroway: "taxiway" }),
  ]);
  const { layers } = airportPaving(data, place);
  const extent = (layer) => {
    const g = airfieldGeometry([layer], () => 0);
    g.computeBoundingBox();
    return [g.boundingBox.min.x, g.boundingBox.max.x];
  };
  assert.deepEqual(extent(layers.at(-2)), [-620, 530]);
  assert.deepEqual(extent(layers.at(-1)), [-500, 500]);
  assert.deepEqual(data.runways[0].offsets, [80, 0]);
  data.runways[0].pavedBeyond = [-10, 5000];
  assert.throws(() => airportPaving(data, place), /Invalid runway/);
});

test("displaced pieces at either end follow the joined runway, not the way or ref order", () => {
  const at = (d) => point(d, 0), displaced = { runway: "displaced_threshold" };
  const ways = [way(1, [at(300), at(-400)]), way(2, [at(300), at(450)], displaced),
    way(3, [at(500), at(450)], displaced), way(4, [at(-500), at(-400)], displaced)];
  const [r] = airportsFrom(place, [], ways).runways;
  assert.deepEqual(r.ends, [at(500), at(-500)]);
  assert.deepEqual(r.offsets, [200, 100]);
  assert.equal(airportsFrom(place, [], ways.slice(1, 3)), null);
});

test("runway segments beyond the map edge still locate the real end, but a path or a disused strip does not", () => {
  const map = { ...place, reach: 100 };
  const ways = [way(1, [point(-400, 0), point(200, 0)]), way(2, [point(200, 0), point(400, 0)])];
  assert.deepEqual(airportsFrom(map, [], ways).runways[0].ends, [point(-400, 0), point(400, 0)]);
  for (const tags of [{ highway: "footway" }, { disused: "yes" }, { surface: "grass" }, { width: "" }, { ref: "H1" }]) {
    assert.equal(airportsFrom(place, [], [way(3, strip.ends, tags)]), null);
  }
});

test("new cities reuse mapped ways and remember empty airports, but retry failed layers", async (t) => {
  const folder = mkdtempSync(join(tmpdir(), "airport-layer-")), file = join(folder, "airports.json");
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const layers = LAYERS.filter((l) => l.id === "airports"), quiet = () => {};
  const save = (kind) => writeFileSync(join(folder, "place.json"), JSON.stringify({ ...place, kind }));
  save("park");
  assert.deepEqual(dueLayers(folder, layers), []);
  save("city");
  const ways = [{ ...way(8, strip.ends), type: "relation" }, { ...way(9, strip.ends), type: "way" }];
  assert.deepEqual(await layersOfNew(folder, quiet, { catalog: [], ways }, layers), []);
  assert.deepEqual(JSON.parse(readFileSync(file)).runways[0].ways, ["w9"]);
  assert.deepEqual(await layersOfNew(folder, quiet, { extract: join(folder, "missing.pbf") }, layers), ["airports"]);
  assert.equal(dueLayers(folder, layers).length, 1);
  assert.ok(existsSync(file));
  assert.deepEqual(await layersOfNew(folder, quiet, { catalog: [], ways: [] }, layers), []);
  assert.ok(!existsSync(file));
  assert.deepEqual(dueLayers(folder, layers), []);
});

test("refreshing a city records both sources, counts the prepared paint and removes obsolete pavement", async (t) => {
  const folder = mkdtempSync(join(tmpdir(), "airports-")), file = join(folder, "airports.json");
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  writeFileSync(join(folder, "place.json"), JSON.stringify({ ...place, kind: "city", style: "city" }));
  writeFileSync(join(folder, "scene.json"), JSON.stringify({ buildings: [] }));
  const empty = downloadOfPlace(folder), messages = [], say = (line) => messages.push(line);
  const options = { catalog: [airport], ways: [way(7, strip.ends, { aeroway: "taxiway" })] };
  await airports(folder, say, options);
  const saved = readFileSync(file), data = JSON.parse(saved);
  await airports(folder, say, options);
  assert.deepEqual(readFileSync(file), saved);
  await assert.rejects(airports(folder, say, { extract: join(folder, "missing.osm.pbf") }), { code: "ENOENT" });
  const extract = join(folder, "empty.osm.pbf");
  writeFileSync(extract, "");
  await assert.rejects(airports(folder, say, { extract, catalog: [] }), /empty/i);
  rmSync(extract);
  assert.deepEqual(readFileSync(file), saved);
  assert.equal(data.taxiways[0].id, "w7");
  assert.ok(downloadOfPlace(folder) > empty);
  assert.throws(() => downloadOfPlace(folder, { airfield: [] }), /drawn already/);
  const g = airfieldGeometry(airportPaving(data, place).layers, groundOf());
  assert.equal(weightOfPlace(folder), g.index.array.byteLength + g.attributes.position.array.byteLength + g.attributes.aPaint.array.byteLength);
  for (const source of data.sources) {
    writeFileSync(file, JSON.stringify({ ...data, sources: [source] }));
    assert.throws(() => downloadOfPlace(folder), /source/);
  }
  await airports(folder, say, { catalog: [], ways: [] });
  assert.ok(!existsSync(file));
  assert.match(messages.at(-1), /no supported runways.*removed airports\.json/i);
  await airports(folder, say, { catalog: [], ways: [] });
  assert.doesNotMatch(messages.at(-1), /removed/i);
  writeFileSync(file, saved);
  writeFileSync(join(folder, "place.json"), JSON.stringify({ ...place, kind: "park" }));
  await airports(folder, say);
  assert.ok(!existsSync(file));
  assert.match(messages.at(-1), /removed airports\.json/i);
});

test("the painted strip follows its true endpoints, not the magnetic numbers, and clears only estimated trees", () => {
  const forest = Buffer.from(Int16Array.from([0, 0, 10, 400, 300, 20, 0, 300, 30]).buffer);
  const { layers, trees } = airportPaving(airportsFrom(place, [airport], []), { ...place, counts: { mappedTrees: 1 } }, undefined, forest);
  const { position } = airfieldGeometry(layers, () => 0).attributes;
  for (const [a, b, x, z] of [[0, 3, -400, 300], [1, 2, 400, -300]]) {
    assert.equal((position.getX(a) + position.getX(b)) / 2, x);
    assert.equal((position.getZ(a) + position.getZ(b)) / 2, z);
  }
  assert.deepEqual(trees, Buffer.concat([forest.subarray(0, 6), forest.subarray(12)]));
  assert.throws(() => airportPaving({ runways: [{ ...strip, labels: ["00", "18"] }], aprons: [], taxiways: [] }, place), /Invalid runway/);
});

test("a strip crossing both map edges follows the fine grid and has no false threshold at either cut", () => {
  const map = { ...place, reach: 100 };
  const ground = groundOf({ half: 100, across: 3, steps: [0,0,0,0,10,0,0,0,0], fine: { across: 2, squares: [2 + 1], steps: [0,0,0,50] } });
  const { layers } = airportPaving(airportsFrom(map, [airport], []), map, ground.folds);
  const { attributes: { position }, index } = airfieldGeometry(layers, ground);
  for (let i = 0; i < index.count; i += 3) {
    const mean = (k) => [0, 1, 2].reduce((sum, j) => sum + position.getComponent(index.getX(i + j), k), 0) / 3;
    assert.ok(Math.abs(mean(0)) <= 100 && Math.abs(mean(2)) <= 100);
    assert.ok(Math.abs(mean(1) - ground(mean(0), mean(2)) - 0.035) < 0.003);
  }
  const paint = airfieldGeometry(layers.slice(1), ground).attributes.position;
  for (let i = 0; i < paint.count; i++) {
    const across = Math.abs(0.6 * paint.getX(i) + 0.8 * paint.getZ(i));
    assert.ok(across < 0.4 || across > 19);
  }
});

test("the planning report ranks scheduled airports and distinguishes missing records from missing maps", () => {
  const far = { ...place, center: [1, 1] };
  const status = (map, a = airport) => coverage([a, { ...airport, scheduled: false }], [map]).map((row) => row.split("\t")[5]);
  assert.deepEqual(status(place), ["in bounds"]);
  assert.deepEqual(status({ ...place, reach: 200 }), ["extend by 200 m"]);
  assert.deepEqual(status(far), ["new map"]);
  assert.deepEqual(status(place, { ...airport, runways: [{ ...strip, width: 0 }] }), ["check runway data"]);
});

test("pavement patches keep drawing order and restart their coordinates for each color", () => {
  const layers = [
    [0x123456, 4, 100, 200, 100, 0, 0, 100, -100, 0, 3, 0, 0, 100, 0, 0, 100],
    [0xffaa00, 3, -100, 0, 100, 0, 0, 100],
  ];
  const { attributes: { position, aPaint }, index } = airfieldGeometry(layers, (x, z) => x - z);
  assert.deepEqual([...index.array], [0, 1, 2, 0, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual([position.getX(4), position.getZ(4), position.getX(7)], [1, -3, -1]);
  assert.ok(Math.abs(position.getY(4) - 4.035) < 0.001);
  assert.deepEqual([...aPaint.array.slice(18, 24)], [18, 52, 86, 255, 170, 0]);
  assert.equal(aPaint.normalized, true);
});

test("a short or incomplete patch cannot consume the next color", () => {
  for (const count of [2, 3, -1]) {
    assert.throws(() => airfieldGeometry([[0, count, 0, 0, 100, 100]], () => 0), /Invalid airfield patch/);
  }
});

test("Campo de Marte paving and markings stay just above the terrain between corners", () => {
  const scene = JSON.parse(readFileSync(new URL("../../../places/br/sao-paulo/scene.json", import.meta.url)));
  const ground = groundOf(scene.hills);
  const geometry = airfieldGeometry(scene.airfield, ground);
  geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  assert.ok(max.x - min.x > 1500 && min.x > 1400 && max.x < 3300);
  assert.ok(min.z > -6200 && max.z < -5100);
  const { attributes: { position }, index } = geometry;
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    const mean = (k) => (position.getComponent(a, k) + position.getComponent(b, k) + position.getComponent(c, k)) / 3;
    assert.ok(Math.abs(mean(1) - ground(mean(0), mean(2)) - 0.035) < 0.002);
  }
});

test("the check refuses pavement that the viewer could not draw", () => {
  const good = [0x123456, 3, 0, 0, 100, 0, 0, 100];
  assert.ok(isAirfield([good, [0, 4, 0, 0, 100, 0, 0, 100, -100, 0]]));
  for (const bad of [[0], [0, 2, 0, 0, 1, 1], [0, 3, 0, 0, 100, 0], [0, 3, 0, 0, "100", 0, 0, 100], [0, 3, 1e41, 0, 100, 0, 0, 100], [0x1000000, ...good.slice(1)], [...good, 3, 0], {}]) assert.equal(isAirfield([bad]), false, JSON.stringify(bad));
});

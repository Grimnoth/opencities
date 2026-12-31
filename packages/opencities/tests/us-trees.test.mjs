import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { matchUsTrees, readUsTrees, usTreeRegion } from "../src/builder/us-trees.mjs";
import { CONE, LAYERED, OVAL, PALM, shapeIn, withShape } from "../src/engine/tree-shapes.mjs";
import { plantOf } from "../src/builder/plants.mjs";

function scratch(t) {
  const folder = mkdtempSync(join(tmpdir(), "opencities-us-trees-"));
  t.after(() => rmSync(folder, { recursive: true }));
  return folder;
}

const csv = (lines) => gzipSync(["\uFEFFcity,species,latitude,longitude", ...lines, ""].join("\r\n"));

function inventory(t, lines) {
  const file = join(scratch(t), "denver.csv.gz");
  writeFileSync(file, csv(lines));
  return readUsTrees(file);
}

test("precise coordinates fill unknown shapes within 3 m, without rounding locations", (t) => {
  const trees = inventory(t, [
    'Denver,"Picea pungens Engelm., 1879",0,0',
    "Denver,Koelreuteria Laxm.,0,0.001",
    "Denver,Quercus,0,0.002",
    "Denver,,0,0.003",
    "Denver,Tilia cordata,,0.004",
  ]);
  const rows = Int16Array.of(0, 6, 108, 1, 6, 109, 222, 0, 85, 446, 0, withShape(90, PALM), 668, 0, 77);
  const result = matchUsTrees(rows, [0, 0], trees);
  assert.equal(trees.total, 4);
  assert.equal(result.matched, 3);
  assert.equal(result.changed, 2);
  assert.deepEqual(result.rows, Int16Array.of(0, 6, withShape(108, CONE), 1, 6, 109, 222, 0, withShape(85, LAYERED), 446, 0, withShape(90, PALM), 668, 0, 77));
  assert.equal(rows[2], 108);
});

test("all geolocated rows count, and the most frequent town names the region", (t) => {
  const trees = inventory(t, [
    "Decatur,Picea pungens,0,0", "Atlanta,Tilia cordata,0,0.01", "Atlanta,Tilia cordata,0,0.02",
    "Decatur,Tilia cordata,,0.03", "None,Tilia cordata,0,0.04", ",Tilia cordata,0,0.05",
  ]);
  const { region } = usTreeRegion("atlanta", trees);
  assert.equal(trees.total, 5);
  assert.equal(region.name, "Atlanta");
  assert.deepEqual(region.woods[0].mix, { "Tilia cordata": 0.8, "Picea pungens": 0.2 });
});

test("unassigned trees count toward coordinate precision but not the species mix", (t) => {
  const trees = inventory(t, ["Minneapolis,Unassigned,0,0", "Minneapolis,UNASSIGNED,0,0", "Minneapolis,Tilia cordata,0,0.01"]);
  const { region, missing } = usTreeRegion("minneapolis", trees);
  assert.equal(trees.duplicateShare, 2 / 3);
  assert.equal(trees.named, 1);
  assert.deepEqual(missing, []);
  assert.deepEqual(region.woods[0].mix, { "Tilia cordata": 1 });
});

test("rough positions use a neighborhood only with 30 named trees at five spots", (t) => {
  const at = (species, lon, counts) => counts.flatMap((n, i) => Array(n).fill(`Nashville,${species},0,${lon + i * 0.0001}`));
  const trees = inventory(t, [
    ...at("Picea pungens", 0, [6, 6, 6, 6, 6]),
    ...at("Tilia cordata", 0.03, [6, 6, 6, 6, 5]),
    ...at("Phoenix dactylifera", 0.06, [8, 8, 8, 8]),
    ...at("Unassigned", 0.061, [50]),
  ]);
  const rows = Int16Array.from([200, 6700, 13400, 20000].flatMap((x) => Array.from({ length: 100 }, (_, i) => [x + i, 100, 115]).flat()));
  const result = matchUsTrees(rows, [0, 0], trees);
  const shapes = (start) => new Set(Array.from({ length: 100 }, (_, i) => shapeIn(result.rows[3 * (start + i) + 2])));
  assert.equal(trees.duplicateShare, 1);
  assert.equal(result.method, "neighborhood or citywide mix");
  assert.deepEqual(shapes(0), new Set([CONE]));
  for (const start of [100, 200, 300]) assert.deepEqual(shapes(start), new Set([CONE, OVAL, PALM]));
  assert.deepEqual(matchUsTrees(rows, [0, 0], trees).rows, result.rows);
});

test("common inventory taxa resolve and are included in regional mixes", (t) => {
  const taxa = [
    "Chilopsis linearis", "Bursera simaruba", "Bucida buceras", "Catalpa speciosa",
    "Vitex agnus-castus", "×Chitalpa tashkentensis", "Morus alba", "Syringa reticulata",
    "Crataegus", "Crataegus phaenopyrum", "Crataegus laevigata", "Parrotia persica", "Amelanchier × grandiflora",
  ];
  const trees = inventory(t, taxa.map((name, i) => `Denver,${name},0,${i / 100}`));
  const { region, missing } = usTreeRegion("denver", trees);
  assert.deepEqual(missing, []);
  assert.equal(Object.keys(region.woods[0].mix).length, taxa.length);
  for (const share of Object.values(region.woods[0].mix)) assert.equal(share, 1 / taxa.length);
  for (const name of ["Crataegus phaenopyrum", "Crataegus laevigata"]) assert.equal(plantOf(name)?.parent, "crataegus");
});

test("regional shares combine author variants and leave taxa at exactly 1% out", (t) => {
  const trees = inventory(t, [
    ...Array(60).fill("Denver,Acer platanoides L.,0,0"),
    ...Array(37).fill("Denver,Acer platanoides,0.01,0.01"),
    ...Array(2).fill("Denver,Tilia cordata,0.01,0.01"),
    "Denver,Quercus,0,0",
    "Denver,,0.01,0.01",
  ]);
  const { region, missing } = usTreeRegion("denver", trees);
  assert.equal(region.id, "us-denver");
  assert.equal(region.kind, "city");
  assert.deepEqual(missing, []);
  assert.deepEqual(region.woods[0].mix, { "Acer platanoides": 0.97, "Tilia cordata": 0.02 });
  assert.equal(region.area.length, 4);
});

test("the reporting command prints counts and leaves existing city inventories and tree files alone", (t) => {
  const cwd = scratch(t), cache = join(cwd, ".cache", "us-trees");
  mkdirSync(cache, { recursive: true });
  const bytes = Buffer.from([0, 0, 0, 0, 120, 0]);
  for (const [city, name, lat, lon] of [["denver", "Denver", 39.7461, -104.897708], ["honolulu", "Honolulu", 21.31, -157.86]]) {
    const place = join(cwd, "places", "us", city);
    mkdirSync(place, { recursive: true });
    writeFileSync(join(place, "place.json"), JSON.stringify({ id: `us/${city}`, kind: "city", center: [lat, lon] }));
    writeFileSync(join(place, "trees.bin"), bytes);
    writeFileSync(join(cache, `${city}.csv.gz`), csv([`${name},Acer platanoides,${lat},${lon}`]));
  }
  const command = fileURLToPath(new URL("../src/builder/report-us-trees.mjs", import.meta.url));
  const result = spawnSync(process.execPath, [command, "denver", "honolulu"], { cwd, env: { ...process.env, OPENCITIES_CACHE: join(cwd, ".cache") }, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /denver: 0 rows over 60 km from the median left out; .*1\/1 matched within 3 m, 1 without a shape/);
  assert.match(result.stderr, /honolulu: .*existing city inventory kept/);
  assert.deepEqual(JSON.parse(result.stdout).regions.map(({ id }) => id), ["us-denver", "us-honolulu"]);
  for (const city of ["denver", "honolulu"]) assert.deepEqual(readFileSync(join(cwd, "places", "us", city, "trees.bin")), bytes);
});

test("one row with wrong coordinates neither stretches the region nor enters the counts", (t) => {
  const good = Array.from({ length: 2000 }, (_, i) => `Oakland,Tilia cordata,${37.75 + (i % 40) * 0.002},${-122.25 + Math.floor(i / 40) * 0.002}`);
  const trees = inventory(t, [...good, "Oakland,Picea pungens,3.8,-12.2"]);
  const { region } = usTreeRegion("oakland", trees);
  assert.equal(trees.total, 2000);
  assert.deepEqual(trees.box, [37.75, -122.25, 37.75 + 39 * 0.002, -122.25 + 49 * 0.002]);
  assert.deepEqual(region.woods[0].mix, { "Tilia cordata": 1 });
  assert.ok(region.area.every(([lat, lon]) => lat > 37.7 && lat < 37.9 && lon > -122.3 && lon < -122.1));
});

test("eight percent outliers are excluded using a latitude-scaled 60 km limit on each axis", (t) => {
  const trees = inventory(t, [
    ...Array(91).fill("Minneapolis,Tilia cordata,45,-93"),
    "Minneapolis,Tilia cordata,45.5,-92.3",
    ...Array(4).fill("Minneapolis,Picea pungens,45.6,-93"),
    ...Array(4).fill("Minneapolis,Picea pungens,45,-92.2"),
  ]);
  assert.equal(trees.total, 92);
  assert.equal(trees.far, 8);
  assert.equal(trees.duplicateShare, 91 / 92);
  assert.deepEqual(trees.box, [45, -93, 45.5, -92.3]);
  assert.deepEqual(usTreeRegion("minneapolis", trees).region.woods[0].mix, { "Tilia cordata": 1 });
});

test("the newer inventory taxa resolve to their own entries", () => {
  for (const [name, id] of [["Amelanchier arborea", "amelanchier-arborea"], ["Chionanthus retusus", "chionanthus-retusus"], ["Conocarpus erectus", "conocarpus-erectus"], ["Filicium decipiens", "filicium-decipiens"], ["Cordia sebestena", "cordia-sebestena"], ["Plumeria", "plumeria"], ["Plumeria rubra", "plumeria"], ["Cassine orientalis", "elaeodendron-orientale"], ["Cordia subcordata", "cordia-subcordata"], ["Aleurites moluccanus", "aleurites-moluccanus"]]) assert.equal(plantOf(name)?.id, id, name);
});

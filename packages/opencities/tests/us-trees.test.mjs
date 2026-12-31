import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { matchUsTrees, readUsTrees, usTreeRegion } from "../src/builder/us-trees.mjs";
import { CONE, LAYERED, OVAL, PALM, ROUND, withShape } from "../src/engine/tree-shapes.mjs";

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

test("repeated coordinates choose a deterministic neighborhood mix rather than a nearest tree", (t) => {
  const trees = inventory(t, [
    "Denver,Picea pungens,0,0", "Denver,Picea pungens,0,0.0000", "Denver,,0,0",
    "Denver,Tilia cordata,0,0.03", "Denver,Tilia cordata,0,0.03",
    "Denver,Acer platanoides,0,0.06",
  ]);
  const rows = Int16Array.of(400, 400, 115, 6500, 250, 116, 10000, 10, 139, 13400, 0, 138);
  const result = matchUsTrees(rows, [0, 0], trees);
  assert.equal(trees.duplicateShare, 5 / 6);
  assert.equal(result.method, "neighborhood mix");
  assert.deepEqual(result.rows, Int16Array.of(400, 400, withShape(115, CONE), 6500, 250, withShape(116, OVAL), 10000, 10, 139, 13400, 0, withShape(138, ROUND)));
  assert.deepEqual(matchUsTrees(rows, [0, 0], trees).rows, result.rows);
});

test("regional shares combine author variants and leave taxa at exactly 1% out", (t) => {
  const trees = inventory(t, [
    ...Array(60).fill("Denver,Acer platanoides L.,0,0"),
    ...Array(37).fill("Denver,Acer platanoides,1,1"),
    ...Array(2).fill("Denver,Tilia cordata,1,1"),
    "Denver,Quercus,0,0",
    "Denver,,1,1",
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
  assert.match(result.stderr, /denver: .*1\/1 matched within 3 m, 1 without a shape/);
  assert.match(result.stderr, /honolulu: .*existing city inventory kept/);
  assert.deepEqual(JSON.parse(result.stdout).regions.map(({ id }) => id), ["us-denver", "us-honolulu"]);
  for (const city of ["denver", "honolulu"]) assert.deepEqual(readFileSync(join(cwd, "places", "us", city, "trees.bin")), bytes);
});

import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { readExtract } from "../src/builder/extract.mjs";
import { project } from "../src/builder/geo.mjs";
import { cornersOf } from "../src/builder/models.mjs";
import { siteModel } from "../src/builder/site-model.mjs";
import { Color } from "three";
import { DIRT, RUBBLE, STEEL } from "../src/engine/fence.mjs";
import { worldOf } from "../src/engine/explore/collide.ts";
import { groundOf } from "../src/engine/hills.ts";
import { modelGeometry } from "../src/engine/models.ts";
import { solidsOf } from "../src/engine/pick.ts";

// Both sites and scene load net, which chooses its cache folder just once.
const temp = mkdtempSync(join(tmpdir(), "sites-")), cache = process.env.OPENCITIES_CACHE;
after(() => rmSync(temp, { recursive: true, force: true }));
process.env.OPENCITIES_CACHE = join(temp, "cache");
const { addSites, refreshSites, saveSites, vacant, whyNot } = await import("../src/builder/sites.mjs");
const { buildScene } = await import("../src/builder/scene.mjs");
if (cache === undefined) delete process.env.OPENCITIES_CACHE; else process.env.OPENCITIES_CACHE = cache;

const today = "2026-05-01", timestamp = "2024-05-01T10:20:30Z";
const place = { center: [51, 0], reach: 1000 }, p = project(place.center);
const square = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]];
const way = (id, tags, r) => ({ type: "way", id, tags, timestamp, geometry: [...square(r), square(r)[0]].map(p.from) });
const folder = () => mkdtempSync(join(temp, "place-"));
function emptyMap() {
  const dir = folder();
  writeFileSync(join(dir, "place.json"), JSON.stringify(place));
  writeFileSync(join(dir, "scene.json"), JSON.stringify({ buildings: [] }));
  return dir;
}

test("a site needs an edit in the last two calendar years, including the first day in UTC", () => {
  const reason = (timestamp, date = today) => whyNot({ timestamp }, date);
  assert.equal(reason("2024-05-02T00:00:00Z"), null);
  assert.equal(reason("2024-05-01T00:00:00Z", new Date("2026-05-01T23:59:59Z")), null);
  assert.equal(reason("2024-04-30T23:59:59Z"), "old");
  assert.equal(reason("2022-02-28T00:00:00Z", "2024-02-29"), null);
  assert.equal(reason("2022-02-27T23:59:59Z", "2024-02-29"), "old");
  for (const bad of [undefined, "unknown", "2025-02-29T10:00:00Z"]) assert.equal(reason(bad), "undated");
});

test("any past finish or opening counts, but not today, a start, a check or a guessed date", () => {
  const reason = (tags) => whyNot({ timestamp, tags }, today);
  for (const key of ["opening_date", "end_date", "completion_date", "construction:end_date", "construction:opening_date", "construction:completion_date", "construction_end_expected"]) {
    assert.equal(reason({ [key]: "2026-04-30T23:59:59Z" }), "over", key);
  }
  assert.equal(reason({ opening_date: "2027-01-01", end_date: "2026-04-30" }), "over");
  assert.equal(reason({ opening_date: today, end_date: "2026-05-02", start_date: "2020", check_date: "2022" }), null);
  for (const text of ["unknown", "before 2024", "2024-13", "2024-02-31", "2024-01-01 maybe", "2024 Q5"]) assert.equal(reason({ end_date: text }), null, text);
});

test("a year, month or quarter lasts through its last day", () => {
  for (const [text, last, next] of [
    ["2024", "2024-12-31", "2025-01-01"], ["2024-02", "2024-02-29", "2024-03-01"],
    ...["2024 Q3", "q3 2024", "2024-q3"].map((q) => [q, "2024-09-30", "2024-10-01"]),
  ]) {
    const site = { timestamp: "2024-01-01", tags: { completion_date: text } };
    assert.equal(whyNot(site, last), null, text);
    assert.equal(whyNot(site, next), "over", text);
  }
});

test("an old yard can't hide a current building site, and only eligible outlines count as left out", () => {
  const dir = folder(), messages = [], yard = { landuse: "construction" }, old = { ...way(1, yard, 60), timestamp: "2024-04-30T12:00:00Z" };
  saveSites(dir, place, { buildings: [] }, [
    old, way(2, { building: "construction" }, 20), { ...way(3, yard, 40), timestamp: undefined },
    way(4, { ...yard, opening_date: "2024" }, 35), way(5, { ...yard, end_date: "2024" }, 45),
    { ...old, id: 6, tags: { ...yard, construction: "rail" } }, { ...old, id: 7, geometry: old.geometry.slice(1) },
    { ...way(8, yard, 2), timestamp: undefined },
  ], (s) => messages.push(s), today);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, "sites.json"))), { checked: today, sites: [["w2", square(20)]] });
  assert.deepEqual(messages, [`Kept 1 construction site in ${dir}. Left out 1 undated, 1 last edited more than 2 years ago, 2 past their finish or opening date.`]);
});

test("a refused refresh keeps the old file, and a successful one asks for edit dates with the outlines", async (t) => {
  const dir = emptyMap(), file = join(dir, "sites.json"), before = JSON.stringify({ checked: "2025-01-01", sites: [["w9", square(60)]] });
  writeFileSync(file, before);
  t.mock.method(globalThis, "setTimeout", (done) => done());
  t.mock.method(console, "log", () => {});
  let refused = true, query;
  t.mock.method(globalThis, "fetch", async (url, { body }) => {
    query = new URLSearchParams(body).get("data");
    return refused ? new Response(null, { status: 403 }) : Response.json({ elements: [
      way(1, { landuse: "construction", end_date: "2025" }, 60), way(2, { building: "construction" }, 20),
    ] });
  });
  await assert.rejects(refreshSites(dir, () => {}, undefined, today), /403/);
  assert.equal(readFileSync(file, "utf8"), before);
  refused = false;
  const messages = [], box = "(50.99102,-0.01427,51.00898,0.01427)";
  await refreshSites(dir, (s) => messages.push(s), undefined, today);
  assert.equal(query, `[out:json][timeout:90];(way["building"="construction"]${box};way["landuse"="construction"]${box};);out meta geom;`);
  assert.deepEqual(JSON.parse(readFileSync(file)), { checked: today, sites: [["w2", square(20)]] });
  assert.deepEqual(messages, [`Kept 1 construction site in ${dir}. Left out 1 past their finish or opening date.`]);
});

test("a downloaded map gives sites the same edit dates, in each block's own units", async () => {
  const dir = emptyMap(), file = join(dir, "map.osm.pbf"), old = "2024-04-30T23:59:59Z";
  const int = (n) => n < 128 ? [n] : [128 + n % 128, ...int(Math.floor(n / 128))];
  const number = (k, n) => [...int(8 * k), ...int(n)];
  const bytes = (k, ...parts) => { const data = parts.flat(); return [...int(8 * k + 2), ...int(data.length), ...data]; };
  const words = bytes(1, ...["", "landuse", "construction"].map((s) => bytes(1, ...Buffer.from(s))));
  const block = (...parts) => {
    const blob = bytes(1, words, ...parts), head = [...bytes(1, ...Buffer.from("OSMData")), ...number(3, blob.length)];
    return [0, 0, 0, head.length, ...head, ...blob];
  };
  // Four points around a lot at 51 degrees north. All three ways use the same closed outline.
  const points = bytes(2, bytes(2, bytes(1, 2, 2, 2, 2), bytes(8, int(1020000000), 0, int(4000), 0), bytes(9, 0, int(6000), 0, int(5999))));
  const lot = (id, time) => bytes(3, number(1, id), bytes(2, 1), bytes(3, 2), bytes(4, number(1, 1), time === undefined ? [] : number(2, time)), bytes(8, 2, 2, 2, 2, 5));
  const seconds = block(points, bytes(2, lot(1, Date.parse(old) / 1000), lot(2)));
  const millis = block(bytes(2, lot(3, Date.parse(timestamp) + 500)), number(18, 1));
  writeFileSync(file, Buffer.from([...seconds, ...millis]));
  const [ways] = readExtract(file, [['way["landuse"="construction"]']], [50, -1, 52, 1]);
  assert.equal(ways[0].timestamp, old);
  assert.ok(!("timestamp" in ways[1]));
  assert.equal(ways[2].timestamp, timestamp);
  await refreshSites(dir, () => {}, file, today);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, "sites.json"))).sites.map(([id]) => id), ["w3"]);
});

test("flat ground keeps the same triangles, and dirt folds over a ridge without cracks", () => {
  const make = (ground) => siteModel("w2", square(60), ground), flat = make(() => 0);
  assert.equal(flat.faces.reduce((n, f) => n + (f.length - 2) / 3, 0), 852);
  const model = make((x) => 6 - 0.45 * Math.abs(x - 3.2)), points = cornersOf(model), edges = new Map();
  const dirt = model.faces.find(([color]) => color === "#b39a79").slice(2);
  for (let i = 0; i < dirt.length; i += 3) for (let j = 0; j < 3; j++) {
    const a = dirt[i + j], b = dirt[i + (j + 1) % 3], key = a < b ? `${a},${b}` : `${b},${a}`;
    edges.set(key, (edges.get(key) ?? 0) + 1);
    // Corners are in decimeters. Check the exact crossing, not just the vertices.
    const [x, h] = points[a], [u, v] = points[b];
    if (x <= 32 && u > 32) assert.ok(h + (v - h) * (32 - x) / (u - x) >= 60);
  }
  for (const [key, count] of edges) {
    const [a, b] = key.split(",").map((i) => points[i]);
    assert.equal(count, [0, 2].some((i) => a[i] === b[i] && Math.abs(a[i]) === 300) ? 1 : 2, key);
  }
});

test("dirt, rubble and steel take snow as ground does, and the crane and other models as roofs do", () => {
  const model = siteModel("w2", square(60), () => 0), count = (m) => {
    const g = modelGeometry([m], () => 0), wall = g.attributes.aWall, paint = g.attributes.aPaint, yard = new Set(), roof = new Set();
    for (let i = 0; i < wall.count; i++) if (wall.getY(i) < 0) (wall.getX(i) < -1.5 ? yard : roof).add(`#${new Color(paint.getX(i), paint.getY(i), paint.getZ(i)).getHexString()}`);
    return { yard, roof };
  };
  const lying = [DIRT, STEEL, ...RUBBLE], { yard, roof } = count(model);
  assert.ok(yard.has(DIRT) && yard.has(STEEL) && [...yard].every((c) => lying.includes(c)));
  assert.ok(roof.size > 0 && !lying.some((c) => roof.has(c)));
  // Another model may use the same color on a real roof.
  assert.equal(count({ ...model, site: undefined }).yard.size, 0);
});

test("people and cars stand on a site's dirt as it is drawn, not on the ground below it", () => {
  // A ridge, and a hollow that the dirt spans.
  for (const earth of [() => 0, (x) => 6 - 0.45 * Math.abs(x - 3.2), (x, z) => -0.6 * Math.exp(-((x - 9) ** 2 + (z + 7) ** 2) / 9)]) {
    const model = siteModel("w2", square(60), earth), points = cornersOf(model), world = worldOf(solidsOf({ buildings: [], models: [model] }, earth, true), earth, []);
    const dirt = model.faces.find(([color]) => color === DIRT).slice(2);
    for (let i = 0; i < dirt.length; i += 3) {
      const [x, y, north] = [0, 1, 2].map((j) => (points[dirt[i]][j] + points[dirt[i + 1]][j] + points[dirt[i + 2]][j]) / 30), z = -north, up = Math.max(y, earth(x, z));
      assert.ok(Math.abs(world.ground(x, z) - up) < 1e-6);
      assert.ok(Math.abs(world.floor(x, earth(x, z) + 0.05, z) - up) < 1e-6);
    }
    assert.equal(world.ground(40, 0), earth(40, 0));
    world.setSolids([], () => 0);
    assert.equal(world.ground(5, 5), earth(5, 5));
  }
});

test("an empty construction lot supersedes its nested tower, not at the planned height", () => {
  const dir = folder();
  const tower = way(1, { building: "construction", height: "374" }, 20);
  const map = { buildings: [tower], parts: [], ground: [] };
  const { scene } = buildScene({ ...place, kind: "city", map });
  assert.equal(scene.buildings.length, 0);
  saveSites(dir, place, scene, [tower, way(2, { landuse: "construction" }, 60)], () => {}, today);
  assert.equal(addSites(dir, place, scene, groundOf), 1);
  const [model] = scene.models, corners = cornersOf(model);
  assert.equal(model.id, "w2");
  assert.ok(model.open && model.hollow);
  assert.ok(corners.every(([x, z, y]) => Math.abs(x) < 310 && Math.abs(y) < 310 && z < 600));
  assert.ok(corners.some(([, z]) => z > 300));
  const lights = model.faces.filter(([, kind]) => kind === "lit").flatMap((face) => face.slice(2));
  assert.ok(lights.length && lights.every((i) => corners[i][1] > 300));
  assert.ok(modelGeometry([model], () => 0).attributes.position.array.every(Number.isFinite));
  const next = { buildings: [] };
  saveSites(dir, place, next, [tower], () => {}, today);
  addSites(dir, place, next, groundOf);
  assert.ok(cornersOf(next.models[0]).every(([, z]) => z < 50));
  assert.ok(!next.models[0].faces.some(([, kind]) => kind === "lit"));
  saveSites(dir, place, next, [way(1, { building: "apartments" }, 20)], () => {}, today);
  assert.ok(!existsSync(join(dir, "sites.json")));
});

test("a busy map keeps every separated construction yard through preparation", () => {
  const dir = folder(), scene = { buildings: [] };
  const yards = Array.from({ length: 40 }, (_, i) => ({
    ...way(i + 1, { landuse: "construction" }, 20),
    geometry: [...square(20), square(20)[0]].map(([x, y]) => p.from([x + (i - 20) * 60, y])),
  }));
  saveSites(dir, place, scene, yards, () => {}, today);
  assert.equal(addSites(dir, place, scene, groundOf), yards.length);
});

test("completed buildings, other models and streets crossing a site win over construction", () => {
  const sites = [["w1136100460", square(60)]];
  assert.deepEqual(vacant({ completed: [{ id: "w1136100460" }] }, { buildings: [] }, sites), []);
  for (const scene of [
    { buildings: [["w5", 20, ...square(10).flat()]] },
    { models: [{ id: "w9", corners: [-20, 0, -20, 40, 90, 40] }] },
    { roads: [[6, -90, 0, 90, 0]] },
    { decks: [[6, 0, -90, 12, 0, 90, 12]] },
  ]) assert.deepEqual(vacant(place, { buildings: [], ...scene }, sites), []);
});

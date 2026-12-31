import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import * as THREE from "three";
import { addPower, checkPower, powerFrom } from "../src/builder/power.mjs";
import { seatsOf } from "../src/engine/explore/bird-seats.ts";
import { worldOf } from "../src/engine/explore/collide.ts";
import { driveOf } from "../src/engine/explore/drive.ts";
import { powerOf } from "../src/engine/explore/power.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { streetsOf } from "../src/engine/explore/streets.ts";
import { thingsOf } from "../src/engine/explore/things.ts";
import { footpaths } from "../src/engine/explore/walks.ts";

const LAT = 40, KX = 111320 * Math.cos((LAT * Math.PI) / 180), place = { center: [LAT, -80], reach: 1000 };
const at = (east, north) => ({ lat: LAT + north / 111320, lon: -80 + east / KX });
const node = (id, east, north, tags) => ({ type: "node", id, ...at(east, north), tags });
const way = (id, nodes, tags = {}, geometry = nodes.map((n) => at(n * 10, 0))) => ({ type: "way", id, nodes: nodes.map((n) => n), geometry, tags });
const base = { source: "OpenStreetMap contributors", license: "ODbL", read: "2026-12-31" };

test("keeps mapped supports, flags shared lamps and transformers, and connects explicit supports", () => {
  const made = powerFrom([
    node(1, 0, 0, { power: "pole", material: "wood", height: "10 m", highway: "street_lamp" }),
    node(2, 100, 0, { power: "transformer", transformer: "distribution", support: "pole", material: "concrete" }),
    node(3, 200, 0, { power: "tower", height: "30" }),
    way(7, [1, 2, 3], { power: "line", cables: "3" }),
    way(8, [3, 2, 1], { power: "line", cables: "3" }),
  ], place);
  assert.deepEqual(made.poles, [
    ["n1", 40, -80, "pole", 10, "wood", 2],
    ["n2", 40, -79.998827, "pole", 0, "concrete", 1],
    ["n3", 40, -79.997655, "tower", 30, "", 0],
  ]);
  assert.deepEqual(made.spans, [["w7", 0, 1, "line", 3], ["w7", 1, 2, "line", 3]]);
  assert.deepEqual(checkPower({ ...base, ...made }, place), []);
});

test("keeps standalone telecom poles, clips supports outside the map, and rejects buried or unsafe lines", () => {
  const made = powerFrom([
    node(1, -1100, 0, { power: "pole" }),
    node(2, -900, 0, { telecom: "pole" }),
    node(3, 900, 0, { telecom: "pole" }),
    node(4, 1100, 0, { power: "pole" }),
    way(9, [1, 2, 3, 4], { telecom: "line" }),
    way(10, [2, 3], { power: "line", location: "underground" }),
    way(11, [2, 3], { power: "line" }, [at(-900, 0), at(9000, 0)]),
  ], place);
  assert.deepEqual(made.poles.map((p) => p[0]), ["n2", "n3"]);
  assert.deepEqual(made.spans, [["w9", 0, 1, "telecom", 0]]);
});

test("does not turn transformer pads or gaps in a way into supports", () => {
  const made = powerFrom([
    node(1, 0, 0, { power: "pole", transformer: "distribution" }),
    node(2, 10, 0, { power: "transformer", transformer: "distribution" }),
    node(3, 20, 0, { power: "pole" }),
    node(4, 30, 0, { power: "pole" }),
    way(12, [1, 2, 3], { power: "line", cables: "2" }),
    way(13, [1, 99, 3], { power: "line", cables: "2" }),
    way(14, [3, 4], { power: "line", wires: "bundle" }),
    way(15, [3, 4], { telecom: "cable" }),
    way(16, [3, 4], { telecom: "cable", location: "overhead" }),
  ], place);
  assert.deepEqual(made.poles.map((p) => [p[0], p[6]]), [["n1", 1], ["n3", 0], ["n4", 0]]);
  assert.deepEqual(made.spans, [["w14", 1, 2, "line", 0]]);
});

test("checkPower reports malformed metadata and rows", () => {
  assert.equal(checkPower({ ...base, poles: [], spans: [] }, place).length, 0);
  assert.ok(checkPower({ ...base, poles: [["n1", 40, -80, "pole", -1, "wood", 0]], spans: [] }, place).length);
  assert.ok(checkPower({ ...base, poles: [["n1", 40, -80, "pole", 0, "", 0], ["n2", 40, -79.99, "pole", 0, "", 0]], spans: [["w1", 0, 1, "line", 13]] }, place).length);
  assert.ok(checkPower(null, place).length);
});

test("addPower writes only successful, non-empty results and removes an old empty result", async () => {
  const folder = join(".cache", `power-test-${process.pid}`);
  mkdirSync(folder, { recursive: true });
  try {
    writeFileSync(join(folder, "place.json"), JSON.stringify({ ...place, name: "Here" }));
    const file = join(folder, "power.json"), messages = [], run = (read) => addPower(folder, (s) => messages.push(s), { read, day: base.read });
    const mapped = () => [node(1, 0, 0, { power: "pole" }), node(2, 20, 0, { power: "pole" }), way(1, [1, 2], { power: "minor_line", "disused:power": "line" })];
    await run(mapped);
    const first = readFileSync(file, "utf8");
    assert.deepEqual(JSON.parse(first), { ...base, ...powerFrom(mapped(), place), spans: [] });
    await run(mapped);
    await assert.rejects(run(async () => { throw new Error("service unavailable"); }), /service unavailable/);
    assert.equal(readFileSync(file, "utf8"), first);
    await run(() => []);
    assert.ok(!existsSync(file));
    assert.match(messages.at(-1), /Removed power.json/);
    await run(() => []);
    assert.match(messages.at(-1), /none in Here/);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test("perches follow the visible sag, while only the two poles stop people", () => {
  const scene = new THREE.Scene(), roads = roadsOf([]), ground = () => 0, things = thingsOf(ground, roads);
  const file = { poles: [["n1", -20, 0, "pole", 10, "wood", 3], ["n2", 20, 0, "telecom", 8, "", 0]], spans: [["w3", 0, 1, "minor_line", 3]] };
  let blocked = false;
  const lines = powerOf(scene, roads, { ground, bridge: () => -Infinity, fits: (x) => !blocked || Math.abs(x) > 1 }, {}, file, (p) => p, things.power);
  const draw = (x) => { for (let i = 0; i < 10; i++) lines.follow(x, 0, blocked); };
  draw(1000);
  assert.equal(scene.children.length, 0);
  draw(0);
  const [wire] = lines.wires(0, 0, 1), middle = wire.at(wire.along);
  assert.ok(middle.y < (wire.at(0).y + wire.at(wire.length).y) / 2);
  const mesh = scene.children.find((m) => m.isLineSegments && m.visible);
  assert.ok(mesh.geometry.drawRange.count > 0);
  const points = mesh.geometry.attributes.position;
  assert.ok(Math.abs(points.getY(7) - middle.y) < 1e-5);
  assert.equal(things.push({ ...middle }, 0.3, 1.8), false);
  assert.equal(things.push({ x: -20, y: 0, z: 0 }, 0.3, 1.8), true);
  assert.equal(things.nearPole(-20, 0), true);
  const seats = seatsOf({ ground }, roads, things, { inland: true });
  assert.equal(seats.find("lamp", 20, 0, 1, 0.3, () => false), null, "an 8 m pole isn't a lamp");
  draw(12);
  assert.ok(wire.present());
  blocked = true;
  draw(12);
  assert.ok(!wire.present());
  assert.equal(lines.wires(0, 0, 5).length, 0);
  assert.ok(!scene.children.some((m) => m.isLineSegments && m.visible));
  draw(1000);
  assert.equal(things.nearPole(-20, 0), false);
  lines.dispose();
  assert.equal(scene.children.length, 0);
});

function curbside() {
  const scene = new THREE.Scene(), roads = roadsOf([[6, -120, 0, 120, 0]]), ground = () => 0;
  const things = thingsOf(ground, roads), world = worldOf([], ground, []);
  // The reported San Francisco pole is 3.29 m into a 4 m sidewalk, with a span on either side.
  const file = { poles: [[-40, 6.58], [0, 6.29], [40, 5.82]].map(([x, z], i) => [`n${i + 1}`, x, z, "pole", 10, "", 0]),
    spans: [["w1", 0, 1, "minor_line", 1], ["w1", 1, 2, "minor_line", 1]] };
  const lines = powerOf(scene, roads, world, {}, file, (p) => p, things.power);
  for (let i = 0; i < 20; i++) lines.follow(0, 0);
  const pole = things.standing.find((p) => p.x === 0);
  assert.ok(pole && pole.z > 3 + pole.r && pole.z < 3.5);
  return { scene, roads, ground, things, world, lines, pole };
}

test("only the side with a sidewalk moves, and a crossing path stays clear", () => {
  const scene = new THREE.Scene(), ground = () => 0, streets = [[6, -120, 0, 120, 0]], roads = roadsOf(streets);
  const paving = streetsOf(scene, streets, [], ground, { uniforms: {}, defines: {} });
  paving.sidewalks(() => ({ left: true, right: false }));
  const paths = { net: roadsOf([[2, 40, 0, 40, 20]]), walks: 1 };
  const file = { poles: [[0, -5], [0, 5], [20, -5]].map(([x, z], i) => [`n${i + 1}`, x, z, "pole", 10, "", 0]), spans: [] };
  const things = thingsOf(ground, roads);
  const lines = powerOf(scene, roads, worldOf([], ground, []), {}, file, (p) => p, things.power, paths,
    (i, side) => paving.hasSidewalk(streets[i], side));
  for (let i = 0; i < 20; i++) lines.follow(0, 0);
  assert.equal(things.standing.length, 2);
  assert.ok(things.standing.some((p) => p.x === 0 && p.z < -3 - p.r && p.z > -3.5));
  assert.ok(things.standing.some((p) => p.x === 0 && p.z === 5));
  lines.dispose();
  paving.dispose();
});

test("both spans meet the curbside shaft and walkers can pass behind it but not through it", () => {
  const { scene, roads, ground, things, lines, pole } = curbside();
  const shaft = scene.children.find((m) => m.visible && m.instanceColor), matrix = new THREE.Matrix4();
  shaft.getMatrixAt(0, matrix);
  assert.ok(Math.abs(matrix.elements[14] - pole.z) < 1e-5);
  const wire = scene.children.find((m) => m.visible && m.isLineSegments).geometry;
  const points = wire.attributes.position;
  let joined = 0;
  for (let i = 0; i < wire.drawRange.count; i++) if (points.getX(i) === 0 && Math.abs(points.getZ(i) - pole.z) < 1e-5) joined++;
  assert.equal(joined, 2);
  const clear = (x, z, r) => !things.push({ x, y: 0, z }, r, 1.8);
  assert.ok(clear(0, 6.29, 0.35));
  const walk = footpaths(roads, undefined, ground, clear)(0, 5);
  assert.ok(walk.some((p) => p.z === 5 && p.x <= 0 && p.x + p.long >= 0 && p.wide === 1));
  const person = { x: 0, y: 0, z: 5 };
  for (let i = 0; i < 40; i++) { person.z -= 0.1; things.push(person, 0.35, 1.8); }
  assert.ok(person.z >= pole.z + pole.r + 0.35 - 1e-6 && person.z < 4);
  lines.dispose();
});

test("a boosted car stops at the relocated pole, not at its mapped position", () => {
  const { world, things, lines, pole } = curbside();
  const car = driveOf({ ...world, push: things.push }), at = { x: 0, y: 0, z: -10 };
  car.set(105, 0);
  for (let i = 0; i < 6; i++) {
    car.step(at, 0, 1 / 20, { gas: 1, steer: 0, boost: true, air: false });
    assert.ok(at.z + car.ends[0] + car.radius <= pole.z - pole.r + 0.002);
  }
  assert.ok(at.z > -2);
  lines.dispose();
});

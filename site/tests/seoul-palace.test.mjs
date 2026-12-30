import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { area, inside, middle, project } from "../../packages/opencities/src/builder/geo.mjs";
import { grounds } from "../scripts/art/seoul-grounds.mjs";
import { courts, tile } from "../scripts/art/seoul-palace.mjs";

const center = [37.579, 126.977];
const hall = [0, 0, 40, 0, 40, 30, 0, 30];
const ring = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => flat.slice(2 * i, 2 * i + 2));

test("a hall gets a low tiled roof without changing the other blocks' original positions", () => {
  const outside = ["w1", 90, ...hall.map((v) => v + 5000)], recorded = ["w2", 86, ...hall];
  const scene = { buildings: [outside, ["w3", 112, ...hall], recorded], parts: [], gone: [0, 2, 6] };
  const kept = structuredClone([outside, recorded]);
  assert.deepEqual(courts(scene, { w2: { height: 43 } }, center), [{ id: "w3", before: 56, after: 9 }]);
  assert.deepEqual(scene.gone, [0, 2, 3, 6]);
  assert.deepEqual(scene.buildings, kept);
  assert.equal(scene.parts.length, 1);
  const [part] = scene.parts;
  assert.deepEqual(part.slice(0, 8), [18, 0, 3, 6, 0, 3, "#aa6250", "#545454"]);
  assert.deepEqual(part.slice(9), ["w3", ...hall]);
});

test("a recorded height, a model or one raised part protects the whole building, even a named hall", () => {
  const scene = {
    buildings: [["w380863259", 94, ...hall], ["w2", 88, ...hall], ["w301276771", 16, ...hall]],
    parts: [[90, 0, 0, 0, 0, 0, "", "", 4, "w3", ...hall], [96, 12, 1, 5, 0, 3, "", "", 4, "w3", ...hall]],
    models: [{ id: "w2" }],
  };
  const before = structuredClone(scene);
  assert.deepEqual(courts(scene, { w380863259: { height: 47 } }, center), []);
  assert.deepEqual(scene, before);
});

test("the wings of a U and a keyholed gallery leave the courtyard open", () => {
  const u = [0, 0, 60, 0, 60, 60, 50, 60, 50, 10, 10, 10, 10, 60, 0, 60];
  const yard = [0, 0, 61, 1, 60, 60, 0, 60, 0, 0, 10, 10, 10, 50, 50, 50, 51, 11, 10, 10];
  const scene = {
    buildings: [["w1", 88, ...u]],
    parts: [[16, 0, 1, 5, 0, 3, "#b36161", "#3c3c3c", 1, "r2", ...yard]],
  };
  courts(scene, {}, center);
  for (const [id, original, height, kind] of [["w1", u, 6, 3], ["r2", yard, 8, 1]]) {
    const parts = scene.parts.filter((p) => p[9] === id);
    assert.ok(parts.length >= (id === "w1" ? 3 : 4));
    let sum = 0;
    for (const p of parts) {
      assert.equal(p[8], parts[0][8]);
      assert.deepEqual([p[0], p[2], p[4]], [height * 2, kind, 0]);
      const wing = ring(p.slice(10));
      assert.ok(area(wing) >= 4 && inside(middle(wing), ring(original)));
      assert.ok(!inside([30, 30], wing));
      sum += area(wing);
    }
    assert.ok(Math.abs(sum / area(ring(original)) - 1) < 0.01);
  }
  assert.ok(scene.parts.filter((p) => p[9] === "r2").every((p) => p[6] === "#b36161" && p[7] === "#3c3c3c"));
  assert.ok(scene.parts.filter((p) => p[9] === "w1").every((p) => p[8] !== 1 && p[8] < 100000));
  const once = JSON.stringify(scene);
  assert.deepEqual(courts(scene, {}, center), []);
  assert.equal(JSON.stringify(scene), once);
});

test("a narrow yard with no room for two wings keeps its outline under flat tiles", () => {
  const tiny = [0, 0, 6, 0, 6, 6, 4, 6, 4, 2, 3, 2, 3, 6, 0, 6];
  const scene = { buildings: [["w1", 30, ...tiny]] };
  courts(scene, {}, center);
  assert.equal(scene.parts.length, 1);
  const [part] = scene.parts;
  assert.deepEqual(part.slice(0, 4), [12, 0, 0, 0]);
  assert.equal(part[7], "#545454");
  assert.deepEqual(part.slice(10), tiny);
  assert.deepEqual(courts(scene, {}, center), []);
});

test("estimates, two tiers and later buildings are unchanged on a second run", () => {
  const scene = { buildings: [
    ["w1", 70, 0, 0, 18, 0, 18, 18, 0, 18],
    ["w2", 70, 0, 0, 30, 0, 30, 20, 0, 20],
    ["w3", 70, 0, 0, 140, 0, 140, 10, 0, 10],
    ["w380863259", 16, ...hall], ["w170403825", 75, ...hall], ["w517072312", 111, ...hall],
    ["w772867875", 70, ...hall.map((v) => v + 5000)],
  ], parts: [] };
  courts(scene, {}, center);
  const parts = (id) => scene.parts.filter((p) => p[9] === id);
  assert.deepEqual(["w1", "w2", "w3", "w772867875"].map((id) => parts(id)[0][0] / 2), [6, 7, 6, 5]);
  const [low, high] = parts("w380863259");
  assert.deepEqual([low[2], high[2], high[0]], [1, 1, 43]);
  assert.ok(low[0] - low[3] < high[1] && high[1] < low[0]);
  assert.equal(low[8], high[8]);
  assert.deepEqual(high.slice(10), [4, 3, 36, 3, 36, 27, 4, 27]);
  assert.deepEqual(parts("w170403825")[0].slice(0, 6), [21, 0, 1, 7, 0, 1]);
  assert.deepEqual(parts("w517072312")[0].slice(0, 4), [28, 0, 0, 0]);
  const once = JSON.stringify(scene);
  assert.deepEqual(courts(scene, {}, center), []);
  assert.equal(JSON.stringify(scene), once);
});

test("the outline of all Unhyeongung is left out, and the halls inside stay", () => {
  const scene = { buildings: [["w184444070", 93, 0, 260, 90, 260, 90, 440, 0, 440], ["w1", 88, 20, 360, 60, 360, 60, 390, 20, 390]] };
  const changes = courts(scene, {}, [37.5745, 126.987]);
  assert.deepEqual(changes[0], { id: "w184444070", before: 46.5, after: 0 });
  assert.deepEqual([...new Set(scene.parts.map((p) => p[9]))], ["w1"]);
  assert.deepEqual([scene.buildings, scene.gone], [[], [0, 1]]);
});

test("Seoul has no other unrecorded buildings over 11 m in the palace grounds", () => {
  const folder = process.env.SEOUL_FOLDER ?? fileURLToPath(new URL("../../places/kr/seoul/", import.meta.url));
  const read = (name) => JSON.parse(readFileSync(join(folder, `${name}.json`)));
  const scene = read("scene"), facts = read("facts"), map = project(read("place").center);
  const yards = Object.values(grounds).map((r) => r.map(([lat, lon]) => map.to({ lat, lon })));
  const tall = new Set(["w380863259", "w170199455", "w380863258", "w181574577", "w279963624", "r18542359", "r10718798", "w517072312"]);
  const unexpected = [];
  function check(id, top, flat) {
    if (top <= 22 || facts[id]?.height != null || tall.has(id)) return;
    const at = middle(ring(flat));
    if (yards.some((yard) => inside(at, yard))) unexpected.push([id, top / 2]);
  }
  for (const [id, top, ...flat] of scene.buildings) check(id, top, flat);
  for (const p of scene.parts) check(p[9], p[0], p.slice(10));
  assert.deepEqual(unexpected, []);
});

test("on the old grounds a gallery gets its own tiled roofs, and no roof is left to the paint of the city", () => {
  const l = [0, 0, 60, 0, 60, 60, 50, 60, 50, 10, 0, 10], away = hall.map((v) => v + 5000);
  const kept = [[12, 0, 0, 0, 0, 0, "", "", 4, "w4", ...away], [12, 0, 1, 4, 0, 3, "#aa6250", "#123456", 5, "w5", ...hall]];
  const scene = { parts: [[12, 4, 0, 0, 0, 0, "#c68080", "", 1, "w1", ...l], [14, 0, 0, 0, 0, 0, "", "", 2, "w2", ...hall], [30, 14, 1, 6, 0, 0, "", "", 2, "w2", ...hall], ...structuredClone(kept)] };
  assert.equal(tile(scene, center), 3);
  const gallery = scene.parts.filter((p) => p[9] === "w1");
  assert.ok(gallery.length > 1 && gallery.every((p) => p[0] === 12 && p[1] === 4 && p[2] === 3 && p[7] === "#545454"));
  assert.ok(Math.abs(gallery.reduce((sum, p) => sum + area(ring(p.slice(10))), 0) / area(ring(l)) - 1) < 0.01);
  assert.deepEqual(scene.parts.filter((p) => p[9] === "w2").map((p) => p[7]), ["#bab7ae", "#545454"]);
  assert.deepEqual(scene.parts.slice(-2), kept);
  assert.equal(tile(scene, center), 0);
});

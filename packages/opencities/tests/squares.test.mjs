import assert from "node:assert/strict";
import * as THREE from "three";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { buildingGeometry } from "../src/engine/build.ts";
import { compact } from "../src/engine/corners.ts";
import { USE, useOf } from "../src/engine/data.ts";
import { decksOf, groundOf } from "../src/engine/hills.ts";
import { modelGeometry } from "../src/engine/models.ts";
import { hutsIn, roofed } from "../src/engine/huts.ts";
import { partGeometry } from "../src/engine/parts.ts";
import { solidsOf } from "../src/engine/pick.ts";
import { bringIn, cut, listed, numbersOf, turnOf } from "../src/engine/squares.ts";
import { withLook } from "../src/look.mjs";
import { lookOf, STYLES } from "../src/engine/styles.ts";
import { weightOfPlace } from "../src/weight.mjs";

THREE.ColorManagement.enabled = false;
const read = (id) => JSON.parse(readFileSync(new URL(`../../../places/${id}/scene.json`, import.meta.url), "utf8"));
const centerOf = (id) => JSON.parse(readFileSync(new URL(`../../../places/${id}/place.json`, import.meta.url), "utf8")).center;
const bare = (s) => ({ reach: s.reach, buildings: s.buildings, parts: s.parts, roads: [], decks: s.decks, posts: s.posts, deckColors: s.deckColors, banks: s.banks, gone: s.gone, joinedFrom: s.joinedFrom, stadiums: [], hills: s.hills });
/** Every triangle as text, sorted, so two shapes can be compared whatever their order. */
const triangles = (list) => {
  const out = [];
  for (const g of list) {
    const names = Object.keys(g.attributes), at = g.index.array;
    for (let i = 0; i < at.length; i += 3) out.push([0, 1, 2].map((k) => names.map((n) => { const a = g.attributes[n]; return Array.prototype.join.call(a.array.subarray(at[i + k] * a.itemSize, (at[i + k] + 1) * a.itemSize), ","); }).join(";")).join("|"));
  }
  return out.sort();
};

for (const id of ["us/hanover", "us/scottsdale"]) test(`squares of ${id} hold exactly what the whole map draws`, () => {
  const data = bare(read(id)), look = lookOf(withLook(fileURLToPath(new URL(`../../../places/${id}`, import.meta.url)), JSON.parse(readFileSync(new URL(`../../../places/${id}/place.json`, import.meta.url), "utf8")))), ground = groundOf(data.hills), known = () => 0, raised = { ground, banks: data.banks ?? (data.posts && []), posts: data.posts };
  const { flat, tiled, numbers } = roofed(data.buildings, look.tiles, numbersOf(data.buildings.length, data.gone), hutsIn(data)), { base, spots, rows } = cut(data, centerOf(id), look.tiles);
  const whole = [buildingGeometry({ ...data, buildings: flat }, ground, known, look, numbers), partGeometry([...(data.parts ?? []), ...tiled], known, ground, look), decksOf(data.decks ?? [], look.road, data.deckColors, raised)()];
  const roads = decksOf(base.decks ?? [], look.road, base.deckColors, raised), pieces = spots.flatMap((s) => {
    const { b, p, t } = rows.get(s.key);
    return [buildingGeometry({ ...base, stadiums: [], buildings: b.map(([, ...r]) => r) }, ground, known, look, b.map(([n]) => n)), partGeometry([...p, ...t], known, ground, look), roads(s.d ?? [], s.o ?? [])];
  });
  assert.ok(spots.length > 1);
  assert.deepEqual(triangles(pieces), triangles(whole));
  // The same buildings can be tapped.
  const spell = (l) => l.map((s) => JSON.stringify([s.id, s.low, s.high, s.ring])).sort();
  assert.deepEqual(spell([...rows.values()].flatMap((r) => solidsOf(listed(r), ground, true))), spell(solidsOf(data, ground, true)));
});

test("regional bays fit whole walls without changing contributed buildings or towers", () => {
  const [london, bordeaux, tokyo] = ["london", "bordeaux", "tokyo"].map((style) => lookOf({ style }));
  const ring = [0, 0, 120, 0, 120, 20, 0, 20], ground = () => 0;
  const block = (style, index, kind = 0, height = 24) => buildingGeometry({ buildings: [["w1", height, ...ring]], stadiums: [] }, ground, () => kind, style, [index]);
  const bays = (g) => g.attributes.aWall.getX(1) - g.attributes.aWall.getX(0);
  const counts = [london, bordeaux, tokyo].map((style) => bays(block(style, 1)));
  assert.ok(counts.every(Number.isInteger));
  assert.ok(counts[0] > counts[1] && counts[1] > counts[2]);
  assert.notEqual(bays(block(london, 2)), counts[0]);
  for (const [kind, height] of [[3, 24], [0, 90]]) {
    assert.deepEqual(block(london, 1, kind, height).attributes.aWall.array, block(tokyo, 1, kind, height).attributes.aWall.array);
  }
  const part = (style, kind) => partGeometry([[24, 0, 0, 0, 0, 4, "", "", 1, "w1", ...ring]], () => kind, ground, style).attributes.aWall.array;
  assert.notDeepEqual(part(london, 0), part(tokyo, 0));
  assert.deepEqual(part(london, 3), part(tokyo, 3));
});

test("smaller numbers keep positions and what picks a wall's look exact", () => {
  const ring = [0, 0, 40, 0, 40, 30, 0, 30], make = () => partGeometry([[60, 0, 3, 8, 0, 1, "#a2553f", "", 7, "w1", ...ring]], () => 2, () => 0), a = make(), b = compact(make());
  assert.deepEqual(b.attributes.position.array, a.attributes.position.array);
  assert.deepEqual(b.attributes.aWall.array, a.attributes.aWall.array);
  for (let i = 0; i < a.attributes.position.count; i++) {
    const [seed, kind, facade, tall] = a.attributes.aBuild.array.subarray(i * 4), both = b.attributes.aTurn.array[i * 4 + 3];
    assert.deepEqual([b.attributes.aLow.array[i * 2], Math.floor(both / 8), both % 8, b.attributes.aLow.array[i * 2 + 1]], [seed, kind, facade, tall]);
    for (let k = 0; k < 3; k++) {
      assert.ok(Math.abs(b.attributes.aTurn.array[i * 4 + k] / 32767 - a.attributes.normal.array[i * 3 + k]) < 1e-4);
      if (a.attributes.aPaint.array[i * 3] >= 0) assert.ok(Math.abs(b.attributes.aPaint.array[i * 4 + k] / 255 - a.attributes.aPaint.array[i * 3 + k]) < 1e-6);
      else assert.equal(b.attributes.aPaint.array[i * 4 + 3], 0);
    }
  }
});

test("buildings keep their numbers when others are taken out", () => assert.deepEqual(numbersOf(4, [0, 2, 3]), [1, 4, 5, 6]));

test("what a building is used for reaches its windows, apart from how much is known", () => {
  const ring = [0, 0, 40, 0, 40, 30, 0, 30], uses = { w1: USE.home, w2: USE.office };
  const { rows } = cut({ buildings: [["w1", 60, ...ring], ["w2", 60, ...ring.map((v) => v + 200)], ["w3", 60, ...ring.map((v) => v + 400)]], stadiums: [], roads: [], green: [], water: [] }, [40, -74], undefined, () => 2, false, undefined, (id) => uses[id] ?? 0);
  const all = Object.assign({}, ...[...rows.values()].map((r) => r.u ?? {}));
  assert.deepEqual(all, { w1: USE.home, w2: USE.office });
  const both = compact(buildingGeometry({ buildings: [["w1", 60, ...ring]], stadiums: [] }, () => 0, () => 2, undefined, undefined, false, false, (id) => uses[id])).attributes.aTurn.array[3];
  // The shader reads it as floor(known / 4) for the use, and the rest for how much is known.
  const known = Math.floor(both / 8);
  assert.deepEqual([Math.floor(known / 4), known % 4], [USE.home, 2]);
  assert.deepEqual([useOf({ use: "apartments" }), useOf({ use: "hotel" }), useOf({ use: "church" }), useOf({ use: "retail" }), useOf()], [USE.home, USE.hotel, USE.none, USE.guess, USE.guess]);
});

test("buildings keep their look when one is drawn by hand, also where some get pitched roofs", () => {
  // Small houses, which may get a tile roof, between large blocks, which never do.
  const buildings = Array.from({ length: 60 }, (_, i) => { const x = i * 200, [w, d] = i % 3 ? [20, 30] : [90, 120]; return [`w${i}`, i % 3 ? 12 : 40, x, 0, x + w, 0, x + w, d, x, d]; });
  const looks = (scene) => { const { rows } = cut(scene, [52.24, 21.011], STYLES.newengland.tiles), all = [...rows.values()]; return new Map([...all.flatMap((r) => r.b.map(([n, id]) => [id, `flat ${n}`])), ...all.flatMap((r) => r.t.map((p) => [p[9], `tiled ${p[8]} ${p[7]}`]))]); };
  const whole = looks({ buildings }), some = looks({ buildings: buildings.filter((_, i) => i !== 30 && i !== 41), gone: [30, 41] });
  assert.ok([...whole.values()].some((l) => l.startsWith("tiled")) && [...whole.values()].some((l) => l.startsWith("flat")));
  assert.equal(some.size, 58);
  for (const [id, look] of some) assert.equal(look, whole.get(id), id);
});

test("squares of London hold every landmark once, just as the whole map draws it", () => {
  const { models } = read("gb/london"), { base, spots, rows } = cut({ ...bare(read("gb/london")), models }, centerOf("gb/london"), undefined, (id) => (id === models[0].id ? 2 : 0)), all = [...rows.values()], known = () => 0;
  assert.deepEqual(base.models, []);
  assert.deepEqual(all.flatMap((r) => (r.m ?? []).map(([n]) => n)).sort((a, b) => a - b), models.map((_, i) => i));
  assert.deepEqual(triangles(all.flatMap((r) => (r.m ?? []).map(([n, m]) => modelGeometry([m], known, [n])))), triangles([modelGeometry(models, known)]));
  // The square's own box holds the landmark, so it is never skipped while in view.
  for (const s of spots) for (const [, m] of rows.get(s.key).m ?? []) { const [h] = [Math.max(...solidsOf({ buildings: [], models: [m] }, known, true).map((x) => x.high))]; assert.ok(!Number.isFinite(h) || s.high >= h - 1); }
  // What is known about a building travels with its square.
  if (models[0].id) assert.equal(rows.get(spots.find((s) => rows.get(s.key).m?.some(([n]) => n === 0)).key).k[models[0].id], 2);
});

test("squares in view come first, and one that fails doesn't stop the others", async () => {
  // Looking north from the center.
  const eye = { x: 0, z: 0, angle: 0, half: 0.4 }, spot = (key, x, y) => ({ key, box: [x - 100, y - 100, x + 100, y + 100], high: 10 });
  const spots = [spot("behind", 0, -4000), spot("ahead far", 0, 6000), spot("ahead", 0, 2000), spot("lost", 5000, -5000)];
  assert.ok(turnOf(spots[1], eye) < 0 && turnOf(spots[0], eye) > 0);
  const order = [], stream = bringIn({ spots, load: async (key) => { if (key === "lost") throw new Error("lost"); return { b: [], p: [], t: [] }; }, steps: (s) => [() => order.push(s.key)], eye: () => eye });
  await stream.opening;
  assert.deepEqual(order, ["ahead", "ahead far"]);
  const missed = await stream.whole;
  assert.deepEqual(order, ["ahead", "ahead far", "behind"]);
  assert.deepEqual(missed.map((s) => s.key), ["lost"]);
  assert.equal(stream.busy(), false);
});

test("the check knows how much graphics memory a place takes", () => {
  const mb = weightOfPlace(fileURLToPath(new URL("../../../places/us/hanover", import.meta.url))) / 1e6;
  assert.ok(mb > 3 && mb < 6, `${mb} MB`);
});

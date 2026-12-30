import assert from "node:assert/strict";
import * as THREE from "three";
import test from "node:test";
import { stairsFrom } from "../src/builder/stairs.mjs";
import { checkMosaics, checkStairs } from "../src/check.mjs";
import { DESKTOP, planting, sheetOf } from "../src/engine/explore/garden.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { bankAt, banksOf, beside, flightsOf, plantedOn, stairsOf, stretchesOf, treadAt, treadsOf } from "../src/engine/explore/stairs.ts";
import { unpack } from "../src/engine/garden-kinds.mjs";

const place = { center: [37.76, -122.44], reach: 1000 }, KX = 111320 * Math.cos((37.76 * Math.PI) / 180);
const at = ([east, north]) => [-122.44 + east / KX, 37.76 + north / 111320];
/** One of Overture's rows, with corners in meters east and north of the middle. */
const row = (way, points, more = {}) => ({ class: "steps", sources: [{ dataset: "OpenStreetMap", record_id: `${way}@3` }], geometry: { type: "LineString", coordinates: points.map(at) }, ...more });
const joint = (id, at) => ({ connector_id: id, at });
const spot = ([lat, lon]) => [(lon + 122.44) * KX, -(lat - 37.76) * 111320];
/** Ground that climbs to the east. */
const hill = (slope) => (x) => x * slope;
const everywhere = () => 9, none = { near: () => [] };
const flight = (points, kind = "steps") => flightsOf({ flights: [["w1", kind, stairsFrom([row("w1", points)], place)[0][2]]] }, spot)[0];

test("only stairs outdoors at street level are read, each under its own map id", () => {
  const rows = [row("w2", [[0, 0], [10, 0]]), row("w2", [[10, 0], [20, 0]]), row("w1", [[0, 9], [10, 9]], { road_surface: [{ value: "gravel" }], width_rules: [{ value: 3.04 }] }), row("w3", [[0, 0], [10, 0]], { road_flags: [{ values: ["is_tunnel"] }] }),
    row("w4", [[0, 0], [10, 0]], { level_rules: [{ value: -1 }] }), row("w5", [[0, 0], [1500, 0]]), row("w6", [[0, 0], [10, 0]], { class: "footway" })];
  assert.deepEqual(stairsFrom(rows, place).map(([id, kind, , wide]) => [id, kind, wide]), [["w1", "trail", 3], ["w2", "steps", undefined], ["w2-2", "steps", undefined]]);
  assert.deepEqual(stairsFrom(rows, place), stairsFrom([...rows].reverse(), place));
});
test("a short path between two flights is their landing, and a long one isn't", () => {
  const rows = (gap) => [row("w1", [[0, 0], [10, 0]], { connectors: [joint("a", 0), joint("b", 1)] }), row("w2", [[10 + gap, 0], [30 + gap, 0]], { connectors: [joint("c", 0)] }), row("w3", [[0, 0], [10 + gap, 0], [100, 0]].slice(1).map((p, i) => (i ? p : [10, 0])), { class: "footway", connectors: [joint("b", 0), joint("c", gap / 90)] })];
  const short = stairsFrom(rows(5), place).find((f) => f[1] === "landing"), line = unpack(short[2]).map(spot);
  assert.ok(Math.abs(line[1][0] - line[0][0] - 5) < 0.3);
  assert.equal(stairsFrom(rows(40), place).some((f) => f[1] === "landing"), false);
});
test("steps follow the slope: each rises about 16 cm, and a flat part becomes a landing", () => {
  const h = Array.from({ length: 81 }, (_, i) => { const s = i / 4; return s < 8 ? s * 0.5 : s < 12 ? 4 : 4 + (s - 12) * 0.5; }), steps = treadsOf(h, 20);
  assert.ok(Math.abs(steps.at(-1).high - 8) < 0.01);
  for (let i = 1; i < steps.length; i++) { const rise = steps[i].low - steps[i - 1].low; assert.ok(rise > 0.12 && rise < 0.2, String(rise)); }
  assert.ok(steps.some((s) => s.to - s.from > 3.5), "the landing");
  const back = treadsOf([...h].reverse(), 20);
  assert.equal(back.length, steps.length);
  assert.ok(back[0].high > back.at(-1).high);
});
test("a flight along a street moves onto the sidewalk, and one that crosses it stays", () => {
  const net = roadsOf([[10, -100, 0, 100, 0]]);
  const moved = beside([[-10, 4], [10, 4]], net);
  assert.ok(moved);
  for (const [, z] of moved.line) assert.ok(z > 5.5, String(z));
  assert.equal(beside([[0, 8], [0, 20]], net), null);
  assert.equal(beside([[-10, 40], [10, 40]], net), null);
});
test("a short landing is level, and the flights beside it take up the climb", () => {
  const [p] = [([a, b]) => stairsFrom([row("w1", [a, b])], place)[0][2]], [low, flat, high] = flightsOf({ flights: [["w1", "steps", p([[0, 0], [3, 0]])], ["w2", "landing", p([[3, 0], [5, 0]])], ["w3", "steps", p([[5, 0], [8, 0]])]] }, spot);
  assert.deepEqual([low.open, flat.open, high.open], [[true, false], [false, false], [false, true]]);
  const of = (f) => stretchesOf(f, hill(0.4), everywhere, none)[0].treads, landing = of(flat);
  assert.ok(Math.abs(landing[0].low - landing.at(-1).high) < 1e-6);
  assert.ok(Math.abs(of(low).at(-1).high - landing[0].low) < 0.02, "the lower flight ends on it");
  assert.ok(of(high)[0].low - landing[0].low < 0.25, "the upper one starts from it");
  assert.ok(of(low).length > 9);
});
test("people climb it step by step, from the ground to the top", () => {
  const f = flight([[0, 0], [12, 0]]), [s] = stretchesOf(f, hill(0.5), everywhere, none);
  let last = 0;
  for (let x = 0.1; x < 12; x += 0.1) { const y = treadAt(s, x, 0); assert.ok(y >= x * 0.5 - 0.01 && y - last < 0.45, `${x}: ${y}`); assert.ok(y >= last - 1e-6); last = y; }
  assert.ok(last > 5.8);
  assert.equal(treadAt(s, 6, 3), -Infinity);
});
test("a flight is as narrow as the space it has, and none is drawn through a house", () => {
  const f = flight([[0, 0], [12, 0]]);
  assert.ok(Math.abs(stretchesOf(f, hill(0.5), () => 0.7, none)[0].half - 0.67) < 0.01);
  assert.equal(stretchesOf(f, hill(0.5), () => 0, none).length, 0);
  const cut = stretchesOf(f, hill(0.5), (x) => (x > 5 && x < 7 ? 0 : 9), none);
  assert.equal(cut.length, 2);
});
test("stairs on flat ground are only paving", () => assert.equal(stretchesOf(flight([[0, 0], [12, 0]]), () => 0, everywhere, none)[0].up, 0));
test("the city draws what is near, leaves a landmark's own floor alone, and cleans up", () => {
  const scene = new THREE.Scene(), world = { ground: hill(0.5), near: () => [], decksBy: () => [], push: () => false }, file = { flights: [[...["w1", "steps"], stairsFrom([row("w1", [[0, 0], [12, 0]])], place)[0][2]]] };
  const make = (laid) => { const s = stairsOf(scene, { near: () => [], away: () => 99 }, world, {}, file, spot, false, [{ name: "Tiles", flights: ["w1"], colors: ["#112233", "#445566"] }], laid); for (let i = 0; i < 5; i++) s.follow(0, 0); return s; };
  const stairs = make();
  assert.equal(scene.children.length, 1);
  assert.ok(stairs.floor(6, 3, 0, 3) > 3);
  assert.equal(stairs.floor(6, 30, 0, 30), 30, "above them nothing changes");
  assert.equal(stairs.floor(6, -5, 0, -5), -5, "nobody is lifted from far below");
  stairs.follow(900, 0);
  assert.equal(scene.children.length, 0);
  stairs.dispose();
  make(() => true);
  assert.equal(scene.children.length, 0);
});
test("nobody sinks into steps that stand high over the ground", () => {
  // A dip of 2.5 m under the middle of a flight, which the steps pass over.
  const ground = (x) => x * 0.4 - Math.max(0, 2.5 - Math.abs(x - 10) * 0.8), file = { flights: [["w1", "steps", stairsFrom([row("w1", [[0, 0], [20, 0]])], place)[0][2]]] };
  const world = { ground, near: () => [], decksBy: () => [], push: () => false }, stairs = stairsOf(new THREE.Scene(), { near: () => [], away: () => 99 }, world, {}, file, spot, false);
  for (let i = 0; i < 5; i++) stairs.follow(0, 0);
  const [s] = stretchesOf(flightsOf(file, spot)[0], ground, everywhere, none);
  let high = 0;
  for (const way of [1, -1]) {
    let y = null;
    for (let i = 0; i < 199; i++) {
      const x = way > 0 ? 0.1 + i * 0.1 : 19.9 - i * 0.1, step = treadAt(s, x, 0), now = stairs.floor(x, y ?? step, 0, ground(x));
      assert.ok(Math.abs(now - step) < 1e-6, `${x}: at ${now}, on steps at ${step}`);
      high = Math.max(high, step - ground(x));
      y = now;
      // Put there from the ground, as when roaming starts.
      assert.ok(Math.abs(stairs.floor(x, ground(x), 0, ground(x)) - step) < 1e-6);
    }
  }
  assert.ok(high > 1.5, `the steps stand ${high} m over the ground`);
  stairs.dispose();
});
test("a very long flight comes in pieces that meet", () => {
  const all = flightsOf({ flights: [["w1", "steps", stairsFrom([row("w1", [[0, 0], [130, 0], [130, 60]])], place)[0][2]]] }, spot);
  assert.equal(all.length, 5);
  for (let i = 1; i < all.length; i++) { assert.deepEqual(all[i].line[0], all[i - 1].line.at(-1)); assert.equal(all[i].open[0], false); }
  assert.equal(all[0].open[0], true);
});
test("the check names what is wrong", () => {
  const good = { source: "OpenStreetMap contributors, by way of Overture Maps", license: "ODbL", read: "2026-12-30", flights: stairsFrom([row("w1", [[0, 0], [12, 0]])], place) };
  assert.deepEqual(checkStairs(good, place), []);
  assert.equal(checkStairs({ ...good, flights: [...good.flights, ...good.flights] }, place).length, 1);
  assert.equal(checkStairs({ ...good, flights: [["w1", "ladder", good.flights[0][2]]] }, place).length, 1);
  assert.equal(checkStairs(good, { ...place, center: [38, -122.44] }).length, 1);
  assert.equal(checkStairs({ flights: [] }, place).length, 1);
  for (const words of [{ note: "Hello" }, { source: `${good.source}. Hello` }, { license: "ODbL, hello" }]) assert.equal(checkStairs({ ...good, ...words }, place).length, 1, "no words of someone's own");
  const tiles = { name: "Tiles", flights: ["w1"], colors: ["#112233", "#445566"], source: "https://example.org" };
  assert.deepEqual(checkMosaics([tiles], good), []);
  assert.deepEqual(checkMosaics(undefined, null), []);
  assert.equal(checkMosaics([{ ...tiles, flights: ["w9"] }], good).length, 1);
  assert.equal(checkMosaics([{ ...tiles, colors: ["blue"], source: "" }], good).length, 2);
});

test("the planted slope beside tiled stairs meets the steps, the next stretch and the ground", () => {
  const ground = (x) => x * 0.4, stretch = (a, b) => ({ line: [[a, 0], [b, 0]], half: 1, up: 1, beside: 0, treads: [{ from: 0, to: b - a, low: ground(a) + 0.5, high: ground(b) + 1 }] });
  const list = [stretch(0, 5), stretch(5, 9)], banks = banksOf(list, 6, ground);
  assert.equal(banks[0].ends[1], banks[1].ends[0]);
  // It starts and ends at the ground, and never stands over the steps.
  assert.ok(Math.abs(banks[0].ends[0] - ground(0)) < 0.2 && Math.abs(banks[1].ends[1] - ground(9)) < 0.2);
  assert.ok(banks[0].ends[1] <= ground(5) + 0.5 + 1e-9);
  const beside = bankAt(list[0], 4.9, 1.4, banks[0], ground), far = bankAt(list[0], 4.9, 7.2, banks[0], ground);
  assert.ok(beside > ground(4.9) + 0.4 && far < ground(4.9) + 0.1 && far >= ground(4.9));
  assert.equal(bankAt(list[0], 4.9, 9, banks[0], ground), -Infinity);
  const plants = plantedOn(list[0], banks[0], ground);
  assert.ok(plants.length > 10);
  assert.deepEqual(plants, plantedOn(list[0], banks[0], ground));
  // They let people through, while a shrub of the same size elsewhere doesn't.
  const solids = (all) => { const sheet = sheetOf(DESKTOP); for (const _ of planting(all, ...plants[0].line[0], sheet, DESKTOP, ground, () => 9)); return sheet.solid.length; };
  assert.equal(solids(plants), 0);
  assert.ok(solids(plants.map(({ y, ...p }) => p)) > 5);
  // Nothing grows over the steps.
  for (const p of plants) assert.ok(Math.abs(p.line[0][1]) - p.wide / 2 > 1);
});
test("the check names a garden that is too wide and a color that isn't one", () => {
  const said = JSON.stringify(checkMosaics([{ name: "Steps", flights: ["w1"], colors: ["#112233", "#445566"], ribbons: ["blue", "#445566"], garden: 40 }], { flights: [["w1", "steps", [0, 0, 1, 1]]] }));
  assert.match(said, /ribbons/);
  assert.match(said, /garden/);
});

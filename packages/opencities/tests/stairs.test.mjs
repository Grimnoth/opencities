import assert from "node:assert/strict";
import * as THREE from "three";
import test from "node:test";
import { stairsFrom } from "../src/builder/stairs.mjs";
import { grandStairs } from "../src/builder/wide-stairs.mjs";
import { checkMosaics, checkStairs } from "../src/check.mjs";
import { DESKTOP, planting, sheetOf } from "../src/engine/explore/garden.ts";
import { roadsOf } from "../src/engine/explore/roads.ts";
import { bankAt, banksOf, beside, flightsOf, plantedOn, stairsOf, stretchesOf, terraceLevel, terracesOf, treadAt, treadsOf } from "../src/engine/explore/stairs.ts";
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
const flight = (points, kind = "steps") => flightsOf({ flights: [["w1", kind, stairsFrom([row("w1", points)], place).flights[0][2]]] }, spot)[0];

test("only stairs outdoors at street level are read, each under its own map id", () => {
  const rows = [row("w2", [[0, 0], [10, 0]]), row("w2", [[10, 0], [20, 0]]), row("w1", [[0, 9], [10, 9]], { road_surface: [{ value: "gravel" }], width_rules: [{ value: 3.04 }] }), row("w3", [[0, 0], [10, 0]], { road_flags: [{ values: ["is_tunnel"] }] }),
    row("w4", [[0, 0], [10, 0]], { level_rules: [{ value: -1 }] }), row("w5", [[0, 0], [1500, 0]]), row("w6", [[0, 0], [10, 0]], { class: "footway" })];
  assert.deepEqual(stairsFrom(rows, place).flights.map(([id, kind, , wide]) => [id, kind, wide]), [["w1", "trail", 3], ["w2", "steps", undefined], ["w2-2", "steps", undefined]]);
  assert.deepEqual(stairsFrom(rows, place), stairsFrom([...rows].reverse(), place));
});
test("a short path between two flights is their landing, and a long one isn't", () => {
  const rows = (gap) => [row("w1", [[0, 0], [10, 0]], { connectors: [joint("a", 0), joint("b", 1)] }), row("w2", [[10 + gap, 0], [30 + gap, 0]], { connectors: [joint("c", 0)] }), row("w3", [[0, 0], [10 + gap, 0], [100, 0]].slice(1).map((p, i) => (i ? p : [10, 0])), { class: "footway", connectors: [joint("b", 0), joint("c", gap / 90)] })];
  const short = stairsFrom(rows(5), place).flights.find((f) => f[1] === "landing"), line = unpack(short[2]).map(spot);
  assert.ok(Math.abs(line[1][0] - line[0][0] - 5) < 0.3);
  assert.equal(stairsFrom(rows(40), place).flights.some((f) => f[1] === "landing"), false);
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
  const [p] = [([a, b]) => stairsFrom([row("w1", [a, b])], place).flights[0][2]], [low, flat, high] = flightsOf({ flights: [["w1", "steps", p([[0, 0], [3, 0]])], ["w2", "landing", p([[3, 0], [5, 0]])], ["w3", "steps", p([[5, 0], [8, 0]])]] }, spot);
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
test("stairs with nothing to climb are left out, and three real steps stay", () => {
  const drawn = (points, ground) => stretchesOf(flight(points), ground, everywhere, none);
  assert.deepEqual(drawn([[0, 0], [12, 0]], () => 0), [], "on flat ground");
  assert.deepEqual(drawn([[0, 0], [19, 0]], hill(0.02)), [], "a long one no steeper than a path");
  assert.equal(drawn([[0, 0], [1.5, 0]], hill(0.33))[0].up, 1, "three steps");
  assert.equal(drawn([[0, 0], [19, 0]], hill(0.05))[0].up, 1);
});
test("level stairs stay between two flights that climb, and a landing beside one", () => {
  const p = (a, b) => stairsFrom([row("w1", [a, b])], place).flights[0][2], ground = (x) => Math.min(x, 6) * 0.4 + Math.max(0, x - 16) * 0.4;
  const list = (kind, slope) => { const all = flightsOf({ flights: [["w1", "steps", p([0, 0], [6, 0])], ["w2", kind, p([6, 0], [16, 0])], ["w3", "steps", p([16, 0], [22, 0])]] }, spot); return all.map((f) => stretchesOf(f, slope, everywhere, none).length > 0); };
  assert.deepEqual(list("steps", ground), [true, true, true]);
  assert.deepEqual(list("steps", (x) => Math.min(x, 6) * 0.4), [true, false, false]);
  assert.deepEqual(list("landing", (x) => Math.min(x, 6) * 0.4), [true, true, false]);
  assert.deepEqual(list("landing", () => 0), [false, false, false]);
});
test("the city draws what is near, leaves a landmark's own floor alone, and cleans up", () => {
  const scene = new THREE.Scene(), world = { ground: hill(0.5), near: () => [], decksBy: () => [], push: () => false }, file = { flights: [[...["w1", "steps"], stairsFrom([row("w1", [[0, 0], [12, 0]])], place).flights[0][2]]] };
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
  const ground = (x) => x * 0.4 - Math.max(0, 2.5 - Math.abs(x - 10) * 0.8), file = { flights: [["w1", "steps", stairsFrom([row("w1", [[0, 0], [20, 0]])], place).flights[0][2]]] };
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
  const all = flightsOf({ flights: [["w1", "steps", stairsFrom([row("w1", [[0, 0], [130, 0], [130, 60]])], place).flights[0][2]]] }, spot);
  assert.equal(all.length, 5);
  for (let i = 1; i < all.length; i++) { assert.deepEqual(all[i].line[0], all[i - 1].line.at(-1)); assert.equal(all[i].open[0], false); }
  assert.equal(all[0].open[0], true);
});
test("the check names what is wrong", () => {
  const good = { source: "OpenStreetMap contributors, by way of Overture Maps", license: "ODbL", read: "2026-12-30", flights: stairsFrom([row("w1", [[0, 0], [12, 0]])], place).flights };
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

const square = (id, points) => { const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]); return { id, ring: points, holes: [], box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; };
const land = ({ id, ring }) => ({ subtype: "pedestrian", sources: [{ dataset: "OpenStreetMap", record_id: `${id}@1` }], geometry: { type: "Polygon", coordinates: [[...ring, ring[0]].map(at)] } });
// A square at the foot, a terrace 16 m wide and 5 m deep, and three lines side by side between them.
const foot = square("w90", [[-40, 0], [40, 0], [40, -30], [-40, -30]]), terrace = square("w91", [[-8, 12], [8, 12], [8, 17], [-8, 17]]);
const three = [-5, 0, 5].map((x, i) => row(`w${i + 1}`, [[x, 0], [x, 12]])), on = row("w4", [[0, 17], [0, 27]]);
test("lines side by side between two squares are one staircase, as wide as their edges", () => {
  const { stairs, rest } = grandStairs([-5, 0, 5].map((x, i) => ({ way: `w${i + 1}`, line: [[x, 0], [x, 12]] })), [foot, terrace]);
  assert.equal(stairs.length, 1);
  assert.equal(rest.length, 0);
  assert.ok(Math.abs(stairs[0].wide.at(-1) - 16) < 0.6 && stairs[0].wide[0] >= 10 && stairs[0].wide[0] <= 18, String(stairs[0].wide));
});
test("one line on the long edge of a square stays narrow, and one in a notch fills it", () => {
  const line = [{ way: "w1", line: [[0, 0], [0, 12]] }], far = square("w92", [[-40, 12], [40, 12], [40, 40], [-40, 40]]);
  assert.equal(grandStairs(line, [foot, far]).stairs.length, 0);
  const notch = square("w93", [[-40, 1], [-13, 1], [-13, 12], [13, 12], [13, 1], [40, 1], [40, 40], [-40, 40]]), [s] = grandStairs(line, [foot, notch]).stairs;
  assert.ok(s.wide.every((w) => Math.abs(w - 26) < 0.6), String(s.wide));
});
test("a wide staircase and its terrace are kept, drawn and climbed", () => {
  const { flights, terraces } = stairsFrom([...three, on], place, [land(foot), land(terrace)]), file = { source: "OpenStreetMap contributors, by way of Overture Maps", license: "ODbL", read: "2026-12-30", flights, terraces };
  assert.deepEqual(checkStairs(file, place), []);
  assert.deepEqual(terraces.map((t) => t[0]), ["w91"]);
  assert.equal(checkStairs({ ...file, terraces: [["w91", [1, 2]]] }, place).length, 1);
  assert.equal(checkStairs({ ...file, flights: [[...flights[0].slice(0, 3), [3]]] }, place).length, 1);
  const scene = new THREE.Scene(), ground = (x, z) => Math.max(0, -z) * 0.3, open = { near: () => [], away: () => 99 }, world = { ground, near: () => [], decksBy: () => [], push: () => false };
  const [t] = terracesOf(file, spot), y = terraceLevel(t, ground, open), s = stairsOf(scene, open, world, {}, file, spot, false);
  assert.ok(Math.abs(y - 17 * 0.3 - 0.2) < 0.02);
  for (let i = 0; i < 20; i++) s.follow(0, 0);
  // Up the outer part of the steps, and on over the terrace.
  let last = 0.2;
  for (let z = -0.5; z > -16.5; z -= 0.1) { const h = s.floor(5, last, z, ground(5, z)); assert.ok(h >= last - 0.02 && h - last < 0.45, `${z}: ${last} to ${h}`); last = h; }
  assert.ok(Math.abs(last - y) < 0.02);
  // Its side wall stops whoever stands below it, and nobody is lifted over it.
  const p = { x: 8.1, y: ground(0, -14), z: -14 };
  assert.ok(s.push(p, 0.35) && p.x > 8.3, String(p.x));
  // The low wall keeps people on the terrace, walking or running at its closed sides, unless they jump over it.
  const walk = (x, z, dx, dz, high = 0, steps = 60) => { const me = { x, y: y + high, z }; for (let i = 0; i < steps; i++) { me.x += dx; me.z += dz; s.push(me, 0.35); } return me; };
  for (const pace of [0.03, 0.15, 0.3]) {
    for (const z of [-12.8, -13.4, -14]) for (const side of [1, -1]) { const me = walk(0, z, side * pace, 0, 0, 12 / pace); assert.ok(Math.abs(me.x) < 7.4 && Math.abs(me.x) > 7.2, `${pace}: ${me.x}`); }
  }
  assert.ok(walk(6, -14, 0.1, 0, 1).x > 11);
  // The stairs on both sides of it stay open, across their width.
  for (const x of [-7, -3, 0, 4, 7]) assert.ok(Math.abs(walk(x, -14, 0, 0.1).z - -8) < 0.01, String(x));
  for (const x of [-0.6, 0, 0.6]) assert.ok(walk(x, -15, 0, -0.1).z < -20, String(x));
  // Whoever stands beside it at the same height isn't pulled in.
  const out = { x: 8.1, y, z: -14 };
  s.push(out, 0.35);
  assert.ok(out.x < 7.4 || out.x >= 8.3, String(out.x));
  s.dispose();
  assert.equal(scene.children.length, 0);
});
test("no pit is left between a wide staircase and what stands beside it", () => {
  // As on the Spanish Steps: the stairs lean toward a wall that they reach only at the top, and a longer flight runs along the other side of the corner.
  const ring = (id, x0, z0, x1, z1) => ({ id, ring: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], box: [x0, z0, x1, z1] }), high = ring("w9", 10, -9, 30, 4.4), wide = (id, line, w) => ({ id, kind: "steps", line, wide: w, wides: line.map(() => w), open: [false, false], joins: [null, null], box: [-9, -20, 40, 20] });
  const ground = (x, z) => (z <= 4.4 ? Math.min(5, Math.max(0, (x - 2) * 0.7)) : 0), roads = { near: () => [], away: () => 9 }, short = wide("w1", [[2, 0], [9, -5]], 6), long = wide("w2", [[0, 6], [25, 6]], 3);
  short.on = [null, high];
  const at = (x, z, around) => { short.around = around; return Math.max(...stretchesOf(short, ground, everywhere, roads).map((s) => treadAt(s, x, z))); };
  assert.equal(at(8.5, 1, undefined), -Infinity, "the pit");
  assert.ok(at(8.5, 1, { flights: [long], terraces: [high] }) > 2, "filled with steps");
  assert.equal(at(1, -4, { flights: [long], terraces: [high] }), -Infinity, "the open side stays as it is");
  // One that is wide everywhere is a way through.
  const beside = wide("w3", [[-2.3, 12.9], [17.7, -1.4]], 3);
  assert.equal(at(8.5, 1, { flights: [beside], terraces: [] }), -Infinity);
});
test("no low wall stands between two terraces that lie side by side", () => {
  // Two terraces side by side, both 3 m over the ground around them.
  const file = { flights: [], terraces: [["w1", stairsFrom([...three, on], place, [land(foot), land(terrace)]).terraces[0][1]], ["w2", stairsFrom([...three, on], place, [land(foot), land(terrace)]).terraces[0][1]]] };
  const [a, b] = terracesOf(file, spot), open = { near: () => [], away: () => 99 };
  for (const p of b.ring) p[0] += 16.2;
  b.box[0] += 16.2; b.box[2] += 16.2;
  const ground = (x, z) => (x > -8.2 && x < 24.4 && z < -11.8 && z > -17.2 ? 3 : 0), s = stairsOf(new THREE.Scene(), open, { ground, near: () => [], decksBy: () => [], push: () => false }, {}, file, spot, false);
  s.follow(0, -14);
  const me = { x: 0, y: terraceLevel(a, ground, open), z: -14.5 };
  for (let i = 0; i < 400; i++) { me.x += 0.1; s.push(me, 0.35); }
  assert.ok(me.x > 23 && me.x < 24.2, String(me.x));
  s.dispose();
});
test("a terrace that a street runs over, or on a steep hill, isn't raised", () => {
  const file = { flights: [], terraces: [["w91", stairsFrom([...three, on], place, [land(foot), land(terrace)]).terraces[0][1]]] }, [t] = terracesOf(file, spot), open = { near: () => [], away: () => 99 };
  assert.equal(terraceLevel(t, () => 0, { near: () => [{ width: 9 }], away: () => 0 }), null);
  assert.equal(terraceLevel(t, (x) => x, open), null);
});

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { recordsOf } from "../src/builder/years-file.mjs";
import { DRAWN, houseFronts, MOST } from "../src/engine/house-fronts.ts";
import { queenslander } from "../src/engine/fronts/queenslander.ts";
import { HOUSES, styleHouses } from "../src/engine/houses.ts";
import { FACADE } from "../src/engine/shaders.ts";
import { ROOF } from "../src/engine/parts.ts";
import { checkHouses } from "../src/houses.mjs";

const CENTER = [40, -74], SOURCE = { source: "https://example.org/houses", checked: "2026-12-30" };
/** A row of eight houses, 6 m wide and 12 m deep, with a street along their south side. Heights and corners are in half meters. */
const row = (height = 24) => ({
  buildings: Array.from({ length: 8 }, (_, i) => { const x = i * 12; return ["w" + (100 + i), height, x, 0, x + 12, 0, x + 12, 24, x, 24]; }),
  roads: [[8, -100, -20, 200, -20]], parts: [],
});
const dress = (style, data = row(), known = {}, rule = {}) => styleHouses(data, CENTER, { rules: [{ style, ...SOURCE, ...rule }] }, data.buildings.map((_, i) => i * 7919 + 13), known);
const marksOf = (styled, name) => [...styled.marks.values()].filter(([n]) => n === name).flatMap(([, m]) => m);

test("every style in the list has a front to draw, and the other way around", () => assert.deepEqual([...DRAWN].sort(), Object.keys(HOUSES).sort()));

test("each house of a row turns its front to the street, and only the ends have free sides", () => {
  const styled = dress("brownstone"), marks = marksOf(styled, "brownstone");
  assert.equal(styled.taken.size, 8);
  assert.equal(marks.length, 8);
  // Side 0 is the south side. Side 2 is the garden, 1 and 3 are the neighbors.
  assert.ok(marks.every((m) => m[2] === 0));
  assert.deepEqual(marks.map((m) => m[3] & 0b1010), [0b1000, 0, 0, 0, 0, 0, 0, 0b0010]);
});

test("a corner in the middle of a straight wall doesn't end a row house's front", () => {
  const long = (y) => ({ buildings: [["w1", 24, 0, 0, 12, y, 43, 0, 43, 24, 0, 24]], parts: [], roads: [[8, -100, -20, 200, -20]] }), sides = (style, y = 0) => marksOf(dress(style, long(y)), style).map((m) => m[2]).sort();
  assert.deepEqual(sides("brownstone"), [0, 1]);
  assert.equal(sides("brownstone", -6).length, 1, "a real corner does");
  assert.equal(sides("machiya").length, 1, "other houses keep one door");
});

test("the same houses always get the same colors, and all of them come from the style", () => {
  const colors = () => dress("brownstone").whole.map((p) => p[6]);
  assert.deepEqual(colors(), colors());
  assert.ok(colors().every((c) => HOUSES.brownstone.walls.includes(c)));
});

test("a shophouse keeps its outline upstairs and steps back at the street", () => {
  const styled = dress("shophouse", row(16)), upper = styled.split.filter((p) => p[1] > 0), lower = styled.split.filter((p) => p[1] === 0);
  assert.deepEqual([upper.length, lower.length], [8, 8]);
  upper.forEach((p, i) => assert.deepEqual(p.slice(10), row(16).buildings[i].slice(2)));
  const south = (p) => Math.min(...p.slice(10).filter((_, i) => i % 2));
  const walk = HOUSES.shophouse.walk;
  assert.ok(lower.every((p) => Math.abs(south(p) - walk * 2) < 0.11));
  assert.ok(marksOf(styled, "shophouse").every((m) => m[6] === Math.round(walk * 10)));
});

test("landmarks, public buildings and what a rule leaves out keep their own look", () => {
  const known = { facts: { w100: { wikidata: "Q1" }, w101: { use: "church" } }, keep: new Set(["w102"]) };
  assert.deepEqual([...dress("brownstone", row(), known).taken], [3, 4, 5, 6, 7]);
  assert.equal(dress("brownstone", row(), {}, { height: [20, 30] }).taken.size, 0);
  const far = [[40.01, -74], [40.01, -73.99], [40.02, -73.99]];
  assert.equal(dress("brownstone", row(), {}, { area: far }).taken.size, 0);
  const data = row(), skipped = styleHouses(data, CENTER, { rules: [{ skip: true, height: [0, 50] }, { style: "brownstone", ...SOURCE }] }, data.buildings.map((_, i) => i));
  assert.equal(skipped.taken.size, 0);
});

test("a rule can name the streets and the local colors", () => {
  const data = row(), known = { streets: ["South Street"] };
  assert.equal(dress("half-timbered", data, known, { streets: ["South Street"] }).taken.size, 8);
  assert.equal(dress("half-timbered", data, known, { streets: ["North Street"] }).taken.size, 0);
  // A second row behind the first has the street within reach of no wall.
  const behind = { ...data, buildings: data.buildings.map(([id, h, ...ring]) => [id, h, ...ring.map((v, i) => (i % 2 ? v + 40 : v))]) };
  assert.equal(dress("half-timbered", behind, known, { streets: ["South Street"] }).taken.size, 0);
  const local = dress("half-timbered", data, known, { walls: ["#aabbcc"], roofs: ["#445566"] });
  assert.ok(local.whole.every((p) => p[6] === "#aabbcc" && p[7] === "#445566"));
  assert.match(checkHouses({ rules: [{ style: "brownstone", ...SOURCE, streets: ["No Street"], walls: ["red"] }] }, CENTER, { names: ["", "South Street"] }).join("\n"), /colors[^]*No Street/);
});

test("a house without a street keeps its own look", () => assert.equal(dress("brownstone", { ...row(), roads: [] }).taken.size, 0));

test("a contributed building is never touched, and a measured one keeps its shape", () => {
  const ring = [0, 0, 12, 0, 12, 24, 0, 24], measured = [24, 0, 0, 0, 0, 0, "", "", 5, "w9", ...ring], higher = [30, 24, 0, 0, 0, 0, "", "", 5, "w9", 2, 2, 8, 2, 8, 8, 2, 8], own = [24, 0, 0, 0, 0, 0, "", "", 1_000_000_000, "w8", ...ring.map((v, i) => (i % 2 ? v : v + 40))];
  const styled = dress("brownstone", { buildings: [], roads: row().roads, parts: [measured, higher, own] });
  assert.ok(![...styled.marks.keys()].includes(own[8]));
  assert.ok(!styled.repaint.has(own));
  for (const [before, after] of styled.repaint) { assert.deepEqual(after.slice(0, 5), before.slice(0, 5)); assert.deepEqual(after.slice(7), before.slice(7)); }
  assert.equal(styled.gone.size, 0);
});

test("a house of recorded brick, or a measured one with flat roofs, gets no timbers", () => {
  const part = (group, roof, wall, from = 0) => [24, 0, roof, roof ? 6 : 0, 0, 4, wall, "", group, "w9", from, 0, from + 12, 0, from + 12, 24, from, 24];
  const marks = (...parts) => dress("half-timbered", { buildings: [], roads: row().roads, parts }).marks.size;
  assert.equal(marks(part(5, 3, "#f0eeea")), 1);
  assert.equal(marks(part(5, 3, "#a2684f")), 0);
  assert.equal(marks(part(5, 3, ""), part(5, 3, "", 12)), 1);
  assert.equal(marks(part(5, 0, ""), part(5, 0, "", 12)), 0);
});

test("a long outline of several row houses has a front on each of its streets, and a single house has one", () => {
  const block = (x) => ({ buildings: [["w1", 18, 0, 0, x, 0, x, 60, 0, 60]], parts: [], roads: [[8, -100, -20, 200, -20], [8, x + 20, -100, x + 20, 200]] });
  assert.deepEqual(marksOf(dress("georgian", block(80)), "georgian").map((m) => m[2]).sort(), [0, 1]);
  assert.equal(marksOf(dress("brownstone", block(80)), "brownstone").length, 1);
});

test("a height that goes to the ridge leaves the house as tall as it was measured", () => {
  const house = { buildings: [["w1", 13, 0, 0, 16, 0, 16, 40, 0, 40]], parts: [], roads: [[8, -100, -20, 200, -20]] };
  const [part] = dress("craftsman", house).whole;
  assert.equal(part[0], 13);
  assert.ok(part[3] > 0 && part[0] - part[3] >= 2 * 3.6 - 1);
});

test("a Queenslander that is nearly square gets a roof with one point, and a longer one a gable", () => {
  const house = (deep) => ({ buildings: [["w1", 13, 0, 0, 24, 0, 24, deep, 0, deep]], parts: [], roads: [[8, -100, -20, 200, -20]] });
  assert.equal(dress("queenslander", house(26)).whole[0][2], ROOF.point);
  assert.equal(dress("queenslander", house(48)).whole[0][2], ROOF.gable);
  // Every other style keeps its gable.
  assert.equal(dress("craftsman", house(26)).whole[0][2], ROOF.gable);
});

test("a block of joined small houses gets no Queenslander's door and stairs", () => {
  const data = { ...row(13), joinedFrom: 5 }; data.buildings.forEach((b, i) => { if (i > 4) b[0] = 0; });
  const doors = (style) => { const { marks, taken } = styleHouses(data, CENTER, { rules: [{ style, ...SOURCE }] }, data.buildings.map((_, i) => i)); return [taken.size, [...marks.values()].flatMap(([, m]) => m).filter((m) => m[2] >= 0).length]; };
  // All get the timber walls and the roof, and only the five with an outline of their own a door.
  assert.deepEqual(doors("queenslander"), [data.buildings.length, 5]);
  // The older styles keep theirs.
  assert.deepEqual(doors("brownstone"), [8, 8]);
});

test("only a joined block can use the larger Queenslander footprint", () => {
  const building = (x) => [0, 13, x, 0, x + 50, 0, x + 50, 40, x, 40];
  const data = { buildings: [building(0), building(54)], roads: [[8, -100, -20, 200, -20]], parts: [], joinedFrom: 2 };
  const rules = [{ style: "queenslander", size: [60, 720], ...SOURCE }];
  const styled = styleHouses(data, CENTER, { rules }, [0, 2]);
  assert.deepEqual([...styled.taken], [1]);
  assert.equal(marksOf(styled, "queenslander")[0][2], -1);
  assert.equal(dress("craftsman", data).taken.size, 2);
});

test("a Queenslander close to the road has no veranda, and one with a garden does", () => {
  const farthest = (gap, wide = 6) => {
    const south = -2 * gap - 16, data = row(13), buildings = data.buildings.map((b, i) => b.map((v, k) => (k > 1 && k % 2 === 0 ? i * wide * 2 + (v - i * 12) * (wide / 6) : v)));
    const styled = dress("queenslander", { ...data, buildings, roads: [[16, -100, south, 200, south]] }), h = {};
    for (const [n, m] of styled.marks.values()) (h[n] ??= []).push(...m);
    let out = 0;
    for (const g of houseFronts([{ b: [], p: [...styled.whole, ...styled.split], t: [], h }], () => 0, 25, 10, true, true)) if (g?.attributes) { const at = g.attributes.position.array; for (let i = 2; i < at.length; i += 3) out = Math.max(out, at[i]); }
    return out;
  };
  // South is +z, and the front wall is at 0.
  assert.ok(farthest(0) < 0.75 && farthest(1) < 0.75);
  assert.ok(farthest(1.3) < 1.3 + 0.01);
  assert.ok(farthest(6) > 2.4);
  // A wide house can have a room that stands forward, with a hood over its window. It needs more ground than a veranda.
  for (const gap of [1.2, 1.3, 1.5]) assert.ok(farthest(gap, 8) < gap + 0.01, `${farthest(gap, 8)} m in front of a gap of ${gap} m`);
  assert.ok(farthest(6, 8) > 2.4);
});

test("a high Queenslander opens a railing bay only where stairs reach the garden", () => {
  const porch = (gap, fine) => {
    const boxes = [], noop = () => {};
    const k = { box: (...b) => boxes.push(b), glass: noop, panel: noop, window: noop, strip: noop, quad: noop, free: () => false };
    queenslander({ k, len: 8, eaves: 6.2, wall: [1, 1, 1], roof: [1, 1, 1], front: true, gap, fine, roll: () => 0.9 });
    const rails = boxes.filter((b) => Math.abs(b[2] - 3.58) < 0.001);
    const steps = boxes.filter((b) => Math.abs(b[3] - b[2] - 0.05) < 0.001);
    assert.ok(steps.every((b) => b[5] < gap));
    return [rails.length, steps.length > 0];
  };
  for (const fine of [true, false]) {
    assert.deepEqual(porch(2.2, fine), [4, false]);
    assert.deepEqual(porch(3, fine), [3, true]);
    assert.deepEqual(porch(7, fine), [3, true]);
  }
});

test("fronts have real corners and stay within the limit of triangles", () => {
  for (const name of DRAWN) for (const walking of [true, false]) {
    const styled = dress(name, row(18)), h = {};
    for (const [n, m] of styled.marks.values()) (h[n] ??= []).push(...m);
    let triangles = 0;
    for (const g of houseFronts([{ b: [], p: [...styled.whole, ...styled.split], t: [], h }], () => 0, 25, 10, walking, true)) {
      if (!g?.attributes) continue;
      const at = g.attributes.position.array;
      assert.ok(at.length > 0 && at.every(Number.isFinite), name);
      triangles += (g.index?.count ?? at.length / 3) / 3;
    }
    assert.ok(triangles > 0, `${name} draws something`);
    assert.ok(triangles <= MOST.small, name);
  }
});

test("tall Georgian fronts on Beacon Hill and in Dublin have five finite rows of windows", () => {
  const boston = [40, 0, 0, 0, 0, 4, "", "", 116077, "w405903337", 1869, 123, 1853, 121, 1859, 94, 1876, 96];
  const dublin = [38, 0, 0, 0, 0, 4, "", "", 106491, "w249785476", 2791, -2196, 2788, -2199, 2796, -2209, 2816, -2192, 2808, -2183];
  // Dublin's slope lifts the eaves above the six-storey threshold.
  const heights = new Map([[1395.5, 10.63], [1394, 10.46], [1398, 10.25], [1408, 11.28], [1404, 11.55]]);
  const rows = [{ b: [], p: [boston, dublin], t: [], h: { georgian: [[116077, 0, 2, 5, 145, 0, 0], [106491, 0, 3, 11, 27, 0, 0]] } }];
  for (const part of [boston, dublin]) for (const small of [true, false]) {
    const heads = new Set();
    for (const g of houseFronts(rows, (x) => heights.get(x) ?? 0, part[10] / 2, -part[11] / 2, true, small)) {
      if (!g) continue;
      const { position, aTurn, aLow } = g.attributes;
      assert.ok(position.array.every(Number.isFinite));
      // Each pane carries its head height in aLow, shared by windows on the same floor.
      for (let i = 0; i < position.count; i++) if (aTurn.array[4 * i + 3] === FACADE.glass) heads.add(aLow.getY(i));
    }
    assert.equal(heads.size, 5, part[9]);
  }
});

test("an invalid front leaves its neighbors intact and warns once per style", (t) => {
  const warning = t.mock.method(console, "warn", () => {});
  const styled = dress("georgian"), marks = marksOf(styled, "georgian");
  const draw = (m, ground) => [...houseFronts([{ b: [], p: styled.whole, t: [], h: { georgian: m } }], ground, 12, 0, true, false)].filter(Boolean);
  const expected = draw(marks.slice(1), () => 0);
  assert.ok(expected.length);
  for (const height of [1e40, NaN]) {
    const actual = draw(marks, (x) => x < 1 ? height : 0);
    assert.deepEqual(actual.map((g) => g.attributes.position.array), expected.map((g) => g.attributes.position.array));
    assert.deepEqual(actual.map((g) => g.index.array), expected.map((g) => g.index.array));
  }
  assert.equal(warning.mock.callCount(), 1);
  assert.match(warning.mock.calls[0].arguments[0], /georgian.*non-finite/i);
  // A bad second endpoint reaches the checkpoint with a finite footing and eaves.
  const brownstones = dress("brownstone");
  brownstones.whole[0][12] = NaN;
  const rows = [{ b: [], p: brownstones.whole, t: [], h: { brownstone: marksOf(brownstones, "brownstone").slice(0, 1) } }];
  for (let i = 0; i < 2; i++) assert.equal([...houseFronts(rows, () => 0, 0, 0, true, false)].filter(Boolean).length, 0);
  assert.equal(warning.mock.callCount(), 2);
  assert.match(warning.mock.calls[1].arguments[0], /brownstone.*non-finite/i);
});

test("upright pieces count as wall, so lamps light them and snow stays off", () => {
  for (const name of DRAWN) {
    const styled = dress(name, row(18)), h = {};
    for (const [n, m] of styled.marks.values()) (h[n] ??= []).push(...m);
    for (const g of houseFronts([{ b: [], p: [...styled.whole, ...styled.split], t: [], h }], () => 0, 25, 10, true, true)) {
      if (!g?.attributes) continue;
      const { aTurn: turn, aWall } = g.attributes;
      // The shader reads a wall's height below zero as a roof.
      for (let i = 0; i < turn.count; i++) assert.equal(aWall.getY(i) < 0, turn.getY(i) > 0.5, name);
    }
  }
});

test("a rule can ask for the year and the front that the city recorded, and a house without a record never fits", () => {
  const known = { years: new Map([["w100", { year: 1839 }], ["w101", { year: 1840 }], ["w102", { year: 1910 }], ["w103", { year: 1911 }]]), fronts: new Map([["w104", "brick"], ["w105", "other"]]) };
  assert.deepEqual([...dress("brownstone", row(), known, { years: [1840, 1910] }).taken], [1, 2]);
  assert.deepEqual([...dress("brownstone", row(), known, { front: "brick" }).taken], [4]);
  assert.match(checkHouses({ rules: [{ style: "brownstone", years: [1840, 1910], ...SOURCE }] }, CENTER).join(), /years\.json/);
  assert.match(checkHouses({ rules: [{ style: "brownstone", years: [1910, 1840], ...SOURCE }] }, CENTER, undefined, true).join(), /years/);
});

test("the check names what is wrong in a houses.json", () => {
  const good = { rules: [{ style: "brownstone", ...SOURCE }] };
  assert.deepEqual(checkHouses(good, CENTER), []);
  for (const [bad, words] of [[{}, /rules/], [{ rules: [{ style: "castle", ...SOURCE }] }, /style/], [{ rules: [{ style: "brownstone" }] }, /source/], [{ rules: [{ ...good.rules[0], area: [[1, 2], [3, 4], [5, 6]] }] }, /area/], [{ rules: [{ ...good.rules[0], share: 2 }] }, /share/], [{ rules: [{ ...good.rules[0], owner: "x" }] }, /owner/]]) assert.match(checkHouses(bad, CENTER).join("\n"), words);
});

test("every place's houses.json follows the rules", () => {
  const places = new URL("../../../places/", import.meta.url);
  for (const country of readdirSync(places)) for (const place of readdirSync(new URL(`${country}/`, places))) {
    const file = new URL(`${country}/${place}/houses.json`, places);
    if (existsSync(file)) assert.deepEqual(checkHouses(JSON.parse(readFileSync(file, "utf8")), JSON.parse(readFileSync(new URL("place.json", file), "utf8")).center, existsSync(new URL("road-facts.json", file)) ? JSON.parse(readFileSync(new URL("road-facts.json", file), "utf8")) : undefined, recordsOf(fileURLToPath(new URL(".", file))) !== undefined), [], place);
  }
});

test("a front leaves the shop on its wall and the shop's sign free", () => {
  // A sign in the middle of the front, 20 m from the corner, and another shop with only a sign.
  const spots = (geometries, inside) => geometries.flatMap((g) => {
    const at = g?.attributes.position, corners = Array.from(g?.index?.array ?? Array(at?.count ?? 0).keys()), out = [];
    for (let i = 0; i < corners.length; i += 3) out.push(["getX", "getY", "getZ"].map((c) => (at[c](corners[i]) + at[c](corners[i + 1]) + at[c](corners[i + 2])) / 3));
    return out;
  }).filter(inside);
  for (const name of DRAWN) {
    const styled = dress(name, { buildings: [["w1", 24, 0, 0, 24, 0, 24, 30, 0, 30]], parts: [], roads: [[8, -100, -20, 200, -20]] }), h = {};
    for (const [n, m] of styled.marks.values()) (h[n] ??= []).push(...m);
    const rows = [{ b: [], p: [...styled.whole, ...styled.split], t: [], h }], draw = (shops) => [...houseFronts(rows, () => 0, 6, 5, true, false, shops)];
    // The front is on the south side, so out is +z.
    const window = { x: 6, z: 0, nx: 0, nz: 1, left: -2.5, right: 2.5, high: 4.45 }, sign = { ...window, low: 3.7 };
    const behind = (low) => ([x, y, z]) => Math.abs(x - 6) < 2.5 && y > low && y < 4.45 && Math.abs(z) < 1.5;
    assert.ok(spots(draw([]), behind(0.1)).length, `${name} has a front`);
    assert.equal(spots(draw([window]), behind(-1)).length, 0, `${name} covers a shop`);
    assert.equal(spots(draw([sign]), behind(3.7)).length, 0, `${name} covers a sign`);
    // A shop on the other side of the house changes nothing.
    assert.equal(spots(draw([{ ...window, z: -15, nz: -1 }]), behind(0.1)).length, spots(draw([]), behind(0.1)).length);
  }
});

test("a rule can name single houses, also ones that Wikidata knows", () => {
  const known = { facts: { w101: { wikidata: "Q1" }, w102: { wikidata: "Q2" }, w103: { use: "church" } }, keep: new Set(["w104"]) };
  const styled = dress("stepped-gable", row(), known, { buildings: ["w100", "w101", "w103", "w104"] });
  assert.deepEqual([...styled.taken], [0, 1]);
  // Beside such a rule, an ordinary one still leaves the houses that Wikidata knows alone.
  const both = styleHouses(row(), CENTER, { rules: [{ style: "stepped-gable", ...SOURCE, buildings: ["w101"] }, { style: "brownstone", ...SOURCE }] }, row().buildings.map((_, i) => i), known);
  assert.deepEqual([...both.taken].sort(), [0, 1, 5, 6, 7]);
  assert.ok(checkHouses({ rules: [{ style: "stepped-gable", ...SOURCE, buildings: ["Main Street 1"] }] }, CENTER).some((m) => m.includes("buildings")));
  assert.deepEqual(checkHouses({ rules: [{ style: "stepped-gable", ...SOURCE, buildings: ["w101", "r7"] }] }, CENTER), []);
});

test("an earlier skip also protects a house that Wikidata knows from a rule that names it", () => {
  const known = { facts: { w101: { wikidata: "Q1" } } }, gable = { style: "stepped-gable", ...SOURCE, buildings: ["w100", "w101"] }, taken = (rules) => [...styleHouses(row(), CENTER, { rules }, row().buildings.map((_, i) => i), known).taken];
  assert.deepEqual(taken([{ skip: true, height: [0, 50] }, gable]), []);
  assert.deepEqual(taken([{ skip: true, buildings: ["w101"] }, gable]), [0]);
  // One that doesn't fit, or comes later, changes nothing.
  assert.deepEqual(taken([{ skip: true, height: [0, 5] }, gable]), [0, 1]);
  assert.deepEqual(taken([gable, { skip: true, height: [0, 50] }]), [0, 1]);
});

test("a rule can say which street the front of a corner house looks at", () => {
  // The first house of the row has a street on its west side too, along its longer wall.
  const corner = () => ({ ...row(), roads: [...row().roads, [8, -20, -100, -20, 200]] }), first = (facing) => marksOf(dress("stepped-gable", corner(), {}, { buildings: ["w100"], ...(facing !== undefined && { facing: { w100: facing } }) }), "stepped-gable").map((m) => m[2]);
  assert.equal(first()[0], 0);
  assert.deepEqual(first(170), [0]);
  assert.deepEqual(first(280), [3]);
  // Nothing but a garden lies that way, so there is no front to draw.
  assert.deepEqual(first(0), []);
  const rule = (facing) => checkHouses({ rules: [{ style: "stepped-gable", ...SOURCE, buildings: ["w100"], facing }] }, CENTER);
  assert.deepEqual(rule({ w100: 280 }), []);
  for (const wrong of [{ w101: 280 }, { w100: 400 }, { w100: "west" }, [280]]) assert.ok(rule(wrong).some((m) => m.includes("facing")));
});

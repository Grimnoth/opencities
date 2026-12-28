import assert from "node:assert/strict";
import { test } from "node:test";
import { above, boatOf, colorOf, forgetYear, grayOf, fromGrid, partOf, readTile, roofColor, roofOf, toGrid } from "../src/builder/netherlands.mjs";

test("the national grid is where the survey says it is", () => {
  // The Westertoren is a point of the national network: 120700.723 east, 487525.501 north.
  const [e, n] = toGrid([4.88352559, 52.37453253]);
  assert.ok(Math.hypot(e - 120700.72, n - 487525.5) < 1, `${e}, ${n}`);
  const [lon, lat] = fromGrid(toGrid([4.9, 52.37]));
  assert.ok(Math.abs(lon - 4.9) < 1e-7 && Math.abs(lat - 52.37) < 1e-7);
});

test("a file of 3DBAG gives heights above the ground", () => {
  const vertices = [[0, 0, 5000], [8000, 0, 5000], [8000, 10000, 5000], [0, 10000, 5000], [4000, 0, 9000], [4000, 10000, 9000]];
  const roof = (tilt, faces) => ({ type: "RoofSurface", b3_hellingshoek: tilt, b3_azimut: faces, b3_h_dak_70p: 8 });
  const tile = {
    transform: { scale: [0.001, 0.001, 0.001], translate: [120000, 487000, 0] }, vertices,
    CityObjects: {
      "NL.IMBAG.Pand.0363100000000001": { type: "Building", attributes: { b3_h_maaiveld: 1, b3_pw_datum: 2023 }, children: ["part"] },
      part: { type: "BuildingPart", geometry: [
        { type: "Solid", lod: "1.3", boundaries: [[[[0, 1, 2, 3]]]], semantics: { surfaces: [roof(0, 0)], values: [[0]] } },
        { type: "Solid", lod: "2.2", boundaries: [[[[0, 4, 5, 3]], [[4, 1, 2, 5]], [[0, 1, 4]]]], semantics: { surfaces: [roof(45, 270), roof(45, 90), { type: "WallSurface" }], values: [[0, 1, 2]] } },
      ] },
      "NL.IMBAG.Pand.0363100000000002": { type: "Building", attributes: {}, geometry: [] },
    },
  };
  const [one, ...rest] = readTile(JSON.stringify(tile));
  assert.equal(rest.length, 0, "a building without a ground height is left out");
  assert.equal(one.id, "0363100000000001");
  assert.equal(one.levels[0].mid, 7);
  assert.deepEqual(one.planes.map((p) => [p.lo, p.hi, p.tilt, p.faces, p.size]), [[4, 8, 45, 270, 40], [4, 8, 45, 90, 40]]);
});

const plane = (ring, lo, hi, tilt = 0, faces = 0) => ({ ring, lo, hi, tilt, faces, size: Math.abs(ring.reduce((s, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + x * v - u * y; }, 0)) / 2 }), rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const deep = rect(0, 0, 6, 14);

test("roofs get the shape of their planes", () => {
  assert.deepEqual(roofOf([plane(deep, 12, 12)], deep), { top: 12, rise: 0, kind: 0, across: 0 });
  // The usual canal house: a ridge from the street to the back.
  assert.deepEqual(roofOf([plane(rect(0, 0, 3, 14), 10, 14, 53, 270), plane(rect(3, 0, 6, 14), 10, 14, 53, 90)], deep), { top: 14, rise: 4, kind: 3, across: 0 });
  // The same roof turned: its ridge runs along the short side.
  assert.equal(roofOf([plane(rect(0, 0, 6, 7), 10, 14, 30, 180), plane(rect(0, 7, 6, 14), 10, 14, 30, 0)], deep).across, 1);
  const hip = roofOf([plane(rect(0, 0, 3, 10), 10, 13, 45, 270), plane(rect(3, 0, 6, 10), 10, 13, 45, 90), plane(rect(0, 10, 6, 14), 10, 13, 45, 0), plane(rect(0, 0, 6, 4), 10, 13, 45, 180)], deep);
  assert.equal(hip.kind, 1);
  // Steep sides around a flat top.
  const deck = roofOf([plane(rect(0, 0, 6, 2), 12, 15, 65, 180), plane(rect(0, 12, 6, 14), 12, 15, 65, 0), plane(rect(0, 2, 6, 12), 15, 15)], deep);
  assert.deepEqual([deck.kind, deck.top, deck.rise], [5, 15, 3]);
  assert.equal(roofOf([], deep), null);
});

test("a small dormer or shaft doesn't change a flat roof", () => {
  const got = roofOf([plane(deep, 12, 12), plane(rect(1, 1, 3, 3), 15, 15), plane(rect(4, 4, 5, 6), 12, 14, 60, 90)], deep);
  assert.deepEqual([got.kind, got.top], [0, 12]);
});

test("a complex under one number is shared out by where each building stands", () => {
  const whole = { id: "1", levels: [plane(rect(0, 0, 10, 10), 6, 6), plane(rect(20, 0, 30, 10), 60, 60)], planes: [plane(rect(0, 0, 10, 10), 6, 6), plane(rect(20, 0, 30, 10), 60, 60)] };
  assert.deepEqual(partOf(whole, rect(0, 0, 10, 10)).planes.map((p) => p.hi), [6]);
  assert.deepEqual(partOf(whole, rect(21, 1, 29, 9)).planes.map((p) => p.hi), [60]);
  assert.equal(partOf(whole, rect(50, 50, 60, 60)), null);
});

test("ground missing under a building comes from beside it", () => {
  const n = 64, EMPTY = -32768, top = new Int16Array(n * n).fill(-20), ground = new Int16Array(n * n).fill(-20);
  // Part of the city lies below the sea, so the ground is at -2 m.
  for (let r = 0; r < 32; r++) for (let c = 0; c < 32; c++) { top[r * n + c] = 100; ground[r * n + c] = EMPTY; }
  top[63 * n + 63] = EMPTY;
  const up = above(top, ground, n);
  assert.equal(up[5 * n + 5], 120);
  assert.equal(up[40 * n + 40], 0);
  assert.equal(up[63 * n + 63], EMPTY);
});

test("a mossy or shaded roof isn't painted as copper", () => {
  assert.equal(colorOf([100, 112, 104]), colorOf([105, 105, 106]));
  assert.notEqual(colorOf([90, 125, 112]), colorOf([109, 109, 109]));
  assert.notEqual(colorOf([150, 95, 75]), colorOf([107, 107, 107]));
});

test("a boat is measured from the water, and not where the scan saw none or a tree", () => {
  const EMPTY = -32768;
  assert.equal(boatOf([20, 22, 24, 21, EMPTY], -0.4), 2.6);
  assert.equal(boatOf([20, EMPTY, EMPTY, EMPTY], -0.4), null);
  assert.equal(boatOf([90, 95, 99], -0.4), null);
  assert.equal(boatOf([], -0.4), null);
});

test("slate that the map calls tiles is gray, and real tiles stay red", () => {
  assert.equal(grayOf("#878989"), "#878989");
  assert.equal(grayOf("#a65f45"), null);
  assert.equal(grayOf("#86aa98"), null);
  assert.equal(grayOf("#86aa98", true), "#565a5e");
  assert.equal(grayOf(""), null);
});

test("the register's year for an unknown one is not a fact", () => {
  assert.deepEqual(forgetYear({ building: "yes", start_date: "1005" }), { building: "yes" });
  assert.deepEqual(forgetYear({ start_date: "1671" }), { start_date: "1671" });
});

test("a greenish photo is evened out before clay and slate are told apart", () => {
  // Means of roofs in Delft in the photo of 2025.
  const CAST = [1, 0.92, 0.93], roof = (q) => Array.from({ length: 9 }, () => q), clay = roof([136, 125, 109]), slate = roof([124, 127, 118]);
  assert.equal(roofColor(clay), "#6e7174");
  assert.equal(roofColor(clay, CAST), "#a65f45");
  assert.equal(roofColor(slate, CAST), "#6e7174");
  assert.equal(roofColor([]), "");
});

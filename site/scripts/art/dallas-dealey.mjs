// The two colonnades of Dealey Plaza in Dallas, along Houston Street, drawn in code.
// Their curves, spots and heights are measured from the points of the 2018 USGS laser scan (3D Elevation Program). Small parts and colors are estimated from openly licensed photos.
// George Dealey's figure is left out, and only its pedestal is drawn: its sculptor died in 2003, so it may still be protected. Keep it so.
// It also corrects a few trees that the scan shows elsewhere.
// Run with: node site/scripts/art/dallas-dealey.mjs places/us/dallas [name ...]
// Or save one model as a file: node site/scripts/art/dallas-dealey.mjs --save dealey-plaza-north-colonnade out.glb
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { onPlan } from "./dallas-plan.mjs";
import { cross, glb, round, sub } from "./tools.mjs";

const { PI, cos, sin, hypot } = Math, rad = (d) => (d * PI) / 180;
const CENTER = [32.77627, -96.79686], KY = 111320, KX = KY * cos(rad(CENTER[0])), spotted = ([x, y]) => [CENTER[0] + y / KY, CENTER[1] + x / KX].map((v) => Math.round(v * 1e7) / 1e7);

const PALE = "concrete #ddd8cc", PALER = "concrete #e6e2d8";
/** Upright blocks over a plan. `p` puts a plan's corner and a height in the model. */
function solids({ g, fan }, p) {
  // Whichever way a plan runs, its walls face out.
  const [o, e, n] = [p([0, 0], 0), p([1, 0], 0), p([0, 1], 0)], way = cross(sub(n, o), sub(e, o))[1] < 0 ? -1 : 1;
  /** A block over a plan without dents. Each height is a number, or one for each corner. */
  const prism = (mat, plan, h0, h1, base = true) => {
    const area = plan.reduce((t, [x, y], i) => { const [u, v] = plan[(i + 1) % plan.length]; return t + x * v - u * y; }, 0), k = plan.map((_, i) => i), up = (h, i) => (Array.isArray(h) ? h[i] : h);
    if (area * way > 0) k.reverse();
    const low = k.map((i) => p(plan[i], up(h0, i))), high = k.map((i) => p(plan[i], up(h1, i)));
    low.forEach((q, i) => { const j = (i + 1) % low.length; g.quad(mat, q, low[j], high[j], high[i]); }); fan(mat, high); if (base) fan(mat, [...low].reverse());
  };
  /** Blocks along a wall: x runs along it and d across it. */
  const along = (spot) => (mat, x0, x1, d0, d1, h0, h1) => prism(mat, [spot(x0, d0), spot(x1, d0), spot(x1, d1), spot(x0, d1)], h0, h1);
  return { prism, along };
}

// ---------------------------------------------------------------- the colonnades along Houston Street
const PLAZA = 130.84, BRONZE = "copper #3b3631";
/** A curved row of columns under a beam, with a broad pier at each end, garden walls and a dark memorial wall in front. `mid` is the middle of its curve, in meters from the model's spot, and `aim` the direction from there to the middle of the row, in degrees. `dark` has the memorial wall's radius, its two ends and its colors. */
function colonnade(b, { mid, R, aim, half, dark, blocks }) {
  const p = ([x, y], h) => b.p(x, y, h), { prism, along } = solids(b, p), way = rad(aim), at = (r, t) => [mid[0] + r * cos(way + t), mid[1] + r * sin(way + t)], arc = along((t, d) => at(R + d, t));
  const TOP = 135.9, UNDER = 135, SILL = 131.9, FOOT = 129.4, wide = half / R, N = 24, m = 1 / R;
  for (let i = 0; i < N; i++) {
    const t0 = -wide + (2 * wide * i) / N, t1 = -wide + (2 * wide * (i + 1)) / N;
    arc(PALE, t0, t1, -0.22, 0.22, FOOT, SILL); arc(PALER, t0, t1, -0.27, 0.27, SILL - 0.1, SILL);
    arc(PALER, t0, t1, -0.4, 0.4, UNDER, TOP); arc(PALE, t0, t1, -0.45, 0.45, TOP - 0.16, TOP - 0.05); arc(PALE, t0, t1, -0.43, 0.43, UNDER + 0.08, UNDER + 0.14);
  }
  // Four fluted piers, with two slim columns between each pair.
  for (let i = 0; i <= 9; i++) {
    const t = -wide + (2 * wide * i) / 9;
    if (i % 3) { arc(PALER, t - 0.21 * m, t + 0.21 * m, -0.3, 0.3, SILL - 0.05, UNDER + 0.02); continue; }
    arc(PALER, t - 0.42 * m, t + 0.42 * m, -0.55, 0.55, FOOT, 136.08);
    for (const k of [-2, -1, 0, 1, 2]) arc(PALE, t + (k * 0.15 - 0.045) * m, t + (k * 0.15 + 0.045) * m, -0.59, 0.59, PLAZA + 0.35, 134.9);
    arc(PALE, t - 0.14 * m, t + 0.14 * m, -0.6, 0.6, 135.35, 135.63); arc(PALER, t - 0.47 * m, t + 0.47 * m, -0.62, 0.62, FOOT, PLAZA + 0.25);
  }
  for (const s of [-1, 1]) {
    // The broad end leans in a little toward its top.
    const block = (t0, t1, d0, d1, h0, h1, lean = 0) => { const q = (k) => [[t0 + k * m * s * 0.4, d0 + k], [t1 - k * m * s, d0 + k], [t1 - k * m * s, d1 - k], [t0 + k * m * s * 0.4, d1 - k]].map(([t, d]) => at(R + d, s * wide + t)), [low, high] = [q(0), q(lean)], ring = (list, h) => { const r = list.map((c) => p(c, h)); return s < 0 ? r.reverse() : r; }; const up = ring(low, h0), top = ring(high, h1), mat = PALER; up.forEach((c, i) => { const j = (i + 1) % 4; b.g.quad(mat, up[j], c, top[i], top[j]); }); b.fan(mat, [...top].reverse()); };
    block(s * 0.4 * m, s * 2.1 * m, -2.3, 0.5, FOOT, 136.1, 0.14); block(s * 0.5 * m, s * 1.98 * m, -2.18, 0.38, 136.1, 136.28);
    // A low wall runs out toward the street and ends in a block.
    const a = blocks.map((q) => at(q[0], s * q[1])), go = along((x, d) => { const l = hypot(a[1][0] - a[0][0], a[1][1] - a[0][1]), e = [(a[1][0] - a[0][0]) / l, (a[1][1] - a[0][1]) / l]; return [a[0][0] + e[0] * x - e[1] * d, a[0][1] + e[1] * x + e[0] * d]; }), long = hypot(a[1][0] - a[0][0], a[1][1] - a[0][1]);
    go(PALE, 0, long, -0.18, 0.18, FOOT, 131.72); go(PALER, 0, long, -0.23, 0.23, 131.72, 131.84); go(PALER, long - 0.6, long + 0.7, -0.75, 0.75, FOOT, 132.2); go(PALER, long - 0.66, long + 0.76, -0.81, 0.81, FOOT, PLAZA + 0.22);
  }
  // The memorial wall, with its panels.
  const [r, t0, t1, stone, panel] = dark, low = along((t, d) => at(r + d, t)), n = 12, step = (t1 - t0) / n;
  for (let i = 0; i < n; i++) { const t = t0 + i * step; low(stone, t, t + step, -0.3, 0.3, FOOT, 132.05); low(stone, t, t + step, -0.38, 0.36, 132.05, 132.17); low(stone, t, t + step, -0.75, 0.4, FOOT, PLAZA + 0.25); }
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const w = (t1 - t0) / 4; low(panel, t0 + i * w + w * (0.05 + k * 0.3), t0 + i * w + w * (0.05 + (k + 1) * 0.3), -0.34, -0.28, PLAZA + 0.42, 131.98); }
  return { p, prism, at };
}
/** A metal pole with a ball on top, and a flag in stripes: [color, from, to, low, high], as shares of its length and height. */
function flagpole(b, [x, y], foot, top, stripes) {
  const { g } = b, POLE = "metal #b9bcbd", ring = (r, h) => round(r, 0, 10).map(([u, , w]) => b.p(x + u, y - w, h));
  g.skin(POLE, [ring(0.3, foot - 0.4), ring(0.3, foot + 0.15)]); g.skin(POLE, [ring(0.12, foot), ring(0.06, top - 0.15)]); g.skin("gold #c9a548", [ring(0.05, top - 0.16), ring(0.13, top - 0.02), ring(0.05, top + 0.12)]);
  // It hangs out to the southeast, with a gentle wave.
  const L = 2.6, H = 1.6, spot = (u, v) => b.p(x + 0.07 + u * L * 0.85, y - u * L * 0.5 + 0.12 * sin(u * 7), top - 0.35 - H + v * H - u * 0.35), N = 8;
  for (const [mat, u0, u1, v0, v1] of stripes) for (let i = 0; i < N; i++) { const a = u0 + ((u1 - u0) * i) / N, c = u0 + ((u1 - u0) * (i + 1)) / N, q = [spot(a, v0), spot(c, v0), spot(c, v1), spot(a, v1)]; g.quad(mat, ...q); g.quad(mat, ...[...q].reverse()); }
}
const RED = "paint #a83240", WHITE = "paint #ece9e2", BLUE = "paint #2f3d68";
/** The state flag. It flies on both poles, because OpenCities shows no country's flag. */
const TEXAS = [[BLUE, 0, 1 / 3, 0, 1], [WHITE, 1 / 3, 1, 0.5, 1], [RED, 1 / 3, 1, 0, 0.5], [WHITE, 0.12, 0.21, 0.4, 0.6]];

/** The colonnade north of Main Street, with its white obelisk and the state flag. */
function northColonnade(zero) {
  const b = onPlan(0, zero), O = [-1056, 298], from = ([x, y]) => [x - O[0], y - O[1]];
  const { prism } = colonnade(b, { mid: from([-1049.2, 300.66]), R: 16.4, aim: 190.2, half: 7.7, dark: [10.55, rad(-20.5), rad(29), "stone #3f3431", "stone #51443f"], blocks: [[14, rad(35.5)], [11.9, rad(63)]] });
  const [x, y] = from([-1052.5, 299.9]), W = "stone #e4e0d5", turned = (h, dx = 0, dy = 0) => { const c = cos(rad(14)), s = sin(rad(14)); return [[-h, -h], [h, -h], [h, h], [-h, h]].map(([u, v]) => [x + (u + dx) * c - (v + dy) * s, y + (u + dx) * s + (v + dy) * c]); };
  for (const [h, h0, h1] of [[1.45, 130.2, 131.05], [0.85, 131.05, 131.25], [0.68, 131.25, 132.05], [0.8, 132.05, 132.25], [0.62, 132.25, 132.8], [0.66, 132.8, 132.88]]) prism(W, turned(h), h0, h1);
  // A small round basin on each side.
  for (const s of [-1, 1]) for (const [r, h0, h1] of [[0.18, 131.6, 131.8], [0.34, 131.8, 131.95]]) prism(W, Array.from({ length: 14 }, (_, i) => { const [q] = [turned(0, 0, s * 0.85)[0]]; return [q[0] + r * cos((i * PI) / 7), q[1] + r * sin((i * PI) / 7)]; }), h0, h1);
  // Twelve blocks, each a little narrower, with fine joints.
  for (let i = 0; i < 12; i++) { const h0 = 132.88 + i * 0.475, w = 0.51 - i * 0.0165; prism(W, turned(w), h0 + 0.03, h0 + 0.475); prism("stone #bdb7a9", turned(w - 0.035), h0, h0 + 0.03); }
  prism(W, turned(0.24), 138.58, 138.68);
  const ring = (r, h) => round(r, 0, 14).map(([u, , w]) => b.p(x + u, y - w, h)); b.g.skin(W, [ring(0.1, 138.66), ring(0.2, 138.72), ring(0.32, 138.86)]); b.g.skin(W, [ring(0.16, 138.86), ring(0.17, 139), ring(0.02, 139.25)]);
  flagpole(b, from([-1072.5, 294.8]), 129.4, 148.2, TEXAS);
  return b.g;
}

/** The colonnade south of Main Street, with the pedestal of George Dealey's statue and the state flag. */
function southColonnade(zero) {
  const b = onPlan(0, zero), O = [-1045, 257], from = ([x, y]) => [x - O[0], y - O[1]];
  const { prism } = colonnade(b, { mid: from([-1036.92, 260.17]), R: 18.3, aim: 193.5, half: 8.1, dark: [12.55, rad(-20.5), rad(21.5), "stone #6b4741", BRONZE], blocks: [[15.9, rad(33)], [13.2, rad(55)]] });
  const [x, y] = from([-1042.2, 258.8]), t = rad(14), c = cos(t), s = sin(t), spot = (u, v) => [x + u * c - v * s, y + u * s + v * c], square = (h) => [[-h, -h], [h, -h], [h, h], [-h, h]].map((q) => spot(...q)), GRANITE = "stone #6b4741";
  for (const [h, h0, h1] of [[1.05, 130.2, 131], [0.85, 131, 131.15], [0.6, 131.15, 133.6], [0.64, 133.6, 133.68], [0.5, 133.68, 133.78]]) prism(h === 0.5 ? BRONZE : GRANITE, square(h), h0, h1);
  flagpole(b, from([-1062.3, 253.8]), 129.4, 148, TEXAS);
  return b.g;
}

// ---------------------------------------------------------------- the trees
/** The scan has open lawn where the map has one of its trees, two that are smaller, and seven that the map lacks: east, north and height in meters. */
const TREES = { none: [[-1116, 324]], real: [[-1107.5, 335, 3.9], [-1108, 340.5, 8.8], [-1066, 285, 8.6], [-1060.5, 266.5, 9.7], [-1044, 248, 10.6], [-1043, 237, 10.9], [-1040.5, 227, 13.3], [-1057, 227, 9.1], [-1049, 227, 7.9]] };
function plant(folder) {
  const file = join(folder, "trees.bin"), b = readFileSync(file), list = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), kept = [], known = [...TREES.none, ...TREES.real];
  for (let i = 0; i < list.length; i += 3) if (!known.some(([x, y]) => hypot(list[i] / 2 - x, list[i + 1] / 2 - y) < 1)) kept.push(list[i], list[i + 1], list[i + 2]);
  for (const [x, y, h] of TREES.real) kept.push(Math.round(x * 2), Math.round(y * 2), Math.round(h * 10));
  writeFileSync(file, Buffer.from(Int16Array.from(kept).buffer));
  const spot = join(folder, "place.json"), text = readFileSync(spot, "utf8"); writeFileSync(spot, text.replace(/("trees": )\d+/, `$1${kept.length / 3}`));
}

const ROW = "The curve, the top of the beam, the dark wall and the flagpole are measured from the points of the 2018 USGS laser scan. Trees hide one end, so it mirrors the other. Columns, piers, ends and colors are estimated from openly licensed photos.";
const MODELS = {
  "dealey-plaza-north-colonnade": { name: "Dealey Plaza North Colonnade", building: "w763162034", at: spotted([-1056, 298]), height: 130.9, turn: 100, half: 3, draw: northColonnade, notes: `${ROW} The obelisk's place and height are measured too, and its blocks and basins are estimated from an openly licensed photo. Photo that shows them: https://commons.wikimedia.org/wiki/File:2017_Dealey_Plaza_01.jpg (Farragutful, CC BY-SA 4.0).` },
  "dealey-plaza-south-colonnade": { name: "Dealey Plaza South Colonnade", building: "w763162035", at: spotted([-1045, 257]), height: 130.9, turn: 100, half: 3, draw: southColonnade, notes: `${ROW} The place of George Dealey's pedestal is measured too. The statue's figure is left out, because it may still be protected by copyright. Photo that shows them: https://commons.wikimedia.org/wiki/File:Dallas_July_2015_05_(Dealey_memorial).jpg (Michael Barera, CC BY-SA 4.0).` },
};
/** A model with its spot and the height it stands at. */
export function drawn(id) { const o = MODELS[id]; if (!o) throw new Error(`${id} isn't one of ${Object.keys(MODELS).join(", ")}.`); return { ...o, shape: o.draw(o.height - 0.2) }; }

const [folder, ...names] = process.argv.slice(2);
if (folder === "--save") writeFileSync(names[1], glb(drawn(names[0]).shape));
else if (folder) {
  plant(folder);
  const out = mkdtempSync(join(tmpdir(), "dealey-"));
  try {
    for (const id of names.length ? names : Object.keys(MODELS)) {
      const { name, building, at, height, turn, half, shape: g, notes } = drawn(id), glbFile = join(out, `${id}.glb`), [lat, lon] = at;
      writeFileSync(glbFile, glb(g));
      // Its `road` is the way through: the middle of the row of columns. With it, people can walk through it.
      const [x, y] = [(lon - CENTER[1]) * KX, (lat - CENTER[0]) * KY], road = { height, width: 1, ends: [-half, half].map((v) => spotted([x + v * cos(rad(turn)), y + v * sin(rad(turn))])) };
      await addLandmark(folder, glbFile, { id, name, building, at, road, by: "ttaegel", source: "https://www.usgs.gov/3d-elevation-program", license: "ODbL-1.0", credit: "US Geological Survey 3D Elevation Program", notes: `Drawn in code by site/scripts/art/dallas-dealey.mjs. ${notes}` }, console.log);
    }
  } finally { rmSync(out, { recursive: true }); }
}

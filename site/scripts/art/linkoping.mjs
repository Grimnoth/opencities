// Linköping's landmarks, drawn in code and put on the map as 3D models: the cathedral and the castle.
// Plans are from OpenStreetMap. Proportions and colors are estimated from openly licensed photos, listed in SOURCES.md in its folder.
// Run with: node site/scripts/art/linkoping.mjs [cathedral|castle]. Run it after npm run new.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { plan } from "./plan.mjs";
import { glb } from "./tools.mjs";

const { PI, cos, sin, hypot } = Math, folder = fileURLToPath(new URL("../../../places/se/linkoping/", import.meta.url));
const { center } = JSON.parse(readFileSync(`${folder}place.json`, "utf8")), { from } = project(center), wanted = process.argv[2], SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/linkoping.mjs";
const latLon = ([x, y]) => { const p = from([x, y]); return [p.lat, p.lon].map((v) => Math.round(v * 1e7) / 1e7); };
const STONE = "stone #a78a6c", COPPER = "copper #5d8b79", GOLD = "gold #d9a93a", PANE = "glass #39444a", DARK = "paint #231f1c", BOARD = "wood #4b4239";

// ---------------------------------------------------------------- the cathedral
// The outline from OpenStreetMap, in meters along the church (east) and across it (north) from the middle of the tower.
const CHURCH = [[7, -15.5], [9.6, -15.4], [9.4, -17.4], [11.9, -17.8], [11.9, -15.4], [17.2, -14.8], [17.3, -17.5], [19.1, -17], [19.2, -15], [25.5, -15], [25.5, -16.6], [27.6, -16.7], [27.1, -15], [33.9, -15.2], [33.9, -16.8], [35.5, -16.8], [35.7, -14.9], [42.9, -15.1], [42.8, -17.1], [44.8, -17.3], [44.5, -15.1], [50.8, -15.1], [51, -17.8], [52.6, -17.8], [52.9, -15.3], [58.1, -15.4], [57.8, -16.4], [63, -16.6], [63.3, -18.8], [64.9, -18.8], [65.1, -16.7], [70.4, -16.5], [70.1, -19], [72.2, -19.1], [72, -16.5], [78.8, -16.7], [78.7, -15.5], [83.4, -15.6], [85, -17.2], [84.3, -19], [85.3, -19.4], [86.4, -17.6], [89.1, -17.5], [90, -19.4], [91.3, -18.8], [90.4, -16.9], [93.1, -15.1], [94.3, -16.1], [95, -14.2], [93.5, -13.7], [93.6, -10.6], [95.1, -10.6], [95, -7.9], [97.7, -7.7], [98.6, -9.6], [99.9, -9], [99.3, -7.7], [101.6, -5.4], [102.9, -6.3], [103.9, -5.1], [102.1, -4], [102, -1.3], [103.9, -0.3], [103.3, 0.9], [102, 0.3], [99.5, 2.2], [100.6, 4], [99.2, 4.4], [98.2, 3.2], [95.5, 3], [95.8, 5.6], [94.4, 6], [94.4, 9.2], [96.2, 9.7], [95.7, 11.4], [93.8, 10.5], [91.9, 12.7], [93, 14.4], [91.6, 14.9], [90.7, 13.7], [87.5, 13.7], [87, 15.4], [85.8, 14.8], [86.2, 13], [84.8, 11.9], [80.1, 12], [79.8, 14.2], [78.6, 14], [78.3, 13.1], [74.7, 13.3], [74.7, 16.4], [72.7, 16.6], [72, 13.1], [66.2, 13], [66.3, 16.6], [64.3, 16.8], [63.6, 13.3], [58.2, 13], [52.4, 12.9], [52.4, 16], [49.7, 15.9], [49.9, 13.2], [44, 13.1], [44.5, 16.1], [41.8, 15.9], [42, 13.2], [36.3, 13.6], [36.1, 16.3], [33.6, 16.6], [33.6, 13.4], [27.7, 13.3], [27.7, 14.9], [25.5, 14.6], [25.7, 13.5], [19.5, 14], [19.8, 16.5], [16.7, 16.5], [16.8, 13.8], [11.1, 14.2], [11, 16.9], [8.3, 16.7], [8.1, 14.4], [7, 14.4]];
function cathedral() {
  const o = [1022, 362], b = plan(o), turn = (18.7 * PI) / 180, L = (u, v) => [o[0] + 2 * (u * cos(turn) - v * sin(turn)), o[1] + 2 * (u * sin(turn) + v * cos(turn))], at = (u, v, z) => b.at(L(u, v), z);
  const rect = (u0, u1, v0, v1) => [L(u0, v0), L(u1, v0), L(u1, v1), L(u0, v1)], AXIS = -0.8, EAVE = 18.4;
  // Walls with their buttresses, and a tall pointed window between each two.
  b.block(STONE, CHURCH.map(([u, v]) => L(u, v)), -3, 17.2, COPPER);
  b.block(STONE, rect(7, 84, -14.7, 12.8), 17, EAVE - 0.2);
  CHURCH.forEach((p, i) => {
    const q = CHURCH[(i + 1) % CHURCH.length], long = hypot(q[0] - p[0], q[1] - p[1]);
    if (long < 2.6 || (p[0] < 7.5 && q[0] < 7.5)) return;
    const portal = p[1] < -14 && ((p[0] > 35 && p[0] < 36) || (p[0] > 57 && p[0] < 58));
    b.row(PANE, L(...p), L(...q), 1, long > 4.5 ? 2.3 : 1.7, portal ? 8 : 5.2, 15.2, { arch: true, frame: "stone #bda586" });
    if (portal) b.row(DARK, L(...p), L(...q), 1, 2.6, 0, 5.6, { arch: true, frame: "stone #bda586" });
  });
  // Two roofs with a dark boarded band between them.
  for (const [k, edge] of [[-1, -15.6], [1, 13.9]]) {
    const inner = AXIS + k * 5.2, up = (m, a, c, d, e) => (k < 0 ? b.s.quad(m, a, c, d, e) : b.s.quad(m, c, a, e, d));
    up(COPPER, at(7, edge, EAVE), at(85, edge, EAVE), at(85, inner, 28), at(7, inner, 28));
    up(BOARD, at(7, inner, 27.8), at(85, inner, 27.8), at(85, inner, 31), at(7, inner, 31));
    up(COPPER, at(7, AXIS + k * 5.8, 30.8), at(86, AXIS + k * 5.8, 30.8), at(82, AXIS, 37), at(7, AXIS, 37));
    for (let u = 14; u < 82; u += 9.2) { const v = inner + k * 0.06; up("glass #20282b", at(u, v, 28.7), at(u + 1.1, v, 28.7), at(u + 1.1, v, 30.3), at(u, v, 30.3)); }
  }
  b.s.tri(COPPER, at(86, AXIS - 5.8, 30.8), at(86, AXIS + 5.8, 30.8), at(82, AXIS, 37));
  b.s.quad(BOARD, at(85, AXIS - 5.2, 27.8), at(85, AXIS + 5.2, 27.8), at(85, AXIS + 5.2, 31), at(85, AXIS - 5.2, 31));
  // The three chapels around the choir, each under a tent roof, and the choir's low roof behind them.
  b.block(STONE, [L(84, -14), L(92, -10), L(96, -2), L(92, 7), L(84, 12.5)], 16, EAVE, COPPER);
  b.s.tri(COPPER, at(85, -15, EAVE), at(97, AXIS, EAVE), at(85, AXIS, 31)); b.s.tri(COPPER, at(97, AXIS, EAVE), at(85, 13.4, EAVE), at(85, AXIS, 31));
  b.s.tri(COPPER, at(85, -15.6, EAVE), at(85, AXIS, 31), at(85, AXIS - 5.2, 28)); b.s.tri(COPPER, at(85, 13.9, EAVE), at(85, AXIS + 5.2, 28), at(85, AXIS, 31));
  for (const [u, v, r] of [[88, -11.8, 6.6], [97, -2.2, 6.2], [89, 7.4, 6.4]]) { b.lathe(STONE, L(u, v), [[15, r - 0.5], [EAVE, r - 0.5]], 8, 0.5); b.lathe(COPPER, L(u, v), [[EAVE - 0.2, r + 0.4], [EAVE + 5.5, r * 0.45], [EAVE + 9, 0.1]], 8, 0.5); }
  // The two slender choir turrets.
  for (const [u, v] of [[93.1, 3.8], [92.8, -8.2]]) {
    const c = L(u, v); b.lathe(STONE, c, [[-3, 2.4], [19, 2.4]], 8); b.lathe(COPPER, c, [[19, 2.3], [24.4, 2.3], [24.6, 2.6], [24.9, 2.6]], 8); b.lathe(DARK, c, [[24.8, 1.3], [28.2, 1.3]], 8);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, p = L(u + 2 * cos(a), v + 2 * sin(a)); b.bar(COPPER, p, 24.8, p, 28.2, 0.45); }
    b.lathe(COPPER, c, [[28, 2.8], [28.5, 2.7], [31.5, 1.85], [42, 0.12]], 8); b.lathe(GOLD, c, [[42, 0.15], [42.8, 0.5], [43.6, 0.15], [47, 0.06]], 6);
  }
  // The west tower.
  const W = 7.5, D = 8, TOP = 50, V = 0.1, faces = [[[-W, V - D], [W, V - D]], [[W, V - D], [W, V + D]], [[W, V + D], [-W, V + D]], [[-W, V + D], [-W, V - D]]];
  b.block(STONE, rect(-W, W, V - D, V + D), -3, TOP);
  b.lathe(COPPER, L(0, V), [[TOP - 0.5, 8.1], [58, 6.7], [100.6, 0.22]], 8, 0.5);
  const cross = (u, v, z, k) => { const c = L(u, v); b.lathe(GOLD, c, [[z, 0.45 * k], [z + 0.9 * k, 0.6 * k], [z + 1.4 * k, 0.25 * k], [z + 2.4 * k, 0.5 * k], [z + 3 * k, 0.16 * k], [z + 6.4 * k, 0.13 * k]], 8); b.bar(GOLD, L(u, v - 1.1 * k), z + 4.8 * k, L(u, v + 1.1 * k), z + 4.8 * k, 0.32 * k); };
  cross(0, V, 100.6, 1);
  for (const [p, q] of faces) {
    const long = hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], out = [d[1], -d[0]], P = (t, z, by = 0) => at(p[0] + d[0] * t + out[0] * by, p[1] + d[1] * t + out[1] * by, z), h = long / 2;
    // A gable on each side, with its own small roof running back into the spire.
    b.s.tri(STONE, P(h - 5.6, 48.8, 0.05), P(h + 5.6, 48.8, 0.05), P(h, 62, 0.05));
    b.s.quad(COPPER, P(h + 6.3, 48.4, 0.35), P(h + 6.3, 48.4, -4.5), P(h, 62.8, -4.5), P(h, 62.8, 0.35)); b.s.quad(COPPER, P(h - 6.3, 48.4, -4.5), P(h - 6.3, 48.4, 0.35), P(h, 62.8, 0.35), P(h, 62.8, -4.5));
    b.s.quad(COPPER, P(h - 6.3, 48.4, 0.36), P(h - 5.5, 48.4, 0.36), P(h, 61.4, 0.36), P(h, 62.8, 0.36)); b.s.quad(COPPER, P(h + 5.5, 48.4, 0.36), P(h + 6.3, 48.4, 0.36), P(h, 62.8, 0.36), P(h, 61.4, 0.36));
    cross(p[0] + d[0] * h, p[1] + d[1] * h, 62.4, 0.6);
    const disc = (m, r, by, z = 52.4) => { const ring = Array.from({ length: 24 }, (_, i) => P(h + r * cos((i / 12) * PI), z + r * sin((i / 12) * PI), by)); ring.forEach((g, i) => b.s.tri(m, P(h, z, by), g, ring[(i + 1) % 24])); };
    disc(GOLD, 2.3, 0.15); disc(DARK, 1.65, 0.2);
    b.s.bar(GOLD, P(h, 52.4, 0.3), P(h - 0.75, 53.2, 0.3), 0.22); b.s.bar(GOLD, P(h, 52.4, 0.3), P(h + 1.2, 53.2, 0.3), 0.16);
    b.row(PANE, L(...p), L(...q), 1, 3, 37, 46, { arch: true, frame: "stone #bda586" });
    if (p[0] !== W) b.row(PANE, L(...p), L(...q), 2, 0.9, 29.5, 32.5, { arch: true, inset: long / 2 - 2.2 });
    if (p[0] === -W && q[0] === -W) { disc("stone #bda586", 3.2, 0.1, 21); disc(PANE, 2.6, 0.18, 21); b.row(DARK, L(...p), L(...q), 1, 3.2, 0, 7, { arch: true, frame: "stone #bda586" }); }
  }
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const u = i * (W - 0.9), v = V + j * (D - 0.9), box = (w, z0, z1, m = STONE) => b.block(m, rect(u - w, u + w, v - w, v + w), z0, z1);
    box(1.35, TOP - 1, 58); box(1.6, TOP - 0.4, TOP + 0.3, "stone #8f8577");
    const c = L(u, v), cap = (z, w) => [[-w, -w], [w, -w], [w, w], [-w, w]].map(([x, y]) => at(u + x, v + y, z)); b.s.skin(COPPER, [cap(57.8, 1.7), cap(60, 1), cap(67.4, 0.08)]); cross(u, v, 67.2, 0.55);
    // Stepped buttresses with sloping copper tops.
    for (const [a, c0, high] of [[[i * W, v], [i, 0], 36], [[u, V + j * D], [0, j], 36]]) {
      if (i > 0 && c0[0]) continue;
      const [x, y] = a, w = 1.25, far = 1.9, s = (t, k) => [x + c0[0] * t + (c0[0] ? 0 : k * w), y + c0[1] * t + (c0[0] ? k * w : 0)];
      const r = [s(-0.3, -1), s(far, -1), s(far, 1), s(-0.3, 1)]; b.block(STONE, r.map((g) => L(...g)), -3, high);
      const lift = [high + 3.4, high, high, high + 3.4], f = (c0[0] ? c0[0] : -c0[1]) > 0, t = r.map((g, k) => at(...g, lift[k])), low = r.map((g) => at(...g, high));
      if (f) b.s.quad(COPPER, ...t); else b.s.quad(COPPER, ...[...t].reverse());
      if (f) { b.s.tri(STONE, low[0], low[1], t[0]); b.s.tri(STONE, low[2], low[3], t[3]); } else { b.s.tri(STONE, low[1], low[0], t[0]); b.s.tri(STONE, low[3], low[2], t[3]); }
    }
  }
  // Low rooms on both sides of the tower, with a turret at each western corner.
  for (const [k, far] of [[-1, -16.2], [1, 15.8]]) {
    const near = V + k * D; b.block(STONE, k < 0 ? rect(-7.8, 7.2, far, near) : rect(-7.3, 7.2, near, far), -3, 15.6);
    const q = [at(-8, far + k * 0.4, 15.4), at(7.4, far + k * 0.4, 15.4), at(7.4, near, 24), at(-8, near, 24)]; b.s.quad(COPPER, ...(k < 0 ? q : [q[1], q[0], q[3], q[2]]));
    const e = [at(-7.6, far, 15.4), at(-7.6, near, 15.4), at(-7.6, near, 23.8)]; b.s.tri(STONE, ...(k < 0 ? [e[1], e[0], e[2]] : e));
    b.row(PANE, k < 0 ? L(-7.8, far) : L(7.2, far), k < 0 ? L(7.2, far) : L(-7.3, far), 2, 1.5, 4.5, 12, { arch: true, frame: "stone #bda586" });
    const [u, v] = [-7, far + k * -0.6], c = L(u, v); b.block(STONE, rect(u - 1.3, u + 1.3, v - 1.3, v + 1.3), -3, 25.4); b.s.skin(COPPER, [[25.2, 1.6], [26.4, 1], [31.6, 0.07]].map(([z, w]) => [[-w, -w], [w, -w], [w, w], [-w, w]].map(([x, y]) => at(u + x, v + y, z)))); b.lathe(COPPER, c, [[31.4, 0.2], [32.2, 0.35], [33.6, 0.06]], 6);
  }
  return { b, o };
}

// ---------------------------------------------------------------- the castle
function castle() {
  const o = [915, 215], b = plan(o), WALL = "plaster #ead9b4", PALE = "plaster #f3ead6", EAVE = 14, TOP = 20;
  const outline = [[862, 261], [868, 204], [874, 178], [881, 157], [976, 193], [970, 217], [893, 186], [884, 239], [964, 252], [960, 270], [893, 265]];
  outline.forEach((p, i) => { const q = outline[(i + 1) % outline.length]; b.s.quad(WALL, b.at(p, -3), b.at(q, -3), b.at(q, EAVE), b.at(p, EAVE)); });
  // Hipped copper roofs. The ridge runs along the middle of each wing.
  for (const wing of [[[885, 264], [897, 162], [880, 157], [863, 262]], [[867, 236], [964.5, 251.5], [960, 270.5], [863, 261.5]], [[881, 156], [977, 192.5], [971, 218], [873, 181]]]) {
    const [p, q, r, t] = wing; b.ridge(COPPER, WALL, wing, EAVE - 0.1, TOP, [0.1, 0.1]); b.s.quad(WALL, b.at(p, EAVE - 0.15), b.at(q, EAVE - 0.15), b.at(r, EAVE - 0.15), b.at(t, EAVE - 0.15));
  }
  const rows = (p, q, count, inset = 1) => { b.row(PANE, p, q, count, 1.2, 4.4, 6.5, { inset, frame: PALE }); b.row(PANE, p, q, count, 1.4, 9, 11.8, { inset, frame: PALE }); };
  rows([881, 157], [976, 193], 10); rows([976, 193], [970, 217], 2, 2); rows([970, 217], [893, 186], 7); rows([884, 239], [964, 252], 7); rows([964, 252], [960, 270], 2, 1.5); rows([960, 270], [893, 265], 6); rows([893, 265], [862, 261], 3); rows([862, 261], [868, 204], 6); rows([868, 204], [874, 178], 3); rows([874, 178], [881, 157], 2);
  // The stair tower in the yard, with its copper dome and lantern.
  const tower = [[888, 205], [903, 207], [901, 223], [886, 221]], c = b.mid(tower), ring = (k, z) => tower.map((p) => b.at(b.blend(c, p, k), z));
  b.block(PALE, tower, -3, 16); b.s.skin(COPPER, [ring(1.08, 15.8), ring(1.08, 16.2), ring(1, 17.6), ring(0.86, 19.2), ring(0.6, 20.4), ring(0.34, 20.8)]);
  b.lathe(DARK, c, [[20.7, 1.35], [21.6, 1.35]], 8); b.lathe(COPPER, c, [[21.5, 1.2], [25, 1.2], [25.1, 1.55], [25.5, 1.5], [26.3, 0.9], [27, 0.35], [28.2, 0.3], [28.5, 0.12], [31, 0.05]], 8);
  for (const [p, q] of [[tower[0], tower[1]], [tower[1], tower[2]], [tower[2], tower[3]]]) { b.row(PANE, p, q, 2, 0.8, 11.6, 12.9, { inset: 1 }); b.row(PANE, p, q, 1, 0.9, 6, 7.4); }
  // Chimneys along the ridges, and dormers toward the yard.
  for (const [x, y, z] of [[905, 176, 19.5], [930, 187, 19.7], [955, 196, 19.5], [900, 253, 19.5], [935, 258, 19.5], [873, 235, 19.5]]) b.block("copper #587a6d", [[x - 1.4, y - 1.1], [x + 1.4, y - 1.1], [x + 1.4, y + 1.1], [x - 1.4, y + 1.1]], 16.5, z + 2);
  for (const [p, q, count] of [[[970, 217], [893, 186], 5], [[884, 239], [964, 252], 5], [[881, 157], [976, 193], 6]]) for (let i = 0; i < count; i++) {
    const d = hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / d, (q[1] - p[1]) / d], m = b.blend(p, q, (i + 0.5) / count), s = (a, f) => [m[0] + t[0] * a * 2 - t[1] * f * 2, m[1] + t[1] * a * 2 + t[0] * f * 2], r = [s(-0.8, 1.2), s(0.8, 1.2), s(0.8, 3.6), s(-0.8, 3.6)];
    b.block(COPPER, r, 14.6, 16.6); b.row(PANE, r[0], r[1], 1, 0.9, 15.3, 16.3);
  }
  // The low wall and gate that close the yard toward the cathedral.
  for (const [p, q] of [[[970, 217], [967.4, 232]], [[966, 240], [964, 252]]]) { const r = [p, [p[0] + 1.4, p[1] + 0.2], [q[0] + 1.4, q[1] + 0.2], q]; b.block(WALL, r, -3, 1.4); }
  for (const [x, y] of [[967.6, 232], [966.6, 240]]) { b.block(WALL, [[x - 1, y - 1], [x + 1, y - 1], [x + 1, y + 1], [x - 1, y + 1]], -3, 3.2); b.lathe(DARK, [x, y], [[3.2, 0.7], [4, 0.1]], 4, 0.5); }
  return { b, o };
}

// ---------------------------------------------------------------- on the map
const MODELS = {
  cathedral: [cathedral, { id: "linkoping-cathedral", name: "Linköping Cathedral", building: "w28178610", replaces: ["r6239680"], notes: "Drawn in code. The plan is from OpenStreetMap, and the height of 107 m from the cathedral's own page. Heights of the parts, the windows, the clocks, the spires and the colors are estimated from openly licensed photos on Wikimedia Commons." }],
  castle: [castle, { id: "linkoping-castle", name: "Linköping Castle", building: "w30656203", notes: "Drawn in code. The plan is from OpenStreetMap. All heights, the windows and the colors are estimated from openly licensed photos on Wikimedia Commons." }],
};
for (const [key, [draw, about]] of Object.entries(MODELS)) {
  if (wanted && wanted !== key) continue;
  const { b, o } = draw(), out = mkdtempSync(join(tmpdir(), "linkoping-")), file = join(out, "model.glb");
  try { writeFileSync(file, glb(b.s)); await addLandmark(folder, file, { ...about, at: latLon(o), by: "jgerell", source: SELF, license: "ODbL-1.0", credit: "OpenCities, landmarks of Linköping drawn in code" }, console.log); } finally { rmSync(out, { recursive: true }); }
}

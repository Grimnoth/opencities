// Kurlandzki Boulevard in Kraków, between Piłsudski Bridge and the Father Bernatek Footbridge: the stone quay, the walk by the water, lawns, and a cobbled ramp that climbs between two limestone walls, with boats moored along it.
// It lies on the ground from kurlandzki-ground.mjs. Lamps, benches, balustrade, stairs and boats stand where GUGiK's open aerial photo shows them, and their shapes, the panels of the upper wall and the colors are read by eye from openly licensed photos. The boats carry no names.
//   node site/scripts/art/kurlandzki-boulevard.mjs kurlandzki-boulevard.glb
import { writeFileSync } from "node:fs";
import { TURN, X, Y, height, level, lonLat, map } from "./kurlandzki-lines.mjs";
import { parts } from "./krakow-parts.mjs";

const { min, max, round, ceil } = Math, [file = "kurlandzki-boulevard.glb"] = process.argv.slice(2);
if (file === "--at") { const [lon, lat] = lonLat(0, 0); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }
const g = parts(), { s } = g, ZERO = map(0, 0), P = (x, y, z) => [x, z - ZERO, -y];
const GRASS = "paint #56702c", ASPHALT = "concrete #7f7c76", COBBLE = "stone #8f8a80", PAVING = "stone #a39a8b", LIME = "ashlar #b9ad93", ROUGH = "ashlar #a89c83", SMOOTH = "stone #bfb39a", PANEL = "stone #8f8069", COPING = "stone #77716a", QUAY = "ashlar #8f8570", EDGE = "stone #a69a84", RAIL = "metal #a9aeb0", IRON = "paint #2f3a35", GREEN = "paint #2f5d49", LAMP = "lamp #ffe3b0", LINE = "paint #dcdcd6", DIRT = "stone #a08c6c", STEP = "stone #aaa396", WOOD = "paint #6f6254", WHITE = "paint #e4e4de", RED = "paint #7c2f33", BLACK = "paint #26282b", GLASS = "glass #3d474c";
const box = (m, x0, x1, y0, y1, z0, z1) => s.box(m, (x0 + x1) / 2, -(y0 + y1) / 2, x1 - x0, y1 - y0, z0 - ZERO, z1 - ZERO);
// How far the model lies above the ground under it, so that nothing shows through.
const LIFT = 0.17;
/** A strip along the bank between two lines, on the ground. */
const lay = (m, y0, y1, x0 = X[0], x1 = X.at(-1), up = LIFT, step = 3.5) => { const n = ceil((x1 - x0) / step); for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n; s.quad(m, P(a, y0, level(a, y0) + up), P(b, y0, level(b, y0) + up), P(b, y1, level(b, y1) + up), P(a, y1, level(a, y1) + up)); } };
lay(GRASS, Y[0], Y[1]); lay(ASPHALT, Y[1], Y[2]); lay(GRASS, Y[2], Y[3]); lay(COBBLE, Y[4], Y[5]); lay(PAVING, Y[6], Y[7]); lay(GRASS, Y[7], Y[8]);
lay(LINE, -14.06, -13.94, -106, 128, LIFT + 0.05); lay(DIRT, -4.8, -4.3, -92, 122, LIFT + 0.04);
for (const j of [3, 5]) for (let i = 0; i + 1 < X.length; i++) s.quad(ROUGH, ...[[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([p, q]) => P(X[p], Y[q] - 0.1, height(X[p], q) + LIFT)));

// The quay: big blocks down into the water, under a flat edge.
for (let x = X[0]; x < X.at(-1); x += 7) { const z = [x, x + 7].map((v) => level(v, Y[0]) + 0.3), f = [x, x + 7]; s.quad(QUAY, P(f[0], -19.75, 198.4), P(f[1], -19.75, 198.4), P(f[1], -19.75, z[1] - 0.22), P(f[0], -19.75, z[0] - 0.22)); s.bar(EDGE, P(f[0], -19.45, z[0] - 0.11), P(f[1], -19.45, z[1] - 0.11), 0.7, 0.24); }

/** A wall that looks at the river, along `at`, from its foot to its top, in pieces of 3.5 m or less. */
const wall = (m, x0, x1, y, foot, top, deep = 0.5) => { const n = ceil((x1 - x0) / 3.5); for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k) => x0 + ((x1 - x0) * k) / n); if (top(a) - foot(a) < 0.05 && top(b) - foot(b) < 0.05) continue; s.quad(m, P(a, y, foot(a) - 0.4), P(b, y, foot(b) - 0.4), P(b, y, top(b)), P(a, y, top(a))); s.quad(m, P(b, y + deep, foot(b)), P(a, y + deep, foot(a)), P(a, y + deep, top(a)), P(b, y + deep, top(b))); s.quad(m, P(a, y, top(a)), P(b, y, top(b)), P(b, y + deep, top(b)), P(a, y + deep, top(a))); } };
const run = (m, x0, x1, y, h, w, t, step = 3.5) => { const n = max(1, ceil((x1 - x0) / step)); for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k) => x0 + ((x1 - x0) * k) / n); s.bar(m, P(a, y, h(a)), P(b, y, h(b)), w, t); } };
const lawn = (x) => level(x, 0.2), terrace = (x) => level(x, 3), upper = (x) => level(x, 8);

// The lower wall rises with the ramp, under heavy dark coping stones, and carries a balustrade where the ramp is highest.
wall(LIME, -90, 118, 0.05, lawn, (x) => terrace(x) + 0.2); run(COPING, -90, 118, 0.3, (x) => terrace(x) + 0.35, 0.72, 0.42);
{
  const top = (x) => terrace(x) + 0.56; for (const x of [-14, 6, 26, 46]) { box(SMOOTH, x - 0.45, x + 0.45, -0.15, 0.75, top(x) - 0.3, top(x) + 1.2); box(COPING, x - 0.55, x + 0.55, -0.25, 0.85, top(x) + 1.2, top(x) + 1.4); }
  for (const a of [-14, 6, 26]) { run(SMOOTH, a + 0.4, a + 19.6, 0.3, (x) => top(x) + 0.95, 0.42, 0.2); for (let x = a + 0.8; x < a + 19.3; x += 0.42) g.lathe(SMOOTH, [x, 0.3], 6, [[0.11, 0], [0.07, 0.15], [0.13, 0.4], [0.06, 0.75], [0.1, 0.9]].map(([r, h]) => [r, top(x) + h - ZERO]), 0, false); }
}

// The upper wall: rough stone below, then a row of sunken panels between flat pilasters, with a heavy pier every 23 m.
const BAY = 2.55, CAP = 0.3, SKIP = (x) => x > 85.5 && x < 106.5;
for (const [x0, x1] of [[-99, -7], [48, 124]]) {
  const top = (x) => upper(x) + 0.1; wall(ROUGH, x0, x1, 6.2, terrace, top, 0.55); const n = round((x1 - x0) / BAY), w = (x1 - x0) / n, front = (m, a, b, h0, h1, d) => { const z = (x, h) => top(x) + h; const c = [P(a, 6.2 - d, z(a, h0)), P(b, 6.2 - d, z(b, h0)), P(b, 6.2 - d, z(b, h1)), P(a, 6.2 - d, z(a, h1))]; s.quad(m, ...c); s.quad(m, P(a, 6.2, z(a, h1)), c[3], c[2], P(b, 6.2, z(b, h1))); s.quad(m, P(a, 6.2, z(a, h0)), c[0], c[3], P(a, 6.2, z(a, h1))); s.quad(m, c[1], P(b, 6.2, z(b, h0)), P(b, 6.2, z(b, h1)), c[2]); s.quad(m, c[0], P(a, 6.2, z(a, h0)), P(b, 6.2, z(b, h0)), c[1]); };
  for (let i = 0; i < n; i++) {
    const a = x0 + i * w, b = a + w, mid = (a + b) / 2, H = min(top(a) - terrace(a), top(b) - terrace(b)); if (SKIP(mid)) continue;
    if (H > 2.5) {
      front(SMOOTH, a, b, -2.05, -1.75, 0.1); front(SMOOTH, a - 0.22, a + 0.22, -1.75, 0, 0.14); front(SMOOTH, a - 0.14, a + 0.14, -0.35, -0.1, 0.2); front(PANEL, a + 0.62, b - 0.62, -1.6, -0.35, 0.02);
      for (const e of [-1, 1]) for (let k = 0; k < 4; k++) { const v = e < 0 ? a + 0.22 : b - 0.22, l = k % 2 ? 0.34 : 0.5; front(LIME, e < 0 ? v : v - l, e < 0 ? v + l : v, -1.72 + k * 0.42, -1.33 + k * 0.42, 0.09); }
    }
  }
  const pieces = x0 < 0 ? [[x0, x1]] : [[x0, 85.5], [106.5, x1]];
  for (const [a, b] of pieces) {
    run(COPING, a, b, 6.42, (x) => top(x) + CAP / 2, 0.85, CAP); for (const h of [0.45, 0.78, 1.12]) run(RAIL, a, b, 6.45, (x) => top(x) + CAP + h, h > 1 ? 0.07 : 0.045, h > 1 ? 0.07 : 0.045); for (let x = a; x <= b; x += 2) s.bar(RAIL, P(x, 6.45, top(x) + CAP), P(x, 6.45, top(x) + CAP + 1.12), 0.06);
    for (let x = a + 1.2; x < b; x += 23) { if (top(x) - terrace(x) < 1.2) continue; box(LIME, x - 0.75, x + 0.75, 5.72, 6.8, terrace(x) - 0.5, top(x) + 0.05); box(SMOOTH, x - 0.9, x + 0.9, 5.6, 6.95, top(x) + 0.05, top(x) + 0.35); box(SMOOTH, x - 0.5, x + 0.5, 6, 6.8, top(x) + 0.35, top(x) + 1.35); box(COPING, x - 0.62, x + 0.62, 5.88, 6.92, top(x) + 1.35, top(x) + 1.55); }
  }
}
// The stairs beside Piłsudski Bridge, along the wall, behind a low side wall.
{ const n = 28, a = -96.5, b = -86, top = upper(a) + 0.1, low = terrace(b) + LIFT; for (let i = 0; i < n; i++) { const x = a + ((b - a) * i) / n, z = top + ((low - top) * i) / n; box(STEP, x, x + (b - a) / n, 4, 6.2, max(z - 0.6, terrace(x) - 0.3), z); } s.quad(LIME, P(b, 3.95, low - 0.3), P(a, 3.95, terrace(a) - 0.3), P(a, 3.95, top + 0.9), P(b, 3.95, low + 0.25)); s.quad(LIME, P(a, 3.6, terrace(a) - 0.3), P(b, 3.6, low - 0.3), P(b, 3.6, low + 0.25), P(a, 3.6, top + 0.9)); s.bar(SMOOTH, P(a, 3.77, top + 0.98), P(b, 3.77, low + 0.33), 0.5, 0.18); box(LIME, a - 1.6, a, 3.6, 6.2, terrace(a) - 0.4, top); box(SMOOTH, a - 1.7, a, 3.5, 3.95, top, top + 1.1); }

// Lamps on green poles, benches that look at the river, and a few bins.
const lamp = (x, y) => { const z = level(x, y), at = [x, y]; g.lathe(GREEN, at, 8, [[0.13, 0], [0.13, 0.7], [0.07, 0.8], [0.05, 4.1], [0.1, 4.15]].map(([r, h]) => [r, z + h - ZERO])); g.lathe(LAMP, at, 8, [[0.1, 4.15], [0.3, 4.55]].map(([r, h]) => [r, z + h - ZERO])); g.lathe(GREEN, at, 10, [[0.42, 4.55], [0.36, 4.66], [0.12, 4.8], [0.02, 4.9]].map(([r, h]) => [r, z + h - ZERO])); };
for (const x of [-103.5, -80, -56.5, -33, -9, 12.8, 38, 61, 85, 109]) lamp(x, -11);
const bench = (x, y) => { const z = level(x, y) + LIFT; box(EDGE, x - 1.1, x + 1.1, y - 0.6, y + 0.6, z - 0.2, z + 0.04); for (const o of [-0.2, 0, 0.2]) s.bar(GREEN, P(x - 0.9, y + o, z + 0.45), P(x + 0.9, y + o, z + 0.45), 0.14, 0.05); for (const h of [0.66, 0.84]) s.bar(GREEN, P(x - 0.9, y + 0.34, z + h), P(x + 0.9, y + 0.34, z + h), 0.04, 0.12); for (const k of [-0.7, 0.7]) { s.bar(IRON, P(x + k, y - 0.18, z), P(x + k, y - 0.18, z + 0.42), 0.07); s.bar(IRON, P(x + k, y + 0.27, z), P(x + k, y + 0.34, z + 0.9), 0.07); } };
for (const x of [-82, -58, -2, 20, 66, 121]) bench(x, -10.2);
for (const x of [-86, -28, 5, 34, 74]) g.lathe(IRON, [x, -10.6], 8, [[0.24, 0.1], [0.28, 0.95], [0.3, 1]].map(([r, h]) => [r, level(x, -10.6) + h - ZERO]));

// ————— The boats. `bow` is the end that comes to a point: -1 upstream, 1 downstream, 0 neither.
const WATER = 199.3;
const hull = (x0, x1, y, wide, bands, bow) => {
  const outline = (k) => { const pts = [], n = 8, w = (wide / 2) * k, tip = min(wide * 1.1, 7) * (0.8 + 0.2 * k), end = (e) => { if (bow === e) for (let i = 0; i <= n; i++) { const t = -1 + (2 * i) / n; pts.push([(e > 0 ? x1 : x0) - e * tip * Math.abs(t) ** 1.7, y + e * t * w]); } else pts.push([e > 0 ? x1 : x0, y - e * w], [e > 0 ? x1 : x0, y + e * w]); }; end(1); end(-1); return pts; };
  bands.forEach(([m, z0, z1, k0, k1], i) => s.skin(m, [[z0, k0], [z1, k1]].map(([z, k]) => outline(k).map(([x, v]) => P(x, v, z))), { cap: i === bands.length - 1 }));
};
const rail = (x0, x1, y, z, m = WHITE) => { for (const h of [0.5, 1]) s.bar(m, P(x0, y, z + h), P(x1, y, z + h), 0.05); for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / max(1, round((x1 - x0) / 2.5))) s.bar(m, P(x, y, z), P(x, y, z + 1), 0.05); };
/** An awning in peaked squares on thin posts. */
const awning = (x0, x1, y0, y1, z, nx, ny, m = WHITE) => { for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const [a, b] = [i, i + 1].map((k) => x0 + ((x1 - x0) * k) / nx), [c, d] = [j, j + 1].map((k) => y0 + ((y1 - y0) * k) / ny), q = [[a, c], [b, c], [b, d], [a, d]].map((p) => P(...p, z)), top = P((a + b) / 2, (c + d) / 2, z + 0.7); q.forEach((p, k) => { const o = q[(k + 1) % 4]; s.tri(m, p, o, top); s.quad(m, [p[0], p[1] - 0.25, p[2]], [o[0], o[1] - 0.25, o[2]], o, p); }); for (const [x, y] of [[a, c], [b, c], [b, d], [a, d]]) s.bar(RAIL, P(x, y, WATER + 1.2), P(x, y, z), 0.08); } };
{ // A floating restaurant with awnings, and four small boats at its side.
  hull(31, 73, -25.8, 6.6, [[BLACK, WATER - 0.6, WATER + 1, 1, 1], [WOOD, WATER + 1, WATER + 1.15, 1.01, 1.01]], 0); const z = WATER + 1.15; for (const y of [-22.7, -28.9]) rail(31.2, 72.8, y, z, IRON); awning(51.5, 64, -28.7, -22.9, z + 2.5, 4, 2); box(BLACK, 64.8, 72, -28.4, -23.4, z, z + 2.5); box(GLASS, 65.3, 71.5, -28.46, -23.34, z + 0.9, z + 2); box(IRON, 45.5, 50.5, -28.2, -25, z, z + 2.4);
  for (let i = 0; i < 10; i++) for (const y of [-24.4, -27.3]) { const x = 33 + i * 1.25; if (i % 2) continue; box(WOOD, x, x + 0.9, y, y + 0.9, z + 0.7, z + 0.76); s.bar(IRON, P(x + 0.45, y + 0.45, z), P(x + 0.45, y + 0.45, z + 0.7), 0.08); for (const e of [-0.55, 1.05]) box(BLACK, x + e, x + e + 0.4, y + 0.2, y + 0.7, z, z + 0.45); }
  s.bar(IRON, P(48.5, -19.2, 200.4), P(48.5, -22.6, z + 0.05), 1.5, 0.1); for (const e of [-0.7, 0.7]) s.bar(RAIL, P(48.5 + e, -19.2, 201.4), P(48.5 + e, -22.6, z + 1.05), 0.06);
  for (const [x, m, c] of [[28.5, "paint #6e4a30", WHITE], [40.5, "paint #b08a4e", "paint #c7a35f"], [52.5, "paint #6e4a30", WHITE], [64.5, "paint #6e4a30", WHITE]]) { hull(x, x + 10.5, -30.9, 2.3, [[m, WATER - 0.3, WATER + 0.65, 0.85, 1]], -1); awning(x + 2.4, x + 9.8, -31.9, -29.9, WATER + 2.3, 3, 1, c); }
}
{ // A long river barge, now a restaurant, with a red hull.
  const y = -26.6, z = WATER + 2.2; hull(108.5, 164, y, 7.2, [[BLACK, WATER - 0.6, WATER + 0.9, 0.9, 0.98], [RED, WATER + 0.9, WATER + 2, 0.98, 1], [WHITE, WATER + 2, z, 1.01, 1.01]], -1);
  box(RED, 119, 141, y - 2.7, y + 2.7, z, z + 1.1); s.skin("metal #9aa0a2", [[2.8, 1.1], [2.5, 1.4], [0.9, 1.8]].map(([w, h]) => [[118.8, y - w], [141.2, y - w], [141.2, y + w], [118.8, y + w]].map((p) => P(...p, z + h)))); for (let x = 121; x < 140; x += 2.4) for (const e of [-1, 1]) box(GLASS, x, x + 1.2, y + e * 2.72 - 0.03, y + e * 2.72 + 0.03, z + 0.4, z + 0.85);
  awning(142.5, 161, y - 3.1, y + 3.1, z + 2.6, 5, 2, "paint #cfd2d2"); box(RED, 156, 161.5, y - 2.4, y + 2.4, z, z + 2.3); for (const e of [-3.4, 3.4]) { rail(142, 163, y + e, z, IRON); rail(117, 142, y + e, z, IRON); } s.bar(IRON, P(112.5, y, z), P(112.5, y, z + 4), 0.14); s.bar(IRON, P(138, -19.5, 200.2), P(138, -23, z), 1.2, 0.1);
}

// Poland's grid lies 0.64 degrees off true north here.
g.place(0, 0, TURN - 0.64);
writeFileSync(file, g.save());
let n = 0, bad = 0; for (const q of s.sets.values()) { n += q.length / 9; for (const v of q) if (!Number.isFinite(v)) bad++; }
console.log(`${file}: ${n} triangles, ${bad} bad numbers, zero at ${ZERO.toFixed(1)}`);

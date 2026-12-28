// The Lord's Ark church (Arka Pana) in Bieńczyce, Nowa Huta: a boat of dark shingles on walls of river pebbles, with a mast in the shape of a cross. Built in 1967–1977. Architect: Wojciech Pietrzyk.
// The outline, the height of the rim and the roof are measured in GUGiK's open surface model (0.5 m) along 120 lines from the middle, and kept in lords-ark.json in meters. So are the arms of the cross, 32 m above the terrace, and the beams with bells. The mast is too thin for that model: its top, about 53 m, is measured in a photo from the north against the rim and the arms.
// How the walls, the boat, the windows and the gaps between them run is read by eye from open photos on Wikimedia Commons. The sculptures and the stained glass are works of their own, so they are left out.
//   node site/scripts/art/lords-ark.mjs lords-ark.glb
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { parts } from "./krakow-parts.mjs";
import { groundAt } from "./lod2.mjs";
import { along, glb } from "./tools.mjs";

const { PI, cos, sin, min, max, hypot, round } = Math, [file = "lords-ark.glb"] = process.argv.slice(2), E0 = 573615, N0 = 246922, [LON, LAT] = fromGrid(E0, N0);
if (file === "--at") { console.log(`${LAT.toFixed(6)}, ${LON.toFixed(6)}`); process.exit(); }
// `Z` is the terrace, 223 m above the sea, seen from the map's ground at the spot. The street lies lower.
const { edge, roof } = JSON.parse(readFileSync(new URL("lords-ark.json", import.meta.url), "utf8")), Z = 223 - groundAt("pl/krakow")(E0, N0), g = parts(), { s } = g;
const T = (0.64 * PI) / 180, P = (x, y, h) => [x * cos(T) + y * sin(T), Z + h, -(y * cos(T) - x * sin(T))];
const PEBBLE = "stone #7c7365", SHINGLE = "tile #51433b", ROOF = "metal #68706c", TRIM = "copper #6f8478", GLASS = "glass #3f4d58", BAR = "metal #35332f", WHITE = "plaster #dedbd2", STONE = "stone #a9a290", PAVE = "stone #a8a397", BLACK = "metal #2e2d2c", STEEL = "metal #c4c6c5", GOLD = "gold #c29a45", BELL = "copper #7f8f84";

/** The rim in a direction in degrees, counterclockwise from east: [meters from the middle, height]. */
const rim = (a) => { const t = (((a % 360) + 360) % 360) / 3, i = Math.floor(t), f = t - i, p = edge[i], q = edge[(i + 1) % 120]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
const far = (a) => rim(a)[0], high = (a) => rim(a)[1];
/** A point `inset` meters inside the rim. */
const at = (a, inset, h) => { const r = far(a) - inset; return P(r * cos((a * PI) / 180), r * sin((a * PI) / 180), h); };
/** A skin over a stretch of the outline. `line(a)` lists its [inset, height, direction] corners from the bottom up. */
function skin(m, from, to, line, step = 2) { const n = max(1, round((to - from) / step)), rows = Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return line(a).map(([d, h, b = a]) => at(b, d, h)); }); for (let i = 0; i < n; i++) for (let j = 0; j + 1 < rows[i].length; j++) s.quad(m, rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]); }
/** The edge of a wall: its outer line and its inner one, `thick` meters behind. `e` is 1 for the end that lies farther counterclockwise. */
function end(m, a, line, thick, e) { const p = line(a), q = p.map(([d, h, b = a]) => at(b, d, h)), r = p.map(([d, h, b = a]) => at(b, d + thick, h)); for (let j = 0; j + 1 < p.length; j++) s.quad(m, ...(e > 0 ? [q[j], r[j], r[j + 1], q[j + 1]] : [r[j], q[j], q[j + 1], r[j + 1]])); }
const panel = (from, to, line, thick = 1.1) => { skin(PEBBLE, from, to, line); end(PEBBLE, from, line, thick, -1); end(PEBBLE, to, line, thick, 1); skin(PEBBLE, from, to, (a) => { const p = line(a), [d, h, b] = p.at(-1); return [[d, h, b], [d + thick, h, b]]; }); };
/** Thin upright bars before glass, about `gap` meters apart. */
function bars(from, to, gap, line, w = 0.12) { let a = from; while (a < to) { const p = line(a); for (let j = 0; j + 1 < p.length; j++) s.bar(BAR, at(p[j][2] ?? a, p[j][0], p[j][1]), at(p[j + 1][2] ?? a, p[j + 1][0], p[j + 1][1]), w, w * 1.6); a += ((gap / far(a)) * 180) / PI; } }

// ————— The boat: shingles that curve in below the rim, deepest at its western end, and hidden where a wall climbs to the rim.
const deep = (a) => along([[0, 4], [70, 9.5], [105, 6.6], [140, 4.8], [158, 7.2], [175, 8.2], [219, 9], [259, 7.2], [300, 6.4], [345, 4.6], [360, 4], [372, 4]], a), keel = (a) => high(a) - deep(a);
const boat = (a) => { const h = high(a), d = deep(a); return [[4.4, h - d], [2.9, h - d * 0.93], [1.5, h - d * 0.78], [0.45, h - d * 0.55], [0, h - d * 0.3], [0.08, h - d * 0.14], [0.35, h]]; };
for (const [a, b] of [[69, 220], [258, 373]]) skin(SHINGLE, a, b, boat);
// Courses of shingles stand out a little.
for (const [a, b] of [[70, 219], [259, 372]]) for (let i = 1; i < 11; i++) { const t = (i / 11) * 6, spot = (q) => { const p = boat(q), j = Math.floor(t), f = t - j; return [p[j][0] + (p[j + 1][0] - p[j][0]) * f, p[j][1] + (p[j + 1][1] - p[j][1]) * f]; }; skin("tile #40352f", a, b, (q) => { const [d, h] = spot(q); return [[d - 0.02, h - 0.05], [d - 0.09, h + 0.05]]; }, 4); }
skin(TRIM, 0, 360, (a) => [[0.1, high(a) - 0.12], [0.02, high(a) + 0.1], [0.5, high(a) + 0.14], [0.6, high(a)]]);
// The roof sinks toward the middle, as it was measured.
{ const parts5 = [0.25, 0.5, 0.75, 0.88], ring = (j) => Array.from({ length: 120 }, (_, k) => { const a = (k * 3 * PI) / 180, r = j < 4 ? edge[k][0] * parts5[j] : edge[k][0] - 0.5, h = j < 4 ? min(roof[k][j], edge[k][1]) : edge[k][1]; return P(r * cos(a), r * sin(a), h); }), rings = [0, 1, 2, 3, 4].map(ring), mid = P(0, 0, roof.reduce((t, r) => t + r[0], 0) / 120);
  for (let k = 0; k < 120; k++) { const n = (k + 1) % 120; s.tri(ROOF, mid, rings[0][k], rings[0][n]); for (let j = 0; j < 4; j++) s.quad(ROOF, rings[j][k], rings[j + 1][k], rings[j + 1][n], rings[j][n]); } }

// ————— Walls of pebbles that climb to the rim: one to the northeast, one to the southwest.
panel(12, 70, (a) => [[-0.1, -3], [0.1, 0], [-0.1, 9], [-0.18, high(a) + 0.12]]);
panel(219, 259, (a) => [[-0.9, -4], [-0.7, 0], [-0.35, 10], [-0.18, high(a) + 0.12]]);
// The western wall starts at the rim beside the mast, sinks below the boat, and ends at a slanting gap. Beside the mast it is lifted off the ground.
{ const top = (a) => along([[139, 1], [147, 1], [156, 0.72], [166, 0.3], [174, 0]], a) * (high(a) + 0.12 - keel(a)) + keel(a) + 0.1, low = (a) => along([[139, 5.4], [150, 4.4], [165, 2.6], [182, 0], [215, 0]], a), out = (a) => along([[139, -0.2], [150, -0.25], [160, 0.7], [174, 3.6], [215, 3.6]], a), foot = (a) => along([[139, 0.1], [160, -0.6], [180, -2.2], [205, -2.8], [215, -2.4]], a);
  const line = (a) => { const y0 = low(a), y1 = top(a), S = (a - 139) / 76; return Array.from({ length: 8 }, (_, j) => { const t = j / 7, h = y0 + (y1 - y0) * t, bend = 1 - (1 - t) ** 1.8, last = 201 + 14 * min(1, max(0, h) / 11); return [foot(a) + (out(a) - foot(a)) * bend, h, 139 + S * (last - 139)]; }); };
  panel(139, 215, line, 0.9); skin("stone #77705f", 139, 215, (a) => { const [d, h, b] = line(a)[0]; return [[d + 5, h + 0.6, b], [d, h, b]]; });
  // Under it: a stone wall, and the white pillar that carries its corner.
  skin(STONE, 139, 190, (a) => [[4.6, -2], [4.6, 5.6]]); const c = at(141, 1.6, 0); s.box("plaster #b9b4a8", c[0], c[2], 1.7, 1.2, Z - 2, Z + 5.6); }
// The gap: tall panes between dark bars.
skin(GLASS, 200, 220, () => [[3.7, -1], [3.7, 11.5]]); bars(201, 219, 1.1, () => [[3.6, 0], [3.6, 11.5]]); for (const h of [2.4, 4.8, 7.2, 9.6]) skin(BAR, 201, 219, () => [[3.6, h - 0.06], [3.6, h + 0.06]]);
// The north side: a wall of glass under the boat, over a white gallery and an entrance between slabs of stone.
skin(GLASS, 68, 142, (a) => [[4.6, 5.8], [4.3, keel(a) + 0.3]]); bars(70, 141, 0.95, (a) => [[4.45, 5.8], [4.15, keel(a) + 0.3]], 0.14); skin(BAR, 70, 141, (a) => { const h = (5.8 + keel(a)) / 2; return [[4.4, h - 0.07], [4.4, h + 0.07]]; });
skin(WHITE, 69, 141, () => [[5, 4.7], [3.2, 4.7], [3.2, 5.9], [5, 5.9]]); skin(GLASS, 69, 141, () => [[5, -1], [5, 4.7]]); for (let a = 74; a < 137; a += 7.4) skin(STONE, a, a + 6.4, () => [[4.8, 0], [4.8, 3.3], [5, 3.3]], 3.2); bars(74, 139, 2.1, () => [[4.9, 3.3], [4.9, 4.7]]);
// The south side: a lower wall that bulges, with a band of panes between it and the boat.
{ const sill = (a) => keel(a) - 2.5; skin(PEBBLE, 258, 373, (a) => [[2.1, -4], [2, 0], [1.7, sill(a) * 0.5], [2.2, sill(a) * 0.85], [3, sill(a)], [4.4, sill(a) + 0.05]]); skin(GLASS, 258, 373, (a) => [[4.3, sill(a)], [4.3, keel(a) + 0.2]]); bars(260, 371, 0.8, (a) => [[4.15, sill(a)], [4.15, keel(a) + 0.2]], 0.15); }

// ————— The mast: slender steel, with a crown and two arms that rise a little to the south. Beside it, a chimney.
{ const [x, y] = [-19.6, 14], up = 53, bar = (m, p, q, w, h = w) => s.bar(m, P(...p), P(...q), w, h); for (const [dx, dy] of [[-0.42, 0], [0.42, 0], [0, 0.42], [0, -0.42]]) bar(STEEL, [x + dx, y + dy, 16], [x + dx * 0.6, y + dy * 0.6, up], 0.5); bar(BAR, [x, y, 16], [x, y, up - 0.3], 0.6);
  bar(STEEL, [x - 0.9, y - 5.6, 31.9], [x + 0.55, y + 4.2, 31.6], 0.45, 0.8); const n = 12, r = 1.75, h = 40.3, c = (i, q, z) => P(x + q * cos((i / n) * 2 * PI), y + q * sin((i / n) * 2 * PI), z);
  for (let i = 0; i < n; i++) { s.bar(GOLD, c(i, r, h), c(i + 1, r, h), 0.16); for (const z of [0, 1]) { const p = [c(i, r, h), c(i + 1, r, h), c(i + 0.5, r + 0.25, h + (z ? 1.35 : -0.8))]; s.tri(GOLD, ...p); s.tri(GOLD, p[0], p[2], p[1]); } if (i % 3 === 0) s.bar(GOLD, c(i, 0.4, h), c(i, r, h), 0.1); } }
{ const p = P(-15.6, -9.4, 0); s.box(PEBBLE, p[0], p[2], 2, 2, Z + 19, Z + 25.6); s.box(ROOF, p[0], p[2], 2.2, 2.2, Z + 25.6, Z + 25.8); const q = P(2.5, 13.4, 0); s.box(ROOF, q[0], q[2], 4, 3.2, Z + 18.6, Z + 22.2); }

// ————— Around it: the terrace on its stone wall, the bells on white beams, and the gallery with a canopy to the east.
{ const plan = [[-35, 30], [-35.4, 8], [-33, -7], [-27, -20], [-13, -34], [-8.5, -34], [-8.5, -17.5], [7, -17.5], [7, -39], [29, -38], [31, -8], [40, 0], [40, 14], [32, 30]], flat = plan.map(([x, y]) => new Vector2(x, y)); for (const t of ShapeUtils.triangulateShape(flat, [])) { let [a, b, c] = t.map((i) => plan[i]); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) [b, c] = [c, b]; s.tri(PAVE, ...[a, b, c].map((p) => P(...p, 0))); }
  plan.forEach((a, i) => { const b = plan[(i + 1) % plan.length]; s.quad(STONE, P(...a, -5), P(...b, -5), P(...b, 0), P(...a, 0)); if (i < 4) { const l = hypot(b[0] - a[0], b[1] - a[1]), n = [((b[1] - a[1]) / l) * 0.3, ((a[0] - b[0]) / l) * 0.3]; const o = (p, k, h) => P(p[0] - n[0] * k, p[1] - n[1] * k, h); s.quad(STONE, o(a, 0, 0), o(b, 0, 0), o(b, 0, 0.75), o(a, 0, 0.75)); s.quad(STONE, o(b, 1, 0), o(a, 1, 0), o(a, 1, 0.75), o(b, 1, 0.75)); s.quad(STONE, o(a, 0, 0.75), o(b, 0, 0.75), o(b, 1, 0.75), o(a, 1, 0.75)); } });
  // Steps between the terrace and the pavement on the south.
  for (let i = 0; i < 8; i++) s.quad(PAVE, P(-8.5, -27 - i * 0.5, -1.8 + i * 0.22), P(7, -27 - i * 0.5, -1.8 + i * 0.22), P(7, -26.5 - i * 0.5, -1.8 + i * 0.22), P(-8.5, -26.5 - i * 0.5, -1.8 + i * 0.22)); }
{ const bar = (m, p, q, w, h) => s.bar(m, P(...p), P(...q), w, h), a = [-3.9, -37.6], b = [-1.2, -14.6]; bar(WHITE, [a[0], a[1], 6.4], [b[0], b[1], 8], 0.9, 1.35); bar(WHITE, [-6.6, -36, 6.1], [9.4, -38.2, 6.1], 0.55, 1.35); bar(WHITE, [-6.6, -37.1, 6.1], [9.4, -39.3, 6.1], 0.55, 1.35); for (let i = -2; i < 3; i++) bar(BLACK, [-3.8 + i * 0.42, -36.4 - i * 0.06, -4], [-3.8 + i * 0.42, -36.4 - i * 0.06, 8.9], 0.24, 0.9);
  for (let i = 0; i < 7; i++) { const t = 0.2 + i * 0.105, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, h = 5.7 + 1.6 * t, r = 0.52 - i * 0.045, c = P(x, y, 0); bar(BLACK, [x, y, h], [x, y, h - 0.7], 0.14, 0.4); g.turned(BELL, c[0], -c[2], [[r, Z + h - 0.7 - r * 1.9], [r * 0.85, Z + h - 0.7 - r * 1.6], [r * 0.55, Z + h - 0.7 - r * 0.7], [r * 0.45, Z + h - 0.7 - r * 0.2], [0.05, Z + h - 0.7]], 12); } }
{ const slab = (m, x0, x1, y0, y1, h0, h1) => { const p = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], c = p.map((q) => P(...q, h0)), d = p.map((q) => P(...q, h1)); for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; s.quad(m, c[i], c[n], d[n], d[i]); } s.quad(m, ...d); s.quad(m, ...[...c].reverse()); }; slab(WHITE, 29, 51, -1.4, 6.8, 5, 6.3); slab(WHITE, 30, 38.6, -1.4, 6.8, 11.1, 11.6); slab("wood #7a5a44", 30.2, 38.4, -1.2, 6.6, 11, 11.1); slab(WHITE, 30, 38.6, 6.3, 6.8, 6.3, 11.1); for (const x of [30.2, 38.2]) slab(WHITE, x, x + 0.3, -0.8, 6.3, 6.3, 11.1); for (const x of [36, 43, 50]) for (const y of [0, 5.4]) slab("plaster #b9b4a8", x - 0.3, x + 0.3, y - 0.3, y + 0.3, -3, 5); }
writeFileSync(file, glb(s)); let n = 0, bad = 0; for (const q of s.sets.values()) { n += q.length / 9; for (const v of q) if (!Number.isFinite(v)) bad++; } console.log(`${file}: ${n} triangles, ${bad} bad numbers, terrace ${Z.toFixed(2)} m above the map's ground`);

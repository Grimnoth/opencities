// The Ogden Tabernacle beside the temple: a long hall of pale stone with tall narrow windows, low wings around it, and a front that swells out to the east.
// Walls, parapets and roofs are measured in the public domain USGS 3DEP laser scan of 2018. Windows, doors and colors follow two aerial photos on Wikimedia Commons, listed in places/us/ogden/SOURCES.md. The north side is plain, because no open photo shows it closely.
//   node site/scripts/art/ogden-tabernacle.mjs OUT.glb
import { kit } from "./temple-kit.mjs";
import { OGDEN } from "./ogden.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { cos, sin, PI, round, max } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/ogden-tabernacle.mjs OUT.glb");
/** The middle of the hall, in meters from the temple's spot, and as a spot of its own. */
const EAST = -12.5, NORTH = 79.2, SPOT = [OGDEN[1][0] + NORTH / 111320, OGDEN[1][1] + EAST / (111320 * cos((OGDEN[1][0] * PI) / 180))];
if (process.argv.includes("--spot")) { console.log(SPOT.map((v) => v.toFixed(6)).join(", ")); process.exit(); }
const g = grounds(OGDEN[0], SPOT), UP = max(...[[0, 25], [0, -25], [38, 0], [-34, 0]].map((p) => g.ground(...p))) - 0.6 + 0.15, k = kit(), LOW = -4;
const WALL = "paint #d9d2c5", TRIM = "paint #e6e0d4", LINE = "stone #8d8478", ROOF = "dull #e3e0da", GLASS = "lamp #41605c", FRAME = "metal #8f9a94", DOOR = "glass #33413f", BRONZE = "metal #6a5a44";
const X = (v) => v - EAST, Y = (v) => v - NORTH, box = (x0, y0, x1, y1) => [[X(x0), Y(y0)], [X(x1), Y(y0)], [X(x1), Y(y1)], [X(x0), Y(y1)]];
/** A block with a parapet: `draw(w, face)` puts windows on a side, and gives false for a side that nobody sees. */
function block(ring, from, top, roof, draw = () => {}, lines = false) {
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], n = [b[1] - a[1], a[0] - b[0]], f = Math.abs(n[0]) > Math.abs(n[1]) ? (n[0] > 0 ? "E" : "W") : n[1] > 0 ? "N" : "S", w = k.wall(WALL, a, b, from, top - 0.2 + UP); if (draw(w, f) === false) return; if (lines) for (const z of [top - 1.15, top - 2.0]) w.course(LINE, 0, w.long, [[0, z + UP], [0.05, z + UP], [0.05, z + 0.12 + UP], [0, z + 0.12 + UP]]); w.done(); });
  const r = (v) => k.inset(ring, v); k.skin(TRIM, [[r(-0.06), top - 0.24 + UP], [r(-0.06), top + UP], [r(0.42), top + UP], [r(0.42), roof + UP]], { cap: false }); k.quad(ROOF, ...r(0.41).slice(0, 4).map((p) => [...p, roof + UP]));
}
const Z = (v) => v + UP, tall = (w, u, z0 = 6.9, z1 = 12.4) => w.window(u, Z(z0), Z(z1), 1.05, { deep: 0.45, glass: GLASS, frame: FRAME, bars: 2, rows: 6, bar: 0.05, jamb: TRIM });
// The hall. Seven tall windows on its south side.
block(box(-43, 67.6, 17.3, 91), LOW, 15.75, 14.8, (w, f) => { if (f === "S") for (const x of [-9, -5.2, -1.4, 2.4, 6.2, 10, 13.8]) tall(w, x + 43); if (f === "W") tall(w, w.long * 0.86, 3.4, 12.4); }, true);
// The front that swells out to the east, under a flat roof that rises to its middle.
{
  const n = 12, pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [X(17.2 + 2.6 + 1.5 * sin(PI * t)), Y(71 + 15.6 * t), 12.7 + 1.1 * sin(PI * t)]; });
  for (let i = 0; i < n; i++) { const [a, b] = [pts[i], pts[i + 1]], w = k.wall(WALL, a, b, LOW, Z(a[2] - 0.2), { top: (u) => Z(a[2] - 0.2 + ((b[2] - a[2]) * u) / w.long) }); if (i > 1 && i < n - 2) { w.window(w.long / 2, Z(1.55), Z(4), 1.05, { deep: 0.35, glass: DOOR, frame: BRONZE, bars: 2, rows: 1, bar: 0.05 }); w.window(w.long / 2, Z(5.2), Z(11.2), 0.8, { deep: 0.4, glass: GLASS, frame: FRAME, bars: 2, rows: 7, bar: 0.045, jamb: TRIM }); } w.done(); k.quad(TRIM, [a[0] + 0.08, a[1], Z(a[2] - 0.35)], [b[0] + 0.08, b[1], Z(b[2] - 0.35)], [b[0] + 0.08, b[1], Z(b[2])], [a[0] + 0.08, a[1], Z(a[2])]); k.quad(ROOF, [X(17), a[1], Z(a[2])], [a[0] + 0.08, a[1], Z(a[2])], [b[0] + 0.08, b[1], Z(b[2])], [X(17), b[1], Z(b[2])]); }
  for (const [p, s] of [[pts[0], 1], [pts[n], -1]]) { const q = [X(17), p[1]]; k.wall(WALL, ...(s > 0 ? [q, p] : [p, q]), LOW, Z(12.6)).done(); }
}
// The low wings, north and south, with the south door between two piers, and the higher rooms in the west.
const row = (w, from, to, step = 3.4) => { for (let u = from; u < to; u += step) w.window(u, Z(1.7), Z(4.1), 1.1, { deep: 0.3, glass: GLASS, frame: FRAME, bars: 2, rows: 2, bar: 0.045, jamb: TRIM }); };
block(box(-12, 62, 24, 67.8), LOW, 5.75, 5.4, (w, f) => { if (f === "N" || f === "W") return false; if (f === "S") { row(w, 2.4, 18); const u = 21; w.window(u, Z(0.75), Z(3.9), 2.6, { deep: 0.9, glass: DOOR, frame: BRONZE, bars: 4, rows: 1, bar: 0.06 }); for (const e of [-1.8, 1.8]) w.block(TRIM, u + e - 0.3, u + e + 0.3, LOW, Z(5.1), 0.6); w.block(TRIM, u - 2.3, u + 2.3, Z(4.3), Z(4.75), 1); row(w, 26, w.long - 1); } else row(w, 1.8, w.long - 1); });
block(box(-43, 90.8, 24, 96.4), LOW, 5.75, 5.4, (w, f) => (f === "S" ? false : undefined)); block(box(17.2, 67.6, 24, 70.9), LOW, 5.75, 5.4, (w, f) => (f === "E" || f === "N" ? undefined : false)); block(box(17.2, 86.7, 24, 91), LOW, 5.75, 5.4, (w, f) => (f === "E" || f === "S" ? undefined : false));
block(box(-32.4, 57.6, -12, 67.8), LOW, 7, 6.35, (w, f) => { if (f === "N") return false; if (f === "S") row(w, 3, w.long - 1, 4.6); }); block(box(-36.8, 57.6, -32.4, 67.8), LOW, 5.7, 5.4, (w, f) => { if (f === "W") w.window(w.long / 2, Z(0.6), Z(3.8), 4.4, { deep: 0.8, glass: DOOR, frame: BRONZE, bars: 5, rows: 1, bar: 0.06 }); });
block(box(-26.6, 90.8, -13.4, 99.3), LOW, 6.95, 6.35, (w, f) => (f === "S" ? false : undefined));
k.box("metal #b9bdbd", X(-3), Y(82.5), 2, 1.6, Z(14.7), Z(16.6)); void round;
k.save(out);

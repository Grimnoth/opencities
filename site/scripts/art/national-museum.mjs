// The main building of the National Museum in Kraków, aleja 3 Maja 1.
// The plan follows OpenStreetMap, and the height of the roofs GUGiK's open LoD2 model. The front is read by eye from photos on Wikimedia Commons.
// In meters, in a frame turned 19 degrees around the middle of the front: x to the right along it, y into the building, and heights from the square. The sides are simpler than the real ones, and the back is a guess.
//   node site/scripts/art/national-museum.mjs national-museum.glb
import { writeFileSync } from "node:fs";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { parts } from "./krakow-parts.mjs";

const [file = "national-museum.glb"] = process.argv.slice(2), SPOT = [566104.57, 244050.71], TURN = 18.86;
if (file === "--at") { const [lon, lat] = fromGrid(...SPOT); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }
const g = parts(), { s } = g, LOW = -1.2;
const STONES = ["stone #b9ab86", "stone #c0b28e", "stone #aea07b"], FRAME = "stone #bdb296", PANEL = "stone #b0a27e", DARK = "stone #8f8468", GLASS = "glass #39434b", WOOD = "paint #6e4030", STEP = "stone #9b9484", ROOF = "metal #7f8381", CAP = "copper #6f8f80";
const H = 23.4, W = 28.54, SIDE = 30.4, EAVE = 22.1, BACK = 91.6, P = 1.1;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ————— A wall of rough stone in courses.
function stones(f, y0, y1) {
  g.wall(DARK, f, f.a, f.b, LOW, y1, 0, []); const n = Math.round((y1 - y0) / 0.98), h = (y1 - y0) / n;
  for (let j = 0; j < n; j++) for (let u = f.a; u < f.b - 0.01; ) { let v = u + 1.1 + rnd() * 1.4; if (v > f.b - 0.9) v = f.b; g.block(STONES[Math.floor(rnd() * 3)], f, u + 0.02, v - 0.02, y0 + j * h + 0.02, y0 + (j + 1) * h - 0.02, 0, 0.05 + rnd() * 0.05); u = v; }
}
// Two blank blocks beside the entrance, with a thin edge on top.
const IN = 16.7;
for (const e of [-1, 1]) {
  const [a, b] = e < 0 ? [-W, -IN] : [IN, W]; stones(g.side([a, 0], [b, 0]), LOW, H); stones(e < 0 ? g.side([-W, 5], [-W, 0]) : g.side([W, 0], [W, 5]), LOW, H);
  g.deck(ROOF, [[a, 0, H], [b, 0, H], [b, 8, H], [a, 8, H]], {}); const f = g.side([a, 0], [b, 0]); g.block(CAP, f, f.a - 0.05, f.b + 0.05, H, H + 0.12, -0.4, 0.16); g.wall(DARK, g.side([e < 0 ? b : W, 8], [e < 0 ? -W : a, 8]), -5.92, 5.92, EAVE - 1, H, 0, []);
}

// ————— The entrance: eight square columns, blank panels over them and a glass wall behind.
{ const f = g.side([-IN, -0.95], [IN, -0.95]), T = H - 0.75, w = 0.55, at = Array.from({ length: 8 }, (_, i) => -IN + w + (i * (2 * IN - 2 * w)) / 7), deep = 4.2;
  for (const u of at) { g.block(FRAME, f, u - w, u + w, LOW, T - 0.9, -deep * 0.35, 0); g.block(STEP, f, u - w - 0.12, u + w + 0.12, LOW, P + 0.45, -deep * 0.35, 0.12); }
  g.block(FRAME, f, f.a, f.b, T - 1.15, T - 0.3, -1.4, 0.02); g.block(FRAME, f, f.a - 0.25, f.b + 0.25, T - 0.3, T, -1.4, 0.45); g.block(FRAME, f, f.a, f.b, T - 8.2, T - 7.4, -deep, -0.08);
  for (let i = 0; i < 7; i++) { const a = at[i] + w, b = at[i + 1] - w; g.block(FRAME, f, a, b, T - 7.4, T - 1.15, -1, -0.35); g.block(PANEL, f, a + 0.42, b - 0.42, T - 6.95, T - 1.6, -0.35, -0.2); const n = 5; for (let k = 0; k < n; k++) for (let j = 0; j < 4; j++) { const p = (b - a - 0.9) / 4, q = 1.32; if (k < 4) g.block(STONES[Math.floor(rnd() * 3)], f, a + 0.46 + k * p, a + 0.44 + (k + 1) * p, T - 6.92 + j * q, T - 6.95 + (j + 1) * q, -0.21, -0.17); } }
  // The glass wall: three rows of windows between slim posts, and doors below.
  const back = { ...f, at: (u, y, d = 0) => f.at(u, y, d - deep) }; g.wall(FRAME, back, f.a, f.b, LOW, T - 7.4, 0, []);
  for (let i = 0; i < 7; i++) { const a = at[i] + w + 0.1, b = at[i + 1] - w - 0.1, m = (b - a) / 3; for (const [y0, y1] of [[P, 4.7], [5.6, 9.2], [9.9, 14.1]]) for (let k = 0; k < 3; k++) { const p = a + k * m + 0.16, q = p + m - 0.32, low = y0 < 2 && k === 1; g.pane(low ? "wood #5b3324" : GLASS, back, p, q, y0, y1, 0.04); g.block(WOOD, back, (p + q) / 2 - 0.05, (p + q) / 2 + 0.05, y0, y1, 0.04, 0.12); for (const y of [y0 + 0.05, (y0 + y1) / 2, y1 - 0.05]) g.block(WOOD, back, p, q, y - 0.05, y + 0.05, 0.04, 0.12); } g.block(DARK, back, a, b, 4.75, 5.5, 0.02, 0.2); }
  for (const [p, q] of [[[-IN, 4], [-IN, -0.95]], [[IN, -0.95], [IN, 4]]]) { const e = g.side(p, q); g.wall(FRAME, e, e.a, e.b, LOW, T, 0, []); const r = g.side(q, p); g.wall(FRAME, r, r.a, r.b, LOW, T, 0, []); }
  s.quad(STEP, f.at(-IN, P, 0), f.at(IN, P, 0), f.at(IN, P, -deep), f.at(-IN, P, -deep)); g.deck(ROOF, [[-IN, -0.95, T], [IN, -0.95, T], [IN, 8, T], [-IN, 8, T]], {});
  for (let i = 0; i < 7; i++) g.block(STEP, f, -IN - 1.2 - i * 0.02, IN + 1.2 + i * 0.02, LOW, P - i * 0.16, 0, 0.9 + i * 0.42); for (const e of [-1, 1]) g.block(STEP, f, e * (IN + 1.75) - 0.5, e * (IN + 1.75) + 0.5, LOW, P + 0.55, 0, 3.7);
  // The crown behind the edge: a folded row of thin stone fins.
  const c = g.side([-20.5, 1.6], [20.5, 1.6]), N = 31, step = 41 / N; g.block(FRAME, c, c.a, c.b, H - 0.8, H + 0.35, -0.5, 0.15); g.block(FRAME, c, c.a, c.b, H, H + 2.1, -0.5, 0); for (let i = 0; i < N; i++) { const u = c.a + i * step; s.quad(FRAME, c.at(u, H + 0.35, 0.05), c.at(u + step * 0.78, H + 0.35, 0.62), c.at(u + step * 0.78, H + 2.35, 0.62), c.at(u, H + 2.35, 0.05)); s.quad(DARK, c.at(u + step * 0.78, H + 0.35, 0.62), c.at(u + step, H + 0.35, 0.05), c.at(u + step, H + 2.35, 0.05), c.at(u + step * 0.78, H + 2.35, 0.62)); s.quad(FRAME, c.at(u, H + 2.35, 0.05), c.at(u + step * 0.78, H + 2.35, 0.62), c.at(u + step, H + 2.35, 0.05), c.at(u + step, H + 2.35, -0.5)); s.quad(FRAME, c.at(u, H + 2.35, 0.05), c.at(u + step, H + 2.35, -0.5), c.at(u, H + 2.35, -0.5), c.at(u, H + 2.35, -0.5)); }
  const end = g.side([IN, 8], [-IN, 8]); g.wall(FRAME, end, end.a, end.b, EAVE - 0.5, T, 0, []);
  const back2 = g.side([20.5, 2.1], [-20.5, 2.1]); g.wall(FRAME, back2, back2.a, back2.b, H - 1, H + 2.35, 0, []);
}

// ————— The long sides: a pier every four meters, with slim windows between, and an edge over them.
function flank(f, n, from = 0) {
  g.wall(PANEL, f, f.a, f.b, LOW, EAVE, 0, []); const step = (f.b - f.a - 1.3) / n;
  for (let i = 0; i <= n; i++) { const u = f.a + 0.65 + i * step; g.block(STONES[i % 3], f, u - 0.6, u + 0.6, LOW, EAVE - 0.35, 0, 0.45); g.block(FRAME, f, u - 0.32, u + 0.32, LOW, EAVE - 0.35, 0.45, 1); if (i === n) continue; const m = u + step / 2; for (const [y0, y1] of [[1.2, 3.4], [6.2, 9.4], [11.6, 14.8]]) { g.pane(GLASS, f, m - 0.62, m + 0.62, y0, y1, 0.03); g.block(WOOD, f, m - 0.04, m + 0.04, y0, y1, 0.03, 0.08); g.block(WOOD, f, m - 0.62, m + 0.62, y1 - 1.05, y1 - 0.97, 0.03, 0.08); g.block(FRAME, f, m - 0.75, m + 0.75, y0 - 0.15, y0, 0, 0.12); for (const e of [-1, 1]) g.block(FRAME, f, m + e * 0.7 - 0.08, m + e * 0.7 + 0.08, y0, y1, 0, 0.1); } }
  g.block(FRAME, f, f.a, f.b, EAVE - 0.35, EAVE, 0, 1.15); g.block(CAP, f, f.a, f.b, EAVE, EAVE + 0.12, -0.5, 1.3);
}
flank(g.side([SIDE, 4.6], [SIDE, BACK]), 20); flank(g.side([-SIDE, BACK], [-SIDE, 4.6]), 20); flank(g.side([27.8, 93.1], [-27.8, 93.1]), 13);
for (const e of [-1, 1]) { const f = e < 0 ? g.side([-SIDE - 0.9, 4.6], [-W, 4.6]) : g.side([W, 4.6], [SIDE + 0.9, 4.6]); g.wall(FRAME, f, f.a, f.b, LOW, EAVE, 0, []); const b = e < 0 ? g.side([-27.8, BACK], [-SIDE - 0.9, BACK]) : g.side([SIDE + 0.9, BACK], [27.8, BACK]); g.wall(FRAME, b, b.a, b.b, LOW, EAVE, 0, []); const c = e < 0 ? g.side([-27.8, 93.1], [-27.8, BACK]) : g.side([27.8, BACK], [27.8, 93.1]); g.wall(FRAME, c, c.a, c.b, LOW, EAVE, 0, []); }

// ————— The roof: flat, with long skylights, two huts and two deep yards.
const YARDS = [[-20.9, 28, -9.5, 57.2], [10.3, 28.5, 21.6, 57]], X = [-SIDE, -20.9, -9.5, 10.3, 21.6, SIDE], Y = [4.6, 28, 57.2, BACK];
for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) if (!(j === 1 && (i === 1 || i === 3))) { const z = j === 1 && i === 2 ? 15.2 : EAVE - 0.2; g.deck(ROOF, [[X[i], Y[j], z], [X[i + 1], Y[j], z], [X[i + 1], Y[j + 1], z], [X[i], Y[j + 1], z]], {}); }
g.deck(ROOF, [[-27.8, BACK, EAVE - 0.2], [27.8, BACK, EAVE - 0.2], [27.8, 93.1, EAVE - 0.2], [-27.8, 93.1, EAVE - 0.2]], {});
for (const [x0, , x1] of YARDS) { const y0 = 28, y1 = 57.2; g.deck("metal #6e7270", [[x0, y0, 10.2], [x1, y0, 10.2], [x1, y1, 10.2], [x0, y1, 10.2]], {}); for (const [p, q] of [[[x1, y0], [x0, y0]], [[x0, y0], [x0, y1]], [[x0, y1], [x1, y1]], [[x1, y1], [x1, y0]]]) { const f = g.side(p, q), inner = Math.abs(p[0]) < 11 && p[0] === q[0]; g.wall("plaster #c9bf9f", f, f.a, f.b, 10, inner ? 15.2 : EAVE - 0.2, 0, []); const n = Math.round((f.b - f.a) / 3.6); if (!inner) for (let k = 0; k < n; k++) { const u = f.a + ((k + 0.5) * (f.b - f.a)) / n; for (const y of [11.6, 16.6]) g.pane(GLASS, f, u - 0.9, u + 0.9, y, y + 2.6, 0.03); } } }
for (const [p, q] of [[[-9.5, 28], [10.3, 28]], [[10.3, 57.2], [-9.5, 57.2]]]) { const f = g.side(q, p); g.wall("plaster #c9bf9f", f, f.a, f.b, 15, EAVE - 0.2, 0, []); }
/** A skylight: a low glass ridge. */
const light = (x0, y0, x1, y1, z = EAVE - 0.2, h = 2.4) => { const mid = (x0 + x1) / 2, p = (x, y, q) => g.xyz([x, y], q); if (x1 - x0 < y1 - y0) { s.quad("glass #7e939c", p(x0, y0, z), p(mid, y0, z + h), p(mid, y1, z + h), p(x0, y1, z)); s.quad("glass #7e939c", p(mid, y0, z + h), p(x1, y0, z), p(x1, y1, z), p(mid, y1, z + h)); for (const y of [y0, y1]) { s.tri(FRAME, p(x0, y, z), p(x1, y, z), p(mid, y, z + h)); s.tri(FRAME, p(x1, y, z), p(x0, y, z), p(mid, y, z + h)); } for (let y = y0; y <= y1 + 0.1; y += (y1 - y0) / Math.round((y1 - y0) / 2.6)) { s.bar("metal #5d6463", p(x0, y, z), p(mid, y, z + h + 0.03), 0.1, 0.1); s.bar("metal #5d6463", p(mid, y, z + h + 0.03), p(x1, y, z), 0.1, 0.1); } } else { const m = (y0 + y1) / 2; s.quad("glass #7e939c", p(x0, y0, z), p(x1, y0, z), p(x1, m, z + h), p(x0, m, z + h)); s.quad("glass #7e939c", p(x0, m, z + h), p(x1, m, z + h), p(x1, y1, z), p(x0, y1, z)); for (const x of [x0, x1]) { s.tri(FRAME, p(x, y0, z), p(x, y1, z), p(x, m, z + h)); s.tri(FRAME, p(x, y1, z), p(x, y0, z), p(x, m, z + h)); } } };
light(-28.6, 32.4, -22.7, 64); light(23.2, 32.4, 29.4, 64); light(-28.4, 68, -17.6, 85.8); light(18.6, 68, 29.6, 85.8); light(-28.2, 8, -18.1, 26); light(19, 8.5, 29.4, 26); light(-16.2, 79, 16.9, 86.4); light(-7.4, 35, 8, 57, 15.1, 1);
s.box(FRAME, 0.3, -18.4, 15.4, 11, EAVE - 0.5, EAVE + 2.6); s.box(ROOF, 0.3, -18.4, 15.8, 11.4, EAVE + 2.6, EAVE + 2.8); s.box(FRAME, 0.4, -33, 19, 3.6, EAVE - 0.5, EAVE + 3.6); s.box(FRAME, 0.7, -64, 21.6, 5.6, EAVE - 0.5, EAVE + 1.6); for (const x of [-13.8, 14.8]) s.box(FRAME, x, -20.4, 5.9, 7.4, EAVE - 0.5, EAVE + 1.7);

g.place(0, 0, TURN);
writeFileSync(file, g.save());
let n = 0, bad = 0; for (const q of s.sets.values()) { n += q.length / 9; for (const v of q) if (!Number.isFinite(v)) bad++; }
console.log(`${file}: ${n} triangles, ${bad} bad numbers`);

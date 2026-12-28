// St. Adalbert's Church (kościół św. Wojciecha) on Kraków's Main Square: a small domed nave, an old stone choir with a gable, a round chapel and a square one.
// The plan, eaves, ridges and dome follow GUGiK's open LoD2 model. Windows, the portal, stones and turrets were measured in straight-on photos, scaled by the walls of that model. Statues and colors are drawn by eye.
// In meters: x east and y north of a corner of Poland's grid, and heights from the ground around the church.
//   node site/scripts/art/st-adalbert.mjs st-adalbert.glb
import { writeFileSync } from "node:fs";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { ngon, sides, square } from "./gothic.mjs";
import { parts } from "./krakow-parts.mjs";

const { PI, cos, sin, max, abs, hypot } = Math, E0 = 567100, N0 = 244100, SPOT = [0, 57];
if (process.argv[2] === "--at") { const [lon, lat] = fromGrid(E0 + SPOT[0], N0 + SPOT[1]); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }
const g = parts(), { s, xyz } = g, LOW = -1.2;
const WALL = "paint #d8d0bf", WHITE = "stone #e4dfd2", RUBBLE = "brick #a39a8a", PALE = "brick #bcb3a2", SAND = "stone #a08a63", COPPER = "copper #83ae91", SEAM = "copper #5f8b74", GREEN = "copper #96a583", LEAD = "lead #55585a", DARK = "lead #34373a", BLACK = "paint #1f2224", GLASS = "glass #39444c", MARBLE = "stone #55585d", PINK = "stone #b98f80", GRAY = "stone #a8a294", WOOD = "paint #4a2f20", IRON = "metal #2b2e30";
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

// The nave: three plain walls with a round window each, old limestone showing below, and white corner stones.
const NAVE = rect(-7.1, 1.7, 54.9, 63.4), C = [-2.7, 59.15], TOP = 9.95;
for (const [i, f] of sides(NAVE).entries()) {
  const l = f.long / 2, west = i === 3, eye = i === 1 ? [] : [g.porthole(WALL, f, 0, 6.85, 0.98, 0.62, 0.55, GLASS, { splay: WHITE })];
  if (west) eye.push({ u0: -0.58, u1: 0.58, y0: 0.1, y1: 2.6, deep: 0.45, side: MARBLE, fill: (h, d) => { g.pane(WOOD, f, h.u0, h.u1, h.y0, h.y1, d); for (const u of [-0.29, 0.29]) { g.pane(BLACK, f, u - 0.2, u + 0.2, 1.25, 2.35, d + 0.02); g.pane("paint #5d3b26", f, u - 0.2, u + 0.2, 0.3, 1.05, d + 0.02); } g.pane("gold #b08d45", f, 0.03, 0.07, 1.05, 1.2, d + 0.04); } });
  g.wall(WALL, f, -l, l, LOW, TOP, 0, eye);
  // The limestone of the older walls, left bare up to the height of the upper floor.
  const rows = west ? [[-l, -1.7], [1.7, l]] : i === 2 ? [[-l, 1.2]] : i === 0 ? [[-l, l]] : [];
  for (const [a, b] of rows) { const y = i === 2 ? 4.7 : 4.45; g.pane(PALE, f, a, b, LOW, y, 0.025); g.pane(SAND, f, a, a + 0.5, 0.6, 1.1, 0.035); g.pane(SAND, f, b - 0.55, b, 1.6, 2, 0.035); g.pane(SAND, f, a, a + 0.45, 2.7, 3, 0.035); }
  if (i !== 1) {
    g.stones(WHITE, f, 0, 6.85, 1.0, [0.36, 0.27], 0.09, 22);
    // Lead bars in front of the glass.
    for (const v of [-0.22, 0.22]) g.pane(IRON, f, v - 0.02, v + 0.02, 6.3, 7.4, -0.5); g.pane(IRON, f, -0.6, 0.6, 7.02, 7.06, -0.5); for (let k = -3; k <= 3; k++) for (const e of [-1, 1]) { const a = k * 0.17, b = max(0, 0.6 ** 2 - a * a * 0.5) ** 0.5 * 0.72; s.quad(IRON, f.at(a - b * e - 0.008, 6.85 - b, -0.51), f.at(a - b * e + 0.008, 6.85 - b, -0.51), f.at(a + b * e + 0.008, 6.85 + b, -0.51), f.at(a + b * e - 0.008, 6.85 + b, -0.51)); }
  }
  for (const e of [-1, 1]) if (!(i === 1) || TOP > 9) g.quoins(WHITE, f, e, 4.55, 8.85, 0.07, [0.62, 0.42], 0.42);
}
g.ledge(WHITE, NAVE, [[0, 8.88], [0.1, 8.95], [0.13, 9.05], [0.02, 9.1]]); g.ledge(WHITE, NAVE, [[0, 9.4], [0.12, 9.5], [0.18, 9.68], [0.42, 9.86], [0.5, 9.98]]); g.ledge(DARK, NAVE, [[0.5, 9.95], [0.68, 10.02], [0.68, 10.14]]);
{ // The skirt of the roof runs from the square eaves up to the round foot of the dome.
  const n = 32, h = [NAVE[1][0] - C[0] + 0.68, NAVE[2][1] - C[1] + 0.68], out = Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI, k = 1 / max(abs(cos(a)) / h[0], abs(sin(a)) / h[1]); return xyz([C[0] + k * cos(a), C[1] + k * sin(a)], 10.14); });
  const ring = (r, y) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return xyz([C[0] + r * cos(a), C[1] + r * sin(a)], y); }); s.skin(GREEN, [out, ring(3.72, 11.05)], { cap: false });
  for (let i = 0; i < n; i++) s.bar("copper #7d8c6c", out[i], ring(3.72, 11.07)[i], 0.05);
  // The dome, in long sheets of copper with a seam between them.
  const steps = Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * 0.475 * PI; return [3.72 * cos(t), 11.02 + 3.35 * sin(t)]; }); g.lathe(DARK, C, n, [[3.72, 10.98], [3.84, 11.02], [3.84, 11.1], [3.7, 11.14]], 0, false); g.lathe(COPPER, C, n, steps, 0, false);
  for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * 2 * PI; for (let j = 0; j + 1 < steps.length; j++) { const q = ([r, y]) => xyz([C[0] + (r + 0.01) * cos(a), C[1] + (r + 0.01) * sin(a)], y); s.bar(SEAM, q(steps[j]), q(steps[j + 1]), 0.05); } }
  // Dragon heads spit the rain off the corners.
  for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const a = xyz([C[0] + i * h[0] * 0.98, C[1] + j * h[1] * 0.98], 10.1), b = xyz([C[0] + i * (h[0] + 0.6), C[1] + j * (h[1] + 0.6)], 10.28); g.limb(COPPER, a, b, 0.09, 0.07); g.limb(COPPER, b, [b[0] + i * 0.2, b[1] + 0.12, b[2] - j * 0.2], 0.11, 0.05); }
}
{ // The lantern: eight columns with a tall window between each two.
  const o = ngon(C, 1.12, 8), B = 14.3; g.lathe(DARK, C, 8, [[1.45, 14.1], [1.5, B], [1.3, B + 0.1]], 0, false);
  for (const f of sides(o)) { const l = f.long / 2; g.wall(WHITE, f, -l, l, B, 17, 0, [g.hole(f, { u: 0, w: 0.52, y0: B + 0.3, y1: 16.6, rise: 0.26 }, 0.12, (h, d) => g.glazing(f, h, d, { lights: 2, cross: 0.38, thick: 0.04, bar: "metal #6b7072", ring: false }))]); }
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * PI) / 4, q = [C[0] + 1.3 * cos(a), C[1] + 1.3 * sin(a)]; g.turned(WHITE, ...q, [[0.17, B], [0.17, B + 0.12], [0.12, B + 0.2], [0.115, 16.45], [0.17, 16.55], [0.17, 16.7]], 10); }
  g.lathe(WHITE, C, 8, [[1.4, 16.68], [1.46, 16.85], [1.42, 17]], 0, false); g.lathe(DARK, C, 8, [[1.42, 16.95], [1.72, 17.12], [1.74, 17.22]], 0, false); g.lathe(COPPER, C, 8, [[1.74, 17.2], [1.5, 17.42], [1.28, 17.85], [0.9, 18.2], [0.4, 18.42], [0.22, 18.5]]); g.crossOn(C, 18.4, 18.95, 20.3, { r: 0.21, along: 90, arm: 0.33 });
}

// The portal of black marble, with St. Adalbert and two angels above it.
{ const f = sides(NAVE)[3], sill = 0.1;
  g.block(GRAY, f, -1.9, 1.9, LOW, sill, 0, 0.8); for (const e of [-1, 1]) { const b = (m, a, c, y0, y1, d) => g.block(m, f, ...(e > 0 ? [a, c] : [-c, -a]), y0, y1, 0, d); b(MARBLE, 0.56, 0.86, sill, 2.85, 0.16); b(MARBLE, 0.86, 1.22, sill, 0.75, 0.34); b(MARBLE, 0.88, 1.2, 0.75, 2.3, 0.22); b(PINK, 0.95, 1.13, 0.85, 2.2, 0.26); b(PINK, 0.85, 1.24, 2.3, 2.6, 0.34); b(MARBLE, 0.86, 1.22, 2.6, 2.98, 0.3); }
  g.block(MARBLE, f, -0.88, 0.88, 2.6, 2.75, 0, 0.18); g.block(GRAY, f, -0.86, 0.86, 2.75, 2.98, 0, 0.14); g.mould(MARBLE, f, -1.36, 1.36, [[0.14, 2.96], [0.34, 3.05], [0.42, 3.2], [0.42, 3.26], [0, 3.28]]);
  for (const e of [-1, 1]) { g.ribbon(MARBLE, f, [[1.34, 3.3], [1.1, 3.38], [0.88, 3.55], [0.72, 3.76], [0.55, 3.85], [0.4, 3.78]].map(([u, y]) => [u * e, y]), [0.12, 0.17], 0, 0.36); g.scroll(MARBLE, f, [0.42 * e, 3.68], 0.2, 0, 0.38, { from: 0.25, turn: e }); }
  const out = (u, d) => { const q = f.at(u, 0, d); return [q[0], -q[2]]; }; for (const [u, y, r] of [[-0.24, 3.92, 0.2], [0.06, 3.86, 0.24], [0.3, 3.96, 0.17], [0.02, 4.06, 0.2]]) g.turned(GRAY, ...out(u, 0.12), [[0.02, y - r], [r * 0.8, y - r * 0.6], [r, y], [r * 0.8, y + r * 0.6], [0.02, y + r]], 9);
  g.figure(GRAY, out(0.02, 0.18), 4.12, 1.22, 180, { hold: "cross", hat: "mitre", seed: 1, arm: -1, wide: 0.95 }); for (const e of [-1, 1]) g.figure(GRAY, out(0.98 * e, 0.16), 3.72, 0.92, 180, { hold: e < 0 ? "crozier" : "staff", arm: e, seed: e + 3, wings: true, wide: 0.85 });
  g.block(IRON, f, -1.68, -1.3, 1.45, 2.05, 0, 0.07); g.pane("paint #8a4a2e", f, -1.63, -1.35, 1.5, 1.95, 0.08); }

// The choir: the oldest stones of the church, under a gable with an oriel of black wood for the bell.
{ const x = 6.5, M = 59.45, plan = rect(1.7, x, 56.5, 62.4), f = sides(plan)[1], l = f.long / 2, cut = (h) => g.hole(f, h, 0.35, () => {});
  g.wall(WALL, f, -l, l, LOW, 8.05, 0, [{ ...cut({ u: 0, w: 1.2, y0: 5.1, y1: 6.65, rise: 0.2 }), fill: (h, d) => { g.pane(BLACK, f, h.u0, h.u1, h.y0, h.y1, d); for (const u of [-0.3, 0, 0.3]) g.pane(IRON, f, u - 0.02, u + 0.02, h.y0, h.y1, d + 0.03); for (const y of [5.5, 5.95, 6.4]) g.pane(IRON, f, h.u0, h.u1, y - 0.02, y + 0.02, d + 0.03); } }, { ...cut({ u: 0.02, w: 0.86, y0: 2.85, y1: 4.5, rise: 0.43 }), side: RUBBLE, fill: (h, d) => { g.face(RUBBLE, f, g.arched(0.02, 0.86, 2.85, 4.5, 0.43), d); g.face(BLACK, f, g.arched(0.02, 0.22, 2.95, 4.05, 0.11), d + 0.02); } }]);
  g.slab(WALL, f, [[-l, 8.05], [l, 8.05], [0, 9.6]], -0.4, 0); g.face(BLACK, f, Array.from({ length: 16 }, (_, i) => [0.24 * cos((i * PI) / 8), 8.3 + 0.24 * sin((i * PI) / 8)]), 0.012); g.hoop(WHITE, f, [0, 8.3], [[0.3, 0], [0.28, 0.03], [0.24, 0.01]], 20);
  // Bare stone up to a slanted edge beside the window's white frame.
  const bare = (m, pts) => { const q = pts.map(([u, y]) => f.at(u, y, 0.02)); for (let i = 1; i + 1 < q.length; i++) s.tri(m, q[0], q[i], q[i + 1]); };
  for (const [a, b] of [[-2.95, -0.41], [0.45, 2.95]]) bare(RUBBLE, [[a, LOW], [b, LOW], [b, 4.98], [a, 4.98]]); bare(RUBBLE, [[-0.41, LOW], [0.45, LOW], [0.45, 2.85], [-0.41, 2.85]]); bare(RUBBLE, [[-0.41, 4.52], [0.45, 4.52], [0.45, 4.98], [-0.41, 4.98]]);
  bare(RUBBLE, [[-2.95, 4.98], [-1.03, 4.98], [-1.03, 6.7], [-2.05, 5.72], [-2.95, 5.72]]); bare(RUBBLE, [[1.03, 4.98], [2.95, 4.98], [2.95, 5.72], [2.05, 5.72], [1.03, 6.7]]);
  for (const e of [-1, 1]) { for (let i = 0; i < 12; i++) { const w = i % 2 ? 0.55 : 0.75, a = e * l, b = a - e * w; g.block(i % 5 === 2 ? SAND : PALE, f, Math.min(a, b), max(a, b), i * 0.47, i * 0.47 + 0.45, 0, 0.05); } g.block(SAND, f, e > 0 ? 2.1 : -2.85, e > 0 ? 2.85 : -2.1, 6.75, 7.25, 0, 0.06); g.scroll(GRAY, f, [e * 2.72, 6.95], 0.3, 0, 0.3, { from: 0.25, turn: e }); g.block(GRAY, f, e > 0 ? 2.35 : -3.05, e > 0 ? 3.05 : -2.35, 7.25, 7.36, 0, 0.36); }
  // The gable's molding, with a short level piece at each end.
  for (const e of [-1, 1]) { const a = [0, 9.72], b = [e * 2.45, 8.42], c = [e * 3.2, 8.42]; for (const [p, q] of [[a, b], [b, c]]) { g.ribbon(WHITE, f, [p, q].map(([u, y]) => [u, y - 0.18]), 0.3, 0, 0.22); g.ribbon(DARK, f, [p, q], 0.09, -0.3, 0.32); } }
  const roof = (e) => { const y = M + e * 3.15, q = [xyz([x + 0.3, M], 9.75), xyz([x + 0.3, y], 7.95), xyz([1.6, y], 7.95), xyz([1.6, M], 9.75)]; s.quad(LEAD, ...(e < 0 ? q.map((_, i) => q[(4 - i) % 4]) : q)); for (let v = 2.1; v < x; v += 0.62) s.bar(DARK, xyz([v, M], 9.79), xyz([v, y], 7.99), 0.045); s.quad(WALL, ...(e < 0 ? [xyz([1.7, 56.5], 5), xyz([x, 56.5], 5), xyz([x, 56.5], 8.1), xyz([1.7, 56.5], 8.1)] : [xyz([x, 62.4], 3), xyz([1.7, 62.4], 3), xyz([1.7, 62.4], 8.1), xyz([x, 62.4], 8.1)])); }; roof(1); roof(-1);
  // The bell turret.
  const t = [4.15, M], y = 9.3; g.lathe(DARK, t, 6, [[0.88, y - 0.8], [0.86, y + 0.75], [1.06, y + 0.85], [1.06, y + 1], [0.9, y + 1.05]]); for (const q of ngon(t, 0.78, 6)) g.turned(DARK, ...q, [[0.11, y + 1], [0.075, y + 1.15], [0.075, y + 2.15], [0.12, y + 2.25]], 7);
  for (const h of sides(ngon(t, 0.8, 6))) { const w = h.long / 2; g.wall(DARK, h, -w, w, y + 2.1, y + 2.75, 0.03, [{ u0: -w + 0.1, u1: w - 0.1, y0: y + 2.1, y1: y + 2.1 + w - 0.1, deep: 0.1, arch: true, open: true }]); } g.lathe(DARK, t, 6, [[0.84, y + 2.7], [1.16, y + 2.95], [1.18, y + 3.05]], 0, false); g.lathe(DARK, t, 6, [[1.18, y + 2.95], [0.2, y + 2.8]], 0); g.lathe(COPPER, t, 6, [[1.18, y + 3.03], [0.92, y + 3.25], [0.66, y + 3.6], [0.3, y + 3.75], [0.16, y + 3.8]]); g.turned("metal #6f5c36", ...t, [[0.03, y + 2.35], [0.12, y + 2.3], [0.2, y + 1.9], [0.27, y + 1.75]], 10); g.crossOn(t, y + 3.7, y + 4.15, y + 5.1, { r: 0.15, along: 90, arm: 0.33 }); }

// The round chapel on the north side, under a dome of old lead.
{ const c = [3.85, 62.85], n = 28, r = 2.72, plan = ngon(c, r, n), H = 4.75; g.lathe(WALL, c, n, [[r, LOW], [r, H]], 0, false); g.lathe(PALE, c, n, [[r + 0.09, LOW], [r + 0.09, 0.32], [r, 0.4]], 0, false); g.lathe(WHITE, c, n, [[r, H - 0.3], [r + 0.12, H - 0.2], [r + 0.2, H]], 0, false); g.lathe(DARK, c, n, [[r + 0.2, H - 0.02], [r + 0.34, H + 0.06], [r + 0.34, H + 0.14]], 0, false);
  const steps = Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * 0.49 * PI; return [(r + 0.34) * cos(t) ** 0.92, H + 0.12 + 2.55 * sin(t)]; }); g.lathe(LEAD, c, n, steps); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + PI / n; for (let j = 0; j < 8; j++) { const q = ([k, y]) => xyz([c[0] + (k * 1.006 * cos(a)) / cos(PI / n), c[1] + (k * 1.006 * sin(a)) / cos(PI / n)], y); s.bar(DARK, q(steps[j]), q(steps[j + 1]), 0.045); } }
  const f = sides(plan)[Math.round(n * 0.14)], disc = (q) => Array.from({ length: 16 }, (_, i) => [q * cos((i * PI) / 8), 3.35 + q * sin((i * PI) / 8)]); g.hoop(WHITE, f, [0, 3.35], [[0.52, -0.05], [0.48, 0.1], [0.36, 0.08]], 20); g.face(GLASS, f, disc(0.37), 0.04); g.block(IRON, f, -0.02, 0.02, 2.99, 3.71, 0.04, 0.07); g.block(IRON, f, -0.36, 0.36, 3.33, 3.37, 0.04, 0.07); }

// The square chapel on the south side. A frieze of ovals runs under its eaves, some of them open.
{ const plan = rect(-1.75, 6.6, 49, 56.5), H = 6.35, R = 7.35, mid = 2.42;
  for (const [i, f] of sides(plan).entries()) {
    if (i === 2) continue; const l = f.long / 2, holes = [], bays = i === 0 ? 5 : 4, w = f.long / bays;
    // From the south, three ovals in a row light the chapel.
    if (i === 0) for (const u of [-2.1, 0, 2.1]) holes.push(g.porthole(WALL, f, u, 2.45, 0.42, 0.34, 0.3, BLACK, { tall: 1.45, splay: WHITE }));
    if (i === 3) holes.push({ u0: -3.05, u1: -1.85, y0: 0.1, y1: 2.5, deep: 0.35, side: SAND, fill: (h, d) => g.pane(WOOD, f, h.u0, h.u1, h.y0, h.y1, d) });
    g.wall(WALL, f, -l, l, LOW, H, 0, holes); if (i === 3) { g.block(SAND, f, -3.3, -3.05, 0.1, 2.75, 0, 0.08); g.block(SAND, f, -1.85, -1.6, 0.1, 2.75, 0, 0.08); g.block(SAND, f, -3.3, -1.6, 2.5, 2.75, 0, 0.1); }
    g.block(PALE, f, -l, l, LOW, 0.3, 0, 0.08); g.block(WHITE, f, -l, l, 5.05, 5.17, 0, 0.1);
    for (let k = 0; k <= bays; k++) { const u = -l + k * w, a = max(-l, u - 0.24), b = Math.min(l, u + 0.24); g.block(WALL, f, a, b, 0.3, H - 0.25, 0, 0.09); if (k < bays) for (const [j, v] of [0.27, 0.5, 0.73].entries()) { const c = u + w * v, m = (j === 1) === (i !== 1) ? BLACK : "paint #bfb6a4", pts = Array.from({ length: 14 }, (_, q) => [c + 0.19 * cos((q * PI) / 7), 5.65 + 0.27 * sin((q * PI) / 7)]); g.face(m, f, pts, 0.02); g.hoop(WHITE, f, [c, 5.65], [[0.3, 0], [0.28, 0.05], [0.2, 0.03]], 14); } }
    g.mould(WHITE, f, -l - 0.1, l + 0.1, [[0, H - 0.25], [0.14, H - 0.14], [0.3, H]]); g.mould(DARK, f, -l - 0.3, l + 0.3, [[0.3, H - 0.02], [0.36, H + 0.02], [0.36, H + 0.1]]);
  }
  const f = sides(plan)[0]; g.slab(WALL, f, [[-4.17, H], [4.17, H], [0, R - 0.02]], -0.3, 0); for (const e of [-1, 1]) g.ribbon(WHITE, f, [[e * 4.4, H + 0.02], [0, R + 0.04]], 0.2, 0, 0.26);
  for (const e of [-1, 1]) { const x = mid + e * 4.5, q = [xyz([mid, 48.7], R + 0.06), xyz([mid, 56.5], R + 0.06), xyz([x, 56.5], H + 0.08), xyz([x, 48.7], H + 0.08)]; s.quad(LEAD, ...(e < 0 ? q : q.reverse())); for (let y = 49.2; y < 56.4; y += 0.62) s.bar(DARK, xyz([mid, y], R + 0.09), xyz([x, y], H + 0.11), 0.045); }
  // Vases along both eaves, and St. Adalbert with two more figures over the front.
  for (const x of [-1.6, 6.45]) for (const y of [51.2, 53.4, 55.6]) { g.square(PALE, x, y, [[0.24, H], [0.24, H + 0.42]]); g.vase(GRAY, [x, y], H + 0.42, 0.95); }
  for (const [x, z, h, hat, hold] of [[mid, R, 1.75, "mitre", "crozier"], [-1.45, H, 1.25, , "book"], [6.3, H, 1.25, , "staff"]]) { g.square(PALE, x, 49.3, [[0.34, z - 0.1], [0.34, z + 0.4], [0.4, z + 0.45], [0.4, z + 0.52]]); g.figure(GRAY, [x, 49.3], z + 0.52, h, 270, { hat, hold, seed: h * 4 }); }
  // A stone wall guards the stairs down to the old floors under the church.
  const low = rect(-5.4, -1.75, 50.6, 54.9); for (const [i, q] of sides(low).entries()) if (i === 0 || i === 3) { const l = q.long / 2; g.block(PALE, q, -l, l, LOW, 0.95, -0.4, 0); g.block(GRAY, q, -l - 0.06, l + 0.06, 0.95, 1.08, -0.46, 0.06); } }

g.place(-SPOT[0], -SPOT[1], 0);
const file = process.argv[2] ?? "st-adalbert.glb"; writeFileSync(file, g.save());
let n = 0, bad = 0; for (const q of s.sets.values()) { n += q.length / 9; for (const v of q) if (!Number.isFinite(v)) bad++; }
console.log(`${file}: ${n} triangles, ${bad} bad numbers`);

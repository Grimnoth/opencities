// St. Andrew's Church on Grodzka Street in Kraków: a Romanesque church of small white stones, with two eight-sided towers under green helmets.
// The plan, roofs and towers follow GUGiK's open LoD2 model. Windows and helmets were measured in straight-on photos, scaled by the towers of that model. Patches of brick and brown stone, and colors, are drawn by eye.
// In meters: x east and y north of a corner of Poland's grid, and heights from the ground on the street.
//   node site/scripts/art/st-andrew.mjs st-andrew.glb
import { writeFileSync } from "node:fs";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { ngon, sides } from "./gothic.mjs";
import { parts } from "./krakow-parts.mjs";

const { PI, cos, sin, max, min, round, hypot } = Math, E0 = 567100, N0 = 244100, SPOT = [54, -419];
if (process.argv[2] === "--at") { const [lon, lat] = fromGrid(E0 + SPOT[0], N0 + SPOT[1]); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }
const g = parts(), { s, xyz } = g, LOW = -1.6;
const WALL = "brick #c8bfac", WARM = "brick #b8ab92", BROWN = "stone #94805f", SAND = "stone #b3a07c", BRICK = "brick #a25a43", DARK = "stone #6f6252", TILE = "tile #6b3f33", COPPER = "copper #6fa58c", DEEP = "copper #3f5f54", SEAM = "copper #55806d", RIM = "lead #2f3331", BLACK = "paint #1d1f20", GLASS = "glass #353e45", GOLD = "gold #c9a04a", IRON = "metal #2f3335";
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
let roll = 7; const chance = () => (roll = (roll * 16807) % 2147483647) / 2147483647;
/** Brown stones scattered over a wall, and longer ones up its edges, as repairs left them. `clear` lists [u0, u1, y0, y1] to keep free. */
const mend = (f, u0, u1, y0, y1, many, clear = []) => { const free = (a, b, c, d) => clear.every(([p, q, r, t]) => b < p || a > q || d < r || c > t);
  for (let i = 0; i < many; i++) { const w = 0.25 + chance() * 0.45, h = 0.16 + chance() * 0.2, u = u0 + chance() * (u1 - u0 - w), y = y0 + chance() * (y1 - y0 - h); if (free(u, u + w, y, y + h)) g.pane(chance() < 0.5 ? BROWN : SAND, f, u, u + w, y, y + h, 0.012); }
  for (const e of [-1, 1]) for (let y = y0; y < y1 - 0.3; y += 0.36) if (chance() < 0.62) { const w = 0.25 + chance() * 0.5, a = e < 0 ? u0 : u1 - w; if (free(a, a + w, y, y + 0.3)) g.pane(chance() < 0.6 ? BROWN : SAND, f, a, a + w, y, y + 0.3, 0.014); } };
/** An uneven patch of brick, wider in some rows than in others. */
const patch = (m, f, u0, u1, y0, y1, lean = 0) => { const n = max(2, round((y1 - y0) / 0.24)), h = (y1 - y0) / n; for (let i = 0; i < n; i++) { const k = lean * (i / n - 0.5); g.pane(m, f, u0 + k + chance() * 0.4, u1 + k - chance() * 0.4, y0 + i * h, y0 + (i + 1) * h, 0.02); } };
const arch = (f, u, w, y0, y1, fill, deep = 0.45, side = SAND) => ({ ...g.hole(f, { u, w, y0, y1, rise: w / 2 }, deep, fill), side });
const dark = (f) => (h, d) => g.face(BLACK, f, g.arched(h.u, h.w, h.y0, h.y1, h.w / 2), d);
const glazed = (f) => (h, d) => { g.glazing(f, h, d, { glass: GLASS, lights: 3, cross: 0.45, thick: 0.035, bar: IRON, ring: false }); };
/** A window whose sides open like a funnel, with a plain stone edge. */
const funnel = (f, u, w, y0, y1) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0, arch: true, rise: w / 2, fill: (_, d) => { const o = g.arched(u, w, y0, y1, w / 2), k = 0.62, i = o.map(([a, b]) => [u + (a - u) * k, y0 + 0.35 + (b - y0) * (1 - (0.35 + (w / 2) * (1 - k)) / (y1 - y0))]); o.forEach((p, n) => { const m = (n + 1) % o.length; s.quad(SAND, f.at(...i[n], d - 0.7), f.at(...i[m], d - 0.7), f.at(...o[m], d), f.at(...p, d)); s.quad(SAND, f.at(...p, d), f.at(...o[m], d), f.at(...i[m], d - 0.7), f.at(...i[n], d - 0.7)); }); g.face(GLASS, f, i, d - 0.69); const lo = i[0], hi = max(...i.map((q) => q[1])), half = i[1][0] - u; for (const v of [-half * 0.33, half * 0.33]) g.pane(IRON, f, u + v - 0.02, u + v + 0.02, lo[1], hi - half * 0.1, d - 0.66); for (let y = lo[1] + 0.4; y < hi - half; y += 0.45) g.pane(IRON, f, u - half, u + half, y - 0.015, y + 0.015, d - 0.66); } });

// ————— The two towers: eight sides, two rows of windows, and a helmet with an onion and a lantern.
const EAVE = 24.05;
for (const [k, c] of [[0, [44.75, -415.7]], [1, [44.95, -424.1]]]) {
  const o = ngon(c, 2.72, 8), list = sides(o);
  for (const [i, f] of list.entries()) {
    const l = f.long / 2, inward = (k ? [1, 2, 3] : [5, 6, 7]).includes(i), base = 9.5, low = arch(f, 0, 0.98, 15, 17.25, (h, d) => { g.face("paint #4b2f25", f, g.arched(h.u, h.w, h.y0, h.y1, h.w / 2), d); }), up = { u0: -0.56, u1: 0.56, y0: 19.35, y1: 21.6, deep: 0.5, side: SAND, fill: (h, d) => { g.pane(BLACK, f, h.u0, h.u1, h.y0, h.y1, d);
      // Two small arches on a column.
      for (const e of [-1, 1]) { const a = e * 0.29, n = 8, top = h.y1, spring = top - 0.29; for (let q = 0; q < n; q++) { const p = (t) => [a - 0.24 * cos((t / n) * PI), spring + 0.24 * sin((t / n) * PI)], [x0, y0] = p(q), [x1, y1] = p(q + 1); s.quad(WALL, f.at(x0, y0, -0.03), f.at(x1, y1, -0.03), f.at(x1, top, -0.03), f.at(x0, top, -0.03)); } for (const [x0, x1] of [[a - 0.29, a - 0.24], [a + 0.24, a + 0.29]]) g.pane(WALL, f, x0, x1, spring, top, -0.03); }
      const q = f.at(0, 0, -0.16); g.turned(SAND, q[0], -q[2], [[0.12, h.y0], [0.12, h.y0 + 0.14], [0.075, h.y0 + 0.22], [0.07, h.y1 - 0.65], [0.13, h.y1 - 0.42], [0.13, h.y1 - 0.28]], 8); } };
    void inward; g.wall(WALL, f, -l, l, base, EAVE, 0, [low, up]); mend(f, -l, l, base + 0.5, EAVE - 0.4, 9, [[-0.62, 0.62, 14.9, 17.4], [-0.7, 0.7, 19.2, 21.8]]);
    for (const [y, w] of [[21.62, 1.45], [14.8, 1.25], [19.15, 1.35]]) g.pane(SAND, f, -w / 2, w / 2, y, y + 0.17, 0.02); if (i % 2) patch(BRICK, f, -0.35, 0.8, 18.1, 18.9);
  }
  g.ledge(SAND, o, [[0, EAVE - 0.35], [0.12, EAVE - 0.25], [0.15, EAVE]]); g.lathe(RIM, c, 8, [[2.75, EAVE - 0.12], [3.12, EAVE - 0.05], [3.16, EAVE + 0.32], [3.05, EAVE + 0.4]], 0, false); g.lathe(COPPER, c, 8, [[3.05, EAVE + 0.38], [2.4, EAVE + 0.72], [1.95, EAVE + 1.1]], 0, false);
  const drum = ngon(c, 1.76, 8); for (const f of sides(drum)) { const l = f.long / 2; g.pane(DEEP, f, -l, l, 25, 27.4, 0); for (const e of [-1, 1]) g.block(COPPER, f, e > 0 ? l - 0.15 : -l, e > 0 ? l : -l + 0.15, 25.1, 27.4, 0, 0.09); g.block(COPPER, f, -l, l, 25.1, 25.45, 0, 0.1); g.block(COPPER, f, -l, l, 27, 27.4, 0, 0.1); g.face(BLACK, f, g.arched(0, 0.62, 25.55, 26.85, 0.31), 0.02); for (let y = 25.7; y < 26.6; y += 0.2) g.pane(SEAM, f, -0.28, 0.28, y, y + 0.05, 0.05); }
  const skin = [[1.86, 27.35], [2.12, 27.5], [2.12, 27.62], [1.9, 27.7], [2.02, 28.05], [1.96, 28.5], [1.66, 28.95], [1.2, 29.3], [0.92, 29.6], [0.84, 30], [0.86, 30.35], [1.14, 30.5], [1.14, 30.62], [0.95, 30.7]]; g.lathe(COPPER, c, 8, skin); const edge = (st, w) => { for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, q = ([r, y]) => xyz([c[0] + ((r + 0.01) / cos(PI / 8)) * cos(a), c[1] + ((r + 0.01) / cos(PI / 8)) * sin(a)], y); for (let j = 0; j + 1 < st.length; j++) s.bar(SEAM, q(st[j]), q(st[j + 1]), w); } }; edge(skin.slice(3, 11), 0.07);
  for (const q of ngon(c, 0.82, 8)) g.turned(COPPER, ...q, [[0.13, 30.65], [0.1, 30.8], [0.1, 32.5], [0.14, 32.6]], 6); for (const f of sides(ngon(c, 0.84, 8))) { const l = f.long / 2; g.wall(COPPER, f, -l, l, 32.1, 32.95, 0, [{ u0: -l + 0.08, u1: l - 0.08, y0: 32.1, y1: 32.1 + l, deep: 0.12, arch: true, open: true }]); g.block(COPPER, f, -l, l, 30.65, 31.15, -0.05, 0.03); }
  const cap = [[0.86, 32.9], [1.12, 33.02], [1.14, 33.14], [0.98, 33.2], [0.94, 33.5], [0.72, 33.85], [0.4, 34.1], [0.2, 34.25], [0.13, 34.6], [0.24, 34.7], [0.12, 34.8]]; g.lathe(COPPER, c, 8, cap); edge(cap.slice(3, 8), 0.05); g.lathe(DEEP, c, 8, [[0.5, 30.6], [0.5, 33]], 0); g.crossOn(c, 34.7, 35.55, 37.3, { r: 0.3, along: 90, arm: 0.33, thick: 0.05, gold: GOLD, iron: IRON });
}

// ————— The west front between the towers, with three small arches under its sloping roof.
const FRONT = 41.95, NORTH = -412.95, SOUTH = -426.85, H = 11.3, ROOF = 15.25;
{ const body = rect(FRONT, 47.4, SOUTH, NORTH);
  for (const [i, f] of sides(body).entries()) { const l = f.long / 2; if (i === 1) continue; const west = i === 3, slit = (u, y) => ({ u0: u - 0.13, u1: u + 0.13, y0: y, y1: y + 1, deep: 0.5, side: BROWN, fill: (h, d) => g.pane(BLACK, f, h.u0, h.u1, h.y0, h.y1, d) });
    const holes = west ? [funnel(f, 0, 1.9, 4.9, 9.6), slit(-3.6, 7.2), slit(3.6, 7.2), slit(-4.4, 3.2), slit(4.4, 3.2)] : i === 2 ? [slit(-0.4, 6.7), slit(-0.4, 2.6)] : [slit(0, 7)];
    g.wall(WALL, f, -l, l, LOW, H, 0, holes); mend(f, -l, l, 0, H, west ? 46 : 22, west ? [[-1.05, 1.05, 4.7, 9.8]] : []); g.pane(BROWN, f, -l, l, LOW, 0.7, 0.02); g.mould(SAND, f, -l, l, [[0.12, LOW], [0.12, 0.7], [0, 0.82]]);
    for (const h of holes.slice(west ? 1 : 0)) { g.pane(BROWN, f, h.u0 - 0.5, h.u0, h.y0 + 0.3, h.y0 + 0.75, 0.025); g.pane(BROWN, f, h.u1, h.u1 + 0.5, h.y0 + 0.25, h.y0 + 0.7, 0.025); } }
  g.lid(RIM, body, H); const f = sides(body)[3], tri = [-0.88, 0, 0.88].map((u) => arch(f, u, 0.72, 12.35, 13.95, dark(f), 0.7)); g.wall(WALL, f, -3.4, 3.4, H - 0.05, ROOF, -0.02, tri); for (const u of [-0.44, 0.44]) { const q = f.at(u, 0, -0.14); g.turned(SAND, q[0], -q[2], [[0.12, 12.35], [0.12, 12.5], [0.08, 12.55], [0.075, 13.25], [0.14, 13.45], [0.14, 13.6]], 8); } g.frame(SAND, f, { u: 0, w: 2.6, y0: 12.3, y1: 14.1, rise: 0.05 }, 0.02, 0.01, { teeth: 0, sill: 0.05 });
  for (const e of [-1, 1]) { patch(BRICK, f, ...(e > 0 ? [1.7, 3.3] : [-3.3, -1.7]), 10.4, ROOF - 0.2, -e * 0.2); patch(BRICK, f, ...(e > 0 ? [2.6, 3.9] : [-3.9, -2.6]), 8.9, 10.5); patch(BRICK, f, ...(e > 0 ? [5.6, 6.5] : [-6.5, -5.6]), 9.2, 10.6); }
  // A roof climbs from the front wall to the nave.
  { const q = [xyz([FRONT - 0.3, -422.6], ROOF), xyz([FRONT - 0.3, -417], ROOF), xyz([47.2, -417], 20.3), xyz([47.2, -422.6], 20.3)]; s.quad(TILE, q[0], q[3], q[2], q[1]); s.quad(RIM, ...q.map((p) => [p[0], p[1] - 0.1, p[2]])); g.block(RIM, f, -3.2, 3.2, ROOF - 0.12, ROOF + 0.05, -0.2, 0.32); }
  // Old buttresses of dark stone at both corners.
  for (const e of [-1, 1]) { const a = e > 0 ? 5.9 : -6.95; g.block(DARK, f, a, a + 1.05, LOW, 10.2, 0, 0.75); g.block(RIM, f, a - 0.12, a + 1.17, 10.2, 10.38, 0, 0.9); for (let i = 0; i < 9; i++) g.pane(chance() < 0.5 ? BROWN : "stone #7d6d57", f, a + chance() * 0.4, a + 0.6 + chance() * 0.45, i * 1.1, i * 1.1 + 0.55, 0.765); }
  // The door on the street side.
  g.block(SAND, f, -1.15, 1.15, LOW, 3.3, 0, 0.1); g.face("paint #3c2a20", f, g.arched(0, 1.5, 0, 2.9, 0.75), 0.12);
}

// ————— The nave under steep tiles, its short arm to the north, and low rooms beside it.
const slope = (m, a, b, c, d, step = 0) => { const q = [a, b, c, d].map((p) => xyz(p, p[2])); s.quad(m, ...q); s.quad(m, ...q.map((p) => [p[0], p[1] - 0.12, p[2]]).reverse()); if (step) { const n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let i = 0; i <= n; i++) { const t = i / n, w = (p, r) => xyz([p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t], p[2] + (r[2] - p[2]) * t + 0.04); s.bar(SEAM, w(a, b), w(d, c), 0.06); } } };
{ const X0 = 47, X1 = 64.9, MID = -419.2, N = -415.5, S = -423.3, R = 20.35, body = rect(X0, X1, S, N), [south, east, north] = sides(body);
  { const u = (x) => north.mid[0] - x, h = [arch(north, u(48.8), 0.85, 9.9, 11.6, glazed(north))]; g.wall(WALL, north, -north.long / 2, north.long / 2, LOW, 12.2, 0, h); mend(north, -north.long / 2, north.long / 2, 9.8, 12, 16); g.mould(SAND, north, -north.long / 2, north.long / 2, [[0.02, 11.9], [0.2, 12.05], [0.22, 12.25]]); }
  { const u = (x) => x - south.mid[0]; g.wall(WALL, south, -south.long / 2, south.long / 2, LOW, 12.95, 0, [51, 55.5, 60].map((x) => arch(south, u(x), 1.3, 8, 11.6, glazed(south)))); mend(south, -south.long / 2, south.long / 2, 6, 12.8, 20); }
  slope(TILE, [X1 + 0.05, N + 0.5, 11.85], [X0, N + 0.5, 11.85], [X0, MID, R], [X1 + 0.05, MID, R]); slope(TILE, [X0, S - 0.5, 12.4], [X1 + 0.05, S - 0.5, 12.4], [X1 + 0.05, MID, R], [X0, MID, R]); g.limb(TILE, xyz([X0, MID], R + 0.05), xyz([X1, MID], R + 0.05), 0.17, 0.17); for (let x = X0 + 0.4; x < X1; x += 0.42) g.pane(TILE, { at: (a, b, d) => [x + a, b, -MID - d] }, -0.09, 0.09, R + 0.1, R + 0.32, 0);
  // The east gable stands above the roof, with a cross.
  const l = east.long / 2 + 0.35, top = R + 0.75; g.slab(WALL, east, [[-l, LOW], [l, LOW], [l, 12.5], [0.25, top], [-0.25, top], [-l, 12.5]], -0.55, 0.05); for (const e of [-1, 1]) g.ribbon(SAND, east, [[e * (l + 0.05), 12.55], [e * 0.2, top + 0.05]], 0.16, -0.65, 0.15); mend(east, -l + 0.3, l - 0.3, 3, 12, 20); g.square(SAND, 64.65, MID, [[0.3, top], [0.3, top + 0.4], [0.12, top + 0.55]]); g.crossOn([64.65, MID], top + 0.5, top + 0.7, top + 2, { r: 0.07, along: 90, arm: 0.33 });
  // The apse, round, with a half cone of tiles.
  { const c = [64.9, -419.6], n = 12, arc = (r, y) => Array.from({ length: n + 1 }, (_, i) => { const a = -PI / 2 + (i / n) * PI; return xyz([c[0] + r * 0.82 * cos(a), c[1] + r * sin(a)], y); }), strip = (m, a, b) => { for (let i = 0; i < n; i++) s.quad(m, a[i], a[i + 1], b[i + 1], b[i]); }; strip(WALL, arc(3, LOW), arc(3, 11)); strip(SAND, arc(3.02, 10.6), arc(3.2, 10.9)); strip(SAND, arc(3.2, 10.9), arc(3.2, 11.05)); strip(TILE, arc(3.4, 11), arc(0.05, 13.4)); }
  // The arm: a gable of white stone with one great window.
  { const x0 = 50.8, x1 = 58, y = -412.35, f = sides(rect(x0, x1, N, y))[2], l2 = f.long / 2, h = 12.75, t = 16.15, w = funnel(f, 0, 1.95, 6.6, 11), r = rect(x0, x1, N, y);
    g.wall(WALL, f, -l2, l2, LOW, h, 0, [w]); g.slab(WALL, f, [[-l2, h], [l2, h], [0, t]], -0.4, 0); mend(f, -l2, l2, 0, h, 34, [[-1.1, 1.1, 6.4, 11.2]]); for (const [a, b, c, d] of [[-0.09, 0.09, 13.3, 14.1], [-0.3, 0.3, 13.6, 13.8]]) g.pane(BLACK, f, a, b, c, d, 0.02); for (const i of [1, 3]) { const q = sides(r)[i]; g.pane(WALL, q, -q.long / 2, q.long / 2, LOW, h, 0); mend(q, -q.long / 2, q.long / 2, 7, h, 5); }
    for (const e of [-1, 1]) { g.ribbon(SAND, f, [[e * (l2 + 0.25), h - 0.05], [0, t + 0.22]], 0.2, -0.45, 0.12); g.pane(SAND, f, e * 2.9 - 0.35, e * 2.9 + 0.35, h - 0.25, h, 0.05); } g.square(COPPER, (x0 + x1) / 2, y - 0.15, [[0.14, t + 0.1], [0.1, t + 0.5], [0.02, t + 0.8]]); const m = (x0 + x1) / 2; slope(TILE, [m, y - 0.1, t], [m, -418.4, t], [x1 + 0.35, -418.4, h - 0.2], [x1 + 0.35, y - 0.1, h - 0.2]); slope(TILE, [m, -418.4, t], [m, y - 0.1, t], [x0 - 0.35, y - 0.1, h - 0.2], [x0 - 0.35, -418.4, h - 0.2]); }
  // Between the arm and the tower: a low aisle of rough stone.
  { const r = rect(47, 50.8, N, -412.75), f = sides(r)[2], l2 = f.long / 2; g.wall(WARM, f, -l2, l2, LOW, 8.1, 0, [arch(f, 0.3, 0.75, 4.4, 6.3, glazed(f)), arch(f, 0.3, 0.8, 0.6, 2.4, glazed(f))]); mend(f, -l2, l2, 0, 8, 26, [[-0.2, 0.8, 0.4, 6.5]]); slope(TILE, [50.8, -412.35, 8.05], [46.8, -412.35, 8.05], [46.8, N, 9.85], [50.8, N, 9.85]); g.block(RIM, f, -l2, l2, 8, 8.1, 0, 0.42); }
  // East of the arm: a sacristy of brick under green copper.
  { const r = [[58, N], [64.9, N], [64.9, -409.2], [57.2, -409.6], [57.2, -412.4]], list = sides(r); for (const i of [1, 2, 3]) { const f = list[i], l2 = f.long / 2; g.wall(BRICK, f, -l2, l2, LOW, 8.1, 0, i === 2 ? [-2, 1.6].map((u) => arch(f, u, 1, 4, 6.4, glazed(f))) : []); g.block(SAND, f, -l2, l2, LOW, 1.1, 0, 0.1); g.mould(SAND, f, -l2, l2, [[0.02, 7.7], [0.2, 7.95], [0.22, 8.12]]); } s.tri(BRICK, xyz([64.9, N], 8.1), xyz([64.9, -409.2], 8.1), xyz([64.9, N], 12.3)); slope(COPPER, [65.2, -409, 8], [57, -409.3, 8], [57, N, 12], [65.2, N, 12], 0.8); }
  // South: the vaulted rooms towards the convent.
  { const r = rect(47, 67.8, -429, S), list = sides(r); for (const i of [0, 1]) { const f = list[i], l2 = f.long / 2; g.wall(WARM, f, -l2, l2, LOW, 3.7, 0, i ? [] : [-7, -2.4, 2.4, 7].map((u) => arch(f, u, 0.9, 1, 2.9, glazed(f)))); } slope(TILE, [46.9, -429.3, 3.6], [68, -429.3, 3.6], [68, S, 6.1], [46.9, S, 6.1]); s.tri(WARM, xyz([67.8, -429], 3.7), xyz([67.8, S], 3.7), xyz([67.8, S], 6)); s.quad(WARM, xyz([67.8, S], LOW), xyz([64.9, S], LOW), xyz([64.9, S], 6.05), xyz([67.8, S], 6.05)); }
}

g.place(-SPOT[0], -SPOT[1], 0);
const file = process.argv[2] ?? "st-andrew.glb"; writeFileSync(file, g.save());
let n = 0, bad = 0; for (const q of s.sets.values()) { n += q.length / 9; for (const v of q) if (!Number.isFinite(v)) bad++; }
console.log(`${file}: ${n} triangles, ${bad} bad numbers`);

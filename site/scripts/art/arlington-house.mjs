// Arlington House, The Robert E. Lee Memorial, in Arlington, Virginia: the house of 1802 to 1818 with its eight heavy columns, above the cemetery.
// Every size is read from the measured drawings of the Historic American Buildings Survey (VA-443, sheets 2 to 7 of 18, public domain), in feet. Colors are from open photos that SOURCES.md lists.
// East is the front. The middle of the model is the middle of the front wall, and height 0 is the ground there.
//   node site/scripts/art/arlington-house.mjs OUT.glb
import { kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), k = kit(), F = 0.3048, ft = (v) => v * F;
if (!out) throw new Error("Say where to save it.");
// The front is painted like marble: pinkish walls, pale columns with reddish veins and an ochre band under the roof. The sides and the back are plain.
const WALL = "stone #cdb29c", PLAIN = "stone #e4d8c4", TRIM = "paint #efe9dc", COLUMN = "stone #e9dfd1", VEIN = "stone #bd9078", BAND = "stone #c9a76c", STEP = "stone #8d8071", TILE = "brick #94604f", ROOF = "slate #606264", GLASS = "glass #3b464e", SHUTTER = "paint #4b5054", DOOR = "paint #3f3a36";
const S = -69.65, N = 70, HALF = 29.6, BACK = -40.4, WING = -35.8, LOW = -6;
// Heights over the ground in front.
const Z = { floor: 2.6, wingCornice: 17.8, wingTop: 18.7, wingRoof: 22.7, cap: 24.2, beam: 26, frieze: 30.7, eaves: 32.2, ridge: 45.4, chimney: 45 };
const P = (x, y) => [ft(x), ft(y)], wall = (a, b, high, m = WALL) => k.wall(m, P(...a), P(...b), ft(LOW), ft(high));
const box = (m, x0, x1, y0, y1, low, high) => k.box(m, ft((x0 + x1) / 2), ft((y0 + y1) / 2), ft(x1 - x0), ft(y1 - y0), ft(low), ft(high));
const pane = (w, u, z0, top, wide, o = {}) => w.window(ft(u), ft(z0), ft(top), ft(wide), { frame: TRIM, glass: GLASS, deep: 0.22, bars: 3, bar: 0.045, sill: 0.1, ...o });
const shutters = (w, u, z0, top, wide) => { for (const s of [-1, 1]) w.block(SHUTTER, ft(u + s * (wide / 2 + 1.05) - 0.95), ft(u + s * (wide / 2 + 1.05) + 0.95), ft(z0), ft(top), 0.07); };
/** A blind arch around a window, as a thin raised edge. */
const halo = (w, u, z0, spring, wide) => { const n = 14, r = wide / 2, line = [[-r, z0], ...Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI - (i / n) * Math.PI; return [r * Math.cos(t), spring + r * Math.sin(t)]; }), [r, z0]]; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; k.bar(TRIM, w.p(ft(u + a[0]), ft(a[1]), 0.02), w.p(ft(u + b[0]), ft(b[1]), 0.02), 0.07, 0.07); } };
const pane3 = (w, us) => { for (const u of us) { pane(w, u, 6.3, 12.5, 4, { arch: "round", rows: 3 }); halo(w, u, 4.4, 12.4, 8.1); w.block(WALL, ft(u - 3.9), ft(u + 3.9), ft(5.9), ft(6.2), 0.06); } };

// The two wings: three arched windows each to the front. The drawings of 1940 show a rail on the roof, which is gone in a photo of May 2024.
for (const [y0, y1, us] of [[S, -HALF, [8.17, 20.17, 32.17]], [HALF, N, [8.3, 20.4, 32.5]]]) {
  const south = y0 < 0, end = south ? y0 : y1;
  let w = wall([0, y0], [0, y1], Z.wingCornice); pane3(w, us); w.block(TRIM, 0, w.long, ft(3.4), ft(3.9), 0.05); for (const u of us) if (!south || u < 30) w.block(GLASS, ft(u - 1.6), ft(u + 1.6), ft(0.3), ft(2.9), 0.02); w.done();
  // The end wall: an arched window in the front room, and a smaller one behind.
  w = south ? wall([WING, y0], [0, y0], Z.wingCornice) : wall([0, y1], [WING, y1], Z.wingCornice); { const u = south ? w.long / F - 12.6 : 12.4; pane(w, u, 6.3, 12.5, 4, { arch: "round", rows: 3 }); halo(w, u, 4.4, 12.4, 8.1); pane(w, south ? 6.5 : 29.5, 5, 10.5, 3.4, { rows: 4 }); w.done(); }
  w = wall([WING, y1], [WING, y0], 15, PLAIN); if (south) for (const u of [14.5, 24.2, 34]) pane(w, u, 5.6, 10.6, 8, { arch: "round", rows: 3, bars: 4 }); else for (const u of [5.4, 15.1, 25]) { if (u < 20) { pane(w, u, 6, 12.4, 4, { rows: 4 }); shutters(w, u, 6, 12.4, 4); } else pane(w, u, 4, 12.2, 3.2, { glass: DOOR, rows: 3, bars: 2 }); halo(w, u, 2.5, 9.6, 9); } w.done();
  box(BAND, WING + 10, 0.9, y0 - (south ? 0.9 : 0), y1 + (south ? 0 : 0.9), Z.wingCornice, Z.wingTop); box(BAND, WING + 10, 0.45, y0 - (south ? 0.45 : 0), y1 + (south ? 0 : 0.45), Z.wingCornice - 0.7, Z.wingCornice);
  // The lean-to roof over the rooms behind, and the low hipped roof.
  { const a = P(WING - 0.7, y0 - (south ? 0.7 : 0)), b = P(WING - 0.7, y1 + (south ? 0 : 0.7)), x = ft(WING + 11); k.quad(ROOF, [...b, ft(14.9)], [...a, ft(14.9)], [x, a[1], ft(19.4)], [x, b[1], ft(19.4)]); k.quad(TRIM, [...b, ft(14.3)], [...a, ft(14.3)], [...a, ft(14.95)], [...b, ft(14.95)]); }
  k.skin(ROOF, [[[P(WING + 10, y0 - (south ? 0.9 : 0)), P(0.9, y0 - (south ? 0.9 : 0)), P(0.9, y1 + (south ? 0 : 0.9)), P(WING + 10, y1 + (south ? 0 : 0.9))], ft(Z.wingTop)], [[P(-14, south ? y0 + 12 : y0), P(-12, south ? y0 + 12 : y0), P(-12, south ? y1 : y1 - 12), P(-14, south ? y1 : y1 - 12)], ft(Z.wingRoof)]]);
}
box(PLAIN, -16, -12, S + 17.3, S + 21.3, Z.wingTop, 28.3); box(PLAIN, -16, -13, N - 14.7, N - 12.6, Z.wingTop, 32.3);

// The middle house. Two rows of windows, a wide door, and a flat pillar at each corner.
{
  const w = wall([0, -HALF], [0, HALF], Z.frieze), at = (px) => (px - 528) / 8.764; for (const px of [595, 690, 879, 974]) { pane(w, at(px), 6.4, 14.4, 4.1, { rows: 6 }); pane(w, at(px), 22, 26.2, 4.1, { rows: 3 }); w.block(TRIM, ft(at(px) - 2.1), ft(at(px) + 2.1), ft(17.2), ft(18.5), 0.05); }
  const c = HALF; pane(w, c, Z.floor, 14.3, 5.4, { glass: DOOR, rows: 5, bars: 2, deep: 0.35 }); w.block(TRIM, ft(c - 2.9), ft(c + 2.9), ft(17.2), ft(18.5), 0.05); pane(w, c, 22, 26.2, 5.4, { rows: 3, bars: 5 }); for (const u of [2.7, 2 * HALF - 2.7]) w.block(COLUMN, ft(u - 2.6), ft(u + 2.6), ft(Z.floor), ft(Z.cap), 0.32); w.done();
  for (const s of [-1, 1]) { const q = s < 0 ? wall([BACK, -HALF], [0, -HALF], Z.frieze, PLAIN) : wall([0, HALF], [BACK, HALF], Z.frieze, PLAIN); for (const u of s < 0 ? [6, 15] : [25, 34]) { pane(q, u, 24, 28.6, 3.6, { rows: 4 }); shutters(q, u, 24, 28.6, 3.6); } q.done(); }
  const b = wall([BACK, HALF], [BACK, -HALF], Z.frieze, PLAIN), m = HALF; for (const u of [10.9, 2 * HALF - 10.9]) { pane(b, u, 8.2, 16, 4.2, { rows: 6 }); shutters(b, u, 8.2, 16, 4.2); halo(b, u, 5, 15.4, 7.6); pane(b, u, 23.6, 29.6, 4.2, { rows: 4 }); shutters(b, u, 23.6, 29.6, 4.2); }
  pane(b, m, 5, 15.8, 9.2, { glass: GLASS, rows: 6, bars: 5 }); pane(b, m, 20.8, 29.6, 9.2, { rows: 5, bars: 6 }); b.done();
  box(STEP, BACK - 4, BACK, -5, 5, LOW, 4.8); for (let i = 0; i < 6; i++) box(STEP, BACK - 4 - (i + 1) * 0.95, BACK - 4 - i * 0.95, -4.6, 4.6, LOW, 4.1 - i * 0.75);
  for (const s of [-1, 1]) { const y = s * (HALF + 5.2), h = 5.4; let q = wall([BACK + 0.5, y + h], [BACK + 0.5, y - h], 13.4, PLAIN); pane(q, 5.4, 6.4, 11, 3.2, { rows: 4 }); shutters(q, 5.4, 6.4, 11, 3.2); q.done(); q = s < 0 ? wall([BACK + 0.5, y - h], [WING + 2, y - h], 13.4, PLAIN) : wall([WING + 2, y + h], [BACK + 0.5, y + h], 13.4, PLAIN); q.done(); k.quad(ROOF, [...P(BACK - 0.2, y + h + 0.5), ft(13.3)], [...P(BACK - 0.2, y - h - 0.5), ft(13.3)], [...P(WING + 3, y - h - 0.5), ft(15.6)], [...P(WING + 3, y + h + 0.5), ft(15.6)]); }
}
// The portico: a floor of brick over steps, six columns in front and one behind each corner.
const OUT = 25.9; for (let i = 0; i < 4; i++) box(i ? STEP : TILE, 0, OUT + i * 1.15, -HALF - 1 - i * 1.15, HALF + 1 + i * 1.15, LOW, Z.floor - i * 0.65);
const SHAFT = [[2.62, Z.floor], [2.6, 7], [2.45, 12], [2.22, 17], [1.95, 21.2], [1.9, 22]], radius = (z) => { const i = Math.max(1, SHAFT.findIndex((p) => p[1] >= z)), [a, b] = [SHAFT[i - 1], SHAFT[i]]; return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]); };
const column = (x, y, n) => {
  k.lathe(COLUMN, ft(x), ft(y), SHAFT.map(([r, z]) => [ft(r), ft(z)]), 28); k.lathe(BAND, ft(x), ft(y), [[1.9, 21.95], [2.05, 22.15], [2.05, 22.4], [2.5, 23.1], [2.85, 23.5]].map(([r, z]) => [ft(r), ft(z)]), 28); box(BAND, x - 2.95, x + 2.95, y - 2.95, y + 2.95, 23.5, Z.cap + 0.05);
  // The painted veins climb around each shaft, a little differently on every column.
  for (let v = 0; v < 9; v++) { const from = n * 1.7 + v * 2.4, low = 3 + ((v * 5.3 + n * 2.1) % 14.5), up = 2.6 + ((v + n) % 3) * 0.9, on = (t) => { const z = Math.min(21.6, low + up * t + 0.35 * Math.sin(t * 5 + v)), a = from + t * 1.25, q = radius(z) + 0.01; return [ft(x + q * Math.cos(a)), ft(y + q * Math.sin(a)), ft(z)]; }; for (let i = 0; i < 6; i++) k.bar(VEIN, on(i / 6), on((i + 1) / 6), 0.02, [0.06, 0.12, 0.18, 0.14, 0.09, 0.05][i]); }
};
[-27.08, -16.2, -5.4, 5.4, 16.2, 27.08].forEach((y, i) => column(22.9, y, i)); [-27.08, 27.08].forEach((y, i) => column(9.46, y, i + 6));
// The beams over the columns, with their plain blocks, and the ceiling.
const beam = (m, x0, x1, y0, y1, low, high) => box(m, x0, x1, y0, y1, low, high), E = 25.1;
for (const [low, high, more, m] of [[Z.cap, Z.beam, 0, BAND], [Z.beam, Z.frieze, -0.12, BAND]]) { beam(m, E - 4.5, E + more, -HALF, HALF, low, high); for (const s of [-1, 1]) beam(m, 0, E - 4.5, s > 0 ? HALF - 4.5 : -HALF - more, s > 0 ? HALF + more : -HALF + 4.5, low, high); }
for (let i = 0; i < 19; i++) { const y = -HALF + 1.3 + (i * (2 * HALF - 2.6)) / 18; box(BAND, E - 0.2, E + 0.25, y - 0.75, y + 0.75, Z.beam + 0.15, Z.frieze); } for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const x = 1.5 + i * 3.15; box(BAND, x - 0.75, x + 0.75, s * HALF - 0.25, s * HALF + 0.25, Z.beam + 0.15, Z.frieze); }
beam(TRIM, 0, E - 4, -HALF + 4, HALF - 4, Z.frieze - 0.6, Z.frieze - 0.2);
// One long roof covers the house and the portico, with a gable at each end.
const X0 = BACK - 2.2, X1 = E + 2.2, W = HALF + 2.5; box(BAND, X0 + 1, X1 - 1, -W + 1, W - 1, Z.frieze, Z.frieze + 0.7); box(BAND, X0, X1, -W, W, Z.frieze + 0.7, Z.eaves);
for (const s of [-1, 1]) { const p = [[...P(X0, s * W), ft(Z.eaves)], [...P(X1, s * W), ft(Z.eaves)], [ft(X1), 0, ft(Z.ridge)], [ft(X0), 0, ft(Z.ridge)]]; k.quad(ROOF, ...(s < 0 ? p : p.reverse())); }
for (const [x, edge, f] of [[E, X1, 1], [BACK, X0, 0]]) { const t = [[...P(x, -W + 1), ft(Z.eaves)], [...P(x, W - 1), ft(Z.eaves)], [ft(x), 0, ft(Z.ridge - 0.7)]]; k.tri(TRIM, ...(f ? t : t.reverse())); const c = (x + edge) / 2; for (const s of [-1, 1]) k.bar(BAND, [ft(c), ft(s * (W - 0.3)), ft(Z.eaves + 0.15)], [ft(c), 0, ft(Z.ridge - 0.35)], ft(Math.abs(edge - x)), ft(1.1)); }
box(GLASS, BACK - 0.15, BACK, -2.1, 2.1, 35.2, 40.4); box(TRIM, BACK - 0.1, BACK, -2.5, 2.5, 34.8, 40.9);
for (const s of [-1, 1]) for (const x of [-27.5, -14]) box(PLAIN, x - 2.3, x + 2.3, s * (HALF - 1.2) - 1.15, s * (HALF - 1.2) + 1.15, Z.eaves, Z.chimney);
k.save(out);

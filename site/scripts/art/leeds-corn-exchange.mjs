// Draws Leeds Corn Exchange: an oval of rough stone with round-topped windows, two porches of columns, and an oval slate dome with a glass top.
//   node site/scripts/art/leeds-corn-exchange.mjs places/gb/leeds
// Plan and heights: the Environment Agency's laser scan. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, landmark, mix, moved, side } from "./london-kit.mjs";

const ZERO = 34.06, LOW = 32.6, FOOT = 35.4, BELT = 40, LEDGE = 45.3, TOP = 46.7; // The map's ground, below the street, the foot of the windows' wall, the band between the floors, the cornice, and the top of the low wall on the roof.
const LONG = 27.4, WIDE = 20.7, N = 40;
const S = { ...M, stone: "stone #9a876a", trim: "stone #aa9778", block: "ashlar #8d7a5f", dark: "stone #6f614c", slate: "slate #50545a", white: "paint #e6e6e2" };
const { PI, cos, sin, hypot } = Math;

/** The oval, `k` meters further in, cut into sides of the same length. */
const table = Array.from({ length: 2001 }, (_, i) => (i / 2000) * 2 * PI), far = table.reduce((l, a, i) => [...l, i ? l[i - 1] + hypot(LONG * (cos(a) - cos(table[i - 1])), WIDE * (sin(a) - sin(table[i - 1]))) : 0], []);
const angles = (n, turn = 0) => Array.from({ length: n }, (_, i) => table[far.findIndex((l) => l >= ((i + turn) / n) * far.at(-1))]);
const oval = (k, n = N, turn = 0) => angles(n, turn).map((a) => [(LONG - k) * cos(a), (WIDE - k) * sin(a)]);
const PORCHES = [128.5, 231.5].map((a) => (a * PI) / 180);

await landmark((d) => {
  const { k } = d, wall = oval(0, N, 0.5), fronts = around(wall), e = [0.08, 0.08], shut = (h, y) => { k.pane(S.door, h.f, h.u0, h.u1, h.y0, h.y1, y); };
  const nearest = PORCHES.map((a) => fronts.reduce((best, f, i) => { const [x, y] = f.plan(f.long / 2), far2 = hypot(x - LONG * cos(a), y - WIDE * sin(a)); return far2 < best[0] ? [far2, i] : best; }, [99, 0])[1]);
  fronts.forEach((f, i) => {
    const m = f.long / 2, L = f.long, porch = nearest.some((n) => Math.abs(n - i) <= 1), door = porch || i === N - 1 || i === 0 || i === N - 2, low = moved(f, 0.25);
    k.pane(S.dark, low, -0.03, L + 0.03, LOW, FOOT, 0); d.courses(S.block, low, 0, L, 34, FOOT, { pitch: 0.65, joint: 0.05, out: 0.06 }); d.band(f, 0, L, FOOT - 0.05, FOOT + 0.2, 0.4, S.trim, e);
    const lowWin = d.hole(f, m, 1.75, door ? FOOT + 0.2 : FOOT + 0.9, 39.1, { arch: true, cols: 1, rows: 2, deep: 0.5, ...(door && { fill: (g) => (h, y) => { shut({ ...h, f: g }, y); k.block(S.trim, g, h.u0, h.u1, 38.05, 38.2, y, y + 0.15); k.pane(S.glass, g, h.u0, h.u1, 38.2, h.y1, y + 0.03); } }) }), high = d.hole(f, m, 1.6, 41.1, 43.7, { arch: true, cols: 1, rows: 2, deep: 0.5 });
    k.wall(S.stone, f, 0, L, FOOT, LEDGE - 0.7, 0, [lowWin, high]);
    // Rough blocks with deep joints, wedge-shaped stones around each arch, and a wheel over every pier.
    d.courses(S.block, f, 0, L, FOOT + 0.3, BELT - 0.2, { pitch: 0.62, joint: 0.045, out: 0.09, holes: [lowWin] }); d.courses(S.block, f, 0, L, BELT + 0.35, 44.4, { pitch: 0.62, joint: 0.045, out: 0.09, holes: [high] });
    for (const h of [lowWin, high]) { const r = (h.u1 - h.u0) / 2, c = [m, h.y1 - r]; for (let j = 0; j < 9; j++) k.hoop(S.trim, f, c, [[r + 0.75, 0.06], [r + 0.72, 0.24], [r + 0.05, 0.24], [r, 0]], 1, (j + 0.06) / 18, (j + 0.94) / 18); }
    d.band(f, 0, L, BELT - 0.2, BELT + 0.35, 0.28, S.trim, e); k.row(S.dark, f, 0, L, 0.3, 0.18, BELT - 0.05, BELT + 0.2, 0.28, 0.36);
    { const g = side(f.plan(L - 0.6), fronts[(i + 1) % N].plan(0.6)), c = [g.long / 2, 43.75]; k.hoop(S.trim, g, c, [[0.42, 0.05], [0.42, 0.3], [0.32, 0.3], [0.3, 0.12]], 12); k.hoop(S.trim, g, c, [[0.13, 0.05], [0.12, 0.26], [0.01, 0.26]], 8); for (let j = 0; j < 4; j++) { const a = (j * PI) / 4; k.slab(S.trim, g, [[-0.32, -0.04], [0.32, -0.04], [0.32, 0.04], [-0.32, 0.04]].map(([x, y]) => [c[0] + x * cos(a) - y * sin(a), c[1] + x * sin(a) + y * cos(a)]), 0.1, 0.2); } }
    d.cornice(f, 0, L, LEDGE, { out: 0.75, h: 0.9, m: S.trim, teeth: 0.55, ends: e }); d.parapet(f, 0, L, LEDGE, TOP, { d0: -0.5, d1: 0, m: S.stone, cap: S.trim });
    // Chimneys stand on the edge of the roof.
    if (i % 4 === 2 && !porch) { const q = side(f.plan(m - 0.7, -0.3), f.plan(m + 0.7, -0.3)); d.curb(S.stone, q, 0, 1.4, 44.6, 47.9, -0.9, 0); d.curb(S.trim, q, -0.15, 1.55, 47.9, 48.2, -1.05, 0.15); for (const w of [-0.4, 0, 0.4]) { const [a, b] = q.plan(0.7 + w, -0.45); k.turned(S.pot, a, b, [[0.15, 48.2], [0.12, 48.8], [0.15, 48.85]], 7); } }
  });

  // ---------- The two porches: half circles of columns, with a clock over the western one ----------
  PORCHES.forEach((_, which) => {
    const f = fronts[nearest[which]], half = 5.6, c = f.plan(f.long / 2, -0.8), out = f.out, along = f.t, at = (a, r) => [c[0] + out[0] * r * sin(a) - along[0] * r * cos(a), c[1] + out[1] * r * sin(a) - along[1] * r * cos(a)], n = 12, ring = (r) => Array.from({ length: n + 1 }, (_, i) => at((i / n) * PI, r));
    const slab = (m, r, y0, y1, top = true) => { const p = ring(r); for (let i = 0; i < n; i++) k.pane(m, side(p[i], p[i + 1]), 0, hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), y0, y1, 0); if (top) k.lid(S.trim, p, y1); };
    for (let s = 0; s < 6; s++) slab(S.trim, half + 0.7 + (5 - s) * 0.36, LOW, 34.4 + s * 0.19);
    // Two pairs of columns in the middle and one pair at each side carry a flat roof with a railing.
    for (const a of [24, 34, 71, 109, 146, 156]) { const [x, y] = at((a * PI) / 180, half - 0.3); k.turned(S.trim, x, y, [[0.62, 35.35], [0.62, 35.7], [0.5, 35.8], [0.47, 36], [0.41, 39.1], [0.55, 39.35], [0.55, 39.6]], 14); }
    slab(S.stone, half, 39.6, 40.7, false); slab(S.trim, half + 0.35, 40.7, 41, true); k.lid(S.trim, ring(half + 0.3), 40.7, true); k.lid(S.trim, ring(half), 39.6, true);
    { const p = ring(half - 0.1); for (let i = 0; i < n; i++) { const g = side(p[i], p[i + 1]); k.block(S.trim, g, 0, g.long, 41.75, 41.9, -0.2, 0.05); for (let j = 0; j < 4; j++) k.block(S.trim, g, (j + 0.3) * (g.long / 4), (j + 0.6) * (g.long / 4), 41, 41.75, -0.15, 0); } }
    // A round panel between scrolls on the roof's edge.
    const g = f, m = f.long / 2, r = 1.05, mid = [m, 47]; k.slab(S.stone, g, [[m - 2.8, LEDGE], [m + 2.8, LEDGE], [m + 2.5, 46.4], [m + 1.5, 46.9], [m + 1.2, 47.9], [m, 48.5], [m - 1.2, 47.9], [m - 1.5, 46.9], [m - 2.5, 46.4]], -0.45, 0.1); k.hoop(S.trim, g, mid, [[r + 0.4, 0.05], [r + 0.4, 0.4], [r, 0.4], [r, 0.15]], 24);
    for (const w of [-1, 1]) k.hoop(S.trim, g, [m + w * 2.15, 46.25], [[0.6, 0], [0.6, 0.35], [0.25, 0.4], [0.01, 0.4]], 12); { const [x, y] = g.plan(m, -0.2); d.urn(x, y, 48.4, 1, S.trim); }
    if (which) { k.hoop("lamp #f1ebda", g, mid, [[r, 0.17], [0.01, 0.17]], 24); for (const [a, l, w] of [[-55, 0.55, 0.07], [60, 0.82, 0.05]]) { const t = (a * PI) / 180, q = (v, s) => [mid[0] + sin(t) * v + cos(t) * s, mid[1] + cos(t) * v - sin(t) * s]; k.slab(S.door, g, [q(-0.15, w), q(r * l, w), q(r * l, -w), q(-0.15, -w)], 0.2, 0.23); } for (let h = 0; h < 12; h++) { const t = (h * PI) / 6, q = (v, s) => [mid[0] + sin(t) * v + cos(t) * s, mid[1] + cos(t) * v - sin(t) * s]; k.slab(S.door, g, [q(r * 0.72, 0.05), q(r * 0.9, 0.05), q(r * 0.9, -0.05), q(r * 0.72, -0.05)], 0.18, 0.2); } } else k.hoop(S.trim, g, mid, [[r, 0.17], [0.01, 0.3]], 16);

  });
  // The eastern doors have a round flight of steps.
  { const f = side(fronts[N - 2].plan(0), fronts[0].plan(fronts[0].long)), m = f.long / 2; for (let s = 0; s < 11; s++) { const r = 6 + (10 - s) * 0.32, p = Array.from({ length: 13 }, (_, i) => f.plan(m - r * 1.15 * cos((i / 12) * PI), r * 0.72 * sin((i / 12) * PI))), y = 33.7 + s * 0.18; for (const g of around(p).slice(0, 12)) k.pane(S.block, g, 0, g.long, LOW, y, 0); k.lid(S.trim, p, y); } }

  // ---------- The roof: a low ring of slate, then the dome ----------
  const n = 80, rings = [[0.4, 44.6], [1.6, 44.6], [7, 46.9]], dome = [[7, 46.9], [7.35, 48.3], [8.5, 50.3], [9.7, 52.2], [11, 54], [12.4, 55.3], [13.5, 56.1]], glass = [[13.7, 56.2], [15.5, 57.2], [17.5, 58], [19.2, 58.6], [20.4, 58.9]];
  const skin = (m, list) => { for (let i = 0; i + 1 < list.length; i++) d.slopes(m, oval(list[i][0], n), list[i][1], oval(list[i + 1][0], n), list[i + 1][1]); };
  skin(S.lead, rings.slice(0, 2)); skin(S.slate, rings.slice(1)); skin(S.slate, dome); skin(S.glass, glass); k.lid(S.glass, oval(20.4, n), 58.9);
  // White bars over the glass top, and a railing of rings around its foot.
  const ribs = (list, count, m, w) => { const o = list.map(([q]) => oval(q, n)); for (let j = 0; j < n; j += n / count) for (let i = 0; i + 1 < list.length; i++) d.bar(m, [...o[i][j], list[i][1] + 0.05], [...o[i + 1][j], list[i + 1][1] + 0.05], w, 0.1); };
  ribs(glass, 40, S.white, 0.12); for (const [q, z] of glass.slice(1, 4)) { const p = oval(q, n); p.forEach((a, i) => d.bar(S.white, [...a, z + 0.05], [...p[(i + 1) % n], z + 0.05], 0.08, 0.08)); }
  { const p = oval(13.4, n); p.forEach((a, i) => { const b = p[(i + 1) % n], f = side(a, b); for (const z of [56.15, 56.95]) d.curb(S.white, f, 0, f.long, z, z + 0.1, -0.06, 0.06); for (const u of [0.02, f.long / 2]) d.curb(S.white, f, u, u + 0.07, 56.2, 57.25, -0.04, 0.04); k.hoop(S.white, f, [f.long / 4 + 0.03, 56.6], [[0.2, 0.05], [0.13, 0.05]], 8); k.hoop(S.white, f, [(f.long * 3) / 4, 56.6], [[0.2, 0.05], [0.13, 0.05]], 8); }); }
  // A tall window lies in the dome's northeastern slope.
  { const from = 32, to = 78, list = dome.slice(1, 6), o = list.map(([q]) => oval(q - 0.12, 360)), idx = (a) => Math.round(a * 1), pts = (i, a) => o[i][idx(a)]; for (let i = 0; i + 1 < list.length; i++) for (let a = from; a < to; a += 2) d.roof(S.glass, [...pts(i, a), list[i][1] + 0.06], [...pts(i, a + 2), list[i][1] + 0.06], [...pts(i + 1, a + 2), list[i + 1][1] + 0.06], [...pts(i + 1, a), list[i + 1][1] + 0.06]); for (let a = from; a <= to; a += 4) for (let i = 0; i + 1 < list.length; i++) d.bar(S.white, [...pts(i, a), list[i][1] + 0.12], [...pts(i + 1, a), list[i + 1][1] + 0.12], 0.12, 0.1); for (let i = 0; i < list.length; i++) for (let a = from; a < to; a += 2) d.bar(S.white, [...pts(i, a), list[i][1] + 0.12], [...pts(i, a + 2), list[i][1] + 0.12], 0.1, 0.1); }
}, {
  zero: ZERO, turn: -39.2, building: "w28930190", id: "leeds-corn-exchange", name: "Leeds Corn Exchange", at: [53.795945, -1.540156],
  notes: "Plan and heights are from the Environment Agency's laser scan, which puts the building about 2 m from its outline on the map. The fronts are estimated from photos. The number of windows, the window in the dome's slope and the back are estimated.",
});

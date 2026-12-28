// Draws Lord's Cricket Ground: the terracotta pavilion with its white balconies and roofed towers, and the media centre and the stands in a simple form.
//   node site/scripts/art/london-lords.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, bays, box, landmark, mix, moved, side, smooth, stand } from "./london-parts.mjs";

const ZERO = 40;
const B = { terra: "stone #b9674a", brick: "brick #9d4a38", light: "stone #cf8663", white: M.white, seat: "paint #e9ebea", lead: "lead #9aa0a4", slate: M.slate, glass: M.glass, dark: "paint #3c4043", grey: "stone #c9c8c2", shell: "metal #e8eaec", teal: "glass #4c8683", fabric: "paint #f1f0ea", wood: "paint #a98254" };
const { cos, sin, sqrt, PI, max, min } = Math;

// ---------- The pavilion ----------
const pavilion = (d) => {
  const { k } = d, Q = (u, v) => [u - 99.6, v + 1.1], F = (u, v0, v1) => side(Q(u, v0), Q(u, v1)), R = (u0, u1, v0, v1) => box(u0, u1, v0, v1).map(([u, v]) => Q(u, v)), LOW = 36;
  /** White iron railing with a pattern of crosses. */
  const rail = (f, a, b, y, h = 1) => { d.curb(B.white, f, a, b, y, y + 0.1, -0.06, 0.02); d.curb(B.white, f, a, b, y + h - 0.09, y + h, -0.08, 0.04); const n = max(1, Math.round((b - a) / 0.55)); for (let i = 0; i <= n; i++) { const u = mix(a, b, i / n); k.block(B.white, f, u - 0.03, u + 0.03, y, y + h, -0.05, 0.01); if (i < n) { const w = (b - a) / n; k.slab(B.white, f, [[u, y + 0.1], [u + 0.07, y + 0.1], [u + w, y + h - 0.1], [u + w - 0.07, y + h - 0.1]], -0.05, 0); k.slab(B.white, f, [[u + w - 0.07, y + 0.1], [u + w, y + 0.1], [u + 0.07, y + h - 0.1], [u, y + h - 0.1]], -0.05, 0); } } };
  const post = (u, v, z0, z1, r = 0.09) => k.turned(B.white, ...Q(u, v), [[r * 1.8, z0], [r, z0 + 0.3], [r, z1 - 0.35], [r * 2, z1]], 8);
  /** Rows of white benches that climb from u0 to u1. */
  const benches = (u0, u1, v0, v1, z0, z1) => { const n = Math.round(Math.abs(u1 - u0) / 0.85), f = F(u0, v0, v1), s = Math.abs(u1 - u0) / n; for (let i = 0; i < n; i++) { const z = mix(z0, z1, i / n), t = mix(z0, z1, (i + 1) / n); k.block(B.grey, f, 0, f.long, z - 1, t, -(i + 1.02) * s, -i * s); k.block(B.seat, f, 0.2, f.long - 0.2, t, t + 0.4, -(i + 0.62) * s, -(i + 0.2) * s); } };
  // The two towers.
  for (const [v0, v1] of [[-31.6, -20.2], [13.6, 25]]) {
    const u0 = -2.6, u1 = 10.2, sides = around(R(u0, u1, v0, v1));
    sides.forEach((f, i) => {
      const L = f.long, c = L / 2, front = i === 1, holes = [], win = (u, w, y0, y1, o = {}) => holes.push(d.hole(f, u, w, y0, y1, { cols: 2, rows: 2, deep: 0.3, side: B.light, ...o }));
      if (front) { win(c, 3.6, 41.9, 44.7, { cols: 4, rows: 2 }); for (const g of [-1, 1]) { win(c + g * 3.6, 1.1, 41.9, 44.7); win(c + g * 3.9, 0.85, 46.5, 48.6); } win(c, 3.6, 46, 49, { cols: 4, rows: 3, arch: true }); for (const g of [-1.3, 0, 1.3]) win(c + g, 0.95, 50.1, 51.2, { cols: 1, rows: 2 }); }
      else for (const u of bays(0.8, L - 0.8, 4)) { win(u, 1.15, 42, 44.7); win(u, 1.15, 46.4, 48.7, { arch: true }); win(u, 0.95, 50.1, 51.2, { cols: 1, rows: 2 }); }
      k.wall(B.terra, f, 0, L, LOW, 52, 0, holes); k.block(B.brick, f, 0, L, LOW, 41.2, 0, 0.18); d.courses(B.brick, f, 0, L, 41.6, 44.9, { pitch: 0.45, out: 0.05, holes });
      d.band(f, 0, L, 41.2, 41.5, 0.25, B.light, [1, 1]); d.cornice(f, 0, L, 45.8, { out: 0.35, h: 0.5, m: B.light, ends: [1, 1] }); d.cornice(f, 0, L, 49.6, { out: 0.6, h: 0.6, m: B.light, teeth: 0.4, ends: [1, 1] }); d.cornice(f, 0, L, 52.1, { out: 0.3, h: 0.35, m: B.light, ends: [1, 1] }); d.balustrade(f, 0, L, 52.1, 53, { every: L / 4, m: B.light });
      for (const h of holes) d.dress(f, h, 0, { m: B.light, frame: 0.18, sill: h.y0 > 45 && h.y0 < 47 });
      for (const u of front ? [0.45, 2.35, L - 2.35, L - 0.45] : bays(-0.8, L + 0.8, 5)) { d.pilaster(f, max(0.4, Math.min(L - 0.4, u)), 0.7, 41.5, 45.3, { out: 0.22, m: B.light, trim: B.light }); d.pilaster(f, max(0.4, Math.min(L - 0.4, u)), 0.6, 45.8, 49.1, { out: 0.2, m: B.light, trim: B.light }); }
      if (front) { k.hoop(B.light, f, [c, 47.2], [[2.25, 0], [2.25, 0.18], [1.8, 0.18], [1.8, 0]], 20, 0, 0.5); for (const g of [-1, 1]) { k.hoop(B.light, f, [c + g * 3.95, 50.65], [[0.68, 0], [0.65, 0.16], [0.46, 0.16], [0.44, 0.02], [0.01, 0.02]], 18); k.hoop(B.glass, f, [c + g * 3.95, 50.65], [[0.42, 0.03], [0.01, 0.03]], 14); for (const [a, b] of [[0.04, 0.42], [0.42, 0.04]]) k.block(B.white, f, c + g * 3.95 - a, c + g * 3.95 + a, 50.65 - b, 50.65 + b, 0.03, 0.06); }
        k.block(B.light, f, c - 2.6, c + 2.6, 45.7, 46, 0, 1.3); const p = moved(f, 1.28); rail(p, c - 2.6, c + 2.6, 46, 1); for (const g of [-1, 1]) { const r = g < 0 ? side(f.plan(c - 2.6, 0), f.plan(c - 2.6, 1.28)) : side(f.plan(c + 2.6, 1.28), f.plan(c + 2.6, 0)); rail(r, 0, r.long, 46, 1); } }
    });
    // The open top under its lead roof, with a white iron crest.
    const P = R(u0, u1, v0, v1), cu = (u0 + u1) / 2, cv = (v0 + v1) / 2; k.lid(B.lead, P, 52.15); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if (i % 4 === 0 || j % 4 === 0) post(mix(u0 + 0.9, u1 - 0.9, i / 4), mix(v0 + 0.9, v1 - 0.9, j / 4), 52.1, 55.2);
    d.prism(B.teal, B.lead, R(cu - 2.6, cu + 1.6, cv - 3.2, cv + 3.2), 52.1, 55.3); const eave = R(u0 - 0.5, u1 + 0.5, v0 - 0.5, v1 + 0.5), high = R(cu - 3, cu + 3, cv - 2.9, cv + 2.9); d.face(B.white, [0, -1, 0], ...eave.map(([x, y]) => [x, 55.1, -y])); for (const f of around(eave)) k.pane(B.white, f, 0, f.long, 55.1, 55.35, 0); d.slopes(B.lead, eave, 55.35, high, 57.1);
    for (const f of around(high)) { d.curb(B.white, f, 0, f.long, 57, 57.15, -0.1, 0.05); d.curb(B.white, f, 0, f.long, 58.05, 58.2, -0.1, 0.1); const n = 5; for (let i = 0; i <= n; i++) { const u = mix(0.06, f.long - 0.06, i / n); k.block(B.white, f, u - 0.07, u + 0.07, 57.1, 58.1, -0.08, 0.04); if (i < n) { const m = mix(0.06, f.long - 0.06, (i + 0.5) / n); k.hoop(B.white, f, [m, 57.6], [[0.42, -0.02], [0.42, 0.04], [0.32, 0.04], [0.32, -0.02]], 12); k.hoop(B.terra, f, [m, 57.6], [[0.2, 0.03], [0.01, 0.05]], 8); } } }
    d.prism(B.dark, B.lead, R(cu - 2.6, cu + 2.6, cv - 2.5, cv + 2.5), 57, 58.1); d.slopes(B.lead, R(cu - 3.1, cu + 3.1, cv - 3, cv + 3), 58.2, R(cu - 0.45, cu + 0.45, cv - 0.45, cv + 0.45), 59.3); for (const f of around(R(cu - 0.45, cu + 0.45, cv - 0.45, cv + 0.45))) { k.pane(B.white, f, 0, 0.9, 59.3, 59.9, 0); k.slab(B.white, f, [[0, 59.9], [0.15, 59.9], [0.08, 60.4]], -0.1, 0); k.slab(B.white, f, [[0.75, 59.9], [0.9, 59.9], [0.82, 60.4]], -0.1, 0); } k.lid(B.white, R(cu - 0.45, cu + 0.45, cv - 0.45, cv + 0.45), 59.9);
    d.pole(...Q(u1 + 0.35, v1 - 1.2), 50, 61.5);
  }
  // The long middle: windows of the Long Room, two balconies and the roof terrace.
  const v0 = -20.2, v1 = 13.6, f = F(9, v0, v1), L = f.long, low = bays(0.5, L - 0.5, 9).map((u, i) => d.hole(f, u, i === 4 ? 2.1 : 2.4, i === 4 ? 41.5 : 42.1, 45, { cols: 3, rows: 2, deep: 0.3, side: B.light }));
  k.wall(B.brick, f, 0, L, LOW, 45.6, 0, low); for (const h of low) d.dress(f, h, 0, { m: B.light, frame: 0.2, sill: h.y0 > 42 }); for (let i = 0; i <= 9; i++) d.pilaster(f, mix(0.8, L - 0.8, i / 9), 0.55, 41.4, 45.3, { out: 0.2, m: B.light, trim: B.light });
  const g = F(7.4, v0, v1), mid = bays(0.5, L - 0.5, 12).map((u) => d.hole(g, u, 1.4, 46.6, 48.6, { cols: 2, rows: 3, deep: 0.25, side: B.light })); k.wall(B.terra, g, 0, L, 45, 49.9, 0, mid); for (const h of mid) d.dress(g, h, 0, { m: B.light, frame: 0.16 }); for (let i = 0; i <= 12; i++) { const u = mix(0.5, L - 0.5, i / 12); k.block(B.light, g, u - 0.2, u + 0.2, 45.9, 49.2, 0, 0.2); for (let j = 0; j < 4; j++) k.block(B.light, g, u - 0.16, u + 0.16, 48.9 + j * 0.2, 49.5, 0.2, 0.6 + j * 0.5); }
  k.block(B.white, f, 0, L, 45.35, 45.75, -1.8, 3.6); { const p = moved(f, 3.55); rail(p, 0, L, 45.75, 1.05); for (let i = 0; i <= 8; i++) post(9 + 3.2, mix(v0 + 0.4, v1 - 0.4, i / 8), 41, 45.4, 0.08); } for (let i = 0; i < 3; i++) { k.block(B.grey, f, 0.4, L - 0.4, 45.7, 45.9 + (2 - i) * 0.35, 0.3 + i * 0.9, 1.2 + i * 0.9); k.block(B.seat, f, 0.6, L - 0.6, 45.9 + (2 - i) * 0.35, 46.3 + (2 - i) * 0.35, 0.45 + i * 0.9, 0.8 + i * 0.9); }
  k.block(B.white, g, 0, L, 49.6, 50.05, -1, 2.6); rail(moved(g, 2.55), 0, L, 50.05, 1.05); benches(9.4, 3.4, v0 + 0.1, v1 - 0.1, 50.05, 53);
  d.prism(B.teal, B.lead, R(-2.6, 0.8, v0, v1), 52.5, 55); { const r = (u, v, z) => [...Q(u, v), z]; k.block(B.white, F(4.6, v0, v1), 0, L, 54.85, 55.05, -0.2, 0); d.roof(B.lead, r(4.7, v0, 55.05), r(4.7, v1, 55.05), r(-2.8, v1, 55.9), r(-2.8, v0, 55.9)); d.face(B.white, [0, -1, 0], ...[[4.6, v0], [4.6, v1], [-2.8, v1], [-2.8, v0]].map(([u, v]) => { const [x, y] = Q(u, v); return [x, 54.9, -y]; })); const b = F(-2.8, v1, v0); k.pane(B.lead, b, 0, b.long, 52, 55.9, 0); } for (let i = 0; i <= 9; i++) post(4.2, mix(v0 + 0.3, v1 - 0.3, i / 9), 52.4, 54.95, 0.07);
  // The brick rooms behind, and the white annex to the north.
  const back = (u0, u1, a, b, top) => { const P = R(u0, u1, a, b); around(P).forEach((s) => { const n = max(1, Math.round(s.long / 3.4)); d.front(s, 0, s.long, LOW, top, [42, 46.4, 50].filter((y) => y < top - 2).map((y) => ({ y: [y, y + 1.9], w: 1.3, at: bays(0, s.long, n), cols: 2, rows: 4, sill: true, m: B.light })), { m: B.brick }); d.band(s, 0, s.long, top - 0.5, top, 0.2, B.light, [1, 1]); }); k.lid(B.lead, P, top); };
  back(-7.6, -2.5, -16, 13.2, 53.3); back(-15.3, -2.5, 13.2, 24.4, 53.9); back(-9.4, -2.5, -25, -16, 53.6); back(-13.8, -2.5, -33.5, -25, 53.2);
  { const P = R(-7.6, 7.4, 25, 33.8); around(P).forEach((s) => d.front(s, 0, s.long, LOW, 49.2, [[41.4, 2.6], [45.4, 2.6]].map(([y, h]) => ({ y: [y, y + h], w: 2.1, at: bays(0, s.long, Math.round(s.long / 2.6)), cols: 3, rows: 3, m: B.white })), { m: B.white })); d.slopes(B.slate, R(-8.4, 8.2, 24.6, 34.6), 49.2, R(-3.5, 3.3, 29.2, 29.8), 52.2); k.lid(B.slate, R(-3.5, 3.3, 29.2, 29.8), 52.2); }
  // The benches at the edge of the grass, behind a white fence.
  { const s = F(15.4, -29.5, 31), n = 5; for (let i = 0; i < n; i++) { const z = 40.3 + i * 0.25; k.block(B.grey, s, 0, s.long, 36, z, -(i + 1) * 0.95, -i * 0.95); k.block(B.seat, s, 0.3, s.long - 0.3, z, z + 0.42, -(i + 0.7) * 0.95, -(i + 0.25) * 0.95); } k.block(B.grey, s, 0, s.long, 36, 41.3, -6.4, -4.75); d.curb(B.white, s, 0, s.long, 41, 41.15, -0.02, 0.1); d.curb(B.white, s, 0, s.long, 40.3, 40.42, -0.02, 0.1); const m = Math.round(s.long / 0.5); for (let i = 0; i <= m; i++) { const u = mix(0.04, s.long - 0.04, i / m); k.block(B.white, s, u - 0.05, u + 0.05, 39.4, 41.25, 0, 0.06); } }
};

// ---------- The media centre ----------
// A plain shape on purpose, because the building is recent: a white shell with one flat front of glass, on two round towers. Its length, width and heights are from the scan.
const media = (d) => {
  const C = -1.9, SHELL = "paint #f0f1ef", at = (o, u, z) => [u, z, -(C + o)], N = 40;
  /** An oval ring around the shell, from its front (0) to its back (1). */
  const ring = (t, small = 1) => { const r = sqrt(max(0, 1 - t * t)) * small; return Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * PI, soft = (x) => Math.sign(x) * Math.abs(x) ** 0.6, z = 57.9 - 2.6 * t * t + 4.2 * r * soft(sin(a)); return [19.3 * r * soft(cos(a)), 88 + 20.1 * t + 0.43 * (62.1 - z) * (1 - t), z]; }); };
  const rings = Array.from({ length: 13 }, (_, i) => ring(min(0.999, sin((i / 12) * (PI / 2)))).map((p) => at(...p))), glass = ring(0, 0.93).map((p) => at(...p)), middle = at(0, 88 + 0.43 * 4.2, 57.9);
  for (let i = 0; i < 12; i++) for (let j = 0; j < N; j++) { const n = (j + 1) % N; d.k.s.quad(SHELL, rings[i + 1][j], rings[i][j], rings[i][n], rings[i + 1][n]); }
  { const end = rings[12], c = end.reduce((q, p) => q.map((v, i) => v + p[i] / N), [0, 0, 0]); end.forEach((p, i) => d.face(SHELL, [1, 0, 0], c, p, end[(i + 1) % N])); }
  smooth(d, SHELL);
  for (let j = 0; j < N; j++) { const n = (j + 1) % N; d.face(SHELL, [-1, 0, 0], rings[0][j], rings[0][n], glass[n], glass[j]); d.face("metal #46565e", [-1, 0, 0], middle, glass[j], glass[n]); }
  for (const g of [-1, 1]) d.k.turned("paint #e2e2da", 97.8, C + g * 6.45, [[3.6, 38.5], [3.6, 55]], 24);
};

// ---------- The stands, in a simple form ----------
const grand = stand([[-53.3, 62.2], [47.4, 62.3]], [[-53.2, 84.8], [47.4, 84.8]], { n: 14, ground: 41.2, lower: [0.01, 41.4, 0.45, 44.8], upper: [0.38, 49.3, 0.9, 55.2], roof: [[0.27, 59], [0.6, 60.2], [1, 59.4]] });
const warner = stand([[-80.8, 36], [-80.7, 39.3], [-79.4, 45.2], [-73.7, 53.5], [-67.6, 58.3], [-62.6, 60.7], [-54, 62]], [[-105, 41], [-101.2, 52], [-100.7, 67.5], [-97.8, 79.6], [-84.2, 84.4], [-70, 84.7], [-54, 84.8]], { n: 12, ground: 41.2, lower: [0.01, 41.4, 0.42, 44.6], upper: [0.36, 48.6, 0.88, 54.2], roof: [[0.3, 58.4], [0.65, 57.6], [1, 57.2]] });
const compton = stand([[57.3, 60.5], [64.3, 56.5], [71.1, 48.9], [75.4, 33.8], [75.4, 21.6]], [[71, 83], [90, 75.5], [105.5, 64.2], [111.8, 46], [111.8, 22]], { n: 12, ground: 41, lower: [0.01, 41.2, 0.5, 45], upper: [0.43, 53.8, 0.96, 61.4] });
const edrich = stand([[75.5, -25.3], [74.3, -31], [70.2, -41.2], [63.4, -51.2]], [[112.6, -25.3], [112.8, -41], [107.3, -64.2], [96, -80.6]], { n: 11, ground: 40.6, lower: [0.01, 40.8, 0.5, 44.6], upper: [0.43, 53.8, 0.96, 61.4] });
const mound = stand([[62.2, -52.5], [54.3, -60.6], [44.3, -65.6], [33.2, -67.8], [-11.9, -68.1]], [[84.4, -73.4], [67.5, -85.5], [52, -92.7], [41.3, -95.2], [-11.9, -95.6]], { n: 10, ground: 39.2, lower: [0.01, 39.4, 0.42, 43], upper: [0.36, 47.6, 0.86, 52.8], tents: [0.48, 1, 55.6, 59.4], wall: B.brick });
const tavern = stand([[-12.4, -68.1], [-55.5, -69.3], [-64.9, -68.4], [-76.5, -61.5], [-81, -55.3]], [[-12.4, -89.2], [-60.4, -89.9], [-80.1, -84.5], [-92.5, -75.2], [-99.8, -63.6]], { n: 13, ground: 39, lower: [0.01, 39.2, 0.4, 42.2], upper: [0.36, 47.4, 0.84, 51.3], roof: [[0.45, 54.6], [1, 54]] });
const allen = stand([[-84.2, -37.7], [-83.1, -47.8], [-81.6, -54.3]], [[-104.6, -36.2], [-103.9, -52.2], [-100.5, -62.4]], { n: 5, ground: 39.6, lower: [0.01, 39.8, 0.38, 42.2], upper: [0.34, 46, 0.82, 49.4], roof: [[0.4, 53], [0.95, 52]] });

const notes = "Plan and heights are from the Environment Agency's laser scan of 2020. The stand is kept simple because it is recent: rows of white seats, its roof line and its outline. Names and advertisements are left out.";
await landmark(pavilion, {
  zero: ZERO, turn: 37, building: "w429408675", id: "lords-pavilion", name: "Lord's Pavilion", at: [51.5295, -0.17275], notes: "Plan and heights are from the Environment Agency's laser scans. The front is estimated from photos. The rooms behind are simplified, and flags, names and advertisements are left out.",
  parts: [{ draw: media, building: "w224810338", id: "lords-media-centre", name: "Lord's Media Centre", ways: [[-1.9, 6.4], [12.2, 8.6], [-16, 8.6]].map(([v, wide]) => [wide, 11, [86, v], [110, v]]), notes: "A plain shape on purpose, because the building is recent and its design may still be protected: a shell, one flat front of glass and two round towers. Its outline and heights are from the Environment Agency's laser scan of 2020. Desks, rooms, stairs and names are left out." },
    ...[[grand, "w429408672", "Grand Stand"], [warner, "w429408677", "Warner Stand"], [compton, "w429408670", "Compton Stand"], [edrich, "w429408671", "Edrich Stand"], [mound, "w429408674", "Mound Stand"], [tavern, "w429408676", "Tavern Stand"], [allen, "w429408669", "Allen Stand"]].map(([draw, building, name]) => ({ draw, building, id: `lords-${name.toLowerCase().replaceAll(" ", "-")}`, name, notes }))],
});

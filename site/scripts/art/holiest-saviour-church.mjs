// The Church of the Holiest Saviour on Plac Zbawiciela in Warsaw: a white church with two slim towers under green copper spires, a gabled front, a transept and two domed chapels.
// The plan follows OpenStreetMap. Roofs and heights follow GUGiK's 0.5 m surface model of 2025.
// The front, windows, gables and spires are drawn by eye from Commons photos, so their sizes are close, not measured. Scaffolding stood round the towers in 2021 and is left out. Statues and carved scenes are left out too.
//   node site/scripts/art/holiest-saviour-church.mjs holiest-saviour-church.glb [--light]
// With --light it leaves out what nobody sees from far away.
import { church } from "./church.mjs";

const WHITE = "paint #e9e7e0", TRIM = "stone #d3c9b3", SAND = "stone #bfb196", GRAY = "stone #a39d90", COPPER = "copper #7cab95", DEEP = "copper #45665a", GLASS = "glass #37404a", DARK = "paint #34322f", GOLD = "gold #c69a45";
const LIGHT = process.argv.includes("--light"), { cos, sin, PI, max } = Math;
// u runs west along the front from its middle, d runs south into the church.
const c = church({ o: [467.7, -2291], t: [-1, 0], at: [467.7, -2316] }), { s, P, flat, left, right, front, back } = c;
const box = (m, u0, u1, d0, d1, y0, y1) => c.box(m, u0, u1, d0, d1, y0, y1), out = (wall, e) => (x, y) => wall(x, y, e);
const strip = (m, wall, x0, x1, y0, y1, e = 0.06) => (!LIGHT || Math.min(x1 - x0, y1 - y0) > 0.4) && flat(m, out(wall, e), [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
const K = LIGHT ? 4 : 10, oval = (m, wall, x, y, w, h, e) => flat(m, out(wall, e), Array.from({ length: K + 2 }, (_, i) => [x + (w / 2) * cos((i / (K / 2 + 1)) * PI), y + (h / 2) * sin((i / (K / 2 + 1)) * PI)]));
const arch = (m, wall, x, w, y0, y1, e = 0.06) => flat(m, out(wall, e), [[x - w / 2, y0], [x + w / 2, y0], ...Array.from({ length: K + 1 }, (_, i) => [x + (w / 2) * cos((i / K) * PI), y1 - w / 2 + (w / 2) * sin((i / K) * PI)])]);
/** A round-headed window in a stone frame, with glazing bars. */
const window = (wall, x, w, y0, y1, bars = 1) => {
  arch(TRIM, wall, x, w + 0.7, y0 - 0.35, y1 + 0.35, 0.05); arch(GLASS, wall, x, w, y0, y1, 0.09); if (LIGHT) return;
  for (let i = 1; i <= bars; i++) strip(DARK, wall, x - w / 2 + (w * i) / (bars + 1) - 0.05, x - w / 2 + (w * i) / (bars + 1) + 0.05, y0, y1 - w * 0.16, 0.13); for (let y = y0 + 1.1; y < y1 - w / 2; y += 1.1) strip(DARK, wall, x - w / 2, x + w / 2, y - 0.035, y + 0.035, 0.12);
};
const pane = (wall, x, y, w, h) => { oval(TRIM, wall, x, y, w + 0.6, h + 0.6, 0.06); oval(GLASS, wall, x, y, w, h, 0.1); };
/** The wall of a polygonal tower: `spin` is where it looks, 0 for the square and 90 for the west. */
const side = ([u, d], far, spin) => { const a = (spin * PI) / 180, n = [sin(a), -cos(a)], r = [cos(a), sin(a)]; return (x, y, o = 0) => P(u + n[0] * (far + o) + r[0] * x, d + n[1] * (far + o) + r[1] * x, y); };
const turned = (m, at, list, n = 16, off = 0) => c.turned(m, at, LIGHT && list.length > 4 ? list.filter((_, i) => i % 2 === 0 || i === list.length - 1) : list, LIGHT ? Math.min(n, 8) : n, off);
/** A block that runs round corners, for cornices: three steps that reach out. */
const cornice = (u0, u1, d0, d1, y, o = 0.6, m = TRIM) => { for (const [k, a, b] of LIGHT ? [[1, -0.5, 0.3]] : [[0.35, -0.6, -0.25], [0.65, -0.25, 0.05], [1, 0.05, 0.3]]) box(m, u0 - o * k, u1 + o * k, d0 - o * k, d1 + o * k, y + a, y + b); };
const urn = (u, d, y, h = 1.6, m = GRAY) => turned(m, [u, d], [[0.34, y], [0.34, y + h * 0.2], [0.14, y + h * 0.3], [0.38, y + h * 0.55], [0.3, y + h * 0.7], [0.08, y + h]], 8);
/** A stone pilaster with a foot and a head. */
const pilaster = (wall, x, w, y0, y1, m = TRIM, e = 0.14) => { strip(m, wall, x - w / 2, x + w / 2, y0, y1, e); if (LIGHT) return; strip(SAND, wall, x - w / 2 - 0.12, x + w / 2 + 0.12, y1 - 0.8, y1, e + 0.06); strip(SAND, wall, x - w / 2 - 0.1, x + w / 2 + 0.1, y0, y0 + 0.5, e + 0.05); };

// Nave and transept: tall white rooms under a cross of green roofs.
const N = 7.9, EAVE = 24, RIDGE = 30.6, T0 = 23, T1 = 36.6, TW = 18.8, TE = -19.2;
box(WHITE, -N, N, 1.5, 51, -2, EAVE); c.gable(COPPER, WHITE, -N, N, 1.5, 50.6, EAVE, RIDGE, 0.5); cornice(-N, N, 4, 50.6, EAVE - 0.4, 0.55);
box(WHITE, TE, TW, T0, T1, -2, EAVE); cornice(TE, TW, T0, T1, EAVE - 0.4, 0.6);
{ // The roof of the transept, with its ridge across the church.
  const m = (T0 + T1) / 2, lo = EAVE - 0.1, o = 0.5; s.quad(COPPER, P(TE + 0.8, T0 - o, lo), P(TW - 0.8, T0 - o, lo), P(TW - 0.8, m, RIDGE + 0.3), P(TE + 0.8, m, RIDGE + 0.3)); s.quad(COPPER, P(TW - 0.8, T1 + o, lo), P(TE + 0.8, T1 + o, lo), P(TE + 0.8, m, RIDGE + 0.3), P(TW - 0.8, m, RIDGE + 0.3));
}
box(DARK, -4.2, 4.2, 25.7, 33.9, 27, 31.4); { const y = 31.4, q = [P(-4.7, 25.2, y), P(4.7, 25.2, y), P(4.7, 34.4, y), P(-4.7, 34.4, y)], a = P(-1.4, 29.8, 34), b = P(1.4, 29.8, 34); s.quad(DEEP, q[0], q[1], b, a); s.tri(DEEP, q[1], q[2], b); s.quad(DEEP, q[2], q[3], a, b); s.tri(DEEP, q[3], q[0], a); } c.cross([0, 29.8], 34, 2.2);

/** A scrolled gable in three tiers, between two obelisks: half its width and top of each tier. `thick` runs into the church. */
const scroll = (spot, half, y, tiers, thick) => {
  let h0 = half, y0 = y;
  for (const [h, top] of tiers) {
    for (const k of [-1, 1]) { // The curl between this tier and the wider one below.
      const n = LIGHT ? 2 : 6, r = h0 - h, q = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (PI / 2); return [k * (h + r * (1 - sin(a))), y0 + (top - y0) * 0.8 * (1 - cos(a))]; });
      if (r > 0.3) for (let i = 0; i < n; i++) { const f = [[k * h, y0], q[i], q[i + 1]]; for (const [z, turn] of [[0, k > 0], [thick, k < 0]]) { const v = f.map(([x, e]) => spot(x, e, z)); s.tri(WHITE, ...(turn ? v : v.reverse())); } const e = [spot(...q[i], -0.12), spot(...q[i], thick + 0.12), spot(...q[i + 1], thick + 0.12), spot(...q[i + 1], -0.12)]; s.quad(TRIM, ...(k > 0 ? e : e.reverse())); }
    }
    slab(spot, WHITE, -h, h, 0, thick, y0, top); slab(spot, TRIM, -h - 0.35, h + 0.35, -0.35, thick + 0.35, top - 0.3, top + 0.15); h0 = h; y0 = top + 0.15;
  }
  return y0;
};
const slab = (spot, m, x0, x1, z0, z1, y0, y1) => { const q = (y) => [spot(x0, y, z0), spot(x1, y, z0), spot(x1, y, z1), spot(x0, y, z1)]; s.skin(m, [q(y0), q(y1)], { base: true }); };
const tip = (spot, h, y, up, thick) => { const a = [spot(-h, y, -0.2), spot(h, y, -0.2), spot(0, y + up, -0.2)], b = [spot(-h, y, thick + 0.2), spot(h, y, thick + 0.2), spot(0, y + up, thick + 0.2)]; s.tri(TRIM, ...a); s.tri(TRIM, b[1], b[0], b[2]); s.quad(TRIM, a[1], b[1], b[2], a[2]); s.quad(TRIM, b[0], a[0], a[2], b[2]); };
const onWall = (wall) => (x, y, z) => wall(x, y, -z);

// The ends of the transept, and the back: high gables over one great window.
for (const [wall, mid, half] of [[right(TW), (T0 + T1) / 2, 5.6], [left(TE), -(T0 + T1) / 2, 5.6], [back(51), 0, 6]]) {
  const at = (x, y, o = 0) => wall(mid + x, y, o), spot = onWall(at);
  const top = scroll(spot, half + 1, EAVE, [[half, 26.6], [half * 0.62, 30.8], [half * 0.3, 34]], 0.9); tip(spot, half * 0.3 + 0.2, top, 1.2, 0.9);
  for (const k of [-1, 1]) { const w = (x, y) => { const q = spot(x, y, 0.45); return q; }; for (const [x, y] of [[half + 0.4, 24.1], [half * 0.85, 26.7], [half * 0.5, 30.9]]) { const q = w(k * x, y); s.skin(GRAY, [[0.3, 0], [0.3, 0.4], [0.38, 0.9], [0.05, 1.9]].map(([r, e]) => Array.from({ length: 6 }, (_, i) => [q[0] + r * cos((i / 3) * PI), y + e, q[2] - r * sin((i / 3) * PI)])), { base: true }); } }
  arch(DARK, at, 0, 1.1, 27.4, 29.9, 0.05); for (const k of [-0.75, 0.75]) pilaster(at, k * half, 0.7, 24.2, 26.2);
  if (mid) { window(at, 0, 3.4, 13.8, 21.4, 2); for (const x of [-5.6, -3.6, 3.6, 5.6]) pilaster(at, x, 0.95, 12.9, 23); strip(TRIM, at, -6.7, 6.7, 11.9, 12.5, 0.3); }
  else { for (const x of [-4.6, 4.6]) pilaster(at, x, 1, 1.2, 23); window(at, 0, 2.6, 14, 21); }
}
for (const d of [12.5, 18.5, 41, 46.5]) { window(right(N), d, 2.5, 14.3, 21); window(left(-N), -d, 2.5, 14.3, 21); }
for (const u of [11.6, 16]) for (const k of [-1, 1]) { window(front(T0), k * u, 2.3, 14.3, 21); window(back(T1), k * u, 2.3, 14.3, 21); }

// Aisles along the nave: low white walls under flat roofs, with a stone foot.
for (const k of [-1, 1]) {
  const span = (a, b) => (k > 0 ? [a, b] : [-b, -a]);
  box(WHITE, ...span(N, 13.6), 12.5, T0, -2, 12.4); cornice(...span(N, 13.6), 12.5, T0, 12.3, 0.45); box(COPPER, ...span(N, 13.2), 13, T0, 12.6, 13.4);
  box(WHITE, ...span(N, 14.5), T1, 48.3, -2, 12.4); cornice(...span(N, 14.5), T1, 48.3, 12.3, 0.45); box(COPPER, ...span(N, 14), T1, 47.8, 12.6, 13.4);
  const wall = k > 0 ? right(13.6) : left(-13.6), far = k > 0 ? right(14.5) : left(-14.5);
  for (const d of [17.8]) window(wall, k * d, 1.5, 4, 8.6); window(far, k * 46.4, 1.5, 4, 8.6);
  for (const u of [10.6]) window(back(48.3), k * u, 1.5, 4, 8.6);
  // A square chapel with a green dome and a lantern.
  const C = [k * 18, 40], [a, b] = span(13.2, 22.6); box(WHITE, a, b, 35.3, 44.8, -2, 12.2); box(GRAY, a - 0.12, b + 0.12, 35.2, 44.9, -2, 1.3); cornice(a, b, 35.3, 44.8, 12.1, 0.6);
  turned(WHITE, C, [[4.6, 12.3], [4.6, 14.4]], 24); turned(TRIM, C, [[4.9, 14.4], [4.9, 14.75]], 24);
  for (const [spin] of [[0], [90], [180], [270]]) { const w = side(C, 4.35, spin); flat(WHITE, out(w, 0.1), [[-1.7, 12.4], [1.7, 12.4], ...Array.from({ length: 7 }, (_, i) => [1.7 * cos((i / 6) * PI), 14.4 + 1.7 * sin((i / 6) * PI)])]); pane(out(w, 0.12), 0, 14.3, 1.5, 2); }
  turned(COPPER, C, [[4.7, 14.7], [4.6, 15.8], [4.2, 17], [3.5, 18.1], [2.5, 18.9], [1.5, 19.3]], 24); turned(SAND, C, [[1.7, 19.2], [1.7, 19.7], [1.25, 19.8], [1.25, 22.2], [1.7, 22.4], [1.7, 22.8]], 12);
  if (!LIGHT) for (let i = 0; i < 6; i++) arch(DARK, side(C, 1.21, i * 60), 0, 0.6, 20, 21.9, 0.06);
  turned(COPPER, C, [[1.5, 22.8], [1.1, 23.4], [0.5, 23.8], [0.3, 24.6], [0.5, 25], [0.12, 25.6], [0.1, 27]], 8); c.cross(C, 27, 1.1);
  for (const [w, x0, x1] of [[k > 0 ? right(b) : left(a), k > 0 ? 35.3 : -44.8, k > 0 ? 44.8 : -35.3], [back(44.8), k > 0 ? -b : -b, k > 0 ? -a : -a]]) { for (const x of [x0 + 0.8, x1 - 0.8]) pilaster(w, x, 1.1, 1.3, 11.3, SAND); strip(TRIM, w, x0 + 2.2, x1 - 2.2, 3.4, 3.7, 0.1); pane(w, (x0 + x1) / 2, 8, 1.4, 2); }

  // The tower: an eight-sided shaft that narrows in steps, then the spire.
  const A = [k > 0 ? 9.7 : -9.8, 8.9], R = (r) => r / cos(PI / 8), ring = (m, list) => turned(m, A, list.map(([r, y]) => [R(r), y]), 8, 0.5);
  ring(GRAY, [[5.1, -2], [5.1, 1.4]]); ring(WHITE, [[4.9, 1.4], [4.9, 11.6]]); ring(TRIM, [[5.3, 11.5], [5.5, 12.2]]); ring(WHITE, [[4.6, 12.2], [4.6, 23.8]]); ring(TRIM, [[4.8, 23.5], [5.2, 24.1], [5.2, 24.5]]);
  ring(WHITE, [[3.7, 24.4], [3.7, 31]]); ring(TRIM, [[3.9, 30.6], [4.4, 31.2], [4.4, 31.6]]); ring(WHITE, [[3.4, 31.6], [3.4, 41.2]]); ring(TRIM, [[3.55, 40.6], [4.1, 41.6], [4.1, 42.1]]); ring(WHITE, [[3.55, 33.1], [3.55, 33.4]]);
  for (let i = 0; i < 8; i++) {
    const spin = i * 45, w1 = side(A, 4.6, spin), w2 = side(A, 3.7, spin), w3 = side(A, 3.4, spin);
    if (i % 2 === 0) arch(DARK, w1, 0, 0.95, 15.6, 18.6, 0.06); if (!LIGHT) { strip(TRIM, w1, -1.8, 1.8, 13, 13.25, 0.1); arch(TRIM, w2, 0, 2.3, 25.7, 30, 0.05); }
    arch(DARK, w2, 0, 0.8, 25.8, 28, 0.09); arch(DARK, w3, 0, 1.25, 34, 38, 0.07); if (!LIGHT) { for (let y = 34.4; y < 37.4; y += 0.5) strip(GRAY, w3, -0.55, 0.55, y, y + 0.14, 0.1); oval(DARK, w3, 0, 39.3, 0.8, 0.8, 0.07); arch(TRIM, w3, 0, 1.75, 33.7, 38.3, 0.04); }
    const a = ((i + 0.5) / 4) * PI, at = (r) => [A[0] + r * cos(a), A[1] + r * sin(a)];
    if (!LIGHT) { turned(SAND, at(R(3.85)), [[0.42, 24.5], [0.42, 25.6], [0.33, 25.7], [0.3, 29.7], [0.46, 30.1], [0.46, 30.7]], 8); turned(TRIM, at(R(3.55)), [[0.3, 33.4], [0.24, 40.6]], 6); for (const h of [-0.5, 0.5]) strip(TRIM, side(A, 4.9, spin), h * 3 - 0.12, h * 3 + 0.12, 24.5, 25.5, 0.2); urn(...at(R(3.75)), 31.6, 1.8); }
    turned(SAND, at(R(3.5)), [[0.42, 42.1], [0.42, 43.6], [0.55, 43.8], [0.2, 44.4], [0.3, 44.9], [0.06, 46.4]], 6);
  }
  ring(DEEP, [[2.75, 42.1], [2.55, 43], [1.85, 51], [1.9, 51.6], [2.5, 52.3], [2.55, 53]]); ring(COPPER, [[0.85, 53], [0.85, 57.4]]); ring(DEEP, [[1.75, 57], [1.8, 57.4], [1.1, 58.2]]);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 4) * PI, q = [A[0] + 1.5 * cos(a), A[1] + 1.5 * sin(a)]; if (!LIGHT || i % 2) turned(COPPER, q, [[0.17, 53], [0.17, 57.4], [0.3, 57.6], [0.05, 59.2]], 5); }
  ring(COPPER, [[0.85, 58], [0.75, 60.6], [1.05, 61], [0.5, 61.9], [0.4, 63.4], [0.62, 63.8], [0.2, 64.8], [0.1, 67.4]]); c.ball(A, 67.3, 0.3); c.cross(A, 67.4, 2.1);
}

// The front between the towers: a lower order with a pillared porch, a tall window above it, and a gable in tiers.
const f0 = front(0), F = -2.2, f = front(F), W = 7.4;
box(WHITE, -W, W, F, 3, -2, 11.8); box(GRAY, -W - 0.1, W + 0.1, F - 0.12, 3, -2, 1.4); cornice(-W, W, F, 2, 11.8, 0.6); box(WHITE, -W, W, -1.4, 3, 12, 23.8); cornice(-W, W, -1.4, 2, 23.9, 0.7);
for (const k of [-1, 1]) { // Round chapels in the corners beside the towers, each under half a green dome.
  const q = [k * 9.2, 1.6]; turned(WHITE, q, [[4.1, -2], [4.1, 9.6]], 24); turned(GRAY, q, [[4.2, -2], [4.2, 1.4]], 24); turned(TRIM, q, [[4.25, 9.4], [4.5, 9.9], [4.5, 10.2]], 24); turned(COPPER, q, [[4.2, 10.1], [3.9, 11.2], [3, 12.3], [1.6, 13], [0.3, 13.2]], 24);
  window(side(q, 4.05, k * 25), 0, 0.9, 3.4, 6, 0); pane(side(q, 4.05, k * 25), 0, 8, 0.8, 0.8); pane(f, k * 5.7, 8.2, 1.3, 1.9); arch(TRIM, f, k * 5.7, 1.7, 2.2, 6.2, 0.06); arch(GRAY, f, k * 5.7, 1.2, 2.5, 5.9, 0.1);
  for (const x of [4.2, 7]) { const at = [k * x, F - 0.45]; turned(TRIM, at, [[0.5, 1.4], [0.5, 1.9], [0.4, 2], [0.36, 9.8], [0.56, 10.4], [0.56, 11.1]], 12); box(GRAY, at[0] - 0.55, at[0] + 0.55, F - 1, F, -2, 1.4); }
  for (const x of [3.3, 4.9]) { const at = [k * x, -1.95]; turned(TRIM, at, [[0.52, 13.4], [0.52, 14.2], [0.42, 14.3], [0.46, 16], [0.36, 21.2], [0.55, 21.9], [0.55, 22.7]], 12); } box(SAND, k * 4.1 - 1.5, k * 4.1 + 1.5, -2.5, -1.4, 12.3, 13.4); box(TRIM, k * 4.1 - 1.5, k * 4.1 + 1.5, -2.5, -1.4, 22.7, 24.4);
  // The porch: gray pillars under a pediment.
  for (const [x, z] of [[2.3, F - 2.1], [2.3, F - 0.6]]) { turned("stone #6f6d6c", [k * x, z], [[0.62, 1.4], [0.62, 1.9], [0.5, 2], [0.45, 9.4], [0.7, 10.1], [0.7, 10.5]], 14); box(GRAY, k * x - 0.75, k * x + 0.75, z - 0.75, z + 0.75, -2, 1.4); }
  urn(k * 5.6, -0.6, 25.6, 2.2); if (!LIGHT) for (let i = 0; i < 6; i++) turned(TRIM, [k * (0.35 + i * 0.45), -1.7], [[0.12, 24.4], [0.17, 24.8], [0.1, 25.3]], 5);
}
box(TRIM, -3.1, 3.1, F - 2.9, F, 10.5, 11.7); { const y = 11.7, a = P(-3.6, F - 3.2, y), b = P(3.6, F - 3.2, y), m = P(0, F - 3.2, 14), a2 = P(-3.6, -1.4, y), b2 = P(3.6, -1.4, y), m2 = P(0, -1.4, 14); s.tri(TRIM, a, b, m); s.quad(GRAY, b, b2, m2, m); s.quad(GRAY, a2, a, m, m2); s.quad(TRIM, a2, b2, b, a); }
if (!LIGHT) flat(WHITE, front(F - 3.2), [[-2.5, 12], [2.5, 12], [0, 13.5]].map(([x, y]) => [x, y])); arch(SAND, f, 0, 3, 1.2, 9.6, 0.07); arch(GRAY, f, 0, 2.4, 1.2, 9.2, 0.1); strip(DARK, f, -1.2, 1.2, 0.8, 6.4, 0.14); strip(TRIM, f, -1.4, 1.4, 6.4, 6.8, 0.2); if (!LIGHT) strip(GRAY, f, -0.05, 0.05, 0.8, 6.4, 0.18);
for (const [i, d] of [[0, 3.6], [1, 3.1], [2, 2.6]]) box(GRAY, -3.6 + i * 0.3, 3.6 - i * 0.3, F - d, F, -2, 0.25 + i * 0.25);
const u = front(-1.4); window(u, 0, 3.6, 13.8, 21.2, 2); strip(TRIM, u, -1.8, 1.8, 17.2, 17.5, 0.14); box(TRIM, -3, 3, -1.95, -1.4, 25.2, 25.5);
{ const spot = (x, y, z) => P(x, -0.9 + z, y), top = scroll(spot, 6.6, 24.2, [[5.2, 28], [4.3, 31.4], [1.7, 35]], 1.4), g = front(-0.9); tip(spot, 1.9, top, 1.5, 1.4); c.cross([0, -0.2], top + 1.4, 2.1);
  arch(DARK, g, 0, 1.2, 25.4, 28.2, 0.07); arch(DARK, g, 0, 1.1, 32, 34.4, 0.07); for (const x of [-3.9, -2.2, 2.2, 3.9]) { pilaster(g, x, 0.55, 28.3, 31); pilaster(g, x, 0.65, 24.5, 27.6); } for (const k of [-1, 1]) { pilaster(g, k * 1.2, 0.4, 31.7, 34.6); urn(k * 3.2, -0.2, 31.6, 2.4); urn(k * 4.9, -0.2, 28.1, 1.7); } }

if (process.argv[2] === "--at") console.log(c.where); else c.save(process.argv[2] ?? "holiest-saviour-church.glb");

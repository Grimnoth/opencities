// Umeda Sky Building: two towers of blue mirror glass, joined at the top by a square garden with a round opening.
import { rect, round, shape } from "./tools.mjs";
import { block, chance, cos, curtain, edges, flat, floor, holes, lattice, max, near, pane, PI, abs, pieces, port, side, sin, slab, up } from "./osaka-umeda-parts.mjs";

/** A flat face with a round hole. `r` is the hole. Faces up or down. */
function around(s, m, half, r, y, down = false, n = 64) { const out = (a) => { const c = cos(a), d = sin(a), k = half / max(abs(c), abs(d)); return [c * k, y, -d * k]; }, inn = (a) => [r * cos(a), y, -r * sin(a)]; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI, q = [inn(a), out(a), out(b), inn(b)]; s.quad(m, ...(down ? q.reverse() : q)); } }

export function sky() {
  const s = shape(), DARK = "glass #2f4468", MID = "glass #3b5480", DIM = "glass #26375a", PALE = "glass #5674a0", SOFT = "glass #6b8ab4", LINE = "metal #22314d", THIN = "metal #7c93b4", WHITE = "concrete #dcddda", GREY = "concrete #b9bdbe", WIN = "glass #2d3d50", STEEL = "metal #a9b1b4", FRAME = "metal #58636a", CAR = "glass #5b6d7c", FLOOR = "stone #8d9498", GOLD = "lamp #f1ddb0", LEAF = "leaf #6a8a50";
  const base = 150, half = 27, n = 64;
  const gridded = (w, y0, y1) => { for (let y = y0 + 3; y < y1 - 0.5; y += 3) pane(s, GREY, w, 0, w.l, y, y + 0.1, 0.05); for (let t = 3; t < w.l - 0.5; t += 3) pane(s, GREY, w, t, t + 0.1, y0, y1, 0.05); };
  const white = (r, y0, y1, o) => { block(s, WHITE, r, y0, y1, o); for (const w of edges(r)) if (w.l > 4) gridded(w, y0, y1); };
  for (const e of [-1, 1]) {
    // One tower, 27 by 54 m. Glass to the top, a paler sky-colored part above floor 28 or so.
    const X = (a, b) => (e < 0 ? [-27 - b, -27 - a] : [27 + a, 27 + b]), at = (a, b, z0, z1) => { const [u, v] = X(a, b); return flat(u, z0, v, z1); };
    const body = at(0, 27, -half, half), outer = edges(body)[e < 0 ? 3 : 1]; block(s, DARK, body, 0, 112); block(s, PALE, body, 112, 148);
    for (const w of edges(body)) { curtain(s, w, 9, 112, { floor: 4, pitch: 2.7, tints: [MID, DIM, MID], share: 0.42, line: LINE, thick: 0.3, post: LINE, wide: 0.14 }); curtain(s, w, 112, 148, { floor: 4, pitch: 2.7, tints: [SOFT, MID], share: 0.35, line: THIN, thick: 0.24, post: THIN, wide: 0.12 }); }
    // The white crown. At both ends it climbs in steps with rows of square windows, with a low middle where the window cranes stand.
    for (const f of [-1, 1]) {
      const z = (a, b) => (f < 0 ? [-b, -a] : [a, b]), step = (a, b, za, zb, y0, y1, rows = 0) => { const [z0, z1] = z(za, zb), r = at(a, b, z0, z1); white(r, y0, y1); for (const w of edges(r)) for (let k = 0; k < rows; k++) { const c = floor(w.l / 3); for (let i = 0; i < c; i++) pane(s, WIN, w, (w.l / c) * (i + 0.5) - 0.95, (w.l / c) * (i + 0.5) + 0.95, y0 + 1 + k * 3.4, y0 + 3.1 + k * 3.4, 0.1); } };
      step(0, 27, 11, 27, 148, 155.4, 2); step(0, 27, 11, 24, 155.4, 158); step(0, 27, 11, 21, 158, 161); step(0, 25.5, 11, 18, 161, 164.6); step(2, 24, 11, 15.5, 164.6, 168.4);
      // Scalloped caps on the parapet.
      for (let t = 3; t < 27; t += 6) { const [u, v] = X(t - 2.4, t + 2.4), z1 = f * 26.6, ring = Array.from({ length: 9 }, (_, k) => [mix2(u, v, k / 8), 155.4 + 1.5 * sin((k / 8) * PI)]); for (let k = 0; k < 8; k++) { const [a, b] = [ring[k], ring[k + 1]], q = [[a[0], 155.4, z1], [b[0], 155.4, z1], [b[0], b[1], z1], [a[0], a[1], z1]].filter((p, i, l) => i < 2 || p[1] > 155.41 || l.length); if (a[1] > 155.42 && b[1] > 155.42) { s.quad(WHITE, ...(f > 0 ? q : [...q].reverse())); s.quad(WHITE, ...(f > 0 ? [...q].reverse() : q)); } } }
    }
    white(at(0, 27, -11, 11), 148, 154.4); { const w = edges(at(0, 27, -11, 11))[e < 0 ? 3 : 1]; holes(s, WIN, w, 149, 154, { floor: 4.4, pitch: 3.4, wide: 2, tall: 2 }); }
    for (const z of [-6, 6]) { const [u, v] = X(8, 22); lattice(s, STEEL, (u + v) / 2, z, 2.6, 154.4, 160, 2.8, 0.2); s.bar(STEEL, [u, 160.4, z], [v + (e > 0 ? 5 : -0), 160.4, z], 0.5, 0.8); } { const [u, v] = X(4, 24); s.bar(STEEL, [(u + v) / 2, 158.6, -10], [(u + v) / 2, 158.6, 10], 0.6, 0.9); s.box(WHITE, (u + v) / 2, 0, 5, 4, 154.4, 157.6); }
    // One column of windows climbs beside each inner corner, wide white below and bare glass above.
    for (const [z, h] of [[half, e < 0 ? 82 : 104], [-half, e < 0 ? 104 : 82]]) { const x = e * 30.4, f = z > 0 ? 1 : -1, r = flat(x - 3.4, z > 0 ? z - 0.6 : z - 1.1, x + 3.4, z > 0 ? z + 1.1 : z + 0.6); block(s, WHITE, r, 0, h); const w = side(...(f > 0 ? [[x - 3.4, z + 1.1], [x + 3.4, z + 1.1]] : [[x + 3.4, z - 1.1], [x - 3.4, z - 1.1]])); for (let y = 12; y < 146; y += 4) { const o = y < h - 3 ? 0.1 : -0.98; if (y < h - 3) pane(s, WIN, w, 1.9, 4.9, y, y + 2, o); else pane(s, chance(y, z, e) < 0.35 ? GOLD : SOFT, w, 1.9, 4.9, y, y + 1.9, o); } }
    // The inner side: a white wall with square windows below, a taller white fin, five portholes, and a white grid high up beside the opening.
    const face = e < 0 ? side([-27, half], [-27, -half]) : side([27, -half], [27, half]); // seen from the space between the towers
    const wall = (a, b, y0, y1, deep, pitch = 0) => { slab(s, WHITE, face, a, b, y0, y1, deep); const w = { l: b - a, at: (t, y, o) => face.at(a + t, y, deep + o) }; if (pitch) holes(s, WIN, w, max(y0, 10), y1 - 1, { floor: 4, pitch, wide: 1.6, tall: 1.6, edge: 0.6 }); };
    wall(3, 12, 0, 62, 1.6, 3); wall(12, 15.5, 0, 100, 3.2); wall(15.5, 24, 0, 41, 2.4, 2.8); wall(15.5, 24, 41, 46, 2.4); wall(24, 40, 0, 27, 3, 3.2); wall(36, 40, 27, 74, 2); wall(43, 50, 0, 70, 1.4, 3); wall(19, 31, 92, 124, 1, 3); for (let i = 0; i < 5; i++) port(s, WIN, face, 17.2 + i * 1.35, 43.4, 0.5, 2.52);
    // The outer side: a dark band with a white balcony of round windows.
    const t0 = e > 0 ? 5 : 34; pane(s, "metal #1d2733", outer, t0 - 1, t0 + 15, 102, 106.4, 0.14); slab(s, WHITE, outer, t0 + 7, t0 + 15.4, 102.4, 106, 1); for (let i = 0; i < 3; i++) port(s, WIN, outer, t0 + 9 + i * 2.1, 104.2, 0.75, 1.06, 16);
    // The foot: a white building of three floors around the tower, on round-cornered columns, with a glass hall on the inner corner.
    const foot = at(-4, 30, -31, 31); white(foot, 7, 13.4, { base: true }); for (const w of edges(foot)) { holes(s, WIN, w, 7.6, 13, { floor: 5, pitch: 3.6, wide: 2.2, tall: 2.6 }); for (let t = 0.8; t < w.l; t += 5.2) { const p = w.at(t, 0, -0.8); s.skin(WHITE, [round(0.62, 0, 8, p[0], p[2]), round(0.62, 7, 8, p[0], p[2])]); } } block(s, CAR, at(-1, 27.4, -28, 28), 0, 7); for (const w of edges(at(-1, 27.4, -28, 28))) pane(s, GOLD, w, 1, w.l - 1, 5.4, 6, 0.08);
    white(at(-7, 6, e * 24 - 5, e * 24 + 5), 5.4, 9, { base: true }); block(s, SOFT, at(-6.4, 5, e * 24 - 4.4, e * 24 + 4.4), 0, 5.4);
  }
  // The garden: a 54 m square block. The hole is about 28 m wide at the bottom, with a sloped ring round it.
  const face = edges(flat(-27, -27, 27, 27)), low = 14, rim = 16;
  around(s, GREY, 27, rim, base, true); for (let q = -24; q <= 24; q += 3) for (const [a, b] of [[[q, -27], [q, 27]], [[-27, q], [27, q]]]) { const k = abs(q) < rim ? Math.sqrt(rim * rim - q * q) : 0, bits = k ? [[-27, -k], [k, 27]] : [[-27, 27]]; for (const [u, v] of bits) s.bar(STEEL, a[0] === b[0] ? [q, base - 0.04, u] : [u, base - 0.04, q], a[0] === b[0] ? [q, base - 0.04, v] : [v, base - 0.04, q], 0.12, 0.08); }
  const ringed = (r0, y0, r1, y1, m, inward = true) => { const a = round(r0, y0, n), b = round(r1, y1, n); a.forEach((p, k) => { const q = (k + 1) % n; inward ? s.quad(m, a[q], p, b[k], b[q]) : s.quad(m, p, a[q], b[q], b[k]); }); };
  ringed(rim, base, low, base + 0.9, WHITE); around(s, WHITE, 27, 17.5, 167); ringed(low, base + 0.9, low + 0.4, base + 4, GREY);
  // Inside the hole, from the bottom: grey panels, three rows of narrow blue mirrors, grey panels, and the glazed walk.
  ringed(low + 0.4, base + 4, low + 1, base + 11.4, SOFT); for (let j = 0; j < 4; j++) ringed(low + 0.36 + j * 0.2, base + 4 + j * 2.45, low + 0.38 + j * 0.2, base + 4.24 + j * 2.45, WHITE); for (let k = 0; k < n * 2; k++) { const a = (k / n) * PI, p = (r, y) => [r * cos(a), y, -r * sin(a)]; if (k > 84 && k < 112) { if (k % 4 === 0) s.bar(WIN, p(low + 0.2, base + 7), p(low + 0.2, base + 8.6), 1.3, 0.1); continue; } s.bar(THIN, p(low + 0.36, base + 4.1), p(low + 0.92, base + 11.3), 0.1); }
  ringed(low + 1, base + 11.4, low + 1.6, base + 14.4, GREY); ringed(low + 1.6, base + 14.4, 17.5, 167, WHITE);
  for (const [i, w] of face.entries()) if (i % 2 === 0) {
    pane(s, WHITE, w, 0, 54, base, 167, 0); gridded(w, base, 167);
    // A long bay of twelve blue windows over a row of twelve portholes.
    slab(s, WHITE, w, 7, 47, 159, 165.4, 1.8); pane(s, WIN, w, 8, 46, 160, 164.4, 1.86); for (let k = 0; k < 12; k++) { const t = 9.2 + k * 3.02; pane(s, SOFT, w, t, t + 2.4, 160.5, 163.9, 1.92); pane(s, WHITE, w, t, t + 2.4, 162.1, 162.3, 1.96); }
    slab(s, GREY, w, 8.5, 45.5, 153.4, 157.6, 0.9); for (let k = 0; k < 12; k++) port(s, GOLD, w, 10.4 + k * 3.02, 155.5, 1.15, 0.98, 14);
  }
  for (const i of [1, 3]) { pane(s, WHITE, face[i], 0, 54, 148, 167, 0.02); gridded(face[i], 148, 167); }
  // White struts hold the garden from both towers: three straight ones and a zigzag on each side.
  for (const e of [-1, 1]) for (const f of [-1, 1]) { if (e * f < 0) for (const z of [9, 14, 19]) s.bar(WHITE, [e * 27, 143, f * z], [e * 17.5, 149.6, f * z], 1.1, 1.3); else for (let k = 0; k < 6; k++) s.bar(WHITE, [e * (k % 2 ? 21 : 27), k % 2 ? 149.4 : 143.5, f * (6 + k * 3)], [e * (k % 2 ? 27 : 21), k % 2 ? 143.5 : 149.4, f * (9 + k * 3)], 0.9, 1); }
  // The open walk on the roof.
  ringed(23, 167, 23, 170.4, WHITE, false); ringed(17.5, 167, 17.5, 170.4, WHITE); { const c = (r, k, y) => [r * cos((k / n) * 2 * PI), y, -r * sin((k / n) * 2 * PI)]; for (let i = 0; i < n; i++) { s.quad(FLOOR, c(17.5, i, 170.4), c(23, i, 170.4), c(23, i + 1, 170.4), c(17.5, i + 1, 170.4)); for (const r of [17.7, 22.8]) { s.bar(FRAME, c(r, i, 171.6), c(r, i + 1, 171.6), 0.14); if (i % 2 === 0) s.bar(FRAME, c(r, i, 170.4), c(r, i, 171.6), 0.12); } } }
  white(flat(-27, -4.5, -20.5, 4.5), 167, 173); white(flat(20.5, -4.5, 27, 4.5), 167, 172);
  // The main lift shaft stands free by the west tower and carries a white landing. Two escalators spread from it like a V and end on two sides of the opening.
  const lift = [-16, -18]; lattice(s, STEEL, ...lift, 5.4, 0.1, 126, 4, 0.34); s.box(CAR, ...lift, 3, 3, 0, 126); s.box(WHITE, ...lift, 9, 9, 0, 12); for (const y of [40, 66, 92]) { s.bar(FRAME, [-27, y, -14], [-18, y - 5, -16], 0.7); s.bar(FRAME, [-27, y, -22], [-18, y - 5, -20], 0.7); s.bar(FRAME, [-27, y, -14], [-18, y, -16], 0.5); }
  white(flat(-27, -24, -12, -9), 126, 131.4, { base: true }); white(flat(-20, -23, -11, -14), 131.4, 144); holes(s, WIN, edges(flat(-20, -23, -11, -14))[1], 132, 143, { floor: 4, pitch: 3, wide: 1.4, tall: 1.4 }); s.box(SOFT, -21, -9.4, 9, 1, 127, 130.6);
  for (const [a, b] of [[[-17.5, 130.6, -8.6], [6.9, 153, 12.5]], [[-14.2, 130.6, -13], [12.8, 153, -3.7]]]) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), g = Math.hypot(d[0], d[2]), u = d.map((v) => v / l), r = [-d[2] / g, 0, d[0] / g], v = [r[1] * u[2] - r[2] * u[1], r[2] * u[0] - r[0] * u[2], r[0] * u[1] - r[1] * u[0]], p = (t, x, y) => a.map((q, i) => q + d[i] * t + r[i] * x + v[i] * y), bays = 11;
    // The glass tube with a round top and pale hoops, inside a box of light steel.
    const tube = (t, k) => [[-1.25, -1], [1.25, -1], [1.25, 0.35], [0.95, 1.1], [0.35, 1.45], [-0.35, 1.45], [-0.95, 1.1], [-1.25, 0.35]].map(([x, y]) => p(t, x * k, y * k)); for (let i = 0; i < 8; i++) { const q0 = tube(0, 1), q1 = tube(1, 1), j = (i + 1) % 8; s.quad(i === 0 ? WHITE : CAR, q0[i], q0[j], q1[j], q1[i]); s.quad(i === 0 ? WHITE : CAR, q1[i], q1[j], q0[j], q0[i]); }
    for (let k = 1; k < 34; k++) { const q = tube(k / 34, 1.05); for (let i = 1; i < 7; i++) s.bar(GREY, q[i], q[i + 1], 0.13); }
    for (const x of [-1.9, 1.9]) for (const y of [-1.7, 2]) s.bar(STEEL, p(0, x, y), p(1, x, y), 0.34); for (let i = 0; i <= bays; i++) { const t = i / bays, o = min1((i + 1) / bays); for (const x of [-1.9, 1.9]) { s.bar(STEEL, p(t, x, -1.7), p(t, x, 2), 0.2); if (i < bays) { s.bar(STEEL, p(t, x, -1.7), p(o, x, 2), 0.16); s.bar(STEEL, p(t, x, 2), p(o, x, -1.7), 0.16); } } for (const y of [-1.7, 2]) s.bar(STEEL, p(t, -1.9, y), p(t, 1.9, y), 0.2); }
    // Each one ends in a square grey box on the ring.
    const end = p(1, 0, 0), far = Math.hypot(b[0], b[2]), o = [b[0] / far, 0, b[2] / far]; s.bar(GREY, [end[0], 153.6, end[2]], [end[0] + o[0] * 3.4, 153.6, end[2] + o[2] * 3.4], 4.6, 4.8);
  }
  // The arched bridge between the towers, and the second shaft with its short stair to the east tower.
  const arch = (x) => 86 + 4 * (1 - (x / 27) ** 2); for (let i = 0; i < 18; i++) { const x = -27 + i * 3, y = x + 3; s.bar(GREY, [x, arch(x) - 1.5, 0], [y, arch(y) - 1.5, 0], 3.4, 0.6); s.bar(CAR, [x, arch(x) - 0.3, 0], [y, arch(y) - 0.3, 0], 2.4, 1.8); for (const z of [-1.9, 1.9]) { for (const h of [-2, 2]) s.bar(STEEL, [x, arch(x) + h, z], [y, arch(y) + h, z], 0.34); s.bar(STEEL, [x, arch(x) - 2, z], [y, arch(y) + 2, z], 0.2); s.bar(STEEL, [x, arch(x) + 2, z], [y, arch(y) - 2, z], 0.2); s.bar(STEEL, [x, arch(x) - 2, z], [x, arch(x) + 2, z], 0.2); } s.bar(STEEL, [x, arch(x) + 2, -1.9], [x, arch(x) + 2, 1.9], 0.18); }
  lattice(s, STEEL, 14, 9, 5, 22, 94, 4, 0.32); s.box(CAR, 14, 9, 2.6, 2.6, 22, 92); s.box(WHITE, 15, 11, 9, 9, 0, 22); s.box(GREY, 14, 9, 5.6, 5.6, 93.4, 94.2); s.bar(FRAME, [16.4, 94.6, 9], [27, 103, 12], 1.8, 0.5); for (const y of [30, 60]) s.bar(FRAME, [16, y, 9], [27, y + 4, 9], 0.6);
  // The square between the towers.
  for (const [x, z] of [[-6, 22], [5, 26], [8, -20], [-4, -25]]) { s.skin(GREY, [round(2, 0, 12, x, z), round(2, 0.7, 12, x, z)]); s.skin(LEAF, [round(1.7, 0.7, 10, x, z), round(1.2, 2.2, 10, x, z)]); }
  return s;
}
const mix2 = (a, b, t) => a + (b - a) * t, min1 = (v) => Math.min(1, v);

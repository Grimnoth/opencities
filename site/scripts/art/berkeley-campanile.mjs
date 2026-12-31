// The Campanile (Sather Tower) at UC Berkeley: the tapering granite shaft with its clocks, the open belfry, and the marble spire between four obelisks.
// Every size is read from the public domain USGS 3DEP laser scan of 2021, and what the scan can't show, such as the arches, the clocks and the slits, from openly licensed photos on Wikimedia Commons.
//   node site/scripts/art/berkeley-campanile.mjs OUT.glb
import { writeFileSync } from "node:fs";
import { box, grow, masonry, sides } from "./masonry.mjs";

const out = process.argv[2], { PI, cos, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/berkeley-campanile.mjs OUT.glb");
const k = masonry(), { s } = k, STONE = "flood #cbc6bb", TRIM = "flood #d6d1c6", MARBLE = "flood #dde4dd", DARK = "stone #38352f", BRONZE = "paint #46574c", GLASS = "glass #2c3336", BAR = "metal #b9bcb6";
const sq = (h) => box(-h, h, -h, h);

// ---- The shaft ----
const HALF = 5.08, TOP = 57.6, half = (y) => HALF - (0.45 * y) / 59;
/** A side of the shaft that leans in as it goes up. */
const leaning = (f) => ({ ...f, at: (u, y, d = 0) => f.at((u * half(y)) / HALF, y, d + half(y) - HALF) });
const SLITS = [3.1, 11.2, 19.2, 27.1, 35, 42.6, 50.1], CLOCK = 53.75;
for (const f of sides(sq(HALF)).map(leaning)) {
  k.block(STONE, f, -HALF, HALF, -3, 1.2, -0.3, 0.1);
  const slits = SLITS.map((y) => ({ u0: -0.17, u1: 0.17, y0: y - 0.55, y1: y + 0.85, deep: 0.35, fill: (h, d) => k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, d) }));
  const panel = (h, d) => k.wall(STONE, f, h.u0, h.u1, h.y0, h.y1, d, slits);
  k.wall(STONE, f, -HALF, HALF, 1.2, TOP, 0, [{ u0: -3.15, u1: 3.15, y0: 1.9, y1: 57, deep: 0.1, fill: panel }]);
  k.mould(TRIM, f, -3.15, 3.15, [[-0.1, 56.55], [0.02, 56.62], [0.02, 56.75], [-0.1, 56.85]]);
  clock(f);
}
function clock(f) {
  // A flat bar on the stone, from one [radius, sideways] spot to another along the direction `a` of the dial.
  const at = (r, a, w = 0) => [r * sin(a) + w * cos(a), CLOCK + r * cos(a) - w * sin(a)];
  const stroke = (a, r0, w0, r1, w1, t, o = 0.1, t1 = t) => { const [p, q] = [at(r0, a, w0), at(r1, a, w1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l / 2, (q[0] - p[0]) / l / 2]; k.slab(BRONZE, f, [[p[0] - n[0] * t, p[1] - n[1] * t], [q[0] - n[0] * t1, q[1] - n[1] * t1], [q[0] + n[0] * t1, q[1] + n[1] * t1], [p[0] + n[0] * t, p[1] + n[1] * t]], o - 0.08, o); };
  const DIAL = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"], WIDE = { I: 0.17, V: 0.36, X: 0.36 };
  DIAL.forEach((word, n) => {
    const a = (n * PI) / 6;
    let w = -[...word].reduce((t, c) => t + WIDE[c], 0) / 2;
    for (const c of word) {
      const l = w + 0.03, r = w + WIDE[c] - 0.03, m = w + WIDE[c] / 2;
      if (c === "I") stroke(a, 1.95, m, 2.55, m, 0.09);
      if (c === "V") { stroke(a, 2.55, l, 1.95, m, 0.09); stroke(a, 2.55, r, 1.95, m, 0.07); }
      if (c === "X") { stroke(a, 2.55, l, 1.95, r, 0.09); stroke(a, 2.55, r, 1.95, l, 0.07); }
      w += WIDE[c];
    }
  });
  // Ten past ten, the time that clocks show in shops.
  for (const [a, long, wide, o] of [[(305 * PI) / 180, 1.5, 0.3, 0.14], [(60 * PI) / 180, 2.35, 0.24, 0.23]]) {
    stroke(a, -0.6, 0, long * 0.6, 0, wide * 0.8, o, wide * 0.45); stroke(a, long * 0.55, 0, long * 0.72, 0, wide * 0.3, o, wide * 1.3); stroke(a, long * 0.72, 0, long, 0, wide * 1.3, o, 0.04);
  }
  k.hoop(BRONZE, f, [0, CLOCK], [[0.26, 0], [0.26, 0.24], [0.01, 0.26]], 16);
}

// ---- The first cornice, and the belfry ----
const B = 4.55;
k.ledge(TRIM, sq(4.62), [[0, TOP], [0.08, TOP + 0.1], [0.08, 58.05], [-0.02, 58.1], [0, 58.95], [0.14, 59.05], [0.42, 59.4], [0.46, 59.8], [0, 59.85]]);
for (const f of sides(sq(4.62))) k.row("flood #c0bbb0", f, -4.5, 4.5, 0.72, 0.44, 58.25, 58.75, -0.05, 0.09);
k.lid(STONE, sq(4.62), 59.84);
for (const f of sides(sq(B))) {
  const arch = (u) => ({ u0: u - 0.8, u1: u + 0.8, y0: 61.5, y1: 67.05, deep: 0.55, arch: true });
  k.block(TRIM, f, -B, B, 59.84, 60.35, -0.4, 0.08);
  // The low balustrade under the openings.
  k.wall(STONE, f, -B, B, 60.35, 61.5, 0, [-2.05, 0, 2.05].map((u) => ({ u0: u - 0.75, u1: u + 0.75, y0: 60.45, y1: 61.25, deep: 0.3, fill: (h, d) => { k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1, d); for (let i = 0; i < 5; i++) { const p = f.at(h.u0 + 0.15 + i * 0.3, 0, -0.14); k.turned(TRIM, p[0], -p[2], [[0.09, 60.45], [0.05, 60.62], [0.12, 60.82], [0.05, 61.1], [0.09, 61.25]], 8); } } })));
  k.mould(TRIM, f, -B, B, [[0, 61.3], [0.12, 61.38], [0.12, 61.52], [0, 61.56]]);
  k.wall(STONE, f, -B, B, 61.5, 68.05, 0, [{ u0: -3.02, u1: 3.02, y0: 61.5, y1: 67.65, deep: 0.16, fill: (h, d) => k.wall(STONE, f, h.u0, h.u1, h.y0, h.y1, d, [-2.05, 0, 2.05].map(arch)) }]);
  for (const u of [-2.05, 0, 2.05]) {
    k.hoop(TRIM, f, [u, 66.25], [[1.02, -0.16], [1.0, -0.04], [0.82, -0.04], [0.8, -0.2]], 16, 0, 0.5);
    for (let i = 0; i < 6; i++) { const w = u - 0.62 + i * 0.248; s.bar(BAR, f.at(w, 61.5, -0.6), f.at(w, 66.25 + 0.72 * Math.sqrt(1 - ((w - u) / 0.82) ** 2), -0.6), 0.035); }
    for (const y of [62, 64.4, 65.6]) s.bar(BAR, f.at(u - 0.8, y, -0.6), f.at(u + 0.8, y, -0.6), 0.035);
  }
  // Round columns between the arches and half of one at each end, each with a leafy capital.
  for (const u of [-3.0, -1.025, 1.025, 3.0]) {
    const p = f.at(u, 0, -0.18), n = -p[2];
    k.turned(TRIM, p[0], n, [[0.28, 61.52], [0.28, 61.66], [0.22, 61.74], [0.205, 64.9], [0.23, 64.95], [0.23, 65.05], [0.33, 65.5]], 12);
    k.square(TRIM, p[0], n, [[0.25, 65.45], [0.32, 65.55], [0.32, 65.95], [0.27, 66.0], [0.27, 66.3]]);
  }
  for (const u of [-3.8, 3.8]) k.mould(TRIM, f, u - 0.74, u + 0.74, [[0, 67.35], [0.05, 67.4], [0.05, 67.6], [0, 67.65]]);
}
k.square(DARK, 0, 0, [[3.1, 60], [3.1, 68]]); k.lid(STONE, sq(4.4), 60.36);

// ---- The great cornice and the parapet with rings ----
k.ledge(TRIM, sq(B), [[0, 68.0], [0.08, 68.1], [0.08, 68.35], [0.14, 68.45], [0.02, 68.5], [0.02, 69.1], [0.2, 69.2], [0.24, 69.45], [0.66, 69.6], [0.7, 69.9], [0.78, 70.2], [0.78, 70.28], [0, 70.32]]);
for (const f of sides(sq(B))) { k.row("flood #bdb7aa", f, -4.45, 4.45, 0.89, 0.6, 68.6, 69.02, -0.05, 0.14); k.row("flood #bdb7aa", f, -4.6, 4.6, 0.24, 0.13, 69.22, 69.42, 0.15, 0.32); }
k.lid(STONE, sq(B), 70.32);
for (const f of sides(sq(4.5))) {
  for (const [a, b] of [[-4.5, -3.05], [3.05, 4.5]]) { k.block(STONE, f, a, b, 70.32, 72.55, -1.45, 0); k.block(TRIM, f, a - 0.06, b + 0.06, 72.55, 72.82, -1.5, 0.08); }
  k.block(TRIM, f, -3.05, 3.05, 70.32, 70.75, -0.4, -0.05); k.block(TRIM, f, -3.05, 3.05, 72.5, 72.82, -0.42, 0.02);
  for (const u of [-3.0, -1.02, 1.02, 3.0]) k.block(STONE, f, u - 0.24, u + 0.24, 70.75, 72.5, -0.36, 0);
  for (const u of [-2.0, 0, 2.0]) {
    k.hoop(TRIM, f, [u, 71.62], [[0.76, -0.3], [0.76, -0.08], [0.62, -0.08], [0.62, -0.3]], 20);
    s.bar(TRIM, f.at(u, 70.75, -0.18), f.at(u, 72.5, -0.18), 0.16);
    for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { const q = (t) => f.at(u + e * 0.5 * sin(t * PI), 70.9 + t * 1.3, -0.18); s.bar(TRIM, q(i / 5), q((i + 1) / 5), 0.12, 0.16); }
  }
}
k.lid(STONE, sq(4.3), 71.55);

// ---- The obelisks, the spire and the lantern ----
for (const x of [-3.78, 3.78]) for (const n of [-3.78, 3.78]) {
  k.square(STONE, x, n, [[0.72, 72.82], [0.72, 73.05], [0.6, 73.1], [0.36, 76.0], [0.4, 76.03], [0.4, 76.12], [0.24, 76.14]]);
  k.turned(BRONZE, x, n, [[0.16, 76.12], [0.27, 76.3], [0.27, 76.45], [0.18, 76.55], [0.24, 76.75], [0.16, 77.1], [0.01, 77.55]], 10);
}
k.square(STONE, 0, 0, [[3.12, 71.55], [3.12, 75.3], [3.3, 75.45], [3.35, 75.7], [3.05, 75.75], [3.05, 76.1], [2.88, 76.4], [2.84, 76.6], [2.72, 76.62]]);
k.square(MARBLE, 0, 0, [[2.72, 76.6], [0.6, 86.85]]);
// Raised edges along the four slopes.
for (const f of sides(sq(1))) { const p = (u, t) => f.at(u * (2.72 - 2.12 * t), 76.6 + 10.25 * t, 1.72 - 2.12 * t + 0.03); for (const e of [-0.8, 0.8]) s.bar("flood #cfd8d0", p(e, 0.03), p(e, 0.96), 0.07, 0.07); s.bar("flood #cfd8d0", p(-0.8, 0.03), p(0.8, 0.03), 0.07, 0.07); }
k.square(TRIM, 0, 0, [[0.6, 86.8], [0.76, 86.95], [0.76, 87.2], [0.64, 87.3], [0.64, 87.6], [0.55, 87.75], [0.55, 88.0]]);
k.square("lamp #f3ead2", 0, 0, [[0.3, 88.05], [0.36, 89.75]]);
k.square(BRONZE, 0, 0, [[0.4, 88], [0.52, 88.1], [0.4, 88.2]]); k.square(BRONZE, 0, 0, [[0.4, 89.65], [0.55, 89.8], [0.55, 90.05], [0.25, 90.3], [0.12, 90.6]]);
for (const x of [-1, 1]) for (const n of [-1, 1]) { s.bar(BRONZE, [x * 0.42, 88.1, n * 0.42], [x * 0.5, 89.9, n * 0.5], 0.13); s.bar(BRONZE, [x * 0.5, 89.9, n * 0.5], [x * 0.52, 90.9, n * 0.52], 0.05); }
s.bar(BRONZE, [0, 90.5, 0], [0, 92.6, 0], 0.09);

// ---- The low entrance on the north side ----
const porch = grow(box(-2.85, 2.85, 5, 10.1), 0);
for (const [i, f] of sides(porch).entries()) if (i) k.wall(STONE, f, -f.long / 2, f.long / 2, -3, 2.9, 0, i === 2 ? [{ u0: -0.95, u1: 0.95, y0: 0, y1: 2.35, deep: 0.3, fill: (h, d) => k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, d) }] : []);
k.ledge(TRIM, porch, [[0, 2.6], [0.12, 2.7], [0.12, 3], [-0.1, 3.02]]); k.lid(STONE, porch, 3);
k.turn(16.5);
writeFileSync(out, k.save());

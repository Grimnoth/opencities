// Sather Gate at UC Berkeley: four granite piers with glass globes, the green bronze arch with its wreath and star, and the two flat side gates.
// Sizes are from the public domain USGS 3DEP laser scan of 2021, and the details from openly licensed photos on Wikimedia Commons.
//   node site/scripts/art/berkeley-sather-gate.mjs OUT.glb
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { box, masonry, sides, withPictures } from "./masonry.mjs";
import { glb } from "./tools.mjs";

const out = process.argv[2], { PI, cos, sin, hypot } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/berkeley-sather-gate.mjs OUT.glb");
const k = masonry(), { s } = k, STONE = "ashlar #cfcbc1", TRIM = "stone #d9d5cb", MARBLE = "stone #e4e1d9", GREEN = "copper #8ec4ad", PALE = "copper #a9d6c1", DEEP = "copper #6fa28c", BRICK = "brick #96503f";
const P = (u, y, d = 0) => [u, y, -d], 
  /** A bar in the plane of the gate, `w` wide and `h` deep. */
  bar = (m, a, b, w, h = w) => s.bar(m, P(...a), P(...b), h, w);

// ---- The piers ----
for (const [n, x] of [-9.3, -5, 5, 9.3].entries()) {
  const inner = n === 1 || n === 2;
  k.square(TRIM, x, 0, [[0.68, -0.8], [0.68, 0.32], [0.6, 0.42]]);
  // Beveled corners.
  const ring = (r, y) => { const c = 0.09; return [[-r + c, -r], [r - c, -r], [r, -r + c], [r, r - c], [r - c, r], [-r + c, r], [-r, r - c], [-r, -r + c]].map(([a, b]) => P(x + a, y, b)); };
  s.skin(STONE, [ring(0.545, 0.4), ring(0.515, 4.55)]);
  k.square(TRIM, x, 0, [[0.52, 4.5], [0.56, 4.56], [0.56, 4.66], [0.52, 4.7], [0.6, 4.8], [0.68, 4.9], [0.68, 5.05], [0.46, 5.08]]);
  // The marble relief on each face, a plain slab with a low raised figure.
  for (const f of sides(box(x - 0.52, x + 0.52, -0.52, 0.52)).filter((_, i) => i % 2 === 0)) { k.block(TRIM, f, -0.33, 0.33, 3.32, 4.42, -0.02, 0.035); k.block(MARBLE, f, -0.27, 0.27, 3.38, 4.36, 0, 0.05); for (const [a, b, w] of [[[-0.07, 3.44], [-0.02, 3.76], 0.06], [[0.08, 3.44], [0.02, 3.76], 0.06], [[0, 3.74], [0.01, 4.02], 0.13], [[-0.05, 4], [-0.15, 3.8], 0.045], [[0.07, 4], [0.16, 4.1], 0.045]]) s.bar(MARBLE, f.at(...a, 0.05), f.at(...b, 0.05), 0.04, w); k.hoop(MARBLE, f, [0.01, 4.12], [[0.055, 0.05], [0.04, 0.07], [0.005, 0.08]], 10); if (inner) k.block(DEEP, f, -0.2, 0.2, 2.2, 2.32, 0, 0.02); }
  // The globe in its bronze bands.
  k.turned(DEEP, x, 0, [[0.4, 5.06], [0.4, 5.16], [0.24, 5.26], [0.12, 5.42], [0.1, 5.62], [0.22, 5.78], [0.26, 5.86]], 16);
  const Y = 6.24, R = 0.4;
  k.turned("lamp #dfe6dc", x, 0, Array.from({ length: 9 }, (_, i) => [R * sin((i / 8) * PI) + 0.001, Y - R * cos((i / 8) * PI)]), 20);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 10; j++) { const a = (i / 8) * 2 * PI, q = (t) => P(x + 0.42 * sin(t * PI) * cos(a), Y - 0.42 * cos(t * PI), 0.42 * sin(t * PI) * sin(a)); s.bar(DEEP, q(j / 10), q((j + 1) / 10), 0.035); }
  for (const [r, y] of [[0.42, Y], [0.3, Y + 0.3]]) for (let i = 0; i < 20; i++) { const q = (t) => P(x + r * cos((t / 20) * 2 * PI), y, r * sin((t / 20) * 2 * PI)); s.bar(DEEP, q(i), q(i + 1), 0.05); }
  k.turned(DEEP, x, 0, [[0.2, Y + 0.36], [0.16, Y + 0.46], [0.05, Y + 0.52], [0.07, Y + 0.6], [0.01, Y + 0.78]], 10);
}

// ---- Scrollwork ----
const ringOf = (m, u, y, r, w, n = 14) => { for (let i = 0; i < n; i++) { const q = (t) => [u + r * cos((t / n) * 2 * PI), y + r * sin((t / n) * 2 * PI)]; bar(m, q(i), q(i + 1), w, 0.07); } };
/** A scroll that winds inward from an angle, in turns. */
const curl = (u, y, r, from, way) => { const n = 11, q = (t) => { const a = 2 * PI * (from + way * t * 1.15), e = r * (1 - 0.78 * t); return [u + e * cos(a), y + e * sin(a)]; }; for (let i = 0; i < n; i++) bar(PALE, q(i / n), q((i + 1) / n), 0.045, 0.06); };
/** An upright or flat strip of scrolls between two bars, from `a` to `b`, `wide` across. */
function strip(a, b, wide, pitch = wide) {
  const L = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], o = [-t[1], t[0]], at = (l, w) => [a[0] + t[0] * l + o[0] * w, a[1] + t[1] * l + o[1] * w], n = Math.max(1, Math.round(L / pitch)), step = L / n;
  for (const w of [-wide / 2, wide / 2]) bar(GREEN, at(0, w), at(L, w), 0.085, 0.16);
  for (let i = 0; i <= n; i += 3) bar(GREEN, at(Math.min(L, i * step), -wide / 2), at(Math.min(L, i * step), wide / 2), 0.05, 0.1);
  for (let i = 0; i < n; i++) { const c = at((i + 0.5) * step, (i % 2 ? 1 : -1) * wide * 0.07), r = Math.min(step, wide) * 0.42; curl(...c, r, (i % 2 ? 0.25 : 0.75) + Math.atan2(t[1], t[0]) / (2 * PI), i % 2 ? 1 : -1); ringOf(GREEN, ...at((i + 0.5) * step, 0), r * 0.24, 0.05, 6); }
}

// ---- The great arch ----
// Its ring is flatter than a half circle: it springs at 4.35 m and its inside is 5.75 m high in the middle.
const SPAN = 3.62, SPRING = 4.3, RISE = 1.4, R = (SPAN * SPAN + RISE * RISE) / (2 * RISE), C = SPRING + RISE - R, sweep = Math.asin(SPAN / R), ring = (r, a) => [r * sin(a), C + r * cos(a)];
for (const e of [-1, 1]) {
  strip([e * 4.02, 0.4], [e * 4.02, 4.2], 0.56, 0.46);
  k.square(DEEP, e * 4.02, 0, [[0.4, -0.2], [0.4, 0.28], [0.34, 0.38]]); k.square(GREEN, e * 4.02, 0, [[0.36, 4.12], [0.4, 4.2], [0.4, 4.32], [0.34, 4.36]]);
}
const A = 26;
for (let i = 0; i < A; i++) {
  const a = -sweep + (2 * sweep * i) / A, b = -sweep + (2 * sweep * (i + 1)) / A, m = (a + b) / 2;
  for (const [r, w, h] of [[R, 0.1, 0.34], [R + 0.12, 0.05, 0.2], [R + 0.4, 0.05, 0.2], [R + 0.5, 0.1, 0.34]]) bar(r === R || r > R + 0.45 ? GREEN : PALE, ring(r, a), ring(r, b), w, h);
  bar(GREEN, ring(R + 0.1, a), ring(R + 0.42, a), 0.05, 0.12);
  if (Math.abs(m) > sweep * 0.31) curl(...ring(R + 0.26, m), 0.13, i % 2 ? 0.25 : 0.75, i % 2 ? 1 : -1);
  // The raised band in the middle, of small squares with a cross in each.
  if (Math.abs(m) < 0.44) { bar(GREEN, ring(R + 0.8, a), ring(R + 0.8, b), 0.09, 0.3); bar(PALE, ring(R + 0.5, a), ring(R + 0.8, b), 0.045, 0.08); bar(PALE, ring(R + 0.8, a), ring(R + 0.5, b), 0.045, 0.08); bar(GREEN, ring(R + 0.5, a), ring(R + 0.8, a), 0.06, 0.14); }
}
for (const e of [-1, 1]) { bar(GREEN, ring(R, e * sweep), ring(R + 0.5, e * sweep), 0.12, 0.3); bar(GREEN, ring(R + 0.45, e * 0.45), ring(R + 0.84, e * 0.45), 0.12, 0.3); curl(...ring(R + 0.72, e * 0.51), 0.17, 0.5 + e * 0.25, e); }
// The name, on both sides, over the middle of the arch.
const name = { surface: "copper", position: [], uv: [], png: await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="128"><rect width="1536" height="128" fill="#79b098"/><text x="768" y="96" font-family="DejaVu Serif, Liberation Serif, serif" font-weight="700" font-size="92" textLength="1380" fill="#c4e4d3" text-anchor="middle">SATHER GATE</text></svg>')).png().toBuffer() };
for (const way of [1, -1]) {
  const N = 10, w = sweep * 0.3, face = { at: (u, y, d) => P(way * u, y, way * d) };
  for (let i = 0; i < N; i++) { const [a, b] = [i, i + 1].map((j) => -w + (2 * w * j) / N), pic = [[a, R + 0.13], [b, R + 0.13], [b, R + 0.39], [a, R + 0.39]].map(([q, r]) => ({ xyz: face.at(...ring(r, q), 0.07), uv: [(q + w) / (2 * w), 1 - (r - R - 0.13) / 0.26] })), p = [...pic]; for (const v of [p[0], p[1], p[2], p[0], p[2], p[3]]) { name.position.push(...v.xyz); name.uv.push(...v.uv); } }
}

// ---- The wreath with its star ----
const W = [0, 6.92], egg = (r, a) => [r * 1.02 * cos(a), W[1] + r * sin(a)];
for (let i = 0; i < 30; i++) {
  const a = (i / 30) * 2 * PI, b = ((i + 1) / 30) * 2 * PI;
  bar(GREEN, egg(0.48, a), egg(0.48, b), 0.1, 0.2);
  // Laurel leaves point outward in pairs.
  bar(i % 2 ? PALE : GREEN, egg(0.46, a), egg(0.64, a + 0.2), 0.11, 0.1); bar(PALE, egg(0.4, a), egg(0.55, a + 0.12), 0.07, 0.24);
}
for (let i = 0; i < 5; i++) { const p = (r, a) => [r * sin(a), W[1] + r * cos(a)], a = (i / 5) * 2 * PI; for (const d of [0.05, -0.05]) for (const e of [-1, 1]) { const t = [[0, W[1]], p(0.13, a + (e * PI) / 5), p(0.34, a)].map(([u, y], j) => P(u, y, j ? d * 0.6 : d * 1.6)); (d > 0) === (e > 0) ? s.tri(PALE, t[0], t[2], t[1]) : s.tri(PALE, ...t); } }
for (const e of [-1, 1]) { curl(e * 0.86, 6.7, 0.2, e > 0 ? 0.5 : 0, -e); curl(e * 1.2, 6.58, 0.14, e > 0 ? 0.5 : 0, -e); bar(GREEN, [e * 0.5, 6.4], [e * 1.45, 6.4], 0.08, 0.2); }

// ---- The two side gates ----
for (const e of [-1, 1]) {
  const [a, b] = [e * 5.88, e * 8.42];
  for (const x of [a, b]) { strip([x, 0.35], [x, 3.72], 0.46, 0.4); k.square(DEEP, x, 0, [[0.32, -0.2], [0.32, 0.24], [0.27, 0.32]]); }
  strip([a - e * 0.23, 4.06], [b + e * 0.23, 4.06], 0.52, 0.42);
  bar(GREEN, [a - e * 0.3, 4.42], [b + e * 0.3, 4.42], 0.12, 0.34); bar(PALE, [a - e * 0.25, 4.5], [b + e * 0.25, 4.5], 0.05, 0.24);
}

// ---- The balustrades beside it, along the bridge, and the brick underfoot ----
for (const e of [-1, 1]) {
  const [a, b] = [9.9, 13.6];
  s.box(TRIM, e * (a + b) / 2, 0, b - a, 0.44, -0.8, 0.3); s.box(TRIM, e * (a + b) / 2, 0, b - a, 0.42, 0.88, 1.06);
  for (const x of [a + 0.2, b - 0.3]) s.box(TRIM, e * x, 0, 0.6, 0.5, -0.8, 1.12);
  for (let x = a + 0.72; x < b - 0.7; x += 0.27) k.turned(TRIM, e * x, 0, [[0.09, 0.3], [0.05, 0.42], [0.11, 0.56], [0.045, 0.78], [0.08, 0.88]], 8);
}
s.box(BRICK, 0, 0, 18.6, 3.4, -0.12, 0.03);
// The creek's bank falls away beside the bridge, so the stone goes down 2.5 m.
s.box(STONE, 0, 0, 26.6, 0.9, -2.5, -0.02); s.box(STONE, 0, 0, 18.4, 3.2, -2.5, -0.12);
const turn = (8.8 * PI) / 180;
for (const p of [...s.sets.values(), name.position]) for (let i = 0; i < p.length; i += 3) [p[i], p[i + 2]] = [p[i] * cos(turn) + p[i + 2] * sin(turn), p[i + 2] * cos(turn) - p[i] * sin(turn)];
writeFileSync(out, withPictures(glb(s), [name]));

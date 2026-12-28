// Gdańsk's shipyard: Gate No. 2 and the M3 crane.
// The gate is measured in GUGiK's open 0.5 m surface model. The crane isn't in it, so it follows the sizes on gdansk.pl and the proportions of open photos.
// Run with: node site/scripts/art/gdansk-shipyard.mjs [gate|crane]
import { draw, rect } from "./gdansk-mariacka-gate.mjs";
import { site } from "./gdansk-site.mjs";

const { PI, cos, sin, hypot, round } = Math, TAU = 2 * PI, LOW = -1;
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);

/** Heavy capitals for the sign, as strokes in a box one wide and one high. */
const box = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], TOPS = [box(0.1, 0.8, 0.92, 1), box(0.1, 0, 0.92, 0.2)], LEFT = box(0, 0.1, 0.3, 0.9), STEM = box(0, 0, 0.3, 1);
const LETTERS = {
  S: [...TOPS, box(0, 0.48, 0.3, 0.9), box(0.1, 0.4, 0.9, 0.6), box(0.7, 0.1, 1, 0.52), box(0, 0.1, 0.28, 0.3), box(0.72, 0.7, 1, 0.9)], T: [box(0, 0.78, 1, 1), box(0.34, 0, 0.66, 0.8)], O: [...TOPS, LEFT, box(0.7, 0.1, 1, 0.9)], C: [...TOPS, LEFT, box(0.7, 0.66, 1, 0.9), box(0.7, 0.1, 1, 0.34)],
  Z: [box(0, 0.8, 1, 1), box(0, 0, 1, 0.2), [[0, 0.2], [0.38, 0.2], [1, 0.8], [0.62, 0.8]]], N: [STEM, box(0.7, 0, 1, 1), [[0.7, 0], [1, 0], [0.3, 1], [0, 1]]], I: [box(0, 0, 1, 1)], A: [[[0, 0], [0.31, 0], [0.64, 1], [0.36, 1]], [[0.69, 0], [1, 0], [0.64, 1], [0.36, 1]], box(0.22, 0.2, 0.78, 0.38)],
  G: [...TOPS, LEFT, box(0.7, 0.7, 1, 0.9), box(0.7, 0.1, 1, 0.5), box(0.52, 0.36, 1, 0.52)], D: [STEM, box(0.2, 0.8, 0.86, 1), box(0.2, 0, 0.86, 0.2), box(0.7, 0.12, 1, 0.88)], K: [STEM, [[0.26, 0.36], [0.5, 0.36], [1, 1], [0.66, 1]], [[0.68, 0], [1, 0], [0.62, 0.62], [0.4, 0.5]]],
};

function gate() {
  // u runs along the sign from the street gate to the porter's lodge, and v to its northeast.
  const WHITE = "paint #e4e7ea", FRAME = "steel #7d878d", BLUE = "paint #69b0d3", PALE = "plaster #cfd6d8", WOOD = "wood #6b3626", GLASS = "glass #46525a", RED = "paint #c2242b", ROOF = "slate #6f7376", BASE = "paint #7790a0", SEAT = "paint #2f5b93", STONE = "stone #8b857c";
  const g = site([245.2, 1893.8], [265.9, 1881], { DEEP: PALE, GLASS, FRAME }), { at, k, p, s, flat, block, P, up, wall, box: room } = g, bar = (m, a, b, t) => s.bar(m, up(...a), up(...b), t), post = (m, u, v, y0, y1, t) => bar(m, [u, y0, v], [u, y1, v], t);

  // The sign: letters on a steel frame, with a round shield at its left end, drawn without the yard's crest
  const f = wall(0, 0, 25, 0), b = wall(25, 0, 0, 0), Y0 = 6.55, H = 2.1; let x = 0.35; const wide = { I: 0.55, T: 1.45, A: 1.75, N: 1.62 }, text = "STOCZNIA GDANSKA";
  const total = [...text].reduce((l, c) => l + (c === " " ? 0.75 : (wide[c] ?? 1.5) + 0.17), 0), fit = 24.3 / total;
  for (const [i, c] of [...text].entries()) { if (c === " ") { x += 0.75 * fit; continue; } const w = (wide[c] ?? 1.5) * fit; for (const poly of LETTERS[c]) { const r = poly.map(([a, y]) => [x + a * w, Y0 + y * H]); k.slab(WHITE, f, r, -0.02, 0.2); k.slab(WHITE, b, r.map(([a, y]) => [25 - a, y]).reverse(), 0.02, 0.06); } if (i === 12) k.slab(WHITE, f, rect(x + w / 2, 0.45, Y0 + H + 0.12, Y0 + H + 0.55), -0.02, 0.2); x += w + 0.17 * fit; }
  for (const y of [6.45, 8.2]) bar(FRAME, [0.6, y, 0.25], [24.6, y, 0.25], 0.12); for (let i = 0; i < 16; i++) bar(FRAME, [0.6 + i * 1.5, i % 2 ? 8.2 : 6.45, 0.25], [2.1 + i * 1.5, i % 2 ? 6.45 : 8.2, 0.25], 0.07); bar(FRAME, [0.6, 6.45, 0.9], [24.6, 6.45, 0.9], 0.1); for (let i = 0; i <= 8; i++) { bar(FRAME, [0.6 + i * 3, 6.45, 0.25], [0.6 + i * 3, 6.45, 0.9], 0.07); bar(FRAME, [0.6 + i * 3, 6.45, 0.9], [0.6 + i * 3, 8.2, 0.25], 0.06); }
  for (const u of [1.3, 24.3]) post(FRAME, u, 0.45, LOW, 8.3, 0.32); for (const u of [13, 18.5]) post(FRAME, u, 0.45, 3, 6.5, 0.2);
  { const c = [1.3, 5.15], disc = (r, n = 18) => Array.from({ length: n }, (_, i) => [c[0] + r * cos((i * TAU) / n), c[1] + r * sin((i * TAU) / n)]); k.slab(BLUE, f, disc(1.12), -0.1, 0.12); k.slab(BLUE, b, disc(1.12).map(([a, y]) => [25 - a, y]).reverse(), 0.05, 0.12); }

  // The two leaves of the gate, hung with flowers and pictures
  { const v = -0.2, q = wall(2.2, v, 10.4, v), z = wall(10.4, v, 2.2, v); for (const u of [2.2, 6.3, 10.4]) post(WHITE, u, v, LOW, 2.4, 0.16); for (const y of [0.18, 1.2, 2.3]) bar(WHITE, [2.2, y, v], [10.4, y, v], 0.08); for (let i = 1; i < 41; i++) if (i % 20) post(WHITE, 2.2 + i * 0.205, v, 0.18, 2.3, 0.035);
    const cloth = (u, w, y0, y1, m, d = 0.1) => k.slab(m, q, rect(u, w, y0, y1), 0.06, d); for (const [u, w, h, m] of [[2.4, 0.6, 0.8, "paint #c9b48a"], [3.3, 0.5, 0.7, "paint #8c6f52"], [5, 0.65, 0.85, "paint #dcd3b8"], [6.1, 0.5, 0.65, "paint #6f7f8a"], [7.4, 0.6, 0.8, "paint #d8b64c"]]) cloth(u, w, 1.4, 1.4 + h, m, 0.12); for (const u of [1.8, 2.9, 3.8, 4.4, 5.6, 6.8]) { const c = P(2.2 + u, v - 0.16); k.turned("tree #4d6b3b", ...c, [[0.02, 1.05], [0.16, 1.2], [0.1, 1.38]], 6); k.turned(RED, ...c, [[0.1, 1.34], [0.15, 1.44], [0.02, 1.54]], 6); } void z; }

  // The porter's lodge: two flat roofs edged with blue corrugated sheet, over rooms, passages and thin posts
  const canopy = (c, y0, y1) => { c.forEach((a, i) => { const q = wall(...a, ...c[(i + 1) % c.length]), n = round(q.long / 0.42); flat(BLUE, q, [[0, y0], [q.long, y0], [q.long, y1], [0, y1]]); for (let j = 0; j < n; j++) block(BLUE, q, (q.long / n) * (j + 0.2), (q.long / n) * (j + 0.65), y0, y1, 0, 0.07); }); k.lid(ROOF, c.map((q) => P(...q)), y1 - 0.12); k.lid(PALE, c.map((q) => P(...q)), y0 + 0.05, true); };
  canopy([[10.5, -1.4], [24.7, -1.4], [24.7, 6.8], [10.5, 6.8]], 2.85, 4); canopy([[18.6, -12.4], [24.9, -12.4], [24.9, -1.45], [18.6, -1.45]], 2.35, 3.4);
  for (const q of room(PALE, PALE, 13.6, 17.4, 0.4, 6.2, LOW, 2.9)) { block(BASE, q, 0, q.long, LOW, 0.9, 0, 0.03); const n = Math.floor(q.long / 1.9); for (let i = 0; i < n; i++) { const c = (q.long / n) * (i + 0.5); flat(FRAME, q, rect(c, 1.15, 0.95, 2.35), 0.02); flat(GLASS, q, rect(c, 1, 1.02, 2.28), 0.04); } }
  for (const q of room(PALE, PALE, 19.6, 24.3, 0.4, 6.2, LOW, 2.9)) { block(BASE, q, 0, q.long, LOW, 0.9, 0, 0.03); flat(FRAME, q, rect(q.long / 2, 1.1, 0, 2.2), 0.03); flat("paint #4f6673", q, rect(q.long / 2, 0.96, 0, 2.12), 0.05); }
  for (const u of [10.9, 12.3]) for (const v of [-1, 6.4]) block(PALE, wall(u, v, u + 0.5, v), 0, 0.5, LOW, 2.9, -0.4, 0); for (const u of [14.5, 16.6, 18.4]) post(PALE, u, -1.1, LOW, 2.9, 0.2);
  for (const [i, q] of room(WOOD, WOOD, 20.6, 24.5, -11.4, -4.6, LOW, 2.4).entries()) { if (i === 3) { flat(WHITE, q, rect(q.long / 2, 5.4, 0.95, 2.3), 0.03); for (let j = 0; j < 4; j++) { const c = q.long / 2 - 2 + j * 1.33; flat(GLASS, q, rect(c, 1.12, 1.05, 2.2), 0.05); for (let n = 0; n < 4; n++) bar(WHITE, [20.52, 1.05, -4.6 - c + 0.42 - n * 0.28], [20.52, 2.2, -4.6 - c + 0.42 - n * 0.28], 0.03); } block(WOOD, q, q.long / 2 - 2.8, q.long / 2 + 2.8, 0.8, 0.92, 0, 0.3); } if (i !== 3) for (let n = 1; n < q.long / 0.5; n++) block("wood #5b2d20", q, n * 0.5, n * 0.5 + 0.04, 0, 2.4, 0, 0.02); }
  for (const v of [-12, -9, -6, -3]) post(FRAME, 18.95, v, LOW, 2.4, 0.13); post(FRAME, 24.5, -12, LOW, 2.4, 0.13); { const c = P(18.95, -4.4); k.turned(STONE, ...c, [[0.42, LOW], [0.42, 0.75], [0.3, 0.8], [0.02, 0.78]], 12); }
  for (const [y, u] of [[0.45, 19.5], [0.45, 19.72], [0.8, 19.95]]) bar(SEAT, [u, y, -10.8], [u, y, -5.4], 0.12); for (const v of [-10.5, -8.1, -5.7]) { post(SEAT, 19.55, v, LOW, 0.45, 0.07); post(SEAT, 19.95, v, LOW, 0.8, 0.07); }
  return { s, at, zero: 6.62, building: "w124812363", name: "Gdańsk Shipyard Gate No. 2", extra: ["--replaces", "w715873838", "--open"], notes: "Drawn by site/scripts/art/gdansk-shipyard.mjs. The sign with the shipyard's name is the landmark itself. Its place, 25 m length and 8.7 m top, and the lodge's roofs at 4 and 3.4 m, are measured in GUGiK's open surface model (0.5 m). The letters, the gate's leaves, the blue sheet and the kiosk are read off open photos of 2020 to 2025 on Wikimedia Commons. The rooms under the larger roof and the back of the lodge are estimates. The pictures on the gate stand for ones that change. Its flags, banners and crest are left out." };
}

function crane() {
  // u runs along the quay toward the jib's end, and v toward the city. The rails run along u.
  const GREEN = "steel #35503f", DEEP = "steel #263a2e", DARK = "metal #26292a", GLASS = "glass #6f8791", GRAY = "steel #6d7472", RUST = "metal #5d4236";
  const g = site([507, 2280], [497.5, 2283.2], { GLASS }), { at, k, s, flat, block, P, up, wall, box: room } = g, bar = (m, a, b, t) => s.bar(m, up(a[0], a[1], a[2]), up(b[0], b[1], b[2]), t);
  /** A square lattice between two frames of four corners. */
  const lattice = (A, B, n, thick, thin, m = GREEN) => { const c = (i, t) => mix(A[i], B[i], t); for (let i = 0; i < 4; i++) { bar(m, A[i], B[i], thick); for (let j = 0; j < n; j++) { const [p, q] = [i, (i + 1) % 4], [t, z] = [j / n, (j + 1) / n]; bar(m, c(p, t), c(q, t), thin); bar(m, c((j + i) % 2 ? p : q, t), c((j + i) % 2 ? q : p, z), thin); if (j === n - 1) bar(m, c(p, 1), c(q, 1), thin); } } };
  /** A lattice girder in the jib's plane from one [u, y, height, width] to another. */
  const girder = (a, b, n, thick = 0.22, thin = 0.1) => { const l = hypot(b[0] - a[0], b[1] - a[1]), N = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], F = ([u, y, h, w]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [u + (N[0] * i * h) / 2, y + (N[1] * i * h) / 2, (j * w) / 2]); lattice(F(a), F(b), n, thick, thin); };
  const square = (u, y, a, b) => [[u - a, y, -b], [u + a, y, -b], [u + a, y, b], [u - a, y, b]], solid = (m, u0, u1, v0, v1, y0, y1) => { room(m, m, u0, u1, v0, v1, y0, y1); k.lid(m, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((c) => P(...c)), y0, true); }, rail = (c, y) => c.forEach((a, i) => { const b = c[(i + 1) % c.length], n = Math.max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 1.5)); for (const h of [0.55, 1.1]) bar(GRAY, [a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.05); for (let j = 0; j < n; j++) { const q = mix(a, b, j / n); bar(GRAY, [q[0], y, q[1]], [q[0], y + 1.1, q[1]], 0.05); } });

  // The portal: bogies on the rails, four legs and heavy knees under a deck
  const G = 7.55 / 2; for (const v of [-G, G]) { solid(RUST, -12, 12, v - 0.07, v + 0.07, -0.3, 0.12); for (const u of [-4.7, 4.7]) { solid(DEEP, u - 1.9, u + 1.9, v - 0.35, v + 0.35, 0.55, 1.35); for (const d of [-1.3, -0.45, 0.45, 1.3]) { const [a, b] = [up(u + d, 0.4, v - 0.2), up(u + d, 0.4, v + 0.2)]; s.bar(DARK, a, b, 0.62); } } bar(GREEN, [-4.7, 1.7, v], [4.7, 1.7, v], 0.5); }
  for (const j of [-1, 1]) for (const i of [-1, 1]) { const A = [i * 4.7, 1.3, j * G], B = [i * 3.5, 10.2, j * 3.3]; bar(GREEN, A, B, 1); bar(GREEN, B, [i * 1.9, 12.2, j * 3.1], 1); bar(GREEN, B, [i * 3.3, 12.6, j * 1.6], 0.9); bar(GREEN, B, [i * 3.3, 12.7, j * 3.1], 1); } solid(GREEN, -3.9, 3.9, -3.7, 3.7, 12, 13.2); solid(GRAY, -4.3, 4.3, -4.1, 4.1, 13.2, 13.3); rail([[-4.2, -4], [4.2, -4], [4.2, 4], [-4.2, 4]], 13.3); solid(DEEP, 1.4, 3.6, -3.3, -1.4, 13.3, 15.4);

  // The lattice tower with its stairs, and the turntable
  lattice(square(0, 13.3, 2.9, 2.9), square(0, 28, 1.95, 1.95), 6, 0.36, 0.16); for (let i = 0; i < 7; i++) { const y = 13.3 + i * 2.1, d = i % 2 ? 1 : -1, w = 1.35; for (const v of [-0.45, 0.45]) bar(GRAY, [-w * d, y, v], [w * d, y + 2.1, v], 0.09); solid(GRAY, w * d - 0.45, w * d + 0.45, -0.7, 0.7, y + 2.02, y + 2.1); }
  k.turned(DEEP, 0, 0, [[2.2, 27.6], [2.75, 27.9], [2.75, 28.6], [2.4, 28.7]], 20); solid(GREEN, -6.9, 3.9, -2.3, 2.3, 28.6, 28.95); rail([[-2.6, -2.9], [5.4, -2.9], [5.4, 2.9], [-2.6, 2.9]], 28.95); solid(GRAY, -2.6, 5.4, -2.9, 2.9, 28.8, 28.96);
  // The machine house behind, and the driver's cab in front
  for (const q of room(GREEN, DEEP, -7.6, -3, -2.1, 2.1, 28.95, 33)) { for (let i = 1; i < q.long / 0.9; i++) block(DEEP, q, i * 0.9 - 0.03, i * 0.9 + 0.03, 28.95, 33, 0, 0.04); flat(GLASS, q, rect(q.long / 2, 1.2, 31, 32), 0.05); } k.lid(DEEP, [[-7.6, -2.1], [-3, -2.1], [-3, 2.1], [-7.6, 2.1]].map((c) => P(...c)), 28.95, true);
  for (const q of room(GREEN, DEEP, 3.7, 5.7, 1.1, 2.9, 28.7, 31.3)) flat(GLASS, q, rect(q.long / 2, q.long - 0.4, 29.7, 31), 0.03);

  // The upper frame that carries the counterweight lever and the jib
  lattice(square(0, 28.95, 2.3, 1.9), square(-0.2, 40.2, 0.6, 1.4), 5, 0.32, 0.15); for (const v of [-1.5, 1.5]) { bar(GREEN, [-4.2, 33, v], [-3.4, 38.4, v], 0.2); bar(GREEN, [-3.4, 38.4, v], [0.4, 38.6, v], 0.2); bar(GREEN, [4.1, 33, v], [0.2, 39.6, v], 0.22); bar(GREEN, [2.3, 28.95, v], [4.2, 33.2, v], 0.3); } solid(GRAY, -4.4, 2.2, -2, 2, 33.4, 33.5); rail([[-4.3, -2], [2.2, -2], [2.2, 2], [-4.3, 2]], 33.5);
  girder([-7.8, 39.3, 1.6, 2.4], [0.3, 40.2, 0.7, 2.2], 6, 0.22, 0.1); solid(DEEP, -9, -7.7, -1.5, 1.5, 38, 40.7); for (const v of [-0.9, 0.9]) bar(GREEN, [-3.8, 39.2, v], [2.4, 35.2, v], 0.16);
  // The jib in its three parts: the main boom, the back tie and the rocking head
  girder([4.2, 33.1, 0.5, 2.2], [16.2, 42.3, 0.9, 1.3], 11); girder([10, 37.5, 1.5, 1.7], [10.6, 37.96, 1.5, 1.7], 1, 0.2, 0.1); girder([-0.4, 40.3, 0.5, 1.5], [11.9, 44.8, 0.6, 0.9], 10, 0.16, 0.08); girder([11.9, 44.6, 0.7, 1], [16.4, 43, 1.7, 1.3], 4, 0.2, 0.09); girder([16.4, 43, 1.7, 1.3], [25.2, 38.4, 0.45, 0.7], 8, 0.18, 0.08); solid(DEEP, 15.8, 16.8, -0.8, 0.8, 41.6, 42.4); solid(DEEP, 24.8, 25.6, -0.4, 0.4, 38, 38.7);
  for (const v of [-0.15, 0.15]) bar(DARK, [25.3, 38.2, v], [25.3, 32.6, v], 0.05); solid(DARK, 25.05, 25.55, -0.2, 0.2, 31.7, 32.7); bar(DARK, [25.3, 31.7, 0], [25.3, 31, 0], 0.14);
  return { s, at, zero: 3.96, building: "n6566480708", name: "M3 Shipyard Crane", extra: ["--open"], notes: "Drawn by site/scripts/art/gdansk-shipyard.mjs. GUGiK's open surface model leaves this crane out. gdansk.pl gives its 7.55 m rail gauge, 30 m reach and 40 m lift height, and infogdansk.pl a deck a little over 30 m up. Its proportions are read off open photos of 2024 on Wikimedia Commons, so the 45 m top may be off by 2 to 3 m. The jib turns in reality. Here it points along the quay as in one photo. Its place is OpenStreetMap's. The lattice is simplified." };
}
await draw({ gate, crane });

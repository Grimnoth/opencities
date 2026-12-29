// node site/scripts/art/angers-theatre.mjs places/fr/angers
// Omit the folder to write just the .glb for inspection.
// x goes right along the front as seen from the square. In plan, the second
// coordinate goes into the building. In the 3D drawing +z faces the square.
// Measured on IGN LiDAR HD MNS/MNT, 50 cm, EPSG:2154 box 432452,6713795,
// 432552,6713895. Datum is 38.2 m at the entrance. See Angers' SOURCES.md.
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { gothic } from "./gothic.mjs";
import { box, lift, sides } from "./masonry.mjs";
import { beamFor, times } from "./rouen.mjs";

const k = gothic(), { s } = k, beam = beamFor(s);
const { PI, sin, cos, sqrt } = Math, both = [-1, 1];
const stone = "ashlar #ddd2bd", trim = "stone #ede4d2", shade = "stone #b6a890", dark = "stone #897f70";
const base = "stone #999288", bright = "lamp #e4d8c0", pane = "glass #455262", iron = "metal #333b41";
const slate = "slate #495263", zinc = "lead #8d9297", lead = "lead #69727e", fascia = "metal #adaea6";
const front = sides(box(-16.07, 16.07, 0, 1))[0];
const strip = (m, x, w, a, b, d, t = 0.1) => k.block(m, front, x - w / 2, x + w / 2, a, b, d - t, d);
const bead = (m, x, y, d, r) => k.hoop(m, front, [x, y], [[r, d], [r * 0.82, d + 0.6 * r], [0.01, d + r]], 10);
const row = (n, pitch) => times(n, (i) => (i - (n - 1) / 2) * pitch);

// The stage block faces the skewed line of rue Louis de Romain. A narrow
// return on the west side follows the notch in the cadastre at the auditorium.
const plan = [
  [-16.07, 1.5], [16.07, 1.5], [16.15, 3.7], [17.74, 3.64], [17.94, 10.32],
  [18.87, 10.42], [18.99, 17.63], [16.4, 17.66], [16.66, 33.61], [19.31, 33.63],
  [20.13, 56.43], [-15.89, 51.51], [-15.9, 36.85],
];
const walls = sides(plan);
for (const [i, f] of walls.entries()) {
  const edge = f.long / 2, rear = i === 10;
  k.wall(stone, f, -edge, edge, -2.2, 15, 0);
  if (!i) continue;
  k.block(base, f, -edge, edge, -2.25, 1, 0, 0.05);
  for (const y of [5.9, 14.6]) k.block(trim, f, -edge, edge, y, y + 0.26, 0, 0.2);
  if (!rear && i !== 7) continue;
  // Only the roof line is measured at the back. Keep the bays plain.
  for (const u of row(rear ? 11 : 4, 3.12)) {
    for (const y of [2, 6.7, 10.5, 13]) {
      const h = y === 13 ? 1.08 : 2.2;
      k.pane(dark, f, u - 0.77, u + 0.77, y, y + h, 0.035);
      k.pane(pane, f, u - 0.63, u + 0.63, y, y + h - 0.09, 0.055);
      k.block(fascia, f, u - 0.045, u + 0.045, y, y + h, 0.05, 0.1);
      k.block(trim, f, u - 0.84, u + 0.84, y - 0.13, y, 0, 0.17);
    }
  }
}
k.lid(lead, plan, 15);
const terraces = [[-13.8, 3.6], [14, 3.6], [14, 5], [15.2, 5], [15.4, 11], [16.3, 11], [16.3, 16],
    [14.2, 16.1], [14.4, 35.6], [16.6, 35.6], [17.4, 52.3], [-13, 48.4], [-13.3, 36]];
s.skin(zinc, [lift(plan, 14.99), lift(terraces, 17)], { cap: false });
k.lid(zinc, terraces, 17);

// The nearly flat fly tower carries a raised strip of skylights and a low
// line of rooftop plant. Its roof sits below the cap of the auditorium.
const stage = box(-13, 13.3, 32.8, 47.2);
s.skin(stone, [lift(stage, 16), lift(stage, 24.7)]);
k.ledge(trim, stage, [[0, 24.49], [0.2, 24.75], [0.2, 24.96], [-0.14, 24.96], [-0.14, 24.78]]);
s.box(slate, 0.15, -40, 26, 14.1, 24.68, 24.8);
for (const x of row(5, 1.1)) {
  for (const z of [-1, 1]) {
    const side = box(x - 0.53, x + 0.53, 38 + z, 40 + z);
    s.skin(zinc, [lift(side, 24.79), lift(side, 25.06)]);
    s.quad(pane, ...lift(side, 25.09).map(([a, y, b]) => [a, y + (2 - Math.abs(39 + b)) * 0.36, b]));
  }
}
s.box(zinc, 9.8, -39, 3.4, 8.3, 24.8, 25.84);
for (const z of row(5, 1.49)) {
  k.turned(lead, 9.8, 39 + z, [[0.66, 25.82], [0.66, 26.46]], 12);
  k.turned(iron, 9.8, 39 + z, [[0.52, 26.46], [0.52, 26.5]], 12);
}

// Drum and twelve radial seams of the hipped roof, with the ventilator
// at the highest return in the scan, 69.44 m above sea level.
const drum = 24.2;
k.turned(stone, -0.2, drum, [[9.75, 16.4], [9.75, 22.76], [9.98, 23], [9.98, 23.3]], 48);
k.turned(zinc, -0.2, drum, [[10, 23.27], [10, 23.44], [8.52, 23.5]], 48);
k.turned(slate, -0.2, drum, [[8.52, 23.5], [1.78, 26.81]], 12);
for (const i of times(12, (i) => i)) {
  const a = i * PI / 6;
  const point = (r, y) => [r * cos(a) - 0.2, y, -drum - r * sin(a)];
  beam(zinc, point(8.55, 23.52), point(1.7, 26.91), 0.13);
}
k.turned(iron, -0.2, drum, [[1.82, 26.4], [1.82, 29.4]], 20);
for (const y of [26.9, 27.5, 28.1, 28.7, 29.3]) k.turned(lead, -0.2, drum, [[1.95, y], [1.95, y + 0.15]], 20);
k.turned(zinc, -0.2, drum, [[2.03, 29.35], [1.25, 29.93], [0.25, 30.38], [0.17, 30.85], [0.03, 31.2]], 20);

// Mansards across the wings and the broad, segmental vault of the central bay.
s.skin(slate, [lift(box(-15.9, 15.9, 0.75, 10.4), 14.86), lift(box(-13.6, 13.6, 2.6, 8.5), 17.75),
  lift(box(-12, 12, 4.35, 4.8), 18.98)]);
s.box(lead, 0, -4.55, 24.5, 0.6, 18.9, 19.13);
s.skin(lead, [lift(box(-4.3, 4.3, 7.5, 16.4), 16.65), lift(box(-4.3, 4.3, 7.5, 16.4), 20.86),
  lift(box(-0.15, 0.15, 7.5, 16.4), 22.4)]);
for (const side of both) {
  const x = 4.45 * side;
  k.turned(stone, x, 4.42, [[2.31, 17.25], [2.31, 21.27], [2.45, 21.44], [2.45, 21.6]], 32);
  k.turned(lead, x, 4.42, [[2.47, 21.58], [2.45, 21.77], [0.76, 22.15]], 32);
  for (const a of [-0.75, 0, 0.75]) {
    const normal = [side * cos(a), sin(a)], u = x + normal[0] * 2.31, v = 4.42 + normal[1] * 2.31;
    const f = { at: (t, y, d) => [u - normal[1] * t + normal[0] * d, y, -v - normal[0] * t - normal[1] * d] };
    k.hoop(trim, f, [0, 20.51], [[0.42, -0.07], [0.39, 0.12], [0.31, 0.12], [0.31, 0.02]], 16);
    k.hoop(pane, f, [0, 20.51], [[0.31, 0.02], [0.001, 0.02]], 16);
  }
  s.box(stone, side * 15.8, -3.1, 0.52, 1.23, 14, 19.36);
  for (const y of [18.5, 19.3]) s.box(trim, side * 15.8, -3.1, 0.71, 1.46, y, y + 0.2);
}

// A segmental pediment. The profile follows a circular arc through the
// corners and apex, unlike a semi-ellipse which would turn vertical there.
function pediment(x, width, y, rise, d, thick) {
  const r = (width * width / 4 + rise * rise) / (2 * rise);
  const a = Math.atan2(width / 2, r - rise) / (2 * PI);
  const at = (i) => front.at(x + r * sin((i / 10 - 1) * a * PI * 2), y + rise - r * (1 - cos((i / 10 - 1) * a * PI * 2)), d);
  for (let i = 0; i < 20; i++) s.tri(shade, front.at(x, y, d), at(i + 1), at(i));
  k.hoop(trim, front, [x, y + rise - r], [[r, d - 0.3], [r, d + 0.12], [r - thick, d + 0.12], [r - thick, d]], 24, 0.25 - a, 0.25 + a);
  strip(trim, x, width + 0.08, y - 0.1, y + 0.03, d + 0.13, 0.37);
  bead(trim, x, y + rise * 0.36, d + 0.015, rise * 0.32);
  for (const sign of both) for (const t of [0.28, 0.46, 0.63]) {
    const u = x + sign * t * width * 0.5;
    bead(stone, u, y + rise * (0.45 - t * t * 0.57), d, (0.22 - 0.16 * t) * rise);
  }
}

// Profiled columns with a torus at the foot and paired scrolls on the capital.
function column(x, d, bottom, top, r, upper = false) {
  s.box(shade, x, d, r * 2.64, r * 2.64, bottom, bottom + 0.22);
  k.turned(trim, x, -d, [[r * 1.24, bottom + 0.21], [r * 1.24, bottom + 0.34],
    [r * 1.06, bottom + 0.42], [r, bottom + 0.52], [r * 0.88, top - 0.6],
    [r * 1.03, top - 0.54], [r * 0.98, top - 0.45], [r * 1.28, top - 0.12]], 18);
  if (upper) {
    for (const h of [2.05, 2.42]) k.turned(shade, x, -d, [[r * 1.04, bottom + h], [r * 1.04, bottom + h + 0.07]], 16);
    for (const j of row(7, 0.42)) {
      const px = sin(j) * r, pz = cos(j) * r;
      beam(stone, [x + px, bottom + 0.53, d + pz], [x + 0.88 * px, top - 0.61, d + 0.88 * pz], 0.038);
    }
  } else {
    for (const h of [1.32, 2.16, 3.0]) k.turned(stone, x, -d, [[r * 1.03, bottom + h], [r * 1.03, bottom + h + 0.25]], 16);
  }
  for (const sign of both) {
    const u = x + sign * r * 0.94;
    k.hoop(trim, front, [u, top - 0.22], [[0.145, d], [0.145, d + r], [0.09, d + r + 0.05], [0.045, d + r - 0.035]], 12);
    bead(shade, u, top - 0.22, d + r * 0.91, 0.07);
  }
  s.box(trim, x, d, 2.8 * r, 2.8 * r, top - 0.12, top);
}

function balustrade(x, y, w, d, bow = 0) {
  const n = Math.round(w / 0.26);
  const z = (u) => d + bow * (1 - (u * 2 / w) ** 2);
  for (const u of row(n, w / n)) {
    k.turned(trim, x + u, -z(u), [[0.1, y], [0.073, y + 0.12], [0.106, y + 0.24],
      [0.048, y + 0.47], [0.093, y + 0.58]], 7);
  }
  for (let i = 0; i < n; i++) {
    const u = w * (i / n - 0.5), v = u + w / n;
    for (const h of [0, 0.64]) beam(stone, [x + u, y + h, z(u)], [x + v, y + h, z(v)], 0.17);
  }
}

// Two arched bays at either end of the central loggia. Bars run up into the
// curve, and glass sits back from the face to cast a real shadow.
function archedBay(x, width, y, spring, d, lower = false) {
  const r = width / 2, depth = 0.28, a = d - depth;
  k.face(pane, front, k.arched(x, width, y, spring + r, r, 24), a);
  k.hoop(trim, front, [x, spring], [[r + 0.24, d - 0.14], [r + 0.24, d + 0.02], [r + 0.09, d + 0.12], [r, d + 0.08], [r, a - 0.02]], 24, 0, 0.5);
  for (const sign of both) {
    strip(trim, x + (r + 0.11) * sign, 0.22, y - 0.1, spring, d + 0.03, depth + 0.12);
    strip(stone, x + (r + 0.11) * sign, 0.37, spring - 0.14, spring + 0.05, d + 0.12, 0.36);
  }
  strip(stone, x, 0.33, spring + r - 0.1, spring + r + 0.32, d + 0.19, 0.44);
  const bar = lower ? iron : trim;
  for (const u of row(3, width / 4)) strip(bar, x + u, lower ? 0.055 : 0.11, y, lower ? y + 2.48 : spring + sqrt(r * r - u * u), a + 0.085);
  strip(bar, x, width, lower ? y + 2.45 : spring, lower ? y + 2.53 : spring + 0.13, a + 0.09);
}

// The raised forecourt meets the falling ground on the right, where more
// steps are visible. Keep the bottom buried even after terrain smoothing.
for (let i = 0; i < 9; i++) {
  const out = 3.45 - i * 0.27;
  s.box(i % 2 ? base : dark, 0, (out - 1.54) / 2, 24.3, out + 1.54, -2.13, 0.65 - (8 - i) * 0.155);
}
for (const sign of both) {
  const x = 9.48 * sign, a = Math.min(7.03 * sign, 11.93 * sign);
  k.wall(stone, front, a, a + 4.9, -2, 15, -0.02, [
    { u0: x - 1.55, u1: x + 1.55, y0: 0.65, y1: 5.13, deep: 0.28, arch: true },
    { u0: x - 1.38, u1: x + 1.38, y0: 7.39, y1: 13.57, deep: 0.28, arch: true },
  ]);
  archedBay(x, 3.1, 0.65, 3.58, -0.02, true);
  archedBay(x, 2.76, 7.39, 12.19, -0.02);
  balustrade(x, 6.8, 2.81, 0.06);
  for (const [y, h, out] of [[5.87, 0.16, 0.11], [6.42, 0.19, 0.22], [6.6, 0.14, 0.32], [14.37, 0.11, 0.12], [14.89, 0.22, 0.3]]) strip(trim, x, 5, y, y + h, out, out + 0.1);
  k.row(trim, front, x - 2.31, x + 2.31, 0.39, 0.21, 14.56, 14.91, -0.03, 0.22);
  balustrade(x, 15.18, 4.92, 0.06);
}

// Central glazed doors and the large panes on the piano nobile.
for (const [bottom, top, d] of [[0.65, 5.6, -0.35], [6.73, 13.28, -0.51]]) {
  strip(iron, 0, 7.6, bottom, top, d - 0.07);
  for (const x of [-2.4, 0, 2.4]) {
    strip(pane, x, 2.3, bottom, top, d);
    strip(fascia, x, 0.065, bottom, top, d + 0.044);
    strip(fascia, x, 2.29, bottom + (bottom < 1 ? 2.43 : 4.54), bottom + (bottom < 1 ? 2.5 : 4.69), d + 0.048);
    if (bottom > 1) balustrade(x, 6.87, 1.87, 0.69, 0.29);
  }
}
for (const sign of both) column(sign * 1.2, 0.42, 0.65, 5.59, 0.32);
for (const x of row(4, 2.4)) column(x, 0.65, 6.73, 13.31, 0.375, true);
for (const [y, top, w, d] of [[5.59, 6.54, 7.68, 0.74], [6.55, 6.74, 7.8, 0.93], [13.31, 14.25, 7.7, 0.76], [14.25, 18.33, 14.21, 0.71]]) {
  strip(stone, 0, w, y, top, d, 2.25);
  strip(trim, 0, w + 0.14, top - 0.17, top + 0.05, d + 0.22, 0.32);
  strip(trim, 0, w, y, y + 0.12, d + 0.13, 0.25);
}
k.row(trim, front, -7, 7, 0.53, 0.27, 17.68, 18.2, 0.7, 1.02);
strip(trim, 0, 14.65, 18.25, 18.57, 1.18, 2.73);
for (const x of [-2.36, 0, 2.36]) {
  k.hoop(trim, front, [x, 16.08], [[0.83, 0.71], [0.8, 0.88], [0.71, 0.92], [0.68, 0.75]], 24);
  k.hoop(dark, front, [x, 16.08], [[0.68, 0.75], [0.002, 0.75]], 24);
  bead(bright, x, 16.23, 0.79, 0.21);
  strip(trim, x, 0.27, 15.78, 16.11, 0.96, 0.2);
  strip(trim, x, 0.62, 15.76, 15.86, 0.99, 0.23);
}

// Four allegories in their niches. The contours of the robes and the reliefs
// above are suggested at street scale, not copies of the sculpture.
function niche(x, d, lean) {
  k.face(shade, front, k.arched(x, 1.65, 7.3, 10.96, 0.825), d + 0.01);
  k.hoop(trim, front, [x, 10.135], [[0.94, d], [0.94, d + 0.14], [0.81, d + 0.13], [0.81, d]], 16, 0, 0.5);
  for (const sign of both) strip(trim, x + sign * 0.87, 0.12, 7.2, 10.15, d + 0.13, 0.14);
  strip(trim, x, 1.25, 6.81, 7.26, d + 0.39, 0.45);
  strip(stone, x, 1.08, 7.24, 7.53, d + 0.42, 0.47);
  k.turned(bright, x, -d - 0.24, [[0.38, 7.52], [0.33, 7.85], [0.24, 8.53], [0.17, 8.8], [0.27, 9.17], [0.1, 9.33]], 10);
  for (const t of row(5, 0.46)) {
    beam(trim, [x + 0.38 * sin(t), 7.55, d + 0.24 + 0.38 * cos(t)], [x + 0.2 * sin(t), 8.72, d + 0.24 + 0.2 * cos(t)], 0.048);
  }
  k.turned(trim, x + lean * 0.05, -d - 0.25, [[0.11, 9.25], [0.18, 9.48], [0.16, 9.68], [0.02, 9.76]], 10);
  for (const j of both) {
    const elbow = [x + j * 0.34, 8.85, d + 0.42];
    beam(trim, [x + j * 0.22, 9.18, d + 0.29], elbow, 0.17);
    beam(trim, elbow, [x + j * 0.24, 8.71 + lean * j * 0.37, d + 0.53], 0.13);
  }
}
function pavilion(sign, inner) {
  const x = (inner ? 5.34 : 14) * sign, w = inner ? 3.49 : 4.14, d = inner ? 0.94 : 0.33;
  strip(stone, x, w, -2.18, 14.74, d, d + 1.62);
  strip(base, x, w + 0.07, -2.2, 1.53, d + 0.06, d + 1.68);
  for (let i = 0; i < 10; i++) strip(i % 2 ? trim : shade, x, w - 0.06, 1.58 + i * 0.42, 1.96 + i * 0.42, d + 0.039);
  for (const [y, h, out] of [[5.83, 0.17, 0.1], [6.43, 0.16, 0.23], [6.59, 0.19, 0.36], [13.32, 0.21, 0.16], [14.06, 0.17, 0.28], [14.68, 0.24, 0.41]]) {
    strip(trim, x, w + out, y, y + h, d + out, d + out + 1.57);
  }
  k.row(trim, front, x - w / 2, x + w / 2, 0.46, 0.23, 14.23, 14.69, d - 0.01, d + 0.34);
  pediment(x, w + 0.33, 15, 1.42, d + 0.29, 0.17);
  if (inner) {
    strip(stone, x, 1.63, 1.56, 4.49, d + 0.14, 0.18);
    strip(shade, x, 1.29, 1.74, 4.22, d + 0.17);
    strip(trim, x, 1.06, 1.82, 4.15, d + 0.19);
    pediment(x, 1.86, 4.57, 0.56, d + 0.24, 0.09);
  } else {
    k.turned(slate, x, 1.62, [[1.84, 15], [1.84, 16.46], [1.53, 17.12], [0.92, 17.58], [0.21, 17.77]], 20);
    k.turned(zinc, x, 1.62, [[0.22, 17.73], [0.12, 18.08], [0.01, 18.4]], 10);
    for (const j of both) k.turned(trim, x + j * 1.72, -0.22, [[0.18, 14.9], [0.09, 15.18], [0.19, 15.42], [0.04, 15.74]], 10);
  }
  for (const j of both) column(x + j * (inner ? 1.19 : 1.27), d + 0.04, 6.76, 13.35, 0.304, true);
  niche(x, d, sign * (inner ? 1 : -1));
  strip(trim, x, 1.64, 11.39, 12.64, d + 0.1, 0.12);
  strip(base, x, 1.45, 11.56, 12.47, d + 0.12);
}
for (const sign of both) {
  pavilion(sign, true);
  pavilion(sign, false);
}

// Glazed thermal window, crowned by a low curved pediment. The roof behind
// follows the same section across the full depth of the lantern.
s.box(stone, 0, -4.37, 9.41, 8.47, 17.5, 23.17);
s.skin(lead, times(13, (i) => {
  const t = i / 12;
  return lift(box(-4.74 * (1 - 0.995 * t), 4.74 * (1 - 0.995 * t), -0.08, 8.65), 23.17 + 2.03 * (2 * t - t * t));
}));
k.wall(stone, front, -4.74, 4.74, 18.54, 23.35, 0.57,
  [{ u0: -3.58, u1: 3.58, y0: 18.62, y1: 22.26, deep: 0.29, arch: true }]);
for (const sign of both) {
  const x = 4.37 * sign;
  strip(stone, x, 0.68, 18.55, 23.45, 0.76, 1.02);
  strip(trim, x, 0.83, 22.71, 23.12, 0.87, 1.13);
}
k.face(pane, front, k.arched(0, 7.16, 18.6, 22.26, 3.58, 24), 0.28);
for (const x of row(13, 0.54)) {
  const pier = Math.abs(Math.abs(x) - 1.08) < 0.01;
  strip(pier ? trim : fascia, x, pier ? 0.34 : 0.051, 18.61, 18.68 + sqrt(3.58 ** 2 - x * x), pier ? 0.73 : 0.34, pier ? 0.49 : 0.08);
}
for (let i = 0; i < 8; i++) strip(fascia, 0, 2 * sqrt(3.58 ** 2 - (0.44 * i) ** 2), 18.68 + 0.44 * i, 18.73 + 0.44 * i, 0.35);
k.hoop(trim, front, [0, 18.68], [[4.13, 0.54], [4.1, 0.78], [3.69, 0.78], [3.58, 0.69], [3.58, 0.28]], 36, 0, 0.5);
for (let i = 1; i < 24; i++) bead(shade, 3.87 * cos(i * PI / 24), 18.68 + 3.87 * sin(i * PI / 24), 0.76, 0.077);
strip(trim, 0, 9.73, 23.07, 23.41, 0.91, 1.34);
pediment(0, 9.81, 23.47, 2.27, 0.74, 0.26);
k.row(trim, front, -4.74, 4.74, 0.22, 0.105, 22.96, 23.09, 0.55, 0.83);

// The model stands on the axis of the dome, 24 m back from the square.
k.move(0, 0, 24);
k.turn(137.2798);
mkdirSync(".cache", { recursive: true });
const file = ".cache/angers-theatre.glb";
writeFileSync(file, k.save());
if (process.argv[2]) await addLandmark(process.argv[2], file, {
  name: "Grand Théâtre", building: "w126922649", by: "Alexandrevbr", at: [47.470824, -0.552409],
  source: "https://www.data.gouv.fr/datasets/mns-lidar-hd", license: "CC-BY-4.0", credit: "IGN, LiDAR HD",
  notes: "Drawn in site/scripts/art/angers-theatre.mjs. The plan follows OpenStreetMap. IGN LiDAR HD gives the vault over the foyer, drum, lantern and stage roof. The column profiles, sculpture, doors, roof details, colours and illumination are estimates from open photographs. Rear bays are schematic. See SOURCES.md.",
}, console.log);

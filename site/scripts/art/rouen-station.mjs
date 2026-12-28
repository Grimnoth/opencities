// node site/scripts/art/rouen-station.mjs
// Origin on the axis of the station at the front wall, 32.53 m in the IGN scan.
// Local x runs along the lettering, north goes into the hall. See Rouen's SOURCES.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { gothic, ngon, sides, square } from "./gothic.mjs";
import { box, lift } from "./masonry.mjs";
import { beamFor, portable, times } from "./rouen.mjs";
const k = gothic(),
  { s } = k,
  beam = beamFor(s),
  both = [-1, 1];
const { sin, cos, PI, abs, sqrt, max } = Math;
const stone = "ashlar #dbc7a6",
  pale = "stone #eee1c8",
  edge = "stone #c5ac8b",
  recess = "stone #877461",
  jamb = "ashlar #c9b698",
  base = "stone #aea291";
const dark = "metal #303335",
  frame = "metal #4e625f",
  green = "copper #48867a",
  mint = "copper #77af9b",
  bronze = "metal #613f37",
  lead = "lead #797976",
  slate = "slate #555960",
  glass = "glass #354653",
  light = "glass #57707a",
  canopy = "metal #597e84",
  concrete = "concrete #b3afa4";
const front = sides(box(-21, 21, 0, 44))[0];
const row = (n, p) => times(n, (i) => (i - (n - 1) / 2) * p);
function strip(m, f, x, y, w, h, d, r = 0.075) {
  k.block(m, f, x - w / 2, x + w / 2, y, y + h, d - r, d);
}
function line(m, f, x, y, v, t, d, r) {
  beam(m, f.at(x, y, d), f.at(v, t, d), r);
}
function bead(m, f, x, y, r, d) {
  k.hoop(
    m,
    f,
    [x, y],
    [
      [r, d],
      [r * 0.75, d + r * 0.37],
      [0.001, d + r * 0.62],
    ],
    10,
  );
}
function arch(m, f, u, y, r, h, d, t, n = 24) {
  const at = (i, q) => f.at(u + (r + q) * cos((PI * i) / n), y + (h + q) * sin((PI * i) / n), d);
  for (let i = 0; i < n; i++) s.quad(m, at(i, t), at(i + 1, t), at(i + 1, 0), at(i, 0));
}
function oculus(f, x, y, r, d, bars = false) {
  k.hoop(
    edge,
    f,
    [x, y],
    [
      [r + 0.08, d],
      [r + 0.04, d + 0.12],
      [r, d + 0.1],
      [r, d + 0.025],
    ],
    32,
  );
  k.hoop(
    glass,
    f,
    [x, y],
    [
      [r, d + 0.025],
      [0.001, d + 0.025],
    ],
    32,
  );
  if (bars)
    for (let sign of both)
      line(dark, f, x - r * 0.7, y - r * 0.7 * sign, x + r * 0.7, y + r * 0.7 * sign, d + 0.05, 0.047);
}
function windowBay(f, u, y, w, h, d, count = 2) {
  strip(recess, f, u, y, w + 0.16, h + 0.18, d + 0.04);
  strip(glass, f, u, y + 0.08, w, h, d + 0.06, 0.03);
  for (let j = 0; j <= count; j++) strip(frame, f, u + w * (j / count - 0.5), y + 0.08, 0.06, h, d + 0.115);
  for (let t of [0.12, 0.69, 1]) strip(frame, f, u, y + t * h, w, 0.06, d + 0.118);
  strip(pale, f, u, y - 0.06, w + 0.35, 0.115, d + 0.21, 0.25);
}
// Five shopfront arches, with the doors and transoms behind the masonry.
function entrance(f, x, d) {
  const r = 1.86;
  k.face(dark, f, k.arched(x, r * 2, 0, 3.54, 0.9), d);
  k.face(green, f, k.arched(x, 3.48, 0.06, 3.36, 0.74), d + 0.03);
  for (let offset of row(4, 0.81)) strip(glass, f, x + offset, 0.12, 0.735, 2.38, d + 0.058, 0.035);
  for (let side of both) {
    strip(edge, f, x + side * 1.95, 0, 0.2, 2.72, d + 0.09, 0.21);
    strip(base, f, x + side * 2.08, 0, 0.38, 0.55, d + 0.14, 0.21);
  }
  strip(frame, f, x, 2.49, 3.48, 0.12, d + 0.12);
  arch(edge, f, x, 2.64, r, 0.9, d + 0.08, 0.27);
  arch(pale, f, x, 2.64, r + 0.27, 1.17, d + 0.11, 0.09);
  for (let i = 1; i < 13; i++) {
    const a = (i * PI) / 13;
    line(jamb, f, x + r * cos(a), 2.64 + 0.9 * sin(a), x + (r + 0.27) * cos(a), 2.64 + 1.17 * sin(a), d + 0.094, 0.026);
  }
}
// Rounded tracery of the station windows, with two oculi per group and a taller central light.
function facadeBay(x) {
  const f = front;
  entrance(f, x, 0.025);
  for (let i of [-1, 0, 1]) {
    const u = x + 1.16 * i,
      y = i ? 8.23 : 9.57;
    k.face(recess, f, k.arched(u, 0.96, 4.75, y + 0.48, 0.48), 0.035);
    k.face(glass, f, k.arched(u, 0.82, 4.8, y + 0.41, 0.41), 0.063);
    arch(pale, f, u, y, 0.48, 0.48, 0.085, 0.064);
    for (let j of both) strip(edge, f, u + 0.45 * j, 4.75, 0.074, y - 4.75, 0.11);
    strip(dark, f, u, 4.75, 0.04, y - 4.35, 0.098);
    for (let t of [5.47, 6.85, 8.2]) strip(dark, f, u, t, 0.82, 0.055, 0.094);
    if (i) oculus(f, u, 9.52, 0.46, 0.05, true);
    windowBay(f, u, 10.36, 0.78, 0.62, 0.06, 2);
    if (!i) {
      arch(pale, f, u, 11.06, 0.35, 0.29, 0.16, 0.085);
      bead(edge, f, u, 11.12, 0.18, 0.13);
    }
  }
  strip(pale, f, x, 11.81, 4.48, 0.18, 0.22, 0.28);
}
for (let x of row(5, 4.6)) facadeBay(x);
for (let sign of both) {
  for (let a of [2.3, 6.9]) {
    const u = sign * a,
      t = a < 4 ? 15.05 : 13.33;
    strip(jamb, front, u, 3.9, 0.85, t - 3.9, 0.19, 0.25);
    strip(pale, front, u, 4.9, 0.96, 2.93, 0.26, 0.23);
    for (let v of [-0.22, 0, 0.22]) strip(edge, front, u + v, 8.24, 0.055, t - 8.28, 0.32, 0.25);
    strip(pale, front, u, 8.05, 0.82, t - 8.05, 0.29, 0.12);
    for (let y of [7.89, 8.12, t - 0.17]) strip(pale, front, u, y, 1, 0.14, 0.42, 0.3);
    for (let j = 0; j < 6; j++) {
      const q = (j * PI) / 3;
      bead(edge, front, u + 0.22 * sin(q), 7.4 + 0.22 * cos(q), 0.09, 0.275);
    }
    bead(pale, front, u, 7.4, 0.155, 0.31);
  }
}
// A rising cornice over the glazed screen. The vault behind is slightly lower at the outer edges.
const top = (x) => 19.34 - 0.022 * x * x;
const fan = (x) => 12.3 + 5.68 * sqrt(max(0, 1 - (x / 11.22) ** 2));
function archWall(f, back = false) {
  const crown = times(57, (i) => {
    let x = 12.6 - i * 0.45;
    return [x, top(x)];
  });
  k.slab(stone, f, [[-12.6, 0], [12.6, 0], ...crown], -0.58, 0);
  const span = times(61, (i) => {
    let u = 11.22 * cos((i * PI) / 60);
    return [u, fan(u)];
  });
  k.face(glass, f, span, 0.021);
  for (let j = 0; j < 60; j++) {
    let [x, y] = span[j],
      [v, t] = span[j + 1];
    s.quad(
      j % 2 ? pale : stone,
      f.at(x, y, 0.156),
      f.at(v, t, 0.156),
      f.at(v * 1.029, t + 0.34, 0.156),
      f.at(x * 1.029, y + 0.34, 0.156),
    );
    line(edge, f, x, y, v, t, 0.137, 0.107);
  }
  for (let a of row(45, 0.49)) strip(dark, f, a, 12.27, 0.048, fan(a) - 12.27, 0.097);
  for (let y of [12.4, 13.21, 14.4, 15.55, 16.71, 17.33])
    strip(frame, f, 0, y, 22.4 * sqrt(1 - ((y - 12.3) / 5.68) ** 2), 0.052, 0.124);
  for (let a of row(11, 2)) strip(frame, f, a, 12.27, 0.092, fan(a) - 12.27, 0.141);
  for (let i = 1; i < crown.length; i++) {
    const [a, y] = crown[i - 1],
      [b, z] = crown[i];
    line(edge, f, a, y - 0.1, b, z - 0.1, 0.17, 0.22);
    line(lead, f, a, y + 0.06, b, z + 0.06, 0.19, 0.15);
  }
  strip(pale, f, 0, 11.94, 22.5, 0.4, 0.32, 0.42);
  for (let sign of both) {
    strip(pale, f, sign * 12.23, 4.84, 0.39, 11.25, 0.25, 0.35);
    strip(edge, f, sign * 12.23, 15.83, 0.69, 0.19, 0.38, 0.42);
    bead(stone, f, sign * 12.23, 16.3, 0.31, 0.16);
  }
  if (back)
    for (let x of row(5, 4.6)) {
      windowBay(f, x, 8, 3.1, 3.4, 0.02, 4);
      windowBay(f, x, 4.25, 3.1, 2.4, 0.02, 4);
    }
}
archWall(front);
archWall(sides(box(-12.6, 12.6, 0, 44.1))[2], true);
// Two small figures beneath the central parapet. The sacks and folds are simplified.
function bearer(sign) {
  const x = sign * 2.32,
    f = front;
  const ring = (w, h, z, dx = 0) =>
    times(10, (i) => f.at(x + dx + cos((i * PI) / 5) * w, h, z - sin((i * PI) / 5) * w * 0.73));
  s.skin(pale, [
    ring(0.45, 15.15, 0.42),
    ring(0.34, 16.65, 0.46),
    ring(0.45, 17.37, 0.54),
    ring(0.58, 18.43, 0.68),
    ring(0.26, 18.74, 0.72),
  ]);
  for (let a of row(5, 0.137)) line(stone, f, x + a, 15.29, x + a - sign * 0.13, 17.72 - abs(a), 0.78, 0.075);
  s.skin(stone, [ring(0.2, 18.5, 0.94), ring(0.34, 18.99, 1), ring(0.29, 19.34, 1), ring(0.09, 19.41, 1)]);
  s.skin(edge, [ring(0.04, 19.18, 0.77), ring(0.61, 19.47, 0.66), ring(0.56, 20.56, 0.52), ring(0.18, 20.88, 0.5)]);
  for (let side of both) {
    line(pale, f, x + side * 0.4, 18.35, x + side * 0.65, 18.79, 0.92, 0.21);
    line(pale, f, x + side * 0.65, 18.79, x + side * 0.42, 19.54, 1.04, 0.2);
  }
  for (let y of [14.93, 15.14, 20.78, 21.32]) strip(pale, f, x, y, 1.37, 0.2, 1.13, 1.31);
}
strip(stone, front, 0, 18.13, 5.75, 3.64, 0.52, 1.74);
strip(pale, front, 0, 21.6, 6, 0.29, 0.78, 1.99);
strip(edge, front, 0, 21.9, 6.1, 0.16, 0.86, 2.2);
for (let sign of both) {
  strip(pale, front, sign * 2.32, 14.86, 1.05, 6.48, 0.46, 0.74);
  bearer(sign);
  for (let i = 0; i < 8; i++) {
    const q = (i * PI) / 4;
    bead(jamb, front, sign * 1.18 + cos(q) * 0.4, 19.69 + sin(q) * 0.41, 0.2, 0.53);
  }
}
strip(pale, front, 0, 18.16, 0.43, 3.29, 0.69, 0.22);
// Copper letters on the edge of the projecting canopy. Draw strokes rather than using a font.
function signboard() {
  const shapes = {
    G: [[0.93, 0.8, 0.78, 1, 0.2, 1, 0, 0.78, 0, 0.2, 0.22, 0, 0.86, 0, 1, 0.15, 1, 0.49, 0.59, 0.49]],
    A: [
      [0, 0, 0.47, 1, 0.53, 1, 1, 0],
      [0.22, 0.42, 0.78, 0.42],
    ],
    R: [
      [0, 0, 0, 1, 0.7, 1, 0.94, 0.87, 0.94, 0.65, 0.76, 0.53, 0, 0.53],
      [0.5, 0.53, 1, 0],
    ],
    E: [
      [1, 1, 0, 1, 0, 0, 1, 0],
      [0, 0.52, 0.78, 0.52],
    ],
    D: [[0, 0, 0, 1, 0.63, 1, 1, 0.76, 1, 0.24, 0.63, 0, 0, 0]],
    O: [[0.2, 0, 0, 0.22, 0, 0.79, 0.2, 1, 0.8, 1, 1, 0.79, 1, 0.22, 0.8, 0, 0.2, 0]],
    U: [[0, 1, 0, 0.22, 0.22, 0, 0.76, 0, 1, 0.22, 1, 1]],
    N: [[0, 0, 0, 1, 1, 0, 1, 1]],
  };
  const words = "GARE DE ROUEN";
  for (let i = 0; i < words.length; i++)
    for (let stroke of shapes[words[i]] ?? []) {
      const x = (i - 6) * 0.965 - 0.35;
      for (let j = 2; j < stroke.length; j += 2)
        line(
          canopy,
          front,
          x + stroke[j - 2] * 0.7,
          4.92 + stroke[j - 1] * 0.78,
          x + stroke[j] * 0.7,
          4.92 + stroke[j + 1] * 0.78,
          4.38,
          0.074,
        );
    }
}
s.box(light, 0, 2.2, 27.4, 4.5, 4.52, 4.71);
for (let x of row(23, 1.22)) strip(frame, front, x, 4.5, 0.07, 0.29, 4.52, 4.56);
strip(canopy, front, 0, 4.5, 27.72, 0.39, 4.59, 0.24);
strip(mint, front, 0, 4.81, 27.78, 0.075, 4.68, 0.37);
for (let x of row(6, 4.6)) {
  beam(frame, [x, 2.15, 0], [x, 4.54, 2.48], 0.13);
  beam(dark, [x, 3.5, 0], [x, 4.49, 4.48], 0.11);
  beam(frame, [x, 4.46, 0], [x, 4.46, 4.49], 0.16);
}
signboard();
// The clock was built as four separate, projecting dials. The markings and hands
// are geometry, including the small divisions outside the Roman numerals.
function dial(f) {
  const y = 27.46;
  k.hoop(
    bronze,
    f,
    [0, y],
    [
      [1.69, 0.035],
      [1.69, 0.29],
      [1.59, 0.36],
      [1.5, 0.36],
      [1.5, 0.25],
    ],
    72,
  );
  k.hoop(
    "lamp #f3ebd2",
    f,
    [0, y],
    [
      [1.51, 0.255],
      [0.001, 0.255],
    ],
    72,
  );
  for (let r of [1.435, 1.33, 0.81])
    k.hoop(
      dark,
      f,
      [0, y],
      [
        [r, 0.262],
        [r - 0.018, 0.262],
      ],
      72,
    );
  for (let i = 0; i < 60; i++) {
    const a = (i * PI) / 30;
    line(dark, f, 1.365 * sin(a), y + 1.365 * cos(a), 1.445 * sin(a), y + 1.445 * cos(a), 0.28, i % 5 ? 0.021 : 0.045);
  }
  const nums = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
  nums.forEach((text, i) => {
    const a = (i * PI) / 6;
    const pt = (x, z) => [x * cos(a) + z * sin(a), y + z * cos(a) - x * sin(a)];
    for (let j = 0; j < text.length; j++) {
      const u = (j - (text.length - 1) / 2) * 0.164;
      const pen = (x, z, v, t, w = 0.038) => line(dark, f, ...pt(u + x, z), ...pt(u + v, t), 0.291, w);
      const c = text[j];
      if (c === "I") pen(0, 0.88, 0, 1.26);
      else
        for (let side of both) pen(c === "X" ? -side * 0.069 : 0, 0.88, side * 0.069, 1.26, side === 1 ? 0.027 : 0.04);
      pen(-0.078, 1.26, 0.078, 1.26, 0.022);
      pen(-0.078, 0.88, 0.078, 0.88, 0.022);
    }
  });
  for (let [a, r, t, d] of [
    [-1.11, 0.84, 0.107, 0.345],
    [1.05, 1.24, 0.076, 0.4],
  ]) {
    const q = (x, v) => [v * sin(a) + x * cos(a), y + v * cos(a) - x * sin(a)];
    k.slab(dark, f, [q(-t, -0.18), q(t, -0.18), q(t * 0.58, 0.64 * r), q(0, r), q(-t * 0.58, 0.64 * r)], d - 0.04, d);
  }
  bead(bronze, f, 0, y, 0.145, 0.43);
  // Curved copper hood with a dark soffit and a point above the noon mark.
  for (let sign of both) {
    let pt = (t, d, h = 0) =>
      f.at(sign * 1.865 * cos((t * PI) / 2), y + 0.025 + 2.35 * sin((t * PI) / 2) - 0.43 * sin(t * PI) + h, d);
    for (let i = 0; i < 16; i++) {
      let a = i / 16,
        b = (i + 1) / 16;
      let span = [pt(a, -0.42), pt(b, -0.42), pt(b, 0.85), pt(a, 0.85)];
      s.quad(green, ...(sign > 0 ? span : span.reverse()));
      s.quad(bronze, ...span.reverse());
      beam(bronze, pt(a, 0.85), pt(b, 0.85), 0.11);
      beam(mint, pt(a, 0.85, 0.1), pt(b, 0.85, 0.1), 0.064);
    }
    strip(bronze, f, 1.83 * sign, 26.36, 0.15, 1.22, 0.54, 0.49);
    line(bronze, f, sign * 1.83, 26.42, sign * 1.83, 27.56, 0.54, 0.11);
  }
}
const clock = [19.4, 1.37],
  shaft = square(clock, 1.68);
k.lathe(stone, clock, 4, [
  [1.68, -0.3],
  [1.68, 22],
  [1.74, 24.5],
  [1.96, 25.7],
  [1.96, 26.14],
  [1.7, 27.3],
  [1.68, 29.3],
]);
for (let y of [5, 21.5, 22.37, 24.98, 25.91]) {
  const w = y >= 24 ? 0.26 : 0;
  k.ledge(pale, shaft, [
    [w, y - 0.23],
    [w + 0.18, y - 0.08],
    [w + 0.18, y],
    [w + 0.07, y + 0.045],
  ]);
}
for (let f of sides(shaft)) {
  for (let i of [-1, 0, 1]) {
    const u = i * 0.6;
    for (let j = 0; j < 3; j++) {
      let y = 12.58 + j * 2.7 + 0.35 * i;
      strip(edge, f, u, y, 0.49, 2.52, 0.045);
      strip(i === 0 ? recess : jamb, f, u, y + 0.085, 0.355, 2.42, 0.066);
      strip(pale, f, u - 0.213, y, 0.068, 2.58, 0.116);
    }
    k.face(recess, f, k.arched(u, 0.47, 22.53, 24.38, 0.26), 0.125);
    k.face(jamb, f, k.arched(u, 0.34, 22.54, 24.29, 0.19), 0.151);
    arch(pale, f, u, 24.11, 0.237, 0.27, 0.15, 0.059);
  }
  for (let e of both) {
    strip(pale, f, e * 1.59, 14, 0.14, 7.53, 0.1);
    for (let j = 0; j < 6; j++) {
      bead(edge, f, e * (0.63 + j * 0.16), 25.18 + j * j * 0.047, 0.19, 0.41);
      bead(pale, f, e * (0.63 + j * 0.16), 25.18 + j * j * 0.047, 0.102, 0.515);
    }
    for (let j = 0; j < 4; j++) strip(pale, f, e * 1.54, 23.2 + j * 0.59, 0.25 + j * 0.09, 0.5, 0.18 + j * 0.124);
  }
  dial(f);
}
k.lathe(
  green,
  clock,
  8,
  [
    [1.86, 28.27],
    [1.7, 29.4],
    [1.49, 29.62],
    [1.46, 30.49],
    [1.53, 30.6],
    [1.6, 31.12],
    [1.63, 31.21],
    [1.25, 31.82],
    [1.25, 32.65],
    [0.84, 33.13],
  ],
  -90,
);
for (let f of sides(ngon(clock, 1.46, 8, -90))) {
  for (let u of row(3, 0.365)) {
    k.face(frame, f, k.arched(u, 0.25, 29.53, 30.36, 0.14), 0.078);
    arch(mint, f, u, 30.2, 0.125, 0.16, 0.098, 0.039);
  }
  for (let u of row(8, 0.15)) line(mint, f, u, 30.56, u * 1.1, 31.18, 0.142, 0.037);
  strip(mint, f, 0, 31.12, 1.38, 0.105, 0.23, 0.17);
  strip(mint, f, 0, 31.8, 1.14, 0.087, -0.09, 0.24);
  strip(frame, f, 0, 31.97, 0.91, 0.33, -0.148, 0.09);
}
for (let [x, n] of ngon(clock, 1.245, 8, -90)) {
  k.turned(
    green,
    x,
    n,
    [
      [0.085, 31.38],
      [0.08, 32.5],
      [0.13, 32.56],
      [0.103, 32.68],
      [0.043, 32.86],
      [0.028, 33.8],
      [0.008, 34],
    ],
    8,
  );
  k.turned(
    mint,
    x,
    n,
    [
      [0.02, 33.54],
      [0.076, 33.62],
      [0.026, 33.69],
    ],
    8,
  );
}
// A shorter stone turret with a slate cap closes the opposite end of the facade.
const left = [-19.04, 1.22];
k.lathe(
  stone,
  left,
  8,
  [
    [1.82, -0.45],
    [1.82, 14.61],
    [1.91, 14.67],
    [1.91, 14.94],
  ],
  0,
);
k.lathe(slate, left, 8, [
  [2, 14.94],
  [1.43, 16.67],
  [0.78, 18.05],
  [0.62, 18.82],
  [0.28, 19.04],
]);
for (let f of sides(ngon(left, 1.82, 8))) {
  k.face(recess, f, k.arched(0, 0.69, 12.58, 14.57, 0.42), 0.065);
  arch(pale, f, 0, 14.16, 0.35, 0.42, 0.13, 0.105);
  strip(pale, f, 0, 12.44, 1, 0.165, 0.2, 0.3);
  k.slab(
    stone,
    f,
    [
      [-0.73, 14.87],
      [0.73, 14.87],
      [0.3, 15.48],
      [0, 16.7],
      [-0.3, 15.48],
    ],
    -0.52,
    0.11,
  );
}
for (let sign of both) {
  const pts = times(23, (i) => {
    let t = i / 22;
    return [sign * (12.4 + 6 * t), 13.58 + 2.6 * (1 - t) ** 2];
  });
  const ring = [[sign * 12.39, 0], [sign * 18.415, 0], ...pts.slice().reverse()];
  k.slab(stone, front, ring, -2, 0);
  for (let j = 1; j < pts.length; j++) {
    line(lead, front, ...pts[j - 1], ...pts[j], 0.08, 0.17);
    line(edge, front, pts[j - 1][0], pts[j - 1][1] - 0.19, pts[j][0], pts[j][1] - 0.19, 0.18, 0.145);
  }
  const u = sign * 15.54;
  oculus(front, u, 10.43, 0.47, 0.03);
  for (let y of [4.93, 6.06]) windowBay(front, u, y, 0.83, 1.06, 0.08, 1);
  strip(pale, front, u, 7.67, 1.59, 0.22, 0.21, 0.23);
  for (let y of [4.92, 8.52]) for (let q of both) strip(edge, front, u + q * 1.74, y, 1.64, 0.18, 0.22, 0.25);
  for (let v of both) bead(edge, front, u + 1.24 * v, 7.46, 0.223, 0.09);
  for (let v of row(3, 1.39)) windowBay(front, u + v, 0.38, 1.12, 2.42, 0.066);
}
// Roof over the passenger hall. Longitudinal panels and a raised glazed lantern.
function vault(f, x, width, y, rise, depth, length, material, n, bays) {
  const at = (i, t, h = 0) =>
    f.at(x + width * (i / n - 0.5), y + rise * (1 - ((2 * i) / n - 1) ** 2) + h, depth - t * length);
  for (let i = 0; i < n; i++) {
    s.quad(material, at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1));
    beam(lead, at(i, 0, 0.026), at(i, 1, 0.026), 0.089);
    for (let j = 0; j <= bays; j++) beam(lead, at(i, j / bays, 0.046), at(i + 1, j / bays, 0.046), 0.094);
  }
  for (let j of [0, 1])
    k.slab(
      material,
      f,
      [
        [x - width / 2, y - 0.27],
        [x + width / 2, y - 0.27],
        ...times(n + 1, (i) => [x + width * (0.5 - i / n), y + rise * (1 - ((2 * i) / n - 1) ** 2)]),
      ],
      depth - j * length - 0.065,
      depth - j * length,
    );
}
vault(front, 0, 25.2, 15.62, 3.54, -0.54, 43.02, "lead #838887", 24, 8);
for (let side of both) {
  const f = sides(box(-12.56, 12.56, 0.1, 44))[side > 0 ? 1 : 3];
  k.pane(stone, f, -21.95, 21.95, 0, 15.66, 0);
  for (let u of row(8, 5.22)) windowBay(f, u, 12.69, 4.48, 2.56, 0.054, 5);
}
s.box(frame, 0, -22.77, 6.62, 32.55, 18.79, 20.71);
vault(front, 0, 6.8, 20.68, 1.05, -6.43, 32.65, light, 8, 22);
for (let f of sides(box(-3.31, 3.31, 6.5, 39.04))) {
  for (let u of row(Math.round(f.long / 1.49), 1.45)) windowBay(f, u, 19.3, 1.33, 1.2, 0.05, 2);
}
// The flanking offices step down to the transverse gallery. Side windows,
// dormers and later service buildings are spaced approximately.
const brick = "brick #a66450",
  tile = "brick #995342";
function wing(plan, top, stories, wall = stone, from = 0) {
  const faces = sides(plan);
  s.skin(wall, [lift(plan, from), lift(plan, top)]);
  k.lid(lead, plan, top + 0.015);
  k.ledge(pale, plan, [
    [0, top - 0.24],
    [0.24, top - 0.11],
    [0.24, top + 0.06],
  ]);
  for (let f of faces) {
    if (f.long < 4) continue;
    const n = max(1, Math.floor(f.long / 3.3)),
      pitch = f.long / n;
    for (let y of stories) {
      for (let u of row(n, pitch)) {
        windowBay(f, u, y, 1.56, 2.14, 0.074);
        strip(pale, f, u, y + 2.18, 1.88, 0.18, 0.18, 0.21);
        for (let e of both) strip(pale, f, u + 0.86 * e, y, 0.11, 2.22, 0.13, 0.16);
      }
      strip(edge, f, 0, y - 0.26, f.long, 0.115, 0.11, 0.14);
    }
  }
  return faces;
}
for (let sign of both) {
  const a = sign < 0 ? -20.91 : 12.48,
    b = a + 8.46;
  const sidesOfOffice = wing(box(a, b, 0.81, 28.46), 11.35, [1, 5.08, 8.48], brick, -0.6);
  const outer = sidesOfOffice[sign > 0 ? 1 : 3];
  s.skin(slate, [lift(box(a - 0.13, b + 0.13, 0.72, 28.63), 11.39), lift(box(a + 1.6, b - 1.6, 2.4, 27), 12.24)]);
  for (let x of row(6, 3.8)) {
    k.slab(
      pale,
      outer,
      [
        [x - 0.77, 11.38],
        [x + 0.77, 11.38],
        [x + 0.77, 12.42],
        [x, 12.77],
        [x - 0.77, 12.42],
      ],
      -1.8,
      -0.12,
    );
    windowBay(outer, x, 11.5, 0.91, 0.73, -0.091);
  }
  wing(box(a, b, 28.46, 44), 8.04, [4.34], jamb, -0.72);
}
wing(box(-24.4, -20.71, 6, 24), 4.61, [0.7], stone, -0.75);
const east = sides(box(30, 46, 6.35, 23))[0];
wing(box(20.3, 51.25, 7.64, 23.41), 5.24, [], stone, -0.53);
for (let x of row(6, 4.93)) {
  let face = sides(box(20.3, 51.25, 7.64, 23.41))[0];
  entrance(face, x, 0.075);
  arch(edge, face, x, 2.64, 2.22, 1.26, 0.13, 0.12);
}
function gable(f, w, h, top, d, length) {
  const a = w / 2;
  k.slab(
    stone,
    f,
    [
      [-a, h],
      [a, h],
      [0, top],
    ],
    d - length,
    d,
  );
  for (let sign of both) {
    const q = [
      f.at(0, top + 0.13, d + 0.23),
      f.at(sign * (a + 0.2), h, d + 0.23),
      f.at(sign * (a + 0.2), h, d - length),
      f.at(0, top + 0.13, d - length),
    ];
    s.quad(tile, ...(sign < 0 ? q : q.reverse()));
    line(pale, f, 0, top + 0.09, sign * a, h, d + 0.28, 0.23);
  }
}
s.box(stone, 38, -14.7, 15.92, 16.3, 5.22, 8.57);
gable(east, 16, 8.57, 13.3, -0.08, 16.52);
for (let u of row(9, 1.52)) windowBay(east, u, 5.75, 1, 6.05 - 0.57 * abs(u), -0.025);
for (let sign of both) {
  const x = sign < 0 ? 25.48 : 48.57,
    w = sign < 0 ? 9.44 : 5.15;
  s.box(stone, x, -15.08, w, 15.95, 5.2, 5.66);
  s.skin(tile, [lift(box(x - w / 2, x + w / 2, 7, 23.06), 5.65), lift(box(x - w / 2, x + w / 2, 10.64, 19.5), 7.39)]);
}
const west = sides(box(-57, -25, 27, 42))[1];
wing(box(-57, -25, 27, 40), 8.99, [0.85, 5.44], brick, -1.69);
gable(west, 13, 9, 11.62, 0, 32);
wing(box(-61, -52, 27.2, 42.4), 9.35, [1, 5.68], jamb, -2.61);
s.skin(tile, [lift(box(-61, -52, 27.2, 42.4), 9.37), lift(box(-56.8, -56.2, 31.7, 37.9), 12.34)]);
wing(box(-56.9, -20.5, 23.65, 27.12), 4.98, [0.84], stone, -1);
// The open car park spans most of the mapped outline above the cut.
// Carry the outside piers down to the sloping terrain on the track sides.
const deck = [
  [-60, 27.1],
  [-24, 27.1],
  [-24, 23],
  [50.3, 23],
  [50.3, 24.7],
  [60, 24.7],
  [60, 28.5],
  [65.4, 28.5],
  [65.1, 108.36],
  [52, 110],
  [-0.65, 110],
  [-0.65, 102.62],
  [-42.5, 102.62],
  [-58, 86.4],
  [-57.6, 46.8],
  [-65.7, 46.8],
];
const asphalt = "concrete #888687";
k.lid(asphalt, deck, 3.74);
k.lid(concrete, deck, 3.03, true);
for (let f of sides(deck)) {
  const w = f.long / 2;
  k.pane(concrete, f, -w, w, 3.02, 3.74, 0);
  if (f.mid[1] < 31 && abs(f.mid[0]) < 52) continue;
  strip(lead, f, 0, 3.74, f.long, 0.26, 0, 0.24);
  strip(frame, f, 0, 4.64, f.long, 0.09, 0, 0.1);
  const count = Math.ceil(f.long / 2.7),
    pitch = f.long / count;
  for (let i = 0; i < count; i++) {
    const u = i * pitch - w;
    strip(frame, f, u, 3.8, 0.07, 0.87, 0.024);
    if (i % 3 === 0) strip(concrete, f, u, -6.9, 0.7, 9.97, -0.16, 0.85);
  }
}
for (let [x, a, b] of [
  [-45, 49, 82],
  [-26, 59, 101],
  [-13, 61, 101],
  [11, 47, 108],
  [24, 27, 109],
  [37, 28, 109],
  [50, 29, 108],
  [62, 29, 107],
]) {
  for (let n = a; n < b; n += 2.52) s.box(pale, x, -n, 5.02, 0.068, 3.744, 3.752);
  s.box(pale, x - 2.52, -(a + b) / 2, 0.068, b - a, 3.744, 3.752);
}
wing(box(-9, 8.4, 44, 55.59), 7.65, [], concrete);
wing(box(-6.47, 5.23, 61.51, 94.08), 5.78, [], concrete);
vault(front, -0.62, 9.28, 5.79, 3.05, -61.3, 32.96, light, 12, 22);
for (let z of [55.6, 90]) wing(box(-40, -34, z - 2.4, z + 2.4), 7.36, [], concrete);
k.turn(-9.2);
const name = "Gare de Rouen Rive-Droite",
  file = ".cache/rouen-station.glb";
mkdirSync(".cache", { recursive: true });
writeFileSync(file, portable(k.save(), name, "0561-6930"));
await addLandmark(
  "places/fr/rouen",
  file,
  {
    id: "rouen-station",
    name,
    building: "w1197456542",
    by: "omartineau",
    at: [49.448667, 1.094087],
    source: "https://www.data.gouv.fr/datasets/mns-lidar-hd",
    credit: "IGN, LiDAR HD",
    license: "CC-BY-4.0",
    notes:
      "Drawn in site/scripts/art/rouen-station.mjs. The OSM footprint includes the car park. IGN LiDAR HD gives the vault, lantern and wings. The tower reaches 34 m including the finials, following Rouen Tourisme. The highest laser return is 33.24 m above the forecourt. The sculptures, metalwork, colours, stationary hands, window spacing and rear deck are estimates. Exterior only. See SOURCES.md.",
  },
  console.log,
);

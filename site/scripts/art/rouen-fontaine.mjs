// Fontaine Sainte-Marie. The entrance steps on rue Louis-Ricard give
// the vertical datum. The lawn of the reservoir is over 4 m higher.
import { box } from "./masonry.mjs";
import { stone, publish } from "./rouen-stone.mjs";
import { pale, trim, shade, wall, iron, door } from "./rouen-gothic.mjs";

const { k, s, solid, band, beam, round, row } = stone();
const stonework = "ashlar #bcae94",
  cast = "stone #ab9f8c",
  both = [-1, 1];
const { PI, sin, cos } = Math;
const arc = (r, a, n = -0.65) => [0.29 + r * sin(a), n - r * cos(a)];
const half = (r, n = 0.1) => Array.from({ length: 41 }, (_, j) => arc(r, ((j - 20) * PI) / 40, n));
function rim(p, m, h) {
  solid(p, h, m, -1.64);
  band(trim, p, h, 0.19);
}
// The steps on the two sweeping outer walls climb from the street
// landing to the reservoir. Each baluster stands on its own step.
const end = 1.16;
for (const e of both) {
  const pos = (i, r) => arc(r, e * (PI / 2 - end + (end * i) / 23));
  const top = (i) => 0.44 + (4 * i) / 23;
  for (let i = 0; i < 23; i++) {
    const strip = (a, b) => {
      const p = [pos(i, a), pos(i, b), pos(i + 1, b), pos(i + 1, a)];
      return e < 0 ? p.reverse() : p;
    };
    solid(strip(7.11, 9.24), top(i + 1), trim, -1.22);
    for (const r of [7.03, 9.19]) {
      const [x, n] = pos(i, r),
        h = top(i);
      solid(strip(r - 0.18, r + 0.18), h + 0.28, stonework, -1.33);
      k.turned(
        trim,
        x,
        n,
        [
          [0.17, h + 0.17],
          [0.14, h + 0.38],
          [0.095, h + 0.55],
          [0.13, h + 0.76],
          [0.085, h + 1.01],
          [0.16, h + 1.08],
        ],
        8,
      );
      beam(pale, [x, h + 1.1, -n], [pos(i + 1, r)[0], top(i + 1) + 1.1, -pos(i + 1, r)[1]], 0.29);
      if (i === 0 || i === 11 || i === 22) {
        s.box(wall, x, -n, 0.67, 0.67, -1.21, h + 1.31);
        s.box(trim, x, -n, 0.82, 0.82, h + 1.24, h + 1.46);
        k.turned(
          trim,
          x,
          n,
          [
            [0.21, h + 1.46],
            [0.16, h + 1.57],
            [0.22, h + 1.72],
            [0.01, h + 1.92],
          ],
          10,
        );
      }
    }
  }
  const pierX = 0.29 + e * 8.15;
  const pier = box(pierX - 1.11, pierX + 1.11, -1.12, 1.15);
  const f = solid(pier, 4.62, stonework, -1.45)[0];
  round(f, 0, 1.11, 0, 2.78, 0.06, door);
  band(trim, pier, 4.67);
  s.box(wall, pierX, -0.13, 0.91, 0.91, 4.71, 5.75);
  s.box(trim, pierX, -0.13, 1.06, 1.06, 5.71, 5.98);
}
for (let i = 0; i < 6; i++) s.box(trim, 0.29, 10.15 - i * 0.39, 7.46, 0.41, -1.32, (i + 1) * 0.154);
for (const x of row(21, 0.334, 0.29)) {
  s.box(iron, x, 8.07, 0.046, 0.06, 0.89, 2.84);
  k.turned(
    iron,
    x,
    -8.07,
    [
      [0.04, 2.81],
      [0.09, 2.9],
      [0.014, 3.09],
    ],
    5,
  );
}
for (const h of [1.12, 1.46, 2.41, 2.71]) s.box(iron, 0.29, 8.07, 6.98, 0.074, h, h + 0.055);
rim(half(7.07, -0.5), stonework, 2.75);
rim(half(6.14, 1.8), wall, 4.37);
rim(half(5.24, 4.54), trim, 5.3);
for (let i = 0; i < 9; i++) {
  const [x, n] = arc(6.09, (i - 4) * 0.331, 1.8);
  k.turned(
    wall,
    x,
    n,
    [
      [0.31, 2.21],
      [0.27, 3.92],
      [0.36, 4.28],
      [0.37, 4.51],
      [0.21, 4.59],
      [0.28, 4.74],
      [0.01, 5.04],
    ],
    8,
  );
}
const body = box(-5.3, 5.88, 2.63, 6.16);
rim(body, wall, 7.3);
rim(box(-3.75, 4.3, 5.96, 8.71), stonework, 9.17);
k.turned(
  trim,
  0.29,
  4.16,
  [
    [1.31, 5.26],
    [1.68, 5.62],
    [2.43, 6.03],
    [2.84, 6.84],
    [2.94, 7.52],
    [3.16, 7.77],
    [3.14, 7.96],
    [2.86, 8.03],
    [2.74, 8.45],
    [2.49, 8.54],
  ],
  32,
);
k.turned(
  stonework,
  0.29,
  6.47,
  [
    [2.9, 8.09],
    [2.87, 9.45],
    [2.43, 9.51],
    [2.7, 9.86],
    [2.37, 10.14],
    [2.1, 10.29],
    [1.73, 11.02],
    [1.75, 11.21],
    [1.43, 11.45],
  ],
  12,
);
// Generalised carved groups. The changing silhouettes are modelled in
// the round. Small reliefs, lettering and individual features are omitted.
function oval(x, n, y, w, l, h, m = cast) {
  const rings = [];
  for (let i = 0; i <= 7; i++) {
    const a = PI * (i / 7 - 0.5),
      r = Math.max(0.01, cos(a));
    rings.push(
      Array.from({ length: 12 }, (_, j) => [
        x + w * r * cos((j * PI) / 6),
        y + h * sin(a),
        -n - l * r * sin((j * PI) / 6),
      ]),
    );
  }
  s.skin(m, rings);
}
for (const e of both) {
  const x = 0.29 + e * 3.93;
  const pier = box(x - 1.09, x + 1.09, 1.35, 5.44);
  rim(pier, stonework, 8.93);
  for (const y of [5.87, 7.25, 8.55]) band(trim, pier, y, 0.19);
  s.box(pale, x, -3.39, 2.51, 4.33, 9.01, 9.22);
  const side = x + 0.31 * e;
  oval(side, 3.32, 10.48, 0.5, 1.1, 0.61);
  for (const a of both)
    for (const b of both) {
      beam(cast, [side + a * 0.26, 10.41, -3.32 + b * 0.73], [side + a * 0.32, 9.21, -3.32 + b * 0.86], 0.22);
    }
  oval(side, 2.43, 11.11, 0.36, 0.42, 0.76);
  oval(side, 2.04, 11.64, 0.3, 0.52, 0.36);
  for (const a of both) oval(side + 0.24 * a, 2.23, 11.98, 0.08, 0.113, 0.24);
  k.turned(
    trim,
    x - e * 0.54,
    2.37,
    [
      [0.41, 9.16],
      [0.31, 10.36],
      [0.37, 10.87],
      [0.32, 11.48],
      [0.12, 11.63],
    ],
    10,
  );
  oval(x - e * 0.54, 2.35, 11.83, 0.235, 0.23, 0.31, trim);
  beam(trim, [x - e * 0.76, 11.36, -2.36], [side, 11.53, -2.04], 0.18);
  for (let j = 0; j < 4; j++) {
    const n = 1.17 + j * 0.47;
    s.box(shade, x - e * 0.85, -n, 1.72, 0.48, 5.39 + j * 0.43, 5.97 + j * 0.43);
  }
}
k.turned(
  trim,
  0.29,
  6.79,
  [
    [1.37, 11.35],
    [1.21, 12.15],
    [1.13, 12.44],
    [0.87, 13.07],
    [0.68, 13.52],
    [0.84, 14.01],
    [0.24, 14.4],
  ],
  12,
);
for (const e of both) {
  oval(0.29 + e * 0.62, 5.84, 12.2, 0.51, 0.82, 0.67, trim);
  oval(0.29 + e * 0.69, 5.56, 11.46, 0.34, 0.41, 1.07, trim);
  beam(trim, [0.29 + e * 0.67, 14, -6.72], [0.29 + e * 1.14, e > 0 ? 13.35 : 14.53, -6.1], 0.36);
}
oval(0.29, 6.71, 14.76, 0.52, 0.52, 0.68, trim);
beam(trim, [-0.85, 14.46, -6.1], [-0.47, 15.46, -5.7], 0.28);
k.turned(
  trim,
  -0.43,
  5.7,
  [
    [0.12, 15.34],
    [0.2, 15.5],
    [0.17, 15.73],
  ],
  8,
);
// Move the origin from the centre of the plan to the lower landing.
k.move(0, 0, -10);
await publish(
  k,
  "rouen-fontaine",
  "Fontaine Sainte-Marie",
  "w64452088",
  [49.447071, 1.100562],
  -18.45,
  "Measured from the bottom steps rather than the top of the reservoir. Stair flights, balustrades, gates, basins and carving are approximate. The groups on the plinths are simplified silhouettes.",
  { terrainFit: true },
);

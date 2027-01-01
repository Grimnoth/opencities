// Run from the repository root. Coordinates in metres, with positive north
// along the nave towards the Hôtel-Dieu. See places/fr/rouen/SOURCES.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { gothic, sides } from "./gothic.mjs";
import { box, lift } from "./masonry.mjs";
import { portable, times } from "./rouen.mjs";

const name = "Église Sainte-Madeleine";
const stone = "ashlar #dbc9ac",
  pale = "stone #f1e4cc",
  base = "stone #beb09e",
  edge = "stone #cdb998",
  shadow = "stone #988674",
  slate = "slate #414757",
  zinc = "lead #878d98",
  iron = "metal #393838",
  wood = "paint #624236",
  glass = "glass #454447";
const both = [-1, 1],
  { cos, sin, PI } = Math;
const row = (count, pitch) => times(count, (i) => (i - (count - 1) / 2) * pitch);

function church(near) {
  const k = gothic(),
    { s } = k;
  function block(m, x0, x1, n0, n1, low, top) {
    s.box(m, (x0 + x1) / 2, -(n0 + n1) / 2, x1 - x0, n1 - n0, low === 0 ? -1.35 : low, top);
  }
  function cornice(plan, top) {
    k.ledge(
      pale,
      plan,
      near
        ? [
            [0, top - 0.98],
            [0.2, top - 0.83],
            [0.2, top - 0.69],
            [0.06, top - 0.69],
            [0.06, top - 0.44],
            [0.46, top - 0.25],
            [0.46, top - 0.12],
            [0, top],
          ]
        : [
            [0, top - 0.6],
            [0.38, top - 0.2],
            [0, top],
          ],
    );
  }
  function arch(f, u, low, high, r) {
    const sill = high - r;
    k.face(glass, f, k.arched(u, 2 * r, low, high, r, 16), 0.045);
    k.hoop(
      edge,
      f,
      [u, sill],
      [
        [r + 0.29, 0],
        [r + 0.29, 0.2],
        [r, 0.2],
        [r, 0.04],
      ],
      16,
      0,
      0.5,
    );
    k.block(base, f, u - r - 0.3, u + r + 0.3, low - 0.18, low, 0, 0.28);
    if (!near) return;
    for (const dir of both)
      k.block(edge, f, u + dir * (r + 0.145) - 0.145, u + dir * (r + 0.145) + 0.145, low, sill, 0, 0.2);
    for (let i = 1; i < 8; i++) {
      const a = (i * PI) / 8;
      s.bar(iron, f.at(u, sill, 0.09), f.at(u + r * cos(a), sill + r * sin(a), 0.09), 0.055);
    }
    for (const v of row(3, r / 2)) k.pane(iron, f, u + v - 0.03, u + v + 0.03, low, sill, 0.09);
    for (let y = sill; y > low; y -= 1.1) k.pane(iron, f, u - r, u + r, y - 0.04, y + 0.04, 0.1);
  }
  // The choir, nave and cross arms rise above the two lower aisles.
  const aisle = box(-10.85, 10.85, -23.35, 20.5);
  block(stone, -10.85, 10.85, -23.35, 20.5, 0, 14.48);
  cornice(aisle, 14.48);
  block(zinc, -10.97, 10.97, -23.38, 20.61, 14.48, 14.62);
  const nave = box(-5.3, 5.3, -24.76, 24.9);
  block(stone, -5.3, 5.3, -24.76, 24.9, 0, 19.94);
  cornice(nave, 19.94);
  s.skin(slate, [lift(box(-5.68, 5.68, -24.6, 24.9), 19.94), lift(box(-0.15, 0.15, -24.58, 20.4), 22.94)]);
  for (const i of [1, 3]) {
    const f = sides(aisle)[i],
      upper = sides(nave)[i],
      sign = f.out[0];
    const u = (n) => (n - f.mid[1]) * sign;
    for (const mid of [-15.25, 10.4]) {
      const pitch = 3.48;
      for (const x of row(4, pitch)) {
        const v = u(mid + x);
        k.pane(base, f, v - 1.09, v + 1.09, 3.8, 10.24, 0.04);
        k.pane(glass, f, v - 0.83, v + 0.83, 4.14, 8.94, 0.08);
        if (near) {
          k.hoop(
            edge,
            f,
            [v, 8.94],
            [
              [0.98, 0.08],
              [0.88, 0.16],
              [0.83, 0.16],
            ],
            12,
            0,
            0.5,
          );
          for (const j of row(3, 0.44)) k.pane(iron, f, v + j - 0.03, v + j + 0.03, 4.14, 8.94, 0.11);
          for (let y = 4.8; y < 8.9; y += 1) k.pane(iron, f, v - 0.83, v + 0.83, y - 0.04, y + 0.04, 0.12);
          k.block(pale, f, v - 0.98, v + 0.98, 3.98, 4.14, 0, 0.26);
        }
      }
      for (const x of row(5, pitch)) {
        const v = u(mid + x);
        k.block(stone, f, v - 0.42, v + 0.42, 0, 12.77, 0, 0.88);
        k.block(pale, f, v - 0.53, v + 0.53, 12.77, 13.07, 0, 0.99);
        k.block(base, f, v - 0.52, v + 0.52, 0, 2.52, 0, 0.98);
      }
      for (const x of row(2, 5.94)) {
        const v = (mid + x - upper.mid[1]) * sign;
        arch(upper, v, 14.72, 17.29, 1.3);
        k.block(edge, upper, v - 1.82, v + 1.82, 17.98, 18.75, 0, 0.05);
      }
    }
  }
  const arms = box(-11.74, 11.74, -8.13, 4.13);
  block(stone, -11.74, 11.74, -8.13, 4.13, 0, 19.72);
  cornice(arms, 19.72);
  s.skin(slate, [lift(box(-12, 12, -8.35, 4.35), 19.72), lift(box(-7.3, 7.3, -2.14, -1.86), 22.84)]);
  for (const i of [1, 3]) arch(sides(arms)[i], 0, 13.58, 17.38, 3.58);

  // The portico is mapped separately from the church.
  block(stone, -11.82, 11.82, -24.9, -23.22, 0, 15.87);
  cornice(box(-11.82, 11.82, -24.9, -23.22), 15.87);
  block(base, -11.89, 11.89, -24.96, -23.21, 0, 2.36);
  for (let i = 0; i < 5; i++)
    block(base, -9.6 + i * 0.28, 9.6 - i * 0.28, -31.71 + i * 0.32, -24.97, 0, (i + 1) * 0.156);
  const face = sides(box(-7, 7, -24.9, -23.2))[0];
  k.block(wood, face, -1.53, 1.53, 0.78, 6.52, 0, 0.12);
  for (const d of both) {
    if (near)
      for (const y of [1.1, 3.34])
        k.block("paint #78503d", face, d * 0.72 - 0.59, d * 0.72 + 0.59, y, y + 1.98, 0.12, 0.18);
    k.block(edge, face, 1.86 * d - 0.32, 1.86 * d + 0.32, 0.78, 7.36, 0, 0.51);
  }
  k.block(edge, face, -2.16, 2.16, 6.52, 7.83, 0, 0.52);
  k.block(pale, face, -2.46, 2.46, 7.83, 8.13, 0, 0.79);
  k.block(base, face, -2, 2, 8.26, 10.7, 0, 0.16);
  function column(x, n) {
    const col = (m, rings) => k.turned(m, x, n, rings, near ? 32 : 10);
    s.box(edge, x, -n, 1.86, 1.86, 0.78, 1.05);
    col(pale, [
      [0.9, 1.05],
      [0.91, 1.21],
      [0.76, 1.33],
      [0.85, 1.45],
      [0.76, 1.56],
    ]);
    col(stone, [
      [0.75, 1.56],
      [0.64, 11.44],
    ]);
    col(pale, [
      [0.68, 11.44],
      [0.76, 11.57],
      [0.68, 11.67],
      [0.98, 12.77],
      [0.99, 13.02],
    ]);
    s.box(pale, x, -n, 2.1, 2.1, 13.02, 13.24);
    if (near) {
      for (const a of times(24, (i) => (i * PI) / 12)) {
        const at = (r, y) => [x + r * cos(a), y, -n - r * sin(a)];
        s.bar(pale, at(0.75, 1.57), at(0.64, 11.44), 0.055);
        const c = at(0.85, 12.42);
        k.turned(
          edge,
          c[0],
          -c[2],
          [
            [0.09, 11.75],
            [0.16, 12.23],
            [0.11, 12.64],
          ],
          5,
        );
        s.bar(pale, at(0.69, 11.7), at(1.03, 12.48), 0.12);
      }
    }
  }
  for (const x of [-6.18, -2.86, 2.86, 6.18]) column(x, -29.4);
  for (const x of [-6.18, 6.18]) column(x, -25.1);
  const porch = box(-7.29, 7.29, -30.53, -24.84);
  block(stone, -7.29, 7.29, -30.53, -24.84, 13.24, 15.94);
  cornice(porch, 15.94);
  const gable = sides(porch)[0];
  k.mould(pale, gable, -7.29, 7.29, [
    [0, 13.35],
    [0.16, 13.6],
    [0.16, 13.79],
    [0.32, 13.94],
    [0, 14.1],
  ]);
  k.slab(
    stone,
    gable,
    [
      [-7.42, 15.94],
      [7.42, 15.94],
      [0, 18.97],
    ],
    -5.67,
    0.11,
  );
  for (const d of both) {
    s.bar(pale, gable.at(0, 19.03, 0.18), gable.at(7.7 * d, 15.9, 0.18), 0.39);
    if (near)
      for (let i = 1; i < 11; i++) {
        const x = d * i * 0.63,
          y = 18.69 - i * 0.256;
        k.block(pale, gable, x - 0.11, x + 0.11, y - 0.24, y, 0.1, 0.4);
      }
  }
  if (near) {
    k.row(pale, gable, -7.26, 7.26, 0.66, 0.22, 15.25, 15.61, 0, 0.46);
    for (const x of row(17, 0.4))
      s.bar(pale, gable.at(x, 16, 0.25), gable.at(x * 0.13, 17.74 - Math.abs(x) * 0.25, 0.25), 0.13);
  }
  block(stone, -6.49, 6.49, -25.34, -24.48, 15.88, 20.37);
  cornice(box(-6.49, 6.49, -25.34, -24.48), 20.37);
  k.square(pale, 0, -24.98, [
    [2.45, 20.37],
    [2.45, 20.87],
    [0.78, 22.07],
    [0.68, 22.85],
  ]);
  block(base, -0.23, 0.23, -25.18, -24.78, 22.85, 25.72);
  block(base, -1.02, 1.02, -25.18, -24.78, 24.3, 24.72);

  // The crossing was under cover in the scan. Use the exposed silhouette
  // from the square for the curve of the dome and the taper of the spire.
  const drum = box(-6.19, 6.19, -8.19, 4.19);
  block(slate, -6.19, 6.19, -8.19, 4.19, 19.94, 24.22);
  k.ledge(zinc, drum, [
    [0, 24],
    [0.13, 24.15],
    [0, 24.37],
  ]);
  const half = near ? 16 : 7;
  const dome = times(half + 1, (i) => [6.15 * cos((1.39 * i) / half), 24.12 + 5.88 * sin((1.39 * i) / half)]);
  k.turned(slate, 0, -2, dome, near ? 48 : 20);
  if (near) {
    for (const a of times(16, (i) => (i * PI) / 8)) {
      const at = ([r, y]) => [r * cos(a), y, 2 - r * sin(a)];
      for (let j = 0; j < half; j++) s.bar("slate #555b66", at(dome[j]), at(dome[j + 1]), 0.048);
    }
    for (const a of times(8, (i) => (i * PI) / 4)) {
      const f = { at: (x, h, d) => [x * sin(a) + d * cos(a), h, 2 + x * cos(a) - d * sin(a)] };
      k.hoop(
        zinc,
        f,
        [0, 28.46],
        [
          [0.7, 4.15],
          [0.67, 4.71],
          [0.56, 4.79],
          [0.51, 4.74],
        ],
        16,
      );
      k.hoop(
        iron,
        f,
        [0, 28.46],
        [
          [0.52, 4.74],
          [0, 4.74],
        ],
        16,
      );
    }
  }
  k.turned(
    zinc,
    0,
    -2,
    [
      [1.6, 29.8],
      [1.22, 30.05],
      [1.08, 30.64],
      [1.24, 30.81],
      [1.24, 30.98],
    ],
    24,
  );
  k.turned(
    iron,
    0,
    -2,
    [
      [0.9, 30.98],
      [0.9, 31.31],
    ],
    16,
  );
  k.turned(
    slate,
    0,
    -2,
    [
      [1.24, 31.31],
      [1.33, 31.47],
      [0.88, 31.7],
      [0.14, 38.04],
    ],
    16,
  );
  k.turned(
    zinc,
    0,
    -2,
    [
      [0.25, 38.04],
      [0.18, 38.28],
    ],
    12,
  );
  k.turned(
    "copper #638379",
    0,
    -2,
    [
      [0.1, 38.28],
      [0.31, 38.46],
      [0.35, 38.65],
      [0.3, 38.8],
      [0.01, 39],
    ],
    16,
  );

  // The much smaller square belfry sits to the west of the choir.
  const tower = box(-10.14, -5.37, 16.75, 21.64);
  block(stone, -10.14, -5.37, 16.75, 21.64, 0, 24.65);
  cornice(tower, 24.65);
  for (const f of sides(tower)) {
    arch(f, 0, 20.87, 23.22, 0.87);
    if (near) for (let y = 21; y < 22.5; y += 0.24) k.block(iron, f, -0.87, 0.87, y, y + 0.12, 0, 0.21);
  }
  k.square(slate, -7.75, 19.2, [
    [2.71, 24.65],
    [0.09, 26.83],
  ]);
  k.turned(
    iron,
    -7.75,
    19.2,
    [
      [0.07, 26.76],
      [0.07, 28],
    ],
    7,
  );
  block("gold #b7985e", -8.11, -7.42, 19.17, 19.23, 27.54, 27.8);
  k.turn(-32.12);
  return portable(k.save(), name, "0560-6930");
}
mkdirSync(".cache", { recursive: true });
const file = ".cache/rouen-madeleine.glb",
  plain = ".cache/rouen-madeleine-far.glb";
writeFileSync(file, church(true));
writeFileSync(plain, church(false));
await addLandmark(
  "places/fr/rouen",
  file,
  {
    name,
    id: "rouen-madeleine",
    building: "w64922465",
    replaces: ["w69946813"],
    by: "omartineau",
    at: [49.445915, 1.080311],
    plain,
    source: "https://www.data.gouv.fr/datasets/mns-lidar-hd",
    credit: "IGN, LiDAR HD",
    license: "CC-BY-4.0",
    notes:
      "Exterior by omartineau, built with site/scripts/art/rouen-madeleine.mjs. Includes the four-column portico mapped separately. IGN shows a temporary roof over the crossing. The dome and spire follow photographs, with the height estimated by PSS. The capitals, reliefs and colours are approximate. See SOURCES.md.",
  },
  console.log,
);

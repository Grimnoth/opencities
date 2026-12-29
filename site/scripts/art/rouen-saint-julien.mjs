// Saint-Julien, Le Petit-Quevilly. Plans and heights in places/fr/rouen/SOURCES.md.
// The local positive x axis runs from the portal to the apse.
import { mkdirSync, writeFileSync } from "node:fs";
import { box, lift, sides } from "./masonry.mjs";
import { stone, publish } from "./rouen-stone.mjs";
import { portable, spot } from "./rouen.mjs";
import { wall, pale, trim, shade, iron, lead } from "./rouen-gothic.mjs";

const both = [-1, 1],
  warm = "ashlar #c9b797",
  base = "ashlar #b2ac9e",
  tile = "brick #96584a",
  dark = "glass #342e33",
  oak = "paint #70513e";
const height = 14.97;
function draw(near) {
  const { k, s, beam, arch, rod, row } = stone();
  const nave = box(-12.72, 0.41, -5.58, 5.58),
    choir = box(0.39, 8.65, -4.88, 4.88);
  const [south, mid, north, west] = sides(nave);
  const [cs, end, cn] = sides(choir);
  function buttress(f, u, h, d = 1.02) {
    k.block(base, f, u - 0.77, u + 0.77, -0.48, h + 0.44, -0.09, d * 0.49);
    k.block(wall, f, u - 0.49, u + 0.49, -0.47, h - 0.51, 0.2, d);
    k.block(shade, f, u - 0.6, u + 0.6, -0.47, 0.38, 0, d + 0.1);
    k.mould(shade, f, u - 0.51, u + 0.51, [
      [d + 0.08, h - 0.63],
      [d + 0.08, h - 0.49],
      [0.44, h + 0.23],
      [0, h + 0.23],
    ]);
    if (near) {
      k.block(trim, f, u - 0.58, u + 0.58, 3.54, 3.74, 0, d + 0.1);
      k.mould(shade, f, u - 0.58, u + 0.58, [
        [d + 0.11, 3.73],
        [d + 0.06, 3.81],
        [d - 0.02, 4.13],
      ]);
      for (const e of both)
        k.face(
          shade,
          { at: (x, y) => f.at(u + e * 0.509, y, x) },
          [
            [d, h - 0.52],
            [0.44, h + 0.23],
            [0.44, h - 0.52],
          ],
          0,
        );
    }
  }
  function opening(f, u, bottom, spring, width = 0.93) {
    const r = width / 2;
    if (!near) {
      k.pane(dark, f, u - r, u + r, bottom, spring + r, 0.045);
      return;
    }
    k.face(dark, f, k.arched(u, width, bottom, spring + r, r), 0.03);
    arch(trim, f, u, width, bottom, spring, r, 0.16, 0.22, 16);
    arch(shade, f, u, width + 0.44, spring, spring, r + 0.22, 0.21, 0.078, 16);
    for (const e of both)
      for (let j = 0; j < 4; j++) {
        const a = (j * Math.PI) / 4,
          b = a + 0.17;
        beam(
          pale,
          f.at(u + e * r * Math.cos(a), spring + r * Math.sin(a), 0.176),
          f.at(u + e * (r + 0.21) * Math.cos(b), spring + (r + 0.21) * Math.sin(b), 0.176),
          0.022,
        );
      }
    for (const y of row(3, (spring - bottom) / 3, (bottom + spring) / 2))
      k.pane(iron, f, u - r, u + r, y - 0.028, y + 0.028, 0.065);
    k.block(trim, f, u - r - 0.14, u + r + 0.14, bottom - 0.117, bottom, 0, 0.21);
  }
  function range(f, h, windows, piers) {
    const w = f.long / 2;
    for (const [m, b, t] of [
      [base, -0.55, 3.87],
      [warm, 3.87, 6.62],
      [wall, 6.62, h],
    ])
      k.pane(m, f, -w, w, b, t, 0);
    k.block(shade, f, -w, w, 3.8, 3.94, 0, 0.086);
    k.block(trim, f, -w, w, h - 0.18, h, -0.1, 0.17);
    k.block(lead, f, -w, w, h - 0.05, h + 0.07, 0.13, 0.26);
    if (near) k.row(trim, f, -w, w, 0.64, 0.24, h - 0.47, h - 0.17, 0, 0.17);
    for (const u of windows) opening(f, u, 3.95, 5.62);
    for (const u of piers) buttress(f, u, h - 1.72);
  }
  for (const [f, e] of [
    [south, 1],
    [north, -1],
  ])
    range(
      f,
      7.88,
      [-3.61, 0.18, 4.41].map((x) => x * e),
      [-5.48, -1.77, 2.4, 6.36].map((x) => x * e),
    );
  for (const [f, e] of [
    [cs, 1],
    [cn, -1],
  ])
    range(f, 7.26, [-2.15 * e, 1.96 * e], [0, 4.02 * e]);
  // Smaller doorway set below the first window on the south side of the choir.
  if (near) {
    k.pane(oak, cs, -2.83, -1.46, 0, 2.67, 0.062);
    arch(trim, cs, -2.15, 1.42, 0, 2.65, 0.71, 0.19, 0.21);
    for (const u of row(6, 0.21, -2.15)) rod(iron, cs, u, 0, 2.63, 0.09, 0.015);
  }
  function gable(f, eaves, ridge) {
    const w = f.long / 2;
    k.slab(
      wall,
      f,
      [
        [-w, 0],
        [w, 0],
        [w, eaves],
        [0, ridge],
        [-w, eaves],
      ],
      -0.24,
      0,
    );
    for (const e of both) beam(base, f.at(e * (w + 0.17), eaves, 0), f.at(0, ridge, 0), 0.33);
  }
  gable(west, 8.12, 13.71);
  gable(mid, 8.12, 13.71);
  gable(end, 7.51, 12.58);
  function pitched(plan, h, r) {
    const [[a, b], , [c, d]] = plan;
    s.skin(tile, [
      lift(box(a + 0.08, c - 0.08, b - 0.26, d + 0.26), h),
      lift(box(a + 0.08, c - 0.08, -0.064, 0.064), r),
    ]);
    beam(tile, [a, r, 0], [c, r, 0], 0.14);
    if (near)
      for (const e of both)
        for (const x of row(4, (c - a) / 4, (a + c) / 2))
          s.box(iron, x, e * d * 0.68, 0.14, 0.16, h + (r - h) * 0.32, h + (r - h) * 0.374);
  }
  pitched(nave, 7.92, 13.42);
  pitched(choir, 7.29, 12.09);

  // Semicircular wall with four windows and a lower half-conical roof.
  const arc = Array.from({ length: 13 }, (_, i) => [
    8.65 + 4.52 * Math.cos(((i - 6) * Math.PI) / 12),
    4.52 * Math.sin(((i - 6) * Math.PI) / 12),
  ]);
  for (const [i, f] of sides(arc).slice(0, -1).entries()) {
    const w = f.long / 2;
    k.pane(base, f, -w, w, -0.57, 3.88, 0);
    k.pane(warm, f, -w, w, 3.88, 6.87, 0);
    k.block(trim, f, -w, w, 3.8, 3.92, 0, 0.09);
    if (near) k.row(trim, f, -w, w, 0.56, 0.21, 6.53, 6.81, 0, 0.22);
    if (i % 3 === 1) opening(f, 0, 3.94, 5.61, 0.76);
    if (i % 3 === 0 && i !== 0) buttress(f, -w, 5.91, 0.94);
    const p = (u, y) => f.at(u, y, 0.19);
    s.tri(tile, p(-w - 0.027, 6.84), p(w + 0.027, 6.84), [8.57, 10.96, 0]);
    beam(lead, p(-w - 0.027, 6.84), p(w + 0.027, 6.84), 0.12);
  }
  for (const e of both) {
    buttress(west, e * 4.4, 6.46, 1.14);
    opening(west, e * 2.15, 3.96, 5.61, 0.79);
  }
  opening(west, 0, 5.78, 7.33, 0.8);
  opening(west, 0, 11.02, 11.68, 0.34);
  k.pane(oak, west, -0.72, 0.72, -0.38, 2.92, 0.06);
  for (let i = 0; i < 4; i++) {
    const r = 0.75 + i * 0.22,
      d = 0.19 + i * 0.128;
    arch(i % 2 ? trim : warm, west, 0, 2 * r, 3.12, 3.12, r, d, 0.2, 24);
    for (const e of both) {
      k.turned(
        trim,
        ...spot(west, e * (r + 0.11), d - 0.1),
        [
          [0.14, -0.4],
          [0.14, 0.32],
          [0.1, 0.38],
          [0.1, 2.92],
          [0.16, 3.04],
          [0.16, 3.15],
        ],
        near ? 10 : 4,
      );
    }
  }
  if (near) {
    rod(iron, west, 0, 0, 2.91, 0.104, 0.036);
    for (const y of [0.52, 2.31]) k.pane(iron, west, -0.71, 0.71, y, y + 0.094, 0.116);
    k.block(trim, west, -0.85, 0.85, 2.89, 3.15, 0, 0.13);
    for (const e of both)
      for (const x of row(8, 0.164)) {
        const u = e * 0.16;
        const z = Math.sqrt(0.75 ** 2 - (x + u) ** 2);
        beam(shade, west.at(x, 3.16, 0.065), west.at(x + u, 3.15 + z, 0.065), 0.014);
      }
  }
  const cy = height - 0.46;
  k.block(base, west, -0.11, 0.11, 13.56, height, -0.14, 0.14);
  k.block(base, west, -0.425, 0.425, cy - 0.12, cy + 0.12, -0.13, 0.13);
  k.hoop(
    trim,
    west,
    [0, cy],
    [
      [0.29, 0.17],
      [0.22, 0.17],
    ],
    16,
  );
  return k;
}
const id = "rouen-saint-julien",
  name = "Chapelle Saint-Julien",
  plain = ".cache/" + id + "-far.glb";
mkdirSync(".cache", { recursive: true });
const far = draw(false);
far.turn(4.52);
writeFileSync(plain, portable(far.save(), name, "0559-6927"));
await publish(
  draw(true),
  id,
  name,
  "w65318582",
  [49.420793, 1.058006],
  4.52,
  "Exterior drawn in site/scripts/art/rouen-saint-julien.mjs. Openings, buttresses, stone courses, cross and portal mouldings are approximate.",
  { plain, houses: true },
);

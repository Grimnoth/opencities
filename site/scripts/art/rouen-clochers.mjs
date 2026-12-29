// node site/scripts/art/rouen-clochers.mjs [saint-godard saint-paul tour-saint-andre porte-guillaume-lion]
// Dimensions in metres, with each plan turned onto the map at export.
// Open plans, roof profiles and references in places/fr/rouen/SOURCES.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { box, grow, lift, sides } from "./masonry.mjs";
import { ngon } from "./gothic.mjs";
import { stone, publish } from "./rouen-stone.mjs";
import {
  wall,
  warm,
  trim,
  pale,
  shade,
  deep,
  slate,
  lead,
  iron,
  door,
  dark,
  glass,
  blue,
  gold,
} from "./rouen-gothic.mjs";
import { spot } from "./rouen.mjs";
const both = [-1, 1];

// The three gable ends are separate even where two roof slopes meet.
function workshop() {
  const tools = stone(),
    { s, k, beam, niche, arch, row, rod } = tools;
  function end(f, y, h, m = wall) {
    const half = f.long / 2;
    k.slab(
      m,
      f,
      [
        [-half, y - 0.1],
        [half, y - 0.1],
        [0, h],
      ],
      -0.15,
      0.19,
    );
    for (const sign of both) beam(trim, f.at(sign * (half + 0.13), y - 0.07, 0.19), f.at(0, h + 0.14, 0.19), 0.25);
  }
  function shutters(f, u, w, b, t, r = w * 0.72) {
    niche(f, u, w, b, t, 0.055, dark, r);
    for (let y = b + 0.2; y < t - r - 0.05; y += 0.31)
      k.block(iron, f, u - w * 0.49, u + w * 0.49, y, y + 0.11, 0.04, 0.16);
  }
  function doors(f, u, w, t, r) {
    niche(f, u, w, 0.05, t, 0.04, door, r);
    for (const a of row(2, w / 2, u)) {
      for (const y of [0.57, t - r - 0.26]) k.block(iron, f, a - w * 0.22, a + w * 0.22, y, y + 0.084, 0.055, 0.1);
      k.hoop(
        gold,
        f,
        [a, 1.15],
        [
          [0.099, 0.14],
          [0.048, 0.14],
        ],
        10,
      );
    }
    rod(iron, f, u, 0.05, t - r, 0.12, 0.064);
    arch(pale, f, u, w + 0.47, 0, t - r, r + 0.23, 0.32, 0.16);
  }
  return { ...tools, end, shutters, doors };
}

{
  const { k, s, solid, cornice, band, ridge, arch, shutters, niche, doors, end, finial, rod, row, portal } = workshop();
  // The two aisles stop short of the three-sided eastern end of the nave.
  const bays = box(-21.05, 14.7, -13.18, 13.23);
  const [south, , north] = sides(bays);
  solid(bays, 10.72, wall, -2);
  band(trim, bays, 2.95, 0.22);
  cornice(bays, 10.7);
  for (const [a, b, n, r, h] of [
    [-21, 14.77, -9.25, 4.24, 17.1],
    [-21.45, 14.8, -0.52, 4.55, 17.8],
    [-21.42, 14.78, 8.35, 4.67, 17.05],
  ]) {
    const [, east, , west] = sides(box(a, b, n - r, n + r));
    ridge(a, b, n, r, 10.68, h, slate, lead);
    end(west, 10.65, h + 0.24);
    if (n !== -0.52) end(east, 10.65, h + 0.24);
    for (const f of [west, east]) {
      if ((n === 8.35 && f === west) || (n === -0.52 && f === east)) continue;
      const central = n === -0.52;
      const w = central ? 4.6 : 4.08,
        base = central ? 5.55 : 3.58;
      k.glazing(f, { u: 0, w, y0: base, y1: 14.38, rise: 3.73 }, 0.25, { glass: blue, bar: trim, lights: 4 });
      arch(trim, f, 0, w, base, 10.65, 3.73, 0.46, 0.2);
    }
    if (n === -0.52) {
      solid(box(a, -21, -4.87, 3.96), 10.7, wall, -2);
      portal(west, 0, 0.423);
    }
  }
  for (const f of [south, north]) {
    const pitch = f.long / 8;
    for (const u of row(8, pitch)) {
      const entrance = f === south && u > -pitch && u < 0;
      if (entrance) doors(f, u, 2.17, 4.22, 1.62);
      const b = entrance ? 4.49 : 3.27;
      k.glazing(f, { u, w: 3.03, y0: b, y1: 10.15, rise: 2.4 }, 0.044, { glass, lights: 3, bar: trim });
      arch(trim, f, u, 3.03, b, 7.75, 2.4, 0.23, 0.17);
    }
    for (const u of row(9, pitch)) {
      k.buttress(wall, trim, f, u, 0.57, -1.8, [
        [3, 0.64],
        [10.61, 0.39],
      ]);
      if (Math.abs(u) > 17) finial(spot(f, u, 0.18), 10.43, 1.25, 0.25);
    }
  }
  const choir = [
    [14.61, -5.06],
    [18.88, -2.62],
    [18.88, 1.67],
    [14.61, 4],
  ];
  for (const f of solid(choir, 10.78, wall, -0.85).slice(0, 3)) {
    niche(f, 0, 2.95, 3.32, 10.17, 0.07, glass, 2.57);
    k.glazing(f, { u: 0, w: 2.95, y0: 3.32, y1: 10.17, rise: 2.57 }, 0.1, { lights: 3, bar: trim });
  }
  s.skin(slate, [
    lift(choir, 10.75),
    lift(
      choir.map(([x, n]) => [14.62 + (x - 14.62) * 0.015, -0.52 + n * 0.015]),
      17.8,
    ),
  ]);
  const vestry = [
    [14.56, 2.22],
    [19.95, 1.92],
    [23.36, 10.47],
    [14.56, 13.46],
  ];
  for (const f of solid(vestry, 3.96, warm, -0.6).slice(0, 3)) {
    for (const u of row(2, f.long * 0.46)) k.block(iron, f, u - 0.57, u + 0.57, 1.31, 3.29, 0, 0.08);
  }
  cornice(vestry, 3.89);
  s.skin(slate, [lift(grow(vestry, 0.17), 3.94), lift(grow(vestry, -2.04), 5.78)]);
  // Flat belfry embedded in the north aisle. Its stair head rises above the parapet.
  const tower = box(-21.92, -15.08, 3.6, 10.37);
  for (const [i, f] of solid(tower, 24.73, wall, -2).entries()) {
    shutters(f, 0, 2.12, 19.01, 23.36);
    arch(pale, f, 0, 2.48, 18.86, 21.83, 1.72, 0.36, 0.15);
    for (const u of [-0.5, 0.5]) arch(trim, f, u, 0.9, 21.51, 21.9, 0.75, 0.19, 0.095);
    k.row(trim, f, -3.18, 3.18, 0.56, 0.27, 24.68, 25.39, -0.06, 0.32);
    k.block(trim, f, -3.45, 3.45, 25.32, 25.52, -0.03, 0.38);
    for (const sign of both) {
      const u = sign * 2.88;
      k.buttress(wall, trim, f, u, 0.7, -1.85, [
        [4, 0.57],
        [10, 0.45],
        [18.53, 0.39],
        [24.43, 0.34],
      ]);
      rod(pale, f, u, 18.48, 24.21, 0.52, 0.21);
    }
    if (i === 3) k.block(shade, f, -1.92, 1.92, 2.26, 9.74, 0, 0.08);
  }
  for (const y of [10.33, 18.47, 24.53]) cornice(tower, y, 0.37);
  k.turned(
    trim,
    -21.02,
    4.98,
    [
      [0.92, 24.58],
      [0.87, 25.78],
      [0.94, 25.84],
      [0.74, 26.13],
      [0.2, 26.41],
    ],
    12,
  );
  k.turned(
    lead,
    -18.17,
    6.75,
    [
      [1.32, 24.72],
      [0.58, 25.5],
      [0.31, 26.24],
      [0.107, 26.91],
    ],
    8,
  );
  await publish(
    k,
    "saint-godard",
    "Église Saint-Godard",
    "w64181197",
    [49.444956, 1.095529],
    3.9,
    "Three parallel roofs, polygonal east end and north-west tower from IGN LiDAR HD. The tracery, portal and parapet are simplified.",
  );
}

function saintPaul(far) {
  const { k, s, solid, roof, cornice, band, end, arch, niche, beam, doors, row, shutters } = workshop();
  // The twin spires face north. The transepts are lower than the nave.
  const nave = box(-5.78, 1.75, -10.54, 30.23);
  const [, east, front, west] = solid(nave, 13.07, wall, -2.7);
  cornice(nave, 13.05);
  roof(nave, 13.1, 16.12, true);
  for (const sign of both) {
    const outer = sign < 0 ? -9.87 : 5.82,
      inner = sign < 0 ? -5.75 : 1.72;
    const side = sign < 0 ? west : east;
    const p = box(Math.min(inner, outer), Math.max(inner, outer), -9.76, 25.39);
    const a = k.shed(
      wall,
      slate,
      p.map(([x, n]) => [x, n, x === inner ? 9.5 : 7.81]),
      -2.7,
    )[sign < 0 ? 3 : 1];
    band(trim, p, 2.94, 0.15);
    cornice(p, 7.77, 0.18);
    for (const f of [side, a]) {
      for (const n of row(10, 3.38, 7.96)) {
        if (f === a && Math.abs(n - 1) < 4.2) continue;
        const u = sign * (n - f.mid[1]);
        const b = f === a ? 3.46 : 9.78,
          t = f === a ? 6.78 : 12.16;
        niche(f, u, 1.31, b, t, 0.052, glass, 0.655);
        arch(pale, f, u, 1.72, t - 0.66, t - 0.66, 0.86, 0.27, 0.11);
        k.block(trim, f, u - 0.87, u + 0.87, b - 0.16, b, 0, 0.2);
        k.buttress(wall, trim, f, u + sign * 1.69, 0.55, f === a ? -2.7 : 8.71, [[t + 0.62, 0.54]]);
      }
      k.row(trim, f, -f.long / 2, f.long / 2, 0.6, 0.24, f === a ? 7.04 : 12.33, f === a ? 7.41 : 12.72, 0, 0.24);
    }
    const transept = sign < 0 ? box(-15, -5.7, -2.91, 4.94) : box(1.7, 10.7, -2.91, 4.94);
    const g = solid(transept, 7.86, wall, -2)[sign < 0 ? 3 : 1];
    roof(transept, 7.84, 10.11);
    cornice(transept, 7.81);
    end(g, 7.83, 10.37);
    for (const u of [-1.76, 1.76]) niche(g, u, 1.39, 3.06, 6.83, 0.07, glass, 0.69);
    for (const u of [-3.6, 0, 3.6])
      k.buttress(wall, trim, g, u, 0.63, -2, [
        [3, 0.64],
        [7.82, 0.48],
      ]);
    apse([-2.03 + sign * 10.4, -2.87], 2.08, 6.88, 8.19);
  }
  function apse(c, r, y, h) {
    const p = ngon(c, r, 16);
    for (const [i, f] of solid(p, y, wall, -2.75).entries())
      if (i % 2 === 0 && f.mid[1] <= c[1] + 0.2)
        niche(f, 0, Math.min(1.4, f.long * 0.72), y - 3.85, y - 0.93, 0.06, glass, Math.min(0.7, f.long * 0.36));
    cornice(p, y, 0.19);
    k.lathe(slate, c, 16, [
      [r + 0.14, y],
      [0.05, h],
    ]);
  }
  apse([-2.03, -10.68], 3.72, 12.85, 16.07);
  apse([-10.68, 21.64], 2.13, 5.08, 6.32);
  // The older apses have a different axis and lie behind the choir.
  const chapel = [
    [1.24, -20.56],
    [3.07, -26.63],
    [9.36, -24.76],
    [7.59, -18.68],
  ];
  solid(chapel, 6.23, warm, -3.3);
  roof(box(1.28, 10.34, -25.34, -15.99), 7.78, 11.86, false, 0.48);
  for (const f of solid(box(1.28, 10.34, -25.34, -15.99), 7.79, warm, -3.3)) {
    for (const u of [-3.02, 0, 3.02]) niche(f, u, 0.83, 3.78, 6.24, 0.043, glass, 0.42);
  }
  cornice(box(1.28, 10.34, -25.34, -15.99), 7.7, 0.22);
  apse([10.42, -19.09], 3.21, 8.74, 11.48);
  apse([8, -25.96], 3.03, 5.03, 7.44);
  apse([5.64, -14.05], 3.11, 4.75, 7.55);
  solid(
    [
      [1.88, -30.88],
      [8.65, -29.12],
      [7.01, -24.31],
      [2.56, -24.4],
    ],
    4.79,
    warm,
    -3.3,
  );
  roof(box(2.42, 8.45, -29.48, -24.36), 4.77, 6.95, true, 1.48);

  end(front, 13, 17.63);
  doors(front, 0, 2.87, 5.93, 1.43);
  for (const u of row(3, 1.74)) niche(front, u, 1.33, 7.4, 11.49, 0.07, glass, 0.665);
  for (const y of [6.8, 12.42]) k.block(trim, front, -3.77, 3.77, y, y + 0.24, -0.01, 0.31);
  niche(front, 0, 1.14, 13.77, 15.82, 0.26, glass, 0.57);
  for (const x of [-8.11, 4.22]) {
    const c = [x, 27.79],
      tower = box(x - 2.55, x + 2.55, 25.24, 30.34);
    const faces = solid(tower, 23.64, wall, -2.68);
    for (const y of [6.91, 12.46, 17.63, 23.53]) cornice(tower, y, 0.22);
    for (const [i, f] of faces.entries()) {
      for (const u of [-0.67, 0.67]) {
        shutters(f, u, 1.04, 18.42, 22.07, 0.52);
        if (i !== 0) niche(f, u, 0.84, 13.14, 15.38, 0.04, glass, 0.42);
      }
      arch(trim, f, 0, 2.68, 18.17, 21.13, 1.34, 0.26, 0.18);
      k.row(trim, f, -2.31, 2.31, 0.53, 0.26, 22.74, 23.18, 0, 0.24);
      for (const u of [-2.27, 2.27]) {
        k.buttress(wall, trim, f, u, 0.56, -2.68, [
          [7, 0.75],
          [12.52, 0.62],
          [17.71, 0.44],
          [23.36, 0.25],
        ]);
      }
      if (i === 2) doors(f, 0, 2.23, 4.29, 1.11);
      else if (i !== 0) niche(f, 0, 1.23, 3.08, 6.18, 0.06, glass, 0.61);
      if (i !== 0) for (const u of row(3, 1.11)) niche(f, u, 0.76, 7.92, 11.71, 0.065, i === 2 ? glass : shade, 0.38);
    }
    if (x < 0) {
      const f = faces[2];
      k.hoop(
        iron,
        f,
        [0, 16.38],
        [
          [0.83, 0.13],
          [0, 0.13],
        ],
        28,
      );
      k.hoop(
        pale,
        f,
        [0, 16.38],
        [
          [0.91, 0.24],
          [0.79, 0.24],
        ],
        28,
      );
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6;
        beam(
          trim,
          f.at(0.64 * Math.cos(a), 16.38 + 0.64 * Math.sin(a), 0.16),
          f.at(0.76 * Math.cos(a), 16.38 + 0.76 * Math.sin(a), 0.16),
          0.063,
        );
      }
      for (const [u, v] of [
        [-0.41, 0.31],
        [0.22, 0.61],
      ])
        beam(gold, f.at(0, 16.38, 0.21), f.at(u, 16.38 + v, 0.21), 0.072);
    }
    // The distant model loses the thin iron crosses. Carry the stone silhouettes up to their tips.
    const tip = [x, far ? 37.1 : 35.18, -27.79];
    k.lathe("ashlar #b9b19f", c, 8, [
      [2.46, 23.62],
      [0.16, far ? 37.1 : 35.11],
    ]);
    for (const pt of ngon(c, 2.46, 8)) beam(pale, k.xyz(pt, 23.63), tip, 0.103);
    for (const q of tower) {
      const p = q.map((a, i) => a * 0.84 + c[i] * 0.16);
      k.lathe(wall, p, 4, [
        [0.43, 23.56],
        [0.09, 26.61],
      ]);
      k.ball(p, 26.55, 26.8, 0.15, 27.21, { flag: 0 });
    }
    if (far) continue;
    k.ball(c, 34.87, 35.29, 0.21, 37.1, { flag: 0, foot: 0.11 });
    s.box(iron, x, -27.79, 1.19, 0.08, 36.11, 36.21);
  }
  return k;
}
if (process.argv.length === 2 || process.argv.slice(2).includes("saint-paul")) {
  const light = saintPaul(true),
    plain = ".cache/saint-paul-far.glb";
  light.turn(4.2);
  mkdirSync(".cache", { recursive: true });
  writeFileSync(plain, light.save());
  await publish(
    saintPaul(false),
    "saint-paul",
    "Église Saint-Paul",
    "w64470164",
    [49.434079, 1.106224],
    4.2,
    "Twin stone spires and lower southern chapels from IGN LiDAR HD. The smaller roofs, finials and clock hands are approximate.",
    { plain },
  );
}

{
  const { k, s, beam, arch, solid, cornice, row } = workshop();
  // The north and south reveals meet in the middle. Neither has a sill
  // or any back plane. The gate for walking follows the same centre line.
  const plan = box(-5.3, 5.3, -1.47, 1.47);
  const [front, east, back, west] = sides(plan);
  const r = 2.2,
    spring = 5.94,
    top = 10.14;
  function cartouche(f, u, y, d, size) {
    const at = (a, b, z = 0) => f.at(u + a * size, y + b * size, d + z);
    // A convex shield with a rolled edge and two chains of leaves.
    const shield = [
      [-0.62, 0.65],
      [-0.25, 0.67],
      [0, 0.88],
      [0.25, 0.67],
      [0.62, 0.65],
      [0.53, -0.29],
      [0, -0.81],
      [-0.53, -0.29],
    ];
    for (let i = 0; i < shield.length; i++) {
      const a = shield[i],
        b = shield[(i + 1) % shield.length];
      s.tri(trim, at(...b, 0.16), at(...a, 0.16), at(0, 0.1, 0.38));
      beam(pale, at(...a, 0.16), at(...b, 0.16), 0.095 * size);
      s.quad(shade, at(...a), at(...b), at(...b, 0.16), at(...a, 0.16));
    }
    for (const sign of both) {
      for (let j = 0; j < 13; j++) {
        const a = j * 0.17 - 0.95;
        const x = sign * 0.86 * Math.cos(a),
          v = 0.94 * Math.sin(a);
        beam(j % 2 ? trim : pale, at(x * 0.8, v - 0.12, 0.04), at(x * 1.07, v + 0.25, 0.22), 0.15 * size);
      }
      for (const e of both)
        k.hoop(
          trim,
          f,
          [u + sign * 0.59 * size, y + e * 0.72 * size],
          [
            [0.24 * size, d],
            [0.18 * size, d + 0.17],
            [0.09 * size, d + 0.18],
          ],
          12,
        );
    }
    k.hoop(
      pale,
      f,
      [u, y + 0.85 * size],
      [
        [0.2 * size, d + 0.15],
        [0.035 * size, d + 0.33],
      ],
      12,
    );
  }
  for (const f of [east, west]) k.pane(wall, f, -1.47, 1.47, -2, top, 0);
  for (const f of [front, back]) {
    k.wall(wall, f, -5.3, 5.3, -2, top, 0, [
      { u0: -r, u1: r, y0: -2, y1: spring + r, arch: true, open: true, deep: 1.47, side: shade },
    ]);
    arch(trim, f, 0, r * 2, -2, spring, r, 0.15, 0.25, 20);
    // Radiating wedge stones over the curved opening.
    for (let j = 0; j < 15; j++) {
      const polar = (t, R) => [R * Math.cos(t), spring + R * Math.sin(t)];
      const a = ((j + 0.028) * Math.PI) / 15,
        b = ((j + 0.973) * Math.PI) / 15;
      const R = j === 7 ? 3.16 : 2.87;
      k.slab(
        j % 2 ? trim : wall,
        f,
        [polar(a, r + 0.21), polar(a, R), polar(b, R), polar(b, r + 0.21)],
        0,
        j === 7 ? 0.41 : 0.23,
      );
    }
    for (const sign of both) {
      const u = sign * 4.06;
      for (let j = 0; j < 12; j++) {
        const y = 0.18 + j * 0.48;
        k.block(j % 2 ? wall : trim, f, u - 1.7, u + 1.7, y, y + 0.448, 0, 0.14);
      }
      k.block(trim, f, u - 1.06, u + 1.06, 0.87, 9.58, 0, 0.43);
      for (const [w, b, t, d] of [
        [1.27, -1.9, 0.61, 0.58],
        [1.33, 0.6, 0.87, 0.66],
        [1.17, 0.87, 1.17, 0.52],
        [1.18, 9.19, 9.37, 0.55],
        [1.27, 9.58, 9.95, 0.62],
        [1.43, 9.94, 10.19, 0.73],
      ])
        k.block(pale, f, u - w, u + w, b, t, 0, d);
      cartouche(f, u, 5.51, 0.44, 0.92);
      for (const e of both)
        for (const y of [2.83, 7.83]) {
          const v = e * 0.39;
          beam(trim, f.at(u + v, 5.68, 0.49), f.at(u - v * 0.42, y, 0.62), 0.13);
          for (let i = 0; i < 6; i++) {
            const a = 3.64 + i * 0.31 + (y > 6 ? 2.16 : 0);
            beam(i % 2 ? pale : trim, f.at(u + v * 0.49, a, 0.54), f.at(u + v * 1.8, a + 0.39, 0.72), 0.16);
          }
        }
    }
    k.block(trim, f, -3.04, 3.04, 8.96, 9.19, 0, 0.31);
    k.block(pale, f, -3.04, 3.04, 9.21, 9.36, 0, 0.4);
    // Broken cornice and the arms in the centre of the triangular tympanum.
    for (const sign of both) {
      beam(trim, f.at(sign * 5.81, 10.17, 0.62), f.at(0, 12.718, 0.62), 0.38);
      beam(pale, f.at(sign * 5.75, 9.86, 0.51), f.at(0, 12.34, 0.51), 0.21);
      for (let i = 0; i < 6; i++) {
        const u = sign * (0.62 + i * 0.29);
        beam(i % 2 ? trim : shade, f.at(u, 9.67, 0.17), f.at(u * 1.45, 11.31 - i * 0.15, 0.51), 0.22);
      }
    }
    cartouche(f, 0, 10.54, 0.38, 1.18);
  }
  k.slab(
    wall,
    front,
    [
      [-5.74, 10.04],
      [5.74, 10.04],
      [0, 12.88],
    ],
    -3.41,
    0.47,
  );
  for (const sign of both) {
    const x = sign * 6.04,
      p = box(x - 0.82, x + 0.82, -1.03, 1.03);
    solid(p, 6.21, warm, -1.93);
    cornice(p, 6.16, 0.19);
    for (const y of row(13, 0.44, 3.13)) s.box(trim, x, 0, 1.69, 2.13, y, y + 0.36);
    const a = sign * 5.21;
    s.skin(wall, [lift(p, 6.2), lift(box(a - 0.09, a + 0.09, -0.9, 0.9), 8.36)]);
  }
  await publish(
    k,
    "porte-guillaume-lion",
    "Porte Guillaume-Lion, fontaine et ancienne église des Augustins",
    "w64201521",
    [49.437003, 1.098436],
    -17.15,
    "The gate stands about three metres towards the quay from its mapped outline in IGN LiDAR HD. The reliefs are schematic and the passage is shown open.",
    {
      gates: [
        {
          width: 3.98,
          height: 5.86,
          ends: [
            [49.436973, 1.098422],
            [49.437033, 1.09845],
          ],
        },
      ],
    },
  );
}

{
  const { k, s, beam, arch, doors, band, finial, rod, figure, niche, shutters } = workshop();
  // The surviving freestanding tower, with a round stair head in the north-west
  // corner. A stone balustrade surrounds the flat top.
  const base = "ashlar #928981",
    middle = "ashlar #ada391";
  const plan = box(-2.51, 2.51, -2.61, 2.61);
  for (const [i, f] of sides(plan).entries()) {
    const l = f.long / 2;
    k.pane(base, f, -l, l, -1, 7.77, 0);
    if (i === 3) {
      doors(f, 0, 1.92, 3.54, 0.56);
      for (const u of [-1.23, 0, 1.23]) {
        const y = u ? 3.14 : 3.72;
        k.pinnacle(trim, spot(f, u, 0.23), 0.19, y, 1.74);
      }
    } else {
      niche(f, 0, 2.69, 0.06, 6.12, 0.06, i === 0 ? deep : shade, 2.05);
      arch(trim, f, 0, 3.03, 0.05, 4.07, 2.34, 0.29, 0.17);
    }
    const holes = [];
    if (i !== 2)
      holes.push(
        k.hole(f, { u: 0, w: 2.16, y0: 8.3, y1: 13.12, rise: 1.75 }, 0.64, (w, d) =>
          k.glazing(f, w, d, { glass: dark, lights: 2, bar: trim, cross: 0 }),
        ),
      );
    k.wall(middle, f, -l, l, 7.77, 14.31, 0, holes);
    if (i !== 2)
      for (let j = 0; j < 3; j++)
        arch(j === 1 ? shade : trim, f, 0, 2.16 + 0.31 * j, 8.29, 11.37, 1.75 + j * 0.15, 0.12 + j * 0.08, 0.14);
    k.pane(middle, f, -l, l, 14.31, 21.03, 0);
    for (const u of [-1.01, 1.01]) {
      niche(f, u, 1.65, 14.56, 20.05, 0.07, shade, 1.33);
      k.glazing(f, { u, w: 1.59, y0: 14.66, y1: 20, rise: 1.43 }, 0.09, {
        glass: i === 3 ? middle : deep,
        lights: 2,
        bar: trim,
        cross: 0,
      });
      arch(trim, f, u, 1.97, 14.51, 18.75, 1.69, 0.28, 0.14);
      const v = u * 0.97;
      shutters(f, v, 1.59, 21.57, 28.92, 1.43);
      arch(pale, f, v, 1.93, 21.38, 27.54, 1.72, 0.35, 0.175);
      arch(trim, f, v, 1.52, 21.55, 24.48, 1.32, 0.27, 0.12);
      rod(trim, f, v, 25.9, 27.76, 0.17, 0.13);
      for (const a of [-0.38, 0.38]) arch(trim, f, v + a, 0.63, 26.06, 27.36, 0.53, 0.27, 0.09);
      k.hoop(
        trim,
        f,
        [v, 28.06],
        [
          [0.31, 0.27],
          [0.22, 0.27],
        ],
        12,
      );
      if (u > 0) figure(f, 0, 25.43, 0.57, 1.42);
    }
    k.pane(wall, f, -l, l, 21.03, 31.18, 0);
    for (const u of [-2.11, 0, 2.11]) {
      rod(trim, f, u, 20.74, 28.2, 0.42, 0.29);
      k.pinnacle(pale, spot(f, u, 0.41), 0.17, 27.8, 2.34);
    }
    k.block(trim, f, -l, l, 21.54, 21.68, 0, 0.62);
    for (let j = 0; j < 10; j++) {
      const u = (j - 4.5) * 0.49;
      k.hoop(
        trim,
        f,
        [u, 21.24],
        [
          [0.239, 0.53],
          [0.137, 0.53],
        ],
        12,
      );
    }
    for (const sign of both) {
      const u = sign * 2.15;
      k.buttress(middle, trim, f, u, 0.79, -0.85, [
        [5.21, 0.69],
        [8.02, 0.58],
        [14.28, 0.51],
        [21.4, 0.48],
        [31.02, 0.33],
      ]);
      for (const a of [-0.21, 0, 0.21]) {
        rod(trim, f, u + a, 12.88, 19.7, 0.67, 0.11);
        finial(spot(f, u + a, 0.59), 19.6, 1.32, 0.12);
        rod(pale, f, u + a, 22.58, 28.46, 0.63, 0.127);
      }
      for (const y of [10.24, 15.28, 24.53]) k.pinnacle(trim, spot(f, u, 0.67), 0.243, y, 2.28);
      beam(wall, f.at(u, 30.85, 0.29), f.at(sign * 2.41, 31.19, 1.24), 0.32);
      for (let j = 0; j < 3; j++) {
        const a = sign * 1.12 + (j - 1) * 0.52;
        beam(trim, f.at(sign * 1.12, 31.86, 0.13), f.at(a, 31.25, 0.13), 0.128);
      }
    }
    k.block(trim, f, -l, l, 31.89, 32.08, -0.1, 0.23);
  }
  for (const y of [8, 14.28, 20.95, 30.83, 31.17]) band(trim, plan, y, 0.29);
  k.lid(lead, plan, 31.15);
  for (const p of plan) {
    const stair = p[0] < 0 && p[1] > 0;
    if (stair) {
      const c = [-1.79, 2.48];
      k.lathe(wall, c, 10, [
        [0.16, 10.8],
        [0.8, 11.77],
        [0.98, 12.04],
        [0.93, 21.14],
        [0.99, 21.32],
        [0.9, 21.53],
        [0.88, 33.98],
        [0.99, 34.06],
        [0.87, 34.24],
        [0.88, 34.3],
      ]);
      for (const y of [14.14, 17.41, 20.49, 23.96, 27.08, 30.33])
        k.pane(iron, sides(ngon(c, 0.9, 10))[3], -0.07, 0.07, y, y + 0.61, 0.073);
    } else {
      const h = p[0] < 0 ? 33.54 : 34.17;
      k.lathe(trim, p, 8, [
        [0.51, 30.78],
        [0.62, 31.14],
        [0.54, h - 0.68],
        [0.57, h - 0.45],
        [0.36, h - 0.14],
        [0.06, h],
      ]);
      for (const f of sides(ngon(p, 0.54, 8))) niche(f, 0, 0.23, 31.38, h - 0.63, 0.02, shade, 0.17);
    }
  }
  k.move(0.62, 0, -0.46);
  await publish(
    k,
    "tour-saint-andre",
    "Tour Saint-André",
    "w63606072",
    [49.440935, 1.089659],
    -26.4,
    "Freestanding tower aligned with the IGN roof returns. Openings, pinnacles and carved figures are interpretations. The temporary platform is omitted.",
  );
}

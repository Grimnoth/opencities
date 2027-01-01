// node site/scripts/art/rouen-civic.mjs [hotel-de-ville | beaux-arts | donjon | chapelle-corneille]
import { box, lift, sides } from "./masonry.mjs";
import { ngon } from "./gothic.mjs";
import { stone, publish } from "./rouen-stone.mjs";
import { spot, times } from "./rouen.mjs";
import { wall, trim, pale, shade, slate, glass, iron, lead, door, dark } from "./rouen-gothic.mjs";
const both = [-1, 1];
function classical() {
  const t = stone(),
    { k } = t;
  function column(f, u, d, y, h, r) {
    const c = spot(f, u, d);
    k.lathe(trim, c, 12, [
      [r * 1.29, y],
      [r * 1.29, y + 0.24],
      [r, y + 0.5],
      [r * 0.83, h - 0.77],
      [r * 1.16, h - 0.58],
      [r * 1.36, h - 0.23],
    ]);
    k.lathe(pale, c, 4, [
      [r * 1.36, h - 0.24],
      [r * 1.36, h],
    ]);
    for (const dy of [y + 0.54, h - 0.82])
      k.lathe(pale, c, 12, [
        [r * 1.1, dy],
        [r * 1.1, dy + 0.13],
      ]);
  }
  function courses(f, y, depth = 0.04) {
    const l = f.long / 2;
    for (let i = 1; i < y / 0.57; i++) k.pane(shade, f, -l, l, i * 0.57, i * 0.57 + 0.032, depth);
  }
  function steps(f, w, h, d) {
    const count = Math.ceil(h / 0.18);
    for (let i = 0; i < count; i++) k.block(trim, f, -w / 2, w / 2, 0, ((count - i) * h) / count, 0, d + i * 0.32);
  }
  return { ...t, column, courses, steps };
}

async function cityHall() {
  const { k, solid, roof, cornice, window, round, pediment, column, courses, steps, stack, row } = classical();
  function front(f, count, first, last) {
    const a = first ?? -f.long / 2,
      b = last ?? f.long / 2,
      p = (b - a) / count;
    for (const u of row(count, p, (a + b) / 2)) {
      round(f, u, Math.min(p * 0.57, 2.52), 0.85, 5.98);
      for (const y of [7.54, 13.63]) window(f, u, Math.min(p * 0.47, 1.97), y, y + 4.24, 0.06, glass, pale);
      k.block(pale, f, u - 1.42, u + 1.42, 11.98, 12.25, 0, 0.32);
    }
  }
  function wing(p, h, along) {
    const fs = solid(p, 19.5);
    for (const y of [6.68, 12.83, 18.64, 19.55]) cornice(p, y, y === 19.55 ? 0.62 : 0.29);
    roof(p, 19.55, h, along, 3.8);
    for (const f of fs) {
      courses(f, 6.1, 0.014);
      for (const e of both) {
        const u = e * (f.long / 2 - 0.63);
        for (let i = 0; i < 30; i++) k.block(trim, f, u - 0.64, u + 0.64, i * 0.618, i * 0.618 + 0.56, 0, 0.17);
      }
    }
    return fs;
  }
  const main = wing(box(-3.65, 12.1, -66.35, 35.35), 28.77, true);
  front(main[1], 25);
  front(main[3], 5, -34, -13.6);
  front(main[3], 6, 5.8, 34.2);
  for (const [a, b] of [
    [-66.5, -50.25],
    [18.8, 35.35],
  ]) {
    const end = wing(box(-16.46, 4.2, a, b), 26.63, false);
    front(end[3], 3);
    for (const i of [0, 2]) front(end[i], 3, i === 0 ? -10.3 : -2.36, i === 0 ? 2.36 : 10.3);
    stack(end[3], -4.2, -6.8, 20, 26.75);
  }
  // The colonnade is recessed between the two solid piers.
  const portico = box(-9.85, -3.56, -24.95, -6.7),
    f = sides(portico)[3];
  solid(portico, 6.68);
  courses(f, 6.5, 0.015);
  for (const u of [-5.26, 0, 5.26]) round(f, u, 3.69, 0.75, 6.31, 0.04, door);
  steps(f, 15.3, 0.77, 0.5);
  for (const e of both) k.block(wall, f, e * 8.14 - 0.96, e * 8.14 + 0.96, 6.68, 19.66, -6.45, 0.16);
  for (const u of row(4, 4.62)) column(f, u, 0, 6.74, 19.48, 0.67);
  for (const u of row(3, 4.62)) {
    for (const y of [7.4, 13.61]) window(f, u, 2.25, y, y + 4.25, -6.14);
    for (const x of row(15, 0.266, u)) k.block(iron, f, x - 0.035, x + 0.035, 6.94, 8.05, -0.05, 0.05);
  }
  k.block(iron, f, -7.12, 7.12, 8, 8.12, -0.14, 0.12);
  k.block(wall, f, -9.2, 9.2, 19.45, 21.08, -7.1, 0.38);
  cornice(portico, 6.79, 0.58);
  cornice(portico, 21.04, 0.63);
  pediment(f, 0, 19.45, 21.08, 4.33, 0.68);
  k.slab(
    shade,
    f,
    [
      [-7.68, 21.66],
      [7.68, 21.66],
      [0, 24.84],
    ],
    0.69,
    0.72,
  );
  k.hoop(
    trim,
    f,
    [0, 22.94],
    [
      [1.18, 0.79],
      [0.87, 0.88],
    ],
    24,
  );
  roof(portico, 21.09, 25.4);
  // Lower range at the north and the passage to the main wing.
  const north = box(-12.28, 8.37, 35.35, 65.9),
    nf = solid(north, 17.42);
  roof(north, 17.44, 23.01, true, 4.21);
  cornice(north, 17.49);
  for (const i of [1, 2, 3])
    for (const u of row(i === 2 ? 5 : 7, 4.01))
      for (const y of [1.01, 6.35, 11.95]) window(nf[i], u, 1.68, y, y + 3.44);
  solid(box(8.35, 13.5, 35.25, 47.87), 14.7);
  await publish(
    k,
    "hotel-de-ville",
    "Hôtel de ville de Rouen",
    "w64452295",
    [49.443379, 1.1000245],
    -10.8,
    "Drawn in site/scripts/art/rouen-civic.mjs. Three-storey west front, portico and projecting wings from photographs. IGN LiDAR HD puts the main slate ridge at about 29 m and the north wing near 23 m. The outer returns close to Saint-Ouen were excluded. Rear openings and trim are approximate.",
  );
}

async function museum() {
  const { k, s, solid, cornice, window, round, pediment, steps, column, courses, beam, row } = classical();
  function pavilion(p, high, hip) {
    const faces = solid(p, 16.43);
    const [[a, b], , [c, d]] = p;
    const cap = (u, v) => box(a + u, c - u, b + v, d - v);
    s.skin(slate, [lift(p, 16.48), lift(cap(1.71, 1.71), high - 2.27), lift(cap(...hip), high)]);
    for (const y of [1.69, 5.94, 11.1, 15.69, 16.52]) cornice(p, y, y > 16 ? 0.62 : 0.26);
    for (const f of faces) courses(f, 5.42, 0.015);
    return faces;
  }
  function bays(f, count, start = -f.long / 2, end = f.long / 2) {
    const w = (end - start) / count;
    for (const u of row(count, w, (start + end) / 2)) {
      window(f, u, 1.58, 2.21, 5.02);
      window(f, u, 1.81, 6.51, 10.43);
      round(f, u, 1.65, 11.77, 14.73);
      k.block(pale, f, u - 1.33, u + 1.33, 10.37, 10.61, 0, 0.27);
      for (const e of both) k.block(trim, f, u + e * w * 0.41 - 0.17, u + e * w * 0.41 + 0.17, 5.9, 15.4, 0, 0.2);
    }
  }
  for (const [a, b] of [
    [-45, -21.6],
    [20.6, 43.25],
  ]) {
    const end = pavilion(box(-30.6, 19.8, a, b), 24.52, [6.6, 8.06]);
    const f = end[3];
    bays(f, 5);
    bays(end[a < 0 ? 0 : 2], 13);
    for (const u of [-8.87, -6.47, 6.47, 8.87]) column(f, u, 0.47, 6.1, 15.47, 0.52);
    pediment(f, 0, 21, 16.76, 3.89, 0.8);
    k.slab(
      shade,
      f,
      [
        [-8.26, 17.16],
        [8.26, 17.16],
        [0, 20.18],
      ],
      0.83,
      0.87,
    );
  }
  const main = pavilion(box(-25.26, -14.8, -21.6, 20.6), 22.7, [4, 3.1])[3];
  bays(main, 4, -21, -5.43);
  bays(main, 4, 5.43, 21);
  const portal = box(-26.79, -13.76, -6.34, 5.4),
    f = solid(portal, 18.95)[3];
  for (const y of [2.4, 6.15, 15.27, 18.94]) cornice(portal, y, 0.44);
  steps(f, 10.1, 1.68, 0.37);
  round(f, 0, 4.85, 1.66, 9.52, 0.04, door);
  for (const u of [-4.25, 4.25]) column(f, u, 0.28, 2.4, 15.3, 0.59);
  window(f, 0, 3.56, 10.78, 14.45);
  pediment(f, 0, 9.94, 15.53, 2.42, 0.68);
  s.skin(slate, [
    lift(portal, 19),
    lift(box(-26.55, -14, -6.15, 5.1), 21.57),
    lift(box(-25.5, -15.08, -5, 4.04), 23.67),
    lift(box(-23.3, -17.25, -2.91, 2.07), 24.91),
  ]);
  const back = pavilion(box(15.27, 34.66, -34.96, 32.14), 24.67, [7.34, 7.34]);
  bays(back[1], 17);
  const rear = solid(box(34.55, 39.31, -10.07, 8.26), 15.2);
  bays(rear[1], 5);
  for (const e of both) {
    const n = e < 0 ? -34.96 : 32.14;
    const p = [
      [19.75, n],
      [34.66, n],
      [24, e < 0 ? -44.98 : 43.18],
      [19.75, e < 0 ? -44.98 : 43.18],
    ];
    const fs = solid(e < 0 ? p.reverse() : p, 15.84, shade);
    bays(fs[1], 4);
  }
  // Two parallel glazed courts with a narrow stone gallery in between.
  solid(box(-15, 15.4, -4.55, 3.6), 20.01);
  for (const [a, b] of [
    [-21.63, -4.5],
    [3.57, 20.7],
  ]) {
    const c = (a + b) / 2,
      p = box(-15, 15.4, a, b);
    solid(p, 17.01);
    s.skin("glass #87a7ae", [lift(p, 17), lift(box(-15, 15.4, c - 1.91, c + 1.91), 24.02)]);
    for (const x of row(22, 1.39))
      for (const e of both) beam(lead, [x, 17.06, -(e < 0 ? a : b)], [x, 24.1, -c - e * 1.91], 0.127);
    for (const e of both) beam(lead, [-15, 24.07, -c - e * 1.91], [15.4, 24.07, -c - e * 1.91], 0.2);
  }
  await publish(
    k,
    "beaux-arts",
    "Musée des Beaux-Arts de Rouen",
    "w64181527",
    [49.4447424, 1.0945119],
    -15.8,
    "Drawn in site/scripts/art/rouen-civic.mjs. The OpenStreetMap civic building facing square Verdrel includes the adjoining library. IGN LiDAR HD and BD ORTHO give the wings, two glazed courts and roofs at 23–25 m. West portico and mansards estimated from photographs. Rear elevations simplified.",
  );
}

async function keep() {
  const { k, beam, arch, niche, rod } = classical();
  const wood = "paint #70503a",
    c = [0, 0];
  k.lathe("ashlar #bcae93", c, 48, [
    [7.61, 0],
    [7.61, 2.13],
    [7.36, 5.5],
    [7.29, 23.53],
    [7.44, 25.93],
  ]);
  for (const y of [2.2, 8.3, 15.3, 22.94])
    k.lathe(trim, c, 48, [
      [7.59 - y * 0.011, y],
      [7.59 - y * 0.011, y + 0.16],
    ]);
  const fs = sides(ngon(c, 7.4, 32));
  for (const [i, y, h] of [
    [0, 5, 1.8],
    [5, 11, 2],
    [13, 13, 1.91],
    [18, 8.2, 1.95],
    [22, 16.74, 1.87],
    [28, 19, 1.75],
    [9, 20.2, 1.65],
  ]) {
    const f = fs[i];
    k.pane(dark, f, -0.103, 0.103, y, y + h, 0.02);
    k.pane(dark, f, -0.29, 0.29, y + h * 0.63, y + h * 0.63 + 0.11, 0.026);
  }
  const gate = fs[27];
  niche(gate, 0, 1.86, 0.02, 3.58, 0.22, door, 1.15);
  arch(trim, gate, 0, 2.17, 0, 2.43, 1.35, 0.49, 0.21);
  for (const y of [0.65, 2.09]) k.block(iron, gate, -0.85, 0.85, y, y + 0.11, 0.23, 0.27);
  // Timber gallery on diagonal braces below the wide eaves.
  k.lathe(wood, c, 32, [
    [7.28, 23.3],
    [8.72, 24.04],
    [8.72, 26.39],
  ]);
  for (const [i, f] of sides(ngon(c, 8.72, 32)).entries()) {
    for (const u of [-0.77, 0, 0.77]) rod(wood, f, u, 23.85, 26.44, 0.14, 0.12);
    for (const h of [24, 24.97, 26.25]) k.block(wood, f, -f.long / 2, f.long / 2, h - 0.08, h + 0.07, 0, 0.2);
    beam(wood, f.at(0, 21.58, -1.47), f.at(0, 24.1, 0.1), 0.23);
    k.pane(dark, f, -0.59, 0.59, 25.07, 25.97, 0.04);
    if (i % 4 === 0) {
      k.block(wood, f, -0.68, 0.68, 27.07, 28.34, -2.34, -0.12);
      k.pane(dark, f, -0.39, 0.39, 27.31, 28.19, -0.09);
      k.slab(
        slate,
        f,
        [
          [-0.86, 28.31],
          [0.86, 28.31],
          [0, 29.24],
        ],
        -2.73,
        0.02,
      );
    }
  }
  k.lathe(slate, c, 48, [
    [9.43, 26.33],
    [8.17, 27.88],
    [0.19, 40.21],
  ]);
  for (const f of sides(ngon(c, 9.36, 32))) beam(lead, f.at(0, 26.38), [0, 40.32, 0], 0.062);
  k.lathe(lead, c, 12, [
    [0.25, 39.91],
    [0.27, 40.25],
    [0.06, 40.69],
  ]);
  await publish(
    k,
    "donjon",
    "Tour Jeanne d'Arc",
    "w64181280",
    [49.4464677, 1.0943946],
    0,
    "Drawn in site/scripts/art/rouen-civic.mjs. The monument gives an approximate diameter of 14 m. IGN LiDAR HD shows the overhanging slate roof at 26–27 m and the summit at 40.7 m above the surrounding ground. Gallery, openings, masonry courses and roof fittings estimated from photographs.",
  );
}

async function chapel() {
  const { k, s, solid, roof, cornice, round, pediment, niche, arch, column, steps, cross, attic } = classical();
  const main = box(-8.64, 4.96, -27.26, 19.5),
    fs = solid(main, 18.75);
  roof(main, 18.77, 25.24, true);
  cornice(main, 18.79, 0.44);
  const aisle = box(-15.06, 11.67, -16.1, 19.9),
    walls = solid(aisle, 9.85);
  for (const i of [1, 3]) {
    const f = fs[i],
      g = walls[i];
    const long = g.long / 2;
    k.shed(
      wall,
      slate,
      [
        [-long, 0, 10],
        [long, 0, 10],
        [long, -6.84, 14.01],
        [-long, -6.84, 14.01],
      ].map(([u, d, y]) => [...spot(g, u, d), y]),
      9.72,
    );
    for (const n of [-20.94, -11, -4.41, 15.46]) {
      const u = (n - f.mid[1]) * (i === 1 ? 1 : -1);
      const w = n < -18 ? 4.16 : 3.37;
      const b = n < -18 ? 11.92 : 14.11;
      k.glazing(f, { u, w, y0: b, y1: 18, rise: 1.75 }, 0.06, { glass, lights: 3, cross: 1, bar: trim });
      arch(trim, f, u, w, b, 16.25, 1.75, 0.23, 0.17);
    }
    for (const n of [-15.25, -8.25, -1.23, 12.41, 19.35]) {
      const u = (n - g.mid[1]) * (i === 1 ? 1 : -1);
      k.block(wall, g, u - 0.53, u + 0.53, 0, 10.36, 0, 0.91);
      k.block(trim, g, u - 0.62, u + 0.62, 9.92, 10.38, 0, 1.13);
    }
    attic(f, (i === 1 ? -1 : 1) * 21.54, 19.06, 1.74, 2.1, -0.48);
  }
  // Polygonal ends of both arms and the choir.
  const arms = box(-14.97, 11.6, 0.02, 12.76);
  solid(arms, 18.5);
  roof(arms, 18.55, 24.26);
  for (const [x, n, r, a] of [
    [-14.68, 6.43, 6.43, 180],
    [11.27, 6.43, 6.42, 0],
    [-1.85, 19.54, 6.77, 90],
  ]) {
    const p = times(4, (i) => [
      x + Math.cos(((a - 90 + i * 60) * Math.PI) / 180) * r,
      n + Math.sin(((a - 90 + i * 60) * Math.PI) / 180) * r,
    ]);
    const faces = solid(p, 18.51);
    s.skin(slate, [
      lift(p, 18.5),
      lift(
        p.map(([u, v]) => [x + (u - x) * 0.01, n + (v - n) * 0.01]),
        a === 90 ? 25.22 : 24.27,
      ),
    ]);
    for (const f of faces.slice(0, 3)) {
      for (const y of [2.83, 10.93]) {
        k.glazing(f, { u: 0, w: 2.68, y0: y, y1: y + 6.07, rise: 2.16 }, 0.05, { glass, bar: trim, lights: 2 });
        arch(trim, f, 0, 2.68, y, y + 3.91, 2.16, 0.22, 0.21);
      }
      for (const y of [2.51, 10.32, 18.42]) k.block(trim, f, -f.long / 2, f.long / 2, y - 0.18, y + 0.12, 0, 0.31);
      for (const e of both) k.block(wall, f, e * f.long * 0.45 - 0.38, e * f.long * 0.45 + 0.38, 0, 18.44, 0, 0.4);
    }
  }
  k.lathe(slate, [-1.84, 6.38], 8, [
    [2.13, 23.1],
    [2.13, 26.67],
    [0.13, 29.03],
  ]);
  const f = fs[0];
  for (const y of [11.57, 12.4, 19.24, 20.23]) k.block(trim, f, -7.05, 7.05, y - 0.37, y, 0.01, 0.95);
  for (const e of both) {
    column(f, e * 2.83, 0.85, 4.91, 11.36, 0.63);
    k.block(trim, f, e * 2.83 - 0.84, e * 2.83 + 0.84, 1.25, 4.9, 0, 1.67);
    for (const x of [3.15, 5.94]) column(f, e * x, 0.29, 12.46, 19.21, 0.38);
    for (const y of [5.17, 13.07]) niche(f, e * 4.68, 1.52, y, y + 4.82, 0.14, shade, 0.76);
  }
  round(f, 0, 3.83, 1.84, 9.5, 0.1, door);
  round(f, 0, 3.67, 12.68, 18.48, 0.12);
  k.block(wall, f, -6.8, 6.8, 18.68, 20.15, -3, 0.03);
  pediment(f, 0, 14.41, 20.21, 4.99, 0.98);
  k.slab(
    shade,
    f,
    [
      [-5.19, 20.87],
      [5.19, 20.87],
      [0, 24.44],
    ],
    1,
    1.06,
  );
  k.hoop(
    trim,
    f,
    [0, 22.26],
    [
      [1.27, 1.12],
      [1.09, 1.21],
    ],
    24,
  );
  cross([-1.84, -27.76], 25, 1.95);
  steps(f, 10.27, 1.91, 0.54);
  await publish(
    k,
    "chapelle-corneille",
    "Chapelle Corneille",
    "w64451657",
    [49.4446684, 1.1002027],
    -23,
    "Drawn in site/scripts/art/rouen-civic.mjs. OpenStreetMap plan, IGN LiDAR HD roof profiles and crest near 29 m. Pilasters, round-headed doorway, upper niches, pediment and tracery on the three polygonal ends estimated from photos. Ornament and side entrances simplified.",
  );
}
await cityHall();
await museum();
await keep();
await chapel();

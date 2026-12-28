// node site/scripts/art/saint-ouen.mjs
// Crossing at (0,0), choir to the east. Dimensions and references in
// places/fr/rouen/SOURCES.md. All roofs are measured from the ground.
import { mkdirSync, writeFileSync } from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, lift } from "./masonry.mjs";
import { sides, ngon, square } from "./gothic.mjs";
import { church, wall, pale, trim, shade, deep, light, lead, slate, gold, glass } from "./rouen-gothic.mjs";
import { portable, spot, times } from "./rouen.mjs";

const { k, s, beam, xyz, row, rod, band, finial, cross, arch, lancet, niche, railing, gable, rose, ridge, portal, arcade } =
  church();
const { PI, sin, cos } = Math,
  both = [-1, 1];
function range(x0, x1, count, aisle) {
  const pitch = (x1 - x0) / count,
    plan = box(x0, x1, -6.29, 6.29),
    base = box(x0, x1, -aisle, aisle);
  ridge(x0, x1, 0, 6.44, 33.43, 43.04, slate, lead);
  for (const i of [0, 2]) {
    const f = sides(plan)[i],
      g = sides(base)[i],
      l = f.long / 2;
    const bays = row(count, pitch);
    k.wall(
      wall,
      f,
      -l,
      l,
      17.92,
      33.43,
      0,
      bays.map((u) => lancet(f, u, pitch * 0.78, 19.26, 32.73, 4, pitch * 0.68)),
    );
    k.wall(
      wall,
      g,
      -l,
      l,
      0,
      17.67,
      0,
      bays.map((u) => lancet(g, u, pitch * 0.68, 2.01, 16.85, 3)),
    );
    k.mould(lead, g, -l, l, [
      [0.13, 17.48],
      [0.13, 17.89],
      [6.29 - aisle, 18.79],
    ]);
    k.block(ash, g, -l, l, 0, 1.31, 0, 0.24);
    for (const u of row(count - 1, pitch)) {
      const x = f.at(u, 0)[0];
      if (Math.abs(x) < 10) continue;
      k.buttress(wall, trim, g, u, 1.32, 0, [
        [6.2, 2.25],
        [13, 1.87],
        [17.97, 1.63],
      ]);
      k.block(wall, g, u - 0.69, u + 0.69, 17.8, 28.25, -0.93, 1.2);
      for (const y of [20.1, 25.9, 28.32]) k.block(trim, g, u - 0.81, u + 0.81, y - 0.27, y, -1.03, 1.42);
      k.pinnacle(trim, spot(g, u, 0.24), 0.69, 28.18, 7.53);
      rod(trim, f, u, 18, 33.71, 0.6, 0.77);
      finial(spot(f, u, 0.38), 32.76, 3.54, 0.39);
      flying(spot(f, u, 0.22), spot(g, u, -0.48), 31.93, 23.31);
      flying(spot(f, u, 0.22), spot(g, u, -0.48), 26.21, 19.1);
      beam(shade, g.at(u, 25.62, 1.04), g.at(u, 25.95, 2.67), 0.24);
    }
  }
  band(trim, base, 17.66);
  for (const y of [19.11, 33.4]) band(trim, plan, y);
}
function flying(a, b, y, h) {
  const face = sides([a, b])[0],
    r = face.long / 2;
  const arch = times(9, (i) => {
    const t = i / 8;
    return [r * (2 * t - 1), h + (y - h - 1.6) * (1 - t * t * 0.5 - t ** 5 * 0.5)];
  });
  k.slab(wall, face, [...arch, [r, h + 3.45], [-r, y]], -0.45, 0.45);
  beam(pale, face.at(-r, y), face.at(r, h + 3.45), 0.77);
}
function wheelFront(f, west) {
  const r = west ? 7.04 : 6.25,
    top = west ? 45.45 : 43.7;
  k.block(wall, f, -r, r, 0, 34, west ? -8.5 : -0.68, 0);
  if (!west) k.block(wall, f, -6.18, 6.18, 0, 17.92, -9.6, -0.12);
  k.slab(
    wall,
    f,
    [
      [-r, 33.93],
      [r, 33.93],
      [0, top],
    ],
    -1.61,
    0.12,
  );
  portal(f, 0, west ? 1.09 : 0.86);
  gable(f, 0, west ? 11.8 : 9.51, 7.29, 11.06, 2.51, 0.34);
  for (const e of both) {
    const u = e * (r - 0.59);
    k.buttress(wall, trim, f, u, 1.32, 0, [
      [6, 2.24],
      [19, 1.93],
      [34.44, 1.27],
    ]);
    for (const y of [2.4, 11.45, 22.07]) {
      niche(f, u, 0.92, y, y + 6.04, 2.26, shade);
      finial(spot(f, u, 2.11), y + 5.73, 3.67, 0.43);
    }
    k.pinnacle(trim, spot(f, u, 0.51), 0.72, 33.97, 10.77);
  }
  arcade(f, 0, 9.81, 8, 14.01, 4.52, 0.11, false);
  rose(f, 0, 24.3, west ? 5.3 : 4.71, 0.08, west ? 16 : 12);
  arch(trim, f, 0, 10.68, 16.89, 24.31, 7.84, 0.77, 0.34, 18);
  for (const u of row(9, 1.19)) {
    const high = top - Math.abs(u) * 1.46;
    niche(f, u, 0.84, 33.84, high - 1.68, 0.22, deep);
    finial(spot(f, u, 0.55), 33.8, 3.13, 0.26);
  }
  railing(f, 11.77, 32.72, 0.47, 13);
  gable(f, 0, r * 2, 34, top - 34, 0.3, 0.38);
  cross(spot(f, 0, 0.31), top + 1, 3.23, trim);
}
function westTower(c) {
  const base = square(c, 5.61),
    lower = ngon(c, 5.02, 8),
    upper = ngon(c, 3.9, 8);
  s.skin(wall, [lift(base, 0), lift(base, 17.67)]);
  const front = sides(base)[3];
  portal(front, 0, 0.677);
  gable(front, 0, 8.29, 5.01, 9.8, 1.71, 0.26);
  rose(front, 0, 11.67, 1.52, 0.07, 10);
  for (const u of [-4.17, 4.17]) {
    niche(front, u, 1.2, 2.14, 13.43, 0.04, shade);
    finial(spot(front, u, 0.45), 10.39, 7.19, 0.47);
  }
  for (const i of [0, 2]) {
    const f = sides(base)[i];
    niche(f, 0, 5.5, 2.71, 14.63, 0.04, glass, 4.38);
    for (const u of [-1.34, 1.34]) niche(f, u, 2.45, 2.72, 12.13, 0.14, glass, 2.04);
    k.hoop(
      trim,
      f,
      [0, 12.89],
      [
        [1.03, 0.31],
        [0.82, 0.31],
      ],
      16,
    );
    gable(f, 0, 6.39, 10.48, 6.58, 0.44);
  }
  for (const p of base) {
    k.lathe(trim, p, 4, [
      [0.89, 0],
      [0.8, 15.46],
      [0.63, 17.88],
    ]);
    k.pinnacle(pale, p, 0.62, 16.7, 7.46);
  }
  band(trim, base, 17.72);
  for (const f of sides(lower)) {
    const r = f.long / 2;
    k.wall(light, f, -r, r, 17.32, 40.86, 0, [lancet(f, 0, 3.19, 19.07, 36.39, 2, 4.41)]);
    arch(trim, f, 0, 3.48, 18.47, 32.15, 4.76, 0.42, 0.29);
    gable(f, 0, 4.06, 33.26, 6.87, 0.55);
    railing(f, 4.1, 40.87, 0.31, 5);
  }
  band(trim, lower, 40.88);
  k.lid(slate, lower, 40.87);
  for (const p of lower) {
    k.lathe(trim, p, 4, [
      [0.31, 17.58],
      [0.31, 38.17],
    ]);
    finial(p, 35.71, 8.37, 0.46);
  }
  for (const f of sides(upper)) {
    const r = f.long / 2;
    k.wall(wall, f, -r, r, 40.82, 53.79, 0, [lancet(f, 0, 2.42, 42.22, 52.61, 2)]);
    gable(f, 0, 3.24, 49.94, 5.6, 0.41);
  }
  for (const p of upper) {
    k.lathe(trim, p, 4, [
      [0.31, 41],
      [0.31, 51],
    ]);
    finial(p, 48.91, 8.2, 0.43);
  }
  band(trim, upper, 53.8);
  k.lathe(shade, c, 8, [
    [3.89, 53.64],
    [0.11, 73.64],
  ]);
  for (const p of upper) beam(trim, xyz(p, 53.61), xyz(c, 73.63), 0.19);
  for (let i = 0; i < 8; i++) {
    const h = 55 + 2.17 * i,
      r = (3.88 * (73.65 - h)) / 20;
    for (const f of sides(ngon(c, r, 8))) {
      niche(f, 0, Math.min(1.09, r * 0.43), h, h + 1.24, 0.04, deep, 0.72);
      finial(spot(f, f.long / 2, 0.12), h - 0.37, 1.34, 0.14);
    }
  }
  cross(c, 73.49, 1.51, gold);
}
function crossing() {
  const base = square([0, 0], 6.68),
    crown = ngon([0, 0], 4.79, 8);
  for (const f of sides(base)) {
    k.wall(
      wall,
      f,
      -6.68,
      6.68,
      32,
      58.87,
      0,
      [-2.63, 2.63].map((u) => lancet(f, u, 4.53, 43.88, 57.13, 3)),
    );
    for (const u of [-2.64, 2.64]) gable(f, u, 5.08, 53, 6.67, 0.37);
    railing(f, 12.68, 58.91, 0.37, 11);
  }
  band(trim, base, 58.88);
  k.lid(lead, base, 58.92);
  for (const p of base) {
    k.lathe(wall, p, 8, [
      [0.99, 32.3],
      [0.99, 56.9],
      [1.16, 57.14],
      [0.94, 57.62],
      [0.94, 63.74],
    ]);
    k.pinnacle(trim, p, 0.98, 61.74, 9.68);
    for (const q of ngon(p, 0.95, 4)) finial(q, 58.75, 7.16, 0.22);
  }
  for (const f of sides(crown)) {
    const l = f.long / 2;
    k.wall(light, f, -l, l, 58.72, 74.55, 0, [lancet(f, 0, 3.12, 60.09, 71.43, 2)]);
    gable(f, 0, 3.92, 68.33, 5.8, 0.47);
    for (const u of [-0.88, 0.88]) arch(trim, f, u, 1.42, 74.54, 75.16, 1.25, 0.13, 0.2);
    railing(f, f.long, 76.66, 0.08, 4);
  }
  for (const p of crown) {
    k.lathe(trim, p, 4, [
      [0.34, 58.76],
      [0.34, 77.24],
    ]);
    finial(p, 76.04, 3.96, 0.29);
  }
  for (const y of [74.6, 76.63, 77.52]) band(trim, crown, y, 0.31);
  k.lid(lead, crown, 74.56);
}
function radial(x, n, r, foot, edge, peak, half) {
  const c = [x, n],
    plan = half ? times(6, (i) => [x + r * sin((i * PI) / 5), n - r * cos((i * PI) / 5)]) : ngon(c, r, 8);
  for (const f of sides(plan).slice(0, half ? 5 : 8)) {
    const l = f.long / 2;
    k.wall(wall, f, -l, l, foot, edge, 0, [lancet(f, 0, l * 1.52, foot + 2.44, edge - 0.84, l > 3 ? 4 : 2)]);
    k.mould(trim, f, -l, l, [
      [0, edge - 0.52],
      [0.29, edge - 0.32],
      [0.29, edge],
      [0, edge],
    ]);
    s.tri(slate, f.at(-l, edge), f.at(l, edge), xyz(c, peak));
    const p = spot(f, -l, 0);
    beam(lead, xyz(p, edge), xyz(c, peak), 0.13);
    k.lathe(trim, p, 4, [
      [0.48, foot],
      [0.37, edge],
    ]);
    finial(p, edge, foot ? 4.06 : 2.31, 0.31);
  }
}
function east() {
  radial(33, 0, 6.29, 18, 33.43, 43.04, true);
  radial(33, 0, 13.39, 0, 17.68, 26.48, true);
  for (const e of both) radial(42.46, 10.74 * e, 5.4, 0, 16.7, 23.49, false);
  const axial = box(42, 54.44, -5.27, 5.27);
  for (const i of [0, 2]) {
    const f = sides(axial)[i];
    k.wall(
      wall,
      f,
      -6.22,
      6.22,
      0,
      17.42,
      0,
      [-2.84, 2.84].map((u) => lancet(f, u, 4.38, 2.16, 16.51, 3)),
    );
  }
  ridge(42, 54.44, 0, 5.27, 17.42, 24.64, slate, lead);
  radial(54.44, 0, 5.27, 0, 17.42, 24.64, true);
  for (let i = 1; i <= 4; i++) {
    const p = (r) => [33 + r * sin((i * PI) / 5), -r * cos((i * PI) / 5)];
    k.lathe(
      wall,
      p(13.31),
      4,
      [
        [0.81, 15.1],
        [0.81, 27.32],
      ],
      36 * i,
    );
    k.pinnacle(trim, p(13.31), 0.74, 27, 8.61);
    for (const h of [25.9, 31.72]) flying(p(6.31), p(13.31), h, h - 7.58);
  }
}
const ash = "stone #ab9f8c";
range(-73, -6, 9, 13.16);
range(6, 33, 4, 13.29);
east();
wheelFront(sides(box(-80, -70, -7, 7))[3], true);
for (const e of both) westTower([-74.17, 12.28 * e]);
const transept = box(-6.19, 6.19, -21.5, 20.86);
s.skin(slate, [lift(transept, 33.47), lift(box(-0.09, 0.09, -21.5, 20.86), 43.11)]);
for (const i of [1, 3]) {
  const f = sides(transept)[i];
  for (const u of [-13.3, 13.3])
    k.wall(
      wall,
      f,
      u - 7.1,
      u + 7.1,
      17,
      33.46,
      0,
      [u - 3.1, u + 3.1].map((x) => lancet(f, x, 4.42, 19.3, 32.3, 3)),
    );
}
for (const i of [0, 2]) wheelFront(sides(transept)[i], false);
const porch = box(-5.11, 6.02, -27.91, -21.48);
for (const f of sides(porch)) {
  const l = f.long / 2;
  k.wall(wall, f, -l, l, 0, 16.46, 0, [k.hole(f, { u: 0, w: l * 1.64, y0: 0, y1: 15.49, rise: l * 1.28 }, 0.47, () => {})]);
}
band(trim, porch, 16.46);
k.lid(lead, porch, 16.44);
for (const p of porch) k.pinnacle(trim, p, 0.51, 15.91, 5.31);
s.box(wall, 14.65, 24.95, 16.8, 7.95, 0, 7.94);
s.box(slate, 14.65, 24.95, 17.18, 8.35, 7.94, 8.31);
const annex = sides(box(6.25, 23.05, -28.925, -20.975))[0];
for (const u of row(5, 3.11)) {
  niche(annex, u, 1.27, 2.36, 5.5, 0.04, glass);
  rod(trim, annex, u, 2.36, 4.75, 0.13, 0.105);
}
crossing();
k.turn(-9);
mkdirSync(".cache", { recursive: true });
const file = ".cache/saint-ouen.glb";
writeFileSync(file, portable(k.save(), "Abbatiale Saint-Ouen"));
await addLandmark(
  "places/fr/rouen",
  file,
  {
    name: "Abbatiale Saint-Ouen",
    id: "saint-ouen",
    building: "w64451463",
    by: "omartineau",
    at: [49.442526, 1.099918],
    source: "https://www.data.gouv.fr/datasets/mns-lidar-hd",
    license: "CC-BY-4.0",
    credit: "IGN, LiDAR HD",
    notes:
      "Drawn in site/scripts/art/saint-ouen.mjs. The city gives 80 m to the top of the crown. The plan follows OpenStreetMap. IGN LiDAR HD gives the roof profiles and the twin spires at about 75 m. Tracery, porches, flying buttresses, stonework and colours are estimated from photographs. See SOURCES.md.",
  },
  console.log,
);

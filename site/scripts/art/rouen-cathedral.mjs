// node site/scripts/art/rouen-cathedral.mjs
// Origin under the lantern. +x runs from the west front to the Lady Chapel,
// +n points to the north transept. See places/fr/rouen/SOURCES.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { ngon, sides, square } from "./gothic.mjs";
import { box, bow, lift } from "./masonry.mjs";
import { portable, spot, times } from "./rouen.mjs";
import { along } from "./tools.mjs";
import {
  church,
  wall,
  warm,
  pale,
  trim,
  shade,
  deep,
  light,
  slate,
  lead,
  copper,
  patina,
  iron,
  rib,
  gold,
  dark,
  glass,
} from "./rouen-gothic.mjs";

const { PI, sin, cos, abs, min, max } = Math,
  both = [-1, 1];
const {
  k,
  s,
  xyz,
  beam,
  row,
  rod,
  band,
  cone,
  finial,
  cross,
  arch,
  lancet,
  niche,
  figure,
  railing,
  gable,
  rose,
  ridge,
  flyer,
  portal,
  arcade,
} = church();
function nave(x0, x1, bays, choir) {
  const r = choir ? 7.46 : 6.92,
    edge = choir ? 15.6 : 16.55,
    pitch = (x1 - x0) / bays,
    roof = choir ? 38.5 : 36.35,
    base = choir ? 29.45 : 28.72,
    plan = box(x0, x1, -r, r);
  ridge(x0, x1, 0, r + 0.18, base, roof, patina, copper);
  band(trim, plan, base);
  for (const i of [0, 2]) {
    const f = sides(plan)[i],
      low = sides(box(x0, x1, -edge, edge))[i],
      l = f.long / 2;
    const upper = [],
      lower = [];
    for (const u of row(bays, pitch)) {
      upper.push(lancet(f, u, pitch * 0.68, 20.72, base - 0.81, 2));
      lower.push(lancet(low, u, pitch * 0.73, 3.55, 15.23, 3));
    }
    k.wall(wall, f, -l, l, 18, base, 0, upper);
    k.wall(wall, low, -l, l, 0, 16.9, 0, lower);
    k.mould(trim, low, -l, l, [
      [0, 15.95],
      [0.34, 16.36],
      [0.35, 16.84],
      [0, 16.89],
    ]);
    k.block(shade, low, -l, l, 0, 1.22, 0, 0.18);
    k.block(trim, low, -l, l, 3.08, 3.38, 0, 0.19);
    k.mould(slate, low, -l, l, [
      [0.15, 16.84],
      [0.15, 17.05],
      [-(edge - r), 20.31],
    ]);
    for (let u = -l + 0.76; u < l; u += 1.48) beam(lead, low.at(u, 17.06, 0.1), low.at(u, 20.33, r - edge), 0.078);
    for (const u of row(bays - 1, pitch)) {
      const x = low.at(u, 0)[0];
      if (abs(x) < 14) continue;
      k.buttress(wall, trim, low, u, 1.19, 0, [
        [4, 1.63],
        [12, 1.35],
        [17.46, 1.08],
      ]);
      k.block(wall, low, u - 0.65, u + 0.65, 16.8, 20.65, -2.36, 0.63);
      k.block(trim, low, u - 0.8, u + 0.8, 20.4, 20.81, -2.45, 0.76);
      k.block(wall, low, u - 0.54, u + 0.54, 20.8, 22.64, -1.64, 0.18);
      k.block(trim, low, u - 0.68, u + 0.68, 22.54, 22.91, -1.74, 0.23);
      finial(spot(low, u, -0.8), 22.9, 4.24, 0.57);
      rod(trim, f, u, 20, base, 0.46, 0.58);
      flyer(f, u, edge - r - 1.33, 26.6, 18.96);
      beam(shade, low.at(u, 20.58, 0.63), low.at(u, 20.88, 1.78), 0.24);
    }
  }
}
// A half polygon with five windows running around the east end.
function apse(x, n, r, y0, y1, top, m, bar, w = 0) {
  const plan = times(6, (i) => [x + r * sin((PI * i) / 5), n - r * cos((PI * i) / 5)]),
    c = [x, n];
  for (const f of sides(plan).slice(0, 5)) {
    const l = f.long / 2;
    k.wall(wall, f, -l, l, y0, y1, 0, [lancet(f, 0, l * 1.35, y0 + 2.25, y1 - 0.82, w || 2)]);
    k.mould(trim, f, -l, l, [
      [0, y1 - 0.6],
      [0.26, y1 - 0.26],
      [0.26, y1],
      [0, y1],
    ]);
  }
  for (let i = 0; i < 5; i++) {
    const a = plan[i],
      b = plan[i + 1];
    s.tri(m, xyz(a, y1), xyz(b, y1), xyz(c, top));
    beam(bar, xyz(a, y1), xyz(c, top), 0.14);
    if (i === 0) continue;
    const dir = (PI * i) / 5,
      pier = (dist) => [x + dist * sin(dir), n - dist * cos(dir)];
    k.lathe(
      trim,
      pier(r),
      4,
      [
        [0.45, y0],
        [0.45, y1],
      ],
      i * 36,
    );
    finial(pier(r), y1, 2.4, 0.33);
    if (y0 > 15) {
      const vec = pier(1),
        face = { at: (_, y, d) => [a[0] + (vec[0] - x) * d, y, -a[1] - (vec[1] - n) * d] };
      flyer(face, 0, 7.3, 27.7, 19.5);
      k.lathe(
        wall,
        pier(14.9),
        4,
        [
          [0.69, 16],
          [0.69, 22.78],
        ],
        i * 36,
      );
      finial(pier(14.9), 22.75, 4.37, 0.64);
    }
  }
}
function east() {
  apse(34, 0, 7.46, 18, 29.45, 38.5, patina, copper);
  apse(34, 0, 15.6, 0, 17.14, 24, slate, lead, 4);
  for (const e of both) {
    const c = [39, e * 14],
      plan = ngon(c, 5.46, 10);
    for (const f of sides(plan)) {
      const l = f.long / 2;
      if (f.out[1] * e < -0.35) k.pane(wall, f, -l, l, 0, 15.3, 0);
      else k.wall(wall, f, -l, l, 0, 15.3, 0, [lancet(f, 0, l * 1.34, 3, 14.55)]);
    }
    band(trim, plan, 15.3);
    k.lathe(slate, c, 10, [
      [5.65, 15.28],
      [0.1, 20.1],
    ]);
    for (const p of plan) {
      beam(lead, xyz(p, 15.43), xyz(c, 20.2), 0.12);
      k.lathe(trim, p, 4, [
        [0.43, 0],
        [0.4, 11],
        [0.31, 15.55],
      ]);
    }
  }
  const plan = box(46.3, 66.4, -5.22, 5.22);
  for (const i of [0, 2]) {
    const f = sides(plan)[i];
    k.wall(
      wall,
      f,
      -f.long / 2,
      f.long / 2,
      0,
      19.8,
      0,
      row(4, f.long / 4).map((u) => lancet(f, u, 3.45, 3.4, 18.97, 3)),
    );
    for (const u of row(5, f.long / 4)) {
      k.buttress(wall, trim, f, u, 1.03, 0, [
        [6, 1.54],
        [13, 1.16],
        [20, 0.73],
      ]);
      finial(spot(f, u, 0.4), 19.6, 3.56, 0.38);
    }
  }
  band(trim, plan, 19.84);
  ridge(46.3, 66.4, 0, 5.32, 19.8, 26.65, slate, lead);
  apse(66.4, 0, 5.22, 0, 19.8, 26.65, slate, lead);
  for (const [x, y, h] of [
    [66.4, 26.65, 32.7],
    [49.9, 26.65, 31],
    [34, 38.5, 42.4],
  ]) {
    finial([x, 0], y, h - y - 1, 0.37, lead);
    cross([x, 0], h - 1.3, 1.3, gold);
  }
}

function turret(c, y, tip, r) {
  // Lanterns at the top of the free-standing piers on the west screen.
  k.lathe(trim, c, 8, [
    [r * 1.1, y - 0.45],
    [r * 1.1, y + 0.14],
  ]);
  const plan = ngon(c, r * 0.79, 8);
  for (const p of plan) {
    k.lathe(pale, p, 4, [
      [r * 0.135, y],
      [r * 0.135, y + 4.22],
    ]);
    finial(p, y + 3.49, 3.54, r * 0.125);
  }
  for (const f of sides(plan)) arch(trim, f, 0, f.long * 0.79, y + 3, y + 3, f.long * 0.91, 0.06, 0.16, 6);
  k.lathe(trim, c, 8, [
    [r * 0.92, y + 4],
    [r * 0.84, y + 5.25],
    [0.06, tip - 0.86],
  ]);
  for (let j = 0; j < 5; j++) {
    const a = j / 5,
      b = r * 0.83 * (1 - a),
      z = y + 5.29 + (tip - y - 6.15) * a;
    k.lathe(pale, c, 8, [
      [b, z],
      [b + 0.12, z + 0.18],
      [b * 0.87, z + 0.35],
    ]);
  }
  finial(c, tip - 1.6, 1.6, 0.24);
}
function west() {
  const front = box(-67.2, -61.7, -17.5, 20.06),
    f = sides(front)[3];
  // Preserve the asymmetric strip abutting the north tower. Recenter
  // the doors on the nave axis instead of the centre of the wider screen.
  const face = { at: (u, y, d) => f.at(u + f.mid[1], y, d) };
  s.skin(wall, [lift(front, 0), lift(front, 16.9)]);
  k.block(wall, face, -6.43, 6.43, 16.9, 33.5, -5.5, 0);
  k.slab(
    wall,
    face,
    [
      [-6.43, 33.5],
      [6.43, 33.5],
      [0, 39.27],
    ],
    -4.1,
    0.03,
  );
  portal(face, 0);
  for (const e of both) {
    portal(face, e * 11, 0.745);
    k.block(wall, face, e < 0 ? -20.06 : 15.05, e < 0 ? -15.05 : 17.5, 0.1, 16.87, -0.08, 0.58);
    if (e < 0) {
      for (const y of [5.7, 10.6]) arcade(face, -18.04, 3.75, 3, y, 4.59, 0.61, true);
      railing({ at: (a, h, d) => face.at(a - 18.04, h, d) }, 3.8, 15.3, 0.91, 4);
    }
    const c = 11 * e;
    // Stone screens over the small doors, with open bays under pointed gables.
    for (const u of [c - 2.27, c + 2.27]) {
      for (const sign of both) {
        const v = u + sign * 2.18;
        rod(trim, face, v, 9.7, 26.06, 0.87, 0.29);
        finial(spot(face, v, 0.74), 25.98, 3.42, 0.19);
      }
      k.block(wall, face, u - 2.31, u + 2.31, 9.78, 26, -1.7, 0.34);
      for (const h of [10.26, 14.18, 18.1, 22.02]) arcade(face, u, 4.36, 3, h, 3.86, 0.42, true);
      arch(trim, face, u, 4.29, 25.9, 25.9, 3.18, 0.72, 0.26);
      for (const v of [u - 1.08, u + 1.08]) arch(pale, face, v, 1.98, 25.82, 25.83, 1.49, 0.72, 0.14, 6);
      k.hoop(
        trim,
        face,
        [u, 28.17],
        [
          [0.94, 0.77],
          [0.76, 0.77],
        ],
        12,
      );
      for (const sign of both) beam(trim, face.at(u, 28.97, 0.7), face.at(u + sign * 0.94, 29.62, 0.7), 0.136);
      gable(face, u, 4.65, 26, 6, 0.71);
    }
    for (const v of [6.45, 14.92]) {
      const u = e * v,
        y = v < 7 ? 34.9 : 34.45;
      k.block(light, face, u - 1.33, u + 1.33, 0, y, -3.3, 1.16);
      for (const a of [-1.22, 1.22]) {
        rod(trim, face, u + a, 0, y, 1.6, 0.49);
        for (const h of [11, 21, 30]) finial(spot(face, u + a, 1.72), h, 4.8, 0.29);
      }
      for (const z of [1.65, 9.6, 17.55, 25.5]) {
        niche(face, u, 1.84, z, z + 6.84, 1.19, shade);
        figure(face, u, z + 0.3, 1.54, 3.4);
        gable(face, u, 2.17, z + 5.09, 2.81, 1.57, 0.156);
      }
      k.block(trim, face, u - 1.68, u + 1.68, y - 0.71, y, -2.6, 1.83);
      railing({ at: (a, h, d) => face.at(u + a, h, d) }, 3.25, y, 1.64, 4);
      turret(spot(face, u, 0.14), y + 0.45, v < 7 ? 51.75 : 51.12, 1.62);
    }
  }
  arcade(face, 0, 10.53, 8, 12.1, 3.83, 0.13, false);
  rose(face, 0, 21.52, 5.11, 0.07, 20);
  // Canopy of the main porch and the high gallery above the rose.
  arch(light, face, 0, 10.23, 1, 6.08, 6.96, 2.3, 0.46, 20);
  gable(face, 0, 10.72, 7.94, 9.26, 2.38, 0.42);
  for (const u of row(5, 1.15)) {
    const h = 14.81 - abs(u) * 1.12;
    arch(trim, face, u, 0.94, 11.3, h, 0.86, 2.34, 0.14);
  }
  figure(face, 0, 12.28, 2.46, 2.6);
  // The rose sits well behind the sheltering arch. Close the soffit
  // back to the wall, then pick out the projecting strings and crockets.
  for (let i = 0; i < 24; i++) {
    const at = (j, d) => {
      const [x, y] = bow(5.27, 6.16, j / 24);
      return face.at(x, 22.14 + y, d);
    };
    s.quad(shade, at(i, 0), at(i + 1, 0), at(i + 1, 1.38), at(i, 1.38));
    const [x, y] = bow(5.46, 6.38, i / 24);
    cone(pale, spot(face, x, 1.56), 22.08 + y, 0.44, 0.17);
  }
  for (const sign of both) {
    const p = sign * 5.44;
    k.block(wall, face, p - 0.23, p + 0.23, 10, 22.16, 0, 1.41);
  }
  arch(trim, face, 0, 10.54, 10.3, 22.14, 6.16, 1.48, 0.46, 24);
  arch(pale, face, 0, 10.03, 16, 22.14, 5.84, 1.16, 0.27, 20);
  arcade(face, 0, 10.7, 9, 28.76, 4.5, 0.16, true);
  k.block(trim, face, -5.4, 5.4, 33.25, 33.68, 0, 0.78);
  for (const u of row(9, 1.17)) {
    const h = 3.12 + max(0, 4 - abs(u) * 1.32);
    finial(spot(face, u, 0.52), 33.49, h, 0.4);
  }
  gable(face, 0, 9.7, 33.69, 6.52, 0.83, 0.31);
  cross(spot(face, 0, 0.83), 40.94, 2.98, trim);
}

// The north tower has four paired openings under a tall slate cap.
// The lower blind arches become louvred belfry openings at the next stage.
function saintRomain() {
  const c = [-62.88, 25.9],
    plan = square(c, 5.91);
  s.skin(wall, [lift(plan, 0), lift(plan, 46.36)]);
  for (const y of [2.4, 11.8, 20.18, 28.6, 36.98, 46.36]) band(trim, plan, y);
  for (const f of sides(plan)) {
    for (const u of [-5.5, 0, 5.5])
      k.buttress(wall, trim, f, u, u === 0 ? 0.73 : 0.97, 0, [
        [12.42, 0.84],
        [28.8, 0.58],
        [46.37, 0.34],
      ]);
    for (const a of [-2.64, 2.64]) {
      for (const [low, high] of [
        [12.6, 19.6],
        [20.94, 28],
        [29.24, 36.52],
        [37.58, 44.76],
      ]) {
        const belfry = low > 29;
        if (low > 37) niche(f, a, 4.21, low, high + 0.48, 0.027, shade, 2.42);
        for (const u of [a - 1.024, a + 1.024]) {
          const top = high - (low > 37 ? 1.06 : 0);
          niche(f, u, 1.63, low, top, 0.09, belfry ? dark : "stone #b1a695", 0.94);
          if (belfry)
            for (let y = low + 0.27; y < top - 1.18; y += 0.81)
              k.mould(slate, f, u - 0.79, u + 0.79, [
                [0.114, y],
                [0.34, y + 0.09],
                [0.12, y + 0.48],
              ]);
        }
      }
    }
    for (const u of [-4.6, 4.6]) beam(shade, f.at(u, 45.98, 0.2), f.at(u, 46.14, 1.66), 0.29);
  }
  const top = square(c, 5.37);
  for (const f of sides(top)) {
    const holes = row(4, 2.37).map((u) => lancet(f, u, 2.04, 46.97, 57.94, 2, 1.91));
    k.wall(light, f, -5.37, 5.37, 46.32, 58.74, 0, holes);
    for (const u of row(5, 2.37)) {
      rod(trim, f, u, 46.46, 59, 0.65, 0.49);
      finial(spot(f, u, 0.47), 58.73, 2.85, 0.29);
    }
    k.block(trim, f, -5.35, 5.35, 51.58, 51.89, -0.21, 0.38);
    railing(f, 10.87, 58.79, 0.22, 10);
  }
  for (const p of top) k.pinnacle(trim, p, 0.66, 56.98, 7.44);
  band(trim, top, 58.76, 0.55);
  const roof = box(c[0] - 5.5, c[0] + 5.5, c[1] - 5.5, c[1] + 5.5);
  s.skin(slate, [lift(roof, 58.68), lift(box(c[0] - 0.29, c[0] + 0.29, c[1] - 1.28, c[1] + 1.28), 76.23)]);
  for (const [i, f] of sides(roof).entries()) {
    const d = (y) => (-(y - 58.68) * (i % 2 ? 5.21 : 4.22)) / 17.55;
    for (let j = 0; j < 4; j++)
      for (const u of row(4 - j, 1.99)) {
        const y = 62.44 + j * 3.47;
        k.block(lead, f, u - 0.18, u + 0.18, y, y + 0.53, d(y) - 0.24, d(y) + 0.18);
        k.pane(dark, f, u - 0.13, u + 0.13, y + 0.05, y + 0.48, d(y) + 0.19);
      }
    const y = 67.36,
      at = (a, r) => f.at(r * cos(a), y + r * sin(a), d(y + r * sin(a)) + 0.142);
    for (let j = 0; j < 16; j++) {
      const a = (j * PI) / 8;
      s.tri(gold, at(a - 0.22, 0.45), at(a, j % 2 ? 0.85 : 1.26), at(a + 0.22, 0.45));
      s.tri(gold, at(0, 0), at(a, 0.48), at(a + PI / 8, 0.48));
    }
  }
  for (const e of both) {
    const p = [c[0], c[1] + e * 1.14];
    finial(p, 75.61, 2.42, 0.32, iron);
    cross(p, 77.52, 4.48);
  }
  railing(sides(box(c[0] - 0.15, c[0] + 0.15, c[1] - 1.16, c[1] + 1.16))[3], 2.34, 76.22, 0, 3);
}

function beurre() {
  const c = [-60.81, -22.29],
    plan = square(c, 5.97);
  s.skin(warm, [lift(plan, 0), lift(plan, 46.18)]);
  for (const y of [1.78, 15.92, 29.88, 45.98]) band(trim, plan, y, 0.46);
  for (const f of sides(plan)) {
    for (const u of [-5.37, 0, 5.37]) {
      k.buttress(warm, trim, f, u, 1.36, 0, [
        [16, 1.11],
        [30, 0.88],
        [46.17, 0.73],
      ]);
      for (const h of [15.9, 29.96]) {
        rod(trim, f, u, h + 0.55, h + 12.8, 1.23, 0.56);
        finial(spot(f, u, 1.02), h + 9.91, 5.75, 0.52);
      }
    }
    for (const u of [-2.62, 2.62]) {
      niche(f, u, 3.52, 3.64, 14.2, 0.06, shade, 3);
      for (const [h, y] of [
        [4, 13.55],
        [17.31, 28.6],
        [31.35, 44.18],
      ]) {
        niche(f, u, 3.23, h, y, 0.16, h < 30 ? "stone #aa977b" : deep, 2.96, trim);
        for (const v of [u - 0.78, u + 0.78]) niche(f, v, 1.31, h + 0.27, y - 1.62, 0.21, h > 30 ? dark : shade, 1.35);
        k.hoop(
          trim,
          f,
          [u, y - 1.32],
          [
            [0.62, 0.39],
            [0.45, 0.39],
          ],
          14,
        );
        gable(f, u, 3.86, y - 2.37, 3.68, 0.37);
      }
    }
    railing(f, 11.8, 46.07, 0.23, 12);
  }
  const high = square(c, 5.12);
  for (const f of sides(high)) {
    k.wall(
      warm,
      f,
      -5.12,
      5.12,
      46,
      60.17,
      0,
      [-1.88, 1.88].map((u) => lancet(f, u, 3.15, 47, 59.15, 2)),
    );
    for (const u of [-3.75, 0, 3.75]) {
      rod(trim, f, u, 46.3, 60.13, 0.46, 0.54);
      finial(spot(f, u, 0.42), 56.6, 6, 0.37);
    }
  }
  band(trim, high, 60.17);
  k.lid(warm, high, 60.17);
  for (const p of high) {
    k.lathe(warm, p, 8, [
      [1.11, 45.7],
      [1.11, 60.6],
      [0.81, 61],
      [0.81, 66.84],
    ]);
    for (const q of ngon(p, 0.78, 4)) {
      k.lathe(trim, q, 4, [
        [0.24, 46.3],
        [0.24, 64.7],
      ]);
      finial(q, 64.5, 5.66, 0.25);
    }
    k.pinnacle(trim, p, 0.7, 64.58, 7.42);
  }
  // Octagonal crown and the small pinnacles on its open parapet.
  const crown = ngon(c, 3.97, 8, 22.5);
  for (const f of sides(crown)) {
    const l = f.long / 2;
    k.wall(warm, f, -l, l, 59.91, 70.8, 0, [lancet(f, 0, l * 1.39, 61.1, 70.07, 2)]);
    arch(trim, f, 0, 2.2, 70.9, 70.96, 2.1, 0.04, 0.28);
    for (const u of [-0.54, 0.54]) arch(trim, f, u, 0.89, 70.91, 70.97, 1.03, 0.04, 0.18, 6);
    k.hoop(
      trim,
      f,
      [0, 72.59],
      [
        [0.51, 0.067],
        [0.34, 0.067],
      ],
      12,
    );
  }
  k.lid(warm, crown, 70.75);
  for (const p of crown) {
    k.lathe(trim, p, 4, [
      [0.25, 60.12],
      [0.25, 73.31],
    ]);
    finial(p, 72.07, 2.93, 0.32);
  }
  for (const y of [70.94, 73.34]) band(trim, crown, y);
}

// Flanking the Calende and Libraires portals are four hollow square
// towers. The backs of their belfry walls can be seen through the arches.
function transept() {
  const plan = box(-6.96, 6.96, -29.46, 27.56);
  // Tuck each eave into the stone where it meets the hollow towers.
  for (const [a, b, r] of [
    [-29.38, -19.95, 5.51],
    [-19.95, 18.05, 6.96],
    [18.05, 27.48, 5.51],
  ])
    s.skin(patina, [lift(box(-r, r, a, b), 29.3), lift(box(-0.09, 0.09, a, b), 36.66)]);
  for (let n = -29; n <= 27; n += 1.3)
    for (const e of both) beam(copper, [0, 36.69, -n], [(n < -19.95 || n > 18.05 ? 5.51 : 6.96) * e, 29.35, -n], 0.07);
  for (const i of [1, 3]) {
    const f = sides(plan)[i];
    for (const e of both) {
      const u = e * 13.4;
      k.wall(
        wall,
        f,
        u - 6,
        u + 6,
        16.3,
        29.32,
        0,
        [u - 2.85, u + 2.85].map((v) => lancet(f, v, 3.8, 20.72, 28.5)),
      );
    }
  }
  for (const i of [0, 2]) {
    const f = sides(plan)[i],
      south = i === 0;
    k.block(wall, f, -5.51, 5.51, 0, 29.32, -11, 0);
    k.block(wall, f, -6.91, 6.91, 0, 19.1, -13.93, -1);
    k.slab(
      wall,
      f,
      [
        [-6.96, 29.28],
        [6.96, 29.28],
        [0, 38.18],
      ],
      -1.6,
      0.1,
    );
    portal(f, 0, 0.79);
    arcade(f, 0, 9.2, 6, 10.45, 4.76, 0.04, false);
    rose(f, 0, 20.6, 4.84, 0.045, south ? 16 : 12);
    arch(light, f, 0, 9.99, 13.63, 20.7, 6.34, 0.66, 0.41, 18);
    for (const h of [26.91, 31.43]) arcade(f, 0, h > 30 ? 5.4 : 10, h > 30 ? 4 : 7, h, 4.08, 0.14, true);
    gable(f, 0, 11, 26.24, 11.33, 0.84, 0.34);
    gable(f, 0, 8.35, 7.44, 10.66, 2.14, 0.36);
    for (const [a, y, r] of [
      [0, 14.57, 0.82],
      [-1.02, 12.57, 1.06],
      [1.02, 12.57, 1.06],
    ]) {
      k.hoop(
        trim,
        f,
        [a, y],
        [
          [r, 2.17],
          [r - 0.18, 2.17],
        ],
        16,
      );
    }
    for (const e of both) {
      const u = e * 5.45;
      k.block(light, f, u - 0.79, u + 0.79, 0, 34, -1.25, 1.82);
      for (const y of [2.4, 11.3, 20.2, 28.8]) {
        niche(f, u, 1.2, y, y + 4.49, 1.85, shade);
        figure(f, u, y + 0.21, 2.03, 2.54);
        gable(f, u, 1.57, y + 3.46, 2.39, 2.12, 0.17);
      }
      if (south) turret(spot(f, u, 0.84), 34, 51.25, 1.26);
      else k.pinnacle(trim, spot(f, u, 0.84), 0.96, 33.65, 10.21);
      const c = spot(f, e * 9.47, -4.75),
        base = square(c, 4.56);
      s.skin(wall, [lift(base, 0), lift(base, 19.29)]);
      band(trim, base, 19.29);
      const faces = sides(base),
        inner = sides(square(c, 3.46).reverse());
      for (const [j, g] of faces.entries()) {
        if (j === i || g.out[0] * c[0] > 0) {
          niche(g, 0, 4.26, 3.8, 15.95, 0.07, shade, 4.2);
          for (const v of [-1.03, 1.03]) niche(g, v, 1.85, 3.84, 14.03, 0.22, glass, 2.64);
          k.hoop(
            trim,
            g,
            [0, 14.18],
            [
              [0.71, 0.26],
              [0.55, 0.26],
            ],
            14,
          );
        }
        const opening = { u: 0, w: 4.88, y0: 20.33, y1: 36.64, rise: 4.22 };
        k.wall(wall, g, -4.56, 4.56, 19.28, 38.66, 0, [k.hole(g, opening, 1.1, () => {})]);
        const back = inner.find((h) => h.out[0] * g.out[0] + h.out[1] * g.out[1] < -0.99);
        k.wall(shade, back, -3.46, 3.46, 19.28, 38.64, 0, [{ ...k.hole(back, opening, 0, () => {}), side: shade }]);
        arch(trim, g, 0, 4.88, 20.33, 32.42, 4.22, 0.29, 0.31);
        for (const a of [-1.21, 1.21]) arch(trim, g, a, 2.25, 32.4, 32.42, 2.59, 0.05, 0.22);
        k.hoop(
          trim,
          g,
          [0, 35.04],
          [
            [0.83, 0.19],
            [0.62, 0.19],
          ],
          16,
        );
        rod(trim, g, 0, 20.12, 32.52, 0.04, 0.34);
        for (const a of [-3.88, 3.88])
          k.buttress(wall, trim, g, a, 0.95, 0, [
            [10, 1.01],
            [20, 0.76],
            [38.14, 0.48],
          ]);
        railing(g, 9.21, 38.83, 0.07, 8);
      }
      band(trim, base, 38.78);
      k.lid(lead, base, 38.79);
    }
  }
}

function lantern() {
  const c = [0, 0],
    low = square(c, 7.46),
    high = square(c, 6.81);
  for (const f of sides(low)) {
    const holes = [];
    for (const a of [-2.82, 2.82]) {
      holes.push(lancet(f, a, 4.56, 41.47, 52.79, 2, 4.21));
      arch(trim, f, a, 4.99, 41.4, 48.6, 4.58, 0.44, 0.28);
      gable(f, a, 5.25, 49.12, 5.07, 0.62);
    }
    k.wall(wall, f, -7.46, 7.46, 28.52, 54.44, 0, holes);
    arcade(f, 0, 11.87, 8, 36.63, 4.31, 0.06, false);
    rod(trim, f, 0, 41.33, 54.32, 0.56, 0.67);
  }
  for (const h of [40.98, 54.34]) band(trim, low, h, 0.48);
  for (const f of sides(high)) {
    k.wall(
      light,
      f,
      -6.81,
      6.81,
      54.16,
      67.63,
      0,
      row(4, 2.74).map((u) => lancet(f, u, 2.16, 55.55, 66.39, 2)),
    );
    for (const u of row(5, 2.74)) {
      rod(trim, f, u, 54.17, 67.5, 0.51, 0.5);
      finial(spot(f, u, 0.35), 61.19, 6.34, 0.45);
    }
    railing(f, 13.65, 67.71, 0.14, 13);
  }
  band(trim, high, 67.72, 0.47);
  k.lid(lead, high, 67.72);
  for (const p of low) {
    k.lathe(
      wall,
      p,
      4,
      [
        [1.49, 28],
        [1.49, 53.87],
        [1.69, 54.24],
        [1.06, 54.71],
        [0.96, 66.77],
      ],
      45,
    );
    for (const q of ngon(p, 0.91, 4, 45)) {
      k.lathe(trim, q, 4, [
        [0.29, 30],
        [0.29, 50],
      ]);
      finial(q, 48, 9, 0.29);
    }
    finial(p, 66.49, 4.62, 0.75);
  }
}
function copperSpire(c) {
  const plan = ngon(c, 1.11, 8);
  k.lathe(copper, c, 8, [
    [1.43, 67.48],
    [1.43, 68.62],
    [1.09, 68.93],
    [1.09, 76.26],
    [1.38, 76.4],
    [1.38, 76.72],
    [0.97, 77.13],
    [0.046, 92.63],
  ]);
  for (const f of sides(plan)) {
    niche(f, 0, 0.65, 69.17, 75.92, 0.025, dark, 1.61, patina);
    finial(spot(f, 0, 0), 75.77, 3.44, 0.15, copper);
  }
  for (const p of plan) beam(patina, xyz(p, 77), xyz(c, 92.59), 0.097);
  for (let y = 78; y < 92; y += 1.45) {
    const r = 1 - (y - 77) / 16;
    k.lathe(copper, c, 8, [
      [r, y],
      [r + 0.14, y + 0.12],
      [r, y + 0.25],
    ]);
  }
  finial(c, 91.95, 2.29, 0.135, copper);
}
function spire() {
  for (const p of square([0, 0], 5.54)) copperSpire(p);
  // Separate iron ribs, diagonal braces and bands leave the sky visible
  // between them. The little octagonal gallery interrupts the taper.
  const widths = [
    [67, 5.06],
    [78, 4.62],
    [99, 3.15],
    [113, 1.93],
    [128, 1.09],
    [137, 1.08],
    [146.82, 0.16],
  ];
  const at = (y) => ngon([0, 0], along(widths, y), 8, 22.5);
  const levels = [
    67.69, 71.5, 75.4, 79.3, 83.2, 87.1, 91, 94.9, 98.8, 102.7, 106.6, 110.5, 114.4, 118.3, 122.2, 125.45, 128.8, 132.13,
    136.8, 139.5, 142, 144.5, 146.83,
  ];
  for (let i = 1; i < levels.length; i++) {
    const y = levels[i - 1],
      z = levels[i],
      r = along(widths, y),
      lower = at(y),
      upper = at(z),
      w = min(0.4, r * 0.15);
    for (let j = 0; j < 8; j++) {
      const t = (j + 1) % 8,
        a = xyz(lower[j], y),
        b = xyz(lower[t], y),
        c = xyz(upper[t], z),
        d = xyz(upper[j], z);
      beam(iron, a, d, w * 1.14);
      beam(rib, a, b, w * 0.83);
      beam(iron, a, c, w * 0.54);
      beam(iron, b, d, w * 0.54);
      if (y < 122) {
        const p = lower[j],
          q = lower[t],
          m = upper[j],
          n = upper[t];
        beam(rib, xyz([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], y), xyz([(m[0] + n[0]) / 2, (m[1] + n[1]) / 2], z), 0.17);
      }
      if (y < 128)
        for (const u of [0, 0.5]) {
          const e = at(y + u * (z - y))[j],
            v = y + u * (z - y);
          beam(
            rib,
            xyz(e, v),
            xyz(
              e.map((x) => x * (1 + 0.52 / r)),
              v + 0.55,
            ),
            0.171,
          );
        }
    }
  }
  const c = [0, 0];
  k.lathe(
    iron,
    c,
    8,
    [
      [0.58, 67.61],
      [0.52, 103],
      [0.19, 128.8],
      [0.39, 136.8],
      [0.055, 151],
    ],
    22.5,
  );
  for (const y of [71.55, 78.93, 92.12, 107.06, 119.24]) {
    const r = along(widths, y);
    k.lathe(
      rib,
      c,
      8,
      [
        [r, y - 0.38],
        [r + 0.32, y - 0.16],
        [r + 0.32, y + 0.21],
        [r, y + 0.31],
      ],
      22.5,
      false,
    );
  }
  k.lathe(
    iron,
    c,
    8,
    [
      [1.09, 127.6],
      [2.25, 129.22],
      [2.25, 129.71],
      [1.12, 130.3],
    ],
    22.5,
  );
  for (const f of sides(ngon(c, 1.76, 8, 22.5))) {
    arch(rib, f, 0, 1.12, 129.54, 133.7, 1.97, 0.14, 0.18);
    finial(spot(f, 0, 0), 134.65, 3.54, 0.18, rib);
  }
  k.lathe(rib, c, 8, [
    [0.23, 146.51],
    [0.44, 147.14],
    [0.18, 147.69],
    [0.08, 150.61],
  ]);
  k.lathe(gold, c, 8, [
    [0.06, 150.49],
    [0.23, 150.71],
    [0.03, 151],
  ]);
  beam(gold, [-0.69, 149.83, 0], [0.69, 149.83, 0], 0.082);
}
nave(-66.38, -7, 11, false);
nave(7, 34, 5, true);
east();
saintRomain();
beurre();
west();
transept();
lantern();
spire();
k.place(0.78, -1.03, -25.65);
const file = ".cache/rouen-cathedral.glb";
mkdirSync(".cache", { recursive: true });
writeFileSync(file, portable(k.save(), "Notre-Dame de Rouen"));
await addLandmark(
  "places/fr/rouen",
  file,
  {
    name: "Cathédrale Notre-Dame de Rouen",
    building: "w63420359",
    id: "rouen-cathedral",
    at: [49.440186, 1.095101],
    by: "omartineau",
    source:
      "https://data.geopf.fr/telechargement/download/LiDARHD-NUALID/NUALHD_1-0__LAZ_LAMB93_ID_2024-12-20/LHD_FXX_0561_6929_PTS_LAMB93_IGN69.copc.laz",
    license: "CC-BY-4.0",
    credit: "IGN, LiDAR HD",
    notes:
      "Drawn in site/scripts/art/rouen-cathedral.mjs using the OpenStreetMap plan, IGN LiDAR HD and the dimensions published by the cathedral. The west towers reach 82 and 75 m. The 151 m spire is shown without scaffolding. Roofs, tracery, openings, ironwork, colours and sculptural details are estimated from photographs. See SOURCES.md.",
  },
  console.log,
);

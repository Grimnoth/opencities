// node site/scripts/art/angers-cathedrale.mjs places/fr/angers
// Omit the folder to write just the .glb for inspection.
// Origin at the west front (47.470857, -0.555349), x along the nave, n to the
// north transept. Measured on OSM and IGN's 50 cm grids. See places/fr/angers/SOURCES.md.
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { ngon, sides, square } from "./gothic.mjs";
import { box, lift } from "./masonry.mjs";
import { spot, times } from "./rouen.mjs";
import { church, pale, trim, shade, deep, iron, gold, dark, glass, door } from "./rouen-gothic.mjs";

const { k, s, xyz, beam, band, arch, niche, rose, ridge, arcade, row, rod, finial } = church();
const { PI, sin, cos } = Math;
const stone = "ashlar #d6c9ac", limestone = "stone #daceb5", slate = "slate #495366";
const lead = "lead #606979", light = "lamp #504840", warm = "lamp #ddd0b6";
const both = [-1, 1], floor = -6;

// Perimeter walls with reveals, on a foundation deep enough for the falling
// ground to the north. Faces with no openings need a single pair of triangles.
function shell(plan, low, high, openings, material = stone) {
  const fronts = sides(plan);
  fronts.forEach((f, i) =>
    k.wall(material, f, -f.long / 2, f.long / 2, low, high, 0, openings?.(f, i)),
  );
  k.lid(material, plan, high);
  return fronts;
}

function windowIn(f, u, width, lo, hi, rise, panes = 1, fill = glass) {
  arch(pale, f, u, width, lo, hi - rise, rise, 0.21, 0.22);
  k.block(trim, f, u - width / 2 - 0.3, u + width / 2 + 0.3, lo - 0.24, lo, -0.02, 0.36);
  return k.hole(f, { u, w: width, y0: lo, y1: hi, rise }, 0.37, (win, d) =>
    k.glazing(f, win, d, { glass: fill, lights: panes, bar: trim, ring: panes > 1, cross: 1.65 }),
  );
}

// The dark horizontal louvres are recessed into each belfry opening.
function bell(f, u, width, lo, hi) {
  const r = width / 2;
  arch(pale, f, u, width, lo, hi - r, r, 0.18, 0.19);
  arch(trim, f, u, width + 0.46, lo, hi - r, r + 0.23, 0.31, 0.14);
  return k.hole(f, { u, w: width, y0: lo, y1: hi, rise: r }, 0.43, (win, d) => {
    k.face(dark, f, k.arched(u, width, lo, hi, r), d);
    for (let h = lo + 0.3; h < hi - r; h += 0.36)
      k.mould(deep, f, u - r, u + r, [[-0.1, h], [-0.38, h + 0.15]]);
  });
}

function railing(f, bottom, count) {
  const pitch = f.long / count;
  for (const h of [bottom, bottom + 0.94])
    k.block(trim, f, -f.long / 2 - 0.12, f.long / 2 + 0.12, h, h + 0.15, -0.2, 0.16);
  for (const u of row(count, pitch)) {
    rod(trim, f, u - pitch / 2, bottom, bottom + 1, 0.1, 0.15);
    k.hoop(pale, f, [u, bottom + 0.55], [[0.43, 0.04], [0.33, 0.04]], 12);
    for (const e of both)
      beam(trim, f.at(u + e * 0.26, bottom + 0.29), f.at(u - e * 0.26, bottom + 0.81), 0.085);
  }
}

// The north spire has crockets up its ribs. The south spire is smooth.
// The scan resolves both summits at different heights and the four turrets
// around each base. No temporary scaffolding or protective coverings.
function spire(c, north) {
  const start = 46.7, top = north ? 76.4 : 75.4;
  const foot = ngon(c, 3.48, 8), waist = ngon(c, 2.48, 8), tip = ngon(c, 0.11, 8);
  s.skin(limestone, [lift(foot, start - 0.1), lift(waist, 57.3), lift(tip, top - 2.55)]);
  for (const [i, p] of foot.entries()) {
    beam(trim, xyz(p, start), xyz(waist[i], 57.3), 0.2);
    beam(trim, xyz(waist[i], 57.28), xyz(tip[i], top - 2.52), north ? 0.21 : 0.14);
    if (north) {
      for (let j = 1; j < 31; j++) {
        const t = j / 31, h = 57.3 + (top - 59.85) * t;
        const center = waist[i].map((v, a) => v * (1 - t) + tip[i][a] * t);
        k.lathe(trim, center, 4, [[0.075, h - 0.19], [0.21 - t * 0.09, h], [0.055, h + 0.11]]);
      }
    }
  }
  for (const f of sides(foot)) {
    // Tall gabled louvres at the bottom of the stone pyramid.
    k.block(stone, f, -1.08, 1.08, start, 51.95, -0.95, 0.27);
    k.slab(limestone, f, [[-1.11, 51.9], [1.11, 51.9], [0, 54.3]], -1, 0.26);
    niche(f, 0, 1.08, start + 0.72, 52.13, 0.29, dark, 0.91);
    for (const e of both) beam(pale, f.at(e * 1.2, 51.95, 0.27), f.at(0, 54.3, 0.27), 0.17);
    for (let h = start + 1; h < 51.2; h += 0.38)
      k.mould(shade, f, -0.54, 0.54, [[0.47, h], [0.3, h + 0.14]]);
  }
  for (const e of both) for (const v of both) {
    const p = [c[0] + e * 3.08, c[1] + v * 3.08];
    k.lathe(stone, p, 4, [[0.87, start], [0.87, 50.1], [0.61, 50.9], [0.61, 53.1]]);
    for (const f of sides(square(p, 0.61))) niche(f, 0, 0.51, 51.1, 52.86, 0.03, deep);
    k.pinnacle(trim, p, 0.52, 52.91, 4.65);
  }
  if (north)
    for (const f of sides(waist))
      for (let j = 0; j < 3; j++) {
        const w = 1.25 - j * 0.23, y = 57.8 + j * 2.45;
        // Narrow tracery follows the taper of the spire.
        const panel = { at: (u, h, d = 0) => f.at(u, h, d - (h - 57.3) * 2.37 / (top - 59.85)) };
        niche(panel, 0, w, y, y + 2.17, 0.065, j ? shade : deep, 0.84);
      }
  k.lathe(iron, c, 6, [[0.61, top - 9], [0.11, top - 2.5], [0.09, top]]);
  k.turned(gold, ...c, [[0.01, top - 2.88], [0.3, top - 2.61], [0.01, top - 2.31]], 8);
  s.box(iron, c[0], -c[1], 0.085, 1.05, top - 0.85, top - 0.74);
}

function tower(north) {
  const c = [3.42, north ? 9.18 : -9.18], plan = square(c, 3.97);
  const fronts = shell(plan, floor, 46.7, (f, i) => {
    const inside = north ? i === 0 : i === 2;
    if (inside) return [];
    const holes = [];
    if (i !== 1) {
      for (const u of row(3, 2.54)) {
        arch(trim, f, u, 2.01, 11.83, 21.25, 1.67, 0.29, 0.23);
        for (const e of both)
          k.block(pale, f, u + e * 1.12 - 0.18, u + e * 1.12 + 0.18, 20.95, 21.28, 0, 0.38);
      }
      for (const u of row(5, 1.52))
        arch(trim, f, u, 1.3, 26.55, 33.26, 0.68, 0.22, 0.14);
      niche(f, 0, 0.89, 26.6, 31.65, 0.05, shade, 0.55);
      k.pane(dark, f, -0.09, 0.09, 26.62, 28.5, 0.09);
    }
    for (const u of [-1.03, 1.03]) {
      if (north) {
        for (const h of [36.9, 40.2]) holes.push(windowIn(f, u, 0.45, h, h + 2.27, 0.26, 1, dark));
      } else holes.push(bell(f, u, 1.18, 35.05, 43.46));
    }
    for (const u of [-3.34, -1.04, 1.04, 3.34]) {
      const w = Math.abs(u) > 2 ? 1.03 : 1.91;
      arch(trim, f, u, w, 34.72, 42.88, 0.99, 0.33, 0.19);
    }
    for (const u of [-2.13, 0, 2.13]) {
      k.hoop(shade, f, [u, 44.65], [[0.48, 0.04], [0.02, 0.04]], 16);
      k.hoop(pale, f, [u, 44.65], [[0.52, 0.19], [0.33, 0.19]], 16);
    }
    return holes;
  });
  for (const h of [12, 26.4, 34.36, 45.64, 46.65]) band(trim, plan, h, h > 45 ? 0.36 : 0.21);
  fronts.forEach((f) => railing(f, 46.6, 8));
  spire(c, north);
}

// Between the spires, the gallery of eight niches, clock, dome and lantern.
function west() {
  const block = box(-0.75, 8.19, -5.3, 5.3);
  const fronts = shell(block, floor, 46.66, (f, i) => {
    if (i !== 3 && i !== 1) return [];
    const holes = both.map((e) => bell(f, e * 1.53, 1.79, 37.03, 43.09));
    if (i === 3) holes.push(windowIn(f, 0, 4.65, 12.35, 23.73, 2.71, 1, light));
    return holes;
  });
  const f = fronts[3];
  for (const h of [13, 14.5, 16, 17.5, 19, 20.5, 22])
    k.block(iron, f, -2.35, 2.35, h, h + 0.06, -0.37, -0.21);
  for (const w of [5.26, 5.96, 6.63])
    arch(pale, f, 0, w, 12.15, 21.02, w * 0.56, 0.25 + 0.31 * (w - 5), 0.26);
  for (const e of both) {
    arch(trim, f, 4.34 * e, 1.39, 12.26, 21, 1.1, 0.31, 0.19);
    for (const u of [0.65, 1.4, 2.02]) rod(iron, f, u * e, 12.36, 22.05, -0.24, 0.061);
    for (const u of [3.38, 4.57]) rod(pale, f, e * u, 36.88, 44.78, 0.35, 0.41);
  }
  for (const h of [11.84, 26.1, 34.58, 35.19, 36.57, 44.9, 45.4, 46.55])
    band(trim, block, h, 0.42);
  arcade(f, 0, 10.36, 8, 26.79, 7.07, 0.08, true);
  for (const u of row(8, 1.295)) {
    niche(f, u, 0.68, 26.67, 27.47, 0.11, shade);
    rod(trim, f, u - 0.61, 26.76, 33.25, 0.33, 0.16);
  }
  // The eight figures already occupy the arcade. Add the vertical
  // lancets and pinnacles above their canopies.
  for (const u of row(8, 1.295)) {
    for (const sign of both) {
      const x = u + sign * 0.19;
      niche(f, x, 0.21, 30.26, 32.29, 0.11, deep, 0.34, pale);
    }
    finial(spot(f, u, 0.28), 32.38, 1.37, 0.125);
  }
  railing(f, 35.43, 13);
  railing(f, 46.64, 12);
  k.block(trim, f, -1.11, 1.11, 46.53, 48.48, 0, 0.42);
  k.hoop(iron, f, [0, 47.52], [[0.91, 0.47], [0.82, 0.49]], 32);
  k.hoop(warm, f, [0, 47.52], [[0.82, 0.49], [0.01, 0.49]], 32);
  for (let j = 0; j < 12; j++) {
    const a = j * PI / 6;
    beam(iron, f.at(0.61 * sin(a), 47.52 + 0.61 * cos(a), 0.54), f.at(0.77 * sin(a), 47.52 + 0.77 * cos(a), 0.54), 0.067);
  }
  for (const [u, h] of [[-0.47, 47.26], [0.41, 47.96]])
    beam(iron, f.at(0, 47.52, 0.57), f.at(u, h, 0.57), 0.091);
  const c = [3.72, 0];
  const drum = ngon(c, 3.19, 8);
  shell(drum, 46.52, 51.74, (side, i) =>
    i % 2 ? [] : [bell(side, 0, 1.16, 47.53, 50.84)]);
  band(trim, drum, 51.64);
  k.lathe(slate, c, 8, [[3.52, 51.62], [3.04, 52.51], [2.26, 53.23], [1.32, 53.69]]);
  const lantern = ngon(c, 1.37, 8);
  shell(lantern, 53.64, 56.53, (side, i) =>
    i % 2 ? [] : [windowIn(side, 0, 0.54, 53.84, 55.91, 0.31, 1, dark)]);
  band(trim, lantern, 56.32, 0.15);
  k.lathe(lead, c, 8, [[1.48, 56.56], [1, 57.08], [0.25, 57.4], [0.1, 57.55]]);
  k.lathe(iron, c, 6, [[0.74, 56.6], [0.09, 57.49], [0.052, 59.4]]);
  for (const h of [58.56, 58.95]) s.box(iron, c[0], 0, 0.08, h < 58.8 ? 1.41 : 0.99, h, h + 0.08);

  niche(f, 0, 5.2, -0.55, 9.91, 0.11, deep, 3.4);
  for (const e of both) k.pane(door, f, 1.13 * e - 1.02, 1.13 * e + 1.02, -0.55, 5.16, 0.13);
  for (let i = 0; i < 5; i++)
    arch(trim, f, 0, 5.21 + 0.6 * i, -0.55, 6.28, 3.69 + 0.23 * i, 0.22 + 0.18 * i, 0.26, 16);

  // The recent shelter is only its outer volume and five plain openings.
  const porch = box(-8, -0.75, -10.5, 10.5);
  for (const [i, side] of sides(porch).entries()) {
    if (i === 1) continue;
    const holes = (i === 3 ? [-6.6, 0, 6.6] : [0]).map((u) =>
      ({ u0: u - 2.72, u1: u + 2.72, y0: floor, y1: 9.97, deep: 0.68, rise: 3.55, arch: true, open: true }));
    k.wall(pale, side, -side.long / 2, side.long / 2, floor, 11.4, 0, holes);
    const reverse = { at: (u, h, d = 0) => side.at(-u, h, -0.68 - d) };
    k.wall(limestone, reverse, -side.long / 2, side.long / 2, floor, 11.4, 0,
      holes.map((hole) => ({ ...hole, deep: 0 })));
  }
  s.box(pale, -4.37, 0, 7.24, 20.97, 10.45, 11.38);
}

function nave() {
  const plan = box(6.6, 48.51, -9.05, 9.05);
  const fronts = shell(plan, floor, 25.37, (f, i) => {
    if (i % 2) return [];
    return row(3, 13.79).flatMap((mid) => both.map((e) =>
      windowIn(f, mid + e * 2.26, 3.06, 11.63, 22.58, 2.18, 2, light)));
  });
  for (const i of [0, 2]) {
    const f = fronts[i];
    for (const u of row(2, 13.79))
      k.buttress(stone, trim, f, u, 3.35, floor, [[12.2, 2.92], [19, 2.3], [25.16, 1.64]]);
    for (const u of row(3, 13.79)) {
      arch(trim, f, u, 8.74, 11.55, 18.8, 5.13, 0.17, 0.17);
      k.row(trim, f, u - 6, u + 6, 0.96, 0.29, 24.03, 24.6, 0, 0.38);
    }
  }
  for (const h of [11.45, 24.7, 25.32]) band(pale, plan, h);
  ridge(6.76, 58, 0, 9.28, 25.22, 34.12, slate, lead);
}

// Main crossing and the two roses on the short ends of the transept.
function transept() {
  const plan = box(48.29, 67.71, -25.07, 22.54);
  const fronts = shell(plan, floor, 25.14, (f, i) => {
    if (i % 2) return [-17.32, 17.32].map((u) => windowIn(f, u, 4.01, 11.85, 22.84, 3.4, 2));
    return row(4, 2.55).map((u) => windowIn(f, u, 1.92, 9.02, 14.28, 1.32));
  });
  for (const i of [0, 2]) {
    const f = fronts[i];
    const gable = [[-9.71, 24.99], [9.71, 24.99], [0, 34.63]];
    k.slab(stone, f, gable, -0.5, 0.02);
    for (const e of both) {
      beam(trim, f.at(e * 9.9, 25.04, 0.04), f.at(0, 34.78, 0.04), 0.43);
      k.buttress(stone, trim, f, e * 8.54, 2.1, floor, [[10.32, 2.72], [18.8, 2.04], [25.28, 1.12]]);
      k.pinnacle(trim, spot(f, 8.54 * e, 0.59), 0.48, 25.05, 2.47);
      niche(f, e * 0.69, 0.82, 27.1, 29.81, 0.07, dark);
      arch(pale, f, e * 6.35, 1.12, 9.24, 21.62, 0.86, 0.19, 0.18);
    }
    rose(f, 0, 19.48, 4.07, 0.05, 12);
    // Stained medallions behind the existing stone tracery. Keep these
    // inside the circular lights and in front of the backing glass.
    const jewels = ["neon #4b5e78", "neon #773d3f", "neon #41536e", "neon #a68652"];
    for (let j = 0; j < 12; j++) {
      const a = j * PI / 6, x = 3.13 * cos(a), y = 19.48 + 3.13 * sin(a);
      k.hoop(jewels[(i + j) % 4], f, [x, y], [[0.51, 0.141], [0.015, 0.141]], 16);
      k.hoop(iron, f, [x, y], [[0.52, 0.15], [0.45, 0.15]], 16);
      for (let q = 0; q < 4; q++) {
        const d = a + q * PI / 2;
        k.hoop(jewels[(i + j + 1) % 4], f, [x + 0.24 * cos(d), y + 0.24 * sin(d)],
          [[0.14, 0.161], [0.02, 0.161]], 8);
        beam(iron, f.at(x, y, 0.17), f.at(x + 0.47 * cos(d + PI / 4), y + 0.47 * sin(d + PI / 4), 0.17), 0.028);
      }
    }
    finial(spot(f, 0, 0), 34.56, 1.57, 0.21, pale);
    k.block(trim, f, -9.73, 9.73, 8.45, 8.78, -0.1, 0.39);
  }
  band(trim, plan, 25.1);
  s.skin(slate, [lift(plan, 25.1), lift(box(57.95, 58.05, -25.07, 22.54), 34.12)]);
  s.box(lead, 58, 1.26, 0.26, 47.6, 34.05, 34.27);
  for (const e of both) for (let n = -24.21; n < 22.11; n += 1.21)
    beam(lead, [58 + 9.71 * e, 25.14, -n], [58, 34.22, -n], 0.07);
}

// A faceted half-round chevet with pairs of lancets and small quatrefoils.
function choir() {
  const arc = times(6, (i) => {
    const a = i * PI / 5;
    return [85.3 + 10.1 * sin(a), -10.1 * cos(a)];
  });
  const plan = [[67.36, -10.1], ...arc, [67.36, 10.1]];
  const fronts = shell(plan, floor, 25.43, (f, i) => {
    if (i === 7) return [];
    const bays = i > 0 && i < 6 ? [0] : row(2, 8.86);
    return bays.flatMap((u) => {
      arch(pale, f, u, 4.62, 11.85, 20.25, 2.62, 0.33, 0.2);
      arch(trim, f, u, 5.09, 11.85, 20.25, 2.96, 0.17, 0.14);
      k.hoop(shade, f, [u, 21.03], [[0.92, 0.12], [0.07, 0.12]], 20);
      for (const a of [0, PI / 2, PI, 3 * PI / 2])
        k.hoop(light, f, [u + 0.45 * sin(a), 21.03 + 0.45 * cos(a)], [[0.36, 0.16], [0.01, 0.16]], 14);
      for (const e of both) k.hoop(deep, f, [u + 1.51 * e, 20.03], [[0.29, 0.09], [0.02, 0.09]], 14);
      return both.map((e) => windowIn(f, u + 0.99 * e, 1.74, 11.71, 19.95, 1.13, 1, light));
    });
  });
  for (const f of fronts.slice(0, -1)) {
    k.row(trim, f, -f.long / 2, f.long / 2, 0.8, 0.22, 24.28, 24.73, 0.01, 0.29);
    for (const u of row(Math.round(f.long), 0.96))
      niche(f, u, 0.59, 25, 25.69, 0.03, shade, 0.3);
  }
  for (const i of [0, 6])
    k.buttress(stone, trim, fronts[i], 0, 2.18, floor, [[12.25, 1.28], [25.75, 0.91]]);
  for (const h of [11.53, 24.97, 25.81]) band(trim, plan, h);
  ridge(58, 85.32, 0, 10.12, 25.34, 34.12, slate, lead);
  for (const [i, p] of arc.entries()) {
    const v = [p[0] - 85.3, p[1]], pt = p.map((a, j) => a + v[j] * 0.019);
    k.lathe(trim, pt, 4, [[0.64, floor], [0.64, 11.55], [0.51, 11.92], [0.51, 24.91], [0.67, 25.31], [0.67, 26.53]], i * 36);
    finial(pt, 26.52, 0.91, 0.31);
    if (i) s.tri(slate, xyz(arc[i - 1], 25.34), xyz(p, 25.34), [85.3, 34.12, 0]);
    beam(lead, xyz(p, 25.39), [85.3, 34.19, 0], 0.12);
  }
  finial([85.3, 0], 34.07, 1.09, 0.19, lead);
}

// Small chapels along the nave and low roofs either side of the south arm.
function chapels() {
  for (const [x0, x1, n0, n1, low, high, count] of [
    [3.83, 18.61, 8.72, 16.65, 9.17, 13.11, 3],
    [6.8, 24.61, -12.64, -8.97, 10.25, 13.44, 3],
    [24.58, 44.36, -15.87, -8.99, 6.47, 9.53, 4],
    [44.25, 48.55, -27.54, -8.95, 10.24, 14.17, 1],
    [67.42, 76.8, -27.58, -9.82, 8.2, 12.06, 2],
  ]) {
    const plan = box(x0, x1, n0, n1);
    const fronts = shell(plan, floor, low, (f, i) => {
      if (i !== (n0 > 0 ? 2 : 0)) return [];
      return row(count, f.long / count).map((u) => windowIn(f, u, 1.64, low - 4.5, low - 0.77, 1.08));
    });
    band(trim, plan, low);
    const lip = n0 > 0 ? n0 : n1;
    s.skin(slate, [lift(plan, low), lift(box(x0, x1, lip - 0.07, lip + 0.07), high)]);
    for (const f of [fronts[1], fronts[3]]) {
      const end = f.out[0] * (lip - (n1 + n0) / 2);
      k.slab(stone, f, [[-f.long / 2, low], [f.long / 2, low], [end, high]], -0.1, 0.02);
    }
  }
}

nave();
transept();
choir();
chapels();
west();
tower(true);
tower(false);
k.place(0, 0, -43.52);
mkdirSync(".cache", { recursive: true });
const file = ".cache/angers-cathedrale.glb";
writeFileSync(file, k.save());
if (process.argv[2]) await addLandmark(process.argv[2], file, {
  name: "Cathédrale Saint-Maurice", building: "w126915366", by: "Alexandrevbr", at: [47.470857, -0.555349],
  source: "https://www.data.gouv.fr/datasets/mns-lidar-hd", license: "CC-BY-4.0", credit: "Alexandrevbr, using IGN LiDAR HD",
  notes: "Original model in site/scripts/art/angers-cathedrale.mjs. OSM outline and IGN LiDAR HD, with the west front as reference. North and south spires 76.4 m and 75.4 m, lantern 59.4 m. The nave was under a protective cover in the scan, so its pitch follows the transept. Windows, stonework, colours and small roofs are estimates from open photos. The modern porch is a simple envelope. See SOURCES.md.",
}, console.log);

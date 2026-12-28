// Kerala Government Secretariat main block. Plan from OpenStreetMap way 120291651.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cross, glb, mix, rect, round, sub } from "./tools.mjs";
import { bow, masonry, sides } from "./masonry.mjs";

const [out] = process.argv.slice(2);
if (!out) {
  console.error("Usage: node site/scripts/art/trivandrum-secretariat.mjs OUT_FOLDER");
  process.exit(1);
}

const origin = [8.497237694230773, 76.94956359615387];
const angle = 8.70052;
const plan = [
  [-41.16, -62.8], [19.92, -62.8], [19.92, -68.13], [26.08, -68.13], [26.08, -74.8],
  [43.16, -74.8], [43.16, -70.2], [49.01, -70.2], [49.01, -20.54], [42.28, -20.54],
  [42.28, -16.34], [22.88, -16.34], [22.88, -20.45], [18.77, -20.45], [18.77, -39.39],
  [4.27, -39.39], [4.27, -9.48], [9.4, -9.48], [9.4, 20.44], [4.2, 20.44], [4.2, 52.77],
  [18.69, 52.77], [18.69, 33.1], [24.86, 33.1], [24.86, 30.32], [40.12, 30.32], [40.12, 34.72],
  [45.27, 34.72], [45.27, 79.92], [19.19, 79.92], [19.19, 74.41], [-42.22, 74.41],
  [-42.22, 70.3], [-47.14, 70.3], [-47.14, 56.27], [-42.22, 56.27], [-42.22, 51.94],
  [-21.06, 51.94], [-21.06, 19.4], [-27.05, 19.4], [-27.05, 15.54], [-32.27, 15.54],
  [-32.27, -3.69], [-26.51, -3.69], [-26.51, -7.02], [-20, -7.02], [-20, -41.22],
  [-41.62, -41.22], [-41.62, -45.42], [-46.85, -45.42], [-46.85, -59.67], [-41.16, -59.67],
];

const WALL = "paint #e8e6df", TRIM = "paint #f6f3ed", INSET = "paint #d4d1c7";
const STONE = "stone #c4bfb2", GREEN = "paint #20483f", GREEN_EDGE = "paint #426458";
const TILE = "tile #aa5a42", TILE_RIDGE = "tile #99513a", REAR_ROOF = "tile #935544";
const PANE = "glass #37443e", DARK = "metal #26292a", WOOD = "paint #81522d";
const LOUVER = "paint #2f5248", TILE_JOINT = "tile #9f543e";
const CLOCK = "lamp #f2eee1", GOLD = "gold #bc963f";
const { PI, cos, sin, hypot, min, max } = Math;
const k = masonry(), { s } = k;
const toNorth = ([x, z]) => [x, -z];
const face = (a, b) => sides([toNorth(b), toNorth(a)])[0];
const outline = [...plan].reverse().map(toNorth);
const edges = plan.map((a, i) => face(a, plan[(i + 1) % plan.length]));

const EAVE = 11.25, FLOOR = 5.23;
const cornice = [[0, 10.28], [0.16, 10.28], [0.16, 10.45], [0.32, 10.57], [0.32, 10.72],
  [0.42, 10.72], [0.42, 10.91], [0.29, 10.98], [0.29, 11.13], [0, 11.25]];
const wingBays = new Map([[36, 5], [37, 8], [45, 8], [46, 5]]);
const openEdges = new Set([32, 33, 34, 38, 39, 40, 41, 42, 43, 44, 48, 49, 50]);

function wallBlock(m, f, u, y0, y1, width, depth, outside = 0) {
  k.block(m, f, u - width / 2, u + width / 2, y0, y1, outside - depth, outside);
}

function plinth(f, top = 0.64) {
  const h = f.long / 2;
  k.pane(STONE, f, -h, h, -7, top - 0.13, 0);
  k.mould(TRIM, f, -h, h, [[0, top - 0.13], [0.11, top - 0.09], [0.11, top], [0, top]]);
}

function archFill(m, f, u, y, spring, r, rise, d) {
  k.pane(m, f, u - r, u + r, y, spring, d);
  for (let i = 0; i < 10; i++) {
    const [a, b] = bow(r, rise, i / 10), [c, e] = bow(r, rise, (i + 1) / 10);
    s.tri(m, f.at(u, spring, d), f.at(u + c, spring + e, d), f.at(u + a, spring + b, d));
  }
}

function arch(m, f, u, y, spring, r, rise, deep) {
  return {
    u0: u - r, u1: u + r, y0: y, y1: spring + rise, arch: true, rise, deep,
    fill: (_, d) => archFill(m, f, u, y, spring, r, rise, d),
  };
}

function surround(f, u, y, spring, r, rise) {
  for (const sign of [-1, 1]) {
    const jamb = u + sign * (r + 0.08);
    wallBlock(TRIM, f, jamb, y, spring, 0.16, 0.14, 0.08);
    wallBlock(TRIM, f, jamb, spring - 0.11, spring + 0.04, 0.3, 0.21, 0.14);
  }
  const at = (i, e, d) => {
    const [x, h] = bow(r + e, rise + e, i / 12);
    return f.at(u + x, spring + h, d);
  };
  for (let i = 0; i < 12; i++) {
    s.quad(TRIM, at(i + 1, 0, 0.07), at(i, 0, 0.07), at(i, 0.19, 0.07), at(i + 1, 0.19, 0.07));
    s.quad(TRIM, at(i, 0.19, 0.07), at(i, 0.19, 0), at(i + 1, 0.19, 0), at(i + 1, 0.19, 0.07));
  }
  wallBlock(TRIM, f, u, spring + rise - 0.04, spring + rise + 0.24, 0.24, 0.1, 0.13);
}

function balustrade(f, u, r) {
  const y = 5.56;
  k.block(TRIM, f, u - r, u + r, y - 0.12, y, -0.04, 0.21);
  k.block(TRIM, f, u - r, u + r, y + 0.65, y + 0.79, -0.04, 0.21);
  const count = Math.round(r * 2 / 0.235);
  for (let i = 0; i < count; i++) {
    const [x, , z] = f.at(u + r * (2 * (i + 0.5) / count - 1), y, 0.065);
    s.skin(TRIM, [[0.056, y], [0.043, y + 0.14], [0.066, y + 0.24], [0.043, y + 0.49],
      [0.052, y + 0.65]].map(([r, h]) => round(r, h, 6, x, z)), { cap: false });
  }
}

function shutter(f, u, r, y, top, d) {
  k.pane(GREEN, f, u - r, u + r, y, top, d);
  for (const offset of [-r + 0.06, 0, r - 0.06]) {
    k.pane(GREEN_EDGE, f, u + offset - 0.025, u + offset + 0.025, y, top, d + 0.008);
  }
  for (let h = y + 0.15; h < top - 0.12; h += 0.18) {
    k.pane(LOUVER, f, u - r + 0.08, u + r - 0.08, h, h + 0.018, d + 0.004);
  }
}

function arcade(f, count) {
  const h = f.long / 2, step = f.long / count, lowerR = step * 0.35, upperR = step * 0.414;
  const spring = 2.83, lower = 0.71, rise = lowerR * 0.94;
  const holes = [];
  plinth(f);
  k.mould(TRIM, f, -h, h, [[0, 4.95], [0.16, 4.95], [0.16, 5.1], [0.26, 5.17],
    [0.26, 5.36], [0, 5.36]]);
  for (let i = 0; i < count; i++) {
    const u = -h + step * (i + 0.5);
    const opening = arch(PANE, f, u, lower, spring, lowerR, rise, 0.43);
    opening.fill = (_, d) => {
      archFill(PANE, f, u, lower, spring, lowerR, rise, d);
      const bottom = lower + [0.37, 0.76, 0.54, 1.04][i % 4];
      const r = lowerR - 0.052;
      archFill(GREEN, f, u, bottom, spring, r, rise - 0.032, d + 0.056);
      shutter(f, u, r, bottom, spring, d + 0.06);
    };
    holes.push(opening);
    holes.push({
      u0: u - upperR, u1: u + upperR, y0: 5.56, y1: 10.04, deep: 0.59,
      fill: (hole, d) => {
        k.pane(PANE, f, hole.u0, hole.u1, hole.y0, hole.y1, d);
        shutter(f, u, upperR - 0.11, 6.33, 9.94, d + 0.075);
      },
    });
    surround(f, u, lower, spring, lowerR, rise);
    balustrade(f, u, upperR);
    wallBlock(GREEN_EDGE, f, u, lower + 1.08, spring + rise - 0.12, 0.046, 0.014, -0.36);
    for (const sign of [-1, 1]) {
      const ornament = u + sign * step * 0.403;
      k.hoop(TRIM, f, [ornament, 4.06], [[0.244, 0], [0.222, 0.084], [0.158, 0.084]], 12);
      const q = 0.055, r = 0.14;
      const cross = [[-q, -r], [q, -r], [q, -q], [r, -q], [r, q], [q, q], [q, r],
        [-q, r], [-q, q], [-r, q], [-r, -q], [-q, -q]];
      k.slab(GREEN, f, cross.map(([x, y]) => [ornament + x, 4.06 + y]), -0.004, 0.022);
    }
  }
  k.wall(WALL, f, -h, h, 0.64, EAVE, 0, holes);
  for (let i = 0; i <= count; i++) {
    const u = -h + 0.22 + (f.long - 0.44) * i / count;
    wallBlock(TRIM, f, u, 0.61, 0.94, 0.45, 0.25, 0.31);
    wallBlock(WALL, f, u, 0.94, 4.8, 0.32, 0.16, 0.19);
    wallBlock(TRIM, f, u, 4.8, 5.5, 0.41, 0.22, 0.27);
    const [x, , z] = f.at(u, 0, 0.102);
    s.skin(TRIM, [[0.25, 5.5], [0.19, 5.62], [0.14, 5.79], [0.12, 6.02], [0.10, 9.77],
      [0.125, 9.9], [0.175, 10.07], [0.245, 10.2]].map(([r, y]) => round(r, y, 10, x, z)), { cap: false });
    wallBlock(TRIM, f, u, 10.2, 10.35, 0.47, 0.25, 0.28);
  }
}

function window(f, u, y0, y1, r, deep = 0.2) {
  return {
    u0: u - r, u1: u + r, y0, y1, deep,
    fill: (_, d) => {
      k.pane(PANE, f, u - r, u + r, y0, y1, d);
      for (const offset of [-r * 0.89, 0, r * 0.89]) {
        k.pane(INSET, f, u + offset - 0.041, u + offset + 0.041, y0, y1, d + 0.012);
      }
      const transom = mix(y0, y1, 0.71);
      k.pane(INSET, f, u - r, u + r, transom - 0.042, transom + 0.042, d + 0.012);
    },
  };
}

function plainWall(f, count, doors = false) {
  const h = f.long / 2, holes = [];
  plinth(f, 0.56);
  if (count) {
    const step = f.long / count, r = min(0.83, step * 0.31);
    for (let i = 0; i < count; i++) {
      const u = -h + step * (i + 0.5);
      for (const [y0, y1] of [[doors ? 0.58 : 1.24, doors ? 3.78 : 4.35], [6.46, 9.24]]) {
        if (doors && y0 < FLOOR) {
          holes.push(arch(WOOD, f, u, y0, y1 - r, r, r, 0.28));
          surround(f, u, y0, y1 - r, r, r);
          wallBlock(INSET, f, u, y0, y1 - r * 0.22, 0.046, 0.018, -0.267);
        } else {
          holes.push(window(f, u, y0, y1, r));
          wallBlock(TRIM, f, u, y0 - 0.13, y0 + 0.045, 2 * r + 0.28, 0.19, 0.16);
          wallBlock(TRIM, f, u, y1, y1 + 0.12, 2 * r + 0.24, 0.15, 0.12);
        }
      }
    }
  }
  k.wall(doors ? INSET : WALL, f, -h, h, 0.56, EAVE, 0, holes);
  k.mould(TRIM, f, -h, h, [[0, FLOOR - 0.1], [0.12, FLOOR - 0.1], [0.12, FLOOR + 0.1], [0, FLOOR + 0.1]]);
}

for (const [i, f] of edges.entries()) {
  if (openEdges.has(i)) {
    plinth(f, 0.52);
  } else if (wingBays.has(i)) {
    arcade(f, wingBays.get(i));
  } else {
    plainWall(f, f.long < 3 ? 0 : max(1, Math.round(f.long / 4.2)));
  }
}
k.lid(STONE, outline, -7, true);
k.lid(INSET, outline, EAVE);
k.ledge(TRIM, outline, cornice);

function block(m, x0, x1, z0, z1, y0, y1) {
  s.box(m, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y0, y1);
}

function column(x, z, scale) {
  const y = 0.52, top = 10.29;
  s.box(TRIM, x, z, 1.39 * scale, 1.39 * scale, y, y + 0.2);
  s.skin(TRIM, [[0.67, y + 0.2], [0.67, y + 0.3], [0.59, y + 0.34], [0.57, y + 0.43],
    [0.55, y + 0.63], [0.515, y + 2.9], [0.47, top - 0.59], [0.51, top - 0.5],
    [0.51, top - 0.36], [0.6, top - 0.16]].map(([r, h]) => round(r * scale, h, 20, x, z)), { cap: false });
  s.box(TRIM, x, z, 1.35 * scale, 1.35 * scale, top - 0.16, top + 0.04);
}

function panel(f, points, m, d0, d1) {
  k.slab(m, f, points, d0, d1);
}

function pediment(x, z, wide, base, peak) {
  const w = wide / 2, rise = peak - base, f = face([x, z + w], [x, z - w]);
  panel(f, [[-w, base], [w, base], [0, peak]], WALL, -0.23, 0.04);
  wallBlock(TRIM, f, 0, base - 0.13, base + 0.14, wide + 0.16, 0.42, 0.24);
  for (const sign of [-1, 1]) {
    const points = [[0, peak - 0.32], [w, base - 0.015], [w + 0.18, base + 0.24], [0, peak + 0.2]]
      .map(([u, y]) => [u * sign, y]);
    panel(f, sign > 0 ? points : points.reverse(), TRIM, -0.24, 0.27);
    const inner = [[0, peak - 0.57], [w - 0.7, base + 0.17], [w - 0.34, base + 0.26], [0, peak - 0.43]]
      .map(([u, y]) => [u * sign, y]);
    panel(f, sign > 0 ? inner : inner.reverse(), INSET, 0.04, 0.079);
  }
  return rise;
}

function slope(m, a, b, c, d) {
  if (!d) {
    s.tri(m, a, b, c);
    return;
  }
  s.quad(m, a, b, c, d);
  if (m !== TILE) return;
  const lerp = (p, q, t) => p.map((v, i) => mix(v, q[i], t));
  const at = (u, v) => {
    const point = lerp(lerp(a, b, u), lerp(d, c, u), v);
    point[1] += 0.021;
    return point;
  };
  const courses = max(1, Math.round(hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / 0.65));
  const tiles = max(1, Math.round(hypot(b[0] - a[0], b[2] - a[2]) / 0.9));
  for (let j = 1; j < courses; j++) {
    const v = j / courses, end = v + 0.045 / courses;
    s.quad(TILE_JOINT, at(0.002, v), at(0.998, v), at(0.998, end), at(0.002, end));
    for (let i = 1; i < tiles; i++) {
      const u = (i - (j % 2) * 0.5) / tiles, right = u + 0.065 / tiles;
      s.quad(TILE_JOINT, at(u, end), at(right, end), at(right, (j + 1) / courses), at(u, (j + 1) / courses));
    }
  }
}

function hip(m, x0, x1, z0, z1, y, rise, hipDepth) {
  const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  const [a, b, c, e] = rect(x, z, w, d, y);
  const p = w >= d ? [x0 + hipDepth, y + rise, z] : [x, y + rise, z1 - hipDepth];
  const q = w >= d ? [x1 - hipDepth, y + rise, z] : [x, y + rise, z0 + hipDepth];
  if (w >= d) {
    slope(m, a, b, q, p); slope(m, b, c, q); slope(m, c, e, p, q); slope(m, e, a, p);
  } else {
    slope(m, a, b, p); slope(m, b, c, q, p); slope(m, c, e, q); slope(m, e, a, p, q);
  }
  s.bar(TILE_RIDGE, [p[0], p[1] + 0.05, p[2]], [q[0], q[1] + 0.05, q[2]], 0.17, 0.17);
}

function gable(x0, x1, z, half, y, rise, eastHip = 0) {
  const a = [x0, y, z + half], b = [x1, y, z + half], c = [x1, y, z - half], d = [x0, y, z - half];
  const p = [x0, y + rise, z], q = [x1 - eastHip, y + rise, z];
  slope(TILE, a, b, q, p);
  slope(TILE, c, d, p, q);
  slope(WALL, d, a, p);
  slope(eastHip ? TILE : WALL, b, c, q);
  s.bar(TILE_RIDGE, [x0, y + rise + 0.043, z], [q[0], y + rise + 0.043, z], 0.16, 0.12);
}

function portico(x, back, z, wide, scale, steps) {
  const half = wide / 2;
  block(TRIM, x + 0.014, back + 0.12, z - half, z + half, 10.29, 10.61);
  block(STONE, x + 0.014, back + 0.1, z - half, z + half, 0.43, 0.52);
  for (const p of [-0.835, -0.278, 0.278, 0.835]) column(x + 0.77, z + half * p, scale);
  plainWall(face([back, z + half], [back, z - half]), 3, true);
  for (let i = 0; i < 3; i++) {
    block(STONE, x - 0.67 + i * 0.23, x + 0.13, z - steps / 2, z + steps / 2, i * 0.13, (i + 1) * 0.13);
  }
}

const middle = 5.925;
portico(-32.27, -20.03, middle, 19.23, 1, 17.65);
arcade(face([-20.03, -3.69], [-20, -7.02]), 1);
arcade(face([-21.06, 19.4], [-20.03, 15.54]), 1);
for (const [x, half] of [[-26.0, 12.18], [-21.05, 12.18]]) {
  for (const sign of [-1, 1]) column(x, middle + sign * half, 0.94);
}
block(TRIM, -26.5, -19.95, -7.02, 19.4, 10.29, 10.61);
block(STONE, -26.5, -19.95, -7.02, 19.4, 0.43, 0.52);
// The wider gable and its smaller portico stand one behind the other.
gable(-32.24, -27.11, middle, 9.69, 11.24, pediment(-32.27, middle, 19.42, 11.22, 14.32));
const backCenter = 6.19;
gable(-27.01, -7.65, backCenter, 13.19, 11.24, pediment(-27.04, backCenter, 26.48, 11.22, 15.31), 5.9);

for (const [x, back, z, wide] of [[-46.85, -41.18, -52.545, 14.25], [-47.14, -42.21, 63.285, 14.03]]) {
  portico(x, back, z, wide, 0.79, 10.3);
  gable(x + 0.041, back + 7.9, z, wide / 2 + 0.08, 11.24, pediment(x, z, wide + 0.18, 11.22, 13.92), 4.1);
}

// Hipped tiles over the linked ranges. The low roof also covers the small rear offsets.
hip(TILE, -40.9, 19.6, -62.63, -41.14, 11.24, 2.55, 9.85);
hip(TILE, -42.02, 19.06, 51.87, 74.22, 11.24, 2.66, 9.85);
hip(TILE, -19.93, 4.14, -55.5, 65, 11.24, 2.73, 10.25);
hip(REAR_ROOF, 19.96, 48.83, -68.04, -20.65, 11.24, 3.5, 12.4);
hip(REAR_ROOF, 19.27, 45.12, 34.85, 79.8, 11.24, 3.27, 11.4);
hip(REAR_ROOF, 24.98, 40.02, 30.48, 39.7, 11.24, 1.5, 4.0);
hip(REAR_ROOF, 26.2, 43.04, -74.68, -61.4, 11.24, 2.12, 5.8);
hip(REAR_ROOF, 22.99, 42.17, -25.8, -16.45, 11.24, 1.58, 4.1);
hip(REAR_ROOF, 4.16, 18.66, -51.5, -39.51, 11.24, 2.04, 5.1);
hip(REAR_ROOF, -10.1, 9.25, -9.34, 20.32, 11.24, 2.95, 8.3);

// The square clock stage, white dome and gold finial.
const tx = -18.42, tz = 6.19;
function towerBox(m, wide, y0, y1) {
  s.box(m, tx, tz, wide, wide, y0, y1);
}
towerBox(WALL, 8.25, 12.61, 15.17);
towerBox(TRIM, 8.6, 14.85, 15.12);
towerBox(INSET, 7.5, 15.12, 15.66);
towerBox(TRIM, 7.83, 15.66, 15.89);
towerBox(WALL, 6.92, 15.89, 20.26);
towerBox(TRIM, 7.43, 20.03, 20.31);
towerBox(TRIM, 7.76, 20.31, 20.51);
towerBox(INSET, 7.7, 20.51, 20.63);
const clockY = 18.03;
for (const f of sides(rect(tx, tz, 6.92, 6.92, 0).map(([x, , z]) => [x, -z]))) {
  for (const sign of [-1, 1]) {
    wallBlock(INSET, f, sign * 2.98, 15.88, 20.03, 0.48, 0.29, 0.16);
    wallBlock(TRIM, f, sign * 2.98, 16.02, 19.9, 0.29, 0.16, 0.24);
  }
  const disc = (m, r, depth) => {
    for (let i = 0; i < 40; i++) {
      const at = (j) => f.at(r * cos(j * PI / 20), clockY + r * sin(j * PI / 20), depth);
      s.tri(m, f.at(0, clockY, depth), at(i), at(i + 1));
    }
  };
  disc(DARK, 1.14, 0.042);
  disc(CLOCK, 1.02, 0.05);
  k.hoop(DARK, f, [0, clockY], [[1.15, 0.026], [1.13, 0.081], [1.04, 0.084]], 40);
  k.hoop(DARK, f, [0, clockY], [[0.63, 0.054], [0.58, 0.055]], 36);
  for (let i = 0; i < 12; i++) {
    const a = i * PI / 6;
    s.bar(DARK, f.at(0.76 * cos(a), clockY + 0.76 * sin(a), 0.073),
      f.at(0.93 * cos(a), clockY + 0.93 * sin(a), 0.073), 0.064);
    for (const sign of [-1, 1]) {
      const b = a + sign * PI / 12;
      s.bar(DARK, f.at(0.6 * cos(a), clockY + 0.6 * sin(a), 0.068),
        f.at(0.98 * cos(b), clockY + 0.98 * sin(b), 0.068), 0.025);
    }
  }
  // Hands at 10:10.
  for (const [a, r, width] of [[145 * PI / 180, 0.58, 0.074], [PI / 6, 0.82, 0.054]]) {
    s.bar(DARK, f.at(0, clockY, 0.089), f.at(r * cos(a), clockY + r * sin(a), 0.089), width);
  }
}
s.skin(TRIM, Array.from({ length: 16 }, (_, i) => {
  const a = i * 1.491 / 15;
  return round(3.38 * cos(a), 20.57 + 2.93 * sin(a), 48, tx, tz);
}));
s.skin(GOLD, [[0.24, 23.46], [0.27, 23.62], [0.14, 23.76], [0.34, 24.01], [0.33, 24.14],
  [0.17, 24.31], [0.095, 24.46], [0.012, 24.95]].map(([r, y]) => round(r, y, 12, tx, tz)));

// Arch ends can produce zero-area triangles in the wall helper.
for (const [material, points] of s.sets) {
  const faces = [];
  for (let i = 0; i < points.length; i += 9) {
    const a = points.slice(i, i + 3), b = points.slice(i + 3, i + 6), c = points.slice(i + 6, i + 9);
    if (hypot(...cross(sub(b, a), sub(c, a))) > 1e-6) faces.push(...a, ...b, ...c);
  }
  s.sets.set(material, faces);
}
s.turn(-angle);
const file = glb(s);
const triangles = [...s.sets.values()].reduce((count, points) => count + points.length / 9, 0);
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "secretariat.glb"), file);
console.log(`secretariat.glb: ${file.length} bytes, ${triangles} triangles, 24.95 m, origin [${origin.join(", ")}]`);

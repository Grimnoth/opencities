// node site/scripts/art/angers-adam.mjs places/fr/angers
// Omit the folder to write just the .glb for inspection.
// OSM outline, in metres along rue Montault and inwards from the timbering.
// Ridge 61.3 m minus ground 41.5 m in IGN BD TOPO BATIMENT0000000313196332.
// The inventory and photographs in SOURCES.md show the two street fronts.
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { masonry, lift, sides } from "./masonry.mjs";
import { beamFor, times } from "./rouen.mjs";

const k = masonry(), { s } = k, beam = beamFor(s);
const walls = "stone #e7dcc6", limestone = "ashlar #d6c9b0", stone = "stone #ac9f8c";
const oak = "paint #8c532a", post = "paint #754322", edge = "paint #b47840";
const glass = "glass #43515a", iron = "metal #31393c", slate = "slate #425061", cap = "lead #69727b";
const plan = [[0, 0], [13.79, 0], [15.85, 8.16], [14.84, 8.36], [5.96, 9.46], [6.25, 11], [2.11, 11.69]];
const [street, square, ...yard] = sides(plan);
const both = [-1, 1], levels = [3.99, 7.64, 10.77, 13.62];

for (const f of yard) k.wall(limestone, f, -f.long / 2, f.long / 2, -1.5, 13.62, 0);
k.lid(walls, plan, 13.62);
function strip(m, f, x, w, a, b, d, t = 0.075) {
  k.block(m, f, x - w / 2, x + w / 2, a, b, d - t, d);
}

// A bay of diagonal braces. Clip each batten at the sill or the posts so
// the lozenges meet exactly, including on the narrow corner panels.
function lattice(f, l, r, a, b, d) {
  const pitch = 0.98;
  for (const sign of both) for (let x = l - (b - a); x < r; x += pitch) {
    const i = Math.max(a, a + (l - x) * 1.56), j = Math.min(b, a + (r - x) * 1.56);
    const at = (y) => f.at(x + (y - a) / 1.56, sign > 0 ? y : a + b - y, d);
    if (j > i + 0.06) beam(oak, at(i), at(j), 0.083);
  }
}
function window(f, x, w, a, b, d, lights = 2) {
  strip(post, f, x, w + 0.23, a - 0.12, b + 0.11, d, 0.13);
  strip(glass, f, x, w, a, b, d + 0.025);
  const mid = a + (b - a) * 0.63;
  for (let u = -w / 2 + 0.19; u < w / 2; u += 0.18) strip(iron, f, x + u, 0.018, a, b, d + 0.04, 0.02);
  for (let y = a + 0.18; y < b; y += 0.2) strip(iron, f, x, w, y, y + 0.018, d + 0.042, 0.02);
  if (lights === 2) strip(oak, f, x, 0.11, a, b, d + 0.096);
  if (b - a > 1.38) strip(oak, f, x, w, mid, mid + 0.09, d + 0.1);
  strip(edge, f, x, w + 0.28, a - 0.13, a - 0.042, d + 0.11, 0.16);
}
// Carved timber corbels: a flared base, folded robe, head and headpiece.
// The two fronts share the same small vocabulary, with varying profiles.
function carving(f, x, top, depth, i) {
  const centre = (t, d) => {
    const [u, , z] = f.at(x + t, 0, depth + d);
    return [u, -z];
  };
  const relief = (m, d, rows) => k.turned(m, ...centre(0, d), rows.map(([r, h]) => [r, top + h]), 8);
  relief(oak, 0.048, [[0.08, -0.89], [0.15, -0.8], [0.14, -0.69], [0.091, -0.52], [0.15, -0.36], [0.064, -0.32]]);
  relief(edge, 0.108, [[0.062, -0.34], [0.095, -0.29], [0.093, -0.19], [0.075, -0.16]]);
  relief(post, 0.101, [[0.11, -0.23], [0.12, -0.19], [0.081, -0.09], [0.049, -0.072]]);
  for (const sign of both) {
    const hand = (i % 2 === 0 ? 1 : -1) * sign;
    beam(oak, f.at(x + sign * 0.127, top - 0.4, depth + 0.062),
      f.at(x + sign * 0.067, top - 0.52 + hand * 0.031, depth + 0.19), 0.059);
    beam(edge, f.at(x + sign * 0.037, top - 0.55, depth + 0.13),
      f.at(x + sign * 0.072, top - 0.72, depth + 0.168), 0.023);
  }
  strip(edge, f, x, 0.33, top - 0.102, top - 0.047, depth + 0.28, 0.31);
}
function facade(f, posts, bays) {
  const half = f.long / 2;
  k.wall(stone, f, -half, half, -1.5, 0.5, 0);
  k.wall(oak, f, -half, half, 0.49, levels[0], 0);
  for (let i = 0; i + 1 < posts.length; i++) {
    const u = posts[i], v = posts[i + 1], w = v - u, x = (u + v) / 2;
    if (f === square && i === 2) {
      strip(post, f, x, w - 0.23, 0.21, 2.86, 0.075);
      strip(oak, f, x, w - 0.4, 0.24, 2.74, 0.112);
    } else {
      strip(glass, f, x, w - 0.3, 0.55, 2.84, 0.045);
      strip(post, f, x, 0.105, 0.55, 2.84, 0.086);
      if (f === square) {
        const a = w / 2 - 0.13;
        s.quad(walls, f.at(x - a, 2.48, 0.86), f.at(x + a, 2.48, 0.86),
          f.at(x + a, 2.92, 0.03), f.at(x - a, 2.92, 0.03));
        strip(walls, f, x, 2 * a, 2.39, 2.5, 0.86);
      }
    }
    strip(iron, f, x, w - 0.25, 3.04, 3.71, 0.04);
    k.row(oak, f, u + 0.11, v - 0.11, 0.56, 0.096, 3.02, 3.76, 0, 0.11);
  }
  for (const [j, x] of posts.entries()) {
    strip(post, f, x, 0.33, 0.29, 4.12, 0.2, 0.22);
    if (Math.abs(x) < f.long / 2 - 0.3) carving(f, x, 3.93, 0.2, j);
  }
  for (const [i, a] of levels.entries()) {
    const d = 0.12 + i * 0.075;
    if (i < 3) {
      const b = levels[i + 1];
      k.wall(walls, f, -half, half, a, b, d);
      lattice(f, -half, half, a + 0.1, b - 0.13, d + 0.018);
      for (const [x, width, n] of bays) window(f, x, width, a + 1, b - 0.4, d + 0.125, n);
      for (const x of posts) {
        strip(post, f, x, 0.22, a, b, d + 0.154, 0.19);
        for (const h of [0.26, 0.45, 0.8]) strip(edge, f, x, 0.28, b - h, b - h + 0.07, d + 0.19);
        if (Math.abs(x) < f.long / 2 - 0.3) carving(f, x, b - 0.056, d + 0.17, i);
        else k.hoop(oak, f, [x, b - 0.61], [[0.134, d + 0.15], [0.107, d + 0.231], [0.004, d + 0.27]], 8);
      }
    }
    strip(post, f, 0, f.long + 0.16, a - 0.18, a + 0.15, d + 0.17, 0.34);
    for (const h of [-0.133, 0.095]) strip(edge, f, 0, f.long + 0.23, a + h, a + h + 0.046, d + 0.21);
  }
}
facade(square, [-4.06, 0, 2.79, 4.08], [[-1.82, 0.78, 1], [1.32, 1.46, 2]]);
facade(street, [-6.76, -3.64, 0.85, 2.73, 6.72], [[-5.22, 1.35, 2], [-1.4, 1.27, 2], [1.8, 0.72, 1], [4.1, 1.28, 2]]);

// The wall planes move out at each storey. Close the corners behind the posts.
for (const f of [street, square]) {
  k.wall(walls, f, -f.long / 2, f.long / 2, 3.99, 13.64, 0.015);
  for (const sign of both) {
    const [x, , z] = f.at(sign * (f.long / 2 - 0.06), 0, 0.13);
    s.box(post, x, z, 0.38, 0.38, 4, 13.62);
  }
}
s.box(post, 13.97, 0.14, 0.43, 0.5, 0.34, 13.68);

// The oriel turns the corner for only the first two storeys.
const oriel = [13.95, -0.07];
const oct = (r) => times(8, (i) => [oriel[0] + r * Math.cos(Math.PI * (i + 0.5) / 4), oriel[1] + r * Math.sin(Math.PI * (i + 0.5) / 4)]);
s.skin(oak, [lift(oct(0.39), 3.21), lift(oct(1.09), 3.95)]);
s.skin(walls, [lift(oct(1.04), 3.96), lift(oct(1.04), 10.7)]);
for (const f of sides(oct(1.04))) {
  strip(post, f, -f.long / 2, 0.12, 3.97, 10.68, 0.076, 0.11);
  for (const h of [4.97, 6.31, 8.72, 9.71]) strip(oak, f, 0, f.long, h, h + 0.095, 0.07);
  for (const sign of both) beam(oak, f.at(-0.37 * sign, 4.1, 0.025), f.at(0.37 * sign, 5.94, 0.025), 0.083);
}
for (const y of levels.slice(0, 3)) s.skin(post, [lift(oct(1.12), y - 0.21), lift(oct(1.18), y), lift(oct(1.17), y + 0.13)]);
s.skin(slate, [lift(oct(1.22), 10.85), lift(oct(0.15), 11.52)]);

// The main roof runs along the street. Two high dormers intersect its slope.
function roof(f, x, half, top, depth, isMain) {
  const eave = 13.64, d = isMain ? 0.45 : 0.4;
  const left = f.at(x - half, eave, d), right = f.at(x + half, eave, d), peak = f.at(x, top, d);
  const back = (side) => isMain ? (side > 0 ? [2.11, eave, -11.69] : [-0.12, eave, 0.39]) : f.at(x + side * half, eave, -depth);
  const ridge = isMain ? [1.01, top, -5.65] : f.at(x, top, -depth);
  s.tri(isMain ? slate : walls, left, right, peak);
  for (const side of both) {
    const u = x + side * half, a = f.at(u, eave, d), b = back(side);
    s.quad(slate, ...(side > 0 ? [a, b, ridge, peak] : [b, a, peak, ridge]));
    beam(post, a, peak, 0.18);
    beam(edge, f.at(u, eave, d + 0.115), f.at(x, top, d + 0.115), 0.064);
  }
  beam(cap, peak, ridge, 0.089);
  strip(post, f, x, 0.18, eave, top, d + 0.16, 0.2);
  const arch = (i) => f.at(x + half * 0.89 * Math.cos(i * Math.PI / 20), eave + (top - eave) * 0.61 * (1 - Math.cos(i * Math.PI / 20) ** 2), d + 0.17);
  for (let i = 0; i < 20; i++) beam(oak, arch(i), arch(i + 1), 0.127);
  if (isMain) {
    s.tri(limestone, back(1), back(-1), ridge);
    window(f, x - 1.59, 0.69, 14.19, 15.58, d + 0.124, 1);
    window(f, x + 1.14, 1.25, 14.19, 15.58, d + 0.124);
    window(f, x, 1.29, 16.44, 17.29, d + 0.11);
    strip(oak, f, x, 5.19, 15.9, 16.03, d + 0.16);
  } else {
    lattice(f, x - 1.53, x + 1.53, 13.69, 15.87, d + 0.06);
    strip(oak, f, x, 2.73, 15.87, 16.01, d + 0.1);
    window(f, x, 0.96, 16.09, 16.75, d + 0.08);
    for (const u of [-0.93, 0.93]) strip(oak, f, x + u, 0.11, eave, 15.98, d + 0.12);
  }
}
roof(square, 0, 4.48, 19.8, 0, true);
roof(street, -1.23, 2.46, 19.22, 5.47, false);
roof(street, 4.35, 2.57, 19.34, 4.78, false);

k.move(-7.75, 0, 5.25);
k.turn(-109.41393);
mkdirSync(".cache", { recursive: true });
const file = ".cache/angers-adam.glb";
writeFileSync(file, k.save());
if (process.argv[2]) await addLandmark(process.argv[2], file, {
  name: "Maison d’Adam", building: "w126974267", by: "Alexandrevbr", at: [47.470382, -0.554069],
  source: "https://geoservices.ign.fr/bdtopo", license: "CC-BY-4.0", credit: "IGN, BD TOPO",
  notes: "Drawn in site/scripts/art/angers-adam.mjs. The plan follows OpenStreetMap. IGN BD TOPO gives the roof height. The projecting timberwork, corner oriel, colours after restoration, dormers and windows are estimated from open photographs and the city inventory. The rear elevation and wood carvings are simplified. See SOURCES.md.",
}, console.log);

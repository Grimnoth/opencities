// South Bank Parklands. Run with node site/scripts/art/brisbane-southbank-park.mjs [arbour beach]
// Only landscape and generic garden supports. The sculptural steelwork is deliberately left out.
import { ShapeUtils, Vector2 } from "three";
import { put, structure, terrain, track } from "./brisbane-southbank-kit.mjs";

const { sin, cos, PI, ceil } = Math;
const only = process.argv.slice(2);
const origin = [-27.479, 153.023], ground = terrain(origin);
const point = ([x, y], z) => [x, z, -y];
const concrete = "concrete #c5b9a4", rail = "metal #b2b8b7", steel = "metal #969c9b";
const leaf = ["planting #3d643b", "planting #486a36", "planting #557a44"];
const bloom = ["planting #b62a6e", "planting #e43e89", "planting #fa589a"];
const noise = (i) => { const f = sin(i * 19.141 + 1.324) * 47992; return f - Math.floor(f); };

// Simplified paths and water outlines in metres east and north, from OpenStreetMap.
// Paths w23034579, w942046925, w23309398, w27787878 and w16186454.
// Lagoon r8494, beaches w27951887 and w1499603111, Aquativity w747206063,
// Epicurious garden w404806995 and pond w23034642.
const arbour = [[-239.8, 419.2], [-231.2, 397.5], [-225.2, 386.5], [-205.5, 367.7], [-198.3, 355.5], [-194.2, 341.8], [-192.5, 324.7], [-186.7, 301.7], [-183.4, 293.7], [-174.9, 282.9], [-156.3, 272.7], [-136.8, 265.9], [-122.4, 259.1], [-112.2, 249.8], [-103.7, 233.7], [-98.6, 218.4], [-99.5, 209.9], [-108.8, 168.4], [-109.7, 146.4], [-108.0, 137.0], [-100.3, 125.2], [-88.0, 116.8], [-78.3, 114.2], [-64.4, 112.0], [-53.6, 112.4], [-28.5, 109.7], [-5.5, 99.9], [6.2, 90.8], [12.5, 84.6], [28.2, 63.2], [36.7, 41.9], [40.5, 17.0], [41.8, -4.3], [28.2, -46.7], [25.2, -63.0], [25.8, -78.8], [28.8, -91.1], [41.9, -111.0], [52.6, -120.4], [61.9, -126.3], [70.4, -130.1], [85.2, -133.7], [114.3, -138.6], [124.1, -141.8], [136.1, -147.9], [148.6, -156.9], [172.3, -182.3], [175.7, -187.0], [182.3, -205.8], [182.9, -217.5], [180.6, -233.9], [173.5, -250.3], [167.3, -258.0], [165.1, -264.3], [165.4, -271.8], [168.4, -277.6], [177.6, -291.3], [185.4, -299.4], [199.8, -309.0], [208.1, -318.0], [211.4, -324.7], [221.2, -353.0], [228.1, -363.5], [240.0, -377.6], [260.3, -396.5], [281.7, -409.4], [289.0, -414.7], [301.8, -426.4], [303.2, -429.8]];
const promenade = [[274.0, -243.2], [270.3, -232.5], [256.3, -207.3], [252.1, -203.9], [207.9, -195.7], [198.7, -191.7], [192.8, -187.9], [181.8, -178.4], [177.6, -172.7], [173.4, -165.6], [169.6, -149.0], [172.1, -124.4], [170.7, -115.6], [167.0, -107.0], [154.5, -89.0], [133.6, -53.6], [125.0, -34.0], [117.0, -12.3], [114.2, 0.1], [112.0, 19.1], [107.7, 23.9], [102.7, 49.1], [97.5, 65.6], [81.8, 97.3], [67.8, 118.0], [59.0, 127.7], [41.8, 144.5], [27.5, 155.2], [25.3, 162.3], [1.9, 182.6], [-12.7, 199.1], [-59.9, 274.1], [-84.3, 319.9], [-108.4, 359.9], [-125.8, 391.3], [-142.5, 415.2], [-155.5, 426.7], [-161.5, 430.2], [-169.1, 438.7], [-175.0, 451.4], [-194.8, 484.3], [-195.1, 489.9], [-239.2, 562.1], [-244.1, 564.7], [-248.0, 568.8], [-278.2, 618.6], [-291.2, 634.2], [-299.1, 646.9], [-302.7, 654.9]];
const pool = [[42.9, 84.2], [36.8, 90.5], [27.6, 96.8], [19.2, 100.5], [-0.6, 105.9], [-15.9, 115.6], [-23.2, 124.2], [-29.1, 133.2], [-31.4, 140.9], [-28.5, 141.1], [-28.0, 151.2], [-23.0, 155.9], [-24.3, 158.9], [-18.7, 162.0], [-11.0, 163.0], [-4.9, 162.2], [1.6, 158.4], [0.7, 157.2], [4.8, 153.0], [14.1, 139.7], [15.4, 136.3], [25.1, 126.2], [35.9, 119.3], [36.0, 117.3], [46.8, 113.4], [54.7, 109.4], [61.1, 104.7], [69.0, 96.9], [74.6, 87.7], [77.9, 78.1], [79.0, 67.6], [76.1, 41.4], [78.4, 37.0], [87.8, 28.1], [87.1, 25.9], [85.3, 25.5], [83.3, 20.1], [78.4, 21.9], [79.8, 27.2], [77.9, 31.0], [72.5, 31.3], [69.4, 29.8], [59.1, 30.0], [55.1, 25.9], [55.1, 21.8], [52.1, 21.3], [50.3, 23.0], [48.6, 26.2], [49.4, 29.5], [53.3, 35.4], [55.1, 42.5], [54.6, 54.4], [53.3, 62.9], [50.1, 71.8], [42.9, 84.2]];
const island = [[8.8, 131.8], [8.7, 137.4], [5.2, 140.5], [-0.3, 141.0], [-6.4, 137.9], [-10.6, 132.5], [-7.5, 117.2], [-5.1, 113.8], [0.4, 110.6], [5.7, 112.7], [8.8, 115.2], [9.6, 121.1], [7.2, 123.5], [6.7, 126.3], [8.8, 131.8]];
const beach = [[4.7, 104.0], [19.2, 100.5], [27.6, 96.8], [36.8, 90.5], [42.9, 84.2], [50.1, 71.8], [53.3, 62.9], [54.6, 54.4], [55.1, 42.5], [53.3, 35.4], [49.4, 29.5], [48.6, 26.2], [41.6, 26.3], [42.6, 38.5], [42.5, 49.9], [31.1, 70.7], [3.0, 97.0], [4.7, 104.0]];
const sand = [[10.8, 144.6], [12.7, 143.5], [15.2, 139.4], [23.4, 138.1], [24.8, 137.0], [27.0, 131.9], [29.1, 129.0], [36.3, 122.2], [37.0, 119.2], [25.1, 126.2], [15.4, 136.3], [14.1, 139.7], [10.2, 144.8], [10.8, 144.6]];
const play = [[83.5, -5.6], [86.7, -9.3], [86.7, -11.0], [82.2, -14.1], [79.0, -10.6], [73.3, 3.9], [69.8, 7.0], [65.8, 8.3], [60.0, 7.4], [57.7, 4.0], [57.6, -3.1], [55.0, -3.1], [51.8, 4.9], [50.9, 13.6], [58.2, 13.9], [61.0, 10.8], [64.1, 10.6], [70.8, 13.2], [74.6, 13.4], [77.7, 15.3], [81.8, 14.4], [81.9, 9.2], [79.3, 7.2], [79.3, 4.5], [83.5, -5.6]];
const pond = [[141.1, -122.4], [140.3, -120.6], [149.3, -115.0], [150.2, -116.6], [152.3, -116.5], [153.2, -117.8], [152.3, -119.8], [153.5, -121.8], [144.2, -127.2], [143.6, -126.2], [140.9, -126.4], [139.9, -125.4], [139.4, -124.3], [141.1, -122.4]];

function path(s, line, width, far, color) {
  const n = ceil(line.length / (far ? 12 : 4.2));
  const at = (i, d) => { const p = line.at(i * line.length / n, d); return point(p, ground(...p) + (far ? 0.31 : 0.1)); };
  for (let i = 0; i < n; i++) s.quad(color, at(i, -width), at(i + 1, -width), at(i + 1, width), at(i, width));
}

// Garden hoops and irregular sprays of bougainvillea along the walk.
function walk(far) {
  const s = structure(), line = track(arbour), space = 5.55;
  path(s, line, 2.6, far, concrete);
  const p = (u, d, h) => point(line.at(u, d), ground(...line.at(u, d)) + h);
  for (let i = 0; i < line.length / space; i++) {
    const u = i * space, [x, y] = line.at(u);
    if (u < 15 || u > line.length - 31 || (x > -208 && x < -187 && y > 313 && y < 342) || (u > 729 && u < 746)) continue;
    const h = ground(x, y), arch = (d, z) => point(line.at(u, d), h + z);
    if (!far) {
      const frame = [[-2.58,-0.64],[-2.5,3.08],[-1.64,4.57],[0,5.16],[1.64,4.57],[2.5,3.08],[2.58,-0.64]];
      for (let j = 1; j < frame.length; j++) s.bar(steel, arch(...frame[j-1]), arch(...frame[j]), 0.26, 0.32);
      if (i % 5 === 1) s.bar("lamp #f6edd3", arch(-0.46, 4.94), arch(0.46, 4.94), 0.12);
    }
    for (const side of [-1, 1]) {
      const k = i * 2 + (side > 0 ? 1 : 0), f = noise(k);
      const at = (v, d, h) => p(v, side * d, h);
      const flower = (v, d, z, length, w, seed, color) => {
        const spin = noise(seed * 1.27) * 2 * PI;
        const ring = [0, 1, 2].map((i) => {
          const a = spin + i * 2 * PI / 3;
          return at(v + length * (noise(seed + i) - 0.5) * 0.5, d + w * cos(a), z + w * sin(a));
        });
        if (side < 0) ring.reverse();
        const start = at(v - length * 0.48, d-0.16, z + 0.13);
        const end = at(v + length * 0.52, d+0.13, z - 0.09);
        for (let j = 0; j < 3; j++) {
          const a = ring[j], b = ring[(j+1)%3];
          s.tri(color, start, b, a);
          s.tri(color, end, a, b);
        }
      };
      const summer = 0.33 * cos(u / 31 + side) + f;
      if (far) {
        const color = summer > 0.36 ? bloom[i % 3] : leaf[i % 3];
        const strip = [at(u,2.54,3.47),at(u+space,2.54,3.47),at(u+space,0.92,5.02),at(u,0.92,5.02)];
        s.quad(color, ...(side > 0 ? strip.reverse() : strip));
        continue;
      }
      if (summer < 0.07) {
        s.bar(steel, at(u, 1.92, 4.22), at(u+space, 1.92, 4.22), 0.087);
        continue;
      }
      // Link the leaves from one frame to the next. Vary the droop and the
      // edge of the canopy, and let flowers grow from both sides of the vine.
      const crown = (j) => {
        const key = 4*i + 2*j + (side > 0 ? 1 : 0), v = u + j*space/2;
        const dip = 0.49 * (noise(key+12) - 0.5), reach = noise(key+46);
        return [
          at(v, 2.54 + 0.29*reach, 3.15 + dip),
          at(v, 2.37 + 0.23*reach, 4.75 + dip),
          at(v, 1.31 - reach, 5.26 + dip),
          at(v, 1.62 - reach*0.47, 4.2 + dip)
        ];
      };
      let a = crown(0);
      // Keep the extra bend where the flowers are thickest.
      const stride = summer > 0.75 ? 1 : 2;
      for (let j = stride; j <= 2; j += stride) {
        const b = crown(j);
        for (let r = 0; r < a.length; r++) {
          const q = (r + 1) % a.length, ring = [a[r], a[q], b[q], b[r]];
          s.quad(leaf[(i+j+r)%3], ...(side > 0 ? ring : ring.reverse()));
        }
        a = b;
      }
      const clusters = summer > 0.73 ? 4 : 2;
      for (let j = 0; j < clusters; j++) {
        const t = noise(k*11 + j), v = u + space * (j + 0.34 + 0.33*t) / clusters;
        const [d,z] = [[2.66,3.64],[1.34,4.54],[2.12,3.88],[1.50,5.05]][j];
        flower(v, d, z + 0.37*(t - 0.5), 1.67 + 0.93*t, 0.58 + 0.37*t, k*47+j, bloom[(i+j)%3]);
      }
      if (f > 0.2) {
        s.bar(leaf[i%3], at(u,2.68,-0.28), at(u-0.23,2.47,3.74), 0.32, 0.48);
        flower(u-0.1,2.48,2.77,1.12,0.65,k+61,f<0.53 ? bloom[i%3] : leaf[(i+2)%3]);
      }
    }
  }
  return s;
}

function park(far) {
  const s = structure(), line = track(promenade);
  path(s, line, 3.15, far, "concrete #cbbda9");
  // The promenade has a separate origin to keep both ends within 500 m.
  const offset = 0.0018 * 111320, base = terrain([-27.4772, 153.023])(0, -offset) - ground(0, 0);
  const flat = (ring) => ring.slice(0, -1).map(([x, y]) => new Vector2(x, y));
  function lid(m, ring, z, holes = []) {
    const outer = flat(ring), inside = holes.map(flat), verts = [outer, ...inside].flat();
    for (const indices of ShapeUtils.triangulateShape(outer, inside)) {
      const points = indices.map((i) => verts[i]);
      if (ShapeUtils.area(points) < 0) points.reverse();
      s.tri(m, ...points.map(({ x, y }) => point([x, y], z)));
    }
    for (let i = 1; i < ring.length; i++) {
      const a = ring[i - 1], b = ring[i];
      s.quad("stone #b7a48a", point(a, z), point(b, z), point(b, z - 2), point(a, z - 2));
      s.quad("stone #b7a48a", point(a, z - 2), point(b, z - 2), point(b, z), point(a, z));
    }
  }
  const level = far ? 0.92 : 0.53;
  lid("paint #43b6bf", pool, level, [island]);
  lid("paint #f1dbad", beach, level + 0.21);
  lid("paint #efd7ac", sand, level + 0.19);
  lid("paint #55c0c4", play, level - 0.1);
  lid("paint #53999c", pond, 0.88);
  if (!far) {
    // A scattering of boulders, and palms with narrow folded leaves.
    const bank = track(pool);
    for (let i = 0; i < bank.length; i += 2.65) {
      const [x, y] = bank.at(i, noise(i*13) * 2 - 1);
      if (x < 55 && x > -2 && y < 108 || x > 10 && x < 40 && y > 115) continue;
      const w = 0.8 + noise(i) * 1.47;
      s.skin("stone #c3ac89", [-0.63, w * (0.24 + 0.25 * noise(i*3))].map((z, j) => Array.from({ length: 4 }, (_, k) => {
        const r = w * [1, 0.63][j] * (0.79 + 0.5 * noise(k + i));
        return point([x + r * cos(k * PI / 2 + i), y + 0.8 * r * sin(k * PI / 2 + i)], level + z);
      })));
    }
    for (const [x, y] of [[-4,131], [3,119], [22,145], [36,129], [62,108], [67,106], [71,104], [81,83], [84,78], [87,70], [82,62], [86,47], [88,49], [34,32], [27,47], [18,71], [-11,100], [-32,124], [-19,164], [52,16], [90,34], [93,38], [95,21]]) {
      const z = ground(x, y), h = z + 7.7 + noise(x) * 6.6;
      s.bar("paint #856744", point([x, y], z - 0.6), point([x + 1, y], h), 0.35);
      for (let j = 0; j < 10; j++) {
        const a = j * 2.4 + y, l = 2.5 + noise(j + x) * 2.2;
        const p = (u, d, v) => point([x + 1 + u * cos(a) - d * sin(a), y + u * sin(a) + d * cos(a)], h + v);
        const tip = p(l, 0, 3.6 - l * 1.24), stem = p(0, 0, 0), mid = p(l * 0.45, 0, 1);
        for (const side of [-1, 1]) {
          const q = p(0.5 * l, 0.57 * side, 0.65);
          s.quad(leaf[j % 3], stem, mid, tip, q);
          s.quad(leaf[(j + 1) % 3], stem, q, tip, mid);
        }
      }
    }
    // Low beds in the Epicurious garden, left clear of the central pond.
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
      if (i > 0 && i < 4 && j > 0 && j < 4) continue;
      const x = 125.5 + 6.1 * i + j * 3.3, y = -119.5 + 3.6 * i - 5.4 * j, h = ground(x, y);
      s.box("paint #936f4b", x, -y, 4.7, 3.3, h - 0.6, h + 0.4);
      s.box(leaf[(i + j) % 3], x, -y, 4.54, 3.15, h + 0.4, h + 0.76);
    }
    // Plain open shade frames on the river side. No artwork or signs.
    for (const u of [156, 300, 459, 573, 685]) {
      const q = (a, d, h) => { const p = line.at(a, d); return point(p, ground(...p) + h); };
      for (const d of [-2.6, 2.6]) {
        for (let a = u; a <= u + 18; a += 6) s.bar(rail, q(a, d, -0.25), q(a, d, 3.8), 0.19);
        for (let a = u; a < u + 18; a += 6) s.bar(rail, q(a, d, 3.7), q(a + 6, d, 3.7), 0.22);
      }
      for (let a = u; a <= u + 18; a += 1.12) s.bar("paint #e2ddd0", q(a, -3.1, 3.88), q(a, 3.1, 3.88), 0.44, 0.19);
    }
  }
  for (const list of s.sets.values()) for (let i = 0; i < list.length; i += 3) { list[i + 1] += base; list[i + 2] += offset; }
  return s;
}

const add = (draw, data) => put("brisbane-southbank-park", draw, { land: true, open: true, hollow: true, terrainFit: true, ...data });
if (!only.length || only.includes("arbour")) await add(walk, { at: origin, building: "w23034579", id: "grand-arbour", name: "Grand Arbour", notes: "The path follows OpenStreetMap and the ground on the map. Plain garden hoops stand for the supports, with the height, spacing and flowering vines estimated from photos." });
if (!only.length || only.includes("beach")) await add(park, { at: [-27.4772, 153.023], building: "r532905", id: "south-bank-parklands", name: "South Bank Parklands", notes: "The promenade and the outlines of the lagoon and beaches follow OpenStreetMap. The water level, colors, garden beds, palms and shade frames are estimated from photos." });

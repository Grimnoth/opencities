// Run with node site/scripts/art/brisbane-southbank-cliffs.mjs
// The hills taper into the river. Bring the exposed tuff out to a steeper face.
import { put, structure, terrain, track } from "./brisbane-southbank-kit.mjs";
const { sin, cos, min, max, floor, ceil, hypot } = Math;
// OpenStreetMap cliff w27787884, w1102801808 and the existing stairways
// w27787862, w1289007549, w1289007547. Metres east and north of the anchor.
const edge = [[64.4, 416.5], [72.4, 407.8], [71.4, 317.5], [76.0, 270.3], [87.0, 201.6], [86.6, 170.4], [78.0, 121.7], [83.6, 111.9], [88.7, 111.9], [84.6, 103.3], [80.9, 86.7], [63.3, 50.7], [-48.6, -220.9], [-57.7, -265.5], [-70.4, -293.2], [-76.7, -303.7], [-85.9, -313.0], [-96.8, -314.8], [-101.2, -316.9], [-124.5, -343.8], [-132.9, -355.2]];
const south = [[-101.4, -324.1], [-127.3, -356.1], [-119.8, -357.8], [-113.1, -361.8], [-137.2, -418.3], [-139.5, -425.5]];
const stairs = [[-135.9, -340.7], [-133.2, -362.1]];
const northSteps = [[73.3, 90.2], [77.7, 99.5], [80.1, 99.1], [81.3, 105.5], [83.0, 105.5], [82.3, 99.4], [83.4, 98.9], [86.9, 106.7], [86.1, 108.2], [88.7, 111.9], [94.1, 109.9], [92.2, 105.8], [94.7, 104.8]];
// OpenStreetMap w482481216, relative to -27.4767, 153.031.
const wall = [[-143.7, -311.5], [-122.7, -307.8], [-82.8, -293.2], [-46.7, -270.1], [-7.8, -233.5], [3.9, -218.4], [27.8, -178.0], [51.3, -115.8], [69.4, -51.2], [74.3, -13.8], [74.0, 15.5], [-3.3, 504.3]];

const cliffsAt = [-27.478, 153.034], wallAt = [-27.476, 153.031];
const point = ([x, y], z) => [x, z, -y];
const noise = (a) => { const r = sin(a * 198.45 + 31.7) * 9871.3; return r - floor(r); };
const clamp = (v) => min(1, max(0, v));

function cliffs(far) {
  const s = structure(), g = terrain(cliffsAt);
  // Leave a cutting for the flights that the viewer places on the original ground.
  const flights = [stairs, northSteps].map(track).flatMap((f) => Array.from({ length: ceil(f.length) + 1 }, (_, i) => f.at(i)));
  const line = track([...edge.slice(0, 7), [82, 107], ...edge.slice(10, -1), ...south.slice(1)]);
  const palette = ["#584545", "#705346", "#835846", "#956857", "#a57b60", "#776957", "#605651"];
  const rows = far ? [0, 0.68, 1] : [0, 0.26, 0.39, 0.6, 0.69, 0.89, 1];
  const profile = (u, i) => {
    const before = line.at(u - 12), after = line.at(u + 12), nx = before[1] - after[1], ny = after[0] - before[0], l = hypot(nx, ny);
    const [x, y] = line.at(u);
    const xy = (d) => [x + nx * d / l, y + ny * d / l];
    const width = 14.8 + 1.6 * cos(u * 0.17) + 1.7 * sin(u * 0.37) + 1.8 * noise(i);
    const dist = min(...flights.map(([a, b]) => hypot(a - x, b - y)));
    const cut = min(clamp((dist - 5) / 8), clamp((u - 7) / 31), clamp((line.length - u) / 23));
    const base = max(g(...xy(-width - 3)) - 2, -3);
    const high = g(...xy(7)) - 0.6 + noise(i + 3) * 1.03, top = base + cut * (high - base);
    const face = rows.map((v, j) => {
      const step = v * 2.45 + (v >= 0.39 ? 1.05 : 0) + (v >= 0.69 ? 1.2 : 0) + (v >= 0.89 ? 0.72 : 0);
      const z = base + (top - base) * v + (j && v < 1 ? 0.47 * sin(u / 8 + j) + 1.1 * noise(j * 85 + i) : 0);
      return point(xy(-width + step + 1.15 * noise(i + j * 37)), z);
    });
    face.push(point(xy(6), min(top, g(...xy(6)) - 0.35)));
    return face;
  };
  const n = ceil(line.length / (far ? 10 : 2.24));
  let a = profile(0, 0);
  for (let i = 1; i <= n; i++) {
    const u = i * line.length / n, b = profile(u, i);
    const streak = noise(floor(u / 8)) * 0.35 + noise(i) * 0.35;
    for (let j = 0; j < rows.length; j++) {
      const v = rows[j], cap = v === 1;
      const tone = streak + 0.3 * noise(i * 31 + j);
      const rock = palette[min(6, floor(tone * 7))];
      const lit = u > 137 && u < 795 && Math.abs(u % 23 - 11.5) < 1.73 + v * 6.9;
      const m = cap ? "planting #6b7549" : (lit ? "neon " : "stone ") + rock;
      s.tri(m, a[j], b[j], b[j + 1]);
      s.tri(!far && !cap && noise(i * 9 + j) < 0.16 ? "stone #6b5047" : m, a[j], b[j + 1], a[j + 1]);
      if (!far && (j === 2 || j === 4 || j === 6) && noise(i * 32 + j) < 0.16) {
        const [x, y, z] = a[j + 1];
        const tuft = [x - 0.8, y + 0.9, z + 0.6];
        s.tri("planting #46572e", a[j], b[j], tuft);
        s.tri("planting #5d733e", a[j], tuft, a[j + 1]);
        s.tri("planting #819347", a[j + 1], tuft, b[j + 1]);
      }
    }
    a = b;
  }
  return s;
}

function gardens(far) {
  const s = structure(), g = terrain(wallAt);
  const line = track(wall.map(([x, y]) => [x, y - 0.0007 * 111320]));
  const at = (u, d, h) => point(line.at(u, d), g(...line.at(u)) + h);
  const n = ceil(line.length / (far ? 15 : 5.7));
  for (let i = 0; i < n; i++) {
    const a = i * line.length / n, b = (i + 1) * line.length / n;
    const surface = (d0, d1, z0, z1, m) => s.quad(m, at(a, d0, z0), at(b, d0, z0), at(b, d1, z1), at(a, d1, z1));
    surface(-0.54, -0.41, -2.4, 1.08, "ashlar #896f65");
    surface(-0.41, 1.15, 1.08, 1.08, "stone #c6b6a2");
    surface(1.15, 1.15, 1.08, -1.5, "ashlar #93776c");
    if (!far) {
      const q = (u, h) => at(u, 0, h);
      s.bar("metal #53595b", q(a, 1), q(a, 2.03), 0.075);
      for (const z of [2.03]) s.bar("metal #646866", q(a, z), q(b, z), 0.067);
    }
  }
  return s;
}

const add = (draw, data) => put("brisbane-southbank-cliffs", draw, { land: true, hollow: true, open: true, terrainFit: true, ...data });
await add(cliffs, { id: "kangaroo-point-cliffs", building: "w27787884", name: "Kangaroo Point Cliffs", at: cliffsAt, notes: "The cliff line and stairs follow OpenStreetMap and the height follows the hills on the map. The steepness of the rock face, its colors and the pools of light are estimated from photos." });
await add(gardens, { id: "city-botanic-gardens-wall", name: "City Botanic Gardens river wall", at: wallAt, building: "w482481216", notes: "The river wall follows OpenStreetMap and the height of the bank on the map. The stonework, rail and their sizes are estimates." });

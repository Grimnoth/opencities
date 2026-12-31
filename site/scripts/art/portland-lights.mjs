// The Oregon Convention Center on an ordinary evening. Run after adding w25667700.
// BY=your-github-username node site/scripts/art/portland-lights.mjs
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";

const dir = new URL("../../../places/us/portland/", import.meta.url);
const read = (file) => JSON.parse(readFileSync(new URL(file, dir), "utf8"));
const { center: [lat, lon] } = read("place.json"), { hills, parts } = read("scene.json");
const building = read("buildings/w25667700.json"), by = process.env.BY;
if (!by) throw Error("Set BY to your GitHub username");
const ground = groundOf(hills), north = 111320, east = north * Math.cos(lat * Math.PI / 180);
const { SQRT2: D, exp, hypot, min, max, abs, round } = Math;
const mix = (a, b, t) => (1 - t) * a + t * b;
const between = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
const times = (color, scale) => color.map((v) => v * scale);
const halo = (d, width) => exp(-((d / width) ** 2));
const fixed = (x, n) => Number(x.toFixed(n));
const hex = (color) => "#" + color.map((v) => min(255, max(0, round(v))).toString(16).padStart(2, "0")).join("");
const samples = (a, b, pitch) => {
  const n = max(1, round((b - a) / pitch));
  return Array.from({ length: n }, (_, i) => a + (b - a) * (i + 0.5) / n);
};

// Each group has a single color, so the bulbs stay steady. World coordinates
// are east, north and height in metres. Bulbs need height above local ground.
const groups = new Map();
function bulb([x, y, h], size, color) {
  if (![x, y, h].every(Number.isFinite)) throw Error("Check the light positions against the current Portland map");
  const key = size + "/" + color;
  if (!groups.has(key)) groups.set(key, { size, colors: [color], at: [] });
  groups.get(key).at.push([fixed(lat + y / north, 8), fixed(lon + x / east, 8), fixed(h - ground(x, -y), 2)]);
}
function line(a, b, size, color, pitch) {
  const length = hypot(...a.map((x, i) => x - b[i]));
  for (const t of samples(0, 1, pitch / length)) bulb(between(a, b, t), size, hex(color));
}
// Approximate the area under the soft point sprite in neon.ts. Broad, faint
// fields carry the color of the glass. The much narrower lights pick out steel.
function wash(p, size, pitch, energy, gain, glass = true) {
  const light = times(energy, gain * pitch ** 2 / (0.223 * size ** 2));
  const step = max(...light) > 0.19 * 255 ? 2 : 1;
  const color = light.map((v, i) => min(255, step * round(v / step)) * (glass ? [0.91, 0.91, 0.96][i] : 1));
  if (max(...color) >= 0.5) bulb(p, size, hex(color));
}

// Fill from #1a6e68 to #0d3b3a, tinted with #3ed6c2. The strongest
// uplights sit at the narrow end of each sloping apron, below the shaft.
const tint = [62, 214, 194], core = [124, 242, 224];
function pane(h) {
  const t = min(1, max(0, (h - 45) / 56));
  const fill = between([26, 110, 104], [13, 59, 58], t).map((v, i) =>
    (v + 0.21 * tint[i] * (1 - t / 2)) * [1.46, 1.77, 1.42][i] * (1 - 0.13 * t * t));
  return between(fill, core.map((v, i) => v * [1.41, 1.49, 1.24][i]), 0.91 * halo(h - 60.8, 5.3));
}
function shadow(f, h, base, top) {
  const path = 4 * (h - base) / (top - base) - (1 - abs(2 * f - 1));
  return (0.93 + 0.31 * halo(f - 0.5, 0.26)) * (1 - 0.38 * halo(path - round(path), 0.128));
}

// The two sets of 2019 Metro LiDAR plane intercepts used by the building.
// A panel at x + y = width ends at intercept - width / sqrt(2).
const towers = [[1128.35, 1030.55, [66.67, 82.93, 103.40]], [1186.32, 972.04, [66.63, 82.76, 103.28]]];
for (const [cx, cy, peaks] of towers) {
  const point = (x, y, h) => [cx + x, cy + y, h];
  const face = (u, t, h) => point((u + t) / D, (u - t) / D, h);
  const widths = [31.65, 8.25, 5.06, 0];
  for (const [j, peak] of peaks.entries()) {
    const w = widths[j], neck = widths[j + 1], floor = j ? peaks[j - 1] - w / D : 41.05;
    const low = peak - w / D, high = peak - neck / D;
    const pitch = [1.14, 0.85, 0.84][j], size = [4.3, 3.2, 3.15][j];
    const fill = (p, scale, h = p[2]) => wash(p, size, pitch, pane(h), scale);
    for (const u of samples(0, w, pitch)) {
      // Two perpendicular walls.
      for (const h of samples(floor, peak - max(u, neck) / D, pitch)) {
        const gain = j ? shadow(u / w, h, floor, low) : 0.62 + 0.22 * halo(u / w - 0.3, 0.26);
        fill(point(-0.036, u, h), 0.83 * gain);
        fill(point(u, -0.036, h), 0.98 * gain);
      }
    }
    // Inclined panes. Stagger the samples down the slope to soften bands.
    for (const u of samples(neck, w, pitch)) for (const a of samples(0, u, pitch / D)) {
      const t = (2 * a - u) / D, h = peak - u / D;
      const shift = !j && abs(t) < u / D - 0.7 && u / D > 6.28 && u / D < 22 ? 0.45 * Math.sin(3.34 * t + 1.23 * u / D) : 0;
      let gain = 0.74 + 0.37 * halo(2 * a / u - 1, 0.57);
      if (!j) {
        const rib = (a / u - 0.09) / 0.1025;
        gain *= (1 - 0.48 * halo(rib - round(rib), 0.17)) * (1 - 0.34 * halo(u - w, 3.15));
      }
      fill(face(u / D + shift, t, h + 0.051 - shift), gain * (j ? 0.74 : 0.91), h);
    }
    if (!j) {
      const corners = [[-0.12, -0.12], [-0.12, neck], [neck, -0.12]].map(([a, b]) => point(a, b, high + 0.16));
      corners.forEach((p, i) => line(p, corners[(i + 1) % 3], 7.45, [2, 5, 4], 1.4));
      continue;
    }
    for (const t of samples(0, w, pitch / D)) for (const h of samples(floor, low, pitch))
      fill(point(t + 0.053, w - t + 0.053, h), 1.09 * shadow(t / w, h, floor, low));
    for (const [a, b] of [[-0.09, -0.09], [w + 0.09, -0.06], [-0.06, w + 0.09]])
      line(point(a, b, floor), point(a, b, peak - max(neck, a + b) / D), 1.52, [14, 48, 38], 0.92);

    // Pale reflections at the centre post, chevrons and horizontal ties.
    const front = (t, h) => face(w / D + 0.065, t, h), span = w / D * (j === 1 ? 0.79 : 0.65);
    const sides = [(x, h) => point(x, -0.04, h), (x, h) => point(-0.04, x, h)];
    const count = j === 1 ? 4 : 5;
    for (let i = 0; i < count; i++) {
      const start = mix(floor, low, i / count), end = mix(floor, low, (i + 1) / count);
      for (const sign of [-1, 1]) line(front(sign * span, start + 0.18), front(0, end - 0.065), 0.70, times([58, 52, 36], j === 1 ? 1 : 0.81 - 0.063 * i), 0.265);
      line(front(-span, start + 0.14), front(span, start + 0.14), 0.60, [21, 23, 17], 0.30);
      for (const side of sides) for (const f of [0.14, 0.84])
        line(side(f * w, start + 0.18), side(w / 2, end - 0.07), 0.67, times([36, 33, 24], 1 - 0.32 * i / count), 0.295);
    }
    for (const side of sides) line(side(w / 2, floor), side(w / 2, low), 0.76, [18, 18, 14], 0.36);
    line(front(0, floor), front(0, low), 0.93, j === 1 ? [38, 33, 20] : [24, 22, 14], 0.35);
    line(front(0, floor), front(0, low), 3.26, j === 1 ? [11, 7, 4] : [7, 5, 3], 0.41);
    for (const h of [0.46, 1.21, 2]) line(front(-0.93, floor + h), front(0.93, floor + h), 3.93, times([12, 7, 4], 1.26 - h * 0.38), 0.42);
  }
  const slope = (u, t) => face(u, t, peaks[0] - u + 0.111);
  for (const side of [-1, 1]) {
    line(slope(5.95, side * 0.37), slope(21.92, side * 16.34), 0.94, [38, 38, 26], 0.335);
    line(slope(6.05, side * 4.08), slope(21.89, side * 4.08), 0.86, [20, 19, 13], 0.34);
  }
  for (const u of [10.09, 14.64, 19.08]) line(slope(u, 4.45 - u), slope(u, u - 4.45), 0.97, [34, 32, 19], 0.34);
  for (const a of [-0.109, 0.411]) line(point(a, a, peaks[2] + 0.06), point(a, a, peaks[2] + 18.44), 0.49, [15, 19, 20], 0.285);
  bulb(point(0.2, 0.2, peaks[2] + 18.97), 3, "#d32517");

  // Soft reflection on the stepped decks immediately around each triangular base.
  const grid = samples(-11, 42, 2.13);
  for (const [i, a] of grid.entries()) for (const v of grid) {
    const b = v + (i % 2 - 0.5) * 1.065;
    let d = max(-a, -b, (a + b - 31.65) / D);
    if (a < 0 && b < 0) d = hypot(a, b);
    if (a - b > 31.65) d = hypot(a - 31.65, b);
    if (b - a > 31.65) d = hypot(b - 31.65, a);
    if (d >= 0.6 && d <= 11) wash(point(a, b, a + b > 31.65 ? 45 : 41.42), 8.8, 2.13, [5, 100.11, 59.84], 0.46 * halo(d - 2.4, 6.6), false);
  }
}

// Soft fill on the later ballroom skylight, following its five simple planes.
const arc = [[-27, -3.5, 50.4], [-15, 5.6, 57.97], [-4, 10.4, 61.96], [5, 10.65, 62.24], [17, 6.8, 59.32], [30, -3.9, 50.48]];
for (const [i, [u, v, start]] of arc.slice(0, -1).entries()) {
  const [a, b, end] = arc[i + 1];
  for (const q of samples(u, a, 1.28)) {
    const t = (q - u) / (a - u);
    for (const s of [-4.88, mix(v, b, t) + 0.1]) for (const h of samples(50, mix(start, end, t), 1.28)) {
      const gain = s < -4 ? 0.64 : 0.64 / (1 + 1.65 * ((b - v) / (a - u)) ** 2);
      wash([1188 + (q - s) / D, 824 + (q + s) / D, h], 4.8, 1.28, [29.12, 170.5, 123.76], gain, false);
    }
  }
}

// Warm uplights every seven metres along the original curved plaza wall.
// The first 30 vertices of the north hall run from MLK toward Holladay.
const edge = parts.find((p) => p[9] === building.id && p[10] === 2467 && p[11] === 1914);
if (!edge) throw Error("Check the plaza wall against the new Portland footprint");
const wall = Array.from({ length: 30 }, (_, i) => [edge[10 + i * 2] / 2, edge[11 + i * 2] / 2]);
function at(distance) {
  for (let i = 1; i < wall.length; i++) {
    const [x, y] = wall[i], [a, b] = wall[i - 1], length = hypot(x - a, y - b);
    if (distance <= length) return between(wall[i - 1], wall[i], distance / length);
    distance -= length;
  }
  return wall.at(-1);
}
for (let d = 7; d < 227; d += 7) {
  const [x, y] = at(d), [a, b] = at(d - 4), [c, e] = at(d + 4);
  const k = 0.4 / hypot(c - a, e - b), u = x + k * (e - b), v = y - k * (c - a);
  const z = ground(u, -v);
  bulb([u, v, z + 1], 5.15, "#a46432");
  bulb([u, v, z + 3.12], 7.8, "#331905");
}

const sources = [
  "https://www.fisheries.noaa.gov/inport/item/71982",
  "https://commons.wikimedia.org/wiki/File:Oregon_Convention_Center_at_night.jpg",
  "https://commons.wikimedia.org/wiki/File:Oregon_Convention_Center_Dusk_1.jpg",
  "https://commons.wikimedia.org/wiki/File:Exterior7_(30741791466).jpg",
  "https://www.usmodernist.org/AJ/A-1991-03.pdf#page=89",
  "https://www.oregoncc.org/plan/spire-lighting-inquiry",
];
const notes = "2026-12-29. Oregon Convention Center, w25667700. Static ordinary-night lighting estimated from local observation and open references. USGS 3DEP Metro 2019 for heights. Color and intensity approximate. No event sequence or art. References only, Bill Johnson / USACE (1992, public domain), Fcb981 (2008, CC BY-SA 3.0), Oregon Convention Center (2016, CC BY 2.0).";
const bulbs = [...groups.values()];
const output = new URL("lights.json", dir);
const data = JSON.stringify({ by, sources, notes, bulbs }) + "\n";
if (existsSync(output)) {
  if (readFileSync(output, "utf8") !== data)
    throw Error("Existing lights differ. Save them separately and combine the lights and credits before replacing the file.");
} else {
  writeFileSync(output, data, { flag: "wx" });
}
console.log(bulbs.reduce((n, b) => n + b.at.length, 0), "steady lights");

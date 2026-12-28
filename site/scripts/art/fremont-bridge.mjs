// Run from the repository root with
// node site/scripts/art/fremont-bridge.mjs places/us/portland GITHUB_USERNAME
// A single arch definition would add stone towers and put both roads at
// the same height. Keep the scanned upper road and fit the lower one to it.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { withLandmarks } from "../../../packages/opencities/src/builder/tour.mjs";
import { along, glb, shape } from "./tools.mjs";

const [folder, by] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the Portland folder and your GitHub username.");
const read = (file) => JSON.parse(readFileSync(join(folder, file), "utf8"));
const place = read("place.json");
if (place.id !== "us/portland") throw new Error("This model is for Portland, Oregon.");
const map = project(place.center);
// Fit the axis to both rows of hangers in the 2019 Metro scan. Count
// 24 panels of 44 ft 10 in each way from the center hanger (WJE).
const west = [-601.41, 1747.11], east = [-175.05, 2245.57];
const length = Math.hypot(east[0] - west[0], east[1] - west[1]);
const [e, n] = east.map((v, j) => (v - west[j]) / length);
const step = length / 48, mid = length / 2, ft = .3048;
const spot = (s) => {
  const { lat, lon } = map.from([2 * (west[0] + s * e), 2 * (west[1] + s * n)]);
  return [lat, lon].map((v) => Math.round(v * 1e6) / 1e6);
};
// Project the two roads onto the arch axis. Scene coordinates are in half
// meters. The upper road runs west and is split at several OSM way ends.
const { decks } = read("scene.json"), upper = [], lower = [];
for (const road of decks) {
  if (road[0] !== 15.5) continue;
  const line = [];
  for (let j = 3; j < road.length; j += 3) {
    const x = road[j - 2] / 2 - west[0], y = road[j - 1] / 2 - west[1];
    line.push([x * e + y * n, road[j] / 2, y * e - x * n, road, j]);
  }
  if (!line.some(([s, h, v]) => s > 0 && s < length && Math.abs(v) < 8 && h > 40)) continue;
  if (line[0][0] > line.at(-1)[0]) {
    for (const point of line) if (!upper.some(([s]) => s === point[0])) upper.push(point);
  } else {
    if (lower.length) throw new Error("Recheck the lower road before changing its grade.");
    lower.push(...line);
  }
}
for (const profile of [upper, lower]) {
  profile.sort((a, b) => a[0] - b[0]);
  if (!profile.length || profile[0][0] > 0 || profile.at(-1)[0] < length || profile.some(([, , v]) => Math.abs(v) > 8))
    throw new Error("Check the alignment of both Fremont decks in the new scene.");
}
// HAER OR-104 p. 12 gives 34 ft between road surfaces. The scan sees
// the upper surface. Both approach roads must still meet their ramps.
// Ease the lower road back to the untouched vertices outside the steel.
const base = Math.round(along(upper, mid) * 10) / 10;
const westJoin = lower.findLast(([s]) => s <= 0), eastJoin = lower.find(([s]) => s >= length);
const grade = (s) => along(upper, s) - 34 * ft;
for (const point of lower) {
  const [s, , , road, j] = point;
  if (s <= 0 || s >= length) continue;
  const [end, height] = s < mid ? westJoin : eastJoin;
  const pier = (s < mid ? 10 : 38) * step;
  const t = (s - end) / (pier - end);
  const h = t < 1 ? height + (grade(pier) - height) * t * t : grade(s);
  road[j] = Math.round(h * 20) / 10;
  point[1] = road[j] / 2;
}
if (Math.abs(along(upper, mid) - along(lower, mid) - 34 * ft) > .05)
  throw new Error("Check the midspan deck separation after sampling the roads.");
const offsets = (line) => line.map(([s, , v]) => [s, v]);
const high = offsets(upper), low = offsets(lower);
const g = shape(), sides = [-1, 1];
const steel = "paint #c3d0c8", shade = "paint #889f9b", cable = "paint #667c80";
const concrete = "concrete #aaa69a", cap = "concrete #c6bfb0";
// The importer sets the model origin 20 cm under the road.
const p = (s, v, h) => [(s - mid) * e - v * n, h - base + .2, -(s - mid) * n - v * e];
const top = (s, v, z = 0) => p(s, along(high, s) + v, along(upper, s) + z);
const bottom = (s, v, z = 0) => p(s, along(low, s) + v, along(lower, s) + z);
const across = (m, s, z, v, w, h) => g.bar(m, p(s, -v, z), p(s, v, z), w, h);
// Top of the ribs in NAVD88 meters, folded at the crown. Panel 14 is
// the bearing. The roadway hides part of the curve (see SOURCES.md).
// A change in river stage should never move the steel.
const profile = [
  117.8, 117.2, 115.6, 112.9, 109.3, 104.6, 98.9, 92.2, 84.5, 75.7,
  65.8, 54.7, 42.5, 29.1, 14.8, 23, 31, 37.7, 43.5, 48.2,
  48.4, 47.7, 47, 46.3, 45.6,
];
const arch = s => profile[Math.round(Math.abs(s - mid) / step)] - 2 * ft;
const ribOffset = 11.7, foot = arch(10 * step);
const rib = (s, d) => p(s, d * ribOffset, arch(s));
for (const index of [0, 10, 38, 48]) {
  const s = index * step, main = index === 10 || index === 38;
  const z = main ? foot - 1.5 : along(lower, s) - 3.2;
  for (const d of main ? sides : [0]) {
    const v = main ? d * 10 : along(low, s);
    const ring = (h, x, y) => [[-x, -y], [x, -y], [x, y], [-x, y]].map(([a, b]) => p(s + a, v + b, h));
    g.skin(concrete, main
      ? [ring(-1, 4.2, 3.6), ring(z - 3, 3.1, 2.5), ring(z, 3.7, 3.3)]
      : [ring(-1, 3.2, 4.6), ring(z - 11, 2.6, 4.1), ring(z - 7, 2.6, 4.6), ring(z - 3, 2.8, 7.3), ring(z, 3.1, 12.5)]);
    if (main) g.bar(shade, p(s, v, z), rib(s, d), 2.8);
  }
  across(cap, s, z, main ? 13.8 : 13.2, 7.5, 2.6);
  if (!main) {
    across(cap, s, arch(s) - 1, 13.2, 4.8, 2);
    for (const d of sides) g.bar(shade, rib(s, d), p(s, d * ribOffset, z), 1.8);
  }
  if (main) across(concrete, s, 5, 13.2, 9.4, 5);
}
// The full-depth ties sit outside the lanes. Shallow the webs where
// the approaches converge, keeping the lower deck open to the sides.
const depth = (s) => Math.min(18 * ft, along(upper, s) - along(lower, s) - 3.1);
for (let i = 0; i < 48; i++) {
  const s = i * step, t = (i + 1) * step;
  const overhead = (u) => arch(u) > along(upper, u) + 6;
  for (const d of sides) {
    const v = ribOffset * d;
    const web = (u, z) => [top(u, v - 2 * ft, z), top(u, v + 2 * ft, z)];
    g.skin(steel, [s, t].map((u) => [...web(u, -depth(u)), ...web(u, 0).reverse()]), { base: true });
    g.bar(shade, top(s, v, -depth(s)), top(t, v, -depth(t)), 1.48, .24);
    g.bar(steel, top(s, d * 9.8, -.8), top(t, d * 9.8, -.8), 2.8, 1.45);
    g.bar(shade, bottom(s, d * 9, -.82), bottom(t, d * 9, -.82), 1.55, 1.6);
    g.bar(steel, bottom(s, d * 9, -.5), top(s, v, -depth(s)), .66);
    g.bar(steel, rib(s, d), rib(t, d), 4 * ft);
    if (arch(s) > along(upper, s) + 1) {
      // Eight wires per attachment represented by two bundles.
      for (const k of [-.36, .36]) g.bar(cable, p(s + k, v, arch(s)), top(s + k, v, -.3), .19);
      for (const z of [arch(s) - 1.6, along(upper, s) - .2]) g.bar(shade, p(s, v, z), p(s, v, z + 1.6), 1.14);
    } else if (arch(s) < along(lower, s) - 1.8) g.bar(steel, rib(s, d), bottom(s, d * 9, -1.3), 1.22);
  }
  g.bar(shade, bottom(s, -9.8, -1.7), bottom(s, 9.8, -1.7), .68, .8);
  if (overhead(s)) g.bar(steel, rib(s, -1), rib(s, 1), .88);
  if (overhead(s) && overhead(t)) {
    // Two diagonals converge on the middle of the next crossbar uphill.
    const [start, end] = i < 24 ? [s, t] : [t, s];
    for (const d of sides) g.bar(steel, rib(start, d), p(end, 0, arch(end)), .72);
  } else if ([s, t].every((u) => arch(u) < along(lower, u) - 3)) {
    for (const d of sides) g.bar(shade, rib(s, d), rib(t, -d), .58);
    g.bar(steel, rib(s, -1), rib(s, 1), .85);
  }
}
for (const d of sides) {
  const v = d * ribOffset;
  g.bar(shade, rib(mid, d), p(mid, v, 132.4), .24);
  g.bar("lamp #fc4527", p(mid, v, 132.4), p(mid, v, 132.9), .44);
  // Curved lights between hangers, facing in over the shoulders.
  for (let i = 1.5; i < 48; i += 3) {
    const light = (x, h) => top(i * step, d * x, h);
    let last = light(8.45, -.6);
    for (let k = 0; k <= 4; k++) {
      const a = Math.PI * k / 8, next = light(6.65 + 1.8 * Math.cos(a), 6.5 + 1.8 * Math.sin(a));
      g.bar(shade, last, next, .15);
      last = next;
    }
    g.bar("lamp #fff0c3", last, light(5.68, 8.3), .43, .24);
  }
}
// Keep the three broken lane dividers on the upper road's actual grade.
for (let s = 2; s < length - 3; s += 12) for (const v of [-12 * ft, 0, 12 * ft]) {
  g.quad("paint #eee9d9", top(s, v - .09, .09), top(s + 3, v - .09, .09),
    top(s + 3, v + .09, .09), top(s, v + .09, .09));
}

const out = mkdtempSync(join(tmpdir(), "fremont-")), file = join(out, "fremont.glb");
try {
  writeFileSync(file, glb(g));
  await addLandmark(folder, file, {
    id: "fremont-bridge", name: "Fremont Bridge", building: "w586135841", at: spot(mid), by,
    source: "https://www.openstreetmap.org/way/586135841", credit: "OpenStreetMap contributors", license: "ODbL-1.0",
    road: { height: base, width: 20.7, ends: [spot(0), spot(length)] },
    notes: "Drawn by site/scripts/art/fremont-bridge.mjs. The 2019 USGS Metro lidar sets the arch profile, WJE gives the panels and HAER OR-104 gives 34 ft between roads. Occluded steel, side transitions, piers, bracing and finishes are approximate. See SOURCES.md. Rerun the script after rebuilding roads.",
  }, console.log);
  const text = readFileSync(join(folder, "place.json"), "utf8");
  writeFileSync(join(folder, "place.json"), withLandmarks(text, place.landmarks));
  // A single road.along profile would collapse the two traffic levels.
  // Remove only the automatic columns under these decks, keeping the ramps.
  const scene = read("scene.json");
  scene.decks = decks;
  scene.posts = scene.posts.filter(([x, y, z, , width]) => {
    const dx = x / 2 - west[0], dy = y / 2 - west[1], s = dx * e + dy * n;
    return s < 0 || s > length || Math.abs(dy * e - dx * n) > 11 || width !== 15.5 || z / 2 < along(lower, s) - 1;
  });
  writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
} finally {
  rmSync(out, { recursive: true });
}

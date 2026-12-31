// BY=your-github-username node site/scripts/art/brindisi-castello.mjs FOLDER
// Castello Alfonsino and Forte a Mare. Plans in metres east and north from
// 40.6550687, 17.9669651, rounded from the map. See Brindisi's SOURCES.md.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, lift, masonry, sides } from "./masonry.mjs";
import { round } from "./tools.mjs";

const folder = process.argv[2], by = process.env.BY;
if (!folder || !by) throw new Error("Give a folder for the models and set BY to your GitHub username.");
mkdirSync(folder, { recursive: true });
const place = fileURLToPath(new URL("../../../places/it/brindisi", import.meta.url));
const stone = "ashlar #bc865e", shade = "ashlar #a67555", coping = "stone #deb58b", roof = "stone #cfa984";
const dark = "dull #382e28", deep = "stone #694a35", pale = "stone #f0d7b3";
const ccw = (p) => p.reduce((a, [x, y], i) => a + x * p[(i + 1) % p.length][1] - y * p[(i + 1) % p.length][0], 0) > 0 ? p : p.slice().reverse();

async function save(k, building, id, name, x, y, notes) {
  const file = join(folder, id + ".glb"), at = [40.6550687 + y / 111320, 17.9669651 + x / 84450];
  k.move(-x, 0, y);
  writeFileSync(file, k.save());
  const source = "https://www.openstreetmap.org/" + (building[0] === "r" ? "relation/" : "way/") + building.slice(1);
  await addLandmark(place, file, { building, id, name, by, source, at, terrainFit: true, hollow: true,
    license: "ODbL-1.0", credit: "OpenStreetMap contributors", notes }, console.log);
}

function block(k, m, plan, base, top) {
  k.s.skin(m, [lift(plan, base), lift(plan, top)], { cap: false });
  k.lid(m, plan, top);
}

// A battered base and the projecting string course around each rampart.
// Only the exposed edges get parapets and openings, leaving the walks connected.
function rampart(k, outline, h, exposed, battered = true) {
  const plan = ccw(outline), slope = battered ? 1.27 : 0;
  const foot = grow(plan, slope);
  k.s.skin(shade, [lift(foot, -3.2), lift(plan, 5.2)], { cap: false });
  block(k, stone, plan, 5.2, h);
  k.lid(roof, plan, h + 0.02);
  for (const f of sides(plan)) {
    const [x, y] = f.mid, side = exposed(x, y, f);
    if (!side) continue;
    const r = f.long / 2;
    k.mould(coping, f, -r, r, [[0, 5.09], [0.19, 5.18], [0.22, 5.34], [0.1, 5.47], [0, 5.49]]);
    k.block(stone, f, -r, r, h, h + 1.31, -0.84, 0);
    k.block(coping, f, -r - 0.025, r + 0.025, h + 1.31, h + 1.49, -0.91, 0.065);
    if (r < 3 || h < 8) continue;
    const court = side === "court", n = Math.max(1, Math.floor(f.long / (court ? 5 : 8.5)));
    for (let i = 0; i < n; i++) {
      const u = -r + f.long * (i + 0.5) / n, w = court ? 0.63 : 0.27;
      k.pane(dark, f, u - w, u + w, h - 3.15, h - (court ? 1.15 : 2.12), 0.038);
      k.block(coping, f, u - w - 0.09, u + w + 0.09, h - 3.24, h - 3.12, 0, 0.13);
      if (court && h > 10) k.pane(deep, f, u - 0.83, u + 0.83, 5.5, 8.2, 0.04);
    }
  }
}

function vent(k, x, y, h) {
  k.square(stone, x, y, [[0.59, h], [0.47, h + 1.91]]);
  k.square(dark, x, y, [[0.43, h + 1.9], [0.43, h + 2.18]]);
  k.square(coping, x, y, [[0.55, h + 2.18], [0.3, h + 2.42], [0.29, h + 2.55]]);
}

{
  const k = masonry();
  const [a, b, c, d, e, f] = [[54.6, 47.42], [31.98, 58.65], [26.88, 43.8], [41.96, 38.59], [43.89, 44.23], [49.56, 41.68]];
  const sw = [0, 8.83], nw = [23.13, 75.37], ne = [40.37, 79.97], tip = [66.25, 64.65], corner = [67.63, 50.94], south = [32.41, 11.52];
  // The mapped courtyard is an actual hole between four ranges.
  rampart(k, [sw, nw, b, c], 15.1, (x) => x < 14 || x > 26 && "court");
  rampart(k, [nw, ne, tip, corner, a, b], 12.6, (x, y) => y > 67 || x > 64 || y < 54 && "court");
  rampart(k, [corner, [68.72, 42.81], south, d, e, f, a], 14.3, (x, y) => y < 32 || x > 62 || y > 39 && x < 54 && "court");
  rampart(k, [south, [31.65, 6.61], [31.76, 1.86], [22.83, 0], [18.27, 0.07], sw, c, d], 16.4, (x, y) => y < 9 || y > 39 && "court");
  rampart(k, [tip, [71.54, 73.65], [102.69, 67.63], [87.96, 55.88], [82.96, 62.21], [73.32, 64.16], corner], 8.4, (x) => x > 69);
  block(k, roof, ccw([a, b, c, d, e, f]), -1.5, 0.88);
  // Round battery on the harbour side, with a splayed foot, moulding and low parapet.
  const drum = (m, steps, cap = true) => k.s.skin(m, steps.map(([r, h]) => round(r, h, 48, 27.45, -88.75)), { cap });
  drum(shade, [[15.45, -3.2], [13.7, 6.15]]);
  drum(coping, [[13.68, 6.13], [14.05, 6.28], [14.08, 6.53], [13.63, 6.74]]);
  drum(stone, [[13.63, 6.74], [13.35, 12.45]]);
  drum(roof, [[13.36, 12.45], [13.36, 12.57]]);
  drum(stone, [[13.36, 12.57], [13.36, 13.79], [12.42, 13.79], [12.42, 12.57]], false);
  drum(coping, [[13.45, 13.79], [13.45, 13.98], [12.34, 13.98], [12.34, 13.79]], false);
  for (let i = 0; i < 10; i++) {
    const t = -0.36 + i * 0.42, p = (a) => [27.45 + 13.54 * Math.cos(a), 88.75 + 13.54 * Math.sin(a)];
    const face = sides([p(t - 0.045), p(t + 0.045)])[0];
    k.pane(dark, face, -0.4, 0.4, 9.35, 10.02, 0.065);
    k.block(coping, face, -0.5, 0.5, 9.27, 9.37, -0.04, 0.13);
  }
  // Polygonal keep and roof access beside the court.
  rampart(k, [[5, 13], [20, 5.8], [28.8, 7.5], [31.6, 17.8], [10, 25.7]], 19, () => true, false);
  block(k, stone, box(32, 38, 63, 70), 12.58, 15.65);
  block(k, coping, box(31.87, 38.13, 62.85, 70.15), 15.65, 15.9);
  for (const p of [[13, 34, 15.1], [20, 56, 15.1], [29, 68, 12.6], [48, 65, 12.6], [59, 41, 14.3], [47, 31, 14.3], [24, 15, 19]]) vent(k, ...p);
  // Two curtain walls across the narrow inlet, from ways 263838804 and 263838805.
  function curtain(left, right, arch) {
    const face = sides([left, right])[0], r = face.long / 2;
    const holes = arch ? [{ u0: -3.1, u1: 3.1, y0: -3, y1: 7.7, deep: 2.85, arch: true, side: shade, open: true }] : [];
    k.wall(stone, face, -r, r, -3, 10.2, 0, holes);
    k.wall(shade, { at: (u, h, d) => face.at(-u, h, -2.85 - d) }, -r, r, -3, 10.2, 0, holes.map((h) => ({ ...h, deep: 0.01 })));
    k.block(coping, face, -r, r, 10.2, 10.55, -2.94, 0.08);
    if (arch) {
      k.hoop(coping, face, [0, 4.6], [[3.52, 0], [3.52, 0.23], [3.09, 0.23], [3.09, 0.02]], 32, 0, 0.5);
      for (const u of [-3.3, 3.3]) k.block(coping, face, u - 0.22, u + 0.22, -2, 4.6, 0, 0.2);
    }
  }
  curtain([58, 139], [34, 98], true);
  curtain([78, 72], [97, 114], false);
  // The mapped island extends beyond the walls. Follow the quay round the
  // west battery and the toe of the southern scarp, leaving the basin open.
  const shore = [[48, 101], [55, 115], [22, 127], [13, 118], [9, 110], [2, 82], [3, 77],
    [-5, 49], [-9, 35], [-16, 19], [-12, 8], [-1, 3], [3, -13], [22, -10], [32, 10],
    [83, 41], [104, 57], [114, 66], [112, 73], [94, 79], [78, 74], [68, 61],
    [43, 40], [28, 57], [32, 89]];
  const quay = ccw(shore);
  block(k, "ashlar #907965", quay, -7, -1.29);
  k.lid("stone #ac9a84", quay, -1.24);
  for (const f of sides(shore).slice(0, 19)) {
    const r = f.long / 2;
    k.block(coping, f, -r, r, -1.28, -1.08, -0.67, 0.1);
    if (f.mid[1] > 100) continue;
    // Low irregular stones along the seaward edge, below the walking surface.
    for (let i = 0; i < f.long / 2.2; i++) {
      const t = Math.sin(i * 43 + r);
      for (let j = 0; j < 3; j++) {
        const [x, , z] = f.at(-r + i * 2.2 + j * 0.52, 0, 0.34 + 1.48 * j + t * 0.78);
        const h = -1.44 - 1.22 * j + Math.cos(i * 11 + j * 4) * 0.74;
        k.turned(["stone #716961", "stone #988875", "stone #b1a490"][(i + 2 * j) % 3], x, -z,
          [[2.34, -6.2], [1.65 + 0.24 * t, h - 1.16], [0.67 + 0.45 * t, h]], 5);
      }
    }
  }
  await save(k, "r6279079", "castello-alfonsino", "Castello Alfonsino", 42, 55,
    "Drawn by site/scripts/art/brindisi-castello.mjs. The plan follows both rings on OpenStreetMap and the two walls of the inner basin. The scarp, string courses, round bastion, parapets, openings and terrace levels are estimates. See SOURCES.md.");
}

{
  const k = masonry(), sand = "ashlar #cca477";
  const plan = [[125, 299], [119, 260], [121, 259], [76, 135], [83, 132], [88, 128], [89, 127],
    [195, 244], [193, 245], [207, 265], [217, 258], [201, 234], [199, 236], [109, 138], [115, 133],
    [96, 111], [82, 125], [67, 131], [65, 126], [56, 129], [60, 138], [58, 139], [91, 222], [75, 226],
    [86, 265], [109, 259], [111, 263], [114, 283], [116, 283], [117, 300]];
  block(k, sand, ccw(plan), -3.2, 9.5);
  k.lid(roof, ccw(plan), 9.53);
  for (const f of sides(ccw(plan))) {
    const r = f.long / 2;
    k.block(sand, f, -r, r, 9.5, 10.36, -0.74, 0);
    k.block(coping, f, -r, r, 10.36, 10.52, -0.8, 0.06);
    if (r > 9) k.block(coping, f, -r, r, 4.65, 4.9, 0, 0.15);
  }
  // Pale stone portal on the basin side, framed by paired pilasters.
  const gate = sides([plan[16], plan[17]])[0];
  k.wall(pale, gate, -2.72, 2.72, -0.5, 6.4, 0.62,
    [{ u0: -1.86, u1: 1.86, y0: -0.5, y1: 5.84, deep: 0.59, arch: true, side: coping, open: true }]);
  k.pane(dark, gate, -1.88, 1.88, -0.5, 5.9, 0.035);
  for (const u of [-2.64, 2.64]) {
    k.block(pale, gate, u - 0.34, u + 0.34, -0.5, 6.4, 0, 0.83);
    k.block(coping, gate, u - 0.5, u + 0.5, 5.94, 6.4, 0, 1.03);
  }
  k.block(pale, gate, -3.4, 3.4, 6.4, 6.8, 0, 1);
  k.block(pale, gate, -1.12, 1.12, 6.8, 9.57, 0, 0.8);
  k.block(coping, gate, -1.38, 1.38, 9.57, 9.89, 0, 0.92);
  // The eastern gallery looks across the parade ground at a plain curtain wall.
  const gallery = sides([plan[7], plan[6]])[0], west = sides([plan[3], plan[2]])[0];
  for (const f of [gallery, west]) {
    const r = f.long / 2, n = Math.round(f.long / 8), pitch = (f.long - 6) / n, bays = [];
    for (let i = 0; i < n; i++) {
      const u = -r + 3 + pitch * (i + 0.5);
      if (f === gallery) {
        bays.push({ u0: u - 2.71, u1: u + 2.71, y0: -0.4, y1: 4.23, rise: 1.94, deep: 2.35, arch: true, open: true, side: shade });
        k.pane(deep, f, u - 2.72, u + 2.72, -0.4, 4.26, 0.05);
        k.pane(dark, f, u - 0.52, u + 0.52, 5.78, 7.59, 0.04);
        k.block(coping, f, u - 0.64, u + 0.64, 5.68, 5.81, 0, 0.18);
        if (i % 2 === 0) {
          const [x, , z] = f.at(u, 0, -6);
          vent(k, x, -z, 9.53);
        }
      }
      k.pane(dark, f, u - 0.81, u + 0.81, -0.5, 2.98, 0.08);
    }
    if (f === gallery) {
      k.wall(stone, f, 2 - r, r - 2, -0.4, 4.7, 2.4, bays);
      k.block(coping, f, 2 - r, r - 2, 4.7, 4.99, 0, 2.52);
      for (const u of [2 - r, r - 2]) k.block(stone, f, u - 0.13, u + 0.13, -0.5, 4.7, 0, 2.4);
    }
  }
  await save(k, "w422354196", "forte-a-mare", "Forte a Mare", 124, 197,
    "Drawn by site/scripts/art/brindisi-castello.mjs from the OpenStreetMap plan. Height, gallery bays, chimneys and embrasures are approximate. See SOURCES.md.");
}

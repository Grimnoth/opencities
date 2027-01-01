// From the repository root, run node site/scripts/art/brisbane-heritage-grounds.mjs FOLDER
// with optional names (fig-tree-reserve, st-stephens-grounds, albert-street-grounds, customs-house-garden
// or chapel). The trees are in brisbane-heritage-trees.mjs. DRAW_ONLY=1
// writes the GLBs and the chapel sections in FOLDER without installing them.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { picture, roll } from "./ribbon.mjs";
import { shrub } from "./sao-paulo/plants.mjs";
import { churchyard, angle, churchGarden } from "./brisbane-squares-churchyard.mjs";
import { atChurch, churchAngle, crest, front, landing as level } from "./brisbane-squares-steps.mjs";
import { arc, box, london, mix, side } from "./london-kit.mjs";

const [folder, ...only] = process.argv.slice(2);
if (!folder) throw new Error("Name a folder for the drawings");
const wanted = name => !only.length || only.includes(name);
const place = "places/au/brisbane", by = "jernejk";
const source = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/brisbane-heritage-grounds.mjs";
const read = file => JSON.parse(readFileSync(join(place, file + ".json")));
const { center } = read("place"), { hills } = read("scene");
const p = project(center), ground = groundFrom(hills), surface = groundFrom(hills, true);
const { PI, cos, sin, round, ceil, max } = Math;
const range = (n, a, b) => Array.from({ length: n }, (_, i) => mix(a, b, i / (n - 1)));
const both = [-1, 1], shade = "metal #504238", edge = "stone #d7b596", brick = "stone #bb9178", path = "stone #c49473", lawn = "lawn #7c934d";
const rect = (x, y, w, d = w) => box(x - w, x + w, y - d, y + d);

// Work in the same coordinates as the neighbouring church and buildings.
// Each open ground model has its own origin. Sample the viewer's triangles
// under the paths so the paving and the feet of the frames meet the slope.
function plan(at, turn) {
  const [lat, lon] = at, [x, y] = p.exact({ lat, lon }), z = round(ground([x, y]) * 10) / 10;
  const c = cos(turn * PI / 180), s = sin(turn * PI / 180);
  const local = (u, v) => [x + 2 * (u * c - v * s), y + 2 * (u * s + v * c)];
  const point = q => Object.values(p.from(local(...q))).map(v => +v.toFixed(7));
  return { at, turn, point, level: (u, v) => surface(local(u, v)) - z };
}
const cathedral = plan(atChurch, churchAngle), albert = plan(churchyard, angle);
const customs = plan([-27.465419, 153.031112], 41.5);
const figs = plan([-27.467768, 153.029519], 0);

function paving(d, site, far, aggregate) {
  const floor = (u, v) => site.level(u, v) + (far ? 0.16 : 0.1);
  function sheet(colour, x0, x1, y0, y1, high = floor) {
    const step = far ? 6 : 2.8;
    const xs = range(ceil((x1 - x0) / step) + 1, x0, x1), ys = range(ceil((y1 - y0) / step) + 1, y0, y1);
    for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
      const q = box(xs[i - 1], xs[i], ys[j - 1], ys[j]);
      if (aggregate !== undefined && colour === path) {
        d.picture(aggregate, { at: (x, y) => [x, high(x, y), -y] }, [0, 0], 0, q, [3.32, 3.32]);
      } else d.roof(colour, ...q.map(([x, y]) => [x, y, high(x, y)]));
    }
  }
  // Share the two corners at a bend. On the steep riverbank, separate
  // rectangles either leave a wedge of grass or overlap and flicker.
  function walk(colour, points, width, h = floor) {
    const runs = points.slice(1).map((p, i) => side(points[i], p));
    const pairs = points.map(([x, y], i) => {
      const a = (runs[i - 1] ?? runs[0]).out, b = (runs[i] ?? runs.at(-1)).out;
      const scale = width / (1 + a[0] * b[0] + a[1] * b[1]);
      return both.map(e => [x + e * (a[0] + b[0]) * scale, y + e * (a[1] + b[1]) * scale]);
    });
    for (const [i, f] of runs.entries()) {
      const n = ceil(f.long / (far ? 5 : 2.6));
      const across = t => pairs[i].map(([u, v], j) => {
        const [a, b] = pairs[i + 1][j], x = mix(u, a, t), y = mix(v, b, t);
        return [x, y, h(x, y)];
      });
      let prev = across(0);
      for (let j = 1; j <= n; j++) {
        const next = across(j / n);
        d.roof(colour, prev[1], next[1], next[0], prev[0]);
        prev = next;
      }
    }
  }
  const strip = (colour, a, b, width, h) => walk(colour, [a, b], width, h);
  return { floor, sheet, strip, walk };
}

// The three trees have bare earth under the crowns. Two paths meet at
// the west tip and the broad paved margin runs beside Eagle Street.
function reserve(d, far) {
  const { floor, strip } = paving(d, figs, far);
  const soil = "planting #77684d", walk = "stone #b4a48c";
  const bed = [[6, 2], [12, -2], [16.9, -8.2], [22.3, -10.3], [26.8, 14.5], [24, 17.3], [20, 16.9], [13.2, 11.8]];
  for (let i = 0; i < bed.length; i++) {
    const v = [bed.at(i - 1), bed[i], [17, 4]];
    d.roof(soil, ...v.map(([x, y]) => [x, y, floor(x, y)]));
  }
  const path = (x, y) => floor(x, y) + 0.065;
  for (const [a, b, w] of [[[1.3, 1.9], [10.6, 0], 1.12], [[4.8, 4.9], [10.6, 0], 1.13],
    [[10.6, 0], [16.1, -8.8], 1.24], [[9.6, -10.2], [16.1, -8.8], 1.15],
    [[16.1, -8.8], [22.6, -11.6], 1.12], [[22.65, -11.4], [27.7, 14.6], 1.21]]) strip(walk, a, b, w, path);
  if (far) return;
  for (const [x, y] of [[6.8, -2.7], [23.3, 15.3]]) {
    const z = floor(x, y), metal = "metal #35433a";
    d.turned(metal, x, y, [[0.22, z - 0.31], [0.22, z + 0.37], [0.12, z + 0.6], [0.065, z + 3.53], [0.28, z + 3.62]], 8);
    d.turned("lamp #ffedc9", x, y, [[0.16, z + 3.58], [0.29, z + 4.02]], 6);
    d.turned(metal, x, y, [[0.37, z + 4.01], [0.1, z + 4.3], [0.03, z + 4.5]], 6);
  }
}

// The three arches span the passage from the nave to the chapel garden.
// The view opens onto the lawn immediately past them.
function trellis(d, far, floor) {
  const steel = "metal #594236", radius = 1.74, h = 2.96;
  const ends = [-8.52, -6.67], start = -20.36;
  for (let i = 0; i <= 3; i++) {
    const v = start + i * radius * 2;
    for (const u of ends) d.box(steel, u - 0.071, u + 0.071, v - 0.071, v + 0.071, floor(u, v) - 0.14, h + 0.03);
    d.bar(steel, [ends[0], v, h], [ends[1], v, h], 0.09);
  }
  for (let i = 0; i < 3; i++) {
    const centre = start + (2 * i + 1) * radius;
    const arch = arc([centre, h - 0.04], radius, 0, 180, far ? 4 : 12, 1.69);
    for (const u of ends) for (let j = 1; j < arch.length; j++) {
      d.bar(steel, [u, ...arch[j - 1]], [u, ...arch[j]], 0.104);
    }
    if (far) continue;
    for (const [v, z] of arch) d.bar(steel, [ends[0], v, z], [ends[1], v, z], 0.052);
    for (const u of ends) {
      d.bar(steel, [u, centre - radius, h - 0.06], [u, centre + radius, h - 0.06], 0.094);
      for (const e of both) d.bar(steel, [u, centre + e * radius, h], [u, centre + e * 0.41, h + 1.55], 0.059);
    }
  }
}

// Small chips of quartz and darker pebbles in the warm aggregate.
// The same joints continue across adjacent pieces of the sloping path.
async function aggregate(d) {
  const look = await picture({ long: 3.32, wide: 3.32, pixels: [384, 384], color(x, y) {
    const i = Math.floor(x * 84), j = Math.floor(y * 84), grain = roll(i, j);
    const quartz = grain > 0.86, pebble = grain < 0.14;
    const base = quartz ? [238, 214, 185] : pebble ? [144, 105, 83] : [220, 171, 134];
    const joint = x < 0.014 || y < 0.014;
    const v = (roll(i + 18, j + 26) - 0.5) * 54 + (joint ? -54 : 0);
    return base.map(c => c + v);
  } });
  return d.addPicture(look.bands[0].png, "stone", false);
}

async function court(d, far) {
  const { sheet, strip, floor } = paving(d, cathedral, far, far ? undefined : await aggregate(d));
  // The first flight is as wide as the whole front. A short second
  // flight, on the church model, leads up to the doorway.
  // Keep each tread level in the direction of travel. Across the
  // flight the bottom steps follow the fall of the street, which
  // otherwise hides half the flight near the chapel.
  const n = far ? 5 : 10, depth = (crest - front) / n;
  const joints = [-20.45, -15.6, -8.2, 0, 8.2, 16.2, 19.61];
  const bottom = v => cathedral.level(front, v) + 0.14;
  const height = (v, j) => mix(level, bottom(v), j / n);
  const landing = (u, v) => max(floor(u, v), level - (u - crest) * 0.014);
  sheet(path, crest, -24.77, -20.45, 19.61, landing);
  sheet("brick #b99179", -35.42, front, -20.45, 19.61, (u, v) => cathedral.level(u, v) + 0.138);
  for (let j = 0; j < n; j++) {
    const u = crest - (j + 1) * depth;
    for (let i = 1; i < joints.length; i++) {
      const a = joints[i - 1], b = joints[i], h = height(a, j), w = height(b, j);
      d.roof("stone #d2a583", [u, a, h], [u + depth, a, h], [u + depth, b, w], [u, b, w]);
      d.face("stone #9e6d4b", [-1, 0, 0], [u, h, -a], [u, w, -b],
        [u, height(b, j + 1) - 0.04, -b], [u, height(a, j + 1) - 0.04, -a]);
      if (!far) d.bar(edge, [u, a, h], [u, b, w], 0.041, 0.051);
    }
    for (const v of [joints[0], joints.at(-1)]) {
      const z = height(v, j);
      d.face(brick, [0, 0, -Math.sign(v)], [u, z, -v], [u + depth, z, -v], [u + depth, -2, -v], [u, -2, -v]);
    }
  }
  for (const v of [-20.73, 19.87]) {
    d.prism(brick, edge, box(front - 0.13, -24.77, v - 0.27, v + 0.27), -2.37, level + 0.3);
    d.prism(brick, edge, box(front - 0.36, front + 0.21, v - 0.36, v + 0.36), -2.37, level + 0.45);
  }
  if (!far) {
    for (const v of [-18.1, -8.2, 8.2, 17.8]) {
      const top = u => mix(level, bottom(v), (crest - u) / (crest - front)) + 0.99;
      d.bar(shade, [front - 0.19, v, top(front - 0.19)], [crest, v, top(crest)], 0.064);
      for (const u of [front - 0.19, (front + crest) / 2, crest]) d.limb(shade, [u, v, -1.97], [u, v, top(u)], 0.036);
    }
    d.bar(shade, [crest + 0.3, -20.45, level + 0.017], [crest + 0.3, 19.61, level + 0.017], 0.11, 0.025);
    for (const v of range(10, -20.38, 19.57)) {
      d.bar("stone #a78065", [crest + 0.5, v, level + 0.006], [-24.78, v, landing(-24.78, v) + 0.01], 0.019);
    }
  }
  sheet(path, -24.77, -8.4, -20.45, -8.74, landing);
  sheet(path, -8.4, -5.6, -20.45, -8.74);
  sheet(path, -5.6, 11.11, -17.34, -8.74);
  sheet(path, 11.11, 22.08, -17.34, -14.12);
  sheet(path, 22.08, 32.15, -17.34, -5.22);
  sheet(path, -24.77, -8.4, 8.82, 19.61, landing);
  sheet(path, -8.4, 11.11, 8.82, 19.61);
  sheet(path, 11.11, 22.08, 14.14, 19.61);
  sheet(path, -23.98, -4.55, 19.61, 23.66);
  sheet(path, 22.08, 31.8, 5.22, 19.61);
  strip(path, [30, -15.65], [41.4, -15.65], 1.45);
  strip(path, [31.8, 16.23], [41.4, 16.23], 1.41);
  // The retaining wall is broken at the two links to the chapel lawn.
  for (const [u, w, v] of [[-25.31, -5.6, -20.45], [-5.6, 14.78, -17.34], [17.32, 30.45, -17.34]]) {
    const high = (x, y) => floor(x, y) + 0.13;
    sheet(lawn, u, w, u < -6 ? -24.88 : -32.7, v, high);
    const count = ceil((w - u) / 4);
    for (let j = 0; j < count; j++) {
      const x = mix(u, w, j / count), y = mix(u, w, (j + 1) / count);
      const z = high((x + y) / 2, v);
      d.prism(brick, edge, box(x, y, v - 0.49, v - 0.01), z - 0.62, z + 0.28);
    }
  }
  if (!far) {
    const paint = "paint #3b3535";
    for (const u of [-17.3, -10.48, -5.66, 3.18, 11.1, 22]) {
      const a = u > -6 ? -17.34 : -20.44;
      const b = u >= 11.1 ? -14.15 : -9.67;
      for (let v = a; v + 0.1 < b; v += 1) {
        const p = y => [u, y, (u < -8.4 ? landing(u, y) : floor(u, y)) + 0.016];
        d.bar("stone #b79b84", p(v), p(Math.min(v + 1, b)), 0.037, 0.02);
      }
    }
    d.prism(brick, edge, box(-5.78, -5.41, -20.71, -17.38), -0.17, 0.71);
    // Timber seats against the retaining wall and shrubs in the strip
    // behind them. Keep the link to the chapel clear at the west end.
    for (const x of [-21.9, -14.5, -6.8]) {
      const z = floor(x, -20), y = -19.95;
      for (const t of [-1, 1]) d.box(paint, x + t - 0.09, x + t + 0.09, y - 0.21, y + 0.23, z - 0.27, z + 0.52);
      for (const v of [y - 0.21, y - 0.06, y + 0.09, y + 0.24]) d.box(shade, x - 1.34, x + 1.34, v - 0.06, v + 0.06, z + 0.47, z + 0.56);
    }
    for (const [i, x] of range(19, -24.3, -6.14).entries()) {
      const y = -21.81 + 0.14 * (i % 2), z = floor(x, y), h = 1.41 + 0.13 * (i % 3);
      shrub(d, x + 0.1, y, z + 0.34, 0.97, h, "planting #506238", i);
      d.turned(i % 2 ? "planting #557043" : "planting #495d35", x, y,
        [[0.51, z + 0.08], [0.89, z + 0.58], [0.64, z + h], [0.12, z + h + 0.18]], 7);
    }
  }
  strip(path, [16.1, -17.34], [16.1, -39.4], 1.27);
  strip(path, [-28.7, -21.31], [-28.7, -39.4], 1.02);
  strip(path, [-28.7, -39.4], [41.2, -39.4], 1.07);
  strip(path, [-26.58, -20.43], [-26.58, -22.3], 1.13);
  strip(path, [-26.58, -21.31], [-28.7, -21.31], 1.04);
  strip(path, [-26.7, -29.3], [-28.69, -29.3], 1.03);
  trellis(d, far, floor);

  // The glass spur crosses the path near the nave doors.
  const glass = "glass #91a5a2", top = 5.04;
  for (const u of range(6, -20.6, 1.91)) {
    for (const v of [19.38, 23.22]) d.box(shade, u - 0.104, u + 0.104, v - 0.104, v + 0.104, floor(u, v) - 0.35, top);
    d.bar(shade, [u, 19.24, top], [u, 23.38, top], 0.16, 0.23);
  }
  d.prism(shade, glass, box(-20.74, 2.05, 19.21, 23.31), top - 0.14, top + 0.11);
  d.prism(shade, glass, box(-10.62, -6.67, 10.1, 19.21), top - 0.14, top + 0.11);
  if (!far) {
    for (const v of [19.21, 23.31]) d.bar(shade, [-20.79, v, top], [2.09, v, top], 0.16, 0.25);
    for (const u of [-10.53, -6.74]) {
      d.box(shade, u - 0.11, u + 0.11, 10.21, 10.44, -1, top);
      d.bar(shade, [u, 10.21, top], [u, 19.38, top], 0.17, 0.25);
    }
    for (const v of range(9, 10.3, 19.1)) d.bar(shade, [-10.6, v, top - 0.06], [-6.55, v, top - 0.06], 0.09, 0.2);
    for (const u of range(18, -20.7, 2.02)) d.bar(shade, [u, 19.21, top - 0.06], [u, 23.31, top - 0.06], 0.085, 0.2);
  }
}

// Queen Street slopes along the boundary. The gate opens onto the four
// columns, with a clear path behind the rail and a second opening at the drive.
function garden(d, far) {
  const { floor, sheet, strip, walk } = paving(d, customs, far);
  const iron = "metal #3d6255", coping = "stone #c5a784", rock = "ashlar #a08871";
  function rail(a, b, count) {
    const f = side(a, b), corners = range(count + 1, 0, f.long);
    for (let i = 0; i < count; i++) {
      const u = corners[i], w = corners[i + 1], z = floor(...f.plan((u + w) / 2));
      d.curb(rock, f, u, w, z - 0.55, z + 0.39, -0.21, 0.21);
      d.curb(coping, f, u - 0.01, w + 0.01, z + 0.39, z + 0.5, -0.24, 0.24);
      d.curb(iron, f, u, w, z + 1.35, z + 1.45, -0.08, 0.08);
      if (!far) {
        d.curb(iron, f, u, w, z + 0.58, z + 0.63, -0.06, 0.06);
        d.curb(iron, f, u, w, z + 1.18, z + 1.22, -0.05, 0.05);
        for (const s of range(16, u + 0.17, w - 0.17)) {
          d.bar(iron, [...f.plan(s), z + 0.59], [...f.plan(s), z + 1.4], 0.049);
        }
      }
    }
    for (const u of corners) {
      const [x, y] = f.plan(u), z = floor(x, y);
      d.box(iron, x - 0.11, x + 0.11, y - 0.11, y + 0.11, z + 0.42, z + 1.56);
      if (!far) d.ball(x, y, z + 1.49, 0.11, iron, 7);
    }
  }
  rail([-22.16, 15.93], [-10.18, 15.4], 4);
  rail([3.76, 15.4], [17.41, 15.8], 5);
  rail([27.67, 16.13], [35.65, 16.58], 3);
  sheet("stone #d9cab6", -9.99, 3.62, 12.24, 16.61);
  // w34480574 and w34480567 form the walk round the house.
  walk("stone #baa992", [[-25.8, -0.6], [-24.7, 15.1], [-22.3, 14.9], [-10.1, 13.98]], 0.94);
  strip("stone #baa992", [3.64, 13.61], [23.18, 13.96], 0.85);
  walk("stone #bdab95", [[-32, -0.1], [-25.8, -0.6], [-22.5, -16.9], [-10.9, -28.1], [2.1, -23.3], [13.4, -18.5]], 1.29);
  // This narrow concrete drive connects both walks, descending about 5 m.
  walk("concrete #aa9e8f", [[24.14, 16.75], [24.6, 14], [26, 6.8], [24.7, -7],
    [20.5, -13], [13.4, -18.5], [3.5, -19.2], [0.5, -17.7]], 1.83, (x, y) => floor(x, y) + 0.052);
  if (far) return;
  for (const [x, y] of [[-10.23, 15.4], [3.85, 15.4], [27.72, 16.15], [35.71, 16.6]]) {
    const z = floor(x, y);
    d.prism(brick, edge, rect(x, y, 0.26), z - 0.38, z + 1.6);
    d.prism(coping, edge, rect(x, y, 0.31), z + 1.58, z + 1.71);
  }
}

// Old St Stephen's. The nave and sanctuary are separate roofs. The
// upper windows are narrow lancets in plain sandstone, with no tower.
function chapel() {
  const id = "w23892775", sections = [], old = "#a78262", pale = "#d8bd98", dark = "#3a4040", slate = "#77767a";
  const add = (plan, base, top, wall, roofHeight, roofColor = wall, ridge) => sections.push({
    outline: plan.map(cathedral.point), ...(base && { base }), top, wall, windows: "none", roofColor,
    ...(roofHeight && { roof: "gable", roofHeight }), ...(ridge && { ridge }),
  });
  add(box(-26.35, -10.74, -33.4, -24.98), 0, 10.57, old, 3.88, slate);
  add(box(-10.94, -4.3, -32.41, -25.75), 0, 8.98, old, 3.32, slate, "short");
  add(box(-26.43, -10.72, -33.52, -24.86), 2.85, 3.07, pale);
  for (const e of both) {
    const y = e > 0 ? -25 : -33.4;
    for (const x of range(5, -24.36, -12.9)) {
      add(rect(x, y, 0.49, 0.14), 3.12, 5.84, pale, 0.68, pale, "short");
      add(rect(x, y, 0.31, 0.21), 3.29, 5.57, dark, 0.54, dark, "short");
    }
    for (const x of [-26.28, -10.91]) add(rect(x, y, 0.31, 0.38), 0, 6.81, old, 0.31, pale);
    add(rect(-7.52, e > 0 ? -25.75 : -32.39, 0.34, 0.15), 2.39, 4.96, dark, 0.64, dark, "short");
  }
  for (const x of [-26.3, -10.93]) {
    add(rect(x, -29.19, 0.16, 4.43), 6.51, 10.91, old, 4.15, pale, "short");
    add(rect(x, -29.19, 0.083), 10.68, 11.65, pale);
    add(rect(x, -29.19, 0.084, 0.33), 11.24, 11.41, pale);
  }
  add(rect(-26.33, -29.19, 0.15, 1.05), 0, 3.83, "#67483a", 1.04, "#67483a", "short");
  add(rect(-26.36, -29.19, 0.16, 1.37), 4.37, 8.52, pale, 1.31, pale, "short");
  for (const i of [-1, 0, 1]) {
    add(rect(-26.5, -29.19 + 0.81 * i, 0.14, 0.32), 4.62, i ? 7.47 : 8.15, dark, 0.73, dark, "short");
    add(rect(-4.3, -29.11 + 0.92 * i, 0.13, 0.29), 2.22, i ? 4.67 : 5.31, dark, 0.65, dark, "short");
  }
  add(rect(-4.31, -29.11, 0.12, 0.55), 6.03, 7.21, dark);
  const meta = { id, name: "St. Stephens Chapel", by,
    notes: "The plan follows OpenStreetMap and the two slate roofs follow the heritage register. Heights, stone colours and openings are estimated from photos.",
    shapeSources: ["https://www.openstreetmap.org/way/23892775", "https://qhr.detsi.qld.gov.au/asset/?slug=qld-600108-old-st-stephe-6d3851"] };
  const body = sections.map(q => JSON.stringify(q)).join(",\n    ");
  writeFileSync(join(process.env.DRAW_ONLY ? folder : join(place, "buildings"), id + ".json"),
    JSON.stringify(meta, null, 2).slice(0, -2) + ',\n  "sections": [\n    ' + body + '\n  ]\n}\n');
}

const sites = [
  ["fig-tree-reserve", "Fig Tree Reserve", "w140808872", figs, reserve,
    "The paths follow OpenStreetMap. The paving, planting bed, lamps and colours are estimated from photos and the heritage register."],
  ["st-stephens-grounds", "Saint Stephens Cathedral Grounds", "w23892791", cathedral, court,
    "The steps, chapel walk and side paths follow OpenStreetMap. The stone colours, levels, lawn, trellis and canopy are estimated from street photos."],
  ["albert-street-grounds", "Albert Street Uniting Church grounds", "w683644843", albert, (d, far) => churchGarden(d, far, albert.level),
    "The edges of the garden follow OpenStreetMap. The stone wall, sloping lawn and side steps are estimated from street photos."],
  ["customs-house-garden", "Customs House garden", "w683644800", customs, garden,
    "The street, paths and gate follow OpenStreetMap. The low stone wall, painted railings and colours are estimated from photos."],
];
if (wanted("chapel")) chapel();
for (const [id, name, building, site, draw, notes] of sites) {
  if (!wanted(id)) continue;
  const file = join(folder, id + ".glb"), plain = join(folder, id + "-far.glb");
  for (const far of [true, false]) {
    const d = london();
    await draw(d, far);
    d.turn(site.turn);
    writeFileSync(far ? plain : file, d.save());
  }
  if (!process.env.DRAW_ONLY) await addLandmark(place, file,
    { id, name, building, plain, at: site.at, by, source, license: "MIT", notes, land: true, open: true, paving: true, terrainFit: true }, console.log);
}

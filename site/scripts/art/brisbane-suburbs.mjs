// From the repository root, run node site/scripts/art/brisbane-suburbs.mjs FOLDER.
// Optionally name just the groups to draw after the folder. With DRAW_ONLY=1
// the drawings stay in the folder. Plans in metres from OpenStreetMap, rotated
// to follow the street or the principal axis of each group.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { arc, around, bays, box, grow, london, mix, side } from "./london-kit.mjs";

const [folder, ...only] = process.argv.slice(2);
if (!folder) throw new Error("Name a folder for the drawings");
const pick = key => !only.length || only.includes(key), draft = process.env.DRAW_ONLY;
const place = "places/au/brisbane", by = "jernejk";
const source = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/brisbane-suburbs.mjs";
const { PI, sin, cos, atan2, round } = Math;
const court = "601025-university-of-542614", show = "601709-brisbane-exhi-815c4e", gaol = "601033-boggo-road-ga-b32c82";
const registry = slug => slug.startsWith("https://") ? slug : "https://qhr.detsi.qld.gov.au/asset/?slug=qld-" + slug;
const osm = id => "https://www.openstreetmap.org/" + (id[0] === "r" ? "relation/" : "way/") + id.slice(1);
const stone = "#ceac85", sand = "#d7bc98", honey = "#c39b74", trim = "#e2d2b1", port = "#755544";
const red = "#a65b42", cream = "#f1e6c9", tin = "#8b969b", metal = "#586267", dark = "#35414a", tile = "#a9593d";
const both = [-1, 1], auto = { windows: "separate" };
const row = (n, a, b) => Array.from({ length: n }, (_, i) => mix(a, b, i / (n - 1)));
const rect = (x, y, a, b = a) => box(x - a, x + a, y - b, y + b);
const strip = (f, a, b, p, q) => [f.plan(a, p), f.plan(a, q), f.plan(b, q), f.plan(b, p)];
const roof = (roof, roofHeight, roofColor) => ({ roof, roofHeight, roofColor });
const slope = (rise, to, paint) => ({ ...roof("slope", rise, paint), slopeToward: (to + 360) % 360 });
const short = x => +x.toFixed(3);

function site(at, turn, ref) {
  const a = turn * PI / 180;
  const point = ([x, v]) => [at[0] + (x * sin(a) + v * cos(a)) / 111320,
    at[1] + (x * cos(a) - v * sin(a)) / (111320 * cos(27.469 * PI / 180))].map(q => +q.toFixed(7));
  function building(id, name, notes, draw, extra = []) {
    const sections = [], add = (plan, base, top, wall, opts = {}) => sections.push({
      outline: plan.map(point), ...(base && { base: short(base) }), top: short(top), wall, windows: "none", roofColor: wall, ...opts,
    });
    draw(add);
    const shapeSources = [osm(id), registry(ref), ...extra.map(osm)];
    const body = JSON.stringify({ id, name, by, notes, shapeSources }, null, 2).slice(0, -2);
    const parts = sections.map(q => JSON.stringify(q)).join(",\n    ");
    writeFileSync(join(draft ? folder : join(place, "buildings"), id + ".json"), body + ',\n  "sections": [\n    ' + parts + '\n  ]\n}\n');
  }
  return { building, point, at, turn };
}

// In the Great Court the long front is 239 m, with a central block about
// 18 m wide. Each of the eight sides has its own number of bays. The
// openings are left clear and the capitals and upper walls are plain.
// The map omits open shelters and draws some arenas as anonymous bowls.
// Keep the page of each covered walk or stand with its own outline on
// the ground plan. Only the paths and playing surfaces go into this mesh.
async function groundPlan(site, id, name, building, notes, areas, draw) {
  const read = file => JSON.parse(readFileSync(join(place, file + ".json")));
  const { center } = read("place"), scene = read("scene");
  const surface = groundFrom(scene.hills, true);
  const map = ([lat, lon]) => [(lon - center[1]) * 222640 * cos(center[0] * PI / 180), (lat - center[0]) * 222640];
  const base = groundFrom(scene.hills)(map(site.at));
  // Cut paving at the edges and diagonals of the terrain triangles.
  // Simplifying those edges lets parts of a sloping lawn come through.
  const corners = [], faces = new Map(), index = new Map(), origin = map(site.at);
  const { half, across } = scene.hills, step = 4 * half / (across - 1);
  function vertex(p, offset, level) {
    const y = level ? offset : surface(p) - base + offset;
    const q = [round((p[0] - origin[0]) * 5), round(y * 10), round((p[1] - origin[1]) * 5)];
    if (!index.has(q.join())) {
      index.set(q.join(), corners.length);
      corners.push(q);
    }
    return index.get(q.join());
  }
  function split(p, axis) {
    const marks = p.map(axis), low = Math.min(...marks), high = Math.max(...marks);
    const line = (Math.floor((low + 0.01) / step) + 1) * step;
    if (line >= high - 0.01) return [p];
    const left = [], right = [];
    for (const [i, q] of p.entries()) {
      const a = marks.at(i - 1) - line, b = marks[i] - line;
      if (a * b < 0) {
        const hit = q.map((x, j) => mix(p.at(i - 1)[j], x, a / (a - b)));
        left.push(hit);
        right.push(hit);
      }
      if (b <= 0) left.push(q);
      if (b >= 0) right.push(q);
    }
    return [left, ...split(right, axis)];
  }
  const folds = [p => p[0] + 2 * half, p => p[1] + 2 * half, p => p[0] - p[1]];
  function pave(colour, plan, lift = 0.16, level = false) {
    const ring = plan.map(q => map(site.point(q)));
    const list = level ? [ring] : folds.reduce((a, f) => a.flatMap(p => split(p, f)), [ring]);
    const hex = colour.split(" ").at(-1);
    if (!faces.has(hex)) faces.set(hex, [hex, "plain"]);
    for (const q of list) {
      const ids = q.map(p => vertex(p, lift, level));
      for (let i = 2; i < ids.length; i++) {
        const [a, b, c] = [ids[0], ids[i - 1], ids[i]].map(j => corners[j]);
        const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
        if (area > 0) faces.get(hex).push(ids[0], ids[i - 1], ids[i]);
      }
    }
  }
  draw(pave);
  const lots = Object.entries(areas);
  const m = { id, name, building, at: site.at, by, source, license: "MIT", notes, land: true, open: true, terrainFit: true,
    ...(lots.length && { replaces: Object.keys(areas).filter(k => k !== building),
      houses: lots.map(([building, plan]) => ({ building, outline: plan.map(site.point) })) }),
    corners: corners.flatMap((q, i) => i ? q.map((v, j) => v - corners[i - 1][j]) : q), faces: [...faces.values()] };
  if (draft) writeFileSync(join(folder, id + ".json"), JSON.stringify(m));
  else {
    saveModel(place, m);
    writeFileSync(join(place, "scene.json"), JSON.stringify(addToScene(scene, m, center)));
  }
}

async function greatCourt() {
  const campus = site([-27.496956, 153.013074], 16.5, court);
  const { building } = campus, floorPlans = [];
  const notes = "The walls and covered walks follow OpenStreetMap. The heights, stone colours and spacing of the columns are estimated from register photographs.";
  function walkway(add, a, b, n, floor, h = floor + 6.1, deep = 4) {
    const f = side(a, b), plan = (l, r, p, q) => strip(f, l, r, p, q);
    floorPlans.push([f, deep]);
    add(plan(-0.24, f.long + 0.24, -deep, 0.19), floor + 4.52, h, sand, { roofColor: tin });
    // Give the two long arcades beside the tower wider heads. The lower
    // courses step out over the columns, leaving the whole passage open.
    const front = f.long > 100;
    for (const u of row(n + 1, 0.12, f.long - 0.12)) {
      add(plan(u - 0.3, u + 0.3, -0.61, 0.08), 0, floor + 3.31, trim);
      add(plan(u - 0.57, u + 0.57, -0.66, 0.12), floor + 3.3, floor + (front ? 4.06 : 4.56), stone);
      if (front) add(plan(u - 0.99, u + 0.99, -0.67, 0.17), floor + 4.05, floor + 4.54, sand);
    }
    if (h > floor + 8) {
      for (const u of bays(1, f.long - 1, n - 1)) add(plan(u - 0.61, u + 0.61, 0.07, 0.27), floor + 6.13, h - 1.64, dark, { windows: "glass" });
      add(plan(-0.08, f.long + 0.08, -deep, 0.42), h - 1.42, h - 1.19, trim);
    }
  }
  const wing = (add, plan, h, cap = 1.34) => {
    add(plan, 0, h - cap, sand, auto);
    add(grow(plan, 0.14), h - cap, h, stone, { roofColor: tin });
  };
  building("w236495065", "Forgan Smith Building", "The wings, tower and entrances follow OpenStreetMap. The height, window groups, colours and cloister bays are estimated from register photographs.", add => {
    wing(add, box(-119.67, -7.9, -4.33, 11.53), 12.68);
    wing(add, box(10, 119.6, -7.65, 11.56), 12.75);
    walkway(add, [10, -11.35], [119.56, -11.35], 27, 0, 12.69);
    add(box(-116, -12, -3.9, 10.96), 12.65, 14.3, tin, roof("gable", 1.34, tin));
    add(box(13, 116.7, -10.88, 11.07), 12.72, 13.73, tin, roof("gable", 0.93, "#9caaab"));
    // The two wing entrances and the recessed main entrance on the lawn.
    for (const x of [-64.38, 64.4]) {
      add(rect(x, 11.26, 4.27, 0.96), 0, 13.58, stone);
      add(rect(x, 12.29, 2.29, 0.19), 0.74, 4.77, port);
      for (const dx of [-1.46, 0, 1.46]) add(rect(x + dx, 12.21, 0.44, 0.18), 6.55, 10.77, dark);
      for (let j = 0; j < 5; j++) add(rect(x, 12.31 + 0.44 * j, 4.16, 0.29), 0, 0.96 - 0.17 * j, "#ac9a88");
    }
    const tower = box(-8.04, 10.03, -9.62, 11.93);
    add(tower, 0, 27.94, stone);
    for (const s of both) {
      const y = s === 1 ? 11.92 : -9.61;
      for (const [x, w] of [[-6.47, 1.52], [-2.14, 0.67], [4.15, 0.67], [8.51, 1.5]]) {
        add(rect(x, y, w, 0.48), 0, 28.47, sand);
      }
      for (const x of [-4.31, -3.01, -0.41, 1, 2.41, 5.01, 6.31]) {
        add(rect(x, y, 0.46, 0.18), 5.3, 25.72, dark, { windows: "glass" });
      }
      for (const z of row(5, 8.36, 22.37)) add(rect(1, y, 6.14, 0.34), z, z + 1.38, stone);
      add(rect(1, y, 3.04, 0.63), 0, 5.34, trim);
      add(rect(1, y + 0.64 * s, 2.52, 0.15), 0, 3.93, port);
      add(rect(1, y, 6.7, 0.46), 25.65, 26.24, honey);
      for (const v of [-1, 1]) add(rect(1 + s * 9.03, 1.15 + v * 5.32, 0.17, 1.62), 3.1, 24.4, stone, auto);
    }
    add(grow(tower, 0.13), 27.87, 28.55, sand, { roofColor: metal });
    add(rect(1, 1, 2.3, 3.12), 28.45, 30.72, trim);
    for (const x of [-6.2, 1, 8.2]) add(rect(x, 10.7, 0.1), 28.31, 33.43, metal);
    for (let j = 0; j < 8; j++) add(rect(1, 12.83 + 0.41 * j, 5.13, 0.24), 0, 1.22 - 0.16 * j, "#ac9a88");
  });
  building("w1360537908", "Forgan Smith west arcade", notes, add => {
    walkway(add, [-119.7, -8.28], [-8, -8.28], 28, 0.07, 12.44, 4.04);
  });
  building("w303437295", "Michie Building", notes, add => {
    wing(add, box(-139.49, -119.6, -30.14, 27.22), 28.75);
    add(box(-139.8, -119.27, -30.49, 27.55), 5.5, 5.87, trim);
    for (const y of [-25, -17.02, -9.04, -1.06, 6.92, 14.9, 22.88]) add(rect(-119.67, y, 0.5, 0.63), 0, 27.78, stone);
  });
  building("r4040716", "Michie Building", notes, add => {
    wing(add, box(-145.42, -139.05, -29.72, 17.32), 12.39);
    add(box(-141.31, -132, -4, 7.23), 0, 29.99, stone);
  });
  building("w24258128", "Duhig Tower", notes, add => {
    wing(add, box(119.62, 149.3, -17.28, 11.59), 26.43);
    wing(add, box(126.96, 149.29, 11.4, 23.78), 12.4);
    add(box(149.2, 154.5, -9.2, 11.17), 0, 14.3, sand, auto);
    for (const x of row(8, 120.51, 148.44)) add(rect(x, -17.31, 0.42, 0.61), 0, 25.1, stone);
  });
  building("r13403753", "Steele Building", notes, add => {
    wing(add, [[80.6, -103.1], [109.2, -120.04], [116.88, -107.3], [104.1, -99.3], [110.35, -88.79],
      [141.75, -108.73], [159.8, -85.5], [145.14, -75.06], [158.8, -71.91], [120, -47.7], [117.94, -46.21]], 12.1);
    walkway(add, [115.2, -44.56], [80.46, -103.26], 16, 0.31, 11.9);
  });
  building("r4156809", "Goddard Building", notes, add => {
    wing(add, [[-162.53, -72.32], [-125.05, -133.33], [-81.8, -105.54], [-117.44, -43.71]], 12.19);
    wing(add, [[-150.77, -65.43], [-112.73, -125.55], [-81.9, -105.48], [-117.2, -43.19]], 17.27);
    add(box(-131.5, -114, -92.76, -83.47), 17.26, 19.78, tin);
    walkway(add, [-78.4, -103], [-115.51, -39.2], 18, 0.8, 12.49);
  });
  for (const [id, name, a, b] of [["w23730755", "Parnell Building", -54.4, -8.76], ["w24281043", "Richards Building", 11.88, 56.82]]) {
    building(id, name, notes, add => {
      wing(add, box(a, b, -142.49, -126.9), 11.87);
      wing(add, a < 0 ? box(a, b, -166, -142.4) : box(a, 28, -157.16, -142.4), 10.4);
      walkway(add, [b, -123.1], [a, -123.1], 11, 0.08, 11.86);
    });
  }
  const courtPlan = [[-115.51, -8.28], [10, -9.68], [119.5, -11.35], [121.55, -17.28],
    [121.55, -34.26], [115.2, -44.56], [80.46, -103.26], [71.09, -118.3],
    [56.82, -123.1], [-54.4, -123.1], [-69.47, -117.2], [-78.4, -103], [-115.51, -39.2]];
  const areas = { w64165430: courtPlan };
  function link(id, side, plan, bays, outside) {
    areas[id] = plan.concat(outside);
    building(id, "Great Court " + side + " walk", notes, add => {
      for (const [i, n] of bays.entries()) walkway(add, plan[i], plan[i + 1], n, 0.08);
    });
  }
  link("w64165432", "north-east", courtPlan.slice(3, 6), [4, 3], [[118, -46.2], [127, -34.4], [127.2, -17.5]]);
  link("w64165426", "south-east", courtPlan.slice(6, 9), [4, 4], [[56.7, -127.2], [74.8, -120.7], [83.8, -105.3]]);
  link("w64165427", "south", [[11.88, -123.1], [-8.76, -123.1]], [5], [[-8.5, -127.1], [11.8, -127.6]]);
  link("w64165429", "south-west", courtPlan.slice(9, 12), [4, 4], [[-81.7, -105.3], [-72.6, -120.9], [-54.5, -127.4]]);
  link("w64165428", "north-west", [courtPlan.at(-1), courtPlan[0]], [8], [[-119.7, -8.4], [-120.7, -41.8]]);
  await groundPlan(campus, "great-court", "Great Court", "w64165430",
    "The paved cloister follows OpenStreetMap around the lawn. The widths and stone colour are estimates from photos.", areas, pave => {
      for (const [f, deep] of floorPlans) {
        const n = Math.ceil(f.long / 5);
        for (let j = 0; j < n; j++) pave("stone #b7a993", strip(f, f.long * j / n, f.long * (j + 1) / n, -deep, 0.51));
      }
    });
}

if (pick("court")) await greatCourt();

// St Brigid's on Red Hill. The entrance is at the high, north end.
// A long series of tall blind arches between buttresses takes the place
// of towers. Keep the chancel, porch and the two stair turrets distinct.
function redHill(d, far) {
  const { k } = d, wall = "brick #ac5b3c", inner = "brick #994c34", buff = "stone #d7be97";
  const slate = "slate #85452f", clay = "brick #bf6743", glass = "glass #3d4246", wood = "paint #633d32";
  const nave = box(-9.48, 8.11, -17.63, 22.74), [south, east, north, west] = around(nave);
  function hood(f, u, z, r, e) {
    k.hoop(inner, f, [u, z - r], [[r + 0.32, e], [r + 0.32, e + 0.08], [r, e + 0.08], [r, e - 0.06]], 18, 0, 0.5);
    for (let i = 0; i <= 6; i++) {
      const t = i * 0.146 + 0.039;
      k.hoop(buff, f, [u, z - r], [[r + 0.31, e + 0.09], [r, e + 0.09]], 2, t / 2, (t + 0.046) / 2);
    }
  }
  const arch = (u, r, y0, y1, deep) => ({ u0: u - r, u1: u + r, y0, y1, deep, arch: true });
  const window = (f, u, z, w, h, e, m = glass) => {
    const r = w / 2;
    k.slab(m, f, [[u - r, z], [u + r, z], ...arc([u, z + h - r], r, 0, 180, 7)], e - 0.04, e);
    if (w > 1) k.block(wall, f, u - 0.06, u + 0.06, z, z + h, e, e + 0.08);
  };
  for (const f of [east, west]) {
    const n = 9, half = f.long / n / 2, centres = bays(0, f.long, n);
    k.pane(inner, f, 0, f.long, -5.71, 20.1, 0);
    if (!far) {
      const holes = centres.map(u => arch(u, half - 0.36, 4.6, 18.18, 0.82));
      k.wall(wall, f, 0, f.long, -5.6, 20.04, 0.84, holes);
      for (const u of centres) {
        hood(f, u, 18.18, half - 0.36, 0.84);
        window(f, u, 4.63, 1.58, 3.93, 0.05);
        window(f, u, 11.1, 0.54, 4.88, 0.05);
        k.block(wood, f, u - 1.54, u + 1.54, 3.98, 4.65, 0.83, 1.53);
        k.row(wood, f, u - 1.52, u + 1.52, 0.21, 0.075, 4.56, 5.6, 1.4, 1.53);
        k.block(wood, f, u - 1.55, u + 1.55, 5.54, 5.68, 1.37, 1.58);
        d.roof(slate, [...f.plan(u - 1.78, 0), 8.75], [...f.plan(u + 1.78, 0), 8.75],
          [...f.plan(u + 1.78, 1.74), 7.49], [...f.plan(u - 1.78, 1.74), 7.49]);
      }
    }
    for (const u of row(n + 1, 0.24, f.long - 0.24)) {
      const pier = strip(f, u - 0.34, u + 0.34, -0.24, 1.23);
      d.prism(wall, buff, pier, -5, 20.98);
      if (!far) {
        d.curb(wall, f, u - 0.42, u + 0.42, -5.2, 9.06, 1.22, 1.71);
        d.curb(buff, f, u - 0.43, u + 0.43, 9.01, 9.49, 1.21, 1.73);
        d.curb(buff, f, u - 0.38, u + 0.38, 20.77, 21.24, -0.24, 1.31);
      }
    }
  }
  d.ridged(slate, -9.5, 8.12, -17.66, 22.76, 19.4, 22.59, { wall, along: "v", cap: clay });
  for (const f of [north, south]) {
    const u = f.long / 2;
    k.pane(inner, f, 0, f.long, -5.2, 19.86, 0);
    if (!far) {
      const holes = [arch(u, 3.03, 10, 19.66, 0.87), ...both.map(e => arch(u + e * 5.88, 2.12, 4, 17.07, 0.87))];
      k.wall(wall, f, 0, f.long, -5.1, 19.86, 0.89, holes);
      for (const h of holes) hood(f, (h.u0 + h.u1) / 2, h.y1, (h.u1 - h.u0) / 2, 0.89);
      for (const e of both) {
        window(f, u + e * 5.88, 11.43, 0.62, 4.1, 0.08);
        window(f, u + e * 5.88, 2.87, 0.46, 2.39, 0.94);
        window(f, u + e * 1.36, 12.17, 0.63, 4.89, 0.07);
      }
      window(f, u, 12.16, 0.76, 6.04, 0.08);
      window(f, u, 1.43, 2.27, 4.42, 0.91, wood);
    }
    for (const e of both) {
      const x = u + e * 3.42;
      d.curb(wall, f, x - 0.43, x + 0.43, -5.1, 20.86, -0.2, 1.36);
      d.curb(buff, f, x - 0.44, x + 0.44, 20.69, 21.1, -0.23, 1.39);
    }
    d.curb(wall, f, u - 0.34, u + 0.34, 21.89, 23.4, -0.3, 0.31);
    d.bar(buff, [...f.plan(u), 23.1], [...f.plan(u), 24.48], 0.15);
    d.bar(buff, [...f.plan(u - 0.44), 23.98], [...f.plan(u + 0.44), 23.98], 0.14);
  }
  // Polygonal south end above the fall to Cambridge Street.
  const apse = [[-8.1, -17.38], [-6.14, -26.39], [0.85, -27.27], [5.03, -22.46], [5.11, -17.4]];
  d.prism(wall, slate, apse, -5, 18.9);
  d.slopes(slate, grow(apse, 0.12), 18.9, apse.map(([x, y]) => [x * 0.08 - 0.66, mix(-17.59, y, 0.05)]), 22.18);
  for (const f of around(apse).slice(0, 4)) {
    d.curb(wall, f, -0.22, 0.51, -5, 19.68, -0.38, 0.62);
    d.curb(buff, f, -0.23, 0.52, 19.61, 19.97, -0.38, 0.64);
    if (!far) for (const x of bays(0.77, f.long, 3)) window(f, x, 7.27, 0.5, 7.91, 0.07);
  }
  for (const [x, y, w, h] of [[-13.24, -14.76, 4.23, 3.36], [12.48, -12.83, 4.97, 2.28]]) {
    const plan = rect(x, y, w, h);
    d.prism(wall, slate, plan, -5, 4.12);
    d.ridged(slate, x - w, x + w, y - h, y + h, 4.05, 6.29, { hip: 2.26, over: 0.28 });
    if (!far) for (const f of around(plan)) for (const u of bays(0, f.long, 3)) window(f, u, -0.38, 0.75, 2.79, 0.1);
  }
  for (const e of both) {
    const x = e * 9.07 - 0.55, y = 19.47;
    k.turned(wall, x, y, [[2.6, -4.1], [2.6, 9.75]], 8);
    k.turned(slate, x, y, [[2.96, 9.72], [0.1, 12.86]], 8);
    if (!far) for (const f of around(arc([x, y], 2.61, 0, 360, 8).slice(0, -1))) {
      window(f, f.long / 2, 7.37, 0.82, 2.02, 0.05);
      k.block(buff, f, 0.03, f.long - 0.03, 6.91, 7.22, 0, 0.11);
    }
  }
  const porch = [[3.05, 22.45], [2.29, 25.63], [-0.56, 27.43], [-3.69, 25.12], [-4.24, 22.45]];
  d.prism(wall, buff, porch, -1.24, 2.43);
  for (const f of around(porch).slice(0, 4)) {
    const r = f.long * 0.31;
    k.wall(wall, f, 0, f.long, 2.42, 9.74, 0, [{ ...arch(f.long / 2, r, 2.42, 7.28, 0.8), open: true }]);
    if (!far) {
      hood(f, f.long / 2, 7.28, r, 0);
      window(f, f.long / 2, 8.33, 0.42, 1.25, 0.08);
      k.block(buff, f, 0, 0.51, 5.82, 6.14, -0.14, 0.12);
    }
  }
  d.prism(wall, slate, porch, 9.7, 10.28);
  d.slopes(clay, grow(porch, 0.41), 10.19, porch.map(([x, y]) => [x * 0.07 - 0.55, mix(23.42, y, 0.08)]), 13.27);
}

async function brigid() {
  const id = "st-brigids-red-hill", file = join(folder, id + ".glb"), plain = join(folder, id + "-far.glb");
  for (const far of [true, false]) {
    const d = london();
    redHill(d, far);
    d.turn(-9.2);
    writeFileSync(far ? plain : file, d.save());
  }
  if (!draft) await addLandmark(place, file, { id, plain, name: "St Brigid's", building: "w552016190", by, source, license: "MIT",
    at: [-27.457546, 153.010706], terrainFit: true,
    notes: "The plan and hillside follow OpenStreetMap and the map terrain. The brick arches, buttresses, pitched roofs, colours and heights are estimated from register photos." }, console.log);
}

if (pick("red-hill")) await brigid();

// Brisbane Exhibition Grounds. The two ends of the show ring have
// different radii. The John McDonald stand is on the north-west straight.
async function exhibition() {
  const ring = site([-27.450224, 153.032566], 0, show), { building } = ring;
  const pitch = [[-37.4, 40.8], [-18.6, 57.3], [-10.3, 63.7], [1.8, 69.2], [15.3, 71.9], [29.9, 71.5],
    [43.4, 67.9], [55, 61.7], [65.4, 52.5], [73.4, 40.1], [77.7, 26], [77.7, 10.6], [74, -4.7],
    [67.8, -15.7], [62.7, -20.8], [50.9, -29], [38.8, -35.6], [14.8, -45.8], [1.6, -48.6],
    [-12.9, -47.8], [-26.1, -43.1], [-37.6, -35.1], [-46.8, -23.7], [-52.5, -10.2], [-54.1, 4.2],
    [-51.6, 18.5], [-44.1, 33.3]].reverse();
  const eastern = [[84.4, -13.5], [90.4, -17.3], [91.4, -26.9], [97.1, -19.9], [103.2, -0.2], [104.6, 21.3],
    [101.1, 47.2], [96.1, 47.9], [98, 33.7], [88.9, 29.7], [90.6, 13.8], [88.6, -0.7]];
  const southern = [[-35.7, -51], [-46, -56.5], [-33.3, -63.8], [-16.5, -69.3], [-11, -64.1], [7.1, -63.9],
    [21.1, -60.2], [60.5, -41.2], [58.5, -37.2], [19.4, -56], [-0.2, -60.5], [-19.8, -58.2]];
  await groundPlan(ring, "ekka-show-ring", "Main Arena", "w418527099",
    "The outline of the lawn is from OpenStreetMap. The gravel track, rails and colours are estimated from the register photos.",
    { w418527099: pitch, w624554749: eastern, w1507478236: southern }, pave => {
      const track = grow(pitch, 8.73), centre = [12.3, 12.1];
      for (const [i, p] of pitch.entries()) {
        const prev = pitch.at(i - 1), t = track[i], before = track.at(i - 1);
        const mid = (p, a) => p.map((q, j) => mix(centre[j], q, a));
        for (const a of [0, 0.5, 0.75]) {
          const end = a ? a + 0.25 : 0.5;
          pave("lawn #688348", [mid(prev, a), mid(prev, end), mid(p, end), mid(p, a)]);
        }
        pave("stone #c6ad87", [prev, before, t, p]);
        pave("paint #ece5d9", [prev.map((q, j) => mix(q, before[j], 0.95)), before, t, p.map((q, j) => mix(q, t[j], 0.95))], 0.18);
      }
    });

  const brick = "#904733", board = "#968273", iron = "#68756c", zinc = "#bdab82";
  const notes = "The stand follows OpenStreetMap. The roof, seating tiers, heights and colours are estimated from the heritage register and its photos.";
  function stand(id, name, a, b, deep, h, bays, cover, roofKind) {
    const f = side(a, b), L = f.long, plan = (x, y, p, q) => strip(f, x, y, p, q);
    const clock = roofKind === "clock", dormers = roofKind === "dormers";
    building(id, name, notes, add => {
      add(plan(0, L, -deep, 0), 0, 2.79, brick, auto);
      add(plan(0, L, -deep, 0.27), 2.78, 3.11, cream);
      add(plan(0, L, -deep, 0), 3.11, 3.59, board);
      add(plan(0, L, -deep, -deep + 1.37), 3.53, h, brick);
      const rows = 11;
      for (let i = 1; i <= rows; i++) {
        const v = d => (1.42 - deep) * d / (rows + 1);
        const to = t => mix(3.54, h - 3.38, t / rows);
        add(plan(0, L, v(i + 1), v(i)), 3.55, to(i), cover === zinc ? board : "#a1a097");
        if (i < rows) add(plan(0, L, v(i) - 0.18, v(i)), to(i), to(i) + 0.24, metal);
      }
      for (const x of row(bays + 1, 0.53, L - 0.53)) {
        add(plan(x - 0.17, x + 0.17, -1.39, -0.98), 3.06, h + 0.12, cream);
        add(plan(x - 0.17, x + 0.17, -deep + 0.34, -1.14), h - 0.78, h + 0.24, iron);
      }
      add(plan(0, L, -1.51, -0.86), h - 0.54, h, brick);
      const top = plan(-0.78, L + 0.78, -deep - 0.63, 0.15);
      if (clock) {
        add(top, h - 0.04, h + 5.29, zinc, roof("gable", 5, zinc));
        const spot = f.plan(L / 2, -deep / 2), z = h + 4.86;
        add(rect(...spot, 2.21), z - 1.94, z + 4.46, "#d3bb8f");
        add(rect(...spot, 2.45), z + 1.01, z + 1.32, cream);
        for (const wall of around(rect(...spot, 2.21))) {
          for (const [w, base, top] of [[0.73, 1.69, 1.96], [1.05, 1.96, 3.53], [0.73, 3.53, 3.8]]) {
            add(strip(wall, 2.21 - w, 2.21 + w, -0.04, 0.09), z + base, z + top, cream, { windows: "lit" });
          }
          add(strip(wall, 2.115, 2.285, 0.03, 0.22), z + 2.66, z + 3.54, dark);
          add(strip(wall, 2.21, 2.86, 0.08, 0.17), z + 2.66, z + 2.84, dark);
        }
        add(rect(...spot, 2.52), z + 4.4, z + 4.89, cream);
        add(arc(spot, 2.53, 0, 315, 7), z + 4.87, z + 7.92, zinc, roof("dome", 2.91, zinc));
        add(rect(...spot, 0.1), z + 7.51, z + 10.48, cream);
      } else {
        const pitch = dormers ? 3.49 : 1.82;
        add(top, h - 0.12, h + pitch + 0.18, cover, slope(pitch, atan2(...f.out) * 180 / PI, cover));
        if (dormers) for (const x of row(5, 4.32, L - 4.32)) {
          add(plan(x - 1.36, x + 1.36, -10.91, -5.13), h + 0.84, h + 3.68, brick, roof("gable", 1.19, cover));
          add(plan(x - 0.67, x + 0.67, -5.29, -5.04), h + 1.18, h + 2.34, dark);
        }
      }
    });
  }
  stand("w624554746", "John McDonald Stand", [-70.6, 32.3], [-18.3, 80.1], 18.4, 12.67, 9, zinc, "clock");
  stand("w624554748", "RNA Members Stand", [-77.7, 1.7], [-71.8, 25.7], 16.81, 9.74, 3, iron);
  stand("w624554747", "Ernest Baynes Stand", [-61.7, -44.7], [-82.4, -5.1], 23.6, 11.4, 6, iron, "dormers");
  function seating(id, name, inside, outside, n, rise) {
    building(id, name, notes, add => {
      const course = t => inside.map((p, i) => p.map((q, j) => mix(q, outside[i][j], t)));
      for (let j = 0; j < n; j++) {
        const shape = [...course(j / n), ...course((j + 1) / n).reverse()];
        add(shape, 0, 0.45 + rise * (j + 1) / n, j % 2 ? "#b5b3ac" : "#9a9e9f");
      }
    });
  }
  seating("w624554750", "Machinery Hill", [[7.3, 82.2], [27.1, 82.4], [44.5, 78.6], [62.4, 69.1], [76.3, 55.7], [84.6, 42]],
    [[3.3, 104.9], [30.1, 110.3], [57.3, 108.1], [80.4, 95.73], [101.3, 76.3], [113.3, 56.8]], 13, 6.81);
  seating("w1487529290", "Northern terraces", [[-14.3, 74.5], [-7.4, 78.3], [1.6, 81.1]], [[-24, 89.7], [-13.8, 95.2], [-2.7, 98.5]], 8, 4.04);
  seating("w624554749", "Eastern terraces", [[84.4, -13.5], [89.8, 5], [90.5, 20.4], [88.9, 29.7]], [[97.1, -19.9], [103.2, -0.2], [104.6, 21.3], [102.8, 34.1]], 7, 3.87);
  seating("w1507478236", "Southern terraces", [[-35.7, -51], [-19.8, -58.2], [-0.2, -60.5], [19.4, -56], [58.5, -37.2]],
    [[-46, -56.5], [-22.6, -67.8], [0, -64.5], [21.1, -60.2], [60.5, -41.2]], 4, 1.94);
  const corner = side([-57.38, -60.01], [-64.7, -46.3]), plan = (a, b, p, q) => strip(corner, a, b, p, q);
  building("w715386954", "The Governor's Pavilion", "The plan is from OpenStreetMap. The terraces, brick walls, corner tower and colours are estimated from photographs of the stands.", add => {
    add(plan(0, 15.62, -20.24, 0), 0, 3.3, brick, auto);
    add(plan(0, 15.62, -20.24, -5.95), 3.25, 12.11, brick, auto);
    add(plan(-0.41, 16.03, -20.64, -5.55), 12, 14.3, tile, roof("pointed", 2.14, tile));
    add(plan(0, 4.2, -9.2, -5), 0, 16.05, sand, auto);
    add(plan(-0.39, 4.62, -9.58, -4.66), 15.9, 17.73, tile, roof("pointed", 1.59, tile));
    for (let j = 0; j < 4; j++) add(plan(0, 15.62, -1.5 * (j + 1), -1.5 * j), 3.29, 3.95 + j * 0.76, board);
    add(plan(-0.16, 15.8, -6, 0), 7.8, 8.7, iron, slope(0.77, 62, iron));
    for (const x of row(5, 0.27, 15.33)) add(plan(x - 0.16, x + 0.16, -0.69, -0.38), 3.38, 7.85, cream);
  });
  building("w1388103231", "Show ring pavilion", "The footprint is from OpenStreetMap. Roof height and terracotta colour are estimated from a register photo.", add => {
    add(plan(-10.41, -0.02, -15.36, -0.87), 0, 5.48, "#be7c64", auto);
    add(plan(-10.83, 0.13, -15.78, -0.44), 5.41, 8.51, tile, roof("pointed", 2.91, tile));
  });
}

if (pick("ekka")) await exhibition();

// At Boggo Road the two rows of offices lead to a six-sided parade ground.
// The east block was a workshop. The other two face it at forty-five degrees.
async function boggo() {
  const prison = site([-27.4951487, 153.0286957], -10.6, gaol), { building } = prison;
  const ferric = "#aa6549", band = "#deb991", roofTin = "#a4aaac", reveal = "#503d35";
  const perimeter = [[-37.2, -40.4], [-36, -43.2], [-33.5, -44.8], [22.6, -44.6], [27.8, -41.6], [30.2, -35.6],
    [29.2, 28.2], [-28.5, 28.9], [-33.1, 27.3], [-36.3, 23.2]];
  const plan = [...perimeter.slice(0, 6), [34, 28.3], [8.1, 36.4], [8.1, 43.2], [-13.2, 43.3], [-13.5, 34.8], ...perimeter.slice(7)];
  await groundPlan(prison, "boggo-road-gaol", "Boggo Road Gaol", "r22798856",
    "The perimeter and yards follow OpenStreetMap. The paving and lawn are estimated from the register description and photos.",
    { r22798856: plan, w1563719295: perimeter, w1002265564: box(-6.8, -2.4, -10.4, -5) }, pave => {
      const path = "stone #b7ac97";
      pave("lawn #72814b", box(-13.74, 4.58, -13, 5.36));
      pave(path, box(-5.4, -3.64, -20, 5.35), 0.34);
      for (const s of both) pave(path, strip(side([-4.52, -7.5], [-4.52 + 5.31 * s, -13.18]), 0, 8, -0.54, 0.54), 0.24);
      pave(path, box(-8.96, 0.1, 5.3, 28.5), 0.18);
      pave(path, box(-4.65, 4.63, -3.8, -2.33), 0.22);
    });
  building("w1563719295", "Boggo Road Gaol perimeter wall",
    "The register gives about 6 m for the brick wall. The corners follow OpenStreetMap, with the tower height and colours estimated from register photos.", add => {
      for (const f of around(perimeter)) {
        add(strip(f, -0.13, f.long + 0.13, -0.51, 0.51), 0, 5.92, ferric);
        add(strip(f, -0.18, f.long + 0.18, -0.58, 0.58), 5.89, 6.09, "#aca398");
        for (const u of bays(0, f.long, round(f.long / 5.93))) add(strip(f, u - 0.25, u + 0.25, 0.47, 0.72), 2.63, 5.95, red);
      }
      const tower = r => arc([-35.1, -42.98], r, 0, 315, 7);
      add(tower(2.82), 0, 6.64, ferric);
      add(tower(3.09), 6.47, 6.79, cream);
      add(tower(2.95), 6.79, 9.26, cream, { windows: "bands" });
      add(tower(3.51), 9.24, 11.46, roofTin, roof("pointed", 2.04, roofTin));
    });
  const notes = "The plan is from OpenStreetMap. The gables, bands of cream brick, colour and height are estimated from the heritage register and its photos.";
  building("w1563719294", "Boggo Road Gaol gatehouse", notes, add => {
    add(box(-17.47, 10, 28.52, 33.4), 0, 8.87, ferric, auto);
    add(box(-13.92, 6.16, 32.94, 42.49), 0, 8.85, ferric, { roofColor: roofTin });
    add(box(-5.86, -0.89, 40, 42.63), 0, 9.32, ferric);
    add(box(-5.41, -1.28, 42.62, 42.77), 0, 5.38, "#354c44");
    for (const [w, z, h] of [[1.96, 5.38, 6.07], [1.54, 6.07, 6.6], [0.98, 6.6, 6.91]]) add(rect(-3.35, 42.61, w, 0.13), z, h, dark);
    for (const x of [-9.8, 2.59]) {
      add(rect(x, 39.37, 3.38, 4.6), 0, 10.72, ferric, roof("gable", 2.2, roofTin));
      for (const z of [0.61, 1.46, 2.31, 3.16, 4.21]) add(rect(x, 43.96, 3.41, 0.095), z, z + 0.25, band);
      for (const z of [1.61, 5.94]) {
        add(rect(x, 44.02, 1.73, 0.15), z, z + 1.94, reveal, { windows: "glass" });
        add(rect(x, 44.44, 2.01, 0.65), z + 1.76, z + 2.19, roofTin, slope(0.36, 10.6, roofTin));
        for (const s of both) add(rect(x + s * 0.56, 44.1, 0.08, 0.14), z, z + 1.96, band);
      }
    }
  });
  for (const [id, letter, a, b] of [
    ["w1002265561", "D", [4.6, -3.03], [23.31, -2.68]],
    ["w1002265565", "E", [1.05, -17.9], [13.8, -30.8]],
    ["w1002265560", "F", [-12.1, -17.45], [-25.35, -29.95]],
  ]) {
    const f = side(a, b), plan = (u, v, p, q) => strip(f, u, v, p, q);
    building(id, "Boggo Road Gaol cell block " + letter, notes, add => {
      add(plan(0, f.long, -6.49, 6.49), 0, 11.58, ferric);
      add(plan(-0.18, f.long + 0.23, -6.87, 6.87), 11.53, 14.62, ferric, roof("gable", 2.98, roofTin));
      for (const z of [1.1, 2.1, 3.1, 4.18, 7.71, 11.24]) add(plan(-0.13, f.long + 0.14, -6.58, 6.58), z, z + 0.22, band);
      for (const z of [0.44, 4.49, 8.05]) {
        add(plan(-0.21, -0.09, -1.59, 1.59), z, z + 2.81, reveal);
        for (const s of both) {
          add(plan(-0.33, 0.05, 1.55 * s - 0.19, 1.55 * s + 0.19), z, z + 3.18, band);
          add(plan(-0.26, 0, 0.66 * s - 0.09, 0.66 * s + 0.09), z, z + 2.84, band);
          add(plan(0.78, f.long - 0.83, 6.46 * s - 0.13, 6.46 * s + 0.13), z + 1.59, z + 2.85, dark);
        }
      }
      add(plan(-0.22, 0.01, -0.9, 0.9), 11.32, 12.47, reveal);
      for (const s of both) for (const u of row(7, 2.36, f.long - 2.36)) {
        add(plan(u - 0.24, u + 0.24, 6.47 * s - 0.19, 6.47 * s + 0.19), 0, 11.18, ferric);
      }
    });
  }
  building("w1002265563", "Boggo Road Gaol hospital and offices", notes, add => {
    add(box(-20, -9.12, 6.08, 24.86), 0, 7.62, ferric, auto);
    add(box(-20.33, -8.79, 5.76, 25.14), 7.56, 10.23, roofTin, roof("pointed", 2.61, roofTin));
    add(box(-23.37, -19.91, 18.21, 24.75), 0, 5.2, ferric, roof("gable", 1.15, roofTin));
    add(box(-9.3, -7.1, 6.08, 24.86), 3.35, 4.39, roofTin, slope(0.94, 100.6, roofTin));
    for (const y of row(6, 6.4, 24.54)) add(rect(-7.35, y, 0.11), 0, 3.59, cream);
  });
  building("w1002265566", "Boggo Road Gaol kitchen and laundry", notes, add => {
    for (const plan of [box(0.04, 18.67, 5.57, 24.72), box(18.64, 24.57, 5.71, 11.97), box(18.62, 24.79, 17.83, 24.88)]) {
      add(plan, 0, 4.3, ferric, auto);
      add(grow(plan, 0.29), 4.26, 6.77, roofTin, roof("pointed", 2.39, roofTin));
    }
    add(box(-2.12, 0.31, 5.58, 24.69), 3.2, 4.17, roofTin, slope(0.89, 280.6, roofTin));
    for (const y of row(6, 5.8, 24.43)) add(rect(-1.93, y, 0.11), 0, 3.49, cream);
  });
  building("w1002265564", "Boggo Road Gaol parade ground shelter",
    "The shelter is on the mapped roof. The column spacing, height and colour are estimated from the register photos.", add => {
      for (const x of [-6.65, -2.59]) for (const y of [-10.12, -5.31]) add(rect(x, y, 0.14), 0, 3.29, metal);
      add(box(-7.24, -1.95, -10.79, -4.68), 3.15, 4.63, honey, roof("pointed", 1.36, honey));
    });
}

if (pick("boggo")) await boggo();

// The centre court is a stadium in OpenStreetMap, so the base map gives it
// an anonymous bowl. The painted playing surface replaces that bowl, with
// the stadium outline kept separately for the simple stands and roof.
async function tennis() {
  const tennisCentre = "https://stadiums.qld.gov.au/venues/queenslandtenniscentre";
  const arena = site([-27.5253504, 153.0075521], -1.7, tennisCentre);
  const north = box(-44.26, 44.69, -45.87, 48.22), playing = box(-13.22, 13.22, -22.48, 22.48);
  await groundPlan(arena, "tennyson-centre-court", "Queensland Tennis Centre", "w517533462",
    "The court follows the orientation of the mapped arena. The blue playing surface is level above the sloping ground. Its position and colours are estimated from photos.",
    { w517533462: playing, w29256445: north }, pave => {
      pave("#426b96", playing, 1.92, true);
      pave("#3974a8", box(-5.48, 5.48, -11.89, 11.89), 2, true);
      for (const x of [-5.48, -4.12, 4.12, 5.48]) pave(cream, rect(x, 0, 0.085, 11.98), 2.09, true);
      for (const y of [-11.89, -6.41, 6.41, 11.89]) pave(cream, rect(0, y, 11 < Math.abs(y) ? 5.55 : 4.14, 0.08), 2.09, true);
      pave(cream, rect(0, 0, 0.08, 6.4), 2.09, true);
    });
  arena.building("w29256445", "Pat Rafter Arena", "A plain bowl of seats, plain walls and one simple roof that is open at the sides. The footprint follows OpenStreetMap. The heights and colours are estimated from open photographs.", add => {
    const seats = "#4c6270", concrete = "#a49784", steel = "#a6afb2";
    const inner = box(-12.95, 12.95, -22.16, 22.16), outer = box(-31.9, 31.9, -36.31, 36.31), steps = 4;
    for (const [i, f] of around(outer).entries()) {
      const g = around(inner)[i], q = (j, t) => f.plan(j * f.long).map((v, k) => mix(g.plan(j * g.long)[k], v, t));
      for (let j = 0; j < steps; j++) add([q(0, j / steps), q(1, j / steps), q(1, (j + 1) / steps), q(0, (j + 1) / steps)], 0, 4 + j * 2.9, seats);
    }
    for (const s of both) {
      for (const [low, high, paint] of [[0, 8.2, concrete], [8.2, 13.4, steel]]) {
        add(rect(s * 35.32, 0, 3.42, 40), low, high, paint);
        add(rect(0, s * 38.15, 31.9, 1.85), low, high, paint);
      }
      // One even slope on each side of the court, on four plain posts.
      add(rect(s * 23.27, 0, 23.27, 45.5), 20.4, 25.2, "#e3e6e2", slope(4.4, 90 * s + 1.7, "#e3e6e2"));
      for (const y of row(4, -36, 36)) add(rect(s * 35.32, y, 0.45), 13.4, 21, steel);
    }
  });
}

if (pick("tennis")) await tennis();

// Corner hotels. The long verandah turns at a different end of the street
// front on each site. Keep the posts clear of the walls and project the
// gallery and awning over the pavement. No signs or iron lace patterns.
function hotels() {
  const plaster = "#e2cca7", white = "#efebdc", umber = "#765042", paint = "#466460";
  const notes = "The footprint and street corner are from OpenStreetMap. The storey heights, colours, verandah and roof are estimated from photos.";
  function gallery(add, f, n, depth, levels, rail, pole, cover, streetPosts = false, turn = 0) {
    const plan = (u, v, p, q) => strip(f, u, v, p, q);
    for (const height of levels.slice(0, -1)) {
      add(plan(-0.04, f.long + 0.04, -0.18, depth + 0.25), height - 0.39, height, rail);
      add(plan(0, f.long, depth - 0.15, depth + 0.04), height, height + 0.83, rail);
      add(plan(0, f.long, depth - 0.19, depth + 0.11), height + 0.83, height + 1.02, pole);
    }
    const h = levels.at(-1);
    add(plan(-0.13, f.long + 0.13, -0.21, depth + 0.34), h - 0.29, h + 0.7, cover,
      slope(0.82, atan2(...f.out) * 180 / PI - turn, cover));
    for (const u of row(n + 1, 0.11, f.long - 0.11)) {
      add(plan(u - 0.115, u + 0.115, depth - 0.18, depth + 0.09), streetPosts ? 0 : levels[0] - 0.1, h - 0.16, pole);
    }
  }
  const chimney = (add, x, y, h, wall) => {
    add(rect(x, y, 0.91, 0.58), h - 4.6, h, wall);
    add(rect(x, y, 1.04, 0.71), h, h + 0.29, cream);
  };
  const story = site([-27.468855, 153.035635], 0.8, "https://heritage.brisbane.qld.gov.au/heritage-places/949");
  story.building("w50127172", "Story Bridge Hotel", notes, add => {
    const russet = "#945442", gold = "#bb9059";
    add(box(-11.8, 10.8, -5.41, 21.58), 0, 12.46, russet, auto);
    for (const x of [-6.14, 5.18]) {
      add(rect(x, 8.07, 5.64, 13.61), 12.45, 15.49, "#a69f92", roof("gable", 2.92, "#bdb6a6"));
      chimney(add, x, 5.08, 16.38, umber);
    }
    for (const f of [side([-11.81, 21.58], [-11.81, -4.99]), side([10.69, 21.57], [-14.39, 21.57])]) {
      gallery(add, f, 7, 2.58, [4.71, 8.33, 11.98], white, gold, paint, true, 0.8);
      for (const z of [4.12, 7.87]) add(strip(f, 0, f.long, 2.36, 2.83), z, z + 0.2, paint);
    }
    add(box(-10.99, 7.02, -21.9, -5.26), 0, 5.57, russet, auto);
    add(box(-11.21, 7.34, -22.18, -5.1), 5.52, 7.93, tin, roof("gable", 2.39, tin));
    add(box(-13.66, -10.7, -21.7, -5.07), 3.97, 4.92, white, slope(0.85, 269, white));
    for (const y of row(5, -21.31, -5.17)) add(rect(-13.45, y, 0.13), 0, 4.05, gold);
  });
  site([-27.455992, 153.034829], -41.9, "600213-wickham-hotel-6ad241").building("w243845723", "Wickham Hotel", notes, add => {
    const main = box(-13.09, 13.09, -9.72, 9.73);
    add(main, 0, 4.51, paint, auto);
    add(main, 4.5, 12.74, plaster, auto);
    for (const h of [4.44, 8.58, 12.68]) add(grow(main, 0.24), h, h + 0.22, "#b59873");
    add(grow(main, 0.38), 12.89, 16.33, "#9a968c", roof("pointed", 3.24, "#9a968c"));
    gallery(add, side([-13.08, -9.71], [15.34, -9.71]), 8, 2.15, [4.83, 8.27], "#5e6558", umber, "#868d8c", false, -41.9);
    gallery(add, side([13.1, -9.71], [13.1, 9.73]), 6, 2.15, [4.83, 8.27], "#5e6558", umber, "#868d8c", false, -41.9);
    for (const x of [-8.82, 6.14]) chimney(add, x, 4.24, 16.91, trim);
  });
  site([-27.458767, 153.035119], -42, "600199-empire-hotel-406e75").building("w1565036253", "Empire Hotel", notes, add => {
    const base = box(-16.68, 16.73, -7.14, 7.05), charcoal = "#635b57", ivory = "#e7dec4";
    add(base, 0, 4.63, "#444545", auto);
    add(base, 4.63, 13.41, charcoal, auto);
    add(grow(base, 0.24), 13.41, 14.39, charcoal, { roofColor: tin });
    for (const f of [side([16.72, 7.05], [-19.41, 7.05]), side([-16.68, 7.05], [-16.68, -7.11])]) {
      const n = f.long > 20 ? 9 : 4;
      gallery(add, f, n, 2.69, [4.62, 8.63, 12.63], "#aca18e", ivory, charcoal, false, -42);
      add(strip(f, -0.07, f.long + 0.1, 0, 3.24), 4.01, 4.46, charcoal);
      add(strip(f, 0, f.long, 2.48, 2.83), 12.87, 14.13, charcoal);
      add(strip(f, 0, f.long, 2.44, 2.88), 14.12, 14.36, ivory);
      for (const u of row(n + 1, 0.12, f.long - 0.12)) {
        add(strip(f, u - 0.16, u + 0.16, 2.45, 2.89), 14.33, 15.04, charcoal);
      }
      if (n > 4) {
        add(strip(f, 13.86, 20.14, 2.05, 2.91), 14.22, 16.88, charcoal, { ...roof("gable", 1.47, ivory), ridge: "short" });
        add(strip(f, 16.25, 17.75, 2.86, 2.96), 14.28, 15.64, dark);
      }
    }
  });
  site([-27.49199, 153.035442], -9.5, "602539-norman-hotel-af3db9").building("w208410237", "Norman Hotel", notes, add => {
    const oxblood = "#923f3c";
    const corner = [[-30.3, 0.71], [-12.43, 0.71], [-12.43, 17.9], [-15.05, 17.9], [-15.05, 21.6], [-27.27, 21.6], [-29.66, 19.11]];
    add(corner, 0, 8.78, oxblood, auto);
    add(grow(corner, 0.15), 8.76, 9.07, white);
    add(corner, 9.07, 10.37, oxblood, { roofColor: tin });
    for (const f of around(corner).slice(4)) {
      gallery(add, f, Math.max(1, round(f.long / 3.78)), 2.37, [4.34, 7.95], trim, white, "#abadab", true, -9.5);
      for (const z of [9.36, 10.34]) add(strip(f, 0, f.long, -0.15, 0.26), z, z + 0.19, white);
      for (const u of [0.23, f.long - 0.23]) {
        add(strip(f, u - 0.18, u + 0.18, -0.39, 0.19), 9.09, 11.21, oxblood);
        add(strip(f, u - 0.24, u + 0.24, -0.45, 0.25), 11.19, 11.41, white);
      }
    }
    add(box(-24.17, 0.1, -21.97, 1.17), 0, 5.39, oxblood, auto);
    add(box(-12.39, 14.55, -16.66, 6.14), 0, 5.55, red);
    add(box(-12.73, 14.56, -16.71, 6.16), 5.53, 7.21, tin, roof("gable", 1.62, tin));
    add(box(14.21, 31.37, -8.02, 4.12), 0, 4.61, metal, roof("gable", 1.4, tin));
  });
}

if (pick("hotels")) hotels();

// The former post office is at Ann and Ballow Streets. Today's post
// office is on the other side of Wickham Street. The original mansards
// were removed, leaving the projecting bays and open upper galleries.
function valley() {
  const office = site([-27.456971, 153.036177], -41.7, "600198-fortitude-val-08b39e");
  office.building("w561677412", "Fortitude Valley Post Office (former)",
    "The Ann and Ballow Street frontages follow OpenStreetMap. The heights, open galleries and colours are estimated from photos in the register.", add => {
      const plaster = "#dfd7c5", cap = "#efe7d4", plinth = "#9b877e";
      add(box(-15.65, 11.94, -7.8, 11.17), 0, 10.8, plaster, auto);
      add(box(-15.75, 12.38, -8.14, 11.2), 10.74, 11.85, plaster, { roofColor: tin });
      function bay(x, y, w, h, face) {
        const plan = rect(x, y, w, h);
        add(plan, 0, 12.29, plaster);
        add(grow(plan, 0.09), 0, 0.89, plinth);
        for (const z of [5.3, 9.98, 12.16]) add(grow(plan, 0.23), z, z + 0.36, cap);
        add(rect(x, y, w - 0.29, h - 0.28), 12.37, 12.91, plaster);
        for (const i of face) {
          const f = around(plan)[i], c = f.long / 2;
          for (const u of [c - 1.39, c, c + 1.39]) {
            add(strip(f, u - 0.36, u + 0.36, -0.09, 0.07), 6.66, 9.44, dark, roof("pointed", 0.44, dark));
          }
          for (const u of [c - 0.84, c + 0.84]) add(strip(f, u - 0.52, u + 0.52, -0.07, 0.11), 0.91, 4.37, port);
          add(strip(f, c - 1.87, c + 1.87, -0.1, 0.3), 4.29, 4.67, cap);
          add(strip(f, c - 1.59, c + 1.59, -0.61, 0.03), 12.46, 14.14, plaster, roof("pointed", 0.81, cap));
        }
      }
      bay(12.52, -8.12, 3.18, 3.17, [0, 1]);
      bay(12.56, 8.21, 3.12, 3.04, [1]);
      bay(-12.63, -8.18, 3.08, 2.82, [0]);
      for (const [f, count] of [[side([-9.58, -10.69], [9.48, -10.69]), 5], [side([15.38, -5.11], [15.38, 5.41]), 3]]) {
        const plan = (a, b, p, q) => strip(f, a, b, p, q);
        add(plan(0, f.long, -3.49, 0.37), 0, 0.65, plinth);
        add(plan(0, f.long, -3.5, 0.11), 4.83, 5.68, plaster);
        add(plan(0, f.long, -3.51, 0.28), 5.63, 5.93, cap);
        add(plan(0, f.long, -0.29, 0.08), 5.89, 6.53, stone);
        add(plan(0, f.long, -3.45, 0.19), 9.87, 11.73, plaster, { roofColor: tin });
        add(plan(0, f.long, -0.24, 0.27), 9.73, 10.11, cap);
        for (const u of row(count + 1, 0.13, f.long - 0.13)) {
          add(plan(u - 0.37, u + 0.37, -0.64, 0.17), 0.58, 4.34, plaster);
          add(plan(u - 0.74, u + 0.74, -0.72, 0.26), 4.31, 4.86, cap);
          add(plan(u - 0.1, u + 0.1, -0.19, 0.06), 6.48, 9.89, metal);
        }
      }
    });
}

function grammar() {
  const school = site([-27.459886, 153.017307], 2, "600124-brisbane-gram-aba68f");
  school.building("w64142489", "Great Hall",
    "The main building and classroom wings follow OpenStreetMap. The gables, slate roofs, porches and colours are estimated from the heritage register and photos.", add => {
      const brick = "#995a44", slate = "#69676b", frame = "#e0c9a5", pane = "#424b53";
      const glass = (f, u, base, h, w) => {
        const head = { ...roof("gable", 0.98, frame), ridge: "short" };
        add(strip(f, u - w, u + w, -0.13, 0.19), base, h, frame, head);
        add(strip(f, u - w + 0.18, u + w - 0.18, 0.11, 0.27), base + 0.26, h - 0.32, pane, { ...head, roofColor: pane });
      };
      const gable = (x, w, south, north, eaves, ridge) => {
        const hall = box(x - w, x + w, south, north);
        add(hall, 0, eaves, brick);
        add(grow(hall, 0.16), eaves - 0.14, ridge, brick, roof("gable", ridge - eaves, slate));
        for (const f of around(hall).filter((_, i) => !(i % 2))) {
          // The wings got their upper floor in 1925, so they stay plain.
          if (Math.abs(x) > 1) {
            for (const u of [w - 1.23, w + 1.23]) for (const z of [1.1, 5.8]) add(strip(f, u - 0.75, u + 0.75, -0.1, 0.08), z, z + 2.6, pane);
            continue;
          }
          for (const u of [0.38, f.long - 0.38]) {
            add(strip(f, u - 0.34, u + 0.34, -0.52, 0.77), 0, eaves + 0.42, brick);
            add(strip(f, u - 0.44, u + 0.44, -0.59, 0.91), eaves - 0.56, eaves + 1.62, frame, roof("pointed", 1.33, frame));
          }
          for (const s of [-1, 0, 1]) glass(f, w + 1.92 * s, 5.12, 14.3 - Math.abs(s) * 1.26, 0.94);
          for (const h of [0.81, 5.3, eaves]) add(strip(f, 0, f.long, -0.13, 0.32), h, h + 0.21, frame);
        }
      };
      gable(-0.19, 6.98, -12.27, 14.38, 12.35, 18.21);
      for (const s of both) {
        const wing = rect(s * 21.21, 1.65, 14.74, 7.96);
        add(wing, 0, 9.35, brick, auto);
        add(grow(wing, 0.2), 9.29, 13.63, brick, roof("gable", 4.18, slate));
        gable(25.93 * s, 5.24, -12.03, 15.36, 9.61, 14.04);
        const plan = rect(33.66 * s, 1.74, 2.58, 3.81);
        add(plan, 0, 10.12, brick, auto);
        add(plan, 10.1, 12.8, brick, { ...roof("gable", 2.56, slate), ridge: "short" });
      }
      add(rect(-0.12, -13.92, 3.49, 1.87), 4.55, 6.27, frame, { ...roof("gable", 1.54, slate), ridge: "short" });
      for (const x of [-3.12, 3.02]) add(rect(x, -14.31, 0.38, 1.28), 0, 5.1, frame);
      add(rect(-0.13, -12.38, 1.34, 0.12), 0, 4.49, port);
    });
}

function wooloowin() {
  const school = site([-27.417769, 153.038439], -10.2, "601565-wooloowin-sta-c204bb");
  school.building("w270247883", "Wooloowin State School",
    "The classroom blocks follow the mapped school building. Heights, verandahs, roof ventilators and colours are estimated from register photos.", add => {
      const yellow = "#e8c788", maroon = "#804637", oxide = "#9a5549";
      const cover = (x, y, w, h, top) => {
        const plan = rect(x, y, w, h);
        add(plan, 0, top - 4.57, maroon, auto);
        add(plan, top - 4.57, top, yellow, auto);
        add(grow(plan, 0.49), top - 0.11, top + 2.79, yellow, roof("gable", 2.67, oxide));
        for (const s of both) for (const t of both) add(rect(x + w * s, y + h * t, 0.24), 0, top, maroon);
        for (const s of both) {
          const u = x + (w > h ? s * w / 2 : 0), v = y + (w > h ? 0 : s * h / 2);
          add(rect(u, v, 0.57), top + 2.21, top + 4.74, cream, roof("pointed", 0.63, oxide));
        }
      };
      cover(-32.88, -1.69, 6.25, 9.97, 8.18);
      cover(-15.39, 0, 6.58, 11.63, 8.08);
      cover(5.02, -9.33, 13.54, 7.89, 9.82);
      cover(30.03, 3.05, 9.15, 14.04, 9.82);
      add(box(-38.93, 31.3, -11.54, -4.04), 0, 6.8, yellow, auto);
      add(box(-39.1, 31.32, -11.65, -3.89), 6.74, 7.46, oxide);
      for (const x of [-32.9, -15.4]) {
        add(rect(x, 8.59, 2.46, 2.96), 0, 7.5, yellow, auto);
        add(rect(x, 8.59, 2.86, 3.37), 7.48, 9.38, oxide, roof("pointed", 1.78, oxide));
      }
    });
}

if (pick("halls")) {
  valley();
  grammar();
  wooloowin();
}

// A small round window in a gable. The two crossed panes give the
// outline at this scale. The stone bars project a little beyond them.
function wheel(add, x, y, z, r, frame, north = false) {
  const panel = (u, h, d, colour) => {
    add(north ? rect(x, y, u, d) : rect(x, y, d, u), z - h, z + h, colour);
  };
  panel(r, r * 0.58, 0.13, dark);
  panel(r * 0.61, r, 0.15, dark);
  panel(r + 0.02, 0.09, 0.2, frame);
  panel(0.09, r + 0.02, 0.21, frame);
}

// Two hilltop churches with terracotta tiles and a tower on one corner.
// Heights of the towers in the register do not specify whether they
// include the crosses. Use them for scale only.
function towers() {
  const stucco = "#f4eee0", ochre = "#c09c60", copper = "#64877b", bright = { windows: "lit" };
  const octagon = (x, y, r) => arc([x, y], r, 22.5, 337.5, 7);
  site([-27.488111, 153.031184], -9.5, "601875-holy-trinity--30b3a4").building("w227326092", "Holy Trinity Anglican Church",
    "The register puts the corner tower at about 75 feet. The plan follows OpenStreetMap and the lantern, cross, roofs and colours are estimated from photos.", add => {
      add(box(-12, 11.84, -3.76, 3.76), 0, 13.31, stucco, roof("gable", 3.08, tile));
      add(box(3.37, 11.96, -9.61, 9.61), 0, 9.21, stucco, roof("gable", 2.67, tile));
      const end = octagon(12.17, 0, 4.68);
      add(end, 0, 10.43, stucco, roof("pointed", 2.53, tile));
      for (const e of both) {
        add(rect(-4.33, e * 4.98, 7.67, 1.61), 0, 7.45, stucco, slope(1.28, e === 1 ? 9.5 : 189.5, tile));
        for (const x of row(4, -9.37, 1.28)) for (const s of both) {
          add(rect(x + s * 0.56, e * 6.56, 0.31, 0.12), 2.19, 5.72, metal, roof("pointed", 0.43, metal));
        }
        for (const x of row(4, -9.56, 9.56)) add(rect(x, e * 3.76, 0.47, 0.08), 8.14, 9.42, dark);
      }
      const porch = { ...roof("gable", 1.21, tile), ridge: "short" };
      add(rect(-13.47, 0, 1.54, 1.99), 3.43, 5.07, stucco, porch);
      for (const e of both) {
        add(rect(-14.57, 1.61 * e, 0.32), 0, 3.69, stucco);
        add(rect(-12.07, 2.61 * e, 0.26, 0.24), 0, 11.2, trim);
      }
      add(rect(-12, 0, 0.16, 1.16), 0, 3.47, port);
      for (const y of row(6, -1.74, 1.74)) add(rect(-12, y, 0.11, 0.22), 5.62, 7.23, dark);
      wheel(add, -12, 0, 9.42, 1.07, cream);
      const block = r => rect(-13.72, 6.56, r);
      add(block(2.79), 0, 16.38, stucco);
      add(rect(-16.51, 6.56, 0.12, 0.92), 0, 3.34, port, roof("pointed", 0.84, port));
      add(octagon(-13.72, 9.14, 1.95), 0, 5.12, stucco, roof("pointed", 1.43, copper));
      add(block(3.02), 16.24, 16.74, trim);
      add(block(2.93), 16.73, 17.82, tile, roof("pointed", 0.97, tile));
      const ring = r => octagon(-13.72, 6.56, r);
      add(ring(1.74), 17.34, 20.46, cream, bright);
      add(ring(1.89), 20.38, 22.58, copper, roof("dome", 2.04, copper));
      for (const p of ring(1.62)) add(rect(...p, 0.17), 17.39, 20.67, stucco);
      for (const f of around(block(2.79))) {
        for (const e of both) add(strip(f, 2.61 + 0.4 * e, 2.97 + 0.4 * e, -0.04, 0.09), 6.06, 8.16, dark);
        add(strip(f, 2.61, 2.97, -0.04, 0.09), 12.99, 14.61, dark);
      }
      add(rect(-13.72, 6.56, 0.09), 22.31, 23.6, metal);
      add(rect(-13.72, 6.56, 0.13, 0.46), 23.05, 23.23, metal);
    });
  site([-27.445953, 153.040419], -8.4, "601585-our-lady-of-v-7c75a0").building("w444263385", "Our Lady of Victories",
    "The register gives 90 feet for the tower. The plan follows OpenStreetMap and the cupola, cross, tiled roofs and colours are estimated from photos.", add => {
      add(box(-12.43, 17.69, -7.56, 5.39), 0, 13.13, stucco, roof("gable", 3.54, tile));
      add(box(-12.23, -3.9, -10.11, 7.81), 0, 10.56, stucco, roof("gable", 2.01, tile));
      add(octagon(-13.54, -1.31, 4.58), 0, 10.73, stucco, roof("pointed", 2.14, tile));
      for (const e of both) {
        const y = e > 0 ? 5.37 : -7.57;
        for (const x of row(5, -2.56, 12.39)) add(rect(x, y, 0.71, 0.14), 2.49, 8.17, metal, roof("pointed", 0.87, dark));
        add(octagon(-11.71, -1.17 + e * 7.69, 2.11), 0, 9.34, stucco, roof("pointed", 1.52, tile));
        for (const y of [2.21, 3.21, 4.21]) add(rect(18.11, -1.11 + y * e, 0.11, 0.29), 5.04, 7.55, dark, roof("pointed", 0.44, dark));
      }
      add(box(17.32, 18.11, -7.91, 5.63), 0, 14.19, stucco, { ...roof("gable", 4.49, ochre), ridge: "short" });
      add(rect(17.78, -1.12, 0.13), 13.93, 15.27, ochre);
      add(rect(17.78, -1.12, 0.13, 0.43), 14.72, 14.89, ochre);
      for (const s of both) {
        add(rect(18.09, -1.1 + 2.41 * s, 0.18, 0.22), 0, 12.52, cream);
        add(rect(18.09, -1.1 + 5.96 * s, 0.21, 0.31), 0, 10.49, cream);
      }
      wheel(add, 18.11, -1.09, 10.47, 0.96, ochre);
      for (const v of [-2.72, -1.09, 0.54]) add(rect(18.11, v, 0.14, 0.53), 0.83, 3.71, dark, roof("pointed", 0.61, dark));
      for (let j = 0; j < 4; j++) add(rect(18.47 + j * 0.39, -1.09, 0.24, 3.56), 0, 1 - 0.24 * j, tin);
      const block = r => rect(15.88, 5.26, r);
      add(block(2.38), 0, 22.93, stucco);
      for (const f of around(block(2.38))) {
        add(strip(f, 2.17, 2.58, -0.06, 0.08), 11.36, 15.54, dark);
        add(strip(f, 1.22, 3.54, -0.14, 0.4), 17.72, 18.61, ochre);
        add(strip(f, 1.81, 2.95, -0.08, 0.08), 18.63, 21.18, dark, roof("pointed", 0.61, dark));
      }
      add(block(2.51), 22.53, 23.16, ochre);
      add(octagon(15.88, 5.26, 2.58), 23.04, 25.81, "#876438", roof("dome", 2.72, "#876438"));
      add(block(0.21), 25.62, 28.46, "#86cdce", bright);
      add(rect(15.88, 5.26, 0.21, 0.99), 27.32, 27.68, "#86cdce", bright);
    });
}

function southBrisbane() {
  const notes = "The plan follows OpenStreetMap. The heights, gables, porches and colours are estimated from the heritage register and its photos.";
  site([-27.48154, 153.019285], -11, "600304-st-andrews-an-7e18c7").building("w72941706", "St Andrews", notes, add => {
    const rough = "#ac826b", slate = "#685f5c";
    add(box(-13.51, 16.11, -6.09, 6.09), 0, 16.32, rough, roof("gable", 6.14, slate));
    add(box(-13.94, -1.92, -9.23, 9.23), 0, 16.34, rough, roof("gable", 6.17, slate));
    add(box(-19.79, -13.73, -3.19, 3.49), 0, 11.11, rough, { ...roof("gable", 3.51, slate), ridge: "short" });
    add(box(15.92, 19.86, -2.37, 3.27), 0, 7.16, rough, { ...roof("gable", 2.7, slate), ridge: "short" });
    wheel(add, 16.11, 0, 10.91, 1.84, trim);
    add(rect(19.87, 0.44, 0.09, 1.1), 0, 4.82, port, roof("pointed", 1.44, port));
    for (const e of both) {
      add(rect(-15.82, e * 5.79, 2.11, 2.54), 0, 6.58, rough, roof("gable", 2.41, slate));
      for (const x of row(5, 0.07, 14.19)) add(rect(x, e * 6.07, 0.88, 0.11), 3.27, 8.75, dark, roof("pointed", 1.63, dark));
      for (const x of row(6, -1.57, 15.88)) {
        add(rect(x, e * 6.37, 0.34, 0.64), 0, 9.75, stone);
        add(rect(x, e * 6.83, 0.39, 0.49), 0, 5.46, rough, roof("pointed", 0.46, trim));
      }
      for (const x of [-9.48, -7.93, -6.38]) add(rect(x, e * 9.24, 0.67, 0.12), 4.43, 11.89 - Math.abs(x + 7.93) * 0.88, dark, roof("pointed", 1.73, dark));
    }
  });
  site([-27.473804, 153.015128], 30.8, "602187-st-marys-cath-8009e4").building("w528449587", "St Mary's Catholic Parish", notes, add => {
    const chalk = "#ece1bf", tinRoof = "#acaeab";
    add(box(-5.57, 6.53, -12.33, 16.81), 0, 15.76, chalk, roof("gable", 3.81, tinRoof));
    add(arc([-0.89, -11.5], 5.81, 0, 315, 7), 0, 10.89, chalk, roof("pointed", 2.25, tinRoof));
    for (const e of both) {
      add(rect(e * 8.12, -0.16, 2.63, 12), 0, 9.54, chalk, slope(1.94, 90 * e - 30.8, tinRoof));
      for (const y of row(5, -9.35, 9.35)) add(rect(e * 10.75, y, 0.1, 0.57), 2.93, 6.49, metal, roof("pointed", 0.72, metal));
      for (const x of [3.15, 5.44]) add(rect(0.46 + x * e, 16.88, 0.36, 0.41), 0, 12.46, cream);
      for (const x of [3.92, 4.71]) add(rect(0.46 + x * e, 16.84, 0.27, 0.1), 8.1, 10.83, dark);
    }
    add(rect(0.46, 16.82, 2.42, 0.21), 0, 6.24, cream, { ...roof("gable", 1.17, cream), ridge: "short" });
    add(rect(0.46, 16.93, 3.12, 0.42), 6.71, 7.09, cream);
    for (const e of both) add(rect(0.46 + e * 4.51, 16.93, 1.8, 0.42), 11.79, 12.17, cream);
    wheel(add, 0.46, 16.86, 11.1, 1.8, cream, true);
    for (const e of both) add(rect(0.46 + e * 0.97, 16.89, 1.02, 0.19), 0, 5.54, port, { ...roof("gable", 0.66, port), ridge: "short" });
    add(rect(0.46, 16.94, 0.16, 0.21), 0, 5.66, cream);
    add(rect(0.46, 16.8, 0.1), 15.51, 16.84, cream);
    add(rect(0.46, 16.8, 0.41, 0.09), 16.34, 16.51, cream);
  });
}

function cliffChurch() {
  site([-27.475011, 153.035186], -1.1, "600244-st-marys-angl-623c10").building("w50544658", "Saint Mary's",
    "The nave, transepts and sanctuary follow OpenStreetMap. Heights and the colours of the tuff and iron roof are estimated from register photos.", add => {
      const tuff = "#b18a6d", iron = "#afb5b3", dress = "#dfc29b";
      const gable = (h, colour) => ({ ...roof("gable", h, colour), ridge: "short" });
      add(box(-16.47, 8.72, -4.48, 7.26), 0, 13.11, tuff, roof("gable", 5.67, iron));
      add(box(0.16, 8.68, -7.34, 7.45), 0, 11.37, tuff, roof("gable", 4.08, iron));
      add([[8.5, -2.1], [14, -2.1], [16.57, 0.32], [16.57, 2.51], [14, 4.98], [8.5, 4.98]], 0, 10.6, tuff, roof("pointed", 3.71, iron));
      for (const e of both) {
        const y = e < 0 ? -4.48 : 7.26;
        for (const x of row(5, -16.25, -0.07)) add(rect(x, y + e * 0.23, 0.33, 0.57), 0, 7.32, tuff, roof("pointed", 0.76, dress));
        for (const x of row(4, -14.23, -2.09)) add(rect(x, y, 0.74, 0.14), 2.13, 5.79, dark, gable(1.21, dark));
        for (const t of [-1, 0, 1]) add(rect(4.41 + t * 1.36, e < 0 ? -7.34 : 7.45, 0.48, 0.12), 2.19, 8.36 - Math.abs(t), dark, gable(1.13, dark));
        for (const dy of [2.13, 5.47]) {
          const x = -16.54, v = 1.4 + e * dy;
          add(rect(x, v, 0.61, 0.41), 0, 8.02 - dy * 0.52, tuff, roof("pointed", 0.77, dress));
          add(rect(x - 0.57, v, 0.53, 0.51), 0, 3.51, tuff, roof("pointed", 0.54, dress));
        }
        add(rect(-16.47, 1.4 + 3.77 * e, 0.13, 0.51), 1.97, 5.67, dark, gable(0.91, dark));
        add(rect(-16.27, 1.4 + e * 0.71, 0.39, 0.21), 11.84, 14.81, tuff);
      }
      add(rect(-16.27, 1.4, 0.44, 1.12), 14.67, 16.14, tuff, gable(1.36, iron));
      add(rect(-16.27, 1.4, 0.09), 15.94, 16.83, dress);
      add(rect(-16.27, 1.4, 0.09, 0.32), 16.46, 16.61, dress);
      add(rect(-16.51, 1.4, 0.14, 1.15), 0, 3.97, port, gable(1.22, port));
      add(rect(-16.51, 1.4, 0.12, 1.66), 5.14, 10.71, dress, gable(1.92, dress));
      for (const i of [-1, 0, 1]) add(rect(-16.65, 1.4 + 0.87 * i, 0.11, 0.35), 5.64, 10.26 - Math.abs(i) * 1.1, dark, gable(0.97, dark));
    });
}

if (pick("ridges")) {
  cliffChurch();
  towers();
  southBrisbane();
}

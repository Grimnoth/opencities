// Run from the repository root after building Barcelona. See SOURCES.md.
// Two repeated landmarks and an open-air theatre on the slope.
// The survey positions below are east and north in metres on Barcelona's grid.
import { readFileSync, writeFileSync } from "node:fs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";

const folder = "places/es/barcelona";
const sceneFile = folder + "/scene.json";
let scene = JSON.parse(readFileSync(sceneFile, "utf8"));
const { center } = JSON.parse(readFileSync(folder + "/place.json", "utf8"));
if (center[0] !== 41.387 || center[1] !== 2.1701) throw new Error("Reproject the survey positions first.");
const { cos, sin, PI, round } = Math;

function landmark(id, building, name, [x, y]) {
  const { lat, lon } = project(center).from([2 * x, 2 * y]);
  const points = [], groups = new Map(), index = new Map();
  function point([east, north, up]) {
    const p = [east - x, up, north - y].map((n) => round(n * 10));
    const key = p.join(",");
    if (!index.has(key)) {
      index.set(key, points.length);
      points.push(p);
    }
    return index.get(key);
  }
  function face(paint, a, b, c) {
    if (!groups.has(paint)) groups.set(paint, [paint, "plain"]);
    groups.get(paint).push(a, b, c);
  }
  // Flat or tapered walls between two counterclockwise rings, open below.
  function skin(paint, base, top, cap = true) {
    const low = base.map(point), high = top.map(point);
    for (let i = 0; i < low.length; i++) {
      const j = (i + 1) % low.length;
      face(paint, low[i], low[j], high[j]);
      face(paint, low[i], high[j], high[i]);
      if (cap && i > 0 && j > i) face(paint, high[0], high[i], high[j]);
    }
  }
  function frame([east, north], angle) {
    const c = cos(angle), s = sin(angle);
    const at = (u, v, h) => [east + u * c - v * s, north + u * s + v * c, h];
    function block(color, a, b, w, d, low, high, end = 1) {
      const ring = (h, k) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) =>
        at(a + k * u * w / 2, b + k * v * d / 2, h));
      skin(color, ring(low, 1), ring(high, end));
    }
    const circle = (h, r) => Array.from({ length: 16 }, (_, i) =>
      at(r * cos(i * PI / 8), r * sin(i * PI / 8), h));
    function shaft(paint, low, high, r, end = r, cap = false) {
      skin(paint, circle(low, r), circle(high, end), cap);
    }
    return { block, shaft };
  }
  function save(notes, options = {}) {
    const last = [0, 0, 0];
    const corners = points.flatMap((p) => p.map((v, j) => {
      const d = v - last[j];
      last[j] = v;
      return d;
    }));
    const model = {
      id, building, name, at: [lat, lon], by: "enmarc4", license: "MIT",
      source: "https://github.com/enmarc4/opencities/blob/2f530a244242fbed77a118c6e12262efb129a7aa/site/scripts/art/paral-lel.mjs",
      notes: notes + " References checked 2026-12-29 in SOURCES.md.",
      ...options, corners, faces: [...groups.values()],
    };
    saveModel(folder, model);
    scene = addToScene(scene, model, center);
  }
  return { frame, save, point, face };
}

function chimneys() {
  const sites = [[54.88, -1423.51], [78.14, -1432.56], [99.9, -1441.01]];
  const m = landmark("tres-xemeneies", "r21213771", "Xemeneies de la Fecsa", sites[1]);
  const dark = "#834b3d", brick = "#a3634e", rim = "#b47a5d";
  for (const site of sites) {
    const { block, shaft } = m.frame(site, -0.371);
    block("#716458", 0, 0, 7.5, 5.5, 0, 1);
    block(dark, 0, 0, 7.1, 5.3, 1, 5.4);
    block(rim, 0, 0, 7.4, 5.6, 5.4, 5.9);
    shaft(dark, 5.9, 8.6, 2.65, 2.54);
    shaft(rim, 8.6, 8.8, 2.54, 2.71);
    shaft(rim, 8.8, 9.2, 2.71, 2.5);
    shaft(brick, 9.2, 67.8, 2.5, 1.54);
    shaft(dark, 67.8, 68.5, 1.54, 1.75);
    shaft(brick, 68.5, 71.4, 1.75);
    shaft(dark, 71.4, 71.8, 1.75, 1.94);
    shaft(dark, 71.8, 72, 1.94, 1.4);
    shaft("#473b36", 72, 71.6, 1.4, 1.38, true);
  }
  m.save("Three mapped bases. The map gives 72 m for the group. Taper, plinths, rims and brick colors are estimates.");
}

function venetianTowers() {
  const sites = [[-1710.13, -1450.65], [-1681.22, -1435.73]];
  const m = landmark("torres-venecianes", "r21193576", "Torres Venecianes", sites[1]);
  const brick = "#9f5d48", stone = "#e0cba6", shade = "#544d47", roof = "#647975";
  for (const site of sites) {
    const { block } = m.frame(site, 0.476);
    const level = (color, width, lo, hi, end = 1) => block(color, 0, 0, width, width, lo, hi, end);
    level("#c6ae8e", 9.3, 0, 1);
    level(stone, 8.9, 1, 5.1, 0.92);
    level("#b99a79", 8.5, 5.1, 5.6);
    level(brick, 7.9, 5.6, 34.6);
    level("#ba9b77", 8.5, 34.6, 35);
    level(stone, 9.4, 35, 35.6);
    level(shade, 6.7, 35.6, 40.1);
    for (const side of [-1, 1]) {
      for (const u of [-3.8, -1.9, 0, 1.9, 3.8]) {
        block(stone, u, side * 3.8, 0.56, 0.56, 35.6, 40.1);
        if (Math.abs(u) < 3.8) block(stone, side * 3.8, u, 0.56, 0.56, 35.6, 40.1);
      }
    }
    level(stone, 8.8, 40.1, 40.8);
    level(roof, 8.4, 40.8, 47, 0.035);
  }
  m.save("Paired towers on either side of the avenue. The map gives 47 m, with a ledge at 35 m. Openings, roof slopes, piers and colors are estimates.");
}


// The stage and the curved seating were both drawn as solid 24 m blocks.
// Follow the two outer ends and the intermediate bends of the mapped bank.
function grec() {
  const centre = [-865.6, -1946];
  const m = landmark("teatre-grec", "w216954154", "Teatre Grec", centre);
  const ground = groundFrom(scene.hills, true);
  const height = ([x, y]) => ground([2 * x, 2 * y]);
  const foot = height(centre);
  const back = [[-866.5,-1919.5],[-873,-1920],[-881,-1923.5],[-887,-1928.5],
    [-890.5,-1934],[-892.5,-1938.5],[-893,-1950],[-891,-1957.5],[-887.5,-1963],
    [-883.5,-1967],[-877,-1970.5],[-872.5,-1972],[-864,-1973]];
  const steps = 14, floor = 1.65;
  const blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  function ray(i, t, depth) {
    const p = blend(back[i], back[i + 1], t);
    const d = Math.hypot(p[0] - centre[0], p[1] - centre[1]);
    return blend(centre, p, (7.55 + depth * (d - 7.55)) / d);
  }
  const corner = (p, up) => m.point([...p, up]);
  const below = (p) => corner(p, height(p) - foot - 0.6);
  function quad(color, a, b, c, d) {
    m.face(color, a, b, c);
    m.face(color, a, c, d);
  }
  const centreFloor = corner(centre, floor);
  const stone = "#bfa584", shade = "#a58b73";
  for (let i = 0; i < back.length - 1; i++) {
    // A flat orchestra and a bank that climbs away from the stage.
    m.face("#d9c4a4", centreFloor, corner(ray(i, 0, 0), floor), corner(ray(i, 1, 0), floor));
    for (let j = 0; j < steps; j++) {
      const inner = j / steps, outer = (j + 1) / steps;
      const a = ray(i, 0, inner), b = ray(i, 1, inner);
      const c = ray(i, 1, outer), d = ray(i, 0, outer);
      const low = floor + 0.49 * j, high = floor + 0.49 * (j + 1);
      const ca = corner(a, high), cb = corner(b, high), cc = corner(c, high), cd = corner(d, high);
      quad(j === 7 ? "#c4ab90" : "#dfc8a9", ca, cd, cc, cb);
      quad(shade, corner(b, low), corner(a, low), ca, cb);
      if (j === steps - 1) quad(stone, below(d), below(c), cc, cd);
      if (i === 0) quad(stone, below(a), below(d), cd, ca);
      if (i === back.length - 2) quad(stone, below(c), below(b), cb, cc);
    }
  }
  // The hillside rises behind the stage. Stop at it and leave the sky open.
  m.frame(centre, 0.049).block("#aa8c70", 4.65, 0, 9.5, 25.8, -2, 3.45);
  m.save("The two mapped footprints give the outer bank and stage. The orchestra, fourteen broad tiers, risers and stage height are estimates on the existing terrain.",
    { replaces: ["w1094217603"], open: true, terrainFit: true });
}

chimneys();
venetianTowers();
grec();
writeFileSync(sceneFile, JSON.stringify(scene));

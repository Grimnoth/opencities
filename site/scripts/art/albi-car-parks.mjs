// The open-air car parks in the center of Albi, and the yard before its station: asphalt, marked spaces and parked cars.
//   BY=your-github-username node site/scripts/art/albi-car-parks.mjs FOLDER [name]
// Outlines come from OpenStreetMap, saved in albi-car-parks.json. The rows of spaces are read from IGN's aerial photo (Licence Ouverte 2.0).
// Which spaces are taken, and by which car, is typical and not recorded. Rows that trees hide in the photo are estimated.
import fs from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { roll } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [folder, only] = process.argv.slice(2), BY = process.env.BY; if (!folder || !BY) { console.error("Name a folder for the models, and set BY to your GitHub username"); process.exit(1); }
const PLACE = new URL("../../../places/fr/albi", import.meta.url).pathname, OUTLINES = JSON.parse(fs.readFileSync(new URL("albi-car-parks.json", import.meta.url), "utf8")), { PI, atan2, cos, hypot, sin } = Math;
const ASPHALT = "dull #5b5d61", PAVE = "stone #b8b1a4", LINE = "paint #eceae2", BLUE = "paint #3f78b5", WALL = "concrete #d5d1c7", DARK = "dull #2f3134", CARS = ["#f0f1f0", "#23272b", "#9da3a7", "#5b6066", "#8c2a2c", "#2f4a68", "#dfe2e4"];
const { hills } = JSON.parse(fs.readFileSync(`${PLACE}/scene.json`, "utf8")), CENTER = JSON.parse(fs.readFileSync(`${PLACE}/place.json`, "utf8")).center, wide = 111320 * cos((CENTER[0] * PI) / 180);
const UP = 0.09, MARK = 0.17;

// Rows are [from, to, side, options], in meters east and north of `at`. The cars stand to the left of the line for side 1, to the right for -1, and on both sides for 0.
const LIST = [
  { file: "jaures", id: "w205238205", name: "Parking Jean-Jaurès", at: [43.92497, 2.14766], full: 0.62, wide: 2.39, deep: 5,
    plan: [[-19.8, 25], [33.3, 25.5], [36.4, -36.5], [21, -37], [20.5, -34.4], [-3.5, -35], [-9, -36.6], [-15, -41], [-18.1, -38.5]],
    rows: [[[-17, 18.6], [33, 19.8], 1], [[-14.2, 7.6], [28.7, 8.9], 0], [[-13.9, -7.9], [29.9, -6.7], 0], [[-13.4, -23.4], [30.3, -22], 0]],
    // Blue spaces for disabled people, by their middle
    blue: [[-13, 10.2], [-12.9, 5.2], [-12.7, -5.4], [-12.7, -10.4], [-12.2, -20.9], [-9.8, -20.8], [-12.2, -25.9], [29.1, -19.5], [29.1, -24.5]],
    arrows: [[-2, 16, 182], [24, 16.4, 2], [-1, 0.1, 182], [24, 0.7, 2], [-1, -15.2, 182], [24, -14.7, 2], [-16.8, 8, 92], [-16.6, -26, 92], [33, -7, -88]],
    also(k) {
      // The strip under the bus station's shelters, and the way down to the floors below, which is only hinted at
      k.area(PAVE, [[-23.1, 20], [-19.8, 20], [-18.1, -38.5], [-22, -38.5]], 0.2); k.curb([[-19.8, 20], [-18.1, -38.5]], { h: 0.22 });
      k.area(DARK, [[-3.5, -35.4], [18.5, -34.8], [18.6, -39.2], [-3.4, -39.8]], 0.1); for (const l of [[[-3.5, -35.4], [18.5, -34.8]], [[18.5, -34.8], [18.6, -39.2]], [[18.6, -39.2], [-3.4, -39.8]]]) k.hold(l, (x, y) => k.ground(x, y) + 0.95, { m: WALL, cap: WALL, thick: 0.3, deep: 0.4 });
    } },
  { file: "bondidou-ouest", id: "w291726533", name: "Parking du Bondidou", at: [43.9273, 2.13975], full: 0.85,
    rows: [[[-35.5, 31], [-28, 3], -1], [[-24.5, 35], [-7.8, -30], 0], [[-9.5, 28], [4.8, -31], 1], [[-58, 17.5], [-30, 51], 1], [[-15, 46], [3, 55.5], 1], [[14, 58.7], [93, 44.5], 1], [[32, 43], [64, 39.8], 0],
      [[107.7, 52.6], [113.7, 16.6], -1], [[115.7, 38.6], [119.7, 19.6], 1], [[72.2, 39.6], [73.2, 17.6], -1], [[135, 6.6], [137.2, -18.4], -1], [[142.2, -7.4], [144, -18.4], 1]] },
  { file: "bondidou-est", id: "w38834491", name: "Parking du Bondidou, haut", at: [43.92735, 2.14125], full: 0.75,
    rows: [[[8, 52], [13.5, 20], -1], [[26, 56], [31.3, 28], -1], [[16.5, 44], [20, 22], 1], [[32.3, 57], [35.4, 41], 1], [[33, -10], [35.5, -26], -1], [[37, -36], [43.3, -58], -1], [[53.5, 0], [55, -9], 1]] },
  { file: "jardin-national", id: "w34571218", name: "Parking du Jardin National", at: [43.92556, 2.14648], full: 0.7, slant: [[-45, -1.7], [56, 1.6]], beside: [[[-54, 5.2], [60, 8.6]], [[-52, -11.6], [62, -7.4]]] },
  { file: "jardin-national-centre", id: "w34571156", name: "Parking du Jardin National, centre", at: [43.9259, 2.14408], full: 0.8, beside: [[[-30, 9.6], [31.5, -10.8]]] },
  { file: "jardin-national-ouest", id: "w34571157", name: "Parking du Jardin National, ouest", at: [43.92642, 2.14272], full: 0.6, rows: [[[-31.5, 38.5], [31, -22], 1], [[-28.2, 25.8], [28, -30], -1]] },
  { file: "pelloutier-est", id: "w34629804", name: "Place Fernand Pelloutier", at: [43.92563, 2.1526], full: 0.7, rows: [[[1, -2], [8, -20], 0], [[13, -2], [22, -25], 0]] },
  { file: "pelloutier-ouest", id: "w34629806", name: "Place Fernand Pelloutier, ouest", at: [43.92563, 2.1526], full: 0.6, rows: [[[-38, 27], [-6, 38], -1]] },
  { file: "beltrame", id: "w232861416", name: "Place du Colonel Arnaud Beltrame", at: [43.93296, 2.1446], full: 0.5, rows: [[[1, 24], [14, -12], 0], [[-9, 4], [-1, -17], 0], [[13.5, 23], [24, -8], 1]] },
  { file: "castelviel", id: "w35002491", name: "Parking de la Halle du Castelviel", at: [43.92664, 2.13628], full: 0.7, rows: [[[-5, -30.5], [46, -35], 0], [[52.5, -10], [55.5, -34], 1], [[-52, -17.5], [-33, -19.5], -1], [[-36, -27], [-20, -28.5], -1], [[-6, 23.5], [44, 20], 1]] },
  { file: "stalingrad", id: "w34628271", name: "Place Stalingrad", at: [43.92221, 2.1381], full: 0.85,
    // The row beside the street is left out, because the map's wide sidewalk covers it.
    rows: [[[9.5, 2.5], [24, 16.5], 1], [[-18.5, -24], [-2, -9.5], 1], [[-26.5, -12.5], [-9.5, 1.5], -1]] },
];

fs.mkdirSync(folder, { recursive: true });
for (const [seed, p] of LIST.entries()) {
  if (only && p.file !== only) continue;
  // The builder and the viewer read a slope a little differently, by up to 20 cm. The model stands on the builder's height, so this makes up the difference.
  const east = (p.at[1] - CENTER[1]) * wide, north = (p.at[0] - CENTER[0]) * 111320, off = groundOf(hills)(east, -north) - Math.round(10 * groundFrom(hills)([east * 2, north * 2])) / 10;
  const k = grounds("fr/albi", p.at, { land: (z) => z + off }), plan = p.plan ?? OUTLINES[p.id].map(([a, b]) => [(b - p.at[1]) * wide, (a - p.at[0]) * 111320]);
  const step = p.wide ?? 2.5, blue = p.blue ?? [], near = (x, y) => blue.some(([a, b]) => hypot(a - x, b - y) < 1.25);
  const line = (a, b, w = 0.1) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)]; k.quad(LINE, ...[[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]].map(([x, y]) => [x, y, k.ground(x, y) + MARK])); };
  const color = (n) => CARS[Math.floor(roll(n) * CARS.length)];
  k.area(ASPHALT, plan, UP);
  (p.rows ?? []).forEach(([a, b, side], i) => { for (const s of side ? [side] : [1, -1]) k.bays([a, b], 0.01 * s, { step, deep: p.deep ?? 5, full: p.full, seed: seed * 31 + i * 7 + s + 2, h: MARK, stops: false, skip: near }); });
  for (const [x, y] of blue) { const r = [[-1.1, -2.4], [1.1, -2.4], [1.1, 2.4], [-1.1, 2.4]].map(([u, v]) => [x + u, y + v]); k.area(BLUE, r, MARK - 0.01); r.forEach((q, i) => line(q, r[(i + 1) % 4])); }
  for (const [x, y, t] of p.arrows ?? []) { const a = (t * PI) / 180, q = (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)]; line(q(-1.9, 0), q(0.8, 0), 0.18); k.tri(LINE, ...[q(0.8, -0.42), q(2, 0), q(0.8, 0.42)].map(([u, v]) => [u, v, k.ground(u, v) + MARK])); }
  if (p.slant) k.spots(p.slant, 3.7).forEach(([x, y, t], i) => { const a = ((t + 50) * PI) / 180, d = [cos(a), sin(a)]; line([x - d[0] * 5.4, y - d[1] * 5.4], [x + d[0] * 5.4, y + d[1] * 5.4]); for (const s of [-1, 1]) if (roll(i * 7 + s * 3 + seed) < p.full) k.car(x + 1.85 + d[0] * 2.7 * s, y + d[1] * 2.7 * s, t + 50 + (s > 0 ? 180 : 0), color(i * 5 + s), roll(i + s * 9) < 0.4); });
  // Spaces one behind the other
  for (const [n, l] of (p.beside ?? []).entries()) k.spots(l, 5.8).forEach(([x, y, t], i) => { const a = (t * PI) / 180, q = (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)]; line(q(-2.9, -1.05), q(2.9, -1.05)); line(q(-2.9, 1.05), q(2.9, 1.05)); line(q(-2.9, -1.05), q(-2.9, 1.05)); if (roll(i * 3 + n * 11 + seed) < p.full) k.car(x, y, t, color(i * 3 + n), roll(i * 7 + n) < 0.4); });
  p.also?.(k);
  const file = `${folder}/albi-car-park-${p.file}.glb`; k.save(file);
  await addLandmark(PLACE, file, { building: p.id, name: p.name, by: BY, at: p.at, open: true, terrainFit: true, source: `https://www.openstreetmap.org/way/${p.id.slice(1)}`, license: "ODbL-1.0", credit: "OpenStreetMap contributors",
    notes: `Drawn in code by site/scripts/art/albi-car-parks.mjs. The outline comes from OpenStreetMap, and the rows of spaces from the aerial photo of IGN (Licence Ouverte 2.0). Which spaces are taken is typical, not recorded, and rows under trees are estimated.${p.file === "jaures" ? " The way down to the floors below is only hinted at." : ""}` }, console.log);
}

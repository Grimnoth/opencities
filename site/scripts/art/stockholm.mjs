// Stockholm's landmarks, drawn in code and put on the map: City Hall and Riddarholm Church as 3D models, and the Vasa Museum as sections.
// Plans are from OpenStreetMap. Proportions and colors are estimated from openly licensed photos, listed in SOURCES.md in its folder.
// Run with: node site/scripts/art/stockholm.mjs [city-hall|riddarholm|vasa]. Run it after npm run new.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { saveFar } from "./stockholm-kit.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { plan } from "./plan.mjs";
import { along, glb } from "./tools.mjs";

const { PI, cos, sin, floor, max } = Math, folder = fileURLToPath(new URL("../../../places/se/stockholm/", import.meta.url));
const { center } = JSON.parse(readFileSync(`${folder}place.json`, "utf8")), { from } = project(center), wanted = process.argv[2], SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stockholm.mjs";
const latLon = ([x, y]) => { const p = from([x, y]); return [p.lat, p.lon].map((v) => Math.round(v * 1e7) / 1e7); };

// ---------------------------------------------------------------- City Hall
const BRICK = "brick #704034", COPPER = "copper #6a8679", GREEN = "copper #56756a", GOLD = "gold #d2a23c", TILE = "slate #a8563c", PANE = "glass #2f3b42", DARK = "paint #33231f";
function cityHall() {
  const tower = [[-1755, 224], [-1759, 256], [-1792, 252], [-1787, 219]], o = [-1773, 237.5], b = plan(o), at = b.at;
  // The square tower gets a little narrower toward the top.
  const rings = [[0, 0.35], [2, 0.3], [67.5, -0.35]].map(([z, by]) => [tower[3], tower[0], tower[1], tower[2]].map((p) => at(b.blend(o, p, 1 + by / 12), z)));
  b.s.skin(BRICK, rings);
  const wide = (by) => [tower[3], tower[0], tower[1], tower[2]].map((p) => b.blend(o, p, 1 + by / 12));
  b.block(GREEN, wide(0.75), 67.5, 68.3);
  // Its copper skirt curves in to the lantern.
  const square = (k, z) => Array.from({ length: 16 }, (_, i) => { const r = 5.9, w = wide(0.6), e = floor(i / 4), p = b.blend(w[e], w[(e + 1) % 4], ((i % 4) + 0.5) / 4), t = Math.atan2(p[1] - o[1], p[0] - o[0]); return at(b.blend([o[0] + 2 * r * cos(t), o[1] + 2 * r * sin(t)], p, k), z); });
  b.s.skin(GREEN, [square(1, 68.3), square(0.45, 69.1), square(0.12, 70.4), square(0, 72)]);
  b.lathe(COPPER, o, [[71.8, 5.9], [72.4, 6.5], [73.1, 6.5], [73.1, 6.1], [75, 6.1], [75, 6.4], [75.4, 6.4]]);
  b.lathe(GREEN, o, [[75.4, 2.4], [87.6, 2.4]], 8);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; b.lathe(COPPER, [o[0] + 9.2 * cos(a), o[1] + 9.2 * sin(a)], [[75.4, 0.85], [76.4, 0.62], [86.6, 0.62], [87.6, 0.95]], 8); }
  b.lathe(GREEN, o, [[87.4, 5.6], [87.8, 6.5], [88.6, 6.5], [89.2, 5.2]]);
  b.lathe(GOLD, o, [[89.1, 5], [90, 3], [91.4, 1.6], [93, 1.1], [94.4, 1.9], [95.6, 2.2], [96.6, 1.7], [97.8, 0.7], [99, 0.35], [102.2, 0.2]], 12);
  // Three crowns on their fork, the highest points.
  for (const [k, z] of [[-4.6, 104.6], [0, 103.2], [4.6, 104.6]]) { const p = [o[0] + k, o[1] + k * 0.15]; b.bar(GOLD, o, 101.4, p, z, 0.22); b.lathe(GOLD, p, [[z - 0.1, 0.5], [z + 0.5, 0.75], [z + 1.4, 0.95]], 8); }
  for (const p of wide(0.4)) b.lathe(GREEN, p, [[68.2, 0.3], [70, 0.18], [77, 0.06]], 6);
  const [sw, se, ne, nw] = [tower[3], tower[0], tower[1], tower[2]];
  for (const [p, q] of [[sw, se], [se, ne], [ne, nw], [nw, sw]]) { b.row(DARK, p, q, 2, 0.9, 61.5, 65.6, { arch: true, inset: 6.2 }); b.row(DARK, p, q, 1, 0.6, 46, 49, { arch: true }); b.row(DARK, p, q, 2, 0.5, 38, 40.4, { inset: 5.5 }); }
  b.row(PANE, se, ne, 2, 1.7, 7, 21, { arch: true, inset: 5.7 });

  /** One wing: brick walls and a copper or tile roof that hangs over them a little. */
  const wing = (quad, eave, ridge, roof, hip) => { b.block(BRICK, quad, 0, eave); b.ridge(roof, BRICK, b.grown(quad, 0.5), eave - 0.1, ridge, hip); };
  const east = [[-1811, 256], [-1774, 254], [-1789, 376], [-1826, 371]], north = [[-1914, 329], [-1816, 343], [-1810, 374], [-1917, 352]], south = [[-1955, 209], [-1786, 230], [-1791, 256], [-1957, 241]];
  b.block(BRICK, east, 0, 23.5); b.ridge(COPPER, BRICK, [east[1], east[2], east[3], east[0]], 23.4, 31.5, [0, 0]);
  b.block(BRICK, south, 0, 23.5); b.ridge(COPPER, BRICK, south, 23.4, 31.5, [0, 0]);
  wing(north, 20, 27, COPPER, [0, 0]);
  // The Blue Hall, with a band of windows under its roof.
  const hall = [[-1957, 241], [-1895, 250], [-1915, 329], [-1958, 321]];
  b.block(BRICK, hall, 0, 27); b.ridge(COPPER, BRICK, b.grown(hall, 0.4), 26.9, 32, [0.2, 0.2]);
  // Offices around a yard at the west, under red tiles.
  const office = [[-2026, 200], [-1953, 209], [-1962, 346], [-2042, 332]], yard = b.grown(office, -13.5);
  office.forEach((p, i) => { const n = (i + 1) % 4; wing([p, office[n], yard[n], yard[i]], 21.5, 27, TILE, [0, 0]); });
  // Walls with their windows. Each runs with its outside on the right.
  const E0 = east[1], E1 = east[2], S0 = south[0], S1 = south[1];
  b.row(PANE, E0, E1, 7, 2, 7.2, 15.8, { arch: true, inset: 4.5, frame: "stone #9a8c7c" });
  b.row(PANE, E0, E1, 14, 0.7, 18.6, 20.6, { inset: 3 }); b.row(DARK, E0, E1, 7, 0.9, 2, 3.8, { inset: 4.5 });
  b.row(DARK, S0, S1, 17, 3, 0.2, 5.4, { arch: true, inset: 2, frame: "stone #8f7f70" });
  b.row(PANE, S0, S1, 13, 1.5, 8.4, 13.6, { inset: 3, frame: "stone #8f7f70" }); b.row(PANE, S0, S1, 34, 0.8, 18.4, 20.6, { inset: 2 });
  for (const [p, q, n] of [[office[0], office[1], 11], [office[2], office[3], 12], [office[3], office[0], 20]]) for (const [z, h] of [[2, 2.4], [7, 3], [12, 3], [17, 2]]) b.row(PANE, p, q, n, 1.2, z, z + h, { inset: 1.5 });
  for (const [z, h] of [[2, 2.4], [7, 3.2], [12.4, 3]]) { b.row(PANE, E1, [-1826, 371], 5, 1.2, z, z + h, { inset: 2 }); b.row(PANE, north[2], north[3], 9, 1.2, z, z + h, { inset: 1.5 }); }
  // The turrets, each with its own spire.
  const turret = (c, r, top, tip, cap) => { b.lathe(BRICK, c, [[0, r], [top, r]], 12); b.lathe(GREEN, c, [[top, r + 0.5], [top + 0.8, r + 0.5], [top + 2, r * 0.75], ...cap.map(([z, k]) => [top + z, k]), [tip, 0.05]], 10); };
  turret([-1948, 206], 2.6, 30, 50, [[3, 1.5], [9, 1.4], [9.6, 1.9], [10.6, 0.7], [11.6, 1], [12.6, 0.3]]);
  turret([-1785, 366], 2.8, 37, 50, [[3, 1.3], [3.8, 1.9], [5.2, 0.8], [7.4, 0.8], [8.4, 0.3]]);
  turret([-1967, 346], 2.6, 30, 48, [[4, 1.7], [9, 1.2], [10, 0.4]]);
  b.lathe(GREEN, [-1900, 256], [[27, 2.6], [32, 2], [35, 1.3], [44, 0.05]], 8);
  b.lathe(GREEN, [-1909, 318], [[27, 2.2], [30, 1.6], [35, 0.05]], 8);
  return { b, o };
}

// ---------------------------------------------------------------- Riddarholm Church
function riddarholm() {
  const o = [-847.5, -355], b = plan(o), RED = "brick #a4543d", ROOF = "slate #54605c", IRON = "metal #22262a", GRAY = "stone #a9a59b", tower = [[-855, -367], [-836, -362], [-840, -343], [-859, -347]];
  b.block(RED, b.grown(tower, 1.1), 0, 26, GREEN); b.block(RED, b.grown(tower, 0.3), 26, 34); b.block("stone #a8a07e", b.grown(tower, 0.9), 34, 34.7); b.block(RED, tower, 34.7, 49.4, IRON);
  tower.forEach((p, i) => { const q = tower[(i + 1) % 4]; b.row(PANE, p, q, 1, 2.7, 36, 46.4, { arch: true }); const [g, h] = [b.grown(tower, 0.3)[i], b.grown(tower, 0.3)[(i + 1) % 4]]; b.row("paint #1d1d1f", g, h, 1, 2.4, 29.3, 31.7); b.row("gold #c9a24a", g, h, 1, 1.2, 29.9, 31.1); b.lathe(RED, p, [[26, 1.1], [51, 0.9]], 8); b.lathe(IRON, p, [[50.6, 1], [61, 0.06]], 8); });
  // The cast iron spire is open: ribs, hoops and braces around a thin dark core.
  const wide = (z) => along([[49.4, 5], [54, 4], [60, 3.05], [68, 2], [77, 1], [84, 0.25]], z), rib = (i, z) => { const a = ((i + 0.5) / 8) * 2 * PI + 0.2; return [o[0] + 2 * wide(z) * cos(a), o[1] + 2 * wide(z) * sin(a)]; };
  b.lathe(IRON, o, [49.4, 54, 60, 68, 77, 84].map((z) => [z, max(0.12, wide(z) * 0.5)]), 8);
  const hoops = [49.6, 53, 56.4, 59.8, 63.2, 66.6, 70, 73.4, 76.8, 80.2, 83.6];
  hoops.forEach((z, k) => { for (let i = 0; i < 8; i++) { b.bar(IRON, rib(i, z), z, rib(i + 1, z), z, 0.22); const up = hoops[k + 1]; if (!up) continue; b.bar(IRON, rib(i, z), z, rib(i, up), up, 0.3); b.bar(IRON, rib(i, z), z, rib(i + 1, up), up, 0.14); } });
  b.bar("gold #c9a24a", o, 83.6, o, 86.6, 0.2); b.bar("gold #c9a24a", [o[0] - 1.6, o[1]], 85.6, [o[0] + 1.6, o[1]], 85.6, 0.2);
  // Nave and choir under one steep roof.
  const nave = [[-834, -371], [-756, -352], [-765, -314], [-843, -333]], end = b.blend(nave[1], nave[2], 0.5);
  b.block(RED, nave, 0, 14.5); b.ridge(ROOF, RED, b.grown(nave, 0.4), 14.4, 24.5);
  const apse = [[-757, -350], [-741, -344], [-734, -337], [-735, -325], [-743, -317], [-763, -316]];
  b.block(RED, apse, 0, 14.5); { const r = b.grown(apse, 0.4); r.forEach((p, i) => i < r.length - 1 && b.s.tri(ROOF, b.at(p, 14.4), b.at(r[i + 1], 14.4), b.at(end, 24.4))); }
  for (let i = 1; i < 4; i++) b.row(PANE, apse[i - 1], apse[i], 1, 2.4, 4, 12.4, { arch: true });
  b.lathe(IRON, b.blend(end, o, 0.05), [[23, 1.3], [29, 1.2], [30, 1.5], [31, 0.6], [38, 0.05]], 8);
  // The royal burial chapels.
  const chapel = (c, r, eave, top, tip, wall, n = 8) => { b.lathe(wall, c, [[0, r], [eave, r]], n, 0.5); b.lathe(ROOF, c, [[eave, r + 0.3], ...[0.2, 0.4, 0.6, 0.8].map((t) => [eave + (top - eave) * sin((t * PI) / 2), (r + 0.1) * cos((t * PI) / 2)]), [top, 0.9], [top + 3, 0.8], [top + 3.6, 1], [top + 4.4, 0.3], [tip, 0.05]], 16); for (let i = 0; i < n; i++) { const p = (k) => { const a = ((k + 0.5) / n) * 2 * PI; return [c[0] + 2 * r * cos(a), c[1] + 2 * r * sin(a)]; }; b.row(PANE, p(i), p(i + 1), 1, 1.5, 3.5, 8.5, { arch: true }); } };
  chapel([-762, -308], 6.2, 13, 19.5, 26, GRAY); b.lathe(GOLD, [-762, -308], [[12.8, 6.7], [13.3, 6.7]], 16); b.lathe(GOLD, [-762, -308], [[19.4, 1.1], [22.6, 1], [24, 0.2]], 8);
  chapel([-746, -358], 5, 13.5, 18, 32, RED); chapel([-771, -363], 5, 12, 16.5, 30, RED); chapel([-793, -369], 4.2, 11, 15, 24, RED);
  for (const r of [[[-810, -311], [-789, -306], [-786, -319], [-808, -324]], [[-833, -329], [-829, -316], [-816, -313], [-815, -324]]]) { b.block(RED, r, 0, 11); b.lathe(ROOF, b.mid(r), [[10.8, 5], [13, 4], [15, 1.4], [17, 0.9], [22, 0.05]], 12); }
  return { b, o };
}

// ---------------------------------------------------------------- Vasa Museum, as sections
function vasa() {
  const scene = JSON.parse(readFileSync(`${folder}scene.json`, "utf8")), id = "w27288534", ROOFS = ["flat", "pointed", "dome", "gable", "slope"], file = `${folder}buildings/${id}.json`;
  let kept; try { kept = JSON.parse(readFileSync(file, "utf8")).sections.filter((s) => !s.mast); } catch { /* the first time */ }
  const pieces = scene.parts.filter((p) => p[9] === id && (p[6] === "" || p[6] === undefined));
  const base = pieces.length > 5 ? pieces.map((p) => ({ outline: Array.from({ length: (p.length - 10) / 2 }, (_, i) => latLon([p[10 + i * 2], p[11 + i * 2]])), top: p[0] / 2, ...(p[2] && { roof: ROOFS[p[2]], roofHeight: p[3] / 2, ...(p[2] === 4 && { slopeToward: p[4] }) }), wall: p[0] > 60 ? "#5a4034" : "#4b3a32", roofColor: "#5b6461", windows: "none" })) : kept.slice(0, 20);
  const round = (c, r) => Array.from({ length: 6 }, (_, i) => latLon([c[0] + 2 * r * cos((i / 6) * 2 * PI), c[1] + 2 * r * sin((i / 6) * 2 * PI)])), RED = "#a8323a", masts = [];
  for (const [c, foot, top] of [[[2226, 588], 10, 47], [[2230, 525], 14, 57], [[2238, 468], 14, 44]]) {
    const mid = foot + (top - foot) * 0.55;
    masts.push({ outline: round(c, 0.55), base: foot, top: mid, wall: RED, roofColor: RED, windows: "none" }, { outline: round(c, 0.38), base: mid, top, wall: RED, roofColor: RED, windows: "none" });
    for (const [t, half] of [[0.2, 6], [0.55, 4], [0.86, 2.6]]) { const z = foot + (top - foot) * t, x = half * 2; masts.push({ outline: [[c[0] - x, c[1] - 0.6], [c[0] + x, c[1] - 0.6], [c[0] + x, c[1] + 0.6], [c[0] - x, c[1] + 0.6]].map(latLon), base: z, top: z + 0.5, wall: RED, roofColor: RED, windows: "none" }); }
  }
  mkdirSync(`${folder}buildings`, { recursive: true });
  const about = { id, name: "Vasa Museum", by: "jgerell", shapeSources: ["https://www.openstreetmap.org/way/27288534", "https://commons.wikimedia.org/wiki/File:Stockholm_Vasa_Museum_and_Nordic_Museum_09.jpg"], notes: "The walls, roofs and their heights are OpenStreetMap's. Colors, and the places and heights of the three red masts, which stand for the ship's own, are estimated from an openly licensed photo.", sections: [...base, ...masts] };
  writeFileSync(file, `${JSON.stringify(about, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]")}\n`);
  console.log(`Vasa Museum: ${about.sections.length} sections.`);
}

// ---------------------------------------------------------------- on the map
const MODELS = {
  "city-hall": [cityHall, { id: "stockholm-city-hall", name: "Stockholm City Hall", building: "r29368", notes: "Drawn in code. The plan is from OpenStreetMap, and the height of 106 m from the City of Stockholm. Heights of the brickwork, lantern, roofs and turrets, and the windows, are estimated from openly licensed photos on Wikimedia Commons by Pudelek (CC BY-SA 4.0) and of Stockholm town hall (CC BY-SA 4.0). Architect: Ragnar Östberg." }],
  riddarholm: [riddarholm, { id: "riddarholm-church", name: "Riddarholm Church", building: "w23841420", notes: "Drawn in code. The plan is from OpenStreetMap, and the height of 86.6 m from the Skyscraper Center. Heights of the parts, the pattern of the cast iron spire, the windows and the chapels are estimated from an openly licensed photo on Wikimedia Commons (CC BY 3.0)." }],
};
for (const [key, [draw, about]] of Object.entries(MODELS)) {
  if (wanted && wanted !== key) continue;
  const { b, o } = draw(), out = mkdtempSync(join(tmpdir(), "stockholm-")), file = join(out, "model.glb");
  try { writeFileSync(file, glb(b.s)); if (!process.env.FAR) await addLandmark(folder, file, { ...about, at: latLon(o), by: "jgerell", source: SELF, license: "ODbL-1.0", credit: "OpenCities, landmarks of Stockholm drawn in code" }, console.log); await saveFar(about.id, readFileSync(file), 1100); } finally { rmSync(out, { recursive: true }); }
}
if (!wanted || wanted === "vasa") vasa();

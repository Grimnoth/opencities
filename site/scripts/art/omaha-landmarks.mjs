// Omaha's landmarks: the Desert Dome, the Bob Kerrey Pedestrian Bridge and the Mutual of Omaha tower as 3D models, and four buildings as sections.
// Heights are in meters above the sea, from the 2016 US Geological Survey laser scan (USGS_LPC_NE_Eastern_UA_2016_LAS_2018), unless a line says otherwise. Outlines follow the scan and OpenStreetMap.
// Usage, from the main folder: node site/scripts/art/omaha-landmarks.mjs places/us/omaha [dome|bridge|mutual|buildings], and after the bridge: npm run roads -- places/us/omaha
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";

const [folder = "places/us/omaha", only] = process.argv.slice(2), { PI, abs, cos, hypot, max, min, round, sin, sqrt } = Math;
const BY = "william-wei-zhu", SCAN = "https://www.usgs.gov/3d-elevation-program", CHECKED = "2026-12-30", PHOTO = "https://commons.wikimedia.org/wiki/File:";
const { center } = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), { to } = project(center), hills = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")).hills, ground = groundFrom(hills);
const short = (v) => round(v * 1e7) / 1e7;
/** Turns meters east and north of a spot into [lat, lon]. */
const from = ([lat, lon]) => ([x, y]) => [short(lat + y / 111320), short(lon + x / (111320 * cos((center[0] * PI) / 180)))];
const groundAt = ([lat, lon]) => ground(to({ lat, lon }));

async function put(name, g, o) {
  if (only && only !== name) return;
  const dir = mkdtempSync(join(tmpdir(), "omaha-")), file = join(dir, `${name}.glb`);
  try { writeFileSync(file, glb(g)); await addLandmark(folder, file, { by: BY, source: `https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/omaha-landmarks.mjs`, license: "MIT", ...o }, console.log); } finally { rmSync(dir, { recursive: true }); }
}

/** The glass dome of the Desert Dome: a sphere cut into triangles as a geodesic dome is, on a wall of rough stone. */
async function dome() {
  const spot = from([41.2260166, -95.9277461])([-1.8, -36.2]), zero = groundAt(spot), g = shape(), y = (h) => h - zero;
  const R = 35.3, MID = 344.2, SILL = 348.6, N = 12, FRAME = "metal #d3d8db", PANES = ["glass #8ea6b2", "glass #9db3bd", "glass #7f98a6"], t = (1 + sqrt(5)) / 2;
  // An icosahedron with one corner straight up
  const top = [0, 1, 0], ring = (h, turn) => Array.from({ length: 5 }, (_, i) => { const a = ((i + turn) / 5) * 2 * PI, r = 2 / sqrt(5); return [r * cos(a), h, r * sin(a)]; }), up = ring(1 / sqrt(5), 0), low = ring(-1 / sqrt(5), 0.5);
  const faces = up.flatMap((a, i) => { const b = up[(i + 1) % 5]; return [[top, a, b], [a, low[i], b], [low[i], low[(i + 1) % 5], b]]; });
  const floor = (SILL - MID) / R, edge = sqrt(1 - floor * floor);
  // Corners under the sill move onto it, so the lowest panes end in a straight ring.
  const fit = (p) => { const l = hypot(...p), q = p.map((v) => v / l); if (q[1] >= floor) return q; const f = edge / hypot(q[0], q[2]); return [q[0] * f, floor, q[2] * f]; }, on = (q, r) => [q[0] * r, y(MID) + q[1] * r, q[2] * r], key = (q) => q.map((v) => v.toFixed(4)).join(), done = new Set();
  let k = 0;
  for (const [a, b, c] of faces) {
    const p = (i, j) => a.map((v, n) => (v * (N - i - j) + b[n] * i + c[n] * j) / N), under = (q) => q[1] / hypot(...q) < floor - 1e-9;
    const pane = (...raw) => {
      if (raw.every(under)) return;
      let q = raw.map(fit); if (new Set(q.map(key)).size < 3) return;
      const [u, v, w] = q, n = [0, 1, 2].map((i) => { const [e, f] = [(i + 1) % 3, (i + 2) % 3]; return (v[e] - u[e]) * (w[f] - u[f]) - (v[f] - u[f]) * (w[e] - u[e]); }); if (hypot(...n) < 1e-7) return;
      if (n[0] * u[0] + n[1] * u[1] + n[2] * u[2] < 0) q = [u, w, v];
      g.tri(PANES[(k++ * 7) % 3], ...q.map((s) => on(s, R - 0.25)));
      q.forEach((s, i) => { const o = q[(i + 1) % 3], id = [key(s), key(o)].sort().join("|"); if (done.has(id)) return; done.add(id); g.bar(FRAME, on(s, R), on(o, R), 0.3, 0.34); });
    };
    for (let i = 0; i < N; i++) for (let j = 0; i + j < N; j++) { pane(p(i, j), p(i + 1, j), p(i, j + 1)); if (i + j + 1 < N) pane(p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)); }
  }
  const wheel = (r, h) => Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 2 * PI; return [r * cos(a), h, -r * sin(a)]; });
  g.skin("stone #a08468", [wheel(35.9, -5), wheel(35.9, y(347.4))]);
  g.skin("concrete #cdbfa6", [wheel(36.5, y(347.4)), wheel(36.5, y(SILL + 0.1))], { base: true });
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 2 * PI, q = [36.1 * cos(a), 0, 36.1 * sin(a)]; g.box("concrete #cdbfa6", q[0], q[2], 1, 1, -5, y(347.5)); }
  g.skin("metal #c3c9cc", [wheel(2.9, y(378.9)), wheel(2.9, y(381.4)), wheel(1.6, y(383.8))]);
  await put("dome", g, { id: "desert-dome", name: "Desert Dome", building: "w188284570", at: spot, notes: "Drawn in code. The size and curve of the dome, its cap and its foot are measured from the 2016 US Geological Survey laser scan. The pattern of triangles is that of a geodesic dome with about as many panes as the real one, not a copy of its plan. The glass is drawn without the desert behind it. The stone wall, the frame's thickness and the colors are estimated from openly licensed photos." });
}

/** The middle of the deck as [east, north, height], in meters from the map's center. East and north are OpenStreetMap's, moved 1 m south where the scan has the deck. */
const DECK = [[792.5, 1087.7, 309.5], [802.7, 1082.2, 310.1], [813.9, 1076.9, 310.7], [827.3, 1071.8, 311.5], [841.3, 1067.7, 312.2], [861.1, 1063.4, 313.2], [875.9, 1061.6, 313.9], [885.5, 1061, 314.3], [901.8, 1060.8, 314.8], [914.9, 1061.7, 315], [929, 1063.6, 315.2], [954.3, 1068.9, 315.3], [966, 1070.8, 315.1], [978.2, 1071.8, 314.9], [994, 1072.1, 314.5], [1004, 1071.8, 314.2], [1014.9, 1071, 313.7], [1028, 1068.9, 313], [1043.4, 1065.4, 312.3], [1057.6, 1061, 311.5], [1071.6, 1055.3, 310.8], [1085.4, 1048.9, 310], [1098.7, 1041.7, 309.3], [1111.5, 1033, 308.6], [1124.5, 1022.8, 307.9], [1136.3, 1011.9, 307.2], [1149, 1000, 306.5], [1158.5, 988, 306], [1166, 977, 305.5], [1176.7, 959, 304.9], [1189, 936, 304.2], [1198, 923, 303.8], [1210.6, 907, 303.4], [1223, 893, 303.1], [1239, 879, 302.7], [1255, 867, 302.5], [1270, 858, 302.5], [1286, 850, 302.4], [1305, 843, 302.4], [1316, 839.5, 302.4], [1374, 824, 302.2]];
/** Both masts: where they stand, which side of the deck that is (1 is north), and their top. */
const MASTS = [{ at: [868.5, 1067], side: 1, top: 358.8 }, { at: [1020.5, 1065.5], side: -1, top: 358.8 }], WATER = 295;

async function bridge() {
  const home = [944.5, 1067], zero = 315.2, spot = from(center)(home), g = shape(), P = ([e, n, h]) => [e - home[0], h - zero, home[1] - n];
  const STEEL = "metal #a9b1b5", RAIL = "metal #b9c1c5", MAST = "concrete #dcddd8", CABLE = "metal #e3e6e6", s = [0]; for (let i = 1; i < DECK.length; i++) s.push(s[i - 1] + hypot(DECK[i][0] - DECK[i - 1][0], DECK[i][1] - DECK[i - 1][1]));
  /** A spot along the deck, `m` meters to its north side and `up` over it. */
  const on = (d, m = 0, up = 0) => { d = min(s.at(-1), max(0, d)); let i = 1; while (s[i] < d) i++; const [a, b] = [DECK[i - 1], DECK[i]], f = (d - s[i - 1]) / (s[i] - s[i - 1]), l = hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * f - ((b[1] - a[1]) / l) * m, a[1] + (b[1] - a[1]) * f + ((b[0] - a[0]) / l) * m, a[2] + (b[2] - a[2]) * f + up]; };
  const long = s.at(-1), HALF = 2.45, steps = Math.ceil(long / 5), last = 590;
  for (let i = 0; i < steps; i++) {
    const [d, e] = [(i / steps) * long, ((i + 1) / steps) * long]; if (e > last) break;
    for (const m of [-1, 1]) {
      g.bar(STEEL, P(on(d, m * 1.9, -0.75)), P(on(e, m * 1.9, -0.75)), 0.3, 0.8);
      for (const [h, w] of [[1.35, 0.12], [0.95, 0.05], [0.6, 0.05], [0.25, 0.05]]) g.bar(RAIL, P(on(d, m * (HALF + 0.05), h)), P(on(e, m * (HALF + 0.05), h)), w);
      for (const q of [0, 0.5]) { const v = d + (e - d) * q; g.bar(RAIL, P(on(v, m * (HALF + 0.05), -0.3)), P(on(v, m * (HALF + 0.05), 1.35)), 0.1); }
    }
    g.bar(STEEL, P(on(d, -HALF, -0.5)), P(on(d, HALF, -0.5)), 0.25, 0.4);
  }
  for (const { at: [e, n], side, top } of MASTS) {
    const near = s.reduce((b, v, i) => (hypot(DECK[i][0] - e, DECK[i][1] - n) < b[0] ? [hypot(DECK[i][0] - e, DECK[i][1] - n), v] : b), [1e9, 0])[1];
    let where = near; for (let d = near - 20; d < near + 20; d += 0.5) { const p = on(d), q = on(where); if (hypot(p[0] - e, p[1] - n) < hypot(q[0] - e, q[1] - n)) where = d; }
    // Eight-sided and slimmer toward the top, with an open steel head that holds the cables
    const oct = (r, h) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * 2 * PI; return P([e + r * cos(a), n + r * sin(a), h]); }), HEAD = top - 7;
    g.skin(MAST, [oct(3.6, WATER - 6), oct(3.6, WATER + 1.5)]); g.skin(MAST, [oct(1.65, WATER + 1), oct(1.55, 316), oct(1.15, HEAD)]);
    for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) g.bar("metal #7d868b", P([e + a * 0.75, n + b * 0.75, HEAD]), P([e + a * 0.75, n + b * 0.75, top]), 0.3);
    for (let h = HEAD + 0.5; h < top; h += 1.1) g.box("metal #8b9498", P([e, 0, 0])[0], P([0, n, 0])[2], 1.7, 1.7, h - zero, h - zero + 0.25);
    g.box("lamp #f4efdf", P([e, 0, 0])[0], P([0, n, 0])[2], 0.8, 0.8, HEAD - zero, top - 0.4 - zero);
    // One fan of cables to the deck's inner edge on each side of the mast. The spans are 506 feet between the masts and 253 behind each.
    for (const way of [-1, 1]) for (let k = 0; k < 11; k++) {
      const d = where + way * (11 + (k * 62) / 10), foot = on(d, side * 3.4, 0.1);
      g.bar(CABLE, P(foot), P([e, n, HEAD + 0.8 + (k / 10) * 5.4]), 0.13);
      g.bar(STEEL, P(on(d, side * HALF, -0.5)), P(on(d, side * 3.5, -0.1)), 0.3, 0.45);
    }
  }
  // Plain columns under both ends, where the scan can't see them
  for (const d of [28, 54, ...Array.from({ length: 9 }, (_, i) => 311 + i * 29)]) { const p = on(d, 0, -1.1), low = groundAt(from(center)(p)) - 2, c = P(p); g.box(MAST, c[0], c[2], 1.1, 1.1, low - zero, c[1]); g.bar(MAST, P(on(d, -2.2, -1.2)), P(on(d, 2.2, -1.2)), 1, 0.7); }
  await put("bridge", g, { id: "bob-kerrey-pedestrian-bridge", name: "Bob Kerrey Pedestrian Bridge", building: "w454976793", replaces: [], open: true, at: spot, credit: "US Geological Survey 3D Elevation Program", road: { height: zero, width: 5.2, ends: [DECK[0], DECK.at(-1)].map((p) => from(center)(p).slice(0, 2)), along: DECK.map((p) => [...from(center)(p), p[2]]) }, notes: "Drawn in code. The line of the deck follows OpenStreetMap, moved up to 1 m where the 2016 US Geological Survey laser scan has it. The deck's heights and the place and top of both masts are from that scan. The number of cables, the railings, the girders, the columns under both ends and the colors are estimated from openly licensed photos." });
}

/** The Mutual of Omaha tower, which is newer than the scan. Its height is published, and its plan is from OpenStreetMap. */
async function mutual() {
  const spot = from([41.2577327, -95.9356804])([40.4, 42.8]), g = shape(), TOP = 206.35, POD = 40, GLASS = "glass #6d8798", DARK = "glass #46596a", LINE = "metal #aebbc3", FIN = "metal #c8d0d4";
  /** The tower's plan at one height: long sides that bow out, and a dark slot down the middle of both ends. */
  const plan = (k, h) => {
    const X = 42.5 * k, D = 14.4 * k, BOW = 3.1, out = [], bow = 10;
    for (let i = 0; i <= bow; i++) { const u = -1 + (2 * i) / bow; out.push([u * X, -(D + BOW * (1 - u * u))]); }
    out.push([X, -3.2], [X - 1.5, -3.2], [X - 1.5, 3.2], [X, 3.2]);
    for (let i = 0; i <= bow; i++) { const u = 1 - (2 * i) / bow; out.push([u * X, D + BOW * (1 - u * u)]); }
    out.push([-X, 3.2], [-X + 1.5, 3.2], [-X + 1.5, -3.2], [-X, -3.2]);
    return out.map(([x, v]) => [x + 1.6, h, -(v + 1.8)]);
  };
  const size = (h) => 1 - 0.085 * max(0, (h - 110) / 96) ** 1.7 - 0.05 * max(0, (90 - h) / 50) ** 1.7;
  const slot = (i, n) => { const j = i % n; return (j >= 11 && j <= 13) || j >= n - 4; };
  const walls = (a, b, m) => a.forEach((p, i) => { const j = (i + 1) % a.length; g.quad(m ?? (slot(i, a.length) && i !== 10 ? DARK : GLASS), p, a[j], b[j], b[i]); });
  const FLOOR = 4.1; let h = POD;
  for (; h + FLOOR < 201; h += FLOOR) { walls(plan(size(h), h), plan(size(h + FLOOR), h + FLOOR - 0.45)); walls(plan(size(h + FLOOR) * 1.002, h + FLOOR - 0.45), plan(size(h + FLOOR) * 1.002, h + FLOOR), LINE); }
  walls(plan(size(h), h), plan(size(TOP), TOP));
  // The crown is an open screen that is lit at night.
  const rim = plan(size(TOP), TOP), low = plan(size(TOP) * 0.985, TOP - 1.1), roof = plan(size(TOP) * 0.97, TOP - 4.5);
  g.skin("concrete #9da3a6", [plan(size(TOP) * 0.97, TOP - 5), roof]); walls(low, rim, "lamp #f2ecd9");
  // Fins from the podium to the crown
  const base = plan(1, 0); for (const i of base.keys()) if (!(i % 2) || !slot(i, base.length)) for (let z = POD; z < TOP - 4; z += 20) { const z1 = min(TOP, z + 20), a = plan(size(z) * 1.004, z)[i], b = plan(size(z1) * 1.004, z1)[i]; g.bar(FIN, a, b, 0.28); }
  // The parking podium, with the tower's east end coming down through it to the street
  const X = 40.2, Z = 42.6, ring = (e, y) => [[-X - e, y, Z + e], [X + e, y, Z + e], [X + e, y, -Z - e], [-X - e, y, -Z - e]];
  g.skin(DARK, [ring(-0.6, -4), ring(-0.6, 6)]);
  for (let y = 6; y < POD - 1; y += 4.25) { g.skin("glass #8fa1ab", [ring(0, y), ring(0, y + 3.6)], { base: true }); g.skin("metal #b7bfc3", [ring(0.12, y + 3.6), ring(0.12, y + 4.25)], { base: true }); }
  for (const e of [-1, 1]) for (let x = -X; x <= X + 0.1; x += X / 8) g.box("metal #b7bfc3", x, e * (Z + 0.1), 0.35, 0.35, 0, POD);
  g.box(GLASS, 30.5, -1.8, 24, 33, -4, POD + 0.5); g.box(DARK, 31, -1.8, 23.5, 6.4, -4, POD + 0.5);
  await put("mutual", g, { id: "mutual-of-omaha-tower", name: "Mutual of Omaha Headquarters Tower", building: "w1550470503", replaces: ["w1315233225", "w1550470401"], at: spot, notes: "Drawn in code. The height is published, and the plan is from OpenStreetMap, because the building is newer than the laser scan. The podium's height is OpenStreetMap's. How far the sides bow, the floors, the fins and the colors are estimated from openly licensed photos." });
}

/** Buildings as sections. `y` is the average ground around each, and heights are above the sea. */
function draw(id, name, origin, y, height, shapeSources, notes, build) {
  const at = from(origin), sections = [], ring = (r, lo, hi, wall, more = {}) => sections.push({ outline: r.map(at), ...(lo > y ? { base: round((lo - y) * 100) / 100 } : {}), top: round((hi - y) * 100) / 100, wall, windows: "none", roof: "flat", ...more });
  build({ ring, box: ([x0, x1, y0, y1], lo, hi, wall, more) => ring([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], lo, hi, wall, more) });
  mkdirSync(join(folder, "buildings"), { recursive: true });
  writeFileSync(join(folder, "buildings", `${id}.json`), `${JSON.stringify({ id, name, by: BY, facts: { height: { ...height, checked: CHECKED } }, shapeSources, notes, sections }, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]")}\n`);
  console.log(id, name, sections.length, "sections, top", max(...sections.map((s) => s.top)));
}

function buildings() {
  if (only && only !== "buildings") return;
  draw("w1366272332", "First National Bank Tower", [41.2591598, -95.9374584], 318.7, { value: 193.3, source: "https://www.skyscrapercenter.com/omaha/one-first-national-center/1875" }, [SCAN, `${PHOTO}Downtown_Omaha_Skyline.jpg`], "The setbacks and their heights are from the 2016 US Geological Survey laser scan, whose highest point agrees with the published height to within a meter. The fins of the crown, the windows and the colors are estimated from openly licensed photos.", ({ box }) => {
    const STONE = "#c5c7c5", BLUE = "#8ea1ae", W = { windows: "separate", roofColor: "#a7a9a8" };
    box([-54, -41, -36, 4], 0, 386.5, STONE, W); box([-41, -11, -38, -35], 0, 386.5, STONE, W); box([-52, -41, -20, -11], 386.5, 391, STONE);
    box([-41, 1, -35, 4], 0, 465.5, STONE, W); box([-38, 8, -32, 1], 0, 486.5, STONE, W); box([-43, -38, -20, -10], 386.5, 475, STONE, W);
    box([-36, 9, -27, -8], 318, 506.5, BLUE, { windows: "glass", roofColor: "#a7a9a8" }); box([-29, -18, -21, -13], 506.5, 512, "#b4b9bb");
    for (let x = -36; x < 9; x += 4) for (const y of [-27.4, -8.6]) box([x, x + 1.3, y, y + 1], 486.5, 510.5, STONE);
    for (let y = -24; y < -9; y += 4) for (const x of [-36.5, 8.5]) box([x, x + 1, y, y + 1.3], 486.5, 510.5, STONE);
  });
  draw("w240973930", "WoodmenLife Tower", [41.2581022, -95.9395249], 331.7, { value: 145.7, source: "https://newsroom.woodmenlife.org/woodmenlife-changing-iconic-lettering-at-the-top-of-the-tower/" }, [SCAN, "https://commons.wikimedia.org/wiki/File:Office_buildings_in_downtown_Omaha.jpg"], "The shape and its heights are from the 2016 US Geological Survey laser scan. The published 478 feet count from the low side of the sloping site, and the shape counts from the average ground, so it is about 4 m lower. The ribs, the band for the sign and the colors are estimated from openly licensed photos.", ({ box }) => {
    const WHITE = "#e3e1da";
    box([-9, 41, -35, 1], 0, 354.8, "#d4d0c6", { windows: "separate" }); box([0.7, 39.3, -31.5, -0.7], 354.8, 456, "#55606a", { windows: "glass" });
    box([1, 39, -31, -1], 456, 461, "#3d454c"); box([0, 40, -32.2, 0], 461, 467.5, WHITE, { roofColor: "#bdbbb4" }); box([12, 30, -26, -10], 467.5, 472.9, "#c9c7c0");
    for (let i = 0; i <= 20; i++) for (const y of [-32.2, -0.9]) box([i * 1.94, i * 1.94 + 1, y, y + 0.9], 354.8, 456, WHITE);
    for (let i = 1; i < 16; i++) for (const x of [0, 39.1]) box([x, x + 0.9, -32.2 + i * 1.97, -31.2 + i * 1.97], 354.8, 456, WHITE);
    for (const x of [0, 39]) for (const y of [-32.2, -1]) box([x, x + 1, y, y + 1], 354.8, 461, WHITE);
  });
  draw("w107367985", "Durham Museum", [41.2515718, -95.9289968], 314.6, { value: 29.7, source: SCAN }, [SCAN, "https://preservation.omaha.gov/wp-content/uploads/2024/10/BD-003-NR_Omaha_Union_Station_NHL.pdf"], "The blocks and their heights are from the 2016 US Geological Survey laser scan, and their order from the landmark nomination. The height is the scan's highest roof over the average ground, which is lower than the parking deck on the north side. The windows, piers and colors are estimated from the nomination and openly licensed photos.", ({ box }) => {
    const CREAM = "#e2d6bd", TRIM = "#d6c8ab", ROOF = { roofColor: "#b9b2a3" }, W = { windows: "separate", ...ROOF }, GLASS = { windows: "glass" };
    // The platform level along the tracks, then the west entrance, the Great Hall and the wings to the east
    box([0, 152, -36.5, -24], 0, 323.5, CREAM, W); box([28, 64, -35, -24], 323.5, 327, CREAM, W); box([0, 152, -26, 0], 0, 323, CREAM, W);
    box([0, 5.5, -24, -0.2], 323, 332.2, CREAM, W); box([0, 5, -19, -5], 323, 337.8, CREAM, ROOF); for (const y of [-19.4, -6.4]) box([-0.6, 1.6, y, y + 1.8], 314, 334.5, TRIM);
    box([-0.35, 0.3, -15.5, -8.5], 324, 334, "#5c6a73", GLASS); for (const y of [-14, -11.6, -9.2]) box([-0.55, 0.2, y - 0.25, y + 0.25], 324, 334, TRIM);
    box([5, 24, -21, -2.5], 323, 331, CREAM, W); box([5, 24, -17, -6], 331, 335, CREAM, W);
    box([23, 70, -25.5, 0.4], 323, 344.3, CREAM, ROOF); for (const x of [21.5, 67.8]) for (const y of [-26.3, -2]) box([x, x + 3.6, y, y + 3.2], 314, 341.2, TRIM); for (const x of [21.8, 69.8]) box([x, x + 1.4, -21, -4], 323, 341, CREAM);
    for (const [y, out] of [[0.35, 0.75], [-26, -25.45]]) for (let i = 0; i < 5; i++) { const x = 30.2 + i * 6.7; box([x, x + 5, y, out], 328.5, 341.3, "#4f6171", GLASS); for (const f of [1.6, 3.2]) box([x + f, x + f + 0.25, y - 0.1, out + 0.1], 328.5, 341.3, TRIM); }
    for (let i = 0; i <= 5; i++) { const x = 28.6 + i * 6.7; box([x, x + 1.5, 0.3, 1.1], 323, 342.6, TRIM); box([x, x + 1.5, -26.3, -25.4], 323, 342.6, TRIM); }
    for (const x of [24.5, 61]) { box([x, x + 7, 0, 3], 314, 327.3, CREAM, W); box([x + 0.6, x + 6.4, 0, 1.4], 327.3, 333, TRIM); }
    box([70, 81, -21, -1.5], 323, 331.9, CREAM, W); box([70, 81, -17, -6], 331.9, 335, CREAM, W); box([81, 104.5, -25.5, -1.5], 323, 334.3, CREAM, W); box([104.5, 114.4, -25.5, -1.4], 323, 332, CREAM, W); box([114.2, 117.6, -18, -13], 323, 335.6, TRIM);
    box([128.4, 141, 0, 2.3], 0, 320, CREAM, W); box([141, 152.6, 0, 5.5], 0, 318, CREAM, W);
  });
  draw("w256985023", "Joslyn Art Museum", [41.2604675, -95.9463988], 353, { value: 21, source: SCAN }, [SCAN, "https://joslyn.org/about/building-architecture/", `${PHOTO}Joslyn_Art_Museum_2024.jpg`], "The 1931 building, the north pavilion and the glass hall between them are from the 2016 US Geological Survey laser scan. The curved east pavilion is newer: its outline is from OpenStreetMap, and its height is estimated from an openly licensed photo. The columns, steps and colors are estimated from photos too.", ({ box, ring }) => {
    const PINK = "#cfada0", SHADE = "#bf9c90", ROOF = { roofColor: "#a9a39b" }, SLATE = "#7b8480";
    box([-12, 75, -49.5, 0], 0, 367.6, PINK, ROOF); box([-17.4, 80, -38.6, -11.5], 0, 367.6, PINK, ROOF); box([-21.6, -17, -34.5, -15.4], 0, 367.2, PINK, ROOF);
    box([-12, 66, -42, -14], 367.6, 369.6, SHADE, ROOF); box([-11, 65, -41, -15], 369.6, 374, SHADE, { roof: "gable", roofHeight: 4.2, roofColor: SLATE }); box([66, 80, -38.6, -16], 353, 370.4, PINK, ROOF);
    // The east portico: a dark recess behind four columns, over a broad flight of steps
    box([79.9, 80.5, -33, -21.6], 356.8, 367, "#6d5a55"); for (let i = 0; i < 4; i++) { const y = -31.6 + i * 2.9; box([80.4, 81.6, y, y + 1.2], 356.8, 366.6, "#dcbfb2"); } box([80, 82, -33.6, -21], 366.6, 368.4, PINK); for (const y of [-38.6, -21.1]) box([80, 82.4, y, y + 5], 353, 368.4, PINK);
    for (let i = 0; i < 9; i++) box([80, 93 - i * 1.2, -34, -20.6], 353 + i * 0.42, 353 + (i + 1) * 0.42, "#d6b9ac"); for (const y of [-35.4, -20.6]) box([80, 93, y, y + 1.4], 352, 355.2, PINK);
    // The glass hall and the 1994 pavilion, with rows of skylights
    box([0, 67, -0.2, 7], 0, 367.4, "#8fa0a6", { windows: "glass", roofColor: "#93a1a5" }); box([7, 67.5, 7, 38.8], 0, 367.2, PINK, ROOF); for (const y of [18.5, 34.5]) box([13, 64, y, y + 3.4], 367.2, 369.2, "#d5d8d8", { windows: "glass" });
    // The newer pavilion: a pale curved floor over a glass one
    const NEW = [[75, 9], [75, 39], [86.7, 47.8], [96.3, 48.2], [132, 48.2], [132.8, 23], [130, 14.9], [124.7, 8.7], [117.3, 4.8], [102.9, -0.2], [80.6, -0.2]], mid = [103, 24], inner = NEW.map((p) => p.map((v, k) => mid[k] + (v - mid[k]) * 0.92));
    ring(inner, 0, 357.6, "#7e9097", { windows: "glass" }); ring(NEW, 357.6, 364.6, "#dbcfc6", { windows: "bands", roofColor: "#c9c4bd" });
  });
  draw("w186841960", "Center for Nursing Science", [41.2555039, -95.9747353], 365.8, { value: 14.2, source: SCAN }, [SCAN], "OpenStreetMap gives this building 32 floors, which is a mistake. The 2016 US Geological Survey laser scan has its roof about 14 m over the street. The colors are estimated.", ({ ring }) => ring([[0, 0], [26, 0], [26, 1], [33, 1], [33, 5], [35, 5], [35, 9], [31, 9], [31, 41], [25, 41], [25, 39], [0, 39]], 0, 380, "#b98d74", { windows: "bands", roofColor: "#b5b2ab" }));
}

/** Takes away a nameless sliver, joined from small sheds, that stuck out of the dome's wall, and the pages of two outlines that the Mutual of Omaha tower's model stands in for. */
function tidy() {
  const file = join(folder, "scene.json"), scene = JSON.parse(readFileSync(file, "utf8")), gone = [...(scene.gone ?? [])], old = new Set(gone), [x, y] = to({ lat: 41.2260166, lon: -95.9277461 }), mid = [x - 3.6, y - 72.4];
  let at = -1;
  const kept = scene.buildings.filter(([id, , ...r]) => { do at++; while (old.has(at)); const inWall = !id && r.some((v, i) => i % 2 === 0 && hypot(v - mid[0], r[i + 1] - mid[1]) < 73); if (inWall) gone.push(at); return !inWall; });
  if (kept.length < scene.buildings.length) writeFileSync(file, readFileSync(file, "utf8").endsWith("\n") ? `${JSON.stringify({ ...scene, buildings: kept, gone: gone.sort((a, b) => a - b) })}\n` : JSON.stringify({ ...scene, buildings: kept, gone: gone.sort((a, b) => a - b) }));
  for (const f of ["facts.json", "about.json"]) { const text = readFileSync(join(folder, f), "utf8"), next = text.split("\n").filter((l) => !/^\s*"(w1315233225|w1550470401)":/.test(l)).join("\n").replace(/,(\n\s*\})/g, "$1"); JSON.parse(next); if (next !== text) writeFileSync(join(folder, f), next); }
  console.log("Tidied:", scene.buildings.length - kept.length, "sliver");
}

if (!only || only === "dome") await dome();
if (!only || only === "bridge") await bridge();
if (!only || only === "mutual") await mutual();
buildings();
tidy();

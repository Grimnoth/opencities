// Parc de la Vallesa in Calpe: the maze of wooden posts with its tower and slide, the stone wall beside it, the barbecues and the picnic tables.
//   node --experimental-strip-types site/scripts/art/calpe-vallesa.mjs OUT.glb
//   npm run landmark -- places/es/calpe OUT.glb --building w94441364 --name "Parc de la Vallesa" ... (the whole command is in places/es/calpe/LESSONS.md)
// The outline is OpenStreetMap's. The maze, the stone wall and the three barbecues stand where the official aerial photo shows them (PNOA, Instituto Geográfico Nacional, CC BY 4.0, scne.es).
// The look of the barbecues and tables follows the photos on calpe.es. Heights, the steel parts and where the tables stand are estimates.
import { readFileSync } from "node:fs";
import { grounds } from "./wasatch-grounds.mjs";
import { inside, rect, roll, smooth } from "./temple-kit.mjs";

const [out] = process.argv.slice(2);
if (!out) throw new Error("Say where to save it: node --experimental-strip-types site/scripts/art/calpe-vallesa.mjs OUT.glb");
const { PI, cos, sin, hypot } = Math, TAU = 2 * PI;
export const AT = [38.6607, 0.0672];
const CENTER = [38.641, 0.058], KX = 111320 * cos((CENTER[0] * PI) / 180);
const ll = (lat, lon) => [(lon - AT[1]) * KX, (lat - AT[0]) * 111320];
const PARK = [[38.6611075, 0.0683835], [38.6611071, 0.0685546], [38.6604285, 0.0687048], [38.6596912, 0.0689301], [38.6596075, 0.0688657], [38.6596912, 0.0684366], [38.6607552, 0.0683936], [38.6608222, 0.068222], [38.660839, 0.0679538], [38.660837, 0.0676225], [38.6606929, 0.0673737], [38.6596919, 0.0664871], [38.6595324, 0.0667774], [38.6594083, 0.0666746], [38.6594029, 0.0663511], [38.6598977, 0.066198], [38.6607179, 0.0663645], [38.6611781, 0.0664648], [38.6611322, 0.0670525], [38.6614338, 0.0679216], [38.6614422, 0.0683722]].map((p) => ll(...p));
const k = grounds("es/calpe", AT);

// The trees that the map already has, so nothing stands in a trunk.
const bin = readFileSync(new URL("../../../places/es/calpe/trees.bin", import.meta.url)), spots = new Int16Array(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length)), trees = [];
const [EX, NY] = k.center;
for (let i = 0; i + 2 < spots.length; i += 3) { const p = [spots[i] / 2 - EX, spots[i + 1] / 2 - NY]; if (hypot(...p) < 200) trees.push(p); }
const free = (x, y, r) => trees.every((t) => hypot(t[0] - x, t[1] - y) > r) && inside([x, y], PARK);
if (process.env.PLAN) { for (let y = 85; y > -165; y -= 5) console.log(String(y).padStart(5), Array.from({ length: 52 }, (_, i) => { const x = -100 + i * 5; return trees.some((t) => hypot(t[0] - x, t[1] - y) < 2.5) ? "T" : inside([x, y], PARK) ? "." : " "; }).join("")); process.exit(); }

const SAND = "dull #d8c6a0", WOOD = ["paint #a5835c", "paint #97764f", "paint #b08f68"], PLANK = "paint #8f6a45", STEEL = "metal #b9bec2", STONE = ["stone #c9bda6", "stone #bdb099", "stone #d3c9b5"], DARK = "dull #3b3632";
// The park has bare earth under its pines, not a lawn.
k.area("dull #b39a78", PARK, 0.03, { cell: 5 });
const wood = (n) => WOOD[Math.floor(roll(n) * WOOD.length)];

// ---- The maze. Its walls are read from the official aerial photo (PNOA, CC BY 4.0), in steps of 4.44 cm from the photo's middle. ----
const MAZE = ll(38.660789, 0.0669666), px = (x, y) => [MAZE[0] + (x - 450) * 0.0444, MAZE[1] + (450 - y) * 0.0444];
const WALLS = [
  [[160, 440], [170, 390], [215, 340], [240, 290], [290, 245], [350, 225], [420, 222], [490, 230], [540, 255], [580, 295], [610, 335], [625, 365], [670, 362], [710, 385], [735, 430], [738, 480], [700, 515], [650, 532], [590, 520], [556, 480]],
  [[160, 440], [165, 480], [195, 510], [240, 522], [290, 525], [320, 500], [325, 455]],
  [[150, 505], [175, 540], [225, 575], [265, 620], [320, 650], [345, 685], [400, 700], [455, 685], [483, 640], [487, 590]],
  [[240, 535], [300, 600]], [[300, 545], [345, 520]], [[320, 570], [324, 635]],
  [[355, 550], [400, 545], [440, 560], [490, 545], [525, 505], [540, 480], [550, 440], [555, 390], [560, 360]],
  [[348, 395], [345, 440], [360, 480], [400, 505], [450, 495], [480, 465], [485, 420], [465, 380]],
  [[470, 500], [505, 470], [515, 420], [505, 380], [480, 350]],
  [[270, 340], [290, 310], [340, 290]], [[295, 340], [340, 315]], [[355, 270], [370, 320], [325, 350], [320, 385], [335, 400]],
  [[490, 270], [480, 310], [445, 335]], [[495, 305], [525, 340], [530, 385]], [[515, 285], [550, 320], [556, 345]], [[535, 265], [575, 305], [600, 362]],
].map((w) => w.map((p) => px(...p)));
k.area(SAND, smooth([[90, 420], [170, 210], [410, 130], [620, 200], [790, 400], [760, 590], [560, 740], [390, 770], [220, 690], [100, 560]].map((p) => px(...p)), 2, true), 0.05, { cell: 2.5 });
const posts = [];
for (const wall of WALLS) for (const [x, y] of k.spots(wall.length > 2 ? smooth(wall, 0.5) : wall, 0.27, 0)) {
  if (posts.some((q) => hypot(q[0] - x, q[1] - y) < 0.2)) continue;
  const n = posts.length, r = 0.1 + 0.035 * roll(n + 3), h = 1.15 * (0.8 + 0.4 * roll(n * 1.7));
  posts.push([x, y]); k.post(wood(n), x, y, [[r, -0.3], [r, h - 0.03], [r * 0.7, h]], 6);
}

/** A steel tube along a line of spots [x, y, height over the ground], open at both ends. */
function tube(line, r, m = STEEL) {
  const pts = line.map(([x, y, h]) => k.on(x, y, h)), n = 14, ringAt = (i, q) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d = [0, 1, 2].map((j) => (b[j] - a[j]) / l), s = hypot(d[0], d[1]), u = [-d[1] / s, d[0] / s, 0], v = [-d[0] * d[2] / s, -d[1] * d[2] / s, s]; return Array.from({ length: n }, (_, j) => { const t = (j / n) * TAU; return [0, 1, 2].map((c) => pts[i][c] + q * (u[c] * cos(t) + v[c] * sin(t))); }); };
  const rings = pts.map((_, i) => ringAt(i, r)), dark = pts.map((_, i) => ringAt(i, r - 0.03));
  for (let i = 0; i + 1 < pts.length; i++) for (let j = 0; j < n; j++) { const e = (j + 1) % n; k.quad(m, rings[i][j], rings[i][e], rings[i + 1][e], rings[i + 1][j]); k.quad(DARK, dark[i][e], dark[i][j], dark[i + 1][j], dark[i + 1][e]); }
  for (const i of [0, pts.length - 1]) for (let j = 0; j < n; j++) { const e = (j + 1) % n, q = [rings[i][j], rings[i][e], dark[i][e], dark[i][j]]; k.quad(m, ...(i ? q : q.reverse())); }
}
// The tower, 5 m high, in the middle, with a steel slide of 3 m.
{ const [x, y] = px(382, 442), c = rect(x, y, 1.8, 1.8, 30), g = k.ground(x, y);
  for (const p of c) k.post(PLANK, ...p, [[0.1, -0.3], [0.1, 4.1]], 8);
  for (const h of [1.55, 2.9]) k.slab(PLANK, x, y, 1.9, 1.9, h, h + 0.1, 30);
  k.skin(PLANK, [[rect(x, y, 2.4, 2.4, 30), g + 4], [rect(x, y, 0.1, 0.1, 30), g + 5]]);
  for (const h of [2.3, 3.6]) for (let i = 0; i < 4; i++) k.bar(PLANK, k.on(...c[i], h), k.on(...c[(i + 1) % 4], h), 0.07);
  for (let i = 0; i < 7; i++) k.bar(STEEL, k.on(...c[2], 0.25 * (i + 1)), k.on(...c[3], 0.25 * (i + 1)), 0.04);
  const to = px(446, 412), d = [to[0] - x, to[1] - y]; tube([[0.22, 1.95], [0.36, 1.75], [0.7, 0.95], [0.92, 0.5], [1.05, 0.42]].map(([t, h]) => [x + d[0] * t, y + d[1] * t, h]), 0.36);
}
// The round thing of steel in the east clearing, drawn as a ring of tubes, and three upright posts with steel bars in the south one.
{ const [x, y] = px(640, 460), at = (i, r) => [x + r * cos((i / 10) * TAU), y + r * sin((i / 10) * TAU)];
  for (let i = 0; i < 10; i++) { for (const [r, h] of [[1, 0.3], [1, 0.95]]) k.bar(STEEL, k.on(...at(i, r), h), k.on(...at(i + 1, r), h), 0.06); if (i % 2 === 0) { k.bar(STEEL, k.on(...at(i, 1), 0.3), k.on(...at(i, 1), 0.95), 0.05); k.bar(STEEL, k.on(x, y, 0.3), k.on(...at(i, 1), 0.3), 0.05); } }
  k.post(STEEL, x, y, [[0.09, -0.2], [0.09, 1.05]], 8); }
{ const three = [[378, 600], [385, 643], [438, 625]].map((p) => px(...p)); for (const p of three) k.post(PLANK, ...p, [[0.11, -0.3], [0.11, 2.2]], 8); for (let i = 0; i < 3; i++) for (const h of [1.2, 2.05]) k.bar(STEEL, k.on(...three[i], h), k.on(...three[(i + 1) % 3], h), 0.05); }

// ---- The low wall of loose stones between the maze and the barbecues. ----
k.spots(smooth([[-52.5, -10.6], [-44, -7.6], [-37.3, -5.9], [-28, -7.4], [-16.3, -9.5]], 2), 0.55).forEach(([x, y, turn], i) => { if (!free(x, y, 0.6)) return; for (const [z, w] of [[0, 0.62], [0.27, 0.52], [0.52, 0.42]]) k.slab(STONE[Math.floor(roll(i * 3 + z) * 3)], x + 0.1 * (roll(i + z) - 0.5), y, 0.53, w, z - (z ? 0 : 0.25), z + 0.26, turn + 8 * (roll(i * 5 + z) - 0.5)); });

// ---- The barbecues: white walls that cross, on a green floor. Each of the four arms shelters a counter and a hearth. ----
const BROWN = "paint #4a3228", GREEN = "metal #2c3f36", PLASTER = "stone #e9e7e0", SOOT = "dull #2a2726", BASE = "dull #6f8574";
/** Dark planks on a frame of bent steel tubes. */
const table = (x, y, turn) => {
  const a = (turn * PI) / 180, f = (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)];
  for (const v of [-0.33, -0.11, 0.11, 0.33]) k.slab(BROWN, ...f(0, v), 1.9, 0.19, 0.72, 0.77, turn);
  for (const s of [-1, 1]) { k.slab(BROWN, ...f(0, s * 0.8), 1.9, 0.26, 0.42, 0.47, turn); for (const u of [-0.62, 0.62]) { const line = [[s * 0.3, 0.72], [s * 0.06, 0.45], [s * 0.1, 0.16], [s * 0.3, 0.06], [s * 0.66, 0.04], [s * 0.8, 0.16], [s * 0.8, 0.42]]; for (let i = 0; i + 1 < line.length; i++) k.bar(GREEN, k.on(...f(u, line[i][0]), line[i][1]), k.on(...f(u, line[i + 1][0]), line[i + 1][1]), 0.05); } }
};
const grill = (x, y, turn) => {
  const g = k.ground(x, y), L = 2.9, H = 2.35, E = 1.35, D = 1;
  k.area(BASE, rect(x, y, 6.2, 6.2, turn + 45), 0.08, { cell: 2.5 });
  for (let arm = 0; arm < 4; arm++) {
    const t = turn + arm * 90, a = (t * PI) / 180, f = (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)], q = (u, v, z) => [...f(u, v), g + z];
    // The spine under the slope, the slab of the roof on one side of it, and the wall at its end.
    for (const v of [-0.08, 0.08]) { const w = [q(0, v, -0.4), q(L, v, -0.4), q(L, v, E), q(0, v, H)]; k.quad(PLASTER, ...(v < 0 ? w : w.reverse())); }
    const r = [q(0, -0.08, H), q(L, -0.08, E), q(L, D, E), q(0, D, H)], low = r.map(([p, o, z]) => [p, o, z - 0.12]);
    k.quad(PLASTER, ...r); k.quad(PLASTER, ...[...low].reverse()); k.quad(PLASTER, low[3], low[2], r[2], r[3]);
    k.slab(PLASTER, ...f(L - 0.07, D / 2), 0.14, D + 0.16, -0.4, E - 0.02, t);
    // The hearth stands beside the crossing, with a sooty back, and the counter takes the rest.
    k.slab(PLASTER, ...f(1.45, D / 2), 0.12, D - 0.1, -0.4, 1.68, t); k.slab(PLASTER, ...f(0.75, D / 2), 1.3, D - 0.1, -0.4, 0.72, t);
    k.slab(SOOT, ...f(0.75, 0.13), 1.28, 0.06, 0.72, 1.8, t); k.slab(SOOT, ...f(0.75, 0.5), 1.1, 0.7, 0.72, 0.75, t);
    for (let i = -5; i <= 5; i++) k.bar(STEEL, k.on(...f(0.75 + i * 0.1, 0.2), 0.9), k.on(...f(0.75 + i * 0.1, 0.9), 0.9), 0.02);
    k.slab(PLASTER, ...f(2.15, D / 2), 1.3, D - 0.1, 0.74, 0.84, t);
  }
};
const GRILLS = [[-39.6, -17.6], [-26.7, -25.7], ll(38.6605 + (-58.1 / 111320), 0.0672 - 64.2 / KX)];
for (const p of GRILLS) grill(...p, 48);
k.curb([[-27.1, -11.2], [-33.2, -22.1], [-36.2, -26.1], [-37.5, -28.8], [-37.5, -33.4]], { m: STONE[0], h: 0.1, thick: 0.22 });

// ---- Tables and boulders under the trees. Where each stands is an estimate. ----
const taken = [...GRILLS.map((p) => [...p, 6]), [...MAZE, 17]], near = (x, y, r) => taken.some((q) => hypot(q[0] - x, q[1] - y) < q[2] + r) || !free(x, y, 1.5);
let tables = 0;
for (let i = 0; i < 900 && tables < 22; i++) { const x = -80 + 90 * roll(i * 2.3 + 1), y = -105 + 160 * roll(i * 3.1 + 7); if (near(x, y, 1.5) || (Math.abs(y + 8) < 5 && x > -56 && x < -12)) continue; table(x, y, 360 * roll(i)); taken.push([x, y, 5]); tables++; }
for (let i = 0; i < 26; i++) { const x = -75 + 170 * roll(i * 5.7 + 2), y = -95 + 160 * roll(i * 4.3 + 9); if (near(x, y, 1)) continue; const r = 0.4 + 0.6 * roll(i); k.post(STONE[i % 3], x, y, [[r, -0.2], [r * 1.05, r * 0.25], [r * 0.7, r * 0.6], [r * 0.2, r * 0.7]], 7); }
console.log(`${posts.length} posts, ${tables} tables`);
k.save(out);

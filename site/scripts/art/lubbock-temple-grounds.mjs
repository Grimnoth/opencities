// The grounds of the Lubbock Texas Temple in plain shapes: a fence, lawns, walks, paving, a few beds, trees and lamps.
// Walks and lawns follow the public domain USDA aerial photo and OpenStreetMap. The fence, gate and short posts follow
// https://commons.wikimedia.org/wiki/File:LubbockTexasTemple.jpg (Joetaylor, CC BY-SA 3.0). Beds and lamps are plain, not recorded.
//   node --experimental-strip-types site/scripts/art/lubbock-temple-grounds.mjs OUT.glb
import { existsSync, readFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { gon, inside, kit, rect, roll, smooth } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { PI, abs, atan2, cos, hypot, max, min, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/lubbock-temple-grounds.mjs OUT.glb");
const PLACE = new URL("../../../places/us/lubbock/", import.meta.url), AT = [33.52909, -101.94135];
let ground = () => 0;
if (existsSync(new URL("scene.json", PLACE))) {
  const json = (f) => JSON.parse(readFileSync(new URL(f, PLACE), "utf8")), { hills } = json("scene.json"), { center } = json("place.json");
  if (hills) { const up = groundOf(hills), E = (AT[1] - center[1]) * 111320 * cos((center[0] * PI) / 180), N = (AT[0] - center[0]) * 111320, zero = up(E, -N); ground = (x, y) => up(E + x, -(N + y)) - zero; }
}
const k = kit({ ground });
// The shared bar draws its sides facing inward, which gives them the wrong light, so turn them around here.
{ const bar = k.bar; k.bar = (m, ...more) => { const from = k.s.sets.get(m)?.length ?? 0; bar(m, ...more); const p = k.s.sets.get(m); for (let i = from; i < p.length; i += 9) for (let j = 3; j < 6; j++) [p[i + j], p[i + j + 3]] = [p[i + j + 3], p[i + j]]; }; }

const LAWN = ["dull #5f7c3e", "dull #668443"], WALK = "stone #cfcac0", PAVE = "stone #dad6ce", CURB = "stone #c3c1bc", GRANITE = "stone #cbc9c4", CAP = "stone #dedcd7", IRON = "metal #24272a", MULCH = "dull #3f2f28";
const LEAF = ["paint #3f5c31", "paint #4d6b39"];

// ---- The land inside the fence ----

// The fence's line, from the southwest corner, up the west side, around the north arc and back down the east.
const WEST = [[-29, -43], [-29, -12], [-28.5, 4], [-28, 20], [-26.5, 34]], NORTH = smooth([[-26.5, 34], [-21, 44], [-12, 51], [-1, 53.5], [10, 51], [19, 44], [23.5, 34]], 2), EAST = [[23.5, 34], [25, 20], [25.3, 2], [25.3, -6.5]], SOUTHEAST = [[25.3, -19.5], [25.3, -30], [22, -43]];
const yard = [...WEST, ...NORTH.slice(1), ...EAST.slice(1), ...SOUTHEAST, [-29, -43]];
// The building's own ground, kept clear of lawn.
const house = [[-16.8, -28], [-7.3, -28], [-7.3, -31.3], [5.3, -31.3], [5.3, -28], [14.8, -28], [14.8, -18], [22.6, -18], [22.6, -8], [14.8, -8], [14.8, 16], [13.2, 16], [13.2, 22.6], [7.5, 22.6], [7.5, 25], [6.3, 25], [6.3, 29.9], [-8.3, 29.9], [-8.3, 25], [-9.5, 25], [-9.5, 22.6], [-15.3, 22.6], [-15.3, 16], [-16.8, 16]];
k.fill((x, y) => (inside([x, y], house) ? null : LAWN[Math.floor((x + y + 200) / 3) % 2]), yard, 0.05, 0.9);

/** A walk or bed edge that stays on top of the lawn. */
const walk = (points, wide = 1.8, h = 0.09) => k.path(WALK, smooth(points, 1.5), wide, h);
// Around the building.
walk([[-21, 29], [-20.5, 16], [-19.8, 4], [-19.8, -14], [-20, -26], [-17, -33], [-10, -34.5], [-1, -34.8], [8, -34.5], [15, -33], [18.5, -27], [18.6, -19.5]]);
walk([[18.6, -7], [18.2, 4], [17.5, 14], [17, 24], [13, 30.5]]);
walk([[-21, 29], [-17, 33], [-14.5, 33.5]]);
// The entrance: broad paving from the gate to the doors, and beside the covered way.
k.fill(PAVE, rect(27.2, -13, 9.8, 12.6), 0.1, 0.9);
// The south forecourt: a half circle of paving below the south window.
const arc = (cx, cy, r, from, to, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = ((from + ((to - from) * i) / n) * PI) / 180; return [cx + r * cos(a), cy + r * sin(a)]; });
k.fill(PAVE, [...arc(-1, -36, 9, 180, 360, 24)], 0.11, 0.7);
k.path(GRANITE, arc(-1, -36, 9.2, 180, 360), 0.45, 0.45); k.path(CURB, arc(-1, -36, 6, 180, 360), 0.25, 0.13);

// ---- The paving on the north, beds and trees ----

k.fill(PAVE, rect(-2, 35, 13, 9), 0.12, 0.7);
// A few plain beds against the building, each with a row of low shrubs.
for (const [x, y, w, d] of [[-17.6, -6, 1.6, 40], [15.6, 4, 1.6, 20], [-12, -28.9, 8, 1.6], [10, -28.9, 8, 1.6]]) {
  k.fill(MULCH, rect(x, y, w, d), 0.14, 0.5);
  const along = w > d;
  for (let t = -(along ? w : d) / 2 + 0.6; t < (along ? w : d) / 2 - 0.4; t += 1.3) k.shrub(along ? x + t : x, along ? y : y + t, 0.35, 0.55, { m: LEAF[0] });
}
// Trees where the aerial photo shows them.
for (const [x, y, h] of [[-23.5, 40, 3], [-15, 47, 3], [-7, 45, 3.4], [3, 45, 3.4], [13, 47, 3], [21, 38, 3], [-13, 34, 3.2], [11, 32, 3.2], [-24, -34, 3], [20, -36, 3], [21.5, 14, 2.6], [21.5, 24, 2.6]]) k.shrub(x, y, 1.2, h, { m: LEAF[Math.abs(Math.round(x)) % 2] });

// ---- The fence, the wall under it and the gates ----

/** A low base, plain iron pickets and square granite posts. */
function fence(points, { every = 6.4 } = {}) {
  const lengths = points.slice(1).map((b, i) => hypot(b[0] - points[i][0], b[1] - points[i][1])), total = lengths.reduce((a, b) => a + b, 0), bays = max(1, Math.round(total / every)), bay = total / bays;
  const at = (t) => { let i = 0; while (i < lengths.length - 1 && t > lengths[i]) t -= lengths[i++]; const a = points[i], b = points[i + 1], f = min(1, t / (lengths[i] || 1)); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI]; };
  for (let b = 0; b <= bays; b++) { const [x, y, turn] = at(min(total, b * bay)); k.slab(GRANITE, x, y, 0.72, 0.72, -0.2, 2.05, turn); k.slab(CAP, x, y, 0.85, 0.85, 2.05, 2.2, turn); }
  for (let t = 0; t < total - 0.01; t += 0.8) { const [x0, y0] = at(t), [x1, y1] = at(min(total, t + 0.8)), l = hypot(x1 - x0, y1 - y0), turn = (atan2(y1 - y0, x1 - x0) * 180) / PI; k.slab(GRANITE, (x0 + x1) / 2, (y0 + y1) / 2, l + 0.04, 0.36, -0.2, 0.5, turn); k.slab(CAP, (x0 + x1) / 2, (y0 + y1) / 2, l + 0.06, 0.44, 0.5, 0.58, turn); for (const z of [0.68, 1.82]) k.bar(IRON, k.on(x0, y0, z), k.on(x1, y1, z), 0.04); }
  for (let t = 0.16; t < total; t += 0.19) { const [x, y] = at(t); if (abs(t / bay - Math.round(t / bay)) * bay < 0.4) continue; k.bar(IRON, k.on(x, y, 0.58), k.on(x, y, 1.98), 0.025); }
}
fence([...WEST, ...NORTH.slice(1), ...EAST.slice(1)]); fence(SOUTHEAST); fence([[22, -43], [-29, -43]]);
// The gate across the entrance, open in the middle.
fence([[25.3, -6.5], [25.3, -10.6]], { every: 8 }); fence([[25.3, -15.4], [25.3, -19.5]], { every: 8 });
// Short gray posts along the walk in front.
for (let y = -30; y <= 5; y += 2.6) if (abs(y + 13) > 3) k.post("metal #8f9498", 29.3, y, [[0.13, 0], [0.13, 0.95], [0.1, 1.02], [0.02, 1.05]], 10);

// ---- Lamps ----

for (const [x, y] of [[-26, 36], [23, 35], [-22.5, -38], [17, -40], [27.5, -31], [27.5, 6], [-23, 14]]) {
  k.post(IRON, x, y, [[0.08, 0], [0.08, 3.4]], 8); k.post("lamp #ffe7bd", x, y, [[0.16, 3.4], [0.16, 3.65]], 8);
  k.lamps.push([x, y, 3.5]);
}

k.save(out);

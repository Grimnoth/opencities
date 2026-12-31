// The land around the Frankfurt Temple, which its grounds, the map's ground and the floors for walking share: a level terrace around the temple, a round plaza 1 m lower before it, and lawns that rise to the west and fall to the east.
// Heights come from the terrain model of Hesse's survey office, every 2 m. The map's own ground is much coarser, so `node site/scripts/art/frankfurt-temple-land.mjs` lowers it under the gardens and writes the floors that people walk on.
//   Run it after `npm run new`. Then put the temple and its grounds on the map, because they stand on this land.
import { readFileSync, writeFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";

const { PI, abs, atan2, ceil, cos, floor, hypot, max, min, round, sin } = Math;
export const TEMPLE = [50.25826, 8.64128], PLACE = "de/frankfurt", RISERS = 6, HALF = 42.5, STAIR = 20.5;
const { edge: EDGE, step: STEP, zero: ZERO, steps } = JSON.parse(readFileSync(new URL("frankfurt-temple-land.json", import.meta.url), "utf8")), across = (2 * EDGE) / STEP + 1;
let sum = 0; const cm = steps.map((v) => (sum += v));
/** The survey's bare ground, in meters from the terrace. */
export function survey(x, y) { const u = max(0, min(across - 1.001, (x + EDGE) / STEP)), v = max(0, min(across - 1.001, (y + EDGE) / STEP)), i = floor(u), j = floor(v), a = u - i, b = v - j, g = (p, q) => cm[q * across + p] / 100; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; }

// `u` runs along the temple's ridge to the north, `v` across it to the east.
const TURN = (8.45 * PI) / 180, S = sin(TURN), C = cos(TURN);
export const at = (u, v) => [-0.12 + u * S + v * C, u * C - v * S], uv = (x, y) => [(x + 0.12) * S + y * C, (x + 0.12) * C - y * S];
/** A spot on the colonnade's circle: `r` from its middle, and degrees from the way to the doors, counted to the east. */
export const RING = [54.1, 0.5], arc = (r, a) => at(RING[0] - r * cos((a * PI) / 180), RING[1] + r * sin((a * PI) / 180));
export const within = ([x, y], r) => { let t = false; r.forEach(([ax, ay], i) => { const [bx, by] = r[(i + 1) % r.length]; if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) t = !t; }); return t; };
const reach = ([x, y], ring) => { let best = 1e9; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l)); best = min(best, hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y)); }); return best; };

/** The round plaza, and the level terrace around the temple inside its low walls. Outlines follow the survey's aerial photo. */
export const PLAZA = [[0.2, 51.1], [2, 52.8], [2.2, 54.4], [1, 56.8], [1.6, 59.6], [2.2, 60.8], [5, 62.8], [9.8, 62.2], [11.6, 63.6], [16.6, 62.8], [18.2, 61.2], [22.6, 62.6], [22.9, 58.8], [22.7, 54], [22.7, 49.8], [20.2, 47], [19.2, 45.4], [17, 47.2], ...Array.from({ length: 23 }, (_, i) => arc(8.4, 50 - (i * 100) / 22))];
export const TERRACE = [[-7.6, 40.6], [-3.4, 43.6], ...Array.from({ length: 19 }, (_, i) => arc(11.3, -46 + (i * 92) / 18)), [16.6, 41.6], [24.6, 30.3], [23.2, 20], [22.5, 17], [18.4, -11], [16.6, -23.5], [13.2, -30], [-1, -46], [-22.9, -23.2], [-22.6, -20], [-17.6, 14.6], [-16, 25], [-14.8, 33.2]];
/** How high people walk, in meters from the terrace: the survey's ground, with the plaza, the terrace and the steps made level. */
export function land(x, y) {
  const [u, v] = uv(x, y), r = hypot(RING[0] - u, v - RING[1]), a = (atan2(v - RING[1], RING[0] - u) * 180) / PI;
  if (abs(a) < STAIR && r > 9.1 && r < 11.35) return -1 + min(RISERS, max(0, ceil((r - 9.2) / 0.335))) / RISERS;
  if (within([x, y], PLAZA)) return -1;
  const g = survey(x, y);
  if (within([x, y], TERRACE)) { const d = reach([x, y], TERRACE), t = min(1, d / 2.5); return g < 0 ? min(0, g * (1 - t * 0.5)) : g * (1 - t); }
  return g;
}

if (process.argv[1]?.endsWith("frankfurt-temple-land.mjs")) {
  const folder = new URL(`../../../places/${PLACE}/`, import.meta.url), file = new URL("scene.json", folder), scene = JSON.parse(readFileSync(file, "utf8")), place = JSON.parse(readFileSync(new URL("place.json", folder), "utf8")), { center } = place;
  const east = (TEMPLE[1] - center[1]) * 111320 * cos((center[0] * PI) / 180), north = (TEMPLE[0] - center[0]) * 111320, { half, across: N } = scene.hills, cell = (2 * half) / (N - 1);
  let t = 0; const up = scene.hills.steps.map((s) => (t += s)), base = scene.temple ?? null;
  // The terrace on the map's scale: the survey's meters above the sea, less the height of the map's zero.
  const sea = Number(process.env.SEA ?? scene.hills.low), flat = (ZERO - sea) * 10, SITE = 74; if (!sea) throw new Error("place.json doesn't say how high the map's zero is.");
  let low = 0; const spot = (k) => [(k % N) * cell - half - east, half - floor(k / N) * cell - north];
  for (let k = 0; k < up.length; k++) {
    const [x, y] = spot(k), far = hypot(x, y); if (far > SITE) continue;
    let least = 1e9; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) least = min(least, land(x + (i / 4) * cell * 0.75, y + (j / 4) * cell * 0.75));
    const want = flat + (least - 0.15) * 10, share = min(1, (SITE - far) / 14); if (want < up[k]) { up[k] = up[k] + (want - up[k]) * share; low++; }
  }
  // The temple stands on the map's ground in its own middle, so that spot must be the terrace itself.
  const i = floor((east + half) / cell), j = floor((half - north) / cell); for (const k of [j * N + i, j * N + i + 1, (j + 1) * N + i, (j + 1) * N + i + 1]) up[k] = flat;
  let before = 0; scene.hills.steps = up.map((v) => { const s = round(v) - before; before = round(v); return s; });
  const drawn = groundOf(scene.hills), zero = drawn(east, -north), floors = [], thin = (line) => { let far = 0, q = 0; const [a, b] = [line[0], line.at(-1)]; line.forEach(([x, z], n) => { const d = abs(a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1) - z); if (d > far) [far, q] = [d, n]; }); return far > 0.04 ? [...thin(line.slice(0, q + 1)).slice(0, -1), ...thin(line.slice(q))] : [a, b]; };
  for (let y = -72; y < 73; y += 1.5) { let line = []; const end = () => { if (line.length > 1) floors.push([2, ...thin(line).flatMap(([x, z]) => [round((east + x) * 2), round((north + y) * 2), round((zero + z) * 20) / 10])]); line = []; }; for (let x = -72; x <= 72; x += 0.75) { const z = land(x, y), g = drawn(east + x, -(north + y)) - zero; if (hypot(x, y) < 72 && z - g > 0.05) line.push([x, z + 0.14]); else end(); } end(); }
  scene.floors = [...(scene.floors ?? []).filter((f) => hypot(f[1] / 2 - east, f[2] / 2 - north) > 110), ...floors]; writeFileSync(file, JSON.stringify(scene)); console.log(`Lowered ${low} corners of the land, ${cell.toFixed(1)} m apart. The terrace lies at ${zero.toFixed(2)} m, and ${floors.length} floors take ${round(JSON.stringify(floors).length / 1024)} KB.`);
}

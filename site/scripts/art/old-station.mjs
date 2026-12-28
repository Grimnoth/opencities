// The old building of Kraków's main railway station, on plac Jana Nowaka-Jeziorańskiego.
// The plan and the roofs follow GUGiK's open LoD2 model and OpenStreetMap. Windows, pilasters, canopies and colors are read by eye from photos on Wikimedia Commons.
// In meters, in a frame turned 87 degrees clockwise: x to the right along the front, y into the house, and heights from the pavement. The side towards the tracks repeats the front and is a guess.
//   node site/scripts/art/old-station.mjs old-station.glb
import { writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { parts } from "./krakow-parts.mjs";

const { PI, cos, sin, max, min, round } = Math, [file = "old-station.glb"] = process.argv.slice(2), SPOT = [567752.2, 244669], TURN = -87.39;
if (file === "--at") { const [lon, lat] = fromGrid(...SPOT); console.log(`${lat.toFixed(6)}, ${lon.toFixed(6)}`); process.exit(); }
const g = parts(), { s, xyz } = g, LOW = -1;
const WALL = "plaster #e2d09c", TRIM = "stone #ebe3cf", FOOT = "stone #b39c84", SHADE = "plaster #c9b37c", ROOF = "copper #7b4438", SEAM = "copper #663529", GLASS = "glass #3c444b", WOOD = "paint #6b5744", DOOR = "wood #7a4a2c", IRON = "metal #2f3634", BRICK = "plaster #cdbb96";
/** The roofs of the LoD2 model: [x, y, height] of each corner. */
const ROOFS = [[[-61.8,26.9,18.1],[-61.5,19.2,18.2],[-55.1,19.2,19.9],[-55.1,22.5,19.9]],[[-34.0,27.1,15.1],[-48.3,27.2,15.1],[-48.2,20.4,16.6],[-34.2,20.4,16.5]],[[55.2,16.2,18.6],[48.4,10.3,16.9],[61.7,10.2,17.0]],[[-61.5,7.5,18.2],[-49.2,7.3,18.2],[-55.1,11.9,19.9]],[[-80.6,27.1,14.6],[-80.6,11.8,14.7],[-76.2,19.3,16.3]],[[-46.9,1.7,8.2],[-41.2,1.6,8.6],[-41.4,5.3,8.4]],[[10.2,1.2,16.8],[10.8,1.2,16.9],[10.8,0.6,16.9],[18.2,7.1,17.3],[18.4,26.7,17.3],[10.7,26.7,16.9],[10.6,20.0,16.9],[10.4,13.2,16.8],[10.4,5.1,16.8]],[[6.8,1.2,8.4],[10.2,1.2,9.0],[10.4,5.1,8.6],[7.1,2.0,8.4]],[[18.2,7.1,17.3],[22.6,10.6,18.7],[22.8,22.1,18.7],[18.4,26.7,17.3]],[[18.2,7.1,17.3],[26.0,7.4,17.3],[27.0,7.3,17.3],[22.6,10.6,18.7]],[[-48.3,1.8,8.2],[-46.9,1.7,8.2],[-41.4,5.3,8.4],[-35.4,1.4,8.2],[-34.4,1.4,8.2],[-34.3,13.5,8.8],[-48.3,13.7,8.8],[-48.3,6.5,8.5],[-48.9,6.5,8.5],[-49.0,1.5,8.2],[-48.4,1.5,8.2]],[[10.8,0.6,16.9],[10.8,0.1,16.8],[18.0,-0.1,16.8],[18.0,0.2,16.9],[27.0,0.0,16.9],[27.0,-0.3,16.9],[33.9,-0.4,16.9],[26.0,7.4,17.3],[18.2,7.1,17.3]],[[33.9,-0.4,16.9],[34.1,-0.4,16.9],[33.6,11.2,16.9],[33.9,11.2,16.9],[33.9,13.4,16.9],[33.9,19.8,16.9],[34.2,26.5,16.9],[27.3,26.6,17.3],[27.0,7.3,17.3],[26.0,7.4,17.3]],[[-10.7,13.3,14.6],[10.4,13.2,14.6],[10.6,20.0,15.9],[-10.7,20.2,15.9]],[[27.3,26.6,17.3],[18.4,26.7,17.3],[22.8,22.1,18.7]],[[-48.3,27.2,18.0],[-61.8,27.3,18.0],[-61.8,26.9,18.1],[-55.1,22.5,19.9]],[[-33.7,0.3,16.9],[-29.4,0.1,16.9],[-26.4,0.1,16.9],[-26.4,0.4,16.9],[-17.9,0.3,16.9],[-17.9,-0.0,16.9],[-10.8,-0.1,16.9],[-15.8,7.7,17.4],[-29.8,7.9,17.4]],[[27.3,26.6,17.3],[22.8,22.1,18.7],[22.6,10.6,18.7],[27.0,7.3,17.3]],[[33.9,19.8,16.3],[33.9,13.4,14.8],[48.5,13.0,14.8],[48.8,19.7,16.4]],[[-10.7,26.9,14.6],[-10.7,20.2,15.9],[10.6,20.0,15.9],[10.7,26.7,14.6]],[[-10.7,5.3,8.6],[-7.3,2.2,8.4],[0.2,8.4,8.8],[7.1,2.0,8.4],[10.4,5.1,8.6],[10.4,13.2,9.0],[-10.7,13.3,9.0]],[[-10.8,-0.1,9.4],[-10.6,-0.1,9.3],[-10.6,1.1,9.1],[-6.9,1.1,8.5],[-7.3,2.2,8.4],[-10.7,5.3,8.6]],[[-61.6,11.2,18.2],[-61.6,7.5,18.2],[-61.5,7.5,18.2],[-55.1,11.9,19.9],[-55.2,16.4,19.9],[-61.5,16.2,18.3]],[[-29.8,7.9,17.7],[-15.8,7.7,17.7],[-15.2,7.7,17.7],[-22.4,14.8,19.8]],[[48.5,13.0,16.9],[48.4,10.3,16.9],[55.2,16.2,18.6],[55.3,20.2,18.6],[48.8,26.4,16.9],[48.8,19.7,16.9]],[[-80.6,11.8,14.7],[-80.6,11.4,14.6],[-61.6,11.2,14.6],[-61.5,16.2,15.7],[-61.5,19.2,16.4],[-76.2,19.3,16.3]],[[-48.2,20.4,16.6],[-48.3,13.7,15.1],[-34.3,13.5,15.1],[-34.2,20.4,16.5]],[[61.7,10.2,17.0],[61.8,26.1,17.0],[55.3,20.2,18.6],[55.2,16.2,18.6]],[[-6.9,1.1,8.5],[0.2,1.2,9.0],[0.2,8.4,8.8],[-7.3,2.2,8.4]],[[0.2,1.2,9.0],[6.8,1.2,8.4],[7.1,2.0,8.4],[0.2,8.4,8.8]],[[-14.7,26.9,17.6],[-14.8,26.9,17.6],[-22.4,19.7,19.8],[-22.4,14.8,19.8],[-15.2,7.7,17.7]],[[-41.2,1.6,8.6],[-35.4,1.4,8.2],[-41.4,5.3,8.4]],[[-10.8,-0.1,16.9],[-10.7,5.3,16.9],[-10.7,13.3,16.8],[-10.7,20.2,16.9],[-10.7,26.9,16.8],[-14.7,26.9,17.2],[-15.2,7.7,17.3],[-15.8,7.7,17.4]],[[-29.8,7.9,17.7],[-22.4,14.8,19.8],[-22.4,19.7,19.8],[-29.7,27.0,17.7]],[[-48.3,27.2,18.0],[-55.1,22.5,19.9],[-55.1,19.2,19.9],[-55.2,16.4,19.9],[-55.1,11.9,19.9],[-49.2,7.3,18.2],[-48.8,7.3,18.1],[-48.9,6.5,18.1],[-48.3,6.5,18.0],[-48.3,13.7,18.0],[-48.2,20.4,18.0]],[[-61.8,27.3,14.6],[-80.6,27.4,14.6],[-80.6,27.1,14.6],[-76.2,19.3,16.3],[-61.5,19.2,16.4],[-61.8,26.9,14.6]],[[-55.2,16.4,21.1],[-55.1,19.2,21.1],[-61.5,19.2,19.4],[-61.5,16.2,19.5]],[[-14.8,26.9,17.6],[-29.7,27.0,17.7],[-22.4,19.7,19.8]],[[-29.7,27.0,17.4],[-34.0,27.1,16.9],[-34.2,20.4,16.8],[-34.3,13.5,16.8],[-34.4,1.4,16.8],[-33.7,1.3,16.9],[-33.8,0.3,16.9],[-33.7,0.3,16.9],[-29.8,7.9,17.4]],[[34.2,26.5,14.7],[33.9,19.8,16.3],[48.8,19.7,16.4],[48.8,26.4,14.8]],[[61.8,26.1,17.0],[61.8,26.3,16.9],[48.8,26.4,16.9],[55.3,20.2,18.6]]];

// ————— Pieces.
const ledge = (m, f, a, b, y, tall, out) => { g.block(m, f, a, b, y - tall, y - tall * 0.45, 0, out * 0.55); g.block(m, f, a, b, y - tall * 0.45, y, 0, out); };
function sash(f, u, w, y0, y1, d, arch) {
  const e = d + 0.06, bar = y1 - (arch || (y1 - y0) * 0.33);
  if (arch) g.face(GLASS, f, g.arched(u, w, y0, y1, arch, 8), d); else g.pane(GLASS, f, u - w / 2, u + w / 2, y0, y1, d);
  g.block(WOOD, f, u - 0.05, u + 0.05, y0, y1 - 0.04, d, e); for (const y of arch ? [y0 + 0.05, (y0 + bar) / 2, bar] : [y0 + 0.05]) g.block(WOOD, f, u - w / 2, u + w / 2, y - 0.045, y + 0.045, d, e);
}
const win = (f, u, w, y0, y1, arch = 0) => ({ ...g.hole(f, { u, w, y0, y1, rise: arch }, 0.28, (h, d) => sash(f, u, w, y0, y1, d, arch)), side: TRIM });
const door = (f, u, w, y1) => ({ ...g.hole(f, { u, w, y0: 0, y1, rise: 0 }, 0.4, (h, d) => { g.pane(DOOR, f, u - w / 2, u + w / 2, 0, y1, d); for (const e of [-1, 1]) for (const [p, q, m] of [[0.2, 0.95, "wood #8d5a36"], [1.1, 2.5, GLASS], [2.8, y1 - 0.15, GLASS]]) g.block(m, f, u + e * w / 4 - w / 5.5, u + e * w / 4 + w / 5.5, p, q, d, d + 0.04); }), side: TRIM });
const arc = (u, y, r, n = 10) => Array.from({ length: n + 1 }, (_, i) => [u + r * cos((i * PI) / n), y + r * sin((i * PI) / n)]);
/** Deep joints between long stones, broken at the windows. */
const joints = (f, a, b, list, gaps) => { for (const y of list) { let from = a; for (const [p, q, y0, y1] of [...gaps].sort((m, n) => m[0] - n[0])) if (y > y0 && y < y1) { if (p > from) g.block(SHADE, f, from, p, y - 0.035, y + 0.035, 0, 0.02); from = max(from, q); } if (b > from) g.block(SHADE, f, from, b, y - 0.035, y + 0.035, 0, 0.02); } };

// ————— The floors. Every front is put together from these.
const GW = 1.4, GT = 5.05;
/** The rusticated ground floor: arched windows with long stones around them. Gives back the holes. */
function ground(f, us, doors = []) {
  g.block(FOOT, f, f.a, f.b, LOW, 0.95, 0, 0.14); const y = GT - GW / 2;
  joints(f, f.a, f.b, [1.45, 2, 2.55, 3.1, 3.65, 4.2, 4.75, 5.3, 5.85, 6.4], [...us.filter((u) => !doors.includes(u)).map((u) => [u - 1.12, u + 1.12, 1.1, 5.7]), ...doors.map((u) => [u - 1.15, u + 1.15, 0, 4.6])]);
  for (const u of us) if (!doors.includes(u)) { for (let i = 0; i < 9; i++) { const t = ((i + 0.5) * PI) / 9, k = 0.15, p = (r, a) => [u + r * cos(a), y + r * sin(a)], R = i === 4 ? 1.42 : 1.2; g.slab(WALL, f, [p(GW / 2, t - k), p(R, t - k), p(R, t + k), p(GW / 2, t + k)], 0, 0.1); } for (const e of [-1, 1]) for (let q = 1.55, i = 0; q < 4.2; q += 0.55, i++) g.block(WALL, f, min(u + e * GW / 2, u + e * (i % 2 ? 1.05 : 1.2)), max(u + e * GW / 2, u + e * (i % 2 ? 1.05 : 1.2)), q, q + 0.47, 0, 0.1); g.block(TRIM, f, u - 0.95, u + 0.95, 1.3, 1.5, 0, 0.2); }
  return us.map((u) => (doors.includes(u) ? door(f, u, 1.9, 4.3) : win(f, u, GW, 1.5, GT, GW / 2)));
}
const belt = (f) => { ledge(TRIM, f, f.a, f.b, 7.3, 0.4, 0.3); };
/** An arched window on the upper floor in a white frame, under a straight or pointed hood. */
function upper(f, u, y0, y1, w = 1.15, hood = 1) {
  const y = y1 - w / 2, r = w / 2 + 0.14; g.ribbon(TRIM, f, arc(u, y, r), 0.28, 0, 0.12); for (const e of [-1, 1]) g.block(TRIM, f, u + e * r - 0.14, u + e * r + 0.14, y0, y, 0, 0.12); g.block(TRIM, f, u - r - 0.25, u + r + 0.25, y0 - 0.18, y0, 0, 0.26); for (const e of [-1, 1]) g.block(TRIM, f, u + e * r - 0.12, u + e * r + 0.12, y0 - 0.5, y0 - 0.18, 0, 0.16);
  if (hood) { ledge(TRIM, f, u - r - 0.3, u + r + 0.3, y1 + 0.55, 0.22, 0.34); for (const e of [-1, 1]) g.block(TRIM, f, u + e * (r + 0.05) - 0.1, u + e * (r + 0.05) + 0.1, y1 - 0.1, y1 + 0.34, 0, 0.2); }
  if (hood > 1) { const k = r + 0.3; g.slab(TRIM, f, [[u - k, y1 + 0.55], [u + k, y1 + 0.55], [u, y1 + 0.98]], 0, 0.14); g.ribbon(TRIM, f, [[u + k, y1 + 0.58], [u, y1 + 1.02], [u - k, y1 + 0.58]], 0.12, 0, 0.34); }
  return win(f, u, w, y0, y1, w / 2);
}
/** A cornice on brackets with a parapet of open and closed parts over it. */
function crown(f, y, { tall = 1, open = true } = {}) {
  const a = f.a, b = f.b; g.block(TRIM, f, a, b, y - 1.5, y - 1.1, 0, 0.12); g.row(TRIM, f, a + 0.1, b - 0.1, 0.62, 0.26, y - 0.85, y - 0.4, 0, 0.62); g.block(TRIM, f, a, b, y - 0.95, y - 0.85, 0, 0.2); ledge(TRIM, f, a - 0.02, b + 0.02, y, 0.4, 0.86); if (!tall) return;
  g.block(WALL, f, a, b, y, y + tall, -0.34, 0.02); g.block(TRIM, f, a, b, y + tall - 0.15, y + tall, -0.4, 0.1); if (open) { const n = max(1, round((b - a) / 3.2)); for (let i = 0; i < n; i++) { const m = a + ((i + 0.5) * (b - a)) / n, w = min(0.85, (b - a) / n / 3); g.block(GLASS, f, m - w, m + w, y + 0.15, y + tall - 0.2, 0.02, 0.03); g.row(TRIM, f, m - w, m + w, 0.28, 0.13, y + 0.15, y + tall - 0.2, 0.02, 0.08); } }
}
const pilaster = (f, u, w = 0.62) => { g.block(TRIM, f, u - w / 2, u + w / 2, 8.35, 14.1, 0, 0.17); g.block(TRIM, f, u - w / 2 - 0.08, u + w / 2 + 0.08, 8.2, 8.65, 0, 0.24); ledge(TRIM, f, u - w / 2 - 0.1, u + w / 2 + 0.1, 14.42, 0.36, 0.3); };
/** A side of the three tall blocks. `from` is where it comes out over a lower roof. */
function tall(f, us, { pil = [], doors = [], from = LOW, flat = [], top = 1 } = {}) {
  const holes = from > 0 ? [] : ground(f, us, doors);
  if (from < 0) belt(f); g.block(TRIM, f, f.a, f.b, 7.95, 8.2, 0, 0.16);
  for (const u of us) { holes.push(upper(f, u, 9.3, 12.1, 1.15, flat.includes(u) ? 1 : 2), win(f, u, 1.05, 13.45, 14.2)); g.block(TRIM, f, u - 0.68, u + 0.68, 14.2, 14.34, 0, 0.12); g.block(TRIM, f, u - 0.68, u + 0.68, 13.3, 13.45, 0, 0.14); for (const e of [-1, 1]) g.block(TRIM, f, u + e * 0.605 - 0.08, u + e * 0.605 + 0.08, 13.45, 14.2, 0, 0.1); }
  joints(f, f.a, f.b, [8.9, 9.6, 10.3, 11, 11.7, 12.4, 13.1, 13.8], us.map((u) => [u - 1.1, u + 1.1, 8, 14.4])); for (const p of pil) pilaster(f, p);
  g.wall(WALL, f, f.a, f.b, from, 16.9, 0, holes); crown(f, 15.95, { tall: top });
}
/** A two-storey wing between them. */
function wing(f, us, { from = LOW, eave = 14.7, clock } = {}) {
  const holes = from > 0 ? [] : ground(f, us); if (from < 0) belt(f); g.block(TRIM, f, f.a, f.b, max(from, 7.95), max(from, 7.95) + 0.25, 0, 0.16); const y = from > 0 ? 10 : 9.2; for (const u of us) if (u !== clock) holes.push(upper(f, u, y, y + (from > 0 ? 2 : 2.6), from > 0 ? 1.05 : 1.15, from > 0 ? 0 : 1));
  if (from < 0) for (let i = 0; i + 1 < us.length; i++) { const m = (us[i] + us[i + 1]) / 2; g.block(TRIM, f, m - 0.26, m + 0.26, 0.95, 6.9, 0, 0.12); }
  joints(f, f.a, f.b, [9, 9.7, 10.4, 11.1, 11.8, 12.5], us.map((u) => [u - 1.05, u + 1.05, 8, 13])); g.wall(WALL, f, f.a, f.b, from, eave, 0, holes); crown(f, eave, { tall: 0.5, open: false });
  if (clock !== undefined) { const c = clock, Y = 11.3; g.block("metal #22262a", f, c - 0.85, c + 0.85, Y - 0.85, Y + 0.85, 0, 0.18); g.face("paint #efeee6", f, Array.from({ length: 20 }, (_, i) => [c + 0.66 * cos((i * PI) / 10), Y + 0.66 * sin((i * PI) / 10)]), 0.2); g.ribbon("metal #22262a", f, [[c, Y], [c + 0.3, Y + 0.18]], 0.08, 0.2, 0.23); g.ribbon("metal #22262a", f, [[c, Y], [c - 0.1, Y + 0.52]], 0.06, 0.2, 0.23); }
}
/** The low front between two tall blocks, with a rail over it. */
function low(f, us) { g.wall(WALL, f, f.a, f.b, LOW, 8.5, 0, ground(f, us)); belt(f); g.block(WALL, f, f.a, f.b, 7.3, 8.5, -0.3, 0.02); ledge(TRIM, f, f.a, f.b, 8.55, 0.25, 0.24); }
/** A glazed iron roof over the doors. */
function canopy(f, u, w, out = 2.4) {
  const a = u - w / 2, b = u + w / 2, p = (x, y, d) => f.at(x, y, d), T = 6.5, B = 5.35, k = 1; s.quad(IRON, p(a, B, out), p(b, B, out), p(b - k, T, 0.05), p(a + k, T, 0.05)); s.quad(IRON, p(b, B, out), p(b, B, 0.05), p(b, B, 0.05), p(b - k, T, 0.05)); s.quad(IRON, p(a, B, 0.05), p(a, B, out), p(a + k, T, 0.05), p(a + k, T, 0.05)); s.quad("metal #59625f", p(a, B - 0.02, 0.05), p(b, B - 0.02, 0.05), p(b, B - 0.02, out), p(a, B - 0.02, out));
  for (let i = 1, n = round(w / 0.8); i < n; i++) { const x = a + (i * w) / n; s.bar("metal #59625f", p(x, B + 0.03, out), p(max(a + k, min(b - k, x)), T + 0.02, 0.06), 0.06, 0.06); } g.block(IRON, f, a, b, B - 0.38, B, out - 0.05, out + 0.03); for (const x of [a, b]) g.block(IRON, f, x - 0.04, x + 0.04, B - 0.38, B, 0, out); g.row(IRON, f, a, b, 0.4, 0.2, B - 0.55, B - 0.38, out - 0.04, out + 0.02);
  for (const x of w > 5 ? [a + 0.35, u - 1.55, u + 1.55, b - 0.35] : [a + 0.25, b - 0.25]) { g.block(IRON, f, x - 0.05, x + 0.05, 3.6, B, 0, 0.12); g.ribbon(IRON, { at: (q, y, d = 0) => f.at(x + d, y, q) }, [[0.05, 3.7], [0.7, 4.3], [1.3, 5], [out - 0.1, B - 0.05]], 0.09, -0.04, 0.04); }
}

// ————— The front, from left to right.
const at = (f, list) => list.map((x) => f.u(x)), F = (x0, x1, y) => g.side([x0, y], [x1, y]), W = (x, y0, y1) => g.side([x, y1], [x, y0]), E = (x, y0, y1) => g.side([x, y0], [x, y1]);
{ const f = F(-80.8, -61.8, 11.3); wing(f, at(f, [-78.8, -75.2, -71.6, -68, -64.4])); }
{ const f = F(-61.8, -48.4, 7.35), m = f.u(-55.1), us = [m - 4.1, m, m + 4.1]; tall(f, us, { doors: [m], pil: [m - 6.2, m - 2.05, m + 2.05, m + 6.2], top: 0 }); canopy(f, m, 3.6, 2);
  g.slab(WALL, f, [[m - 2.9, 15.95], [m + 2.9, 15.95], [m, 17.1]], -0.2, 0.3); g.ribbon(TRIM, f, [[m + 3, 16.02], [m, 17.2], [m - 3, 16.02]], 0.26, 0, 0.9);
  const N = W(-61.8, 7.35, 27.3), S = E(-48.4, 7.35, 13.6); tall(N, at(N, [9.4]), { top: 0 }); tall(S, at(S, [10.4]), { from: 8.3, top: 0 });
  for (const q of [g.side([-61.6, 7.55], [-48.6, 7.55]), W(-61.6, 7.55, 27.1), E(-48.6, 7.55, 27.1)]) { g.wall(WALL, q, q.a, q.b, 15.9, 18, 0, []); ledge(TRIM, q, q.a, q.b, 18.05, 0.3, 0.42); g.block(TRIM, q, q.a, q.b, 16.6, 16.75, 0, 0.08); } }
{ const f = F(-48.4, -34.35, 1.65); low(f, at(f, [-45.9, -41.4, -36.9])); const b = F(-48.4, -34.35, 13.55); wing(b, at(b, [-46.7, -43.2, -39.7, -36.2]), { from: 8.6, eave: 15 }); const n = W(-48.6, 1.65, 7.4); low(n, [n.u(4.5)]); }
for (const [x0, x1, y] of [[-34.35, -10.7, 0.05], [10.6, 33.9, -0.1]]) {
  const f = F(x0, x1, y), m = f.u((x0 + x1) / 2), us = [m - 8.1, m - 3.2, m, m + 3.2, m + 8.1]; tall(f, us, { doors: us.slice(1, 4), flat: us.slice(1, 4), pil: [m - 11.35, m - 10.45, m - 6, m - 5.1, m - 1.6, m + 1.6, m + 5.1, m + 6, m + 10.45, m + 11.35] }); canopy(f, m, 11.6);
  const N = W(x0, y, 13.5), S = E(x1, y, 13.4), pil = [0.5, 1.4, 4.75, 8.75, 12.6].map((v) => v + y), ys = [3.05, 6.75, 10.65]; tall(N, at(N, ys), { from: 8.3, pil: at(N, pil) }); tall(S, at(S, ys), x1 > 0 ? { pil: at(S, pil), doors: at(S, [10.65]) } : { from: 8.3, pil: at(S, pil) }); if (x1 > 0) canopy(S, S.u(10.65), 3.6, 1.8);
}
{ const f = F(-10.7, 10.6, 1.2); low(f, at(f, [-8.9, -5.35, -1.8, 1.8, 5.35, 8.9])); const b = F(-10.7, 10.6, 13.3); wing(b, at(b, [-9, -6, -3, 0, 3, 6, 9]), { from: 8.8, clock: b.u(0) }); }
{ const f = F(33.9, 48.5, 13.2); wing(f, at(f, [36.6, 41.2, 45.8])); }
{ const f = F(48.5, 61.7, 10.2), m = f.u(55.1); tall(f, [m - 4, m, m + 4], { pil: [m - 6.1, m - 2, m + 2, m + 6.1] }); const S = E(61.7, 10.2, 26.3), N = W(48.5, 10.2, 13.2); tall(S, at(S, [12.4, 16.3, 20.2, 24.1]), { pil: at(S, [10.6, 14.35, 18.25, 22.15, 25.9]) }); tall(N, []); }
{ const f = W(-80.8, 11.3, 27.5); wing(f, at(f, [13.5, 17.4, 21.4, 25.3])); }
// The short walls beside the low fronts, and the flat roofs over those.
for (const f of [W(-34.35, 0.05, 1.8), E(-10.7, 0.05, 1.4), W(10.6, -0.1, 1.4)]) { g.wall(WALL, f, f.a, f.b, LOW, 8.4, 0, []); g.block(FOOT, f, f.a, f.b, LOW, 0.95, 0, 0.14); belt(f); }
for (const [x0, x1, y0, y1] of [[-48.4, -34.35, 1.65, 13.6], [-10.7, 10.6, 1.2, 13.35]]) g.deck("metal #8d8f8c", [[x0, y0, 8.3], [x1, y0, 8.3], [x1, y1, 8.3], [x0, y1, 8.3]], {});
// The side towards the tracks, guessed from the front.
for (const [x1, x0, y, kind] of [[-61.8, -80.8, 27.5, 0], [-48.4, -61.8, 27.35, 1], [-34.35, -48.4, 27.3, 0], [-10.7, -34.35, 27.1, 1], [10.6, -10.7, 26.9, 0], [33.9, 10.6, 26.7, 1], [48.5, 33.9, 26.5, 0], [61.7, 48.5, 26.4, 1]]) { const f = g.side([x1, y], [x0, y]), n = round((x1 - x0) / 3.9), us = Array.from({ length: n }, (_, i) => f.a + ((i + 0.5) * (f.b - f.a)) / n); if (kind) tall(f, us, { flat: us }); else wing(f, us); }
// The ends of the tall blocks where they stand out over the wings at the back.
for (const [x, e, y0, y1] of [[-48.4, 1, 13.5, 27.3], [-34.35, -1, 13.5, 27.1], [-10.7, 1, 13.3, 27], [10.6, -1, 13.3, 26.8], [33.9, 1, 13.2, 26.6], [48.5, -1, 13.2, 26.5]]) { const f = e > 0 ? E(x, y0, y1) : W(x, y0, y1); g.wall(WALL, f, f.a, f.b, 13, 16.9, 0, []); crown(f, 15.95, { open: false }); }

// ————— Roofs, with a short wall under their edges.
const area = (q) => q.reduce((n, a, i) => { const b = q[(i + 1) % q.length]; return n + a[0] * b[1] - b[0] * a[1]; }, 0);
for (const raw of ROOFS) {
  const q = area(raw) < 0 ? [...raw].reverse() : raw, flat = max(...q.map((p) => p[2])) < 9.5;
  for (const t of ShapeUtils.triangulateShape(q.map(([x, y]) => new Vector2(x, y)), [])) { const [a, b, c] = t.map((i) => q[i]), m = flat ? "metal #8d8f8c" : ROOF; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0) s.tri(m, xyz(a, a[2]), xyz(c, c[2]), xyz(b, b[2])); else s.tri(m, xyz(a, a[2]), xyz(b, b[2]), xyz(c, c[2])); }
  if (!flat) q.forEach((a, i) => { const b = q[(i + 1) % q.length], k = (p) => [min(61.5, max(-80.6, p[0])), min(26.2, max(0.2, p[1]))]; s.quad(SHADE, xyz(k(a), a[2] - 1.2), xyz(k(b), b[2] - 1.2), xyz(b, b[2]), xyz(a, a[2])); if (abs2(a, b) > 4 && abs(a[2] - b[2]) > 0.8) s.bar(SEAM, xyz(a, a[2] + 0.04), xyz(b, b[2] + 0.04), 0.16, 0.1); });
}
function abs2(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); } function abs(v) { return Math.abs(v); }
for (const [x, y, z] of [[-59, 22, 21.2], [-51, 24, 20.6], [-32.5, 9.5, 19], [-12.6, 9.5, 19], [-32.5, 21, 19], [-12.4, 22, 19], [13.4, 9, 18.8], [31, 9.8, 18.8], [13.4, 20, 18.8], [31.4, 21, 18.8], [-42, 21.6, 18.2], [-5, 19, 17.4], [5, 21, 17.4], [41, 19, 17.8], [51, 14, 18.8], [59.4, 22, 18.8], [-70, 20.4, 17.8]]) { s.box(BRICK, x, -y, 1.1, 0.7, z - 3, z); s.box(TRIM, x, -y, 1.3, 0.9, z - 0.3, z - 0.12); }

g.place(0, 0, TURN);
writeFileSync(file, g.save());
let n = 0, bad = 0; for (const q of s.sets.values()) { n += q.length / 9; for (const v of q) if (!Number.isFinite(v)) bad++; }
console.log(`${file}: ${n} triangles, ${bad} bad numbers`);

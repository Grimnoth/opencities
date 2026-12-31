// The Hearst Greek Theatre at UC Berkeley: a half bowl of concrete steps in the hillside, facing a stage wall with Doric columns, opened in 1903.
// The plan and every height are read from the public domain USGS 3DEP laser scan of 2021. The columns, doors and ledges follow openly licensed photos on Wikimedia Commons.
// Drawn from the middle of the round orchestra, at its height, with the audience to the north, then turned into place. Meters.
//   node site/scripts/art/berkeley-greek-theatre.mjs OUT.glb
// With --ground it also cuts the map's ground open under the steps, because the hillside would come up through them, and levels the ground on both sides of the stage, where people walk in.
import { readFileSync, writeFileSync } from "node:fs";
import { box, masonry, sides } from "./masonry.mjs";

const out = process.argv[2], { PI, cos, min, round, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/berkeley-greek-theatre.mjs OUT.glb");
const k = masonry(), { s } = k, WALL = "concrete #c6bda9", TRIM = "stone #cfc7b5", STEP = "concrete #b9b2a3", RISER = "concrete #99917f", FOOT = "concrete #a59d8d", FLOOR = "concrete #aaa394", DARK = "stone #3a3630", TURN = -53.13;
const at = (deg, r, y) => [r * cos((deg * PI) / 180), y, -r * sin((deg * PI) / 180)];
/** The map's own ground is this much too high in the middle, so the whole drawing goes down by it. */
const MIDDLE = 121.5, ORCHESTRA = 120.9;
/** A flat ring and the riser behind it. The upper steps make a half circle, and the low terraces go on around the orchestra to the stage. The half of a step where feet go is darker. */
const FROM = -4, TO = 184, N = 60, FRONT = 11.3, reach = (r0, r1) => (r0 >= 22 ? [FROM, TO] : ((a) => [-a, 180 + a])(r1 <= FRONT ? 90 : (Math.asin(FRONT / r1) * 180) / PI));
const ring = (r0, r1, y, next) => { const worn = r1 - r0 < 0.9 ? (r0 + r1) / 2 : r1, [from, to] = reach(r0, r1), D = (to - from) / N; for (let i = 0; i < N; i++) { const a = from + i * D, b = a + D; if (worn < r1) s.quad(FOOT, at(a, worn, y), at(a, r1, y), at(b, r1, y), at(b, worn, y)); s.quad(STEP, at(a, r0, y), at(a, worn, y), at(b, worn, y), at(b, r0, y)); if (next !== undefined) s.quad(RISER, at(a, r1, y), at(a, r1, next), at(b, r1, next), at(b, r1, y)); } };

// The orchestra, the low terraces around it, 19 rows of steps and the walk behind them, as [from, to, height].
for (let i = 0; i < 48; i++) s.tri(FLOOR, [0, 0.04, 0], at(i * 7.5, 10, 0.04), at((i + 1) * 7.5, 10, 0.04));
const ROWS = [...Array.from({ length: 9 }, (_, i) => [10 + i, 11 + i, 0.4 + i * 0.19]), [19, 22, 2], ...Array.from({ length: 19 }, (_, i) => [22 + i * 0.84, 22.84 + i * 0.84, 2.35 + i * 0.52]), [37.96, 43.4, 11.85]];
ring(9.98, 10, 0.04, 0.4);
ROWS.forEach(([a, b, y], i) => ring(a, b, y, ROWS[i + 1]?.[2]));
// A low wall behind the walk, and the walls that close both ends of the steps.
for (let i = 0, D = (TO - FROM) / N; i < N; i++) { const a = FROM + i * D, b = a + D; s.quad(WALL, at(a, 43.4, 11.85), at(a, 43.4, 13.2), at(b, 43.4, 13.2), at(b, 43.4, 11.85)); s.quad(WALL, at(a, 43.4, 13.2), at(a, 43.9, 13.2), at(b, 43.9, 13.2), at(b, 43.4, 13.2)); s.quad(WALL, at(b, 43.9, 3), at(b, 43.9, 13.2), at(a, 43.9, 13.2), at(a, 43.9, 3)); }
for (const [deg, e] of [[FROM, 1], [TO, -1]]) for (const [a, b, y] of [...ROWS, [43.4, 43.9, 13.2]]) { const q = [at(deg, a, -3), at(deg, b, -3), at(deg, b, y), at(deg, a, y)]; s.quad(WALL, ...(e > 0 ? q : q.reverse())); }
// Aisles climb through the steps.
for (const deg of [20, 46, 72, 90, 108, 134, 160]) for (const [a, b, y] of ROWS.slice(10, 29)) { const w = 34 / a; s.quad(TRIM, at(deg - w, a, y + 0.03), at(deg - w, b, y + 0.03), at(deg + w, b, y + 0.03), at(deg + w, a, y + 0.03)); s.quad(TRIM, at(deg - w, a, y + 0.26), at(deg - w, a + 0.4, y + 0.26), at(deg + w, a + 0.4, y + 0.26), at(deg + w, a, y + 0.26)); s.quad(TRIM, at(deg - w, a, y), at(deg - w, a, y + 0.26), at(deg + w, a, y + 0.26), at(deg + w, a, y)); }

// The stage, and the wall behind it with a short wing at each end.
const STAGE = 1.92, TOP = 14.75, BACK = -20.1, FACE = -17.1, X = 20.1, WING = -8.6, ORDER = 11.4;
{ const plan = box(-X + 3, X - 3, FACE, -11.3); for (const f of sides(plan)) k.pane(WALL, f, -f.long / 2, f.long / 2, -1, STAGE, 0); k.lid(FLOOR, plan, STAGE); k.mould(TRIM, sides(plan)[2], -X + 3, X - 3, [[0, STAGE - 0.3], [0.14, STAGE - 0.22], [0.14, STAGE], [-0.3, STAGE]]); }
const plan = [[-X, BACK], [X, BACK], [X, WING], [X - 3, WING], [X - 3, FACE], [-X + 3, FACE], [-X + 3, WING], [-X, WING]], faces = sides(plan), stage = faces[4];
const doors = [[0, 3, 6.2], [-9.4, 1.9, 4.4], [9.4, 1.9, 4.4]];
for (const f of faces) k.wall(WALL, f, -f.long / 2, f.long / 2, f === stage ? STAGE : -4, TOP - 0.6, 0, f === stage ? doors.map(([u, w, h]) => ({ u0: u - w / 2, u1: u + w / 2, y0: STAGE, y1: STAGE + h, deep: 0.7, fill: (q, d) => k.pane(DARK, f, q.u0, q.u1, q.y0, q.y1, d) })) : []);
k.lid(WALL, plan, TOP);
k.ledge(TRIM, plan, [[0, ORDER], [0.1, ORDER + 0.02], [0.1, ORDER + 0.75], [0.2, ORDER + 0.8], [0.2, ORDER + 0.92], [0.06, ORDER + 0.94], [0.06, ORDER + 1.85], [0.3, ORDER + 1.95], [0.85, ORDER + 2.05], [0.9, ORDER + 2.35], [1, ORDER + 2.5], [0.1, ORDER + 2.6], [0, TOP]]);
k.ledge(TRIM, plan, [[0.25, STAGE - 0.4], [0.25, STAGE + 0.35], [0, STAGE + 0.5]]);
/** A plain Doric column with grooves, half sunk in its wall. */
const column = (f, u, r) => {
  const [x, , z] = f.at(u, 0, 0.12), n = 32, loop = (e, y) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI, q = e * (i % 2 ? 0.92 : 1); return [x + q * cos(a), y, z - q * sin(a)]; });
  s.skin(TRIM, [loop(r, STAGE + 0.05), loop(r * 0.97, STAGE + 4), loop(r * 0.8, ORDER - 0.75)], { cap: false });
  k.turned(TRIM, x, -z, [[r * 0.8, ORDER - 0.75], [r * 1.15, ORDER - 0.38], [r * 1.18, ORDER - 0.34]], 20);
  k.square(TRIM, x, -z, [[r * 1.22, ORDER - 0.34], [r * 1.22, ORDER + 0.02]]);
};
for (const u of [2.9, 6.1, 12.7, 15.7]) for (const e of [-1, 1]) column(stage, e * u, 0.72);
for (const f of [faces[2], faces[6]]) for (const e of [-1, 1]) k.block(TRIM, f, e * 1.02 - 0.4, e * 1.02 + 0.4, STAGE, ORDER, 0, 0.16);
for (const f of [faces[3], faces[5]]) for (const u of [-2.4, 2.4]) column(f, u, 0.62);
// Blocks in threes under the cornice, as on a temple.
for (const f of faces) for (let u = -f.long / 2 + 0.7; u < f.long / 2 - 0.4; u += 1.58) for (const e of [-0.24, 0, 0.24]) k.block(TRIM, f, u + e - 0.08, u + e + 0.08, ORDER + 0.96, ORDER + 1.8, 0.06, 0.14);
for (const [u, w, h] of doors) for (const [a, b, c, d] of [[-w / 2 - 0.35, -w / 2, 0, h + 0.35], [w / 2, w / 2 + 0.35, 0, h + 0.35], [-w / 2 - 0.55, w / 2 + 0.55, h + 0.35, h + 0.65]]) k.block(TRIM, stage, u + a, u + b, STAGE + c, STAGE + d, 0, 0.18);
k.turn(TURN);
for (const p of s.sets.values()) for (let i = 1; i < p.length; i += 3) p[i] += ORCHESTRA - MIDDLE;
writeFileSync(out, k.save());

if (process.argv.includes("--ground")) {
  const [lat, lon] = [37.873655, -122.254318], file = new URL("../../../places/us/berkeley/place.json", import.meta.url), place = JSON.parse(readFileSync(file, "utf8")), name = "Hearst Greek Theatre", a = (TURN * PI) / 180;
  const put = ([x, y], ...up) => { const e = x * cos(a) - y * sin(a), n = x * sin(a) + y * cos(a); return [...[lat + n / 111320, lon + e / (111320 * cos((lat * PI) / 180))].map((v) => round(v * 1e6) / 1e6), ...up]; };
  // The ground follows the terraces and the steps a little below them, so people climb them and never fall through. Beside the stage it is flat, 1.9 m above the orchestra, and the cut ends where the map's hillside comes down to the same height, so people walk in without a step.
  const FLAT = 1.93, SLOPE = [[22, FLAT], [37.96, 11.55], [38, 11.75], [43.6, 11.75]], turns = Array.from({ length: 21 }, (_, i) => FROM + 0.4 + ((TO - FROM - 0.8) * i) / 20), round100 = (v) => round(v * 100) / 100;
  const east = [[44, -5], [50, -8], [48, -18.5], [42, -19], [36, -20], [30, -17], [24, -12], [19, -11]], west = [[-19, -9], [-24, -6], [-30, -12], [-36, -18], [-48, -18.5], [-50, -8], [-44, -5]];
  const spot = (d, r) => { const [x, , z] = at(d, r, 0); return [x, -z]; }, lift = (p, h) => put(p, round100(ORCHESTRA + h)), flat = (h, ring) => ring.map((p) => lift(p, h)), floors = [];
  // The terraces go all the way around, and under the stage they stop at its back.
  const low = (d) => (sin((d * PI) / 180) < 0 ? min(19, 13.9 / -sin((d * PI) / 180)) : 19), bowl = (r) => 0.19 * r - 1.79, ROUND = 30, around = Array.from({ length: ROUND + 1 }, (_, i) => -90 + i * 12), outer = around.map((d) => spot(d, low(d))), side = (a, b) => outer.filter((_, i) => around[i] >= a && around[i] <= b);
  const back = turns.map((d) => spot(d, 22));
  floors.push(flat(FLAT, [...back, ...side(6, 174).toReversed()]), flat(FLAT, [...side(-42, 6), back[0], spot(turns[0], 43.6), ...east, [19, -14]]), flat(FLAT, [...side(174, 222), [-19, -14], ...west, spot(turns.at(-1), 43.6), back.at(-1)]), flat(0.02, around.slice(0, ROUND).map((d) => spot(d, 10))));
  for (let i = 0; i < ROUND; i++) { const [a, b] = [around[i], around[i + 1]], c = [[a, 10], [a, low(a)], [b, low(b)], [b, 10]].map(([d, r]) => lift(spot(d, r), bowl(r))); floors.push([c[0], c[1], c[2]], [c[0], c[2], c[3]]); }
  for (let i = 0; i + 1 < turns.length; i++) for (const k of [0, 2]) floors.push([[turns[i], k], [turns[i], k + 1], [turns[i + 1], k + 1], [turns[i + 1], k]].map(([d, q]) => lift(spot(d, SLOPE[q][0]), SLOPE[q][1])));
  const edge = [...turns.map((d) => spot(d, 43.6)), ...west.toReversed(), [-19, -14], [19, -14], ...east.toReversed()];
  place.pits = [...(place.pits ?? []).filter((p) => p.name !== name), { name, edge: edge.map((p) => put(p)), floor: floors }];
  writeFileSync(file, `${JSON.stringify(place, null, 2)}\n`);
}

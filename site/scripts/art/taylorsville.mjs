// What the scripts for the Taylorsville Utah Temple share: where it stands, the levels of its terrace and of the land around it, the open garage ramp and the stairwells, and the stairs from 4700 South.
// Spots are [east, north] in meters from AT. Heights count from the paving before the west doors.
// Levels are measured in the public domain USGS 3DEP laser scan of Salt Lake County, tile 12TVL1902 (UT_2023SaltLakeCo_C24). Beds, lawns, walls, fences, gates and lamps follow OpenStreetMap (ODbL).
import { readFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { inside } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const { PI, cos, floor, hypot, max, min } = Math, K = 111320;
export const AT = [40.6669, -111.9543], W = K * cos((AT[0] * PI) / 180);
export const spotted = ([x, y]) => [AT[0] + y / K, AT[1] + x / W].map((v) => Math.round(v * 1e7) / 1e7);
export const map = JSON.parse(readFileSync(new URL("taylorsville-temple-grounds.json", import.meta.url), "utf8")), land = JSON.parse(readFileSync(new URL("taylorsville-temple-land.json", import.meta.url), "utf8"));
/** The scan's height of the paving before the doors, and how much lower the map counts than the scan of 2023: the usual step over the streets around. */
export const DOORS = 1324.22, LOWER = 17.2, SEA = DOORS - LOWER;
/** The map lays its own grass and photo up to 24 cm over the land, so the land lies this far under what the models draw. */
export const UNDER = 0.34;

export const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** The terrace inside the curved wall, which goes on level to the west. */
export const TERRACE = [...map.walls.north, ...map.walls.east, [24, -79], [-26, -79]];
/** How far a spot is from a line. */
export const reach = ([x, y], line, closed = false) => { let best = 1e9; for (let i = closed ? 0 : 1; i < line.length; i++) { const a = line[(i || line.length) - 1], b = line[i], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l)); best = min(best, hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y)); } return best; };
const sheet = (list) => (x, y) => { const u = max(0, min(land.across - 1.001, (x - land.x) / land.step)), v = max(0, min(list.length / land.across - 1.001, (land.y - y) / land.step)), i = floor(u), j = floor(v), q = (a, b) => list[(j + b) * land.across + i + a], s = u - i, t = v - j; return ((q(0, 0) * (1 - s) + q(1, 0) * s) * (1 - t) + (q(0, 1) * (1 - s) + q(1, 1) * s) * t) / 100; };
export const terraceAt = sheet(land.terrace), landAt = sheet(land.land);

/** The stairs down to 4700 South: two flights with a landing between them. */
export const STAIRS = { x: 2.4, wide: 3.7, flights: [{ from: 43.2, to: 46, top: -0.14, low: -1.84 }, { from: 48, to: 52, top: -1.98, low: -4.12 }] };
const inStairs = (x, y) => x > -0.2 && x < 5 && y > 42.4 && y < 53.4;
export function stairAt(y) { const [a, b] = STAIRS.flights, f = (s) => s.top + ((s.low - s.top) * (y - s.from)) / (s.to - s.from); return y < a.from ? a.top : y < a.to ? f(a) : y < b.from ? b.top : y < b.to ? f(b) : b.low; }

/** The ramp to the garage under the parking: its edge, and pieces of its floor with their own heights. */
const R = { a: [-129.7, 3.6], b: [-120.7, 3.6], c: [-129.7, 12], d: [-120.7, 12], e: [-129.7, 21.5], f: [-120.7, 21.5], g: [-129.7, 31.6], h: [-120.7, 31.6], i: [-127.2, 39.6], j: [-124, 42.8], k: [-117.6, 45.4], l: [-117.6, 36], m: [-119.6, 34.4], n: [-107.4, 45.6], o: [-107.4, 36], p: [-98.6, 45.7], q: [-98.6, 38.4], r: [-107.4, 38.3] }, Z = { a: -0.36, c: -0.83, e: -1.7, g: -2.6, i: -2.99, j: -3.06, k: -3.42, n: -4.35, p: -5.05 };
const piece = (...list) => list.map(([p, z]) => [...R[p], Z[z]]);
export const RAMP = { edge: ["a", "c", "e", "g", "i", "j", "k", "n", "p", "q", "r", "o", "l", "m", "h", "f", "d", "b"].map((k) => R[k]), floor: [piece(["a", "a"], ["c", "c"], ["d", "c"], ["b", "a"]), piece(["c", "c"], ["e", "e"], ["f", "e"], ["d", "c"]), piece(["e", "e"], ["g", "g"], ["h", "g"], ["f", "e"]), piece(["g", "g"], ["i", "i"], ["m", "i"], ["h", "g"]), piece(["i", "i"], ["j", "j"], ["m", "i"]), piece(["j", "j"], ["k", "k"], ["l", "k"], ["m", "i"]), piece(["k", "k"], ["n", "n"], ["o", "n"], ["l", "k"]), piece(["n", "n"], ["p", "p"], ["q", "p"], ["r", "n"])] };
const flat = (r, z) => r.map((p) => [...p, z]);
/** The stairwell beside the west doors: one flight south, a landing, and one flight north to the garage. */
export const WELL = { edge: box(-31.8, -25.6, -40.8, -34.9), floor: [[[-27.9, -34.9, 0], [-25.6, -34.9, 0], [-25.6, -38.9, -2.75], [-27.9, -38.9, -2.75]], flat(box(-30.2, -25.6, -40.8, -38.9), -2.75), [[-30.2, -38.9, -2.75], [-27.9, -38.9, -2.75], [-27.9, -34.9, -4.75], [-30.2, -34.9, -4.75]], flat(box(-31.8, -30.2, -40.8, -34.9), -6.1)] };
/** A smaller stairwell in the parking to the southwest. */
export const LOTWELL = { edge: box(-98.2, -94.3, -75.3, -69.9), floor: [[[-96.1, -69.9, -0.55], [-94.3, -69.9, -0.55], [-94.3, -74, -2.75], [-96.1, -74, -2.75]], flat(box(-98.2, -94.3, -75.3, -74), -2.75), [[-98.2, -74, -2.75], [-96.1, -74, -2.75], [-96.1, -69.9, -4.6], [-98.2, -69.9, -4.6]]] };
/** The sunken yard behind the temple. */
export const YARD = { edge: [[23.5, -33.9], [31.1, -33.9], [30.7, -38], [29.6, -42.5], [27.6, -47.2], [24.9, -51.5], [21.4, -55.8], [19.4, -59.6], [13.6, -59.6], [13.6, -51.3], [23.5, -51.3]], floor: [flat([[23.5, -33.9], [31.1, -33.9], [30.7, -38], [29.6, -42.5], [27.6, -47.2], [24.9, -51.5], [23.5, -51.3]], -3.56), flat([[23.5, -51.3], [24.9, -51.5], [21.4, -55.8], [19.4, -59.6], [13.6, -59.6], [13.6, -51.3]], -4.85)] };
export const HOLES = [["garage ramp", RAMP], ["west stairwell", WELL], ["stairwell in the parking", LOTWELL], ["sunken yard", YARD]];
/** What `pits` in place.json needs, so the map's own ground is cut open there. */
export const pits = () => HOLES.map(([name, h]) => ({ name: `Taylorsville Utah Temple, ${name}`, edge: h.edge.map(spotted), floor: h.floor.map((f) => f.map(([x, y, z]) => [...spotted([x, y]), Math.round((SEA + z) * 100) / 100])) }));
export const inHole = (x, y) => HOLES.some(([, h]) => inside([x, y], h.edge));

/** What belongs to the temple: up to the sidewalks and the wall. The models draw all of it. */
export const SITE = [[-142.8, -98.4], [-131, -98.2], [-44.7, -97.6], [74.6, -80], [71.6, -60], [56, 46.2], [51, 47], [22.7, 51.2], [4.6, 54], [4.6, 57], [-0.3, 57.4], [-32, 60.4], [-54, 63.2], [-133, 63.4], [-142.8, 63.4]];
export const onTerrace = (x, y) => inside([x, y], TERRACE);
/** The level of what the models draw at a spot: paving, lawns and beds. */
export function level(x, y) { return inStairs(x, y) ? stairAt(y) : onTerrace(x, y) ? terraceAt(x, y) : landAt(x, y); }
/** The land that the map gets there, a good hand lower. Beside the curved wall it stays at the lower side, so it never sticks out through the stones. */
export function under(x, y) { if (inside([x, y], map.temple)) return -UNDER; if (inStairs(x, y)) return stairAt(y) - 0.7; const near = onTerrace(x, y) && min(reach([x, y], map.walls.north), reach([x, y], map.walls.east)) < 2.8; return (near ? min(landAt(x, y), terraceAt(x, y)) : level(x, y)) - (inside([x, y], SITE) ? UNDER : 0); }

/** A garden kit around the temple. Its `ground` is the level of the paving, and `z(v)` the height of `v` meters over the doors. */
export function park() { const k = grounds("us/taylorsville", AT, { land: (_, x, y) => level(x, y) + UNDER }); k.z = (v) => v + UNDER; k.edge = (p, ring) => reach(p, ring, true); k.strip = (points, wide) => { const [l, r] = k.ribbon(points, wide); return [...r, ...[...l].reverse()]; }; return k; }
/** The map's own ground at a spot on the map, in meters above its zero, from [east, north] of the map's middle. */
export function mapGround() { const json = (f) => JSON.parse(readFileSync(new URL(`../../../places/us/taylorsville/${f}`, import.meta.url), "utf8")), { hills } = json("scene.json"), { center } = json("place.json"), wide = K * cos((center[0] * PI) / 180); return { up: groundOf(hills), east: (AT[1] - center[1]) * wide, north: (AT[0] - center[0]) * K, hills, center }; }

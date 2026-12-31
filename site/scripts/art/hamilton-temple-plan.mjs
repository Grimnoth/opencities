// What the Hamilton New Zealand Temple and its grounds share: which way they face, and how high the map's ground is under them.
// Spots are [u, v] in meters from SPOT, with u to the right and v toward the front, for someone who stands behind the temple and looks out over the front garden. Heights count from 55.5 m above the sea, the lowest pavement beside the temple.
import { readFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";

const { PI, cos, sin } = Math, TURN = (27 * PI) / 180, PLACE = new URL("../../../places/nz/hamilton/", import.meta.url), json = (f) => JSON.parse(readFileSync(new URL(f, PLACE), "utf8"));
export const SPOT = [-37.82632, 175.22494], SEA = 55.5;
/** From a spot in the temple's own directions to [east, north]. */
export const L = (u, v) => [u * cos(TURN) + v * sin(TURN), v * cos(TURN) - u * sin(TURN)];
export const back = (x, y) => [x * cos(TURN) - y * sin(TURN), x * sin(TURN) + y * cos(TURN)];
export const ring = (u0, u1, v0, v1) => [L(u0, v0), L(u1, v0), L(u1, v1), L(u0, v1)];
/** The map's own ground, in the heights used here, and how far a model's zero lies from them. */
export function land() {
  const { hills } = json("scene.json"), { center } = json("place.json"), wide = 111320 * cos((center[0] * PI) / 180), up = groundOf(hills), E = (SPOT[1] - center[1]) * wide, N = (SPOT[0] - center[0]) * 111320;
  const at = (x, y) => up(E + x, -(N + y)) + (hills.low ?? 0) - SEA;
  return { at, zero: at(0, 0) };
}
/** Moves a finished model down or up, so its zero is the map's ground at SPOT. */
export function settle(k, zero) { for (const list of k.s.sets.values()) for (let i = 1; i < list.length; i += 3) list[i] -= zero; }

// ---- Heights ----
const { abs, floor, max, min } = Math, TABLE = JSON.parse(readFileSync(new URL("./hamilton-temple-land.json", import.meta.url), "utf8"));
/** The measured land at a spot, between the four heights around it. */
export function bare(u, v) { const { from: [a, b], step, wide, decimeters: d } = TABLE, tall = d.length / wide, x = max(0, min(wide - 1.001, (u - a) / step)), y = max(0, min(tall - 1.001, (v - b) / step)), i = floor(x), j = floor(y), s = x - i, t = y - j, at = (p, q) => d[(j + q) * wide + i + p] / 10; return (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t; }
const line = (list) => (v) => { for (let i = 0; i + 1 < list.length; i++) { const [a, x] = list[i], [b, y] = list[i + 1]; if (v <= b) return x + ((y - x) * max(0, v - a)) / (b - a || 1); } return list.at(-1)[1]; };
/** The lawn between the walks, the walks with their five flights, and the beds beyond them. */
export const lawnZ = line([[39, 0.12], [44, -0.6], [48, -1.2], [52, -1.8], [56, -2.4], [60, -3.02], [64, -3.68], [68, -4.3], [72, -4.9], [76, -5.5], [80, -6.02], [82.4, -6.35]]);
export const FLIGHTS = [[35.8, 38, 1.5, 0.45, 6], [48, 50, -0.8, -1.48, 4], [60.6, 62.9, -2.75, -3.55, 5], [73, 75.3, -4.7, -5.5, 5], [85.8, 88, -6.75, -7.5, 5]], walkZ = line(FLIGHTS.flatMap(([a, b, x, y]) => [[a, x], [b, y]]));
export const bedZ = line([[40, 0.4], [44, -0.2], [48, -0.72], [52, -1.5], [56, -2.12], [60, -2.7], [64, -3.35], [68, -4.05], [72, -4.6], [76, -5.35], [80, -5.95], [84, -6.5], [88, -7.1], [92, -7.55]]);
export const COURT = 1.52, LANDING = -7.95, SIDE = -7.5, STREET = -9, BED = -6.4, BOXES = [[86.1, 90.4, -6.55], [73.3, 77.3, -4.5], [60.6, 64.5, -2.45], [47.9, 51.8, -0.42]], WEST = [-12.75, -9.75], EAST = [9.45, 12.5];
/** The ground of the finished gardens at a spot. */
export function high(u, v) {
  if (v > 92.3 && abs(u) < 13.3) return STREET; if (v > 24.9 && v < 35.5 && u > -22.6 && u < 21.7) return COURT;
  if (v > 35.4 && v <= 37.9 && u > -8 && u < 7.4) return COURT; if (v > 37.9 && v <= 92.3 && u > -7.65 && u < 7.45) return v < 82.4 ? lawnZ(v) : BED;
  for (const [a, b, z] of BOXES) if (v > a && v < b && ((u > WEST[0] && u < WEST[1]) || (u > EAST[0] && u < EAST[1]))) return z;
  if (v > 40 && v < 92.3 && abs(u) < 14.6) return bedZ(v); return bare(u, v);
}

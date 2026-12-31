// What the scripts for the Draper Utah Temple share: where it stands, the level of the paving before its doors, and the land around it.
// Spots are [east, north] in meters from AT, the middle of the temple. Heights count from the paving before the doors.
// Levels are measured in the public domain USGS 3DEP laser scan of 2023. Walks, stairs, gates, the fence line and the parking follow OpenStreetMap (ODbL), and beds and hedges the public domain USDA NAIP aerial photo of 2024.
import { readFileSync } from "node:fs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { inside } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const { PI, cos, hypot, max, min, sin } = Math, K = 111320;
export const AT = [40.495648, -111.840735], W = K * cos((AT[0] * PI) / 180);
export const spotted = ([x, y]) => [AT[0] + y / K, AT[1] + x / W].map((v) => Math.round(v * 1e7) / 1e7);
export const box = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const arc = (c, r, a, b, step = 5) => { const n = max(1, Math.ceil(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * PI) / 180; return [c[0] + r * cos(t), c[1] + r * sin(t)]; }); };

/** The outline of the terrace that the temple's doors open to, and the sunken garden south of it, 60 cm lower. */
export const TERRACE = [[-27, -13], [-27, -21.4], [-30.4, -21.4], [-30.4, -26.4], [-24.6, -26.4], [-24.6, -40.2], [50, -40.2], [50, 24], [21.4, 24], [21.4, 13], [31, 13], [31, -13], [21, -13], [21, -16], [13, -16], [13, -20], [-15, -20], [-15, -16], [-23, -16], [-23, -13]];
export const COURT = box(-23.6, 22.4, -38.4, -26.6), COURT_LOW = -0.62;
/** The level of the terrace at a spot over the paving before the doors, or null outside it. It falls a little to the east and to the south. */
export const terrace = (x, y) => (inside([x, y], TERRACE) ? 0.03 - 0.4 * max(0, min(1, (x - 31) / 19)) - (x > 23 ? 0.2 * max(0, min(1, (-y - 24) / 14)) : 0) : null);
/** How far the map's ground lies under the paving, because the map lays its own grass and photo up to 24 cm over it. */
export const UNDER = 0.34;
/** The round plaza before the terrace: the middle of its western edge's circle, and how far that edge is from it. */
export const PLAZA = [79.5, 0, 28.5];
/** The stairs: from, to, how wide, and the levels at both ends. */
export const STAIRS = [
  { a: [-28.1, -20.6], b: [-28.1, -15.4], wide: 2.2, from: 0, to: -2.5 }, { a: [-28.1, -10.6], b: [-28.1, -5.6], wide: 2.2, from: -2.5, to: -5.05 },
  { a: [41.2, 25.4], b: [41.2, 23.9], wide: 2.2, from: -1.05, to: -0.2 }, { a: [40, 26.7], b: [34.9, 26.7], wide: 2.2, from: -1.1, to: -2.3 }, { a: [32.8, 26.7], b: [22.1, 26.7], wide: 2.2, from: -2.3, to: -4.95 },
  { a: [-13.5, -24], b: [-13.5, -26.7], wide: 2.4, from: 0, to: COURT_LOW }, { a: [0.3, -24], b: [0.3, -26.7], wide: 2.4, from: 0, to: COURT_LOW }, { a: [13.4, -24], b: [13.4, -26.7], wide: 2.4, from: 0, to: COURT_LOW },
];

/** A garden kit around the temple. `level(v)` is the height of `v` meters over the paving before the doors. */
export function park(at = AT) {
  const k = grounds("us/draper", at), zero = grounds("us/draper", AT).ground(39, -0.1) - terrace(39, -0.1) + UNDER;
  k.edge = ([x, y], ring) => { let best = 1e9; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length], l = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 || 1, t = max(0, min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / l)); best = min(best, hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y)); } return best; };
  k.level = (v) => v + zero; k.strip = (points, wide) => { const [l, r] = k.ribbon(points, wide); return [...r, ...[...l].reverse()]; };
  return k;
}
/** The map's own ground at a spot [latitude, longitude], in meters above the map's zero. */
export function heightAt([lat, lon]) { const json = (f) => JSON.parse(readFileSync(new URL(`../../../places/us/draper/${f}`, import.meta.url), "utf8")), { hills } = json("scene.json"), { center } = json("place.json"); return groundOf(hills)((lon - center[1]) * K * cos((center[0] * PI) / 180), -(lat - center[0]) * K); }

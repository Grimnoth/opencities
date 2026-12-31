// What the scripts for the aquarium's plaza in Draper share: where it is, its outlines and its ground.
// Spots are [east, north] in meters from AT. Outlines come from OpenStreetMap, and the ground from the public domain USGS 3DEP laser scan of 2023.
import { readFileSync } from "node:fs";
export const AT = [40.5312, -111.8942];
/** The middle of the four-legged structure. */
export const CLAW = [11, 31];
const json = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
export const outlines = json("draper-plaza.json");
const { west, north, step, across, steps } = json("draper-plaza-land.json"); let s = 0; const up = steps.map((v) => (s += v) / 10), down = up.length / across;
/** The ground in meters above the map's zero, or null outside the plaza. */
export function land(x, y) { const u = (x - west) / step, v = (north - y) / step, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= across - 1 || j >= down - 1) return null; const a = u - i, b = v - j, z = (p, q) => up[q * across + p]; return (z(i, j) * (1 - a) + z(i + 1, j) * a) * (1 - b) + (z(i, j + 1) * (1 - a) + z(i + 1, j + 1) * a) * b; }

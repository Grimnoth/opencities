// Where the Mesa Arizona Temple stands, and the shape of the land around it. The temple, its grounds and its floors all read this, so they always meet.
// Heights are meters over the lawns around the terrace, from the public 2020 laser scan. Spots are meters east and north of TEMPLE, lined up with the public domain aerial photo.
import { readFileSync } from "node:fs";
import { grounds } from "./wasatch-grounds.mjs";
import { inside } from "./temple-kit.mjs";

export const TEMPLE = ["us/mesa", [33.41271, -111.81973]];
/** The middle of the tall block, and of the pools and doors that line up with it. */
export const MID = [8.5, 18];
/** How high the terrace lies over the lawns, and how low the court of the north pool. */
export const TERRACE = 1.2, COURT = -0.5;
/** The terrace's outline, along the middle of its wall. */
export const EDGE = [[-36.2, 49.5], [-6.6, 49.5], [-6.6, 56.6], [23.6, 56.6], [23.6, 49.5], [52.9, 49.5], [52.9, 30.4], [48.6, 30.4], [48.6, 22.4], [48.6, 13.2], [48.6, 5.4], [52.9, 5.4], [52.9, -14.6], [44.6, -14.6], [44.6, -47.6], [-28.6, -47.6], [-28.6, -14.6], [-36.2, -14.6], [-36.2, 5.4], [-36.2, 30.4]];
/** The sunken court around the north pool. */
export const POOLCOURT = [[-9.4, 63.2], [26.4, 63.2], [26.4, 112], [-9.4, 112]];
/** The two flights of steps that break the terrace: north [x0, x1, y at the top, y at the foot], and west [y0, y1, x at the top, x at the foot]. The way in from the east is a ramp. */
export const NORTH = [-0.6, 17.6, 52.6, 56.4], WEST = [9, 27.3, -34.4, -37.6], EAST = [13.4, 22.2, 45.4, 49.6];
const mix = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
/** The finished height at a spot, over the lawns. */
export function level(x, y) {
  if (x > NORTH[0] && x < NORTH[1] && y > NORTH[2] && y < NORTH[3] + 3) return mix(TERRACE, 0, (y - NORTH[2]) / (NORTH[3] - NORTH[2]));
  if (y > WEST[0] && y < WEST[1] && x < WEST[2] && x > WEST[3] - 3) return mix(TERRACE, 0, (WEST[2] - x) / (WEST[2] - WEST[3]));
  if (y > EAST[0] && y < EAST[1] && x > EAST[2] && x < EAST[3] + 3) return mix(TERRACE, 0, (x - EAST[2]) / (EAST[3] - EAST[2]));
  if (inside([x, y], EDGE)) return TERRACE;
  if (x > -4.2 && x < 21.2 && y > 60.6 && y < 63.4) return mix(0, COURT, (y - 60.6) / 1.4);
  if (inside([x, y], POOLCOURT)) return COURT;
  if (x > -6 && x < 23 && y >= 112 && y < 140) return mix(COURT, 0, (y - 112) / 26);
  return 0;
}
/** How far the map's own ground stays below the gardens, so it never shows through them. */
export const UNDER = 0.1;
let up;
/** What to add to a height over the lawns to get a height in the models, which count from the map's own ground under the temple's spot. */
export function lift() {
  if (up !== undefined) return up;
  try { readFileSync(new URL(`../../../places/${TEMPLE[0]}/scene.json`, import.meta.url)); } catch { return (up = 0); }
  const { bare } = grounds(...TEMPLE), all = [[-60, 60], [-60, -20], [74, 60], [74, -20], [-50, -58], [60, -58], [-30, 70], [44, 70], [-60, 40], [74, 40]].map((p) => bare(...p)).sort((a, b) => a - b);
  // Once mesa-ground.mjs has run, the map's own ground lies UNDER below the gardens.
  return (up = Math.round((all[4] + all[5]) * 5) / 10 + (JSON.parse(readFileSync(new URL(`../../../places/${TEMPLE[0]}/scene.json`, import.meta.url), "utf8")).hills.fine ? UNDER : 0));
}
/** The land for `grounds`: level lawns, the terrace and the court near the temple, and the map's own ground from the streets on. */
export const land = () => { const z0 = lift(); return (z, x, y) => { const out = Math.max(-78 - x, x - 100, -64 - y, y - 150, 0); return mix(z0 + level(x, y), z, out / 8); }; };

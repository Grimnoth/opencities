// Where the Manila Philippines Temple stands, and how its own lines lie on the map. The temple and its grounds both read this, so they always meet.
import { existsSync } from "node:fs";
import { inside } from "./temple-kit.mjs";
import { floorOf } from "./wasatch-grounds.mjs";

const { cos, PI, sin } = Math, TURN = (0.8 * PI) / 180, C = cos(TURN), S = sin(TURN);
export const MANILA = ["ph/quezon-city", [14.6013831, 121.0698728]];
/** From the temple's own lines, u along its ridge and v across it, to meters east and north of its middle. */
export const L = (u, v) => [u * C - v * S, u * S + v * C];
/** From OpenStreetMap's outlines, measured in meters from 14.6015295, 121.0700677, to meters from the middle. */
export const M = ([x, y]) => [x + 21, y + 16.3];
/** How high the flower bed around the towers lies over the map's land at the temple's middle. */
export const lift = () => (existsSync(new URL("../../../places/ph/quezon-city/scene.json", import.meta.url)) ? floorOf(...MANILA, [[-43, 6], [-45, 0], [-43, -6], [-38, 12], [-38, -12]]) + 0.55 : 0);
/** Turns everything a kit has drawn from the temple's own lines to the map's. */
export function turned(k) { for (const [, p] of k.s.sets) for (let i = 0; i < p.length; i += 3) { const [x, y] = L(p[i], -p[i + 2]); p[i] = x; p[i + 2] = -y; } return k; }
/** The level terrace that the temple stands on, along its own lines. The hill falls away to the east and the south, and white walls hold the terrace there. */
export const PAD = [[-23.6, -12.6], [-23.6, 58.5], [6, 58.5], [6, 34], [30, 34], [43.5, 14], [47.5, 0], [43.5, -14], [26.5, -23.5], [22.8, -23.5], [22.8, -12.6]].map(([u, v]) => L(u, v));
/** How high the paving beside the walls lies over the land at the middle. */
export const level = () => lift() - 0.62;
/** The shape of the land for the grounds: the terrace, and the map's own land everywhere else. */
export function terraces() { const up = level(); return (z, x, y) => (inside([x, y], PAD) ? Math.max(z, up) : z); }
/** The block that the terrace covers, as west, east, south and north of the temple's middle. */
export const EDGE = [-26, 49, -25, 61];

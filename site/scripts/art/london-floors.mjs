// Lets people walk on a London landmark's own paving, where it lies above the map's ground. Used by the drawings of Leadenhall Market and Liverpool Street station.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";

const read = (folder, f) => JSON.parse(readFileSync(join(folder, f), "utf8")), M = 111320, rad = (a) => (a * Math.PI) / 180;

/** A landmark's plan on the map. `zero` is the map's ground at `at`, in the drawing's own heights. */
function planOf({ at: [lat, lon], turn, zero }, folder) {
  const { center } = read(folder, "place.json"), scene = read(folder, "scene.json"), ground = groundFrom(scene.hills), c = Math.cos(rad(turn)), s = Math.sin(rad(turn));
  const spot = (u, v) => [((lon - center[1]) * M * Math.cos(rad(center[0])) + u * c - v * s) * 2, ((lat - center[0]) * M + u * s + v * c) * 2]; // The scene counts in half meters.
  return { scene, spot, ground: (u, v) => ground(spot(u, v)) + zero - ground(spot(0, 0)), up: (y) => y - zero + ground(spot(0, 0)) };
}

/** The height of the map's ground at a spot of the plan, in the drawing's own heights. */
export const groundUnder = (place, folder = "places/gb/london") => planOf(place, folder).ground;

/** Puts paving into the scene, in place of what this landmark had before. Each piece is a width and then its middle line as [u, v, height] spots. */
export function pave(folder, place, pieces) {
  const { scene, spot, up } = planOf(place, folder), [x, y] = spot(0, 0), to = (n) => Math.round(n * 100) / 100, far = (f) => Math.hypot(f[1] - x, f[2] - y);
  // People can stand 0.8 m past each side of a piece, as on a road.
  const mine = pieces.map(([width, ...line]) => [to(Math.max(2, width - 1.6)), ...line.flatMap(([u, v, h]) => [...spot(u, v), up(h) * 2].map(to))]), reach = Math.max(...mine.map(far)) + 10;
  writeFileSync(join(folder, "scene.json"), JSON.stringify({ ...scene, floors: [...(scene.floors ?? []).filter((f) => far(f) > reach), ...mine] }));
}

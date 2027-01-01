import { DIRT } from "./fence.mjs";
import type { Model } from "./models.ts";

/** The side of a square that the dirt is looked up by, in meters. */
const CELL = 8;
/** The dirt of a building site, which lies a little above the map's ground. `box` is west, north, east and south in meters. */
export type Yard = { box: [x0: number, z0: number, x1: number, z1: number]; /** How high the dirt is at a spot, or -Infinity beside it. */ up(x: number, z: number): number };
/** Walls are read again whenever they change, but a site's dirt stays the same. */
const known = new WeakMap<Model, Yard>();

/** The dirt just as it is drawn, so nobody's feet are in it. It is sorted when someone first comes near, so a city full of sites costs nothing until then. */
export function yardOf(model: Model): Yard {
  const made = known.get(model);
  if (made) return made;
  const xs = model.site!.map(([x]) => x / 2), zs = model.site!.map(([, y]) => -y / 2);
  let squares: Map<string, number[][]> | undefined;
  const sort = () => {
    const at: number[][] = [], sum = [0, 0, 0], into = new Map<string, number[][]>();
    for (let i = 0; i < model.corners.length; i += 3) at.push([(sum[0] += model.corners[i]) / 10, (sum[1] += model.corners[i + 1]) / 10, -(sum[2] += model.corners[i + 2]) / 10]);
    for (const [color, , ...c] of model.faces) if (color === DIRT) for (let i = 0; i < c.length; i += 3) {
      const [a, b, d] = [at[c[i]], at[c[i + 1]], at[c[i + 2]]], first = (j: number) => Math.floor(Math.min(a[j], b[j], d[j]) / CELL), last = (j: number) => Math.floor(Math.max(a[j], b[j], d[j]) / CELL);
      for (let k = first(0); k <= last(0); k++) for (let l = first(2); l <= last(2); l++) { const key = `${k},${l}`, list = into.get(key), t = [...a, ...b, ...d]; if (list) list.push(t); else into.set(key, [t]); }
    }
    return into;
  };
  const yard: Yard = {
    box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)],
    up(x, z) {
      let up = -Infinity;
      for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of (squares ??= sort()).get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []) {
        const all = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
        if (!all) continue;
        const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / all, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / all;
        // A hair of room, so nobody falls through the seam between two triangles.
        if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) up = Math.max(up, ay * u + by * v + cy * (1 - u - v));
      }
      return up;
    },
  };
  known.set(model, yard);
  return yard;
}

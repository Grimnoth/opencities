import type { Solid } from "../pick.ts";

const CELL = 24;
/** Lift housings and roof tips may stand this much above a building's recorded height, in meters. */
const EXTRA = 6;

/** The roofs exactly as they are drawn, so people stand on a slope or a flat roof and never inside it. Takes lists of triangle corners: x, up, z. */
export function roofsOf(lists: ArrayLike<number>[]) {
  const cells = new Map<number, number[]>(), key = (i: number, j: number) => (i + 4096) * 8192 + j + 4096;
  lists.forEach((p, n) => {
    for (let k = 0; k + 8 < p.length; k += 9) {
      const ux = p[k + 3] - p[k], uy = p[k + 4] - p[k + 1], uz = p[k + 5] - p[k + 2], vx = p[k + 6] - p[k], vy = p[k + 7] - p[k + 1], vz = p[k + 8] - p[k + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      // Walls.
      if (Math.abs(ny) <= 0.02 * Math.hypot(nx, ny, nz)) continue;
      const i1 = Math.floor(Math.max(p[k], p[k + 3], p[k + 6]) / CELL), j1 = Math.floor(Math.max(p[k + 2], p[k + 5], p[k + 8]) / CELL);
      for (let i = Math.floor(Math.min(p[k], p[k + 3], p[k + 6]) / CELL); i <= i1; i++) for (let j = Math.floor(Math.min(p[k + 2], p[k + 5], p[k + 8]) / CELL); j <= j1; j++) {
        const at = key(i, j), l = cells.get(at);
        if (l) l.push(n, k); else cells.set(at, [n, k]);
      }
    }
  });
  /** Every triangle by the squares it lies in, walls and ceilings too. Only a camera inside a model's outline asks for them. */
  let faces: Map<number, number[]> | undefined;
  const sort = () => {
    const sorted = new Map<number, number[]>();
    lists.forEach((p, n) => {
      for (let k = 0; k + 8 < p.length; k += 9) {
        const i1 = Math.floor(Math.max(p[k], p[k + 3], p[k + 6]) / CELL), j1 = Math.floor(Math.max(p[k + 2], p[k + 5], p[k + 8]) / CELL);
        for (let i = Math.floor(Math.min(p[k], p[k + 3], p[k + 6]) / CELL); i <= i1; i++) for (let j = Math.floor(Math.min(p[k + 2], p[k + 5], p[k + 8]) / CELL); j <= j1; j++) {
          const at = key(i, j), l = sorted.get(at);
          if (l) l.push(n, k); else sorted.set(at, [n, k]);
        }
      }
    });
    return sorted;
  };
  /** How high a building's roof is drawn at a spot, or minus infinity where nothing is. */
  const roof = (s: Solid, x: number, z: number) => {
    const l = cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? [];
    let up = -Infinity;
    for (let i = 0; i < l.length; i += 2) {
      const p = lists[l[i]], k = l[i + 1], ax = p[k], az = p[k + 2], bx = p[k + 3] - ax, bz = p[k + 5] - az, cx = p[k + 6] - ax, cz = p[k + 8] - az, det = bx * cz - cx * bz;
      const u = ((x - ax) * cz - cx * (z - az)) / det, v = (bx * (z - az) - (x - ax) * bz) / det;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const y = p[k + 1] + (p[k + 4] - p[k + 1]) * u + (p[k + 7] - p[k + 1]) * v;
      if (y > up && y > s.low && y <= s.high + EXTRA) up = y;
    }
    return up;
  };
  return Object.assign(roof, {
    /** How far it is from a spot to the first thing drawn in one direction, up to `far` meters, or infinity. `back` is 1 m long. A floor or a lawn below that spot doesn't count. */
    reach(from: Spot, back: Spot, far: number) {
      faces ??= sort();
      const ex = from.x + back.x * far, ez = from.z + back.z * far, x0 = Math.min(from.x, ex), x1 = Math.max(from.x, ex), z0 = Math.min(from.z, ez), z1 = Math.max(from.z, ez);
      let near = Infinity;
      for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
        const l = faces.get(key(i, j)) ?? [];
        for (let n = 0; n < l.length; n += 2) {
          const p = lists[l[n]], k = l[n + 1], ax = p[k], ay = p[k + 1], az = p[k + 2], bx = p[k + 3], bz = p[k + 5], cx = p[k + 6], cz = p[k + 8];
          if (Math.min(ax, bx, cx) > x1 || Math.max(ax, bx, cx) < x0 || Math.min(az, bz, cz) > z1 || Math.max(az, bz, cz) < z0) continue;
          const ux = bx - ax, uy = p[k + 4] - ay, uz = bz - az, vx = cx - ax, vy = p[k + 7] - ay, vz = cz - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          const det = back.x * nx + back.y * ny + back.z * nz, sx = ax - from.x, sy = ay - from.y, sz = az - from.z, t = (sx * nx + sy * ny + sz * nz) / det;
          // Also skips a triangle seen exactly from its side, where `t` is no number.
          if (!(t > 0 && t <= far && t < near) || (back.y * t < 0 && Math.abs(ny) > 0.7 * Math.hypot(nx, ny, nz))) continue;
          const hx = back.x * t - sx, hy = back.y * t - sy, hz = back.z * t - sz, all = nx * nx + ny * ny + nz * nz;
          const v = ((uy * hz - uz * hy) * nx + (uz * hx - ux * hz) * ny + (ux * hy - uy * hx) * nz) / all, u = ((hy * vz - hz * vy) * nx + (hz * vx - hx * vz) * ny + (hx * vy - hy * vx) * nz) / all;
          if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) near = t;
        }
      }
      return near;
    },
  });
}

type Spot = { x: number; y: number; z: number };
/** How high a roof is, and how far away the first wall or ceiling is. */
export type Roof = ((s: Solid, x: number, z: number) => number) & { reach?: (from: Spot, back: Spot, far: number) => number };

/** A piece of the city: how far it reaches, and its triangle corners, made when someone gets there. */
export type Piece = { x0: number; z0: number; x1: number; z1: number; corners: () => ArrayLike<number> };
/** How many pieces are remembered around a person, besides those at the spot itself. */
const KEPT = 12;

/** How high a building's roof is at a spot, or its recorded height where nothing is drawn. Only looks at the pieces around that spot, so a whole city is never held at once. */
export function roofsNear(pieces: Piece[]) {
  const made = new Map<Piece, ReturnType<typeof roofsOf>>();
  /** What is drawn in the pieces that touch a rectangle. */
  const within = (x0: number, z0: number, x1: number, z1: number) => {
    const here: ReturnType<typeof roofsOf>[] = [];
    for (const p of pieces) {
      if (x1 < p.x0 || x0 > p.x1 || z1 < p.z0 || z0 > p.z1) continue;
      const roof = made.get(p) ?? roofsOf([p.corners()]);
      // The latest goes last, so the first is the one nobody has needed for longest.
      made.delete(p);
      made.set(p, roof);
      here.push(roof);
    }
    // A busy square can have more than this many on one spot. Forgetting some of those would make them all again at every step.
    while (made.size > KEPT + here.length) made.delete(made.keys().next().value!);
    return here;
  };
  const roof = (s: Solid, x: number, z: number) => {
    const up = within(x, z, x, z).reduce((high, roof) => Math.max(high, roof(s, x, z)), -Infinity);
    return up === -Infinity && !s.rough ? s.high : up;
  };
  return Object.assign(roof, {
    reach(from: Spot, back: Spot, far: number) {
      const x = from.x + back.x * far, z = from.z + back.z * far;
      return within(Math.min(from.x, x), Math.min(from.z, z), Math.max(from.x, x), Math.max(from.z, z)).reduce((near, roof) => Math.min(near, roof.reach(from, back, far)), Infinity);
    },
  });
}

import type { Sides } from "../road-facts.ts";
import type { Piece } from "./roads.ts";

export const sidewalkWidth = (width: number) => width >= 9 ? 7 : 4;

/** A quick bounds check before indexing streets around the viewer or an arrival. */
export function nearRoad(line: number[], x: number, z: number, reach: number): line is [number, ...number[]] {
  const left = (x - reach) * 2, right = (x + reach) * 2, bottom = (-z - reach) * 2, top = (-z + reach) * 2;
  for (let i = 1; i + 3 < line.length; i += 2) {
    const a = line[i], b = line[i + 2], c = line[i + 1], d = line[i + 3];
    if ((a < left && b < left) || (a > right && b > right) || (c < bottom && d < bottom) || (c > top && d > top)) continue;
    return true;
  }
  return false;
}

/** Distances from the centre to the outer edges of both sidewalks. The normal
 * (nx, nz) points left and can be longer than one at a bend. */
export function sidewalkEnds(road: number, width: number, x: number, z: number, nx: number, nz: number,
  candidates: Iterable<Piece>, read: (i: number) => Sides | undefined) {
  const curb = width / 2, half = curb + sidewalkWidth(width), turn = Math.hypot(nx, nz) || 1;
  let left = half, right = half;
  for (const q of candidates) {
    if (q.road === road) continue;
    const dot = nx * q.dz - nz * q.dx;
    // Cross streets have their own openings and corners.
    if (Math.abs(dot) < 0.85 * turn) continue;
    const dx = x - q.ax, dz = z - q.az;
    // Where this cross section meets the other centre line and its nearer edge.
    const center = (dz * q.dx - dx * q.dz) / dot;
    const edge = Math.abs(center) - q.width / (2 * Math.abs(dot));
    if (edge >= half + sidewalkWidth(q.width) || Math.abs(center) < 0.01) continue;
    const at = dx * q.dx + dz * q.dz + center * (nx * q.dx + nz * q.dz);
    if (at < 0 || at > q.long) continue;
    // Two opposing sidewalks share the space between the curbs.
    const facing = read(q.road)?.[center * dot > 0 ? "right" : "left"];
    const shared = Math.min(sidewalkWidth(q.width), (edge - curb) / 2);
    const end = Math.max(curb, facing === false ? edge : edge - shared);
    if (center < 0) right = Math.min(right, end);
    else left = Math.min(left, end);
  }
  return { left, right };
}

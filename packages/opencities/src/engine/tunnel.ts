/** Tunnel endpoints are [east, south, elevation] in local meters. Each level offsets the same grade. */
/** The lamps in a tunnel: one in each of two rows every so many meters, how far each row hangs from the middle as a part of the width, how high above the road, and their color. */
export type Lamps = { every: number; across: number; up: number; color: string };
export type Tunnel = { from: [number, number, number]; to: [number, number, number]; levels: number[]; width: number; lamps?: Partial<Lamps>; /** How far the way through is kept open before each end, in meters, for a road that lies in a cutting there. */ approach?: number; /** A model draws the inside, so no plain lining is needed. */ bare?: boolean };
export const CLEARANCE = 7;
export const APPROACH = 75;
export const WALL_HALF = 0.2;

export function tunnelAt(tunnels: Tunnel[], x: number, y: number, z: number, approach = APPROACH, padding = 0) {
  for (const { from: a, to: b, width, levels, approach: own = APPROACH } of tunnels) {
    const before = Math.min(approach, own);
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!length) continue;
    const dx = (b[0] - a[0]) / length, dz = (b[1] - a[1]) / length;
    const along = (x - a[0]) * dx + (z - a[1]) * dz, side = (x - a[0]) * dz - (z - a[1]) * dx, half = width / 2;
    if (along < -before || along > length + before || Math.abs(side) > half + padding) continue;
    for (const offset of levels) {
      const floor = a[2] + (b[2] - a[2]) * along / length + offset;
      if (y >= floor - 1 && y < floor + CLEARANCE) return { floor, along, side, half, length, dx, dz };
    }
  }
  return null;
}

export function tunnelLevel(tunnels: Tunnel[], x: number, y: number, z: number, approach = APPROACH) {
  return tunnelAt(tunnels, x, y, z, approach)?.floor ?? null;
}

/** How far the camera stays from the walls. A little closer, and what is right in front of it would be cut out of the wall. Walls drawn as a bend come up to 45 cm inside the straight pieces. */
const CLEAR = 0.9;
/** Moves the camera sideways until it is clear of the walls. It tells whether the spot is inside a tunnel at all. */
export function clearWalls(tunnels: Tunnel[], eye: { x: number; z: number }, y: number) {
  const tube = tunnelAt(tunnels, eye.x, y, eye.z, 0);
  if (!tube) return false;
  const over = Math.sign(tube.side) * Math.max(0, Math.abs(tube.side) - Math.max(0, tube.half - WALL_HALF - CLEAR));
  eye.x -= over * tube.dz;
  eye.z += over * tube.dx;
  return true;
}

export function openings(tunnels: Tunnel[]) {
  return tunnels.flatMap(({ from, to, levels, width, approach = APPROACH }) => levels.map((level) => ({
    from: [from[0], from[1], from[2] + level] as const,
    to: [to[0], to[1], to[2] + level] as const,
    width,
    approach,
  })));
}

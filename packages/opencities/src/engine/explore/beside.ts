/** How far from someone people arrive, in meters: close enough to see each other, and never on top of them. */
export const ROOM = 8;
type Spot = { x: number; y: number; z: number };
/** From straight ahead of them round to their back, so they see who arrives. */
const WAYS = [0, 0.6, -0.6, 1.2, -1.2, 2, -2, Math.PI];

/**
 * Where to put whoever comes to someone else. It walks away from them a small step at a time, so nobody arrives inside a wall, behind one or down from a bridge.
 * `step` moves a spot out of walls and gives the height of what is under it. In the air there is nothing to stand on.
 */
export function besideOf(them: Spot & { turn: number; air: boolean }, step: (p: Spot) => number, room = ROOM): Spot & { /** How far from them it is. */ far: number } {
  let best = { x: them.x, y: them.y, z: them.z, far: 0 };
  for (const way of WAYS) {
    const p = { x: them.x, y: them.y, z: them.z }, dx = Math.sin(them.turn + way) * 0.25, dz = Math.cos(them.turn + way) * 0.25;
    for (let i = 0; i < room / 0.25; i++) {
      const q = { x: p.x + dx, y: p.y, z: p.z + dz }, floor = step(q);
      if (!them.air) { if (Math.abs(floor - p.y) > 0.7) break; q.y = floor; }
      const far = Math.hypot(q.x - them.x, q.z - them.z);
      Object.assign(p, q);
      if (far > best.far) best = { ...p, far };
    }
    if (best.far > room * 0.8) break;
  }
  return best;
}

type Spot = { x: number; y: number; z: number };
/** How near and how far the camera goes, from the middle of an earth with radius 1. The same as on the page with every place, because any closer the picture of the earth is only a blur. */
const NEAREST = 1.35, FARTHEST = 6;
/** How far away the camera is after a zoom. Half of `by` halves its height over the ground, so each step feels the same from anywhere. */
export const zoomed = (far: number, by: number) => Math.min(FARTHEST, Math.max(NEAREST, 1 + (far - 1) * by));

/** How many columns stand on the whole earth seen from afar, and how far apart they are at least, in radians. */
const MOST = 60, APART = 0.1;

/**
 * Which places stand up as columns: the ones that count most, never close together. `near` is 1 for the whole earth and gets smaller as the camera comes closer, where more of them fit.
 * So as many show with every city on the map as with a few hundred, and the globe never turns to straw. `share` is how much each place counts, from 0 to 1.
 */
export function standing(share: ArrayLike<number>, spots: Spot[], near: number): Set<number> {
  const up = new Set<number>(), most = MOST / near ** 2, far = Math.cos(APART * near);
  for (const i of Array.from(spots, (_, k) => k).filter((k) => share[k] > 0).sort((a, b) => share[b] - share[a] || a - b)) {
    if (up.size >= most) break;
    const s = spots[i];
    let free = true;
    for (const k of up) { const t = spots[k]; if (s.x * t.x + s.y * t.y + s.z * t.z > far) { free = false; break; } }
    if (free) up.add(i);
  }
  return up;
}

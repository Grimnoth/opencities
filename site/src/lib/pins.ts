type Spot = { x: number; y: number; z: number };
/** How near and how far the camera goes, from the middle of an earth with radius 1. At the nearest, two places 10 km apart are two dots. */
const NEAREST = 1.08, FARTHEST = 6;
/** How far away the camera is after a zoom. Half of `by` halves its height over the ground, so each step feels the same from anywhere. */
export const zoomed = (far: number, by: number) => Math.min(FARTHEST, Math.max(NEAREST, 1 + (far - 1) * by));

/** Into how many squares the sharp picture of the earth is cut, from west to east and from north to south. */
export const ACROSS = 16, DOWN = 8;
/** The squares within `reach` degrees of a spot, the nearest first and never more than six, so a phone can hold them. */
export function squaresNear(lat: number, lon: number, reach: number): [number, number][] {
  const wide = 360 / ACROSS, high = 180 / DOWN, side = Math.min(180, reach / Math.max(0.2, Math.cos((lat * Math.PI) / 180))), found: { x: number; y: number; far: number }[] = [];
  for (let y = 0; y < DOWN; y++) for (let x = 0; x < ACROSS; x++) {
    const up = Math.max(0, Math.abs(90 - (y + 0.5) * high - lat) - high / 2), along = Math.max(0, Math.abs(((((x + 0.5) * wide - 180 - lon) % 360) + 540) % 360 - 180) - wide / 2);
    if (up <= reach && along <= side) found.push({ x, y, far: up / reach + along / side });
  }
  return found.sort((a, b) => a.far - b.far).slice(0, 6).map(({ x, y }) => [x, y]);
}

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

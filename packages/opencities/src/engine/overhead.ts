import type { Deck } from "./hills.ts";

const CELL = 40;
/** A deck this close above the rails carries them, or crosses them on the level. */
const OWN = 2;

/** Finds the raised road or footbridge that passes over a track. Answers how many meters it is above a spot, the lowest one if there are several, or Infinity under the open sky. `beside` is how far from the road's edge still counts. */
export function overheadOf(decks: readonly Deck[] = []) {
  const pieces: number[] = [], squares = new Map<string, number[]>();
  for (const [width, ...line] of decks) {
    if (width < 2) continue;
    for (let i = 0; i + 5 < line.length; i += 3) {
      const [ax, ay, az, bx, by, bz] = [line[i] / 2, line[i + 2] / 2, -line[i + 1] / 2, line[i + 3] / 2, line[i + 5] / 2, -line[i + 4] / 2], at = pieces.push(ax, ay, az, bx, by, bz, width / 2) - 7, off = width / 2 + 4;
      for (let x = Math.floor((Math.min(ax, bx) - off) / CELL); x <= Math.floor((Math.max(ax, bx) + off) / CELL); x++) for (let z = Math.floor((Math.min(az, bz) - off) / CELL); z <= Math.floor((Math.max(az, bz) + off) / CELL); z++) {
        const key = `${x},${z}`, list = squares.get(key);
        if (list) list.push(at); else squares.set(key, [at]);
      }
    }
  }
  return (x: number, y: number, z: number, beside = 1) => {
    let room = Infinity;
    for (const i of squares.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []) {
      const [ax, ay, az, bx, by, bz, half] = pieces.slice(i, i + 7), dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(ax + dx * t - x, az + dz * t - z) > half + Math.min(beside, 4)) continue;
      const up = ay + (by - ay) * t - y;
      if (up > OWN && up < room) room = up;
    }
    return room;
  };
}

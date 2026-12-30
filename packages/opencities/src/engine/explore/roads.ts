/** One straight piece of street, in the scene's meters. `from` is how far along its road it starts. */
export type Piece = { road: number; width: number; ax: number; az: number; dx: number; dz: number; from: number; long: number };
export type Roads = ReturnType<typeof roadsOf>;

/** A narrow strip between two parallel carriageways, not a sidewalk beyond both. */
export function onMedian(net: Roads, x: number, z: number) {
  const sides: Piece[] = [];
  for (const p of net.near(x, z, 25)) {
    const along = (x - p.ax) * p.dx + (z - p.az) * p.dz;
    if (along < 0 || along > p.long) continue;
    const across = (x - p.ax) * p.dz - (z - p.az) * p.dx;
    const gap = Math.abs(across) - p.width / 2;
    if (gap < 0 || gap > 16) continue;
    for (const q of sides) {
      const dot = p.dx * q.dx + p.dz * q.dz;
      if (Math.abs(dot) < 0.97 || p.road === q.road) continue;
      const other = (x - q.ax) * q.dz - (z - q.az) * q.dx;
      if (across * other * dot < 0 && gap + Math.abs(other) - q.width / 2 <= 16) return true;
    }
    sides.push(p);
  }
  return false;
}
/** Where a road meets another: how far along, how wide the other is, and which of the two gets the green light first. */
export type Crossing = { at: number; half: number; first: boolean };
const CELL = 40;
/** Only freeways and their ramps are this wide. */
export const MOTORWAY = 16;

/** Finds the streets near a spot quickly. */
export function roadsOf(roads: [width: number, ...line: number[]][]) {
  // Two signed cell coordinates. Keep out-of-range keys distinct on very wide maps.
  const key = (x: number, z: number) => Math.abs(x) < 32768 && Math.abs(z) < 32768 ? x * 65536 + z : `${x},${z}`;
  const cells = new Map<string | number, Piece[]>(), pieces: Piece[] = [];
  roads.forEach((line, road) => {
    const width = line[0];
    let from = 0;
    for (let i = 3; i + 1 < line.length; i += 2) {
      const ax = line[i - 2] / 2, az = -line[i - 1] / 2, bx = line[i] / 2, bz = -line[i + 1] / 2;
      const long = Math.hypot(bx - ax, bz - az);
      if (long < 0.01) continue;
      const p: Piece = { road, width, ax, az, dx: (bx - ax) / long, dz: (bz - az) / long, from, long };
      from += long;
      pieces.push(p);
      for (let x = Math.floor(Math.min(ax, bx) / CELL); x <= Math.floor(Math.max(ax, bx) / CELL); x++) for (let z = Math.floor(Math.min(az, bz) / CELL); z <= Math.floor(Math.max(az, bz) / CELL); z++) { const k = key(x, z), l = cells.get(k); if (l) l.push(p); else cells.set(k, [p]); }
    }
  });
  const near = (x: number, z: number, r: number, mainOnly = false) => {
    const out = new Set<Piece>();
    for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const p of cells.get(key(i, j)) ?? []) if (!mainOnly || (p.width >= 9 && p.width !== MOTORWAY)) out.add(p);
    return out;
  };
  const away = (p: Piece, x: number, z: number) => { const t = Math.max(0, Math.min(p.long, (x - p.ax) * p.dx + (z - p.az) * p.dz)); return Math.hypot(p.ax + p.dx * t - x, p.az + p.dz * t - z); };
  return {
    near, away, pieces,
    /** Meters from the edge of the nearest street, up to 40. Below zero is on it. */
    edge(x: number, z: number, skip = -1) { let d = 40; for (const p of near(x, z, 40)) if (p.road !== skip) d = Math.min(d, away(p, x, z) - p.width / 2); return d; },
    /** Where the main streets among these pieces cross other main streets, for each road. */
    crossings(pieces: Iterable<Piece>) {
      const out = new Map<number, Crossing[]>(), main = (p: Piece) => p.width >= 9 && p.width !== MOTORWAY, angle = (p: Piece) => ((Math.atan2(p.dz, p.dx) % Math.PI) + Math.PI) % Math.PI;
      for (const p of pieces) {
        if (!main(p)) continue;
        for (const q of near(p.ax + (p.dx * p.long) / 2, p.az + (p.dz * p.long) / 2, p.long / 2 + 1, true)) {
          if (q.road === p.road) continue;
          const det = p.dx * q.dz - p.dz * q.dx, wx = q.ax - p.ax, wz = q.az - p.az, t = (wx * q.dz - wz * q.dx) / det, u = (wx * p.dz - wz * p.dx) / det;
          // Nearly the same direction is one street continuing as another.
          if (Math.abs(det) < 0.5 || t < -1.5 || t > p.long + 1.5 || u < -1.5 || u > q.long + 1.5) continue;
          const list = out.get(p.road) ?? [], at = p.from + t, same = list.find((c) => Math.abs(c.at - at) < 6);
          if (same) same.half = Math.max(same.half, q.width / 2); else list.push({ at, half: q.width / 2, first: angle(p) < angle(q) });
          out.set(p.road, list);
        }
      }
      return out;
    },
  };
}

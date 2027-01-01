import type { Ground, Hills } from "./hills.ts";

/** A square below the street, or open stairs down to a passage. `edge` is where the ground is cut open, as [east, south] in local meters. `floor` is what lies inside, as flat pieces with the height of each corner. */
export type Pit = { edge: [x: number, z: number][]; floor: [x: number, z: number, up: number][][] };

/** The side of a square that floors are looked up by, in meters. */
const SQUARE = 8;

/** How many corners the edges may have in all, so a phone can draw them. */
export const EDGES = 96;

type Corner = readonly [number, number, ...number[]];
const holds = (ring: Corner[], x: number, z: number) => {
  let is = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, az] = ring[i], [bx, bz] = ring[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) is = !is; }
  return is;
};
const spanOf = (ring: Corner[]) => ring.reduce(([a, b, c, d], [x, z]) => [Math.min(a, x), Math.min(b, z), Math.max(c, x), Math.max(d, z)], [Infinity, Infinity, -Infinity, -Infinity]);

/** The height of a flat piece at a spot, from its first corner and the two that make the widest triangle with it. */
function levelOf(piece: [number, number, number][]): Ground {
  const [a] = piece;
  let most = 0, east = 0, south = 0;
  for (let i = 1; i < piece.length; i++) for (let j = i + 1; j < piece.length; j++) {
    const [ux, uz, uy] = piece[i].map((v, k) => v - a[k]), [vx, vz, vy] = piece[j].map((v, k) => v - a[k]), wide = ux * vz - uz * vx;
    if (Math.abs(wide) > Math.abs(most)) [most, east, south] = [wide, (uy * vz - vy * uz) / wide, (vy * ux - uy * vx) / wide];
  }
  return (x, z) => a[2] + (x - a[0]) * east + (z - a[1]) * south;
}

/** Whether a spot is within some meters of a pit. */
export function nearPit(pits: Pit[], room = 2) {
  // Plain numbers in one list, because every car asks this several times a picture.
  const spans = pits.flatMap((p) => { const [a, b, c, d] = spanOf(p.edge); return [a - room, b - room, c + room, d + room]; });
  return (x: number, z: number) => {
    for (let i = 0; i < spans.length; i += 4) if (x > spans[i] && z > spans[i + 1] && x < spans[i + 2] && z < spans[i + 3]) return true;
    return false;
  };
}

/** Whether a spot is in a pit. */
export function inPit(pits: Pit[]) {
  const all = pits.map(({ edge }) => ({ edge, near: nearPit([{ edge, floor: [] }], 0) }));
  return (x: number, z: number) => all.some((p) => p.near(x, z) && holds(p.edge, x, z));
}

/** The ground with the pits in it, so people walk on their floors and down their stairs. */
export function sunk(ground: Ground, pits: Pit[]): Ground {
  const all = pits.map((pit) => {
    const floor = pit.floor.map((ring) => ({ ring, level: levelOf(ring) })), squares = new Map<number, typeof floor>();
    // Each piece is listed in every square it touches, in its own order, so a floor of many pieces is as quick as a small one.
    for (const f of floor) {
      const [a, b, c, d] = spanOf(f.ring).map((v, i) => Math.floor((v + (i < 2 ? -0.01 : 0.01)) / SQUARE));
      for (let i = a; i <= c; i++) for (let j = b; j <= d; j++) { const key = i * 1e5 + j, own = squares.get(key); if (own) own.push(f); else squares.set(key, [f]); }
    }
    return { edge: pit.edge, near: nearPit([pit], 0), first: floor[0], at: (x: number, z: number) => squares.get(Math.floor(x / SQUARE) * 1e5 + Math.floor(z / SQUARE)) };
  });
  // Most of a city is far from every pit, so one look at the box around them all answers there.
  const [west, north, east, south] = spanOf(pits.flatMap((p) => p.edge));
  return (x, z) => {
    if (x < west || z < north || x > east || z > south) return ground(x, z);
    for (const p of all) if (p.near(x, z) && holds(p.edge, x, z)) return (p.at(x, z)?.find((f) => holds(f.ring, x, z)) ?? p.first).level(x, z);
    return ground(x, z);
  };
}

/** The floors of the pits, and a wall wherever the ground or the next piece of floor is higher. Corners are [x, up, z], three for each triangle. */
export function pitWalls(pits: Pit[], ground: Ground, triangulate: (ring: [number, number][]) => number[][]) {
  const position: number[] = [], normal: number[] = [], under = sunk(ground, pits);
  const tri = (n: number[], a: number[], b: number[], c: number[]) => {
    // Counterclockwise as seen from the open side, so it can be drawn from that side only, like the ground.
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]], faces = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] >= 0;
    for (const q of faces ? [a, b, c] : [a, c, b]) { position.push(...q); normal.push(...n); }
  };
  // Two pieces that share a side at the same heights need no wall between them. Looking there could find the street instead, where the side runs into a wall at a sharp angle.
  const key = (...ends: number[][]) => ends.map((c) => c.join()).sort().join(" "), sides = new Map<string, number>();
  for (const { floor } of pits) for (const ring of floor) ring.forEach((a, i) => { const k = key(a, ring[(i + 1) % ring.length]); sides.set(k, (sides.get(k) ?? 0) + 1); });
  for (const { floor } of pits) for (const ring of floor) {
    const level = levelOf(ring), up = [level(0, 0) - level(1, 0), 1, level(0, 0) - level(0, 1)], long = Math.hypot(...up);
    for (const t of triangulate(ring.map(([x, z]) => [x, z]))) { const [p, q, r] = t.map((i) => [ring[i][0], ring[i][2], ring[i][1]]); tri(up.map((v) => v / long), p, q, r); }
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], far = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (far < 0.01 || sides.get(key(a, b))! > 1) return;
      let out = [(b[1] - a[1]) / far, (a[0] - b[0]) / far];
      if (holds(ring, (a[0] + b[0]) / 2 + out[0] * 0.02, (a[1] + b[1]) / 2 + out[1] * 0.02)) out = out.map((v) => -v);
      // Short steps, because the ground above bends. Each looks just outside, a little in from its ends, so a corner never finds the wrong neighbor.
      const steps = Math.ceil(far / 4), at = (t: number, look: number) => {
        const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, s = a[0] + (b[0] - a[0]) * look, u = a[1] + (b[1] - a[1]) * look;
        return { x, z, low: a[2] + (b[2] - a[2]) * t, high: under(s + out[0] * 0.03, u + out[1] * 0.03) };
      };
      for (let k = 0; k < steps; k++) {
        const p = at(k / steps, (k + 0.02) / steps), q = at((k + 1) / steps, (k + 0.98) / steps);
        if (Math.max(p.high - p.low, q.high - q.low) < 0.01) continue;
        const face = [-out[0], 0, -out[1]];
        tri(face, [p.x, p.low, p.z], [q.x, q.low, q.z], [q.x, q.high, q.z]);
        tri(face, [p.x, p.low, p.z], [q.x, q.high, q.z], [p.x, p.high, p.z]);
      }
    });
  }
  return { position, normal };
}

/** Keeps a round body out of the walls of a pit, by the closest place where the ground is too high to step on. */
export function pushIn(ground: Ground, p: { x: number; y: number; z: number }, radius: number, step: number) {
  let touched = false;
  for (let round = 0; round < 3; round++) {
    let deep = 0.001, nx = 0, nz = 0;
    for (let i = 0; i < 16; i++) {
      const dx = Math.sin((i * Math.PI) / 8), dz = Math.cos((i * Math.PI) / 8), high = (r: number) => ground(p.x + dx * r, p.z + dz * r) > p.y + step;
      if (!high(radius)) continue;
      let free = 0, wall = radius;
      for (let k = 0; k < 6; k++) { const half = (free + wall) / 2; if (high(half)) wall = half; else free = half; }
      if (radius - free > deep) [deep, nx, nz] = [radius - free, dx, dz];
    }
    if (!nx && !nz) break;
    p.x -= nx * deep; p.z -= nz * deep;
    touched = true;
  }
  return touched;
}

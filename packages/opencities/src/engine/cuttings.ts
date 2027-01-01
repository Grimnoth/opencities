import * as THREE from "three";
import { OPENED } from "./paved.ts";
import { letGo } from "./corners.ts";
import type { Ground } from "./hills.ts";
import type { Footing } from "./footing.ts";
import type { Corners, Point } from "./rails.ts";

/** Tracks in a cutting: the opening in the ground, its walls, and the mouths of tunnels. */

/** The room beside a track, over its rails in a tunnel, and what a train needs at least. The thickness of a roof and of a wall, and how high a wall stands over the street. */
export const APART = 2.3;
/** Tracks in a cutting this near to each other have no walls or ground between them. */
export const BASIN = 12;
export const SLAB = 0.6;
/** How far a tunnel's wall goes on past its end, in meters, where the track beside it is drawn a little farther. */
const PAST = 8;
// The cover must clear the locomotive's 4.82 m bow and the 0.12 m lift over the rails.
const HEADROOM = 4.8, LEAST = 4.5, THICK = 0.3, PARAPET = 0.9, WALL = 18, EARTH = 19;
/** How far the light of day reaches into a tunnel, in meters. */
export const LIGHT = 32;
/** What a corner belongs to, and in its fraction how dark it is there, from 0 to 1. */
export const dim = (kind: number, dark: number) => kind + 0.45 * Math.max(0, Math.min(1, dark));
/** How far a track's bed lies below the highest ground across it, or 0. */
export const sunken = (ground: Ground, p: Point, [u, v]: number[]) => Math.max(0, Math.max(ground(p.x, p.z), ground(p.x + u * 1.9, p.z + v * 1.9), ground(p.x - u * 1.9, p.z - v * 1.9)) - p.y + 0.2);

/** How high the underside of a roof is over rails at `y`, with the ground at `land`. Under a street it is as low as it has to be. */
export const roofAt = (y: number, land: number) => Math.max(y + LEAST, Math.min(y + HEADROOM, land - SLAB - 0.1));

export type Edge = { wide: number; up: number; shared: boolean };
type Four = [number, number, number, number];
// Keep double precision at shared edges without retaining an object and two
// arrays per bed or a separate buffer per wall while the whole city is laid.
const BED = 18, WALL_SIZE = 20;
const ROOM = 16;
const cell = (x: number, z: number) => Math.floor(x / ROOM) * 1e5 + Math.floor(z / ROOM);
/** Ground this narrow between two tracks in a cutting goes, in meters. */
const SLIVER = 6.5;
type Piece = { line: Point[]; edges: [Edge, Edge][]; sides: number[][]; mouths?: [boolean, boolean]; dark: number[]; gravel: number; floor?: number[] };

/** How dark it is along a track under a roof, which is open at its `mouths`. */
export function darkness(line: Point[], mouths: [boolean, boolean]) {
  const at = [0]; for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z));
  return at.map((d) => Math.min(1, Math.min(mouths[0] ? d : Infinity, mouths[1] ? at[at.length - 1] - d : Infinity) / LIGHT));
}

export function cuttings(ground: Ground, solid: (p: Point) => Corners, flat = false) {
  /** The spots where the ground is open, as triangles just over it that face up. From below nothing of the ground is drawn, so there is no need to open it. */
  let lids = new Float32Array(0), used = 0, track = 0;
  const vertex = (p: Point) => {
    if (used === lids.length) {
      const more = new Float32Array(used ? used * 2 : 768);
      more.set(lids);
      lids = more;
    }
    lids[used++] = p.x; lids[used++] = ground(p.x, p.z) + 0.18; lids[used++] = p.z;
  };
  const beds = new Map<number, number[]>();
  let floors = new Float64Array(0), walls = new Float64Array(0), floorEnd = 0, wallEnd = 0;
  /** The highest bed of another track over a spot, or -Infinity where the ground is. */
  const bedAt = (x: number, z: number, own?: number) => {
    let top = -Infinity;
    for (const i of beds.get(cell(x, z)) ?? []) {
      const y = floors[i + 1];
      if (y <= top || x < floors[i + 2] || x > floors[i + 3] || z < floors[i + 4] || z > floors[i + 5] || floors[i] === own) continue;
      let left = false, right = false; for (let k = i + 6; k < i + BED; k += 3) { const side = floors[k] * x + floors[k + 1] * z + floors[k + 2]; if (side > 0) left = true; else if (side < 0) right = true; }
      if (!(left && right)) top = y;
    }
    return top;
  };
  /** Opens the ground over four corners. */
  const open4 = (four: Point[]) => { const [a, b, c] = four, up = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z) > 0; for (const k of up ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) vertex(four[k]); };
  // A platform can run through a tunnel mouth or under a short street between two open ends.
  const platform = (a: Point, b: Point, c: Point, covered: (x: number, y: number, z: number) => boolean,
    roofs = [a, b, c].map((p) => covered(p.x, p.y, p.z))) => {
    const edges = [[a, b, c], [b, c, a], [c, a, b]];
    const length = ([p, q]: Point[]) => Math.hypot(p.x - q.x, p.z - q.z);
    const longest = edges.reduce((p, q) => length(p) > length(q) ? p : q);
    const roof = roofs[0];
    const crossesRoof = (edge: Point[]) => {
      const [p, q] = edge, steps = Math.ceil(length(edge) / 2);
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        if (covered(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, p.z + (q.z - p.z) * t) !== roof) return true;
      }
      return false;
    };
    const mixed = roofs.some((v) => v !== roof) ||
      covered((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3) !== roof || edges.some(crossesRoof);
    // At the boundary leave the last sliver closed rather than cut into the street.
    if (mixed ? length(longest) <= 0.3 : roof) return;
    if (mixed || length(longest) > 2 && edges.some(([p, q]) => ground((p.x + q.x) / 2, (p.z + q.z) / 2) > (ground(p.x, p.z) + ground(q.x, q.z)) / 2 + 0.12)) {
      const [p, q, r] = longest, mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, z: (p.z + q.z) / 2 };
      const i = edges.indexOf(longest), middle = covered(mid.x, mid.y, mid.z), opposite = roofs[(i + 2) % 3];
      platform(p, mid, r, covered, [roofs[i], middle, opposite]);
      platform(mid, q, r, covered, [middle, roofs[(i + 1) % 3], opposite]);
      return;
    }
    if ([a, b, c].every((p) => p.y >= ground(p.x, p.z))) return;
    for (const p of (b.z - a.z) * (c.x - a.x) > (b.x - a.x) * (c.z - a.z) ? [a, b, c] : [a, c, b]) vertex(p);
  };
  function drawWall(wall: Float64Array, platformAt?: Ground) {
    const [own, gravel, start, length, ax, az, ay, aw, au, av, ae, ah, bx, bz, by, bw, bu, bv, be, bh] = wall;
    const c = solid({ x: ax, y: ay + 0.2, z: az }), bed4 = [ay, by], low = [ay - 0.1, by - 0.1], edge = [ae, be], high = [ah, bh];
    const out: [number, number, number] = [au, 0, av], back: [number, number, number] = [-au, 0, -av], none: Four = [0, 0, 0, 0];
    const STEP = 1, parts = Math.max(1, Math.round(length / STEP)), mix = (v: number[], t: number) => v[0] + (v[1] - v[0]) * t;
    const spot = (t: number, more: number, y: number): Point => {
      const x = ax + au * (aw + more), z = az + av * (aw + more);
      return { x: x + (bx + bu * (bw + more) - x) * t, y, z: z + (bz + bv * (bw + more) - z) * t };
    };
    /** What lies beyond the wall at a part of it: the height of another bed, or how far away the next bed is if only a sliver of ground stands between the two. */
    const look = (k: number) => { const t = (k + 0.5) / parts, near = spot(t, 0.6, 0), top = bedAt(near.x, near.z, own); if (top > -Infinity) return { top, gap: 0, far: 0 }; for (let gap = 1.5; gap <= SLIVER; gap++) { const p = spot(t, gap, 0), far = bedAt(p.x, p.z, own); if (far > -Infinity) return Math.abs(far - mix(bed4, t)) < 1 ? { top, gap, far } : { top, gap: 0, far: 0 }; } return { top, gap: 0, far: 0 }; };
    const seen = Array.from({ length: parts + 2 }, (_, k) => look(k - 1));
    if (platformAt) for (let k = 0; k < parts; k++) {
      const t = (k + 0.5) / parts, p = spot(t, 0, 0), y = platformAt(p.x, p.z);
      if (Math.abs(y - mix(bed4, t)) < 2) seen[k + 1] = { top: y - 0.15, gap: 0, far: 0 };
    }
    for (let from = 0; from < parts; ) {
      const { top, gap, far } = seen[from + 1], open = top > -Infinity; let to = from + 1;
      while (!gap && to < parts && !seen[to + 1].gap && (seen[to + 1].top === top || Math.abs(seen[to + 1].top - top) < 0.3)) to++;
      const first = from, [s, e] = [from / parts, to / parts], y = [s, e].map((t) => mix(low, t)), up = [s, e].map((t) => (open ? top + 0.15 : mix(high, t))), ground = [s, e].map((t) => mix(edge, t) - 0.4); from = to;
      if (gap) {
        // A sliver of ground between two tracks goes, and the gravel goes on to the next bed. Where the sliver gets wider, a wall closes it.
        const past = gap + 0.5, floor = [s, e].map((t) => mix(bed4, t)), l = 0.15 / (length || 1), four = [spot(s - l, -0.15, floor[0] - 0.03), spot(e + l, -0.15, floor[1] - 0.03), spot(e + l, past, far - 0.03), spot(s - l, past, far - 0.03)], u: Four = [1.6, 1.6, 1.6, 1.6];
        c.quad(four[0], four[1], four[2], four[3], [0, 1, 0], u, [start, start + STEP, start + STEP, start], gravel); open4([spot(s, 0, 0), spot(e, 0, 0), spot(e, past - 0.2, 0), spot(s, past - 0.2, 0)]);
        for (const [k, t] of [[first - 1, s], [first + 1, e]]) if (!seen[k + 1].gap && seen[k + 1].top === -Infinity) { const h = mix(high, t); c.quad(spot(t, 0, mix(low, t)), spot(t, past, mix(low, t)), spot(t, past, h), spot(t, 0, h), [(bx - ax) / (length || 1) * (t === s ? 1 : -1), 0, (bz - az) / (length || 1) * (t === s ? 1 : -1)], none, none, WALL); }
        continue;
      }
      if (open && top - Math.min(...y) < 0.7) continue;
      const quad = (a: number, b: number, l: number[], h: number[], normal: [number, number, number]) => c.quad(spot(s, a, l[0]), spot(e, a, l[1]), spot(e, b, h[1]), spot(s, b, h[0]), normal, none, l === h ? none : [l[0], l[1], h[1], h[0]], WALL);
      quad(0, 0, y, up, back); quad(0, THICK, up, up, [0, 1, 0]);
      if (!open) quad(THICK, THICK, ground, up, out);
    }
  }
  return {
    get lids() { return lids.subarray(0, used); },
    platform,
    /** Close the exposed earth behind a lowered platform, never its boarding edge. */
    platformWall(a: Point, b: Point, out: [number, number, number], footing: Footing) {
      const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2);
      const point = (t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
      let p = a, start = ground(a.x, a.z);
      for (let i = 1; i <= steps; i++) {
        const q = point(i / steps), end = ground(q.x, q.z), mid = point((i - 0.5) / steps);
        if ((start > p.y || end > q.y) && !footing.covered(mid.x, mid.y, mid.z) && !footing.boardingEdge(mid, out) &&
          bedAt(mid.x, mid.z) === -Infinity && bedAt(mid.x + out[0] * THICK, mid.z + out[2] * THICK) === -Infinity) {
          const top = [Math.max(p.y, start), Math.max(q.y, end)];
          solid(p).quad(p, q, { ...q, y: top[1] }, { ...p, y: top[0] }, [-out[0], 0, -out[2]], [0, 0, 0, 0], [p.y, q.y, top[1], top[0]], WALL);
        }
        p = q; start = end;
      }
    },
    /** Builds the walls beside open tracks. It comes last, when the beds of all tracks are known, because no wall stands where another track lies. */
    async finish(rest: () => Promise<void>, stands?: Ground) {
      for (let i = 0; i < wallEnd; i += WALL_SIZE) {
        if (i / WALL_SIZE % 400 === 399) await rest();
        drawWall(walls.subarray(i, i + WALL_SIZE), stands);
      }
      floors = walls = new Float64Array(0);
      floorEnd = wallEnd = 0;
      beds.clear();
      if (used !== lids.length) lids = lids.slice(0, used);
    },
    add({ line, edges, sides, mouths, dark, gravel, floor }: Piece) {
      track++;
      const roofed = Boolean(mouths), n = line.length, at = [0]; for (let i = 1; i < n; i++) at.push(at[i - 1] + Math.hypot(line[i].x - line[i - 1].x, line[i].z - line[i - 1].z));
      const beside = (i: number, off: number, y: number): Point => ({ x: line[i].x + sides[i][0] * off, y, z: line[i].z + sides[i][1] * off });
      const land = (i: number, off: number) => ground(line[i].x + sides[i][0] * off, line[i].z + sides[i][1] * off);
      const wide = (i: number, way: number) => edges[i][way < 0 ? 0 : 1].wide, shared = (i: number, way: number) => edges[i][way < 0 ? 0 : 1].shared;
      const bed = floor ?? line.map((p) => p.y - 0.2), under = line.map((p, i) => sunken(ground, p, sides[i]));
      /** The lowest ground over a point and halfway to the next ones, so a roof between two points stays under it as well. */
      const lowest = (i: number) => { let low = Infinity; for (const j of [i - 1, i + 1]) if (line[j]) for (const t of [0, 0.25, 0.5, 0.75]) for (const way of [-1, 0, 1]) { const [p, q] = [i, j].map((k) => beside(k, way && way * wide(k, way), 0)); low = Math.min(low, ground(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t)); } return low; };
      const roof = line.map((p, i) => roofAt(p.y, roofed ? lowest(i) : land(i, 0)));
      // A covered track at street level is a building, not a buried tunnel.
      const earth = roofed && line.every((p, i) => p.y < land(i, 0) - 0.3);
      // Flat maps project shadows onto zero but write depth at -0.05. A bank
      // in between gets shaded twice, especially where its top levels out.
      const toeHeight = (y: number) => flat ? 0.01 : y - 0.1;
      const shoulder = (i: number, way: number) => {
        const edge = way * (wide(i, way) + THICK), top = roof[i] + SLAB;
        const off = edge + way * (Math.max(0, top - land(i, edge)) * 1.8 + 0.3);
        return beside(i, off, toeHeight(Math.min(top, land(i, off))));
      };
      /** A lid over half the bed from one point to the next, in as many pieces as the ground needs. */
      const lid = (i: number, way: number, from = 0, to = 1) => {
        // Over a tunnel only as far as its roof stands out of the ground, or someone could look past the end of the roof.
        if (roofed && to - from > 0.1) { const half = (from + to) / 2; lid(i, way, from, half); lid(i, way, half, to); return; }
        const spot = (t: number, k: number): Point => { const p = beside(i, way * wide(i, way) * k, 0), q = beside(i + 1, way * wide(i + 1, way) * k, 0), x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t; return { x, y: ground(x, z) + 0.18, z }; };
        const mid = (from + to) / 2;
        if (to - from > 0.1 && [0, 0.5, 1].some((k) => [0.25, 0.5, 0.75].some((t) => { const a = spot(from, k).y, b = spot(to, k).y; return spot(from + (to - from) * t, k).y - a - (b - a) * t > 0.12; }))) { lid(i, way, from, mid); lid(i, way, mid, to); return; }
        if (roofed && spot(mid, 0.5).y + 0.17 > roof[i] + (roof[i + 1] - roof[i]) * mid + SLAB) return;
        open4([spot(from, 0), spot(from, 1), spot(to, 1), spot(to, 0)]);
      };
      for (let i = 0; i + 1 < n; i++) {
        const j = i + 1, v: Four = [at[i], at[j], at[j], at[i]], c = solid(line[i]), kinds = [i, j, j, i].map((k) => dim(WALL, dark[k] ?? 0)) as [number, number, number, number], none: [number, number, number, number] = [0, 0, 0, 0];
        const open = roofed ? [i, j].some((k) => land(k, 0) > bed[k] && land(k, 0) < roof[k] + 0.1) : under[i] > 0 || under[j] > 0;
        // Between its points the ground can rise over the bed a little before the cutting begins.
        if (open || (!roofed && ((under[i - 1] ?? 0) > 0 || (under[j + 1] ?? 0) > 0))) { lid(i, -1); lid(i, 1); }
        if (!roofed && !open) continue;
        // A shared bore spans the gaps between the individual track beds.
        if (floor) {
          const a = dim(gravel, dark[i]), b = dim(gravel, dark[j]);
          c.quad(beside(i, -wide(i, -1), bed[i]), beside(j, -wide(j, -1), bed[j]), beside(j, wide(j, 1), bed[j]), beside(i, wide(i, 1), bed[i]), [0, 1, 0], none, v, [a, b, b, a]);
        }
        if (!roofed) {
          const ring = [beside(i, -wide(i, -1), 0), beside(j, -wide(j, -1), 0), beside(j, wide(j, 1), 0), beside(i, wide(i, 1), 0)], xs = ring.map((p) => p.x), zs = ring.map((p) => p.z), box = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
          if (floorEnd === floors.length) {
            const more = new Float64Array(floorEnd ? floorEnd * 2 : BED * 64);
            more.set(floors);
            floors = more;
          }
          const floor = floorEnd;
          floors.set([track, (bed[i] + bed[j]) / 2, ...box], floor);
          floorEnd += 6;
          for (let k = 0; k < 4; k++) {
            const a = ring[k], b = ring[(k + 1) % 4], u = b.x - a.x, w = b.z - a.z;
            floors[floorEnd++] = -w;
            floors[floorEnd++] = u;
            floors[floorEnd++] = w * a.x - u * a.z;
          }
          for (let x = Math.floor(box[0] / ROOM); x <= Math.floor(box[1] / ROOM); x++) for (let z = Math.floor(box[2] / ROOM); z <= Math.floor(box[3] / ROOM); z++) { const key = x * 1e5 + z, list = beds.get(key); if (list) list.push(floor); else beds.set(key, [floor]); }
        }
        for (const way of [-1, 1]) {
          const lone = !(shared(i, way) && shared(j, way)), out: [number, number, number] = [sides[i][0] * way, 0, sides[i][1] * way], back = out.map((v) => -v) as [number, number, number];
          /** An upright face along the track, `more` meters behind the edge of its bed. */
          const face = (more: number, low: number[], high: number[], normal: [number, number, number], kind: typeof kinds | number) => c.quad(beside(i, way * (wide(i, way) + more), low[0]), beside(j, way * (wide(j, way) + more), low[1]), beside(j, way * (wide(j, way) + more), high[1]), beside(i, way * (wide(i, way) + more), high[0]), normal, none, [low[0], low[1], high[1], high[0]], kind);
          const cap = (high: number[]) => c.quad(beside(i, way * wide(i, way), high[0]), beside(j, way * wide(j, way), high[1]), beside(j, way * (wide(j, way) + THICK), high[1]), beside(i, way * (wide(i, way) + THICK), high[0]), [0, 1, 0], none, none, WALL);
          const low = [bed[i] - 0.1, bed[j] - 0.1], edge = [i, j].map((k) => land(k, way * (wide(k, way) + THICK)));
          if (roofed) {
            const wide4 = [i, j, j, i].map((k) => way * wide(k, way)) as Four, over4 = [line[i].y, line[j].y, line[j].y, line[i].y];
            if (lone) c.quad(beside(i, wide4[0], low[0]), beside(j, wide4[1], low[1]), beside(j, wide4[1], roof[j]), beside(i, wide4[0], roof[i]), back, wide4, v, kinds, [low[0], low[1], roof[j], roof[i]].map((y, k) => y - over4[k]));
            c.quad(beside(i, 0, roof[i]), beside(j, 0, roof[j]), beside(j, way * wide(j, way), roof[j]), beside(i, way * wide(i, way), roof[i]), [0, -1, 0], [0, 0, wide4[1], wide4[0]], v, kinds, [roof[i], roof[j], roof[j], roof[i]].map((y, k) => y - over4[k]));
            const top = [roof[i] + SLAB, roof[j] + SLAB];
            if (flat && earth) {
              if (Math.max(...top) <= 0.01) continue;
              for (const m of [0, 1]) top[m] = Math.max(0.01, top[m]);
            } else if ([i, j].every((k, m) => top[m] < Math.min(edge[m], land(k, 0)))) continue;
            const kind = earth ? EARTH : WALL, over = lone || earth ? THICK : 0;
            c.quad(beside(i, 0, top[0]), beside(j, 0, top[1]), beside(j, way * (wide(j, way) + over), top[1]), beside(i, way * (wide(i, way) + over), top[0]), [0, 1, 0], none, none, kind);
            if (!earth) {
              if (lone) face(THICK, [edge[0] - 0.4, edge[1] - 0.4], top, out, WALL);
              continue;
            }
            // Shared beds need no inner wall, but adjacent roofs can differ in
            // height or end at different places. Let their earth banks overlap.
            const feet = [shoulder(i, way), shoulder(j, way)];
            const crest = [i, j].map((k, m) => beside(k, way * (wide(k, way) + THICK), top[m]));
            if (flat && floor) {
              // Ease the shared bank into the plain rather than meeting it
              // at the full slope. Keep the ends flush with the front wall.
              const toes = feet.map((p, m) => {
                if (m + i === 0 || m + i === n - 1) return p;
                const q = crest[m], toe = { x: p.x + (p.x - q.x) * 0.45, y: p.y, z: p.z + (p.z - q.z) * 0.45 };
                p.y += (q.y - p.y) * 0.08;
                return toe;
              });
              c.quad(toes[0], toes[1], feet[1], feet[0], [0, 1, 0], none, none, EARTH);
            }
            c.quad(feet[0], feet[1], crest[1], crest[0], [0, 1, 0], none, none, EARTH);
          } else if (lone) {
            // The wall stands a little over the street, and is lower where the cutting begins. Beside a higher track it only reaches up to that one, and beside one as low as this there is none.
            const high = [i, j].map((k, m) => Math.max(bed[k], edge[m] + PARAPET * Math.min(1, under[k] / 1.2)));
            // A closure here would keep the full track and both edges for just one wall.
            if (wallEnd === walls.length) {
              const more = new Float64Array(wallEnd ? wallEnd * 2 : WALL_SIZE * 64);
              more.set(walls);
              walls = more;
            }
            walls.set([track, gravel, at[i], at[j] - at[i],
              line[i].x, line[i].z, bed[i], wide(i, way), sides[i][0] * way, sides[i][1] * way, edge[0], high[0],
              line[j].x, line[j].z, bed[j], wide(j, way), sides[j][0] * way, sides[j][1] * way, edge[1], high[1]], wallEnd);
            wallEnd += WALL_SIZE;
          }
        }
      }
      if (!mouths) return;
      for (const [k, last] of [[0, false], [n - 1, true]] as const) {
        const c = solid(line[k]), a = last ? 1 : -1, out: [number, number, number] = [sides[k][1] * a, 0, -sides[k][0] * a], across = (y: number, way: number, more: number, off = 0): Point => { const p = beside(k, way * (wide(k, way) + more), y); return { x: p.x - out[0] * off, y, z: p.z - out[2] * off }; };
        const four: [number, number, number, number] = [0, 0, 0, 0];
        if (!mouths[last ? 1 : 0]) {
          const top = roof[k] + SLAB;
          if (earth && top > (flat ? 0.01 : land(k, 0))) {
            // Run the bank down past the end of a short modeled lead.
            const reach = (top - land(k, 0)) * 1.8 + 0.3;
            const crest = across(top, 0, 0), toe = across(0, 0, 0, -reach);
            toe.y = toeHeight(ground(toe.x, toe.z));
            for (const way of [-1, 1]) {
              const side = across(top, way, THICK), foot = shoulder(k, way);
              c.quad(side, foot, toe, crest, [0, 1, 0], four, four, EARTH);
            }
          }
          if (dark[k] < 1) continue;
          c.quad(across(bed[k] - 0.1, -1, 0), across(bed[k] - 0.1, 1, 0), across(roof[k], 1, 0), across(roof[k], -1, 0), out.map((v) => -v) as [number, number, number], four, four, dim(WALL, 1));
          // The track beside it may go on for a few meters more. Its tunnel has a wall there too, so nobody looks out between the two ends.
          for (const way of [-1, 1]) if (shared(k, way)) c.quad(across(bed[k] - 0.3, way, 0), across(bed[k] - 0.3, way, 0, -PAST), across(roof[k], way, 0, -PAST), across(roof[k], way, 0), [sides[k][0] * way, 0, sides[k][1] * way], four, four, dim(WALL, 1));
          continue;
        }
        const more = [-1, 1].map((way) => (shared(k, way) ? 0 : THICK)), top = Math.max(roof[k] + SLAB, land(k, 0), land(k, -wide(k, -1)), land(k, wide(k, 1))) + PARAPET;
        const [l, r] = more; c.quad(across(roof[k], -1, l), across(roof[k], 1, r), across(top, 1, r), across(top, -1, l), out, four, [roof[k], roof[k], top, top], WALL);
        c.quad(across(roof[k], -1, l, 0.5), across(roof[k], 1, r, 0.5), across(top, 1, r, 0.5), across(top, -1, l, 0.5), out.map((v) => -v) as [number, number, number], four, [roof[k], roof[k], top, top], WALL);
        c.quad(across(top, -1, l), across(top, 1, r), across(top, 1, r, 0.5), across(top, -1, l, 0.5), [0, 1, 0], four, four, WALL);
        // The ends of the tunnel's own walls, so no gap shows where they meet those of the cutting.
        if (earth && roof[k] + SLAB > land(k, 0)) for (const way of [-1, 1]) {
          if (shared(k, way)) continue;
          const crest = across(roof[k] + SLAB, way, THICK), foot = shoulder(k, way);
          for (const p of [crest, foot, { ...crest, y: foot.y }]) c.add(p, out, 0, 0, EARTH);
        }
        for (const [way, m] of [[-1, l], [1, r]] as const) if (m) c.quad(across(bed[k] - 0.1, way, 0), across(bed[k] - 0.1, way, m), across(roof[k], way, m), across(roof[k], way, 0), out, four, [bed[k], bed[k], roof[k], roof[k]], WALL);
        for (const [way, m] of [[-1, l], [1, r]] as const) if (m) c.quad(across(roof[k] - 0.5, way, m), across(roof[k] - 0.5, way, m, 0.5), across(top, way, m, 0.5), across(top, way, m), [sides[k][0] * way, 0, sides[k][1] * way], four, [roof[k], roof[k], top, top], WALL);
      }
    },
  };
}

/** Opens the ground under the lids: where one can be seen, whatever was drawn there counts as far away, so what lies below shows. Those pixels keep the number `OPENED` in the stencil, so neither a shadow nor the paving of a street covers them. */
export function openGround(lids: Float32Array, flat: boolean) {
  const shape = letGo(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(lids, 3)));
  const ink = (code: string, more: THREE.ShaderMaterialParameters) => new THREE.ShaderMaterial({ vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: `void main() { ${code} }`, stencilWrite: true, ...more });
  // The first pass finds where a lid can be seen. On a map without hills nothing hides one yet when it is drawn. The second one takes away what was drawn there, and turns the number in the stencil around, into `OPENED`.
  const found = ink("gl_FragColor = vec4(1.0);", { colorWrite: false, depthWrite: false, depthTest: !flat, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, stencilRef: 255 - OPENED, stencilZPass: THREE.ReplaceStencilOp });
  const gone = ink("gl_FragColor = vec4(0.16, 0.155, 0.15, 1.0); gl_FragDepth = 1.0;", { depthFunc: THREE.AlwaysDepth, stencilFunc: THREE.EqualStencilFunc, stencilRef: 255 - OPENED, stencilZPass: THREE.InvertStencilOp });
  const made = [found, gone].map((paint, i) => { const m = new THREE.Mesh(shape, paint); m.renderOrder = 6.9 + i * 0.02; m.frustumCulled = false; return m; });
  // A map without hills paints its ground without depth, so what lies below it would show everywhere.
  if (flat) {
    // Rings around the viewer, wider the farther they are. One plane that large has a depth that is off by meters close by, and hides walls and openings there.
    const rings = new THREE.BufferGeometry(), at: number[] = [0, 0, 0], index: number[] = [], AROUND = 12, wide = [2, 8, 30, 120, 500, 2_000, 8_000, 40_000];
    wide.forEach((r, k) => { for (let i = 0; i < AROUND; i++) { const turn = (i / AROUND) * Math.PI * 2, a = 1 + k * AROUND + i, b = 1 + k * AROUND + (i + 1) % AROUND; at.push(Math.cos(turn) * r, 0, -Math.sin(turn) * r); if (k) index.push(a - AROUND, a, b, a - AROUND, b, b - AROUND); else index.push(0, a, b); } });
    rings.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setIndex(index);
    const floor = new THREE.Mesh(rings, new THREE.ShaderMaterial({ vertexShader: "void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position.x + cameraPosition.x, -0.05, position.z + cameraPosition.z, 1.0); }", fragmentShader: "void main() { gl_FragColor = vec4(0.0); }", colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 }));
    floor.renderOrder = 6.8; floor.frustumCulled = false; made.push(floor);
  }
  return made;
}

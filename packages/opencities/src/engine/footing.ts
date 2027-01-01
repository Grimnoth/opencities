import { ShapeUtils, Vector2 } from "three";
import { HALF, lineOf, onGround, ROOFED, type Point, type Rails } from "./rails.ts";
import { APART, BASIN, roofAt, SLAB } from "./cuttings.ts";
import type { Ground } from "./hills.ts";
import { platformsOn } from "./viaducts.ts";

const CELL = 48;
/** How far beside a track its bank can reach, in meters, and how much of a meter it falls for each meter. */
const REACH = 23, FALL = 0.64;
/** How far to look for an open line before extending a distant tunnel roof. */
const OPEN_REACH = 48, ROOF_REACH = 32;
/** From the ground onto a platform. That is more than a step, but stairs and slopes are too small to be on the map. */
const UP = 1.5;
/** Onto the end of a bank, which is a step for someone who runs up beside it. */
const CURB = 0.8;
/** How far a bank goes on past the end of its line, so two that meet leave no gap. */
const ON = 0.5;
type Platform = { ring: Point[]; faces: number[][]; box: [x0: number, z0: number, x1: number, z1: number] };
export type Footing = ReturnType<typeof footingOf>;

/** The top of a platform, as triangles between its corners. */
export const platformOf = (flat: number[]) => topped(lineOf(flat));
function topped(ring: Point[]): Platform {
  const xs = ring.map((p) => p.x), zs = ring.map((p) => p.z);
  return { ring, faces: ShapeUtils.triangulateShape(ring.map((p) => new Vector2(p.x, p.z)), []), box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
}
/** How high a platform is at a spot, or null beside it. */
function topOf({ ring, faces, box }: Platform, x: number, z: number) {
  if (x < box[0] || z < box[1] || x > box[2] || z > box[3]) return null;
  for (const [i, j, k] of faces) {
    const a = ring[i], b = ring[j], c = ring[k], all = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    if (!all) continue;
    const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / all, v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / all;
    if (u >= -1e-8 && v >= -1e-8 && u + v <= 1 + 1e-8) return a.y * u + b.y * v + c.y * (1 - u - v);
  }
  return null;
}

/** What the railways of a place put under someone's feet: banks, bridges and platforms, just as they are drawn. A square of the map is sorted when someone first comes near it, so a big city costs nothing until then. */
export function footingOf({ tracks, platforms, viaducts = [] }: Pick<Rails, "tracks" | "platforms" | "viaducts">, land?: Ground) {
  // Each piece of track is eight numbers: both ends, what kind it is, and whether its line begins (1) or ends (2) here.
  const pieces: number[] = [], stands = [...platforms.map(platformOf), ...viaducts.flatMap((v) => platformsOn(v, lineOf(v.line))).map(topped)], squares = new Map<number, { rails: number[]; roofs: number[]; open: number[]; stands: Platform[] }>();
  // Rails in a street are part of the street.
  for (const t of tracks) { if (t[0] === 7) continue; const line = lineOf(t, 1); for (let i = 0; i + 1 < line.length; i++) pieces.push(line[i].x, line[i].y, line[i].z, line[i + 1].x, line[i + 1].y, line[i + 1].z, t[0], (i ? 0 : 1) + (i + 2 < line.length ? 0 : 2)); }
  /** Whether any track of this place lies below its ground, so that the others needn't look. */
  const cuts = Boolean(land) && tracks.some((t) => t[0] >= ROOFED);
  const all = new Float32Array(pieces), found = { far: 0, y: 0, past: false, dx: 0, dz: 0 };
  /** How far a spot is from a piece of track, how high the rails are there, and whether it lies past the end of the line. */
  const from = (i: number, x: number, z: number) => {
    const ax = all[i], az = all[i + 2], dx = all[i + 3] - ax, dz = all[i + 5] - az, along = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), t = Math.max(0, Math.min(1, along));
    found.dx = dx * t - (x - ax); found.dz = dz * t - (z - az);
    found.far = Math.hypot(found.dx, found.dz); found.y = all[i + 1] + (all[i + 4] - all[i + 1]) * t;
    const over = (Math.abs(along - 0.5) - 0.5) * Math.hypot(dx, dz);
    found.past = over > ON && (along < 0 ? (all[i + 7] & 1) > 0 : all[i + 7] > 1);
    return found;
  };
  /** The pieces of track by wide squares, so a small one doesn't have to go through those of the whole city. */
  const WIDE = 256, wide = new Map<number, number[]>(), wideAt = (i: number, j: number) => (i + 32768) * 65536 + j + 32768;
  for (let k = 0, off = CELL / 2 + OPEN_REACH; k < all.length; k += 8) {
    const [x, z] = [k, k + 2].map((q) => [Math.floor((Math.min(all[q], all[q + 3]) - off) / WIDE), Math.floor((Math.max(all[q], all[q + 3]) + off) / WIDE)]);
    for (let i = x[0]; i <= x[1]; i++) for (let j = z[0]; j <= z[1]; j++) { const key = wideAt(i, j), list = wide.get(key); if (list) list.push(k); else wide.set(key, [k]); }
  }
  const near = (x: number, z: number) => {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL), key = wideAt(i, j), known = squares.get(key);
    if (known) return known;
    const mx = (i + 0.5) * CELL, mz = (j + 0.5) * CELL, off = CELL / 2 + OPEN_REACH, made = { rails: [] as number[], roofs: [] as number[], open: [] as number[], stands: stands.filter(({ box }) => box[0] <= mx + CELL / 2 && box[2] >= mx - CELL / 2 && box[1] <= mz + CELL / 2 && box[3] >= mz - CELL / 2) };
    for (const k of wide.get(wideAt(Math.floor(mx / WIDE), Math.floor(mz / WIDE))) ?? []) {
      if (Math.min(all[k], all[k + 3]) > mx + off || Math.max(all[k], all[k + 3]) < mx - off || Math.min(all[k + 2], all[k + 5]) > mz + off || Math.max(all[k + 2], all[k + 5]) < mz - off) continue;
      const far = from(k, mx, mz).far;
      if (far < CELL * 0.71 + REACH) made.rails.push(k);
      if (all[k + 6] < 2 && far < CELL * 0.71 + OPEN_REACH) made.open.push(k);
      if (all[k + 6] >= ROOFED && far < CELL * 0.71 + BASIN) made.roofs.push(k);
    }
    squares.set(key, made);
    return made;
  };
  const outside = (k: number, x: number, z: number, far: number) =>
    Math.min(all[k], all[k + 3]) > x + far || Math.max(all[k], all[k + 3]) < x - far ||
    Math.min(all[k + 2], all[k + 5]) > z + far || Math.max(all[k + 2], all[k + 5]) < z - far;
  /** What kind of track is nearest to a spot at about this height, or null without one within 12 m. */
  const beside = (x: number, y: number, z: number, candidates = near(x, z).rails, far = 12) => {
    let kind: number | null = null;
    for (const k of candidates) {
      if (outside(k, x, z, far)) continue;
      const at = from(k, x, z);
      if (at.far < far && Math.abs(at.y - y) < 4) { far = at.far; kind = all[k + 6]; }
    }
    return kind;
  };
  /** How high the bank of a track is. It ends where its line does, so none reaches out under a bridge. */
  const bank = (x: number, z: number) => {
    let up = -Infinity;
    for (const k of near(x, z).rails) if (onGround(all[k + 6])) { const { far, y, past } = from(k, x, z); if (far < REACH && !past) up = Math.max(up, y - 0.2 - Math.max(0, far - HALF) * FALL); }
    return up;
  };
  /** A platform stands on the ground, unless the track beside it is on a bridge. */
  const solid = (x: number, y: number, z: number) => onGround(beside(x, y, z) ?? 0);

  /** Where a cutting or a tunnel is at a spot: the height of its floor, how far below the ground that lies, and whether a street or a hill is over it, with the top of its roof. Two tracks beside each other share the room between them. */
  const trackCut = (x: number, z: number) => {
    if (!land || !cuts) return null;
    let far = Infinity, y = 0, k = -1, one = false, other = false;
    for (const i of near(x, z).rails) {
      if (!onGround(all[i + 6])) continue;
      const at = from(i, x, z); if (at.past || at.far > BASIN / 2 + 0.3) continue;
      // Which side of the track this is, whichever way its line runs.
      const dx = all[i + 3] - all[i], dz = all[i + 5] - all[i + 2], side = ((x - all[i]) * dz - (z - all[i + 2]) * dx) * (dx + dz * 1e-3);
      if (side < 0) one = true; else other = true;
      if (at.far < far) { far = at.far; y = at.y; k = i; }
    }
    if (k < 0 || (far > APART && !(one && other))) return null;
    const up = land(x, z), deep = up - y + 0.2;
    return deep > 0.3 ? { y: y - 0.2, deep, roofed: all[k + 6] >= ROOFED, roof: roofAt(y, up) + SLAB } : null;
  };
  // A wide platform can reach well beyond the bed. Use its actual triangles, not a wider search around every track.
  const platformsBelow = new Set(land && cuts ? stands.slice(0, platforms.length).filter((s) => s.ring.some((p) => p.y < land(p.x, p.z) && solid(p.x, p.y, p.z))) : []);
  const platformAt = (x: number, z: number) => {
    let low = Infinity;
    if (platformsBelow.size) for (const s of near(x, z).stands) {
      if (platformsBelow.has(s)) low = Math.min(low, topOf(s, x, z) ?? Infinity);
    }
    return low === Infinity ? -Infinity : low;
  };
  // Beyond the bed, carry the roof of the nearest track at platform height out to the platform edge.
  const boarding = new Map<Platform, number[]>();
  const boardingAt = (s: Platform) => {
    const known = boarding.get(s);
    if (known) return known;
    const pieces = new Set<number>();
    s.ring.forEach((a, i) => {
      const b = s.ring[(i + 1) % s.ring.length], steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 12);
      for (let j = 0; j < steps; j++) {
        const t = j / steps, px = a.x + t * (b.x - a.x), pz = a.z + t * (b.z - a.z);
        for (const k of near(px, pz).rails) if (!outside(k, px, pz, 12) && from(k, px, pz).far < 12) pieces.add(k);
      }
    });
    const rails = [...pieces];
    if (!rails.some((k) => all[k + 6] >= ROOFED)) rails.length = 0;
    boarding.set(s, rails);
    return rails;
  };
  const underRoof = (x: number, y: number, z: number) => {
    const square = near(x, z);
    const kind = beside(x, y, z, square.rails);
    if (kind !== null) return kind >= ROOFED;
    // At the back of an unusually wide platform, look along its boarding edges instead.
    for (const s of square.stands) {
      if (!platformsBelow.has(s)) continue;
      const rails = boardingAt(s);
      if (!rails.length || Math.abs((topOf(s, x, z) ?? Infinity) - y) > 0.1) continue;
      // The map draws only short tunnel leads. Keep their roof across an
      // underground station unless an open line is closer at this level.
      const close = beside(x, y, z, rails, ROOF_REACH);
      if (close !== null) {
        if (close >= ROOFED) return true;
        continue;
      }
      let open = Infinity;
      for (const k of square.open) {
        if (outside(k, x, z, OPEN_REACH)) continue;
        const at = from(k, x, z);
        if (at.far < OPEN_REACH && Math.abs(at.y - y) < 4) open = Math.min(open, at.far);
      }
      if ((beside(x, y, z, rails, open) ?? 0) >= ROOFED) return true;
    }
    return false;
  };
  const covered = (x: number, y: number, z: number) => {
    const { roofs, stands } = near(x, z);
    if (!roofs.some((k) => !outside(k, x, z, BASIN)) && !stands.some((s) =>
      platformsBelow.has(s) && x >= s.box[0] && x <= s.box[2] && z >= s.box[1] && z <= s.box[3] && boardingAt(s).length)) return false;
    return underRoof(x, y, z) || roofs.some((k) => !outside(k, x, z, BASIN / 2 + 0.3)) && trackCut(x, z)?.roofed === true;
  };
  const cut = (x: number, z: number) => {
    const track = trackCut(x, z);
    if (!land || track?.roofed) return track;
    const y = platformAt(x, z);
    if (y === -Infinity) return track;
    const up = land(x, z), deep = up - y;
    if (deep <= 0) return track;
    if (underRoof(x, y, z)) return { y, deep, roofed: true, roof: up };
    return track && track.y <= y ? track : { y, deep, roofed: false, roof: y };
  };
  /** Whether a spot lies between the ends of the ties of a track on the ground in the open. */
  const on = (x: number, z: number) => near(x, z).rails.some((k) => { if (all[k + 6] > 1) return false; const { far, past } = from(k, x, z); return far < 1.5 && !past; });
  return {
    beside, bank, cut, cuts, on, platformAt, covered,
    // Layout visits the whole network. Walking only needs the cells around the visitor.
    clearCache() { squares.clear(); boarding.clear(); },
    /** A boarding edge can fall outside the drawn bed, especially between narrow tracks. */
    boardingEdge({ x, y, z }: Point, out: number[]) {
      for (const k of near(x, z).rails) {
        if (all[k + 6] > 1 || outside(k, x, z, 3)) continue;
        const at = from(k, x, z);
        if (at.far <= 3 && Math.abs(at.y - y) < 2 && at.dx * out[0] + at.dz * out[2] > 0) return true;
      }
      return false;
    },
    platform: (index: number) => stands[index],
    below: (index: number) => platformsBelow.has(stands[index]),
    /** The top of the banks and of the platforms that stand on the ground, or -Infinity. */
    ground(x: number, z: number, y = Infinity) {
      let up = bank(x, z);
      let platform = -Infinity;
      for (const s of near(x, z).stands) {
        const top = topOf(s, x, z);
        if (top === null) continue;
        if (platformsBelow.has(s) && top <= y + UP) platform = Math.max(platform, top);
        if (top > up && solid(x, top, z)) up = top;
      }
      if (platform > -Infinity && up > y + UP) return platform;
      return up;
    },
    /** The highest bridge, or platform on a bridge, that someone at this height stands on. */
    deck(x: number, y: number, z: number) {
      let up = -Infinity;
      for (const k of near(x, z).rails) if (!onGround(all[k + 6])) { const at = from(k, x, z), high = at.y + (at.far < HALF ? -0.2 : 0.1); if (at.far <= HALF + 0.4 && high <= y + 0.6 && high > up) up = high; }
      for (const s of near(x, z).stands) { const top = topOf(s, x, z); if (top !== null && top > up && top <= y + UP && !solid(x, top, z)) up = top; }
      return up;
    },
    /** Moves someone out of the wall of a platform, or the end of a bank under a bridge, that is too high to climb. */
    push(p: { x: number; y: number; z: number }) {
      let out = false;
      // The sides of a bank can be climbed, so only its end stops people, and only right behind it.
      if (bank(p.x, p.z) > p.y + CURB) for (const k of near(p.x, p.z).rails) {
        if (!onGround(all[k + 6]) || !all[k + 7]) continue;
        const { far, y, past } = from(k, p.x, p.z);
        if (past || far >= REACH || y - 0.2 - Math.max(0, far - HALF) * FALL <= p.y + CURB) continue;
        for (const [flag, i, j] of [[1, k, k + 3], [2, k + 3, k]]) {
          if (!(all[k + 7] & flag)) continue;
          const dx = all[i] - all[j], dz = all[i + 2] - all[j + 2], long = Math.hypot(dx, dz) || 1, left = ON - ((p.x - all[i]) * dx + (p.z - all[i + 2]) * dz) / long;
          if (left < 0 || left > 1.5) continue;
          p.x += (dx / long) * (left + 0.05); p.z += (dz / long) * (left + 0.05); out = true;
          break;
        }
      }
      for (const s of near(p.x, p.z).stands) {
        const top = topOf(s, p.x, p.z);
        if (top === null || top <= p.y + UP || !solid(p.x, top, p.z)) continue;
        let far = Infinity, x = p.x, z = p.z;
        s.ring.forEach((a, i) => {
          const b = s.ring[(i + 1) % s.ring.length], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))), ox = a.x + dx * t, oz = a.z + dz * t, d = Math.hypot(ox - p.x, oz - p.z);
          if (d < far) { far = d; x = ox + ((ox - p.x) / (d || 1)) * 0.05; z = oz + ((oz - p.z) / (d || 1)) * 0.05; }
        });
        p.x = x; p.z = z;
        return true;
      }
      return out;
    },
  };
}

/** Something that moves by itself and that people can stand on: a coach of a train, a vehicle in traffic or the cabin of an aerial lift. `sin` and `cos` point toward its front, `pitch` is how steeply it climbs, and `long` and `wide` are half its size. */
export type Mover = { x: number; y: number; z: number; sin: number; cos: number; pitch: number; long: number; wide: number; /** How high its roof is above `y`, by the meters ahead of its middle and to its side. Null beside the roof. */ top(ahead: number, side: number): number | null };
type Spot = { x: number; y: number; z: number };

/** How high people step up onto something, and up to the next coach once they stand on one. */
const STEP = 0.6, ALONG = 1.6;
/** A hill this far above the roof sweeps people off it, in meters. */
const HILL = 2;
/** Farther than this in one step, it started its route again somewhere else, and nobody goes with it. */
const JUMP = 15;
/** How far from its middle anything that moves can reach, in meters. */
const REACH = 40;

/** Height of a roof over a spot, or null beside it. */
export function roofAt(m: Mover, x: number, z: number) {
  const dx = x - m.x, dz = z - m.z, ahead = (dx * m.sin + dz * m.cos) / Math.cos(m.pitch), high = m.top(ahead, dx * m.cos - dz * m.sin);
  return high === null ? null : m.y + Math.sin(m.pitch) * ahead + Math.cos(m.pitch) * high;
}

/** Keeps someone on top of what moves under them. */
export function carryOf() {
  const near: Mover[] = [], pace = { x: 0, z: 0 };
  /** What they stand on, where on it, and where that put them. */
  let on: { mover: Mover; ahead: number; side: number; heading: number; x: number; y: number; z: number } | null = null;
  const hold = (mover: Mover, p: Spot) => { const dx = p.x - mover.x, dz = p.z - mover.z; on = { mover, ahead: dx * mover.sin + dz * mover.cos, side: dx * mover.cos - dz * mover.sin, heading: Math.atan2(mover.sin, mover.cos), x: p.x, y: p.y, z: p.z }; };
  /** The highest roof under someone's feet. */
  const under = (x: number, y: number, z: number) => {
    let up = -Infinity, mover: Mover | null = null;
    for (const m of near) { const high = roofAt(m, x, z); if (high !== null && high > up && high <= y + (on ? ALONG : STEP)) { up = high; mover = m; } }
    return { up, mover };
  };
  return {
    /** Whether they stand on something that moves. */
    get riding() { return on !== null; },
    /** How fast it takes them along, in meters per second. It stays as it was when they left. */
    pace,
    /** Finds everything close enough to stand on. */
    look(p: Spot, ...lists: (readonly Mover[] | undefined)[]) {
      near.length = 0;
      for (const list of lists) if (list) for (const m of list) if (Math.abs(m.x - p.x) < REACH && Math.abs(m.z - p.z) < REACH) near.push(m);
    },
    /** Takes them along, and returns how far they turned. Whoever was put somewhere else in the meantime stays there. */
    along(p: Spot, dt: number) {
      if (!on) return 0;
      const { mover: m, ahead, side, heading } = on, x = m.x + ahead * m.sin + side * m.cos, z = m.z + ahead * m.cos - side * m.sin, far = Math.hypot(x - on.x, z - on.z), high = roofAt(m, x, z);
      if (p.x !== on.x || p.y !== on.y || p.z !== on.z || high === null || !(far < JUMP) || Math.abs(high - on.y) > JUMP) { on = null; return 0; }
      if (dt > 0) { pace.x = (x - on.x) / dt; pace.z = (z - on.z) / dt; }
      p.x = x; p.y = high; p.z = z;
      hold(m, p);
      const off = on.heading - heading;
      return Math.atan2(Math.sin(off), Math.cos(off));
    },
    /** What holds someone, when the city itself has a floor at `base`. The train goes through stations and under bridges, and so do people on it. */
    floor(x: number, y: number, z: number, base: number) {
      const { up } = under(x, y, z);
      return up === -Infinity ? base : on && base < up + HILL ? up : Math.max(base, up);
    },
    /** They stand still or walk at this spot now, or are in the air. A car rests on its ends, so its middle can be a little off the roof. */
    stand(p: Spot, air: boolean, driving = false) {
      const { up, mover } = air ? { up: 0, mover: null } : under(p.x, p.y, p.z);
      if (mover && Math.abs(up - p.y) < (driving ? 0.6 : 0.05)) hold(mover, p); else on = null;
    },
  };
}

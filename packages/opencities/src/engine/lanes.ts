import type { Ground } from "./hills.ts";
import { KINDS, topOf } from "./fleet-kinds.ts";
import type { Mover } from "./explore/carry.ts";
import { type Body, type Car, clearAhead, laneShift } from "./traffic.ts";

export type VehicleSpot = Mover & {
  tall: number; kind: number; seed: number; rolled: number; brake: number;
};

/** One for each kind, shared by all of its vehicles. */
const TOPS = KINDS.map((kind): Mover["top"] => (ahead, side) => topOf(kind, ahead, side));

export function spotOf(c: Car): VehicleSpot {
  const { long, wide, tall } = KINDS[c.kind];
  return { x: 0, y: -999, z: 0, sin: 0, cos: 1, pitch: 0, long, wide, tall, kind: c.kind, seed: c.seed, rolled: 0, brake: 0, top: TOPS[c.kind] };
}

type Point = { at: number; x: number; y: number; z: number; turn: number; tx: number; tz: number };
/** Keep distances along the road, even where the outside lane takes a longer way round. */
function lineOf(c: Car, side: number) {
  const line: Point[] = [], center = side * c.offset;
  const add = (at: number, x: number, y: number, z: number) => line.push({ at, x, y, z, turn: 0, tx: 0, tz: 0 });
  let at = 0, last = 0, ux = 0, uz = 0;
  for (let i = 0; i < c.lengths.length; i++) {
    const length = c.lengths[i];
    if (!length) continue;
    const a = c.points[i], b = c.points[i + 1], dx = (b.x - a.x) / length, dz = (a.y - b.y) / length;
    const y = c.heights?.[i] ?? 0, end = c.heights?.[i + 1] ?? 0;
    const offset = center + (c.shifts?.[i] ?? 0);
    if (!last) add(0, a.x - dz * offset, y, -a.y + dx * offset);
    else {
      // Rounding the inside corner takes the axles toward the curb. Leave room for that.
      const dot = ux * dx + uz * dz, cross = ux * dz - uz * dx, inside = cross * offset > 0;
      const width = Math.abs(offset), across = width - (inside ? Math.max(0, width - 2) * Math.abs(cross) : 0);
      // Leave a wheelbase between inside joins, or most of the piece on a tight hairpin.
      const short = Math.min(last, length);
      const limit = inside ? Math.max(0.12 * short, (short - 3) / 2) / Math.abs(cross) : Infinity;
      const k = Math.sign(offset) * Math.min(Math.min(across, limit) / Math.max(1, 1 + dot), 2.9);
      add(at, a.x - (uz + dz) * k, y, -a.y + (ux + dx) * k);
    }
    // A turn should not move a stop farther along the street.
    if (length > 20) for (const d of [10, length - 10]) {
      const across = center + laneShift(c, i, d / length);
      add(at + d, a.x + d * dx - dz * across, y + (end - y) * d / length, -a.y + d * dz + dx * across);
    }
    at += length; last = length; ux = dx; uz = dz;
    if (at === c.total) {
      const across = center + (c.shifts?.[i + 1] ?? 0);
      add(at, b.x - dz * across, end, -b.y + dx * across);
    }
  }
  for (let i = 1; i + 1 < line.length; i++) {
    const a = line[i - 1], p = line[i], b = line[i + 1], before = p.at - a.at, after = b.at - p.at;
    // Round off a few meters either side with a parabola tangent to both lines.
    p.turn = Math.min(3.5, before / 2, after / 2);
    p.tx = ((b.x - p.x) / after - (p.x - a.x) / before) / (4 * p.turn);
    p.tz = ((b.z - p.z) / after - (p.z - a.z) / before) / (4 * p.turn);
  }
  return line;
}

type Axle = { x: number; y: number; z: number; segment: number };
function axle(line: Point[], at: number, out: Axle, ground: Ground, raised: boolean) {
  let i = out.segment;
  while (i && at < line[i].at) i--;
  while (i + 2 < line.length && at > line[i + 1].at) i++;
  out.segment = i;
  const a = line[i], b = line[i + 1], t = (at - a.at) / (b.at - a.at), p = t < 0.5 ? a : b;
  const ease = Math.max(0, p.turn - Math.abs(at - p.at)) ** 2;
  out.x = a.x + (b.x - a.x) * t + ease * p.tx;
  out.z = a.z + (b.z - a.z) * t + ease * p.tz;
  out.y = raised ? a.y + (b.y - a.y) * t : ground(out.x, out.z);
}

/** One line per side of each road. Each axle remembers the last piece it was on. */
export function placement(cars: Car[], ground: Ground, left = false) {
  const lines = new Map<number, Point[]>();
  const paths = cars.map((c) => {
    const way = Math.sign(c.speed), side = (c.lane ?? way) * (left ? -1 : 1), key = (c.route + 1) * side;
    let line = lines.get(key);
    if (!line) lines.set(key, line = lineOf(c, side));
    return { line, way, front: { x: 0, y: 0, z: 0, segment: 0 }, rear: { x: 0, y: 0, z: 0, segment: 0 }, at: c.at };
  });
  return (i: number, spot: VehicleSpot, dt: number, who?: Body[]) => {
    const c = cars[i], path = paths[i], { line, way, front, rear } = path, body = KINDS[c.kind];
    axle(line, c.at + way * body.front, front, ground, !!c.heights);
    axle(line, c.at - way * body.rear, rear, ground, !!c.heights);
    const dx = front.x - rear.x, dy = front.y - rear.y, dz = front.z - rear.z, run = Math.hypot(dx, dz), t = body.rear / (body.front + body.rear);
    const x = rear.x + dx * t, y = rear.y + dy * t, z = rear.z + dz * t;
    // Starting the road again doesn't turn the wheels all the way back.
    if (dt) c.rolled += Math.abs(c.at - path.at) > c.total / 2 ? c.now * dt : Math.hypot(x - spot.x, y - spot.y, z - spot.z);
    path.at = c.at;
    spot.x = x; spot.y = y; spot.z = z; spot.pitch = Math.atan2(dy, run);
    if (run) { spot.sin = dx / run; spot.cos = dz / run; }
    spot.rolled = c.rolled; spot.brake = c.brake;
    if (who) c.clear = clearAhead(who, x, y, z, spot.sin, spot.cos, spot.long, spot.wide, spot.tall);
  };
}

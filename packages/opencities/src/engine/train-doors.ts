import { type BufferGeometry, DynamicDrawUsage, InstancedBufferAttribute, type Matrix4 } from "three";
import type { Point } from "./rails.ts";

/** Only a scheduled station wait, in seconds on the train's own clock. */
type Wait = { start: number; end: number };

/** Pause after arriving and before moving off. Short waits leave the doors shut. */
export function doorOpening(t: number, wait?: Wait) {
  if (!wait || wait.end - wait.start < 4) return 0;
  const f = Math.max(0, Math.min(1, (t - wait.start - 0.4) / 1.2, (wait.end - t - 0.8) / 1.5));
  return f * f * (3 - 2 * f);
}

/** Signed openings at the two doorways of each car, in its own coordinates. */
export function trainDoors(platforms: Point[][]) {
  const reach = 2.5, stands = platforms.map((ring) => {
    const xs = ring.map((p) => p.x), zs = ring.map((p) => p.z);
    return { ring, left: Math.min(...xs) - reach, right: Math.max(...xs) + reach, near: Math.min(...zs) - reach, far: Math.max(...zs) + reach };
  });
  // Cast across the actual car, including its pitch and any reversal. The builder
  // puts a platform 0.76 m above the track and the car stands 0.12 m above it.
  const side = (m: Matrix4["elements"], ahead: number) => {
    const x = m[12] + m[8] * ahead, y = m[13] + m[9] * ahead + 0.64, z = m[14] + m[10] * ahead;
    let best = reach, sign = 0;
    for (const s of stands) {
      if (x < s.left || x > s.right || z < s.near || z > s.far) continue;
      for (let i = 0; i < s.ring.length; i++) {
        const a = s.ring[i], b = s.ring[(i + 1) % s.ring.length], dx = b.x - a.x, dz = b.z - a.z;
        const along = dz * m[0] - dx * m[2], across = dx * m[0] + dz * m[2];
        if (Math.abs(along) <= 1.5 * Math.abs(across)) continue;
        const t = ((a.x - x) * m[2] - (a.z - z) * m[0]) / along;
        if (t < 0 || t > 1 || Math.abs(a.y + (b.y - a.y) * t - y) > 0.5) continue;
        const off = (a.x - x) * m[0] + (a.z - z) * m[2] + across * t;
        if (Math.abs(off) >= 1.4 && Math.abs(off) < best) { best = Math.abs(off); sign = Math.sign(off); }
      }
    }
    return sign;
  };
  // At the end of a short platform, both jambs must be beside it.
  const doorway = (m: Matrix4["elements"], ahead: number) => {
    const sign = side(m, ahead - 0.7);
    return sign && sign === side(m, ahead + 0.7) ? sign : 0;
  };
  type Sides = { stop: number; rear: number; front: number };
  const cars = new Map<string, { openings: InstancedBufferAttribute; offset: number; sides: Sides[] }>();
  return {
    add(kind: string, shape: BufferGeometry, count: number, long: number) {
      const openings = new InstancedBufferAttribute(new Float32Array(count * 2), 2).setUsage(DynamicDrawUsage);
      shape.setAttribute("aDoors", openings);
      cars.set(kind, { openings, offset: long * 0.26, sides: [] });
    },
    set(kind: string, index: number, matrix: Matrix4, t: number, wait?: Wait) {
      const car = cars.get(kind);
      if (!car) return;
      const { openings, offset, sides } = car, open = Math.fround(doorOpening(t, wait));
      // A mesh instance always belongs to the same car. Test the platform only
      // once on arrival, even if the clock jumps directly into a later wait.
      if (open && wait && sides[index]?.stop !== wait.start) {
        sides[index] = { stop: wait.start, rear: doorway(matrix.elements, -offset), front: doorway(matrix.elements, offset) };
      }
      const rear = open ? open * sides[index].rear : 0, front = open ? open * sides[index].front : 0;
      if (rear !== openings.getX(index) || front !== openings.getY(index)) {
        openings.setXY(index, rear, front);
        openings.needsUpdate = true;
      }
    },
  };
}

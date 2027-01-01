import * as THREE from "three";
import type { Mover } from "./explore/carry.ts";
import type { Footing } from "./footing.ts";
import type { Ground } from "./hills.ts";
import { pick, type Solid } from "./pick.ts";

type Car = { mover: Mover; name: string; shape?: THREE.BufferAttribute | THREE.InterleavedBufferAttribute };

/** Put the ray in the coach's own axes, including its pitch on a slope. */
export function pickTrain(ray: THREE.Ray, cars: readonly Car[]) {
  const local = new THREE.Ray(), box = new THREE.Box3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), hit = new THREE.Vector3();
  let best: { distance: number; mover: Mover; name: string } | null = null;
  for (const { mover, name, shape } of cars) {
    const { x, y, z, sin, cos, long, wide, pitch } = mover;
    // Even the bow on a locomotive fits within five meters of the rails.
    if (y <= -1e4 || ray.distanceSqToPoint(a.set(x, y, z)) > long * long + wide * wide + 25) continue;
    local.copy(ray).origin.sub(a);
    const flat = Math.cos(pitch), rise = Math.sin(pitch);
    for (const p of [local.origin, local.direction]) {
      const ahead = sin * p.x + cos * p.z;
      p.set(cos * p.x - sin * p.z, flat * p.y - rise * ahead, rise * p.y + flat * ahead);
    }
    box.min.set(-wide, 0, -long);
    box.max.set(wide, shape ? 5 : mover.top(0, 0) ?? 0, long);
    if (!local.intersectBox(box, hit)) continue;
    // Test the actual sides, ends and bogies. The roof people stand on extends into the gaps.
    let distance = Infinity;
    if (shape) {
      for (let i = 0; i < shape.count; i += 3) {
        if (local.intersectTriangle(a.fromBufferAttribute(shape, i), b.fromBufferAttribute(shape, i + 1), c.fromBufferAttribute(shape, i + 2), false, hit)) distance = Math.min(distance, hit.distanceTo(local.origin));
      }
    } else distance = hit.distanceTo(local.origin);
    if (distance < (best?.distance ?? Infinity)) best = { distance, mover, name };
  }
  return best;
}

/** Use the usual building picker so that gates and gaps in landmarks stay open. */
export function trainInView(ray: THREE.Ray, distance: number, solids: Solid[], ground: Ground, rails: THREE.Group, cut?: Footing["cut"]) {
  const surface: Ground = (x, z) => {
    const opening = cut?.(x, z);
    if (!opening) return ground(x, z);
    return opening.roofed ? Math.max(ground(x, z), opening.roof) : opening.y;
  };
  // Mark the point on the coach, not its whole bounding box, in the list of possible taps.
  const point = ray.at(distance, new THREE.Vector3());
  // The building picker allows a foundation to sit in a slope. A coach has no such allowance.
  if (point.y < surface(point.x, point.z)) return false;
  const box = new THREE.Box3().setFromCenterAndSize(point, new THREE.Vector3(0.01, 0.01, 0.01));
  const ring = [box.min.x, box.max.x].flatMap((x, i) => (i ? [box.max.z, box.min.z] : [box.min.z, box.max.z]).map((z) => new THREE.Vector2(x, -z)));
  const car: Solid = { id: "", ring, box, low: box.min.y, high: box.max.y };
  if (pick(ray, [...solids, car], surface) !== car) return false;
  // Railway bridges, station roofs and platforms keep their triangles. The trains themselves are instances, and so are the track beds, which `rails.ts` draws at 7.
  const caster = new THREE.Raycaster(ray.origin, ray.direction, 0, distance);
  return !rails.children.some((o) => {
    if (!o.visible || !(o instanceof THREE.Mesh) || (o instanceof THREE.InstancedMesh && o.renderOrder !== 7)) return false;
    // The depth floor and stencil masks open the ground; they aren't solid roofs.
    return o.material.depthWrite && o.material.colorWrite && !o.material.stencilWrite && caster.intersectObject(o, false).length;
  });
}

/** Stay on one coach, even when several trains on the same line pass each other. */
export function followTrain(mover: Mover, angle: number) {
  let { x, y, z } = mover;
  // Look along the tracks in whichever direction needs the smaller initial turn.
  const reverse = Math.sin(angle) * mover.sin + Math.cos(angle) * mover.cos < 0;
  return () => {
    const dx = mover.x - x, dz = mover.z - z;
    // A tunnel, the end of a run, or a jump to another part of the timetable.
    if (mover.y <= -1e4 || Math.hypot(dx, mover.y - y, dz) > 100) return null;
    x = mover.x; y = mover.y; z = mover.z;
    const turn = Math.atan2(mover.sin, mover.cos) + (reverse ? Math.PI : 0) - angle;
    angle += Math.atan2(Math.sin(turn), Math.cos(turn));
    return { x, y, z, angle, dx, dz };
  };
}

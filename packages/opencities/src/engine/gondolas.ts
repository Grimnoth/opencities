import * as THREE from "three";
import type { Ground } from "./hills.ts";
import type { Mover } from "./explore/carry.ts";
import type { Rails } from "./rails.ts";

const PLATFORM = 8;
const sagOf = (span: number) => Math.max(0, span - 20) * 0.025;
function cableHeight(start: number, end: number, fromStation: number, toStation: number, span: number, t: number) {
  const u = t + t * (1 - t) * ((toStation ? t : 0) - (fromStation ? 1 - t : 0));
  return start + (end - start) * u - 4 * sagOf(span) * u * (1 - u);
}

/** Lift towers stand on the rendered ground. Heights, cable sag, paint and
 * spacing are estimates. Both directions use the same sampled spans. */
export function gondolas(lines: NonNullable<Rails["gondolas"]>, ground: Ground, uNight?: THREE.IUniform<number>) {
  const group = new THREE.Group(), box = new THREE.BoxGeometry(), paint = new THREE.MeshBasicMaterial();
  const part = new THREE.Object3D(), color = new THREE.Color(), wire: number[] = [];
  const towers = new THREE.InstancedMesh(box, paint, lines.reduce((n, l) => n + 2 * l.points.length, 0));
  let fixed = 0, painted = false;
  function block(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, width: number, height: number, depth: number, yaw: number, tint: number) {
    part.position.set(x, y, z);
    part.scale.set(width, height, depth);
    part.rotation.y = yaw;
    part.updateMatrix();
    mesh.setMatrixAt(i, part.matrix);
    if (!painted) mesh.setColorAt(i, color.setHex(tint));
  }
  const paths: { path: THREE.Vector3[]; distances: number[]; length: number; cars: number; side: number; movers: Mover[] }[] = [];
  let count = 0;
  /** The flat roof of a cabin, below the cable. */
  const roof = (ahead: number, side: number) => (Math.abs(ahead) > 1.225 || Math.abs(side) > 1.075 ? null : -1.43);
  for (const { points } of lines) {
    if (points.length < 2) continue;
    const stops = points.map(([x, north, station]) => {
      const z = -north, base = ground(x, z);
      return { x, z, base, y: base + 11, station };
    });
    // Short approach pylons guide the rope at platform level. Blend up to
    // full tower height over the next 80 m instead of dropping 13 m at once.
    const stations = stops.filter((s) => s.station);
    for (const p of stops) {
      const near = Math.min(...stations.map((s) => Math.hypot(p.x - s.x, p.z - s.z)));
      p.y += Math.min(13, Math.max(0, near - 20) * 0.16);
    }
    // Raise both ends of a span if its low point would cut through a ridge.
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], b = stops[i], dx = b.x - a.x, dz = b.z - a.z;
      const run = Math.hypot(dx, dz), from = a.station * PLATFORM, span = Math.max(0.001, run - from - b.station * PLATFORM);
      let lift = 0;
      for (let j = 1; j < 16; j++) {
        const t = j / 16;
        const u = THREE.MathUtils.clamp((run * t - from) / span, 0, 1);
        lift = Math.max(lift, ground(a.x + dx * t, a.z + dz * t) + 9 - cableHeight(a.y, b.y, a.station, b.station, span, u));
      }
      a.y += lift;
      b.y += lift;
    }
    // Enforce the approach grade in both directions, only ever lifting a
    // support so that the clearance over the ground is preserved.
    for (const direction of [1, -1]) {
      for (let i = direction === 1 ? 1 : stops.length - 2; i >= 0 && i < stops.length; i += direction) {
        const a = stops[i - direction], b = stops[i];
        const run = Math.hypot(b.x - a.x, b.z - a.z);
        const allowed = (a.station || b.station) ? Math.max(0, run - 20) * 0.35 : run * 0.55;
        b.y = Math.max(b.y, a.y - allowed);
      }
    }
    for (const side of [-1, 1]) {
      const path: THREE.Vector3[] = [], distances: number[] = [];
      let length = 0;
      const append = (p: THREE.Vector3) => {
        const prev = path[path.length - 1];
        if (prev) {
          const distance = prev.distanceTo(p);
          if (distance < 0.001) return;
          wire.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
          length += distance;
        }
        distances.push(length);
        path.push(p);
      };
      for (let i = 0; i < stops.length; i++) {
        const a = stops[Math.max(0, i - 1)], b = stops[i], c = stops[Math.min(stops.length - 1, i + 1)];
        const yaw = Math.atan2(c.x - a.x, c.z - a.z);
        if (side < 0) {
          if (b.station) {
            block(towers, fixed++, b.x, (b.base + b.y - 4.3) / 2, b.z, 9, b.y - b.base - 4.3, 15, yaw, 0xb8b5a9);
            block(towers, fixed++, b.x, b.y + 0.55, b.z, 10, 1.1, 16, yaw, 0x59636b);
          } else {
            block(towers, fixed++, b.x, (b.base + b.y) / 2, b.z, 1, b.y - b.base, 1, yaw, 0x68757b);
            block(towers, fixed++, b.x, b.y, b.z, 7, 0.65, 1.4, yaw, 0x424e55);
          }
        }
        const end = new THREE.Vector3(b.x + side * 2.6 * Math.cos(yaw), b.y, b.z - side * 2.6 * Math.sin(yaw));
        const half = b.station ? PLATFORM : 0;
        const entry = end.clone().addScaledVector(new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), -half);
        if (!i) { append(end); if (half) append(end.clone().multiplyScalar(2).sub(entry)); continue; }
        const start = path[path.length - 1], span = Math.hypot(start.x - entry.x, start.z - entry.z);
        const steps = Math.max(4, Math.ceil(span / 10));
        for (let j = 1; j <= steps; j++) {
          const t = j / steps, p = start.clone().lerp(entry, t);
          // Ease the vertical slope into the flat rail under the station roof.
          p.y = cableHeight(start.y, entry.y, a.station, b.station, span, t);
          append(p);
        }
        if (half) append(i === stops.length - 1 ? end : end.clone().multiplyScalar(2).sub(entry));
      }
      const cars = Math.max(1, Math.round(length / 85));
      count += cars;
      paths.push({ path, distances, length, cars, side, movers: Array.from({ length: cars }, () => ({ x: 0, y: -1e4, z: 0, sin: 0, cos: 1, pitch: 0, long: 1.225, wide: 1.075, top: roof })) });
    }
  }
  towers.count = fixed;
  const cables = new THREE.BufferGeometry(), dark = new THREE.LineBasicMaterial({ color: 0x303941 }), wires = dark.color.clone(), dusk = new THREE.Color(0.13, 0.15, 0.22);
  cables.setAttribute("position", new THREE.Float32BufferAttribute(wire, 3));
  const cabins = new THREE.InstancedMesh(box, paint, count * 4);
  cabins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  cabins.frustumCulled = false;
  group.add(towers, new THREE.LineSegments(cables, dark), cabins);
  const p = new THREE.Vector3();
  let previous = -Infinity;
  function move(clock: number) {
    // At 5 m/s a cabin moves at most 20 cm between these updates.
    if (!group.visible || Math.abs(clock - previous) < 0.04) return;
    previous = clock;
    // These colors get no light of their own, so they follow the evening by hand.
    paint.color.set(1, 1, 1).lerp(dusk, uNight?.value ?? 0);
    dark.color.copy(wires).multiply(paint.color);
    let n = 0;
    for (const { path, distances, length, cars, side, movers } of paths) {
      const gap = length / cars, gone = Math.floor((side * clock * 5) / gap), offset = side * clock * 5 - gone * gap;
      let j = 1;
      for (let k = 0; k < cars; k++) {
        const d = k * gap + offset;
        while (j < path.length - 1 && distances[j] < d) j++;
        const a = path[j - 1], b = path[j], yaw = Math.atan2(b.x - a.x, b.z - a.z);
        p.lerpVectors(a, b, (d - distances[j - 1]) / (distances[j] - distances[j - 1]));
        // A cabin that has gone one gap farther is drawn as the next one, and people stay on theirs.
        const m = movers[(((k - gone) % cars) + cars) % cars];
        m.x = p.x; m.y = p.y; m.z = p.z; m.sin = Math.sin(yaw); m.cos = Math.cos(yaw);
        block(cabins, n++, p.x, p.y - 0.75, p.z, 0.13, 1.5, 0.13, yaw, 0x343940);
        block(cabins, n++, p.x, p.y - 1.55, p.z, 2.15, 0.24, 2.45, yaw, 0xe5e4da);
        block(cabins, n++, p.x, p.y - 2.3, p.z, 2, 1.3, 2.3, yaw, 0x294957);
        block(cabins, n++, p.x, p.y - 3.3, p.z, 2.1, 0.75, 2.4, yaw, 0xc44532);
      }
    }
    painted = true;
    cabins.instanceMatrix.needsUpdate = true;
  }
  move(0);
  return { group, move, movers: paths.flatMap((p) => p.movers), dispose() { for (const item of [cabins, towers, box, paint, cables, dark]) item.dispose(); } };
}

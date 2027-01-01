import * as THREE from "three";
import { lineOf, type Point, type Rails } from "./rails.ts";

// OpenStreetMap railway=buffer_stop nodes, checked 2026-12-31.
// © OpenStreetMap contributors, ODbL 1.0: https://www.openstreetmap.org/copyright
// Each node can be inspected at https://www.openstreetmap.org/node/<id>.
// Ogilvie Transportation Center (elevated south ends), then LaSalle Street Station.
const STOPS: [id: number, lat: number, lon: number][] = [
  [7726924774, 41.8829033, -87.6400556], [7726924775, 41.8829022, -87.6400909],
  [7726924776, 41.8829016, -87.6401978], [7726924777, 41.8829000, -87.6402343],
  [7726924778, 41.8828951, -87.6403425], [7726924779, 41.8828941, -87.6403779],
  [7726924780, 41.8828941, -87.6404854], [7726924781, 41.8828934, -87.6405186],
  [7726924782, 41.8828924, -87.6406303], [7726924783, 41.8828914, -87.6406644],
  [7726924784, 41.8828883, -87.6407746], [7727082985, 41.8828872, -87.6408086],
  [7727082986, 41.8828844, -87.6409171], [7727082987, 41.8828839, -87.6409532],
  [7607793130, 41.8751610, -87.6324552], [7607793131, 41.8751607, -87.6325001],
  [7607793133, 41.8751617, -87.6323304], [7607793134, 41.8751620, -87.6322845],
  [7607793135, 41.8751627, -87.6321658], [7607793136, 41.8751629, -87.6321194],
  [7607793137, 41.8751637, -87.6319920], [7607793138, 41.8751639, -87.6319495],
];

type End = { at: Point; back: Point; track: number; segment: number };

/** Chicago's mapped terminal buffers. A line or route ending at the edge, a switch or a platform is not evidence of a buffer. */
export function chicagoBuffers(data: Rails, [lat, lon]: [number, number]): { group: THREE.Group; dispose(): void } {
  const group = new THREE.Group(), wide = 111320 * Math.cos((lat * Math.PI) / 180);
  const stops = STOPS.map(([, stopLat, stopLon]) => ({
    x: (stopLon - lon) * wide, z: -(stopLat - lat) * 111320,
    ends: [] as End[], segments: [] as { track: number; segment: number; y: number }[],
  }));
  data.tracks.forEach((track, index) => {
    // Most Chicago tracks are nowhere near either terminal. Check their packed
    // bounds before unpacking points or comparing segments with the mapped nodes.
    let x = 0, z = 0, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 1; i + 2 < track.length; i += 3) {
      x += track[i]; z -= track[i + 1];
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
    const nearby = stops.filter((stop) => stop.x * 10 >= minX - 8 && stop.x * 10 <= maxX + 8 && stop.z * 10 >= minZ - 8 && stop.z * 10 <= maxZ + 8);
    if (!nearby.length) return;
    const line = lineOf(track, 1);
    if (line.length < 2) return;
    for (const stop of nearby) {
      if (Math.hypot(line[0].x - stop.x, line[0].z - stop.z) < 0.75) stop.ends.push({ at: line[0], back: line[1], track: index, segment: 0 });
      if (Math.hypot(line.at(-1)!.x - stop.x, line.at(-1)!.z - stop.z) < 0.75) stop.ends.push({ at: line.at(-1)!, back: line.at(-2)!, track: index, segment: line.length - 2 });
    }
    for (let j = 0; j + 1 < line.length; j++) {
      const a = line[j], b = line[j + 1], dx = b.x - a.x, dz = b.z - a.z, span = dx * dx + dz * dz;
      if (!span) continue;
      const left = Math.min(a.x, b.x) - 0.6, right = Math.max(a.x, b.x) + 0.6, near = Math.min(a.z, b.z) - 0.6, far = Math.max(a.z, b.z) + 0.6;
      for (const stop of nearby) {
        if (stop.x < left || stop.x > right || stop.z < near || stop.z > far) continue;
        const t = Math.max(0, Math.min(1, ((stop.x - a.x) * dx + (stop.z - a.z) * dz) / span));
        if (Math.hypot(stop.x - a.x - dx * t, stop.z - a.z - dz * t) < 0.6) stop.segments.push({ track: index, segment: j, y: a.y + (b.y - a.y) * t });
      }
    }
  });
  const placed: { at: Point; heading: number }[] = [];
  for (const { ends, segments } of stops) {
    if (ends.length !== 1) continue;
    const { at, back, track, segment } = ends[0], dx = at.x - back.x, dz = at.z - back.z, length = Math.hypot(dx, dz);
    if (length < 1) continue;
    // If a different piece passes through the node, it is a split or a through line,
    // not a place to put a barrier. An overpass at another height does not count.
    if (!segments.some((s) => (s.track !== track || s.segment !== segment) && Math.abs(at.y - s.y) < 1.5)) placed.push({ at, heading: Math.atan2(dx, dz) });
  }
  if (!placed.length) return { group, dispose() { group.removeFromParent(); } };

  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const steelPaint = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.33, 0.36, 0.38) });
  const padPaint = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.13, 0.14, 0.15) });
  const steel = new THREE.InstancedMesh(geometry, steelPaint, placed.length * 5);
  const pads = new THREE.InstancedMesh(geometry, padPaint, placed.length * 2);
  const frame = new THREE.Matrix4(), part = new THREE.Matrix4(), matrix = new THREE.Matrix4(), point = new THREE.Vector3();
  const turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 4), straight = new THREE.Quaternion(), scale = new THREE.Vector3();
  const set = (mesh: THREE.InstancedMesh, index: number, x: number, y: number, z: number, w: number, h: number, d: number, rotation = straight) => {
    part.compose(point.set(x, y, z), rotation, scale.set(w, h, d));
    mesh.setMatrixAt(index, matrix.multiplyMatrices(frame, part));
  };
  placed.forEach(({ at, heading }, i) => {
    frame.compose(point.set(at.x, at.y, at.z), turn.setFromAxisAngle(up, heading), scale.set(1, 1, 1));
    set(steel, i * 5, 0, 1.06, 0.91, 2.8, 0.25, 0.25);
    for (const [j, side] of [-1, 1].entries()) {
      set(steel, i * 5 + 1 + j, side * 1.16, 0.54, 0.85, 0.14, 1.08, 0.14);
      set(steel, i * 5 + 3 + j, side * 1.16, 0.50, 0.45, 0.14, 1.3, 0.14, tilt);
      set(pads, i * 2 + j, side * 0.84, 1.06, 0.69, 0.32, 0.34, 0.22);
    }
  });
  steel.instanceMatrix.needsUpdate = pads.instanceMatrix.needsUpdate = true;
  steel.computeBoundingSphere(); pads.computeBoundingSphere();
  group.add(steel, pads);
  return {
    group,
    dispose() { group.removeFromParent(); steel.dispose(); pads.dispose(); geometry.dispose(); steelPaint.dispose(); padPaint.dispose(); },
  };
}

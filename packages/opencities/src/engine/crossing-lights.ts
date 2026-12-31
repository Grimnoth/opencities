import * as THREE from "three";
import { chicagoCrossings } from "./chicago-crossings.ts";
import { join } from "./explore/posts.ts";
import type { Crossing } from "./gates.ts";

type Service = {
  period: number;
  running: {
    index: number; start: number; way: { scale: number };
    time: { total: number; at(t: number): number };
    cars: { behind: number; long: number }[];
  }[];
  uniforms?: Record<string, THREE.IUniform>;
};
type Road = NonNullable<Crossing["road"]>;
type Part = Parameters<typeof join>[0][number];

// FHWA MUTCD 8C.02, .04 and .08, figure 8C-1 (checked 2026-12-31):
// https://mutcd.fhwa.dot.gov/htm/2009/part8/part8c.htm
// Warn for 20 s before arrival; the first 3 s are lights only. Travel time is an estimate.
const WARNING = 20, LEAD = 3, SWING = 6, STRIPE = 0.4064;
const wrap = (t: number, period: number) => ((t % period) + period) % period;

/** Work out the warning intervals once, not by watching frames. Seeking into a swing, or
 * starting a map when the previous round's train is still crossing, gives the same pose. */
function schedule(crossing: Crossing, clearance: number, { period, running }: Service) {
  const windows: { from: number; to: number }[] = [];
  for (const [way, at] of crossing.trains) for (const run of running) {
    if (run.index !== way) continue;
    const last = run.cars[run.cars.length - 1];
    const when = (front: number) => {
      let lo = 0, hi = run.time.total;
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        if (run.time.at(mid) < front) lo = mid; else hi = mid;
      }
      return run.start + hi;
    };
    const from = when((at - clearance) / run.way.scale) - WARNING;
    const to = when((at + clearance) / run.way.scale + last.behind + last.long / 2) + SWING;
    if (to - from >= period) return () => 1;
    const base = wrap(from, period) - from;
    for (const shift of [base - period, base, base + period]) windows.push({ from: from + shift, to: to + shift });
  }
  // Don't start raising the arms between two trains on neighboring tracks.
  const merged: typeof windows = [];
  for (const w of windows.sort((a, b) => a.from - b.from)) {
    const last = merged.at(-1);
    if (last && last.to >= w.from) last.to = Math.max(last.to, w.to);
    else merged.push(w);
  }
  return (clock: number) => {
    const t = wrap(clock, period);
    for (const { from, to } of merged) if (t >= from && t < to) return Math.max(0, Math.min(1, (t - from - LEAD) / SWING, (to - t) / SWING));
    return -1;
  };
}

/** For callers that supply only the current traffic gate rather than a timetable. */
function followGate(crossing: Crossing) {
  let last = -Infinity, changed = last, shut = crossing.shut;
  return (clock: number) => {
    if (clock < last || clock - last > SWING) changed = -Infinity;
    else if (shut !== crossing.shut) changed = clock;
    shut = crossing.shut; last = clock;
    const t = (clock - changed) / SWING;
    return shut ? Math.min(1, t) : t < 1 ? 1 - t : -1;
  };
}

/** One roadside assembly facing +Z. The arm pivots to the driver's left, across the entering lane. */
function assembly(length: number) {
  const metal = "#92999b", black = "#222527", white = "#f5f3e9", dark = "#540e0e";
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const disc = (r: number, d: number, x: number, y: number, z: number) => new THREE.CylinderGeometry(r, r, d, 14).rotateX(Math.PI / 2).translate(x, y, z);
  const mast: Part[] = [
    [box(0.55, 0.25, 0.55, 0, -0.025, 0), "#a09e95"],
    [new THREE.CylinderGeometry(0.075, 0.09, 4.2, 8).translate(0, 2.1, 0), metal],
    [box(0.48, 0.66, 0.44, 0, 1.2, 0.1), "#747b7c"],
    [disc(0.16, 0.23, 0, 1.2, 0.34), "#494e52"],
    [box(1.04, 0.09, 0.1, 0, 2.64, 0), metal],
  ];
  for (const side of [-1, 1]) {
    mast.push([new THREE.BoxGeometry(1.32, 0.22, 0.05).rotateZ(side * 0.53).translate(0, 3.75, 0.13 + side * 0.03), white]);
    const x = side * 0.381;
    mast.push([disc(0.255, 0.17, x, 2.64, 0), black]);
    for (const face of [-1, 1]) {
      mast.push([disc(0.153, 0.1, x, 2.64, face * 0.1), dark, side * face < 0 ? 0 : 1]);
      mast.push([box(0.33, 0.035, 0.23, x, 2.814, face * 0.18), black]);
    }
  }
  const arm: Part[] = [[box(1.08, 0.15, 0.13, 0.25, 0, 0), metal], [box(0.36, 0.29, 0.17, 0.69, 0, 0), "#52585a"]];
  for (let i = 0; i * STRIPE < length; i++) {
    const w = Math.min(STRIPE, length - i * STRIPE);
    arm.push([box(w, 0.135, 0.09, -i * STRIPE - w / 2, 0, 0), i % 2 ? white : "#c12229"]);
  }
  for (const [i, x] of [length * 0.28, length * 0.61, length - 0.1].entries()) {
    arm.push([box(0.145, 0.05, 0.11, -x, 0.09, 0), black], [disc(0.08, 0.12, -x, 0.17, 0), dark, i]);
  }
  const fixed = mast.reduce((n, [g]) => n + (g.index?.count ?? g.attributes.position.count), 0);
  const shape = join([...mast, ...arm]);
  shape.setAttribute("aArm", new THREE.Uint8BufferAttribute(new Uint8Array(shape.attributes.position.count).fill(1, fixed), 1));
  shape.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), length + 1);
  return shape;
}

const vertex = /* glsl */ `
  attribute vec3 aColor, aState;
  attribute float aLens, aArm;
  uniform vec3 uGround, uSun;
  varying vec3 vColor;
  void main() {
    vec3 p = position, n = normal;
    if (aArm > 0.5) {
      mat2 turn = mat2(aState.x, -aState.y, aState.y, aState.x);
      p.xy = turn * p.xy + vec2(0.0, 1.2);
      p.z += 0.45;
      n.xy = turn * n.xy;
    }
    vColor = aColor * uGround * (0.76 + 0.34 * max(dot(mat3(instanceMatrix) * n, uSun), 0.0));
    if (aLens >= 0.0 && aState.z >= 0.0 && (aLens == 2.0 || aState.z == aLens)) vColor = vec3(1.0, 0.12, 0.06);
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
  }`;

/** One batch per arm length, with both approaches of each crossing on the same clock. */
export function crossingLights(crossings: Crossing[], center: [number, number], service?: Service) {
  const group = new THREE.Group(), sites = chicagoCrossings(center);
  group.name = "Railroad crossings";
  const batches = new Map<number, { road: Road; crossing: Crossing; south: number; angle: (clock: number) => number }[]>();
  for (const crossing of crossings) {
    const road = crossing.road;
    if (!road) continue;
    const { first: a, last: b } = road;
    // All these streets run north/south. Reject tracks running alongside one, even on a flat map.
    if (Math.abs(a.dx) > 0.2 || Math.abs(b.dx) > 0.2 || Math.max(Math.abs(a.skew), Math.abs(b.skew)) > 2.2) continue;
    const i = sites.findIndex((s) => Math.hypot((a.x + b.x) / 2 - s.x, (a.z + b.z) / 2 - s.z) < 6);
    if (i < 0) continue;
    const [{ width, south }] = sites.splice(i, 1), length = width / 2 + 1.3;
    const clearance = length * Math.hypot(1, Math.max(Math.abs(a.skew), Math.abs(b.skew)));
    const angle = service ? schedule(crossing, clearance, service) : followGate(crossing);
    const batch = batches.get(length) ?? [];
    batch.push({ road, crossing, south, angle });
    batches.set(length, batch);
  }
  if (!batches.size) return { group, update(_clock: number) {}, dispose() { group.removeFromParent(); } };
  const paint = new THREE.ShaderMaterial({
    vertexShader: vertex, fragmentShader: `varying vec3 vColor; void main() { gl_FragColor = vec4(vColor, 1.0); }`,
    uniforms: { uGround: { value: new THREE.Vector3(1, 1, 1) }, uSun: { value: new THREE.Vector3(-0.62, 0.6, 0.5) }, ...service?.uniforms },
  });
  const drawn = Array.from(batches, ([length, batch]) => {
    const state = new THREE.InstancedBufferAttribute(new Float32Array(batch.length * 3), 3, false, 2).setUsage(THREE.DynamicDrawUsage);
    const mesh = new THREE.InstancedMesh(assembly(length).setAttribute("aState", state), paint, batch.length * 2);
    const seat = new THREE.Object3D();
    batch.forEach(({ road, south }, i) => {
      state.setXYZ(i, 0, 1, -1);
      const stand = (edge: Road["first"], way: number) => {
        const { x, y, z, skew } = edge, dx = edge.dx * way, dz = edge.dz * way;
        const back = Math.max(0, -skew) * length + 4 * Math.hypot(1, skew) + (dz < 0 ? south : 0);
        seat.position.set(x - dx * back - dz * length, y, z - dz * back + dx * length);
        seat.rotation.y = Math.atan2(-dx, -dz);
        seat.updateMatrix();
        mesh.setMatrixAt(i * 2 + (way < 0 ? 1 : 0), seat.matrix);
        return back + 4;
      };
      road.stopBefore(stand(road.first, 1), stand(road.last, -1));
    });
    mesh.renderOrder = 11;
    group.add(mesh);
    return { mesh, batch, state };
  });
  return {
    group,
    update(clock: number) {
      const flash = Math.floor(clock * 2) & 1;
      for (const { batch, state } of drawn) {
        for (let i = 0; i < batch.length; i++) {
          const { crossing, angle } = batch[i], depth = angle(clock), active = depth >= 0;
          if (service) crossing.shut = active;
          const t = Math.max(0, depth), tilt = (1 - t * t * (3 - 2 * t)) * Math.PI / 2;
          const x = Math.fround(Math.cos(tilt)), y = Math.fround(Math.sin(tilt)), light = active ? flash : -1;
          if (state.getX(i) === x && state.getY(i) === y && state.getZ(i) === light) continue;
          state.setXYZ(i, x, y, light);
          state.needsUpdate = true;
        }
      }
    },
    dispose() {
      group.removeFromParent();
      for (const { mesh } of drawn) { mesh.geometry.dispose(); mesh.dispose(); }
      paint.dispose();
    },
  };
}

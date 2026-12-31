import * as THREE from "three";
import { LAMP } from "./spill.ts";

/** A street lamp: where its light hangs, the width of its street, and the way from the curb to the middle of that street. */
export type Lamp = [x: number, y: number, z: number, wide: number, dx: number, dz: number];
/** The post stands this far behind its light, as it does for someone who walks by. */
const ARM = 1.5, REACH = 800, AGAIN = 60;

/** Leaves out lamps that would stand in the middle of another street, as at a crossing. Roads are [width, x, y, x, y, ...] in half meters. */
export function besideRoads(lamps: Lamp[], roads: readonly number[][]): Lamp[] {
  if (!lamps.length) return [];
  // The lamps lie in a grid and each street looks only at the cells it touches. A city has far more streets than lamps, so this runs while it opens without a stop.
  const SIDE = 40;
  let west = Infinity, east = -Infinity, north = Infinity, south = -Infinity;
  for (const [x, , z] of lamps) { west = Math.min(west, x); east = Math.max(east, x); north = Math.min(north, z); south = Math.max(south, z); }
  const across = Math.floor((east - west) / SIDE) + 1, down = Math.floor((south - north) / SIDE) + 1, first = new Int32Array(across * down).fill(-1), next = new Int32Array(lamps.length), out = new Uint8Array(lamps.length);
  lamps.forEach(([x, , z], n) => { const c = Math.floor((z - north) / SIDE) * across + Math.floor((x - west) / SIDE); next[n] = first[c]; first[c] = n; });
  for (const l of roads) {
    const r = l[0] / 2 - 0.6;
    for (let i = 1; i + 3 < l.length; i += 2) {
      const ax = l[i] / 2, az = -l[i + 1] / 2, bx = l[i + 2] / 2, bz = -l[i + 3] / 2, dx = bx - ax, dz = bz - az, long = dx * dx + dz * dz || 1;
      const x0 = Math.max(0, Math.floor((Math.min(ax, bx) - r - west) / SIDE)), x1 = Math.min(across - 1, Math.floor((Math.max(ax, bx) + r - west) / SIDE)), z0 = Math.max(0, Math.floor((Math.min(az, bz) - r - north) / SIDE)), z1 = Math.min(down - 1, Math.floor((Math.max(az, bz) + r - north) / SIDE));
      for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) for (let n = first[cz * across + cx]; n >= 0; n = next[n]) {
        if (out[n]) continue;
        const x = lamps[n][0] - ax, z = lamps[n][2] - az, t = Math.max(0, Math.min(1, (x * dx + z * dz) / long)), u = x - dx * t, v = z - dz * t;
        if (r > 0 && u * u + v * v < r * r) out[n] = 1;
      }
    }
  }
  return lamps.filter((_, n) => !out[n]);
}

const vertex = /* glsl */ `
  // Sideways, up, and out over the street, before and after the thickness is added.
  attribute vec3 aOff; attribute float aHalf; attribute float aLens; attribute vec3 aAt; attribute vec2 aWay;
  uniform float uScale;
  varying float vLens; varying float vUp; varying float vFade;
  void main() {
    vec4 mv = modelViewMatrix * vec4(aAt, 1.0);
    // Never thinner than a pixel or so, or a post would break into dots.
    vec3 p = position + aOff * max(aHalf, 0.6 * -mv.z / uScale);
    vLens = aLens; vUp = position.y / ${LAMP}.0; vFade = 1.0 - smoothstep(${REACH * 0.5}.0, ${REACH * 0.95}.0, -mv.z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(aAt + vec3(aWay.x * p.z - aWay.y * p.x, p.y, aWay.y * p.z + aWay.x * p.x), 1.0);
  }`;
const fragment = /* glsl */ `
  uniform float uNight;
  varying float vLens; varying float vUp; varying float vFade;
  void main() {
    // Lit by the pavement below and by its own lamp above.
    vec3 c = mix(vec3(0.17, 0.15, 0.14), vec3(0.34, 0.27, 0.20), abs(vUp - 0.45) * 1.8);
    gl_FragColor = vec4(mix(c, vec3(1.0, 0.86, 0.60), vLens), vFade * smoothstep(0.05, 0.3, uNight));
  }`;

/** The side of a square of lamps in meters, and into how many rings the reach is divided. */
const CELL = 200, RINGS = 160, cellOf = (v: number) => Math.floor(v / CELL);

/** The posts of street lamps near the middle of the view, for someone who looks from the air. Whoever roams gets better ones, in `explore/posts.ts`. */
export function buildMasts(lamps: readonly Lamp[], uNight: THREE.IUniform<number>, uScale: THREE.IUniform<number>, small: boolean) {
  const most = small ? 500 : 1500, position: number[] = [], off: number[] = [], half: number[] = [], lens: number[] = [];
  /** A thin box from one spot to another, drawn from its middle line so it can grow thicker. */
  const bar = (a: number[], b: number[], u: number[], v: number[], r: number, l: number) => {
    const corner = (end: number[], i: number) => { const s = [1, 1, -1, -1][i], t = [1, -1, -1, 1][i]; position.push(...end); off.push(...u.map((q, k) => q * s + v[k] * t)); half.push(r); lens.push(l); };
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; corner(a, i); corner(a, j); corner(b, j); corner(a, i); corner(b, j); corner(b, i); }
    for (const i of [0, 1, 2, 0, 2, 3]) corner(b, i);
  };
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  bar([0, -1, -ARM], [0, LAMP + 0.1, -ARM], X, Z, 0.09, 0);
  bar([0, LAMP + 0.1, -ARM], [0, LAMP + 0.1, 0.35], X, Y, 0.07, 0);
  bar([0, LAMP - 0.05, -0.4], [0, LAMP - 0.05, 0.4], X, Y, 0.16, 1);
  const g = new THREE.InstancedBufferGeometry(), at = new THREE.InstancedBufferAttribute(new Float32Array(most * 3), 3), way = new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2);
  for (const [name, a, n] of [["position", position, 3], ["aOff", off, 3], ["aHalf", half, 1], ["aLens", lens, 1]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
  g.setAttribute("aAt", at); g.setAttribute("aWay", way); g.instanceCount = 0;
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: { uNight, uScale }, transparent: true, side: THREE.DoubleSide }));
  mesh.frustumCulled = false; mesh.renderOrder = 10; mesh.visible = false;
  let cx = Infinity, cz = Infinity, cells: Map<number, Lamp[]> | undefined;
  return {
    mesh,
    /** Puts posts around a spot on the ground. `on` is false by day, from high up and while someone roams. */
    follow(x: number, z: number, on: boolean) {
      mesh.visible = on;
      if (!on || Math.hypot(x - cx, z - cz) < AGAIN) return;
      cx = x; cz = z;
      if (!cells) { cells = new Map(); for (const l of lamps) { const k = cellOf(l[0]) * 4096 + cellOf(l[2]), c = cells.get(k); if (c) c.push(l); else cells.set(k, [l]); } }
      // Someone who flies fast asks for this every few frames, so it looks only at squares in reach. Rings of equal width say how far the nearest `most` reach, without sorting.
      const near: Lamp[] = [], ring: number[] = [], rings = new Uint32Array(RINGS);
      for (let i = cellOf(x - REACH); i <= cellOf(x + REACH); i++) for (let j = cellOf(z - REACH); j <= cellOf(z + REACH); j++) for (const l of cells.get(i * 4096 + j) ?? []) {
        const dx = l[0] - x, dz = l[2] - z, r = Math.floor((Math.sqrt(dx * dx + dz * dz) / REACH) * RINGS);
        if (r < RINGS) { near.push(l); ring.push(r); rings[r]++; }
      }
      let last = 0, n = 0;
      for (let sum = 0; last < RINGS && (sum += rings[last]) <= most;) last++;
      for (let i = 0; i < near.length; i++) if (ring[i] < last) { const l = near[i]; at.setXYZ(n, l[0], l[1] - LAMP, l[2]); way.setXY(n++, l[4], l[5]); }
      at.needsUpdate = way.needsUpdate = true; g.instanceCount = n;
    },
  };
}

import * as THREE from "three";
import { sameShape } from "./corners.ts";
import type { Ground } from "./hills.ts";
import { BOX, CRANE, DOWN, ROWS, seedOf, SHIPS, stackOf, UP, YARD } from "./port-kinds.mjs";
import { fog, sunlight } from "./shaders.ts";

/** `yards.json`: `cranes` are [east, north, which way it faces, what it does, paint], `stacks` [east, north of the middle of its first bay, which way it runs, bays, seed] and `ships` [east, north, which way the bow points, size, seed]. `masts` are [east, north] of tall lights. Lengths are in decimeters, and directions in tenths of a degree from the east. */
export type YardFile = { cranes: [number, number, number, number, number][]; stacks: [number, number, number, number, number][]; ships: [number, number, number, number, number][]; masts: [number, number][] };
type Skin = { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> };
type P = [along: number, up: number, side: number];
type Solid = { x: number; z: number; ux: number; uz: number; long: number; wide: number; top: number };

/** What a triangle belongs to, for the shader. */
const PAINT = 0, BOXES = 1, HULL = 2, DECK = 3, HOUSE = 4, LAMP = 5, DARK = 6, FUNNEL = 7, SHED = 8;
/** Ports are drawn in squares this many meters wide, so those out of view cost nothing. */
const SQUARE = 700;
/** Meters from which on a port is too small to see. */
const SEEN = 14000;

/** Collects blocks and beams, each with the part it belongs to. +x is where it faces. */
class Shape {
  position: number[] = []; normal: number[] = []; part: number[] = [];
  quad(what: number, a: P, b: P, c: P, d: P) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], w = c[0] === b[0] && c[1] === b[1] && c[2] === b[2] ? v : [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(n[0], n[1], n[2]) || 1;
    for (const p of [a, b, c, a, c, d]) { this.position.push(...p); this.normal.push(n[0] / l, n[1] / l, n[2] / l); this.part.push(what); }
  }
  block(what: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, top = what) {
    const c = (x: number, y: number, z: number): P => [x, y, z];
    this.quad(what, c(x1, y0, z1), c(x1, y0, z0), c(x1, y1, z0), c(x1, y1, z1)); this.quad(what, c(x0, y0, z0), c(x0, y0, z1), c(x0, y1, z1), c(x0, y1, z0));
    this.quad(what, c(x0, y0, z1), c(x1, y0, z1), c(x1, y1, z1), c(x0, y1, z1)); this.quad(what, c(x1, y0, z0), c(x0, y0, z0), c(x0, y1, z0), c(x1, y1, z0));
    this.quad(top, c(x0, y1, z1), c(x1, y1, z1), c(x1, y1, z0), c(x0, y1, z0));
  }
  /** A square beam between two spots. */
  beam(what: number, a: P, b: P, thick: number) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), s = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), t = new THREE.Vector3().crossVectors(s, d), h = thick / 2;
    const at = (p: P, i: number, j: number): P => [p[0] + (s.x * i + t.x * j) * h, p[1] + (s.y * i + t.y * j) * h, p[2] + (s.z * i + t.z * j) * h], round: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    round.forEach(([i, j], k) => { const [m, n] = round[(k + 1) % 4]; this.quad(what, at(a, i, j), at(b, i, j), at(b, m, n), at(a, m, n)); });
  }
  /** `feet` is how high the feet are, and between which two sides their middle lies: front or back, left or right. They reach down to the ground, each to its own. */
  geometry(feet?: { below: number; x: number; z: number }) {
    const g = new THREE.BufferGeometry(), p = this.position;
    g.setAttribute("aFoot", new THREE.Float32BufferAttribute(Array.from({ length: p.length / 3 }, (_, i) => (feet && p[i * 3 + 1] < feet.below ? (p[i * 3] > feet.x ? 0 : 2) + (p[i * 3 + 2] > feet.z ? 1 : 0) : -1)), 1));
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.normal, 3)); g.setAttribute("aPart", new THREE.Float32BufferAttribute(this.part, 1));
    return g;
  }
}

/** A crane with its rail at the edge of the quay in the origin and the ship toward +x. Its boom is down, or up out of the way of ships. */
export function craneShape(kind: number) {
  const s = new Shape();
  if (kind === YARD) {
    // A crane on rubber tires, over a block and the lane beside it.
    const half = 12.4, wide = 4.2, up = 20;
    for (const x of [-half, half]) { for (const z of [-wide, wide]) { s.beam(PAINT, [x, 1.6, z], [x, up, z], 0.95); s.block(DARK, x - 0.7, x + 0.7, 0, 1.7, z - 1.6, z + 1.6); } s.block(PAINT, x - 0.6, x + 0.6, 2.4, 3.6, -wide, wide); }
    for (const z of [-wide, wide]) s.block(PAINT, -half - 0.6, half + 0.6, up, up + 1.7, z - 0.55, z + 0.55);
    s.block(SHED, 2, 6.5, up + 0.6, up + 3.4, -3, 3); s.block(PAINT, 3, 5, 14.6, 15.1, -5.6, 5.6);
    for (const x of [-half, 0, half]) s.block(LAMP, x - 0.5, x + 0.5, up - 0.4, up, wide + 0.4, wide + 0.9);
    return s.geometry({ below: 2.35, x: 0, z: 0 });
  }
  const { gauge, wide, boom, tip, reach, edge } = CRANE, w = wide / 2 - 1, far = reach + edge;
  for (const z of [-w, w]) {
    s.beam(PAINT, [0, 2.2, z], [0, boom, z], 1.7); s.beam(PAINT, [-gauge, 2.2, z], [-gauge, boom, z], 1.7);
    s.beam(PAINT, [-gauge, 15, z], [0, 15, z], 1.5); s.beam(PAINT, [-gauge, 16, z], [0, boom - 1, z], 0.9);
    s.beam(PAINT, [0, boom, z], [-5, tip, z * 0.35], 1.2); s.beam(PAINT, [-gauge, boom, z], [-5, tip, z * 0.35], 0.8);
    s.block(DARK, -1.1, 1.1, 0, 2.3, z - 3.4, z + 3.4); s.block(DARK, -gauge - 1.1, -gauge + 1.1, 0, 2.3, z - 3.4, z + 3.4);
    s.beam(PAINT, [-gauge - 18, boom + 1.2, z * 0.4], [2, boom + 1.2, z * 0.4], 2.1);
  }
  for (const x of [0, -gauge]) { s.beam(PAINT, [x, 15, -w], [x, 15, w], 1.5); s.beam(PAINT, [x, boom, -w], [x, boom, w], 1.7); s.beam(PAINT, [x, 3.2, -w], [x, 3.2, w], 1.4); }
  s.beam(PAINT, [-5, tip, -w * 0.45], [-5, tip, w * 0.45], 1.6);
  s.block(SHED, -gauge - 14, -gauge + 1, boom + 2.4, boom + 8.4, -4.6, 4.6);
  s.beam(PAINT, [-gauge - 16, boom + 2, 0], [-5, tip, 0], 0.5);
  // The boom turns on a hinge just outside the front legs.
  const turn = kind === UP ? (80 * Math.PI) / 180 : 0, on = (d: number, up: number, z: number): P => [2 + d * Math.cos(turn) - up * Math.sin(turn), boom + 1.2 + d * Math.sin(turn) + up * Math.cos(turn), z], long = far - 2;
  for (const z of [-w * 0.4, w * 0.4]) { s.beam(PAINT, on(0, 0, z), on(long, 0, z), 2); if (kind === DOWN) for (const d of [0.48, 0.93]) s.beam(PAINT, [-5, tip, z * 0.9], on(long * d, 1, z), 0.45); }
  for (const d of [0.25, 0.5, 0.75, 1]) s.beam(PAINT, on(long * d, 0, -w * 0.4), on(long * d, 0, w * 0.4), 1);
  for (const d of [0.12, 0.35, 0.6, 0.85, 1]) for (const z of [-w * 0.4 - 1.2, w * 0.4 + 1.2]) { const [x, y] = on(long * d, -1, z); s.block(LAMP, x - 0.45, x + 0.45, y - 0.4, y + 0.1, z - 0.35, z + 0.35); }
  if (kind === DOWN) {
    // The trolley, the driver's cabin, and the frame that holds a container.
    const x = 2 + long * 0.42; s.block(DARK, x - 3, x + 3, boom - 0.4, boom + 0.6, -3.6, 3.6); s.block(HOUSE, x - 6.5, x - 3.4, boom - 3.4, boom - 0.4, -1.4, 1.4);
    for (const z of [-2.6, 2.6]) s.beam(DARK, [x, boom, z], [x, 31, z], 0.16);
    s.block(PAINT, x - 1.2, x + 1.2, 30.4, 31, -6.1, 6.1);
  }
  return s.geometry({ below: 2.35, x: -gauge / 2, z: 0 });
}

/** A tall light with a ring of lamps, 32 m high. */
export function mastShape() {
  const s = new Shape();
  s.beam(SHED, [0, 0, 0], [0, 31, 0], 0.6); s.block(DARK, -1.3, 1.3, 30.6, 31, -1.3, 1.3);
  for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) s.block(LAMP, x - 0.7, x + 0.7, 30.2, 31.2, z - 0.7, z + 0.7);
  return s.geometry();
}

/** A container ship at its real size, with the bow toward +x and the water at 0. */
export function shipShape(size: number) {
  const { long, wide, deck, high, bridge } = SHIPS[size], s = new Shape(), h = long / 2, half = wide / 2;
  const cuts = ([[-1, 0.86, 0.5, 1], [-0.93, 1, 0.86, 1], [0.6, 1, 1, 1], [0.78, 0.86, 0.62, 1.05], [0.92, 0.48, 0.2, 1.18], [1, 0.05, 0.02, 1.3]] as const).map(([x, a, b, up]) => ({ x: x * h, top: half * a, low: half * b, up: deck * up }));
  cuts.slice(1).forEach((b, i) => {
    const a = cuts[i], lean = (c: typeof a) => (c.x > h * 0.9 ? long * 0.022 : 0);
    s.quad(HULL, [a.x - lean(a), -9, a.low], [b.x - lean(b), -9, b.low], [b.x, b.up, b.top], [a.x, a.up, a.top]);
    s.quad(HULL, [b.x - lean(b), -9, -b.low], [a.x - lean(a), -9, -a.low], [a.x, a.up, -a.top], [b.x, b.up, -b.top]);
    s.quad(DECK, [a.x, a.up, a.top], [b.x, b.up, b.top], [b.x, b.up, -b.top], [a.x, a.up, -a.top]);
  });
  const e = cuts[0]; s.quad(HULL, [e.x, -9, -e.low], [e.x, -9, e.low], [e.x, e.up, e.top], [e.x, e.up, -e.top]);
  // The bridge stands above the containers, so the captain sees over them. On the largest ships the engine and its funnel are farther back.
  const at = -h + long * bridge, thick = Math.min(14, long * 0.05), top = deck + high * BOX.high + 7, split = bridge > 0.4, funnel = split ? -h + long * 0.3 : at - thick * 0.9;
  s.block(HOUSE, at - thick / 2, at + thick / 2, deck, top, -half * 0.72, half * 0.72); s.block(HOUSE, at - thick * 0.35, at + thick * 0.45, top - 0.2, top + 3.2, -half, half); s.beam(PAINT, [at, top + 3, 0], [at, top + 12, 0], 0.9);
  s.block(FUNNEL, funnel - thick * 0.3, funnel + thick * 0.3, deck, top + (split ? 1 : -1), -half * 0.22, half * 0.22); s.beam(PAINT, [h * 0.95, deck * 1.2, 0], [h * 0.95, deck * 1.2 + 13, 0], 0.7);
  for (const z of [-half * 0.9, half * 0.9]) s.block(LAMP, at + thick * 0.45, at + thick * 0.45 + 0.4, top + 0.4, top + 1.2, z - 0.7, z + 0.7);
  // The containers, bay by bay. Each half of a bay has its own height.
  const bay = BOX.long + 1.8, across = Math.floor((wide - 0.6) / BOX.wide), left = (-across * BOX.wide) / 2, mid = Math.floor(across / 2);
  for (let x = -h * 0.93, k = 0; x + BOX.long < h * 0.8; x += bay, k++) {
    if (x < at + thick / 2 + 1 && x + BOX.long > at - thick / 2 - 1) continue;
    if (x < funnel + thick * 0.3 + 1 && x + BOX.long > funnel - thick * 0.3 - 1) continue;
    const less = x > h * 0.55 ? 2 : 0, slim = x > h * 0.62 ? 2 : 0;
    [[left + slim * BOX.wide, left + mid * BOX.wide], [left + mid * BOX.wide, left + (across - slim) * BOX.wide]].forEach(([z0, z1], j) => { const n = Math.max(1, high - less - Math.floor(seedOf(size + 3, k, j) * 3.4)); s.block(BOXES, x, x + BOX.long, deck + 0.4, deck + 0.4 + n * BOX.high, z0, z1); });
  }
  return s.geometry();
}

const vertex = /* glsl */ `
  attribute float aPart; attribute vec4 aOwn; attribute float aFoot; attribute vec4 aFeet;
  varying vec3 vPos; varying vec3 vN; varying vec3 vAt; varying vec3 vSide; flat varying float vPart; flat varying vec2 vOwn; varying float vDist;
  void main() {
    // Stacks share one box, which is as high as its containers. aOwn: seed, paint, height, and where its bay is in the block.
    vec3 p = position; p.y *= aOwn.z;
    // A quay slopes to the water on our map, so every foot reaches down to its own ground.
    if (aFoot > -0.5) p.y -= aFeet[int(aFoot + 0.5)];
    vec4 at = instanceMatrix * vec4(p, 1.0);
    vPos = at.xyz; vN = mat3(instanceMatrix) * normal; vSide = normal; vAt = p + vec3(aOwn.w, 0.0, 0.0); vPart = aPart; vOwn = aOwn.xy;
    vec4 mv = modelViewMatrix * at; vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }
`;
const fragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm; uniform float uShip;
  varying vec3 vPos; varying vec3 vN; varying vec3 vAt; varying vec3 vSide; flat varying float vPart; flat varying vec2 vOwn; varying float vDist;
  float dice(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  /** The usual colors of containers, faded by sun and salt: mostly rust, slate blue, gray and white, and a few that are green, orange or yellow. */
  vec3 painted(float d) {
    return d < 0.28 ? vec3(0.41, 0.24, 0.20) : d < 0.44 ? vec3(0.23, 0.30, 0.40) : d < 0.62 ? vec3(0.54, 0.55, 0.54) : d < 0.76 ? vec3(0.73, 0.73, 0.70) : d < 0.85 ? vec3(0.23, 0.26, 0.30) : d < 0.92 ? vec3(0.27, 0.37, 0.32) : d < 0.975 ? vec3(0.55, 0.38, 0.26) : vec3(0.61, 0.54, 0.36);
  }
  vec3 boxes(vec3 n) {
    vec3 size = vec3(${(BOX.long / 2).toFixed(3)}, ${BOX.high.toFixed(3)}, ${BOX.wide.toFixed(3)});
    vec3 q = vAt - vSide * 0.3; q.y -= uShip; vec3 cell = floor(q / size);
    // Most are 40 feet long, which is two of 20.
    float pair = floor(cell.x / 2.0), two = step(0.24, dice(vec3(pair + 7.0, cell.yz) + vOwn.x * 91.0)); vec3 own = vec3(mix(cell.x, pair * 2.0, two), cell.yz);
    float d = dice(own + vOwn.x * 57.0); vec3 c = painted(d) * (0.98 + 0.24 * dice(own + 11.0));
    // From far away the colors run together.
    c = mix(c, vec3(0.49, 0.47, 0.45), 0.35 * smoothstep(250.0, 1400.0, vDist));
    vec3 f = q / size - cell; float along = mix(f.x, (f.x + mod(cell.x, 2.0)) * 0.5, two), wide = size.x * (1.0 + two), close = 1.0 - smoothstep(70.0, 240.0, vDist);
    // The gaps between them, and the folds of the steel up close.
    vec3 e = vec3(min(along, 1.0 - along) * wide, min(f.y, 1.0 - f.y) * size.y, min(f.z, 1.0 - f.z) * size.z) + abs(vSide) * 9.0;
    float soft = 0.05 + vDist * 0.0012, gap = smoothstep(0.02, 0.09 + soft, min(e.x, min(e.y, e.z)));
    c *= mix(mix(0.42, 0.84, smoothstep(150.0, 900.0, vDist)), 1.0, gap);
    float fold = abs(vSide.x) > 0.5 ? f.z * 9.0 : along * wide * 3.6; c *= 1.0 - 0.16 * close * step(0.5, fract(fold)) * (1.0 - abs(vSide.y) * 0.5);
    return c;
  }
  void main() {
    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), c;
    vec3 paint = vOwn.y < 0.26 ? vec3(0.20, 0.34, 0.53) : vOwn.y < 0.5 ? vec3(0.60, 0.22, 0.17) : vOwn.y < 0.78 ? vec3(0.80, 0.81, 0.79) : vOwn.y < 0.9 ? vec3(0.78, 0.53, 0.22) : vec3(0.28, 0.47, 0.42);
    vec3 hull = vOwn.x < 0.3 ? vec3(0.10, 0.14, 0.22) : vOwn.x < 0.5 ? vec3(0.13, 0.33, 0.52) : vOwn.x < 0.66 ? vec3(0.16, 0.36, 0.30) : vOwn.x < 0.82 ? vec3(0.46, 0.14, 0.12) : vec3(0.58, 0.34, 0.20);
    if (vPart < 0.5) c = paint;
    else if (vPart < 1.5) c = boxes(n);
    else if (vPart < 2.5) c = vAt.y < 1.6 ? vec3(0.42, 0.15, 0.12) : hull;
    else if (vPart < 3.5) c = vec3(0.38, 0.24, 0.20);
    else if (vPart < 4.5) c = vec3(0.86, 0.86, 0.83);
    else if (vPart < 5.5) c = vec3(0.80, 0.80, 0.76);
    else if (vPart < 6.5) c = vec3(0.17, 0.18, 0.20);
    else if (vPart < 7.5) c = hull * 1.15;
    else c = mix(vec3(0.80, 0.80, 0.77), paint, 0.12);
    float pane = 0.0;
    if (vPart > 3.5 && vPart < 4.5 && abs(vSide.y) < 0.5) { float a = abs(vSide.x) > 0.5 ? vAt.z : vAt.x; pane = step(0.4, fract(vAt.y / 2.9)) * step(fract(vAt.y / 2.9), 0.78) * step(0.3, fract(a / 1.9)); pane *= 1.0 - smoothstep(300.0, 900.0, vDist); c = mix(c, vec3(0.16, 0.20, 0.24), pane); }
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.75 * max(n.y, 0.0));
    float sun = 1.0;
    #ifdef PHOTO
    sun = reached(vPos + vec3(0.0, 0.6, 0.0), n);
    #endif
    c *= mix(1.0, clamp(dot(n, uSun) / uSun.y, 0.42, 1.3), 0.7 * (1.0 - uStorm * 0.6));
    vec3 day = c;
    c = mix(c, vec3(0.13, 0.16, 0.24), uDark * (1.0 - uStorm * 0.8) * (1.0 - sun)) * uGround;
    // A port works all night under tall lights.
    c += uNight * day * vec3(0.50, 0.43, 0.32) * (vPart > 1.5 && vPart < 2.5 ? 0.35 : 0.55 + 0.45 * max(n.y, 0.0));
    c += uNight * pane * step(0.45, dice(floor(vAt / vec3(1.9, 2.9, 1.9)) + vOwn.x * 31.0)) * vec3(0.75, 0.60, 0.36);
    if (vPart > 4.5 && vPart < 5.5) c = mix(c, vec3(1.0, 0.92, 0.74), uNight);
    gl_FragColor = vec4(haze(c, vDist, vPos), 1.0);
  }
`;

/** The light under a mast, on the ground after dark. */
const POOL = 62;
const poolVertex = /* glsl */ `
  varying float vFar; varying vec3 vPos; varying float vDist;
  void main() { vFar = length(position.xz) / ${POOL.toFixed(1)}; vec4 at = instanceMatrix * vec4(position, 1.0); vPos = at.xyz; vec4 mv = modelViewMatrix * at; vDist = -mv.z; gl_Position = projectionMatrix * mv; }
`;
const poolFragment = /* glsl */ `
  ${fog}
  varying float vFar; varying vec3 vPos; varying float vDist;
  void main() {
    if (uNight < 0.02) discard;
    float much = pow(max(1.0 - vFar, 0.0), 1.7) * uNight * (1.0 - smoothstep(uFar * 0.4, uFar, vDist));
    gl_FragColor = vec4(vec3(0.62, 0.50, 0.33) * much, 1.0);
  }
`;

export type PortFooting = ReturnType<typeof portFooting>;
/** What people land on and bump into in a port: containers, the legs of cranes, light masts and ships. Like buildings, they hold whoever comes down on top of them and stop everybody else. */
export function portFooting(solids: Solid[]) {
  const CELL = 64, REACH = 2, cells = new Map<string, Solid[]>();
  for (const s of solids) {
    const r = Math.abs(s.long * s.ux) + Math.abs(s.wide * s.uz) + REACH, q = Math.abs(s.long * s.uz) + Math.abs(s.wide * s.ux) + REACH;
    for (let i = Math.floor((s.x - r) / CELL); i <= Math.floor((s.x + r) / CELL); i++) for (let j = Math.floor((s.z - q) / CELL); j <= Math.floor((s.z + q) / CELL); j++) { const k = `${i},${j}`, l = cells.get(k); if (l) l.push(s); else cells.set(k, [s]); }
  }
  const near = (x: number, z: number) => cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? [];
  const along = (s: Solid, x: number, z: number) => (x - s.x) * s.ux + (z - s.z) * s.uz, aside = (s: Solid, x: number, z: number) => (z - s.z) * s.ux - (x - s.x) * s.uz;
  const over = (s: Solid, x: number, z: number) => Math.abs(along(s, x, z)) <= s.long && Math.abs(aside(s, x, z)) <= s.wide;
  return {
    /** The highest top under someone at this height, who can step up this far, or -Infinity. */
    deck(x: number, y: number, z: number, step: number) {
      let up = -Infinity;
      for (const s of near(x, z)) if (s.top > up && s.top <= y + step && over(s, x, z)) up = s.top;
      return up;
    },
    /** Moves a round body out of everything that is too high to step on. */
    push(p: { x: number; y: number; z: number }, radius: number, step: number) {
      let touched = false;
      for (let round = 0; round < 3; round++) {
        let moved = false;
        for (const s of near(p.x, p.z)) {
          if (s.top <= p.y + step) continue;
          const a = along(s, p.x, p.z), b = aside(s, p.x, p.z), da = Math.abs(a) - s.long, db = Math.abs(b) - s.wide;
          if (da >= radius || db >= radius) continue;
          let to: [number, number];
          if (da > 0 || db > 0) {
            const ox = Math.max(0, da), oz = Math.max(0, db), far = Math.hypot(ox, oz);
            if (far >= radius) continue;
            to = [a + (Math.sign(a) * ox * (radius - far)) / far, b + (Math.sign(b) * oz * (radius - far)) / far];
          } else {
            // Out by the nearest side with nothing behind it, because containers stand against each other.
            const ways = ([[s.long + radius, b], [-s.long - radius, b], [a, s.wide + radius], [a, -s.wide - radius]] as [number, number][]).sort((m, n) => Math.hypot(m[0] - a, m[1] - b) - Math.hypot(n[0] - a, n[1] - b));
            to = ways.find(([m, n]) => { const x = s.x + s.ux * m - s.uz * n, z = s.z + s.uz * m + s.ux * n; return !near(x, z).some((o) => o.top > p.y + step && over(o, x, z)); }) ?? ways[0];
          }
          p.x = s.x + s.ux * to[0] - s.uz * to[1]; p.z = s.z + s.uz * to[0] + s.ux * to[1];
          moved = touched = true;
        }
        if (!moved) break;
      }
      return touched;
    },
  };
}

/** Draws the cranes, containers and ships of a port. All of one kind in a square are drawn together. */
export function buildPorts(file: YardFile, ground: Ground, skin: Skin) {
  const group = new THREE.Group(), disposable: { dispose(): void }[] = [], solids: Solid[] = [], seat = new THREE.Object3D();
  const paintOf = (deck: number) => { const m = new THREE.ShaderMaterial({ defines: skin.defines, uniforms: { ...skin.uniforms, uShip: { value: deck } }, vertexShader: vertex, fragmentShader: fragment, side: THREE.DoubleSide }); disposable.push(m); return m; };
  type Lot = { at: [x: number, y: number, z: number, turn: number]; own: [number, number, number, number]; feet?: number[] };
  const lots = new Map<string, Lot[]>(), add = (what: string, lot: Lot) => { const k = `${what},${Math.floor(lot.at[0] / SQUARE)},${Math.floor(lot.at[2] / SQUARE)}`, l = lots.get(k); if (l) l.push(lot); else lots.set(k, [lot]); };
  const facing = (turn: number) => { const a = (turn * Math.PI) / 1800; return { a, ux: Math.cos(a), uz: -Math.sin(a) }; };
  for (const [e, n, turn, kind, paint] of file.cranes) {
    const x = e / 10, z = -n / 10, { a, ux, uz } = facing(turn), [xs, w, r, foot] = kind === YARD ? [[12.4, -12.4], 4.2, 0.8, 1.6] : [[0, -CRANE.gauge], CRANE.wide / 2 - 1, 1.2, 3.4];
    // It stands level on the highest ground under it.
    const under = xs.flatMap((d) => [-w, w].map((s) => [-foot, 0, foot].map((f) => ground(x + ux * d - uz * (s + f), z + uz * d + ux * (s + f))))), y = Math.max(ground(x, z), ground(x - ux * 15, z - uz * 15), ...under.map((l) => l[1]));
    add(`crane${kind}`, { at: [x, y, z, a], own: [paint / 100, paint / 100, 1, 0], feet: under.map((l) => Math.max(0, y - Math.min(...l))) });
    for (const d of xs) for (const s of [-w, w]) solids.push({ x: x + ux * d - uz * s, z: z + uz * d + ux * s, ux, uz, long: r, wide: r, top: y + (kind === YARD ? 20 : CRANE.boom) });
  }
  const half = (ROWS * BOX.wide) / 4;
  for (const [e, n, turn, bays, seed] of file.stacks) {
    const { a, ux, uz } = facing(turn);
    for (let b = 0; b < bays; b++) for (const s of [-1, 1]) {
      const high = stackOf(0.55 * seedOf(seed, b, s + 2) + 0.45 * seedOf(seed, Math.floor(b / 4), 9));
      if (!high) continue;
      const x = e / 10 + ux * b * BOX.long - uz * s * half, z = -n / 10 + uz * b * BOX.long + ux * s * half, y = ground(x, z);
      add("stack", { at: [x, y, z, a], own: [((seed + s * 77) % 997) / 997, 0, high * BOX.high, b * BOX.long], feet: [0.5, -0.5].flatMap((d) => [-half, half].map((w) => Math.max(0, y - ground(x + ux * BOX.long * d - uz * w, z + uz * BOX.long * d + ux * w)))) });
      solids.push({ x, z, ux, uz, long: BOX.long / 2, wide: half, top: y + high * BOX.high });
    }
  }
  for (const [e, n, turn, size, seed] of file.ships) {
    const x = e / 10, z = -n / 10, { a, ux, uz } = facing(turn), { long, wide, deck } = SHIPS[size], under = [-0.45, -0.25, 0, 0.25, 0.45].map((d) => ground(x + ux * long * d, z + uz * long * d)).sort((a, b) => a - b), y = under[2];
    // The map's water isn't level. Where it climbs higher than the deck of a ship, no ship could lie.
    if (under[4] - y > deck * 0.6 || y - under[0] > 8.5) continue;
    add(`ship${size}`, { at: [x, y, z, a], own: [(seed % 997) / 997, 0.6, 1, 0] });
    solids.push({ x: x - ux * long * 0.08, z: z - uz * long * 0.08, ux, uz, long: long * 0.41, wide: wide / 2, top: y + deck });
  }
  for (const [e, n] of file.masts) { const x = e / 10, z = -n / 10, y = ground(x, z); add("mast", { at: [x, y, z, 0], own: [0, 0.6, 1, 0] }); solids.push({ x, z, ux: 1, uz: 0, long: 0.5, wide: 0.5, top: y + 32 }); }
  const box = new Shape(); box.block(BOXES, 0, BOX.long, 0, 1, 0, half * 2);
  const boxShape = box.geometry({ below: 0.01, x: BOX.long / 2, z: half }), shapes = new Map<string, [THREE.BufferGeometry, THREE.Material]>(), steel = paintOf(0);
  const pools = new THREE.CircleGeometry(POOL, 28).rotateX(-Math.PI / 2), glow = new THREE.ShaderMaterial({ defines: skin.defines, uniforms: skin.uniforms, vertexShader: poolVertex, fragmentShader: poolFragment, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  disposable.push(pools, glow);
  disposable.push(boxShape);
  for (const [key, list] of lots) {
    const what = key.split(",")[0];
    let made = shapes.get(what);
    if (!made) { made = what === "stack" ? [boxShape, steel] : what.startsWith("ship") ? [shipShape(Number(what.slice(4))), paintOf(SHIPS[Number(what.slice(4))].deck + 0.4)] : what === "mast" ? [mastShape(), steel] : [craneShape(Number(what.slice(5))), steel]; shapes.set(what, made); disposable.push(made[0]); }
    const g = sameShape(made[0]).setAttribute("aOwn", new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => l.own)), 4)).setAttribute("aFeet", new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((l) => l.feet ?? [0, 0, 0, 0])), 4)), mesh = new THREE.InstancedMesh(g, made[1], list.length);
    list.forEach(({ at: [x, y, z, a] }, i) => {
      seat.position.set(x, y, z); seat.rotation.set(0, a, 0);
      // A stack is placed by its middle, and its box starts at a corner.
      if (what === "stack") { const c = Math.cos(a), s = -Math.sin(a); seat.position.set(x - (c * BOX.long) / 2 + s * half, y, z - (s * BOX.long) / 2 - c * half); }
      seat.updateMatrix(); mesh.setMatrixAt(i, seat.matrix);
    });
    // The height of a stack and how far feet reach down are in the shader, so the bounds need room.
    mesh.computeBoundingSphere(); if (mesh.boundingSphere) mesh.boundingSphere.radius += (what === "stack" ? 16 : 0) + list.reduce((m, l) => Math.max(m, ...(l.feet ?? [])), 0);
    mesh.renderOrder = 11; disposable.push(g, mesh); group.add(mesh);
    if (what === "mast") { const pool = new THREE.InstancedMesh(pools, glow, list.length); list.forEach(({ at: [x, y, z] }, i) => { seat.position.set(x, y + 0.7, z); seat.rotation.set(0, 0, 0); seat.updateMatrix(); pool.setMatrixAt(i, seat.matrix); }); pool.computeBoundingSphere(); pool.renderOrder = 10; disposable.push(pool); group.add(pool); }
  }
  return {
    group, footing: portFooting(solids),
    /** Leaves out what is too small to see from far away. */
    follow(distance: number) { group.visible = distance < SEEN; },
    dispose() { group.removeFromParent(); for (const d of disposable) d.dispose(); },
  };
}

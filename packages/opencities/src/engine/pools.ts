import * as THREE from "three";
import { FALLS, FLOORS, WADE } from "./pool-kinds.mjs";
import { fallFragmentShader, fallVertexShader, sprayFragment, sprayVertex, stoneFragment, stoneVertex, waterFragment, waterVertex } from "./pool-shaders.ts";
import { ripplesOf } from "./ripples.ts";

type LatLon = [lat: number, lon: number];
/** Water with one level. Heights are in meters, and `up` is how high its floor lies above the ground around the pool. `rim` is how far its stone edge stands out of the water. */
export type Basin = { ring: LatLon[]; depth: number; up?: number; rim?: number; floor?: keyof typeof FLOORS; /** Another color for the floor. */ paint?: string };
/** A flat or sloping piece of stone, wood or grass: a seat, a step, a terrace or a bank. `top` is its height above the ground around the pool, the same everywhere or one for each corner. */
export type Stone = { ring: LatLon[]; top: number | number[]; base?: number; paint?: string; wood?: boolean; grass?: boolean };
/** A jet of water: where it starts, how high it rises above that, how far away it lands, and in which direction, in degrees clockwise from north. The last number is how high it starts above the ground around the pool. */
export type Jet = [lat: number, lon: number, high: number, reach?: number, toward?: number, up?: number];
export type Pool = { id: string; name?: string; basins: Basin[]; stones?: Stone[]; jets?: Jet[]; /** Water that falls over a step, from one end of the step to the other. */ falls?: { from: LatLon; to: LatLon; top: number; low: number }[] };
export type PoolFile = { source: string; license?: string; read: string; pools: Pool[] };
export type Wader = { id: string; x: number; y: number; z: number; /** Half as wide as the hole they make in the water. */ r: number; tall: number; air: boolean };
type Skin = { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> };
type Point = { x: number; z: number };

/** How wide the stone edge of a pool is, and how high people step up without a jump. */
const EDGE = 0.35, STEP = 0.8;
const G = 9.8;

const inside = (x: number, z: number, ring: Point[]) => { let yes = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) yes = !yes; } return yes; };
const area = (ring: Point[]) => ring.reduce((s, a, i) => { const b = ring[(i + 1) % ring.length]; return s + a.x * b.z - b.x * a.z; }, 0) / 2;
/** The same outline, so many meters farther out. Its corners stay in order. */
export function wider(ring: Point[], by: number): Point[] {
  const n = ring.length;
  return ring.map((p, i) => {
    const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n], la = Math.hypot(p.x - a.x, p.z - a.z) || 1, lb = Math.hypot(b.x - p.x, b.z - p.z) || 1;
    const ax = (p.z - a.z) / la, az = -(p.x - a.x) / la, bx = (b.z - p.z) / lb, bz = -(b.x - p.x) / lb, more = by / Math.max(0.35, 1 + ax * bx + az * bz);
    return { x: p.x + (ax + bx) * more, z: p.z + (az + bz) * more };
  });
}
/** How a jet that rises `high` meters and lands `reach` meters away starts, and how long it flies until it is `drop` meters below its start. */
export function thrown(high: number, reach = 0, toward = 0, drop = 0) {
  const up = Math.sqrt(2 * G * high), time = (up + Math.sqrt(up * up + 2 * G * drop)) / G, turn = (toward * Math.PI) / 180;
  return { x: (Math.sin(turn) * reach) / time, y: up, z: (-Math.cos(turn) * reach) / time, time };
}

type Laid = {
  box: [x0: number, z0: number, x1: number, z1: number]; level: number; way: number;
  basins: { ring: Point[]; outer: Point[]; box: [number, number, number, number]; floor: number; surface: number; rim: number; depth: number; kind: number; paint: string }[];
  stones: { ring: Point[]; box: [number, number, number, number]; tops: number[]; faces: number[][]; base: number; paint: string; kind: number }[];
  jets: { x: number; y: number; z: number; way: ReturnType<typeof thrown>; to: Point }[];
  falls: { a: Point; b: Point; top: number; low: number }[];
};
const KINDS = Object.keys(FLOORS);
const boxOf = (ring: Point[]): [number, number, number, number] => [Math.min(...ring.map((p) => p.x)), Math.min(...ring.map((p) => p.z)), Math.max(...ring.map((p) => p.x)), Math.max(...ring.map((p) => p.z))];
const within = (b: [number, number, number, number], x: number, z: number, more = 0) => x > b[0] - more && z > b[1] - more && x < b[2] + more && z < b[3] + more;

/** Puts the pools of a file on the map. `spot` turns a latitude and longitude into meters east and south. A pool lies on the highest ground under it, so the land never pokes through its floor. */
export function lay(pools: Pool[], spot: (a: LatLon) => [number, number], ground: (x: number, z: number) => number): Laid[] {
  const at = (a: LatLon): Point => { const [x, z] = spot(a); return { x, z }; };
  // One order for every outline, so walls know which side is out.
  const ringOf = (list: LatLon[]) => { const ring = list.map(at); return { ring, turned: area(ring) < 0 }; };
  const out: Laid[] = [];
  for (const p of pools) {
    let high = -Infinity, low = Infinity;
    const look = (x: number, z: number) => { const y = ground(x, z); high = Math.max(high, y); low = Math.min(low, y); };
    const basins = p.basins.map((b) => {
      const { ring, turned } = ringOf(b.ring);
      if (turned) ring.reverse();
      const box = boxOf(ring), step = Math.max(2, Math.max(box[2] - box[0], box[3] - box[1]) / 40);
      for (const q of ring) look(q.x, q.z);
      for (let x = box[0]; x <= box[2]; x += step) for (let z = box[1]; z <= box[3]; z += step) if (inside(x, z, ring)) look(x, z);
      return { b, ring, box };
    });
    if (high - low > FALLS) continue;
    const level = high + 0.03, main = basins[0].ring;
    let long = 0, way = 0;
    main.forEach((q, i) => { const r = main[(i + 1) % main.length], l = Math.hypot(r.x - q.x, r.z - q.z); if (l > long) { long = l; way = Math.atan2(r.z - q.z, r.x - q.x); } });
    const laid: Laid = { box: [Infinity, Infinity, -Infinity, -Infinity], level, way, basins: basins.map(({ b, ring, box }) => { const floor = level + (b.up ?? 0), kind = Math.max(0, KINDS.indexOf(b.floor ?? "stone")); return { ring, outer: wider(ring, EDGE), box, floor, surface: floor + b.depth, rim: floor + b.depth + (b.rim ?? 0.1), depth: b.depth, kind, paint: b.paint ?? FLOORS[KINDS[kind] as keyof typeof FLOORS] }; }), stones: [], jets: [], falls: [] };
    for (const s of p.stones ?? []) {
      const { ring, turned } = ringOf(s.ring), tops = Array.isArray(s.top) ? [...s.top] : ring.map(() => s.top as number);
      if (turned) { ring.reverse(); tops.reverse(); }
      laid.stones.push({ ring, box: boxOf(ring), tops: tops.map((t) => level + t), faces: THREE.ShapeUtils.triangulateShape(ring.map((q) => new THREE.Vector2(q.x, q.z)), []), base: level + (s.base ?? -0.6), paint: s.paint ?? (s.grass ? "#647b4c" : "#c9c1b2"), kind: s.wood ? 4 : s.grass ? 5 : 0 });
    }
    for (const [lat, lon, top, reach, toward, up] of p.jets ?? []) {
      const from = at([lat, lon]), under = laid.basins.find((b) => inside(from.x, from.z, b.ring)), y = up !== undefined ? level + up : under ? under.surface : level;
      let way = thrown(top, reach, toward);
      const to = { x: from.x + way.x * way.time, z: from.z + way.z * way.time }, land = laid.basins.find((b) => inside(to.x, to.z, b.ring));
      if (land && land.surface < y) way = thrown(top, reach, toward, y - land.surface);
      laid.jets.push({ x: from.x, y, z: from.z, way, to: { x: from.x + way.x * way.time, z: from.z + way.z * way.time } });
    }
    for (const f of p.falls ?? []) laid.falls.push({ a: at(f.from), b: at(f.to), top: level + f.top, low: level + f.low });
    for (const [x0, z0, x1, z1] of [...laid.basins.map((b) => boxOf(b.outer)), ...laid.stones.map((s) => s.box)]) { const b = laid.box; b[0] = Math.min(b[0], x0); b[1] = Math.min(b[1], z0); b[2] = Math.max(b[2], x1); b[3] = Math.max(b[3], z1); }
    out.push(laid);
  }
  return out;
}
/** The height of a stone at a spot, or null beside it. */
function topOf({ ring, tops, faces, box }: Laid["stones"][number], x: number, z: number) {
  if (!within(box, x, z)) return null;
  for (const [i, j, k] of faces) {
    const a = ring[i], b = ring[j], c = ring[k], all = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    if (!all) continue;
    const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / all, v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / all;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) return tops[i] * u + tops[j] * v + tops[k] * (1 - u - v);
  }
  return null;
}
/** What the pools put under someone's feet at a spot: a floor under water, an edge or a stone. `y` is where their feet are now, so nobody is lifted onto something too high for a step. */
export function floorOf(laid: Laid[], x: number, y: number, z: number): number | null {
  let best: number | null = null;
  for (const p of laid) if (within(p.box, x, z)) {
    for (const b of p.basins) {
      if (!within(b.box, x, z, EDGE)) continue;
      const wet = inside(x, z, b.ring), h = wet ? b.floor : inside(x, z, b.outer) ? b.rim : null;
      // Someone who steps into water too deep to wade swims at its top, as on a river.
      const at = wet && b.depth > WADE ? b.surface - 0.05 : h;
      if (at !== null && at <= y + STEP && (best === null || at > best)) best = at;
    }
    for (const s of p.stones) { const h = topOf(s, x, z); if (h !== null && h <= y + STEP && (best === null || h > best)) best = h; }
  }
  return best;
}
/** The water at a spot: how deep it is and how high it stands. Null on dry land, and where a stone stands out of it. */
export function waterOf(laid: Laid[], x: number, z: number): { depth: number; surface: number } | null {
  for (const p of laid) if (within(p.box, x, z)) for (const b of p.basins) if (within(b.box, x, z) && inside(x, z, b.ring)) return p.stones.some((s) => { const h = topOf(s, x, z); return h !== null && h > b.surface; }) ? null : { depth: b.depth, surface: b.surface };
  return null;
}

class Shape {
  position: number[] = []; normal: number[] = []; about: number[] = []; paint: number[] = []; deep: number[] = []; index: number[] = [];
  way: number;
  constructor(way: number) { this.way = way; }
  corner(x: number, y: number, z: number, n: number[], kind: number, paint: THREE.Color, deep = 0, about?: [number, number]) {
    const c = Math.cos(this.way), s = Math.sin(this.way);
    this.position.push(x, y, z); this.normal.push(...n); this.about.push(...(about ?? [x * c + z * s, z * c - x * s]), kind); this.paint.push(paint.r, paint.g, paint.b); this.deep.push(deep);
    return this.deep.length - 1;
  }
  /** Walls below an outline. `tops` is one height or one for each corner. */
  wall(ring: Point[], tops: number | number[], low: number | ((p: Point) => number), out: 1 | -1, kind: number, paint: THREE.Color, water = -Infinity) {
    let run = 0;
    ring.forEach((a, i) => {
      const j = (i + 1) % ring.length, b = ring[j], l = Math.hypot(b.x - a.x, b.z - a.z); if (l < 0.01) return;
      const n = [((b.z - a.z) / l) * out, 0, (-(b.x - a.x) / l) * out], ta = typeof tops === "number" ? tops : tops[i], tb = typeof tops === "number" ? tops : tops[j], la = typeof low === "number" ? low : low(a), lb = typeof low === "number" ? low : low(b);
      const deep = (y: number) => Math.max(0, water - y), [p, q, r, s] = [[a, ta, run], [b, tb, run + l], [b, lb, run + l], [a, la, run]].map(([at, y, u]) => this.corner((at as Point).x, y as number, (at as Point).z, n, kind, paint, deep(y as number), [u as number, y as number]));
      this.index.push(p, q, r, p, r, s); run += l;
    });
  }
  done(into: THREE.Group, material: THREE.Material, order: number) {
    if (!this.index.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.position, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.normal, 3)); g.setAttribute("aAbout", new THREE.Float32BufferAttribute(this.about, 3)); g.setAttribute("aPaint", new THREE.Float32BufferAttribute(this.paint, 3)); g.setAttribute("aDeep", new THREE.Float32BufferAttribute(this.deep, 1));
    g.setIndex(this.index); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, material); m.renderOrder = order; into.add(m);
  }
}

export type Pools = ReturnType<typeof buildPools>;
/** Draws the pools of a place, and moves their water. The water near whoever wades is worked out wave by wave, see ripples.ts. Everywhere else, small waves are drawn by the graphics card alone. */
export function buildPools(file: PoolFile, spot: (a: LatLon) => [number, number], ground: (x: number, z: number) => number, skin: Skin, small: boolean, still = false) {
  const laid = lay(file.pools, spot, ground), group = new THREE.Group(), jets = laid.flatMap((p) => p.jets.map((j) => ({ ...j, lit: 1, free: 1, near: false })));
  const cells = small ? 88 : 128, water = ripplesOf(cells, small ? 0.14 : 0.11, (x, z) => waterOf(laid, x, z)?.depth ?? 0);
  const pixels = new Uint16Array(cells * cells * 4), ripple = new THREE.DataTexture(pixels, cells, cells, THREE.RGBAFormat, THREE.HalfFloatType);
  ripple.magFilter = ripple.minFilter = THREE.LinearFilter; ripple.needsUpdate = true;
  const patch = new THREE.Vector4(0, 0, 1 / water.size, 0), uniforms = { ...skin.uniforms, uRipple: { value: ripple }, uPatch: { value: patch } }, defines = { ...skin.defines, ...(small && { FEW_WAVES: 1 }) };
  const stone = new THREE.ShaderMaterial({ defines, vertexShader: stoneVertex, fragmentShader: stoneFragment, uniforms, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const surface = new THREE.ShaderMaterial({ defines, vertexShader: waterVertex, fragmentShader: waterFragment, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 });
  const falling = new THREE.ShaderMaterial({ defines, vertexShader: fallVertexShader, fragmentShader: fallFragmentShader, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const jetPaint = new THREE.ShaderMaterial({ defines: { ...defines, JETS: 1 }, vertexShader: sprayVertex, fragmentShader: sprayFragment, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide }), dropPaint = new THREE.ShaderMaterial({ defines, vertexShader: sprayVertex, fragmentShader: sprayFragment, uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide });

  const color = (c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace), EDGES = color("#b9b0a0"), falls: number[] = [], about: number[] = [], over: number[] = [];
  for (const p of laid) {
    const shape = new Shape(p.way), tops: number[] = [], up = [0, 1, 0], down = (q: Point) => Math.min(ground(q.x, q.z), p.level) - 0.4;
    for (const b of p.basins) {
      const faces = THREE.ShapeUtils.triangulateShape(b.ring.map((q) => new THREE.Vector2(q.x, q.z)), []), paint = color(b.paint), kind = b.kind === 0 ? 1 : b.kind === 1 ? 0 : b.kind;
      const first = b.ring.map((q) => shape.corner(q.x, b.floor, q.z, up, kind, paint, b.depth))[0], from = tops.length / 3;
      for (const q of b.ring) tops.push(q.x, b.surface, q.z);
      for (const f of faces) { shape.index.push(...f.map((i) => first + i)); over.push(...f.map((i) => from + i)); }
      const a = b.ring.map((q) => shape.corner(q.x, b.rim, q.z, up, 0, EDGES)), o = b.outer.map((q) => shape.corner(q.x, b.rim, q.z, up, 0, EDGES));
      a.forEach((_, i) => { const j = (i + 1) % a.length; shape.index.push(a[i], o[i], o[j], a[i], o[j], a[j]); });
      shape.wall(b.ring, b.surface, b.floor, -1, 0, EDGES, b.surface); shape.wall(b.ring, b.rim, b.surface, -1, 0, EDGES); shape.wall(b.outer, b.rim, down, 1, 0, EDGES);
    }
    for (const s of p.stones) {
      const paint = color(s.paint), { kind } = s;
      for (const [i, j, k] of s.faces) {
        const at = [i, j, k].map((q) => new THREE.Vector3(s.ring[q].x, s.tops[q], s.ring[q].z)), n = at[1].clone().sub(at[0]).cross(at[2].clone().sub(at[0])).normalize();
        if (n.y < 0) n.negate();
        shape.index.push(...at.map((v) => shape.corner(v.x, v.y, v.z, n.toArray(), kind, paint)));
      }
      shape.wall(s.ring, s.tops, s.base, 1, kind, paint);
    }
    shape.done(group, stone, 9);
    if (over.length) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(tops, 3)); g.setIndex([...over]); g.computeBoundingSphere(); const m = new THREE.Mesh(g, surface); m.renderOrder = 14; group.add(m); over.length = 0; }
    for (const f of p.falls) { const l = Math.hypot(f.b.x - f.a.x, f.b.z - f.a.z), h = f.top - f.low; for (const [q, y, u, v] of [[f.a, f.top, 0, 0], [f.a, f.low, 0, 1], [f.b, f.top, l, 0], [f.b, f.top, l, 0], [f.a, f.low, 0, 1], [f.b, f.low, l, 1]] as [Point, number, number, number][]) { falls.push(q.x, y, q.z); about.push(u, v, h); } }
  }
  if (falls.length) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(falls, 3)); g.setAttribute("aAbout", new THREE.Float32BufferAttribute(about, 3)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, falling); m.renderOrder = 15; group.add(m); }

  /** Jets: one strip along each arc, and drops around it. */
  const many = (shape: number[], index: number[], from: Float32Array, way: Float32Array, paint: THREE.Material, moves: boolean) => {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(shape, 3)); g.setAttribute("aShape", g.getAttribute("position")); g.setIndex(index);
    const a = new THREE.InstancedBufferAttribute(from, 4), b = new THREE.InstancedBufferAttribute(way, 4);
    if (moves) a.setUsage(THREE.DynamicDrawUsage); b.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("aFrom", a); g.setAttribute("aWay", b); g.instanceCount = from.length / 4;
    const mesh = new THREE.Mesh(g, paint); mesh.frustumCulled = false; mesh.renderOrder = 16; group.add(mesh);
    return { mesh, from: a, way: b };
  };
  const PARTS = 22, LOOSE = small ? 14 : 34, arc: number[] = [], joins: number[] = [];
  for (let i = 0; i <= PARTS; i++) { arc.push(i / PARTS, -1, 0, i / PARTS, 1, 0); if (i < PARTS) { const k = i * 2; joins.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
  for (let i = 0; i < LOOSE; i++) { const k = arc.length / 3; for (const [u, v] of [[0, -1], [0, 1], [1, -1], [1, 1]]) arc.push(u, v, 1 + i * 0.731); joins.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  const streams = jets.length ? many(arc, joins, new Float32Array(jets.flatMap((j) => [j.x, j.y, j.z, j.way.time])), new Float32Array(jets.flatMap((j) => [j.way.x, j.way.y, j.way.z, 1])), jetPaint, false) : null;
  if (streams) (streams.mesh.geometry as THREE.InstancedBufferGeometry).setAttribute("aLit", new THREE.InstancedBufferAttribute(new Float32Array(jets.map((j) => j.lit)), 1));

  /** Drops that feet, wheels and blocked jets throw up. */
  const DROPS = small ? 140 : 420, drops = many([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0], [0, 1, 2, 2, 1, 3], new Float32Array(DROPS * 4), new Float32Array(DROPS * 4), dropPaint, true), D = drops.from.array as Float32Array, W = drops.way.array as Float32Array;
  drops.mesh.visible = false;
  let next = 0, flying = 0, clock = 0, home: Point | null = null, walking = 0, patched = false;
  const chance = () => Math.random() - 0.5;
  const throwUp = (x: number, y: number, z: number, n: number, out: number, up: number, vx = 0, vz = 0) => {
    if (still) return;
    for (let i = 0; i < n; i++) {
      const k = next * 4, turn = Math.random() * Math.PI * 2, s = Math.sqrt(Math.random()) * out;
      next = (next + 1) % DROPS;
      D[k] = x + Math.cos(turn) * 0.1; D[k + 1] = y + 0.02; D[k + 2] = z + Math.sin(turn) * 0.1; D[k + 3] = 0.007 + 0.013 * Math.random() ** 2;
      W[k] = vx + Math.cos(turn) * s; W[k + 1] = up * (0.35 + 0.8 * Math.random()); W[k + 2] = vz + Math.sin(turn) * s; W[k + 3] = 0.6;
    }
    flying = 3; drops.mesh.visible = true;
  };
  const drift = (dt: number) => {
    if (flying <= 0) return;
    flying -= dt;
    for (let i = 0; i < DROPS; i++) {
      const k = i * 4;
      if (!D[k + 3]) continue;
      W[k + 1] -= G * dt; D[k] += W[k] * dt; D[k + 1] += W[k + 1] * dt; D[k + 2] += W[k + 2] * dt;
      if (W[k + 1] > 0) continue;
      const w = waterOf(laid, D[k], D[k + 2]), low = w ? w.surface : floorOf(laid, D[k], D[k + 1] + 0.1, D[k + 2]) ?? ground(D[k], D[k + 2]);
      if (D[k + 1] > low) continue;
      if (w) water.push(D[k], D[k + 2], 0.10, -0.004 - 0.25 * D[k + 3]);
      D[k + 3] = 0;
    }
    if (flying <= 0) { D.fill(0); drops.mesh.visible = false; }
    drops.from.needsUpdate = drops.way.needsUpdate = true;
  };
  type Last = { x: number; y: number; z: number; air: boolean; wet: boolean; fall: number; run: number; foot: number; seen: number };
  const people = new Map<string, Last>();
  const bodies: Wader[] = [];

  return {
    group, laid, water,
    /** Where the drops are now, as four numbers for each: its spot and its size. */
    drops: D,
    floor: (x: number, y: number, z: number) => floorOf(laid, x, y, z),
    /** How deep the water is that someone stands in at a spot, in meters. */
    depth: (x: number, z: number) => waterOf(laid, x, z)?.depth ?? 0,
    /** Tells the water who is in it. The first one is the person at this screen, and the waves are worked out around them. */
    wade(list: Wader[], dt: number) {
      bodies.length = 0; bodies.push(...list);
      if (!list.length) return;
      walking = 0.5; home = list[0];
      if (dt <= 0) return;
      for (const b of list) {
        const near = Math.abs(b.x - home.x) < water.size && Math.abs(b.z - home.z) < water.size, was = people.get(b.id);
        if (!near) { people.delete(b.id); continue; }
        const pool = waterOf(laid, b.x, b.z), wet = Boolean(pool && !b.air && b.y < pool.surface + 0.03), far = was ? Math.hypot(b.x - was.x, b.z - was.z) : 0, fall = was ? Math.max(0, (was.y - b.y) / dt) : 0;
        // Someone who was put somewhere else made no wave on the way.
        if (was && pool && wet && far < 6) {
          const pace = Math.min(12, far / dt), vx = (b.x - was.x) / dt, vz = (b.z - was.z) / dt, hurry = Math.min(1, pace / 6), wide = b.r / 0.35;
          if (far > 0.0005) for (let i = 0, n = Math.ceil(far / 0.12); i < Math.min(n, 12); i++) { const s = i / n, e = (i + 1) / n; water.wade(was.x + (b.x - was.x) * s, was.z + (b.z - was.z) * s, was.x + (b.x - was.x) * e, was.z + (b.z - was.z) * e, b.r * 0.75, 0.016 + 0.03 * hurry, 0.05 + 0.3 * hurry * Math.min(1, (e - s) * far * 6), 0.1 * hurry); }
          was.foot += far;
          // Each foot comes down on its own side, and throws water ahead.
          const stride = 0.55 + 0.5 * hurry;
          if (was.foot > stride || (!was.wet && !was.air)) {
            was.foot = 0; was.run = -was.run;
            const side = was.run * 0.13 * wide, l = Math.hypot(vx, vz) || 1, x = b.x - (vz / l) * side, z = b.z + (vx / l) * side;
            water.push(x, z, 0.16 * wide, -0.02 - 0.035 * hurry, 0.25 + 0.45 * hurry);
            throwUp(x, pool.surface, z, Math.round((3 + 15 * hurry) * wide), 0.5 + 1.3 * hurry, 0.8 + 1.9 * hurry, vx * 0.55, vz * 0.55);
          }
          if (was.air) {
            const hard = Math.min(1, Math.max(was.fall, fall) / 8);
            water.push(b.x, b.z, (0.3 + 0.35 * hard) * wide, -0.05 - 0.09 * hard, 0.5 + 0.5 * hard);
            throwUp(b.x, pool.surface, b.z, Math.round((24 + 80 * hard) * (small ? 0.5 : 1)), 1.2 + 2.2 * hard, 1.6 + 2.8 * hard);
          }
        }
        if (was) { was.x = b.x; was.y = b.y; was.z = b.z; was.wet = wet; if (b.air || !was.air) was.fall = b.air ? fall : 0; was.air = b.air; was.seen = clock; if (!wet) was.foot = 0; }
        else people.set(b.id, { x: b.x, y: b.y, z: b.z, air: b.air, wet, fall: 0, run: 1, foot: 0, seen: clock });
      }
      for (const [id, p] of people) if (clock - p.seen > 2) people.delete(id);
    },
    /** Without anyone on foot, the water moves in the middle of a near view. */
    look(x: number, z: number, distance: number) {
      group.visible = distance < 6000;
      if (streams) streams.mesh.visible = distance < 1500;
      if (walking <= 0) { home = distance < 90 ? { x, z } : null; bodies.length = 0; }
    },
    update(dt: number) {
      if (dt <= 0) return;
      clock += dt; walking -= dt;
      if (home) {
        water.center(home.x, home.z);
        const reach = water.size / 2;
        for (let i = 0; i < jets.length; i++) {
          const j = jets[i];
          let free = 1;
          // A jet stops at whoever stands in its way, and sprays off them.
          if (Math.abs(j.x - home.x) < reach + 12 && Math.abs(j.z - home.z) < reach + 12) {
            for (const b of bodies) for (let s = 0; s <= 24 && s / 24 < free; s++) {
              const t = (s / 24) * j.way.time, x = j.x + j.way.x * t, y = j.y + j.way.y * t - (G / 2) * t * t, z = j.z + j.way.z * t;
              if (y > b.y - 0.1 && y < b.y + b.tall && Math.hypot(x - b.x, z - b.z) < b.r) free = Math.max(0.03, s / 24);
            }
            if (free < 1 && Math.random() < dt * 40) { const t = free * j.way.time; throwUp(j.x + j.way.x * t, j.y + j.way.y * t - (G / 2) * t * t, j.z + j.way.z * t, small ? 2 : 4, 1.5, 1.2 + 0.25 * Math.abs(j.way.y - G * t), j.way.x * 0.2, j.way.z * 0.2); }
            else if (free === 1 && !still && Math.random() < dt * 34) {
              const wide = 0.05 + 0.10 * Math.min(1, j.way.time);
              water.push(j.to.x + chance() * wide * 2.4, j.to.z + chance() * wide * 2.4, 0.09 + 0.05 * Math.random(), -0.012 - 0.012 * Math.min(1, j.way.y / 6), 0.22);
              if (Math.random() < 0.35) throwUp(j.to.x, j.y - Math.max(0, -(j.way.y * j.way.time - (G / 2) * j.way.time ** 2)), j.to.z, 1, 0.7, 1.3);
            }
          }
          if (free !== j.free && streams) { j.free = free < j.free ? free : Math.min(free, j.free + dt * 2.5); (streams.way.array as Float32Array)[i * 4 + 3] = j.free; streams.way.needsUpdate = true; }
        }
      }
      drift(dt);
      const moved = home && water.step(dt);
      if (moved) { water.paint(pixels, THREE.DataUtils.toHalfFloat); ripple.needsUpdate = true; patched = true; patch.set(water.x, water.z, 1 / water.size, 1); }
      else if (patched && (!home || !water.moving)) { patch.w = 0; patched = false; }
    },
    dispose() { group.removeFromParent(); group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); for (const m of [stone, surface, falling, jetPaint, dropPaint]) m.dispose(); ripple.dispose(); },
  };
}

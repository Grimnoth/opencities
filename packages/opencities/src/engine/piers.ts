import * as THREE from "three";
import { letGo } from "./corners.ts";
import type { Ground } from "./hills.ts";
import { floats, isArea, topOf, unpack, wideOf } from "./pier-kinds.mjs";
import { railVertex } from "./rail-shaders.ts";
import { Corners, type Point } from "./rails.ts";
import { fog, sunlight } from "./shaders.ts";

/** `piers.json`: each pier with its map id, kind, line or outline and width, and each marina with its outline. Both are in steps of millionths of a degree. */
export type PierFile = { piers: [id: string, kind: string, line: number[], wide?: number][]; marinas: [id: string, outline: number[]][] };
type Skin = { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> };
/** One pier in the scene, with the height of its deck at each point. */
export type Laid = { id: string; area: boolean; floating: boolean; half: number; points: Point[]; /** The water under it. */ water: number };

const SQUARE = 2400, STEP = 8, CELL = 48;
/** What a corner belongs to, for the shader. */
const PLANKS = 0, SIDE = 1, PILE = 2, FLOAT = 3;

/** How far around a spot to look for the water, in meters. */
const AROUND = [20, 40, 60].flatMap((r) => Array.from({ length: 8 }, (_, i) => [Math.cos(((i + r / 40) * Math.PI) / 4) * r, Math.sin(((i + r / 40) * Math.PI) / 4) * r]));
/** The height of the water near a spot: the lowest ground around it. The map's water isn't quite level, and docks that touch must meet, so it depends only on the spot. */
export const waterAt = (ground: Ground, x: number, z: number) => AROUND.reduce((low, [i, j]) => Math.min(low, ground(x + i, z + j)), ground(x, z));

/** Lays every pier on the water. Toward the shore the deck stays just above the ground, so its end is never buried. */
export function layPiers(file: Pick<PierFile, "piers">, [lat0, lon0]: [number, number], ground: Ground): Laid[] {
  const kx = 111320 * Math.cos((lat0 * Math.PI) / 180);
  return file.piers.map(([id, kind, line, wide]) => {
    const area = isArea(kind), flat = unpack(line).map(([lat, lon]) => [(lon - lon0) * kx, -(lat - lat0) * 111320]), closed = area ? [...flat, flat[0]] : flat, spots: number[][] = [closed[0]];
    let long = 0;
    for (let i = 1; i < closed.length; i++) {
      const [ax, az] = closed[i - 1], [bx, bz] = closed[i], far = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(far / STEP));
      long += far;
      for (let k = 1; k <= n; k++) spots.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
    }
    if (area) spots.pop();
    const top = topOf(kind), water = spots.map(([x, z]) => waterAt(ground, x, z));
    return { id, area, floating: floats(kind), half: (wide ?? wideOf(kind, long)) / 2, water: Math.min(...water), points: spots.map(([x, z], i) => ({ x, z, y: Math.max(water[i] + top, ground(x, z) + 0.12) })) };
  });
}

/** How high the deck is under someone, or -Infinity beside every pier. A square of the map is sorted when someone first comes near it. */
export function pierFooting(piers: Laid[]) {
  const shapes = piers.map((p) => ({ ...p, faces: p.area ? facesOf(p.points) : [], box: [Math.min(...p.points.map((q) => q.x)) - p.half, Math.min(...p.points.map((q) => q.z)) - p.half, Math.max(...p.points.map((q) => q.x)) + p.half, Math.max(...p.points.map((q) => q.z)) + p.half] })), squares = new Map<string, typeof shapes>();
  return (x: number, z: number) => {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL), key = `${i},${j}`;
    let near = squares.get(key), up = -Infinity;
    if (!near) squares.set(key, (near = shapes.filter(({ box }) => box[0] <= (i + 1) * CELL && box[2] >= i * CELL && box[1] <= (j + 1) * CELL && box[3] >= j * CELL)));
    for (const { area, half, points, faces, box } of near) {
      if (x < box[0] || z < box[1] || x > box[2] || z > box[3]) continue;
      if (area) for (const [p, q, r] of faces) {
        const a = points[p], b = points[q], c = points[r], all = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
        if (!all) continue;
        const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / all, v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / all;
        if (u >= 0 && v >= 0 && u + v <= 1) up = Math.max(up, a.y * u + b.y * v + c.y * (1 - u - v));
      }
      else for (let k = 0; k + 1 < points.length; k++) {
        const a = points[k], b = points[k + 1], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(a.x + dx * t - x, a.z + dz * t - z) <= half) up = Math.max(up, a.y + (b.y - a.y) * t);
      }
    }
    return up;
  };
}
const facesOf = (ring: Point[]) => THREE.ShapeUtils.triangulateShape(ring.map((p) => new THREE.Vector2(p.x, p.z)), []);

const pierFragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm;
  varying vec3 vPos; varying vec3 vN; varying vec3 vAbout; varying float vDist;
  float grain(vec2 p) { return fract(sin(dot(floor(p), vec2(12.9898, 78.233))) * 43758.5453); }
  float upTo(float x, float a) { return floor(x) * a + min(fract(x), a); }
  void main() {
    vec3 n = normalize(vN), c; float close = 1.0 - smoothstep(40.0, 160.0, vDist), kind = vAbout.z;
    // Weathered planks, 15 cm wide, with dark gaps that fade out before they are thinner than a pixel.
    float plank = vAbout.y / 0.15, w = max(fwidth(plank), 0.0001), gap = (upTo(plank + w * 0.5, 0.1) - upTo(plank - w * 0.5, 0.1)) / w;
    vec3 wood = vec3(0.60, 0.555, 0.49) * (1.0 + (grain(vec2(plank, 1.0)) - 0.5) * 0.22 * close);
    if (kind < 0.5) c = wood * (1.0 - 0.55 * gap * close - 0.05 * (1.0 - close));
    else if (kind < 1.5) c = vec3(0.43, 0.385, 0.33);
    else if (kind < 2.5) c = vec3(0.36, 0.32, 0.275);
    else c = vec3(0.66, 0.665, 0.65) * (n.y > 0.5 ? 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.05, abs(fract(vAbout.y / 3.0) - 0.5))) * close : 0.72);
    c = mix(c, vec3(0.90, 0.92, 0.95), uSnow * 0.75 * max(n.y, 0.0));
    float sun = 1.0;
    #ifdef PHOTO
    sun = reached(vPos + vec3(0.0, 0.4, 0.0), n);
    #endif
    // Lit like the ground around it.
    c *= mix(1.0, clamp(dot(n, uSun) / uSun.y, 0.35, 1.4), 0.7 * (1.0 - uStorm * 0.6));
    c = mix(c, vec3(0.13, 0.16, 0.24), uDark * (1.0 - uStorm * 0.8) * (1.0 - sun)) * uGround;
    gl_FragColor = vec4(haze(c, vDist, vPos), 1.0);
  }
`;

/** A square post, 1 m high and 1 m to each side of its middle. */
function postShape() {
  const c = new Corners(), at = ([x, z]: number[], y: number): Point => ({ x, y, z }), round = [[-1, -1], [1, -1], [1, 1], [-1, 1]], none: [number, number, number, number] = [0, 0, 0, 0];
  round.forEach((p, k) => { const q = round[(k + 1) % 4]; c.quad(at(q, 0), at(p, 0), at(p, 1), at(q, 1), [(p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2], none, none, PILE); });
  const [a, b, d, e] = round.map((p) => at(p, 1));
  c.quad(e, d, b, a, [0, 1, 0], none, none, PILE);
  return c.done();
}

/** Draws the piers of a place. `rest` lets the page answer between the steps. */
export async function buildPiers(file: PierFile, center: [number, number], ground: Ground, skin: Skin, rest: () => Promise<void>) {
  const piers = layPiers(file, center, ground), group = new THREE.Group(), squares = new Map<string, { deck: Corners; piles: number[] }>(), disposable: { dispose(): void }[] = [];
  const squareAt = (p: Point) => { const key = `${Math.floor(p.x / SQUARE)},${Math.floor(p.z / SQUARE)}`; let s = squares.get(key); if (!s) squares.set(key, (s = { deck: new Corners(), piles: [] })); return s; };
  const pile = (list: number[], x: number, z: number, low: number, high: number, r = 0.13) => void list.push(x, z, low, high, r);
  let count = 0;
  for (const { area, floating, half, points, water } of piers) {
    if (++count % 80 === 0) await rest();
    const { deck, piles } = squareAt(points[0]), top = floating ? FLOAT : PLANKS, side = floating ? FLOAT : SIDE, thick = floating ? 0.7 : 0.35, down = (p: Point): Point => ({ ...p, y: p.y - thick });
    if (area) {
      const way = THREE.ShapeUtils.area(points.map((p) => new THREE.Vector2(p.x, p.z))) < 0 ? -1 : 1;
      // Planks lie across the longest side.
      let far = 0, dx = 1, dz = 0;
      points.forEach((p, i) => { const q = points[(i + 1) % points.length], l = Math.hypot(q.x - p.x, q.z - p.z); if (l > far) { far = l; dx = (q.x - p.x) / l; dz = (q.z - p.z) / l; } });
      for (const t of facesOf(points)) for (const i of t) deck.add(points[i], [0, 1, 0], 0, (points[i].x - points[0].x) * dx + (points[i].z - points[0].z) * dz, top);
      points.forEach((a, i) => {
        const b = points[(i + 1) % points.length], l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
        deck.quad(a, b, down(b), down(a), [((b.z - a.z) / l) * way, 0, (-(b.x - a.x) / l) * way], [0, 0, 1, 1], [0, l, l, 0], side);
        if (!floating && l > 2) pile(piles, a.x, a.z, water - 2, a.y - 0.05);
      });
      continue;
    }
    // At a bend the two sides meet in the middle, and a sharp bend is cut short.
    const sides = points.map((_, i) => {
      const a = points[Math.max(0, i - 1)], p = points[i], b = points[Math.min(points.length - 1, i + 1)], one = (q: Point, r: Point) => { const l = Math.hypot(r.x - q.x, r.z - q.z) || 1; return [-(r.z - q.z) / l, (r.x - q.x) / l]; };
      const u = i ? one(a, p) : one(p, b), v = i + 1 < points.length ? one(p, b) : u, x = u[0] + v[0], z = u[1] + v[1], l = Math.hypot(x, z) || 1, wider = Math.min(2, 1 / Math.max(0.3, (x * u[0] + z * u[1]) / l));
      return l < 0.2 ? [u[0], u[1]] : [(x / l) * wider, (z / l) * wider];
    });
    const beside = (i: number, off: number): Point => ({ x: points[i].x + sides[i][0] * off * half, y: points[i].y, z: points[i].z + sides[i][1] * off * half });
    let gone = 0, next = 0.6;
    for (let i = 0; i + 1 < points.length; i++) {
      const p = points[i], q = points[i + 1], l = Math.hypot(q.x - p.x, q.z - p.z), v: [number, number, number, number] = [gone, gone, gone + l, gone + l];
      deck.quad(beside(i, -1), beside(i, 1), beside(i + 1, 1), beside(i + 1, -1), [0, 1, 0], [-half, half, half, -half], v, top);
      for (const k of [-1, 1]) { const a = beside(i, k), b = beside(i + 1, k); deck.quad(a, b, down(b), down(a), [sides[i][0] * k, 0, sides[i][1] * k], [0, 0, 1, 1], [gone, gone + l, gone + l, gone], side); }
      // Posts stand under both edges of a pier. A floating dock slides up and down a few tall ones beside it.
      for (; next < gone + l; next += floating ? 14 : 5) {
        const t = (next - gone) / l, x = p.x + (q.x - p.x) * t, z = p.z + (q.z - p.z) * t, y = p.y + (q.y - p.y) * t, nx = -(q.z - p.z) / l, nz = (q.x - p.x) / l;
        if (ground(x, z) > waterAt(ground, x, z) + 0.8) continue;
        if (floating) { if (half > 0.9) pile(piles, x + nx * (half + 0.16), z + nz * (half + 0.16), water - 2, y + 1.7, 0.15); }
        else for (const k of [-1, 1]) pile(piles, x + nx * k * (half - 0.15), z + nz * k * (half - 0.15), water - 2, y - 0.05);
      }
      gone += l;
    }
    for (const [i, k] of [[0, -1], [points.length - 1, 1]]) { const a = beside(i, -1), b = beside(i, 1), [sx, sz] = sides[i]; deck.quad(a, b, down(b), down(a), [sz * k, 0, -sx * k], [0, 0, 1, 1], [0, half * 2, half * 2, 0], side); }
  }
  const paint = new THREE.ShaderMaterial({ defines: skin.defines, vertexShader: railVertex, fragmentShader: pierFragment, uniforms: skin.uniforms, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), fine: THREE.Mesh[] = [], waiting: THREE.Mesh[] = [];
  disposable.push(paint);
  // Every post is a copy of one, 1 m high, so a harbor with thousands of them takes little memory.
  const post = postShape(), posts = new THREE.ShaderMaterial({ defines: { ...skin.defines, MANY: 1 }, vertexShader: railVertex, fragmentShader: pierFragment, uniforms: skin.uniforms }), seat = new THREE.Matrix4();
  disposable.push(post, posts);
  for (const [key, { deck, piles }] of squares) {
    if (!deck.empty) {
      const g = letGo(deck.done()), mesh = new THREE.Mesh(g, paint);
      mesh.renderOrder = 7; disposable.push(g); group.add(mesh); waiting.push(mesh);
    }
    if (piles.length) {
      const many = new THREE.InstancedMesh(post, posts, piles.length / 5);
      for (let i = 0; i < many.count; i++) { const [x, z, low, high, r] = piles.slice(i * 5, i * 5 + 5); many.setMatrixAt(i, seat.makeScale(r, high - low, r).setPosition(x, low, z)); }
      many.computeBoundingSphere();
      many.renderOrder = 7; disposable.push(many); group.add(many); fine.push(many);
    }
    // The shapes have the numbers now, so the lists can go.
    squares.delete(key);
    await rest();
  }
  return {
    group,
    /** The top of the deck under someone, or -Infinity. */
    top: pierFooting(piers),
    /** Leaves out what is too small to see from far away. */
    follow(distance: number) {
      // One group a frame is drawn wherever it is, so the graphics chip has them all soon and the page can let go of its copies.
      const now = waiting.pop();
      for (const m of fine) m.visible = distance < 1200;
      if (now) { now.frustumCulled = false; now.onAfterRender = () => { now.frustumCulled = true; now.onAfterRender = () => {}; }; }
    },
    dispose() { group.removeFromParent(); for (const d of disposable) d.dispose(); },
  };
}

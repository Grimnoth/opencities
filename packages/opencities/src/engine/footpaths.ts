import * as THREE from "three";
import type { Ground } from "./hills.ts";
import { KINDS } from "./footpath-kinds.mjs";
import { unpack } from "./garden-kinds.mjs";
import { BESIDE } from "./paved.ts";
import { inPit, type Pit } from "./pit.ts";
import { fog, rained, sunlight } from "./shaders.ts";

/** `footpaths.json`: each path with its map id, kind, line and width, and each square with its map id, kind, outline and holes. Both are in steps of millionths of a degree. */
export type FootpathFile = { paths: [id: string, kind: string, line: number[], wide: number][]; squares: [id: string, kind: string, ...rings: number[][]][] };
type Skin = { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> };

/** Meters. The map is cut into `CELL` squares, and those within `reach` of the view are drawn. `STEP` is how closely a path follows the ground. */
const CELL = 240, STEP = 4, FAR = 2600;
export const reachOf = (distance: number, small: boolean) => Math.min(small ? 520 : 1200, Math.max(320, distance * 1.1));

/** One stretch of a path: its line as [x, z, ...], and which of its points belong to this stretch. */
export type Stretch = { line: Float32Array; from: number; to: number; along: number; half: number; kind: number };
type Square = { rings: Float32Array[]; kind: number };
export type Cell = { x: number; z: number; paths: Stretch[]; squares: Square[] };

/** Sorts the paths into cells by the middle of each segment, so a long path is drawn piece by piece. Yields now and then, because a big city has many. */
export function* cellsOf(file: FootpathFile, [lat0, lon0]: [number, number]): Generator<void, Map<string, Cell>> {
  const kx = 111320 * Math.cos((lat0 * Math.PI) / 180), cells = new Map<string, Cell>();
  /** With `most`, a longer straight piece is cut, so each part of a path belongs to a square close to it. */
  const flat = (steps: number[], most = Infinity) => {
    const spots = unpack(steps).map(([lat, lon]) => [(lon - lon0) * kx, -(lat - lat0) * 111320]);
    return Float32Array.from(spots.flatMap(([x, z], i) => {
      if (!i) return [x, z];
      const [X, Z] = spots[i - 1], parts = Math.max(1, Math.ceil(Math.hypot(x - X, z - Z) / most));
      return Array.from({ length: parts }, (_, k) => [X + ((x - X) * (k + 1)) / parts, Z + ((z - Z) * (k + 1)) / parts]).flat();
    }));
  };
  const at = (x: number, z: number) => { const i = Math.floor(x / CELL), j = Math.floor(z / CELL), key = `${i},${j}`; let c = cells.get(key); if (!c) cells.set(key, (c = { x: (i + 0.5) * CELL, z: (j + 0.5) * CELL, paths: [], squares: [] })); return c; };
  let n = 0;
  for (const [, name, steps, wide] of file.paths) {
    if (++n % 400 === 0) yield;
    const line = flat(steps, CELL / 2), kind = Math.max(0, KINDS.indexOf(name));
    let from = 0, along = 0, gone = 0, here: Cell | undefined;
    for (let i = 0; i + 3 < line.length; i += 2) {
      const cell = at((line[i] + line[i + 2]) / 2, (line[i + 1] + line[i + 3]) / 2);
      if (here && cell !== here) { here.paths.push({ line, from, to: i / 2, along, half: wide / 2, kind }); from = i / 2; along = gone; }
      here = cell;
      gone += Math.hypot(line[i + 2] - line[i], line[i + 3] - line[i + 1]);
    }
    here?.paths.push({ line, from, to: line.length / 2 - 1, along, half: wide / 2, kind });
  }
  for (const [, name, ...rings] of file.squares) {
    if (++n % 200 === 0) yield;
    const all = rings.map((r) => flat(r)), [outer] = all;
    let x = 0, z = 0;
    for (let i = 0; i < outer.length; i += 2) { x += outer[i]; z += outer[i + 1]; }
    at((2 * x) / outer.length, (2 * z) / outer.length).squares.push({ rings: all, kind: Math.max(0, KINDS.indexOf(name)) });
  }
  return cells;
}

/** Whether a street of `scene.json`, as [width, east, north, ...] in half meters, is one of the walking streets that are drawn as paths: the middle of its longest piece lies on one. The builder cuts every path away that lies on a street for cars. */
export function walkingIn(cells: Map<string, Cell>) {
  const known = new WeakMap<number[], boolean>();
  const near = (ax: number, az: number, bx: number, bz: number, x: number, z: number) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z) < 1; };
  const on = (x: number, z: number) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => {
    const cell = cells.get(`${Math.floor(x / CELL) + i},${Math.floor(z / CELL) + j}`);
    if (cell?.paths.some(({ line, from, to, half }) => { if (half >= 1.5) for (let i = from * 2; i < to * 2; i += 2) if (near(line[i], line[i + 1], line[i + 2], line[i + 3], x, z)) return true; return false; })) return true;
    // The map can have the outline of a square as a street too.
    return cell?.squares.some(({ rings: [ring] }) => { for (let i = 0, n = ring.length; i < n; i += 2) if (near(ring[i], ring[i + 1], ring[(i + 2) % n], ring[(i + 3) % n], x, z)) return true; return false; }) ?? false;
  }));
  return (road: number[]) => {
    // No street this wide is only for walking, as in `BUSY` of the builder.
    if (road[0] >= 9) return false;
    let is = known.get(road);
    if (is === undefined) {
      let long = -1, at = 1;
      for (let i = 1; i + 3 < road.length; i += 2) { const l = Math.hypot(road[i + 2] - road[i], road[i + 3] - road[i + 1]); if (l > long) { long = l; at = i; } }
      // A path stops where it meets a street for cars, so its middle may be missing.
      known.set(road, (is = [0.5, 0.15, 0.85].some((t) => on((road[at] + (road[at + 2] - road[at]) * t) / 2, -(road[at + 1] + (road[at + 3] - road[at + 1]) * t) / 2))));
    }
    return is;
  };
}

/** The corners of one cell: [east, up, south] from its middle, and for each one how far across the path it is, how far along, half the path's width and what it is made of. Yields now and then. */
export function* layCell(cell: Cell, ground: Ground, open: (x: number, z: number) => boolean = () => false): Generator<void, { position: number[]; about: number[]; index: number[] }> {
  const position: number[] = [], about: number[] = [], index: number[] = [];
  const put = (x: number, z: number, u: number, v: number, half: number, kind: number) => { position.push(x - cell.x, ground(x, z), z - cell.z); return about.push(u, v, half, kind) / 4 - 1; };
  let n = 0;
  for (const { line, from, to, along, half, kind } of cell.paths) {
    if (++n % 12 === 0) yield;
    const last = line.length / 2 - 1, way = (i: number) => { const x = line[i * 2 + 2] - line[i * 2], z = line[i * 2 + 3] - line[i * 2 + 1], l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
    // At a bend the two sides meet in the middle, and a sharp bend is cut short.
    const side = (i: number) => { const u = way(Math.max(0, i - 1)), v = way(Math.min(last - 1, i)), x = -(u[1] + v[1]), z = u[0] + v[0], l = Math.hypot(x, z); return l < 0.4 ? [-u[1], u[0]] : [x / l / Math.max(0.5, l / 2), z / l / Math.max(0.5, l / 2)]; };
    let gone = along, before = -1;
    // Wide paths bend with the ground in the middle too.
    const across = half > 1.6 ? 4 : 2;
    const row = (x: number, z: number, sx: number, sz: number, v: number, u0 = 1) => {
      const start = position.length / 3;
      for (let k = 0; k <= across; k++) { const u = ((k / across) * 2 - 1) * half * u0; put(x + sx * u, z + sz * u, u, v, half, kind); }
      if (before >= 0 && !open(x, z)) for (let k = 0; k < across; k++) index.push(before + k, before + k + 1, start + k, start + k, before + k + 1, start + k + 1);
      before = open(x, z) ? -1 : start;
    };
    // Both ends are rounded, so paths that meet at a corner leave no notch.
    const round = (i: number, sign: number) => { const [dx, dz] = way(i ? i - 1 : 0), x = line[i * 2], z = line[i * 2 + 1]; for (const a of sign < 0 ? [0.98, 0.7] : [0.7, 0.98]) row(x + dx * half * a * sign, z + dz * half * a * sign, -dz, dx, gone + half * a * sign, Math.sqrt(1 - a * a)); };
    if (from === 0) round(0, -1);
    for (let i = from; i <= to; i++) {
      const x = line[i * 2], z = line[i * 2 + 1], [sx, sz] = side(i);
      row(x, z, sx, sz, gone);
      if (i === to) break;
      const X = line[i * 2 + 2], Z = line[i * 2 + 3], long = Math.hypot(X - x, Z - z), parts = Math.max(1, Math.ceil(long / STEP)), [dx, dz] = way(i);
      for (let k = 1; k < parts; k++) row(x + ((X - x) * k) / parts, z + ((Z - z) * k) / parts, -dz, dx, gone + (long * k) / parts);
      gone += long;
    }
    if (to === last) round(last, 1);
  }
  for (const { rings, kind } of cell.squares) {
    yield;
    const all = rings.map((r) => Array.from({ length: r.length / 2 }, (_, i) => new THREE.Vector2(r[i * 2], r[i * 2 + 1])));
    const spots = all.flat(), ids = new Map<string, number>(), id = (p: THREE.Vector2) => { const k = `${p.x},${p.y}`; let i = ids.get(k); if (i === undefined) ids.set(k, (i = put(p.x, p.y, 0, 0, 99, kind))); return i; };
    // Large triangles are cut along their longest side until they follow the ground.
    const todo = THREE.ShapeUtils.triangulateShape(all[0], all.slice(1)).map((t) => t.map((i) => spots[i]));
    for (let t = todo.pop(), m = 0; t; t = todo.pop()) {
      if (++m % 60 === 0) yield;
      const long = [0, 1, 2].map((i) => t![i].distanceTo(t![(i + 1) % 3])), i = long.indexOf(Math.max(...long));
      if (long[i] > STEP * 2) { const a = t[i], b = t[(i + 1) % 3], c = t[(i + 2) % 3], mid = a.clone().add(b).multiplyScalar(0.5); todo.push([a, mid, c], [mid, b, c]); }
      else if (!open((t[0].x + t[1].x + t[2].x) / 3, (t[0].y + t[1].y + t[2].y) / 3)) index.push(id(t[0]), id(t[1]), id(t[2]));
    }
  }
  return { position, about, index };
}

const vertex = /* glsl */ `
  attribute vec3 aAbout; attribute float aKind;
  varying vec3 vPos; varying vec3 vAbout; varying float vKind; varying float vDist;
  void main() {
    vPos = (modelMatrix * vec4(position, 1.0)).xyz; vPos.y += 0.02; vAbout = aAbout; vKind = aKind;
    vec4 mv = viewMatrix * vec4(vPos, 1.0);
    vDist = -mv.z;
    // A little nearer to the eye, so the ground never shows through from far away.
    mv.xyz *= 0.9985;
    gl_Position = projectionMatrix * mv;
  }
`;
const fragment = /* glsl */ `
  ${fog}
  ${sunlight}
  uniform float uStorm;
  ${rained}
  varying vec3 vPos; varying vec3 vAbout; varying float vKind; varying float vDist;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }
  // A joint every meter of x, which is gone before it is finer than a pixel.
  float joint(float x, float wide) { float w = max(fwidth(x), 0.0001), d = 0.5 - abs(fract(x) - 0.5); return (1.0 - smoothstep(wide, wide + w, d)) * (1.0 - smoothstep(0.02, 0.09, w)); }
  void main() {
    float half_ = vAbout.z, off = abs(vAbout.x), close = 1.0 - smoothstep(20.0, 90.0, vDist), square = step(90.0, half_);
    // Squares have no line to follow, so their slabs face north.
    vec2 at = mix(vAbout.xy, vPos.xz, square);
    float grain = (soft(vPos.xz * 9.0) - 0.5) * close + (soft(vPos.xz * 0.35) - 0.5) * 0.45, soften = 0.0;
    vec3 c;
    if (vKind < 0.5) c = vec3(0.725, 0.71, 0.675) * (1.0 + 0.05 * (hash(vec2(floor(at.y / 1.5), 3.0)) - 0.5) * close - 0.16 * max(joint(at.y / 1.5, 0.007), square * joint(at.x / 1.5, 0.007)));
    else if (vKind < 1.5) c = vec3(0.525, 0.515, 0.50);
    else if (vKind < 2.5) {
      vec2 slab = vec2(at.x / 0.6, at.y / 0.3); slab.x += 0.5 * mod(floor(slab.y), 2.0);
      c = vec3(0.69, 0.635, 0.565) * (1.0 + 0.14 * (hash(floor(slab)) - 0.5) * close - 0.24 * max(joint(slab.x, 0.012), joint(slab.y, 0.024)));
    }
    else if (vKind < 3.5) { c = vec3(0.635, 0.595, 0.52); grain *= 1.8; soften = 0.25; }
    else if (vKind < 4.5) { c = vec3(0.56, 0.495, 0.405); grain *= 1.9; soften = 0.45; }
    // Steps, as seen from the air. Up close the real ones stand here.
    else { float tread = at.y / 0.4, w = fwidth(tread); c = vec3(0.64, 0.62, 0.585) * (1.0 - 0.28 * step(0.72, fract(tread)) * (1.0 - smoothstep(0.3, 0.9, w)) - 0.078 * smoothstep(0.3, 0.9, w)); }
    c *= 1.0 + 0.12 * grain;
    // The edge of a beaten path wanders and fades into the grass.
    float w = max(fwidth(vAbout.x), 0.001), rim = half_ - soften * (0.4 + 0.9 * soft(vPos.xz * 1.3));
    float alpha = 1.0 - smoothstep(rim - w * 0.5 - soften * 0.5, rim + w * 0.5, off);
    if (square > 0.5) alpha = 1.0;
    alpha *= 1.0 - smoothstep(FADE * 0.8, FADE, vDist);
    if (alpha < 0.01) discard;
    c = mix(c, vec3(0.90, 0.92, 0.95), frostAt(vPos.y) * 0.7);
    vec3 n = vec3(0.0, 1.0, 0.0), own = c;
    c = mix(c, vec3(0.13, 0.16, 0.24), uDark * (1.0 - uStorm * 0.8) * (1.0 - reached(vPos, n))) * uGround;
    c = rained(c, vKind < 2.5 ? 0.6 : 0.0, 1.0, vPos, vDist) + own * spilled(vPos.xz);
    gl_FragColor = vec4(haze(c, vDist, vPos), alpha);
  }
`;

/** Draws the footpaths near the view, from the air and on foot. `follow` builds a little at a time, and says whether there is more to do. */
export async function buildFootpaths(file: FootpathFile, center: [number, number], ground: Ground, skin: Skin, small: boolean, pits: Pit[], rest: () => Promise<void>, ready: (what: THREE.Object3D) => Promise<void>) {
  const sorting = cellsOf(file, center);
  let sorted = sorting.next();
  while (!sorted.done) { await rest(); sorted = sorting.next(); }
  const cells = sorted.value, open = pits.length ? inPit(pits) : undefined, group = new THREE.Group(), up = new Map<Cell, THREE.Mesh | null>();
  const paint = new THREE.ShaderMaterial({ defines: { ...skin.defines, FADE: `${FAR}.0` }, vertexShader: vertex, fragmentShader: fragment, uniforms: skin.uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, ...BESIDE });
  let work: { cell: Cell; steps: ReturnType<typeof layCell> } | undefined, gone = false;
  const drop = (cell: Cell) => { const m = up.get(cell); if (m) { m.removeFromParent(); m.geometry.dispose(); } up.delete(cell); };
  const show = (cell: Cell, { position, about, index }: { position: number[]; about: number[]; index: number[] }) => {
    if (!index.length) return void up.set(cell, null);
    const g = new THREE.BufferGeometry(), n = position.length / 3, shape = new Int16Array(n * 3), kind = new Uint8Array(n);
    let low = Infinity;
    for (let i = 1; i < position.length; i += 3) low = Math.min(low, position[i]);
    // Whole centimeters across, and decimeters along, which start again every 3 km.
    for (let i = 0; i < n; i++) { shape[i * 3] = Math.round(about[i * 4] * 100); shape[i * 3 + 1] = Math.round(about[i * 4 + 1] * 10); shape[i * 3 + 2] = Math.round(about[i * 4 + 2] * 100); kind[i] = about[i * 4 + 3]; }
    g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute("aAbout", new THREE.BufferAttribute(shape, 3)); g.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
    g.setIndex(n < 65536 ? new THREE.Uint16BufferAttribute(index, 1) : new THREE.Uint32BufferAttribute(index, 1));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, paint);
    // Under the streets, which lie on top where the two meet.
    mesh.position.set(cell.x, 0, cell.z); mesh.renderOrder = 4.9;
    group.add(mesh); up.set(cell, mesh);
  };
  // The group stays empty until the view is known, so the graphics chip gets ready with one spot of the same paint. Otherwise the page freezes at the first path.
  await ready(new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)), paint));
  return {
    group,
    follows: walkingIn(cells),
    follow(x: number, z: number, distance: number, budget = 1.5): boolean {
      group.visible = distance < FAR;
      if (gone || !group.visible) return false;
      const reach = reachOf(distance, small), away = (c: Cell) => Math.hypot(c.x - x, c.z - z) - CELL * 0.71;
      for (const c of up.keys()) if (away(c) > reach + CELL) drop(c);
      const until = performance.now() + budget;
      do {
        if (work && away(work.cell) > reach) work = undefined;
        if (!work) {
          let next: Cell | undefined, near = reach;
          for (const c of cells.values()) if (!up.has(c)) { const d = away(c); if (d < near) { near = d; next = c; } }
          if (!next) return false;
          work = { cell: next, steps: layCell(next, ground, open) };
        }
        const step = work.steps.next();
        if (step.done) { show(work.cell, step.value); work = undefined; }
      } while (performance.now() < until);
      return true;
    },
    dispose() { gone = true; group.removeFromParent(); for (const c of [...up.keys()]) drop(c); paint.dispose(); },
  };
}

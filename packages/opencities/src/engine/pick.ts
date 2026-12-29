import * as THREE from "three";
import type { SceneData } from "./build.ts";
import { pairs } from "./facades.ts";
import { fenceOf, FENCE_HEIGHT } from "./fence.mjs";
import { CONTRIBUTED, type Landmark } from "./data.ts";
import { ROOF, type Part } from "./parts.ts";
import type { Rows } from "./squares.ts";
import { footing, type Ground } from "./hills.ts";

/** An upright solid standing in for a building, for finding what someone tapped. */
export type Solid = { contributed?: boolean; id: string; ring: THREE.Vector2[]; low: number; high: number; box: THREE.Box3; /** Original rows for street trim on ordinary buildings only. */ flat?: Rows["b"][number]; mansard?: { part: Part; group: RoofGroup }; /** A construction site, or its fence at street level. */ site?: boolean; /** The outline is only roughly right, so there may be gaps inside it. */ rough?: boolean; /** People can be inside it, such as on a bridge's road, and look out. */ open?: boolean; /** Ways through it at street level. */ gates?: Gate[]; /** It only dresses the buildings right behind it, such as a row of drawn fronts, so those get the tap. */ front?: boolean; /** The corners of its triangles, when only the shape itself can be tapped. */ shape?: Float32Array };
type RoofGroup = { foot: number; sum: number; count: number; height: number };
/** A straight way through a building, in meters: from a to b, half its width, and the height of its ceiling. */
export type Gate = { ax: number; az: number; bx: number; bz: number; half: number; top: number };

/** How far along a ray a shape's first triangle is, or infinity when the ray passes through a gap. */
function reach(ray: THREE.Ray, shape: Float32Array) {
  const [a, b, c, hit] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  let near = Infinity;
  for (let i = 0; i < shape.length; i += 9) if (ray.intersectTriangle(a.fromArray(shape, i), b.fromArray(shape, i + 3), c.fromArray(shape, i + 6), false, hit)) near = Math.min(near, hit.distanceTo(ray.origin));
  return near;
}

/** Where a spot is in a gate: how far along it and to the side of its middle line. Null past its ends or over its ceiling. */
export function inGate(g: Gate, x: number, y: number, z: number) {
  const dx = g.bx - g.ax, dz = g.bz - g.az, long = Math.hypot(dx, dz), along = ((x - g.ax) * dx + (z - g.az) * dz) / long;
  return along < 0 || along > long || y > g.top ? null : { along, side: ((x - g.ax) * dz - (z - g.az) * dx) / long, sin: dz / long, cos: -dx / long };
}

const hull = (points: THREE.Vector2[]) => {
  const p = [...points].sort((a, b) => a.x - b.x || a.y - b.y), turn = (o: THREE.Vector2, a: THREE.Vector2, b: THREE.Vector2) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = (list: THREE.Vector2[]) => list.reduce<THREE.Vector2[]>((h, q) => { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); return h; }, []);
  return [...half(p).slice(0, -1), ...half([...p].reverse()).slice(0, -1)];
};

/** The buildings of a square with one of these map ids. */
export const only = (rows: Rows, ids: Set<string>): Rows => {
  const has = (id: string | 0 | undefined) => Boolean(id) && ids.has(id as string);
  return { b: rows.b.filter((r) => has(r[1])), p: rows.p.filter((p) => has(p[9])), t: rows.t.filter((p) => has(p[9])), m: rows.m?.filter(([, m]) => has(m.id) || m.houses?.some(([id]) => has(id))) };
};

/** Only buildings with a map id can be tapped. `all` adds the others, which still stop people who walk. */
export function solidsOf(data: SceneData, ground: Ground, all = false, street?: { flat: Rows["b"]; ordinary: (id: string | 0) => boolean }): Solid[] {
  const out: Solid[] = [];
  const add = (id: string | 0, ring: THREE.Vector2[], low: number, high: number, rough?: boolean, gates?: Gate[], shape?: Float32Array, front?: boolean, site?: boolean, contributed = false) => {
    if ((!id && !all) || ring.length < 3) return;
    const box = new THREE.Box3();
    for (const p of ring) box.expandByPoint(new THREE.Vector3(p.x, low, -p.y));
    box.max.y = high;
    const solid: Solid = { id: id || "", ring, low, high, box, rough, ...(site && { site }), ...(contributed && { contributed: true }), ...(gates && { gates }), ...(shape && { shape }), ...(front && { front }) };
    out.push(solid);
    return solid;
  };
  for (const [i, [id, height, ...flat]] of data.buildings.entries()) {
    const ring = pairs(flat), { foot, rise } = footing(ground, ring);
    const solid = add(id, ring, foot, foot + rise + height / 2);
    // listed() puts the original flat roofs first, before the ones given a pitched roof.
    const row = street?.flat[i];
    if (solid && row && row[0] < (data.joinedFrom ?? Infinity) && street.ordinary(id)) solid.flat = row;
  }
  // partGeometry uses the lowest corner and the mean across the whole group, not each collision solid.
  const groups = new Map<number, RoofGroup>();
  if (street) for (const p of data.parts ?? []) {
    if (p[2] === ROOF.mansard && p[8] < CONTRIBUTED && street.ordinary(p[9])) groups.set(p[8], { foot: Infinity, sum: 0, count: 0, height: 0 });
  }
  for (const p of data.parts ?? []) {
    const ring = pairs(p.slice(10) as number[]), { foot, rise } = footing(ground, ring);
    const solid = add(p[9], ring, foot + (p[1] ? p[1] / 2 + rise : 0), foot + rise + p[0] / 2, undefined, undefined, undefined, undefined, undefined, p[8] >= CONTRIBUTED);
    const group = groups.get(p[8]);
    if (!group) continue;
    group.foot = Math.min(group.foot, foot);
    group.sum += (foot + rise) * ring.length;
    group.count += ring.length;
    group.height = Math.max(group.height, p[0] / 2);
    if (solid && p[2] === ROOF.mansard && street?.ordinary(p[9])) solid.mansard = { part: p, group };
  }
  for (const m of data.models ?? []) {
    if (all && m.site) {
      for (const { count, at, gate } of fenceOf(m.site.map(([x, y]) => [x / 2, y / 2]))) {
        for (const [from, to] of gate < 0 ? [[0, count]] : [[0, gate], [gate + 1, count]]) {
          const a = new THREE.Vector2(...at(from)), b = new THREE.Vector2(...at(to)), side = new THREE.Vector2(a.y - b.y, b.x - a.x).setLength(0.25);
          const levels: number[] = [];
          for (let j = from * 10; j <= to * 10; j++) { const [x, y] = at(j / 10); levels.push(ground(x, -y)); }
          add(m.id ?? 0, [a.clone().sub(side), b.clone().sub(side), b.add(side), a.add(side)], Math.min(...levels), Math.max(...levels) + FENCE_HEIGHT, undefined, undefined, undefined, undefined, true);
        }
      }
      continue;
    }
    // People walk along the road of a bridge, through its towers.
    if (all ? m.open : !m.id) continue;
    if (m.houses) {
      for (const [id, high, ...flat] of m.houses) { const ring = pairs(flat.map((v) => v / 5)); add(id, ring, Math.min(m.foot / 10, footing(ground, ring).foot), high / 10, true); }
      continue;
    }
    const sum = [0, 0, 0], points: THREE.Vector2[] = [], ups: number[] = [];
    let high = 0, low = m.foot / 10;
    for (let i = 0; i < m.corners.length; i += 3) { for (const j of [0, 1, 2]) sum[j] += m.corners[i + j]; points.push(new THREE.Vector2(sum[0] / 10, sum[2] / 10)); ups.push(sum[1] / 10); high = Math.max(high, sum[1] / 10); low = Math.min(low, sum[1] / 10); }
    add(m.id ?? 0, hull(points), low, high, true, m.gates?.map(([w, h, ax, ay, bx, by]) => ({ ax: ax / 10, az: -ay / 10, bx: bx / 10, bz: -by / 10, half: w / 20, top: (m.foot + h) / 10 })), m.hollow && !all ? new Float32Array(m.faces.flatMap(([, , ...c]) => c.flatMap((v) => [points[v].x, ups[v], -points[v].y]))) : undefined, Boolean(m.hollow && m.open) && !all, Boolean(m.site));
  }
  return out;
}

/** The blocks of landmarks that aren't buildings, such as bridges. `flat` turns a latitude and longitude into half meters from the center. */
export const blocksOf = (landmarks: Pick<Landmark, "id" | "shape">[] = [], flat: (at: [number, number]) => number[]): Solid[] => landmarks.flatMap(({ id, shape = [] }) => shape.map(({ ends, width, low, high }) => {
  const [a, b] = ends.map((e) => { const [x, y] = flat(e); return new THREE.Vector2(x / 2, y / 2); }), side = b.clone().sub(a).normalize().rotateAround(new THREE.Vector2(), Math.PI / 2).multiplyScalar(width / 2);
  const ring = [a.clone().sub(side), b.clone().sub(side), b.clone().add(side), a.clone().add(side)], box = new THREE.Box3();
  for (const p of ring) for (const y of [low, high]) box.expandByPoint(new THREE.Vector3(p.x, y, -p.y));
  return { id, ring, low, high, box, open: true };
}));
/** Whether a spot on the ground, as x and y, is inside an outline. */
export const holds = (ring: THREE.Vector2[], x: number, y: number) => ring.reduce((inside, a, i) => { const b = ring[(i + 1) % ring.length]; return a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x ? !inside : inside; }, false);

/** How far a spot on the ground is from an outline, in meters, and 0 inside it. */
export const apart = (ring: { x: number; y: number }[], x: number, y: number) => holds(ring as THREE.Vector2[], x, y) ? 0 : Math.min(...ring.map((a, i) => { const b = ring[(i + 1) % ring.length], dx = b.x - a.x, dy = b.y - a.y, k = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a.x + dx * k - x, a.y + dy * k - y); }));

/** How near its walls someone can go into a building, in meters. */
export const BESIDE = 25;
/** The closest building that someone on the street can go into, from any side. Near its door counts too, also while its walls are still loading. */
export function beside<T extends { id: string; reach: number }>(buildings: T[], doorOf: (b: T) => [x: number, y: number], solids: () => Solid[], x: number, y: number): T | null {
  let best: T | null = null, near = Infinity;
  for (const b of buildings) {
    const [dx, dy] = doorOf(b), door = Math.hypot(dx - x, dy - y);
    // Far from the door is far from the building, so nothing else has to be looked at.
    if (door > 500) continue;
    const wall = solids().reduce((m, s) => (s.id === b.id ? Math.min(m, apart(s.ring, x, y)) : m), Infinity), far = Math.min(wall, door);
    if ((wall < BESIDE || door < b.reach) && far < near) [near, best] = [far, b];
  }
  return best;
}

/** The first building a ray meets, and how far along the ray it is. With the ground, a building behind a hill doesn't count. */
export function pickAt(ray: THREE.Ray, solids: Solid[], ground?: Ground): { solid: Solid; far: number } | null {
  let best: Solid | null = null, near = Infinity;
  const hit = new THREE.Vector3(), { origin: o, direction: d } = ray;
  for (const s of solids) {
    if (!ray.intersectBox(s.box, hit)) continue;
    if (s.open && o.y > s.low && o.y < s.high && holds(s.ring, o.x, -o.z)) continue;
    let t = Infinity;
    s.ring.forEach((a, i) => {
      const b = s.ring[(i + 1) % s.ring.length], ex = b.x - a.x, ez = -b.y + a.y, det = d.x * ez - d.z * ex;
      if (Math.abs(det) < 1e-9) return;
      const wx = a.x - o.x, wz = -a.y - o.z, k = (wx * ez - wz * ex) / det, along = (wx * d.z - wz * d.x) / det, up = o.y + d.y * k;
      if (k > 0 && along >= 0 && along <= 1 && up >= s.low && up <= s.high && !s.gates?.some((g) => Math.abs(inGate(g, o.x + d.x * k, up, o.z + d.z * k)?.side ?? Infinity) < g.half)) t = Math.min(t, k);
    });
    if (d.y < 0) {
      const k = (s.high - o.y) / d.y, x = o.x + d.x * k, y = -(o.z + d.z * k);
      if (k > 0 && holds(s.ring, x, y)) t = Math.min(t, k);
    }
    if (t < near && s.site && !s.shape && ground && o.y + d.y * t > ground(o.x + d.x * t, o.z + d.z * t) + FENCE_HEIGHT) continue;
    if (t < near && s.shape) t = reach(ray, s.shape);
    // A front stands up to 3 m before the building it dresses, and that building has the page people want.
    if (s.front) t += 3;
    if (t < near) [near, best] = [t, s];
  }
  // Steps grow with the distance. The last part is the building's own foot, which may be in a slope.
  if (best && ground) for (let k = 2; k < near - 6; k += Math.max(2, k * 0.03)) if (ground(o.x + d.x * k, o.z + d.z * k) > o.y + d.y * k + 0.5) return null;
  return best && { solid: best, far: near };
}
/** What stands in these squares right now, for later: `ready` and what was worked out before, and for the rest only its rows, which are read when someone asks. What comes, leaves or changes meanwhile makes no difference. */
export function standing(ready: Solid[], squares: Iterable<{ rows: Rows; solids?: Solid[]; walls?: Solid[] }>, read: (rows: Rows, all?: boolean) => Solid[]) {
  // A building that gets its real walls gets new rows in the same square, so the square is copied and the rows aren't.
  const first = [...ready], then = Array.from(squares, ({ rows, solids, walls }) => ({ rows: { ...rows }, solids, walls }));
  let all: Solid[] | null = null;
  return () => (all ??= [...first, ...then.flatMap((s) => s.solids ?? read(s.rows)), ...then.flatMap((s) => s.walls ?? read(s.rows, true))]);
}
/** The first building a ray meets. */
export const pick = (ray: THREE.Ray, solids: Solid[], ground?: Ground) => pickAt(ray, solids, ground)?.solid ?? null;

/** A see-through shell around the chosen building. */
export function shell(solids: Solid[]) {
  const position: number[] = [];
  for (const { ring, low, high } of solids) {
    const c = ring.reduce((m, p) => m.add(p), new THREE.Vector2()).divideScalar(ring.length), out = ring.map((p) => p.clone().add(p.clone().sub(c).setLength(0.7))), top = high + 0.7;
    out.forEach((a, i) => { const b = out[(i + 1) % out.length]; position.push(a.x, low, -a.y, b.x, low, -b.y, b.x, top, -b.y, a.x, low, -a.y, b.x, top, -b.y, a.x, top, -a.y); });
    for (const t of THREE.ShapeUtils.triangulateShape(out, [])) for (const i of t) position.push(out[i].x, top, -out[i].y);
  }
  return new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
}

/** How much of a landmark shows from a spot, from 0 to 1: the share of `spots` on it that nothing else hides. `ids` are all of its buildings, so one in front of another hides nothing. */
export const seenOf = (eye: THREE.Vector3, spots: THREE.Vector3[], solids: Solid[], ids: Set<string>, ground?: Ground) => spots.filter((to) => ids.has(pick(new THREE.Ray(eye, to.clone().sub(eye).normalize()), solids, ground)?.id ?? "")).length / spots.length;

/** Reads walls a little at a time, so the page keeps moving. It starts again when they change meanwhile, and gives null once nobody needs them. */
export async function wallsInSteps<R>(from: readonly R[], read: (rows: R) => Solid[], version: () => number, stopped: () => boolean, pause: () => Promise<void>, budget = 8) {
  for (;;) {
    const start = version(), all: Solid[] = [];
    let since = performance.now();
    for (const rows of from) {
      if (stopped()) return null;
      for (const s of read(rows)) all.push(s);
      if (performance.now() - since < budget) continue;
      await pause();
      if (version() !== start) break;
      since = performance.now();
    }
    if (stopped()) return null;
    if (version() === start) return all;
  }
}

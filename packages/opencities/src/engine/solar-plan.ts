import * as THREE from "three";
import { buildingGeometry } from "./build.ts";
import { pairs, rollOf } from "./facades.ts";
import { unpack } from "./garden-kinds.mjs";
import type { Ground } from "./hills.ts";
import type { Model } from "./models.ts";
import { type Part, partGeometry } from "./parts.ts";
import type { Look } from "./shaders.ts";
import { KIND, packSheets, type Sheet, type SolarFile } from "./solar-sheets.ts";
import type { Rows, Spot } from "./squares.ts";

// Lays solar panels on the city's own roofs when the site is built, so the viewer only draws them.
// It reads each roof from the triangles that the viewer would draw. So a new kind of roof needs nothing here.

/** `solar.json` as the builder writes it: [map id, "roof", "ground", "cover" or "", outline or spot, how many panels]. `old` holds historic districts. */
export type SolarMap = { panels: [id: string, where: string, line: number[], count?: number][]; old?: [id: string, line: number[]][] };
/** Meters: one panel, the free edge that installers leave around a roof, and how far panels stand off it. */
const WIDE = 1.05, LONG = 1.75, EDGE = 0.4, OFF = 0.12;
/** Panels on a flat roof lean this much, in radians, on rows this far apart in meters. */
const LEAN = (10 * Math.PI) / 180, ROW = 1.42;
const TAU = Math.PI * 2;

type P = [x: number, y: number];
const inside = ([x, y]: P, ring: P[]) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, ay] = ring[i], [bx, by] = ring[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c; } return c; };
const sizeOf = (ring: P[]) => Math.abs(ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0)) / 2;
const middle = (ring: P[]): P => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
const longest = (ring: P[]) => { let far = 0, turn = 0; ring.forEach(([x, y], i) => { const [a, b] = ring[(i + 1) % ring.length], d = Math.hypot(a - x, b - y); if (d > far) { far = d; turn = Math.atan2(a - x, b - y); } }); return turn; };
/** How far two directions are apart, from 0 to half a turn. */
const apart = (a: number, b: number) => Math.abs(THREE.MathUtils.euclideanModulo(a - b + Math.PI, TAU) - Math.PI);

/** A flat piece of a roof. A spot on it is `u` meters along the slope and `v` meters up it, seen from the front. */
type Plane = { face: number; tilt: number; /** Height over x 0, y 0, and how much it drops for each meter east and north. */ base: number; drop: P; triangles: number[]; flat: boolean };
/** The parts of a roof that face the sky, from triangles in the scene's meters. */
export function planesOf(at: ArrayLike<number>, order: ArrayLike<number>) {
  const planes = new Map<string, Plane>(), all: number[] = [], own: Plane[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  // A flat roof can still slope a little. Far from the center of the map that adds up, so its height counts the slope too.
  const heightOn = (p: Plane, x: number, y: number) => p.base - p.drop[0] * x - p.drop[1] * y;
  for (let i = 0; i < order.length; i += 3) {
    a.fromArray(at as number[], order[i] * 3); b.fromArray(at as number[], order[i + 1] * 3); c.fromArray(at as number[], order[i + 2] * 3);
    n.copy(b).sub(a).cross(c.clone().sub(a));
    const size = n.length();
    if (size < 0.02) continue;
    n.divideScalar(n.y < 0 ? -size : size);
    // Panels never go on a wall or a very steep roof.
    if (n.y < 0.7) continue;
    const tilt = Math.acos(Math.min(1, n.y)), flat = tilt < 0.05, face = flat ? 0 : THREE.MathUtils.euclideanModulo(Math.atan2(n.x, -n.z), TAU), base = a.dot(n) / n.y;
    let key = flat ? `flat ${Math.round(base * 5)}` : `${Math.round(n.x * 25)} ${Math.round(n.z * 25)} ${Math.round(base * n.y * 4)}`;
    // Two sides of a low gable can share that height over x 0, y 0. They are one piece only where the first side's slope fits the other too.
    if (flat) for (let p = planes.get(key); p && [a, b, c].some((q) => Math.abs(heightOn(p!, q.x, -q.z) - q.y) > 0.21); p = planes.get(key)) key += "+";
    const plane = planes.get(key) ?? { face, tilt: flat ? 0 : tilt, base, drop: [n.x / n.y, -n.z / n.y] as P, triangles: [], flat };
    planes.set(key, plane);
    const t = [a.x, -a.z, b.x, -b.z, c.x, -c.z];
    plane.triangles.push(...t); all.push(...t); own.push(plane);
  }
  const holds = (t: number[], i: number, x: number, y: number) => {
    const s = (k: number, l: number) => (t[i + l] - t[i + k]) * (y - t[i + k + 1]) - (t[i + l + 1] - t[i + k + 1]) * (x - t[i + k]), p = s(0, 2), q = s(2, 4), r = s(4, 0);
    return (p >= -1e-3 && q >= -1e-3 && r >= -1e-3) || (p <= 1e-3 && q <= 1e-3 && r <= 1e-3);
  };
  /** What someone looking down sees at a spot. */
  const topAt = (x: number, y: number) => {
    let best: Plane | null = null, up = -Infinity;
    for (let i = 0; i < own.length; i++) if (holds(all, i * 6, x, y)) { const h = heightOn(own[i], x, y); if (h > up) [best, up] = [own[i], h]; }
    return best;
  };
  return { planes: [...planes.values()], topAt, heightOn };
}
type Roof = ReturnType<typeof planesOf>;

/** The axes of a sheet that faces `face`: along it, seen from the front, and up its slope, on the map. */
const axes = (face: number) => ({ ux: Math.cos(face), uy: -Math.sin(face), vx: -Math.sin(face), vy: -Math.cos(face) });

/** Joins the cells that are filled into as few rectangles as possible. `each` gives a rectangle's first column and row, and how many it spans. */
function join(cells: boolean[][], stacked: boolean, each: (col: number, row: number, cols: number, rows: number) => void) {
  const open = cells.map((r) => [...r]);
  open.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      if (!row[i]) continue;
      let cols = 1, rows = 1;
      while (row[i + cols]) cols++;
      const full = (r?: boolean[]) => { for (let k = i; k < i + cols; k++) if (!r?.[k]) return false; return true; };
      while (stacked && full(open[j + rows]) && !open[j + rows][i - 1] && !open[j + rows][i + cols]) rows++;
      for (let l = j; l < j + rows; l++) open[l].fill(false, i, i + cols);
      each(i, j, cols, rows);
    }
  });
}

/** How panels are laid on one plane. */
type Way = { face: number; /** Only this part of it, and all of that. */ ring?: P[] | null; /** The free edge that installers leave. */ edge?: number; kind: number; /** Panels on their long side on a slope, for low roofs. */ lying?: boolean; /** Whether a spot is free. */ free?: (p: P) => boolean; choose?: (cells: boolean[][]) => boolean[][] };
function cover(roof: Roof, plane: Plane, { face, ring = null, edge = 0, kind, lying = false, free, choose = (c) => c }: Way): Sheet[] {
  const { ux, uy, vx, vy } = axes(face), cos = Math.cos(plane.tilt), corners: P[] = ring ?? [];
  if (!ring) for (let i = 0; i < plane.triangles.length; i += 2) corners.push([plane.triangles[i], plane.triangles[i + 1]]);
  const us = corners.map(([x, y]) => x * ux + y * uy), vs = corners.map(([x, y]) => x * vx + y * vy), u0 = Math.min(...us) + edge, u1 = Math.max(...us) - edge, v0 = Math.min(...vs) + edge, v1 = Math.max(...vs) - edge;
  // Rows on a flat roof lie on their long side. On a slope the panels stand upright.
  const wide = plane.flat || lying ? LONG : WIDE, deep = plane.flat ? ROW : (lying ? WIDE : LONG) * cos, fit = (long: number, one: number) => (ring ? Math.max(1, Math.round(long / one)) : Math.floor(long / one));
  const cols = fit(u1 - u0, wide), rows = fit(v1 - v0 + (plane.flat ? ROW - WIDE : 0), deep);
  if (cols < 1 || rows < 1 || cols * rows > 60_000) return [];
  // The map's outline is a little larger or smaller than a whole number of panels, so they stretch to fill it.
  const cu = ring ? THREE.MathUtils.clamp((u1 - u0) / cols, wide * 0.8, wide * 1.25) : wide, cv = ring ? THREE.MathUtils.clamp((v1 - v0) / rows, deep * 0.8, deep * 1.25) : deep;
  const left = (u0 + u1 - cols * cu) / 2, low = (v0 + v1 - rows * cv) / 2, at = (u: number, v: number): P => [u * ux + v * vx, u * uy + v * vy];
  const half = ring ? 0.4 : 0.5, reach = [[0, 0], [-half, -half], [half, -half], [half, half], [-half, half]];
  const cells = Array.from({ length: rows }, (_, j) => Array.from({ length: cols }, (_, i) => {
    const u = left + (i + 0.5) * cu, v = low + (j + 0.5) * cv;
    if ((ring && !inside(at(u, v), ring)) || (free && !free(at(u, v)))) return false;
    return reach.every(([p, q]) => { const [x, y] = at(u + p * (cu + 2 * edge), v + q * (cv + 2 * edge)); return roof.topAt(x, y) === plane; });
  }));
  const out: Sheet[] = [], tilt = plane.flat ? LEAN : plane.tilt;
  join(choose(cells), !plane.flat, (i, j, n, m) => {
    const u = left + (i + n / 2) * cu, v = low + (j + m / 2) * cv, [x, y] = at(u, v), up = plane.flat ? Math.min(WIDE, cv) : (m * cv) / cos;
    // The lower edge of a leaning row stands just over the roof. A row is level, so on a roof that slopes a little its end at the higher side decides.
    const under = plane.flat ? Math.max(...[-1, 1].map((side) => roof.heightOn(plane, ...at(u + (side * n * cu) / 2, v - (up / 2) * Math.cos(LEAN))))) : roof.heightOn(plane, x, y);
    out.push({ x, z: -y, y: under + (plane.flat ? OFF + (up / 2) * Math.sin(LEAN) : OFF / cos), face, tilt, across: n * cu, up, cols: n, rows: m, kind });
  });
  return out;
}
/** Panels on a flat roof line up with the building, on the side nearest to the sun's. */
const nearestSide = (turn: number, sunny: number) => [0, 1, 2, 3].map((k) => turn + (k * TAU) / 4).reduce((a, b) => (apart(b, sunny) < apart(a, sunny) - 1e-6 ? b : a));

/** The best full rectangle of about this many panels. */
function block(cells: boolean[][], most: number) {
  let best = { size: 0, i: 0, j: 0, n: 0, m: 0 };
  const run = cells.map((r) => { const out = new Array(r.length).fill(0); for (let i = r.length - 1; i >= 0; i--) out[i] = r[i] ? 1 + (out[i + 1] ?? 0) : 0; return out as number[]; });
  for (let j = 0; j < cells.length; j++) for (let i = 0; i < cells[j].length; i++) {
    let n = Infinity;
    for (let m = 1; j + m <= cells.length && m <= 4; m++) {
      n = Math.min(n, run[j + m - 1][i]);
      if (!n) break;
      const wide = Math.min(n, Math.ceil(most / m)), size = Math.min(most, wide * m) - 0.1 * Math.max(0, wide - 9) + 0.01 * j;
      if (size > best.size) best = { size, i, j, n: wide, m };
    }
  }
  return cells.map((r, j) => r.map((_, i) => best.size > 0 && j >= best.j && j < best.j + best.m && i >= best.i && i < best.i + best.n));
}

/** Whether a spot is under panels that are already there. */
const under = (list: Sheet[], [x, y]: P) => list.some((s) => { const { ux, uy, vx, vy } = axes(s.face), dx = x - s.x, dy = y + s.z; return Math.abs(dx * ux + dy * uy) < s.across / 2 + 0.5 && Math.abs(dx * vx + dy * vy) < (s.up / 2) * Math.cos(s.tilt) + 0.5; });
/** Panels on the sunniest slopes of a house, where the map doesn't say which. `near` keeps them within some meters of a spot, and clear of the ones in `there`. */
export function likely(roof: Roof, latitude: number, turn: number, seed: number, most: number, near?: { at: P; within: number; there: Sheet[] }): Sheet[] {
  const sunny = latitude < 0 ? 0 : Math.PI, far = Math.min(1, Math.abs(latitude) / 35), kind = rollOf(seed, 887) < 0.7 ? KIND.black : KIND.blue;
  const free = near && ((p: P) => Math.hypot(p[0] - near.at[0], p[1] - near.at[1]) < near.within && !under(near.there, p));
  const tries = roof.planes.map((plane) => {
    const t = plane.triangles;
    let size = 0, close = !near;
    for (let i = 0; i < t.length; i += 6) {
      size += Math.abs((t[i + 2] - t[i]) * (t[i + 5] - t[i + 1]) - (t[i + 4] - t[i]) * (t[i + 3] - t[i + 1])) / 2;
      if (near && Math.min(t[i], t[i + 2], t[i + 4]) < near.at[0] + near.within && Math.max(t[i], t[i + 2], t[i + 4]) > near.at[0] - near.within && Math.min(t[i + 1], t[i + 3], t[i + 5]) < near.at[1] + near.within && Math.max(t[i + 1], t[i + 3], t[i + 5]) > near.at[1] - near.within) close = true;
    }
    // A slope that faces away gets less sun, and more so far from the equator.
    const sun = plane.flat ? 0.95 : 1 - (0.15 + 0.5 * far) * Math.min(1, plane.tilt / 0.5) * (1 - Math.cos(apart(plane.face, sunny))) / 2;
    return { plane, worth: close ? Math.min(size / 2.2, most) * sun ** 2 : 0 };
  }).filter((t) => t.worth > 0).sort((a, b) => b.worth - a.worth).slice(0, 4);
  // On small roofs installers turn the panels on their side, or go closer to the edge.
  for (const [edge, lying] of [[EDGE, false], [0.2, true], [0.1, false]] as const) {
    const out: Sheet[] = [];
    let left = most;
    for (const { plane } of tries) {
      if (left < 4) break;
      const made = cover(roof, plane, { face: plane.flat ? nearestSide(turn, sunny) : plane.face, edge, kind, lying, free, choose: (cells) => block(cells, left) }), n = made.reduce((s, p) => s + p.cols * p.rows, 0);
      if (n < 4) continue;
      out.push(...made); left -= n;
      // Most homes use one or two slopes.
      if (n >= most * 0.6) break;
    }
    if (out.length) return out;
  }
  return [];
}

const post = (x: number, y: number, low: number, high: number): Sheet => ({ x, z: -y, y: (low + high) / 2, face: 0, tilt: Math.PI / 2, across: 0.14, up: high - low, cols: 1, rows: 1, kind: KIND.steel });
/** Rows of panels on the ground, or one roof of them on posts. */
export function standing(ring: P[], where: string, latitude: number, ground: Ground, clear: (p: P) => boolean, table = 12): Sheet[] {
  const sunny = latitude < 0 ? 0 : Math.PI, canopy = where === "cover", out: Sheet[] = [], long = longest(ring), across = axes(long + Math.PI / 2), us = ring.map(([x, y]) => x * across.ux + y * across.uy), vs = ring.map(([x, y]) => x * across.vx + y * across.vy);
  const thin = Math.min(Math.max(...us) - Math.min(...us), Math.max(...vs) - Math.min(...vs)) < 7;
  // One long table as the map has it, or rows that face the sun.
  const face = canopy || thin ? nearestSide(long + Math.PI / 2, sunny) : sunny, tilt = canopy ? 0.09 : THREE.MathUtils.clamp((Math.abs(latitude) * 0.7 * Math.PI) / 180, 0.17, 0.52), cos = Math.cos(tilt), { ux, uy, vx, vy } = axes(face);
  const pu = ring.map(([x, y]) => x * ux + y * uy), pv = ring.map(([x, y]) => x * vx + y * vy), [u0, u1, v0, v1] = [Math.min(...pu), Math.max(...pu), Math.min(...pv), Math.max(...pv)], at = (u: number, v: number): P => [u * ux + v * vx, u * uy + v * vy];
  const one = canopy || thin, depth = v1 - v0, up = one ? depth / cos : 2 * LONG, pitch = one ? depth : up * cos + Math.max(1.8, (up * Math.sin(tilt)) / Math.tan(THREE.MathUtils.clamp(((66 - Math.abs(latitude)) * Math.PI) / 180, 0.25, 1.2)));
  if (one && depth < 0.8) return [];
  const lines = one ? 1 : Math.max(1, Math.floor((depth + pitch - up * cos) / pitch)), low = (v0 + v1 - (lines - 1) * pitch) / 2;
  for (let j = 0; j < lines; j++) {
    const v = one ? (v0 + v1) / 2 : low + j * pitch, n = Math.max(1, Math.round((u1 - u0) / WIDE)), step = (u1 - u0) / n, most = Math.max(4, Math.round(table / WIDE)), rows = Math.max(1, Math.round(up / LONG));
    let from = -1;
    for (let i = 0; i <= n; i++) {
      const on = i < n && (() => { const p = at(u0 + (i + 0.5) * step, v); return inside(p, ring) && clear(p); })();
      if (on && from < 0) from = i;
      if (from < 0 || (on && i - from < most)) continue;
      const cols = i - from, u = u0 + (from + cols / 2) * step, [x, y] = at(u, v);
      from = on ? i : -1;
      if (cols < 2 && n > 2) continue;
      const wide = cols * step, ends = [-1, 1].map((k) => at(u + (k * wide) / 2, v)), foot = Math.max(ground(x, -y), ...ends.map(([a, b]) => ground(a, -b))), high = foot + (canopy ? 3.2 : 0.7 + (up / 2) * Math.sin(tilt));
      out.push({ x, z: -y, y: high, face, tilt, across: wide - (one ? 0 : 0.12), up, cols, rows, kind: KIND.blue });
      for (const k of wide > 5 || canopy ? [-1, 1] : [0]) for (const side of canopy && up > 7 ? [-1, 1] : [0]) {
        const [a, b] = at(u + k * (wide / 2 - Math.min(1.2, wide / 5)), v + side * up * 0.3 * cos);
        out.push(post(a, b, ground(a, -b) - 0.2, high + side * up * 0.3 * Math.sin(tilt) - 0.06));
      }
    }
  }
  return out;
}

type Known = { name?: string; use?: string };
const HOMES = /^(house|residential|detached|semidetached_house|semi|terrace|bungalow|villa|cabin)$/;
/** One building as it is drawn: its number, id and outline, its height, and how to make its shape. */
type House = { key: string; number: number; id: string | 0; ring: P[]; high: number; /** Whether the viewer furnishes its flat roofs near the camera, unless they have panels. */ furnished: boolean; home: boolean; make: () => THREE.BufferGeometry };

/** Everything that the map draws as a building of its own, square by square. */
function housesOf(spots: Spot[], rows: Map<string, Rows>, details: Map<string, Part[]>, ground: Ground, look: Look) {
  const houses: House[] = [], ringOf = (flat: number[]): P[] => pairs(flat).map((p) => [p.x, p.y]), box = (ring: P[]) => { const s = sizeOf(ring); return s >= 45 && s <= 450; };
  for (const { key } of spots) {
    const own = rows.get(key)!;
    for (const [number, id, height, ...flat] of own.b) { const ring = ringOf(flat); houses.push({ key, number, id, ring, high: height / 2, furnished: true, home: box(ring) && height <= 18, make: () => buildingGeometry({ buildings: [[id, height, ...flat]], stadiums: [] }, ground, () => 0, look, [number]) }); }
    for (const list of [own.t, own.p]) {
      const groups = new Map<number, Part[]>();
      for (const p of list) { const g = groups.get(p[8]); if (g) g.push(p); else groups.set(p[8], [p]); }
      for (const [number, light] of groups) {
        // Up close people see every section of a detailed building, so its panels lie on those.
        const parts = details.get(String(light[0][9])) ?? light;
        const rings = parts.map((p) => ringOf(p.slice(10) as number[])), high = Math.max(...parts.map((p) => p[0])) / 2;
        rings.forEach((ring, i) => houses.push({ key, number, id: parts[0][9], ring, high, furnished: list === own.p, home: !i && parts.length === 1 && box(ring) && high <= 12 && parts[0][2] !== 2 && !parts[0][1], make: () => partGeometry(parts, () => 0, ground, look) }));
      }
    }
  }
  return houses;
}

/** Says whether a 3D model stands over a spot. */
function shapesOf(models: Model[]) {
  const shapes = models.map((m) => {
    // Its corners are changes from the one before, in decimeters.
    const at: number[] = [], sum = [0, 0, 0], box = [Infinity, Infinity, -Infinity, -Infinity];
    for (let k = 0; k < m.corners.length; k += 3) { for (const j of [0, 1, 2]) sum[j] += m.corners[k + j]; const x = sum[0] / 10, y = sum[2] / 10; at.push(x, y); box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
    return { at, box, faces: m.faces };
  });
  return ([x, y]: P) => shapes.some(({ at, box, faces }) => x >= box[0] && y >= box[1] && x <= box[2] && y <= box[3] && faces.some((f) => {
    for (let i = 2; i < f.length; i += 3) { const [a, b, c] = [f[i], f[i + 1], f[i + 2]].map((k): P => [at[(k as number) * 2], at[(k as number) * 2 + 1]]); if (inside([x, y], [a, b, c])) return true; }
    return false;
  }));
}

const CELL = 60;
/** Lays every panel of a place. `share` is how many of its houses have panels, or nothing where nobody knows. */
export function planSolar({ map, center, spots, rows, details = new Map(), ground, look, facts = {}, landmarks = [], share = 0, models = [] }: { map: SolarMap; center: [number, number]; spots: Spot[]; rows: Map<string, Rows>; details?: Map<string, Part[]>; ground: Ground; look: Look; facts?: Record<string, Known>; landmarks?: string[]; share?: number; /** 3D models of landmarks, which bring their own panels. */ models?: Model[] }) {
  const kx = 111320 * Math.cos((center[0] * Math.PI) / 180), to = ([lat, lon]: [number, number]): P => [(lon - center[1]) * kx, (lat - center[0]) * 111320], latitude = center[0], sunny = latitude < 0 ? 0 : Math.PI;
  const houses = housesOf(spots, rows, details, ground, look), grid = new Map<string, House[]>(), old = (map.old ?? []).map(([, line]) => unpack(line).map(to));
  for (const h of houses) {
    const xs = h.ring.map((p) => p[0]), ys = h.ring.map((p) => p[1]);
    for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++) for (let j = Math.floor(Math.min(...ys) / CELL); j <= Math.floor(Math.max(...ys) / CELL); j++) { const k = `${i},${j}`, l = grid.get(k); if (l) l.push(h); else grid.set(k, [h]); }
  }
  /** The highest building at a spot. */
  const over = (p: P) => (grid.get(`${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)}`) ?? []).filter((h) => inside(p, h.ring)).reduce<House | undefined>((a, b) => (a && a.high >= b.high ? a : b), undefined);
  /** The nearest building, for a spot that was drawn right next to it. */
  const beside = (p: P) => {
    let best: House | undefined, far = 8;
    const i = Math.floor(p[0] / CELL), j = Math.floor(p[1] / CELL);
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const h of grid.get(`${i + a},${j + b}`) ?? []) h.ring.forEach(([x, y], k) => {
      const [u, v] = h.ring[(k + 1) % h.ring.length], dx = u - x, dy = v - y, t = THREE.MathUtils.clamp(((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(p[0] - x - dx * t, p[1] - y - dy * t);
      if (d < far) [best, far] = [h, d];
    });
    return best;
  };
  const modeled = shapesOf(models);
  const squares: Record<string, number[]> = {}, sheets = new Map<string, Sheet[]>(), on = new Set<number>(), done = new Map<string, Sheet[]>(), roofs = new Map<string, Roof>(), name = (h: House) => `${h.key} ${h.number}`;
  const roofOf = (h: House) => {
    const own = roofs.get(name(h));
    if (own) return own;
    const g = h.make(), made = planesOf(g.attributes.position.array, g.index!.array);
    // Arrays of one building come one after another, so only the last roofs are kept.
    if (roofs.size > 200) roofs.clear();
    roofs.set(name(h), made);
    return made;
  };
  const put = (key: string, list: Sheet[]) => { const own = sheets.get(key); if (own) own.push(...list); else sheets.set(key, [...list]); };
  const counts = { roofs: 0, ground: 0, missed: 0, likely: 0, homes: 0 };
  const settle = (h: House, list: Sheet[]) => { put(h.key, list); const own = done.get(name(h)); if (own) own.push(...list); else done.set(name(h), [...list]); if (h.furnished) on.add(h.number); };
  /** What a home usually has: 10 to 26 panels. */
  const usual = (seed: number) => 10 + Math.floor(17 * rollOf(seed, 883));

  const fields = map.panels.filter(([, where, line]) => where === "ground" && line.length > 2).reduce((s, [, , line]) => s + sizeOf(unpack(line).map(to)), 0), table = fields > 1_500_000 ? 60 : fields > 300_000 ? 30 : 12;
  for (const [id, where, line, count] of map.panels) {
    const ring = unpack(line).map(to), mid = ring.length > 2 ? middle(ring) : ring[0], seed = parseInt(id.slice(1)) % 1e6;
    if (where !== "ground" && modeled(mid)) { counts.missed++; continue; }
    const seen = ring.length > 2 ? [mid, ...ring.map(([x, y]): P => [x + (mid[0] - x) * 0.2, y + (mid[1] - y) * 0.2])] : [mid], h = where === "ground" ? undefined : seen.map(over).find(Boolean) ?? (ring.length < 3 ? beside(mid) : undefined);
    if (!h) {
      // A roof that this map doesn't draw has nowhere for its panels. Without a word from the map, only large ones are kept: a field, or a canopy over parking.
      if (where === "roof" || ring.length < 3 || (where === "" && sizeOf(ring) < 300)) { counts.missed++; continue; }
      const list = standing(ring, where || (sizeOf(ring) < 5000 ? "cover" : "ground"), latitude, ground, (p) => !over(p), table);
      put("", list); if (list.length) counts.ground++; else counts.missed++;
      continue;
    }
    const roof = roofOf(h);
    let list: Sheet[] = [];
    if (ring.length > 2) {
      const made = roof.planes.map((plane) => cover(roof, plane, { face: plane.flat ? nearestSide(longest(ring), sunny) : plane.face, ring, kind: rollOf(seed, 887) < 0.6 ? KIND.black : KIND.blue })), many = made.map((l) => l.reduce((n, s) => n + s.cols * s.rows, 0)), most = Math.max(...many);
      // A few panels on a small step of the roof, such as the lift housing that we estimate, would only look odd.
      list = made.filter((_, i) => many[i] >= most * 0.15).flat();
    }
    // The map gives only a spot, or its outline doesn't fit the roof that we draw. Several homes in a row can be one building here, so each spot gets its own panels.
    if (!list.length) {
      const there = done.get(name(h)) ?? [], most = Math.min(400, count || (ring.length > 2 ? Math.max(4, Math.round(sizeOf(ring) / (WIDE * LONG))) : Math.min(14, usual(seed)))), room = Math.sqrt(most) + 2.5;
      for (const within of [room, room * 2]) if (!list.length) list = likely(roof, latitude, longest(h.ring), seed, most, { at: mid, within, there });
    }
    if (list.length) { settle(h, list); counts.roofs++; } else counts.missed++;
  }

  if (share > 0) {
    const famous = new Set(landmarks), homes = houses.filter((h) => h.home && !facts[h.id]?.name && !famous.has(String(h.id)) && (!facts[h.id]?.use || HOMES.test(facts[h.id].use!)));
    const have = homes.filter((h) => done.has(name(h))).length, rest = homes.length - have;
    // The map's own panels count toward the share. Where it has them all, none are added.
    const chance = rest ? Math.max(0, homes.length * share - have) / rest : 0;
    counts.homes = homes.length;
    for (const h of homes) {
      if (done.has(name(h)) || rollOf(h.id ? parseInt(h.id.slice(1)) % 1e6 : h.number, 881) >= chance) continue;
      const mid = middle(h.ring);
      if (old.some((r) => inside(mid, r))) continue;
      const list = likely(roofOf(h), latitude, longest(h.ring), h.number, usual(h.number));
      if (list.length) { settle(h, list); counts.likely++; }
    }
  }
  for (const [key, list] of sheets) if (list.length) squares[key] = packSheets(list);
  return { file: { squares, on: [...on].sort((a, b) => a - b) } satisfies SolarFile, counts };
}

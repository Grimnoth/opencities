import * as THREE from "three";
import { CONTRIBUTED } from "./data.ts";
import { pairs } from "./facades.ts";
import type { Part } from "./parts.ts";

/** A contributed building with more triangles than this shows all of its detail only up close. */
export const HEAVY = 5000;
/** About how many triangles its simple version may have, which everyone sees from farther away. A 3D model's light version has up to 5,000. */
export const SIMPLE = 4000;
/** A detailed building made of sections. Its file is named after its map id. */
export type Heavy = [group: number, id: string, triangles: number];

const DOME = 2, POINT = 1;
/** About how many triangles a section takes: its walls, then its roof. A dome has seven rings. */
export const trianglesOf = (part: Part) => { const n = (part.length - 10) / 2; return n * 2 + (part[2] === DOME ? n * 14 : part[2] === POINT ? n * 2 : n); };
const count = (parts: Part[]) => parts.reduce((n, p) => n + trianglesOf(p), 0);

/** An outline without the corners that stand out less than `by`, in half meters. */
function thin(ring: number[], by: number): number[] {
  const at = pairs(ring).map((p) => p.multiplyScalar(2)), far = at.reduce((b, p, i) => (p.distanceTo(at[0]) > at[b].distanceTo(at[0]) ? i : b), 0), keep = new Set([0, far]), line = new THREE.Line3(), on = new THREE.Vector3();
  const walk = (a: number, b: number) => {
    line.set(new THREE.Vector3(at[a].x, at[a].y, 0), new THREE.Vector3(at[b % at.length].x, at[b % at.length].y, 0));
    let most = by, which = -1;
    for (let i = a + 1; i < b; i++) { const p = new THREE.Vector3(at[i].x, at[i].y, 0), d = p.distanceTo(line.closestPointToPoint(p, true, on)); if (d > most) { most = d; which = i; } }
    if (which < 0) return;
    keep.add(which); walk(a, which); walk(which, b);
  };
  walk(0, far); walk(far, at.length);
  // An outline that folded over itself, or lost much of its ground, keeps more of its corners.
  const less = () => (by > 0.5 ? thin(ring, by / 1.4) : ring);
  if (keep.size < 3) return less();
  const out = [...keep].sort((a, b) => a - b).flatMap((i) => [ring[i * 2], ring[i * 2 + 1]]), area = (r: number[]) => THREE.ShapeUtils.area(pairs(r)), was = area(ring), now = area(out);
  return was * now > 0 && Math.abs(now) > Math.abs(was) * 0.7 ? out : less();
}
/** Joins small sections that are close together and look the same, so nothing goes missing. `cell` is in half meters. */
function join(parts: Part[], cell: number): Part[] {
  const groups = new Map<string, Part[]>(), at = (v: number) => Math.floor(v / cell);
  parts.forEach((p, i) => {
    const box = new THREE.Box2().setFromPoints(pairs(p.slice(10) as number[])), size = box.getSize(new THREE.Vector2()), c = box.getCenter(new THREE.Vector2());
    const key = Math.max(size.x, size.y) * 2 > cell ? String(i) : [p[5], p[6], p[7], at(c.x * 2), at(c.y * 2), at(p[0]), at(p[1])].join();
    const g = groups.get(key); if (g) g.push(p); else groups.set(key, [p]);
  });
  return [...groups.values()].map((g) => {
    if (g.length === 1) return g[0];
    const points = g.flatMap((p) => pairs(p.slice(10) as number[])).sort((a, b) => a.x - b.x || a.y - b.y), side = (list: THREE.Vector2[]) => list.reduce<THREE.Vector2[]>((out, p) => { while (out.length > 1 && out[out.length - 1].clone().sub(out[out.length - 2]).cross(p.clone().sub(out[out.length - 1])) <= 0) out.pop(); out.push(p); return out; }, []).slice(0, -1);
    const around = [...side(points), ...side([...points].reverse())], areas = g.map((p) => Math.abs(THREE.ShapeUtils.area(pairs(p.slice(10) as number[]))) || 0.01), all = areas.reduce((a, b) => a + b, 0);
    if (around.length < 3) return g[0];
    // One flat top at the usual height of the pieces' sloping ones.
    const top = g.reduce((n, p, i) => n + (p[0] - p[3] / 2) * areas[i], 0) / all, base = Math.min(...g.map((p) => p[1]));
    return [Math.max(base + 1, Math.round(top * 10) / 10), base, 0, 0, 0, ...g[0].slice(5, 10), ...around.flatMap((p) => [p.x * 2, p.y * 2])] as unknown as Part;
  });
}

/** A simple version this close to the real shape is good enough. */
const CLOSE = 0.04;
/** Pieces narrower than this, in meters, can't be told apart from where the simple version is seen. */
const SMALL = 12;
/** A small piece with four corners and a flat top. It covers as much ground as before, and lies the same way. A wider one keeps its outline. */
function plain(p: Part): Part {
  const at = pairs(p.slice(10) as number[]);
  if (at.length <= 4 && p[2] !== DOME && p[2] !== POINT) return p;
  // Along its longest line, from one corner to another.
  let along = new THREE.Vector2(), long = 0;
  for (const a of at) for (const b of at) { const d = a.distanceTo(b); if (d > long) { long = d; along = b.clone().sub(a).divideScalar(d); } }
  if (long > SMALL) return p;
  const across = new THREE.Vector2(-along.y, along.x), ends = (way: THREE.Vector2) => { const v = at.map((q) => q.dot(way)); return [Math.min(...v), Math.max(...v)]; };
  const [a0, a1] = ends(along), [b0, b1] = ends(across), fit = Math.sqrt(Math.abs(THREE.ShapeUtils.area(at)) / ((a1 - a0) * (b1 - b0) || 1)) / 2;
  const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([s, t]) => { const q = along.clone().multiplyScalar((a0 + a1) / 2 + s * fit * (a1 - a0)).addScaledVector(across, (b0 + b1) / 2 + t * fit * (b1 - b0)); return [q.x * 2, q.y * 2]; });
  return [p[0] - p[3] / 2, p[1], 0, 0, 0, ...p.slice(5, 10), ...ring] as unknown as Part;
}

type Piece = { part: Part; at: THREE.Vector2[]; box: THREE.Box2; /** The box again, as plain numbers, because the joiner compares millions of pairs. */ x0: number; x1: number; y0: number; y1: number; low: number; high: number; size: number; wall: number[]; mate?: Piece; cost: number; /** How far its surface has already moved, in meters. */ moved: number; /** The narrower side of what people see of it, in meters. */ face: number };
const shade = (hex: string) => [1, 3, 5].map((i) => (hex ? parseInt(hex.slice(i, i + 2), 16) / 255 : 0.5)), unlike = (a: number[], b: number[]) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
/** What a piece looks like to the joiner below. Heights are in half meters, and corners in meters. */
function piece(part: Part, moved = 0): Piece {
  const at = pairs(part.slice(10) as number[]), low = part[1], high = part[0] - part[3] / 2, box = new THREE.Box2().setFromPoints(at), size = (Math.abs(THREE.ShapeUtils.area(at)) * (high - low)) / 2;
  return { part, at, box, x0: box.min.x, x1: box.max.x, y0: box.min.y, y1: box.max.y, low, high, size, wall: shade(part[6]), cost: Infinity, moved, face: Math.min(Math.hypot(box.max.x - box.min.x, box.max.y - box.min.y), (high - low) / 2) };
}
/** The outline around some corners, without the hollows. */
function around(points: THREE.Vector2[]) {
  const all = [...points].sort((a, b) => a.x - b.x || a.y - b.y), side = (list: THREE.Vector2[]) => list.reduce<THREE.Vector2[]>((out, p) => { while (out.length > 1 && (out[out.length - 1].x - out[out.length - 2].x) * (p.y - out[out.length - 1].y) - (out[out.length - 1].y - out[out.length - 2].y) * (p.x - out[out.length - 1].x) <= 0) out.pop(); out.push(p); return out; }, []).slice(0, -1);
  return [...side(all), ...side([...all].reverse())];
}
/** Whether a spot is inside an outline. */
function within(at: THREE.Vector2[], x: number, y: number) {
  let odd = false;
  for (let i = 0, j = at.length - 1; i < at.length; j = i++) if (at[i].y > y !== at[j].y > y && x < ((at[j].x - at[i].x) * (y - at[i].y)) / (at[j].y - at[i].y) + at[i].x) odd = !odd;
  return odd;
}
/** How far a spot is from an outline, in meters. */
function outside(at: THREE.Vector2[], x: number, y: number) {
  if (within(at, x, y)) return 0;
  let least = Infinity;
  for (let i = 0, j = at.length - 1; i < at.length; j = i++) { const u = at[j].x - at[i].x, v = at[j].y - at[i].y, t = Math.max(0, Math.min(1, ((x - at[i].x) * u + (y - at[i].y) * v) / (u * u + v * v || 1))); least = Math.min(least, (x - at[i].x - t * u) ** 2 + (y - at[i].y - t * v) ** 2); }
  return Math.sqrt(least);
}
/** How far a simple version is from the real shape: of the spots inside the building, how many it leaves empty, and how many spots of air it fills. It tries the same few thousand spots each time. */
export function wrong(parts: Part[], simple: Part[]) {
  const box = new THREE.Box3(), solids = [parts, simple].map((list) => list.map((p) => { const a = piece(p); box.expandByPoint(new THREE.Vector3(a.box.min.x, a.box.min.y, p[1] / 2)); box.expandByPoint(new THREE.Vector3(a.box.max.x, a.box.max.y, p[0] / 2)); return a; }));
  const inside = (list: Piece[], x: number, y: number, h: number) => list.some(({ at, box: b, low, high }) => h >= low && h <= high && x >= b.min.x && x <= b.max.x && y >= b.min.y && y <= b.max.y && within(at, x, y));
  const size = box.getSize(new THREE.Vector3()); let real = 0, off = 0;
  for (let i = 1; i <= 6000; i++) { const [x, y, h] = [0.8191725134, 0.6710436067, 0.5497004779].map((k) => (i * k) % 1), at = [box.min.x + x * size.x, box.min.y + y * size.y, (box.min.z + h * size.z) * 2] as const, was = inside(solids[0], ...at); if (was) real++; if (was !== inside(solids[1], ...at)) off++; }
  return real ? off / real : Infinity;
}
/** Joins two pieces at a time, always the pair whose surface moves the least, until the whole is light enough. Slower than the grid above, but arches, rings and leaning beams keep their shape. */
function gather(parts: Part[], most: number, keep: Part): Part[] {
  const fixed = (a: Piece) => a.part === keep || a.part[2] === 5;
  // A flat top at half the height of a dome or spire moves its surface by half of it. Other sloping tops matter less from far away.
  const roof = (p: Part) => (p[2] === DOME || p[2] === POINT ? p[3] / 4 : 0), simplest = (p: Part, by: number) => (roof(p) > by ? p : plain(p));
  const pieces = new Set(parts.map((p) => piece(p === keep || p[2] === 5 ? p : simplest([...p.slice(0, 10), ...thin(p.slice(10) as number[], 1)] as Part, 0.5))));
  const color = (a: Piece, b: Piece) => Math.min(a.face, b.face) * (unlike(a.wall, b.wall) * 0.5 + (a.part[5] === b.part[5] ? 0 : 0.2));
  // How far the surface moves when two pieces become one, in meters. Losing a color counts too, by how wide it was.
  const price = (a: Piece, b: Piece, best: number) => {
    // The surface moves at least half of the gap between them, which rules out most pairs.
    const moved = a.moved > b.moved ? a.moved : b.moved, room = (best - moved) * 2;
    if (a.x0 - b.x1 >= room || b.x0 - a.x1 >= room || a.y0 - b.y1 >= room || b.y0 - a.y1 >= room || a.low - b.high >= room * 2 || b.low - a.high >= room * 2) return Infinity;
    const start = moved + color(a, b) + Math.max(roof(a.part), roof(b.part));
    if (start >= best) return Infinity;
    const ring = around([...a.at, ...b.at]); if (ring.length < 3 || ring.length * 3 >= trianglesOf(a.part) + trianglesOf(b.part)) return Infinity;
    const low = Math.min(a.low, b.low), high = Math.max(a.high, b.high), up = [low, (low + high) / 2, high], rise = [a, b].map((p) => up.map((h) => Math.max(0, p.low - h, h - p.high) / 2)); let far = 0;
    for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; for (const t of [0, 0.5]) { const x = p.x + (q.x - p.x) * t, y = p.y + (q.y - p.y) * t, d = outside(a.at, x, y), e = outside(b.at, x, y); for (let k = 0; k < 3; k++) far = Math.max(far, Math.min(Math.hypot(d, rise[0][k]), Math.hypot(e, rise[1][k]))); if (start + far >= best) return Infinity; } }
    return start + far;
  };
  const match = (a: Piece, likely?: Piece) => { a.cost = likely ? price(a, likely, Infinity) : Infinity; a.mate = a.cost < Infinity ? likely : undefined; if (!fixed(a)) for (const b of pieces) if (b !== a && b !== likely && !fixed(b)) { const c = price(a, b, a.cost); if (c < a.cost) { a.cost = c; a.mate = b; } } };
  for (const a of pieces) match(a);
  let total = count([...pieces].map((p) => p.part)), by = 0.5;
  while (total > most) {
    let best: Piece | undefined; for (const a of pieces) if (a.mate && (!best || a.cost < best.cost)) best = a;
    if (!best) break;
    // Corners go at the same pace: one that stands out less than the surface has moved anyway isn't worth its triangles.
    if (best.cost > by * 1.3) {
      by = best.cost;
      for (const p of pieces) {
        if (fixed(p) || (p.at.length <= 4 && !p.part[2])) continue;
        const part = simplest([...p.part.slice(0, 10), ...thin(p.part.slice(10) as number[], by * 1.4)] as Part, by), fewer = trianglesOf(p.part) - trianglesOf(part);
        if (fewer > 0) { total -= fewer; Object.assign(p, piece(part, p.moved), { cost: p.cost, mate: p.mate }); }
      }
      continue;
    }
    const a = best, b = a.mate!, big = a.size > b.size ? a : b, ring = around([...a.at, ...b.at]);
    const one = piece([Math.max(a.high, b.high), Math.min(a.low, b.low), 0, 0, 0, ...big.part.slice(5, 10), ...ring.flatMap((p) => [p.x * 2, p.y * 2])] as unknown as Part, a.cost - color(a, b) - Math.max(roof(a.part), roof(b.part)));
    pieces.delete(a); pieces.delete(b); total += trianglesOf(one.part) - trianglesOf(a.part) - trianglesOf(b.part);
    pieces.add(one);
    for (const c of pieces) {
      if (c === one || fixed(c)) continue;
      const lost = c.mate === a || c.mate === b, w = price(c, one, lost ? Infinity : c.cost);
      if (w <= c.cost && w < Infinity) { c.cost = w; c.mate = one; } else if (lost) match(c, one);
    }
    match(one);
  }
  return [...pieces].map((p) => p.part);
}

/** The simple version of a building: the same height, colors and main shapes, with fewer corners and its small pieces joined. */
export function simpler(parts: Part[], most = SIMPLE): Part[] {
  const tallest = parts.reduce((a, b) => (b[0] > a[0] ? b : a)), rest = parts.filter((p) => p !== tallest);
  let out = parts;
  for (let by = 0.5; by <= 40 && count(out) > most; by *= 1.4) {
    // A mansard roof names its sides by number, so its corners stay.
    out = [tallest, ...join(rest, by * 4)].map((p) => (p[2] === 5 ? p : [...p.slice(0, 10), ...thin(p.slice(10) as number[], by)] as Part));
  }
  // Joining by a grid is quick, and right for most houses. Where it fills in arches, rings or a wheel, or leaves something out, the closest of three versions wins.
  const off = out === parts ? 0 : wrong(parts, out);
  if (off <= CLOSE) return out;
  // Every piece on its own, with the small ones made plain, suits an open frame such as a Ferris wheel. It has to be light enough to be drawn in full anyway.
  const open = parts.map((p) => (p === tallest || p[2] === 5 ? p : plain(p))), others = [gather(parts, most, tallest), ...(most === SIMPLE && count(open) <= HEAVY ? [open] : [])].filter((o) => count(o) <= HEAVY);
  return [{ list: out, off }, ...others.map((list) => ({ list, off: wrong(parts, list) }))].reduce((x, y) => (y.off < x.off ? y : x)).list;
}

/** How many small pieces a square needs before they get a file of their own. */
const MANY = 800;
/** Takes the small pieces of contributed buildings out of a square, such as window panes and frames, so a street of detailed houses doesn't hold up the first view. They come right after it. The big shapes stay, and so does everything that touches the ground, because a building's footing is worked out from it. */
export function smallOnes(parts: Part[], heavy: Set<number>): { big: Part[]; small: Part[] } {
  const little = (p: Part) => {
    if (p[8] < CONTRIBUTED || heavy.has(p[8]) || p[2] || !p[1] || (p[5] !== 1 && p[5] !== 3) || p[0] - p[1] > 7) return false;
    const at = p.slice(10) as number[], span = (k: number) => { const v = at.filter((_, i) => i % 2 === k); return Math.max(...v) - Math.min(...v); };
    return Math.hypot(span(0), span(1)) < 5.2;
  };
  const small = parts.filter(little);
  // A building made only of small pieces stays whole.
  const kept = new Set(parts.filter((p) => !little(p)).map((p) => p[8])), out = new Set(small.filter((p) => kept.has(p[8])));
  return out.size < MANY ? { big: parts, small: [] } : { big: parts.filter((p) => !out.has(p)), small: [...out] };
}

/** The simple versions that were made already, by their building's first section. Preparing a place cuts the same map three times, and a detailed city spent two minutes on that. Nothing is kept once the map itself is gone. */
const made = new WeakMap<Part, { from: Part[]; simple: Part[] }>();
function simplerOnce(parts: Part[]): Part[] {
  const was = made.get(parts[0]);
  if (was && was.from.length === parts.length && was.from.every((p, i) => p === parts[i])) return was.simple;
  const simple = simpler(parts); made.set(parts[0], { from: parts, simple });
  return simple;
}

/** Splits the contributed buildings that are too heavy to show whole from far away. */
export function lighten(parts: Part[]): { parts: Part[]; details: Map<number, { id: string; parts: Part[]; triangles: number }> } {
  const groups = new Map<number, Part[]>(), details = new Map<number, { id: string; parts: Part[]; triangles: number }>();
  for (const p of parts) if (p[8] >= CONTRIBUTED && p[9]) { const g = groups.get(p[8]); if (g) g.push(p); else groups.set(p[8], [p]); }
  for (const [group, own] of groups) { const triangles = count(own); if (triangles > HEAVY) details.set(group, { id: String(own[0][9]), parts: own, triangles }); }
  if (!details.size) return { parts, details };
  return { parts: [...parts.filter((p) => !details.has(p[8])), ...[...details.values()].flatMap((d) => simplerOnce(d.parts))], details };
}

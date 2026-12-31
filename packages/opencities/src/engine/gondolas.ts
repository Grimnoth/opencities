import * as THREE from "three";
import { liftFragment, liftVertex, ropeFragment, ropeVertex } from "./gondola-shaders.ts";
import type { Ground } from "./hills.ts";
import type { Mover } from "./explore/carry.ts";
import type { Rails } from "./rails.ts";
import { timeline } from "./timetable.ts";

/** The lifts of a place, in `lifts.json`. Their supports are at [latitude, longitude], and the rest is as in `Rails`. */
export type Lifts = { lifts: (Omit<NonNullable<Rails["gondolas"]>[number], "points"> & { name?: string; points: [lat: number, lon: number, station: 0 | 1, up?: number][] })[] };
export type Lift = NonNullable<Rails["gondolas"]>[number];
/** From the middle of a station to the end of its level rope, half the length and width of its floor, and from the ground up to its rope. */
const PLATFORM = 8, LONG = 7.5, WIDE = 4.5, HIGH = 11;
/** The rope leaves a station level, and reaches its slope within this many meters. */
const EASE = 24;
/** What stays free between a cabin's floor and the ground, and how much of it there is right at a station. */
const FREE = 5, CLOSE = 0.6;
/** Supports that the map lacks stand at least this far apart. */
const APART = 25;
/** A tower higher than this stands on four legs. */
const TALL = 42;
/** Cabins that go around are this far apart and this fast, in meters. Those that go back and forth wait at both ends for so many seconds. */
const EVERY = 85, SPEED = 5, SHUTTLE = 7, WAIT = 25;

/** How big a cabin is, by how many people it holds: half its length and width, and its height. */
export function cabinOf(lift: Lift) {
  const holds = lift.holds ?? (lift.shuttle ? 40 : 8), long = Math.min(3.6, 0.78 + holds * 0.0525), wide = Math.min(1.7, 0.95 + holds * 0.0145);
  return { long: holds <= 12 ? Math.max(0.95, long) : long, wide, tall: holds <= 6 ? 2.05 : holds <= 15 ? 2.25 : 2.6 };
}

/** The share of a climb that is done after `d` of `span` meters. The rope is level at a station and straight in between. */
function climb(d: number, span: number, from: boolean, to: boolean) {
  const ease = Math.min(EASE, span / 3), all = span - ((from ? 1 : 0) + (to ? 1 : 0)) * ease / 2, left = span - d;
  if (from && d < ease) return (d * d) / (2 * ease) / all;
  if (to && left < ease) return 1 - (left * left) / (2 * ease) / all;
  return (d - (from ? ease / 2 : 0)) / all;
}
/** How high the rope is `d` meters into a span. It hangs a little. */
function ropeAt(a: number, b: number, span: number, from: boolean, to: boolean, d: number) {
  const u = climb(d, span, from, to);
  return a + (b - a) * u - Math.max(0, span - 20) * 0.1 * u * (1 - u);
}

type Stop = { x: number; z: number; base: number; y: number; station: boolean; up: number };
/** Where the supports of a lift stand and how high they hold the rope, on ground of any slope. Stations stay near the ground, and only towers grow. Where the ground would still touch the cabins, the map lacks a support, and one is added. `drop` is how far a cabin's floor hangs below the rope. */
export function supportsOf(lift: Lift, ground: Ground, drop: (steepest: number) => number) {
  const stops: Stop[] = lift.points.map(([x, north, station, up = 0]) => ({ x, z: -north, base: ground(x, -north), y: 0, station: station === 1, up }));
  const run = (a: Stop, b: Stop) => Math.hypot(b.x - a.x, b.z - a.z);
  const steepest = () => stops.slice(1).reduce((s, b, i) => Math.max(s, Math.abs(b.y - stops[i].y) / Math.max(1, run(stops[i], b) - PLATFORM * (Number(stops[i].station) + Number(b.station)))), 0);
  let down = drop(0);
  const raise = () => {
    // The floor of a station lies over the highest ground under it.
    const pads = stops.filter((s) => s.station);
    for (const [i, s] of stops.entries()) {
      if (!s.station && s.up) { s.y = s.base + s.up; continue; }
      if (!s.station) { const near = Math.min(...pads.map((p) => run(s, p))); s.y = s.base + HIGH + Math.min(13, Math.max(0, near - 20) * 0.16); continue; }
      const a = stops[Math.max(0, i - 1)], b = stops[Math.min(stops.length - 1, i + 1)], l = run(a, b) || 1, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l;
      let top = s.base;
      for (const k of [-1, -0.5, 0.5, 1]) for (const j of [-1, 1]) top = Math.max(top, ground(s.x + dx * k * PLATFORM - dz * j * 2.6, s.z + dz * k * PLATFORM + dx * j * 2.6));
      s.y = Math.max(s.base + (s.up || HIGH), top + down + CLOSE);
    }
    // A tower beside a high station is nearly as high.
    for (const s of stops) if (!s.station && !s.up) for (const p of pads) if (p.up && run(s, p) < 45) s.y = Math.max(s.y, Math.min(s.base + p.up, p.y - run(s, p) * 0.3));
    for (let round = 0; round < 60; round++) {
      let worst = 0.05, at: { i: number; d: number } | null = null, moved = false;
      for (let i = 1; i < stops.length; i++) {
        const a = stops[i - 1], b = stops[i], all = run(a, b), from = a.station ? PLATFORM : 0, to = b.station ? PLATFORM : 0, span = Math.max(1, all - from - to);
        let left = 0, right = 0;
        for (let d = 2; d < span; d += 4) {
          const t = (from + d) / all, off = Math.min(a.station ? d : Infinity, b.station ? span - d : Infinity), free = Math.min(FREE, CLOSE + off * 0.08);
          const short = ground(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) + down + free - ropeAt(a.y, b.y, span, a.station, b.station, d);
          if (short <= 0.05) continue;
          const u = d / span;
          // Each tower takes the share that helps most. One that is far away would have to grow into the sky.
          if (!b.station && u > 0.4) right = Math.max(right, short / u);
          else if (!a.station && u < 0.6) left = Math.max(left, short / (1 - u));
          if (short > worst) { worst = short; at = { i, d: from + d }; }
        }
        if (left > 0.05 && a.y + left - a.base < Math.max(45, a.up * 1.1)) { a.y += left; moved = true; }
        if (right > 0.05 && b.y + right - b.base < Math.max(45, b.up * 1.1)) { b.y += right; moved = true; }
      }
      if (moved || !at) { if (!at) break; continue; }
      const a = stops[at.i - 1], b = stops[at.i], all = run(a, b), least = Math.min(APART, all / 3), d = Math.min(all - least, Math.max(least, at.d)), x = a.x + (b.x - a.x) * (d / all), z = a.z + (b.z - a.z) * (d / all);
      if (all < APART * 1.6) { const s = a.station === b.station ? (d < all / 2 ? a : b) : a.station ? b : a; s.y += worst; continue; }
      const near = Math.min(...pads.map((p) => Math.hypot(p.x - x, p.z - z))), base = ground(x, z);
      stops.splice(at.i, 0, { x, z, base, station: false, up: 0, y: base + HIGH + Math.min(13, Math.max(0, near - 20) * 0.16) });
    }
  };
  raise();
  // On a steep line the cabins hang lower, so that the rope clears their roofs, and then everything is a little higher.
  const lower = drop(steepest());
  if (lower > down + 0.05) { down = lower; raise(); }
  return { stops, steepest: steepest(), down };
}

/** Triangles with a color for each corner. */
class Shape {
  at: number[] = []; normal: number[] = []; paint: number[] = []; glass: number[] = [];
  private tint = new THREE.Color();
  corner(p: number[], n: number[], color: number | string, glass = 0) { this.at.push(...p); this.normal.push(...n); this.tint.set(color); this.paint.push(this.tint.r, this.tint.g, this.tint.b); this.glass.push(glass); }
  quad(p: number[][], n: number[][], color: number | string, glass = 0) { for (const i of [0, 1, 2, 0, 2, 3]) this.corner(p[i], n[i], color, glass); }
  /** A box around a spot, turned by `sin` and `cos`. Its long side runs along the line, and can climb by `slope`. */
  box([x, y, z]: number[], [wide, tall, long]: number[], sin: number, cos: number, color: number | string, glass = 0, slope = 0) {
    const p = (i: number, j: number, k: number) => [x + i * wide * cos + k * long * sin, y + j * tall + k * long * slope, z - i * wide * sin + k * long * cos];
    for (const [a, b, c, d, i, j, k] of [[[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1], 1, 0, 0], [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1], -1, 0, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], 0, 1, 0], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1], 0, -1, 0], [[1, -1, 1], [1, 1, 1], [-1, 1, 1], [-1, -1, 1], 0, 0, 1], [[-1, -1, -1], [-1, 1, -1], [1, 1, -1], [1, -1, -1], 0, 0, -1]] as [number[], number[], number[], number[], number, number, number][]) {
      const n = [i * cos + k * sin, j, k * cos - i * sin];
      this.quad([a, b, c, d].map(([q, r, s]) => p(q, r, s)), [n, n, n, n], color, glass);
    }
  }
  /** A round post that gets thinner toward its top. */
  post(x: number, z: number, low: number, high: number, foot: number, top: number, color: number) {
    const ring = Array.from({ length: 9 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)]);
    for (let i = 0; i < 8; i++) { const [a, b] = [ring[i], ring[i + 1]], n = [[a[0], 0, a[1]], [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 0, b[1]]]; this.quad([[x + a[0] * foot, low, z + a[1] * foot], [x + a[0] * top, high, z + a[1] * top], [x + b[0] * top, high, z + b[1] * top], [x + b[0] * foot, low, z + b[1] * foot]], n, color); }
  }
  /** A straight bar between two points. */
  bar(a: number[], b: number[], half: number, color: number) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, [x, y, z] = d.map((v) => v / l), flat = Math.hypot(x, z);
    const u = flat > 0.01 ? [z / flat, 0, -x / flat] : [1, 0, 0], v = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]];
    const round = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [0, 1, 2].map((k) => (u[k] * i + v[k] * j) * half));
    round.forEach((p, i) => { const q = round[(i + 1) % 4], n = [0, 1, 2].map((k) => (p[k] + q[k]) / (2 * half)), on = (at: number[], o: number[]) => at.map((c, k) => c + o[k]); this.quad([on(a, p), on(a, q), on(b, q), on(b, p)], [n, n, n, n], color); });
  }
  /** A tall tower on four legs that lean together, with braces between them. */
  lattice(at: (across: number, y: number, along: number) => number[], low: number, high: number, color: number) {
    const tall = high - low, levels = Math.max(3, Math.round(tall / 11)), corner = (k: number, q: number) => { const half = 1.1 + (1 - k / levels) * tall * 0.055; return at((q === 0 || q === 3 ? 1 : -1) * half, low + (tall * k) / levels, (q < 2 ? 1 : -1) * half); };
    for (let q = 0; q < 4; q++) { const r = (q + 1) % 4; this.bar(corner(0, q), corner(levels, q), 0.32, color); for (let k = 0; k < levels; k++) { this.bar(corner(k + 1, q), corner(k + 1, r), 0.13, color); this.bar(corner(k, k % 2 ? q : r), corner(k + 1, k % 2 ? r : q), 0.13, color); } }
  }
  done() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.normal, 3));
    g.setAttribute("aPaint", new THREE.Float32BufferAttribute(this.paint, 3));
    g.setAttribute("aGlass", new THREE.Float32BufferAttribute(this.glass, 1));
    return g;
  }
}
const STEEL = 0x68757b, DARK = 0x3a4248, CONCRETE = 0xb8b5a9, CANOPY = 0x59636b, PAINT = "#d5d9d8";

/** A cabin whose roof is `hang` meters below the rope. It faces +z, with the rope at height 0. */
export function cabinShape({ long, wide, tall }: ReturnType<typeof cabinOf>, hang: number, paint: string) {
  const s = new Shape(), corner = Math.min(0.42, wide * 0.4);
  // From the edge of the roof down to the floor: how far down, how wide, and what lies below that ring.
  const rings: [number, number, string | number, number][] = [[0, 0.8, 0xe5e4da, 0], [0.1, 0.92, 0xe5e4da, 0], [0.2, 0.95, paint, 1], [0.58, 1, paint, 0], [0.86, 0.95, DARK, 0], [1, 0.8, DARK, 0]];
  const round = (size: number) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([i, k], q) => [0, 1, 2].map((e) => { const a = (q + e / 2) * (Math.PI / 2); return { x: i * (wide - corner) * size + Math.cos(a) * corner * size, z: k * (long - corner) * size + Math.sin(a) * corner * size, nx: Math.cos(a), nz: Math.sin(a) }; }));
  for (let r = 0; r + 1 < rings.length; r++) {
    const [d, w, color, glass] = rings[r], [e, v] = rings[r + 1], up = round(w), low = round(v), lean = ((w - v) * wide) / ((d - e) * tall), y = [-hang - d * tall, -hang - e * tall];
    up.forEach((p, i) => {
      const j = (i + 1) % up.length, q = up[j], a = low[i], b = low[j], pane = glass && i % 3 === 2, n = (c: typeof p) => { const l = Math.hypot(1, lean); return [c.nx / l, -lean / l, c.nz / l]; };
      s.quad([[a.x, y[1], a.z], [p.x, y[0], p.z], [q.x, y[0], q.z], [b.x, y[1], b.z]], [n(a), n(p), n(q), n(b)], color, pane ? 1 : 0);
    });
  }
  for (const [y, size, k, color] of [[-hang, 0.8, 1, 0xe5e4da], [-hang - tall, 0.8, -1, DARK]] as const) { const ring = round(size); for (let i = 1; i + 1 < ring.length; i++) for (const p of k > 0 ? [ring[0], ring[i + 1], ring[i]] : [ring[0], ring[i], ring[i + 1]]) s.corner([p.x, y, p.z], [0, k, 0], color); }
  // The arm that holds it, and the grip on the rope.
  s.box([0, -hang / 2, 0], [0.07, hang / 2, 0.07], 0, 1, DARK);
  s.box([0, -hang + 0.06, 0], [0.09, 0.07, long * 0.6], 0, 1, DARK);
  s.box([0, 0.02, 0], [0.13, 0.13, Math.min(0.9, long * 0.4)], 0, 1, DARK);
  return s.done();
}

/** Aerial lifts: cabins that go around, or a few that go back and forth. The map says where the supports stand. Heights, how far the ropes hang, looks and speeds are estimates. */
export function gondolas(lines: NonNullable<Rails["gondolas"]>, ground: Ground, skin: { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> }) {
  const group = new THREE.Group(), fixed = new Shape(), wire: number[] = [], disposable: { dispose(): void }[] = [];
  const paint = new THREE.ShaderMaterial({ defines: skin.defines, uniforms: skin.uniforms, vertexShader: liftVertex, fragmentShader: liftFragment });
  const thread = new THREE.ShaderMaterial({ uniforms: skin.uniforms, vertexShader: ropeVertex, fragmentShader: ropeFragment, transparent: true, depthWrite: false });
  /** A rope with its cabins. On a line that goes around, one rope is all of it. */
  type Side = { path: THREE.Vector3[]; distances: number[]; length: number; way: number; movers: Mover[]; first: number };
  const drawn: { lift: Lift; mesh: THREE.InstancedMesh; sides: Side[]; cars: number; row: number; apart: number; time: ReturnType<typeof timeline> | null }[] = [];
  for (const lift of lines) {
    if (lift.points.length < 2) continue;
    const size = cabinOf(lift), hangAt = (slope: number) => Math.max(1.4, size.long * slope + 0.45), { stops, steepest, down } = supportsOf(lift, ground, (slope) => hangAt(slope) + size.tall), hang = hangAt(steepest), side = Math.max(2.6, size.wide + 1.2);
    const sides: Side[] = [];
    stops.forEach((b, i) => {
      const a = stops[Math.max(0, i - 1)], c = stops[Math.min(stops.length - 1, i + 1)], l = Math.hypot(c.x - a.x, c.z - a.z) || 1, sin = (c.x - a.x) / l, cos = (c.z - a.z) / l;
      const at = (across: number, y: number, along: number) => [b.x + across * cos + along * sin, y, b.z - across * sin + along * cos];
      const under = (across: number, along: number) => { const p = at(across, 0, along); return ground(p[0], p[2]); };
      if (!b.station) {
        const thick = Math.min(0.75, 0.42 + (b.y - b.base) * 0.012);
        if (b.y - b.base > TALL) fixed.lattice(at, b.base - 1.5, b.y + 0.7, STEEL);
        else fixed.post(b.x, b.z, b.base - 1.5, b.y + 0.7, thick, thick * 0.6, STEEL);
        fixed.box(at(0, b.y + 0.75, 0), [side + 0.35, 0.22, 0.28], sin, cos, STEEL);
        // The wheels that the rope runs over follow its slope.
        const slope = (c.y - a.y) / l;
        for (const k of [-1, 1]) { fixed.box(at(k * side, b.y + 0.42, 0), [0.09, 0.2, 0.12], sin, cos, DARK); fixed.box(at(k * (side + 0.2), b.y + 0.1, 0), [0.1, 0.16, 1.7], sin, cos, DARK, 0, slope); }
        return;
      }
      if (b.up) return;
      const floor = b.y - down - 0.15, wide = Math.max(WIDE, side + size.wide + 0.3), low = Math.min(b.base, ...[-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => under(i * wide, j * LONG)))) - 0.5, roof = b.y + 0.9;
      fixed.box(at(0, floor - 0.2, 0), [wide + 0.25, 0.2, LONG + 0.25], sin, cos, CANOPY);
      fixed.box(at(0, (low + floor - 0.4) / 2, 0), [wide, Math.max(0.1, (floor - 0.4 - low) / 2), LONG], sin, cos, CONCRETE);
      fixed.box(at(0, roof, 0), [wide + 0.7, 0.18, LONG + 0.8], sin, cos, CANOPY);
      for (const i of [-1, 1]) for (const j of [-1, 1]) fixed.post(...(([x, , z]) => [x, z] as const)(at(i * (wide - 0.25), 0, j * (LONG - 0.4))), floor, roof, 0.16, 0.16, STEEL);
      // The rope turns around a big wheel at both ends of the line.
      if (i === 0 || i === stops.length - 1) for (let k = 0; k < 6; k++) { const turn = (k * Math.PI) / 6, p = at(0, b.y + 0.1, 0); fixed.box(p, [side - 0.15, 0.1, 0.16], Math.sin(turn), Math.cos(turn), DARK); }
    });
    for (const way of [-1, 1]) {
      const path: THREE.Vector3[] = [], distances: number[] = [];
      let length = 0;
      const append = (p: THREE.Vector3) => {
        const last = path[path.length - 1];
        if (last) { const far = last.distanceTo(p); if (far < 0.001) return; wire.push(last.x, last.y, last.z, p.x, p.y, p.z); length += far; }
        distances.push(length); path.push(p);
      };
      stops.forEach((b, i) => {
        const a = stops[Math.max(0, i - 1)], c = stops[Math.min(stops.length - 1, i + 1)], l = Math.hypot(c.x - a.x, c.z - a.z) || 1, sin = (c.x - a.x) / l, cos = (c.z - a.z) / l, half = b.station ? PLATFORM : 0;
        const at = (along: number) => new THREE.Vector3(b.x + way * side * cos + along * sin, b.y, b.z - way * side * sin + along * cos);
        // Before its first and past its last station the rope only turns around.
        const from = i ? -half : 0, to = i < stops.length - 1 ? half : 0;
        if (i) {
          const start = path[path.length - 1].clone(), end = at(from), span = Math.hypot(end.x - start.x, end.z - start.z), steps = Math.max(4, Math.ceil(span / 6));
          for (let j = 1; j <= steps; j++) { const p = start.clone().lerp(end, j / steps); p.y = ropeAt(start.y, end.y, span, a.station, b.station, (span * j) / steps); append(p); }
        } else append(at(0));
        if (to || from) append(at(to));
      });
      sides.push({ path, distances, length, way, movers: [], first: 0 });
    }
    // Where cabins go around, both ropes are one loop, with half a turn at each end.
    if (!lift.shuttle) {
      const [back, out] = sides, path = [...out.path], round = (from: THREE.Vector3, to: THREE.Vector3, before: THREE.Vector3) => {
        const middle = from.clone().add(to).multiplyScalar(0.5), r = from.clone().sub(middle), ahead = from.clone().sub(before).setY(0).normalize().multiplyScalar(r.length());
        for (let k = 1; k < 8; k++) { const a = (k * Math.PI) / 8; path.push(middle.clone().addScaledVector(r, Math.cos(a)).addScaledVector(ahead, Math.sin(a))); }
      };
      const home = [...back.path].reverse();
      round(out.path[out.path.length - 1], home[0], out.path[out.path.length - 2]);
      path.push(...home);
      round(home[home.length - 1], out.path[0], home[home.length - 2]);
      path.push(out.path[0]);
      const distances = [0];
      for (let i = 1; i < path.length; i++) distances.push(distances[i - 1] + path[i].distanceTo(path[i - 1]));
      sides.splice(0, 2, { path, distances, length: distances[distances.length - 1], way: 1, movers: [], first: 0 });
    }
    const row = lift.shuttle ? 1 : lift.group ?? 1, cars = lift.shuttle ? lift.shuttle : row * Math.max(2, Math.round(sides[0].length / (EVERY * row))), apart = size.long * 2 + 1.2, roof = -hang + 0.02;
    const top = (ahead: number, off: number) => (Math.abs(ahead) > size.long * 0.9 || Math.abs(off) > size.wide * 0.9 ? null : roof);
    sides.forEach((s, i) => { s.first = i * cars; s.movers = Array.from({ length: cars }, () => ({ x: 0, y: -1e4, z: 0, sin: 0, cos: 1, pitch: 0, long: size.long, wide: size.wide, top })); });
    const shape = cabinShape(size, hang, lift.paint ?? PAINT), mesh = new THREE.InstancedMesh(shape, paint, cars * sides.length);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false;
    disposable.push(shape, mesh);
    // A row of cabins needs its own length less of the way.
    const time = lift.shuttle ? timeline({ long: Math.max(1, Math.min(...sides.map((s) => s.length)) - (cars - 1) * apart), stops: [], starts: true, ends: true }, 0, lift.speed ?? SHUTTLE) : null;
    drawn.push({ lift, mesh, sides, cars, row, apart, time });
  }
  const still = fixed.done(), towers = new THREE.Mesh(still, paint), ropes = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(wire, 3)), cables = new THREE.LineSegments(ropes, thread);
  group.add(towers, cables, ...drawn.map((d) => d.mesh));
  disposable.push(still, ropes, paint, thread);
  const seat = new THREE.Object3D();
  let previous = -Infinity;
  function move(clock: number) {
    // At 5 m/s a cabin moves at most 20 cm between these updates.
    if (!group.visible || Math.abs(clock - previous) < 0.04) return;
    previous = clock;
    for (const { mesh, sides, cars, row, apart, time, lift } of drawn) {
      for (const { path, distances, length, way, movers, first } of sides) {
        const gap = (length * row) / cars, going = (lift.speed ?? SPEED) * way * clock, gone = Math.floor(going / gap), offset = going - gone * gap;
        let head = 0;
        if (time) { const round = 2 * (time.total + WAIT), t = ((clock % round) + round) % round, s = t < time.total + WAIT ? time.at(t) : time.at(time.total) - time.at(t - time.total - WAIT); head = way > 0 ? s : time.at(time.total) - s; }
        let j = 1;
        for (let k = 0; k < cars; k++) {
          let d = time ? Math.min(length, head + k * apart) : Math.floor(k / row) * gap + offset + (k % row) * apart;
          if (d > length) d -= length;
          if (distances[j - 1] > d) j = 1;
          while (j < path.length - 1 && distances[j] < d) j++;
          const a = path[j - 1], b = path[j], yaw = Math.atan2(b.x - a.x, b.z - a.z);
          seat.position.lerpVectors(a, b, (d - distances[j - 1]) / (distances[j] - distances[j - 1]));
          seat.rotation.y = yaw; seat.updateMatrix(); mesh.setMatrixAt(first + k, seat.matrix);
          // A cabin that has gone one gap farther is drawn as the next one, and people stay on theirs.
          const m = movers[time ? k : (((k - gone * row) % cars) + cars) % cars], p = seat.position;
          m.x = p.x; m.y = p.y; m.z = p.z; m.sin = Math.sin(yaw); m.cos = Math.cos(yaw);
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  move(0);
  return { group, move, movers: drawn.flatMap((d) => d.sides.flatMap((s) => s.movers)), dispose() { for (const item of disposable) item.dispose(); } };
}

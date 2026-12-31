import * as THREE from "three";
import { unpack } from "../garden-kinds.mjs";
import type { Ground } from "../hills.ts";
import { WIDE } from "../stair-kinds.mjs";
import type { World } from "./collide.ts";
import { lit, type Plant, type Room, roomOf } from "./garden.ts";
import type { Roads } from "./roads.ts";
import { sidewalkWidth } from "./sidewalk-width.ts";

type Kind = "steps" | "trail" | "landing";
/** `stairs.json`, which the builder writes. */
export type StairFile = { flights: [id: string, kind: Kind, line: number[], wide?: number][] };
/** Flights whose risers are covered in tiles, from `mosaics` in `place.json`. `colors` are the background from the lowest step to the highest, and `ribbons` flow over it, also from low to high. `garden` is how many meters are planted on both sides, on a slope that comes up to the steps. */
export type Mosaic = { name: string; flights: string[]; colors: string[]; ribbons?: string[]; garden?: number; source?: string };
/** East and south, in meters. */
type Spot = [x: number, z: number];
type Rgb = [number, number, number];
export type Flight = { id: string; kind: Kind; line: Spot[]; wide: number; /** Whether nothing carries on from its first and last spot, as far as the map says. */ open: [first: boolean, last: boolean]; /** The landings, or on a landing the flights, that carry on from its first and last spot. */ joins: [first: Flight | null, last: Flight | null]; box: [x0: number, z0: number, x1: number, z1: number] };
/** A step, or a piece of a landing: where it starts and ends along the line, and its height at both ends. */
export type Tread = { from: number; to: number; low: number; high: number };
/** One stretch of a flight that has room, with its steps from the start of the line to its end. `up` is 1 when they climb that way, -1 when they come down, and 0 on a landing. */
export type Stretch = { line: Spot[]; half: number; up: number; treads: Tread[]; /** Beside a street: which side of the line the houses are on, 1 for the right. */ beside: number };

/** How far stairs are drawn, and how many flights at most. */
const DESKTOP = { reach: 150, most: 70 }, PHONE = { reach: 80, most: 30 };
/** Meters. Sidewalks lie 19 cm over the map's ground, so stairs start just above them. */
const LIFT = 0.2, RISER = 0.165, DEEP = 0.27, EVERY = 0.25;
/** The map often ends a flight a few meters before the sidewalk. Paving closes a gap up to this long. */
const JOIN = 7;
/** A long flight is drawn in pieces of at most this length, so none takes long to make. */
const MOST_LONG = 40;
const rgb = (c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace).toArray() as Rgb;
const STONE = rgb("#a8a59c"), EDGE = rgb("#c4c1b7"), SIDE = rgb("#8d8a82"), EARTH = rgb("#8a7759"), WOOD = rgb("#6d5136"), RAIL = rgb("#4b5052");
/** Tiled stairs: worn concrete with a warm edge to each step, and pale metal rails. */
const WORN = rgb("#8d877c"), CURB = rgb("#96928a"), LIP = rgb("#85705f"), PALE = rgb("#aeb2b5"), GROUND = rgb("#5a5138");
/** How far the curb beside tiled stairs reaches out, and what is planted beside them: a color, what flowers on it, and how high and how wide it grows. */
const OUT = 0.28, PLANTS = [["#4c6336", "", 0.6, 1.5], ["#7f8b6d", "", 0.6, 1.3], ["#62793a", "", 0.8, 1.2], ["#66743f", "#d2a53a", 0.8, 1.3], ["#73836a", "#6f659c", 1.15, 1.4], ["#8a8d62", "#c08a6a", 0.3, 0.9], ["#3f5534", "", 0.5, 1.6]].map(([leaf, bloom, high, wide]) => ({ leaf: rgb(leaf as string), bloom: bloom ? rgb(bloom as string) : undefined, high: high as number, wide: wide as number }));

export function flightsOf(file: StairFile, spot: (at: [number, number]) => readonly [x: number, z: number]): Flight[] {
  const all = file.flights.flatMap(([id, kind, steps, wide]): Flight[] => {
    const whole = unpack(steps).map((p) => [...spot(p)] as Spot), w = wide ?? (kind === "trail" ? 1.4 : WIDE.usual), pad = w / 2 + 3 + JOIN, { long, bends, spot: on } = track(whole), n = Math.max(1, Math.ceil(long / MOST_LONG));
    return Array.from({ length: n }, (_, i) => {
      const [a, b] = [(long * i) / n, (long * (i + 1)) / n], line = n < 2 ? whole : [on(a), ...bends(a, b).map((s) => on(s)), on(b)], xs = line.map((p) => p[0]), zs = line.map((p) => p[1]);
      return { id, kind, line, wide: w, open: [true, true], joins: [null, null], box: [Math.min(...xs) - pad, Math.min(...zs) - pad, Math.max(...xs) + pad, Math.max(...zs) + pad] };
    });
  });
  // Ends are looked up by squares of 2 meters.
  const ends = new Map<number, [Flight, 0 | 1, Spot][]>(), key = (x: number, z: number) => Math.floor(x / 2) * 65536 + Math.floor(z / 2);
  const each = (visit: (f: Flight, e: 0 | 1, at: Spot) => void) => { for (const f of all) { visit(f, 0, f.line[0]); visit(f, 1, f.line[f.line.length - 1]); } };
  each((f, e, at) => { const k = key(...at), list = ends.get(k); if (list) list.push([f, e, at]); else ends.set(k, [[f, e, at]]); });
  each((f, e, [x, z]) => {
    for (const k of new Set([key(x - 0.4, z - 0.4), key(x + 0.4, z - 0.4), key(x - 0.4, z + 0.4), key(x + 0.4, z + 0.4)])) for (const [g, , [gx, gz]] of ends.get(k) ?? []) {
      if (g === f || Math.hypot(gx - x, gz - z) > 0.4) continue;
      f.open[e] = false;
      if ((g.kind === "landing") !== (f.kind === "landing")) f.joins[e] ??= g;
    }
  });
  return all;
}
const awayFrom = ({ box: [a, b, c, d] }: Flight, x: number, z: number) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d));
/** A line that can be asked for its spot and direction at any distance from its start. */
export function track(line: Spot[]) {
  const at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const piece = (s: number) => { let i = 1; while (i < line.length - 1 && at[i] < s) i++; return i; };
  return {
    long: at[at.length - 1],
    /** The bends between two distances, so a long step follows them. */
    bends: (a: number, b: number) => at.filter((s) => s > a + 0.02 && s < b - 0.02),
    /** `u` meters to the right of the line. At a bend the side runs halfway between both directions. */
    spot(s: number, u = 0): Spot {
      const i = piece(s), [a, b] = [line[i - 1], line[i]], l = at[i] - at[i - 1] || 1, t = Math.max(0, Math.min(1, (s - at[i - 1]) / l));
      let dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
      const j = Math.abs(s - at[i]) < 0.02 && i < line.length - 1 ? i + 1 : Math.abs(s - at[i - 1]) < 0.02 && i > 1 ? i - 1 : 0;
      if (j) { const n = at[j] - at[j - 1] || 1, ex = dx + (line[j][0] - line[j - 1][0]) / n, ez = dz + (line[j][1] - line[j - 1][1]) / n, m = Math.hypot(ex, ez); if (m > 0.8) { dx = ex / m; dz = ez / m; u *= 2 / m; } }
      return [a[0] + (b[0] - a[0]) * t - dz * u, a[1] + (b[1] - a[1]) * t + dx * u];
    },
  };
}

/** The steps over a slope. `h` is how high the stairs have to be at every `EVERY` meters. A step begins wherever the slope has risen by one riser, so steep parts have more steps and a flat part becomes a landing. */
export function treadsOf(h: number[], long: number, from = 0): Tread[] {
  const n = h.length - 1, step = long / n;
  // Over a hilltop or through a dip the steps turn around.
  const ends = [h[0], h[n]], top = h.indexOf(Math.max(...h)), foot = h.indexOf(Math.min(...h)), turn = h[top] - Math.max(...ends) > 0.5 ? top : Math.min(...ends) - h[foot] > 0.5 ? foot : 0;
  if (turn > 1 && turn < n - 1) return [...treadsOf(h.slice(0, turn + 1), turn * step, from), ...treadsOf(h.slice(turn), long - turn * step, from + turn * step)];
  const down = h[0] > h[n], climb = down ? [...h].reverse() : [...h];
  for (let i = 1; i <= n; i++) climb[i] = Math.max(climb[i], climb[i - 1]);
  const rise = climb[n] - climb[0], count = Math.max(1, Math.min(Math.round(rise / RISER), Math.floor(long / DEEP))), out: Tread[] = [];
  let s = 0, i = 1;
  for (let k = 1; k <= count; k++) {
    const high = climb[0] + (rise * k) / count;
    while (i < n && climb[i] < high) i++;
    const gain = climb[i] - climb[i - 1], end = k === count ? long : (i - 1 + (gain > 0 ? Math.max(0, Math.min(1, (high - climb[i - 1]) / gain)) : 1)) * step;
    out.push({ from: s, to: Math.max(s, end), low: high, high });
    s = Math.max(s, end);
  }
  const all = out.filter((t) => t.to - t.from > 0.01);
  return (down ? all.map((t) => ({ ...t, from: long - t.to, to: long - t.from })).reverse() : all).map((t) => ({ ...t, from: t.from + from, to: t.to + from }));
}

/** A flight that runs along a street belongs on that street's sidewalk. The map's streets have estimated widths, so its own line can lie in the roadway or in a garden. */
export function beside(line: Spot[], roads: Pick<Roads, "near">): { line: Spot[]; out: number } | null {
  const a = line[0], b = line[line.length - 1], long = Math.hypot(b[0] - a[0], b[1] - a[1]), { spot, long: along } = track(line);
  if (long < 1 || along > long * 1.1) return null;
  const [x, z] = spot(along / 2), ex = (b[0] - a[0]) / long, ez = (b[1] - a[1]) / long;
  let best: { off: number; side: number; half: number; sidewalk: number; road: number; same: number } | null = null;
  for (const p of roads.near(x, z, 20)) {
    const t = (x - p.ax) * p.dx + (z - p.az) * p.dz, side = (z - p.az) * p.dx - (x - p.ax) * p.dz, off = Math.abs(side) - p.width / 2, sidewalk = sidewalkWidth(p.width);
    if (t < -2 || t > p.long + 2 || Math.abs(ex * p.dx + ez * p.dz) < 0.95 || off < -p.width / 2 + 0.5 || off > sidewalk + 1.5) continue;
    if (!best || off < best.off) best = { off, side: Math.sign(side), half: p.width / 2, sidewalk, road: p.road, same: Math.sign(ex * p.dx + ez * p.dz) };
  }
  if (!best) return null;
  const { side, half, sidewalk, road } = best, out: Spot[] = [];
  for (let i = 0, n = Math.max(1, Math.ceil(along / 4)); i <= n; i++) {
    const [px, pz] = spot((along * i) / n);
    let near = Infinity, to: Spot = [px, pz];
    for (const p of roads.near(px, pz, 20)) if (p.road === road) {
      const t = (px - p.ax) * p.dx + (pz - p.az) * p.dz, d = Math.hypot(px - p.ax - p.dx * Math.max(0, Math.min(p.long, t)), pz - p.az - p.dz * Math.max(0, Math.min(p.long, t))), v = (pz - p.az) * p.dx - (px - p.ax) * p.dz;
      if (d >= near) continue;
      near = d;
      const u = side * (half + Math.max(1.6, Math.min(sidewalk - 1.3, side * v - half)));
      to = [p.ax + p.dx * t - p.dz * u, p.az + p.dz * t + p.dx * u];
    }
    out.push(to);
  }
  return { line: out, out: side * best.same };
}

/** The paving from the end of a flight straight on to the sidewalk, if one is near. */
function onward(at: Spot, back: Spot, room: Room, roads: Pick<Roads, "near">): Spot[] | null {
  const l = Math.hypot(at[0] - back[0], at[1] - back[1]) || 1, dx = (at[0] - back[0]) / l, dz = (at[1] - back[1]) / l;
  for (let s = 0; s <= JOIN; s += 0.5) {
    const x = at[0] + dx * s, z = at[1] + dz * s;
    if (room(x, z) < 0.4) return null;
    for (const p of roads.near(x, z, 20)) {
      const t = (x - p.ax) * p.dx + (z - p.az) * p.dz;
      if (t >= 0 && t <= p.long && Math.abs((z - p.az) * p.dx - (x - p.ax) * p.dz) < p.width / 2 + sidewalkWidth(p.width) - 0.2) return s < 0.5 ? null : [at, [x, z]];
    }
  }
  return null;
}

/** A short landing between two flights is level, at the height of its upper end, so the flights take up the whole climb. Longer ones follow the ground. */
function levelOf(f: Flight, ground: Ground): number | null {
  if (f.kind !== "landing" || !f.joins[0] || !f.joins[1]) return null;
  const { long, spot } = track(f.line), n = Math.max(1, Math.ceil(long / EVERY)), h = Array.from({ length: n + 1 }, (_, i) => Math.max(...[-f.wide / 2, 0, f.wide / 2].map((u) => ground(...spot((long * i) / n, u))))), most = Math.max(...h);
  return long < 6 && most - Math.min(...h) < 1.5 ? LIFT + most : null;
}

/** Where a flight has room, how wide it is there, and its steps. */
export function stretchesOf(f: Flight, ground: Ground, room: Room, roads: Pick<Roads, "near">): Stretch[] {
  const along = f.kind === "landing" && !f.joins.some((g) => g && beside(g.line, roads)) ? null : beside(f.line, roads), line = along?.line ?? f.line, { long, spot } = track(line), out: Stretch[] = [];
  if (!(long > 0.4)) return out;
  const level = levelOf(f, ground), lifts = f.joins.map((g, i) => { const y = g && levelOf(g, ground); return y === null ? 0 : Math.max(0, y - LIFT - ground(...line[i ? line.length - 1 : 0])); });
  const n = Math.max(2, Math.ceil(long / EVERY)), space = Array.from({ length: n + 1 }, (_, i) => room(...spot((long * i) / n)));
  for (let i = 0; i <= n; i++) {
    if (space[i] < 0.4) continue;
    const first = i;
    let least = space[i];
    // A flight that gets much narrower goes on as a stretch of its own.
    while (i < n && space[i + 1] >= 0.4) least = Math.min(least, space[++i]);
    if (i - first < 2) continue;
    const a = (long * first) / n, b = (long * i) / n, half = Math.max(0.4, Math.min(f.wide / 2, least - 0.03)), piece = [spot(a), ...track(line).bends(a, b).map((s) => spot(s)), spot(b)], t = track(piece), m = Math.max(2, Math.ceil(t.long / EVERY));
    const h = Array.from({ length: m + 1 }, (_, k) => { const s = (a + (t.long * k) / m) / long; return level ?? LIFT + lifts[0] * (1 - s) + lifts[1] * s + Math.max(...[-half, 0, half].map((u) => ground(...t.spot((t.long * k) / m, u)))); }), rise = Math.abs(h[m] - h[0]);
    // The map's ground is too even here to climb, so it is only a paved path.
    if (f.kind === "landing" || (rise < 0.25 && Math.max(...h) - Math.min(...h) < 0.5)) {
      const pieces = Math.max(1, Math.ceil(t.long / 1.5)), height = (s: number) => { const k = (s / t.long) * m, j = Math.min(m - 1, Math.floor(k)); return h[j] + (h[j + 1] - h[j]) * (k - j); };
      out.push({ line: piece, half, up: 0, beside: along?.out ?? 0, treads: Array.from({ length: pieces }, (_, k) => { const [p, q] = [(t.long * k) / pieces, (t.long * (k + 1)) / pieces]; return { from: p, to: q, low: height(p), high: height(q) }; }) });
    } else out.push({ line: piece, half, up: h[m] > h[0] ? 1 : -1, beside: along?.out ?? 0, treads: treadsOf(h, t.long) });
  }
  if (along || !out.length || f.kind !== "steps") return out;
  for (const [i, at, back] of [[0, line[0], line[1]], [1, line[line.length - 1], line[line.length - 2]]] as const) {
    const on = f.open[i] && onward(at, back, room, roads);
    if (on) out.push(...stretchesOf({ ...f, kind: "landing", line: on, open: [false, false], joins: [null, null] }, ground, room, roads));
  }
  return out;
}

/** The height of the steps over a spot, or nothing beside them. */
export function treadAt(s: Stretch, x: number, z: number) {
  let from = 0, best = -Infinity;
  for (let i = 1; i < s.line.length; i++) {
    const [a, b] = [s.line[i - 1], s.line[i]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, t = ((x - a[0]) * dx + (z - a[1]) * dz) / l, off = Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / l;
    // Around a bend the next piece takes over, so the outer corner belongs to both.
    const slack = Math.min(s.half, 0.6), before = i > 1 ? slack : 0.05, after = i < s.line.length - 1 ? slack : 0.05;
    if (off <= s.half && t >= -before && t <= l + after) {
      const p = from + Math.max(0, Math.min(l, t)), tread = s.treads.find((q) => p <= q.to) ?? s.treads[s.treads.length - 1];
      best = Math.max(best, tread.low + ((tread.high - tread.low) * (p - tread.from)) / (tread.to - tread.from || 1));
    }
    from += l;
  }
  return best;
}

/** A planted slope: how many meters wide it is on each side, and how high it stands beside the first and the last step of a stretch. */
export type Bank = { reach: number; ends: [number, number] };
/** Slopes that go on from one stretch to the next without a step, and run out into the ground where the stairs begin and end. */
export function banksOf(list: Stretch[], reach: number, ground: Ground) {
  const ends = list.flatMap((s) => [{ at: s.line[0], y: s.treads[0].low }, { at: s.line[s.line.length - 1], y: s.treads[s.treads.length - 1].high }]);
  return list.map((_, i): Bank => ({ reach, ends: [ends[2 * i], ends[2 * i + 1]].map(({ at }) => {
    const here = ends.filter((e) => Math.hypot(e.at[0] - at[0], e.at[1] - at[1]) < 0.4);
    return here.length > 1 ? Math.min(...here.map((e) => e.y)) : ground(...at) - 0.1;
  }) as [number, number] }));
}
/** How high the planted slope beside a stretch is over a spot. It comes up to the steps and meets the map's ground `reach` meters out. Nothing where there is none. */
export function bankAt(s: Stretch, x: number, z: number, { reach, ends: [y0, y1] }: Bank, ground: Ground) {
  let from = 0, long = 0, best = -Infinity;
  for (let i = 1; i < s.line.length; i++) long += Math.hypot(s.line[i][0] - s.line[i - 1][0], s.line[i][1] - s.line[i - 1][1]);
  for (let i = 1; i < s.line.length; i++) {
    const [a, b] = [s.line[i - 1], s.line[i]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, t = ((x - a[0]) * dx + (z - a[1]) * dz) / l, out = (Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / l - s.half - OUT) / reach;
    if (t >= -0.3 && t <= l + 0.3 && out > -0.05 && out < 1) best = Math.max(best, bankOf(y0 + ((y1 - y0) * (from + Math.max(0, Math.min(l, t)))) / long, ground(x, z), Math.max(0, out)));
    from += l;
  }
  return best;
}
/** From the curb, a little under its top, down to the ground in a soft curve. */
const bankOf = (steps: number, ground: number, out: number) => ground + 0.07 + Math.max(0, steps + 0.1 - ground) * (1 - out * out * (3 - 2 * out));

/** What grows on both sides of a stretch, the same each time. */
export function plantedOn(s: Stretch, bank: Bank, ground: Ground): Plant[] {
  const { reach } = bank, { long, spot } = track(s.line), out: Plant[] = [], dice = (n: number) => { const v = Math.sin(n * 127.1 + s.line[0][0] * 3.7 + s.line[0][1] * 1.3) * 43758.5453; return v - Math.floor(v); };
  let k = 0;
  for (const side of [1, -1]) for (let d = 0.5; d < long; d += 1.15) for (let u = 0.55; u < reach; u += 1.15) {
    const n = ++k * 7 + side, r = dice(n), at = d + (dice(n + 1) - 0.5) * 0.9, off = u + (dice(n + 2) - 0.5) * 0.7;
    // Some soil stays bare, and kinds grow in groups.
    if (r < 0.12) continue;
    const near = off < 1, kind = PLANTS[near ? [5, 0, 1, 5][Math.floor(dice(n + 3) * 4)] : Math.floor((Math.sin(at * 0.45 + side * 2) + Math.sin(off * 0.8 + at * 0.21 + side) + 2 + 1.6 * dice(n + 3)) * 1.25) % PLANTS.length], grown = 0.75 + 0.5 * dice(n + 4), wide = Math.min(kind.wide * grown, near ? off * 1.7 : 9), [x, z] = spot(Math.max(0, Math.min(long, at)), side * (s.half + OUT + off)), y = bankAt(s, x, z, bank, ground);
    if (y > -Infinity) out.push({ kind: "shrub", line: [[x, z]], high: kind.high * grown * (near ? 0.7 : 1), wide, seed: Math.floor(r * 1e6) + k, y: y - 0.05, leaf: kind.leaf, bloom: kind.bloom, box: [x - 1, z - 1, x + 1, z + 1] });
  }
  return out;
}

type Sheet = { position: number[]; normal: number[]; color: number[]; tile: number[] };
/** Two colors in two numbers. */
const packed = (c: Rgb) => c.reduce((n, v) => n * 256 + Math.round(Math.max(0, Math.min(1, v)) * 255), 0);
/** Draws one stretch into lists of corners. `tint` gives the background and the ribbon of a tiled riser from how high up it is, 0 to 1, and `garden` the planted slopes beside it. */
export function drawStretch(sheet: Sheet, s: Stretch, kind: Kind, ground: Ground, [ox, oy, oz]: [number, number, number], tint?: (t: number) => [Rgb, Rgb], garden?: Bank) {
  const { spot, bends, long } = track(s.line), { half, up, treads } = s;
  type P = [number, number, number];
  const quad = (a: P, b: P, c: P, d: P, color: Rgb, tile: ((p: P) => [ribbon: number, across: number, flag: number]) | null = null) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1;
    for (const p of [a, b, c, a, c, d]) { sheet.position.push(p[0] - ox, p[1] - oy, p[2] - oz); sheet.normal.push(n[0] / l, n[1] / l, n[2] / l); sheet.color.push(...color); sheet.tile.push(...(tile ? tile(p) : [0, 0, 0])); }
  };
  const at = (d: number, u: number, y: number): P => { const [x, z] = spot(d, u); return [x, y, z]; };
  const low = (d: number, u: number) => ground(...spot(d, u)) - 0.08;
  const soft = kind === "trail", face = soft ? EARTH : tint ? WORN : STONE, foot = Math.min(...treads.map((t) => t.low)), span = Math.max(...treads.map((t) => t.high)) - foot || 1;
  for (const [i, t] of treads.entries()) {
    const cuts = [t.from, ...bends(t.from, t.to), t.to], y = (d: number) => t.low + ((t.high - t.low) * (d - t.from)) / (t.to - t.from), shade = 0.94 + 0.1 * ((Math.abs(Math.sin((i + 1) * 12.9898 + s.line[0][0]) * 43758.5453)) % 1), paint = face.map((v) => v * shade) as Rgb;
    for (let k = 0; k + 1 < cuts.length; k++) {
      const [a, b] = [cuts[k], cuts[k + 1]];
      quad(at(a, half, y(a)), at(b, half, y(b)), at(b, -half, y(b)), at(a, -half, y(a)), paint);
      quad(at(a, half, low(a, half)), at(b, half, low(b, half)), at(b, half, y(b)), at(a, half, y(a)), soft ? WOOD : SIDE);
      quad(at(b, -half, low(b, -half)), at(a, -half, low(a, -half)), at(a, -half, y(a)), at(b, -half, y(b)), soft ? WOOD : SIDE);
    }
    // The riser at its lower end, and at the open ends of the stretch a wall down to the ground.
    const front = (d: number, facing: number, to: number, y0: (u: number) => number, step: boolean) => {
      const tiles = step && tint?.(Math.max(0, Math.min(1, (to - foot) / span))), e = facing * half;
      const [foot0, foot1, top1, top0] = [at(d, e, y0(e)), at(d, -e, y0(-e)), at(d, -e, to), at(d, e, to)];
      quad(foot0, foot1, top1, top0, tiles ? tiles[0] : soft ? WOOD : SIDE.map((v) => v * 0.96) as Rgb, tiles ? (p) => [packed(tiles[1]), p === foot0 || p === top0 ? e : -e, 1] : null);
      // A lighter edge on each step makes them easy to tell apart from above.
      if (step && !soft) { const g = d - facing * 0.045; quad(at(d, e, to + 0.003), at(d, -e, to + 0.003), at(g, -e, to + 0.003), at(g, e, to + 0.003), tint ? LIP : EDGE); }
    };
    // `facing` is 1 for a wall that looks along the line, and -1 for one that looks back.
    const before = treads[i - 1], after = treads[i + 1];
    if (!before) front(t.from, -1, t.low, (u) => low(t.from, u), up > 0);
    else if (t.low > before.high + 0.005) front(t.from, -1, t.low, () => before.high, up !== 0);
    if (!after) front(t.to, 1, t.high, (u) => low(t.to, u), up < 0);
    else if (t.high > after.low + 0.005) front(t.to, 1, t.high, () => after.low, up !== 0);
  }
  // Tiled steps lie between low concrete walls, as the photos of the first ones show.
  if (tint) {
    const n = Math.max(1, Math.ceil(long / 0.8)), [y0, y1] = [treads[0].low, treads[treads.length - 1].high], top = (d: number) => y0 + ((y1 - y0) * d) / long + 0.24;
    for (const e of [1, -1]) for (let i = 0; i < n; i++) {
      const a = (long * i) / n, b = (long * (i + 1)) / n, [u, v] = e > 0 ? [half + OUT, half] : [-half, -half - OUT], paint = CURB.map((c) => c * (0.95 + 0.1 * Math.abs(Math.sin(i * 7.7 + y0)))) as Rgb;
      quad(at(a, u, top(a)), at(b, u, top(b)), at(b, v, top(b)), at(a, v, top(a)), paint);
      quad(at(a, u, low(a, u)), at(b, u, low(b, u)), at(b, u, top(b)), at(a, u, top(a)), paint);
      quad(at(b, v, low(b, v)), at(a, v, low(a, v)), at(a, v, top(a)), at(b, v, top(b)), paint);
      if (!i) quad(at(a, v, low(a, v)), at(a, u, low(a, u)), at(a, u, top(a)), at(a, v, top(a)), paint);
      if (i === n - 1) quad(at(b, u, low(b, u)), at(b, v, low(b, v)), at(b, v, top(b)), at(b, u, top(b)), paint);
    }
    // The planted slope: soil that comes up to the curb and fades into the ground.
    if (garden) for (const e of [1, -1]) {
      const rows = 7, spots = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: rows + 1 }, (_, j): P => { const d = (long * i) / n, o = j / rows, [x, z] = spot(d, e * (half + OUT + o * garden.reach)); return [x, bankOf(garden.ends[0] + ((garden.ends[1] - garden.ends[0]) * d) / long, ground(x, z), o), z]; }));
      const outer = new Map(spots.flatMap((row) => row.map((p, j) => [p, j / rows] as const))), edge = (p: P): [number, number, number] => [0, 0, -1 - (outer.get(p) ?? 0)];
      for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const [p, q, r, o] = [spots[i][j], spots[i + 1][j], spots[i + 1][j + 1], spots[i][j + 1]]; if (e > 0) quad(o, r, q, p, GROUND, edge); else quad(p, q, r, o, GROUND, edge); }
    }
  }
  // A rail on both sides, or beside a street only on the side of the houses. How stairs are railed isn't on the map. A street that climbs gently in long steps has none.
  if (!up || soft || treads.length < 5 || Math.abs(treads[0].low - treads[treads.length - 1].high) < long * 0.15) return;
  const top = (d: number) => { const t = treads.find((q) => d <= q.to) ?? treads[treads.length - 1]; return t.high; }, posts = Math.max(1, Math.round(long / 1.9)), stands = Array.from({ length: posts + 1 }, (_, i) => 0.12 + ((long - 0.24) * i) / posts);
  const bar = (a: P, b: P, r: number) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, flat = Math.hypot(d[0], d[2]), side = flat > 0.01 ? [-d[2] / flat, 0, d[0] / flat] : [1, 0, 0], over = [(d[1] * side[2]) / l, (d[2] * side[0] - d[0] * side[2]) / l, (-d[1] * side[0]) / l];
    const c = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([p, q]) => side.map((v, k) => (v * p + over[k] * q) * r));
    for (let k = 0; k < 4; k++) { const [p, q] = [c[k], c[(k + 1) % 4]], v = (o: P, e: number[]) => o.map((w, j) => w + e[j]) as P; quad(v(a, q), v(b, q), v(b, p), v(a, p), tint ? PALE : RAIL); }
  };
  for (const e of s.beside ? [s.beside] : [1, -1]) {
    const u = e * (tint ? half + OUT / 2 : half - 0.07);
    for (const d of stands) bar(at(d, u, top(d) - 0.02), at(d, u, top(d) + 0.92), 0.018);
    for (let i = 0; i < posts; i++) bar(at(stands[i], u, top(stands[i]) + 0.92), at(stands[i + 1], u, top(stands[i + 1]) + 0.92), 0.022);
  }
}

const vertex = /* glsl */ `
  attribute vec3 aColor; attribute vec3 aTile;
  varying vec3 vColor, vRibbon, vOut, vAt; varying vec2 vTile; varying float vDist;
  void main() {
    vColor = aColor; vTile = aTile.yz; vOut = normal;
    vRibbon = mod(floor(vec3(aTile.x / 65536.0, aTile.x / 256.0, aTile.x)), 256.0) / 255.0;
    vec4 at = modelMatrix * vec4(position, 1.0); vAt = at.xyz;
    vec4 mv = viewMatrix * at; vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
/** Small stones set in mortar. Two ribbons, one pale and one between both colors, flow up over the background from flight to flight. No real mosaic is copied. The planted slopes are soil with fallen leaves and low green. */
const fragment = /* glsl */ `
  ${lit}
  varying vec3 vColor, vRibbon, vOut, vAt; varying vec2 vTile; varying float vDist;
  float roll(vec2 p) { return fract(sin(dot(mod(p, 289.0), vec2(127.1, 311.7))) * 43758.5453); }
  float soft(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(roll(i), roll(i + vec2(1.0, 0.0)), f.x), mix(roll(i + vec2(0.0, 1.0)), roll(i + 1.0), f.x), f.y); }
  vec3 picture(vec2 p) {
    float bend = 0.62 * sin(p.y * 0.95) + 0.22 * sin(p.y * 2.3 + 1.0), other = 0.75 * sin(p.y * 0.95 + 2.4) + 0.2 * sin(p.y * 1.7);
    float one = abs(p.x - bend) - 0.2 - 0.1 * sin(p.y * 1.4), two = abs(p.x - other) - 0.3 - 0.1 * sin(p.y * 1.1 + 2.0);
    vec3 between = mix(vColor, vRibbon, 0.5) * vec3(0.8, 0.98, 0.92);
    return mix(mix(vColor, between, 0.85 * smoothstep(0.05, -0.05, two)), vRibbon, 0.9 * smoothstep(0.04, -0.04, one));
  }
  void main() {
    vec3 n = normalize(vOut), c = vColor;
    float open = n.y > 0.5 ? 1.0 : 0.86;
    if (vTile.y > 0.5) {
      vec2 here = vec2(vTile.x, vAt.y), p = here / 0.034;
      float row = floor(p.y); p.x += 7.0 * roll(vec2(row, 3.0)) + 0.3 * sin(p.y * 1.7);
      vec2 cell = floor(p), edge = abs(fract(p) - 0.5);
      // Each stone has the color of the picture at its middle, so ribbons have rough edges, as real ones do.
      vec2 mid = here + (cell + 0.5 - p) * 0.034;
      float chance = roll(cell), near = 1.0 - smoothstep(7.0, 20.0, vDist);
      vec3 stone = picture(mid) * (0.86 + 0.24 * chance);
      stone = mix(stone, vRibbon * vec3(1.0, 0.94, 0.84), step(0.94, chance) * 0.6);
      stone = mix(stone, vec3(0.47, 0.46, 0.44), smoothstep(0.38, 0.48, max(edge.x, edge.y)) * 0.55);
      c = mix(picture(here) * 0.95, stone, near);
    } else if (vTile.y < -0.5) {
      float out_ = -vTile.y - 1.0, patch_ = soft(vAt.xz * 0.7) * 0.6 + soft(vAt.xz * 2.3) * 0.4, fine = mix(soft(vAt.xz * 24.0), 0.5, smoothstep(6.0, 25.0, vDist));
      if (out_ + 0.35 * (patch_ - 0.5) > 0.6 + 0.4 * roll(floor(vAt.xz * 40.0))) discard;
      c = mix(vColor * 0.95, vec3(0.33, 0.35, 0.23), smoothstep(0.42, 0.62, patch_)) * (0.72 + 0.5 * fine);
      open = 0.9;
    } else {
      // Concrete and stone are never one flat color.
      float grain = mix(soft(vAt.xz * 31.0 + vAt.y * 17.0), 0.5, smoothstep(5.0, 18.0, vDist));
      c *= 0.9 + 0.12 * soft(vAt.xz * 2.1 + vAt.y) + 0.08 * grain;
    }
    gl_FragColor = vec4(far(lit(c, n, open), vDist), 1.0);
  }`;

/** The real stairs around a person, and how high their steps are. Each flight is drawn once, a little in each frame, and again when buildings arrive around it. `laid` says where a landmark's own floor lies, because its model already has the steps there. */
export function stairsOf(scene: THREE.Scene, roads: Roads, world: World, uniforms: Record<string, THREE.IUniform>, file: StairFile, spot: (at: [number, number]) => readonly [x: number, z: number], small: boolean, mosaics: Mosaic[] = [], laid?: (x: number, z: number) => boolean) {
  const flights = flightsOf(file, spot), limits = small ? PHONE : DESKTOP, material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, side: THREE.DoubleSide });
  type Drawn = { mesh: THREE.Mesh | null; stretches: Stretch[]; walls: unknown; is: string };
  let near: Flight[] = [], todo: Flight[] = [], cx = Infinity, cz = Infinity, walls: unknown = null, room: Room = () => 0;
  const look = (): Room => { const free = roomOf(roads, world); return laid ? (x, z) => (laid(x, z) ? 0 : free(x, z)) : free; };
  const free = (d?: Drawn) => { if (d?.mesh) { d.mesh.removeFromParent(); d.mesh.geometry.dispose(); } };
  const drawn = new Map<Flight, Drawn>(), tiled = new Map<Flight, { colors: Rgb[]; ribbons: Rgb[]; banks?: [Stretch, Bank][]; low: number; high: number }>(), planted: Plant[] = [];
  // The colors run over all flights of a mosaic together, and over the landings between them.
  for (const m of mosaics) {
    const own = new Set(m.flights), all = flights.filter((f) => own.has(f.id) || f.joins.some((g) => g && f.kind === "landing" && own.has(g.id))), h = all.flatMap((f) => [f.line[0], f.line[f.line.length - 1]].map((p) => world.ground(...p)));
    const parts = m.garden ? all.map((f) => stretchesOf(f, world.ground, () => 9, roads)) : [], banks = banksOf(parts.flat(), m.garden ?? 0, world.ground);
    let k = 0;
    all.forEach((f, i) => tiled.set(f, { colors: m.colors.map(rgb), ribbons: (m.ribbons ?? m.colors.slice(1)).map(rgb), banks: parts[i]?.map((s) => [s, banks[k++]]), low: Math.min(...h), high: Math.max(...h) }));
    parts.flat().forEach((s, i) => planted.push(...plantedOn(s, banks[i], world.ground)));
  }
  /** The slope beside a stretch as it is drawn. A wall or a street may have made it shorter than the flight it is part of. */
  const bankBy = (f: Flight, s: Stretch): Bank | undefined => {
    const banks = tiled.get(f)?.banks;
    if (!banks?.length) return;
    const height = ([x, z]: Spot) => {
      let least = Infinity, y = 0;
      for (const [{ line }, { ends }] of banks) {
        const a = line[0], b = line[line.length - 1], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
        if (d < least) { least = d; y = ends[0] + (ends[1] - ends[0]) * t; }
      }
      return y;
    };
    return { reach: banks[0][1].reach, ends: [height(s.line[0]), height(s.line[s.line.length - 1])] };
  };
  const along = (list: Rgb[], t: number) => { const v = Math.max(0, Math.min(0.9999, t)) * (list.length - 1), i = Math.floor(v); return list.length < 2 ? list[0] : list[i].map((c, k) => c + (list[i + 1][k] - c) * (v - i)) as Rgb; };
  const tintOf = (f: Flight, s: Stretch) => {
    const m = tiled.get(f);
    if (!m) return;
    const foot = Math.min(...s.treads.map((t) => t.low)), span = Math.max(...s.treads.map((t) => t.high)) - foot;
    return (t: number): [Rgb, Rgb] => { const v = (foot + span * t - m.low) / (m.high - m.low || 1); return [along(m.colors, v), along(m.ribbons, v)]; };
  };
  const make = (f: Flight) => {
    const stretches = stretchesOf(f, world.ground, room, roads), old = drawn.get(f), is = JSON.stringify(stretches.map((s) => [s.half, s.line, s.treads.length]));
    if (old?.is === is) { old.walls = walls; return; }
    let mesh: THREE.Mesh | null = null;
    if (stretches.length) {
      const sheet: Sheet = { position: [], normal: [], color: [], tile: [] }, [ox, oz] = f.line[0], from: [number, number, number] = [ox, world.ground(ox, oz), oz];
      for (const s of stretches) drawStretch(sheet, s, f.kind, world.ground, from, tintOf(f, s), bankBy(f, s));
      const g = new THREE.BufferGeometry();
      for (const [name, a, n] of [["position", sheet.position, 3], ["normal", sheet.normal, 3], ["aColor", sheet.color, 3], ["aTile", sheet.tile, 3]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
      mesh = new THREE.Mesh(g, material); mesh.position.set(...from); mesh.renderOrder = 10; scene.add(mesh);
    }
    free(old); drawn.set(f, { mesh, stretches, walls, is });
  };
  return {
    /** What grows beside tiled stairs, for the garden to draw. */
    planted,
    /** `contact` changes when walls around the person arrive or change. */
    follow(x: number, z: number, contact?: unknown) {
      if (Math.hypot(x - cx, z - cz) >= 12 || contact !== walls) {
        cx = x; cz = z; walls = contact; room = look();
        near = flights.map((f) => [awayFrom(f, x, z), f] as const).filter(([d]) => d < limits.reach).sort((a, b) => a[0] - b[0]).slice(0, limits.most).map((v) => v[1]);
        const keep = new Set(near);
        for (const [f, d] of drawn) if (!keep.has(f)) { free(d); drawn.delete(f); }
        todo = near.filter((f) => !drawn.has(f) || drawn.get(f)!.walls !== walls);
      }
      const end = performance.now() + 1;
      while (todo.length && performance.now() < end) make(todo.shift()!);
    },
    /** What someone at height `y` stands on: a step, where one is higher than `base`. Steps are solid down to the map's ground, so whoever is over that ground stands on top of them, however high they are. In a tunnel below they aren't lifted. */
    floor(x: number, y: number, z: number, base: number) {
      let up = base;
      for (const f of near) {
        const [a, b, c, d] = f.box;
        if (x < a || z < b || x > c || z > d) continue;
        for (const s of drawn.get(f)?.stretches ?? []) { const bank = bankBy(f, s), h = Math.max(treadAt(s, x, z), bank ? bankAt(s, x, z, bank, world.ground) : -Infinity); if (h > up && Math.max(y, base) > world.ground(x, z) - 0.5) up = h; }
      }
      return up;
    },
    dispose() { for (const d of drawn.values()) free(d); drawn.clear(); near = todo = []; material.dispose(); },
  };
}

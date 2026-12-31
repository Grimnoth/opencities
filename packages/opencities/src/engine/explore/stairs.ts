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
export type StairFile = { flights: [id: string, kind: Kind, line: number[], /** One for the whole flight, or one for each corner of its line. */ wide?: number | number[]][]; /** The level places between wide stairs. */ terraces?: [id: string, ring: number[]][] };
/** Flights whose risers are covered in tiles, from `mosaics` in `place.json`. `colors` are the background from the lowest step to the highest, and `ribbons` flow over it, also from low to high. `garden` is how many meters are planted on both sides, on a slope that comes up to the steps. */
export type Mosaic = { name: string; flights: string[]; colors: string[]; ribbons?: string[]; garden?: number; source?: string };
/** East and south, in meters. */
type Spot = [x: number, z: number];
type Rgb = [number, number, number];
export type Flight = { id: string; kind: Kind; line: Spot[]; wide: number; /** How wide it is at each corner of its line, if the map's squares say so. */ wides?: number[]; /** The terraces that its first and last spot meet. */ on?: [first: Terrace | null, last: Terrace | null]; /** Whether nothing carries on from its first and last spot, as far as the map says. */ open: [first: boolean, last: boolean]; /** The landings, or on a landing the flights, that carry on from its first and last spot. */ joins: [first: Flight | null, last: Flight | null]; /** Everything that its first and last spot meet. */ meets?: [first: Flight[], last: Flight[]]; /** What stands close beside a wide one: other stairs, and terraces. */ around?: { flights: Flight[]; terraces: Terrace[] }; box: [x0: number, z0: number, x1: number, z1: number] };
type Box = [x0: number, z0: number, x1: number, z1: number];
/** A level place between wide stairs. */
export type Terrace = { id: string; ring: Spot[]; box: Box; /** The flights that begin or end on it. */ flights?: Flight[] };
/** A step, or a piece of a landing: where it starts and ends along the line, and its height at both ends. */
export type Tread = { from: number; to: number; low: number; high: number };
/** One stretch of a flight that has room, with its steps from the start of the line to its end. `up` is 1 when they climb that way, -1 when they come down, and 0 on a landing. */
export type Stretch = { line: Spot[]; half: number; /** Half its width at even distances along the line, where that changes. */ halves?: number[]; /** How much further it goes on the right and on the left, at the same distances, so no gap stays between it and what stands beside it. */ more?: [right: number[], left: number[]]; up: number; treads: Tread[]; /** Beside a street: which side of the line the houses are on, 1 for the right. */ beside: number };

/** How far stairs are drawn, and how many flights at most. */
const DESKTOP = { reach: 150, most: 70 }, PHONE = { reach: 80, most: 30 };
/** Meters. Sidewalks lie 19 cm over the map's ground, so stairs start just above them. */
const LIFT = 0.2, RISER = 0.165, DEEP = 0.27, EVERY = 0.25;
/** The map often ends a flight a few meters before the sidewalk. Paving closes a gap up to this long. */
const JOIN = 7;
/** A long flight is drawn in pieces of at most this length, so none takes long to make. */
const MOST_LONG = 40;
/** A terrace on ground that rises more than `STEEP` isn't really level, one that streets run over is left to them, and people can't step up a wall higher than `WALL`. Stairs more than `GRAND` wide have no rails, because the map doesn't say where they stand. Beside those, a gap of up to `GAP` before a terrace or other stairs is filled with steps, or people would fall into it. One that is more than `WAY` wide everywhere is a way through, and stays. */
const STEEP = 7, WALL = 0.9, GRAND = 4, GAP = 5, CORNER = 3, WAY = 2;
/** Stairs rise at least `CLIMB`, or `LONG` if they are long and hardly steeper than a path. Where the map's ground is flatter than that, they would lie on it as a slab, so they are left out. */
const CLIMB = 0.25, LONG = 0.5, PATH = 0.04;
/** The low wall around a terrace: how far it stands over the floor, and how thick it is. */
const PARAPET = 0.85, THICK = 0.35;
/** One straight piece of that wall. `a` and `b` are the ends of its outer face, and `out` points away from the terrace. */
type Wall = { a: Spot; b: Spot; out: Spot };
const rgb = (c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace).toArray() as Rgb;
const STONE = rgb("#a8a59c"), EDGE = rgb("#c4c1b7"), SIDE = rgb("#8d8a82"), EARTH = rgb("#8a7759"), WOOD = rgb("#6d5136"), RAIL = rgb("#4b5052");
/** Tiled stairs: worn concrete with a warm edge to each step, and pale metal rails. */
const WORN = rgb("#8d877c"), CURB = rgb("#96928a"), LIP = rgb("#85705f"), PALE = rgb("#aeb2b5"), GROUND = rgb("#5a5138");
/** How far the curb beside tiled stairs reaches out, and what is planted beside them: a color, what flowers on it, and how high and how wide it grows. */
const OUT = 0.28, PLANTS = [["#4c6336", "", 0.6, 1.5], ["#7f8b6d", "", 0.6, 1.3], ["#62793a", "", 0.8, 1.2], ["#66743f", "#d2a53a", 0.8, 1.3], ["#73836a", "#6f659c", 1.15, 1.4], ["#8a8d62", "#c08a6a", 0.3, 0.9], ["#3f5534", "", 0.5, 1.6]].map(([leaf, bloom, high, wide]) => ({ leaf: rgb(leaf as string), bloom: bloom ? rgb(bloom as string) : undefined, high: high as number, wide: wide as number }));

const within = ([x, z]: Spot, ring: Spot[]) => { let odd = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [ax, az] = ring[i], [bx, bz] = ring[j]; if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) odd = !odd; } return odd; };
/** The closest spot on an outline, and how far away it is. */
function edgeOf([x, z]: Spot, ring: Spot[]) {
  let off = Infinity, at: Spot = [x, z];
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[j], dx = ring[i][0] - ax, dz = ring[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < off) { off = d; at = [ax + dx * t, az + dz * t]; }
  }
  return { off, at };
}
const known = new WeakMap<object, Terrace[]>(), levels = new WeakMap<Terrace, { ground: Ground; y: number | null; even: boolean }>(), climbing = new WeakMap<Flight, { ground: Ground; yes: boolean }>();
/** The terraces of a place, the same ones each time. */
export function terracesOf(file: StairFile, spot: (at: [number, number]) => readonly [x: number, z: number]): Terrace[] {
  let list = known.get(file);
  if (!list) known.set(file, list = (file.terraces ?? []).map(([id, line]) => { const ring = unpack(line).map((p) => [...spot(p)] as Spot), xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]); return { id, ring, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }; }));
  return list;
}
/** Whether a flight has something to climb: the ground along it rises, or it goes up to a terrace or a landing. */
function climbs(f: Flight, ground: Ground, roads: Pick<Roads, "near" | "away">): boolean {
  const old = climbing.get(f);
  if (old?.ground === ground) return old.yes;
  const { long, spot } = track(f.line), n = Math.max(2, Math.ceil(long / 0.5)), h = Array.from({ length: n + 1 }, (_, i) => ground(...spot((long * i) / n)));
  for (const t of f.on ?? []) { const y = t && highOf(t, ground, roads).y; if (typeof y === "number") h.push(y - LIFT); }
  for (const g of f.joins) { const y = g && levelOf(g, ground); if (typeof y === "number") h.push(y - LIFT); }
  const yes = Math.max(...h) - Math.min(...h) >= Math.max(CLIMB, Math.min(LONG, long * PATH));
  climbing.set(f, { ground, yes });
  return yes;
}
/** Whether to draw a flight. A level one stays only where it links two that climb, and a landing beside one that climbs. */
function drawnAt(f: Flight, ground: Ground, roads: Pick<Roads, "near" | "away">) {
  if (!f.meets || climbs(f, ground, roads)) return true;
  const ends = f.meets.map((l) => l.some((g) => climbs(g, ground, roads)));
  return f.kind === "landing" ? ends[0] || ends[1] : ends[0] && ends[1];
}
/** How high a terrace lies, or nothing where it isn't raised. On flat ground it is only drawn if stairs climb to it. */
export function terraceLevel(t: Terrace, ground: Ground, roads: Pick<Roads, "near" | "away">): number | null {
  const { y, even } = highOf(t, ground, roads);
  return even && t.flights && !t.flights.some((f) => climbs(f, ground, roads)) ? null : y;
}
/** How high a terrace lies: over all of the map's ground there, so none of it shows through. */
function highOf(t: Terrace, ground: Ground, roads: Pick<Roads, "near" | "away">) {
  const old = levels.get(t);
  if (old?.ground === ground) return old;
  const h = t.ring.map((p) => ground(...p)), [x0, z0, x1, z1] = t.box;
  let all = 0, street = 0;
  for (let x = x0 + 0.5; x < x1; x += 1.5) for (let z = z0 + 0.5; z < z1; z += 1.5) if (within([x, z], t.ring)) { all++; h.push(ground(x, z)); for (const p of roads.near(x, z, 20)) if (roads.away(p, x, z) < p.width / 2) { street++; break; } }
  // A meter to both sides of its edge, one of which is outside.
  const around = t.ring.flatMap(([x, z], i) => { const [u, v] = t.ring[(i + 1) % t.ring.length], l = Math.hypot(u - x, v - z) || 1, ox = (v - z) / l, oz = (x - u) / l; return [ground((x + u) / 2 + ox, (z + v) / 2 + oz), ground((x + u) / 2 - ox, (z + v) / 2 - oz)]; });
  const most = Math.max(...h), rise = most - Math.min(...h), high = { ground, y: rise > STEEP || street > all * 0.1 ? null : LIFT + most, even: rise < CLIMB && most - Math.min(...around) < CLIMB };
  levels.set(t, high);
  return high;
}

export function flightsOf(file: StairFile, spot: (at: [number, number]) => readonly [x: number, z: number]): Flight[] {
  const all = file.flights.flatMap(([id, kind, steps, wide]): Flight[] => {
    const whole = unpack(steps).map((p) => [...spot(p)] as Spot), list = Array.isArray(wide) ? wide : undefined, w = list ? Math.max(...list) : (wide as number | undefined) ?? (kind === "trail" ? 1.4 : WIDE.usual), pad = w / 2 + 3 + JOIN, { long, bends, spot: on } = track(whole), n = Math.max(1, Math.ceil(long / MOST_LONG));
    return Array.from({ length: n }, (_, i) => {
      const [a, b] = [(long * i) / n, (long * (i + 1)) / n], line = n < 2 ? whole : [on(a), ...bends(a, b).map((s) => on(s)), on(b)], xs = line.map((p) => p[0]), zs = line.map((p) => p[1]);
      const wides = list && [a, ...bends(a, b), b].map((s) => { let k = 1, from = 0; for (; k < whole.length - 1; k++) { const l = Math.hypot(whole[k][0] - whole[k - 1][0], whole[k][1] - whole[k - 1][1]); if (from + l >= s - 1e-6) break; from += l; } const l = Math.hypot(whole[k][0] - whole[k - 1][0], whole[k][1] - whole[k - 1][1]) || 1; return list[k - 1] + (list[k] - list[k - 1]) * Math.max(0, Math.min(1, (s - from) / l)); });
      return { id, kind, line, wide: w, wides, open: [true, true], joins: [null, null], meets: [[], []], box: [Math.min(...xs) - pad, Math.min(...zs) - pad, Math.max(...xs) + pad, Math.max(...zs) + pad] };
    });
  });
  // Ends are looked up by squares of 2 meters.
  const ends = new Map<number, [Flight, 0 | 1, Spot][]>(), key = (x: number, z: number) => Math.floor(x / 2) * 65536 + Math.floor(z / 2);
  const each = (visit: (f: Flight, e: 0 | 1, at: Spot) => void) => { for (const f of all) { visit(f, 0, f.line[0]); visit(f, 1, f.line[f.line.length - 1]); } };
  each((f, e, at) => { const k = key(...at), list = ends.get(k); if (list) list.push([f, e, at]); else ends.set(k, [[f, e, at]]); });
  each((f, e, [x, z]) => {
    for (const k of new Set([key(x - 0.4, z - 0.4), key(x + 0.4, z - 0.4), key(x - 0.4, z + 0.4), key(x + 0.4, z + 0.4)])) for (const [g, , [gx, gz]] of ends.get(k) ?? []) {
      if (g === f || Math.hypot(gx - x, gz - z) > 0.4) continue;
      f.open[e] = false; f.meets![e].push(g);
      if ((g.kind === "landing") !== (f.kind === "landing")) f.joins[e] ??= g;
    }
  });
  const terraces = terracesOf(file, spot);
  for (const t of terraces) t.flights = [];
  if (terraces.length) for (const f of all) { const on = [f.line[0], f.line[f.line.length - 1]].map((p) => terraces.find((t) => within(p, t.ring) || edgeOf(p, t.ring).off < 1.2) ?? null); if (on[0] || on[1]) f.on = on as [Terrace | null, Terrace | null]; for (const t of new Set(on)) if (t) (t.flights ??= []).push(f); }
  for (const f of all) if (f.wides) {
    const [a, b, c, d] = f.box, close = ({ box }: { box: Box }) => box[0] < c && box[2] > a && box[1] < d && box[3] > b;
    f.around = { flights: all.filter((g) => g !== f && g.id !== f.id && close(g)), terraces: terraces.filter(close) };
  }
  return all;
}
const awayFrom = ({ box: [a, b, c, d] }: { box: Box }, x: number, z: number) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d));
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

const between = (list: number[], t: number) => { const v = Math.max(0, Math.min(1, t)) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(v)); return list[i] + (list[i + 1] - list[i]) * (v - i); };
/** Half the width of a stretch at a distance along its line, on its right with a `side` of 1 and on its left with -1. */
const halfAt = (s: Stretch, d: number, long: number, side = 0) => (s.halves ? between(s.halves, d / long) + (side && s.more?.[side > 0 ? 0 : 1].length ? between(s.more[side > 0 ? 0 : 1], d / long) : 0) : s.half);

/** Where a flight has room, how wide it is there, and its steps. */
export function stretchesOf(f: Flight, ground: Ground, room: Room, roads: Pick<Roads, "near" | "away">): Stretch[] {
  if (!drawnAt(f, ground, roads)) return [];
  if (f.wides) return grandOf(f, ground, room, roads);
  const along = f.kind === "landing" && !f.joins.some((g) => g && beside(g.line, roads)) ? null : beside(f.line, roads), line = along?.line ?? f.line, { long, spot } = track(line), out: Stretch[] = [];
  if (!(long > 0.4)) return out;
  const level = levelOf(f, ground), lifts = f.joins.map((g, i) => { const on = f.on?.[i], top = on && terraceLevel(on, ground, roads); if (typeof top === "number") return top - LIFT - ground(...line[i ? line.length - 1 : 0]); const y = g && levelOf(g, ground); return y === null ? 0 : Math.max(0, y - LIFT - ground(...line[i ? line.length - 1 : 0])); });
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
    if (on) out.push(...stretchesOf({ ...f, kind: "landing", line: on, open: [false, false], joins: [null, null], meets: undefined }, ground, room, roads));
  }
  return out;
}

/** Whether a spot is on the line of a flight, as wide as the map draws it. */
function onFlight([x, z]: Spot, { line, wide, wides }: Flight) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, t = ((x - a[0]) * dx + (z - a[1]) * dz) / l / l;
    if (t >= 0 && t <= 1 && Math.abs((x - a[0]) * dz - (z - a[1]) * dx) / l <= (wides ? wides[i - 1] + (wides[i] - wides[i - 1]) * t : wide) / 2) return true;
  }
  return false;
}
/** How much further wide stairs go on one side, `side`, at even distances along their line, to where a higher terrace or other stairs stand. Between two flights, the shorter one fills the gap. */
function fillOf(f: Flight, s: Stretch, side: 1 | -1, room: Room, ground: Ground, roads: Pick<Roads, "near" | "away">): number[] {
  const { spot, long } = track(s.line), n = s.halves!.length - 1, size = (o: Flight) => track(o.line).long, own = size(f), out = s.halves!.map(() => NaN);
  const xs = s.line.map((p) => p[0]), zs = s.line.map((p) => p[1]), pad = s.half + GAP, close = ({ box: [a, b, c, d] }: { box: Box }) => a < Math.max(...xs) + pad && c > Math.min(...xs) - pad && b < Math.max(...zs) + pad && d > Math.min(...zs) - pad;
  const higher = f.around!.terraces.filter(close).flatMap((t) => { const y = terraceLevel(t, ground, roads); return y === null ? [] : [{ t, y }]; });
  const flights = f.around!.flights.filter(close).map((o) => ({ o, box: o.box, gives: Boolean(o.wides) && (size(o) > own || (size(o) === own && o.id > f.id)) }));
  if (!flights.length && !higher.length) return [];
  for (let k = 0; k <= n; k += k + 2 > n && k < n ? 1 : 2) {
    const d = (long * k) / n, tread = s.treads.find((q) => d <= q.to) ?? s.treads[s.treads.length - 1];
    for (let g = 0; g <= GAP; g += 0.25) {
      const p = spot(d, side * (s.halves![k] + g)), over = ({ box: [a, b, c, e] }: { box: Box }) => p[0] >= a && p[0] <= c && p[1] >= b && p[1] <= e;
      const wall = higher.some(({ t, y }) => y > tread.high - 0.05 && over(t) && within(p, t.ring)), other = wall ? undefined : flights.find((v) => over(v) && onFlight(p, v.o));
      if (!wall && !other) continue;
      // A house or a street in between keeps its place.
      let free = wall || other!.gives;
      for (let v = 0.5; free && v < g; v++) free = room(...spot(d, side * (s.halves![k] + v))) > 0.1;
      if (free) out[k] = g && g + 0.2;
      break;
    }
  }
  if (!(Math.min(...out.filter((v) => v >= 0)) < WAY)) return [];
  // Where a corner is a little too far away, the steps go on between what they reach before and after it.
  for (let k = 0, last = -1; k <= n; k++) if (out[k] >= 0) { if (last >= 0 && k - last > 1 && k - last <= CORNER / EVERY) for (let i = last + 1; i < k; i++) out[i] = out[last] + ((out[k] - out[last]) * (i - last)) / (k - last); last = k; }
  return out.map((v) => v || 0);
}

/** Stairs whose width changes along the way. Each spot is as wide as the room that it has there, so one narrow spot doesn't make all of it narrow. */
function grandOf(f: Flight, ground: Ground, room: Room, roads: Pick<Roads, "near" | "away">): Stretch[] {
  const { line } = f, { long, spot } = track(line), out: Stretch[] = [];
  if (!(long > 0.4)) return out;
  const n = Math.max(2, Math.ceil(long / EVERY)), at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const wide = Array.from({ length: n + 1 }, (_, i) => {
    const d = (long * i) / n, k = Math.max(1, at.findIndex((a, j) => j && a >= d - 1e-6)), t = (d - at[k - 1]) / (at[k] - at[k - 1] || 1), most = (f.wides![k - 1] + (f.wides![k] - f.wides![k - 1]) * Math.min(1, t)) / 2;
    let free = Math.min(most, room(...spot(d)) - 0.03);
    // `room` looks only a few meters far, so go on from there on both sides.
    while (free > 0.4 && free < most) { const more = Math.min(room(...spot(d, free)), room(...spot(d, -free))) - 0.03; if (more < 0.25) break; free = Math.min(most, free + more); }
    return free;
  });
  const ends = [0, 1].map((i) => { const on = f.on?.[i]; return on ? terraceLevel(on, ground, roads) : null; });
  for (let i = 0; i <= n; i++) {
    if (wide[i] < 0.4) continue;
    const first = i;
    while (i < n && wide[i + 1] >= 0.4) i++;
    if (i - first < 2) continue;
    const a = (long * first) / n, b = (long * i) / n, piece = [spot(a), ...track(line).bends(a, b).map((s) => spot(s)), spot(b)], halves = wide.slice(first, i + 1), t = track(piece), m = i - first;
    const over = halves.map((half, k) => { const across = Math.max(1, Math.ceil(half / 1.5)); const g = Array.from({ length: 2 * across + 1 }, (_, j) => ground(...t.spot((t.long * k) / m, half * (j / across - 1)))), most = Math.max(...g);
      // On a slope that also falls to one side, an end without a terrace comes down to the middle of the slope, so it has no high ledge.
      const free = Math.min(first || ends[0] === null ? k : m, i < n || ends[1] === null ? m - k : m) * EVERY, mean = g.reduce((s, v) => s + v, 0) / g.length;
      return LIFT + mean + (most - mean) * Math.min(1, free / 2.5);
    });
    const lift = [ends[0] !== null && !first ? ends[0] - over[0] : 0, ends[1] !== null && i === n ? ends[1] - over[m] : 0], h = over.map((y, k) => y + lift[0] * (1 - k / m) + lift[1] * (k / m)), half = Math.max(...halves);
    const even = Math.max(...h) - Math.min(...h) < 0.3, y = Math.max(...h), s: Stretch = { line: piece, half, halves, up: even ? 0 : h[m] > h[0] ? 1 : -1, beside: 0, treads: even ? [{ from: 0, to: t.long, low: y, high: y }] : treadsOf(h, t.long) };
    const more: [number[], number[]] = f.around && !even ? [fillOf(f, s, 1, room, ground, roads), fillOf(f, s, -1, room, ground, roads)] : [[], []];
    out.push(more.some((l) => l.some(Boolean)) ? { ...s, more } : s);
  }
  return out;
}

/** Stairs seldom meet a terrace squarely, so a level piece goes on from their end to under its floor, and no gap is left. */
function ontoOf(f: Flight, list: Stretch[], ground: Ground, roads: Pick<Roads, "near" | "away">): Stretch[] {
  return (f.on ?? []).flatMap((t, i) => {
    const y = t && terraceLevel(t, ground, roads), s = i ? list[list.length - 1] : list[0];
    if (!t || typeof y !== "number" || !s) return [];
    const at = s.line[i ? s.line.length - 1 : 0], next = s.line[i ? s.line.length - 2 : 1], top = i ? s.treads[s.treads.length - 1].high : s.treads[0].low, l = Math.hypot(at[0] - next[0], at[1] - next[1]) || 1, half = s.halves?.[i ? s.halves.length - 1 : 0] ?? s.half, on = Math.min(4, 0.8 + half * 0.4);
    if (Math.abs(top - y) > 0.2 || edgeOf(at, t.ring).off > 1.5) return [];
    return [{ line: [at, [at[0] + ((at[0] - next[0]) / l) * on, at[1] + ((at[1] - next[1]) / l) * on]] as Spot[], half, up: 0, beside: 0, treads: [{ from: 0, to: on, low: y - 0.012, high: y - 0.012 }] }];
  });
}

/** The height of the steps over a spot, or nothing beside them. */
export function treadAt(s: Stretch, x: number, z: number) {
  let from = 0, best = -Infinity;
  const long = s.halves ? track(s.line).long : 1;
  for (let i = 1; i < s.line.length; i++) {
    const [a, b] = [s.line[i - 1], s.line[i]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, t = ((x - a[0]) * dx + (z - a[1]) * dz) / l, off = ((z - a[1]) * dx - (x - a[0]) * dz) / l;
    // Around a bend the next piece takes over, so the outer corner belongs to both.
    const slack = s.halves ? s.half * 0.35 : Math.min(s.half, 0.6), before = i > 1 ? slack : 0.05, after = i < s.line.length - 1 ? slack : 0.05;
    const p = from + Math.max(0, Math.min(l, t));
    if (Math.abs(off) <= halfAt(s, p, long, off) && t >= -before && t <= l + after) {
      const tread = s.treads.find((q) => p <= q.to) ?? s.treads[s.treads.length - 1];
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
/** Moves someone out of a low wall. Whoever is `on` the terrace goes back in, also when the wall around the corner has just pushed them over this one. */
function aside(p: { x: number; z: number }, { a, b, out }: Wall, radius: number, on: boolean) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ex = (b[0] - a[0]) / l, ez = (b[1] - a[1]) / l, x = p.x - a[0], z = p.z - a[1], along = x * ex + z * ez, deep = -(x * out[0] + z * out[1]);
  const da = along - Math.max(0, Math.min(l, along)), dd = deep - Math.max(0, Math.min(THICK, deep)), off = Math.hypot(da, dd);
  if (off >= radius) return false;
  const [u, v] = on && !da ? [0, THICK + radius - deep] : off > 1e-6 ? [(da / off) * (radius - off), (dd / off) * (radius - off)] : [0, THICK + radius - deep];
  p.x += ex * u - out[0] * v; p.z += ez * u - out[1] * v;
  return true;
}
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
  const blocks = s.halves && (() => [0, 0, 2] as [number, number, number]);
  const low = (d: number, u: number) => ground(...spot(d, u)) - 0.08;
  const soft = kind === "trail", face = soft ? EARTH : tint ? WORN : STONE, foot = Math.min(...treads.map((t) => t.low)), span = Math.max(...treads.map((t) => t.high)) - foot || 1;
  for (const [i, t] of treads.entries()) {
    const cuts = [t.from, ...bends(t.from, t.to), t.to], y = (d: number) => t.low + ((t.high - t.low) * (d - t.from)) / (t.to - t.from), shade = 0.94 + 0.1 * ((Math.abs(Math.sin((i + 1) * 12.9898 + s.line[0][0]) * 43758.5453)) % 1), paint = face.map((v) => v * shade) as Rgb;
    for (let k = 0; k + 1 < cuts.length; k++) {
      const [a, b] = [cuts[k], cuts[k + 1]];
      const v = halfAt(s, a, long, 1), w = halfAt(s, b, long, 1), p = halfAt(s, a, long, -1), q = halfAt(s, b, long, -1);
      quad(at(a, v, y(a)), at(b, w, y(b)), at(b, -q, y(b)), at(a, -p, y(a)), paint);
      quad(at(a, v, low(a, v)), at(b, w, low(b, w)), at(b, w, y(b)), at(a, v, y(a)), soft ? WOOD : SIDE, blocks);
      quad(at(b, -q, low(b, -q)), at(a, -p, low(a, -p)), at(a, -p, y(a)), at(b, -q, y(b)), soft ? WOOD : SIDE, blocks);
    }
    // The riser at its lower end, and at the open ends of the stretch a wall down to the ground.
    const front = (d: number, facing: number, to: number, y0: (u: number) => number, step: boolean) => {
      const tiles = step && tint?.(Math.max(0, Math.min(1, (to - foot) / span))), e = facing * halfAt(s, d, long, facing), o = -facing * halfAt(s, d, long, -facing);
      const [foot0, foot1, top1, top0] = [at(d, e, y0(e)), at(d, o, y0(o)), at(d, o, to), at(d, e, to)];
      const color = tiles ? tiles[0] : soft ? WOOD : SIDE.map((v) => v * 0.96) as Rgb;
      quad(foot0, foot1, top1, top0, color, tiles ? (p) => [packed(tiles[1]), p === foot0 || p === top0 ? e : o, 1] : null);
      // Across a wide staircase only the shade at the foot of each step shows from far away where one ends and the next begins.
      if (s.halves && step) for (const [k, v] of [0.66, 0.66, 1.12, 0.66, 1.12, 1.12].entries()) for (let c = 0; c < 3; c++) sheet.color[sheet.color.length - 18 + 3 * k + c] = color[c] * v;
      // A lighter edge on each step makes them easy to tell apart from above.
      if (step && !soft) { const g = d - facing * 0.045; quad(at(d, e, to + 0.003), at(d, o, to + 0.003), at(g, o, to + 0.003), at(g, e, to + 0.003), tint ? LIP : EDGE); }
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
  if (!up || soft || treads.length < 5 || 2 * half > GRAND || Math.abs(treads[0].low - treads[treads.length - 1].high) < long * 0.15) return;
  const top = (d: number) => { const t = treads.find((q) => d <= q.to) ?? treads[treads.length - 1]; return t.high; }, posts = Math.max(1, Math.round(long / 1.9)), stands = Array.from({ length: posts + 1 }, (_, i) => 0.12 + ((long - 0.24) * i) / posts);
  const bar = (a: P, b: P, r: number) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, flat = Math.hypot(d[0], d[2]), side = flat > 0.01 ? [-d[2] / flat, 0, d[0] / flat] : [1, 0, 0], over = [(d[1] * side[2]) / l, (d[2] * side[0] - d[0] * side[2]) / l, (-d[1] * side[0]) / l];
    const c = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([p, q]) => side.map((v, k) => (v * p + over[k] * q) * r));
    for (let k = 0; k < 4; k++) { const [p, q] = [c[k], c[(k + 1) % 4]], v = (o: P, e: number[]) => o.map((w, j) => w + e[j]) as P; quad(v(a, q), v(b, q), v(b, p), v(a, p), tint ? PALE : RAIL); }
  };
  for (const e of s.beside ? [s.beside] : [1, -1]) {
    const u = (d: number) => e * (tint ? half + OUT / 2 : halfAt(s, d, long) - 0.07);
    for (const d of stands) bar(at(d, u(d), top(d) - 0.02), at(d, u(d), top(d) + 0.92), 0.018);
    for (let i = 0; i < posts; i++) bar(at(stands[i], u(stands[i]), top(stands[i]) + 0.92), at(stands[i + 1], u(stands[i + 1]), top(stands[i + 1]) + 0.92), 0.022);
  }
}

/** Draws a terrace: a level floor, walls down to the ground, and a low stone wall along the edge where it stands high. That one is left open where stairs, a path or another terrace go on. Returns the low walls. */
export function drawTerrace(sheet: Sheet, t: Terrace, y: number, ground: Ground, [ox, oy, oz]: [number, number, number], open: (x: number, z: number, out: Spot) => boolean): Wall[] {
  const walls: Wall[] = [];
  type P = [number, number, number];
  const face = (list: P[], n: P, color: Rgb) => { for (const p of list) { sheet.position.push(p[0] - ox, p[1] - oy, p[2] - oz); sheet.normal.push(...n); sheet.color.push(...color); sheet.tile.push(0, 0, n[1] ? 0 : 2); } }, quad = (a: P, b: P, c: P, d: P, n: P, color: Rgb) => face([a, b, c, a, c, d], n, color);
  const flat = t.ring.map(([x, z]) => new THREE.Vector2(x, z)), ring = THREE.ShapeUtils.isClockWise(flat) ? t.ring : [...t.ring].reverse();
  for (const f of THREE.ShapeUtils.triangulateShape(flat, [])) face(f.map((i) => [t.ring[i][0], y, t.ring[i][1]]), [0, 1, 0], STONE);
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 0.01) continue;
    let out: P = [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l];
    if (within([(a[0] + b[0]) / 2 + out[0] * 0.05, (a[1] + b[1]) / 2 + out[2] * 0.05], ring)) out = [-out[0], 0, -out[2]];
    // Short pieces, cut where an opening begins and ends, so no wall reaches into one.
    const cells = Math.max(1, Math.ceil(l / 0.3)), free = Array.from({ length: 2 * cells + 1 }, (_, j) => open(a[0] + ((b[0] - a[0]) * j) / (2 * cells), a[1] + ((b[1] - a[1]) * j) / (2 * cells), [out[0], out[2]])), gap = (j: number) => free[2 * j] || free[2 * j + 1] || free[2 * j + 2], cuts = [0];
    for (let j = 1; j <= cells; j++) if (j === cells || gap(j) !== gap(j - 1) || (j - cuts[cuts.length - 1]) * (l / cells) > 0.95) cuts.push(j);
    const back: P = [-out[0], 0, -out[2]], on = (k: number, h: number, inward = 0): P => [a[0] + ((b[0] - a[0]) * cuts[k]) / cells - out[0] * inward, h, a[1] + ((b[1] - a[1]) * cuts[k]) / cells - out[2] * inward];
    let last: Wall | null = null;
    for (let k = 0; k < cuts.length - 1; k++) {
      const p = on(k, 0), q = on(k + 1, 0), mid: Spot = [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2], high = y - Math.min(ground(mid[0] + out[0], mid[1] + out[2]), ground(mid[0] + out[0] * 0.3, mid[1] + out[2] * 0.3)) > WALL && !gap(cuts[k]), top = high ? y + PARAPET : y;
      quad(on(k, Math.min(y, ground(p[0], p[2]) - 0.3)), on(k + 1, Math.min(y, ground(q[0], q[2]) - 0.3)), on(k + 1, top), on(k, top), out, SIDE);
      if (!high) { last = null; continue; }
      if (last) { last.b = [q[0], q[2]]; } else walls.push(last = { a: [p[0], p[2]], b: [q[0], q[2]], out: [out[0], out[2]] });
      quad(on(k, top), on(k + 1, top), on(k + 1, top, THICK), on(k, top, THICK), [0, 1, 0], EDGE);
      quad(on(k, y, THICK), on(k + 1, y, THICK), on(k + 1, top, THICK), on(k, top, THICK), back, SIDE);
      const side: P = [(b[0] - a[0]) / l, 0, (b[1] - a[1]) / l];
      quad(on(k, y), on(k, y, THICK), on(k, top, THICK), on(k, top), [-side[0], 0, -side[2]], SIDE);
      quad(on(k + 1, y), on(k + 1, y, THICK), on(k + 1, top, THICK), on(k + 1, top), side, SIDE);
    }
  }
  return walls;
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
    if (vTile.y > 0.5 && vTile.y < 1.5) {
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
      vec2 on = n.y > 0.5 ? vAt.xz : vec2(dot(vAt.xz, vec2(-n.z, n.x)), vAt.y);
      float grain = mix(soft(on * 31.0), 0.5, smoothstep(5.0, 18.0, vDist));
      c *= 0.9 + 0.12 * soft(on * 2.1) + 0.08 * grain;
      // The high walls of a wide staircase are built of blocks.
      if (vTile.y > 1.5) {
        vec2 p = on / vec2(0.95, 0.46); float row = floor(p.y); p.x += 0.5 * mod(row, 2.0) + 0.25 * roll(vec2(row, 7.0));
        vec2 edge = min(fract(p), 1.0 - fract(p)) * vec2(0.95, 0.46);
        c *= mix(1.0, 0.93 + 0.14 * roll(floor(p)), 1.0 - smoothstep(25.0, 60.0, vDist)) * (1.0 - 0.3 * (1.0 - smoothstep(0.006, 0.02, min(edge.x, edge.y))) * (1.0 - smoothstep(10.0, 30.0, vDist)));
      }
    }
    gl_FragColor = vec4(far(lit(c, n, open), vDist), 1.0);
  }`;

/** The real stairs around a person, and how high their steps are. Each flight is drawn once, a little in each frame, and again when buildings arrive around it. `laid` says where a landmark's own floor lies, because its model already has the steps there. */
export function stairsOf(scene: THREE.Scene, roads: Roads, world: World, uniforms: Record<string, THREE.IUniform>, file: StairFile, spot: (at: [number, number]) => readonly [x: number, z: number], small: boolean, mosaics: Mosaic[] = [], laid?: (x: number, z: number) => boolean) {
  const flights = flightsOf(file, spot), limits = small ? PHONE : DESKTOP, material = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms, side: THREE.DoubleSide });
  type Drawn = { mesh: THREE.Mesh | null; stretches: Stretch[]; walls: unknown; is: string };
  let near: Flight[] = [], todo: Flight[] = [], again: Terrace[] = [], cx = Infinity, cz = Infinity, walls: unknown = null, room: Room = () => 0;
  const look = (): Room => { const free = roomOf(roads, world); return laid ? (x, z) => (laid(x, z) ? 0 : free(x, z)) : free; };
  const free = (d?: { mesh: THREE.Mesh | null }) => { if (d?.mesh) { d.mesh.removeFromParent(); d.mesh.geometry.dispose(); } };
  const terraces = terracesOf(file, spot), floors = new Map<Terrace, { mesh: THREE.Mesh; y: number; walls: Wall[] }>(), drawn = new Map<Flight, Drawn>(), tiled = new Map<Flight, { colors: Rgb[]; ribbons: Rgb[]; banks?: [Stretch, Bank][]; low: number; high: number }>(), planted: Plant[] = [];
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
  const put = (sheet: Sheet, from: [number, number, number]) => {
    const g = new THREE.BufferGeometry(), mesh = new THREE.Mesh(g, material);
    for (const [name, a, n] of [["position", sheet.position, 3], ["normal", sheet.normal, 3], ["aColor", sheet.color, 3], ["aTile", sheet.tile, 3]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
    mesh.position.set(...from); mesh.renderOrder = 10; scene.add(mesh);
    return mesh;
  };
  /** A terrace gets its floor at once, and its low walls when the steps around it are known. */
  const lay = (t: Terrace, done = false) => {
    const y = terraceLevel(t, world.ground, roads);
    if (y === null || laid?.((t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2)) return;
    const sheet: Sheet = { position: [], normal: [], color: [], tile: [] }, from: [number, number, number] = [t.ring[0][0], y, t.ring[0][1]];
    // The low wall is open only where someone finds a step right behind it.
    const [x0, z0, x1, z1] = t.box, steps = near.filter(({ box: [a, b, c, d] }) => a < x1 && c > x0 && b < z1 && d > z0).flatMap((f) => (drawn.get(f)?.stretches ?? []).map((v) => ({ v, box: f.box })));
    const over = ([a, b, c, d]: Box, px: number, pz: number) => px >= a && px <= c && pz >= b && pz <= d;
    // Where another terrace goes on at about this height, or higher.
    const beyond = terraces.filter((o) => o !== t && o.box[0] < t.box[2] + 1 && o.box[2] > t.box[0] - 1 && o.box[1] < t.box[3] + 1 && o.box[3] > t.box[1] - 1 && (terraceLevel(o, world.ground, roads) ?? -Infinity) > y - WALL);
    const walls = drawTerrace(sheet, t, y, world.ground, from, (x, z, out) => {
      if (!done) return true;
      const px = x + out[0] * 0.5, pz = z + out[1] * 0.5;
      return world.ground(px, pz) > y - WALL || beyond.some((o) => over(o.box, px, pz) && within([px, pz], o.ring)) || steps.some(({ v, box }) => over(box, px, pz) && treadAt(v, px, pz) > y - WALL);
    });
    const old = floors.get(t);
    if (old && JSON.stringify(old.walls) === JSON.stringify(walls)) return;
    free(old); floors.set(t, { mesh: put(sheet, from), y, walls });
  };
  const make = (f: Flight) => {
    const stretches = stretchesOf(f, world.ground, room, roads); stretches.push(...ontoOf(f, stretches, world.ground, roads));
    const old = drawn.get(f), is = JSON.stringify(stretches.map((s) => [s.half, s.halves, s.more, s.line, s.treads.length]));
    if (old?.is === is) { old.walls = walls; return; }
    let mesh: THREE.Mesh | null = null;
    if (stretches.length) {
      const sheet: Sheet = { position: [], normal: [], color: [], tile: [] }, [ox, oz] = f.line[0], from: [number, number, number] = [ox, world.ground(ox, oz), oz];
      for (const s of stretches) drawStretch(sheet, s, f.kind, world.ground, from, tintOf(f, s), bankBy(f, s));
      mesh = put(sheet, from);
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
        for (const t of terraces) { const here = awayFrom(t, x, z) < limits.reach, d = floors.get(t); if (here && !d) lay(t); else if (!here && d) { free(d); floors.delete(t); } }
        again = [...floors.keys()];
        const keep = new Set(near);
        for (const [f, d] of drawn) if (!keep.has(f)) { free(d); drawn.delete(f); }
        todo = near.filter((f) => !drawn.has(f) || drawn.get(f)!.walls !== walls);
      }
      const end = performance.now() + 1;
      while (todo.length && performance.now() < end) make(todo.shift()!);
      if (!todo.length && again.length && performance.now() < end) lay(again.pop()!, true);
    },
    /** What someone at height `y` stands on: a step, where one is higher than `base`. Steps are solid down to the map's ground, so whoever is over that ground stands on top of them, however high they are. In a tunnel below they aren't lifted. */
    floor(x: number, y: number, z: number, base: number) {
      let up = base;
      for (const [t, d] of floors) if (d.y > up && x >= t.box[0] && x <= t.box[2] && z >= t.box[1] && z <= t.box[3] && Math.max(y, base) > world.ground(x, z) - 0.5 && within([x, z], t.ring) && (y > d.y - WALL || edgeOf([x, z], t.ring).off > 0.5)) up = d.y;
      for (const f of near) {
        const [a, b, c, d] = f.box;
        if (x < a || z < b || x > c || z > d) continue;
        for (const s of drawn.get(f)?.stretches ?? []) { const bank = bankBy(f, s), h = Math.max(treadAt(s, x, z), bank ? bankAt(s, x, z, bank, world.ground) : -Infinity); if (h > up && Math.max(y, base) > world.ground(x, z) - 0.5) up = h; }
      }
      return up;
    },
    /** The wall of a terrace stops whoever stands below it, and its low wall whoever stands on it and doesn't jump over. */
    push(p: { x: number; y: number; z: number }, radius: number) {
      let touched = false;
      for (const [t, d] of floors) {
        if (p.x < t.box[0] - radius || p.x > t.box[2] + radius || p.z < t.box[1] - radius || p.z > t.box[3] + radius) continue;
        if (p.y > d.y - WALL) {
          // Twice, because two walls meet in a corner.
          if (p.y < d.y + PARAPET) { const on = within([p.x, p.z], t.ring); for (let i = 0; i < 2; i++) for (const w of d.walls) touched = aside(p, w, radius, on) || touched; }
          continue;
        }
        const { off, at } = edgeOf([p.x, p.z], t.ring), low = within([p.x, p.z], t.ring), by = low ? -(off + radius) : radius - off;
        // Under the terrace, or on stairs that go up to it.
        if (off < 1e-6 || by < -radius - 0.5 || (!low && by <= 0) || d.y - world.ground(...at) < WALL) continue;
        p.x += ((p.x - at[0]) / off) * by; p.z += ((p.z - at[1]) / off) * by;
        touched = true;
      }
      return touched;
    },
    dispose() { for (const d of [...drawn.values(), ...floors.values()]) free(d); drawn.clear(); floors.clear(); near = todo = []; material.dispose(); },
  };
}

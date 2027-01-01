import * as THREE from "three";
import { concrete } from "../concrete.ts";
import { kindHere, KINDS, LOOKS } from "../fence-kinds.mjs";
import { unpack } from "../garden-kinds.mjs";
import type { World } from "./collide.ts";
import { awayFrom, between, fill, lit, LOW, parts, type Room, roomOf, shadeOf, sidesOf, SOLID, type Spot } from "./garden.ts";
import { nearby } from "./nearby.ts";
import type { Piece, Roads } from "./roads.ts";
import { sidewalkWidth } from "./sidewalk-width.ts";
import type { Post } from "./things.ts";

/** `fences.json`, which the builder writes: [map id, kind, height, width, color, ...lines]. A height, width or color of 0 isn't on the map. A width of -1 means that the line is the outline of the wall itself. A fence with gates is several lines. */
export type FenceFile = { /** What a wall is made of where the map doesn't say it, if most of the others do. */ usual?: Record<string, string>; fences: [id: string, kind: string, high: number, wide: number, paint: string | 0, ...lines: number[][]][] };
export type Fence = { kind: string; lines: Spot[][]; high: number; wide: number; area: boolean; paint: Rgb; seed: number; box: [x0: number, z0: number, x1: number, z1: number] };
/** `corners` is the most that is ever drawn, for solid walls and for fences to look through. `reach` is how far they are drawn, and `posts` how far they have posts. */
export type Limits = { solid: number; sheer: number; reach: number; posts: number };
export const DESKTOP: Limits = { solid: 90_000, sheer: 24_000, reach: 240, posts: 80 };
export const PHONE: Limits = { solid: 30_000, sheer: 9_000, reach: 120, posts: 35 };

type Rgb = [number, number, number];
const NAMES = Object.keys(KINDS), SHEER = 30, CUT = 20, FOOT = 0.4;
const rgb = (c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace).toArray() as Rgb;
const POSTS = Object.fromEntries(NAMES.map((k) => [k, rgb(KINDS[k].post ?? KINDS[k].colors[0])])), TONES = Object.fromEntries(NAMES.map((k) => [k, KINDS[k].colors.map(rgb)]));
const lookOf = (kind: string) => LOOKS[KINDS[kind].look];

/** Reads the file into meters. `id` and `region` say where it is, for walls whose material isn't on the map. */
export function fencesOf(file: FenceFile, spot: (at: [number, number]) => readonly [x: number, z: number], id = "", region = ""): Fence[] {
  return file.fences.map(([key, said, high, wide, paint, ...packed]) => {
    const kind = kindHere(said, id, region, file.usual), usual = KINDS[kind], seed = Number(key.slice(1)), area = wide < 0, thick = area ? 0 : wide || usual.wide, tones = TONES[kind];
    const lines = packed.map((l) => unpack(l).map((p) => [...spot(p)] as Spot));
    // The middle of this retaining wall is the lintel drawn by Canal Street's
    // railway portal, not another wall at street level across the tracks.
    if (id === "us/chicago" && key === "w685519763") {
      const west: Spot = [...spot([41.887097, -87.639735])], east: Spot = [...spot([41.887098, -87.639548])];
      for (const line of lines) {
        const i = line.findIndex(([x, z], j) => j && x <= west[0] && line[j - 1][0] >= east[0] && Math.abs(z - west[1]) < 1 && Math.abs(line[j - 1][1] - east[1]) < 1);
        if (i < 0) continue;
        lines.push([west, ...line.splice(i)]);
        line.push(east);
        break;
      }
    }
    const xs = lines.flat().map((p) => p[0]), zs = lines.flat().map((p) => p[1]), pad = thick + 1;
    return { kind, lines, high: high || usual.high, wide: thick, area, paint: paint ? rgb(paint) : tones[seed % tones.length], seed, box: [Math.min(...xs) - pad, Math.min(...zs) - pad, Math.max(...xs) + pad, Math.max(...zs) + pad] };
  });
}

/** Fences by where they are, because a city can have sixty thousand. */
export function yardOf(fences: Fence[] = []) {
  const CELL = 64, cells = new Map<string, Fence[]>();
  const each = ([x0, z0, x1, z1]: Fence["box"], on: (key: string) => void) => { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) on(`${i},${j}`); };
  const add = (list: Fence[]) => { for (const f of list) each(f.box, (k) => { const c = cells.get(k); if (c) c.push(f); else cells.set(k, [f]); }); };
  add(fences);
  return { add, near(x: number, z: number, reach: number) { const out = new Set<Fence>(); each([x - reach, z - reach, x + reach, z + reach], (k) => { for (const f of cells.get(k) ?? []) if (awayFrom(f, x, z) < reach) out.add(f); }); return [...out]; } };
}
export type Yard = ReturnType<typeof yardOf>;
/** Reads a whole file, a little at a time, so walking never waits for it. `over` says that nobody needs it any more. */
export async function readFences(file: FenceFile, spot: Parameters<typeof fencesOf>[1], id: string, region: string | undefined, over: () => boolean) {
  const yard = yardOf();
  for (let i = 0; i < file.fences.length && !over(); i += 400) {
    if (i) await new Promise((r) => setTimeout(r, 0));
    yard.add(fencesOf({ ...file, fences: file.fences.slice(i, i + 400) }, spot, id, region));
  }
  return yard;
}

const sideOf = (corners: number) => ({ n: 0, most: corners, place: new Float32Array(corners * 3), at: new Float32Array(corners * 3), out: new Int8Array(corners * 4), paint: new Uint8Array(corners * 4) });
type Side = ReturnType<typeof sideOf>;
/** Room for one drawing. */
export function sheetOf(limits: Limits) { return { solid: sideOf(limits.solid), sheer: sideOf(limits.sheer), casts: 0, cast: new Float32Array(limits.solid * 4), stops: [] as Post[] }; }
export type Sheet = ReturnType<typeof sheetOf>;

/** The drawn sidewalk can be wider than the real one. Says whether a piece of fence runs across it. One along the street leaves room beside it, so it may stay. */
export function crossesWalk(roads: Pick<Roads, "near" | "away">) {
  const cells = new Map<string, Piece[]>(), need = (p: Piece) => p.width / 2 + sidewalkWidth(p.width);
  const about = (x: number, z: number) => {
    const i = Math.floor(x / 8), j = Math.floor(z / 8), key = `${i},${j}`, known = cells.get(key);
    if (known) return known;
    // A motorway has no sidewalk.
    const list = [...roads.near(i * 8 + 4, j * 8 + 4, 45)].filter((p) => p.width < 16 && roads.away(p, i * 8 + 4, j * 8 + 4) < need(p) + 6);
    cells.set(key, list);
    return list;
  };
  return (a: Spot, b: Spot) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], long = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(long / 0.5));
    for (let k = 0; k <= n; k++) {
      const x = a[0] + (dx * k) / n, z = a[1] + (dz * k) / n;
      for (const p of about(x, z)) {
        const u = x - p.ax, v = z - p.az, along = u * p.dx + v * p.dz;
        if (along >= -1 && along <= p.long + 1 && Math.abs(u * p.dz - v * p.dx) < need(p) - 1e-6 && Math.abs(dx * p.dz - dz * p.dx) > 0.5 * long) return true;
      }
    }
    return false;
  };
}
export type Crosses = ReturnType<typeof crossesWalk>;

/** Builds every fence and wall around a person into a sheet, the nearest first. It stops after each small piece, so it can be spread over many frames. `room` keeps them out of streets and buildings, and `crosses` off the sidewalks. `free` are fences that have their place already, and stop people already, such as those of building sites. */
export function* fencing(fences: Fence[], free: Fence[], x: number, z: number, sheet: Sheet, limits: Limits, ground: (x: number, z: number) => number, room: Room, crosses: Crosses = () => false): Generator<void, void> {
  const { solid, sheer, cast } = sheet;
  solid.n = sheer.n = sheet.casts = 0; sheet.stops = [];
  /** `along` and `up` are meters on the wall, from its start and its foot. */
  const corner = (s: Side, px: number, py: number, pz: number, along: number, up: number, high: number, nx: number, ny: number, nz: number, c: Rgb, kind: number) => {
    const i = s.n++;
    s.place[i * 3] = px; s.place[i * 3 + 1] = py; s.place[i * 3 + 2] = pz;
    s.at[i * 3] = along; s.at[i * 3 + 1] = up; s.at[i * 3 + 2] = high;
    s.out[i * 4] = nx * 127; s.out[i * 4 + 1] = ny * 127; s.out[i * 4 + 2] = nz * 127;
    for (let k = 0; k < 3; k++) s.paint[i * 4 + k] = c[k] * 255;
    s.paint[i * 4 + 3] = kind;
  };
  /** One upright side, seen from outside when `a` is to the left. */
  const wall = (s: Side, a: Spot, b: Spot, from: number, to: number, high: number, c: Rgb, kind: number) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (long < 0.01) return;
    const nx = (b[1] - a[1]) / long, nz = -(b[0] - a[0]) / long, ya = ground(...a), yb = ground(...b);
    for (const [p, y, t, up] of [[a, ya, from, -FOOT], [b, yb, to, -FOOT], [b, yb, to, high], [a, ya, from, -FOOT], [b, yb, to, high], [a, ya, from, high]] as const) corner(s, p[0], y + up, p[1], t, up, high, nx, 0, nz, c, kind);
  };
  const shadow = (a: Spot, b: Spot, high: number) => {
    if (sheet.casts + 6 > limits.solid) return;
    const ya = ground(...a), yb = ground(...b);
    for (const [p, y, up] of [[a, ya, 0], [b, yb, 0], [b, yb, high], [a, ya, 0], [b, yb, high], [a, ya, high]] as const) { const i = sheet.casts++ * 4; cast[i] = p[0]; cast[i + 1] = y; cast[i + 2] = p[1]; cast[i + 3] = up; }
  };
  const top = (t: [Spot, Spot, Spot], high: number, c: Rgb, kind: number) => { for (const p of t) corner(solid, p[0], ground(...p) + high, p[1], p[0], p[1], high, 0, 1, 0, c, kind); };
  const post = (p: Spot, high: number, half: number, c: Rgb) => {
    if (solid.n + 30 > solid.most) return;
    const [px, pz] = p, y = ground(px, pz), ends: Spot[] = [[px - half, pz - half], [px + half, pz - half], [px + half, pz + half], [px - half, pz + half]];
    ends.forEach((a, i) => { const b = ends[(i + 1) % 4], nx = Math.sign(a[0] + b[0] - 2 * px), nz = Math.sign(a[1] + b[1] - 2 * pz); for (const [q, up] of [[a, -FOOT], [b, -FOOT], [b, high], [a, -FOOT], [b, high], [a, high]] as const) corner(solid, q[0], y + up, q[1], 0, up, high, nx, 0, nz, c, 255); });
    for (const i of [0, 1, 2, 0, 2, 3]) corner(solid, ends[i][0], y + high, ends[i][1], 0, high, high, 0, 1, 0, c, 255);
  };
  /** Whether a whole piece stands clear of streets and houses. Where there is a lot of room, it looks only once. */
  const clear = (a: Spot, b: Spot, need: number) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let t = 0; ;) { const is = room(...between(a, b, long ? Math.min(1, t / long) : 0)); if (is < need) return false; if (t >= long) return true; t += Math.max(0.5, is - need); }
  };
  const stop = (a: Spot, b: Spot, wide: number, high: number) => {
    const m = between(a, b, 0.5);
    if (high >= LOW && Math.hypot(m[0] - x, m[1] - z) < SOLID + 3) sheet.stops.push({ x: a[0], z: a[1], r: Math.max(0.05, wide / 2), tall: high, to: { x: b[0], z: b[1] } });
  };
  /** The most corners that one piece takes. When there is no room for that, building stops, so nobody bumps into what isn't drawn. */
  const PIECE = 60;
  const order = [...free.map((f) => ({ f, d: awayFrom(f, x, z), own: true })), ...fences.map((f) => ({ f, d: awayFrom(f, x, z), own: false }))].filter((n) => n.d < limits.reach).sort((a, b) => a.d - b.d);
  for (const { f, own } of order) {
    const { kind, high, wide, paint } = f, { every } = KINDS[kind], number = NAMES.indexOf(kind), look = lookOf(kind), thin = look >= CUT, into = look >= SHEER ? sheer : solid, need = wide * 0.3;
    if (f.area) for (const ring of f.lines) {
      let from = 0;
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (const [s, e] of parts(a, b, x, z, limits.reach)) {
          yield;
          const p = between(a, b, s), q = between(a, b, e);
          if (solid.n + PIECE > solid.most) return;
          if (!clear(p, q, 0)) continue;
          wall(solid, q, p, from + long * e, from + long * s, high, paint, number); shadow(p, q, high); stop(p, q, 0.3, high);
        }
        from += long;
      }
      for (const next of fill(ring, x, z, limits.reach, room)) { if (next) { if (solid.n + PIECE > solid.most) return; top(next.t, high, paint, number); } yield; }
    } else for (const line of f.lines) {
      const { left, right, closed } = sidesOf(line, wide);
      let from = 0, open = true;
      /** One piece, or the parts of it that have room. Answers whether there was room for more corners. */
      function* piece(i: number, s: number, e: number): Generator<void, boolean> {
        yield;
        const long = Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]), a = between(line[i - 1], line[i], s), b = between(line[i - 1], line[i], e);
        if (!own && (!clear(a, b, need) || crosses(a, b))) {
          open = true;
          if (long * (e - s) < 0.8) return true;
          const m = (s + e) / 2;
          return (yield* piece(i, s, m)) && (yield* piece(i, m, e));
        }
        if (into.n + PIECE > into.most) return false;
        const t0 = from + long * s, t1 = from + long * e;
        if (thin) {
          wall(into, a, b, t0, t1, high, paint, number);
          // A few boards throw a full shadow. What is mostly air throws none.
          if (into === solid) shadow(a, b, high);
        } else {
          const l0 = between(left[i - 1], left[i], s), l1 = between(left[i - 1], left[i], e), r0 = between(right[i - 1], right[i], s), r1 = between(right[i - 1], right[i], e);
          wall(solid, r0, r1, t0, t1, high, paint, number); wall(solid, l1, l0, t1, t0, high, paint, number);
          top([l0, r0, r1], high, paint, number); top([l0, r1, l1], high, paint, number);
          // The next piece hides the end of the one before it, so only the ends that show are built. One end too many is hidden inside.
          if (open) wall(solid, l0, r0, 0, wide, high, paint, number);
          if (e === 1 ? i === line.length - 1 && !closed : false) wall(solid, r1, l1, 0, wide, high, paint, number);
          shadow(a, b, high);
        }
        open = false;
        if (every && Math.hypot(a[0] - x, a[1] - z) < limits.posts) {
          // A post at every corner, and between them as evenly as it goes.
          const n = Math.max(1, Math.round(long / every)), half = Math.max(0.025, wide * 0.55);
          for (let k = Math.ceil(s * n - 1e-6); k <= n * e - 1e-6 || (k === n && e === 1 && i === line.length - 1 && !closed); k++) post(between(line[i - 1], line[i], k / n), high + 0.04, half, POSTS[kind]);
        }
        if (!own) stop(a, b, wide, high);
        return true;
      }
      for (let i = 1; i < line.length; i++) {
        let last = 0;
        for (const [s, e] of parts(line[i - 1], line[i], x, z, limits.reach)) {
          if (Math.abs(s - last) > 1e-9) open = true;
          last = e;
          const before = open;
          if (!(yield* piece(i, s, e))) return;
          // Where a wall stops at a house or a street, its end shows.
          if (!thin && !before && open && solid.n + PIECE <= solid.most) { const l = between(left[i - 1], left[i], s), r = between(right[i - 1], right[i], s); wall(solid, r, l, 0, wide, high, paint, number); }
        }
        if (last < 1 - 1e-9) open = true;
        from += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
        yield;
      }
    }
  }
}

/** The fences of the building sites around a person. Their plain panels are part of the city, and are seen from the air. Up close, sheets of the same height stand around them. */
export function siteFences(world: Pick<World, "near">, x: number, z: number, reach: number): Fence[] {
  return world.near(x, z, reach).filter((s) => s.site && s.ring.length === 4).map(({ ring: [a, b, c, d] }) => {
    const line: Spot[] = [[(a.x + d.x) / 2, -(a.y + d.y) / 2], [(b.x + c.x) / 2, -(b.y + c.y) / 2]], { high, wide } = KINDS.hoarding, seed = Math.abs(Math.round(line[0][0] + line[0][1]));
    return { kind: "hoarding", lines: [line], high: high + 0.01, wide, area: false, paint: TONES.hoarding[0], seed, box: [Math.min(line[0][0], line[1][0]) - 1, Math.min(line[0][1], line[1][1]) - 1, Math.max(line[0][0], line[1][0]) + 1, Math.max(line[0][1], line[1][1]) + 1] };
  });
}

const vertex = /* glsl */ `
  attribute vec3 aAt; attribute vec4 aOut; attribute vec4 aPaint;
  uniform vec4 uMade[${NAMES.length}]; uniform vec4 uCap[${NAMES.length}]; uniform vec3 uJoint[${NAMES.length}];
  varying vec3 vAt; varying vec3 vOut; varying vec3 vTint; varying vec3 vJoint; varying vec4 vCap; varying vec2 vMade; varying float vDist, vAlong;
  void main() {
    vAlong = dot(position.xz, normalize(vec2(aOut.z, -aOut.x) + 1e-6));
    vTint = aPaint.rgb / 255.0; vAt = aAt; vOut = aOut.xyz; vMade = vec2(0.0, 1.0); vCap = vec4(0.0); vJoint = vTint;
    if (aPaint.w < 254.5) { int k = int(aPaint.w + 0.5); vMade = uMade[k].xy; vCap = uCap[k]; vJoint = uJoint[k]; }
    vec4 mv = viewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv;
  }`;
const varyings = /* glsl */ `
  varying vec3 vAt; varying vec3 vOut; varying vec3 vTint; varying vec3 vJoint; varying vec4 vCap; varying vec2 vMade; varying float vDist;
  float dice(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float smoothed(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dice(i), dice(i + vec2(1.0, 0.0)), f.x), mix(dice(i + vec2(0.0, 1.0)), dice(i + 1.0), f.x), f.y); }`;
const solidFragment = /* glsl */ `
  ${lit} ${varyings}
  ${concrete}
  varying float vAlong;
  void main() {
    vec3 n = normalize(vOut), c = vTint;
    if (!gl_FrontFacing && vMade.x > ${CUT}.0 - 0.5) n = -n;
    float look = floor(vMade.x + 0.5), size = vMade.y, high = vAt.z, open = 1.0, flat_ = step(0.5, n.y);
    vec2 p = vAt.xy, w = max(fwidth(p), vec2(0.0005));
    float blur = max(w.x, w.y);
    // Every pattern fades to its mean color before it gets smaller than a pixel.
    vec3 side = normalize(vec3(-n.z, 0.0, n.x) + vec3(0.0, 0.0, 1e-5));
    float cap = vCap.a * max(flat_, step(high - 0.09, p.y)) ;
    if (look > 0.5 && look < 1.5) {
      vec2 q = p / size * vec2(1.0, 1.3); float show = 1.0 - smoothstep(0.25, 0.7, blur / size);
      if (show > 0.0) {
        vec2 i = floor(q), f = fract(q), way = vec2(0.0), who = vec2(0.0); float one = 9.0, two = 9.0;
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
          vec2 g = vec2(float(x), float(y)), at = i + g, o = g + 0.5 + 0.72 * (vec2(dice(at), dice(at + 57.3)) - 0.5) - f; float d = dot(o, o);
          if (d < one) { two = one; one = d; way = o; who = at; } else if (d < two) two = d;
        }
        float edge = sqrt(two) - sqrt(one), gap = 1.0 - smoothstep(0.05, 0.17, edge), tone = dice(who + 11.7);
        vec3 stone = c * (0.72 + 0.56 * tone) * mix(vec3(1.05, 1.0, 0.94), vec3(0.96, 1.0, 1.05), dice(who + 3.1)) * (0.86 + 0.28 * smoothed(p * 38.0));
        c = mix(c * 0.92, mix(stone, vJoint, gap), show);
        n = normalize(n - (side * way.x + vec3(0.0, 1.0, 0.0) * way.y) * 0.75 * show * (1.0 - flat_));
        open = 1.0 - 0.35 * gap * show;
      } else c *= 0.92;
    } else if (look > 1.5 && look < 3.5) {
      vec2 one = look < 2.5 ? vec2(0.225, 0.075) : vec2(0.4, 0.2), q = p / one;
      q.x += 0.5 * mod(floor(q.y), 2.0);
      float show = 1.0 - smoothstep(0.3, 0.8, w.y / one.y), line = look < 2.5 ? 0.006 : 0.005; vec2 f = fract(q), d = min(f, 1.0 - f) * one;
      float joint = 1.0 - smoothstep(line, line + max(0.004, blur), min(d.x, d.y));
      c *= mix(1.0, 0.82 + 0.36 * dice(floor(q)), show); c = mix(c, vJoint, joint * show + 0.12 * (1.0 - show));
    } else if (look > 3.5 && look < 4.5) {
      vec2 tie = abs(fract(p / vec2(1.2, 0.6)) - 0.5) * vec2(1.2, 0.6);
      float original = uSurfacesReady && flat_ < 0.5 ? 1.0 - castWeight(vDist) : 1.0;
      if (original < 1.0) {
        // Keep joints and ties together, but don't repeat the same streaks on every wall.
        vec2 face = vec2(vAlong, p.y);
        c = castFace(c, face, p, blur, 1.0 - original, p.y, high - p.y, false);
      }
      if (original > 0.0) {
        vec2 one = vec2(2.4, 1.2), f = fract(p / one), d = min(f, 1.0 - f) * one;
        float seam = 1.0 - smoothstep(0.006, 0.012 + blur, min(d.x, d.y));
        float slab = (1.0 - 0.22 * seam * (1.0 - smoothstep(0.05, 0.12, blur))) * (0.9 + 0.2 * smoothed(p * vec2(1.3, 0.8)));
        c += vTint * (slab - 1.0) * original;
      }
      c *= 1.0 - 0.35 * (1.0 - smoothstep(0.016, 0.022 + blur, length(tie))) * (1.0 - smoothstep(0.02, 0.05, blur));
      open *= 1.0 - 0.22 * original * (1.0 - flat_) * (1.0 - smoothstep(0.0, 0.5, p.y));
    } else if (look > 4.5 && look < 5.5) {
      // Folded sheets. Their waves catch the light.
      float show = 1.0 - smoothstep(0.25, 0.6, w.x / size), wave = sin(p.x / size * 6.2832);
      n = normalize(n + side * wave * 0.7 * show * (1.0 - flat_)); c *= 1.0 - 0.1 * show * smoothstep(0.5, 1.0, -wave);
      c *= 1.0 - 0.06 * step(0.5, fract(p.x / 5.0));
    } else if (look > 5.5 && look < 6.5) {
      float show = 1.0 - smoothstep(0.25, 0.6, w.x / size), f = fract(p.x / size), d = min(f, 1.0 - f) * size;
      c *= mix(1.0, (0.84 + 0.32 * dice(vec2(floor(p.x / size), 5.0))) * (0.92 + 0.16 * smoothed(vec2(p.x * 60.0, p.y * 3.0))), show);
      c *= 1.0 - 0.6 * show * (1.0 - smoothstep(0.004, 0.007 + blur, d));
    } else if (look > 19.5 && look < 20.5) {
      float show = 1.0 - smoothstep(0.3, 0.7, w.x / size), f = abs(fract(p.x / size) - 0.5) * size, board = size * 0.33;
      float rail = step(abs(p.y - high * 0.25), 0.04) + step(abs(p.y - high * 0.75), 0.04), tip = high - max(0.0, f - 0.008) * 1.5;
      if (show > 0.01 && ((f > board && rail < 0.5) || (f <= board && p.y > tip) || (p.y < 0.06 && f <= board))) discard;
      if (f > board) c *= mix(1.0, 0.8, show);
    } else if (look > 20.5 && look < 21.5) {
      float d = abs(fract((high - p.y - 0.07) / size + 0.5) - 0.5) * size;
      if (d > 0.055 + w.y * 0.25 || p.y < 0.12) discard;
      c *= 0.88 + 0.24 * smoothed(vec2(p.x * 2.0, p.y * 60.0));
    } else if (look > 21.5) {
      float d = (p.y - (high - 0.31)) / 0.31;
      if (d < 0.0) discard;
      n = normalize(n + vec3(0.0, 1.0, 0.0) * cos(d * 12.566) * 0.6);
    } else if (look < 0.5 && size < 0.9) c *= 0.93 + 0.14 * smoothed(p * vec2(1.7, 2.3));
    if (look < ${CUT}.0) {
      c = mix(c, vCap.rgb * (0.94 + 0.12 * smoothed(p * 9.0)), cap);
      open *= 1.0 - 0.14 * (1.0 - flat_) * step(high - 0.12, p.y) * step(p.y, high - 0.09) * vCap.a;
      // Damp at the foot.
      if (look != 4.0) open *= 0.78 + 0.22 * max(flat_, smoothstep(0.0, 0.5, p.y));
    }
    gl_FragColor = vec4(far(lit(c, n, open), vDist), 1.0);
  }`;
const sheerFragment = /* glsl */ `
  ${lit} ${varyings}
  /** How much of a pixel a thin wire covers. \`d\` is how far it is from the middle of the wire, and \`half_\` half of its thickness. A wire thinner than a pixel is drawn as wide as one, and as much fainter. */
  float wire(float d, float half_, float one) { float is = max(half_, one * 0.6); return smoothstep(is + one * 0.5, is - one * 0.5, d) * half_ / is; }
  /** The same for many wires, \`gap\` meters apart. Where they are closer than two pixels, it gives their mean. */
  float wires(float at, float gap, float half_) { float one = max(fwidth(at), 1e-5), d = abs(fract(at / gap) - 0.5) * gap; return mix(wire(d, half_, one), min(1.0, 2.0 * half_ / gap), smoothstep(0.3, 0.6, one / gap)); }
  float line(float at, float half_) { return wire(abs(at), half_, max(fwidth(at), 1e-5)); }
  void main() {
    vec3 n = normalize(vOut); if (!gl_FrontFacing) n = -n;
    float look = floor(vMade.x + 0.5), size = vMade.y, high = vAt.z, a = 0.0; vec2 p = vAt.xy;
    if (look < 30.5) { vec2 q = vec2(p.x + p.y, p.x - p.y) * 0.7071; a = 1.0 - (1.0 - wires(q.x, size, 0.0028)) * (1.0 - wires(q.y, size, 0.0028)); a = max(a, max(line(p.y - high + 0.03, 0.02), line(p.y - 0.06, 0.004))); }
    else if (look < 31.5) a = max(wires(p.x, size, 0.009) * step(p.y, high - 0.02), max(line(p.y - high + 0.1, 0.02), line(p.y - 0.12, 0.018)));
    else if (look < 32.5) a = wires(p.y - high + 0.05 + size * 0.5, size, 0.006) * step(p.y, high);
    else a = max(wires(p.x, size, 0.0025), wires(p.y, 0.2, 0.004));
    if (p.y < 0.0 || a < 0.01) discard;
    gl_FragColor = vec4(far(lit(vTint, n, 1.0), vDist), a);
  }`;

/** The fences and walls near a person. `solid` hears what people can bump into. */
export function fenceline(scene: THREE.Scene, roads: Roads, world: World, uniforms: Record<string, THREE.IUniform>, fences: Pick<Yard, "near">, small: boolean, solid: (list: Post[]) => void, walks = true) {
  const limits = small ? PHONE : DESKTOP, four = (c: string | undefined, on: number) => (c ? new THREE.Vector4(...rgb(c), on) : new THREE.Vector4(0, 0, 0, 0));
  const about = { uMade: { value: NAMES.map((k) => new THREE.Vector4(lookOf(k), KINDS[k].size ?? 0.5, 0, 0)) }, uCap: { value: NAMES.map((k) => four(KINDS[k].cap, 1)) }, uJoint: { value: NAMES.map((k) => new THREE.Vector3(...rgb(KINDS[k].joint ?? KINDS[k].colors[0]))) } };
  const walls = new THREE.ShaderMaterial({ defines: small ? { LIGHT_CAST: 1 } : {}, vertexShader: vertex, fragmentShader: solidFragment, side: THREE.DoubleSide, uniforms: { ...uniforms, ...about } });
  const thin = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: sheerFragment, side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...uniforms, ...about } });
  const shade = shadeOf(uniforms);
  const make = () => {
    const sheet = sheetOf(limits), dark = new THREE.BufferGeometry(), casts = new THREE.BufferAttribute(sheet.cast, 4);
    dark.setAttribute("position", casts); dark.setAttribute("aCast", casts);
    const sides = [sheet.solid, sheet.sheer].map((s) => { const g = new THREE.BufferGeometry(), all = [new THREE.BufferAttribute(s.place, 3), new THREE.BufferAttribute(s.at, 3), new THREE.BufferAttribute(s.out, 4), new THREE.BufferAttribute(s.paint, 4)]; ["position", "aAt", "aOut", "aPaint"].forEach((n, i) => g.setAttribute(n, all[i])); return { s, g, all }; });
    const meshes = [new THREE.Mesh(dark, shade), new THREE.Mesh(sides[0].g, walls), new THREE.Mesh(sides[1].g, thin)];
    for (const [i, m] of meshes.entries()) { m.frustumCulled = false; m.visible = false; m.renderOrder = [6, 10, 10.4][i]; scene.add(m); }
    return { sheet, meshes, show() {
      const send = (a: THREE.BufferAttribute, n: number) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };
      send(casts, sheet.casts); dark.setDrawRange(0, sheet.casts); meshes[0].visible = sheet.casts > 0;
      sides.forEach(({ s, g, all }, i) => { for (const a of all) send(a, s.n); g.setDrawRange(0, s.n); meshes[i + 1].visible = s.n > 0; });
    }, hide() { for (const m of meshes) m.visible = false; } };
  };
  const crosses = walks ? crossesWalk(roads) : undefined;
  const near = (x: number, z: number) => siteFences(world, x, z, SOLID);
  const drawing = nearby({ make, any: (x, z) => fences.near(x, z, limits.reach).length > 0 || near(x, z).length > 0, draw: ({ sheet }, x, z) => fencing(fences.near(x, z, limits.reach), near(x, z), x, z, sheet, limits, world.ground, roomOf(roads, world), crosses), done: ({ sheet }) => solid(sheet.stops) });
  return { follow: drawing.follow, dispose() { solid([]); for (const { meshes } of drawing.stop()) for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); } walls.dispose(); thin.dispose(); shade.dispose(); } };
}

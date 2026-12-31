import * as THREE from "three";
import { TALL, unpack, USUAL } from "../garden-kinds.mjs";
import type { World } from "./collide.ts";
import type { Piece, Roads } from "./roads.ts";
import type { Solid } from "../pick.ts";
import type { Post } from "./things.ts";
import { nearby } from "./nearby.ts";

type Kind = "hedge" | "block" | "bed" | "shrub" | "meadow" | "prairie" | "wild" | "tropic";
/** `gardens.json`, which the builder writes. A height or width of 0 isn't on the map. */
export type GardenFile = { /** Millimeters in an average year, for the color of wild grass. */ rain?: number; plants: [id: string, kind: Kind, line: number[], high?: number, wide?: number][] };
/** East and south, in meters. */
export type Spot = [x: number, z: number];
export type Plant = { kind: Kind; line: Spot[]; high: number; wide: number; seed: number; /** For a shrub on a bank that isn't part of the map's ground, how high it stands. */ y?: number; leaf?: Rgb; bloom?: Rgb; box: [x0: number, z0: number, x1: number, z1: number] };
/** `cards` and `corners` are the most that are ever drawn. `leaves` is how far plants have leaves, and `reach` how far they are drawn at all. */
export type Limits = { cards: number; corners: number; leaves: number; reach: number; thick: number };
export const DESKTOP: Limits = { cards: 60_000, corners: 60_000, leaves: 110, reach: 240, thick: 1 };
export const PHONE: Limits = { cards: 18_000, corners: 24_000, leaves: 60, reach: 120, thick: 0.5 };
/** People bump into what stands within `SOLID` meters. */
export const SOLID = 45;
const FULL = 16, SPAN = 3;
/** Shorter than this, people step over it. */
export const LOW = 0.45;

const rgb = (c: string) => new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace).toArray() as Rgb;
type Rgb = [number, number, number];
const GREENS = ["#5d7d38", "#557436", "#668440", "#4e6d35"].map(rgb), SOIL = rgb("#4c4a2a");
/** The map hardly ever says what flowers in a bed, so these are guesses. Each bed gets one mix. */
const FLOWERS = [["#f4f1ea", "#e58fb0", "#b85c9e"], ["#f0c53a", "#e9803a", "#f6ead0"], ["#8d6cc0", "#c9b6ea", "#f4f1ea"], ["#d23c4b", "#f0a7b2", "#f7efe6"], ["#5b6fc4", "#d5dcf5", "#f3d25a"]].map((l) => l.map(rgb));
const FLOWER = 2;

/** The same numbers from 0 to 1 every time for one plant, so nothing jumps when it is drawn again. */
function dice(seed: number) { let s = (seed % 2147483646) + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const turned = (r: Spot[]) => r.reduce((s, [x, z], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * z; }, 0);

/** Reads the file into meters. */
export function plantsOf(file: GardenFile, spot: (at: [number, number]) => readonly [x: number, z: number]): Plant[] {
  // Tall grass is drawn by `meadow.ts`.
  return file.plants.filter(([, kind]) => !TALL.includes(kind)).map(([id, kind, steps, high, wide]) => {
    let line = unpack(steps).map((p) => [...spot(p)] as Spot);
    // Outlines run so that the way out is always on the same side.
    if ((kind === "block" || kind === "bed") && turned(line) > 0) line = line.reverse();
    const thick = kind === "hedge" ? wide || USUAL.wide : 0, xs = line.map((p) => p[0]), zs = line.map((p) => p[1]), pad = thick + 1;
    return { kind, line, high: high || (kind === "shrub" ? 1.2 : USUAL.high), wide: thick, seed: Number(id.slice(1)), box: [Math.min(...xs) - pad, Math.min(...zs) - pad, Math.max(...xs) + pad, Math.max(...zs) + pad] };
  });
}
export const awayFrom = ({ box: [a, b, c, d] }: Pick<Plant, "box">, x: number, z: number) => Math.hypot(Math.max(a - x, 0, x - c), Math.max(b - z, 0, z - d));
export const between = (a: Spot, b: Spot, t: number): Spot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** The parts of a straight line that are near a person, each at most `SPAN` meters long, so it follows the ground. Nothing far away takes any time, however long the line is. */
export function* parts(a: Spot, b: Spot, x: number, z: number, reach: number): Generator<[from: number, to: number, k: number]> {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (long < 0.02) return;
  const n = Math.ceil(long / SPAN), along = ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / long, off = Math.abs((x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])) / long;
  if (off > reach) return;
  for (let k = Math.max(0, Math.floor(((along - reach) / long) * n)), last = Math.min(n, Math.ceil(((along + reach) / long) * n)); k < last; k++) yield [k / n, (k + 1) / n, k];
}
/** Both sides of a hedge along a line, with its corners closed. */
export function sidesOf(line: Spot[], wide: number) {
  const closed = line.length > 3 && line[0][0] === line[line.length - 1][0] && line[0][1] === line[line.length - 1][1], n = line.length;
  const way = (i: number): Spot => { const a = line[i], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const left: Spot[] = [], right: Spot[] = [];
  for (let i = 0; i < n; i++) {
    const b = i < n - 1 ? way(i) : closed ? way(0) : way(n - 2), a = i ? way(i - 1) : closed ? way(n - 2) : b, mx = -(a[1] + b[1]), mz = a[0] + b[0], m = Math.hypot(mx, mz);
    // A sharp corner would reach far out, so it is cut off at one and a half times the width.
    const k = m > 0.01 ? Math.min(1.5, 2 / m) * (wide / 2) : wide / 2, ox = m > 0.01 ? (mx / m) * k : -b[1] * k, oz = m > 0.01 ? (mz / m) * k : b[0] * k;
    left.push([line[i][0] + ox, line[i][1] + oz]); right.push([line[i][0] - ox, line[i][1] - oz]);
  }
  return { left, right, closed };
}
type Tri = [Spot, Spot, Spot];
/** How many meters a spot is from the nearest street or wall, up to `MOST`. Below zero, it is that far inside one. */
export type Room = (x: number, z: number) => number;
const MOST = 9;
/** Nothing grows under a building or a bridge that starts less than this many meters above the ground. The tallest hedge is 6 m, and the rest is for ground that slopes. */
const OVER = 9;
const middle = ([a, b, c]: Tri): Spot => [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3];
const longest = ([a, b, c]: Tri) => Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1]));
/** Cuts a triangle in two across its longest side. */
function halves([a, b, c]: Tri): [Tri, Tri] {
  const ab = Math.hypot(a[0] - b[0], a[1] - b[1]), bc = Math.hypot(b[0] - c[0], b[1] - c[1]), ca = Math.hypot(c[0] - a[0], c[1] - a[1]), most = Math.max(ab, bc, ca);
  const [p, q, r] = most === ab ? [a, b, c] : most === bc ? [b, c, a] : [c, a, b], mid = between(p, q, 0.5);
  return [[p, mid, r], [mid, q, r]];
}
/** Triangles that fill an outline, none longer than about `SPAN` meters, so they follow the ground. Beyond 40 m from a person they are up to three times as long. Those farther than `reach` are left out, and so is every part that could touch a street or a wall: `edge` tells which triangles stand beside such a part. It gives null for a step without a triangle, so the work can stop there too. */
export function* fill(ring: Spot[], x = 0, z = 0, reach = Infinity, room: Room = () => MOST): Generator<{ t: Tri; edge: boolean } | null> {
  const stack = THREE.ShapeUtils.triangulateShape(ring.map(([a, b]) => new THREE.Vector2(a, b)), []).map((t) => ({ t: t.map((i) => ring[i]) as Tri, cut: false }));
  while (stack.length) {
    const { t, cut } = stack.pop()!, most = longest(t), m = middle(t), far = Math.hypot(m[0] - x, m[1] - z) - most;
    if (far > reach) { yield null; continue; }
    let split = most > SPAN * 1.4 * (reach < Infinity ? Math.max(1, Math.min(3, far / 40)) : 1), tight = cut;
    if (!split) {
      // The circle around a triangle is either clear, or all inside something, or the triangle is cut in two.
      const round = Math.max(...t.map((p) => Math.hypot(p[0] - m[0], p[1] - m[1]))), is = room(...m);
      if (is >= Math.min(round, MOST)) { yield { t, edge: cut && most < 1.6 }; continue; }
      if (is <= -round || most < 0.6) { yield null; continue; }
      split = tight = true;
    }
    for (const h of halves(t)) stack.push({ t: h, cut: tight });
    yield null;
  }
}

/** Room for one drawing. Another is filled while this one shows. */
export function sheetOf(limits: Limits) {
  return { cards: 0, corners: 0, casts: 0, solid: [] as Post[],
    at: new Float32Array(limits.cards * 4), face: new Int8Array(limits.cards * 4), tint: new Uint8Array(limits.cards * 4),
    place: new Float32Array(limits.corners * 3), out: new Int8Array(limits.corners * 4), paint: new Uint8Array(limits.corners * 4),
    /** Shadows: where a corner stands, and how far above the ground the thing that casts it is. */
    cast: new Float32Array(limits.corners * 4) };
}
export type Sheet = ReturnType<typeof sheetOf>;

/** Plants everything around a person into a sheet, the nearest first. It stops after each small piece, so it can be spread over many frames. `room` keeps it out of streets and buildings. */
export function* planting(plants: Plant[], x: number, z: number, sheet: Sheet, limits: Limits, ground: (x: number, z: number) => number, room: Room): Generator<void, void> {
  sheet.cards = sheet.corners = sheet.casts = 0; sheet.solid = [];
  const { at, face, tint, place, out, paint, cast } = sheet;
  const near = plants.map((p) => ({ p, d: awayFrom(p, x, z) })).filter((n) => n.d < limits.reach).sort((a, b) => a.d - b.d);
  /** How many of its leaves a spot gets. Far off they are fewer and larger, and cover the same. */
  const share = (px: number, pz: number) => { const d = Math.hypot(px - x, pz - z); return d > limits.leaves ? 0 : limits.thick * (d < FULL ? 1 : Math.max(0.1, (FULL / d) ** 1.5)); };
  const size = (part: number) => Math.min(2.6, 1 / Math.sqrt(part));
  let roll = dice(1);
  /** One leaf spray or flower. `sky` is how much light reaches it. */
  const card = (px: number, py: number, pz: number, big: number, nx: number, ny: number, nz: number, c: readonly number[], kind: number, sky: number) => {
    if (sheet.cards >= limits.cards) return;
    const i = sheet.cards++ * 4, l = 127 / (Math.hypot(nx, ny, nz) || 1);
    at[i] = px; at[i + 1] = py; at[i + 2] = pz; at[i + 3] = big;
    face[i] = nx * l; face[i + 1] = ny * l; face[i + 2] = nz * l; face[i + 3] = roll() * 254 - 127;
    for (let k = 0; k < 3; k++) tint[i + k] = Math.min(255, c[k] * 255);
    tint[i + 3] = kind * 64 + Math.max(0, Math.min(63, sky * 63));
  };
  const corner = (px: number, py: number, pz: number, nx: number, ny: number, nz: number, c: readonly number[]) => {
    const i = sheet.corners++;
    place[i * 3] = px; place[i * 3 + 1] = py; place[i * 3 + 2] = pz;
    out[i * 4] = nx * 127; out[i * 4 + 1] = ny * 127; out[i * 4 + 2] = nz * 127;
    for (let k = 0; k < 3; k++) paint[i * 4 + k] = c[k] * 255;
    // Whether there are leaves left to stand in front of it.
    paint[i * 4 + 3] = sheet.cards < limits.cards ? 255 : 0;
  };
  const green = (i: number): Rgb => { const t = GREENS[i % GREENS.length], k = 0.82 + 0.36 * roll(); return [t[0] * k * (0.92 + 0.2 * roll()), t[1] * k, t[2] * k]; };
  /** Something to bump into. It never reaches into a street. */
  const stand = (px: number, pz: number, r: number, tall: number) => {
    if (tall < LOW || Math.hypot(px - x, pz - z) >= SOLID) return;
    const is = Math.min(r, room(px, pz));
    if (is > 0.05) sheet.solid.push({ x: px, z: pz, r: is, tall });
  };

  /** One upright side of a hedge, seen from outside when `a` is to the left. */
  const wall = (a: Spot, b: Spot, high: number, seed: number) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (long < 0.02) return;
    const dx = (b[0] - a[0]) / long, dz = (b[1] - a[1]) / long, nx = dz, nz = -dx, ya = ground(...a), yb = ground(...b), c = GREENS[seed % GREENS.length];
    // The inside sits a little behind the leaves.
    const ax = a[0] - nx * 0.05, az = a[1] - nz * 0.05, bx = b[0] - nx * 0.05, bz = b[1] - nz * 0.05, top = high - 0.05;
    for (const [px, py, pz] of [[ax, ya - 0.2, az], [bx, yb - 0.2, bz], [bx, yb + top, bz], [ax, ya - 0.2, az], [bx, yb + top, bz], [ax, ya + top, az]]) corner(px, py, pz, nx, 0, nz, c);
    for (const [px, py, pz, up] of [[ax, ya, az, 0], [bx, yb, bz, 0], [bx, yb, bz, high], [ax, ya, az, 0], [bx, yb, bz, high], [ax, ya, az, high]]) { const i = sheet.casts++ * 4; cast[i] = px; cast[i + 1] = py; cast[i + 2] = pz; cast[i + 3] = up; }
    const part = share((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), grow = size(part);
    if (part && sheet.cards < limits.cards) for (let k = Math.floor(long * high * 95 * part + roll()); k > 0; k--) {
      const t = roll(), u = roll(), off = 0.05 * roll();
      card(a[0] + (b[0] - a[0]) * t + nx * off, ya + (yb - ya) * t + high * u, a[1] + (b[1] - a[1]) * t + nz * off, Math.min(high, (0.15 + 0.1 * roll()) * grow), nx + 0.8 * (roll() - 0.5), 0.1 + 0.5 * roll(), nz + 0.8 * (roll() - 0.5), green(seed), roll() * 2 | 0, 0.42 + 0.55 * u);
    }
  };
  /** The flat top of a hedge, or the soil of a bed when `high` is 0. */
  const top = ([a, b, c]: [Spot, Spot, Spot], high: number, seed: number, flowers?: Rgb[]) => {
    const [ya, yb, yc] = [ground(...a), ground(...b), ground(...c)], up = high ? high - 0.05 : 0.045, size2 = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
    const tone = flowers ? SOIL.map((s, k) => s * 0.55 + 0.45 * (flowers[0][k] * 0.4 + flowers[1][k] * 0.6)) : GREENS[seed % GREENS.length];
    for (const [p, y] of [[a, ya], [b, yb], [c, yc]] as const) corner(p[0], y + up, p[1], 0, 1, 0, tone);
    const part = share((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3), grow = size(part), shift = seed % 100;
    if (part && sheet.cards < limits.cards) for (let k = Math.floor(size2 * (flowers ? 90 : 85) * part + roll()); k > 0; k--) {
      let u = roll(), v = roll();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const px = a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * v, pz = a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * v, y = ya + (yb - ya) * u + (yc - ya) * v;
      if (!flowers) { card(px, y + high + 0.05 * roll() - 0.02, pz, (0.15 + 0.1 * roll()) * grow, 0.8 * (roll() - 0.5), 1, 0.8 * (roll() - 0.5), green(seed), roll() * 2 | 0, 1); continue; }
      // Plants of one color stand together, and make low waves.
      const wave = Math.sin(px * 0.9 + shift) + Math.sin(pz * 1.1 - shift) + Math.sin((px - pz) * 0.6), tall = 0.32 + 0.035 * wave + 0.1 * roll();
      if (roll() < 0.6) card(px, y + tall * (0.3 + 0.45 * roll()), pz, (0.22 + 0.1 * roll()) * grow, roll() - 0.5, 0.45, roll() - 0.5, green(seed + 1), roll() * 2 | 0, 0.45 + 0.3 * roll());
      else { const c2 = flowers[(Math.floor(wave * 1.4 + 10) + (roll() < 0.18 ? 1 : 0)) % 3], t = 0.88 + 0.12 * roll(); card(px, y + tall, pz, (0.07 + 0.055 * roll()) * grow, 0.9 * (roll() - 0.5), 1, 0.9 * (roll() - 0.5), [c2[0] * t, c2[1] * t, c2[2] * t], FLOWER, 0.9); }
    }
  };
  /** How far everything is, at least, from a whole line. Between two spots `STEP` apart, no place is more than half of that closer to something than they are. */
  const STEP = 0.3;
  const along = (a: Spot, b: Spot) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / STEP)); let least = MOST; for (let i = 0; i <= n && least > 0; i++) least = Math.min(least, room(...between(a, b, i / n))); return least - STEP / 2; };
  /** The most corners that one piece takes. When there is no room for that, planting stops, so nobody bumps into what isn't drawn. */
  const PIECE = 60;
  for (const { p } of near) {
    const { line, high, wide, seed } = p;
    if (p.kind === "shrub") {
      if (sheet.corners + PIECE > limits.corners) return;
      const [[px, pz]] = line;
      roll = dice(seed);
      const r = wide / 2 || high * (0.45 + 0.15 * roll()), q = r * 0.7;
      if (room(px, pz) >= r) {
        const y = p.y ?? ground(px, pz), part = share(px, pz) || 0.03, grow = size(part), c = p.leaf ?? GREENS[seed % GREENS.length], tone = (): Rgb => { if (!p.leaf) return green(seed); const k = 0.8 + 0.4 * roll(); return [p.leaf[0] * k, p.leaf[1] * k, p.leaf[2] * k]; };
        // A small dome behind the leaves, so there is something to see where they don't show.
        const ring = (a: number, up: number, out: number) => [px + Math.cos(a) * r * out, y + high * up, pz + Math.sin(a) * r * out, Math.cos(a), up, Math.sin(a), c] as const;
        for (let k = 0; k < 6; k++) { const a = k * 1.0472, b = a + 1.0472, [a0, b0, a1, b1, tip] = [ring(a, -0.05, 0.55), ring(b, -0.05, 0.55), ring(a, 0.5, 0.75), ring(b, 0.5, 0.75), ring(a, 0.85, 0)]; for (const v of [a0, b0, b1, a0, b1, a1, a1, b1, tip]) corner(...v); }
        for (let k = Math.ceil((wide ? 95 * Math.min(1.4, wide * Math.max(0.5, high)) : 230 * Math.min(1, high)) * part); k > 0; k--) { const a = roll() * 6.283, v = roll() * 1.05 - 0.05, c = Math.sqrt(1 - v * v), d = 0.7 + 0.32 * roll(), nx = Math.cos(a) * c, nz = Math.sin(a) * c; card(px + nx * r * d, y + high * (0.1 + 0.85 * Math.max(0, v) * d), pz + nz * r * d, (0.3 + 0.14 * roll()) * Math.min(1.3, wide ? 1.3 * Math.max(0.6, high) : high) * Math.min(1.8, grow), nx, v + 0.15, nz, tone(), roll() * 2 | 0, 0.25 + 0.7 * Math.max(0, v) * d); if (p.bloom && v > 0.25 && roll() < 0.45) card(px + nx * r, y + high * (0.18 + 0.84 * v), pz + nz * r, (0.065 + 0.04 * roll()) * Math.min(1.5, grow), nx, v + 0.4, nz, p.bloom, FLOWER, 0.9); }
        // People wade through the low plants on a slope beside stairs. They stand so close that whoever left the steps would be stuck between them.
        if (p.y === undefined) stand(px, pz, Math.min(q, 1.5), high * 0.9);
      }
      yield;
    } else if (p.kind === "hedge") {
      const { left, right, closed } = sidesOf(line, wide), half = wide / 2;
      /** One end of a piece: its left and right corner, and how much of the width there was room for. */
      type End = { l: Spot; r: Spot; part: number };
      let before: End | null = null, first: End | null = null;
      const start = (e: End) => wall(e.l, e.r, high, seed), stop = (e: End) => wall(e.r, e.l, high, seed);
      /** One piece of the hedge, or two halves when one half has more room than the other. */
      function* piece(i: number, from: number, to: number, a: Spot, b: Spot, part: number): Generator<void, boolean> {
        yield;
        if (part < 1 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.7) {
          const m = between(a, b, 0.5), t = (from + to) / 2, one = fits(i, from, t, a, m), two = fits(i, t, to, m, b);
          if (Math.max(one, two) > part + 0.1) return (yield* piece(i, from, t, a, m, one)) && (yield* piece(i, t, to, m, b, two));
        }
        if (part * half < 0.12) { if (before) stop(before); before = null; return true; }
        if (sheet.corners + PIECE > limits.corners) { if (before) stop(before); return false; }
        // Each piece has its own dice, so a piece looks the same whatever happened to the others.
        roll = dice(seed + Math.round((i + from) * 1e4) * 7919);
        const at = (t: number, m: Spot): End => ({ l: between(m, between(left[i - 1], left[i], t), part), r: between(m, between(right[i - 1], right[i], t), part), part }), s = at(from, a), e = at(to, b);
        wall(s.r, e.r, high, seed); wall(e.l, s.l, high, seed);
        top([s.l, s.r, e.r], high, seed); top([s.l, e.r, e.l], high, seed);
        if (before?.part !== part) { if (before) stop(before); if (closed && i === 1 && !from) first = s; else start(s); }
        before = e;
        // A wide hedge is a few rows of posts, because people bump into round things.
        const long = Math.hypot(b[0] - a[0], b[1] - a[1]), now = wide * part, rows = Math.ceil(now / 1.6), r = now / rows / 2;
        for (let m = 0, n = Math.max(1, Math.ceil(long / r)); m < n; m++) for (let q = 0; q < rows; q++) stand(...between(between(s.l, e.l, (m + 0.5) / n), between(s.r, e.r, (m + 0.5) / n), (q + 0.5) / rows), r, high);
        return true;
      }
      /** How far the side of the hedge is from its middle, some way along one stretch. At a corner that is up to one and a half times as far. */
      const out = (i: number, t: number, m: Spot) => { const l = between(left[i - 1], left[i], t); return Math.hypot(l[0] - m[0], l[1] - m[1]); };
      /** How much of its width a piece has room for, from 0 to 1. */
      const fits = (i: number, from: number, to: number, a: Spot, b: Spot) => Math.max(0, Math.min(1, along(a, b) / Math.max(half, out(i, from, a), out(i, to, b))));
      for (let i = 1; i < line.length; i++) {
        let last = 0;
        for (const [from, to] of parts(line[i - 1], line[i], x, z, limits.reach)) {
          if (from !== last && before) { stop(before); before = null; }
          last = to;
          const a = between(line[i - 1], line[i], from), b = between(line[i - 1], line[i], to);
          if (!(yield* piece(i, from, to, a, b, fits(i, from, to, a, b)))) return;
        }
        // The line went on out of reach.
        if (last < 1 && before) { stop(before); before = null; }
        yield;
      }
      // Where a closed line meets its own start, there is no end to see, unless there was room for more on one side than on the other.
      const [begin, end] = [first, before] as (End | null)[];
      if (begin?.part !== end?.part) { if (begin) start(begin); if (end) stop(end); }
    } else {
      const bed = p.kind === "bed", colors = bed ? FLOWERS[seed % FLOWERS.length] : undefined;
      // The sides come first, so there is always room for what stops people.
      /** One side, or the parts of it that have room. */
      function* side(a: Spot, b: Spot, salt: number): Generator<void, boolean> {
        yield;
        const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (along(a, b) <= 0) { if (long < 0.6) return true; const m = between(a, b, 0.5); return (yield* side(a, m, salt * 2)) && (yield* side(m, b, salt * 2 + 1)); }
        if (sheet.corners + PIECE > limits.corners) return false;
        roll = dice(seed + salt * 7919);
        wall(b, a, high, seed);
        for (let q = 0, m = Math.ceil(long / 0.35); q < m; q++) { const [px, pz] = between(a, b, (q + 0.5) / m); stand(px + ((b[1] - a[1]) / long) * 0.3, pz - ((b[0] - a[0]) / long) * 0.3, 0.3, high); }
        return true;
      }
      if (!bed) for (let i = 0; i < line.length; i++) {
        const from = line[i], to = line[(i + 1) % line.length];
        for (const [s, e, k] of parts(from, to, x, z, limits.reach)) if (!(yield* side(between(from, to, s), between(from, to, e), i * 997 + k + 1))) return;
      }
      for (const next of fill(line, x, z, limits.reach, room)) {
        if (next) {
          if (sheet.corners + PIECE > limits.corners) return;
          const { t, edge } = next, [mx, mz] = middle(t);
          roll = dice(seed + Math.abs(Math.round(mx * 16) * 7919 + Math.round(mz * 16) * 104729));
          top(t, bed ? 0 : high, seed, colors);
          // Beside a street or a building, the planting ends where there is no more room.
          if (edge && !bed) { const o = turned(t) > 0 ? [t[2], t[1], t[0]] : t; for (let i = 0; i < 3; i++) wall(o[(i + 1) % 3], o[i], high, seed); stand(mx, mz, longest(t) / 5, high); }
        }
        yield;
      }
    }
  }
}

/** Measures how far a spot is from the nearest street or wall. It remembers what stands around the last spot, so make a new one after buildings change. */
export function roomOf(roads: Pick<Roads, "near" | "away">, world: Pick<World, "ground" | "push" | "near" | "decksBy">): Room {
  // Streets and buildings are found once for each square of 8 meters, from far enough for the widest street to reach it.
  let square = "", streets: Piece[] = [], solids: Solid[] = [], decks: ReturnType<World["decksBy"]> = [];
  return (x, z) => {
    const i = Math.floor(x / 8), j = Math.floor(z / 8);
    if (square !== `${i},${j}`) {
      square = `${i},${j}`;
      const mx = i * 8 + 4, mz = j * 8 + 4, far = MOST + 6;
      streets = [...roads.near(mx, mz, 45)].filter((p) => roads.away(p, mx, mz) < p.width / 2 + far);
      decks = world.decksBy(mx, mz, far);
      solids = world.near(mx, mz, far).filter(({ box: b }) => Math.hypot(Math.max(b.min.x - mx, 0, mx - b.max.x), Math.max(b.min.z - mz, 0, mz - b.max.z)) < far);
    }
    let least = MOST;
    for (const p of streets) least = Math.min(least, roads.away(p, x, z) - p.width / 2);
    const y = world.ground(x, z);
    for (const { ax, ay, az, bx, by, bz, half } of decks) {
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const up = ay + (by - ay) * t - y;
      // One that runs deeper is in a tunnel.
      if (up > -1.5 && up < OVER) least = Math.min(least, Math.hypot(ax + dx * t - x, az + dz * t - z) - half);
    }
    for (const s of solids) {
      // The outline of a 3D model also covers its courtyards, so only `push` below knows where its walls are.
      if (s.rough || s.low > y + OVER || s.high < y + 0.6) continue;
      let near = Infinity, inside = false;
      for (let k = 0, l = s.ring.length - 1; k < s.ring.length; l = k++) {
        const ax = s.ring[l].x, az = -s.ring[l].y, bx = s.ring[k].x, bz = -s.ring[k].y, dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        near = Math.min(near, Math.hypot(ax + dx * t - x, az + dz * t - z));
        if (az > z !== bz > z && x < (dx * (z - az)) / (bz - az) + ax) inside = !inside;
      }
      least = Math.min(least, inside ? -near : near);
    }
    return least > 0 && world.push({ x, y, z }, 0.05, OVER) ? 0 : least;
  };
}

/** Daylight, snow and haze on what stands at street level: plants, stairs and fences. */
export const lit = /* glsl */ `
  uniform vec3 uSun, uBeam, uShade, uHorizon; uniform float uStorm, uFar, uSnow;
  vec3 lit(vec3 c, vec3 n, float open) {
    c = mix(c, vec3(0.93, 0.95, 0.98), uSnow * smoothstep(-0.1, 0.6, n.y) * open * 0.85);
    return c * (uShade * 0.85 * (0.35 + 0.65 * open) + uBeam * 0.42 * max(dot(n, uSun) * 0.75 + 0.25, 0.0) * open * (1.0 - uStorm * 0.75));
  }
  vec3 far(vec3 c, float d) { return mix(c, uHorizon, smoothstep(uFar * 0.32, uFar * 1.25, d)); }`;
const cardVertex = /* glsl */ `
  attribute vec4 aAt; attribute vec4 aFace; attribute vec4 aTint;
  varying vec2 vUv; varying vec3 vTint; varying vec3 vOut; varying float vKind; varying float vOpen; varying float vDist;
  void main() {
    vec3 n = normalize(aFace.xyz), side = normalize(cross(abs(n.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0), n)), up = cross(n, side);
    float turn = aFace.w * 3.1416 / 127.0, c = cos(turn), s = sin(turn);
    vec2 q = vec2(position.x * c - position.y * s, position.x * s + position.y * c) * aAt.w;
    vec4 mv = viewMatrix * vec4(aAt.xyz + side * q.x + up * q.y, 1.0);
    vUv = position.xy + 0.5; vTint = aTint.rgb / 255.0; vKind = floor(aTint.w / 64.0); vOpen = mod(aTint.w, 64.0) / 63.0; vOut = n; vDist = -mv.z;
    gl_Position = projectionMatrix * mv;
  }`;
const cardFragment = /* glsl */ `
  uniform sampler2D uLeaves; ${lit}
  varying vec2 vUv; varying vec3 vTint; varying vec3 vOut; varying float vKind; varying float vOpen; varying float vDist;
  void main() {
    vec3 c = vTint;
    vec4 t = texture2D(uLeaves, vec2((vKind + clamp(vUv.x, 0.02, 0.98)) * 0.5, clamp(vUv.y, 0.02, 0.98)));
    if (vKind > 1.5) {
      // Five petals around a yellow eye. From across the street it is a plain dot.
      vec2 p = vUv - 0.5;
      float r = length(p) * 2.0, petal = mix(0.62 + 0.36 * abs(cos(atan(p.y, p.x) * 2.5)), 0.85, smoothstep(12.0, 30.0, vDist));
      if (r > petal) discard;
      c = mix(vec3(0.86, 0.68, 0.2), c * (0.78 + 0.26 * r), smoothstep(0.16, 0.26, r));
    } else {
      if (t.a < mix(0.4, 0.22, smoothstep(10.0, 60.0, vDist))) discard;
      c *= t.rgb * 1.9;
    }
    gl_FragColor = vec4(far(lit(c, normalize(vOut), 0.25 + 0.75 * vOpen), vDist), 1.0);
  }`;
const bodyVertex = /* glsl */ `
  attribute vec4 aOut; attribute vec4 aPaint;
  varying vec3 vPaint; varying vec3 vOut; varying vec3 vAt; varying float vDist; varying float vBare;
  void main() { vPaint = aPaint.rgb / 255.0; vBare = 1.0 - aPaint.w / 255.0; vOut = aOut.xyz; vAt = position; vec4 mv = viewMatrix * vec4(position, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
/** Behind the leaves are more leaves, painted on the side and darker. Far off, where nothing stands in front of them, they are as light as the others. */
const bodyFragment = /* glsl */ `
  uniform sampler2D uLeaves; uniform float uLeafy, uPictured; ${lit}
  varying vec3 vPaint; varying vec3 vOut; varying vec3 vAt; varying float vDist; varying float vBare;
  vec4 spray(vec2 p) {
    // Every second row starts half a spray further on. The change from one spray to the next must not count as a change in size.
    vec2 q = vec2(p.x + 0.5 * floor(p.y), p.y);
    return textureGrad(uLeaves, vec2(clamp(fract(q.x), 0.02, 0.98) * 0.5, clamp(fract(q.y), 0.02, 0.98)), dFdx(p) * vec2(0.5, 1.0), dFdy(p) * vec2(0.5, 1.0));
  }
  void main() {
    vec3 n = normalize(vOut);
    float away = max(vBare * 0.7, smoothstep(uLeafy * 0.4, uLeafy, vDist));
    vec2 p = n.y > 0.5 ? vAt.xz : vec2(dot(vAt.xz, vec2(-n.z, n.x)), vAt.y);
    vec3 c = vPaint * 0.42;
    vec4 low = spray(p * 5.3 + 0.37), high = spray(vec2(p.x * 0.8 - p.y * 0.6, p.x * 0.6 + p.y * 0.8) * 4.1);
    c = mix(c, vPaint * low.rgb * 1.15, smoothstep(0.25, 0.5, low.a)); c = mix(c, vPaint * high.rgb * 1.5, smoothstep(0.25, 0.5, high.a));
    c = mix(vPaint * 0.6, c, uPictured);
    gl_FragColor = vec4(far(lit(mix(c, mix(c, vPaint, 0.65), away), n, mix(0.6 + 0.3 * n.y, 0.85 + 0.1 * n.y, away)), vDist), 1.0);
  }`;
/** Each corner slides along the sunlight until it meets the ground. */
const castVertex = /* glsl */ `
  attribute vec4 aCast; uniform vec3 uSun; varying float vDist;
  void main() { vec3 p = aCast.xyz; p.xz -= uSun.xz / max(uSun.y, 0.12) * aCast.w; p.y += 0.035; vec4 mv = viewMatrix * vec4(p, 1.0); vDist = -mv.z; gl_Position = projectionMatrix * mv; }`;
const castFragment = /* glsl */ `
  uniform float uStorm, uFar, uDark; uniform vec3 uGround; varying float vDist;
  void main() { gl_FragColor = vec4(vec3(0.13, 0.16, 0.24) * uGround, uDark * (1.0 - uStorm * 0.8) * (1.0 - smoothstep(60.0, 130.0, vDist))); }`;

/** The two leaf sprays with small leaves, cut from the trees' own picture. */
async function spraysOf(small: boolean) {
  const image = await new THREE.ImageLoader().loadAsync(`/drive/leaves${small ? "-small" : ""}.webp`), canvas = document.createElement("canvas"), part = image.width / 4;
  canvas.width = 256; canvas.height = 128;
  canvas.getContext("2d")!.drawImage(image, 0, part * 2, part * 2, part, 0, 0, 256, 128);
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 4;
  return t;
}

/** Shadows on the ground. Only the first one on a spot is drawn, so two never add up to a darker one. */
export const shadeOf = (uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: castVertex, fragmentShader: castFragment, side: THREE.DoubleSide, transparent: true, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFuncMask: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, uniforms });

/** The hedges, shrubs and flower beds near a person. `solid` hears what people can bump into. */
export function gardenOf(scene: THREE.Scene, roads: Roads, world: World, uniforms: Record<string, THREE.IUniform>, file: GardenFile, spot: (at: [number, number]) => readonly [x: number, z: number], small: boolean, solid: (list: Post[]) => void, more: Plant[] = []) {
  const plants = [...plantsOf(file, spot), ...more], limits = small ? PHONE : DESKTOP, leafy = { value: limits.leaves }, picture: THREE.IUniform<THREE.Texture | null> = { value: null }, pictured = { value: 0 };
  const leaves = new THREE.ShaderMaterial({ vertexShader: cardVertex, fragmentShader: cardFragment, side: THREE.DoubleSide, uniforms: { ...uniforms, uLeaves: picture } });
  const body = new THREE.ShaderMaterial({ vertexShader: bodyVertex, fragmentShader: bodyFragment, side: THREE.DoubleSide, uniforms: { ...uniforms, uLeafy: leafy, uLeaves: picture, uPictured: pictured } });
  const shade = shadeOf(uniforms);
  let gone = false;
  const make = () => {
    const sheet = sheetOf(limits), card = new THREE.InstancedBufferGeometry(), hull = new THREE.BufferGeometry(), dark = new THREE.BufferGeometry();
    card.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); card.setIndex([0, 1, 2, 0, 2, 3]);
    const each = [new THREE.InstancedBufferAttribute(sheet.at, 4), new THREE.InstancedBufferAttribute(sheet.face, 4), new THREE.InstancedBufferAttribute(sheet.tint, 4)], whole = [new THREE.BufferAttribute(sheet.place, 3), new THREE.BufferAttribute(sheet.out, 4), new THREE.BufferAttribute(sheet.paint, 4)], casts = new THREE.BufferAttribute(sheet.cast, 4);
    ["aAt", "aFace", "aTint"].forEach((n, i) => card.setAttribute(n, each[i])); ["position", "aOut", "aPaint"].forEach((n, i) => hull.setAttribute(n, whole[i]));
    dark.setAttribute("position", casts); dark.setAttribute("aCast", casts);
    const meshes = [new THREE.Mesh(dark, shade), new THREE.Mesh(hull, body), new THREE.Mesh(card, leaves)];
    for (const [i, m] of meshes.entries()) { m.frustumCulled = false; m.visible = false; m.renderOrder = [6, 10, 10.2][i]; scene.add(m); }
    return { sheet, meshes, show() {
      card.instanceCount = sheet.cards; hull.setDrawRange(0, sheet.corners); dark.setDrawRange(0, sheet.casts);
      // Only the part in use goes to the graphics chip.
      for (const [list, n] of [[each, sheet.cards], [whole, sheet.corners], [[casts], sheet.casts]] as const) for (const a of list) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
      meshes[0].visible = sheet.casts > 0; meshes[1].visible = sheet.corners > 0; meshes[2].visible = sheet.cards > 0 && !!picture.value;
    }, hide() { for (const m of meshes) m.visible = false; } };
  };
  // Buildings come and go while someone walks, so the room is measured again each time.
  const drawing = nearby({ make, any: (x, z) => plants.some((p) => awayFrom(p, x, z) < limits.reach), draw: ({ sheet }, x, z) => planting(plants, x, z, sheet, limits, world.ground, roomOf(roads, world)), done: ({ sheet }) => solid(sheet.solid) });
  void spraysOf(small).then((t) => { if (gone) t.dispose(); else { picture.value = t; pictured.value = 1; drawing.again(); } }, (e) => console.warn("Hedges keep their plain sides:", e));
  return {
    follow: drawing.follow,
    dispose() { gone = true; solid([]); for (const { meshes } of drawing.stop()) for (const m of meshes) { m.removeFromParent(); m.geometry.dispose(); } leaves.dispose(); body.dispose(); shade.dispose(); picture.value?.dispose(); },
  };
}

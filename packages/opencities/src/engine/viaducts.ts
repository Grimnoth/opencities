import * as THREE from "three";
import type { Ground } from "./hills.ts";
import type { Corners, Point } from "./rails.ts";

/** A metro viaduct like those of Paris: a deck between two riveted girders on iron columns and stone piers. All numbers are decimeters. */
export type Viaduct = {
  /** The middle of the tracks, at the height of the rails, packed like a track. */
  line: number[];
  /** Where it stands on supports, as distances along the line. Before and after, it is a ramp between two walls. */
  raised: [from: number, to: number];
  /** What holds it up: how far along, how high the ground is there, and what it is. 0 is two iron columns, 1 two stone piers, 2 two slim columns on a road bridge, and 3 two piers and two columns under a station. */
  posts: number[];
  /** Its stations, as distances along the line. */
  halls: [from: number, to: number][];
  /** The stations have a roof over each platform, with open sky over the tracks. */
  open?: boolean;
};
type Vec = [number, number, number];
type Spot = Point & { dx: number; dz: number };

/** What a corner belongs to, for the shader. The first seven are in rails.ts. */
const PAINTED = 7, COURSES = 8, BRICK = 9, GLAZED = 10, ZINC = 11, VAULTS = 12, FLUTED = 13, WALK = 14, SHADE = 15;
/** Meters from the middle to the girders, to the walls of a station and to the edge of its platforms, and from the rails to the bottom of a girder. */
const GIRDER = 3.85, WALL = 6.85, EDGE = 2.95, LOW = -1.05;
/** A longer span has tall girders that the trains run between. */
const TALL = 50;

/** The outlines of the platforms in a viaduct's stations, so people can stand on them. */
export function platformsOn({ halls }: Viaduct, path: Point[]): Point[][] {
  const at = [0]; for (let i = 1; i < path.length; i++) at.push(at[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z));
  const beside = (s: number, off: number): Point => { let i = 0; while (i + 2 < at.length && at[i + 1] <= s) i++; const a = path[i], b = path[i + 1], l = at[i + 1] - at[i] || 1, t = (s - at[i]) / l; return { x: a.x + (b.x - a.x) * t - ((b.z - a.z) / l) * off, y: a.y + (b.y - a.y) * t + 0.74, z: a.z + (b.z - a.z) * t + ((b.x - a.x) / l) * off }; };
  return halls.flatMap(([from, to]) => {
    const stops = [from / 10, ...at.filter((s) => s > from / 10 + 0.2 && s < to / 10 - 0.2), to / 10];
    return [-1, 1].map((k) => [...stops.map((s) => beside(s, k * EDGE)), ...stops.map((s) => beside(s, k * WALL)).reverse()]);
  });
}

/** Draws all viaducts of a place into the squares of its railways. The bars of their girders come back as matrices for one shape: a cube 1 m wide that starts at 0 and points along +x. */
export function drawViaducts(list: (Viaduct & { path: Point[] })[], ground: Ground, squareAt: (p: Point) => { bed: Corners; over: Corners }) {
  const bars: THREE.Matrix4[] = [], x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3();
  for (const v of list) {
    const path = v.path, at = [0];
    for (let i = 1; i < path.length; i++) at.push(at[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z));
    const long = at[at.length - 1];
    // Which way each point faces, halfway between its two pieces, so both sides stay whole in a curve.
    const ways = path.map((_, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; return [(b.x - a.x) / l, (b.z - a.z) / l]; });
    const spot = (s: number): Spot => {
      let lo = 0, hi = at.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= s) lo = m; else hi = m; }
      const a = path[lo], b = path[hi], t = Math.min(1, Math.max(0, (s - at[lo]) / (at[hi] - at[lo] || 1))), dx = ways[lo][0] + (ways[hi][0] - ways[lo][0]) * t, dz = ways[lo][1] + (ways[hi][1] - ways[lo][1]) * t, l = Math.hypot(dx, dz) || 1;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, dx: dx / l, dz: dz / l };
    };
    /** A point `off` meters to the right of the middle, and `up` meters over the rails. */
    const side = (p: Spot, off: number, up: number): Point => ({ x: p.x - p.dz * off, y: p.y + up, z: p.z + p.dx * off });
    const out = (p: Spot, k: number): Vec => [-p.dz * k, 0, p.dx * k];
    const bar = (a: Point, b: Point, wide: number, thick: number) => {
      x.set(b.x - a.x, b.y - a.y, b.z - a.z); const l = x.length(); if (l < 0.01) return; x.divideScalar(l);
      z.set(-x.z, 0, x.x); if (z.lengthSq() < 1e-4) { const p = nearSide; z.set(-p.dz, 0, p.dx); } z.normalize(); y.crossVectors(z, x);
      bars.push(new THREE.Matrix4().makeBasis(x.clone().multiplyScalar(l), y.clone().multiplyScalar(wide), z.clone().multiplyScalar(thick)).setPosition(a.x, a.y, a.z));
    };
    let nearSide: Spot = spot(0);
    /** Cuts a stretch where the line bends, and at least every `most` meters. */
    const cuts = (from: number, to: number, most: number) => { const all = [from, ...at.filter((s) => s > from + 0.2 && s < to - 0.2), to], done = [from]; for (let i = 1; i < all.length; i++) { const n = Math.max(1, Math.ceil((all[i] - all[i - 1]) / most)); for (let k = 1; k <= n; k++) done.push(all[i - 1] + ((all[i] - all[i - 1]) * k) / n); } return done; };
    /** A strip along the line between two corners of its cross-section, each [meters to the right, meters over the rails]. */
    const strip = (from: number, to: number, a: [number, number], b: [number, number], up: number, kind: number, u: [number, number] = [0, 1], most = 30) => {
      const all = cuts(from, to, most), flat = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = ((b[1] - a[1]) / flat) * up, h = (-(b[0] - a[0]) / flat) * up;
      for (let i = 0; i + 1 < all.length; i++) {
        const p = spot(all[i]), q = spot(all[i + 1]), n: Vec = [-p.dz * w, h, p.dx * w];
        squareAt(p).bed.quad(side(p, ...a), side(p, ...b), side(q, ...b), side(q, ...a), n, [u[0], u[1], u[1], u[0]], [all[i], all[i], all[i + 1], all[i + 1]], kind);
      }
    };
    /** An upright block at a spot: how far to the right its middle is, half its length and width, and its lowest and highest points over the sea. */
    const block = (p: Spot, off: number, along: number, over: number, low: number, high: number, kind: number, grow = 0) => {
      const c = squareAt(p).bed, corner = (i: number, j: number, h: number, g = 0): Point => ({ x: p.x + p.dx * i * (along + g) - p.dz * (off + j * (over + g)), y: h, z: p.z + p.dz * i * (along + g) + p.dx * (off + j * (over + g)) }), round = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      round.forEach(([i, j], k) => {
        const [m, n] = round[(k + 1) % 4], a = (i + m) / 2, b = (j + n) / 2, wide = a ? over : along;
        c.quad(corner(i, j, low, grow), corner(m, n, low, grow), corner(m, n, high), corner(i, j, high), [p.dx * a - p.dz * b, 0, p.dz * a + p.dx * b], [-wide, wide, wide, -wide], [low - p.y, low - p.y, high - p.y, high - p.y], kind);
      });
      c.quad(corner(-1, -1, high), corner(1, -1, high), corner(1, 1, high), corner(-1, 1, high), [0, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0], kind === FLUTED ? PAINTED : kind);
    };
    /** A round column: [radius, height over the sea] from the bottom up. */
    const turned = (p: Spot, off: number, rings: [number, number][], kind: number, faces = 12) => {
      const c = squareAt(p).bed, mid = side(p, off, 0), dir = Array.from({ length: faces + 1 }, (_, i): Vec => { const a = (i / faces) * Math.PI * 2; return [Math.cos(a), 0, Math.sin(a)]; });
      for (let r = 0; r + 1 < rings.length; r++) {
        const [[r0, y0], [r1, y1]] = [rings[r], rings[r + 1]], at = (d: Vec, k: number, h: number): Point => ({ x: mid.x + d[0] * k, y: h, z: mid.z + d[2] * k }), tilt = Math.atan2(r0 - r1, y1 - y0 || 0.001), lean = (d: Vec): Vec => [d[0] * Math.cos(tilt), Math.sin(tilt), d[2] * Math.cos(tilt)];
        for (let i = 0; i < faces; i++) c.round([at(dir[i], r0, y0), at(dir[i + 1], r0, y0), at(dir[i + 1], r1, y1), at(dir[i], r1, y1)], [lean(dir[i]), lean(dir[i + 1]), lean(dir[i + 1]), lean(dir[i])], [i / faces, (i + 1) / faces, (i + 1) / faces, i / faces], [y0, y0, y1, y1], kind);
      }
    };
    /** A fluted iron column with its foot and its leafy head. */
    const column = (p: Spot, off: number, low: number, top: number) => {
      block(p, off, 0.62, 0.62, low - 1, low + 0.35, PAINTED);
      turned(p, off, [[0.6, low + 0.35], [0.56, low + 0.55], [0.47, low + 0.65]], PAINTED);
      turned(p, off, [[0.46, low + 0.65], [0.39, top - 0.95]], FLUTED);
      turned(p, off, [[0.46, top - 0.95], [0.46, top - 0.87], [0.4, top - 0.8], [0.47, top - 0.45], [0.68, top - 0.24]], PAINTED);
      block(p, off, 0.66, 0.66, top - 0.24, top, PAINTED);
    };
    /** A pier of rough stone, with a broad foot and a ledge under its top. */
    const pier = (p: Spot, off: number, along: number, over: number, low: number, top: number) => {
      block(p, off, along + 0.14, over + 0.14, low - 1, low + 0.7, COURSES);
      block(p, off, along, over, low + 0.7, top - 0.55, COURSES);
      block(p, off, along + 0.12, over + 0.12, top - 0.55, top - 0.4, COURSES);
      block(p, off, along + 0.04, over + 0.04, top - 0.4, top, COURSES);
    };
    /** A flat bar along a girder, from [along, over the rails] to another. */
    const member = (off: number, a: [number, number], b: [number, number], wide: number, thick: number) => { const p = spot(a[0]), q = spot(b[0]); nearSide = p; bar(side(p, off, a[1]), side(q, off, b[1]), wide, thick); };

    const [first, last] = v.raised.map((s) => s / 10), halls = v.halls.map((h) => h.map((s) => s / 10)), posts = Array.from({ length: v.posts.length / 3 }, (_, i) => ({ s: v.posts[i * 3] / 10, low: v.posts[i * 3 + 1] / 10, kind: v.posts[i * 3 + 2] }));
    const inHall = (s: number) => halls.some(([a, b]) => s > a - 0.5 && s < b + 0.5);

    // The deck: walkways beside the tracks, and brick vaults between iron beams from below.
    strip(0, long, [-GIRDER, -0.24], [GIRDER, -0.24], -1, WALK, [-GIRDER, GIRDER]);
    strip(first, last, [-GIRDER, -0.75], [GIRDER, -0.75], 1, VAULTS, [-GIRDER, GIRDER]);
    // Ramps at both ends run between stone walls.
    for (const [a, b] of [[0, first], [last, long]]) if (b - a > 1) for (const k of [-1, 1]) {
      const all = cuts(a, b, 6);
      for (let i = 0; i + 1 < all.length; i++) {
        const p = spot(all[i]), q = spot(all[i + 1]), foot = (w: Spot) => { const g = side(w, k * GIRDER, 0); return Math.min(-0.3, ground(g.x, g.z) - w.y - 0.5); }, [f, g] = [foot(p), foot(q)], c = squareAt(p).bed;
        c.quad(side(p, k * GIRDER, f), side(q, k * GIRDER, g), side(q, k * GIRDER, 0.75), side(p, k * GIRDER, 0.75), out(p, k), [all[i], all[i + 1], all[i + 1], all[i]], [f, g, 0.75, 0.75], COURSES);
        c.quad(side(p, k * (GIRDER - 0.35), -0.24), side(q, k * (GIRDER - 0.35), -0.24), side(q, k * (GIRDER - 0.35), 0.75), side(p, k * (GIRDER - 0.35), 0.75), out(p, -k), [all[i], all[i + 1], all[i + 1], all[i]], [-0.24, -0.24, 0.75, 0.75], COURSES);
        c.quad(side(p, k * GIRDER, 0.75), side(q, k * GIRDER, 0.75), side(q, k * (GIRDER - 0.35), 0.75), side(p, k * (GIRDER - 0.35), 0.75), [0, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0], COURSES);
      }
    }

    // Its shade on the ground, for the view from the air. Up close, sidewalks and curbs would cut through it.
    { const all = cuts(first, last, 5), wide = (s: number) => (inHall(s) ? WALL : GIRDER), foot = (p: Spot, off: number): Point => { const q = side(p, off, 0); q.y = ground(q.x, q.z) + 0.12; return q; };
      for (let i = 0; i + 1 < all.length; i++) { const p = spot(all[i]), q = spot(all[i + 1]), w = wide((all[i] + all[i + 1]) / 2), rows = [-w - 1.2, -w * 0.5, 0, w * 0.5, w + 1.2]; for (let k = 0; k < 4; k++) squareAt(p).over.quad(foot(p, rows[k]), foot(p, rows[k + 1]), foot(q, rows[k + 1]), foot(q, rows[k]), [0, 1, 0], [rows[k] / (w + 1.2), rows[k + 1] / (w + 1.2), rows[k + 1] / (w + 1.2), rows[k] / (w + 1.2)], [0, 0, 0, 0], SHADE); } }

    // Girders from one support to the next.
    // The deck can reach a little past its last support, where a street crosses under its end.
    const held = [...(posts.length && posts[0].s > first + 1 ? [{ ...posts[0], s: first }] : []), ...posts, ...(posts.length && posts[posts.length - 1].s < last - 1 ? [{ ...posts[posts.length - 1], s: last }] : [])];
    for (let i = 0; i + 1 < held.length; i++) {
      const [a, b] = [held[i], held[i + 1]], wide = b.s - a.s; if (wide < 1) continue;
      const hall = inHall((a.s + b.s) / 2), slim = a.kind === 2 && b.kind === 2, off = hall ? WALL - 0.1 : GIRDER;
      if (slim) {
        // On the road bridge, a low plate and a railing.
        for (const k of [-1, 1]) { for (const [o, w] of [[k * GIRDER, k], [k * (GIRDER - 0.2), -k]]) strip(a.s, b.s, [o, -0.95], [o, 0.12], w, PAINTED); strip(a.s, b.s, [k * (GIRDER - 0.2), 0.12], [k * GIRDER, 0.12], -k, PAINTED); member(k * GIRDER, [a.s, 1], [b.s, 1], 0.08, 0.08); member(k * GIRDER, [a.s, 0.55], [b.s, 0.55], 0.05, 0.05); for (let n = 0; n < 4; n++) { const s = a.s + (wide * n) / 4; member(k * GIRDER, [s, 0.1], [s, 1], 0.07, 0.07); } }
        continue;
      }
      const tall = wide > TALL, n = Math.max(4, Math.round(wide / (tall ? 5 : 2.4)) & ~1), top = (t: number) => (hall ? 0.25 : tall ? 5.4 + 2.2 * (1 - (2 * t - 1) ** 2) : 1.0 + 0.85 * (1 - (2 * t - 1) ** 2)), thick = tall ? 0.5 : 0.3;
      for (const k of [-1, 1]) {
        const o = k * off, from = a.s + 0.12, step = (wide - 0.24) / n;
        // The lower edge is a plate, seen from afar too.
        for (const [d, w] of [[thick / 2, k], [-thick / 2, -k]]) strip(a.s, b.s, [o + k * d, LOW], [o + k * d, LOW + (tall ? 0.95 : hall ? 0.28 : 0.6)], w, PAINTED);
        strip(a.s, b.s, [o - thick / 2, LOW], [o + thick / 2, LOW], 1, PAINTED); strip(a.s, b.s, [o - thick / 2, LOW + (tall ? 0.95 : hall ? 0.28 : 0.6)], [o + thick / 2, LOW + (tall ? 0.95 : hall ? 0.28 : 0.6)], -1, PAINTED);
        for (let j = 0; j <= n; j++) {
          const s = from + step * j, t = j / n;
          member(o, [s, LOW], [s, top(t)], tall ? 0.42 : j % n ? 0.2 : 0.36, thick * 0.8);
          if (j === n) continue;
          const h0 = top(t), h1 = top((j + 1) / n), foot = LOW + 0.25;
          member(o, [s, h0], [s + step, h1], tall ? 0.55 : 0.26, thick * 1.15);
          // The bars lean toward the middle of the span.
          if (j < n / 2) member(o, [s, h0 - 0.08], [s + step, foot], tall ? 0.34 : 0.17, thick * 0.55); else member(o, [s, foot], [s + step, h1 - 0.08], tall ? 0.34 : 0.17, thick * 0.55);
          if (tall && j) { const p = spot(s); nearSide = p; if (k > 0) { bar(side(p, -off, h0), side(p, off, h0), 0.3, 0.3); const q = spot(s + step); if (j + 1 < n) bar(side(p, -off, h0), side(q, off, h1), 0.12, 0.12); } bar(side(p, o, h0 - 1.5), side(p, o - k * 1.7, h0), 0.2, 0.2); }
        }
        // A handrail inside the girder.
        if (!hall) for (const h of [0.75, 0.35]) member(o - k * 0.3, [a.s, h], [b.s, h], 0.06, 0.06);
      }
    }

    // What it stands on.
    for (const { s, low, kind } of posts) {
      const p = spot(s), under = p.y + LOW, hall = inHall(s);
      if (kind === 2) for (const k of [-1, 1]) { turned(p, k * 3.1, [[0.34, low - 0.5], [0.34, low + 0.3], [0.17, low + 0.45], [0.15, under - 0.5], [0.3, under - 0.1], [0.3, under + 0.1]], PAINTED, 8); }
      else if (kind === 0) for (const k of [-1, 1]) column(p, k * 3.1, low, under);
      else if (kind === 3) { for (const k of [-1, 1]) { pier(p, k * (WALL - 0.75), 0.8, 0.75, low, under); column(p, k * 2.5, low, under); } }
      else for (const k of [-1, 1]) pier(p, k * (hall ? WALL - 0.75 : 3.1), hall ? 1.1 : 0.8, 0.95, low, under);
      const w = kind === 3 || hall ? WALL - 0.2 : GIRDER;
      nearSide = p; bar(side(p, -w, LOW + 0.28), side(p, w, LOW + 0.28), 0.5, 0.45);
    }

    for (const [a, b] of halls) station(a, b);

    /** A station: platforms on both sides, walls of brick panels in an iron frame between four stone pylons, and a roof with glass over the tracks. */
    function station(a: number, b: number) {
      const EAVE = 4.75, INNER = 4.1, MID = 5.75, RIDGE = 7.3, bays = Math.round((b - a) / 5), open = Boolean(v.open);
      for (const k of [-1, 1]) {
        strip(a, b, [k * EDGE, 0.74], [k * WALL, 0.74], -k, 4);
        strip(a, b, [k * EDGE, -0.24], [k * EDGE, 0.74], -k, 3); strip(a, b, [k * GIRDER, -0.75], [k * WALL, -0.75], k, VAULTS, [0, 3]);
        // A yellow line a step from the edge.
        { const all = cuts(a, b, 30), e = [k * (EDGE + 0.55), k * (EDGE + 0.75)]; for (let i = 0; i + 1 < all.length; i++) { const p = spot(all[i]), q = spot(all[i + 1]); squareAt(p).over.quad(side(p, e[0], 0.76), side(p, e[1], 0.76), side(q, e[1], 0.76), side(q, e[0], 0.76), [0, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0], 5); } }
        // Outside: the platform's edge beam, brick, and a band under the roof.
        const face = (low: number, high: number, kind: number, o = WALL) => strip(a, b, [k * o, low], [k * o, high], k, kind, [low, high]);
        face(0.2, 0.62, PAINTED, WALL + 0.12); strip(a, b, [k * WALL, 0.62], [k * (WALL + 0.12), 0.62], -k, PAINTED);
        face(0.62, 3.7, BRICK); face(3.7, 4.35, PAINTED, WALL + 0.06);
        // Inside: pale tiles.
        strip(a, b, [k * (WALL - 0.25), 0.74], [k * (WALL - 0.25), EAVE - 0.2], -k, 4);
        for (let i = 0; i <= bays; i++) { const s = a + ((b - a) * i) / bays; member(k * (WALL + 0.05), [s, LOW], [s, EAVE - 0.3], 0.26, 0.3); }
        const roof = (o0: number, h0: number, o1: number, h1: number, kind: number) => { strip(a - 0.4, b + 0.4, [k * o0, h0], [k * o1, h1], -k, kind, [o0, o1]); strip(a - 0.4, b + 0.4, [k * o0, h0 - 0.12], [k * o1, h1 - 0.12], k, kind === GLAZED ? GLAZED : ZINC, [o0, o1]); };
        if (open) { roof(2.45, 5.15, WALL + 0.35, 4.6, ZINC); for (const w of [k, -k]) strip(a - 0.4, b + 0.4, [k * 2.45, 4.75], [k * 2.45, 5.2], w, PAINTED); for (let i = 0; i <= bays; i++) { const s = a + ((b - a) * i) / bays, p = spot(s); nearSide = p; bar(side(p, k * (WALL - 0.2), 4.3), side(p, k * 2.5, 4.85), 0.22, 0.12); bar(side(p, k * (WALL - 0.2), 3), side(p, k * 4.9, 4.45), 0.14, 0.12); } }
        else { roof(INNER, MID, WALL + 0.35, EAVE - 0.05, ZINC); roof(0, RIDGE, INNER, MID, GLAZED); for (let i = 0; i <= bays; i++) { const s = a + ((b - a) * i) / bays, p = spot(s); nearSide = p; bar(side(p, k * (WALL - 0.2), 4.45), side(p, 0, RIDGE - 0.35), 0.24, 0.14); bar(side(p, k * (WALL - 0.2), 3), side(p, k * 5.1, 4.95), 0.14, 0.12); } }
        // The ends: the gable over the trains is glass, and stone pylons stand at the corners.
        for (const [s, way] of [[a, -1], [b, 1]]) {
          const p = spot(s), n: Vec = [p.dx * way, 0, p.dz * way], c = squareAt(p).bed, foot = Math.min(...posts.filter((q) => Math.abs(q.s - s) < 12).map((q) => q.low), p.y - 5);
          const flat = (o0: number, l0: number, h0: number, o1: number, l1: number, h1: number, kind: number) => c.quad(side(p, k * o0, l0), side(p, k * o1, l1), side(p, k * o1, h1), side(p, k * o0, h0), n, [o0, o1, o1, o0], [l0, l1, h1, h0], kind);
          if (!open) { flat(0, 4.3, RIDGE - 0.1, INNER, 4.3, MID - 0.1, GLAZED); flat(INNER, 4.3, MID - 0.1, WALL, 4.3, EAVE - 0.1, GLAZED); nearSide = p; bar(side(p, k * WALL, 4.3), side(p, 0, 4.3), 0.3, 0.25); bar(side(p, k * WALL, EAVE), side(p, 0, RIDGE), 0.3, 0.3); }
          flat(GIRDER + 0.3, 0.74, 3.1, WALL, 0.74, 3.1, GLAZED);
          const tall = p.y + EAVE + 0.35, here = spot(s - way * 0.9);
          block(here, k * (WALL + 0.35), 1.05, 0.75, foot - 1, tall - 0.5, COURSES); block(here, k * (WALL + 0.35), 1.25, 0.95, tall - 0.5, tall - 0.2, COURSES); block(here, k * (WALL + 0.35), 1.05, 0.75, tall - 0.2, tall + 0.55, COURSES); block(here, k * (WALL + 0.35), 0.6, 0.5, tall + 0.55, tall + 1, COURSES);
        }
      }
    }
  }
  return { bars };
}

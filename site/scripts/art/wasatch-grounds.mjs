// Garden parts that the grounds of several temples share: lawns and paths that hug the land exactly, parking, terraces, stairs, fences and plants with rough leaves.
//   import { grounds } from "./wasatch-grounds.mjs"; const k = grounds("us/draper", [40.4956, -111.8407]);
import { readFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { gon, inside, kit, rect, roll, smooth } from "./temple-kit.mjs";

const { PI, atan2, ceil, cos, floor, hypot, max, min, round, sin } = Math, TAU = 2 * PI;

/** How high the paving before a temple's doors lies over the land at the model's own spot: the middle height of a few spots on it. */
export function floorOf(place, at, spots) { const { ground } = grounds(place, at), all = spots.map((p) => ground(...p)).sort((a, b) => a - b); return round(all[all.length >> 1] * 100) / 100; }
/** Where each temple stands, and spots on the paving before its doors. The temple and its grounds both read these, so they always meet. */
export const BOUNTIFUL = ["us/bountiful", [40.882871, -111.846773], [[-12, 56], [-6, 55], [0, 54], [6, 55], [12, 56]]], DRAPER = ["us/draper", [40.495648, -111.840735], [[36, -8], [40, -4], [42, 0], [40, 4], [36, 8]]];

/** `land(height, x, y)` may shape the land around the building, such as terraces that are smaller than the map's own squares. It gets the map's height at a spot and gives the one to use. */
export function grounds(place, at, { land = (z) => z } = {}) {
  const json = (f) => JSON.parse(readFileSync(new URL(`../../../places/${place}/${f}`, import.meta.url), "utf8")), { hills } = json("scene.json"), { center } = json("place.json"), wide = 111320 * cos((center[0] * PI) / 180);
  const EAST = (at[1] - center[1]) * wide, NORTH = (at[0] - center[0]) * 111320, up = groundOf(hills), zero = up(EAST, -NORTH), bare = (x, y) => up(EAST + x, -(NORTH + y)) - zero, ground = (x, y) => land(bare(x, y), x, y), CELL = (2 * hills.half) / (hills.across - 1);
  const k = kit({ ground }), bar = k.bar; k.bar = (m, a, b, w, h = w) => bar(m, a, b, -w, h);
  // Where the land's own squares begin. Flat things are cut along them, so they lie on it without gaps.
  const X0 = -hills.half - EAST, Y0 = hills.half - NORTH;

  /** Cuts an outline down to one triangle. */
  const clip = (ring, tri) => { let r = ring; for (let i = 0; i < 3 && r.length; i++) { const a = tri[i], b = tri[(i + 1) % 3], side = (p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]), o = []; for (let j = 0; j < r.length; j++) { const p = r[j], q = r[(j + 1) % r.length], s = side(p), t = side(q); if (s >= -1e-9) o.push(p); if ((s > 1e-9 && t < -1e-9) || (s < -1e-9 && t > 1e-9)) { const f = s / (s - t); o.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); } } r = o; } return r; };
  const area2 = (r) => r.reduce((t, p, i) => { const q = r[(i + 1) % r.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0);
  const ccw = (r) => (area2(r) < 0 ? [...r].reverse() : r);
  const tris = (ring) => { const r = ring.map((p) => new Vector2(...p)); return ShapeUtils.triangulateShape(r, []).map((t) => ccw(t.map((i) => ring[i]))); };

  Object.assign(k, {
    center: [EAST, NORTH], bare,
    /** Fills any outline, `h` over the land. `m` may be a function of the spot. With `level(x, y)` it lies at that height instead of on the land. */
    area(m, ring0, h = 0.06, { cell = 5, level } = {}) {
      const ring = ccw(ring0.filter((p, i) => { const q = ring0[(i + 1) % ring0.length]; return hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; })), xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), z = level ? (x, y) => level(x, y) + h : (x, y) => ground(x, y) + h, parts = max(1, round(CELL / cell)), c = CELL / parts;
      const boxes = tris(ring).map((t) => [t, min(...t.map((p) => p[0])), max(...t.map((p) => p[0])), min(...t.map((p) => p[1])), max(...t.map((p) => p[1]))]);
      for (let i = floor((min(...xs) - X0) / c); i <= floor((max(...xs) - X0) / c); i++) for (let j = floor((Y0 - max(...ys)) / c); j <= floor((Y0 - min(...ys)) / c); j++) {
        const [x0, x1, y1, y0] = [X0 + i * c, X0 + (i + 1) * c, Y0 - j * c, Y0 - (j + 1) * c];
        // Each square splits along the same diagonal as the land's.
        for (const half of [[[x0, y1], [x0, y0], [x1, y1]], [[x1, y1], [x0, y0], [x1, y0]]]) for (const [t, a, b, e, f] of boxes) { if (a > x1 || b < x0 || e > y1 || f < y0) continue; const r = clip(half, t); if (r.length < 3) continue; const mm = typeof m === "function" ? m((x0 + x1) / 2, (y0 + y1) / 2) : m; if (mm) for (let q = 1; q + 1 < r.length; q++) k.tri(mm, [...r[0], z(...r[0])], [...r[q], z(...r[q])], [...r[q + 1], z(...r[q + 1])]); }
      }
    },
    /** The outline of a strip along a line. */
    ribbon(points, wide2, { closed = false } = {}) { const n = points.length, side = (i) => { const a = closed ? points[(i - 1 + n) % n] : points[max(0, i - 1)], b = points[i], c = closed ? points[(i + 1) % n] : points[min(n - 1, i + 1)], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], lu = hypot(...u), lv = hypot(...v), p = lu ? [-u[1] / lu, u[0] / lu] : null, q = lv ? [-v[1] / lv, v[0] / lv] : null, e = p && q ? [p[0] + q[0], p[1] + q[1]] : (p ?? q), g = p && q ? max(0.5, 1 + p[0] * q[0] + p[1] * q[1]) : 1; return [e[0] / g, e[1] / g]; }; return [points.map((p, i) => { const e = side(i); return [p[0] + (e[0] * wide2) / 2, p[1] + (e[1] * wide2) / 2]; }), points.map((p, i) => { const e = side(i); return [p[0] - (e[0] * wide2) / 2, p[1] - (e[1] * wide2) / 2]; })]; },
    /** A walk along a line, with joints across it and a thin edge. */
    walk(points, wide2, { m = "stone #d6d1c6", h = 0.16, joint = "stone #b9b3a7", every = 2.4, edge, closed = false, level } = {}) {
      const list = closed ? points : points, [l, r] = k.ribbon(list, wide2, { closed }), n = list.length; for (let i = 0; i < n - (closed ? 0 : 1); i++) { const j = (i + 1) % n; k.area(m, [r[i], r[j], l[j], l[i]], h, { level }); }
      if (edge) for (const s of [l, r]) k.curb(closed ? [...s, s[0]] : s, { m: edge, h: h + 0.06, level });
      if (every) { let left = every / 2; for (let i = 0; i < n - (closed ? 0 : 1); i++) { const a = list[i], b = list[(i + 1) % n], L = hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue; const d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; let t = left; for (; t < L; t += every) { const c = [a[0] + d[0] * t, a[1] + d[1] * t], w = wide2 / 2 - 0.04, q = (u, v) => { const x = c[0] - d[1] * v + d[0] * u, y = c[1] + d[0] * v + d[1] * u; return [x, y, (level ? level(x, y) : ground(x, y)) + h + 0.012]; }; k.quad(joint, q(-0.02, w), q(-0.02, -w), q(0.02, -w), q(0.02, w)); } left = t - L; } }
    },
    /** A low curb along a line. */
    curb(points, { m = "stone #cbc6bb", h = 0.2, thick = 0.18, level } = {}) { const z = level ?? ground; k.along(points, 2.5, (a, b, d) => { const n = [d[1] * thick / 2, -d[0] * thick / 2], p = (c, s, y) => [c[0] + n[0] * s, c[1] + n[1] * s, z(...c) + y]; k.quad(m, p(a, 1, -0.1), p(b, 1, -0.1), p(b, 1, h), p(a, 1, h)); k.quad(m, p(b, -1, -0.1), p(a, -1, -0.1), p(a, -1, h), p(b, -1, h)); k.quad(m, p(a, 1, h), p(b, 1, h), p(b, -1, h), p(a, -1, h)); }); },
    /** Calls `f(from, to, direction, how far from the start)` for short pieces of a line. */
    along(points, step, f) { let walked = 0; for (let i = 0; i + 1 < points.length; i++) { const a = points[i], b = points[i + 1], L = hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue; const n = ceil(L / step), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; for (let j = 0; j < n; j++) { const q = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; f(q(j / n), q((j + 1) / n), d, walked + (L * j) / n); } walked += L; } },
    /** Spots along a line, one every `step` meters: [x, y, turn in degrees]. */
    spots(points, step, first = step / 2) { const o = []; let next = first, walked = 0; for (let i = 0; i + 1 < points.length; i++) { const a = points[i], b = points[i + 1], L = hypot(b[0] - a[0], b[1] - a[1]), turn = (atan2(b[1] - a[1], b[0] - a[0]) * 180) / PI; for (; next <= walked + L; next += step) { const t = (next - walked) / L; o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, turn]); } walked += L; } return o; },
    /** A wall that holds the hill, along a line. `top` is a height, or a function of the spot. It has a coping, and joints between its panels. */
    hold(points, top, { m = "stone #e6e3da", cap = "stone #f1efe8", thick = 0.42, joint = "stone #cbc7bb", every = 3, deep = 1.4, closed = false, foot } = {}) {
      const T = typeof top === "function" ? top : () => top, list = closed ? [...points, points[0]] : points, [l, r] = k.ribbon(points, thick, { closed }), [lc, rc] = k.ribbon(points, thick + 0.16, { closed }); if (closed) for (const s of [l, r, lc, rc]) s.push(s[0]);
      for (let i = 0; i + 1 < list.length; i++) {
        const L = hypot(list[i + 1][0] - list[i][0], list[i + 1][1] - list[i][1]); if (L < 1e-3) continue; const n = max(1, ceil(L / every)), at2 = (s, t) => [s[i][0] + (s[i + 1][0] - s[i][0]) * t, s[i][1] + (s[i + 1][1] - s[i][1]) * t], z = (t) => T(...at2(list, t)), low = (p) => min(foot?.(...p) ?? 1e9, ground(...p)) - deep;
        for (let j = 0; j < n; j++) { const [a, b] = [j / n, (j + 1) / n], za = z(a), zb = z(b), f = (s, t, y) => [...at2(s, t), y];
          k.quad(m, f(r, a, low(at2(r, a))), f(r, b, low(at2(r, b))), f(r, b, zb - 0.16), f(r, a, za - 0.16)); k.quad(m, f(l, b, low(at2(l, b))), f(l, a, low(at2(l, a))), f(l, a, za - 0.16), f(l, b, zb - 0.16));
          k.quad(cap, f(rc, a, za - 0.16), f(rc, b, zb - 0.16), f(rc, b, zb), f(rc, a, za)); k.quad(cap, f(lc, b, zb - 0.16), f(lc, a, za - 0.16), f(lc, a, za), f(lc, b, zb)); k.quad(cap, f(rc, a, za), f(rc, b, zb), f(lc, b, zb), f(lc, a, za)); k.quad(cap, f(lc, a, za - 0.16), f(lc, b, zb - 0.16), f(r, b, zb - 0.16), f(r, a, za - 0.16));
          if (j) for (const [s, e] of [[r, 1], [l, -1]]) { const p = at2(s, a), d = [(list[i + 1][0] - list[i][0]) / L, (list[i + 1][1] - list[i][1]) / L], o = [d[1] * 0.012 * e, -d[0] * 0.012 * e], q = (v, y) => [p[0] + d[0] * v * e + o[0], p[1] + d[1] * v * e + o[1], y]; k.quad(joint, q(-0.02, ground(...p) - 0.3), q(0.02, ground(...p) - 0.3), q(0.02, za - 0.17), q(-0.02, za - 0.17)); }
        }
        if (!closed) for (const [t, e] of [[0, i === 0], [1, i + 2 === list.length]]) if (e) { const a = at2(l, t), b = at2(r, t), y = z(t), g = low(b), v = [[...a, g], [...b, g], [...b, y - 0.01], [...a, y - 0.01]]; k.quad(m, ...(t ? v.reverse() : v)); }
      }
    },
    /** Steps up or down a slope, from spot to spot. Each step lies on the land, or between two heights when they are given. */
    stairs(a, b, wide2, { m = "stone #d9d5ca", from = ground(...a) + 0.12, to = ground(...b) + 0.12, rail } = {}) {
      const L = hypot(b[0] - a[0], b[1] - a[1]), n = max(2, min(ceil(L / 0.32), round(Math.abs(to - from) / 0.16))), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], turn = (atan2(d[1], d[0]) * 180) / PI;
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], z = from + (to - from) * ((i + (to > from ? 1 : 0)) / n); k.prism(m, rect(...c, L / n + 0.04, wide2, turn), min(ground(...c), z) - 0.5, z); }
      if (rail) for (const s of [-1, 1]) { const o = [-d[1] * s * (wide2 / 2 - 0.12), d[0] * s * (wide2 / 2 - 0.12)], p = (t, h) => [a[0] + (b[0] - a[0]) * t + o[0], a[1] + (b[1] - a[1]) * t + o[1], from + (to - from) * t + h]; k.bar(rail, p(0, 0.95), p(1, 0.95), 0.06); for (const t of [0.02, 0.5, 0.98]) k.bar(rail, p(t, 0), p(t, 0.95), 0.05); }
    },
    /** A bush with rough leaves. */
    bush(x, y, r = 0.7, high = 1, m = "paint #456838", { z = ground(x, y), sides = 8, rings = 4 } = {}) {
      const list = Array.from({ length: rings + 1 }, (_, i) => { const t = i / rings, q = r * (0.62 + 0.5 * sin(PI * min(1, 0.18 + t * 0.92))) * (i === rings ? 0.25 : 1); return [Array.from({ length: sides }, (_, j) => { const a = ((j + (i % 2) * 0.5) / sides) * TAU, e = q * (0.84 + 0.34 * roll(x * 13.7 + y * 7.1 + i * 31 + j * 5.3)); return [x + e * cos(a), y + e * sin(a)]; }), z + high * t * (0.94 + 0.1 * roll(x + i))]; }); k.skin(m, list);
    },
    /** A small tree for a garden: a short trunk and a few loose clumps of leaves. */
    small(x, y, high = 3, r = 1.4, m = "paint #8f2f2c", { z = ground(x, y), clumps = 6, trunk = "dull #6a5140" } = {}) { k.bar(trunk, [x, y, z - 0.1], [x, y, z + high * 0.45], 0.12); for (let i = 0; i < clumps; i++) { const a = (i / clumps) * TAU + roll(x + i) * 1.2, q = i ? r * 0.5 : 0, c = [x + q * cos(a), y + q * sin(a)], h = high * (0.42 + (i ? 0.2 * roll(y + i) : 0.24)); k.bar(trunk, [x, y, z + high * 0.3], [...c, z + h + 0.2], 0.07); k.bush(...c, r * 0.62, high * 0.42, m, { z: z + h, sides: 9, rings: 4 }); } },
    /** A clipped evergreen, like a cone or a column. */
    cone(x, y, r = 0.55, high = 2.2, m = "paint #35563a", { z = ground(x, y), column = false } = {}) { const n = 9, line = column ? [[0.7, 0.02], [1, 0.14], [1, 0.5], [0.86, 0.75], [0.5, 0.92], [0.05, 1]] : [[0.85, 0.02], [1, 0.1], [0.78, 0.3], [0.56, 0.52], [0.34, 0.74], [0.14, 0.92], [0.02, 1]]; k.skin(m, line.map(([q, t], i) => [Array.from({ length: n }, (_, j) => { const a = ((j + (i % 2) * 0.5) / n) * TAU, e = r * q * (0.88 + 0.24 * roll(x * 3 + y * 5 + i * 17 + j * 2.9)); return [x + e * cos(a), y + e * sin(a)]; }), z + high * t])); },
    /** A young spruce in tiers, for a lawn. */
    spruce(x, y, high = 3.2, r = 1.2, m = "paint #48695a", { z = ground(x, y) } = {}) { k.bar("dull #5b4636", [x, y, z], [x, y, z + high * 0.2], 0.14); for (let t = 0; t < 5; t++) { const q = r * (1 - t * 0.19), a = z + high * (0.1 + t * 0.165), n = 9, ring = (e, h, s) => [Array.from({ length: n * 2 }, (_, j) => { const b = (j / (n * 2)) * TAU + t * 0.5, w = e * (j % 2 ? 1 : 0.66) * s; return [x + w * cos(b), y + w * sin(b)]; }), h]; k.skin(m, [ring(q, a, 1), ring(q * 0.5, a + high * 0.13, 0.9), ring(0.06, a + high * 0.26, 1)]); } },
    /** A hedge with uneven leaves, along a line. */
    leafy(points, { wide: w = 0.9, high = 0.9, m = "paint #3f6034", closed = false, level } = {}) {
      const list = closed ? [...points, points[0]] : points, z = level ?? ground, rows = [[1, 0], [1.06, 0.5], [0.86, 0.95], [-0.86, 0.95], [-1.06, 0.5], [-1, 0]]; let last = null, count = 0;
      const ring = (p, n) => rows.map(([v, t], i) => { const e = 0.88 + 0.26 * roll(p[0] * 9.1 + p[1] * 4.7 + i * 3.3); return [p[0] + (n[0] * v * w * e) / 2, p[1] + (n[1] * v * w * e) / 2, z(...p) + high * t * (0.93 + 0.14 * roll(p[0] * 3 + p[1] * 8 + i))]; });
      k.along(list, 0.75, (a, b, d) => { const n = [d[1], -d[0]]; last ??= ring(a, n); const next = ring(b, n); for (let j = 0; j + 1 < rows.length; j++) k.quad(m, last[j], next[j], next[j + 1], last[j + 1]); if (!count++) for (let j = 1; j + 1 < rows.length; j++) k.tri(m, last[0], last[j], last[j + 1]); last = next; }); if (last) for (let j = 1; j + 1 < rows.length; j++) k.tri(m, last[0], last[j + 1], last[j]);
    },
    /** Low plants that cover a bed. */
    cover(ring, { m = ["paint #4c6b37"], step = 1.1, high = 0.4, soil = "dull #56412f", h = 0.1, level, edge } = {}) { k.area(soil, ring, h, { level }); if (edge) k.curb([...ring, ring[0]], { m: edge, h: h + 0.12, level }); const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); let i = 0; for (let x = min(...xs) + step / 2; x < max(...xs); x += step) for (let y = min(...ys) + (i++ % 2 ? step : step / 2); y < max(...ys); y += step) { const q = [x + (roll(x * 7 + y) - 0.5) * step * 0.6, y + (roll(y * 5 + x) - 0.5) * step * 0.6]; if (!inside(q, ring)) continue; k.bush(...q, step * (0.42 + 0.2 * roll(x + y * 3)), high * (0.7 + 0.6 * roll(x * 3 + y)), m[floor(roll(x * 11 + y * 2) * m.length)], { z: (level ? level(...q) : ground(...q)) + h - 0.02, sides: 6, rings: 2 }); } },
    /** Flowers in bands. Lighter than the shared bed: each one is a small tuft. */
    flowers(ring, { colors = ["paint #d23a4e", "paint #f4c534", "paint #f6f1ea", "paint #8c5cba"], leaves = "paint #4d7238", step = 0.5, band = 0.9, high = 0.34, level, edge = "stone #d9d4c8", soil = "dull #523c2d" } = {}) {
      k.area(soil, ring, 0.14, { level }); if (edge) k.curb([...ring, ring[0]], { m: edge, h: 0.24, thick: 0.16, level }); const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]); let i = 0;
      for (let x = min(...xs) + step / 2; x < max(...xs); x += step) for (let y = min(...ys) + (i++ % 2 ? step : step / 2); y < max(...ys); y += step) { const q = [x + (roll(x * 7 + y) - 0.5) * 0.22, y + (roll(y * 5 + x) - 0.5) * 0.22]; if (!inside(q, ring)) continue; const v = min(...ring.map((a, j) => { const b = ring[(j + 1) % ring.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, t = max(0, min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / l / l)); return hypot(a[0] + (b[0] - a[0]) * t - q[0], a[1] + (b[1] - a[1]) * t - q[1]); })); if (v < 0.2) continue; const g = (level ? level(...q) : ground(...q)) + 0.12, h = high * (0.75 + 0.5 * roll(x * 3 + y * 11)), r = step * 0.44, t = roll(x + y) * 90; k.skin(leaves, [[gon(...q, r * 0.7, 4, t), g], [gon(...q, r, 4, t), g + h * 0.62]], { cap: false }); k.skin(colors[floor(v / band) % colors.length], [[gon(...q, r * 1.05, 5, t), g + h * 0.55], [gon(...q, r * 0.6, 5, t), g + h], [gon(...q, 0.02, 5, t), g + h * 1.05]], { cap: false }); }
    },
    /** A parked car, facing `turn` degrees counterclockwise from east. */
    car(x, y, turn, color = "#8b9196", big = false) {
      const a = (turn * PI) / 180, c = cos(a), s = sin(a), g = (u, v) => [x + u * c - v * s, y + u * s + v * c], p = (u, v, z) => { const [px, py] = g(u, v); return [px, py, ground(px, py) + 0.13 + z]; }, L = big ? 2.45 : 2.25, W = 0.92, H = big ? 1.72 : 1.45, body = `metal ${color}`, loop = (list, w0) => list.map(([u, z]) => [u, z, w0]);
      const low = [[-L, 0.32], [L, 0.32], [L, 0.62], [L - 0.12, 0.78], [L - 1.15, 0.92], [-L + (big ? 0.12 : 0.55), 0.95], [-L, 0.82]], cab = [[L - 1.2, 0.9], [L - 1.95, H - 0.06], [-L + (big ? 0.35 : 1.05), H], [-L + (big ? 0.1 : 0.5), 0.93]]; void loop;
      for (const [list, w0, w1, m] of [[low, W, W * 0.97, body]]) { const at2 = (q, sgn) => p(q[0], sgn * (q[1] > 0.7 ? w1 : w0), q[1]); list.forEach((q, i) => { const n = list[(i + 1) % list.length]; k.quad(m, at2(q, -1), at2(q, 1), at2(n, 1), at2(n, -1)); }); for (const f of [-1, 1]) for (let i = 1; i + 1 < list.length; i++) { const t = [list[0], list[i], list[i + 1]].map((q) => at2(q, f)); k.tri(m, ...(f < 0 ? t : t.reverse())); } }
      { const wz = (z) => (z > 1.2 ? 0.7 : 0.88), at2 = (q, f) => p(q[0], f * wz(q[1]), q[1]); cab.forEach((q, i) => { if (i === 3) return; const n = cab[i + 1]; k.quad(i === 1 ? body : "glass #2b343b", at2(q, -1), at2(q, 1), at2(n, 1), at2(n, -1)); }); for (const f of [-1, 1]) { const t = cab.map((q) => at2(q, f)); k.quad("glass #2b343b", ...(f < 0 ? t : t.reverse())); } }
      for (const u of [-L + 0.82, L - 0.86]) for (const f of [-1, 1]) { const n = 9, q = (r, i, o) => p(u + r * cos((i / n) * TAU), f * (W + o), 0.32 + r * sin((i / n) * TAU)); for (let i = 0; i < n; i++) { const t = [q(0, 0, 0.02), q(0.32, i, 0.02), q(0.32, i + 1, 0.02)]; k.tri("dull #1e2022", ...(f < 0 ? t : t.reverse())); const e = [q(0, 0, 0.03), q(0.18, i, 0.03), q(0.18, i + 1, 0.03)]; k.tri("metal #b8bcc0", ...(f < 0 ? e : e.reverse())); } }
      for (const f of [-1, 1]) { k.quad("paint #f3f1e6", p(L + 0.01, f * 0.75 - 0.15, 0.55), p(L + 0.01, f * 0.75 + 0.15, 0.55), p(L + 0.01, f * 0.75 + 0.15, 0.72), p(L + 0.01, f * 0.75 - 0.15, 0.72)); k.quad("paint #a8262a", p(-L - 0.01, f * 0.75 + 0.15, 0.6), p(-L - 0.01, f * 0.75 - 0.15, 0.6), p(-L - 0.01, f * 0.75 - 0.15, 0.78), p(-L - 0.01, f * 0.75 + 0.15, 0.78)); }
    },
    /** Parking spaces along a line: lines on the paving, and cars in some of them. `off` is how far their open end is from the line, to its left when positive. */
    bays(points, off, { step = 2.75, deep = 5.4, full = 0.55, seed = 1, skip = () => false, h = 0.15, stops = true } = {}) {
      const s = off < 0 ? -1 : 1, colors = ["#f0f1f0", "#23272b", "#9da3a7", "#5b6066", "#8c2a2c", "#2f4a68", "#c9c4b8", "#3c4a40", "#dfe2e4"]; k.spots(points, step, step / 2).forEach(([x, y, t], i) => { const a = (t * PI) / 180, d = [cos(a), sin(a)], n = [-d[1] * s, d[0] * s], q = (u, v) => [x + d[0] * u + n[0] * v, y + d[1] * u + n[1] * v], b = Math.abs(off), z = (p) => [...p, ground(...p) + h], mid = q(0, b + deep / 2); if (skip(...mid)) return;
        for (const u of [-step / 2, step / 2]) { const v = [q(u - 0.05, b), q(u + 0.05, b), q(u + 0.05, b + deep), q(u - 0.05, b + deep)].map(z); k.quad("paint #eceae2", ...(s > 0 ? v : v.reverse())); } if (stops) k.slab("stone #c9c5bb", ...q(0, b + deep - 0.35), 1.7, 0.16, 0.05, 0.27, t);
        if (roll(seed * 17 + i * 3.1) < full) k.car(...q((roll(i + seed) - 0.5) * 0.3, b + deep / 2 + 0.1 - 0.2 * roll(i * 5)), t + (roll(i * 7 + seed) < 0.75 ? 90 : -90) * s, colors[floor(roll(i * 2.3 + seed * 5) * colors.length)], roll(i * 9 + seed) < 0.45); });
    },
    /** A tall lamp for a parking lot, with one or two flat heads. */
    mast(x, y, turn = 0, { tall = 6.5, heads = 2, m = "paint #e9e9e4", base = "stone #c6c2b8" } = {}) { k.post(base, x, y, [[0.32, -0.2], [0.32, 0.7], [0.26, 0.74]], 12); k.post(m, x, y, [[0.085, 0.7], [0.075, tall]], 8); const g = ground(x, y), a = (turn * PI) / 180; for (let i = 0; i < heads; i++) { const s = i ? -1 : 1, c = [x + cos(a) * 0.62 * s, y + sin(a) * 0.62 * s]; k.bar(m, [x, y, g + tall - 0.12], [...c, g + tall - 0.12], 0.07); k.prism(m, rect(...c, 0.7, 0.42, turn), g + tall - 0.2, g + tall + 0.02, { base: true }); k.quad("lamp #fff1d6", ...rect(...c, 0.56, 0.3, turn).reverse().map((p) => [...p, g + tall - 0.215])); } },
    /** A post that lights a path. */
    bollard: (x, y, { m = "metal #3c5a48", z } = {}) => { const g = z ?? ground(x, y), f = (r, h) => [gon(x, y, r, 10), g + h]; k.skin(m, [f(0.12, -0.1), f(0.12, 0.72)]); k.skin("lamp #ffe9c4", [f(0.105, 0.72), f(0.105, 0.86)]); k.skin(m, [f(0.13, 0.86), f(0.13, 0.96), f(0.03, 1)]); },
    rect, smooth,
  });
  return k;
}

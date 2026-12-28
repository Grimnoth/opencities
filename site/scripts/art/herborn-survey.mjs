// Walls and roofs of Herborn's landmarks as Hesse's survey office measured them, with openings cut into the walls. Shared by the scripts of the castle and the town hall.
// Meters: east, north and up from each landmark's own spot in herborn.json.
import { ShapeUtils, Vector2 } from "three";
import { shape } from "./tools.mjs";

const { PI, abs, asin, cos, hypot, max, min, round, sin } = Math;
export const FRAME = "paint #ece9e2", GLASS = "glass #39434c", SLATE = "slate #575a60", DARK = "slate #4a4d53", RED = "paint #7a2e28", STONE = "stone #a08c6c", TRIM = "stone #b89a80", LEAD = "lead #83888b";

/** Tools that draw into one shape. Points are [east, north, up], and `lift` moves everything up. */
export function survey(lift = 0) {
  const s = shape(), v = ([e, n, u]) => [e, u + (lift || 0), -n];
  const t = {
    s,
    tri: (m, a, b, c) => s.tri(m, v(a), v(b), v(c)),
    quad: (m, a, b, c, d) => s.quad(m, v(a), v(b), v(c), v(d)),
    /** A flat ring with holes, both as [across, up] on a plane given by `at`. */
    flat(m, at, ring, holes = []) {
      const all = [ring, ...holes], pts = all.flat();
      for (const q of ShapeUtils.triangulateShape(all[0].map((p) => new Vector2(...p)), all.slice(1).map((h) => h.map((p) => new Vector2(...p))))) {
        const [a, b, c] = q.map((i) => pts[i]), left = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
        t.tri(m, ...(left ? [a, b, c] : [a, c, b]).map(([x, y]) => at(x, y, 0)));
      }
    },
    /** A block on a wall: across from x0 to x1, up from y0 to y1, and from d0 to d1 meters out. Its back is left open unless it can be seen. */
    block(m, at, x0, x1, y0, y1, d0, d1, back = false) {
      const c = (x, y, d) => at(x, y, d);
      t.quad(m, c(x0, y0, d1), c(x1, y0, d1), c(x1, y1, d1), c(x0, y1, d1)); t.quad(m, c(x0, y1, d1), c(x1, y1, d1), c(x1, y1, d0), c(x0, y1, d0));
      t.quad(m, c(x0, y0, d0), c(x1, y0, d0), c(x1, y0, d1), c(x0, y0, d1)); t.quad(m, c(x0, y0, d0), c(x0, y0, d1), c(x0, y1, d1), c(x0, y1, d0)); t.quad(m, c(x1, y0, d1), c(x1, y0, d0), c(x1, y1, d0), c(x1, y1, d1));
      if (back) t.quad(m, c(x1, y0, d0), c(x0, y0, d0), c(x0, y1, d0), c(x1, y1, d0));
    },
    /** A wall seen from outside, from its left end to its right. */
    wall([a, b], [c, d]) { const long = hypot(c - a, d - b), u = [(c - a) / long, (d - b) / long]; return { long, a: [a, b], u, at: (x, y, o = 0) => [a + u[0] * x + u[1] * o, b + u[1] * x - u[0] * o, y] }; },
    /** A window set back into its wall, with a frame and glazing bars. `trim` draws a border around it, and `arch` rounds or points its top. */
    window(at, x, w, y0, y1, { trim = null, bars = [2, 3], glass = GLASS, frame = FRAME, side = STONE, deep = 0.16, wide = 0.13, out = 0.05, arch = null, thick = 0.07 } = {}) {
      const ring = opening(x, w, y0, y1, arch), inner = opening(x, w - 2 * thick, y0 + thick, y1 - thick, arch), outer = opening(x, w + 2 * wide, y0 - wide, y1 + wide, arch), d = -deep, l = x - w / 2, next = (r, i) => r[(i + 1) % r.length];
      t.flat(glass, (q, y) => at(q, y, d), ring);
      ring.forEach((p, i) => {
        const q = next(ring, i), g = inner[i], h = next(inner, i), j = outer[i], k = next(outer, i);
        t.quad(frame, at(...p, d + 0.05), at(...q, d + 0.05), at(...h, d + 0.05), at(...g, d + 0.05)); t.quad(trim ?? side, at(...p, 0), at(...q, 0), at(...q, d), at(...p, d));
        if (trim) { t.quad(trim, at(...j, out), at(...k, out), at(...q, out), at(...p, out)); t.quad(trim, at(...j, 0), at(...k, 0), at(...k, out), at(...j, out)); t.quad(trim, at(...p, out), at(...q, out), at(...q, 0), at(...p, 0)); }
      });
      const top = (c) => { let y = y1; for (let i = 0; i < ring.length; i++) { const [a, b] = ring[i], [e, f] = next(ring, i); if (min(b, f) > y0 + 0.01 && (a - c) * (e - c) <= 0 && abs(a - e) > 1e-6) y = min(y, b + ((f - b) * (c - a)) / (e - a)); } return y; };
      const reach = (y) => { let r = w / 2; for (let i = 0; i < ring.length; i++) { const [a, b] = ring[i], [e, f] = next(ring, i); if ((b - y) * (f - y) <= 0 && abs(b - f) > 1e-6) r = min(r, abs(a + ((e - a) * (y - b)) / (f - b) - x)); } return r; };
      for (let i = 1; i < bars[0]; i++) { const c = l + (w * i) / bars[0], h = i * 2 === bars[0] ? 0.05 : 0.025, y = top(c); t.quad(frame, at(c - h, y0, d + 0.04), at(c + h, y0, d + 0.04), at(c + h, y, d + 0.04), at(c - h, y, d + 0.04)); }
      for (let i = 1; i < bars[1]; i++) { const c = y0 + ((y1 - y0) * i) / bars[1], r = reach(c); t.quad(frame, at(x - r, c - 0.025, d + 0.03), at(x + r, c - 0.025, d + 0.03), at(x + r, c + 0.025, d + 0.03), at(x - r, c + 0.025, d + 0.03)); }
    },
    /** A wall with openings: `ring` is its outline and `windows` are [across, width, bottom, top, style]. `bands` changes the material from some height up. */
    facade(at, ring, bands, windows = []) {
      const end = (i) => bands[i + 1]?.[0] ?? 1e3;
      bands.forEach(([from, m], i) => { const part = below(above(ring, from), end(i)); if (part.length > 2) t.flat(m, at, part, windows.filter(([, , a, b]) => a >= from && b <= end(i)).map(([x, w, a, b, o]) => opening(x, w, a, b, o?.arch))); });
      windows.forEach(([x, w, a, b, o]) => { const m = [...bands].reverse().find(([from]) => a >= from)?.[1]; t.window(at, x, w, a, b, { side: m, ...o }); });
    },
    /** Beams on a wall, each [across, up, across, up], a little proud of it. */
    beams(m, at, list, w = 0.2, o = 0.03) { for (const [a, b, c, d] of list) { const l = hypot(c - a, d - b), e = (-(d - b) / l) * (w / 2), f = ((c - a) / l) * (w / 2), q = [[a - e, b - f], [c - e, d - f], [c + e, d + f], [a + e, b + f]]; t.quad(m, ...q.map(([x, y]) => at(x, y, o))); } },
    /** A round clock with hands and twelve marks. */
    clock(at, x, y, r, face = "paint #23262a", mark = "metal #d2b258") {
      const ring = (q, n = 24) => Array.from({ length: n }, (_, i) => [x + q * cos((i / n) * 2 * PI), y + q * sin((i / n) * 2 * PI)]);
      t.flat(mark, (a, b) => at(a, b, 0.05), ring(r)); t.flat(face, (a, b) => at(a, b, 0.06), ring(r * 0.93));
      t.beams(mark, at, [...Array(12).keys()].map((i) => { const a = (i * PI) / 6; return [x + r * 0.62 * cos(a), y + r * 0.62 * sin(a), x + r * 0.86 * cos(a), y + r * 0.86 * sin(a)]; }), r * 0.1, 0.075);
      t.beams(mark, at, [[x, y, x + r * 0.28, y + r * 0.4], [x, y, x - r * 0.35, y + r * 0.62]], r * 0.09, 0.08);
    },
    /** The survey's walls of one part. The survey draws each part down to one level, so walls reach `deep` meters lower, into the slope. Windows are [east, north, width, bottom, top, style], and go to the wall they lie on. `rows` fills every wall with evenly spaced windows. */
    walls(part, bands, windows = [], deep = 6, rows = null) {
      const used = new Set(), low = min(...part.walls.flat().map((p) => p[2]));
      for (const w of part.walls) {
        const n = w.reduce((q, [x, y], i) => { const [a, b] = w[(i + 1) % w.length], z = w[i][2], c = w[(i + 1) % w.length][2]; return [q[0] + (y - b) * (z + c), q[1] + (z + c) * (a - x)]; }, [0, 0]), long = hypot(...n);
        if (long < 1e-6) continue;
        // The way along the wall that has its outside on the right.
        const out = [n[0] / long, n[1] / long], u = [-out[1], out[0]], first = w[0], across = (p) => (p[0] - first[0]) * u[0] + (p[1] - first[1]) * u[1], at = (x, y, o = 0) => [first[0] + u[0] * x + out[0] * o, first[1] + u[1] * x + out[1] * o, y];
        const ring = w.map((p) => [across(p), p[2] < low + 0.05 ? p[2] - deep : p[2] + 0.1]), xs = ring.map((q) => q[0]);
        const mine = windows.filter((q, i) => { const x = across(q), d = abs((q[0] - first[0]) * out[0] + (q[1] - first[1]) * out[1]); if (used.has(i) || d > 0.6 || x - q[2] / 2 < min(...xs) + 0.1 || x + q[2] / 2 > max(...xs) - 0.1 || (q[5]?.side && (q[5].side[0] * out[0] + q[5].side[1] * out[1]) < 0.3)) return false; used.add(i); return true; }).map((q) => { const { side, ...o } = q[5] ?? {}; return [across(q), ...q.slice(2, 5), o]; });
        const from = min(...xs), wide = max(...xs) - from, eaves = min(...ring.filter((q) => q[1] > low + 1).map((q) => q[1]));
        if (rows && wide > rows.every && (rows.only?.(out) ?? true)) { const n = max(1, round(wide / rows.every)); for (const [y0, y1, o] of rows.levels) if (y1 < eaves - 0.3) for (let i = 0; i < n; i++) mine.push([from + (wide * (i + 0.5)) / n, rows.wide ?? 1, y0, y1, { ...rows.style, ...o }]); }
        t.facade(at, ring, bands, mine);
      }
      windows.forEach((q, i) => { if (!used.has(i)) console.warn(`No wall holds the window at ${q.slice(0, 5)}`); });
    },
    /** The survey's roofs of one part, with their edges a little thick, so they stand out over the walls. */
    roofs(part, m, lift = 0.12) {
      for (const r of part.roofs) {
        const n = normal(r), axis = [0, 1, 2].reduce((a, b) => (abs(n[b]) > abs(n[a]) ? b : a)), [i, j] = [[1, 2], [2, 0], [0, 1]][axis];
        for (const q of ShapeUtils.triangulateShape(r.map((p) => new Vector2(p[i], p[j])), [])) { const [a, b, c] = q.map((k) => [r[k][0], r[k][1], r[k][2] + lift]), nn = normal([a, b, c]); t.tri(m, a, ...(nn[2] > 0 ? [b, c] : [c, b])); }
      }
    },
    /** A round or many-sided body from [radius, height] steps. */
    turned(m, [e, n], steps, sides = 24, turn = 0) {
      const p = (r, u, i) => { const a = ((i + turn) / sides) * 2 * PI; return [e + r * cos(a), n + r * sin(a), u]; };
      for (let k = 0; k + 1 < steps.length; k++) for (let i = 0; i < sides; i++) { const [[r, u], [q, w]] = [steps[k], steps[k + 1]]; if (r > 0.001) t.tri(m, p(r, u, i), p(r, u, i + 1), p(q, w, i + 1)); if (q > 0.001) t.tri(m, p(r, u, i), p(q, w, i + 1), p(q, w, i)); }
    },
    /** Window number `a` degrees around a round tower, on a flat stone frame. 0 is east and 90 north. */
    port([e, n], r, a, w, y0, y1, o = {}) { const g = (a * PI) / 180, out = [cos(g), sin(g)], u = [-out[1], out[0]], at = (x, y, d = 0) => [e + out[0] * (r + d) + u[0] * x, n + out[1] * (r + d) + u[1] * x, y]; t.block(o.trim ?? TRIM, at, -w / 2 - 0.12, w / 2 + 0.12, y0 - 0.12, y1 + 0.12, -0.3, 0.04); t.window((x, y, d) => at(x, y, d + 0.22), 0, w, y0, y1, { ...o, trim: null, side: o.trim ?? TRIM }); },
    /** A little house with a gable, on a wall or a roof: `w` wide around x, its walls from y0 to y1 and its ridge at `ridge`, reaching `back` meters in. */
    gabled(place, x, w, y0, y1, ridge, back, windows = [], { wall = SLATE, roof = SLATE, over = 0.12 } = {}) {
      const at = (a, b, o = 0) => place(x + a, b, o), h = w / 2, slope = (ridge - y1) / h;
      t.facade(at, [[-h, y0], [h, y0], [h, y1], [0, ridge], [-h, y1]], [[-99, wall]], windows);
      for (const k of [-1, 1]) {
        const turn = (q) => (k > 0 ? q : q.reverse()), e = h + over, y = y1 - over * slope + 0.06;
        t.quad(wall, ...turn([at(k * h, y0, 0), at(k * h, y0, -back), at(k * h, y1, -back), at(k * h, y1, 0)])); t.quad(roof, ...turn([at(k * e, y, over), at(k * e, y, -back), at(0, ridge + 0.06, -back), at(0, ridge + 0.06, over)]));
        t.quad(roof, ...turn([at(k * e, y - 0.12, over), at(k * e, y, over), at(0, ridge + 0.06, over), at(0, ridge - 0.08, over)]).reverse());
      }
    },
    /** A small roof window: a slate box under its own little gable. It looks `face` degrees around, where 0 is east. */
    dormer([e, n], face, w, y0, y1, back, o = {}) {
      const g = (face * PI) / 180, out = [cos(g), sin(g)], u = [-out[1], out[0]];
      t.gabled((x, y, d = 0) => [e + out[0] * d + u[0] * x, n + out[1] * d + u[1] * x, y], 0, w, y0, y1, y1 + w * 0.5, back, [[0, w * 0.62, y0 + 0.2, y1 - 0.05, { bars: [2, 2], ...o }]], { wall: o.wall, roof: o.roof });
    },
    /** Ivy on a wall: `n` ragged patches of leaves. `spot` turns two random numbers into a place on it. */
    ivy(at, n, spot, seed = 7) {
      const any = () => (seed = (seed * 16807) % 2147483647) / 2147483647, GREEN = ["plant #4c6f33", "plant #587d3a", "plant #41622d", "plant #638843"];
      for (let i = 0; i < n; i++) { const [x, y] = spot(any(), any()), r = 0.4 + any() * 0.45, o = 0.05 + (i / n) * 0.16, turn = any() * 6; t.flat(GREEN[i % 4], (a, b) => at(a, b, o), Array.from({ length: 7 }, (_, k) => { const g = turn + (k / 7) * 2 * PI, q = r * (0.6 + any() * 0.5); return [x + q * cos(g), y + q * sin(g)]; })); }
    },
    /** One side of a many-sided body: number `i` of `sides`, seen from outside, with 0 across at its middle. `turn` is as in `turned`. */
    side([e, n], r, sides, i, turn = 0) { const a = ((i + turn + 0.5) / sides) * 2 * PI, out = [cos(a), sin(a)], q = r * cos(PI / sides); return { half: r * sin(PI / sides), at: (x, y, d = 0) => [e + out[0] * (q + d) - out[1] * x, n + out[1] * (q + d) + out[0] * x, y] }; },
  };
  return t;
}

/** The outline of an opening, counterclockwise from its lower left corner. */
function opening(x, w, y0, y1, arch) {
  const h = w / 2;
  if (!arch) return [[x - h, y0], [x + h, y0], [x + h, y1], [x - h, y1]];
  const rise = arch === "pointed" ? h * 1.6 : arch === "flat" ? h * 0.35 : h, r = (rise * rise + h * h) / (2 * h), spring = y1 - rise, n = 6, arc = [];
  if (arch === "flat") { const q = (h * h + rise * rise) / (2 * rise), a = asin(h / q); for (let i = 0; i <= 2 * n; i++) { const b = a - (a * i) / n; arc.push([x + q * sin(b), y1 - q + q * cos(b)]); } } else { const a = asin(min(1, rise / r)); for (let i = 0; i <= n; i++) { const b = (a * i) / n; arc.push([x + h - r + r * cos(b), spring + r * sin(b)]); } for (let i = n - 1; i >= 0; i--) arc.push([2 * x - arc[i][0], arc[i][1]]); }
  return [[x - h, y0], [x + h, y0], ...arc];
}
const normal = (r) => r.reduce((q, a, i) => { const b = r[(i + 1) % r.length]; return [q[0] + (a[1] - b[1]) * (a[2] + b[2]), q[1] + (a[2] - b[2]) * (a[0] + b[0]), q[2] + (a[0] - b[0]) * (a[1] + b[1])]; }, [0, 0, 0]);
/** The part of an outline above or below a height. */
function clip(ring, h, keep) { const out = []; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if (keep(a[1])) out.push(a); if (keep(a[1]) !== keep(b[1])) { const k = (h - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * k, h]); } }); return out; }
const above = (ring, h) => clip(ring, h, (y) => y >= h), below = (ring, h) => clip(ring, h, (y) => y <= h);

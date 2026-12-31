// Shared parts for the theaters and office buildings of Playhouse Square in Cleveland: walls with rows of real windows, carved ornament, cornices, marquees with bulbs, and roofs.
// Everything is placed in the street's own grid: u runs along Euclid Avenue toward the east, v away from it toward the north, both in meters from the southwest corner of the B. F. Keith Building.
import { gon, kit, rect } from "./temple-kit.mjs";
import { outward, text } from "./south-jordan-parts.mjs";

const { PI, cos, floor, hypot, max, min, sin } = Math, TAU = 2 * PI;
/** The corner's spot, and how far Euclid Avenue turns from due east, both from OpenStreetMap's outlines. */
const O = [41.5011859504, -81.6806163454], TURN = (8.186849558624571 * PI) / 180, KX = 111320 * cos((41.501 * PI) / 180), C = cos(TURN), S = sin(TURN);
export const spotOf = ([u, v]) => [O[0] + (u * S + v * C) / 111320, O[1] + (u * C - v * S) / KX];

/** Set PLAIN=1 for the drawing that people see from far away: the same walls and windows, but flat, and without the carving. `landmark` takes it with --plain. */
const PLAIN = Boolean(process.env.PLAIN);
/** A kit whose middle is at `mid`, in the street's grid. `turn` is another street's own angle, in degrees counterclockwise from east. */
export function street(mid, turn = (TURN * 180) / PI) {
  const C = cos((turn * PI) / 180), S = sin((turn * PI) / 180);
  const k = outward(kit()), xy = (u, v) => [(u - mid[0]) * C - (v - mid[1]) * S, (u - mid[0]) * S + (v - mid[1]) * C], P = (u, v, z) => [...xy(u, v), z];
  const s = {
    k, xy, P,
    quad: (m, a, b, c, d) => k.quad(m, P(...a), P(...b), P(...c), P(...d)), tri: (m, a, b, c) => k.tri(m, P(...a), P(...b), P(...c)), bar: (m, a, b, w, h) => k.bar(m, P(...a), P(...b), w, h),
    ring: (list) => list.map(([u, v]) => xy(u, v)),
    prism: (m, list, z0, z1, o) => k.prism(m, s.ring(list), z0, z1, o),
    box: (m, u0, u1, v0, v1, z0, z1) => k.prism(m, s.ring([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]), z0, z1, { base: z0 > 0.05 }),
    molding: (m, list, line) => k.molding(m, s.ring(list), line),
    lathe: (m, u, v, line, n = 16) => k.lathe(m, ...xy(u, v), line, n),
    /** A wall from one corner to another, seen from outside with the first corner on the left. */
    wall(m, a, b, z0, z1) {
      const w = k.wall(m, xy(...a), xy(...b), z0, z1), f = {
        w, long: w.long, p: w.p, block: (m, u0, u1, z0, z1, ...o) => { if (!PLAIN || ((u1 - u0) * (z1 - z0) > 0.9 && min(u1 - u0, z1 - z0) > 0.28)) w.block(m, u0, u1, z0, z1, ...o); }, course: w.course, window: w.window, done: w.done,
        /** A plain panel. */
        panel: (mm, u0, u1, h0, h1, out = 0) => k.quad(mm, w.p(u0, h0, out), w.p(u1, h0, out), w.p(u1, h1, out), w.p(u0, h1, out)),
        /** Windows in columns and rows. `cols` is a list of [middle, width], `rows` of [sill, top]. Only a few faces for each, so a tower can have a thousand. */
        grid(mm, u0, u1, h0, h1, cols, rows, { deep = 0.28, glass = GLASS, frame = FRAME, rail = true, mull = 0, sill = null, split = 0.5 } = {}) {
          if (PLAIN) { f.panel(mm, u0, u1, h0, h1); for (const [mid, wide] of cols) for (const [lo, hi] of rows) f.panel(typeof glass === "function" ? glass(mid, lo) : glass, mid - wide / 2, mid + wide / 2, lo, hi, 0.12); return; }
          const c = [...cols].sort((a, b) => a[0] - b[0]); let x = u0;
          for (const [mid, wide] of c) {
            const a = mid - wide / 2, b = mid + wide / 2; f.panel(mm, x, a, h0, h1); x = b; let z = h0;
            for (const [lo, hi] of rows) {
              f.panel(mm, a, b, z, lo); z = hi;
              k.quad(mm, w.p(a, lo, 0), w.p(a, lo, -deep), w.p(a, hi, -deep), w.p(a, hi, 0)); k.quad(mm, w.p(b, lo, -deep), w.p(b, lo, 0), w.p(b, hi, 0), w.p(b, hi, -deep)); k.quad(mm, w.p(a, lo, 0), w.p(b, lo, 0), w.p(b, lo, -deep), w.p(a, lo, -deep)); k.quad(mm, w.p(a, hi, -deep), w.p(b, hi, -deep), w.p(b, hi, 0), w.p(a, hi, 0));
              f.panel(typeof glass === "function" ? glass(mid, lo) : glass, a, b, lo, hi, -deep);
              const t = 0.075, o = -deep + 0.05; f.panel(frame, a, a + t, lo, hi, o); f.panel(frame, b - t, b, lo, hi, o); f.panel(frame, a + t, b - t, lo, lo + t, o); f.panel(frame, a + t, b - t, hi - t, hi, o);
              if (rail) { const r = lo + (hi - lo) * split; f.panel(frame, a + t, b - t, r - 0.045, r + 0.045, o + 0.01); } for (let i = 1; i <= mull; i++) { const v = a + ((b - a) * i) / (mull + 1); f.panel(frame, v - 0.035, v + 0.035, lo, hi, o + 0.01); }
              if (sill) f.block(sill, a - 0.08, b + 0.08, lo - 0.14, lo, 0.1);
            }
            f.panel(mm, a, b, z, h1);
          }
          f.panel(mm, x, u1, h0, h1);
        },
        /** A round flower or shield, carved in low relief. */
        rosette(mm, u, z, r, out = 0.1, n = 8) { if (PLAIN && r < 0.8) return; const q = (a, e, o) => w.p(u + a * cos(e), z + a * sin(e), o); for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((v) => (v / n) * TAU); k.quad(mm, q(r, a, 0), q(r, b, 0), q(r * 0.86, b, out), q(r * 0.86, a, out)); k.quad(mm, q(r * 0.86, a, out), q(r * 0.86, b, out), q(r * 0.45, b, out * 0.35), q(r * 0.45, a, out * 0.35)); k.tri(mm, q(r * 0.45, a, out * 0.35), q(r * 0.45, b, out * 0.35), w.p(u, z, out * 1.2)); } },
        /** A cartouche: an upright oval shield with scrolls over and under it. */
        shield(mm, u, z0, z1, wide) { if (PLAIN) return; const c = (z0 + z1) / 2, h = (z1 - z0) / 2, n = 10, q = (r, e, o) => w.p(u + wide * 0.36 * r * cos(e), c + h * 0.62 * r * sin(e), o); f.block(mm, u - wide / 2, u + wide / 2, z0, z1, 0.05); for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((v) => (v / n) * TAU); k.quad(mm, q(1, a, 0.05), q(1, b, 0.05), q(0.8, b, 0.17), q(0.8, a, 0.17)); k.tri(mm, q(0.8, a, 0.17), q(0.8, b, 0.17), w.p(u, c, 0.24)); } for (const d of [-1, 1]) for (const e of [-1, 1]) f.rosette(mm, u + e * wide * 0.24, c + d * h * 0.74, wide * 0.17, 0.12, 6); },
        /** A Corinthian capital: a flaring bell with two rows of leaves and corner scrolls. */
        capital(mm, u, z0, z1, wide, out) { if (PLAIN) return void f.block(mm, u - wide * 0.6, u + wide * 0.6, z0, z1, out * 1.3); const h = z1 - z0; for (const [t0, t1, a, b] of [[0, 0.08, 1.04, 1.04], [0.08, 0.86, 0.94, 1.12], [0.86, 1, 1.3, 1.3]]) { const [z, y] = [z0 + h * t0, z0 + h * t1]; k.quad(mm, w.p(u - (wide * a) / 2, z, out * a), w.p(u + (wide * a) / 2, z, out * a), w.p(u + (wide * b) / 2, y, out * b * 1.12), w.p(u - (wide * b) / 2, y, out * b * 1.12)); for (const e of [-1, 1]) { const q = [w.p(u + (e * wide * a) / 2, z, 0), w.p(u + (e * wide * a) / 2, z, out * a), w.p(u + (e * wide * b) / 2, y, out * b * 1.12), w.p(u + (e * wide * b) / 2, y, 0)]; k.quad(mm, ...(e > 0 ? q : q.reverse())); } } for (const [row, many, r] of [[0.1, 4, 0.13], [0.42, 3, 0.13]]) for (let i = 0; i < many; i++) { const c = u - wide / 2 + (wide * (i + 0.5)) / many; f.block(mm, c - wide * r * 0.75, c + wide * r * 0.75, z0 + h * row, z0 + h * (row + 0.3), out * 1.1 + 0.05, { lean: -0.05 }); } for (const e of [-1, 1]) f.rosette(mm, u + e * wide * 0.5, z0 + h * 0.77, wide * 0.17, out * 1.2 + 0.1, 8); },
        letters: (mm, words, high, u, z, out) => text(k, mm, words, high, (x, y) => w.p(u + x, z + y, out)),
      };
      return f;
    },
    /** A flat roof with gravel, a little below its parapet. */
    roof(m, list, z) { const r = s.ring(list); k.flat(m, r, z); },
    /** Brackets under a cornice, along a wall. */
    brackets(m, f, z0, z1, out, every, wide, back = 0) { if (PLAIN) return; const n = max(2, Math.round(f.long / every)); for (let i = 0; i < n; i++) { const u = (f.long * (i + 0.5)) / n; f.block(m, u - wide / 2, u + wide / 2, z0, z1, out, { back }); } },
    /**
     * A theater's marquee: a deep canopy whose front rises in a flat arch, with the name in lights, rows of bulbs, and a screen at each side.
     * f is the wall, u its middle, wide and deep its size, z its underside and high the height of its front at the sides.
     */
    marquee(f, u, wide, deep, z, high, name, { rise = 0.7, letters = "neon #fff0c4", face = "paint #1c1d24", rim = "paint #e6e1d2", screen = "neon #7c1a20", tall = 0.75 } = {}) {
      const n = 14, top = (x) => high + rise * (1 - ((2 * x) / wide) ** 2), low = (x) => rise * 0.75 * (1 - ((2 * x) / wide) ** 2), X = (i) => -wide / 2 + (wide * i) / n, w = f.p;
      for (let i = 0; i < n; i++) {
        const [a, b] = [X(i), X(i + 1)], q = (x, h, o) => w(u + x, z + h, o);
        k.quad(face, q(a, low(a), deep), q(b, low(b), deep), q(b, top(b), deep), q(a, top(a), deep)); k.quad("metal #8d8a84", q(a, top(a), deep), q(b, top(b), deep), q(b, high * 0.9, 0), q(a, high * 0.9, 0)); k.quad("paint #3a2c24", q(b, low(b), deep), q(a, low(a), deep), q(a, 0, 0), q(b, 0, 0));
        for (const [h, g] of [[low, 0], [top, -0.22]]) { k.quad(rim, q(a, h(a) + g, deep + 0.06), q(b, h(b) + g, deep + 0.06), q(b, h(b) + g + 0.22, deep + 0.06), q(a, h(a) + g + 0.22, deep + 0.06)); k.quad(rim, q(a, h(a) + g + 0.22, deep + 0.06), q(b, h(b) + g + 0.22, deep + 0.06), q(b, h(b) + g + 0.22, deep), q(a, h(a) + g + 0.22, deep)); }
        for (let j = 0; j < 2; j++) { const x = a + ((b - a) * (j + 0.5)) / 2; for (const h of [low(x) + 0.11, top(x) - 0.11]) bulb(f, u + x, z + h, deep + 0.06); }
        // Rows of bulbs under the canopy.
        for (let j = 1; j < 5; j++) { const o = (deep * j) / 5, x = (a + b) / 2, h = (low(x) * o) / deep; const [p, r] = [w(u + x - 0.07, z + h - 0.02, o), w(u + x + 0.07, z + h - 0.02, o)]; k.quad("lamp #ffe3a6", [p[0], p[1], p[2]], w(u + x - 0.07, z + h - 0.02, o + 0.14), w(u + x + 0.07, z + h - 0.02, o + 0.14), [r[0], r[1], r[2]]); }
      }
      for (const e of [-1, 1]) {
        const x = u + (e * wide) / 2, q = (o, h, g = 0) => w(x + e * g, z + h, o), quad = (m, a, b, c, d) => k.quad(m, ...(e > 0 ? [b, a, d, c] : [a, b, c, d]));
        quad(face, q(0, 0), q(deep, 0), q(deep, high), q(0, high)); quad(screen, q(0.35, 0.3, 0.05), q(deep - 0.35, 0.3, 0.05), q(deep - 0.35, high - 0.3, 0.05), q(0.35, high - 0.3, 0.05));
        for (const [a, b] of [[0, 0.2], [high - 0.2, high]]) quad(rim, q(0, a, 0.07), q(deep, a, 0.07), q(deep, b, 0.07), q(0, b, 0.07)); for (let o = 0.25; o < deep; o += 0.4) for (const h of [0.1, high - 0.1]) { const c = q(o, h, 0.09); k.box("lamp #ffe9b8", c[0], c[1], 0.12, 0.12, c[2] - 0.06, c[2] + 0.06, 45); }
      }
      // The name follows the arch.
      const chars = [...name], step = min((wide - 1) / chars.length, tall * 0.95); chars.forEach((c, i) => { if (c === " ") return; const x = (i - (chars.length - 1) / 2) * step, m = (low(x) + top(x)) / 2; f.letters(letters, c, tall, u + x, z + m - tall / 2, deep + 0.1); });
    },
  };
  /** A bulb on a sign. */
  function bulb(f, u, z, out) { if (PLAIN) return; f.block("lamp #ffe9b8", u - 0.055, u + 0.055, z - 0.055, z + 0.055, out + 0.06, { back: out }); }
  s.bulb = bulb;
  /** An auditorium's roof: a low vault that is lower at its two ends. */
  s.vault = (m, u0, u1, v0, v1, edge, top, { n = 12, ends = 5, end = edge } = {}) => { const h = (i) => edge + (top - edge) * sin((i / n) * PI) ** 0.8, U = (i) => u0 + ((u1 - u0) * i) / n, rows = [[v0, 0], [v0 + ends, 1], [v1 - ends, 1], [v1, 0]]; for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { const z = (q, r) => end + (h(q) - end) * r, [a, b] = [rows[j], rows[j + 1]]; s.quad(m, [U(i), a[0], z(i, a[1])], [U(i + 1), a[0], z(i + 1, a[1])], [U(i + 1), b[0], z(i + 1, b[1])], [U(i), b[0], z(i, b[1])]); } };
  /** Machines and vents on a roof. */
  s.vents = (list, z) => { if (PLAIN) return void list.forEach(([u, v, w, d, h, m = "metal #a3a5a3"]) => s.box(m, u - w / 2, u + w / 2, v - d / 2, v + d / 2, z, z + h)); for (const [u, v, w, d, h, m = "metal #a3a5a3"] of list) { s.box(m, u - w / 2, u + w / 2, v - d / 2, v + d / 2, z, z + h); for (let q = 0.25; q < h - 0.1; q += 0.35) s.molding("metal #8b8e8c", [[u - w / 2, v - d / 2], [u + w / 2, v - d / 2], [u + w / 2, v + d / 2], [u - w / 2, v + d / 2]], [[0.03, z + q], [0.05, z + q + 0.06], [0.03, z + q + 0.12]]); } };
  return s;
}
export const GLASS = "glass #3f4b53", FRAME = "paint #2e3331";
export { gon, hypot as far, rect, floor };

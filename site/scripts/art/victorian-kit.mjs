// Parts of San Francisco's wooden Victorian houses: boards, windows, fretwork, fans and carved leaves. painted-ladies.mjs and four-seasons-houses.mjs use them.
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { london } from "./london-kit.mjs";

const { PI, cos, sin, max, min, round, hypot, atan2 } = Math;
export const GLASS = "glass #38424a";

export const tools = (d) => {
  const { k } = d, t = {
    /** Boards on a wall, around its openings. */
    boards: (m, f, a, b, y0, y1, holes = [], from = 0) => { k.wall(m, f, a, b, y0, y1, from, holes); d.courses(m, f, a, b, y0, y1, { pitch: 0.21, out: 0.022, joint: 0.012, from, holes: holes.map((h) => ({ ...h, u0: h.u0 - 0.1, u1: h.u1 + 0.1, y1: h.y1 + 0.1 })) }); },
    window: (f, c, w, y0, y1, sash, more = {}) => d.hole(f, c, w, y0, y1, { deep: 0.12, fill: (g) => d.sash(g, 1, 2, { bar: 0.07, edge: 0.08, m: sash, glass: GLASS }), ...more }),
    /** A wooden frame with a small cap and a sill. */
    frame: (f, h, m, w = 0.11, from = 0) => { for (const [a, b] of [[h.u0 - w, h.u0], [h.u1, h.u1 + w]]) k.block(m, f, a, b, h.y0, h.y1, from, from + 0.06); k.block(m, f, h.u0 - w - 0.04, h.u1 + w + 0.04, h.y1, h.y1 + 0.13, from, from + 0.1); k.block(m, f, h.u0 - w - 0.04, h.u1 + w + 0.04, h.y0 - 0.1, h.y0, from, from + 0.11); },
    /** A bar in the plane of a front, between two spots. */
    beam: (m, f, [a, y], [b, z], w, d0, d1) => { const l = hypot(b - a, z - y), n = [-(z - y) / l * w / 2, (b - a) / l * w / 2], q = [[a - n[0], y - n[1]], [b - n[0], z - n[1]], [b + n[0], z + n[1]], [a + n[0], y + n[1]]]; k.slab(m, f, q, d0, d1); },
    /** Crossing bars with open squares between them. */
    fret: (m, f, a, b, y0, y1, step, d0, d1, w = 0.045) => { const n = max(1, round((b - a) / step)), r = max(1, round((y1 - y0) / step)); for (let i = 0; i <= n; i++) { const u = min(b - w, max(a, a + ((b - a) * i) / n - w / 2)); k.block(m, f, u, u + w, y0, y1, d0, d1); } for (let i = 0; i <= r; i++) { const y = min(y1 - w, max(y0, y0 + ((y1 - y0) * i) / r - w / 2)); k.block(m, f, a, b, y, y + w, d0, d1); } },
    /** The quarter of a fan that fills a corner under a ledge. `way` is 1 when it grows to the right. */
    fan: (m, inner, f, u, y, r, way, d0, d1) => { const arc = Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * (PI / 2); return [u + way * r * (1 - sin(a)), y - r * (1 - cos(a))]; }), p = [[u, y], ...arc.reverse()]; k.slab(m, f, way > 0 ? orient(p) : orient(p), d0, d1); k.slab(inner, f, orient(p.map(([a, b]) => [u + (a - u) * 0.72 + way * 0.03, y + (b - y) * 0.72 - 0.03])), d1 - 0.005, d1 + 0.012); },
    finial: (m, [u, v], y, h) => k.turned(m, u, v, [[0.06, 0], [0.06, 0.2], [0.11, 0.24], [0.05, 0.34], [0.05, 0.5], [0.12, 0.66], [0.12, 0.85], [0.02, 1]].map(([r, z]) => [r, y + z * h]), 8),
    /** An arch cut out of a flat board. */
    arch: (m, f, a, b, y0, y1, d0, d1) => { const c = (a + b) / 2, r = (b - a) / 2 - 0.02, n = 14, at = (i) => { const w = PI * (i / n); return [c - r * cos(w), y0 + r * sin(w)]; }; for (let i = 0; i < n; i++) { const p = at(i), q = at(i + 1); k.slab(m, f, [p, q, [q[0], y1], [p[0], y1]], d0, d1); } k.block(m, f, a, a + 0.02, y0, y1, d0, d1); k.block(m, f, b - 0.02, b, y0, y1, d0, d1); },
  };
  return t;
};
/** The corners of a flat shape, counterclockwise. */
export const orient = (p) => (p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) < 0 ? [...p].reverse() : p);

/** Leaves, branches, scrolls and swags that stand a few centimeters out of a front. `d0` is where they start. */
export const carving = (d) => {
  const { k } = d, t = tools(d);
  /** One leaf from a spot, `a` radians from level. */
  const blade = (m, g, u, y, l, a, d0, w = 0.3) => { const c = cos(a), s = sin(a), p = [[0, 0], [0.35, -w / 2], [0.7, -w * 0.38], [1, 0], [0.7, w * 0.38], [0.35, w / 2]].map(([x, q]) => [u + l * (x * c - q * s), y + l * (x * s + q * c)]); k.slab(m, g, orient(p), d0, d0 + 0.035); };
  /** A curling branch with leaves on both sides, through a list of spots. */
  const branch = (m, g, spots, d0, l = 0.26, w = 0.05) => { for (let i = 0; i + 1 < spots.length; i++) { const [a, b] = [spots[i], spots[i + 1]], n = atan2(b[1] - a[1], b[0] - a[0]), q = l * (1 - (0.45 * i) / spots.length); t.beam(m, g, a, b, w, d0, d0 + 0.045); for (const e of [-1, 1]) blade(m, g, a[0], a[1], q, n + e * 0.85, d0 + 0.005, 0.42); } blade(m, g, ...spots.at(-1), l * 0.9, atan2(spots.at(-1)[1] - spots.at(-2)[1], spots.at(-1)[0] - spots.at(-2)[0]), d0, 0.4); };
  /** Scrolls that mirror each other around the middle of a frieze. */
  const scroll = (m, g, a, b, y0, y1, d0) => { const c = (a + b) / 2, y = (y0 + y1) / 2, r = (y1 - y0) * 0.36, n = max(1, round((b - a) / 2 / (r * 2.5))), step = (b - a) / 2 / n; for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const x = c + e * (i + 0.5) * step, up = i % 2 ? 1 : -1; k.hoop(m, g, [x, y], [[r, d0], [r, d0 + 0.04], [r * 0.7, d0 + 0.04], [r * 0.7, d0]], 9, up > 0 ? 0.08 : 0.58, up > 0 ? 0.78 : 1.28); k.hoop(m, g, [x, y], [[r * 0.36, d0], [r * 0.36, d0 + 0.05], [0.005, d0 + 0.05]], 6); for (const q of [-1, 1]) { blade(m, g, x + q * r * 0.6, y + up * r * 0.85, r * 1.2, q > 0 ? up * -0.35 : PI + up * 0.35, d0, 0.4); blade(m, g, x + q * r * 0.7, y - up * r * 0.7, r * 0.9, q > 0 ? up * 0.45 : PI - up * 0.45, d0, 0.4); } } blade(m, g, c, y - r * 1.1, r * 2.3, PI / 2, d0 + 0.01, 0.36); };
  /** Swags between small studs. */
  const garland = (m, g, a, b, y0, y1, d0) => { const n = max(1, round((b - a) / 0.62)), w = (b - a) / n; for (let i = 0; i < n; i++) { const u = a + i * w, pts = Array.from({ length: 6 }, (_, j) => [u + (w * j) / 5, y1 - 0.08 - (y1 - y0) * 0.62 * sin((PI * j) / 5)]); for (let j = 0; j < 5; j++) t.beam(m, g, pts[j], pts[j + 1], 0.06, d0, d0 + 0.05); k.block(m, g, u - 0.05, u + 0.05, y0 + 0.08, y1 - 0.02, d0, d0 + 0.05); } };
  return { blade, branch, scroll, garland };
};

/** People walk on the light version of a landmark, also up close. Made simpler, its steps became walls and holes, so there the stairs are one smooth slope from `[distance, height]` to `[distance, height]`, and on below the sidewalk, which lies a little lower than the last step in places. */
export function ramp(d, f, m, a, b, [d0, y0], [d1, y1]) {
  const { s } = d.k, low = y1 - 2, on = 1.2; y1 -= ((y0 - y1) / (d1 - d0)) * on; d1 += on;
  s.quad(m, f.at(a, y1, d1), f.at(b, y1, d1), f.at(b, y0, d0), f.at(a, y0, d0));
  s.quad(m, f.at(b, low, d1), f.at(b, low, d0), f.at(b, y0, d0), f.at(b, y1, d1)); s.quad(m, f.at(a, low, d0), f.at(a, low, d1), f.at(a, y1, d1), f.at(a, y0, d0));
  s.quad(m, f.at(a, low, d1), f.at(b, low, d1), f.at(b, y1, d1), f.at(a, y1, d1));
}

/** Saves the simple drawing that the light version is made from, with `d.simple` set, and gives its file. */
export function simplest(draw, { zero, turn }) {
  const d = london(), file = join(mkdtempSync(join(tmpdir(), "simple-")), "simple.glb");
  d.simple = true; draw(d); d.lower(zero); d.turn(turn); writeFileSync(file, d.save());
  return file;
}

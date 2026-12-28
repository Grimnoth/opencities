// Parts of Kraków's plastered and stone buildings, on top of krakow-parts.mjs: flat pillars, round columns, cornices, gables, framed windows, statues in niches, ribbed domes and roofs with seams.
// A side `f` comes from `side` or `sides`. On it, u runs right in meters from its middle and d outward.
import { grow } from "./masonry.mjs";
import { ngon, sides } from "./gothic.mjs";
import { parts } from "./krakow-parts.mjs";

const { PI, cos, sin, max, min } = Math;
export const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const spread = (a, b, n, pad = 0.5) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + pad)) / (n - 1 + 2 * pad));

export function classic() {
  const g = parts(), { s, xyz } = g, flat = ([x, , z]) => [x, -z];
  const c = {
    ...g,
    /** The plan of a block that stands `d` meters out of a side between u0 and u1. */
    out(f, u0, u1, d, back = 0.3) { return [f.at(u0, 0, d), f.at(u1, 0, d), f.at(u1, 0, -back), f.at(u0, 0, -back)].map(flat); },
    /** A ledge that turns its corners, from [meters out, height] steps, with a cover on top. */
    cornice(m, f, u0, u1, d, steps, { cover, back = 0.3 } = {}) { const p = c.out(f, u0, u1, d, back); g.ledge(m, p, steps); const [e, y] = steps.at(-1); g.lid(cover ?? m, grow(p, e), y); if (cover) g.ledge(cover, p, [[e, y - 0.05], [e + 0.03, y - 0.05], [e + 0.03, y + 0.01]]); },
    /** Bands, a frieze and a cornice, `h` meters tall in all. */
    entablature(m, f, u0, u1, y, h, d = 0, { cover, teeth = 0, frieze, back = 0.3, reach = 0.32 } = {}) {
      const p = c.out(f, u0, u1, d, back), r = reach * h; g.ledge(m, p, [[0, y], [0.03, y], [0.03, y + h * 0.14], [0.06, y + h * 0.15], [0.06, y + h * 0.27], [0.12, y + h * 0.31], [0.01, y + h * 0.32]]); g.ledge(frieze ?? m, p, [[0.01, y + h * 0.32], [0.01, y + h * 0.62]]); g.ledge(m, p, [[0.01, y + h * 0.62], [0.12, y + h * 0.7], [0.14, y + h * 0.76], [r * 0.72, y + h * 0.82], [r * 0.76, y + h * 0.91], [r, y + h * 0.97], [r, y + h]]);
      if (teeth) g.row(m, f, u0, u1, teeth, teeth * 0.5, y + h * 0.66, y + h * 0.76, d, d + 0.14 + teeth * 0.35); g.lid(cover ?? m, grow(p, r), y + h); if (cover) g.ledge(cover, p, [[r, y + h - 0.04], [r + 0.04, y + h - 0.04], [r + 0.04, y + h + 0.01]]);
    },
    /** A leafy capital between y0 and y1, on a flat pillar `w` wide whose face lies `e` meters out. */
    capital(m, f, u, w, y0, y1, d0, e) {
      const h = y1 - y0, half = w / 2; g.block(m, f, u - half, u + half, y0, y1, d0, e); g.block(m, f, u - half - 0.09, u + half + 0.09, y0 - 0.07, y0 + 0.02, d0, e + 0.07); g.block(m, f, u - half - 0.13, u + half + 0.13, y1 - h * 0.13, y1, d0, e + 0.15);
      for (const [n, y, z, t] of [[3, 0.03, 0.12, 0.4], [2, 0.36, 0.16, 0.36]]) for (let i = 0; i < n; i++) { const a = u - half + ((i + 0.5) / n) * w, b = (w / n) * 0.42, q = (v, k, o) => f.at(a + v, y0 + k * h, e + o); s.quad(m, q(-b, y, 0.03), q(b, y, 0.03), q(b, y + t * 0.75, z * 0.6), q(-b, y + t * 0.75, z * 0.6)); s.quad(m, q(-b, y + t * 0.75, z * 0.6), q(b, y + t * 0.75, z * 0.6), q(b * 0.6, y + t, z + 0.05), q(-b * 0.6, y + t, z + 0.05)); s.quad(m, q(-b * 0.6, y + t, z + 0.05), q(b * 0.6, y + t, z + 0.05), q(b, y + t * 0.7, 0), q(-b, y + t * 0.7, 0)); }
      for (const k of [-1, 1]) g.scroll(m, f, [u + k * half * 0.86, y1 - h * 0.27], h * 0.15, e, e + 0.14, { from: 0.25, turn: k, turns: 1 });
    },
    /** A flat pillar on a foot. `tall` is the height of its capital, and without `leafy` that is a plain molding. */
    pillar(m, f, u, w, y0, y1, d0 = 0, d = 0.18, { tall = w * 1.05, leafy = false, cap = m, foot = 0.3, sunk } = {}) {
      const e = d0 + d, top = leafy ? y1 - tall : y1; g.block(m, f, u - w / 2, u + w / 2, y0, top, d0, e); if (foot) { g.block(m, f, u - w / 2 - 0.09, u + w / 2 + 0.09, y0, y0 + foot * 0.6, d0, e + 0.09); g.block(m, f, u - w / 2 - 0.05, u + w / 2 + 0.05, y0 + foot * 0.6, y0 + foot, d0, e + 0.05); }
      if (sunk) g.pane(sunk, f, u - w / 2 + 0.14, u + w / 2 - 0.14, y0 + foot + 0.3, top - 0.6, e + 0.012);
      if (leafy) c.capital(cap, f, u, w, top, y1, d0, e); else { g.block(cap, f, u - w / 2 - 0.05, u + w / 2 + 0.05, y1 - 0.42, y1 - 0.34, d0, e + 0.05); g.block(cap, f, u - w / 2 - 0.07, u + w / 2 + 0.07, y1 - 0.2, y1 - 0.1, d0, e + 0.07); g.block(cap, f, u - w / 2 - 0.12, u + w / 2 + 0.12, y1 - 0.1, y1, d0, e + 0.12); }
    },
    /** A round column whose axis is `d` meters out, from y0 to y1. */
    column(m, f, u, d, r, y0, y1, { leafy = false, cap = m, n = 18 } = {}) {
      const p = flat(f.at(u, 0, d)), h = leafy ? r * 2.3 : r * 0.9, top = y1 - h, a = (Math.atan2(f.out[1], f.out[0]) * 180) / PI; g.square(m, ...p, [[r * 1.35, y0], [r * 1.35, y0 + r * 0.4]], a);
      g.turned(m, ...p, [[r * 1.3, y0 + r * 0.4], [r * 1.32, y0 + r * 0.6], [r * 1.12, y0 + r * 0.75], [r * 1.18, y0 + r * 0.95], [r, y0 + r * 1.05], [r, y0 + (top - y0) * 0.35], [r * 0.86, top - r * 0.12], [r * 0.98, top - r * 0.08], [r * 0.86, top]], n);
      if (leafy) { g.turned(cap, ...p, [[r * 0.86, top], [r * 0.9, top + h * 0.5], [r * 1.25, top + h * 0.88]], n); for (const [k, y, o] of [[8, 0.02, 0], [8, 0.36, 0.5]]) for (let i = 0; i < k; i++) { const b = ((i + o) / k) * 2 * PI, q = (t, w, z) => xyz([p[0] + w * cos(b + t), p[1] + w * sin(b + t)], top + z * h); s.quad(cap, q(-0.3, r * 0.92, y), q(0.3, r * 0.92, y), q(0.24, r * 1.2, y + 0.38), q(-0.24, r * 1.2, y + 0.38)); s.quad(cap, q(-0.24, r * 1.2, y + 0.38), q(0.24, r * 1.2, y + 0.38), q(0.24, r * 0.9, y + 0.3), q(-0.24, r * 0.9, y + 0.3)); } g.square(cap, ...p, [[r * 1.12, y1 - h * 0.13], [r * 1.18, y1]], a); }
      else { g.turned(cap, ...p, [[r * 0.86, top], [r * 0.95, top + h * 0.35], [r * 1.12, top + h * 0.62]], n); g.square(cap, ...p, [[r * 1.18, top + h * 0.6], [r * 1.22, y1]], a); }
    },
    /** A triangular gable: a flat field behind two sloping ledges and one below. */
    gable(m, f, u0, u1, y, rise, d0, d1, { thick = 0.35, field = m, cover, deep = 0.2, low = true } = {}) {
      const mid = (u0 + u1) / 2; g.slab(field, f, [[u0, y], [u1, y], [mid, y + rise]], d0, d1 - deep); if (low) g.block(m, f, u0, u1, y - thick * 0.6, y, d0, d1);
      for (const line of [[[u0, y], [mid, y + rise]], [[mid, y + rise], [u1, y]]]) { g.ribbon(m, f, line.map(([u, z]) => [u, z - thick * 0.35]), thick * 0.7, d0, d1 - deep * 0.4); g.ribbon(m, f, line.map(([u, z]) => [u, z]), thick * 0.45, d0, d1 + 0.1); if (cover) g.ribbon(cover, f, line.map(([u, z]) => [u, z + thick * 0.26]), 0.07, d0, d1 + 0.15); }
    },
    /** A bowed gable over a window or a door. */
    bowed(m, f, u, w, y, rise, d0, d1, thick = 0.2, field) { const n = 10, r = (w * w) / 8 / rise + rise / 2, half = Math.asin(min(1, w / 2 / r)), line = Array.from({ length: n + 1 }, (_, i) => { const a = -half + (2 * half * i) / n; return [u + r * sin(a), y + rise - r + r * cos(a)]; }); if (field) g.slab(field, f, [...line].reverse(), d0, d1 * 0.4); g.ribbon(m, f, line, thick, d0, d1); g.block(m, f, u - w / 2, u + w / 2, y - thick * 0.6, y + thick * 0.2, d0, d1); },
    /** What `wall` needs for a window, whose frame it draws on the side. `head`: "ledge", "gable", "bow" or none. `rise` makes its top round. */
    window(f, u, w, y0, y1, { frame = "stone #d9d0bd", wide = 0.2, d = 0.07, at: base = 0, deep = 0.28, head, lights = 2, rise = 0, bar = "paint #e9e4d8", glass = "glass #3f4a52", thick = 0.07, sill = true, side, cover, cross = 0, blind } = {}) {
      const F = base ? { ...f, at: (a, b, e = 0) => f.at(a, b, e + base) } : f;
      if (rise) { if (wide) { const n = 12, o = (k) => Array.from({ length: n + 1 }, (_, i) => { const a = PI - (i / n) * PI; return [u + (w / 2 + k) * cos(a), y1 - rise + (rise + k) * sin(a)]; }); g.ribbon(frame, F, o(wide / 2), wide, 0, d); for (const e of [-1, 1]) g.block(frame, F, min(u + (e * w) / 2, u + e * (w / 2 + wide)), max(u + (e * w) / 2, u + e * (w / 2 + wide)), y0, y1 - rise, 0, d); } if (sill && wide) g.block(frame, F, u - w / 2 - wide - 0.08, u + w / 2 + wide + 0.08, y0 - 0.16, y0, 0, d + 0.12); }
      else if (wide) g.trim(cover ?? frame, frame, F, u, w, y0, y1, wide, d);
      const top = y1 + wide; if (head === "ledge") { g.block(frame, F, u - w / 2 - wide, u + w / 2 + wide, top, top + 0.22, 0, d); g.block(frame, F, u - w / 2 - wide - 0.14, u + w / 2 + wide + 0.14, top + 0.22, top + 0.38, 0, 0.3); } if (head === "gable") { g.block(frame, F, u - w / 2 - wide, u + w / 2 + wide, top, top + 0.2, 0, d); c.gable(frame, F, u - w / 2 - wide - 0.18, u + w / 2 + wide + 0.18, top + 0.3, w * 0.3, 0, 0.3, { thick: 0.16, deep: 0.16 }); } if (head === "bow") { g.block(frame, F, u - w / 2 - wide, u + w / 2 + wide, top, top + 0.2, 0, d); c.bowed(frame, F, u, w + wide * 2 + 0.36, top + 0.3, w * 0.24, 0, 0.3, 0.15, frame); }
      const fill = (h, e) => { if (blind) return g.pane(blind, f, h.u0, h.u1, h.y0, h.y1, e); if (rise) return g.glazing(f, { u, w, y0, y1, rise }, e, { glass, bar, lights, cross: cross || (y1 - y0) / 4, thick, ring: false }); g.panes(f, u, w, y0, y1, e, { lights, bar, glass, thick }); };
      return { u0: u - w / 2, u1: u + w / 2, y0, y1, deep, side: side ?? frame, ...(rise && { arch: true, rise }), fill };
    },
    /** A door of dark panels at the back of its hole. */
    door(f, u, w, y0, y1, { deep = 0.4, m = "wood #5b4330", line = "wood #3f2d20", side = "stone #cbbfa5", rise = 0, rows = 3 } = {}) { return { u0: u - w / 2, u1: u + w / 2, y0, y1, deep, side, ...(rise && { arch: true, rise }), fill: (h, e) => { if (rise) g.face(m, f, g.arched(u, w, y0, y1, rise), e); else g.pane(m, f, h.u0, h.u1, y0, y1, e); g.pane(line, f, u - 0.025, u + 0.025, y0, y1 - rise, e + 0.03); const H = y1 - rise - y0; for (const k of [-1, 1]) for (let i = 0; i < rows; i++) { const a = u + k * w * 0.25, q = y0 + (H * (i + 0.12)) / rows, z = y0 + (H * (i + 0.88)) / rows; g.block(line, f, a - w * 0.17, a + w * 0.17, q, z, e, e + 0.03); g.block(m, f, a - w * 0.13, a + w * 0.13, q + 0.08, z - 0.08, e, e + 0.05); } } }; },
    /** A robed figure in a round-headed niche. */
    saint(f, u, w, y0, y1, { m = "stone #cfc6b2", back = "stone #b9ad95", side = back, deep = 0.55, tall = 0.8, look = { hold: "book" }, at: d = 0 } = {}) { const face = (Math.atan2(f.out[1], f.out[0]) * 180) / PI; return { u0: u - w / 2, u1: u + w / 2, y0, y1, deep, arch: true, side, fill: (h, e) => { g.pane(back, f, h.u0, h.u1, y0, y1, e); g.block(m, f, u - w * 0.38, u + w * 0.38, y0, y0 + 0.15, e, d + 0.04); g.figure(m, flat(f.at(u, 0, d - deep * 0.42)), y0 + 0.15, (y1 - y0) * tall, face, look); } }; },
    /** A room over a plan: a wall on each side, a plinth and a cornice. `holes(i, f)` lists the openings of side i. */
    block4(m, plan, y0, y1, { holes = () => [], skip = [], foot, footTop = 0.8, footOut = 0.12, trim, top, cover } = {}) { sides(plan).forEach((f, i) => { if (skip.includes(i)) return; const l = f.long / 2; g.wall(m, f, -l, l, y0, y1, 0, holes(i, f)); if (foot) { g.block(foot, f, -l - footOut, l + footOut, y0, footTop, 0, footOut); } if (trim) { const h = trim.h ?? 0.7, o = trim.d ?? 0.4; g.mould(trim.m, f, -l - o, l + o, [[0.02, y1 - h], [0.1, y1 - h * 0.75], [0.12, y1 - h * 0.5], [o * 0.8, y1 - h * 0.3], [o, y1 - 0.06], [o, y1]]); } }); if (top) g.lid(cover ?? m, plan, y1); },
    /** A dome with ribs and seams. `r` is the distance to the middle of a side of its eight-sided (or round) foot, and `k` how pointed it is. */
    dome(m, rib, p, r, y0, y1, { n = 24, ribs = 8, end = 0.2, bulge = 0, turn = 0, steps = 10 } = {}) {
      const st = Array.from({ length: steps + 1 }, (_, i) => { const a = (i / steps) * (PI / 2 - Math.asin(end)); return [r * (cos(a) + bulge * sin(2 * a)), y0 + ((y1 - y0) * sin(a)) / sin(PI / 2 - Math.asin(end))]; }); g.lathe(m, p, n, st, turn); const k = n > 12 ? 1 : 1 / cos(PI / n);
      for (let j = 0; j < ribs; j++) { const a = (turn * PI) / 180 + ((j + 0.5) / ribs) * 2 * PI, q = ([v, h]) => xyz([p[0] + (v * k + 0.03) * cos(a), p[1] + (v * k + 0.03) * sin(a)], h); for (let i = 0; i < steps; i++) s.bar(rib, q(st[i]), q(st[i + 1]), 0.13, 0.13); } return st;
    },
    /** A small open or glazed lantern with a cap and a cross. */
    lantern(m, cap, p, r, y0, y1, tip, { n = 8, glass = "glass #39444c", turn = 0, iron = "metal #2b2e30", gold = "gold #cf9f3f", ball = r * 0.22, along = 0 } = {}) {
      const h = y1 - y0; g.lathe(m, p, n, [[r * 1.35, y0], [r * 1.35, y0 + h * 0.08], [r, y0 + h * 0.12]], turn); for (const f of sides(ngon(p, r, n, turn))) { const l = f.long / 2; g.wall(m, f, -l, l, y0 + h * 0.1, y1, 0, [{ ...g.hole(f, { u: 0, w: l * 1.1, y0: y0 + h * 0.2, y1: y1 - h * 0.12, rise: l * 0.55 }, 0.1, (_, e) => g.pane(glass, f, -l, l, y0 + h * 0.15, y1 - h * 0.05, e)), side: m }]); }
      g.lathe(m, p, n, [[r, y1 - 0.05], [r * 1.3, y1 + h * 0.05], [r * 1.3, y1 + h * 0.1]], turn); const t = tip - y1, b = y1 + t * 0.52; g.lathe(cap, p, n, [[r * 1.36, y1 + h * 0.08], [r * 1.18, y1 + t * 0.14], [r * 0.8, y1 + t * 0.27], [r * 0.3, y1 + t * 0.36], [r * 0.12, y1 + t * 0.42], [0.04, b]], turn); g.crossOn(p, b - 0.1, b + ball, tip, { r: ball, along, arm: 0.3, thick: 0.06, iron, gold });
    },
    /** A roof with two slopes from eave to eave, hipped where `hip` is over 0. Its ridge runs from [x0, y] to [x1, y], or with `turn` from [x, y0] to [x, y1]. */
    ridge(m, seam, x0, x1, y0, y1, eave, top, { hip0 = 0, hip1 = 0, over = 0.4, pitch = 0.7, along = "x", cap = seam, mid = (y0 + y1) / 2 } = {}) {
      const P = along === "x" ? (a, b, h) => [a, b, h] : (a, b, h) => [-b, a, h], z = eave - 0.1, A = x0 - (hip0 ? over : 0), B = x1 + (hip1 ? over : 0), o = { seam, pitch }, a = [A, y0 - over, z], b = [B, y0 - over, z], q = [B, y1 + over, z], r = [A, y1 + over, z], t0 = [x0 + hip0, mid, top], t1 = [x1 - hip1, mid, top], D = (...k) => g.deck(m, k.map((v) => P(...v)), o);
      D(a, b, t1, t0); D(q, r, t0, t1); if (hip1) D(b, q, t1); if (hip0) D(r, a, t0); for (const [u, v] of [[t0, t1], ...(hip1 ? [[b, t1], [q, t1]] : []), ...(hip0 ? [[a, t0], [r, t0]] : [])]) s.bar(cap, xyz(P(...u), u[2] + 0.06), xyz(P(...v), v[2] + 0.06), 0.24, 0.14);
    },
    /** The wall under a roof with two slopes, up to its peak at `u`. `lift` is how far the roof lies above the wall at its ends. */
    tympanum(m, f, y, top, u = 0, lift = 0.35) { const a = f.a ?? -f.long / 2, b = f.b ?? f.long / 2; g.slab(m, f, [[a, y], [b, y], [b, y + lift], [u, top], [a, y + lift]], -0.2, 0); },
    /** Turns the model to true north, which Poland's grid lies 0.64 degrees off here, and saves it. */
    finish(file, turn, write) { g.place(0, 0, turn - 0.64); write(file, g.save()); let n = 0, bad = 0; for (const q of s.sets.values()) { n += q.length / 9; for (const v of q) if (!Number.isFinite(v)) bad++; } console.log(`${file}: ${n} triangles, ${bad} bad numbers`); },
  };
  return c;
}

// Cologne Cathedral, drawn by cologne.mjs.
// u is meters along the church toward the choir, from the middle of the crossing, v across it toward the north, and y above the square around it.
// Heights and widths come from the cathedral's own page, the plan from OpenStreetMap and the city's aerial photo, and the steps of the choir from a measured cross-section of the 1800s that is out of copyright.
// Windows, gables, tracery and pinnacles are drawn by eye from openly licensed photos.
import { gothic, ngon, square } from "./gothic.mjs";
import { bow, box, grow, sides } from "./masonry.mjs";
import { mix, plus, unit } from "./tools.mjs";

const { PI, abs, cos, hypot, max, min, round, sin } = Math;
const WALL = "ashlar #7d7260", DARK = "ashlar #5f5648", STONE = "stone #75695a", TRIM = "stone #8a7c64", DEEP = "stone #50473b", SOOT = "stone #564d42", NEW = "ashlar #8f836d";
const ROOF = "lead #a3acb3", LEAD = "lead #87888a", PALE = "lead #a0a2a3", CREST = "copper #5d8272", GILT = "gold #cfa244", GLASS = "glass #353c42", LOUVER = "paint #3a352e", DOOR = "paint #3f4b45", GREEN = "copper #6fae95";
/** The tops: south tower, north tower, crossing tower, and the finial of a transept front. */
export const TOPS = { south: 157.22, north: 157.18, crossing: 109.12, transept: 69.95 };
const FOOT = -7, EAVES = 45.8, RIDGE = 61.1, AISLE = 19.8, HALF = 7.6, OUTER = 23.7;

/** `far` draws the version for people at a distance: the same heights, outline and colors with a small part of the detail. */
export function cathedral(far = false) {
  const g = gothic(), { s } = g, { xyz } = g;
  let seed = 7;
  /** The same "random" number at every run. */
  const any = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const some = () => { const a = any(); return a < 0.42 ? WALL : a < 0.72 ? DARK : a < 0.93 ? "ashlar #6e6352" : NEW; };
  const side = (a, b) => sides([a, b, [(a[0] + b[0]) / 2 - (b[1] - a[1]), (a[1] + b[1]) / 2 + (b[0] - a[0])]])[0];
  const at = (f, u, d) => { const p = f.at(u, 0, d); return [p[0], -p[2]]; };

  // Small parts that the whole church is made of.
  /** A curled leaf that stands out from an edge. */
  const leaf = (m, p, out, size) => { if (far) return; const tip = plus(plus(p, out, size), [0, 1, 0], size * 0.45), t = unit([-out[2], 0, out[0]]), w = size * 0.36, a = plus(p, t, w), b = plus(p, t, -w), c = plus(p, [0, 1, 0], size * 0.55); s.tri(m, b, a, tip); s.quad(m, b, c, a, tip); };
  const leaves = (m, a, b, out, size, step) => { const n = max(1, round(hypot(...plus(b, a, -1)) / step)); for (let i = 0; i < n; i++) leaf(m, plus(a, plus(b, a, -1), (i + 0.5) / n), out, size); };
  /** The flower on a gable or a spire: two crosses of leaves around a stem. */
  const flower = (m, [x, y], y0, tall, r = tall * 0.3) => {
    if (far) { if (tall > 1.5) { g.lathe(m, [x, y], 4, [[r * 0.3, y0], [r * 0.75, y0 + tall * 0.55], [0.02, y0 + tall]], 0, false); } return; }
    if (r < 0.5) { g.lathe(m, [x, y], 4, [[r * 0.24, y0], [r * 0.34, y0 + tall * 0.82], [0.02, y0 + tall]], 0, false); if (r > 0.22) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) leaf(m, xyz([x, y], y0 + tall * 0.45), [i, 0, -j], r); return; }
    g.lathe(m, [x, y], 4, [[r * 0.24, y0], [r * 0.2, y0 + tall * 0.8], [r * 0.34, y0 + tall * 0.86], [0.02, y0 + tall]]);
    for (const [h, q] of [[0.36, 1], [0.66, 0.68]]) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s.bar(m, xyz([x, y], y0 + tall * h), xyz([x + i * r * q, y + j * r * q], y0 + tall * (h + 0.05)), r * 0.42, r * 0.36);
  };
  /** A small dark niche with a pointed head. */
  const slit = (m, f, u, w, y0, y1, rise, d) => { const a = f.at(u - w / 2, y0, d), b = f.at(u + w / 2, y0, d), c = f.at(u + w / 2, y1 - rise, d), e = f.at(u - w / 2, y1 - rise, d); s.quad(m, a, b, c, e); s.tri(m, e, c, f.at(u, y1, d)); };
  /** A thin flat bar on a side, between two [right, up] spots. */
  const strip = (m, f, [a, b], [c, e], w, d) => { const l = hypot(c - a, e - b) || 1, x = (-(e - b) / l) * w * 0.5, y = ((c - a) / l) * w * 0.5; s.quad(m, f.at(a - x, b - y, d), f.at(c - x, e - y, d), f.at(c + x, e + y, d), f.at(a + x, b + y, d)); };
  /** A slim stone spire on a square shaft, with a small gable on each side and leaves up its edges. */
  const pinnacle = (c, r, y0, y1, { m = STONE, shaft = 0.45, bare = false, turn = 0 } = {}) => {
    const body = mix(y0, y1, shaft), tip = y1 - (y1 - body) * 0.13;
    if (far) { if (r > 0.4) { const q = turn ? ngon(c, r, 4, turn) : square(c, r); s.skin(m, [y0, body].map((y) => q.map((p) => xyz(p, y))), { cap: false }); q.forEach((p, i) => s.tri(m, xyz(p, body), xyz(q[(i + 1) % 4], body), xyz(c, y1))); } return; }
    g.lathe(m, c, 4, [[r, y0], [r, body]], turn, false);
    if (!bare) for (const f of sides(turn ? ngon(c, r, 4, turn) : square(c, r))) {
      s.tri(m, f.at(-r * 1.1, body - r * 0.2, 0.06), f.at(r * 1.1, body - r * 0.2, 0.06), f.at(0, body + r * 2.1, 0.02));
      slit(DEEP, f, 0, r * 1.05, y0 + r * 0.6, body - r * 0.1, r * 0.9, 0.03);
    }
    g.lathe(m, c, 4, [[r * 0.8, body - 0.01], [r * 0.09, tip]], turn, false);
    const long = tip - body, n = bare ? 2 : max(3, min(6, round(long / (r * 1.9))));
    for (let i = 0; i < n; i++) { const t = (i + 0.7) / (n + 0.4), q = r * mix(0.8, 0.09, t); for (let e = 0; e < 4; e++) { const a = ((e + 0.5) * PI) / 2 + (turn * PI) / 180, d = [cos(a), 0, -sin(a)]; leaf(m, plus(xyz(c, body + long * t), d, q * 1.38), d, r * mix(0.55, 0.3, t)); } }
    flower(m, c, tip - r * 0.3, y1 - tip + r * 0.3, max(r * 0.5, 0.2));
  };
  /** A pointed gable over a window or a door: a frame with a wheel and pieces of tracery, leaves on its edges and a flower on top. */
  const gable = (f, u, wide, y0, y1, d0, d1, { m = TRIM, back = null, top = 0.14 } = {}) => {
    const h = y1 - y0, peak = y0 + h * (1 - top), r = wide / 2, t = min(0.42, wide * 0.09), L = [u - r, y0], R = [u + r, y0], T = [u, peak], run = hypot(r, peak - y0), k = (t * run) / (peak - y0);
    const inL = [u - r + k * 1.35, y0 + t * 0.4], inR = [u + r - k * 1.35, y0 + t * 0.4], inT = [u, peak - (t * run) / r];
    if (far) { s.tri(back ?? m, f.at(...L, d1), f.at(...R, d1), f.at(...T, d1)); s.tri(m, f.at(...R, d0), f.at(...L, d0), f.at(...T, d0)); s.quad(m, f.at(...R, d1), f.at(...R, d0), f.at(...T, d0), f.at(...T, d1)); s.quad(m, f.at(...L, d0), f.at(...L, d1), f.at(...T, d1), f.at(...T, d0)); if (wide > 5) { s.quad(m, f.at(...L, d1 + 0.12), f.at(...inL, d1 + 0.12), f.at(...inT, d1 + 0.12), f.at(...T, d1 + 0.12)); s.quad(m, f.at(...inR, d1 + 0.12), f.at(...R, d1 + 0.12), f.at(...T, d1 + 0.12), f.at(...inT, d1 + 0.12)); } flower(m, at(f, u, (d0 + d1) / 2), peak - t, y1 - peak + t, max(0.35, (y1 - peak) * 0.42)); return; }
    for (const q of [[L, R, inR, inL], [R, T, inT, inR], [T, L, inL, inT]]) g.slab(m, f, q, d0, d1);
    if (back) s.tri(back, f.at(...L, d0 + 0.02), f.at(...R, d0 + 0.02), f.at(...T, d0 + 0.02));
    const w = min(r * 0.42, (peak - y0) * 0.2), cy = y0 + (peak - y0) * 0.27, mid = d0 + (d1 - d0) * 0.75;
    g.hoop(m, f, [u, cy], [[w + t * 0.3, d0], [w + t * 0.3, mid], [w - t * 0.3, mid]].slice(1), 12);
    for (let i = 0; i < 4; i++) { const a = (i / 4 + 0.125) * 2 * PI; strip(m, f, [u, cy], [u + w * cos(a), cy + w * sin(a)], t * 0.45, mid); }
    strip(m, f, [u, cy + w], [u, inT[1]], t * 0.5, mid);
    for (const e of [-1, 1]) { strip(m, f, [u + e * w * 0.7, cy - w * 0.7], [u + e * r * 0.72, y0 + t], t * 0.5, mid); strip(m, f, [u, cy + w + t], [u + e * r * 0.42, y0 + (peak - y0) * 0.48], t * 0.5, mid); }
    const right = unit(plus(f.at(1, 0), f.at(0, 0), -1)), size = max(0.28, min(0.75, wide * 0.1));
    for (const e of [-1, 1]) leaves(m, f.at(u + e * r, y0, (d0 + d1) / 2), f.at(u, peak, (d0 + d1) / 2), right.map((v) => v * e), size, size * 1.75);
    flower(m, at(f, u, (d0 + d1) / 2), peak - t, y1 - peak + t, max(0.35, (y1 - peak) * 0.42));
  };
  /** An upright bar with a front and two sides. */
  const post = (m, f, u0, u1, y0, y1, d0, d1) => { g.pane(m, f, u0, u1, y0, y1, d1); s.quad(m, f.at(u1, y0, d1), f.at(u1, y0, d0), f.at(u1, y1, d0), f.at(u1, y1, d1)); s.quad(m, f.at(u0, y0, d0), f.at(u0, y0, d1), f.at(u0, y1, d1), f.at(u0, y1, d0)); };
  /** A pointed arch of stone, with a front and an underside. */
  const rib = (m, f, u, half, foot, rise, wide, d0, d1, n = 8) => { let last; for (let i = 0; i <= n; i++) { const [a, b] = bow(half - wide / 2, rise - wide / 2, i / n), [c, e] = bow(half + wide / 2, rise + wide / 2, i / n), p = [f.at(u + a, foot + b, d1), f.at(u + c, foot + e, d1), f.at(u + a, foot + b, d0)]; if (last) { s.quad(m, last[0], p[0], p[1], last[1]); s.quad(m, last[2], p[2], p[0], last[0]); } last = p; } };
  /** Stone bars in a window: tall panes, small arches, and wheels in the head. `glass` is null where the sky shows through. */
  const tracery = (f, { u, w, y0, y1, rise }, d, { lights = 4, glass = GLASS, m = TRIM, cross = 2.4 } = {}) => {
    if (glass) g.face(glass, f, g.arched(u, w, y0, y1, rise, far ? 4 : 10), d);
    const spring = y1 - rise, step = w / lights, thick = max(0.16, w * 0.032), deep = glass ? 0.2 : 0.3, pair = lights > 3 ? w / 2 : w;
    if (far) { for (let i = 1; i < lights; i++) if (lights < 4 || i % 2 === 0) g.pane(m, f, u - w / 2 + step * i - 0.16, u - w / 2 + step * i + 0.16, y0, spring + rise * 0.5, d + 0.2); return; }
    for (let i = 1; i < lights; i++) { const v = u - w / 2 + step * i, wide = i === lights / 2 ? thick * 1.5 : thick; post(m, f, v - wide / 2, v + wide / 2, y0, spring + (i === lights / 2 ? rise * 0.4 : step * 0.3), d, d + deep); }
    const arc = (a, b, foot, high, wide) => rib(m, f, (a + b) / 2, (b - a) / 2, foot, high, wide, d, d + deep, 5);
    for (let i = 0; i < lights; i++) arc(u - w / 2 + step * i, u - w / 2 + step * (i + 1), spring - step * 0.3, step * 0.85, thick * 0.8);
    if (lights > 3) for (const e of [-1, 1]) { arc(u + (e < 0 ? -w / 2 : 0), u + (e < 0 ? 0 : w / 2), spring, rise * 0.52, thick); wheel(f, [u + e * w * 0.25, spring + step * 0.9], step * 0.42, d + deep * 0.6, thick * 0.8, 0, m); }
    wheel(f, [u, y1 - rise * (lights > 3 ? 0.4 : 0.52)], min(w * 0.23, rise * 0.24), d + deep * 0.6, thick, lights > 3 ? 6 : 4, m);
    if (glass) for (let y = y0 + cross; y < spring - 0.4; y += cross) g.pane("metal #2d3032", f, u - w / 2, u + w / 2, y - 0.05, y + 0.05, d + 0.05);
    return pair;
  };
  /** A round window: a ring with smaller rings inside it. */
  const wheel = (f, [u, y], r, d, thick, parts = 6, m = TRIM, deep = false) => {
    if (r < 0.25) return;
    if (far) { if (deep) g.hoop(m, f, [u, y], [[r * 1.12, d], [r * 0.55, d]], 6); return; }
    g.hoop(m, f, [u, y], [[r + thick / 2, d - thick * 0.7], [r + thick / 2, d], [r - thick / 2, d], [r - thick / 2, d - thick * 0.7]].slice(deep ? 0 : 1), r > 1 ? 16 : 10);
    if (!parts) { for (const a of [0.25, 0.75]) s.bar(m, f.at(u + r * cos(a * PI), y + r * sin(a * PI), d - thick * 0.35), f.at(u - r * cos(a * PI), y - r * sin(a * PI), d - thick * 0.35), thick * 0.55); return; }
    const k = sin(PI / parts), q = (r * k) / (1 + k), c = r - q;
    for (let i = 0; i < parts; i++) { const a = ((i + 0.5) / parts) * 2 * PI + PI / 2; g.hoop(m, f, [u + c * cos(a), y + c * sin(a)], [[q + thick * 0.1, d - thick * 0.05], [q - thick * 0.62, d - thick * 0.05], [q - thick * 0.62, d - thick * 0.6]].slice(0, 2), deep && parts < 5 ? 8 : 6); }
  };
  /** A wall with one deep, stepped window in the middle of each opening: { u, w, y0, y1, rise, lights, glass, gable: [wide, foot, top] }. */
  const pierced = (m, f, u0, u1, y0, y1, d, list, { deep = 1.1 } = {}) => {
    if (far) {
      const open = list.length && list[0].glass === null; if (!open) g.pane(m, f, u0, u1, y0, y1, d); else g.wall(m, f, u0, u1, y0, y1, d, list.map((o) => ({ u0: o.u - o.w * 0.4, u1: o.u + o.w * 0.4, y0: o.y0, y1: o.y1, deep: 1.2 })));
      for (const o of list) { o.rise ??= o.w * 0.95; if (!open) tracery(f, { u: o.u, w: o.w * 0.84, y0: o.y0, y1: o.y1 - 0.4, rise: o.rise }, d + 0.14, o); if (o.gable) gable(f, o.u, o.gable[0], o.gable[1], o.gable[2], d + 0.1, d + 0.75, { back: o.back ?? (o.gable[0] > 5 ? SOOT : null) }); }
      return;
    }
    g.wall(m, f, u0, u1, y0, y1, d, list.map((o) => ({ u0: o.u - o.w / 2, u1: o.u + o.w / 2, y0: o.y0, y1: o.y1, deep: 0.5, arch: true, rise: o.rise ??= o.w * 0.95, side: STONE, fill: (_, e) => {
      // The opening narrows in a step, as if one arch stood inside another.
      const t = min(0.55, o.w * 0.1), inner = { u: o.u, w: o.w - 2 * t, y0: o.y0 + 0.3, y1: o.y1 - t * 1.2, rise: o.rise - t * 0.4 }, A = g.arched(o.u, o.w, o.y0, o.y1, o.rise), B = g.arched(o.u, inner.w, inner.y0, inner.y1, inner.rise);
      A.forEach((p, i) => { const j = (i + 1) % A.length; s.quad(TRIM, f.at(...p, e), f.at(...A[j], e), f.at(...B[j], e), f.at(...B[i], e)); s.quad(SOOT, f.at(...B[i], e), f.at(...B[j], e), f.at(...B[j], d - deep), f.at(...B[i], d - deep)); });
      tracery(f, inner, d - deep, o);
    } })));
    for (const o of list) {
      // A raised molding around the arch.
      rib(TRIM, f, o.u, o.w / 2 + 0.22, o.y1 - o.rise, o.rise + 0.3, 0.3, d - 0.05, d + 0.22, 8);
      for (const e of [-1, 1]) post(TRIM, f, o.u + e * (o.w / 2 + 0.22) - 0.14, o.u + e * (o.w / 2 + 0.22) + 0.14, o.y0, o.y1 - o.rise, d, d + 0.2);
      if (o.gable) gable(f, o.u, o.gable[0], o.gable[1], o.gable[2], d + 0.1, d + 0.75, { back: o.back ?? (o.gable[0] > 5 ? SOOT : null) });
    }
  };
  /** A blind panel on a wall or buttress: two tall niches under a small gable. */
  const niche = (f, u, w, y0, y1, d, { peak = w * 1.25, pair = w > 1 } = {}) => {
    if (far) { if (w > 1.6 && y1 - y0 > 3.4) g.pane(DEEP, f, u - w * 0.3, u + w * 0.3, y0, y1, d + 0.1); return; }
    for (const e of pair ? [-1, 1] : [0]) slit(DEEP, f, u + e * w * 0.24, w * (pair ? 0.36 : 0.6), y0, y1, w * (pair ? 0.36 : 0.55), d + 0.03);
    if (!peak) return;
    s.tri(TRIM, f.at(u - w * 0.56, y1 + 0.05, d + 0.16), f.at(u + w * 0.56, y1 + 0.05, d + 0.16), f.at(u, y1 + peak, d + 0.16));
    for (const e of [-1, 1]) s.quad(STONE, f.at(u + e * w * 0.62, y1 - 0.05, d), f.at(u + e * w * 0.62, y1 - 0.05, d + 0.26), f.at(u, y1 + peak + 0.06, d + 0.26), f.at(u, y1 + peak + 0.06, d));
    if (w > 1) g.lathe(STONE, at(f, u, d + 0.14), 4, [[0.05, y1 + peak - 0.1], [w * 0.15, y1 + peak + w * 0.34], [0.01, y1 + peak + w * 0.55]], 0, false);
  };
  /** A stone railing with round holes, drawn as posts, rails and rings. */
  const railing = (f, u0, u1, y, d, { tall = 1.15, m = TRIM } = {}) => {
    if (far) { g.block(m, f, u0, u1, y - 0.35, y + tall * 0.75, d - 0.3, d); return; }
    const n = max(1, round((u1 - u0) / 1.3)), w = (u1 - u0) / n;
    g.block(m, f, u0, u1, y - 0.35, y, d - 0.35, d + 0.12); g.block(m, f, u0, u1, y + tall - 0.16, y + tall, d - 0.2, d);
    for (let i = 0; i <= n; i++) g.pane(m, f, u0 + w * i - 0.08, u0 + w * i + 0.08, y, y + tall - 0.16, d - 0.08);
    for (let i = 0; i < n; i++) g.hoop(m, f, [u0 + w * (i + 0.5), y + (tall - 0.16) / 2], [[w * 0.43, d - 0.1], [w * 0.28, d - 0.1]], 6);
  };
  /** A buttress in stages along a side: [top, meters out] from the ground. Each stage has niches, a sloping stone, and a pinnacle where it steps back. */
  const buttress = (f, u, wide, y0, stages, { pins = true, panels = true, m } = {}) => {
    let y = y0;
    stages.forEach(([top, out], i) => {
      const next = stages[i + 1]?.[1] ?? 0, step = out - next;
      g.block(m ?? some(), f, u - wide / 2, u + wide / 2, y, top, -0.05, out); if (!far) g.block(TRIM, f, u - wide / 2 - 0.12, u + wide / 2 + 0.12, top - 0.35, top, 0, out + 0.14);
      if (panels) { const from = max(y, 0.6) + 0.8, tall = top - from; if (tall > 3) { if (tall > 11) { niche(f, u, wide * 0.72, from, mix(from, top, 0.42), out); niche(f, u, wide * 0.72, mix(from, top, 0.58), top - wide, out, { peak: 0 }); } else niche(f, u, wide * 0.72, from, top - wide * 0.95, out, { peak: 0 }); } }
      if (pins && step > 0.7) { const r = min(wide * 0.3, step * 0.36); pinnacle(at(f, u, next + step * 0.55), r, top, top + r * 11, {}); }
      y = top;
    });
  };
  /** A flying buttress from [across, height] on a pier up to a wall: an arch below, a sloping rail above, and a row of rings between them. */
  const flyer = (from, to, [y0, y1], drop, thick = 0.62) => {
    const up = [0, 1, 0], a = (t) => xyz([mix(from[0], to[0], t), mix(from[1], to[1], t)], 0), top = (t) => mix(y0, y1, t), low = (t) => mix(y0, y1, t) - 2 - drop * (1 - sin((max(0.02, t) * PI) / 2)) ** 1.15, n = far ? 2 : 8, t3 = unit(plus(a(1), a(0), -1)), across = [-t3[2] * thick * 0.5, 0, t3[0] * thick * 0.5];
    for (let i = 0; i < n; i++) {
      const p = i / n, q = (i + 1) / n, A = [plus(a(p), up, low(p)), plus(a(q), up, low(q)), plus(a(q), up, low(q) + 0.62), plus(a(p), up, low(p) + 0.62)];
      for (const e of [-1, 1]) s.quad(STONE, ...(e < 0 ? A : [...A].reverse()).map((v) => plus(v, across, e)));
      s.quad(SOOT, plus(A[0], across, -1), plus(A[0], across), plus(A[1], across), plus(A[1], across, -1)); s.quad(STONE, plus(A[3], across, -1), plus(A[2], across, -1), plus(A[2], across), plus(A[3], across));
    }
    if (far) { for (const e of [-1, 1]) for (const [p, q] of [[0, 1]]) { const A = [plus(a(p), up, top(p) - 1.3), plus(a(q), up, top(q) - 1.3), plus(a(q), up, top(q)), plus(a(p), up, top(p))].map((v) => plus(v, across, e)); s.quad(TRIM, ...(e < 0 ? A : A.reverse())); } s.quad(TRIM, plus(plus(a(0), up, y0), across, -1), plus(plus(a(1), up, y1), across, -1), plus(plus(a(1), up, y1), across), plus(plus(a(0), up, y0), across)); return; }
    // The wall between arch and rail is solid near the pier, where the arch drops away.
    for (const e of [-1, 1]) { const list = [0, 0.11, 0.22, 0.33]; for (let i = 0; i < 3; i++) { const [p, q] = [list[i], list[i + 1]]; s.quad(STONE, ...[plus(a(p), up, low(p) + 0.6), plus(a(q), up, low(q) + 0.6), plus(a(q), up, top(q) - 1.35), plus(a(p), up, top(p) - 1.35)].map((v) => plus(v, across, e * 0.92))); } }
    s.bar(TRIM, plus(a(0), up, y0 - 0.12), plus(a(1), up, y1 - 0.12), thick + 0.1, 0.3); s.bar(TRIM, plus(a(0), up, y0 - 1.35), plus(a(1), up, y1 - 1.35), thick * 0.8, 0.2);
    const long = hypot(to[0] - from[0], to[1] - from[1]), m = max(2, round(long / 1.05));
    for (let i = 0; i < m; i++) { const c = plus(a((i + 0.5) / m), up, top((i + 0.5) / m) - 0.74), spot = (q, j, e) => { const b = (j / 7) * 2 * PI; return plus(plus(plus(c, t3, q * cos(b)), up, q * sin(b)), across, e); }; for (let j = 0; j < 7; j++) { for (const e of [-0.45, 0.45]) s.quad(TRIM, spot(0.5, j, e), spot(0.5, j + 1, e), spot(0.31, j + 1, e), spot(0.31, j, e)); } }
    for (let i = 0; i < m; i++) leaf(STONE, plus(a((i + 0.5) / m), up, top((i + 0.5) / m)), [-t3[0], 0, -t3[2]], 0.3);
  };
  /** A pier with niches on its sides, a sloping cap and a group of pinnacles. */
  const pier = (c, [a, b], angle, y0, y1, tip, { small = true, m = some() } = {}) => {
    const C = cos(angle), S = sin(angle), at2 = (x, y) => [c[0] + x * C - y * S, c[1] + x * S + y * C], plan = [at2(-a, -b), at2(a, -b), at2(a, b), at2(-a, b)];
    s.skin(m, [y0, y1].map((y) => plan.map((p) => xyz(p, y)))); if (!far) g.ledge(TRIM, plan, [[0, y1 - 0.5], [0.16, y1 - 0.35], [0.16, y1], [0, y1 + 0.02]]);
    for (const f of sides(plan)) { const w = f.long * 0.7; for (let y = y0 + 1; y + 3 < y1; y += 7.4) niche(f, 0, w, y, min(y + 5, y1 - 1.1), 0, { peak: y + 7 < y1 ? w * 0.9 : 0 }); }
    const r = min(a, b) * 0.52; pinnacle(at2(0, 0), r, y1, tip, { shaft: 0.4 });
    if (small) for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pinnacle(at2(i * (a - 0.28), j * (b - 0.28)), 0.26, y1, mix(y1, tip, 0.55), { bare: true });
  };
  /** A roof of a single bay between two flying buttresses: a ridge from the high wall outward, hipped at its end. */
  const tent = (A, B, C, D, y0, y1, back = 0.12, end = 0.62) => {
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], n = mid(A, B), o = mid(D, C), r0 = xyz([mix(n[0], o[0], back), mix(n[1], o[1], back)], y1), r1 = xyz([mix(n[0], o[0], end), mix(n[1], o[1], end)], y1), [a, b, c, d] = [A, B, C, D].map((p) => xyz(p, y0));
    s.quad(ROOF, b, c, r1, r0); s.quad(ROOF, d, a, r0, r1); s.tri(ROOF, c, d, r1); s.tri(ROOF, a, b, r0); if (!far) { s.bar(LEAD, r0, r1, 0.22); flower(LEAD, [r1[0], -r1[2]], y1, 1.3, 0.35); }
  };
  /** Glass wall of the high church between two shafts, with its gable and railing. */
  const high = (a, b, { w = 0.72, lights = 4, pin = true } = {}) => {
    const f = side(a, b), W = f.long * w;
    g.wall(DARK, f, -f.long / 2, f.long / 2, AISLE, 26, 0, []); for (let i = 0, n = far ? 0 : max(3, round(W / 0.95)); i < n; i++) g.face(GLASS, f, g.arched(-W / 2 + (W * (i + 0.5)) / n, (W / n) * 0.68, 21.4, 25.4, 0.7, 4), 0.05);
    pierced(WALL, f, -f.long / 2, f.long / 2, 26, EAVES, 0, [{ u: 0, w: W, y0: 26.4, y1: 43.6, rise: W * 0.98, lights, gable: [W + 1.1, 42.2 - W * 0.12, 51.2] }]);
    railing(f, -f.long / 2, f.long / 2, EAVES, 0.5);
    if (pin) shaft(at(f, -f.long / 2, 0.55), f);
  };
  /** The shaft between two high windows, with its pinnacle in front of the roof. */
  const shaft = (c, f) => { const a = Math.atan2(f.out[1], f.out[0]); pier(c, [0.85, 0.62], a, AISLE, EAVES + 1.2, 55.8, { small: false, m: STONE }); };

  // The high church: nave, choir and transept, each a list of bays. They leave out the crossing.
  const NAVE = [-56, -46.6, -38.9, -31.2, -23.4, -15.6, -HALF], CHOIR = [HALF, 15, 22.5, 30, 37.6], WINGS = [HALF, 15.2, 22.8, 30.4, 38];
  for (const list of [NAVE, CHOIR]) for (let i = 0; i + 1 < list.length; i++) { const [a, b] = [list[i], list[i + 1]]; high([a, -HALF], [b, -HALF], { pin: i > 0 }); high([b, HALF], [a, HALF], { pin: i + 2 < list.length }); }
  for (let i = 0; i + 1 < WINGS.length; i++) { const [a, b] = [WINGS[i], WINGS[i + 1]]; for (const e of [-1, 1]) { const y = e < 0 ? [-b, -a] : [a, b]; high([HALF, y[0]], [HALF, y[1]], { pin: e < 0 ? i + 2 < WINGS.length : i > 0 }); high([-HALF, y[1]], [-HALF, y[0]], { pin: e < 0 ? i > 0 : i + 2 < WINGS.length }); } }
  for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pier([i * (HALF + 0.3), j * (HALF + 0.3)], [1.1, 1.1], 0, AISLE, EAVES + 1.4, 57.5, { small: true, m: STONE });

  // The roofs of the high church. The long one ends in a cone over the apse.
  const APSE = [39.3, 0], R = 7.8, slope = (a, b, c, d) => s.quad(ROOF, a, b, c, d), W = HALF - 0.35, y = EAVES - 0.1;
  slope([-57, y, W], [APSE[0], y, W], [APSE[0], RIDGE, 0], [-57, RIDGE, 0]); slope([APSE[0], y, -W], [-57, y, -W], [-57, RIDGE, 0], [APSE[0], RIDGE, 0]);
  for (const e of [-1, 1]) { const z = -e * 38; slope(...(e < 0 ? [[W, y, 0], [W, y, z], [0, RIDGE, z], [0, RIDGE, 0]] : [[W, y, z], [W, y, 0], [0, RIDGE, 0], [0, RIDGE, z]])); slope(...(e < 0 ? [[-W, y, z], [-W, y, 0], [0, RIDGE, 0], [0, RIDGE, z]] : [[-W, y, 0], [-W, y, z], [0, RIDGE, z], [0, RIDGE, 0]])); }
  const ANG = Array.from({ length: 8 }, (_, i) => ((-90 + (i * 180) / 7) * PI) / 180), ring = (r) => ANG.map((a) => [APSE[0] + r * cos(a), APSE[1] + r * sin(a)]), wallR = ring(R);
  for (let i = 0; i < 7; i++) { const [a, b] = [ring(R - 0.35)[i], ring(R - 0.35)[i + 1]]; s.tri(ROOF, xyz(a, y), xyz(b, y), xyz(APSE, RIDGE)); high(wallR[i], wallR[i + 1], { w: 0.76, lights: 2, pin: i > 0 }); }
  // A crest of leaves with gilt tips runs along every ridge, and small dormers sit in the roofs.
  const crest = (a, b) => { if (far) { s.bar(CREST, xyz(a, RIDGE + 0.6), xyz(b, RIDGE + 0.6), 0.2, 1.1); return; } const long = hypot(b[0] - a[0], b[1] - a[1]), n = round(long / 1.25), p = (t, h) => xyz([mix(a[0], b[0], t), mix(a[1], b[1], t)], h); s.bar(CREST, p(0, RIDGE + 0.12), p(1, RIDGE + 0.12), 0.3); s.bar(CREST, p(0, RIDGE + 0.75), p(1, RIDGE + 0.75), 0.1); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; for (const [q, w, y, z] of [[0, 0, 0.1, 1.25], [-0.4, 0.4, 0.2, 0.72], [0.4, -0.4, 0.2, 0.72]]) s.quad(CREST, p(t + (q - 0.05) / n, RIDGE + y), p(t + (q + 0.05) / n, RIDGE + y), p(t + (w + 0.05) / n, RIDGE + z), p(t + (w - 0.05) / n, RIDGE + z)); g.lathe(GILT, [mix(a[0], b[0], t), mix(a[1], b[1], t)], 4, [[0.12, RIDGE + 1.2], [0.02, RIDGE + 1.65]], 0, false); } };
  crest([-56, 0], [-5, 0]); crest([5, 0], [APSE[0], 0]); crest([0, -38], [0, -5]); crest([0, 5], [0, 38]);
  g.turned(CREST, ...APSE, [[0.35, RIDGE], [0.2, RIDGE + 3]], 6); g.turned(GILT, ...APSE, [[0.02, RIDGE + 2.8], [0.5, RIDGE + 3.4], [0.02, RIDGE + 4]], 8); s.bar(GILT, xyz(APSE, RIDGE + 4), xyz(APSE, RIDGE + 7), 0.16); s.bar(GILT, xyz([APSE[0], -0.8], RIDGE + 5.8), xyz([APSE[0], 0.8], RIDGE + 5.8), 0.16);
  const dormer = (p, out) => { if (far) return; const t = [-out[1], out[0]], q = (k, d, h) => xyz([p[0] + t[0] * k + out[0] * d, p[1] + t[1] * k + out[1] * d], h); const h = p[2]; s.tri(DEEP, q(-0.28, 0.35, h), q(0.28, 0.35, h), q(0, 0.35, h + 0.75)); s.tri(LEAD, q(0.28, 0.35, h), q(0, -0.6, h + 0.75), q(0, 0.35, h + 0.75)); s.tri(LEAD, q(-0.28, 0.35, h), q(0, 0.35, h + 0.75), q(0, -0.6, h + 0.75)); };
  for (const [h, off] of [[49.5, 0], [54.5, 2]]) { const d = W * (1 - (h - EAVES) / (RIDGE - EAVES)); for (let u = -53 + off; u < 38; u += 3.9) if (abs(u) > HALF + 1) for (const e of [-1, 1]) dormer([u, e * d, h], [0, e]); for (let v = 10 + off; v < 36; v += 3.9) for (const e of [-1, 1]) for (const i of [-1, 1]) dormer([i * d, e * v, h], [i, 0]); }

  // The aisles of nave and choir: outer walls with a window in every bay, buttresses, tents of lead, piers and flying buttresses.
  const aisles = (list, first, last) => {
    for (let i = 0; i + 1 < list.length; i++) for (const e of [-1, 1]) {
      const [a, b] = [list[i], list[i + 1]], f = e < 0 ? side([a, -OUTER], [b, -OUTER]) : side([b, OUTER], [a, OUTER]), w = min(4.7, f.long * 0.62);
      pierced(some(), f, -f.long / 2, f.long / 2, FOOT, AISLE, 0, [{ u: 0, w, y0: 5, y1: 17.6, rise: w * 0.92, lights: w > 4 ? 4 : 2 }]);
      g.mould(DARK, f, -f.long / 2, f.long / 2, [[0.5, FOOT], [0.5, 1.4], [0.12, 2.1], [0, 2.1]]); railing(f, -f.long / 2, f.long / 2, AISLE, 0.35);
      const v0 = e * (HALF + 0.6), v1 = e * (OUTER - 0.9);
      if (e < 0) tent([b, v0], [a, v0], [a, v1], [b, v1], AISLE + 0.2, 25.6); else tent([a, v0], [b, v0], [b, v1], [a, v1], AISLE + 0.2, 25.6);
    }
    for (const u of list.slice(first, last)) for (const e of [-1, 1]) {
      const f = e < 0 ? side([u - 1.1, -OUTER], [u + 1.1, -OUTER]) : side([u + 1.1, OUTER], [u - 1.1, OUTER]);
      buttress(f, 0, 2.3, FOOT, [[1.9, 4.1], [AISLE - 0.4, 3.7]], { pins: false });
      pier([u, e * 26.1], [0.95, 1.05], 0, AISLE - 0.6, 34.4, 41.4, { small: false }); pier([u, e * 23.3], [1.05, 1.75], 0, AISLE, 38.6, 46.4); pier([u, e * 15.4], [1.1, 1.7], 0, AISLE, 42.8, 50.6);
      flyer([u, e * 13.8], [u, e * (HALF + 0.5)], [40.2, 44.6], 6.6); flyer([u, e * 13.8], [u, e * (HALF + 0.5)], [33.2, 37.2], 5.2); flyer([u, e * 21.7], [u, e * 17], [35.8, 39], 4); flyer([u, e * 21.7], [u, e * 17], [28.6, 32], 3.4);
    }
  };
  aisles([-55.4, -46.6, -38.9, -31.2, -23.4, -15.6], 1, 5); aisles([15, 22.5, 30, 37.6], 1, 4);

  // The transept: three aisles each way, ending in the great fronts to the north and south.
  const WING = 15.6, FRONT = 38.3;
  for (const e of [-1, 1]) {
    const bays = [OUTER, 30.4, FRONT];
    for (let i = 0; i < 2; i++) for (const w of [-1, 1]) {
      const [a, b] = [bays[i], bays[i + 1]].map((v) => v * e), lo = min(a, b), hi = max(a, b), f = w > 0 ? side([WING + 1.2, lo], [WING + 1.2, hi]) : side([-WING - 1.2, hi], [-WING - 1.2, lo]);
      pierced(some(), f, -f.long / 2, f.long / 2, FOOT, AISLE, 0, [{ u: 0, w: 4, y0: 5, y1: 17.6, lights: 2 }]); railing(f, -f.long / 2, f.long / 2, AISLE, 0.35); g.mould(DARK, f, -f.long / 2, f.long / 2, [[0.5, FOOT], [0.5, 1.4], [0.12, 2.1], [0, 2.1]]);
    }
    const tents = [HALF + 0.8, 15.2, 22.8, 30.4, FRONT - 1];
    for (let i = 0; i < 4; i++) for (const w of [-1, 1]) { const u0 = w * (HALF + 0.6), u1 = w * (WING + 0.6), a = e * tents[i], b = e * tents[i + 1], q = [[u0, a], [u0, b], [u1, b], [u1, a]]; tent(...(w * e > 0 ? [q[1], q[0], q[3], q[2]] : q), AISLE + 0.2, 25.4, 0.12, 0.7); }
    for (const v of [22.8, 30.4]) for (const w of [-1, 1]) {
      if (v > OUTER) { const f = w > 0 ? side([WING + 1.2, e * v - 1.1], [WING + 1.2, e * v + 1.1]) : side([-WING - 1.2, e * v + 1.1], [-WING - 1.2, e * v - 1.1]); buttress(f, 0, 2.3, FOOT, [[1.9, 3.9], [AISLE - 0.4, 3.5]], { pins: false }); pier([w * 19, e * v], [1.3, 1], 0, AISLE - 0.6, 34.4, 41.4, { small: false }); }
      pier([w * 16, e * v], [1.7, 1.1], 0, AISLE, 42.8, 50.6);
      flyer([w * 14.4, e * v], [w * (HALF + 0.5), e * v], [40.2, 44.6], 6.6); flyer([w * 14.4, e * v], [w * (HALF + 0.5), e * v], [33.2, 37.2], 5.2);
    }
    // Where the aisles of nave, choir and transept meet stands one more pier, tied to both high walls.
    for (const w of [-1, 1]) { pier([w * 15.3, e * 15.3], [1.35, 1.35], 0, AISLE, 42.8, 51); for (const y of [[[40.2, 44.6], 6.6], [[33.2, 37.2], 5.2]]) { flyer([w * 15.3, e * 14], [w * 15.3, e * (HALF + 0.5)], ...y); flyer([w * 14, e * 15.3], [w * (HALF + 0.5), e * 15.3], ...y); } }

    // The front itself.
    const f = e < 0 ? side([-WING - 1.2, -FRONT], [WING + 1.2, -FRONT]) : side([WING + 1.2, FRONT], [-WING - 1.2, FRONT]), mid = 5.9;
    portal(f, 0, 6.6, 11.4, 0, 20.6, e < 0); for (const w of [-1, 1]) portal(f, w * 12.3, 3.5, 7.6, 0, 15.4, false);
    g.wall(some(), f, -HALF, HALF, 11.6, AISLE, 0, []); for (const w of [-1, 1]) { g.wall(WALL, f, min(w * HALF, w * 16.8), max(w * HALF, w * 16.8), 7.8, AISLE, 0, []); for (const u of [10, 12.3, 14.6]) niche(f, w * u, 1.5, 15.6, 18.6, 0, { peak: 0 }); }
    for (const [a, b] of [[-8.4, -5.2], [5.2, 8.4], [-10.4, -8], [8, 10.4], [14.2, 16.8], [-16.8, -14.2]]) g.wall(DARK, f, a, b, FOOT, 11.8, 0, []); for (let i = 0; i < 9; i++) niche(f, -6 + i * 1.5, 1.2, 14.4, 18.8, 0, { peak: 0, pair: false });
    railing(f, -16.8, 16.8, AISLE, 0.5);
    // A glazed gallery, the great window with its gable, and a second gable that hides the roof.
    g.wall(DARK, f, -HALF, HALF, AISLE, 26, 0, []); for (let i = 0; i < 8; i++) { const u = -4.9 + i * 1.4; g.face(GLASS, f, g.arched(u, 1.05, 21.4, 25.2, 0.9, 5), 0.05); g.block(TRIM, f, u - 0.68, u - 0.56, 21.2, 25.4, 0, 0.25); } railing(f, -mid, mid, 26, 0.45);
    pierced(WALL, f, -HALF, HALF, 26, 47.6, 0, [{ u: 0, w: 9.6, y0: 27.4, y1: 43.8, rise: 8.6, lights: 6, gable: [11.6, 42.2, 57] }], { deep: 1.7 });
    railing(f, -HALF, HALF, 47.6, 0.4);
    const top = [[-HALF, 47.6], [HALF, 47.6], [0, 65.3]]; g.slab(DARK, f, top, -1.2, 0); for (const [u, h] of [[-5, 51.4], [-3.4, 55], [3.4, 55], [5, 51.4], [-1.8, 58.6], [1.8, 58.6], [0, 62.2]]) niche(f, u, 1.35, 48.4, h - 0.6, 0, { peak: 0 });
    const right = unit(plus(f.at(1, 0), f.at(0, 0), -1)); for (const w of [-1, 1]) { s.bar(TRIM, f.at(w * HALF, 47.6, -0.4), f.at(0, 65.4, -0.4), 1.2, 0.5); leaves(STONE, f.at(w * HALF, 47.8, -0.4), f.at(0, 65.6, -0.4), right.map((v) => v * w), 0.95, 1.55); }
    flower(STONE, at(f, 0, -0.5), 65, TOPS.transept - 65, 1.35);
    // Open galleries over the side doors.
    for (const w of [-1, 1]) { const a = min(w * HALF, w * 15.4), b = max(w * HALF, w * 15.4); for (let i = 0; i <= 5; i++) g.block(TRIM, f, mix(a, b, i / 5) - 0.16, mix(a, b, i / 5) + 0.16, AISLE, 24.8, -0.5, 0); g.block(TRIM, f, a, b, 24.6, 25.6, -0.55, 0); for (let i = 0; i < 5; i++) { const c = mix(a, b, (i + 0.5) / 5); let last; for (let j = 0; j <= 6; j++) { const [x, y] = bow(0.62, 0.95, j / 6), p = f.at(c + x, 23.7 + y, -0.2); if (last) s.bar(TRIM, last, p, 0.16, 0.3); last = p; } } railing(f, a, b, 25.6, -0.05);
      flyer(at(f, w * 15.4, -0.8), at(f, w * (HALF + 0.9), -0.8), [40.2, 44.6], 6.6); flyer(at(f, w * 15.4, -0.8), at(f, w * (HALF + 0.9), -0.8), [33.2, 37.2], 5.2);
      buttress(f, w * 9, 3, FOOT, [[AISLE - 0.4, 3.5], [27.6, 2.2], [42, 1.6], [48, 1.1]], {}); pier(at(f, w * 9, -0.3), [1.5, 1.5], 0, 46, 54.6, 66.8, { m: STONE });
      buttress(f, w * 16.3, 3, FOOT, [[AISLE - 0.4, 3.4], [28, 2.2]], {}); pier(at(f, w * 16.4, -0.7), [1.6, 1.6], 0, AISLE, 42.6, 51.5);
      const h = w * e > 0 ? side([w * 16.8, w > 0 ? e * 36.2 - 1.4 : e * 36.2 + 1.4], [w * 16.8, w > 0 ? e * 36.2 + 1.4 : e * 36.2 - 1.4]) : side([w * 16.8, w > 0 ? e * 36.2 - 1.4 : e * 36.2 + 1.4], [w * 16.8, w > 0 ? e * 36.2 + 1.4 : e * 36.2 - 1.4]); buttress(h, 0, 2.8, FOOT, [[AISLE - 0.4, 3.1], [30, 1.9]], {}); }
  }
  /** A deep pointed doorway with stepped arches, statues beside it and a gable above. */
  function portal(f, u, wide, tall, y0, top, bright, { step = 0.42, deep = 5, span = wide + 4 } = {}) {
    const rings = [0, 1, 2, 3, 4].map((i) => ({ w: wide + 2 * step * (4 - i), h: tall + step * 1.3 * (4 - i), d: 2.2 - (i * deep) / 7 }));
    const plan = (q) => g.arched(u, q.w, y0, y0 + q.h, q.w * 0.92), foot = FOOT;
    const face = plan(rings[0]), W2 = span / 2, H = y0 + rings[0].h + 0.2;
    if (far) { g.block(STONE, f, u - W2, u + W2, foot, H, 0, 2.2); g.face(SOOT, f, g.arched(u, rings[1].w, y0, y0 + rings[1].h, rings[1].w * 0.92, 4), 2.32); g.face(bright ? "stone #b39d6c" : TRIM, f, g.arched(u, wide, y0 + tall * 0.42, y0 + tall, wide * 0.9, 4), 2.44); g.pane(DOOR, f, u - wide / 2, u + wide / 2, y0, y0 + tall * 0.4, 2.44); gable(f, u, rings[0].w + 1.4, y0 + tall * 0.94, top, 2.25, 2.75, { back: DARK }); return; }
    // The wall around the outermost arch.
    g.block(STONE, f, u - W2, u - rings[0].w / 2, foot, H, 0, 2.2); g.block(STONE, f, u + rings[0].w / 2, u + W2, foot, H, 0, 2.2); g.block(STONE, f, u - rings[0].w / 2, u + rings[0].w / 2, foot, y0, -3, 2.2);
    for (let i = 2; i + 1 < face.length; i++) s.quad(STONE, f.at(...face[i + 1], 2.2), f.at(...face[i], 2.2), f.at(face[i][0], H, 2.2), f.at(face[i + 1][0], H, 2.2)); g.block(TRIM, f, u - W2, u + W2, H, H + 0.3, 0, 2.3);
    for (let i = 0; i < 5; i++) { const A = plan(rings[i]), B = rings[i + 1] ? plan(rings[i + 1]) : null, d = rings[i].d, e = rings[i + 1]?.d ?? d - 0.6; for (let j = 1; j < A.length; j++) { const n = (j + 1) % A.length; s.quad(i % 2 ? SOOT : STONE, f.at(...A[j], d), f.at(...A[n], d), f.at(...A[n], e), f.at(...A[j], e)); if (B) s.quad(TRIM, f.at(...A[j], e), f.at(...A[n], e), f.at(...B[n], e), f.at(...B[j], e)); }
      for (const w of [-1, 1]) if (i < 4) { const v = u + w * (rings[i].w / 2 - step / 2), [x, z] = at(f, v, e + 0.22); g.turned(TRIM, x, z, [[0.2, y0], [0.2, y0 + 2]], 5); g.turned("stone #a99c84", x, z, [[0.17, y0 + 2], [0.26, y0 + 2.7], [0.24, y0 + 3.6], [0.1, y0 + 3.95], [0.16, y0 + 4.2], [0.02, y0 + 4.45]], 6); } }
    const last = rings[4], d = last.d - 0.6, lintel = y0 + tall * 0.42; g.face(bright ? "stone #b39d6c" : TRIM, f, g.arched(u, last.w, lintel, y0 + last.h, last.w * 0.92), d); g.block(TRIM, f, u - last.w / 2, u + last.w / 2, lintel - 0.25, lintel, d, d + 0.25);
    for (let r = 1; r < 4; r++) g.block(STONE, f, u - last.w / 2 * (1.05 - r * 0.24), u + last.w / 2 * (1.05 - r * 0.24), mix(lintel, y0 + last.h, r * 0.22) - 0.08, mix(lintel, y0 + last.h, r * 0.22) + 0.08, d, d + 0.2);
    g.pane(DOOR, f, u - last.w / 2, u + last.w / 2, y0, lintel - 0.25, d); if (wide > 4) g.block(TRIM, f, u - 0.28, u + 0.28, y0, lintel - 0.25, d, d + 0.4);
    gable(f, u, rings[0].w + 1.4, y0 + tall * 0.94, top, 2.25, 2.75, { back: DARK });
    for (const w of [-1, 1]) pinnacle(at(f, u + w * (W2 - 0.5), 1.9), 0.42, H, H + (top - H) * 0.75, {});
  }

  // The choir's end: seven chapels around the apse, the walls between them grown into tall piers, and two rows of flying buttresses.
  const chapels = Array.from({ length: 7 }, (_, i) => ((i - 3) * 180) / 7), reach = 19.4, apo = 4.95;
  for (const deg of chapels) {
    const a = (deg * PI) / 180, c = [APSE[0] + reach * cos(a), APSE[1] + reach * sin(a)], plan = ngon(c, apo, 8, deg), faces = sides(plan);
    for (const i of [6, 7, 0, 1, 2]) {
      const f = faces[i], edge = i === 6 || i === 2; if (edge) { g.wall(DARK, f, -f.long / 2, f.long / 2, FOOT, AISLE, 0, []); continue; }
      pierced(some(), f, -f.long / 2, f.long / 2, FOOT, AISLE, 0, [{ u: 0, w: 2.6, y0: 5.2, y1: 17.8, rise: 2.7, lights: 2 }], { deep: 0.9 }); railing(f, -f.long / 2, f.long / 2, AISLE, 0.3); g.mould(DARK, f, -f.long / 2, f.long / 2, [[0.4, FOOT], [0.4, 1.4], [0.1, 2.1], [0, 2.1]]);
    }
    for (const i of [0, 1]) for (const w of [-1, 1]) { const k = i === 0 ? (w < 0 ? plan[0] : plan[1]) : w < 0 ? plan[7] : plan[2], q = Math.atan2(k[1] - c[1], k[0] - c[0]), t = [-sin(q), cos(q)], f = side([k[0] - t[0] * 0.55, k[1] - t[1] * 0.55], [k[0] + t[0] * 0.55, k[1] + t[1] * 0.55]); buttress(f, 0, 1.15, FOOT, [[1.9, 2], [12, 1.7], [AISLE, 1.2]], { pins: false }); pinnacle(at(f, 0, 0.55), 0.5, AISLE, 27.6); }
    // A tent of lead with eight sides over the chapel, and a lower roof back to the high wall.
    const rim = grow(plan, -0.5); rim.forEach((p, i) => s.tri(ROOF, xyz(p, AISLE + 0.2), xyz(rim[(i + 1) % 8], AISLE + 0.2), xyz(c, 26.4))); flower(LEAD, c, 26.2, 1.6, 0.4);
    const L = a - PI / 14, Q = a + PI / 14, on = (r, q) => [APSE[0] + r * cos(q), APSE[1] + r * sin(q)]; tent(on(R + 0.4, Q), on(R + 0.4, L), on(17, L), on(17, Q), AISLE + 0.1, 25.2, 0.05, 0.75);
  }
  ANG.forEach((a, i) => {
    if (i === 0 || i === 7) return;
    const on = (r) => [APSE[0] + r * cos(a), APSE[1] + r * sin(a)];
    pier(on(21), [2.1, 0.85], a, FOOT, 34.6, 42, { small: false }); pier(on(18.6), [1.1, 0.95], a, AISLE, 38.6, 46.4); pier(on(13.6), [1.3, 0.8], a, AISLE, 42.8, 50.6);
    flyer(on(12.4), on(R + 0.5), [40.2, 44.4], 6); flyer(on(12.4), on(R + 0.5), [33.2, 37], 4.8); flyer(on(17.6), on(14.9), [36.4, 38.6], 3); flyer(on(17.6), on(14.9), [29.2, 31.6], 2.6);
  });

  // The crossing tower: a lead lantern with eight angels under a slim spire.
  { const n = 8, turn = 0, c = [0, 0], lead = LEAD, faces = sides(ngon(c, 4.15, n, turn)), long = faces[0].long;
    g.lathe(lead, c, n, [[4.15, 46], [4.15, 66], [4.7, 66.3], [4.7, 66.6], [4.2, 66.7]], turn);
    for (const f of faces) { for (const h of [[56.4, 60.6], [61.4, 65.2]]) for (const u of [-0.95, 0, 0.95]) g.face(h[0] > 60 ? LOUVER : "lead #6d6e70", f, g.arched(u, 0.66, ...h, 0.5, 4), 0.05);
      for (const u of [-1.42, -0.48, 0.48, 1.42]) g.block(PALE, f, u - 0.1, u + 0.1, 56, 65.8, 0, 0.18); railing(f, -long / 2, long / 2, 66.7, 0.1, { m: PALE, tall: 1.4 });
      // Open arches between the posts.
      const w = long - 0.9; for (let i = 0; i < 10; i++) { const p = [i, i + 1].map((q) => { const [x, y] = bow(w / 2, w * 0.95, q / 10); return [x, 73.6 + y]; }); for (const d of [-0.05, -0.6]) s.quad(PALE, f.at(...p[0], d), f.at(...p[1], d), f.at(p[1][0], 77.4, d), f.at(p[0][0], 77.4, d)); s.quad(lead, f.at(...p[0], -0.6), f.at(...p[1], -0.6), f.at(...p[1], -0.05), f.at(...p[0], -0.05)); }
      s.tri(PALE, f.at(-w / 2, 76.8, 0.1), f.at(w / 2, 76.8, 0.1), f.at(0, 79.6, -0.5)); }
    ngon(c, 4.0, n, turn).forEach((p) => { const a = Math.atan2(p[1], p[0]); g.lathe(lead, p, 4, [[0.42, 66], [0.42, 77.4]], (a * 180) / PI);
      // An angel on each post, with its wings spread.
      const o = [p[0] * 1.07, p[1] * 1.07], t = [-sin(a), cos(a)]; g.turned(PALE, ...o, [[0.18, 74.2], [0.42, 74.6], [0.34, 76.2], [0.42, 77.3], [0.14, 77.75], [0.27, 78.05], [0.2, 78.4], [0.02, 78.55]], 7);
      for (const w of [-1, 1]) { const q = (k, d, h) => xyz([o[0] + t[0] * w * k + cos(a) * d, o[1] + t[1] * w * k + sin(a) * d], h); s.quad(lead, q(0.2, -0.1, 77.5), q(1.15, -0.25, 78.5), q(1.35, -0.3, 77.6), q(0.45, -0.1, 75)); } });
    g.lathe(PALE, c, n, [[4.3, 77.3], [4.3, 77.7], [2.62, 79.2], [2.55, 79.3]], turn, false); const at0 = 79.2, tip = 103.6, r = (h) => mix(2.5, 0.42, (h - at0) / (tip - at0));
    g.lathe(lead, c, n, [[2.5, at0], [0.42, tip]], turn, false); g.lathe("lead #6d6e70", c, n, [[3.9, 77.4], [0.2, 77.45]], turn, false);
    // Rows of small hoods climb the spire.
    let h = 82.2, gap = 2.95; while (h < 101.5) { for (const f of sides(ngon(c, r(h), n, turn))) { const w = f.long * 0.92, tall = min(1, w * 0.7), q = r(h) - r(h + tall); s.tri(PALE, f.at(-w / 2, h, 0.06), f.at(0, h - 0.05, 0.42 * w), f.at(0, h + tall, -q)); s.tri(PALE, f.at(0, h - 0.05, 0.42 * w), f.at(w / 2, h, 0.06), f.at(0, h + tall, -q)); s.tri("lead #55565a", f.at(-w / 2, h, 0.05), f.at(w / 2, h, 0.05), f.at(0, h - 0.06, 0.4 * w)); } h += gap; gap *= 0.945; }
    g.lathe(GREEN, c, n, [[0.6, tip], [0.62, tip + 0.25], [0.3, tip + 0.5], [0.22, tip + 2.1]], turn, false); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { s.bar(GREEN, xyz(c, tip + 2.3), xyz([i, j], tip + 2.35), 0.32); leaf(GREEN, xyz([i * 0.8, j * 0.8], tip + 2.4), [i, 0, -j], 0.4); }
    g.turned(GREEN, 0, 0, [[0.24, tip + 2.1], [0.1, tip + 4.7]], 6); const star = TOPS.crossing - 0.62; for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; for (const [x, z] of [[1, 0], [0, 1]]) { const p = [cos(a) * x * 0.62, star + sin(a) * 0.62, cos(a) * z * 0.62]; s.bar(GILT, [0, star, 0], p, 0.12); } } g.turned(GILT, 0, 0, [[0.02, star - 0.24], [0.24, star], [0.02, star + 0.24]], 8);
  }

  // The two west towers.
  const TU = -65.3, TV = 16.6, H = 9.3;
  const tower = (v, topY) => {
    const c = [TU, v], faces = sides(square(c, H)), hidden = v > 0 ? 0 : 2, levels = [FOOT, 20.4, 45.8, 71];
    faces.forEach((f, i) => {
      // Sides run south, east, north, west. The east side meets the nave below its roof, and one side faces the other tower.
      const inner = i === hidden, east = i === 1, from = inner ? 45.8 : east ? 20.4 : FOOT, west = i === 3;
      const near = v > 0 ? 1 : -1;
      if (from < 20) {
        const list = [-1, 1].map((e) => ({ u: e * 3.35, w: 3.9, y0: 3.4, y1: 16.2, rise: 4, lights: 2, gable: [5, 14.6, 24.6] }));
        // On the west front the bay beside the middle holds a door instead of a window.
        const door = west ? (v > 0 ? -1 : 1) : 0; pierced(some(), f, -H, H, FOOT, 20.4, 0, list.filter((o) => !door || Math.sign(o.u) !== door), { deep: 1.5 });
        if (door) portal(f, door * 3.35, 2.6, 7.4, 0, 16.8, false, { step: 0.3, span: 5.2, deep: 1.9 });
        g.mould(DARK, f, -H, H, [[0.6, FOOT], [0.6, 1.5], [0.15, 2.2], [0, 2.2]]); railing(f, -H, H, 20.4, 0.5);
      }
      if (from < 45) { pierced(some(), f, -H, H, 20.4, 45.8, 0, [-1, 1].map((e) => ({ u: e * 3.35, w: 4.1, y0: 24.6, y1: 41.4, rise: 4.2, lights: 2, gable: [5.2, 40, 50.8] })), { deep: 1.5 }); for (const e of [-1, 1]) for (const u of [-1.2, 0, 1.2]) niche(f, e * 3.35 + u, 0.95, 21.6, 23.9, 0, { peak: 0, pair: false }); }
      railing(f, -H, H, 45.8, 0.5);
      pierced(some(), f, -H, H, 45.8, 71, 0, [{ u: 0, w: 5.4, y0: 49, y1: 66.2, rise: 5.4, lights: 3, glass: LOUVER, gable: [7.4, 63.8, 75.6] }], { deep: 1.6 });
      for (const e of [-1, 1]) { niche(f, e * 4.75, 1.7, 51, 64.2, 0, { peak: 3.4 }); const p = at(f, e * 4.75, 0.45); g.turned(TRIM, ...p, [[0.3, 53.8], [0.42, 54.6], [0.36, 56.4], [0.16, 57], [0.02, 57.5]], 6); g.lathe(STONE, p, 4, [[0.5, 58.2], [0.5, 58.6], [0.02, 61.4]]); }
      railing(f, -H, H, 71, 0.5);
      if (!inner && !east) { buttress(f, 0, 1.7, FOOT, [[20.4, 2.4], [34, 1.7], [45.8, 1.3]], {}); pinnacle(at(f, 0, 0.9), 0.72, 45.8, 60); }
      else if (east) { buttress(f, 0, 1.7, 26, [[45.8, 1.3]], { pins: false }); pinnacle(at(f, 0, 0.9), 0.72, 45.8, 60); }
      // Two pairs of buttresses at the corners, thinner at every floor.
      const low = max(from, FOOT); for (const e of [-1, 1]) {
        const cut = [[AISLE, 4.6], [33, 3.8], [45.8, 3.1], [58, 2.1], [71, 1.3]].filter(([t]) => t > low + 1), slim = inner ? cut.map(([t, o]) => [t, min(o, 1.4)]) : cut;
        buttress(f, e * (H - 1.75), 3.1, low, slim, {});
        for (const [t, o] of slim) if (t < 70) for (const q of [-1.15, 1.15]) pinnacle(at(f, e * (H - 1.75) + q, o - 0.32), 0.3, t, t + 6.2, { bare: true });
      }
    });
    // Slender shafts fill the corners between the buttresses.
    for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = [c[0] + i * (H + 0.5), c[1] + j * (H + 0.5)]; for (const [a, b, r] of [[20.4, 40, 0.85], [45.8, 66, 0.8]]) if (!(j * v < 0 && a < 40)) pinnacle(p, r, a - 8, b); }
    g.lid(SOOT, square(c, H + 0.2), 71);

    // The octagon: eight tall open windows under gables, and a group of pinnacles on each corner of the square below.
    const O = 8.5, oct = ngon(c, O, 8), of = sides(oct), high8 = 97.4;
    for (const f of of) {
      const L = f.long / 2; pierced(WALL, f, -L, L, 71, 95.4, 0, [{ u: 0, w: 4.6, y0: 75, y1: 91, rise: 4.9, lights: 3, glass: null, gable: [6, 89, 102.6] }], { deep: 1.5 }); g.wall(SOOT, f, -L, L, 71, 95.4, -1.5, [{ u0: -1.95, u1: 1.95, y0: 75, y1: 90.4, deep: 0, arch: true, rise: 4.2, open: true }]);
      for (const u of [-1.4, 0, 1.4]) niche(f, u, 1, 72, 74.4, 0, { peak: 0, pair: false }); railing(f, -L, L, 95.8, 0.4, { tall: 1.4 });
    }
    oct.forEach((p) => { const a = Math.atan2(p[1] - c[1], p[0] - c[0]), q = [p[0] + 0.25 * cos(a), p[1] + 0.25 * sin(a)], deg = (a * 180) / PI; g.lathe(TRIM, q, 4, [[0.95, 71], [0.95, 84], [1.08, 84.2], [0.92, 84.6], [0.92, 96.6], [1.15, 96.9], [1.15, 97.3], [0.9, 97.4]], deg); pinnacle(q, 0.62, 97.3, 108.2, { turn: deg }); });
    for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const p = [c[0] + i * 8.35, c[1] + j * 8.35], m = STONE;
      g.lathe(some(), p, 8, [[1.5, 71], [1.5, 88], [1.62, 88.2], [1.15, 88.8], [1.15, 97.5]]); for (const f of sides(ngon(p, 1.5, 8))) { niche(f, 0, 0.9, 73, 78.4, 0, { pair: false }); niche(f, 0, 0.9, 81, 86, 0, { pair: false, peak: 1.6 }); } pinnacle(p, 0.8, 97.4, 109.9, { m });
      for (let q = 0; q < 8; q++) { const a = (q / 8) * 2 * PI, o = [p[0] + 1.75 * cos(a), p[1] + 1.75 * sin(a)], e = q % 2; pinnacle(o, 0.36, e ? 71 : 79, e ? 92 : 100.5, { shaft: 0.62, bare: Boolean(e) }); }
      for (let q = 0; q < 4; q++) { const a = ((q + 0.5) / 4) * 2 * PI; pinnacle([p[0] + 2.15 * cos(a), p[1] + 2.15 * sin(a)], 0.42, 71, 84.5, { shaft: 0.6 }); }
    }

    // The openwork spire: eight ribs with leaves, six rows of round windows, a tall pair of lights, then narrow slits, and the great flower on top.
    const y0 = high8 - 1.2, y1 = 149.6, r0 = 7.9, r1 = 0.62, rad = (h) => mix(r0, r1, (h - y0) / (y1 - y0)), corner = (i, h, more = 0) => { const a = ((i - 0.5) / 8) * 2 * PI, q = rad(h) / cos(PI / 8) + more; return xyz([c[0] + q * cos(a), c[1] + q * sin(a)], h); };
    const rows = [y0, 102.7, 108.4, 113.7, 118.6, 123.1, 127.2, 134.6];
    for (let i = 0; i < 8; i++) {
      const a = ((i - 0.5) / 8) * 2 * PI, out = [cos(a), 0, -sin(a)], n = far ? 2 : 7; for (let k = 0; k < n; k++) { const h = mix(y0, y1, k / n), e = mix(y0, y1, (k + 1) / n), w = mix(1.5, 0.52, (k + 0.5) / n) * (far ? 1.15 : 1); s.bar(STONE, corner(i, h, -0.2), corner(i, e, -0.2), w, w * 0.8); if (far) continue; s.bar(TRIM, corner(i, h, 0.22), corner(i, e, 0.22), w * 0.42, 0.4); }
      const many = 27; for (let k = 0; k < many; k++) { const t = (k + 0.6) / many, h = mix(y0, y1, t); leaf(STONE, corner(i, h, 0.3), out, mix(1.25, 0.72, t)); }
    }
    for (let i = 0; i < 8; i++) for (let k = 0; k < rows.length; k++) {
      // A leaning side of the spire, seen as a flat side with its own upright.
      const h = rows[k], e = rows[k + 1] ?? y1 - 0.5, A = corner(i, h), B = corner(i + 1, h), M = [0, 1, 2].map((q) => (A[q] + B[q]) / 2), mTop = [0, 1, 2].map((q) => (corner(i, e)[q] + corner(i + 1, e)[q]) / 2), X = unit(plus(B, A, -1)), Y = unit(plus(mTop, M, -1)), Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], long = hypot(...plus(mTop, M, -1)), f = { at: (u, y, d = 0) => plus(plus(plus(M, X, u), Y, y), Z, d) }, w0 = hypot(...plus(B, A, -1)), w1 = hypot(...plus(corner(i + 1, e), corner(i, e), -1)), thick = mix(1.35, 0.7, (h - y0) / (y1 - y0)), clear = (w0 + w1) / 2 - thick;
      if (far) { s.quad(TRIM, f.at(-w0 / 2, 0), f.at(w0 / 2, 0), f.at(w0 / 2, 0.75), f.at(-w0 / 2, 0.75)); if (k > 6) s.tri(STONE, f.at(-w1 / 2, long), f.at(0, long * 0.35), f.at(w1 / 2, long)); if (k < 6) wheel(f, [0, long / 2], min(clear / 2, long / 2), 0.1, 0.3, 6, TRIM, true); continue; }
      s.bar(TRIM, A, B, 0.5, 0.52);
      if (k < 6) { const r = min(clear / 2, long / 2 - 0.25) - 0.02; wheel(f, [0, long / 2], r, 0.18, 0.3, [6, 4, 3, 4, 6, 4][k], TRIM, true); for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) strip(TRIM, f, [p * r * 0.72, long / 2 + q * r * 0.72], [(p * mix(w0, w1, q < 0 ? 0 : 1) - p * thick) / 2, long / 2 + q * (long / 2 - 0.2)], 0.3, 0.06); }
      else if (k === 6) { s.bar(TRIM, f.at(0, 0), f.at(0, long * 0.66), 0.3); wheel(f, [0, long * 0.78], clear * 0.42, 0.15, 0.24, 3, TRIM, true); for (const p of [-1, 1]) s.bar(TRIM, f.at(p * clear * 0.25, long * 0.7), f.at(0, long * 0.62), 0.2); }
      else { wheel(f, [0, 1], clear * 0.36, 0.1, 0.2, 0); for (const p of [-1, 1]) { const u0 = (p * w0) / 2, u1 = (p * w1) / 2; s.quad(STONE, f.at(u0, 0), f.at(u0 - p * w0 * 0.3, 0), f.at(u1 - p * w1 * 0.4, long * 0.6), f.at(u1, long)); } s.tri(STONE, f.at(-w1 / 2, long), f.at(w1 / 2, long), f.at(0, long * 0.55)); }
    }
    const m = "stone #5d5447"; g.lathe(m, c, 8, [[0.75, y1 - 1], [0.95, y1 - 0.5], [0.7, y1], [0.5, y1 + 1.6], [0.75, y1 + 2], [0.42, y1 + 2.5], [0.36, y1 + 4.6], [0.55, y1 + 4.9], [0.3, y1 + 5.3], [0.3, topY - 1.1], [0.5, topY - 0.75], [0.36, topY - 0.3], [0.03, topY]]);
    for (const [h, q, wide] of [[y1 + 2, 2.15, 0.95], [y1 + 4.8, 1.5, 0.75]]) for (let k = 0; k < 8; k++) { if (far && k % 2) continue; const a = (k / 8) * 2 * PI, l = k % 2 ? q * 0.7 : q, p = xyz([c[0] + l * cos(a), c[1] + l * sin(a)], h + 0.35); s.bar(m, xyz(c, h), p, wide * 0.6, wide * 0.5); g.lathe(m, [c[0] + l * cos(a), c[1] + l * sin(a)], 4, [[0.05, h - 0.35], [wide * 0.45, h], [wide * 0.4, h + 0.55], [0.05, h + 0.95]], (a * 180) / PI); }
  };
  tower(-TV, TOPS.south); tower(TV, TOPS.north);

  // The middle of the west front, between the towers.
  { const f = side([TU - H + 0.2, TV - H], [TU - H + 0.2, -TV + H]), L = f.long / 2;
    portal(f, 0, 5.4, 11.6, 0, 26, true, { span: 12.4, deep: 6 }); g.wall(WALL, f, -L, L, 11, 20.4, 0, []); for (const e of [-1, 1]) g.wall(DARK, f, min(e * L, e * 6), max(e * L, e * 6), FOOT, 11.2, 0, []); for (const u of [-5.6, -4.2, 4.2, 5.6]) niche(f, u, 1.2, 14.6, 18.8, 0, { pair: false, peak: 1.2 }); railing(f, -L, L, 20.4, 0.5);
    pierced(WALL, f, -L, L, 20.4, 45.8, 0, [{ u: 0, w: 8.2, y0: 25.6, y1: 41.8, rise: 7.8, lights: 6, gable: [9.8, 40, 54.6] }], { deep: 1.7 }); for (let i = 0; i < 6; i++) niche(f, -3.75 + i * 1.5, 1.2, 21.4, 24.6, 0, { peak: 0 }); railing(f, -L, L, 45.8, 0.4);
    g.slab(DARK, f, [[-L, 45.8], [L, 45.8], [0, 62.8]], -1.2, 0); for (const [u, h] of [[-4.6, 49.6], [-3, 53.4], [3, 53.4], [4.6, 49.6], [-1.5, 57], [1.5, 57], [0, 60]]) niche(f, u, 1.3, 46.8, h - 0.7, 0, { peak: 0 });
    const right = unit(plus(f.at(1, 0), f.at(0, 0), -1)); for (const w of [-1, 1]) { s.bar(TRIM, f.at(w * L, 45.8, -0.4), f.at(0, 62.9, -0.4), 1.2, 0.5); leaves(STONE, f.at(w * L, 46, -0.4), f.at(0, 63.1, -0.4), right.map((v) => v * w), 0.95, 1.55); } flower(STONE, at(f, 0, -0.5), 62.6, 5, 1.35);
    slope([TU - H, y, W], [-56.9, y, W], [-56.9, RIDGE, 0], [TU - H, RIDGE, 0]); slope([-56.9, y, -W], [TU - H, y, -W], [TU - H, RIDGE, 0], [-56.9, RIDGE, 0]); crest([TU - H + 1, 0], [-56, 0]); }
  g.lid(LEAD, box(TU - H + 0.5, -56, -OUTER + 1, OUTER - 1), AISLE); g.lid(LEAD, box(-56, 41, -OUTER + 0.3, OUTER - 0.3), AISLE + 0.1); g.lid(LEAD, box(-WING - 0.9, WING + 0.9, -FRONT + 0.3, FRONT - 0.3), AISLE + 0.12); g.lid(LEAD, ngon(APSE, 19.5, 14, 0), AISLE + 0.05);
  // From far away nobody sees pieces under 0.06 square meters, such as the ends of thin bars.
  if (far) for (const [m, v] of s.sets) if (m !== GILT) s.sets.set(m, v.filter((_, i) => { const [a, b, c] = [0, 3, 6].map((j) => v.slice(i - (i % 9) + j, i - (i % 9) + j + 3)), [u, w] = [b, c].map((q) => q.map((n, j) => n - a[j])); return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) > 0.12; }));
  return g;
}

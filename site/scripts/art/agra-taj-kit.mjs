// Tools for Mughal buildings: four-centered arches, vaulted niches, kiosks with onion domes, and leaning towers.
// Built on masonry.mjs. A plan is a list of [east, north] corners in meters, counterclockwise seen from above. A side comes from `sides`.
import { box, grow, lift, masonry, sides } from "./masonry.mjs";
import { glb } from "./tools.mjs";

const { PI, abs, cos, hypot, max, min, round, sin, tan } = Math;
export { box, grow, lift, sides };

/** The corners of a regular shape with n sides. `r` reaches to the middle of a side. */
export const ngon = (r, n = 8, [x, y] = [0, 0], turn = 0) => Array.from({ length: n }, (_, i) => { const a = (turn * PI) / 180 + ((i - 0.5) / n) * 2 * PI, q = r / cos(PI / n); return [x + q * cos(a), y + q * sin(a)]; });
/** A square with cut corners: `half` is half its width, `cut` how much each corner loses along a side. */
export const cutSquare = (half, cut) => [[half, -half + cut], [half, half - cut], [half - cut, half], [-half + cut, half], [-half, half - cut], [-half, -half + cut], [-half + cut, -half], [half - cut, -half]];

/** The left half of a Mughal arch as [up, right] parts of half its width, read from the main arch in a photo of the Taj Mahal: round shoulders, then a flat rise to a small point. */
const HALF = [[0, 0], [0.15, 0.038], [0.29, 0.117], [0.425, 0.24], [0.5, 0.345], [0.56, 0.46], [0.625, 0.59], [0.685, 0.74], [0.733, 0.875], [0.775, 1]];
/** An arch as [right, up] points from its left foot to its right one, `w` wide and `rise` high. The real one rises about 0.39 of its width. */
export function arch(w, rise, n = 16) {
  const h = w / 2, half = max(3, round(n / 2)), left = eased(HALF, half, 1).map(([x, y]) => [-h + x * h, (y / 0.775) * rise]);
  left[0] = [-h, 0]; left[half] = [0, rise];
  return [...left, ...left.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
}
/** The same arch with a row of small round cusps along its inside. */
export function cusped(w, rise, lobes = 9, each = 3) {
  const line = arch(w, rise, 40), at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const long = at.at(-1), spot = (s) => { let i = 1; while (i < line.length - 1 && at[i] < s) i++; const t = (s - at[i - 1]) / (at[i] - at[i - 1] || 1); return line[i - 1].map((v, j) => v + (line[i][j] - v) * t); }, out = [];
  const deep = (long / lobes) * 0.24, mid = [0, rise * 0.25];
  for (let l = 0; l < lobes; l++) for (let k = l ? 1 : 0; k <= each; k++) {
    const p = spot((long * (l + k / each)) / lobes), foot = (l === 0 && k === 0) || (l === lobes - 1 && k === each), d = foot ? 0 : deep * (1 - sin((PI * k) / each)), q = [mid[0] - p[0], mid[1] - p[1]], s = hypot(...q);
    out.push([p[0] + (q[0] / s) * d, p[1] + (q[1] / s) * d]);
  }
  return out;
}

/** An onion dome from published widths, scaled: [height, radius] pairs, both as parts of the widest radius. */
export const ONION = [[0, 31.91], [3.66, 32.13], [5.93, 33.18], [9.24, 33.62], [12.28, 33.12], [15.07, 31.35], [18.05, 27.69], [21.31, 21.4], [24.41, 12.97], [27.7, 4.64], [29.75, 0.48]].map(([y, d]) => [y, d / 2]);
/** A rounder dome with a small point, read from the kiosks on the roof in the same photo as the arches. */
export const ROUND = [[0, 0.965], [0.17, 1], [0.34, 0.975], [0.52, 0.86], [0.66, 0.69], [0.78, 0.46], [0.9, 0.22], [1, 0.05]].map(([h, r]) => [h * 29.75, r * 16.81]);
/** Smooth steps between known ones, without overshooting. */
export function eased(list, n, tight = 1.25) {
  const m = list.length, d = list.slice(1).map((p, i) => (p[1] - list[i][1]) / (p[0] - list[i][0])), s = list.map((_, i) => (i === 0 ? d[0] : i === m - 1 ? d[m - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]))), out = [];
  for (let k = 0; k <= n; k++) {
    // Steps are closer together toward the top, where the curve is tighter.
    const y = list[0][0] + (list[m - 1][0] - list[0][0]) * (1 - (1 - k / n) ** tight);
    let i = 0; while (i < m - 2 && y > list[i + 1][0]) i++;
    const h = list[i + 1][0] - list[i][0], t = min(1, (y - list[i][0]) / h), a = t * t * (3 - 2 * t), b = t * (1 - t) ** 2 * h, c = t * t * (t - 1) * h;
    out.push([list[i][1] * (1 - a) + list[i + 1][1] * a + s[i] * b + s[i + 1] * c, y]);
  }
  return out;
}

/** `fine` is true for the version people see up close. */
export function mughal(fine = true) {
  const k = masonry(), { s } = k, n = (near, far) => (fine ? near : far);
  const m = {
    ...k, fine, n,
    count: () => [...s.sets.values()].reduce((t, l) => t + l.length / 9, 0),
    /** Draws something in its own axes, then turns it (degrees, counterclockwise from above), leans it (degrees, toward its own east) and moves it. */
    at({ x = 0, y = 0, z = 0, turn = 0, lean = 0, flip = false, size = 1 }, draw) {
      const was = new Map([...s.sets].map(([a, l]) => [a, l.length])), a = (turn * PI) / 180, c = cos(a), d = sin(a), t = tan((lean * PI) / 180);
      draw();
      for (const [name, l] of s.sets) {
        for (let i = was.get(name) ?? 0; i < l.length; i += 3) {
          const e = (flip ? -l[i] : l[i]) * size + l[i + 1] * size * t, o = -l[i + 2] * size, h = l[i + 1] * size;
          l[i] = x + e * c - o * d; l[i + 1] = h + z; l[i + 2] = -(y + e * d + o * c);
        }
        if (flip) for (let i = was.get(name) ?? 0; i < l.length; i += 9) for (let j = 0; j < 3; j++) [l[i + 3 + j], l[i + 6 + j]] = [l[i + 6 + j], l[i + 3 + j]];
      }
    },
    /** A block like the one in masonry.mjs, but with a back when it stands free. */
    block(name, f, u0, u1, y0, y1, d0, d1) { k.block(name, f, u0, u1, y0, y1, d0, d1); if (d0 <= -0.2) k.pane(name, { at: (u, y, d) => f.at(-u, y, d) }, -u1, -u0, y0, y1, d0); },
    /** A wall with arched or square openings: { u, w, y0, y1, line } where `line` is an arch from `arch` or `cusped`. Nothing is drawn inside an opening. */
    face(name, f, u0, u1, y0, y1, d, holes = []) {
      const cuts = [...new Set([y0, y1, ...holes.flatMap((h) => [h.y0, h.y1])].filter((v) => v >= y0 && v <= y1).map((v) => round(v * 1000) / 1000))].sort((a, b) => a - b);
      for (let j = 0; j + 1 < cuts.length; j++) {
        const y = (cuts[j] + cuts[j + 1]) / 2, row = holes.filter((h) => h.y0 < y && h.y1 > y).sort((a, b) => a.u - b.u);
        let u = u0;
        for (const h of row) { if (h.u - h.w / 2 > u + 1e-3) k.pane(name, f, u, h.u - h.w / 2, cuts[j], cuts[j + 1], d); u = h.u + h.w / 2; }
        if (u1 > u + 1e-3) k.pane(name, f, u, u1, cuts[j], cuts[j + 1], d);
      }
      for (const h of holes) if (h.line) m.above(h.spandrel ?? name, f, h, d);
    },
    /** The wall between an arch and the top of its frame. */
    above(name, f, { u, y1, line }, d, top = y1) {
      const rise = max(...line.map((p) => p[1])), foot = y1 - rise;
      for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; if (b[0] - a[0] > 1e-4) s.quad(name, f.at(u + a[0], foot + a[1], d), f.at(u + b[0], foot + b[1], d), f.at(u + b[0], top, d), f.at(u + a[0], top, d)); }
    },
    /** The thickness of an opening from depth d0 back to d1. */
    reveal(name, f, { u, w, y0, y1, line }, d0, d1, sill = true) {
      const h = w / 2, rise = line ? max(...line.map((p) => p[1])) : 0, foot = y1 - rise;
      s.quad(name, f.at(u - h, y0, d0), f.at(u - h, y0, d1), f.at(u - h, foot, d1), f.at(u - h, foot, d0));
      s.quad(name, f.at(u + h, y0, d1), f.at(u + h, y0, d0), f.at(u + h, foot, d0), f.at(u + h, foot, d1));
      if (sill) s.quad(name, f.at(u - h, y0, d0), f.at(u + h, y0, d0), f.at(u + h, y0, d1), f.at(u - h, y0, d1));
      if (line) for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; s.quad(name, f.at(u + a[0], foot + a[1], d1), f.at(u + b[0], foot + b[1], d1), f.at(u + b[0], foot + b[1], d0), f.at(u + a[0], foot + a[1], d0)); }
      else s.quad(name, f.at(u - h, y1, d1), f.at(u + h, y1, d1), f.at(u + h, y1, d0), f.at(u - h, y1, d0));
    },
    /** A flat panel filling an opening at depth d. */
    fill(name, f, { u, w, y0, y1, line }, d) {
      const rise = line ? max(...line.map((p) => p[1])) : 0, foot = y1 - rise;
      if (foot > y0 + 1e-3) k.pane(name, f, u - w / 2, u + w / 2, y0, foot, d);
      if (line) for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; if (b[0] - a[0] > 1e-4) s.quad(name, f.at(u + a[0], foot, d), f.at(u + b[0], foot, d), f.at(u + b[0], foot + b[1], d), f.at(u + a[0], foot + a[1], d)); }
    },
    /** A flat shape on a side, always facing out, whichever way its corners run. */
    sheet(name, f, points, d) {
      const turn = points.reduce((t, [a, b], i) => { const [c, e] = points[(i + 1) % points.length]; return t + a * e - c * b; }, 0), p = turn < 0 ? [...points].reverse() : points;
      for (let i = 1; i + 1 < p.length; i++) s.tri(name, f.at(...p[0], d), f.at(...p[i], d), f.at(...p[i + 1], d));
    },
    /** A band that follows an arch, `wide` meters outward, standing from d0 to d1. */
    hood(name, f, { u, y1, line }, wide, d0, d1) {
      const rise = max(...line.map((p) => p[1])), foot = y1 - rise, out = line.map((p, i) => { const a = line[max(0, i - 1)], b = line[min(line.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, tip = abs(p[0]) < 1e-6 ? 1.25 : 1; return [p[0] - ((b[1] - a[1]) / l) * wide, p[1] + ((b[0] - a[0]) / l) * wide * tip]; });
      const P = (p, d) => f.at(u + p[0], foot + p[1], d);
      for (let i = 0; i + 1 < line.length; i++) {
        s.quad(name, P(line[i], d1), P(line[i + 1], d1), P(out[i + 1], d1), P(out[i], d1));
        if (d1 - d0 > 0.05) { s.quad(name, P(out[i], d1), P(out[i + 1], d1), P(out[i + 1], d0), P(out[i], d0)); s.quad(name, P(line[i], d0), P(line[i + 1], d0), P(line[i + 1], d1), P(line[i], d1)); }
      }
    },
    /** A frame of four strips around a box, `wide` meters thick on the inside. */
    border(name, f, u0, u1, y0, y1, wide, d0, d1, foot = true) {
      const put = (a, b, c, e) => (d1 - d0 > 0.05 ? k.block(name, f, a, b, c, e, d0, d1) : k.pane(name, f, a, b, c, e, d1));
      put(u0, u0 + wide, y0, y1); put(u1 - wide, u1, y0, y1); put(u0 + wide, u1 - wide, y1 - wide, y1);
      if (foot) put(u0 + wide, u1 - wide, y0, y0 + wide);
    },
    /** A half-octagon niche behind an arched opening, closed by a ribbed half dome. `deep` is how far back it goes and `flat` how wide its back wall is, as a part of the opening. Returns the plan of its back wall as a side. */
    niche(name, vault, f, { u, w, y0, y1, line }, d, deep, flat = 0.42, net = null) {
      const h = w / 2, rise = max(...line.map((p) => p[1])), foot = y1 - rise, plan = [[-h, 0], [-h * flat, -deep], [h * flat, -deep], [h, 0]];
      for (let i = 0; i < 3; i++) { const [a, b] = [plan[i], plan[i + 1]]; s.quad(name, f.at(u + a[0], y0, d + a[1]), f.at(u + b[0], y0, d + b[1]), f.at(u + b[0], foot, d + b[1]), f.at(u + a[0], foot, d + a[1])); }
      s.quad(name, ...plan.map(([a, b]) => f.at(u + a, y0 + 0.03, d + b)).reverse());
      const half = line.slice(0, (line.length + 1) / 2), ring = (p) => { const q = -p[0] / h; return plan.map(([a, b]) => [u + a * q, foot + p[1], d + b * q]); }, P = (q) => f.at(...q);
      for (let j = 0; j + 1 < half.length; j++) { const a = ring(half[j]), b = ring(half[j + 1]); for (let i = 0; i < 3; i++) s.quad(vault, P(a[i]), P(a[i + 1]), P(b[i + 1]), P(b[i])); }
      if (net) {
        // A net of thin ribs on the half dome, drawn from the corners of the plan toward the tip.
        const spot = (t, v) => { const j = v * (half.length - 1), i = min(half.length - 2, j | 0), g = j - i, p = half[i].map((c, q) => c + (half[i + 1][q] - c) * g), r = ring(p), e = t * 3, c = min(2, e | 0), z = e - c; return r[c].map((v0, q) => v0 + (r[c + 1][q] - v0) * z + (q === 2 ? 0.05 : 0)); };
        const across = net.across ?? 12, up = net.up ?? 5;
        for (const way of [-1, 1]) for (let i = -up; i < across + up; i++) for (let j = 0; j < up; j++) { const [t0, t1] = [(i + way * j) / across, (i + way * (j + 1)) / across]; if (min(t0, t1) < -1e-6 || max(t0, t1) > 1 + 1e-6) continue; const [v0, v1] = [(j / up) * 0.94, ((j + 1) / up) * 0.94], [a, b] = [spot(t0, v0), spot(t1, v1)], g = net.wide * (1 - v0 * 0.6); s.quad(net.name, f.at(a[0] - g, a[1], a[2]), f.at(a[0] + g, a[1], a[2]), f.at(b[0] + g, b[1], b[2]), f.at(b[0] - g, b[1], b[2])); }
      }
      const back = f.at(u, 0, d - deep);
      return { long: w * flat, out: f.out, at: (a, y, e = 0) => f.at(u + a, y, d - deep + e), mid: [back[0], -back[2]], wings: [0, 2].map((i) => { const [a, b] = [plan[i], plan[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return { long: l, at: (v, y, e = 0) => f.at(u + c[0] + t[0] * v - t[1] * e, y, d + c[1] + t[1] * v + t[0] * e) }; }) };
    },
    /** A round or many-sided shape around the middle, from [radius, height] steps. */
    round(name, steps, facets = 24, [x, y] = [0, 0], turn = 0) { s.skin(name, steps.map(([r, h]) => ngon(max(r, 0.006) * cos(PI / facets), facets, [x, y], turn).map(([a, b]) => [a, h, -b])), { cap: steps.at(-1)[0] > 0.02 }); },
    /** Pointed petals lying on a turned surface: `count` around, from height y0 up to y1 (or down), with `r(y)` the surface. */
    petals(name, r, count, y0, y1, out = 0.06, wide = 0.96) {
      for (let i = 0; i < count; i++) {
        const mid = ((i + 0.5) / count) * 2 * PI, half = (PI / count) * wide, at = (t, a, e) => { const y = y0 + (y1 - y0) * t, q = r(y) + e; return [q * cos(mid + a), y, -q * sin(mid + a)]; }, shape = [[0, 1], [0.35, 1], [0.62, 0.86], [0.82, 0.55], [1, 0]];
        for (let j = 0; j + 1 < shape.length; j++) {
          const [[t, a], [v, b]] = [shape[j], shape[j + 1]], q = [at(t, -a * half, 0.03), at(t, 0, out), at(v, 0, out * (v === 1 ? 0.3 : 1)), at(v, -b * half, 0.03), at(t, a * half, 0.03), at(v, b * half, 0.03)];
          if (y1 > y0) { s.quad(name, q[0], q[1], q[2], q[3]); s.quad(name, q[1], q[4], q[5], q[2]); } else { s.quad(name, q[3], q[2], q[1], q[0]); s.quad(name, q[2], q[5], q[4], q[1]); }
        }
      }
    },
    /** An onion dome with a lotus top, standing on `y`: `r` at its widest, `high` to its tip. */
    onion(name, r, y, high, { facets = 24, steps = 14, lotus = null, base = 0.95, count = 12, curve = ONION } = {}) {
      const list = eased(curve, steps).map(([q, h], i) => [(q / 16.81) * r * (i === 0 ? base / 0.949 : 1), y + (h / 29.75) * high]);
      m.round(name, list, facets);
      if (lotus) { const at = (h) => { for (let i = 1; i < list.length; i++) if (h <= list[i][1]) { const [a, b] = [list[i - 1], list[i]]; return a[0] + ((b[0] - a[0]) * (h - a[1])) / (b[1] - a[1]); } return 0.02; }; m.petals(lotus, at, count, y + high * 0.97, y + high * 0.72, r * 0.022); }
      return y + high;
    },
    /** A finial: a stem with balls, like stacked pots, from y to y + high. */
    finial(name, y, high, thick = high * 0.09, facets = 10) {
      const b = (c, r) => (fine ? [[r * 0.55, c - r * 0.85], [r, c], [r * 0.55, c + r * 0.8]] : [[r, c]]).map(([q, h]) => [q, y + h]);
      m.round(name, [[thick * 1.1, y], [thick * 0.35, y + high * 0.1], ...b(high * 0.24, thick), [thick * 0.25, y + high * 0.37], ...b(high * 0.47, thick * 0.75), [thick * 0.2, y + high * 0.58], ...b(high * 0.68, thick * 0.45), [thick * 0.14, y + high * 0.77], [0.01, y + high]], facets);
    },
    /** A slender pinnacle on a shaft: the shaft goes on, then a cap, a small bud and a thin spike. */
    guldasta(name, x, y, z, high, r, facets = 8, spike = name) {
      m.round(name, [[r, z], [r * 0.94, z + high * 0.6], [r * 1.25, z + high * 0.64], [r * 1.75, z + high * 0.68], [r * 1.75, z + high * 0.715], [r * 1.15, z + high * 0.73], [r * 1.4, z + high * 0.78], [r * 1.15, z + high * 0.84], [r * 0.3, z + high * 0.89]], facets, [x, y]);
      m.round(spike, [[r * 0.28, z + high * 0.88], [r * 0.38, z + high * 0.92], [r * 0.14, z + high * 0.94], [0.01, z + high]], 5, [x, y]);
    },
    /** A kiosk: columns, cusped arches, a sloping eave and a dome. `r` reaches to the outside of a column's side, `post` is the height up to the eave, and the whole is `high` without its finial. */
    kiosk({ r, post, high, sides: count = 8, eave = r * 0.32, dome = r * 0.95, wall, white, trim = wall, gold, tip = high * 0.2, turn = 0, band = 0.12, facets = 20, lotus = true, open = false, thick = r * 0.13, base = 0.86, curve = ONION }) {
      if (!fine) {
        // From far away: plain posts, a slab, the eave and the dome.
        const p = ngon(r, count, [0, 0], turn), g = grow(p, eave * 0.8), rim = post + (high - post) * band;
        for (const [x, y] of grow(p, -thick * 0.7)) s.skin(wall, [lift(box(x - thick * 0.75, x + thick * 0.75, y - thick * 0.75, y + thick * 0.75), 0), lift(box(x - thick * 0.75, x + thick * 0.75, y - thick * 0.75, y + thick * 0.75), post)], { cap: false });
        s.skin(wall, [lift(p, post * 0.8), lift(p, post - 0.05)], { base: true, cap: false }); s.skin(trim, [lift(g, post - eave * 0.3), lift(grow(p, -r * 0.05), post + 0.05), lift(grow(p, -r * 0.05), rim)]);
        const end = m.onion(white, dome, rim, high - rim, { facets: min(facets, 12), steps: 5, base, curve });
        m.round(gold, [[tip * 0.09, end - 0.1], [tip * 0.09, end + tip * 0.5], [0.01, end + tip]], 4);
        return;
      }
      const outer = ngon(r, count, [0, 0], turn), inner = grow(outer, -thick), top = post * 0.94, floor = post * 0.03;
      s.skin(wall, [lift(grow(outer, 0.06), 0), lift(grow(outer, 0.06), floor)]);
      for (const f of sides(outer)) {
        const h = f.long / 2, w = f.long - thick * 1.7, rise = min(w * 0.42, post * 0.3), hole = { u: 0, w, y0: floor, y1: post * 0.86, line: fine && !open ? cusped(w, rise, 7, 2) : arch(w, rise, n(12, 6)) };
        m.face(wall, f, -h, h, floor, top, 0, [hole]);
        m.reveal(wall, f, hole, 0, -thick, false);
        const back = { ...f, at: (u, y, d) => f.at(-u, y, -thick - d) }, g = h - thick * tan(PI / count);
        m.face(wall, back, -g, g, floor, top, 0, [{ ...hole, line: hole.line.map(([a, b]) => [-a, b]).reverse() }]);
        if (fine) for (const e of [-1, 1]) k.block(trim, f, e * (h - thick * 0.42) - thick * 0.62, e * (h - thick * 0.42) + thick * 0.62, floor, floor + post * 0.09, 0, 0.05);
      }
      k.lid(wall, inner, top - 0.02, true);
      // The eave slopes down and out, and has an underside.
      const drop = eave * 0.42, e0 = lift(grow(outer, 0.02), post + 0.02), e1 = lift(grow(outer, eave), post - drop);
      s.skin(trim, [lift(grow(outer, 0), top - 0.03), lift(grow(outer, eave), post - drop - 0.05), e1, e0], { cap: false });
      const neck = grow(outer, -r * 0.06), rim = post + (high - post) * band;
      s.skin(wall, [lift(neck, post), lift(neck, rim)]);
      if (fine) k.ledge(white, neck, [[0, rim - 0.12], [0.07, rim - 0.06], [0.07, rim], [-0.05, rim + 0.02]]);
      const end = m.onion(white, dome, rim, high - rim, { facets, steps: n(10, 6), lotus: fine && lotus ? white : null, count: 8, base, curve });
      m.finial(gold, end - 0.05, tip, tip * 0.1, n(8, 5));
    },
    /** A row of pointed leaves along a side, as on a Mughal parapet. */
    leaves(name, f, u0, u1, y0, y1, pitch, d, thick = 0.05) {
      const many = max(1, round((u1 - u0) / pitch)), step = (u1 - u0) / many, h = y1 - y0;
      for (let i = 0; i < many; i++) { const c = u0 + step * (i + 0.5), w = step * 0.46, q = [[-w * 0.62, 0], [w * 0.62, 0], [w, h * 0.42], [w * 0.62, h * 0.74], [0, h], [-w * 0.62, h * 0.74], [-w, h * 0.42]].map(([a, b]) => [c + a, y0 + b]); if (thick > 0.06) k.slab(name, f, q, d, d + thick); else for (let j = 1; j + 1 < q.length; j++) s.tri(name, f.at(...q[0], d + thick), f.at(...q[j], d + thick), f.at(...q[j + 1], d + thick)); }
    },
    /** A slim eight-sided shaft on a corner, with thin rings of dark stone every `step` meters when `ring` is set. */
    shaft(name, x, y, r, y0, y1, ring = null, step = 1.45) {
      const p = ngon(r, 8, [x, y], 0);
      s.skin(name, [lift(p, y0), lift(p, y1)], { cap: true });
      if (ring && fine) for (let q = y0 + step; q < y1 - step * 0.4; q += step) s.skin(ring, [lift(grow(p, 0.012), q), lift(grow(p, 0.012), q + 0.09)], { cap: false });
    },
    /** Everything as a .glb file. Faces that meet gently share their light, so domes and columns look round. */
    save(gentle = 0.8) {
      const normals = new Map();
      for (const [name, l] of s.sets) {
        const own = [], around = new Map(), key = (i) => `${round(l[i] * 500)},${round(l[i + 1] * 500)},${round(l[i + 2] * 500)}`;
        for (let i = 0; i < l.length; i += 9) { const u = [0, 1, 2].map((j) => l[i + 3 + j] - l[i + j]), w = [0, 1, 2].map((j) => l[i + 6 + j] - l[i + j]), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; own.push([...c, hypot(...c)]); for (let j = 0; j < 9; j += 3) { const q = key(i + j); if (!around.has(q)) around.set(q, []); around.get(q).push(i / 9); } }
        const out = new Array(l.length);
        for (let i = 0; i < l.length; i += 9) for (let j = 0; j < 9; j += 3) {
          const a = own[i / 9], sum = [0, 0, 0];
          for (const t of around.get(key(i + j))) { const b = own[t]; if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] >= gentle * a[3] * b[3]) for (let q = 0; q < 3; q++) sum[q] += b[q]; }
          const g = hypot(...sum) || 1;
          for (let q = 0; q < 3; q++) out[i + j + q] = sum[q] / g;
        }
        normals.set(name, out);
      }
      return glb({ sets: s.sets, normals });
    },
  };
  return m;
}

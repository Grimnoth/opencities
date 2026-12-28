// Tools for the old factories of Wola: arched windows, panels, gabled halls and frames set to a building's own axes. warsaw-wola.mjs uses them on top of tower-kit.mjs.
import { ShapeUtils, Vector2 } from "three";
import { ccw, facing, far, lerp, out, tower } from "./tower-kit.mjs";

const { PI, cos, sin, max, round, abs } = Math, KX = 111320 * cos((52.24 * PI) / 180);
/** Meters east and north of the map's center, as latitude and longitude. */
export const spotOf = ([x, y]) => [52.24 + y / 111320, 21.011 + x / KX].map((n) => Math.round(n * 1e6) / 1e6);
/** A building's own axes: u runs `degrees` north of east from `origin`, and v runs to the right of it. Returns points in meters from `spot`. */
export const axes = (origin, degrees, spot) => { const a = (degrees * PI) / 180, c = cos(a), d = sin(a); return (u, v) => [origin[0] - spot[0] + u * c + v * d, origin[1] - spot[1] + u * d - v * c]; };

export function factory(seed, light) {
  const t = tower(seed, light), { s } = t, at = (p, h) => [p[0], h, -p[1]];
  /** A point on the wall from a to b: x meters along it, h high, `by` in front of it. */
  const on = (a, b, by) => { const w = far(a, b), [p, q] = out(a, b, by); return (x, h) => at(lerp(p, q, x / w), h); };
  const k = {
    ...t, at, on,
    /** A flat shape on a wall, from [along, height] corners. */
    sheet(m, a, b, pts, by = 0) {
      const P = on(a, b, by), r = ccw(pts);
      for (const f of ShapeUtils.triangulateShape(r.map((p) => new Vector2(...p)), [])) { const [i, j, l] = f.map((n) => r[n]), up = (j[0] - i[0]) * (l[1] - i[1]) - (j[1] - i[1]) * (l[0] - i[0]) > 0; s.tri(m, ...(up ? [i, j, l] : [i, l, j]).map((p) => P(...p))); }
    },
    /** An opening `wide` across around `x`, from h0 to h1, with a round top. `flat` makes it a rectangle. */
    arch(m, a, b, x, wide, h0, h1, { by = 0.05, flat = false, rim, rimWide = 0.22, bars, sill } = {}) {
      if (light) return;
      const r = wide / 2, n = wide > 1.6 ? 10 : 6, top = (r2, lift = 0) => (flat ? [[x + r2, h1 + lift], [x - r2, h1 + lift]] : Array.from({ length: n + 1 }, (_, i) => [x + r2 * cos((i / n) * PI), h1 - r + r2 * sin((i / n) * PI)]));
      if (rim) k.sheet(rim, a, b, [[x - r - rimWide, h0], [x + r + rimWide, h0], ...top(r + rimWide, rimWide)], by * 0.5);
      k.sheet(m, a, b, [[x - r, h0], [x + r, h0], ...top(r)], by);
      if (sill) k.box(sill, a, b, x - r - 0.15, x + r + 0.15, h0 - 0.18, h0, 0, 0.16);
      if (bars) {
        const cols = max(2, round(wide / 0.75)), P = on(a, b, by + 0.03), rise = (dx) => (flat ? h1 : h1 - r + Math.sqrt(max(0, r * r - dx * dx))), q = (x0, x1, y0, y1) => s.quad(bars, P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1));
        for (let i = 1; i < cols; i++) { const dx = -r + (i / cols) * wide; q(x + dx - 0.04, x + dx + 0.04, h0, rise(dx)); }
        const rows = max(1, round((h1 - h0) / 1)); for (let i = 1; i < rows; i++) { const h = h0 + (i / rows) * (h1 - h0), half = flat || h < h1 - r ? r : Math.sqrt(max(0, r * r - (h - h1 + r) ** 2)); q(x - half, x + half, h - 0.04, h + 0.04); }
      }
    },
    /** A sloping face, turned to the sky whichever way its corners run. */
    up(m, ...p) { const [i, j, l] = p, y = (j[2] - i[2]) * (l[0] - i[0]) - (j[0] - i[0]) * (l[2] - i[2]); const q = y > 0 ? p : [...p].reverse(); if (q.length > 3) s.quad(m, ...q); else s.tri(m, ...q); },
    /** A rounded bush or treetop. */
    bush(m, p, h, r, high = r) { if (light) return; const n = 7, ring = (f, z) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI + z, q = r * f * (0.85 + 0.3 * t.chance()); return [p[0] + q * cos(a), z, -p[1] - q * sin(a)]; }); s.skin(m, [ring(0.5, h), ring(1, h + high * 0.6), ring(0.95, h + high * 1.2), ring(0.45, h + high * 1.8)], { cap: true, base: true }); },
    /** A block on a wall, from x0 to x1 along it and from d0 to d1 in front of it. */
    box(m, a, b, x0, x1, h0, h1, d0, d1) { if (light) return; const w = far(a, b); t.slab(m, lerp(a, b, x0 / w), lerp(a, b, x1 / w), d0, d1, h0, h1); },
    /** A row of `n` narrow blind arches between x0 and x1. */
    arcade(m, a, b, x0, x1, n, h0, h1, share = 0.6) { const step = (x1 - x0) / n; for (let i = 0; i < n; i++) k.arch(m, a, b, x0 + (i + 0.5) * step, step * share, h0, h1, { by: 0.03 }); },
    /** A frieze of little arches under a cornice. */
    frieze(m, back, a, b, h0, h1, step = 0.75) { const w = far(a, b), n = max(1, round(w / step)); k.arcade(back, a, b, 0.2, w - 0.2, n, h0, h1 - 0.25, 0.62); k.box(m, a, b, -0.12, w + 0.12, h1 - 0.22, h1, 0, 0.24); k.box(m, a, b, -0.05, w + 0.05, h0 - 0.3, h0 - 0.12, 0, 0.14); },
    /** A roof with one cross-section all along: `prof` holds [across, height] pairs, and P(across, along) gives points on the ground. The ends are closed down to `base`. */
    vault(roof, end, P, prof, from, to, base) {
      const right = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
      for (let i = 0; i + 1 < prof.length; i++) {
        const [[p, g], [q, h]] = [prof[i], prof[i + 1]], A = P(p, from), B = P(q, from), C = P(q, to), D = P(p, to);
        if (abs(q - p) < 0.02) { const [lo, hi] = [Math.min(g, h), max(g, h)], mid = P(p + (h > g ? -1 : 1), (from + to) / 2), n = facing(A, D), side = (mid[0] - A[0]) * n[0] + (mid[1] - A[1]) * n[1] > 0; t.wall(roof, ...(side ? [A, D] : [D, A]), lo, hi); continue; }
        const four = [at(A, g), at(B, h), at(C, h), at(D, g)]; s.quad(roof, ...(right(A, B, C) ? four : four.reverse()));
      }
      if (!end) return;
      for (const [v, m] of [[from, end], [to, end]]) {
        const a = P(prof[0][0], v), b = P(prof.at(-1)[0], v), inner = P((prof[0][0] + prof.at(-1)[0]) / 2, v === from ? to : from), n = facing(a, b), flip = (inner[0] - a[0]) * n[0] + (inner[1] - a[1]) * n[1] > 0, w = far(a, b), o = prof[0][0], sign = w / (prof.at(-1)[0] - o), pts = prof.map(([x, h]) => [(x - o) * sign, h]);
        const tidy = pts.filter((p, i) => !i || far(p, pts[i - 1]) > 0.02), full = [[0, base], [w, base], ...tidy.reverse()].filter((p, i, l) => far(p, l[(i + 1) % l.length]) > 0.02);
        if (flip) k.sheet(m, b, a, full.map(([x, h]) => [w - x, h])); else k.sheet(m, a, b, full);
      }
    },
    /** A line of even width drawn on a wall, for letters and signs. */
    stroke(m, a, b, pts, wide, by) {
      if (light) return;
      const P = on(a, b, by), side = (p, q) => { const l = far(p, q) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]; };
      const edge = pts.map((p, i) => { const n = side(pts[max(0, i - 1)], pts[max(1, i)]), o = side(pts[Math.min(i, pts.length - 2)], pts[Math.min(i + 1, pts.length - 1)]), x = n[0] + o[0], y = n[1] + o[1], f = wide / max(0.6, x * x + y * y); return [[p[0] - x * f, p[1] - y * f], [p[0] + x * f, p[1] + y * f]]; });
      for (let i = 0; i + 1 < pts.length; i++) s.quad(m, P(...edge[i][0]), P(...edge[i + 1][0]), P(...edge[i + 1][1]), P(...edge[i][1]));
    },
  };
  return k;
}

// Walls, windows and solids for landmarks drawn in code from a plan. `dallas.mjs` and `dallas-dealey.mjs` use them.
import { cross, dot, shape, sub } from "./tools.mjs";

const { PI, cos, sin, hypot } = Math, rad = (d) => (d * PI) / 180, GREEN = "paint #435a52", GLASS = "glass #3d4a50";

/** Solids in a plan turned `turn` degrees counterclockwise from east. Heights are meters above the sea, and `zero` is the ground at the model's spot. */
export function onPlan(turn, zero) {
  const g = shape(), c = cos(rad(turn)), s = sin(rad(turn)), p = (u, v, h) => [u * c - v * s, h - zero, -(u * s + v * c)];
  const fan = (mat, list) => { for (let i = 1; i + 1 < list.length; i++) g.tri(mat, list[0], list[i], list[i + 1]); };
  return {
    g, p, fan,
    /** A profile of [v, height] corners, counterclockwise and without dents, drawn out from u0 to u1. */
    run(mat, profile, u0, u1) {
      profile.forEach((a, i) => { const b = profile[(i + 1) % profile.length]; g.quad(mat, p(u0, ...a), p(u0, ...b), p(u1, ...b), p(u1, ...a)); });
      fan(mat, profile.map((q) => p(u1, ...q))); fan(mat, profile.map((q) => p(u0, ...q)).reverse());
    },
    /** Upright walls around a counterclockwise plan, up to a height that can change from corner to corner. */
    walls(mat, plan, base, top) { plan.forEach((a, i) => { const b = plan[(i + 1) % plan.length]; g.quad(mat, p(...a, base), p(...b, base), p(...b, top(...b)), p(...a, top(...a))); }); },
    block(mat, u0, u1, v0, v1, h0, h1) { this.run(mat, [[v0, h0], [v1, h0], [v1, h1], [v0, h1]], u0, u1); },
  };
}

/** One side of a building, seen from outside: x runs from its left end, h up from the street and d out from the wall. */
export function side(g, spot) {
  const face = (mat, list, out) => {
    const p = list.map((q) => spot(...q)), way = sub(spot(...out), spot(0, 0, 0));
    if (dot(cross(sub(p[1], p[0]), sub(p[2], p[0])), way) < 0) p.reverse();
    for (let i = 1; i + 1 < p.length; i++) g.tri(mat, p[0], p[i], p[i + 1]);
  };
  const s = {
    flat(mat, x0, x1, h0, h1, d) { if (x1 - x0 > 1e-4 && h1 - h0 > 1e-4) face(mat, [[x0, h0, d], [x1, h0, d], [x1, h1, d], [x0, h1, d]], [0, 0, 1]); },
    /** A block standing out from the wall, without its hidden back. */
    block(mat, x0, x1, h0, h1, d0, d1) {
      s.flat(mat, x0, x1, h0, h1, d1);
      for (const [x, w] of [[x0, -1], [x1, 1]]) face(mat, [[x, h0, d0], [x, h1, d0], [x, h1, d1], [x, h0, d1]], [w, 0, 0]);
      for (const [h, w] of [[h0, -1], [h1, 1]]) face(mat, [[x0, h, d0], [x1, h, d0], [x1, h, d1], [x0, h, d1]], [0, w, 0]);
    },
    /** The corners of an opening from its lower left, over a round or low arch, to its lower right. */
    arch(x, half, low, spring, top, n = 10) {
      const rise = top - spring, list = [[x - half, low]];
      if (rise < 0.01) return [...list, [x - half, top], [x + half, top], [x + half, low]];
      const r = (half * half + rise * rise) / (2 * rise), a = Math.asin(Math.min(1, half / r));
      for (let i = 0; i <= n; i++) { const t = -a + (2 * a * i) / n; list.push([x + r * sin(t), top - r + r * cos(t)]); }
      return [...list, [x + half, low]];
    },
    /** A stretch of wall with an opening in it, and the opening's sides going in to `deep`. */
    pierced(mat, x0, x1, h0, h1, d, hole, deep) {
      const low = hole[0][1];
      s.flat(mat, x0, x1, h0, low, d); s.flat(mat, x0, hole[0][0], low, h1, d); s.flat(mat, hole.at(-1)[0], x1, low, h1, d);
      const mid = [(hole[0][0] + hole.at(-1)[0]) / 2, (low + Math.max(...hole.map((q) => q[1]))) / 2];
      hole.forEach(([x, h], i) => {
        const [y, k] = hole[(i + 1) % hole.length];
        if (i + 1 < hole.length && y - x > 1e-4) face(mat, [[x, h, d], [y, k, d], [y, h1, d], [x, h1, d]], [0, 0, 1]);
        if (hypot(y - x, k - h) > 1e-4) face(mat, [[x, h, d], [y, k, d], [y, k, deep], [x, h, deep]], [mid[0] - (x + y) / 2, mid[1] - (h + k) / 2, 0]);
      });
    },
    /** The strip between two arches with the same number of corners, and its edges going in: the inner one to `deep`, the outer one to `back`. */
    ring(mat, inner, outer, d, deep, back) {
      const [x, h] = [(inner[0][0] + inner.at(-1)[0]) / 2, inner[1][1]];
      for (let i = 0; i + 1 < inner.length; i++) {
        const [a, c, e, f] = [inner[i], inner[i + 1], outer[i + 1], outer[i]], out = [(a[0] + c[0]) / 2 - x, (a[1] + c[1]) / 2 - h, 0];
        if (hypot(c[0] - a[0], c[1] - a[1]) < 1e-4) continue;
        face(mat, [[...a, d], [...c, d], [...e, d], [...f, d]], [0, 0, 1]); face(mat, [[...a, d], [...c, d], [...c, deep], [...a, deep]], out.map((v) => -v));
        if (back !== undefined) face(mat, [[...f, d], [...e, d], [...e, back], [...f, back]], out);
      }
    },
    /** What fills an opening: a green frame, dark panes, a post in the middle and thin bars. */
    sash(hole, d, spring, { post = 0.24, bars = 2, rows = 4, frame = 0.1 } = {}) {
      const x0 = hole[0][0], x1 = hole.at(-1)[0], low = hole[0][1], top = Math.max(...hole.map((q) => q[1])), inner = d + 0.05;
      face(GREEN, hole.map(([x, h]) => [x, h, d]), [0, 0, 1]);
      const panes = post ? [[x0 + frame, (x0 + x1 - post) / 2], [(x0 + x1 + post) / 2, x1 - frame]] : [[x0 + frame, x1 - frame]];
      // The panes of a round window end at its curve.
      const over = (x) => { for (let i = 1; i + 1 < hole.length; i++) { const [a, h] = hole[i], [b, k] = hole[i + 1]; if (x >= a && x <= b && b > a) return h + ((k - h) * (x - a)) / (b - a) - frame; } return low; };
      const curved = spring === null, high = (x) => (curved ? over(x) : Math.min(top, spring) - frame);
      for (const [a, b] of panes) {
        const n = curved ? 6 : 1, xs = Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
        face(GLASS, [[a, low + frame, inner - 0.02], [b, low + frame, inner - 0.02], ...xs.reverse().map((x) => [x, Math.max(low + frame, high(x)), inner - 0.02])], [0, 0, 1]);
        for (let i = 1; i < bars; i++) { const x = a + ((b - a) * i) / bars; s.flat(GREEN, x - 0.02, x + 0.02, low + frame, high(x), inner); }
        const tall = (curved ? top - frame : high(a)) - low - frame;
        for (let i = 1; i < rows; i++) {
          const h = low + frame + (tall * i) / rows, w = i * 2 === rows ? 0.045 : 0.02; let l = a, r = b;
          if (curved) { while (l < r && high(l) < h) l += 0.02; while (r > l && high(r) < h) r -= 0.02; }
          s.flat(GREEN, l, r, h - w, h + w, inner + 0.005);
        }
      }
      if (post) s.block(GREEN, (x0 + x1 - post) / 2, (x0 + x1 + post) / 2, low, curved ? top - frame : Math.min(top, spring), d, d + 0.12);
    },
    /** A round vent with slats. */
    vent(x, h, d) {
      const ring = (r) => Array.from({ length: 12 }, (_, i) => [x + r * cos((i * PI) / 6), h + r * sin((i * PI) / 6), 0]);
      face("paint #b98f6c", ring(0.4).map(([a, b]) => [a, b, d + 0.03]), [0, 0, 1]); face("metal #4a3b30", ring(0.3).map(([a, b]) => [a, b, d + 0.05]), [0, 0, 1]);
    },
    line(mat, a, b, w) { g.bar(mat, spot(...a), spot(...b), w); },
  };
  return s;
}

/** Letters drawn with straight strokes on a grid 2 wide and 4 tall. */
export const STROKES = { A: "0014 1424 2420 0222", B: "0004 0414 1423 2312 0212 1221 2110 1000", C: "2414 1403 0301 0110 1020", D: "0004 0414 1423 2321 2110 1000", E: "2404 0400 0020 0212", G: "2414 1403 0301 0110 1020 2022 2212", I: "1014", L: "0400 0020", M: "0004 0412 1224 2420", N: "0004 0420 2024", O: "0103 0314 1423 2321 2110 1001", R: "0004 0414 1423 2312 1202 1220", S: "2414 1403 0321 2110 1000", T: "0424 1410", U: "0401 0110 1021 2124", Y: "0412 2412 1210" };

// Six landmarks of Savannah: the Cathedral Basilica of St. John the Baptist, City Hall, the Forsyth Park fountain, the Cotton Exchange, the Independent Presbyterian Church and Old Fort Jackson.
// Plans are from OpenStreetMap. Heights of roofs, towers and domes are from the 2018 USGS laser scan (GA_Statewide_B5_2018), read at each spot. City Hall's floors and tower also follow the public-domain drawings of the Historic American Buildings Survey (HABS GA-2165).
// Windows, small parts and colors are estimated from openly licensed photos on Wikimedia Commons, listed at each building.
// Each building is drawn in meters on its own axes, [right, back] on the plan with the street at zero, and turned to its place at the end.
// Run with: node site/scripts/art/savannah.mjs places/us/savannah [id...]
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, masonry, sides } from "./masonry.mjs";
import { cross, dot, sub } from "./tools.mjs";

/** More tools on top of masonry.mjs, the same as in st-louis.mjs. */
function builder() {
  const k = masonry(), P = (u, v, y) => [u, y, -v];
  /** A flat piece that faces `out`, whichever way its corners were listed. */
  k.face = (m, out, ...p) => { const q = dot(cross(sub(p[1], p[0]), sub(p[2], p[0])), out) < 0 ? [...p].reverse() : p; for (let i = 1; i + 1 < q.length; i++) k.s.tri(m, q[0], q[i], q[i + 1]); };
  /** A roof with one ridge over [u0, u1] by [v0, v1]. `cut` is how far each end of the ridge stands in, so 0 is a gable and more is a slope. */
  k.ridge = (m, wall, [u0, u1, v0, v1], eave, top, along, { cut = [0, 0], over = 0.4 } = {}) => {
    const flip = along === "v", Q = (a, b, y) => (flip ? P(b, a, y) : P(a, b, y)), [a0, a1, b0, b1] = flip ? [v0, v1, u0, u1] : [u0, u1, v0, v1], mid = (b0 + b1) / 2, dip = ((top - eave) / ((b1 - b0) / 2)) * over;
    const [e0, e1] = [cut[0] ? a0 - over : a0 - 0.15, cut[1] ? a1 + over : a1 + 0.15], r0 = cut[0] ? a0 + cut[0] : e0, r1 = cut[1] ? a1 - cut[1] : e1, up = [0, 1, 0], y = eave - dip;
    k.face(m, up, Q(e0, b0 - over, y), Q(e1, b0 - over, y), Q(r1, mid, top), Q(r0, mid, top));
    k.face(m, up, Q(e0, b1 + over, y), Q(e1, b1 + over, y), Q(r1, mid, top), Q(r0, mid, top));
    for (const [c, e, r, a, s] of [[cut[0], e0, r0, a0, -1], [cut[1], e1, r1, a1, 1]]) {
      if (c) k.face(m, up, Q(e, b0 - over, y), Q(e, b1 + over, y), Q(r, mid, top));
      else { const out = flip ? [0, 0, -s] : [s, 0, 0]; k.face(wall, out, Q(a, b0, eave), Q(a, b1, eave), Q(a, mid, top)); }
    }
  };
  /** A cone or pyramid cap. */
  k.cap = (m, plan, y, [u, v, top]) => plan.forEach((a, i) => { const b = plan[(i + 1) % plan.length], mid = [(a[0] + b[0]) / 2 - u, 1, -((a[1] + b[1]) / 2 - v)]; k.face(m, mid, P(...a, y), P(...b, y), P(u, v, top)); });
  /** Rows of windows on one side. A row is { y0, y1, wide, n, arch, from, to, deep }. */
  k.windows = (m, f, u0, u1, y0, y1, d, rows, glass = "glass #3b444a") => {
    const holes = rows.flatMap(({ y0: a, y1: b, wide, n, arch = false, from = u0, to = u1, deep = 0.35 }) => Array.from({ length: n }, (_, i) => { const u = from + ((to - from) * (i + 0.5)) / n; return { u0: u - wide / 2, u1: u + wide / 2, y0: a, y1: b, deep, arch, fill: (h, e) => k.pane(glass, f, h.u0, h.u1, h.y0, h.y1, e) }; }));
    k.wall(m, f, u0, u1, y0, y1, d, holes);
  };
  /** A block with the same rows of windows on the sides asked for, and plain walls on the rest. */
  k.block4 = (m, plan, y0, y1, rows = {}) => sides(plan).forEach((f, i) => k.windows(m, f, -f.long / 2, f.long / 2, y0, y1, 0, rows[i] ?? []));
  k.P = P;
  return k;
}

const { PI, cos, sin, abs } = Math, SOUTH = 0, EAST = 1, NORTH = 2, WEST = 3;
const ring = (u, v, r, n = 8, from = 0.5) => Array.from({ length: n }, (_, i) => { const a = ((i + from) / n) * 2 * PI; return [u + r * cos(a), v + r * sin(a)]; });
/** An opening in a wall, with glass or something else at its back. */
const hole = (k, f, m, u, wide, y0, y1, o = {}) => ({ u0: u - wide / 2, u1: u + wide / 2, y0, y1, deep: 0.45, ...o, fill: (h, e) => k.pane(m, f, h.u0, h.u1, h.y0, h.y1, e) });
/** Two sloped strips that meet at a point, as on the edge of a gable. */
const gable = (k, m, f, u, half, base, top, d0, d1, thick = 0.4) => { for (const s of [-1, 1]) k.slab(m, f, s < 0 ? [[u - half, base], [u, top], [u, top + thick], [u - half, base + thick]] : [[u, top], [u + half, base], [u + half, base + thick], [u, top + thick]], d0, d1); };
/** The edge of a pointed or round opening, standing out from the wall. */
const hood = (k, m, f, u, half, foot, rise, d, wide = 0.3) => {
  const at = (r, h, i) => { const t = i / 12; if (h <= r) { const a = PI - t * PI; return [r * cos(a), h * sin(a)]; } const R = (r * r + h * h) / (2 * r), far = Math.asin(h / R), s = t <= 0.5 ? -1 : 1, a = far * (t <= 0.5 ? t * 2 : 2 - t * 2); return [s * (r - R + R * cos(a)), R * sin(a)]; };
  for (let i = 0; i < 12; i++) { const p = [i, i + 1].map((j) => at(half, rise, j)), q = [i, i + 1].map((j) => at(half + wide, rise + wide, j)); k.slab(m, f, [p[0], p[1], q[1], q[0]].map(([a, b]) => [u + a, foot + b]), 0, d); }
};

/** A thin rail that goes all the way around a spot. */
const hoopAround = (k, m, [u, v], r, y, n) => k.s.skin(m, [[r, y], [r + 0.04, y + 0.05], [r, y + 0.1], [r - 0.04, y + 0.05], [r, y]].map(([q, h]) => ring(u, v, q, n, 0).map(([a, b]) => k.P(a, b, h))), { cap: false });

/** Photos: https://commons.wikimedia.org/wiki/Category:Exterior_of_the_Cathedral_of_St._John_the_Baptist_(Savannah,_Georgia) */
function cathedral() {
  const k = builder(), W = "stone #ece8df", T = "stone #b3936c", S = "slate #4a535e", C = "copper #7fb09c", D = "wood #6d2a22", G = "gold #c9a24a", glass = "glass #39434c", dark = "stone #55504a", GR = "ashlar #a5a39d";
  const FLOOR = 2.3, LOW = -2;
  /** A square pier with a sloped top, a little gable on each outer face, and a brown band. */
  const pier = (u, v, r, y0, y1) => { k.square(W, u, v, [[r, y0], [r, y1]]); k.square(T, u, v, [[r + 0.12, y1 - 0.35], [r + 0.12, y1], [r * 0.6, y1 + 0.9]]); for (const f of sides(box(u - r, u + r, v - r, v + r))) { k.slab(W, f, [[-r, y1], [r, y1], [0, y1 + 1.5]], -0.3, 0.02); gable(k, T, f, 0, r + 0.1, y1, y1 + 1.55, -0.2, 0.18, 0.22); } };
  const pinnacle = (u, v, r, y0, y1, y2) => { k.square(W, u, v, [[r, y0], [r, y1]]); k.square(T, u, v, [[r + 0.12, y1 - 0.2], [r + 0.12, y1 + 0.1], [r * 0.8, y1 + 0.3], [0.07, y2 - 0.5]]); k.square(dark, u, v, [[0.18, y2 - 0.5], [0.18, y2 - 0.25], [0.02, y2]]); };
  for (const s of [-1, 1]) {
    const c = s * 8.75, plan = box(c - 4.1, c + 4.1, 0.5, 8.7), mid = 4.6;
    sides(plan).forEach((f, i) => {
      const h = f.long / 2, front = i === SOUTH, inner = i === (s < 0 ? EAST : WEST), wide = i === NORTH || inner;
      // The door stands under a steep gable.
      const holes = [...(front ? [hole(k, f, D, 0, 2.1, FLOOR, 7.4, { arch: true, rise: 2, deep: 0.9 })] : []), ...(wide ? [] : [hole(k, f, glass, 0, 0.95, 13.1, 18, { arch: true, rise: 1.3 })])];
      k.wall(W, f, -h, h, LOW, 22.3, 0, holes);
      if (front) { hood(k, T, f, 0, 1.05, 5.4, 2, 0.35, 0.35); k.slab(W, f, [[-2.4, 7.2], [2.4, 7.2], [0, 11.6]].map(([a, b]) => [a, b]), 0, 0.3); gable(k, T, f, 0, 2.6, 6.8, 11.6, 0, 0.6, 0.5); hood(k, T, f, 0, 1.05, 5.4, 2, 0.5, 0.4); }
      if (!wide) { k.block(T, f, -0.9, 0.9, 12.7, 13.05, 0, 0.3); hood(k, W, f, 0, 0.5, 16.7, 1.3, 0.2, 0.28); k.block(W, f, -1.75, 1.75, 19.5, 19.9, 0, 0.12); }
      k.mould(T, f, -h, h, [[0.02, 12.1], [0.25, 12.3], [0.25, 12.55], [0, 12.75]]); k.mould(T, f, -h, h, [[0.02, 22.1], [0.25, 22.3], [0.25, 22.6], [-0.4, 23.1]]);
    });
    // Two tall windows on each side of the bell floor.
    const up = box(c - 3.75, c + 3.75, 0.85, 8.35);
    sides(up).forEach((f) => {
      const h = f.long / 2;
      k.wall(W, f, -h, h, 22.6, 31.4, 0, [-1.05, 1.05].map((u) => hole(k, f, glass, u, 1.35, 23.6, 29, { arch: true, rise: 1.7 })));
      for (const u of [-1.05, 1.05]) { hood(k, T, f, u, 0.68, 27.3, 1.7, 0.2, 0.22); k.block(T, f, u - 0.06, u + 0.06, 23.6, 28.6, -0.45, -0.3); }
      for (const u of [-2, 0, 2]) k.block(T, f, u - 0.14, u + 0.14, 23.4, 27.4, 0, 0.2);
      k.block(T, f, -2.2, 2.2, 23, 23.45, 0, 0.28);
      if (s < 0) gable(k, T, f, 0, 2.6, 29.4, 33, 0, 0.3, 0.35); if (s < 0) k.slab(W, f, [[-2.4, 29.6], [2.4, 29.6], [0, 32.9]], -0.4, 0.05);
      k.mould(T, f, -h, h, [[0.02, 31], [0.22, 31.2], [0.22, 31.5], [-0.9, 32.2]]);
    });
    k.lid(W, up, 31.5);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { pier(c + a * 3.55, mid + b * 3.55, 1.05, LOW, 12.5); pier(c + a * 3.45, mid + b * 3.45, 0.95, 12.5, 22.6); pier(c + a * 3.35, mid + b * 3.35, 0.8, 22.6, 31.2); pinnacle(c + a * 3.1, mid + b * 3.1, 0.55, 31.4, 38.6, 42.6); }
    // An eight-sided belfry with a gable on every side, and the slate spire over it.
    const oct = ring(c, mid, 3.05);
    sides(oct).forEach((f, i) => {
      const h = f.long / 2;
      k.wall(W, f, -h, h, 31.5, 42, 0, [hole(k, f, dark, 0, 1.25, 34.5, 40, { arch: true, rise: 1.5, deep: 0.8 })]);
      hood(k, T, f, 0, 0.63, 38.5, 1.5, 0.15, 0.2); k.mould(T, f, -h, h, [[0.02, 33.6], [0.2, 33.8], [0.2, 34.1], [0, 34.3]]);
      k.slab(W, f, [[-h, 42], [h, 42], [0, 45]], -0.5, 0.02); gable(k, T, f, 0, h + 0.05, 42, 45, -0.3, 0.25, 0.3); k.turned(dark, f.at(0, 0, 0)[0], -f.at(0, 0, 0)[2], [[0.12, 45.2], [0.2, 45.7], [0.02, 46.1]], 6);
      const [x, , z] = f.at(h, 0, 0); k.square(T, x, -z, [[0.18, 41], [0.18, 43.2], [0.02, 44.2]]);
      if (i % 2 === 1) {
        // Copper dormers with a point, on every other side.
        const r = 2.15; const g = { at: (u, y, d) => f.at(u, y, d - (f.at(0, 0, 0) && 3.05 * cos(PI / 8) - r)) };
        k.block(C, g, -0.5, 0.5, 45.2, 48.2, -0.9, 0.25); k.block(dark, g, -0.28, 0.28, 45.7, 47.8, 0.2, 0.27); const [a, , b] = g.at(0, 0, -0.3); k.square(C, a, -b, [[0.62, 48.1], [0.5, 48.5], [0.03, 52.4]], (Math.atan2(f.out[1], f.out[0]) * 180) / PI);
      }
    });
    const SPIRE = [[2.95, 42], [2.7, 43.4], [0.32, 61.6]];
    k.s.skin(S, SPIRE.map(([r, y]) => ring(c, mid, r).map(([a, b]) => k.P(a, b, y))), { cap: true });
    for (let i = 0; i < 8; i++) { const [a, b] = [2.74, 0.34].map((r) => ring(c, mid, r)[i]); k.s.bar(C, k.P(...a, 43.4), k.P(...b, 61.6), 0.16); }
    k.turned(C, c, mid, [[0.42, 61.3], [0.55, 61.8], [0.4, 62.2], [0.5, 62.6], [0.12, 63.1]], 10);
    k.s.bar(G, k.P(c, mid, 63), k.P(c, mid, 65.5), 0.2); k.s.bar(G, k.P(c - 0.75, mid, 64.6), k.P(c + 0.75, mid, 64.6), 0.2); k.turned(G, c, mid, [[0.02, 64.2], [0.36, 64.6], [0.02, 65]], 8);
  }
  // The front of the nave, between the towers: three doors' middle one, a row of small arches, the rose window and a steep gable.
  const f = sides(box(-4.7, 4.7, 0.9, 9))[SOUTH], h = 4.7;
  k.wall(W, f, -h, h, LOW, 24.3, 0, [hole(k, f, D, 0, 2.7, FLOOR, 8.6, { arch: true, rise: 2.6, deep: 1.1 }), ...[-3, -2, -1, 0, 1, 2, 3].map((i) => hole(k, f, i % 3 ? glass : W, i * 1.12, 0.62, 12.6, 14.9, { arch: true, rise: 0.7, deep: 0.3 }))]);
  k.slab(W, f, [[-h, 24.3], [h, 24.3], [0, 33.3]], -0.6, 0); gable(k, T, f, 0, h + 0.05, 24.1, 33.3, -0.6, 0.35, 0.55);
  k.s.bar(G, f.at(0, 33.6, -0.1), f.at(0, 35.7, -0.1), 0.2); k.s.bar(G, f.at(-0.65, 35, -0.1), f.at(0.65, 35, -0.1), 0.2);
  hood(k, T, f, 0, 0.8, 26.6, 1.7, 0.2, 0.25); k.slab(dark, f, [[-0.75, 26.6], [0.75, 26.6], [0, 28.2]], 0, 0.08);
  k.hoop(T, f, [0, 18.8], [[2.75, 0.02], [2.75, 0.3], [2.4, 0.3], [2.35, 0.06]], 40); k.hoop(glass, f, [0, 18.8], [[2.36, 0.06], [0, 0.06]], 40); k.hoop(T, f, [0, 18.8], [[0.62, 0.06], [0.62, 0.2], [0.42, 0.2], [0.4, 0.06]], 20);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; k.s.bar(T, f.at(0.6 * cos(a), 18.8 + 0.6 * sin(a), 0.14), f.at(1.75 * cos(a), 18.8 + 1.75 * sin(a), 0.14), 0.09); k.hoop(T, f, [1.9 * cos(a + PI / 12), 18.8 + 1.9 * sin(a + PI / 12)], [[0.46, 0.08], [0.46, 0.2], [0.36, 0.2], [0.36, 0.08]], 10); }
  hood(k, T, f, 0, 3.15, 19.6, 4, 0.35, 0.3);
  for (let i = -3; i <= 3; i++) { gable(k, T, f, i * 1.12, 0.52, 14.6, 16, 0, 0.3, 0.16); k.block(T, f, i * 1.12 - 0.52 - 0.06, i * 1.12 - 0.52 + 0.06, 12.6, 14.6, 0, 0.25); }
  k.block(T, f, -h, h, 12.1, 12.5, 0, 0.3);
  k.slab(W, f, [[-2.4, FLOOR], [-1.7, FLOOR], [-1.7, 6.2], [0, 9.8], [1.7, 6.2], [1.7, FLOOR], [2.4, FLOOR], [2.4, 8], [0, 12.6], [-2.4, 8]], 0, 1.1); hood(k, T, f, 0, 1.4, 6, 2.6, 1.2, 0.4); gable(k, T, f, 0, 2.6, 7.6, 12.6, 0, 1.3, 0.5);
  for (const s of [-1, 1]) { const [x, , z] = f.at(s * 2.7, 0, 0.6); pinnacle(x, -z, 0.42, FLOOR, 9, 12); }
  // The long nave with low aisles, the crossing arms, and the sloped end of the choir.
  k.ridge(S, W, [-6.6, 6.6, 1.5, 57.5], 20.2, 29.1, "v", { cut: [0, 5], over: 0.5 });
  for (const s of [-1, 1]) {
    for (const [v0, v1, u] of [[8.7, 33, 11.3], [46, 57, 10.9]]) {
      const f = sides(s > 0 ? box(0, u, v0, v1) : box(-u, 0, v0, v1))[s > 0 ? EAST : WEST], h = f.long / 2, n = Math.round(f.long / 4.9);
      k.windows(W, f, -h, h, LOW, 15.2, 0, [{ y0: 5.6, y1: 12.4, wide: 1.3, n, arch: true }], glass); k.block(W, f, -h, h, LOW, FLOOR, 0, 0.25); k.mould(T, f, -h, h, [[0.02, 14.6], [0.35, 14.9], [0.35, 15.3], [0, 15.4]]);
      k.face(S, [0, 1, 0], k.P(s * (u + 0.35), v0, 15.2), k.P(s * (u + 0.35), v1, 15.2), k.P(s * 6.5, v1, 17.8), k.P(s * 6.5, v0, 17.8));
      const c = sides(s > 0 ? box(0, 6.6, v0, v1) : box(-6.6, 0, v0, v1))[s > 0 ? EAST : WEST]; k.windows(W, c, -h, h, 17, 20.2, 0, [{ y0: 18, y1: 19.6, wide: 1.1, n }], glass);
      for (let i = 0; i <= n; i++) { const [x, , z] = f.at(-h + (f.long * i) / n, 0, 0.35); k.square(W, x, -z, [[0.62, LOW], [0.55, 9]]); k.square(W, x, -z, [[0.5, 9], [0.5, 15.4]]); pinnacle(x, -z, 0.42, 15.2, 17, 20); }
    }
    const arm = s > 0 ? box(0, 15.6, 32.8, 46.2) : box(-14.9, 0, 32.8, 46.2);
    sides(arm).forEach((f, i) => {
      if (i === (s > 0 ? WEST : EAST)) return; const h = f.long / 2, end = i === EAST || i === WEST;
      k.windows(W, f, -h, h, LOW, 20, 0, end ? [{ y0: 7.5, y1: 17.8, wide: 1.5, n: 3, arch: true, from: -3.6, to: 3.6 }] : [], glass); k.block(W, f, -h, h, LOW, FLOOR, 0, 0.25); k.mould(T, f, -h, h, [[0.02, 19.5], [0.3, 19.8], [0.3, 20.1], [0, 20.2]]);
      if (end) { gable(k, T, f, 0, h, 19.9, 29.1, -0.4, 0.35, 0.5); hood(k, T, f, 0, 3.8, 15.4, 4.6, 0.25, 0.3); k.hoop(glass, f, [0, 23], [[1.1, 0.05], [0, 0.05]], 20); k.hoop(T, f, [0, 23], [[1.4, 0.02], [1.4, 0.22], [1.1, 0.22], [1.1, 0.03]], 20); for (const e of [-1, 1]) { const [x, , z] = f.at(e * (h - 0.2), 0, 0); k.square(W, x, -z, [[0.95, LOW], [0.85, 20]]); pinnacle(x, -z, 0.6, 20, 23, 27); } }
    });
    k.ridge(S, W, s > 0 ? [-2, 15.6, 32.8, 46.2] : [-14.9, 2, 32.8, 46.2], 20, 29.1, "u", { over: 0.4 });
  }
  // The east end, then a low link to the rectory behind.
  const end = [[10.9, 57], [6.6, 60.2], [-6.6, 60.2], [-10.9, 57]].map(([a, b]) => [a, b]), chancel = [[-10.9, 50], [10.9, 50], ...end];
  sides(chancel).forEach((f, i) => { if (i > 1 && i < 5) { k.windows(W, f, -f.long / 2, f.long / 2, LOW, 15.4, 0, [{ y0: 6, y1: 12, wide: 1.2, n: i === 3 ? 3 : 1, arch: true }], glass); k.mould(T, f, -f.long / 2, f.long / 2, [[0.02, 14.6], [0.35, 14.9], [0.35, 15.3], [0, 15.4]]); } });
  k.cap(S, chancel, 15.3, [0, 55, 20.4]);
  sides(box(-6.6, 6.6, 40, 57.5)).forEach((f, i) => i === NORTH && k.wall(W, f, -6.6, 6.6, 15, 20.2, 0));
  k.block4(W, box(-7.5, 7.5, 60.2, 65.7), LOW, 10.8, { [EAST]: [{ y0: 5, y1: 7.4, wide: 1, n: 2 }], [WEST]: [{ y0: 5, y1: 7.4, wide: 1, n: 2 }] }); k.lid("roofing #8c8a85", box(-7.5, 7.5, 60.2, 65.7), 10.8);
  const house = box(-8.6, 13.5, 65.6, 81), rows = (n) => [2.6, 6.8, 11].map((y) => ({ y0: y, y1: y + 2.2, wide: 1.1, n }));
  k.block4(W, house, LOW, 15, { [SOUTH]: rows(5), [NORTH]: rows(5), [EAST]: rows(4), [WEST]: rows(4) }); k.ledge(T, house, [[0, 14.6], [0.4, 14.9], [0.4, 15.3], [-0.2, 15.4]]); k.ridge(S, W, [-8.6, 13.5, 65.6, 81], 15.2, 18, "u", { cut: [6, 6], over: 0.4 });
  // The raised terrace with its granite steps.
  k.block4(GR, box(-13.2, 13.2, -4.4, 1), LOW, FLOOR); k.lid(GR, box(-13.2, 13.2, -4.4, 1), FLOOR);
  const t = sides(box(-13.2, 13.2, -4.4, 1))[SOUTH]; for (let i = 0; i < 12; i++) k.block(GR, t, -5.4, 5.4, LOW, FLOOR - 0.19 * (i + 1), i * 0.32, (i + 1) * 0.32);
  for (const s of [-1, 1]) { k.block(dark, t, s > 0 ? 5.5 : -13.1, s > 0 ? 13.1 : -5.5, FLOOR + 0.95, FLOOR + 1.02, -0.2, -0.14); k.row(dark, t, s > 0 ? 5.5 : -13.1, s > 0 ? 13.1 : -5.5, 0.4, 0.05, FLOOR, FLOOR + 0.95, -0.2, -0.15); }
  return k;
}

/** Photos: https://commons.wikimedia.org/wiki/Category:Savannah_City_Hall_(Georgia) */
function cityHall() {
  const k = builder(), W = "stone #cdbda0", T = "stone #bfae90", GR = "ashlar #a8a49b", G = "gold #d3a83f", L = "stone #ebe9e3", R = "roofing #a9a8a3", glass = "glass #39424a", iron = "metal #2f3336";
  const LOW = -8.5, plan = box(-13, 13, 0, 25), half = 13;
  /** One tall front: granite below, two floors between flat columns, and a top floor under its own ledge. */
  const front = (f, u0, u1, n, below = []) => {
    const cells = (y0, y1, wide) => ({ y0, y1, wide, n, from: u0 + 0.9, to: u1 - 0.9 });
    k.windows(GR, f, u0, u1, LOW, 5.2, 0, [...below, cells(1.6, 4.1, 1.5)], glass);
    for (let y = 1.2; y < 4.7; y += 0.6) k.mould("ashlar #8f8b83", f, u0, u1, [[0.01, y], [0.02, y + 0.08]]);
    k.mould(GR, f, u0, u1, [[0.02, 4.7], [0.3, 4.9], [0.3, 5.2], [0.1, 5.3]]); k.block(T, f, u0, u1, 5.2, 6.1, 0, 0.18);
    k.windows(W, f, u0, u1, 5.2, 13.7, 0, [cells(6.4, 9.6, 1.2), cells(11.1, 13.2, 1.2)], glass);
    k.windows(W, f, u0, u1, 15, 19, 0, [cells(15.9, 18, 1.15)], glass);
    const step = (u1 - u0 - 1.8) / n; for (let i = 0; i < n; i++) { const u = u0 + 0.9 + step * (i + 0.5); k.slab(T, f, [[u - 0.95, 10], [u + 0.95, 10], [u, 10.75]], 0, 0.35); k.block(T, f, u - 0.75, u + 0.75, 6.1, 6.35, 0, 0.2); k.block(T, f, u - 0.75, u + 0.75, 10.85, 11.05, 0, 0.2); }
    for (const u of [u0 + 0.5, u1 - 0.5]) { k.block(W, f, u - 0.5, u + 0.5, 6.1, 13.6, 0, 0.3); k.block(T, f, u - 0.6, u + 0.6, 6.1, 6.6, 0, 0.4); k.block(T, f, u - 0.62, u + 0.62, 13.1, 13.65, 0, 0.42); k.block(W, f, u - 0.5, u + 0.5, 15.1, 18.8, 0, 0.25); }
    ledges(f, u0, u1);
  };
  const ledges = (f, u0, u1) => { k.block(W, f, u0, u1, 19.6, 21.2, -0.4, 0.05); k.block(T, f, u0, u1, 21.1, 21.4, -0.5, 0.18); };
  k.ledge(T, plan, [[0.3, 13.6], [0.35, 14.3], [0.7, 14.6], [1.05, 14.8], [1.05, 15.1], [0, 15.25]]); k.ledge(T, [[-13, 0], [-4.6, 0], [-4.6, 3.6], [4.6, 3.6], [4.6, 0], [13, 0], [13, 25], [-13, 25]], [[0.05, 18.8], [0.4, 19.1], [0.75, 19.3], [0.75, 19.6], [0.1, 19.75]]);
  const deep = [{ y0: -3.6, y1: -1, wide: 1.4, n: 2 }, { y0: -7, y1: -5, wide: 1.4, n: 2 }];
  sides(plan).forEach((f, i) => {
    if (i === SOUTH) { front(f, -half, -4.6, 2); front(f, 4.6, half, 2); }
    else if (i === NORTH) { const c = (n) => [{ y0: -7, y1: -5, wide: 1.4, n, from: -12, to: -5.4 }, { y0: -3.6, y1: -1, wide: 1.4, n, from: -12, to: -5.4 }]; front(f, -half, -4.6, 2, c(2)); front(f, 4.6, half, 2, c(2).map((r) => ({ ...r, from: 5.4, to: 12 }))); k.windows(GR, f, -4.6, 4.6, LOW, 5.2, 0, [{ y0: -6.8, y1: -4.8, wide: 1.4, n: 3 }, { y0: -2.6, y1: -0.4, wide: 1.4, n: 3 }, { y0: 1.8, y1: 4, wide: 1.4, n: 3 }], glass); k.windows(W, f, -4.6, 4.6, 5.2, 19, 0, [{ y0: 6.4, y1: 8.6, wide: 1.4, n: 3 }, { y0: 10.6, y1: 12.8, wide: 1.4, n: 3 }, { y0: 15.9, y1: 18, wide: 1.4, n: 3 }], glass); ledges(f, -4.6, 4.6); }
    else { front(f, -12.5, -4, 2, deep); front(f, -4, 4, 2); front(f, 4, 12.5, 2, deep.map((r) => ({ ...r, from: 5, to: 12 }))); }
  });
  // Behind the parapet stands a flat roof, with a set-back middle over the porch.
  k.lid(R, [[-13, 0], [-4.6, 0], [-4.6, 3.6], [4.6, 3.6], [4.6, 0], [13, 0], [13, 25], [-13, 25]], 20.4);
  const s = sides(plan)[SOUTH];
  k.wall(GR, s, -4.6, 4.6, LOW, 5.2, 0, [-3, 0, 3].map((u) => hole(k, s, "stone #3b3a38", u, 2.2, 0, 3.9, { arch: true, deep: 1.6 })));
  for (const u of [-3, 0, 3]) k.hoop("ashlar #8f8b83", s, [u, 2.8], [[1.7, 0.02], [1.7, 0.12], [1.1, 0.12], [1.1, 0]], 20, 0, 0.5);
  k.block(T, s, -4.6, 4.6, 4.9, 5.35, -2.6, 0.3);
  // The porch goes back 2.6 m behind two tall columns.
  const inner = sides(box(-4.6, 4.6, 2.6, 9))[SOUTH]; k.windows(W, inner, -4.6, 4.6, 5.2, 13.7, 0, [{ y0: 5.9, y1: 9.2, wide: 1.3, n: 3 }, { y0: 11, y1: 13.1, wide: 1.3, n: 3 }], glass);
  for (const e of [-1, 1]) { k.face(W, [-e, 0, 0], k.P(e * 4.6, 0, 5.2), k.P(e * 4.6, 2.6, 5.2), k.P(e * 4.6, 2.6, 13.7), k.P(e * 4.6, 0, 13.7)); k.face(W, [-e, 0, 0], k.P(e * 4.6, 0, 15), k.P(e * 4.6, 3.6, 15), k.P(e * 4.6, 3.6, 21.2), k.P(e * 4.6, 0, 21.2)); }
  for (const u of [-1.75, 1.75]) { k.square(T, u, 0.35, [[0.62, 5.3], [0.62, 6.3]]); k.turned(W, u, 0.35, [[0.62, 6.3], [0.52, 6.7], [0.5, 9.5], [0.43, 12.7], [0.6, 13]], 16); k.block(T, s, u - 0.75, u + 0.75, 12.9, 13.65, -0.9, 0.2); k.square(T, u, 0.2, [[0.4, 15.1], [0.4, 16.2]]); k.turned(L, u, 0.2, [[0.4, 16.2], [0.36, 17.4], [0.42, 18.3], [0.2, 18.7], [0.24, 19.1], [0.05, 19.4]], 8); }
  const rail = (f, u0, u1, y, d) => { k.block(T, f, u0, u1, y + 0.75, y + 0.95, d - 0.3, d); k.row(T, f, u0, u1, 0.42, 0.17, y, y + 0.75, d - 0.24, d - 0.07); };
  rail(s, -4.5, 4.5, 5.35, 0.1); k.block(W, s, -4.6, 4.6, 13.6, 15.2, -3.6, 0.1); rail(s, -4.5, 4.5, 15.2, 0.1);
  const attic = sides(box(-4.6, 4.6, 3.6, 9))[SOUTH]; k.windows(W, attic, -4.6, 4.6, 15, 20.6, 0, [{ y0: 15.9, y1: 18, wide: 1.15, n: 3 }], glass); 
  // The clock tower: a square base, a belt with four clocks, and the gold dome with white ribs.
  const c = [0.2, 11.4], r = 5.05, base = box(c[0] - r, c[0] + r, c[1] - r, c[1] + r), room = box(c[0] + 1, c[0] + 10.5, 16.4, 21.6);
  k.block4(W, room, 20.3, 22.9); k.lid(R, room, 22.9);
  sides(base).forEach((f) => {
    k.wall(W, f, -r, r, 20.3, 25.2, 0); for (const u of [-r + 0.5, -1.7, 1.7, r - 0.5]) k.block(W, f, u - 0.42, u + 0.42, 20.4, 24.4, 0, 0.22);
    k.mould(T, f, -r - 0.5, r + 0.5, [[0.05, 24.3], [0.3, 24.6], [0.6, 24.8], [0.6, 25.2], [-1, 25.3]]);
    rail(f, -r + 0.7, -1.9, 25.25, 0.05); rail(f, 1.9, r - 0.7, 25.25, 0.05);
    // The clock stands in a small temple front with a scroll on top.
    k.block(W, f, -1.75, 1.75, 25.2, 28.4, -1.4, 0.05); for (const u of [-1.5, 1.5]) k.block(T, f, u - 0.22, u + 0.22, 25.3, 28.1, 0, 0.25); k.mould(T, f, -2, 2, [[0.05, 28], [0.45, 28.3], [0.45, 28.6], [-1, 28.7]]); k.slab(T, f, [[-2.1, 28.6], [2.1, 28.6], [0, 29.8]], -1.2, 0.35);
    k.hoop(T, f, [0, 26.75], [[1.25, 0.05], [1.25, 0.22], [1.08, 0.22], [1.05, 0.1]], 28); k.hoop("lamp #f3f1e6", f, [0, 26.75], [[1.06, 0.1], [0, 0.1]], 28);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; k.s.bar(iron, f.at(0.8 * cos(a), 26.75 + 0.8 * sin(a), 0.12), f.at(0.98 * cos(a), 26.75 + 0.98 * sin(a), 0.12), 0.06); } k.s.bar(iron, f.at(0, 26.75, 0.13), f.at(-0.52, 26.6, 0.13), 0.08); k.s.bar(iron, f.at(0, 26.75, 0.13), f.at(0.1, 25.95, 0.13), 0.06);
    for (const e of [-1, 1]) k.hoop(T, f, [e * 0.75, 30.1], [[0.5, -0.6], [0.5, -0.2], [0.2, -0.2], [0.2, -0.6]], 14); const [x, , z] = f.at(0, 0, -0.4); k.turned(T, x, -z, [[0.35, 29.6], [0.25, 30.6], [0.4, 31.1], [0.05, 31.7]], 8);
  });
  k.lid(R, base, 25.25);
  for (const e of [-1, 1]) for (const n of [-1, 1]) { const [x, y] = [c[0] + e * (r - 0.35), c[1] + n * (r - 0.35)]; k.square(T, x, y, [[0.42, 25.2], [0.42, 28.6]]); k.turned(T, x, y, [[0.25, 28.6], [0.45, 29.2], [0.3, 29.8], [0.05, 30.5]], 8); }
  k.turned(W, ...c, [[4.5, 25.2], [4.5, 28], [4.85, 28.3], [4.85, 28.7], [4.6, 28.8]], 40);
  for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * 2 * PI, [x, y] = [c[0] + 4.4 * cos(a), c[1] + 4.4 * sin(a)]; k.square(glass, x, y, [[0.4, 26.1], [0.4, 27.5]], (a * 180) / PI); }
  const dome = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * 1.2; return [4.5 * cos(a), 28.8 + 6.2 * sin(a)]; }), top = dome.at(-1);
  k.turned(G, ...c, [...dome, [1.55, 34.9]], 48);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; for (let j = 0; j + 1 < dome.length; j++) { const p = (d) => k.P(c[0] + (d[0] + 0.05) * cos(a), c[1] + (d[0] + 0.05) * sin(a), d[1]); k.s.bar(L, p(dome[j]), p(dome[j + 1]), 0.42, 0.16); } }
  // The white lantern, its iron rail, a small gold roof and the flagpole.
  k.turned(L, ...c, [[1.75, top[1] - 0.3], [1.7, 35.2], [2, 35.5], [2, 35.8], [1.3, 35.85]], 24);
  hoopAround(k, iron, c, 1.9, 36.85, 24); for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, p = (y) => k.P(c[0] + 1.9 * cos(a), c[1] + 1.9 * sin(a), y); k.s.bar(iron, p(35.8), p(36.9), 0.06); }
  k.turned("stone #6b6a66", ...c, [[0.8, 35.8], [0.8, 38.6]], 12); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; k.turned(L, c[0] + 1.3 * cos(a), c[1] + 1.3 * sin(a), [[0.22, 35.8], [0.17, 36.1], [0.15, 38.2], [0.24, 38.5]], 8); }
  k.turned(L, ...c, [[1.5, 38.5], [1.9, 38.8], [1.9, 39.1], [1.6, 39.2]], 24); k.turned(G, ...c, [[1.6, 39.2], [1.35, 39.8], [0.85, 40.6], [0.6, 41.1], [0.45, 41.6]], 20); k.turned(L, ...c, [[0.45, 41.5], [0.45, 41.9], [0.1, 42]], 10); k.turned(L, ...c, [[0.09, 42], [0.05, 48.5], [0.12, 48.6], [0.02, 48.8]], 8);
  return k;
}

/** Photos: https://commons.wikimedia.org/wiki/Category:Forsyth_Park_Fountain */
function fountain() {
  const k = builder(), W = "stone #f1f0ea", B = "water #5a6f74", J = "stone #dfe9ec", iron = "metal #2c302f";
  // The pool, with a low rim. The scan has its water 0.2 m below the walk.
  k.turned("stone #c9c8c0", 0, 0, [[9.3, -0.6], [9.3, 0.3], [8.9, 0.35], [8.8, 0.3], [8.8, -0.1]], 48); k.lid(B, ring(0, 0, 8.9, 48), 0.06);
  // A stepped foot, the great column, a wide basin, a smaller one, and the standing figure.
  k.s.skin(W, [[2.3, 0], [2.3, 0.45], [1.75, 0.5], [1.65, 0.75]].map(([r, y]) => ring(0, 0, r, 8).map(([a, b]) => k.P(a, b, y))));
  k.turned(W, 0, 0, [[1.15, 0.7], [0.95, 0.9], [0.85, 1.1], [0.85, 1.9], [0.95, 2], [1.15, 2.2], [1.7, 2.45], [2.2, 2.65], [2.35, 2.8], [2.4, 2.98], [2.25, 3], [2.15, 2.88]], 32); k.lid(B, ring(0, 0, 2.2, 24), 2.9);
  k.turned(W, 0, 0, [[0.62, 2.88], [0.5, 3.05], [0.34, 3.3], [0.42, 3.9], [0.5, 4.2], [0.75, 4.5], [1.1, 4.75], [1.3, 5.02], [1.2, 5.08], [1.1, 4.98]], 24); k.lid(B, ring(0, 0, 1.12, 20), 5);
  k.turned(W, 0, 0, [[0.3, 4.98], [0.28, 5.15], [0.21, 5.5], [0.17, 5.75], [0.22, 5.95], [0.23, 6.08], [0.09, 6.18], [0.08, 6.24], [0.13, 6.34], [0.13, 6.44], [0.04, 6.54]], 12);
  k.s.bar(W, [0.2, 6.06, 0], [0.34, 6.42, 0.05], 0.08); k.s.bar(W, [0.35, 5.7, 0.05], [0.35, 6.7, 0.05], 0.05); k.turned(W, 0.35, -0.05, [[0.03, 6.62], [0.09, 6.74], [0.02, 6.84]], 8); k.s.bar(W, [-0.21, 6.05, 0], [-0.27, 5.6, 0.12], 0.08);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, x = 1.95 * cos(a), y = 1.95 * sin(a); k.turned(W, x, y, [[0.12, 0.45], [0.09, 0.65], [0.24, 0.85], [0.26, 0.95]], 10); }
  // Four mermen blow shells, and swans stand between them. Water falls in thin arcs.
  const arc = (a, r0, y0, r1, y1, up) => { const p = (t) => { const r = r0 + (r1 - r0) * t; return [r * cos(a), y0 + (y1 - y0) * t + up * 4 * t * (1 - t), -r * sin(a)]; }; for (let i = 0; i < 6; i++) k.s.bar(J, p(i / 6), p((i + 1) / 6), 0.05); };
  for (let i = 0; i < 4; i++) {
    const a = ((i + 0.5) / 4) * 2 * PI, x = 5 * cos(a), y = 5 * sin(a); k.square(W, x, y, [[0.45, -0.1], [0.4, 0.2]], (a * 180) / PI); k.turned(W, x, y, [[0.38, 0.2], [0.42, 0.42], [0.25, 0.7], [0.32, 0.95], [0.29, 1.06], [0.1, 1.13], [0.15, 1.24], [0.15, 1.36], [0.04, 1.46]], 12);
    for (const e of [-1, 1]) { const q = [x - e * 0.28 * sin(a), y + e * 0.28 * cos(a)]; k.s.bar(W, k.P(...q, 1), k.P(5.35 * cos(a) - e * 0.3 * sin(a), 5.35 * sin(a) + e * 0.3 * cos(a), 1.1), 0.11); k.s.bar(W, k.P(5.35 * cos(a) - e * 0.3 * sin(a), 5.35 * sin(a) + e * 0.3 * cos(a), 1.1), k.P(5.3 * cos(a), 5.3 * sin(a), 1.36), 0.09); } k.s.bar(W, k.P(5.15 * cos(a), 5.15 * sin(a), 1.3), k.P(5.48 * cos(a), 5.48 * sin(a), 1.48), 0.13);
    k.s.bar(W, k.P(x, y, 0.3), k.P(5.6 * cos(a + 0.08), 5.6 * sin(a + 0.08), 0.5), 0.2); arc(a, 5.45, 1.45, 7.4, 0.06, 0.5);
    const b = (i / 4) * 2 * PI, u = 6.2 * cos(b), v = 6.2 * sin(b); k.turned(W, u, v, [[0.2, 0], [0.3, 0.25], [0.1, 0.45], [0.06, 0.8], [0.02, 0.95]], 8);
  }
  for (let i = 0; i < 16; i++) arc((i / 16) * 2 * PI, 2.35, 2.9, 5.4 + (i % 2) * 0.9, 0.06, 0.55);
  // The iron fence around it.
  for (const y of [0.35, 1]) hoopAround(k, iron, [0, 0], 11.02, y, 48); for (let i = 0; i < 144; i++) { const a = (i / 144) * 2 * PI, p = (y) => [11.02 * cos(a), y, 11.02 * sin(a)]; k.s.bar(iron, p(-0.2), p(1.12), i % 6 ? 0.05 : 0.11); }
  return k;
}

/** Photos: https://commons.wikimedia.org/wiki/Category:Savannah_Cotton_Exchange */
function cotton() {
  const k = builder(), W = "brick #a04a38", T = "stone #96402f", C = "copper #8cbca6", R = "brick #8b4a3b", B = "metal #2e3134", glass = "glass #46525a", F = "roofing #9c9a94", LOW = -10.5;
  const plan = box(-6.7, 6.7, 0, 21.9), [s, e, n, w] = sides(plan), h = 6.7;
  // The front on Factors Walk: a great arched door between two bays of windows, and three floors.
  const bays = [-4.9, 4.9], pair = (y0, y1) => bays.flatMap((u) => [u - 0.62, u + 0.62].map((x) => hole(k, s, glass, x, 1.05, y0, y1)));
  k.wall(W, s, -h, h, LOW, 12.4, 0, [hole(k, s, B, 0, 3.3, 0.5, 6.3, { arch: true, deep: 0.9 }), ...pair(1.4, 3.3), ...pair(5, 7), ...pair(9, 10.9), ...[-0.8, 0.8].map((x) => hole(k, s, glass, x, 1.1, 9, 10.9))]);
  k.hoop(T, s, [0, 4.65], [[2.45, 0], [2.45, 0.3], [2.05, 0.3], [2.05, 0.15], [1.65, 0.15], [1.65, 0]], 24, 0, 0.5); k.hoop(glass, s, [0, 4.7], [[1.5, -0.82], [0, -0.82]], 20, 0, 0.5); k.block(B, s, -1.65, 1.65, 4.3, 4.7, -0.9, -0.6);
  for (const u of [-6.3, -2.85, 2.85, 6.3]) { k.block(T, s, u - 0.38, u + 0.38, 0.5, 7.6, 0, 0.32); k.block(T, s, u - 0.48, u + 0.48, 4, 4.6, 0, 0.42); k.block(T, s, u - 0.48, u + 0.48, 7.1, 7.7, 0, 0.42); k.block(T, s, u - 0.34, u + 0.34, 8.9, 11.5, 0, 0.25); }
  for (const u of bays) k.block(T, s, u - 1.3, u + 1.3, 3.7, 4.6, 0, 0.15);
  k.block(T, s, -h, h, 7.7, 8.5, 0, 0.3); k.mould(C, s, -h, h, [[0.3, 8.5], [0.6, 8.65], [0.6, 8.8], [0, 8.95]]); k.block(T, s, -h, h, 11.5, 12, 0, 0.2); k.mould(C, s, -h, h, [[0.2, 12], [0.6, 12.15], [0.6, 12.35], [-0.4, 12.5]]);
  for (const q of [-1, 1]) { const [a, b] = q < 0 ? [-6.6, -3.2] : [3.2, 6.6]; k.block(T, s, a, b, 13.05, 13.25, -0.35, 0.05); k.row(T, s, a, b, 0.4, 0.18, 12.4, 13.05, -0.25, -0.05); k.block(T, s, q * 6.4 - 0.3, q * 6.4 + 0.3, 12.4, 14, -0.5, 0.1); }
  k.block(W, s, -3.1, 3.1, 12.4, 13.8, -0.5, 0.15); k.block(T, s, -1.6, 1.6, 12.75, 13.5, 0.1, 0.28); k.mould(C, s, -3.2, 3.2, [[0.15, 13.7], [0.45, 13.85], [0.45, 14], [-0.5, 14.05]]); k.slab(T, s, [[-2.1, 14], [2.1, 14], [0, 15.7]], -0.5, 0.2); gable(k, C, s, 0, 2.3, 13.9, 15.7, -0.5, 0.4, 0.14);
  // The river side goes down two more floors, with a passage for the ramp and an iron balcony.
  const rows = [{ y0: 9, y1: 11.2, wide: 1.5, n: 3 }, { y0: 0.4, y1: 2.6, wide: 1.6, n: 4 }];
  k.wall("brick #8d5a4a", n, -h, h, LOW, 12.4, 0, [hole(k, n, "stone #26231f", 0, 7, LOW, -3.6, { deep: 2.5 }), ...rows.flatMap((r) => Array.from({ length: r.n }, (_, i) => hole(k, n, glass, -5.6 + (11.2 * (i + 0.5)) / r.n, r.wide, r.y0, r.y1))), hole(k, n, glass, 0, 3.4, 4, 7.6, { arch: true }), ...[-4.5, 4.5].map((u) => hole(k, n, glass, u, 1.9, 4, 7))]);
  for (const y of [-0.4, 3.3, 8.2]) { k.block(B, n, -h, h, y - 0.2, y, 0, 1.1); k.block(B, n, -h, h, y + 0.95, y + 1.02, 1.04, 1.1); k.row(B, n, -h, h, 0.45, 0.05, y, y + 0.95, 1.04, 1.09); } for (const u of [-3.5, 0, 3.5]) k.block(B, n, u - 0.16, u + 0.16, LOW, -3.4, -0.3, 0.02); k.mould(T, n, -h, h, [[0, 11.7], [0.4, 12], [0.4, 12.4], [-0.3, 12.45]]);
  for (const f of [e, w]) { k.windows("brick #8d5a4a", f, -10.95, 10.95, LOW, 12.4, 0, [{ y0: 10.6, y1: 11.8, wide: 0.9, n: 6 }], glass); k.block(W, f, -10.95, 10.95, 12.2, 13, -0.35, 0.02); }
  k.lid(F, plan, 12.3); k.cap(R, box(-5.6, 5.6, 0.5, 7.3), 12.3, [0, 3.9, 16.6]);
  k.turned(C, 0.3, 3.9, [[1, 14.4], [1, 15.5], [0.85, 15.6], [0.85, 16.9], [1.05, 17], [1.05, 17.15], [0.85, 17.6], [0.5, 18.1], [0.2, 18.4], [0.25, 18.8], [0.05, 19.3]], 8); k.turned("metal #3f6a5a", 0.3, 3.9, [[0.87, 15.8], [0.87, 16.8]], 8);
  for (const [u, v] of [[-3, 16.6], [6.2, 12.2], [-6.2, 12.2]]) k.square(W, u, v, [[0.5, 12.3], [0.5, 14.4], [0.6, 14.4], [0.6, 14.6]]);
  return k;
}

/** Photos: https://commons.wikimedia.org/wiki/Category:Independent_Presbyterian_Church_(Savannah,_Georgia). Its front faces Bull Street, so here the axes are [north, west], with the front at zero. */
function presbyterian() {
  const k = builder(), W = "ashlar #b9b9b3", L = "paint #f0f0ec", R = "metal #8d9a94", C = "copper #8fb8a6", D = "wood #6f4023", glass = "glass #465058", dark = "glass #2c3033", LOW = -1.5;
  // Along v from the front: porch 0 to 8.6, nave 8.6 to 41.9, and the hall behind.
  const nave = [-13.6, 13.4, 9, 41.9], mid = 0;
  const N = box(...nave); k.block4(W, N, LOW, 13, { [EAST]: [{ y0: 2.2, y1: 9.6, wide: 2, n: 6, arch: true }], [WEST]: [{ y0: 2.2, y1: 9.6, wide: 2, n: 6, arch: true }], [SOUTH]: [{ y0: 2.2, y1: 9.6, wide: 2, n: 1, arch: true, from: -13.4, to: -8.8 }, { y0: 2.2, y1: 9.6, wide: 2, n: 1, arch: true, from: 8.8, to: 13.4 }] });
  k.ledge(L, N, [[0.05, 11.6], [0.1, 12.4], [0.6, 12.7], [0.7, 13.1], [0, 13.2]]); k.ridge(R, L, nave, 13, 19, "v", { over: 0.8 });
  for (const f of [sides(N)[SOUTH], sides(N)[NORTH]]) gable(k, L, f, 0, 13.9, 12.8, 19, -0.1, 0.4, 0.45);
  for (const f of [sides(N)[EAST], sides(N)[WEST]]) for (let i = 0; i < 6; i++) { const u = -f.long / 2 + (f.long * (i + 0.5)) / 6; for (let x = -0.5; x <= 0.5; x += 0.5) k.block(L, f, u + x - 0.04, u + x + 0.04, 2.2, 9, -0.35, -0.28); for (let y = 3.4; y < 9; y += 1.2) k.block(L, f, u - 1, u + 1, y - 0.03, y + 0.03, -0.35, -0.29); }
  // The porch: four columns in front and two more on each side, under a deep white ledge and a gable with a fan.
  const P = box(-9.4, 9.4, 0.3, 9), f = sides(P)[SOUTH], H = 9.4; k.block4("ashlar #c3c2bb", grow(P, 0.4), LOW, 1); k.lid("ashlar #c3c2bb", grow(P, 0.4), 1); for (let i = 0; i < 5; i++) k.block("ashlar #c3c2bb", f, -9.8, 9.8, LOW, 1 - (i + 1) * 0.18, 0.4 + i * 0.36, 0.76 + i * 0.36);
  const column = (u, v) => { k.square(W, u, v, [[0.8, 1], [0.8, 1.25]]); k.turned("stone #bdbbb2", u, v, [[0.78, 1.25], [0.66, 1.6], [0.64, 5], [0.55, 10], [0.72, 10.3]], 18); k.square(W, u, v, [[0.78, 10.3], [0.78, 10.6]]); };
  for (const u of [-8.5, -3.4, 3.4, 8.5]) column(u, 1.2); for (const s of [-1, 1]) for (const v of [4.4, 7.6]) column(s * 8.5, v);
  k.ledge(L, P, [[-0.1, 10.6], [-0.1, 12], [0.1, 12.1], [0.6, 12.6], [0.9, 12.9], [0.9, 13.3], [0, 13.35]]); k.lid(L, P, 10.6, true); k.ridge(R, L, [-9.4, 9.4, 0.3, 12], 13.2, 17.3, "v", { over: 1 }); gable(k, L, f, 0, 10.2, 12.9, 17.2, 0, 0.9, 0.4);
  for (let i = 0; i <= 16; i++) { const a = (i / 16) * PI; k.s.bar("paint #dcdcd6", f.at(1.2 * cos(a), 13.5 + 0.9 * sin(a), 0.02), f.at(min6(cos(a)), 13.5 + min3(cos(a), sin(a)), 0.02), 0.07); }
  for (const q of sides(P)) k.row(L, q, -q.long / 2, q.long / 2, 1.05, 0.4, 12.5, 12.8, 0.3, 0.8);
  // The stone tower goes up from the door to the clocks. White wooden floors and a green spire stand on it.
  const c = [0, 7.6], a = 4.1, tower = box(c[0] - a, c[0] + a, c[1] - a, c[1] + a);
  sides(tower).forEach((q, i) => {
    k.wall(W, q, -a, a, LOW, 27.4, 0, i === SOUTH ? [hole(k, q, D, 0, 2.2, 1, 5.5, { deep: 0.6 })] : []); for (const u of [-a + 0.75, a - 0.75]) k.block(W, q, u - 0.75, u + 0.75, 14, 25.6, 0, 0.18);
    if (i === SOUTH) { k.block(W, q, -2.1, 2.1, 5.9, 7.3, 0, 0.5); for (const u of [-1.6, 1.6]) k.block(W, q, u - 0.22, u + 0.22, 1, 5.9, 0, 0.4); k.block("stone #d6c795", q, -3.6, 3.6, 9.2, 10, 0, 0.1); }
    k.hoop(L, q, [0, 22.6], [[1.75, 0], [1.75, 0.25], [1.4, 0.25], [1.4, 0.1]], 28); k.hoop("stone #3c3e42", q, [0, 22.6], [[1.42, 0.1], [0, 0.1]], 28); for (let j = 0; j < 12; j++) { const t = (j / 12) * 2 * PI; k.s.bar("lamp #e9e4cf", q.at(1.02 * cos(t), 22.6 + 1.02 * sin(t), 0.12), q.at(1.3 * cos(t), 22.6 + 1.3 * sin(t), 0.12), 0.09); } k.s.bar("lamp #e9e4cf", q.at(0, 22.6, 0.13), q.at(0.65, 23, 0.13), 0.1); k.s.bar("lamp #e9e4cf", q.at(0, 22.6, 0.13), q.at(-1, 22.8, 0.13), 0.08);
    k.hoop(L, q, [0, 24.6], [[2.9, 0], [2.9, 0.55], [2.5, 0.55], [2.5, 0]], 20, 0.06, 0.44); 
  });
  k.ledge(L, tower, [[0.1, 25.4], [0.2, 25.9], [0.6, 26.3], [0.75, 26.6], [0.75, 26.9], [0.1, 27], [0.1, 27.9], [0, 28]]); k.lid(L, grow(tower, 0.05), 27.95);
  // Each eight-sided floor has columns at its corners, arched openings and its own ledge.
  const floor = (r, y0, y1, open, m = dark) => {
    const o = ring(...c, r); sides(o).forEach((q, i) => { const h = q.long / 2; k.wall(L, q, -h, h, y0, y1, 0, open && i % 2 ? [hole(k, q, m, 0, h * 1.05, y0 + open[0], y0 + open[1], { arch: true, deep: 0.35 })] : []); });
    for (const [u, v] of ring(...c, r + 0.25)) k.turned(L, u, v, [[0.32, y0], [0.26, y0 + 0.4], [0.22, y1 - 1.1], [0.36, y1 - 0.8]], 8); k.ledge(L, o, [[0.05, y1 - 0.9], [0.45, y1 - 0.75], [0.5, y1 - 0.4], [0.8, y1 - 0.2], [0.8, y1], [-0.4, y1 + 0.2]]);
  };
  k.s.skin(L, [[4, 27.9], [4, 28.6]].map(([r, y]) => ring(...c, r).map(([u, v]) => k.P(u, v, y)))); floor(3.3, 28.6, 37, [0.7, 6]); floor(2.55, 37.2, 44, [0.7, 4.8]); floor(1.9, 44.2, 47.6);
  sides(ring(...c, 1.9)).forEach((q) => { k.hoop(dark, q, [0, 45.7], [[0.42, 0.04], [0, 0.04]], 14); }); 
  k.s.skin(C, [[1.75, 47.7], [1.45, 48.6], [0.18, 62.6]].map(([r, y]) => ring(...c, r).map(([u, v]) => k.P(u, v, y)))); k.turned("gold #c9a24a", ...c, [[0.12, 62.5], [0.38, 63.1], [0.38, 63.4], [0.1, 63.8], [0.04, 64.6]], 10);
  // The church hall behind, with the narrow link on one side.
  const hall = [-13.8, 11.8, 56.5, 76.7], M = box(...hall), rows = [{ y0: 2, y1: 5, wide: 1.3, n: 5 }, { y0: 7.4, y1: 10.4, wide: 1.3, n: 5 }]; k.block4(W, M, LOW, 12.4, { [EAST]: rows, [WEST]: rows, [NORTH]: rows, [SOUTH]: rows }); k.ledge(L, M, [[0.05, 11.7], [0.5, 12.1], [0.5, 12.5], [0, 12.6]]); k.ridge(R, L, hall, 12.4, 15.2, "u", { over: 0.5 }); for (const u of [-13.8, 4.8]) k.ridge(R, L, [u, u + 7, 56.5, 76.7], 12.4, 15.2, "v", { over: 0.4 });
  const link = [-13.8, -6.4, 41.9, 56.5]; k.block4(W, box(...link), LOW, 8, { [EAST]: [{ y0: 2, y1: 4.8, wide: 1.2, n: 4 }], [WEST]: [{ y0: 2, y1: 4.8, wide: 1.2, n: 4 }] }); k.ridge(R, L, link, 8, 10, "v", { over: 0.4 });
  return k;
}
const min6 = (x) => 6.4 * x, min3 = (x, y) => Math.min(3.1 * y, 3.4 * (1 - abs(x) * 0.98));

/** Photos: https://commons.wikimedia.org/wiki/Category:Fort_James_Jackson. Its axes are east and north. */
function fort() {
  const k = builder(), W = "brick #9a5b47", T = "brick #84493a", G = "grass #6f7f4e", S = "slate #7b756c", V = "paint #e8e6df", dark = "stone #2b2624", LOW = -3;
  const outer = [[-37.4, 39.1], [-40.6, 17.7], [-32.1, 4.7], [-27.7, 6.4], [-23.9, -1], [-13.8, -20.6], [-8.9, -30.1], [-0.4, -46.6], [5.3, -41.5], [3.5, -36.3], [13.8, -30.1], [30.1, -20.3], [33.4, -23.9], [40.2, -21], [17, 8.4], [11.9, 14.9], [17.6, 18.3], [11.1, 30.3], [-10.1, 45.6], [-20.6, 46.3]];
  const TOP = 5.1, DECK = 4;
  // Brick walls around the yard. The gun deck toward the river is a solid platform with grass on it.
  sides(outer).forEach((f, i) => {
    const h = f.long / 2, slits = f.long > 14 && i > 3 && i < 14 ? Array.from({ length: Math.floor(f.long / 3.6) }, (_, j) => -h + ((j + 0.5) * f.long) / Math.floor(f.long / 3.6)) : [], gate = i === 4;
    k.wall(W, f, -h, h, LOW, TOP, 0, [...(gate ? [hole(k, f, dark, 0, 3.2, -0.2, 3.4, { arch: true, rise: 0.8, deep: 1.2 })] : []), ...slits.filter((u) => !gate || abs(u) > 3.2).map((u) => hole(k, f, dark, u, 0.4, 1.2, 2.1, { deep: 0.5 }))]);
    if (gate) { for (const u of [-2.3, 2.3]) k.block(T, f, u - 0.4, u + 0.4, -1, TOP, 0, 0.35); k.block(T, f, -2.7, 2.7, 4.3, TOP + 0.1, 0, 0.35); k.row(T, f, -2.7, 2.7, 0.4, 0.2, 4.1, 4.3, 0, 0.35); }
    k.block("stone #b5a48f", f, -h, h, TOP - 0.02, TOP + 0.12, -1.1, 0.12);
    // The inside face of the wall, and its thickness.
    k.wall(T, { at: (u, y, d) => f.at(-u, y, -d - 1.1) }, -h, h, LOW, TOP, 0);
  });
  // The deck's inner edge follows the scan: a wide band along the north and west, and a mound on each end.
  const deck = [[-36.4, 38.4], [-39.4, 17.9], [-32.4, 7], [-29, 11.5], [-25.2, 13.6], [-24.4, 27.5], [-19.8, 28.8], [-12.6, 24.6], [1.2, 17], [6.8, 19.2], [12.2, 15.6], [16.2, 18.6], [10.4, 29.6], [-10.5, 44.6], [-20.4, 45.2]].reverse();
  sides(deck).forEach((f) => k.wall(W, f, -f.long / 2, f.long / 2, LOW, DECK, 0)); k.lid(G, deck, DECK);
  const mound = (pts, y) => { k.s.skin(G, [[0, DECK - 0.1], [-1.4, y - 0.3], [-2.6, y]].map(([e, h]) => grow(pts, e).map(([a, b]) => k.P(a, b, h)))); }; mound([[-34.6, 37.4], [-37.6, 20], [-33.5, 13.5], [-31.6, 22], [-31.2, 33.4], [-20.8, 39.4], [-10.6, 38], [-1.5, 31.4], [4.6, 29.4], [9.4, 28.8], [-10.8, 43.4], [-20.2, 44]].reverse(), 5.2);
  // Barracks with gabled roofs, and the smaller rooms on the east side.
  const house = (at, turn, w, d, eave, top, m = W) => { const a = (turn * PI) / 180, p = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([x, y]) => [at[0] + x * cos(a) - y * sin(a), at[1] + x * sin(a) + y * cos(a)]); sides(p).forEach((f, i) => { const h = f.long / 2; k.windows(m, f, -h, h, LOW, eave, 0, i % 2 ? [] : [{ y0: 0.6, y1: 2.2, wide: 1, n: Math.max(1, Math.round(f.long / 3.4)) }], dark); if (i % 2) k.slab(m, f, [[-h, eave], [h, eave], [0, top]], -0.2, 0); }); const q = grow(p, 0.35), y = eave - 0.15, m0 = [(q[0][0] + q[3][0]) / 2, (q[0][1] + q[3][1]) / 2], m1 = [(q[1][0] + q[2][0]) / 2, (q[1][1] + q[2][1]) / 2]; k.face(S, [0, 1, 0], k.P(...q[0], y), k.P(...q[1], y), k.P(...m1, top), k.P(...m0, top)); k.face(S, [0, 1, 0], k.P(...q[3], y), k.P(...q[2], y), k.P(...m1, top), k.P(...m0, top)); };
  house([-6, -17.2], -62.4, 34, 8.4, 4.2, 6.1); house([-22.4, 9.1], -62.4, 9.8, 8.2, 4.6, 6.3); house([14.8, 0.3], -50, 24.4, 7.7, 3.4, 4.6); house([23.2, -18.6], 35, 7, 4.6, 2.6, 3.6);
  // Two white watch huts on the walls, and the flag's pole.
  for (const [u, v] of [[-3, -39], [33.8, -21.2]]) { k.square(V, u, v, [[0.8, TOP - 1], [0.8, TOP + 2.2]]); k.square(S, u, v, [[1.05, TOP + 2.1], [0.05, TOP + 2.9]]); }
  k.turned(V, -16, 33, [[0.12, DECK], [0.06, DECK + 12], [0.02, DECK + 12.2]], 8);
  return k;
}

const SCAN = "Its plan is from OpenStreetMap and its heights are from the 2018 US Geological Survey laser scan. ", PHOTOS = "are estimated from openly licensed photos.";
/** `spot` is the zero of a building's own axes, and `turn` how far they turn counterclockwise from east. */
export const MODELS = {
  "st-john-cathedral": { name: "Cathedral Basilica of St. John the Baptist", building: "w130209217", spot: [32.073439, -81.091285], turn: -107, draw: cathedral, notes: `Windows, gables, pinnacles, dormers and colors ${PHOTOS}` },
  "city-hall": { name: "Savannah City Hall", building: "w208324776", spot: [32.081034, -81.091152], turn: -17.2, draw: cityHall, notes: `Floors, clocks and the tower also follow the Historic American Buildings Survey's drawings (HABS GA-2165). Small parts and colors ${PHOTOS}` },
  "forsyth-fountain": { name: "Forsyth Park Fountain", building: "w334561390", spot: [32.06924, -81.09559], turn: 0, draw: fountain, notes: `The figures are simple shapes. They, the fence and the water ${PHOTOS}` },
  "cotton-exchange": { name: "Savannah Cotton Exchange", building: "w208324749", spot: [32.081068, -81.089928], turn: -16.9, draw: cotton, notes: `Windows, balconies, the point of the lantern and colors ${PHOTOS}` },
  "independent-presbyterian": { name: "Independent Presbyterian Church", building: "w130209193", turn: 72.9, draw: presbyterian, spot: [32.076673, -81.093087], notes: `The scan has few points on the steeple, so its floors are estimated. So are columns, windows and colors, from openly licensed photos.` },
  "fort-jackson": { name: "Old Fort Jackson", building: "w572477377", replaces: ["w897763022", "w897763023", "w897763024", "w897763025"], spot: [32.08206, -81.03604], turn: 0, draw: fort, hollow: true, notes: `The gate, slits, huts, flagpole and colors ${PHOTOS} The cannons aren't drawn.` },
};

/** One building as a .glb file, turned to its place. */
export function drawn(id) { const o = MODELS[id]; if (!o) throw new Error(`${id} isn't one of ${Object.keys(MODELS).join(", ")}.`); const k = o.draw(); k.turn(o.turn); if (o.lower) k.lower(o.lower); return k.save(); }

if (process.argv[1]?.endsWith("savannah.mjs")) {
  const [folder = "places/us/savannah", ...ids] = process.argv.slice(2), dir = mkdtempSync(join(tmpdir(), "savannah-"));
  try {
    for (const id of ids.length ? ids : Object.keys(MODELS)) {
      const { name, building, spot, replaces, hollow, notes } = MODELS[id], file = join(dir, `${id}.glb`);
      writeFileSync(file, drawn(id));
      await addLandmark(folder, file, { id, name, building, replaces, hollow, at: spot, by: "trxphxle", source: "https://www.usgs.gov/3d-elevation-program", credit: "US Geological Survey 3D Elevation Program", license: "ODbL-1.0", notes: `Drawn in code by site/scripts/art/savannah.mjs. ${SCAN}${notes}` }, console.log);
    }
  } finally { rmSync(dir, { recursive: true }); }
}

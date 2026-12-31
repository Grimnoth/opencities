// Malacca's old landmarks, drawn in code. Outlines come from OpenStreetMap, and sizes, openings and colors from openly licensed photos on Wikimedia Commons, so they are estimates.
// Run with: node site/scripts/art/malacca.mjs places/my/malacca GITHUB_USERNAME [name ...]
// Or, to write the .glb files only: node site/scripts/art/malacca.mjs --out FOLDER [name ...]
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { bow, box, masonry, sides } from "./masonry.mjs";
import { glb } from "./tools.mjs";

const { PI, cos, sin, max } = Math;
const RED = "paint #b04c44", RED_TRIM = "paint #b9574e", RED_DEEP = "paint #8f3a35", TILE = "tile #b4603a", TILE_EDGE = "tile #8c4a30", WHITE = "paint #eeebe4", DARK = "paint #2a2423", PANE = "glass #3d4a4c", IRON = "metal #8d9093", WOOD = "paint #57392a";

/** Straight strokes for the few raised letters on the church, in a box 1 high: [width, ...lines of across, up]. */
const LETTERS = {
  A: [0.7, [0, 0, 0.35, 1, 0.7, 0], [0.14, 0.33, 0.56, 0.33]], C: [0.62, [0.6, 0.8, 0.42, 0.97, 0.2, 0.97, 0.04, 0.78, 0.04, 0.22, 0.2, 0.03, 0.42, 0.03, 0.6, 0.2]], E: [0.58, [0.56, 0.95, 0.06, 0.95, 0.06, 0.05, 0.56, 0.05], [0.06, 0.52, 0.45, 0.52]],
  H: [0.66, [0.06, 0, 0.06, 1], [0.6, 0, 0.6, 1], [0.06, 0.52, 0.6, 0.52]], I: [0.22, [0.11, 0, 0.11, 1]], K: [0.66, [0.06, 0, 0.06, 1], [0.6, 1, 0.08, 0.45], [0.24, 0.6, 0.62, 0]], L: [0.54, [0.06, 1, 0.06, 0.05, 0.52, 0.05]], M: [0.82, [0.06, 0, 0.06, 1, 0.41, 0.3, 0.76, 1, 0.76, 0]],
  R: [0.64, [0.06, 0, 0.06, 0.95, 0.42, 0.95, 0.56, 0.84, 0.56, 0.64, 0.42, 0.5, 0.06, 0.5], [0.32, 0.5, 0.6, 0]], S: [0.6, [0.54, 0.82, 0.4, 0.96, 0.18, 0.96, 0.06, 0.82, 0.08, 0.64, 0.5, 0.4, 0.54, 0.2, 0.4, 0.04, 0.18, 0.04, 0.04, 0.2]], T: [0.64, [0, 0.95, 0.64, 0.95], [0.32, 0, 0.32, 0.95]], U: [0.66, [0.06, 1, 0.06, 0.22, 0.2, 0.04, 0.46, 0.04, 0.6, 0.22, 0.6, 1]],
  1: [0.34, [0.04, 0.78, 0.2, 0.96, 0.2, 0]], 3: [0.54, [0.04, 0.95, 0.5, 0.95, 0.24, 0.6, 0.46, 0.5, 0.5, 0.24, 0.36, 0.04, 0.14, 0.04, 0.02, 0.18]], 5: [0.54, [0.5, 0.95, 0.1, 0.95, 0.06, 0.55, 0.34, 0.6, 0.5, 0.42, 0.48, 0.16, 0.32, 0.04, 0.1, 0.04, 0.02, 0.16]], 7: [0.54, [0.02, 0.95, 0.52, 0.95, 0.2, 0]],
};
function letters(k, f, word, u, y, high, d, gap = 0.2, thick = 0.15) {
  const long = [...word].reduce((t, c) => t + LETTERS[c][0] + gap, -gap) * high;
  let at = u - long / 2;
  for (const c of word) {
    const [w, ...lines] = LETTERS[c];
    for (const l of lines) for (let i = 0; i + 3 < l.length; i += 2) k.s.bar(WHITE, f.at(at + l[i] * high, y + l[i + 1] * high, d), f.at(at + l[i + 2] * high, y + l[i + 3] * high, d), thick * high, 0.09);
    at += (w + gap) * high;
  }
}

/** A half-round or round-headed opening filled with something flat. */
const paneIn = (k, m) => (h, e) => {
  const { f } = h, r = (h.u1 - h.u0) / 2, c = (h.u0 + h.u1) / 2, rise = h.rise ?? r, top = h.arch ? h.y1 - rise : h.y1;
  if (top > h.y0 + 0.01) k.pane(m, f, h.u0, h.u1, h.y0, top, e);
  if (h.arch) for (let i = 0; i < 10; i++) { const [a, b] = bow(r, rise, i / 10), [x, y] = bow(r, rise, (i + 1) / 10); k.s.tri(m, f.at(c, top, e), f.at(c + x, top + y, e), f.at(c + a, top + b, e)); }
};
/** Points along an arch from right to left, for the outline of a gable. */
const arc = (r, rise, y, n = 18, u = 0) => Array.from({ length: n + 1 }, (_, i) => [u + r * cos((i / n) * PI), y + rise * sin((i / n) * PI)]);
/** A raised band along an arch on a wall. */
function band(k, m, f, u, y, r, rise, wide, d0, d1, n = 16) {
  const at = (i, e, d) => f.at(u - (r + e) * cos((i / n) * PI), y + (rise + e) * sin((i / n) * PI), d);
  for (let i = 0; i < n; i++) { k.s.quad(m, at(i, 0, d1), at(i + 1, 0, d1), at(i + 1, wide, d1), at(i, wide, d1)); k.s.quad(m, at(i, wide, d1), at(i + 1, wide, d1), at(i + 1, wide, d0), at(i, wide, d0)); k.s.quad(m, at(i + 1, 0, d1), at(i, 0, d1), at(i, 0, d0), at(i + 1, 0, d0)); }
}
/** Two roof slopes along the first axis, with their edges and ends. */
function gabled(k, x0, x1, half, eave, ridge, over = 0, m = TILE, under = WOOD) {
  const { s } = k, w = half + over, low = eave - (over * (ridge - eave)) / half, t = 0.16;
  for (const v of [-1, 1]) {
    const p = (x, n, y) => [x, y, -v * n], q = (m2, a, b, c, d) => (v > 0 ? s.quad(m2, a, b, c, d) : s.quad(m2, d, c, b, a));
    q(m, p(x0, w, low + t), p(x1, w, low + t), p(x1, 0, ridge + t), p(x0, 0, ridge + t));
    if (over) { q(TILE_EDGE, p(x0, w, low - 0.02), p(x1, w, low - 0.02), p(x1, w, low + t), p(x0, w, low + t)); q(under, p(x1, w, low - 0.02), p(x0, w, low - 0.02), p(x0, half - 0.05, eave), p(x1, half - 0.05, eave)); }
  }
}
const cornice = (y, out = 0.45) => [[0, y - 0.9], [0.08, y - 0.86], [0.08, y - 0.72], [0, y - 0.68], [0, y - 0.36], [out * 0.4, y - 0.3], [out * 0.5, y - 0.18], [out, y - 0.12], [out, y], [0.05, y + 0.06]];

function christChurch() {
  const k = masonry(), { s } = k, X = 13.25, HALF = 7.2, CORNICE = 9.5, ATTIC = 11.6, body = box(-X, X, -HALF, HALF), [south, east, north, west] = sides(body);
  footing(k, RED, body, 0.9); footing(k, RED, box(-X - 4.4, -X, -5.45, 5.45), 0.9);
  // The long walls, with three pairs of tall round-headed windows each.
  for (const f of [south, north]) {
    const holes = [-8.1, 0, 8.1].map((u) => ({ f, u0: u - 1, u1: u + 1, y0: 3.1, y1: 8.1, arch: true, deep: 0.3, side: RED_TRIM, fill: (h, e) => {
      paneIn(k, RED)(h, e);
      for (const v of [-0.46, 0.46]) {
        const at = { f, u0: u + v - 0.36, u1: u + v + 0.36, y0: 3.3, y1: 6.75, arch: true };
        paneIn(k, PANE)(at, e + 0.03); band(k, RED_TRIM, f, u + v, 6.39, 0.36, 0.36, 0.08, e, e + 0.1);
        for (let y = 3.8; y < 6.4; y += 0.55) k.block(DARK, f, at.u0, at.u1, y, y + 0.05, e, e + 0.07);
      }
      k.hoop(PANE, f, [u, 7.35], [[0.3, e + 0.04], [0.01, e + 0.04]], 14); k.hoop(RED_TRIM, f, [u, 7.35], [[0.4, e], [0.38, e + 0.09], [0.3, e + 0.09]], 14);
    } }));
    k.wall(RED, f, -X, X, 0, CORNICE - 0.4, 0, holes);
    for (const u of [-12.7, -4.05, 4.05, 12.7]) k.block(RED_TRIM, f, u - 0.42, u + 0.42, 2.7, 8.55, 0, 0.12);
    k.mould(RED_TRIM, f, -X, X, [[0.3, 0], [0.3, 2.1], [0.4, 2.2], [0.4, 2.35], [0.22, 2.5], [0.22, 2.62], [0, 2.72]]);
    k.mould(RED_TRIM, f, -X, X, [[0, 8.5], [0.14, 8.56], [0.14, 8.72], [0.28, 8.86], [0.28, 9.1]]);
  }
  gabled(k, -X + 0.5, X - 0.5, HALF, 9.1, 14.2, 1);
  // Both ends: a high front with an arched gable. The west one carries the bell, and the east one a small spire.
  for (const [f, front] of [[west, true], [east, false]]) {
    const vents = front ? [-3.45, 3.45].map((u) => ({ f, u0: u - 0.52, u1: u + 0.52, y0: 7, y1: 7.52, arch: true, deep: 0.3, side: RED_TRIM, fill: paneIn(k, DARK) })) : [];
    const doors = front ? [-3.35, 0, 3.35].map((u) => ({ f, u0: u - 0.95, u1: u + 0.95, y0: 0.35, y1: 3.75, arch: true, deep: 0.35, fill: paneIn(k, DARK) })) : [];
    k.wall(RED, f, -HALF, HALF, 0, CORNICE, 0, [...vents, ...doors]);
    if (front) for (const u of [-3.45, 3.45]) for (let i = 0; i < 6; i++) { const a = PI * ((i + 0.5) / 6); s.bar(WHITE, f.at(u, 7.02, -0.2), f.at(u + 0.48 * cos(a), 7.02 + 0.48 * sin(a), -0.2), 0.07, 0.04); }
    for (const [a, b] of [[-HALF, -HALF + 1.15], [-2.55, -1.95], [1.95, 2.55], [HALF - 1.15, HALF]]) k.block(RED_TRIM, f, a, b, 0, CORNICE - 0.7, 0, 0.13);
    k.mould(RED_TRIM, f, -HALF - 0.45, HALF + 0.45, cornice(CORNICE));
    for (const u of [-HALF, HALF]) k.block(RED_TRIM, f, u - 0.45, u + 0.45, CORNICE - 0.12, CORNICE + 0.02, -1, 0.45);
    // The attic with the name of the church, ending in two low piers.
    k.slab(RED, f, [[-HALF, CORNICE], [HALF, CORNICE], [HALF, CORNICE + 0.9], [6.55, CORNICE + 0.9], [6.55, ATTIC], [-6.55, ATTIC], [-6.55, CORNICE + 0.9], [-HALF, CORNICE + 0.9]], -0.95, 0);
    for (const u of [-1, 1]) { k.block(RED_TRIM, f, u * 6.88 - 0.4, u * 6.88 + 0.4, CORNICE + 0.8, CORNICE + 1.02, -1, 0.1); k.block(RED_TRIM, f, u * 6.25 - 0.36, u * 6.25 + 0.36, CORNICE, ATTIC + 0.1, 0, 0.1); k.block(RED_TRIM, f, u * 6.25 - 0.42, u * 6.25 + 0.42, ATTIC + 0.02, ATTIC + 0.2, -1, 0.18); }
    k.mould(RED_TRIM, f, -6.6, 6.6, [[0, ATTIC - 0.2], [0.2, ATTIC - 0.08], [0.2, ATTIC], [0, ATTIC + 0.04]]);
    // The gable: a wide arch, with a scroll on each shoulder and a raised middle.
    k.slab(RED, f, arc(5.25, 4.55, ATTIC), -0.8, -0.05); band(k, RED_TRIM, f, 0, ATTIC, 4.98, 4.3, 0.34, -0.1, 0.14, 24);
    k.slab(RED, f, [[-2.45, ATTIC + 3.6], [2.45, ATTIC + 3.6], [2.3, ATTIC + 4.35], [1.8, ATTIC + 4.75], [1.6, ATTIC + 5], [-1.6, ATTIC + 5], [-1.8, ATTIC + 4.75], [-2.3, ATTIC + 4.35]], -0.85, 0.06);
    band(k, RED_TRIM, f, 0, ATTIC + 3.35, 1.7, 1.15, 0.12, 0, 0.14, 14);
    for (const u of [-1, 1]) {
      k.block(RED_TRIM, f, u * 1.98 - 0.25, u * 1.98 + 0.25, ATTIC, ATTIC + 3.55, -0.1, 0.1); k.block(RED_TRIM, f, u * 1.98 - 0.32, u * 1.98 + 0.32, ATTIC + 3.45, ATTIC + 3.65, -0.1, 0.18);
      for (const [x, y, r] of [[2.35, 4.3, 0.2], [1.72, 4.75, 0.17]]) { k.hoop(RED_TRIM, f, [u * x, ATTIC + y], [[r, -0.6], [r, 0.18], [0.02, 0.18]], 14); }
    }
    if (front) {
      k.block(WHITE, f, -0.19, 0.19, ATTIC + 0.5, ATTIC + 3.55, 0, 0.16); k.block(WHITE, f, -1.05, 1.05, ATTIC + 2.4, ATTIC + 2.78, 0, 0.16);
      for (const [w, u] of [["CHRIST", -4.15], ["CHURCH", 0], ["MELAKA", 4.15]]) letters(k, f, w, u, CORNICE + 1, 0.62, 0.05);
      letters(k, f, "1753", 0, CORNICE + 0.5, 0.3, 0.05);
    }
    // The bell stands in an arch above, under two steps, with an openwork iron ball, a cross and a bird on top.
    const y = ATTIC + 5, tower = front ? [[1.34, y], [1.34, y + 1.25], [1.2, y + 1.75], [0.98, y + 2.1], [0.92, y + 2.75]] : [[1.2, y], [1.2, y + 1.1], [0.8, y + 1.1], [0.8, y + 1.9]];
    k.block(RED_TRIM, f, -1.65, 1.65, y - 0.08, y + 0.14, -1, 0.2);
    if (front) {
      for (const u of [-1, 1]) { k.slab(RED, f, [[u * 0.54, y + 0.1], ...tower.map(([a, b]) => [u * a, b]), [0, y + 2.75], ...arc(0.54, 0.54, y + 1.2, 12).filter(([a]) => a * u >= -0.001).sort((p, q) => q[1] - p[1])], -0.8, 0); k.block(RED_TRIM, f, u * 0.96 - 0.46, u * 0.96 + 0.46, y + 1.12, y + 1.28, -0.9, 0.12); }
      const bell = f.at(0, 0, -0.4); k.turned("metal #7a6a45", bell[0], -bell[2], [[0.33, y + 0.62], [0.3, y + 0.7], [0.22, y + 0.95], [0.18, y + 1.15], [0.05, y + 1.25]], 14); s.bar(IRON, f.at(0, y + 1.2, -0.4), f.at(0, y + 1.72, -0.4), 0.06);
    } else k.slab(RED, f, [...tower, ...tower.map(([a, b]) => [-a, b]).reverse()], -0.8, 0);
    const t = tower.at(-1)[1];
    k.block(RED_TRIM, f, -1.12, 1.12, t - 0.02, t + 0.16, -0.98, 0.16); k.block(RED, f, -0.7, 0.7, t + 0.1, t + 0.62, -0.75, -0.05); k.block(RED_TRIM, f, -0.8, 0.8, t + 0.6, t + 0.72, -0.85, 0.05); k.block(RED, f, -0.3, 0.3, t + 0.7, t + 0.95, -0.65, -0.15);
    const c = f.at(0, 0, -0.4), [e, n] = [c[0], -c[2]], b = t + 1.42, R = 0.42;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) { const g = (q) => { const p = (q / 6) * PI, a = (i / 10) * 2 * PI; return [e + R * sin(p) * cos(a), b - R * cos(p), -(n + R * sin(p) * sin(a))]; }; s.bar(IRON, g(j), g(j + 1), 0.05, 0.03); }
    s.bar(IRON, f.at(0, b - R - 0.1, -0.4), f.at(0, b + 2.1, -0.4), 0.06); s.bar(IRON, f.at(-0.4, b + 1.2, -0.4), f.at(0.4, b + 1.2, -0.4), 0.07);
    for (const u of [-0.25, 0.25]) for (const v of [-0.2, 0.2]) k.hoop(IRON, f, [u, b + 1.2 + v], [[0.14, -0.38], [0.1, -0.38]], 10);
    k.slab(IRON, f, [[-0.2, b + 2.2], [0.02, b + 2.02], [0.14, b + 2.2], [0.1, b + 2.55], [0.02, b + 2.3]], -0.43, -0.37);
  }
  // The porch in front, with three open arches and one at each end.
  const P = 5.45, D = 4.4, TOP = 4.65, plan = box(-X - D, -X, -P, P), [ps, , pn, pw] = sides(plan);
  for (const [f, spots, w] of [[pw, [-3.35, 0, 3.35], P], [ps, [0], D / 2], [pn, [0], D / 2]]) {
    const holes = spots.map((u) => ({ f, u0: u - 0.92, u1: u + 0.92, y0: 0.3, y1: 3.5, arch: true, deep: 0.55, open: true }));
    k.wall(RED, f, -w, w, 0, TOP, 0, holes);
    for (const u of spots) { band(k, RED_TRIM, f, u, 2.58, 0.92, 0.92, 0.22, 0, 0.09); for (const v of [-1, 1]) k.block(RED_TRIM, f, u + v * 1.06 - 0.16, u + v * 1.06 + 0.16, 2.45, 2.6, 0, 0.12); }
    for (const u of w === P ? [-5.12, -4.68, -2.02, -1.4, 1.4, 2.02, 4.68, 5.12] : [-1.85, 1.85]) { k.block(RED_TRIM, f, u - 0.24, u + 0.24, 0.8, 3.6, 0, 0.14); k.block(RED_TRIM, f, u - 0.3, u + 0.3, 3.55, 3.75, 0, 0.22); }
    const gaps = [...spots.flatMap((u) => [u - 0.92, u + 0.92])], edge = [-w - 0.2, ...gaps, w + 0.2];
    for (let i = 0; i < edge.length; i += 2) k.block(RED_TRIM, f, edge[i], edge[i + 1], 0, 0.75, 0, 0.2);
    for (const u of spots) k.block("stone #a79c90", f, u - 1.2, u + 1.2, -0.7, 0.3, -0.55, 0.45);
    k.mould(RED_TRIM, f, -w - 0.4, w + 0.4, cornice(TOP, 0.4)); k.wall(RED, f, -w, w, TOP, 5.3, 0); k.mould(RED_TRIM, f, -w - 0.08, w + 0.08, [[0, 5.2], [0.08, 5.24], [0.08, 5.35], [-0.3, 5.35], [-0.3, TOP]]);
  }
  k.lid(RED_DEEP, box(-X - D, -X, -P, P), TOP + 0.02); k.lid(RED_TRIM, box(-X - D + 0.5, -X, -P + 0.5, P - 0.5), TOP - 0.2, true); k.lid("stone #9a8f84", box(-X - D + 0.4, -X, -P + 0.4, P - 0.4), 0.32);
  for (const u of [-2.7, -0.1, 2.5]) s.bar(WHITE, pw.at(u, 4.9, 0.12), pw.at(u - 0.2, 7.7, 0.35), 0.07);
  k.turn(5.2);
  return k;
}

/** The foot of a wall below its own zero, so nothing hangs in the air where the ground falls away. */
const footing = (k, m, plan, deep) => { for (const f of sides(plan)) k.wall(m, f, -f.long / 2, f.long / 2, -deep, 0, 0); };
/** The same numbers every time, for the small figures on a temple's ridges. */
const random = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** A standing wall seen from both sides, from `a` to `b` in [east, north], with its outside on the right. Openings go right through it. */
function standing(k, m, a, b, y0, y1, thick, holes = [], inner = m) {
  const [f] = sides([a, b]), [g] = sides([b, a]), w = f.long / 2;
  k.wall(m, f, -w, w, y0, y1, 0, holes.map((h) => ({ ...h, f, deep: thick })));
  k.wall(inner, g, -w, w, y0, y1, thick, holes.map((h) => ({ ...h, f: g, u0: -h.u1, u1: -h.u0, deep: 0.01 })));
  k.s.quad(m, f.at(-w, y1, 0), f.at(w, y1, 0), f.at(w, y1, -thick), f.at(-w, y1, -thick));
  for (const u of [-w, w]) k.s.quad(m, ...(u < 0 ? [f.at(u, y0, -thick), f.at(u, y0, 0), f.at(u, y1, 0), f.at(u, y1, -thick)] : [f.at(u, y0, 0), f.at(u, y0, -thick), f.at(u, y1, -thick), f.at(u, y1, 0)]));
  return f;
}
const LATERITE = "ashlar #775b4d", LATERITE_DARK = "ashlar #665045", PLASTER = "stone #bdb3a4", PLASTER_OLD = "stone #98907f", STAIN = "stone #746d61";

/** The gate of the old fort. The town side has a bell arch and a round lookout, and the hill side a plain top, each with a carved coat of arms. */
function portaDeSantiago() {
  const k = masonry(), { s } = k, W = 5.3, D = 4.3, C = 1.95, HALF = 3.05, ARCH = { u0: -1.8, u1: 1.8, y0: -1, y1: 4.05, arch: true, open: true }, body = box(-W, W, -D, D), [front, right, back, left] = sides(body);
  // Rough walls around a vaulted way through.
  const gate = (f, c) => [{ ...ARCH, f, u0: c - 1.8, u1: c + 1.8, deep: 0.8 }];
  k.wall(LATERITE, front, -W, W, -1, 5.6, 0, gate(front, C)); k.wall(LATERITE, back, -W, W, -1, 5.6, 0, gate(back, -C));
  for (const f of [left, right]) {
    const u0 = f === left ? -2.75 : -1.75;
    k.wall(LATERITE, f, -D, D, -1, 5.6, 0, [{ f, u0, u1: u0 + 1.1, y0: 0, y1: 2.7, arch: true, deep: 0.4, side: PLASTER, fill: paneIn(k, PLASTER) }]);
  }
  k.lid("stone #8b8579", body, 5.6);
  for (const u of [-1.8, 1.8]) { const x = C + u, q = [[x, -1, D - 0.8], [x, -1, -D + 0.8], [x, 2.25, -D + 0.8], [x, 2.25, D - 0.8]]; s.quad(LATERITE, ...(u < 0 ? q : [...q].reverse())); }
  for (let i = 0; i < 12; i++) { const [a, b] = bow(1.8, 1.8, i / 12), [c, d] = bow(1.8, 1.8, (i + 1) / 12); s.quad(PLASTER_OLD, [C + a, 2.25 + b, D - 0.8], [C + a, 2.25 + b, -D + 0.8], [C + c, 2.25 + d, -D + 0.8], [C + c, 2.25 + d, D - 0.8]); }
  // Both fronts are plastered, with a ledge above the arch and a carved panel over it.
  for (const [f, c, town] of [[front, C, true], [back, -C, false]]) {
    const TOP = 7.3, a = c - HALF, b = c + HALF;
    const hole = [{ ...ARCH, f, u0: c - 1.8, u1: c + 1.8, deep: 0.2 }];
    k.wall(PLASTER, f, a, b, -1, 5.05, 0.14, hole); k.block(PLASTER, f, a, a + 0.001, -1, 5.05, 0, 0.14); k.block(PLASTER, f, b - 0.001, b, -1, 5.05, 0, 0.14);
    const far = -1.05;
    k.block(PLASTER, f, a, b, 5.05, TOP, far, 0.1);
    band(k, PLASTER_OLD, f, c, 2.25, 1.8, 1.8, 0.3, 0.14, 0.24, 18); k.block(PLASTER_OLD, f, c - 0.24, c + 0.24, 4.05, 4.65, 0.14, 0.4);
    for (const u of [a + 0.42, b - 0.42]) {
      for (const [y0, y1, w, d] of [[-1, 0.9, 0.42, 0.42], [0.9, 1.05, 0.36, 0.36], [1.05, 4.3, 0.24, 0.3], [4.3, 4.65, 0.36, 0.4], [5.05, 5.4, 0.3, 0.28], [5.4, 6.8, 0.2, 0.22], [6.8, 7.05, 0.3, 0.3]]) k.block(y0 > 1 && y1 < 4.4 ? PLASTER : PLASTER_OLD, f, u - w, u + w, y0, y1, 0.08, 0.1 + d);
    }
    for (const u of [c - 2.05, c + 2.05]) k.block(PLASTER_OLD, f, u - 0.24, u + 0.24, 2.1, 2.35, 0.14, 0.3);
    k.mould(STAIN, f, a - 0.12, b + 0.12, [[0.1, 4.65], [0.32, 4.72], [0.32, 4.84], [0.5, 4.95], [0.5, 5.08], [0.1, 5.18]]);
    k.mould(STAIN, f, a - 0.1, b + 0.1, [[0.1, 7.02], [0.26, 7.1], [0.26, 7.2], [0.42, 7.28], [0.42, 7.42], [0.1, 7.46]]); k.block(STAIN, f, a - 0.1, b + 0.1, TOP, 7.46, far, 0.12);
    // The arms of the Dutch East India Company, weathered to a few raised lines: a shield between two figures, under a broken arch.
    band(k, PLASTER_OLD, f, c, 5.45, 1.75, 1.35, 0.2, 0.1, 0.3, 14); k.block(PLASTER_OLD, f, c - 0.95, c + 0.95, 5.3, 5.42, 0.1, 0.3); k.block(PLASTER_OLD, f, c - 0.95, c + 0.95, 6.36, 6.48, 0.1, 0.32);
    for (const u of [-0.88, 0.88]) k.block(PLASTER_OLD, f, c + u - 0.09, c + u + 0.09, 5.4, 6.4, 0.1, 0.27);
    k.block(STAIN, f, c - 0.34, c + 0.34, 5.52, 6.2, 0.1, 0.2); for (const u of [-0.55, 0.55]) { k.block(PLASTER_OLD, f, c + u - 0.1, c + u + 0.1, 5.45, 6, 0.1, 0.24); k.hoop(PLASTER_OLD, f, [c + u, 6.1], [[0.11, 0.1], [0.09, 0.24], [0.01, 0.26]], 8); }
    for (const v of [-1, 1]) for (const t of [0.35, 0.6, 0.85]) s.bar(PLASTER_OLD, f.at(c + v * 1.05, 5.4 + t * 0.4, 0.14), f.at(c + v * (1.45 + 0.1 * t), 5.5 + t, 0.14), 0.07);
    if (town) {
      // The bell arch leans in toward its small roof.
      const y = 7.44, slant = (v) => [[v * 1.05, y], [v * 0.55, y], [v * 0.42, y + 1.65], [v * 0.25, y + 1.95], [0, y + 2.05], [0, y + 2.45], [v * 0.6, y + 2.15], [v * 0.72, y + 1.95]];
      for (const v of [-1, 1]) k.slab(PLASTER_OLD, f, slant(v).map(([u, h]) => [u + c - 0.35, h]), -0.95, -0.1);
      k.slab(STAIN, f, [[c - 1.16, y + 2.08], [c + 0.46, y + 2.08], [c - 0.35, y + 2.62]], -1.02, -0.02);
      // The round lookout on the corner.
      const [e, , n] = f.at(b - 0.1, 0, -0.45), t = (m, l, q = 14) => k.turned(m, e, -n, l, q);
      t(PLASTER_OLD, [[0.1, 4.3], [0.5, 5], [0.78, 5.3], [0.78, 7.6]]); t(STAIN, [[0.78, 7.6], [0.95, 7.68], [0.95, 7.86], [0.8, 7.95]]); t(PLASTER, [[0.8, 7.95], [0.74, 8.3], [0.45, 8.65], [0, 8.82]]);
      for (const g of [0.2, 1.3]) { const p = [e + 0.79 * cos(g), n + 0.79 * sin(g)]; s.box(DARK, p[0], p[1], 0.22, 0.22, 6.5, 7); }
    }
  }
  k.turn(57.4);
  return k;
}

/** The ground in the nave, which falls from north to south: how high it lies along each long wall. */
const NAVE = [[-16.2, 0.1, -0.6], [-13, 0.2, -0.5], [-10, 0.3, -0.4], [-7, 0.4, -0.3], [-4, 0.5, -0.2], [-1, 0.6, -0.1], [2, 0.8, 0.1], [8.4, 0.5, -0.3]];
/** The roofless church on the hill: a nave behind a gabled front, and a wider end toward the east with a white room behind a high arch. */
function stPaul() {
  const k = masonry(), T = 0.95, H = 7.6, X0 = -16.15, X1 = 7.5, X2 = 17.7, S = -0.7, N = 8.6, SOUTH = -8.15, M = LATERITE, IN = "stone #857769", LIME = "stone #d8d4ca";
  const arched = (u) => ({ u0: u - 0.5, u1: u + 0.5, y0: 4.2, y1: 6.25, arch: true, rise: 0.4 }), door = (u, low = 0, wide = 0.75, high = 2.4) => ({ u0: u - wide, u1: u + wide, y0: low, y1: low + high }), side = (a, b) => sides([a, b])[0], UNDER = -4.2;
  // Every wall starts deep in the ground, because the hill falls away by over 3 m at the southeast corner.
  // The front toward the sea: a door between two low openings, a window and a round eye above.
  const f = standing(k, M, [X0, N], [X0, S], UNDER, H, T, [door(0, -0.3, 0.9, 2.7), { u0: -0.6, u1: 0.6, y0: 3.9, y1: 5.4 }, ...[-2.6, 2.6].map((u) => ({ u0: u - 0.42, u1: u + 0.42, y0: 0.5, y1: 1.7, arch: true, rise: 0.15 }))], IN), w = f.long / 2;
  k.block(PLASTER_OLD, f, -1.25, -0.9, -1, 2.5, 0, 0.14); k.block(PLASTER_OLD, f, 0.9, 1.25, -1, 2.5, 0, 0.14); k.block(PLASTER_OLD, f, -1.4, 1.4, 2.45, 2.8, 0, 0.22);
  for (const p of [[[-w, H], [-0.55, H], [-0.55, 9.32], [-w, H + 0.05]], [[0.55, H], [w, H], [w, H + 0.05], [0.55, 9.32]], [[-0.55, H], [0.55, H], [0.55, H + 0.25], [0.32, H + 0.32], [0, H + 0.27], [-0.32, H + 0.32], [-0.55, H + 0.25]]]) k.slab(M, f, p, -T, 0);
  k.slab(M, f, [[-0.55, 8.9], [-0.3, 9.02], [0, 9.06], [0.3, 9.02], [0.55, 8.9], [0.55, 9.32], [0, 9.5], [-0.55, 9.32]], -T, 0);
  k.hoop(PLASTER_OLD, f, [0, 8.45], [[0.72, 0], [0.72, 0.1], [0.55, 0.1], [0.55, -T - 0.05], [0.72, -T - 0.05]], 18);
  k.block(PLASTER_OLD, f, -0.25, 0.25, 9.35, 9.65, -T, 0); k.s.bar(DARK, f.at(0, 9.6, -0.45), f.at(0, 10.6, -0.45), 0.06); k.s.bar(DARK, f.at(-0.3, 10.2, -0.45), f.at(0.3, 10.2, -0.45), 0.06);
  // The long walls have four high windows and a door each, and the north one a second door. Photos show the south one from inside only, so it is plain outside.
  const at = [-13.4, -8.2, -3.1, 2], nm = (X0 + T + X1) / 2;
  const north = standing(k, M, [X1, N], [X0 + T, N], UNDER, H, T, [...at.map((x, i) => (i ? arched(nm - x) : { u0: nm - x - 0.5, u1: nm - x + 0.5, y0: 4.2, y1: 5.9 })), door(nm + 8.2, 0.35), door(nm - 4, 0.7)], IN), v = north.long / 2;
  standing(k, M, [X0 + T, S], [X1, S], UNDER, H, T, [...at.map((x) => arched(x - nm)), door(-8.2 - nm, -0.35)], IN);
  k.mould(LATERITE_DARK, north, -v, v, [[0, 6.45], [0.2, 6.55], [0.2, 6.72], [0, 6.85]]);
  const first = nm + 13.4, gate = nm + 8.2; k.block(LATERITE_DARK, north, first - 0.75, first + 0.75, 3.95, 4.15, 0, 0.28); k.block(LATERITE_DARK, north, first - 0.7, first + 0.7, 6, 6.2, 0, 0.18);
  for (const s of [-1, 1]) k.block(LATERITE_DARK, north, gate + s * 0.98 - 0.2, gate + s * 0.98 + 0.2, 0, 2.9, 0, 0.16); k.block(LATERITE_DARK, north, gate - 1.35, gate + 1.35, 2.9, 3.1, 0, 0.24); k.block(LATERITE_DARK, north, gate - 1.45, gate + 1.45, 3.3, 3.45, 0, 0.3);
  // The wall between the two parts, with its high arch.
  const arch = standing(k, M, [X1, N - T], [X1, S + T], UNDER, 7.3, T, [{ u0: -1.8, u1: 1.8, y0: 0.2, y1: 5.4, arch: true }], LIME), c = arch.long / 2;
  k.slab(M, arch, [[-c, 7.3], [c, 7.3], [0, 8]], -T, 0); for (const s of [-1, 1]) { k.block(LIME, arch, s * 1.98 - 0.18, s * 1.98 + 0.18, 0, 3.6, 0, 0.12); k.block(PLASTER_OLD, arch, s * 2 - 0.28, s * 2 + 0.28, 3.55, 3.8, 0, 0.2); }
  // The wider end: a door to the north, and few small windows.
  const low = (u, y0, y1) => ({ u0: u - 0.45, u1: u + 0.45, y0, y1 }), cs = (X1 + X2) / 2;
  const n = standing(k, M, [X2 - T, N], [X1, N], UNDER, H, T, [door((X1 + X2 - T) / 2 - 14.2, 0, 0.6, 2.25)], LIME), east = standing(k, M, [X2, SOUTH], [X2, N], UNDER, H, T, [low(-3.4, 1.6, 2.7), low(3.3, 1.5, 3)], LIME), south = standing(k, M, [X1 + T, SOUTH], [X2 - T, SOUTH], UNDER, H, T, [low(14.95 - cs, 3, 3.7)], LIME);
  standing(k, M, [X1, S], [X1, SOUTH], UNDER, H, T, [], LIME);
  const over = (X1 + X2 - T) / 2 - 14.2; k.block(PLASTER, n, over - 0.65, over + 0.65, 2.85, 5, 0, 0.05); k.block(LATERITE_DARK, n, over - 0.85, over + 0.85, 5.05, 5.25, 0, 0.22);
  k.block(PLASTER, east, -3.85, -2.95, 4.4, 6, 0, 0.04); k.block(PLASTER, south, 14.95 - cs - 0.5, 14.95 - cs + 0.5, 5.5, 6.6, 0, 0.04); k.block(PLASTER, south, 10.4 - cs - 0.5, 10.4 - cs + 0.5, 5.3, 6.5, 0, 0.04);
  for (const g of [east, south]) k.mould(LATERITE_DARK, g, -g.long / 2 - (g === south ? T : 0), g.long / 2 + (g === south ? T : 0), [[0.18, UNDER], [0.18, 0.8], [0, 0.95]]);
  // The room is covered, but no photo shows its roof, so it is flat and hidden behind the walls.
  const room = box(X1 + 0.2, X2 - 0.2, SOUTH + 0.2, N - 0.2); k.lid("stone #8b8579", room, 7); k.lid(LIME, room, 6.6, true);
  for (let i = 0; i + 1 < NAVE.length; i++) { const [[x, n0, s0], [z, n1, s1]] = [NAVE[i], NAVE[i + 1]]; k.s.quad("brick #9a5b48", [x, s0 + 0.08, -S], [z, s1 + 0.08, -S], [z, n1 + 0.08, -N], [x, n0 + 0.08, -N]); }
  k.lid("brick #9a5b48", box(X1 + 0.9, X2 - 0.5, SOUTH + 0.5, N - 0.5), 0.45);
  // The old gravestones that lean on the walls of the nave, where photos show them.
  const stones = [[side([X1, S + T], [X0 + T, S + T]), nm, -1, [-13.3, -11.3, -6.7, -3.9, 1.1, 4.8]], [side([X0 + T, N - T], [X1, N - T]), nm, 1, [-10.2, -6.3, -2.2, 1.4, 6.6]]];
  for (const [g, m, s, list] of stones) for (const x of list) { const low = s > 0 ? 0.45 : -0.2; k.block("stone #55524e", g, s * (x - m) - 0.5, s * (x - m) + 0.5, low - 0.4, low + 2.1, 0, 0.25); }
  return k;
}

/** The white lighthouse in front of the church, open below. */
function lighthouse() {
  const k = masonry(), WALL = "paint #e9e6df", EDGE = "paint #dcd8cf", H = 2.2;
  for (const f of sides(box(-H, H, -H, H))) {
    k.wall(WALL, f, -H, H, 0, 5.5, 0, [{ f, u0: -1.2, u1: 1.2, y0: 0, y1: 4.5, arch: true, deep: 0.7, open: true }]);
    for (const u of [-1.7, 1.7]) { k.block(EDGE, f, u - 0.5, u + 0.5, 0, 0.7, 0, 0.14); k.block(EDGE, f, u - 0.5, u + 0.5, 3.15, 3.35, 0, 0.12); }
    k.mould(EDGE, f, -H - 0.25, H + 0.25, [[0, 5.2], [0.12, 5.28], [0.12, 5.42], [0.25, 5.5], [0.25, 5.62], [0, 5.72]]);
    k.wall(WALL, f, -2.05, 2.05, 5.5, 9.2, -0.15, [{ f, u0: -0.42, u1: 0.42, y0: 6.8, y1: 7.8, deep: 0.2, fill: (h, e) => { k.pane("paint #8298a8", f, h.u0, h.u1, h.y0, h.y1, e); k.block("paint #6f8595", f, -0.03, 0.03, h.y0, h.y1, e, e + 0.05); } }]);
    k.mould(EDGE, f, -2.25, 2.25, [[-0.15, 9], [0, 9.08], [0, 9.2], [0.12, 9.28], [0.12, 9.4], [-0.15, 9.48]]);
    k.wall(WALL, f, -1.95, 1.95, 9.4, 10.35, -0.25); k.mould(EDGE, f, -2.05, 2.05, [[-0.25, 10.3], [-0.15, 10.34], [-0.15, 10.46], [-0.5, 10.46]]);
  }
  k.lid(EDGE, box(-2, 2, -2, 2), 5.3, true); k.lid(EDGE, box(-2.2, 2.2, -2.2, 2.2), 5.7); k.lid(EDGE, box(-1.95, 1.95, -1.95, 1.95), 10.3);
  k.turned("paint #6f8796", 0, 0, [[0.62, 10.3], [0.62, 10.75]], 8); k.turned("glass #8fa3ad", 0, 0, [[0.55, 10.75], [0.55, 11.4]], 8); k.turned("paint #5f7887", 0, 0, [[0.75, 11.4], [0.75, 11.52], [0.35, 11.85], [0, 11.95]], 8);
  k.lid("stone #a3968a", box(-H - 0.3, H + 0.3, -H - 0.3, H + 0.3), 0.1);
  k.turn(0.4);
  return k;
}

const TEAK = "paint #3a2c27", CARVED = "paint #2f2320", GILT = "gold #c79a3c", LACQUER = "paint #a8322b", CLAY = "tile #b9633c", CLAY_RIB = "tile #a4532f", GLAZE = ["paint #46687e", "paint #4a7566", "paint #b99a55", "paint #97473c", "paint #d3cdbf"];
/** A band that follows a list of [east, north, height] points, `wide` across and `high` tall. */
function follow(k, m, line, wide, high) {
  const n = line.length, dir = line.map((_, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
  const p = (i, side, up) => { const [e, no, y] = line[i]; return [e + (dir[i][0] * side * wide) / 2, y + up, -(no + (dir[i][1] * side * wide) / 2)]; };
  for (let i = 0; i + 1 < n; i++) { const j = i + 1; k.s.quad(m, p(i, 1, 0), p(j, 1, 0), p(j, 1, high), p(i, 1, high)); k.s.quad(m, p(j, -1, 0), p(i, -1, 0), p(i, -1, high), p(j, -1, high)); k.s.quad(m, p(i, 1, high), p(j, 1, high), p(j, -1, high), p(i, -1, high)); k.s.quad(m, p(i, -1, 0), p(j, -1, 0), p(j, 1, 0), p(i, 1, 0)); }
  for (const i of [0, n - 1]) { const q = [p(i, 1, 0), p(i, 1, high), p(i, -1, high), p(i, -1, 0)]; k.s.quad(m, ...(i ? q : q.reverse())); }
}
/** A surface over a grid of points, always with its top side out. */
function sheet(k, m, at, a, b, flip = false) { for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const q = [at(i / a, j / b), at((i + 1) / a, j / b), at((i + 1) / a, (j + 1) / b), at(i / a, (j + 1) / b)]; k.s.quad(m, ...(flip ? q.reverse() : q)); } }
/** A curved ridge whose ends sweep up into forked tails, with glazed figures along it. */
function swallowtail(k, u0, u1, n, y, up, next, out = 1.1) {
  const c = (u0 + u1) / 2, h = (u1 - u0) / 2, line = (lift) => Array.from({ length: 19 }, (_, i) => { const v = -1 + (i / 18) * 2, w = v * (h + out); return [c + w, n, y + lift + up * Math.abs(w / (h + out)) ** 4.5]; });
  follow(k, "paint #d8d2c4", line(0), 0.42, 0.14); follow(k, GLAZE[0], line(0.14), 0.3, 0.3); follow(k, "paint #d8d2c4", line(0.44), 0.4, 0.09);
  for (const side of [-1, 1]) for (const v of [-0.08, 0.08]) k.s.bar(GLAZE[1], [c + side * (h + out - 0.1), y + up + 0.4, -(n + v)], [c + side * (h + out + 0.22), y + up + 0.95 + v, -(n + v * 2.2)], 0.09);
  for (let u = u0 + 0.5; u < u1 - 0.4; u += 0.36 + next() * 0.25) { const v = Math.abs((u - c) / (h + out)) ** 4.5 * up, m = GLAZE[Math.floor(next() * 5)], q = 0.14 + next() * 0.2; k.s.box(m, u, -n, 0.18 + next() * 0.2, 0.2, y + v + 0.5, y + v + 0.5 + q); if (next() > 0.6) k.s.bar(GLAZE[Math.floor(next() * 5)], [u - 0.2, y + v + 0.6, -n], [u + 0.25, y + v + 0.85 + q, -n], 0.08); k.s.box(GLAZE[1 + Math.floor(next() * 4)], u, -n, 0.16, 0.36, y + v + 0.2, y + v + 0.38); }
}
/** A temple roof of clay tiles, along the first axis. Each part is [from, to, how much higher], and `skirt` is how far the lowest tiles reach beyond the gables. */
function templeRoof(k, parts, front, back, eave, ridge, next, { skirt = 0, tail = 1.3, turnUp = 0.5, gable = "paint #3f6b5c" } = {}) {
  const n0 = (front + back) / 2, CUT = 0.42, W = max(...parts.map((p) => p[1])) + skirt, bend = (t) => 0.62 * t + 0.38 * t * t;
  const y = (t, u, more) => eave + (ridge + more - eave) * bend(t) + turnUp * (Math.abs(u) / W) ** 7 * (1 - t) ** 2;
  parts.forEach(([a, b, more], index) => {
    for (const [far, flip] of [[front, false], [back, true]]) {
      const at = (u, t, lift = 0) => [u, y(t, u, more) + lift, -(far + (n0 - far) * t)], edge = (t, u) => { const s = skirt * max(0, 1 - t / CUT); return u === a && index === 0 ? a - s : u === b && index === parts.length - 1 ? b + s : u; };
      sheet(k, CLAY, (i, t) => { const p = edge(t, a), q = edge(t, b); return at(p + (q - p) * i, t); }, Math.max(4, Math.round((b - a) / 1.2)), 8, flip);
      sheet(k, TEAK, (i, t) => { const p = edge(t * 0.35, a), q = edge(t * 0.35, b); return at(p + (q - p) * i, t * 0.35, -0.12); }, 6, 2, !flip);
      // Rows of round tiles down the slope, each with a pale end at the eaves.
      const [p, q] = [edge(0, a), edge(0, b)], rows = Math.round((q - p) / 0.46);
      for (let i = 0; i <= rows; i++) {
        const u = p + ((q - p) * i) / rows, end = u < a || u > b ? CUT * (1 - (u < a ? a - u : u - b) / skirt) : 1;
        for (let j = 0; j < 4; j++) { const t0 = (end * j) / 4, t1 = (end * (j + 1)) / 4; if (t1 - t0 > 0.01) k.s.bar(CLAY_RIB, at(u, t0, 0.03), at(u, t1, 0.03), 0.15, 0.1); }
        const [e, h, z] = at(u, 0, -0.02), out = flip ? -0.08 : 0.08; k.s.box(i % 2 ? "paint #dfe3e2" : GLAZE[0], e, z + out, 0.22, 0.08, h - 0.1, h + 0.08);
      }
      // White raised edges run down beside each part.
      for (const u of [a, b]) follow(k, "paint #e6e3da", Array.from({ length: 9 }, (_, i) => { const [e, h, z] = at(u, (skirt ? CUT * 0.75 : 0.02) + (i / 8) * (1 - (skirt ? CUT * 0.75 : 0.02)), -0.02); return [e, -z, h]; }), 0.36, 0.3);
      // The corner ridges of a skirt turn up at their ends.
      if (skirt) for (const [u, side, on] of [[a, -1, index === 0], [b, 1, index === parts.length - 1]]) if (on) follow(k, "paint #dfe3e2", Array.from({ length: 7 }, (_, i) => { const t = CUT * (1 - i / 6), [e, h, z] = at(u + side * skirt * (i / 6) * 1.06, t, 0); return [e, -z, h + 0.35 * (i / 6) ** 4]; }), 0.24, 0.24);
    }
    for (const [u, side] of [[a, -1], [b, 1]]) {
      // The end of each part is a painted gable.
      const from = skirt && (side < 0 ? index === 0 : index === parts.length - 1) ? CUT * 0.7 : 0, pts = [];
      for (let i = 0; i <= 8; i++) { const t = from + ((1 - from) * i) / 8; pts.push([front + (n0 - front) * t, y(t, u, more)]); }
      for (let i = 7; i >= 0; i--) { const t = from + ((1 - from) * i) / 8; pts.push([back + (n0 - back) * t, y(t, u, more)]); }
      const mid = [u, pts[0][1], -n0];
      for (let i = 0; i + 1 < pts.length; i++) { const p = [u, pts[i][1], -pts[i][0]], q = [u, pts[i + 1][1], -pts[i + 1][0]]; k.s.tri(gable, ...(side > 0 ? [mid, p, q] : [mid, q, p])); }
    }
    swallowtail(k, a, b, n0, ridge + more - 0.05, more || parts.length === 1 ? tail : tail * 0.6, next, more || parts.length === 1 ? 0.9 : 0.6);
  });
  if (skirt) for (const [u, side, more] of [[parts[0][0], -1, parts[0][2]], [parts.at(-1)[1], 1, parts.at(-1)[2]]]) {
    const at = (i, s) => { const t = CUT * s, w = u + side * skirt * (1 - s), f = front + (n0 - front) * t, b = back + (n0 - back) * t; return [w, y(t, w, more), -(f + (b - f) * i)]; };
    sheet(k, CLAY, at, 8, 4, side < 0); sheet(k, TEAK, (i, s) => { const [e, h, z] = at(i, s); return [e, h - 0.12, z]; }, 4, 2, side > 0);
    for (let i = 1; i < 24; i++) { const f = at(i / 24, 0), g = at(i / 24, 1); k.s.bar(CLAY_RIB, [f[0], f[1] + 0.03, f[2]], [g[0], g[1] + 0.03, g[2]], 0.15, 0.1); k.s.box(i % 2 ? "paint #dfe3e2" : GLAZE[0], f[0] + side * 0.08, f[2], 0.08, 0.22, f[1] - 0.12, f[1] + 0.06); }
  }
}
const lantern = (k, e, n, y, r) => { k.turned("lamp #c9362b", e, n, [[0.01, y - r * 0.85], [r * 0.6, y - r * 0.68], [r * 0.95, y - r * 0.3], [r, y], [r * 0.95, y + r * 0.3], [r * 0.6, y + r * 0.68], [0.01, y + r * 0.85]], 12); k.s.box(GILT, e, -n, r * 0.7, r * 0.7, y + r * 0.72, y + r * 0.95); k.s.box(GILT, e, -n, r * 0.7, r * 0.7, y - r * 0.95, y - r * 0.72); k.s.bar("paint #d0a93c", [e, y - r * 0.9, -n], [e, y - r * 2, -n], 0.1); };

/** The temple's main hall with its open porch, the two red poles in the court, and the gate on the street. The front looks south here and is turned at the end. */
function chengHoonTeng() {
  const k = masonry(), { s } = k, next = random(47), plan = box(-9.7, 9.7, -9.6, 9.8), front = (n, a, b) => sides([[a, n], [b, n]])[0];
  footing(k, LACQUER, box(-9.72, 9.72, -9.62, 9.82), 0.9); footing(k, LACQUER, box(-5.2, 5.2, -21.6, -18), 0.9); footing(k, "paint #a34a3c", box(-10.6, 10.6, -19.6, -19.2), 0.9); for (const u of [-6.4, 6.4]) footing(k, LACQUER, box(u - 1.02, u + 1.02, -15.62, -13.58), 0.9);
  k.ledge(LACQUER, plan, [[0.02, 0], [0.02, 0.3]]); k.lid("brick #a8674f", plan, 0.3);
  // The porch: dark posts on stone feet, beams with gilded brackets, and the carved screen with three doors behind.
  const posts = [-9.1, -6.3, -3.1, 3.1, 6.3, 9.1];
  for (const u of posts) for (const n of [-9, -5.4]) { if (n > -6 && Math.abs(u) > 8) continue; k.turned("stone #8d8a83", u, n, [[0.36, 0.3], [0.38, 0.5], [0.26, 0.7]], 10); k.square(TEAK, u, n, [[0.19, 0.7], [0.19, 4.3]]); }
  const beam = front(-9, -9.4, 9.4); k.block(TEAK, beam, -9.4, 9.4, 3.75, 4.15, -0.16, 0.16); k.block(CARVED, beam, -9.4, 9.4, 3.3, 3.5, -0.1, 0.1);
  for (const u of posts) for (const v of [-1, 1]) if (Math.abs(u + v * 0.6) < 9.4) k.slab(GILT, beam, v > 0 ? [[u + 0.2, 2.95], [u + 0.95, 3.3], [u + 0.2, 3.3]] : [[u - 0.95, 3.3], [u - 0.2, 2.95], [u - 0.2, 3.3]], -0.07, 0.07);
  for (const u of posts) s.bar(TEAK, [u, 4.1, 9], [u, 4.7, 5.2], 0.22);
  const screen = front(-5.2, -9.4, 9.4), doors = [-6.2, 0, 6.2].map((u, i) => ({ f: screen, u0: u - (i === 1 ? 1.35 : 1), u1: u + (i === 1 ? 1.35 : 1), y0: 0.45, y1: 3.05, deep: 0.5, fill: (h, e) => { k.pane(DARK, screen, h.u0, h.u1, h.y0, h.y1, e); k.block(GILT, screen, u - 0.5, u + 0.5, 1.6, 2.7, e, e + 0.1); k.block(LACQUER, screen, u - 0.7, u + 0.7, 0.45, 1.35, e, e + 0.3); } }));
  k.wall(CARVED, screen, -9.4, 9.4, 0.3, 5.6, 0, doors);
  for (const { u0, u1 } of doors) { for (const u of [u0 - 0.12, u1 + 0.12]) k.block(LACQUER, screen, u - 0.12, u + 0.12, 0.3, 3.15, 0, 0.1); k.block(LACQUER, screen, u0 - 0.24, u1 + 0.24, 3.05, 3.25, 0, 0.1); for (const u of [u0 - 0.45, u1 + 0.45]) { k.block("paint #1f1a18", screen, u - 0.17, u + 0.17, 0.9, 3.2, 0, 0.12); for (let y = 1.1; y < 3.1; y += 0.3) k.block(GILT, screen, u - 0.08, u + 0.08, y, y + 0.18, 0.12, 0.14); } }
  for (const c of [-3.1, 3.1]) for (const u of [-1, 0, 1]) { const w = c + u * 0.72; k.block(TEAK, screen, w - 0.32, w + 0.32, 0.4, 3.2, 0, 0.07); for (const [a, b] of [[0.55, 1.2], [1.35, 2.6], [2.72, 3.1]]) { k.block(GILT, screen, w - 0.24, w + 0.24, a, b, 0.07, 0.09); k.block("paint #38432f", screen, w - 0.19, w + 0.19, a + 0.05, b - 0.05, 0.08, 0.1); k.block(GILT, screen, w - 0.09, w + 0.09, a + (b - a) * 0.25, b - (b - a) * 0.25, 0.1, 0.12); } }
  for (const [u, w] of [[0, 1.5], [-6.2, 1.1], [6.2, 1.1]]) { k.block(GILT, screen, u - w - 0.08, u + w + 0.08, 3.42, 4.28, 0, 0.2); k.block("paint #1f1a18", screen, u - w, u + w, 3.5, 4.2, 0.2, 0.23); for (const v of [-0.6, 0, 0.6]) k.block(GILT, screen, u + v * w - 0.16, u + v * w + 0.16, 3.66, 4.04, 0.23, 0.26); }
  for (const u of [-6.2, 0, 6.2]) { const w = u ? 0.75 : 1.25; k.block(LACQUER, screen, u - w, u + w, 0.3, 1.15, 1.5, 2.3); k.block(GILT, screen, u - w - 0.05, u + w + 0.05, 1.1, 1.2, 1.45, 2.36); k.hoop(GILT, screen, [u, 0.72], [[0.26, 2.31], [0.18, 2.31]], 14); k.block(GILT, screen, u - w + 0.1, u - 0.4, 0.5, 0.95, 2.3, 2.32); k.block(GILT, screen, u + 0.4, u + w - 0.1, 0.5, 0.95, 2.3, 2.32); k.turned("metal #8c7f63", u, -5.2 - 1.9, [[0.12, 1.2], [0.3, 1.4], [0.3, 1.62], [0.24, 1.62]], 10); }
  // The end walls of the porch carry stone reliefs, and the hall behind is plain white.
  for (const f of [...sides([[9.4, -7.8], [9.4, 9.6]]).slice(0, 1), ...sides([[-9.4, 9.6], [-9.4, -7.8]]).slice(0, 1)]) { const w = f.long / 2; k.wall("paint #e4e1d8", f, -w, w, 0.3, 4.4, 0); k.block("paint #8d3c33", f, -w, w, 0.3, 1, 0, 0.06); }
  for (const side of [-1, 1]) { const f = front(-7.8, side < 0 ? -9.4 : 7.4, side < 0 ? -7.4 : 9.4); k.block("paint #6b4038", f, -1, 1, 0.3, 4.3, -0.25, 0); k.block("stone #9d978a", f, -0.8, 0.8, 1.1, 3.1, 0, 0.08); k.hoop(TEAK, f, [0, 2.1], [[0.62, 0.08], [0.62, 0.14], [0.02, 0.14]], 20); k.hoop("stone #b8b1a3", f, [0, 2.1], [[0.62, 0.1], [0.62, 0.2], [0.5, 0.2], [0.5, 0.1]], 20); k.block(GLAZE[1], f, -0.8, 0.8, 3.25, 3.95, 0, 0.07); k.block("stone #9d978a", f, -0.8, 0.8, 0.45, 0.95, 0, 0.07); }
  const rear = sides([[9.4, 9.6], [-9.4, 9.6]])[0]; k.wall("paint #e4e1d8", rear, -9.4, 9.4, 0.3, 4.6, 0);
  templeRoof(k, [[-9.5, -4.4, 0], [-4.4, 4.4, 0.7], [4.4, 9.5, 0]], -0.3, 10.3, 4.6, 7.4, next, { tail: 1.2, gable: "paint #dcd9cf" });
  templeRoof(k, [[-6.6, -3.5, 0], [-3.5, 3.5, 0.6], [3.5, 6.6, 0]], -10.4, -0.2, 4.15, 6.3, next, { skirt: 3.5, tail: 1.3 });
  for (const u of [-4.7, 0, 4.7]) lantern(k, u, -9.4, 3.15, u ? 0.42 : 0.6);
  // Two tall red poles stand in the court on painted bases.
  for (const u of [-6.4, 6.4]) {
    k.square(LACQUER, u, -14.6, [[1.02, 0], [1.02, 0.22], [0.9, 0.22]]); k.square("paint #eae7df", u, -14.6, [[0.9, 0.22], [0.9, 0.9]]); k.square(LACQUER, u, -14.6, [[1, 0.9], [1, 1.02], [0.22, 1.25]]);
    for (const f of sides(box(u - 0.9, u + 0.9, -15.5, -13.7))) { k.block(LACQUER, f, -0.34, 0.34, 0.38, 0.78, 0, 0.03); for (const v of [-0.66, 0.66]) k.block(LACQUER, f, v - 0.12, v + 0.12, 0.38, 0.78, 0, 0.03); for (const v of [-0.86, 0.86]) k.block(LACQUER, f, v - 0.05, v + 0.05, 0.22, 0.9, 0, 0.03); }
    k.turned("paint #b8443c", u, -14.6, [[0.2, 1.2], [0.2, 4.6], [0.25, 4.6], [0.25, 4.8], [0.17, 4.8], [0.13, 11.6]], 10);
    for (const y of [9.4, 10.7]) { k.turned(GILT, u, -14.6, [[0.14, y - 0.25], [0.42, y], [0.42, y + 0.1], [0.14, y + 0.15]], 10); }
    k.turned(GILT, u, -14.6, [[0.13, 11.6], [0.25, 11.75], [0.1, 12.1], [0.02, 13]], 8); for (const v of [-1, 1]) s.bar(GILT, [u, 11.8, 14.6], [u + v * 0.35, 12.5, 14.6], 0.06);
  }
  // The gate: three bays under a stepped roof, in a white wall along the street.
  const G = -19.6, gate = front(G, -10.6, 10.6), openings = [{ f: gate, u0: -1.15, u1: 1.15, y0: 0.2, y1: 3, open: true, deep: 0.4, side: TEAK }];
  k.wall("paint #eeebe4", gate, -4.9, 4.9, 0, 4.2, 0, openings); const inside = sides([[10.6, G + 0.4], [-10.6, G + 0.4]])[0]; k.wall("paint #eeebe4", inside, -4.9, 4.9, 0, 4.2, 0, [{ ...openings[0], f: inside, deep: 0.01 }]);
  for (const f of [gate, inside]) for (const [a, b] of [[-10.6, -4.9], [4.9, 10.6]]) { k.wall("paint #eeebe4", f, a, b, 0, 2.75, 0); k.block("paint #a34a3c", f, a, b, 0, 0.55, 0, 0.05); k.mould("paint #dfe3e2", f, a, b, [[0, 2.55], [0.12, 2.6], [0.12, 2.72], [0.3, 2.78], [-0.2, 3.02]]); k.block(GLAZE[0], f, a, b, 2.4, 2.5, 0, 0.04); }
  for (const u of [-10.6, 10.6]) s.quad("paint #eeebe4", ...(u > 0 ? [[u, 0, -G], [u, 0, -G - 0.4], [u, 2.9, -G - 0.4], [u, 2.9, -G]] : [[u, 0, -G - 0.4], [u, 0, -G], [u, 2.9, -G], [u, 2.9, -G - 0.4]]));
  for (const v of [-1, 1]) {
    // The door leaves stand open, each with a golden dragon.
    k.block("paint #1f1a18", gate, v * 1.75 - 0.58, v * 1.75 + 0.58, 0.25, 3, 0, 0.08); let at = [v * 1.75, 0.55]; for (let i = 1; i <= 14; i++) { const q = [v * 1.75 + 0.3 * sin(i * 0.95), 0.55 + i * 0.15]; s.bar(GILT, gate.at(...at, 0.1), gate.at(...q, 0.1), 0.15, 0.06); at = q; } k.hoop(GILT, gate, [v * 1.75 + 0.1, 2.75], [[0.16, 0.12], [0.02, 0.14]], 8);
    k.block(LACQUER, gate, v * 1.15 - 0.07, v * 1.15 + 0.07, 0.2, 3.1, 0, 0.12);
    k.hoop("stone #a29c90", gate, [v * 3.65, 2.35], [[0.72, 0], [0.72, 0.12], [0.56, 0.12], [0.56, 0.02]], 22); k.hoop("paint #1f1a18", gate, [v * 3.65, 2.35], [[0.56, 0.03], [0.02, 0.03]], 22); for (let i = 0; i < 6; i++) k.hoop(GILT, gate, [v * 3.65 + 0.32 * cos(i), 2.35 + 0.32 * sin(i)], [[0.11, 0.05], [0.02, 0.06]], 7);
    k.block("paint #6b4038", gate, v * 3.65 - 0.85, v * 3.65 + 0.85, 0.35, 1.3, 0, 0.08); k.block("stone #a9a497", gate, v * 3.65 - 0.72, v * 3.65 + 0.72, 0.47, 1.18, 0.08, 0.1);
    lantern(k, v * 3.4, G - 1.7, 3.1, 0.3);
  }
  k.block(GILT, gate, -1.1, 1.1, 3.2, 3.9, 0, 0.16); k.block("paint #1f1a18", gate, -1.02, 1.02, 3.27, 3.83, 0.16, 0.18); for (const u of [-0.6, 0, 0.6]) k.block(GILT, gate, u - 0.17, u + 0.17, 3.37, 3.73, 0.18, 0.2);
  k.lid("brick #a8674f", box(-5.2, 5.2, G - 2, G + 1.6), 0.16); k.ledge(LACQUER, box(-5.2, 5.2, G - 2, G + 1.6), [[0, 0], [0, 0.16]]);
  for (const n of [G - 1.6, G + 1.4]) { for (const u of [-4.7, -2.4, 2.4, 4.7]) { k.square(LACQUER, u, n, [[0.24, 0.16], [0.24, 0.75], [0.18, 0.85]]); k.square(TEAK, u, n, [[0.16, 0.8], [0.16, Math.abs(u) < 3 ? 4.1 : 3.6]]); s.bar(TEAK, [u, 3.5, -n], [u, 3.5, -G], 0.16, 0.24); } const f = front(n, -5, 5); k.block(TEAK, f, -5, 5, 3.35, 3.6, -0.1, 0.1); k.block(TEAK, f, -2.5, 2.5, 3.85, 4.1, -0.1, 0.1); for (const u of [-2.4, 2.4]) for (const v of [-1, 1]) k.slab(GILT, f, v > 0 ? [[u + 0.16, 3], [u + 0.7, 3.35], [u + 0.16, 3.35]] : [[u - 0.7, 3.35], [u - 0.16, 3], [u - 0.16, 3.35]], -0.05, 0.05); }
  templeRoof(k, [[-5.5, -2.6, 0], [-2.6, 2.6, 0.75], [2.6, 5.5, 0]], G - 2.5, G + 2.3, 3.75, 5.1, next, { tail: 1.15, turnUp: 0.25, gable: "paint #dcd9cf" });
  k.turn(126.1);
  return k;
}

/** A tiled roof over a box of [from, to] along its ridge and [low, high] across. `north` lays the ridge from south to north, and a hip slopes back that far at an end. */
function tiled(k, [a, b], [c, d], eave, ridge, { north = false, hips = [0, 0], over = 0.6 } = {}) {
  const mid = (c + d) / 2, half = (d - c) / 2 + over, low = eave - (over * (ridge - eave)) / ((d - c) / 2), p = (x, q, y) => (north ? [-q, y, -x] : [x, y, -q]), [a0, b0] = [a - (hips[0] ? over : 0), b + (hips[1] ? over : 0)], [a1, b1] = [a + hips[0], b - hips[1]], T = 0.16;
  for (const v of [-1, 1]) {
    const q = (m, ...l) => k.s.quad(m, ...(v < 0 ? l : l.reverse())), e = mid + v * half;
    q(TILE, p(a0, e, low + T), p(b0, e, low + T), p(b1, mid, ridge + T), p(a1, mid, ridge + T)); q(TILE_EDGE, p(a0, e, low - 0.04), p(b0, e, low - 0.04), p(b0, e, low + T), p(a0, e, low + T)); q(WOOD, p(b0, e, low - 0.03), p(a0, e, low - 0.03), p(a0, mid + v * (half - over - 0.05), eave), p(b0, mid + v * (half - over - 0.05), eave));
  }
  for (const [x0, x1, on, v] of [[a0, a1, hips[0], -1], [b0, b1, hips[1], 1]]) if (on) { const l = [p(x0, mid + half, low + T), p(x0, mid - half, low + T), p(x1, mid, ridge + T)]; k.s.tri(TILE, ...(v < 0 ? l : l.reverse())); const e = [p(x0, mid + half, low - 0.04), p(x0, mid - half, low - 0.04), p(x0, mid - half, low + T), p(x0, mid + half, low + T)]; k.s.quad(TILE_EDGE, ...(v < 0 ? e : e.reverse())); }
  k.s.bar(TILE_EDGE, p(a1, mid, ridge + 0.2), p(b1, mid, ridge + 0.2), 0.36, 0.22);
}
const OLD_RED = "paint #9f453f", OLD_RED_TRIM = "paint #aa514a", FRAME = "paint #ece9e2", LOUVER = "paint #cfccc4", BLUE = "paint #8ea3ad";
/** A white window: closed shutters, or a frame with small panes. */
function casement(k, f, u, y0, y1, half, shut, d = 0) {
  k.block(FRAME, f, u - half - 0.1, u + half + 0.1, y0 - 0.1, y1 + 0.1, d, d + 0.08);
  if (shut) for (const v of [-1, 1]) for (let y = y0 + 0.08; y < y1 - 0.12; y += 0.3) k.block(LOUVER, f, u + v * half * 0.5 - half * 0.4, u + v * half * 0.5 + half * 0.4, y, y + 0.17, d + 0.08, d + 0.12);
  else { k.pane(PANE, f, u - half, u + half, y0, y1, d + 0.09); for (const v of [-0.5, 0, 0.5]) k.block(FRAME, f, u + v * half * 1 - (v ? 0.03 : 0.07), u + v * half + (v ? 0.03 : 0.07), y0, y1, d + 0.09, d + 0.15); for (let i = 1; i < 4; i++) { const y = y0 + ((y1 - y0) * i) / 4; k.block(FRAME, f, u - half, u + half, y - 0.03, y + 0.03, d + 0.09, d + 0.14); } }
}
/** An end wall that rises above its roof, with straight shoulders and a round top. */
function dutchGable(k, f, half, eave, ridge, thick = 0.5) {
  const rise = ridge - eave, side = (v) => [[half + 0.1, eave - 0.3], [half + 0.1, eave + 0.35], [half * 0.34, eave + rise * 0.72 + 0.4], [half * 0.34, eave + rise * 0.9 + 0.5], [half * 0.29, eave + rise + 0.7], [half * 0.19, eave + rise + 1.15], [half * 0.08, eave + rise + 1.35]].map(([u, y]) => [v * u, y]);
  k.slab(OLD_RED, f, [...side(1), ...side(-1).reverse()], -thick, 0.06);
  for (const v of [-1, 1]) { const l = side(v); for (let i = 1; i + 1 < l.length; i++) k.s.bar(OLD_RED_TRIM, f.at(l[i][0], l[i][1] + 0.05, -thick / 2 + 0.03), f.at(l[i + 1][0], l[i + 1][1] + 0.05, -thick / 2 + 0.03), thick + 0.22, 0.14); }
  k.block(OLD_RED_TRIM, f, -half * 0.12, half * 0.12, eave + rise + 1.3, eave + rise + 1.5, -thick - 0.05, 0.12); k.block(OLD_RED_TRIM, f, -0.18, 0.18, eave + rise + 1.45, eave + rise + 1.85, -thick + 0.05, 0);
}

/** The old town hall: a long three-story front under two roofs, a lower part to the east, and two wings around a court that climbs the hill. */
function stadthuys() {
  const k = masonry(), { s } = k, EAVE = 10.4, RIDGE = 14.4, COURT = 3.6, A = -26.7, B = 4.2, F = 20.9, M = 10.6, R = 1.8;
  const run = (a, b) => sides([a, b])[0], wall = (f, y1, y0 = -1.8) => k.wall(OLD_RED, f, -f.long / 2, f.long / 2, y0, y1, 0);
  // The front toward the square: a dark lower floor, a terrace on arches with a stair at each end, and two rows of white windows.
  const front = run([B, F], [A, F]), W = front.long / 2, bays = Array.from({ length: 8 }, (_, i) => -W + 2.2 + (i * (2 * W - 4.4)) / 7), arches = [-6, -3, 0, 3, 6];
  k.wall(OLD_RED, front, -W, W, -1.8, EAVE, 0, [-12.6, -9.9, 9.9, 12.6].map((u) => ({ f: front, u0: u - 0.8, u1: u + 0.8, y0: 0.2, y1: 2.3, arch: true, rise: 0.4, deep: 0.3, fill: paneIn(k, DARK) })));
  k.mould(OLD_RED_TRIM, front, -W, W, [[0, 2.8], [0.16, 2.88], [0.16, 3.05], [0, 3.15]]);
  bays.forEach((u, i) => { casement(k, front, u, 7.3, 9.6, 1.05, true); if (i === 3 || i === 4) { k.block(FRAME, front, u - 0.95, u + 0.95, 2.9, 5.7, 0, 0.1); k.pane(PANE, front, u - 0.75, u + 0.75, 3, 5.5, 0.12); k.block(FRAME, front, u - 0.06, u + 0.06, 3, 5.5, 0.12, 0.18); } else casement(k, front, u, 3.8, 6.1, 1.05, false); });
  for (const u of bays) k.slab(OLD_RED_TRIM, front, [[u - 1.25, 6.3], [u + 1.25, 6.3], [u + 1.25, 6.42], [u - 1.25, 6.42]], 0, 0.45);
  const T = 7.8, D = 3.2, terrace = run([front.mid[0] + T, F + D], [front.mid[0] - T, F + D]);
  k.wall(OLD_RED, terrace, -T, T, -1, 3.9, 0, arches.map((u) => ({ f: terrace, u0: u - 0.95, u1: u + 0.95, y0: -1, y1: 2.3, arch: true, rise: 0.6, deep: 0.45, open: true, side: OLD_RED_TRIM, fill: paneIn(k, DARK) }))); k.block(OLD_RED_TRIM, terrace, -T - 0.1, T + 0.1, 3.82, 4, -0.35, 0.1); k.mould(OLD_RED_TRIM, terrace, -T, T, [[0, 2.7], [0.14, 2.78], [0.14, 2.92], [0, 3]]);
  k.pane(OLD_RED, run([front.mid[0] - T, F + D - 0.25], [front.mid[0] + T, F + D - 0.25]), -T, T, 2.9, 3.9, 0); k.lid("brick #9a5b48", box(front.mid[0] - T, front.mid[0] + T, F, F + D), 2.95);
  for (const v of [-1, 1]) for (let i = 0; i < 10; i++) k.block(i % 2 ? "brick #8f5443" : "brick #9a5b48", terrace, ...[v * (T + i * 0.42), v * (T + (i + 1) * 0.42)].sort((p, q) => p - q), -1, 2.95 - i * 0.295, -1.7, 0);
  for (const v of [-1, 1]) for (const d of [0, -1.75]) k.slab(OLD_RED, terrace, v > 0 ? [[T, 2.6], [T + 4.2, -0.4], [T + 4.2, 0.95], [T, 3.95]] : [[-T - 4.2, -0.4], [-T, 2.6], [-T, 3.95], [-T - 4.2, 0.95]], d - 0.12, d + 0.02);
  // The two long roofs, with a round-topped gable at each end of the front one.
  const west = run([A, F], [A, R]), east = run([B, R], [B, F]); wall(west, EAVE); wall(east, EAVE); const back = run([-31.2, R], [B, R]);
  tiled(k, [A + 0.3, B - 0.3], [M, F], EAVE, RIDGE); tiled(k, [-31.2, B - 0.3], [R, M], EAVE, 13, { hips: [2.4, 0], over: 0.4 });
  for (const f of [run([A, F], [A, M]), run([B, M], [B, F])]) dutchGable(k, f, 5.1, EAVE, RIDGE); dutchGable(k, run([B, R], [B, M]), 4.35, EAVE, 13);
  casement(k, run([A, F], [A, M]), 0, 11.5, 12.7, 0.45, false, 0.06);
  k.wall(OLD_RED, back, -back.long / 2, back.long / 2, -1.8, EAVE, 0); const court = run([-17.2, R], [-4.2, R]);
  for (const u of [-5, -2.3, 2.3, 5]) { casement(k, court, u, COURT + 0.5, COURT + 2.4, 0.75, false); casement(k, court, u, COURT + 4.1, COURT + 5.6, 0.7, true); } k.block(FRAME, court, -0.8, 0.8, COURT, COURT + 2.6, 0, 0.12); k.pane(DARK, court, -0.6, 0.6, COURT, COURT + 1.9, 0.14); k.block(FRAME, court, -0.7, 0.7, COURT + 3.6, COURT + 5.8, 0, 0.12); k.pane(PANE, court, -0.5, 0.5, COURT + 4, COURT + 5.7, 0.14);
  for (const u of [-3.65, 3.65]) { k.hoop(FRAME, court, [u, COURT + 5.7], [[0.42, 0], [0.42, 0.08], [0.35, 0.08]], 18); k.hoop(DARK, court, [u, COURT + 5.7], [[0.35, 0.05], [0.01, 0.05]], 18); for (const v of [-0.13, 0.13]) { k.block(FRAME, court, u + v - 0.03, u + v + 0.03, COURT + 5.35, COURT + 6.05, 0.05, 0.09); k.block(FRAME, court, u - 0.35, u + 0.35, COURT + 5.7 + v - 0.03, COURT + 5.7 + v + 0.03, 0.05, 0.09); } }
  for (const u of [-3.8, 3.8]) k.slab(OLD_RED_TRIM, court, [[u - 2.2, COURT + 2.7], [u + 2.2, COURT + 2.7], [u + 2.2, COURT + 2.95], [u - 2.2, COURT + 2.95]], 0, 0.7);
  // The west porch: red columns below, and a gray-blue room of windows above.
  const porch = box(-31.4, A, 12.1, 19.4), low = box(-31.2, A, R, 12.1); for (const f of sides(low).filter((_, i) => i !== 1)) wall(f, EAVE);
  const [ps, , pn, pw] = sides(porch); k.lid(FRAME, porch, 6.3, true); k.lid(FRAME, porch, EAVE - 0.2);
  for (const f of [pn, pw, ps]) { const w = f.long / 2; k.block(BLUE, f, -w, w, 6.2, 7.25, -0.15, 0); k.block(FRAME, f, -w, w, 9.3, EAVE, -0.15, 0); k.pane(PANE, f, -w, w, 7.25, 9.3, -0.1); const n = Math.round(f.long / 0.9); for (let i = 0; i <= n; i++) k.block(BLUE, f, -w + (i * 2 * w) / n - 0.06, -w + (i * 2 * w) / n + 0.06, 7.25, 9.3, -0.1, 0.02); k.block(BLUE, f, -w, w, 8.6, 8.7, -0.1, 0.02); for (let i = 0; i < n; i++) k.block(FRAME, f, -w + ((i + 0.5) * 2 * w) / n - 0.3, -w + ((i + 0.5) * 2 * w) / n + 0.3, 6.4, 7.05, 0, 0.03); }
  for (const [e, n] of [[-31.1, 19.1], [-31.1, 15.7], [-31.1, 12.4], [-28.9, 19.1], [-27, 19.1]]) k.turned(OLD_RED, e, n, [[0.42, -1], [0.42, 0.7], [0.3, 0.8], [0.27, 5.6], [0.38, 5.8], [0.38, 6.2]], 12);
  tiled(k, [12.1, 19.4], [-A - 0.2, 31.4], EAVE, 12.2, { north: true, hips: [2.2, 2.2] });
  // A tiled shelter on square posts beside it.
  for (const e of [-35.2, -32.1]) for (const n of [13, 17.6]) k.square(OLD_RED, e, n, [[0.36, -1], [0.36, 0.8], [0.26, 0.9], [0.26, 3.2], [0.36, 3.4]]); tiled(k, [12.6, 18], [31.8, 35.6], 3.4, 5, { north: true, hips: [1.9, 1.9], over: 0.7 });
  const annex = box(-35.9, -31.2, 2, 11.6); for (const f of sides(annex)) { wall(f, 4.2); } tiled(k, [2, 11.6], [31.2, 35.9], 4.2, 5.8, { north: true, hips: [2, 2], over: 0.4 });
  // The lower part to the east runs on along the square, which climbs a little there.
  for (const [plan, e, r, step] of [[box(B, 43.4, 5.2, 21.4), 7.8, 12, 3.9], [box(43.4, 81, 10.4, 22.4), 7, 10.2, 3.7]]) {
    for (const [i, f] of sides(plan).entries()) { wall(f, e); if (i % 2) { const w = f.long / 2; s.tri(OLD_RED, f.at(-w, e), f.at(w, e), f.at(0, r)); if (i === 1) k.block(OLD_RED_TRIM, f, -w, w, e - 0.1, e + 0.1, 0, 0.1); continue; } for (let u = -f.long / 2 + 2; u < f.long / 2 - 1; u += step) { casement(k, f, u, 4.8, 6.4, 0.75, true); casement(k, f, u, 1.5, 3.5, 0.75, false); } k.mould(OLD_RED_TRIM, f, -f.long / 2, f.long / 2, [[0, 4], [0.14, 4.08], [0.14, 4.22], [0, 4.3]]); }
    tiled(k, [plan[0][0] - (plan[0][0] > 10 ? 0 : 0.2), plan[1][0] + 0.3], [plan[0][1], plan[2][1]], e, r);
  }
  // The wings, each in two parts with a gable between.
  for (const [w0, w1, end] of [[-28.6, -17.2, -37.6], [-4.2, 4.6, -33.6]]) {
    const mid = (end + R) / 2 - 2, half = (w1 - w0) / 2, plan = box(w0, w1, end, R), E = 9.7, RI = E + half * 0.58;
    for (const [i, f] of sides(plan).entries()) { if (i === 2) continue; wall(f, E); if (i === 0) { for (const u of [-half * 0.45, half * 0.45]) casement(k, f, u, COURT + 3.6, COURT + 5.2, 0.7, true); continue; } const inner = (i === 1) === (w0 < -20), door = (i === 1 ? 1 : -1) * (f.long / 2 - 9);
      for (let u = -f.long / 2 + 2.6, n = 0; u < f.long / 2 - 1.4; u += 4.1, n++) { casement(k, f, u, COURT + 3.4, COURT + 5.4, 0.8, true); if (!inner || (n % 3 === 1 && Math.abs(u - door) > 2.2)) casement(k, f, u, COURT + 0.8, COURT + 2.4, 0.65, true); }
      if (inner) { const u = door; k.pane(DARK, f, u - 0.9, u + 0.9, COURT, COURT + 1.7, 0.04); paneIn(k, DARK)({ f, u0: u - 0.9, u1: u + 0.9, y0: COURT + 1.7, y1: COURT + 2.6, arch: true }, 0.04); band(k, OLD_RED_TRIM, f, u, COURT + 1.7, 0.9, 0.9, 0.2, 0, 0.1); } }
    tiled(k, [end, mid], [-w1, -w0], E, RI, { north: true, hips: [half, 0] }); tiled(k, [mid, R + 2], [-w1, -w0], E, RI + 0.3, { north: true }); dutchGable(k, run([w0, mid], [w1, mid]), half, E, RI + 0.3);
  }
  k.lid("brick #9c6650", box(-17.2, -4.2, -9, R), COURT); k.lid("green #6f8a4c", box(-17.2, -4.2, -33, -9), COURT - 0.02); k.block("brick #9c6650", run([-17.2, -9], [-4.2, -9]), -1.2, 1.2, COURT - 0.1, COURT + 0.04, 0, 24); const end = run([-17.2, -33], [-4.2, -33]); k.block("paint #e8e5dd", end, -6.5, 6.5, 0, COURT + 2.2, -0.4, 0);
  // The front stands on the square, 1.2 m below the ground in the middle of the outline.
  k.lower(1.2);
  k.turn(5.5);
  return k;
}

/** The red clock tower on the square, in three stories under a tiled roof. */
function clockTower() {
  const k = masonry(), { s } = k, H = 2.05, dark = "paint #3c3a38";
  for (const [i, f] of sides(box(-H, H, -H, H)).entries()) {
    k.wall(OLD_RED, f, -H, H, 0, 10.4, 0, [...(i === 3 ? [{ f, u0: -0.6, u1: 0.6, y0: 0.1, y1: 2.7, arch: true, deep: 0.25, fill: paneIn(k, dark) }] : [{ f, u0: -0.5, u1: 0.5, y0: 1.1, y1: 2.6, arch: true, deep: 0.25, fill: paneIn(k, dark) }]), ...[-0.72, 0.72].map((u) => ({ f, u0: u - 0.34, u1: u + 0.34, y0: 4.7, y1: 6.5, arch: true, deep: 0.25, fill: paneIn(k, dark) }))]);
    for (const u of [-H + 0.22, H - 0.22]) k.block(OLD_RED_TRIM, f, u - 0.24, u + 0.24, 0, 10.4, 0, 0.09);
    for (const u of [-0.72, 0.72]) { band(k, OLD_RED_TRIM, f, u, 6.16, 0.34, 0.34, 0.14, 0, 0.08, 10); k.block(OLD_RED_TRIM, f, u - 0.5, u + 0.5, 4.52, 4.68, 0, 0.14); }
    k.mould(OLD_RED_TRIM, f, -H - 0.1, H + 0.1, [[0, 0], [0.1, 0], [0.1, 0.5], [0, 0.6]]); k.mould(OLD_RED_TRIM, f, -H - 0.18, H + 0.18, [[0, 3.5], [0.18, 3.6], [0.18, 3.8], [0, 3.92]]); k.mould(OLD_RED_TRIM, f, -H - 0.18, H + 0.18, [[0, 7.1], [0.18, 7.2], [0.18, 7.4], [0, 7.52]]);
    k.hoop(dark, f, [0, 8.75], [[0.62, 0], [0.62, 0.1], [0.55, 0.1]], 28); k.hoop("lamp #f1eee2", f, [0, 8.75], [[0.55, 0.09], [0.01, 0.09]], 28);
    for (let j = 0; j < 12; j++) { const a = (j / 12) * 2 * PI; s.bar(dark, f.at(0.4 * cos(a), 8.75 + 0.4 * sin(a), 0.11), f.at(0.5 * cos(a), 8.75 + 0.5 * sin(a), 0.11), 0.045, 0.02); }
    // The hands stand at ten past ten.
    s.bar(dark, f.at(0, 8.75, 0.12), f.at(-0.26, 8.92, 0.12), 0.06, 0.02); s.bar(dark, f.at(0, 8.75, 0.12), f.at(0.38, 8.97, 0.12), 0.045, 0.02);
    for (const u of [-1.6, -0.55, 0.55, 1.6]) s.bar(WOOD, f.at(u, 9.8, 0.05), f.at(u, 10.45, 0.75), 0.12);
  }
  s.skin(TILE_EDGE, [[2.95, 10.4], [2.95, 10.55]].map(([r, y]) => [[-r, y, r], [r, y, r], [r, y, -r], [-r, y, -r]]), { cap: false }); s.skin(TILE, [[2.95, 10.55], [0.12, 11.95]].map(([r, y]) => [[-r, y, r], [r, y, r], [r, y, -r], [-r, y, -r]])); k.lid(WOOD, box(-2.95, 2.95, -2.95, 2.95), 10.4, true);
  s.bar(IRON, [0, 11.9, 0], [0, 12.9, 0], 0.05);
  k.turn(-51);
  return k;
}

/** Everything here, with the map id it stands for, where it stands, the photos looked at, and what is known and what is a guess. */
const PHOTOS = "https://commons.wikimedia.org/wiki/Category:", GUESS = "Sizes, openings and colors are estimated from the openly licensed photos listed in SOURCES.md, to about half a meter, because no measured drawing was found.";
const ALL = {
  "christ-church": { draw: christChurch, building: "w104954182", name: "Christ Church", at: [2.194338, 102.249455], source: "Christ_Church,_Melaka", notes: `Outline from OpenStreetMap. ${GUESS} The far end is mostly hidden in the photos and follows the front.` },
  "stadthuys": { draw: stadthuys, building: "w354761088", name: "Stadthuys", at: [2.193974, 102.249156], source: "Stadthuys,_Melaka", notes: `Outline from OpenStreetMap, straightened, and roofs from an openly licensed photo from the air. ${GUESS} The two lower parts to the east and the outer sides of the wings are only partly seen in photos, so their windows are estimated from the front.` },
  "a-famosa": { draw: portaDeSantiago, building: "w599113640", name: "A Famosa", at: [2.19188, 102.250238], source: "A_Famosa", gates: [{ width: 3.4, height: 4, ends: [[1.95, -6], [1.95, 6]] }], turn: 57.4, notes: `The gate left from the old fort. Outline from OpenStreetMap. ${GUESS} The carved coat of arms is worn, so it is drawn as a few raised lines.` },
  "st-pauls-church": { draw: stPaul, building: "w170829535", name: "St. Paul's Church", at: [2.192646, 102.249614], source: "St_Paul_Church,_Melaka", gates: [{ width: 1.7, height: 2.4, ends: [[-17.3, 3.95], [-14.4, 3.95]] }], notes: `The roofless walls on the hill. Outline from OpenStreetMap. ${GUESS} The gravestones stand where photos show them. Photos show the south wall from inside only, and not the roof of the east room, so those stay plain.` },
  "cheng-hoon-teng": { draw: chengHoonTeng, building: "w912357349", name: "Cheng Hoon Teng", at: [2.197476, 102.246819], source: "https://github.com/cvdfoundation/google-landmark", notes: `The main hall, with the two red poles in its court and the gate on the street. The hall's outline is from OpenStreetMap, which has no outline for the gate. ${GUESS} The back is hardly seen in photos and is kept plain. The glazed figures on the ridges are small plain shapes, and the smaller halls beside it are plain blocks.` },
  "clock-tower": { draw: clockTower, building: "w103942675", name: "Tan Beng Swee Clock Tower", at: [2.194313, 102.248871], source: "Stadthuys,_Melaka", notes: `The red clock tower in front of the Stadthuys. Outline from OpenStreetMap. ${GUESS}` },
  "malacca-light": { draw: lighthouse, building: "w170829525", name: "Malacca Light", at: [2.192677, 102.249412], source: "St_Paul_Church,_Melaka", notes: `The white lighthouse in front of St. Paul's Church. Outline from OpenStreetMap. ${GUESS}` },
};
/** A spot [east, north] in a model's own axes, as latitude and longitude. */
const spot = ([lat, lon], turn, [e, n]) => { const a = (turn * PI) / 180; return [lat + (e * sin(a) + n * cos(a)) / 111320, lon + (e * cos(a) - n * sin(a)) / (111320 * cos((lat * PI) / 180))].map((v) => Math.round(v * 1e7) / 1e7); };

const [first, second, ...only] = process.argv.slice(2);
if (!first || !second) { console.error("Usage: node site/scripts/art/malacca.mjs places/my/malacca GITHUB_USERNAME [name ...]"); process.exit(1); }
const out = first === "--out" ? second : mkdtempSync(join(tmpdir(), "malacca-"));
mkdirSync(out, { recursive: true });
for (const [id, o] of Object.entries(ALL)) {
  if (only.length && !only.includes(id)) continue;
  const file = join(out, `${id}.glb`), { draw, source, gates, turn = 0, ...rest } = o;
  writeFileSync(file, glb(draw().s));
  if (first !== "--out") await addLandmark(first, file, { ...rest, id, by: second, source: source.startsWith("http") ? source : PHOTOS + source, license: "MIT", ...(gates && { gates: gates.map((g) => ({ ...g, ends: g.ends.map((q) => spot(o.at, turn, q)) })) }) }, console.log);
}
if (first !== "--out") rmSync(out, { recursive: true });

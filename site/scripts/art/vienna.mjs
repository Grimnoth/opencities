// Vienna's landmarks, drawn in code. Run with: node site/scripts/art/vienna.mjs OUT_FOLDER [--place] [name ...]
// Outlines come from OpenStreetMap, and heights from Austria's laser scan of 2023 (BEV, CC BY 4.0). Fronts and colors are read from openly licensed photos on Wikimedia Commons, so parts smaller than about a meter are estimated.
// Plans are [u, v] in meters along and across each building, counterclockwise seen from above. Heights count from the ground at its middle.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";

const { PI, cos, sin, hypot, min, max, abs, floor, round, sqrt } = Math;
const P = (u, v, y) => [u, y, -v], at = (plan, y) => plan.map(([u, v]) => P(u, v, y));
const rc = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const ngon = (cu, cv, r, n, { turn = 0, kv = 1 } = {}) => Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * 2 * PI; return [cu + r * cos(a), cv + r * kv * sin(a)]; });
const edges = (plan) => plan.map((a, i) => [a, plan[(i + 1) % plan.length]]);
/** Moves every side of a plan without dents outward, or inward below zero. */
function grow(plan, e) {
  const lines = edges(plan).map(([a, b]) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l]; return { n, c: n[0] * a[0] + n[1] * a[1] + e }; });
  return lines.map((q, i) => { const p = lines[(i + lines.length - 1) % lines.length], d = p.n[0] * q.n[1] - p.n[1] * q.n[0]; return [(p.c * q.n[1] - q.c * p.n[1]) / d, (p.n[0] * q.c - q.n[0] * p.c) / d]; });
}

/** The drawing tools, on top of shape() in tools.mjs. */
function kit() {
  const s = shape(), k = {
    s,
    prism: (m, plan, y0, y1, cap = true) => s.skin(m, [at(plan, y0), at(plan, y1)], { cap }),
    /** A stack of plans, each [how far in, height]. */
    stack: (m, plan, steps, cap = true) => s.skin(m, steps.map(([e, y]) => at(e ? grow(plan, -e) : plan, y)), { cap }),
    ledge: (m, plan, y0, y1, e) => s.skin(m, [at(plan, y0), at(grow(plan, e), y0 + (y1 - y0) * 0.45), at(grow(plan, e), y1), at(plan, y1)]),
    /** Something flat on a wall: a pane, a frame or a pilaster. It starts at d meters along the side and stands out a little. */
    slab(m, [a, b], d, w, y0, y1, out, { arch = 0, peak = 0, thick = true } = {}) {
      const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [t[1], -t[0]], q = (x, y, o = out) => P(a[0] + t[0] * (d + x) + n[0] * o, a[1] + t[1] * (d + x) + n[1] * o, y), h = w / 2;
      s.quad(m, q(-h, y0), q(h, y0), q(h, y1), q(-h, y1));
      if (thick) { s.quad(m, q(-h, y0, 0), q(-h, y0), q(-h, y1), q(-h, y1, 0)); s.quad(m, q(h, y0), q(h, y0, 0), q(h, y1, 0), q(h, y1)); if (!arch && !peak) s.quad(m, q(-h, y1), q(h, y1), q(h, y1, 0), q(-h, y1, 0)); }
      if (arch) for (let i = 0; i < 8; i++) { const [c, e] = [(i / 8) * PI, ((i + 1) / 8) * PI], p = (g) => q(h * cos(g), y1 + h * arch * sin(g)); s.tri(m, q(0, y1), p(c), p(e)); if (thick) { const o = (g) => q(h * cos(g), y1 + h * arch * sin(g), 0); s.quad(m, p(c), o(c), o(e), p(e)); } }
      if (peak) { s.tri(m, q(-h, y1), q(h, y1), q(0, y1 + peak)); if (thick) { s.quad(m, q(h, y1), q(h, y1, 0), q(0, y1 + peak, 0), q(0, y1 + peak)); s.quad(m, q(0, y1 + peak), q(0, y1 + peak, 0), q(-h, y1, 0), q(-h, y1)); } }
    },
    /** Evenly spaced spots along a side. */
    spots([a, b], pitch, margin, many) { const l = hypot(b[0] - a[0], b[1] - a[1]), n = many ?? floor((l - 2 * margin) / pitch + 1e-6) + (l > 2 * margin ? 1 : 0); return Array.from({ length: max(0, n) }, (_, i) => l / 2 + (i - (n - 1) / 2) * pitch); },
    windows(sides, { y, tall, wide, pitch, margin = 1.6, arch = 0, peak = 0, frame, glass = "glass #39424a", many }) { for (const e of sides) for (const d of k.spots(e, pitch, margin, many)) { if (frame) k.slab(frame, e, d, wide + 0.6, y - 0.3, y + tall + (arch || peak ? 0 : 0.3), 0.14, { arch, peak: peak && peak + 0.4 }); k.slab(glass, e, d, wide, y, y + tall, 0.2, { arch, peak, thick: false }); } },
    piers(m, sides, { y0, y1, wide, out = 0.3, pitch, margin = 0.6, many }) { for (const e of sides) for (const d of k.spots(e, pitch, margin, many)) k.slab(m, e, d, wide, y0, y1, out); },
    round: (m, u, v, steps, n = 12, o = {}) => s.skin(m, steps.map(([r, y]) => at(ngon(u, v, r, n, o), y))),
    figure(m, u, v, y, tall) { k.round(m, u, v, [[0.42, 0], [0.4, 0.25], [0.3, 0.55], [0.33, 0.74], [0.13, 0.84], [0.17, 0.89], [0.15, 0.95], [0.04, 1]].map(([r, h]) => [(r * tall) / 2.4, y + h * tall]), 6); },
    /** A disc on a slope or a wall, facing n on the plan. */
    disc(m, [u, v, y], [nu, nv], r, out) { const t = [-nv, nu], q = (g) => P(u + nu * out + t[0] * r * cos(g), v + nv * out + t[1] * r * cos(g), y + r * sin(g)); for (let i = 0; i < 16; i++) s.tri(m, P(u + nu * out, v + nv * out, y), q((i / 16) * 2 * PI), q(((i + 1) / 16) * 2 * PI)); },
    bar: (m, a, b, w, h) => s.bar(m, P(...a), P(...b), w, h),
    spire(m, u, v, r, y0, y1, n = 4, turn = PI / 4) { k.round(m, u, v, [[r, y0], [r, y0 + (y1 - y0) * 0.35], [r * 1.35, y0 + (y1 - y0) * 0.38], [0.04, y1]], n, { turn }); },
  };
  return k;
}

/** One building made of rectangles on a grid of 1 m, with courts cut out: its walls as long sides, and a roof that rises from every eave. */
function massing(k, rects, courts, { y0, eaves, slope, rise, wall, roof }) {
  const all = rects.flat(), [u0, u1, v0, v1] = [0, 1, 2, 3].map((j) => (j % 2 ? max : min)(...rects.map((r) => r[j]))), isIn = ([a, b, c, d], u, v) => u > a && u < b && v > c && v < d;
  if (all.some((n) => n !== round(n))) throw new Error("The grid needs whole meters.");
  const has = (i, j) => rects.some((r) => isIn(r, i + 0.5, j + 0.5)) && !courts.some((r) => isIn(r, i + 0.5, j + 0.5)), sides = [], put = (a, b) => sides.push([a, b]);
  const run = (n0, n1, hit, make) => { let from = null; for (let i = n0; i <= n1; i++) { const h = i < n1 && hit(i); if (h && from === null) from = i; if (!h && from !== null) { make(from, i); from = null; } } };
  for (let j = v0; j <= v1; j++) { run(u0, u1, (i) => has(i, j) && !has(i, j - 1), (a, b) => put([a, j], [b, j])); run(u0, u1, (i) => has(i, j - 1) && !has(i, j), (a, b) => put([b, j], [a, j])); }
  for (let i = u0; i <= u1; i++) { run(v0, v1, (j) => has(i - 1, j) && !has(i, j), (a, b) => put([i, a], [i, b])); run(v0, v1, (j) => has(i, j) && !has(i - 1, j), (a, b) => put([i, b], [i, a])); }
  const far = (u, v) => min(...sides.map(([a, b]) => hypot(u - max(min(a[0], b[0]), min(max(a[0], b[0]), u)), v - max(min(a[1], b[1]), min(max(a[1], b[1]), v))))), high = (u, v) => eaves + min(rise, far(u, v) * slope);
  for (const [a, b] of sides) k.s.quad(wall, P(...a, y0), P(...b, y0), P(...b, eaves), P(...a, eaves));
  for (let j = v0; j < v1; j++) for (let i = u0; i < u1; i++) {
    if (!has(i, j)) continue;
    // Where the roof is flat, one long piece stands for a whole run.
    const flat = (n) => has(n, j) && [[n, j], [n + 1, j], [n + 1, j + 1], [n, j + 1]].every(([u, v]) => high(u, v) === eaves + rise);
    if (flat(i)) { let n = i + 1; while (n < u1 && flat(n)) n++; k.s.quad(roof, P(i, j, eaves + rise), P(n, j, eaves + rise), P(n, j + 1, eaves + rise), P(i, j + 1, eaves + rise)); i = n - 1; continue; }
    const [a, b, c, d] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([u, v]) => P(u, v, high(u, v))), mid = high(i + 0.5, j + 0.5);
    if (abs((a[1] + c[1]) / 2 - mid) <= abs((b[1] + d[1]) / 2 - mid)) k.s.quad(roof, a, b, c, d); else k.s.quad(roof, b, c, d, a);
  }
  return sides;
}
const GLASS = "glass #39424a", GOLD = "gold #c9a14a", COPPER = "copper #86aa98", LOW = -2;

// ---- Karlskirche ----
function karlskirche() {
  const k = kit(), W = "paint #ece5d4", T = "stone #e0d7c2", SHAFT = "stone #cfc6b2", RIB = "copper #6f9484", DARK = "paint #3d3a36";
  // The front: a low middle with the portico, a passage under a tower at each end, and the two columns.
  const front = rc(-16, 26.5, 12.2, 20.6);
  k.prism(W, front, LOW, 19.4); k.ledge(T, front, 12.6, 13.4, 0.5); k.ledge(T, front, 19.4, 20.6, 0.7);
  k.windows([edges(front)[2]], { y: 4, tall: 3.4, wide: 1.6, pitch: 25, margin: 6, arch: 1, frame: T });
  k.prism(W, rc(-7, 18, 4, 13), LOW, 20);
  for (let i = 0; i < 6; i++) k.prism(T, rc(-5.4 - (5 - i) * 0.2, 15.4 + (5 - i) * 0.2, 20, 29 + (5 - i) * 0.55), LOW, 0.3 * (i + 1));
  for (let i = 0; i < 6; i++) for (const v of i % 5 ? [27.6] : [27.6, 23.8]) k.round(T, -3.9 + i * 3.56, v, [[1.05, 1.8], [1.05, 2.2], [0.82, 2.5], [0.7, 10.9], [0.75, 11], [1.1, 12.2]], 14);
  const porch = rc(-5, 15, 20.4, 28.7);
  k.prism(T, porch, 12.2, 13.8); k.ledge(T, porch, 13.8, 14.5, 0.6);
  k.slab(DARK, [[15, 20.6], [-5, 20.6]], 10, 2.8, 1.8, 8, 0.12, { arch: 1 });
  { const [a, b, c] = [[-5.4, 14.5], [15.4, 14.5], [5, 17.6]], f = (v) => [a, b, c].map(([u, y]) => P(u, v, y)), [n, o] = [f(29.1), f(25.2)]; k.s.tri(T, n[1], n[0], n[2]); k.s.tri(T, o[0], o[1], o[2]); k.s.quad(COPPER, n[0], o[0], o[2], n[2]); k.s.quad(COPPER, o[1], n[1], n[2], o[2]); for (const [p, q] of [[a, c], [c, b]]) k.bar(T, [p[0], 29.1, p[1]], [q[0], 29.1, q[1]], 0.5, 0.6); for (const u of [-4.8, 5, 14.8]) k.figure(T, u, 28.6, u === 5 ? 17.7 : 14.8, 2.6); }
  for (const [u0, u1] of [[-28.2, -16], [26.4, 38.5]]) {
    const plan = rc(u0, u1, 11.8, 20.7), up = grow(plan, -0.7), mid = (u0 + u1) / 2, top = rc(mid - 3.6, mid + 3.6, 13, 19.5);
    k.prism(W, plan, LOW, 14.6); k.ledge(T, plan, 14.6, 15.8, 0.6); k.prism(W, up, 15.8, 22.4); k.ledge(T, up, 22.4, 23.3, 0.5);
    k.piers(T, edges(plan), { y0: 0, y1: 14.6, wide: 1.1, pitch: 3.6, margin: 0.8 });
    for (const i of [0, 2]) { k.slab(T, edges(plan)[i], (u1 - u0) / 2, 5.2, 0, 7, 0.4, { arch: 1 }); k.slab(DARK, edges(plan)[i], (u1 - u0) / 2, 4, 0, 7, 0.45, { arch: 1, thick: false }); k.slab(T, edges(up)[i], (u1 - u0) / 2 - 0.7, 8.4, 22.6, 23.4, 0.4, { arch: 0.45 }); }
    k.windows(edges(up), { y: 17.4, tall: 2.6, wide: 1.8, pitch: 6, margin: 3, many: 1, frame: T });
    k.stack(W, top, [[-1.6, 23.3], [-0.6, 24.6], [0, 25.8], [0, 28.4]]); k.ledge(T, top, 28.4, 29, 0.5);
    k.windows(edges(top), { y: 25.6, tall: 1.4, wide: 1.5, pitch: 9, many: 1, arch: 1, frame: T });
    k.stack(COPPER, top, [[-0.7, 29], [0.6, 29.9], [1.6, 31], [1.9, 32], [1.4, 32.2], [2.9, 33]]); k.figure(T, mid, 16.25, 33, 2.8);
    for (const p of [[u0 + 1.4, 19.2], [u1 - 1.4, 19.2], [u0 + 1.4, 13.2], [u1 - 1.4, 13.2]]) k.figure(T, ...p, 23.3, 2.3);
  }
  for (const u of [-12.5, 23.05]) {
    const v = 21.75, base = rc(u - 2.9, u + 2.9, v - 2.9, v + 2.9);
    k.prism(T, base, LOW, 7.4); k.ledge(T, base, 1.2, 1.7, 0.3); k.ledge(T, base, 7.4, 8.4, 0.5);
    k.round(SHAFT, u, v, [[2.75, 8.4], [2.75, 9.2], [2.2, 9.8], [2.1, 24], [1.9, 38], [2.1, 38.3], [2.7, 40.2]], 24);
    // The reliefs wind up the shaft in 13 turns. Only their raised edge is drawn.
    for (let i = 0; i < 13 * 24; i++) { const q = (j, o, h) => { const g = -(j / 24) * 2 * PI, y = 10 + (j / 24) * 2.12, r = 2.2 - ((y - 9.8) / 28.2) * 0.3 + o; return P(u + r * cos(g), v + r * sin(g), y + h); }; k.s.quad(T, q(i + 1, 0.1, 0), q(i, 0.1, 0), q(i, 0.1, 0.42), q(i + 1, 0.1, 0.42)); k.s.quad(T, q(i + 1, 0.1, 0.42), q(i, 0.1, 0.42), q(i, -0.1, 0.42), q(i + 1, -0.1, 0.42)); }
    const deck = rc(u - 2.3, u + 2.3, v - 2.3, v + 2.3);
    k.ledge(T, deck, 40.2, 41.5, 0.35);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { k.round(GOLD, u + a * 2.1, v + b * 2.1, [[0.35, 41.4], [0.6, 42], [0.5, 42.8], [0.1, 43.5]], 6); k.bar(GOLD, [u + a * 2.4, v + b * 0.7, 42.4], [u + a * 0.7, v + b * 2.4, 42.4], 0.9, 0.18); }
    k.round(W, u, v, [[1.35, 41.5], [1.35, 46], [1.6, 46.1], [1.6, 46.5]], 12);
    for (let i = 0; i < 4; i++) { const g = (i / 4) * 2 * PI, e = [[u + 1.32 * cos(g) + 0.6 * sin(g), v + 1.32 * sin(g) - 0.6 * cos(g)], [u + 1.32 * cos(g) - 0.6 * sin(g), v + 1.32 * sin(g) + 0.6 * cos(g)]]; k.slab(DARK, e, 0.6, 0.8, 42.4, 44.6, 0.08, { arch: 1, thick: false }); }
    k.round(COPPER, u, v, [[1.6, 46.5], [1.45, 47.4], [0.9, 48.3], [0.3, 48.8], [0.3, 49.4]], 12); k.round(GOLD, u, v, [[0.1, 49.3], [0.42, 49.8], [0.1, 50.3], [0.03, 51]], 8);
  }
  // The oval middle: a body, a drum with tall windows, and the dome.
  const [cu, cv, KV] = [5.3, -3.6, 1.25], oval = (r, n = 48, turn = 0) => ngon(cu, cv, r, n, { kv: KV, turn });
  k.prism(W, oval(13.9), LOW, 20.4); k.ledge(T, oval(13.9), 19.4, 20.8, 0.6); k.prism(W, oval(12.9), 20.8, 34);
  k.ledge(T, oval(12.9), 21.8, 22.6, 0.5); k.ledge(T, oval(12.9), 33.4, 34.8, 0.9); k.prism(W, oval(12.8), 34.8, 37); k.ledge(T, oval(12.8), 36.6, 37.2, 0.3);
  const eight = (off = 0) => Array.from({ length: 8 }, (_, i) => ((i + off) / 8) * 2 * PI), wallAt = (g, r, w) => { const p = [cu + r * cos(g), cv + r * KV * sin(g)], n = [cos(g) * KV, sin(g)], l = hypot(...n), t = [-n[1] / l, n[0] / l]; return [[p[0] - (t[0] * w) / 2, p[1] - (t[1] * w) / 2], [p[0] + (t[0] * w) / 2, p[1] + (t[1] * w) / 2]]; };
  for (const g of eight()) { k.slab(T, wallAt(g, 12.9, 3.6), 1.8, 3.4, 23.6, 29.8, 0.25, { arch: 1 }); k.slab(GLASS, wallAt(g, 12.9, 3.6), 1.8, 2.3, 24.2, 29.8, 0.32, { arch: 1, thick: false }); }
  for (const g of eight(0.5)) for (const d of [-0.13, 0.13]) { k.slab(T, wallAt(g + d, 12.8, 1.4), 0.7, 1.15, 22.6, 33.6, 0.75); }
  const RISE = 17, dome = (t) => [12.7 * cos(t), 37.1 + RISE * sin(t)], steps = Array.from({ length: 13 }, (_, i) => dome((i / 12) * 1.36));
  k.s.skin(COPPER, steps.map(([r, y]) => at(oval(r), y)));
  for (let i = 0; i < 16; i++) { const g = ((i + 0.5) / 16) * 2 * PI; for (let j = 0; j + 1 < steps.length; j++) { const p = ([r, y]) => [cu + r * cos(g), cv + r * KV * sin(g), y]; k.bar(RIB, p(steps[j]), p(steps[j + 1]), 0.42, 0.42); } }
  for (const g of eight()) { const [r, y] = dome(0.24), e = wallAt(g, r - 0.6, 3); k.slab(T, e, 1.5, 3, y - 2.2, y + 0.2, 1.1, { arch: 1 }); const n = [cos(g) * KV, sin(g)], l = hypot(...n); k.disc(GLASS, [cu + (r - 0.6) * cos(g), cv + (r - 0.6) * KV * sin(g), y], [n[0] / l, n[1] / l], 0.95, 1.2); }
  for (const g of eight(0.5)) k.figure(T, cu + 13.1 * cos(g), cv + 13.1 * KV * sin(g), 37.2, 2.8);
  k.round(T, cu, cv, [[3.7, 52.6], [3.7, 54], [3.3, 54.1], [2.3, 54.3], [2.3, 60], [2.9, 60.3], [2.9, 60.8]], 16);
  for (const g of eight()) { const e = [[cu + 2.25 * cos(g) + 0.7 * sin(g), cv + 2.25 * sin(g) - 0.7 * cos(g)], [cu + 2.25 * cos(g) - 0.7 * sin(g), cv + 2.25 * sin(g) + 0.7 * cos(g)]]; k.slab(DARK, e, 0.7, 1, 55, 58.6, 0.12, { arch: 1, thick: false }); }
  k.round(COPPER, cu, cv, [[2.9, 60.8], [2.6, 62], [1.4, 63], [1.1, 63.8], [1.3, 64.6], [0.4, 65.8]], 16); k.round(GOLD, cu, cv, [[0.1, 65.7], [0.65, 66.4], [0.1, 67.1]], 10);
  k.bar(GOLD, [cu, cv, 67], [cu, cv, 70], 0.22); k.bar(GOLD, [cu - 0.8, cv, 68.9], [cu + 0.8, cv, 68.9], 0.2);
  // The two arms, and the choir at the back with its three roofs.
  for (const [u0, u1, i] of [[-14.6, -5, 3], [15.5, 25.2, 1]]) { const p = rc(u0, u1, -11, 4.8), e = edges(p)[i]; k.prism(W, p, LOW, 19.4); k.ledge(T, p, 12.6, 13.4, 0.4); k.ledge(T, p, 19.4, 20.4, 0.6); k.stack(COPPER, p, [[-0.5, 20.4], [4.4, 22.4]]); k.piers(T, [e], { y0: 0, y1: 19.4, wide: 1.3, out: 0.35, pitch: 12.6, margin: 1.2, many: 2 }); k.slab(T, e, 7.9, 6.4, 14, 14.8, 0.3, { arch: 1 }); k.slab(GLASS, e, 7.9, 5, 14.6, 14.8, 0.36, { arch: 1, thick: false }); }
  const low = rc(-10.3, 21, -27, -15); k.prism(W, low, LOW, 14); k.ledge(T, low, 13.4, 14.2, 0.4);
  const choir = rc(-2, 12.4, -34.6, -14); k.prism(W, choir, LOW, 21); k.ledge(T, choir, 20.6, 21.6, 0.5); k.stack(COPPER, choir, [[-0.4, 21.6], [3, 23]]); k.windows([edges(choir)[0]], { y: 5, tall: 8, wide: 2.6, pitch: 5, many: 1, arch: 1, frame: T });
  k.round(COPPER, 5.1, -30, [[5.6, 22], [5.4, 24], [4.5, 26], [2.6, 27.6], [1.4, 28]], 16); k.round(W, 5.1, -30, [[1.3, 27.8], [1.3, 30.6]], 8); k.round(COPPER, 5.1, -30, [[1.6, 30.6], [1.2, 31.8], [0.2, 33.4]], 8);
  for (const [u0, u1] of [[-10.8, -1.9], [12.5, 21.4]]) { const p = rc(u0, u1, -35, -25.3), m = (u0 + u1) / 2; k.prism(W, p, LOW, 22.2); k.ledge(T, p, 13.4, 14.2, 0.4); k.ledge(T, p, 22.2, 23.2, 0.5); k.stack(COPPER, p, [[-0.3, 23.2], [3.4, 25.4]]); k.round(W, m, -30.1, [[0.9, 25.2], [0.9, 26.8]], 8); k.round(COPPER, m, -30.1, [[1.2, 26.8], [0.1, 28.2]], 8); for (const [y, tall] of [[3, 3.4], [8.6, 2.6], [16, 2.8]]) k.windows([edges(p)[0], edges(p)[u0 < 0 ? 3 : 1]], { y, tall, wide: 1.4, pitch: 4, margin: 2.2, frame: T }); }
  return k.s;
}

// ---- Upper Belvedere ----
function belvedere() {
  const k = kit(), W = "stone #e4dccb", T = "stone #f1ebdd", R = COPPER;
  const rows = (sides, high, margin = 1.8) => { k.windows(sides, { y: 1.3, tall: 1.9, wide: 1.5, pitch: 3.9, margin, frame: T }); k.windows(sides, { y: 6, tall: 4.2, wide: 1.6, pitch: 3.9, margin, frame: T }); if (high) k.windows(sides, { y: 15.4, tall: 3.2, wide: 1.6, pitch: 3.9, margin, frame: T }); };
  const block = (plan, eaves, roof, shown, { high = false } = {}) => { const e = edges(plan), sides = shown.map((i) => e[i]); k.prism(W, plan, LOW, eaves); k.ledge(T, plan, 4.2, 4.7, 0.25); if (high) k.ledge(T, plan, 13.4, 14, 0.35); k.ledge(T, plan, eaves - 0.9, eaves, 0.6); rows(sides, high); k.piers(T, sides, { y0: 4.7, y1: eaves - 0.9, wide: 0.7, out: 0.22, pitch: 3.9, margin: 0.1 }); k.stack(R, plan, roof); };
  const railing = (a, b, y, many) => { k.bar(T, [...a, y + 0.55], [...b, y + 0.55], 0.4, 1.1); for (let i = 0; i < many; i++) { const t = (i + 0.5) / many; k.figure(T, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, y + 1.1, 2); } };
  for (const g of [-1, 1]) {
    const x = (a, b) => (g > 0 ? [a, b] : [-b, -a]), wing = rc(...x(32.5, 50), -11.4, 9.8), main = rc(...x(8, 33), -11.5, 10.9);
    block(wing, 14.6, [[-0.4, 14.6], [2.4, 17.4], [6, 19.2]], [0, 2]); for (const v of [-11.3, 9.7]) railing([g * 34, v], [g * 49, v], 14.6, 4);
    block(main, 21.8, [[-0.4, 21.8], [2, 25.8], [5.5, 28.2]], [0, 2, g > 0 ? 1 : 3], { high: true });
    for (const v of [-11.4, 10.8]) for (let i = 0; i < 6; i++) { const e = v < 0 ? [[g * 11.5 + g * i * 3.9 - 0.8, v + 0.9], [g * 11.5 + g * i * 3.9 + 0.8, v + 0.9]] : [[g * 11.5 + g * i * 3.9 + 0.8, v - 0.9], [g * 11.5 + g * i * 3.9 - 0.8, v - 0.9]]; k.slab(T, e, 0.8, 1.5, 22.2, 24, 0.5, { arch: 0.6 }); k.slab(GLASS, e, 0.8, 0.9, 22.6, 23.9, 0.55, { thick: false }); }
    const link = rc(...x(49.5, 58), -7.2, 6); k.prism(W, link, LOW, 6.8); k.ledge(T, link, 6.2, 7, 0.3); k.windows([edges(link)[g > 0 ? 1 : 3]], { y: 1.4, tall: 3.2, wide: 1.6, pitch: 3.6, frame: T });
    for (const v of [11, -12]) {
      const c = g * 55.2, o = ngon(c, v, 6.1, 8, { turn: PI / 8 });
      k.prism(W, o, LOW, 14.4); k.ledge(T, o, 4.2, 4.7, 0.25); k.ledge(T, o, 13.6, 14.8, 0.6); k.windows(edges(o), { y: 1.1, tall: 2, wide: 1.5, pitch: 5, margin: 1, many: 1, frame: T }); k.windows(edges(o), { y: 6, tall: 4, wide: 1.6, pitch: 5, margin: 1, many: 1, arch: 1, frame: T });
      k.piers(T, edges(o), { y0: 4.7, y1: 13.6, wide: 0.6, out: 0.22, pitch: 4.1, many: 2 });
      k.round(R, c, v, [[6.5, 14.8], [6.3, 16], [5.6, 18], [4.2, 20], [2.2, 21.4], [0.9, 22], [0.9, 22.8], [0.15, 23.2]], 16, { turn: PI / 8 }); k.round(GOLD, c, v, [[0.08, 23.1], [0.35, 23.6], [0.08, 24.1], [0.03, 25.4]], 8);
    }
  }
  // The middle: a taller pavilion toward the garden, and the entrance hall with its curved gable toward the pond.
  const mid = [[-8.6, -1], [8.4, -1], [11.4, 10.9], [7.9, 16.8], [-8.3, 16.8], [-11.6, 10.9]];
  k.prism(W, mid, LOW, 23.4); k.ledge(T, mid, 4.2, 4.7, 0.25); k.ledge(T, mid, 13.4, 14, 0.35); k.ledge(T, mid, 22.5, 23.5, 0.7);
  const shown = [edges(mid)[2], edges(mid)[3], edges(mid)[4]]; k.windows(shown, { y: 1, tall: 2.4, wide: 1.7, pitch: 4.6, margin: 1.4, arch: 1, frame: T }); k.windows(shown, { y: 6, tall: 4.6, wide: 1.9, pitch: 4.6, margin: 1.4, arch: 1, frame: T }); k.windows(shown, { y: 15.4, tall: 4, wide: 1.9, pitch: 4.6, margin: 1.4, arch: 1, frame: T }); k.piers(T, shown, { y0: 4.7, y1: 22.5, wide: 0.7, out: 0.25, pitch: 4.6, margin: 0.2 });
  k.stack(R, mid, [[-0.5, 23.5], [1.6, 26.6], [3.4, 28.2], [3, 28.6], [6, 30.4]]);
  for (const u of [-3.4, 3.2]) { k.round(R, u, 8, [[0.5, 30], [0.2, 31.4]], 6); k.round(GOLD, u, 8, [[0.06, 31.3], [0.3, 31.8], [0.04, 33]], 6); }
  const hall = rc(-8.4, 8.2, -18.2, 0), face = edges(hall)[0];
  k.prism(W, hall, LOW, 13.6); k.ledge(T, hall, 12.8, 14, 0.5); k.stack(R, hall, [[-0.2, 14], [3, 16.4], [6, 17.4]]);
  k.slab(T, face, 8.3, 15.4, 13.6, 14, 0.5, { arch: 0.72 }); k.slab(W, face, 8.3, 13.6, 14, 14.2, 0.6, { arch: 0.7 }); k.round(GOLD, -0.1, -18.7, [[0.9, 15], [1.3, 16], [1, 17], [0.3, 17.8]], 8);
  for (const d of [-4.9, 0, 4.9]) { k.slab(T, face, 8.3 + d, 4.4, 1, 8.4, 0.3, { arch: 1 }); k.slab(GLASS, face, 8.3 + d, 3.5, 1.2, 8.4, 0.36, { arch: 1, thick: false }); for (const x of [-0.6, 0.6]) k.slab("metal #2f3335", face, 8.3 + d + x, 0.12, 1.2, 9.6, 0.42); }
  k.piers(T, [face], { y0: 1, y1: 12.8, wide: 0.9, out: 0.6, pitch: 4.9, margin: 0.4 });
  for (let i = 0; i < 4; i++) k.prism(T, rc(-9.5 - (3 - i) * 0.4, 9.3 + (3 - i) * 0.4, -21.5 - (3 - i) * 0.5, -18), LOW, 0.25 * (i + 1));
  return k.s;
}

// ---- Schönbrunn Palace ----
function schoenbrunn() {
  const k = kit(), Y = "paint #e3b95f", T = "stone #eee3c6", R = "tile #7b5449", G = "glass #3c4742", E = 20.6;
  const sides = massing(k, [[-90, -52, -31, 28], [-52, -35, -26, 6], [-35, 35, -27, -8], [35, 51, -26, 5], [51, 89, -30, 28]], [[-72, -57, -14, -2], [-72, -62, 4, 11], [61, 79, -14, 11]], { y0: LOW, eaves: E, slope: 0.72, rise: 4.6, wall: Y, roof: R });
  for (const [u0, u1, v0, v1] of [[-72, -57, -14, -2], [-72, -62, 4, 11], [61, 79, -14, 11]]) k.s.quad("glass #8d989b", ...at(rc(u0, u1, v0, v1), 12.4));
  const inner = ([a, b]) => { const u = (a[0] + b[0]) / 2, v = (a[1] + b[1]) / 2; return (u >= -72 && u <= -57 && v >= -14 && v <= 11 && !(v > 11)) || (u >= 61 && u <= 79 && v >= -14 && v <= 11); }, open = sides.filter((e) => !inner(e));
  const trim = (list, y0, y1, out) => { for (const e of list) { const l = hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]); k.slab(T, e, l / 2, l + out * 2, y0, y1, out); } };
  const rows = (list, margin = 1.9) => { k.windows(list, { y: 1.5, tall: 2.4, wide: 1.5, pitch: 3.75, margin, frame: T, glass: G }); k.windows(list, { y: 7.2, tall: 3.9, wide: 1.6, pitch: 3.75, margin, frame: T, glass: G }); k.windows(list, { y: 13.4, tall: 2.6, wide: 1.5, pitch: 3.75, margin, frame: T, glass: G }); k.windows(list, { y: 17.6, tall: 1, wide: 1.3, pitch: 3.75, margin, glass: G }); };
  rows(open); trim(open, LOW, 0.7, 0.2); trim(open, 5.4, 6, 0.3); trim(open, 19.4, 20.6, 0.6); k.piers(T, open, { y0: 6, y1: 19.4, wide: 0.75, out: 0.25, pitch: 3.75, margin: 0.02 });
  for (const e of open) { const l = hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]); k.slab(T, e, l / 2, l, 20.6, 21.6, 0.25); for (const d of k.spots(e, 7.5, 1)) { const t = d / l; k.figure(T, e[0][0] + (e[1][0] - e[0][0]) * t, e[0][1] + (e[1][1] - e[0][1]) * t, 21.6, 2.1); } }
  // The raised middle, with a flat terrace on each side.
  const wide = rc(-18.6, 18.4, -30.6, -18.5), tall = rc(-10.7, 10.6, -30.9, -7.7);
  for (const [p, h, shown] of [[wide, 25, [0, 1, 3]], [tall, 26.4, [0, 1, 2, 3]]]) {
    const e = shown.map((i) => edges(p)[i]); k.prism(Y, p, LOW, h); k.ledge(T, p, 5.4, 6, 0.3); k.ledge(T, p, 19.4, 20.4, 0.5); k.ledge(T, p, h - 0.9, h, 0.6);
    rows(e.filter((_, i) => p === tall ? i !== 1 && i !== 3 : true)); k.windows(e, { y: 21.6, tall: 2, wide: 1.4, pitch: 3.75, margin: 1.9, frame: T, glass: G }); k.piers(T, e, { y0: 6, y1: h - 0.9, wide: 0.75, out: 0.3, pitch: 3.75, margin: 0.02 });
    for (const q of e) { const l = hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]); k.slab(T, q, l / 2, l, h, h + 1, 0.2); for (const d of k.spots(q, 5, 0.6)) { const t = d / l; k.figure(T, q[0][0] + (q[1][0] - q[0][0]) * t, q[0][1] + (q[1][1] - q[0][1]) * t, h + 1, 2.1); } }
  }
  k.stack("slate #585b59", tall, [[1.2, 26.4], [6, 29], [9.8, 30.2]]);
  // The balconies on columns, and the curved stairs as straight flights.
  for (const [v0, v1, y] of [[-7.8, -3.4, 5.6], [-35.2, -30.8, 5.4]]) { const p = rc(-13, 13, v0, v1), out = v0 > -10 ? v1 : v0, dir = v0 > -10 ? 1 : -1; k.s.box(T, 0, -(v0 + v1) / 2, 26, v1 - v0, y - 0.6, y); for (let u = -12; u <= 12; u += 4) k.round(T, u, out - dir * 0.6, [[0.45, LOW], [0.36, y - 0.6]], 10); k.bar(T, [-13, out, y + 0.5], [13, out, y + 0.5], 0.3, 1);
    for (const g of [-1, 1]) for (let i = 0; i < 14; i++) k.s.box(T, g * (13.25 + i * 0.5), -(out - dir * 1.4), 0.5, 2.8, LOW, y * (1 - (i + 1) / 15)); void p; }
  return k.s;
}

// ---- St. Stephen's Cathedral ----
const EAGLE = ["......#.....#......", ".....##.....##.....", "..#...##...##...#..", ".###...#####...###.", "#####...###...#####", "######.#####.######", "###################", ".#################.", "..###############..", ".#.#############.#.", "....###########....", "...#.#########.#...", ".....##.###.##.....", "....##..###..##....", "...##..#####..##...", ".......#.#.#......."];
function stephansdom() {
  const k = kit(), S = "ashlar #b5a88f", D = "ashlar #9d917a", G = "glass #39424a", [WHITE, BLACK, GREEN, YELLOW] = ["tile #d5d3c5", "tile #3b3835", "tile #55705a", "tile #d3b45e"];
  /** A roof side as rows of tiles. "from" and "to" are its lower and upper corners as [u, v, y], and "paint" gives the color for meters along and up. */
  const tiled = (a, b, c, d, paint, size = 0.5) => { const long = hypot(...b.map((v, i) => v - a[i])), up = hypot(...d.map((v, i) => v - a[i])), n = round(long / size), m = round(up / size), q = (i, j) => { const [x, y] = [i / n, j / m]; return P(...[0, 1, 2].map((t) => (a[t] * (1 - x) + b[t] * x) * (1 - y) + (d[t] * (1 - x) + c[t] * x) * y)); }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.s.quad(paint((i + 0.5) * (long / n), (j + 0.5) * (up / m), long, up), q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)); };
  const saw = (x, w) => abs((((x % w) + w) % w) - w / 2), mod = (a, n) => ((a % n) + n) % n;
  const nave = (x, y, long, up) => { if (y > up - 0.8) return YELLOW; if (y < up * 0.33) { if (y > up * 0.33 - 0.9 || y < 0.8) return YELLOW; const q = saw(x, 6.4) + saw(y, 6.4); return [GREEN, BLACK, YELLOW, GREEN][mod(floor(q / 1.25), 4)]; } return [WHITE, WHITE, GREEN, BLACK][mod(floor((y - saw(x, 7) * 2.1) / 1.15), 4)]; };
  const choir = (x, y, long, up) => { const i = floor((x - long / 2) / 0.8 + 9.5), j = floor((y - 6.1) / 0.8); if (i >= -1 && i < 20 && j >= 0 && j < 18) return EAGLE[16 - j]?.[i] === "#" ? BLACK : WHITE; if (y > up - 0.8 || y < 0.8 || x < 0.8 || x > long - 0.8) return YELLOW; const q = saw(x, 4.8) + saw(y, 4.8); return q < 0.9 ? WHITE : q < 2 ? GREEN : q < 3 ? YELLOW : BLACK; };
  const fish = (x, y) => (saw(x, 2.4) + saw(y, 2.4) < 1.25 ? BLACK : YELLOW), plain = (c) => () => c;
  const pinnacle = (u, v, r, y0, y1) => k.spire(S, u, v, r, y0, y1);
  // The nave, its gables with a small roof each, and the buttresses between them.
  const body = rc(-37, 19, -20.2, 17.4), R = -1.4, TOP = 60;
  k.prism(S, body, LOW, 25); k.ledge(S, body, 24.2, 25.2, 0.4);
  tiled([-37, R - 16.2, 28.6], [19, R - 16.2, 28.6], [19, R, TOP], [-40, R, TOP], nave); tiled([19, R + 16.2, 28.6], [-37, R + 16.2, 28.6], [-40, R, TOP], [19, R, TOP], nave);
  k.s.quad(GREEN, P(-37, -20.2, 25), P(19, -20.2, 25), P(19, R - 16.2, 28.6), P(-37, R - 16.2, 28.6)); k.s.quad(GREEN, P(19, 17.4, 25), P(-37, 17.4, 25), P(-37, R + 16.2, 28.6), P(19, R + 16.2, 28.6));
  k.s.tri(S, P(19, R - 16.2, 28.6), P(19, R + 16.2, 28.6), P(19, R, TOP));
  for (const [v, g] of [[17.5, 1], [-20.3, -1]]) {
    const e = g > 0 ? [[19, v], [-37, v]] : [[-37, v], [19, v]], along = (u) => (g > 0 ? 19 - u : u + 37);
    for (const u of [-31.8, -21.8, -11.8, -2]) {
      k.slab(S, e, along(u), 8.2, 24, 25.4, 0.5, { peak: 11.4 }); k.slab(D, e, along(u), 5, 24.8, 26, 0.6, { peak: 6.6, thick: false }); k.slab(G, e, along(u), 1.2, 25.4, 29, 0.66, { arch: 1.4, thick: false });
      k.slab(S, e, along(u), 4.8, 6, 18, 0.25, { arch: 1.3 }); for (const d of [-1.05, 1.05]) k.slab(G, e, along(u) + d, 1.7, 6.6, 17.6, 0.32, { arch: 1.5, thick: false });
      const top = P(u, v, 36.6), back = P(u, v - g * 14, 36.6), [l, r] = [P(u - 4.1, v, 25.4), P(u + 4.1, v, 25.4)], [bl, br] = [P(u - 4.1, v - g * 14, 25.4), P(u + 4.1, v - g * 14, 25.4)]; if (g > 0) { k.s.quad(BLACK, l, bl, back, top); k.s.quad(BLACK, br, r, top, back); } else { k.s.quad(BLACK, bl, l, top, back); k.s.quad(BLACK, r, br, back, top); }
      k.round(S, u, v + g * 0.3, [[0.3, 36], [0.5, 37.2], [0.1, 38.6]], 6);
    }
    for (const u of [-26.6, -16.6, -6.8, 2.6]) { k.s.box(S, u, -(v + g * 1.4), 1.7, 3, LOW, 22); k.s.box(S, u, -(v + g * 0.9), 1.4, 1.8, 22, 26); pinnacle(u, v + g * 1, 0.8, 26, 34); }
  }
  // The west front: the Giant's Door between two chapels, with the two Heathen Towers above.
  const front = rc(-50.2, -36.5, -21.6, 20.4); k.prism(S, front, LOW, 24.6); k.ledge(S, front, 12, 12.6, 0.25); k.ledge(S, front, 23.8, 25, 0.5);
  k.prism(S, rc(-50.3, -44, -8.8, 7.2), 24.6, 31.4); k.ledge(S, rc(-50.3, -44, -8.8, 7.2), 30.8, 31.8, 0.35);
  const west = [[-50.3, 20.4], [-50.3, -21.6]], w = (v) => 20.4 - v;
  k.slab(S, west, w(-0.6), 10.4, LOW, 10, 1.2); k.slab(D, west, w(-0.6), 5.6, 0, 5, 1.3, { arch: 1 }); k.slab("paint #4a3a2c", west, w(-0.6), 3.4, 0, 4.4, 1.4, { arch: 1, thick: false });
  k.slab(S, west, w(-0.6), 6, 14, 22.4, 0.3, { arch: 1.3 }); k.slab(G, west, w(-0.6), 4.8, 14.6, 22.2, 0.36, { arch: 1.4, thick: false });
  for (const v of [-15.4, 14.2]) { k.slab(G, west, w(v), 2.2, 14.6, 20, 0.2, { arch: 1.4, thick: false }); k.disc(G, [-50.3, v, 8.4], [-1, 0], 1.3, 0.2); }
  for (const i of [0, 2]) for (const d of [3.6, 9.8]) for (const y of [4.6, 15]) k.slab(G, edges(front)[i], d, 2.4, y, y + 4.6, 0.2, { arch: 1.4, thick: false });
  for (const [v0, v1] of [[-21.6, -9], [7.8, 20.4]]) { const [u0, u1] = [-50, -36.6], m = [(u0 + u1) / 2, (v0 + v1) / 2, 40], c = [[u0, v0, 25], [u1, v0, 25], [u1, v1, 25], [u0, v1, 25]]; for (let i = 0; i < 4; i++) tiled(c[i], c[(i + 1) % 4], m, m, fish); for (const [u, v] of [[u0, v0], [u0, v1], [u1, v0], [u1, v1]]) pinnacle(u + (u < -45 ? 0.6 : -0.6), v, 0.6, 25, 31); }
  k.s.tri(BLACK, P(-47, R + 8, 36), P(-47, R - 8, 36), P(-40, R, TOP)); k.s.tri(BLACK, P(-47, R - 8, 36), P(-37, R - 16.2, 28.6), P(-40, R, TOP)); k.s.tri(BLACK, P(-37, R + 16.2, 28.6), P(-47, R + 8, 36), P(-40, R, TOP));
  for (const [u, v] of [[-45.8, -10.4], [-45.2, 8.9]]) {
    const o = ngon(u, v, 4.35, 8, { turn: PI / 8 }); k.prism(S, o, LOW, 47);
    for (const y of [27.4, 33.6, 39.8, 46]) { k.ledge(S, o, y, y + 0.8, 0.35); if (y < 46) { k.windows(edges(o), { y: y + 2, tall: 2, wide: 1.1, pitch: 9, margin: 0.4, many: 1, arch: 1, frame: S, glass: "paint #3d3a36" }); } }
    for (const e of edges(o)) k.slab(S, e, 1.66, 3, 46.8, 47, 0.15, { peak: 3.2 });
    k.round(S, u, v, [[4.1, 47], [1.9, 55.6], [2.6, 56.2], [2.6, 57.4], [1.5, 57.4], [1.1, 59.4], [0.08, 65.2]], 8, { turn: PI / 8 }); for (let i = 0; i < 8; i++) { const g = ((i + 0.5) / 8) * 2 * PI; pinnacle(u + 2.4 * cos(g), v + 2.4 * sin(g), 0.2, 57.2, 60); } k.round(GOLD, u, v, [[0.06, 65], [0.3, 65.5], [0.04, 66.2]], 6);
  }
  // The choir, a little lower, with its three ends.
  const C = -2.8, east = rc(18.5, 43, -21, 15.4); k.prism(S, east, LOW, 23.4); k.ledge(S, east, 22.6, 23.8, 0.4);
  tiled([19, C - 17.6, 23.8], [43, C - 17.6, 23.8], [43, C, 48], [19, C, 48], choir); tiled([43, C + 17.6, 23.8], [19, C + 17.6, 23.8], [19, C, 48], [43, C, 48], choir);
  const tall = (sides, many) => { k.windows(sides, { y: 6, tall: 11.5, wide: 2.8, pitch: 7.6, margin: 2, many, arch: 1.4, frame: S, glass: G }); };
  tall([edges(east)[0], edges(east)[2]], 3);
  const apse = [[42.5, -10.4], [52.6, -10.4], [55.8, -6.4], [55.8, 0], [52.6, 4], [42.5, 4]]; k.prism(S, apse, LOW, 23.4); k.ledge(S, apse, 22.6, 23.8, 0.4); tall(edges(apse).slice(0, 5), 1); k.s.skin(BLACK, [at(apse, 23.8), at([[42.6, C - 0.1], [47, C - 0.1], [47.1, C - 0.05], [47.1, C + 0.05], [47, C + 0.1], [42.6, C + 0.1]], 41)]);
  for (const v of [-15.2, 9.4]) { const o = [[42.5, v - 5.6], [46, v - 5.6], [48.6, v - 2.6], [48.6, v + 2.6], [46, v + 5.6], [42.5, v + 5.6]]; k.prism(S, o, LOW, 23.4); k.ledge(S, o, 22.6, 23.8, 0.4); tall(edges(o).slice(0, 4), 1); k.s.skin(BLACK, [at(o, 23.8), at(o.map(([, y]) => [42.8, C + (y - v) * 0.1 + (v - C) * 0.35]), 37)]); }
  k.s.tri(BLACK, P(43, C - 17.6, 23.8), P(43, C + 17.6, 23.8), P(43, C, 48));
  for (const [u, v] of [[22.1, -21.7], [29.7, -21.9], [37.3, -22], [42.3, -21.9], [47.4, -18.2], [52.3, -11.5], [56.4, -6.8], [56.7, -0.5], [52.8, 4.7], [48.3, 11.6], [43.5, 15.8], [38.5, 16.3], [30.8, 16.5], [23.2, 16.7]]) { k.s.box(S, u, -v, 1.6, 1.9, LOW, 22); pinnacle(u, v, 0.75, 22, 31); }
  /** One storey of a big tower: a square with piers at its corners, two tall openings on every side and a gable over them. */
  const storey = (u, v, h, y0, y1, { gable = true } = {}) => {
    const p = rc(u - h, u + h, v - h, v + h), t = y1 - y0, wide = h * 0.42; k.prism(S, p, y0, y1); k.ledge(S, p, y1 - 0.9, y1, 0.35);
    for (const e of edges(p)) for (const d of [-0.42, 0.42]) { k.slab(D, e, h + d * h, wide + 0.7, y0 + t * 0.12, y0 + t * 0.62, 0.18, { arch: 1.6 }); k.slab(G, e, h + d * h, wide, y0 + t * 0.12, y0 + t * 0.62, 0.24, { arch: 1.7, thick: false }); }
    if (gable) for (const e of edges(p)) for (const d of [-0.42, 0.42]) k.slab(S, e, h + d * h, h * 0.72, y1 - 1.6, y1 - 1.2, 0.5, { peak: h * 0.95 });
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { k.s.box(S, u + a * h, -(v + b * h), h * 0.34, h * 0.34, y0, y1 + 0.5); pinnacle(u + a * h, v + b * h, h * 0.13, y1 + 0.5, y1 + 3 + h); }
  };
  const [su, sv] = [7.2, -26.3]; storey(su, sv, 9, LOW, 30); storey(su, sv, 7.9, 30, 46); storey(su, sv, 6.4, 46, 61); storey(su, sv, 5, 61, 76);
  const oct = ngon(su, sv, 4.6, 8, { turn: PI / 8 }); k.prism(S, oct, 76, 87); k.windows(edges(oct), { y: 77.6, tall: 5, wide: 1.5, pitch: 9, margin: 0.4, many: 1, arch: 1.7, frame: S, glass: G }); for (const e of edges(oct)) k.slab(S, e, 1.76, 3, 85.4, 86, 0.25, { peak: 5 });
  for (let i = 0; i < 8; i++) { const g = ((i + 0.5) / 8) * 2 * PI; pinnacle(su + 4.9 * cos(g), sv + 4.9 * sin(g), 0.42, 82, 95); }
  const thin = (y) => 0.16 + ((134 - y) / 48) * 3.7; k.round(S, su, sv, [[thin(86), 86], [thin(110), 110], [thin(134), 134]], 8, { turn: PI / 8 });
  for (let y = 90; y < 132; y += 2.6) for (let i = 0; i < 8; i++) { const g = ((i + 0.5) / 8) * 2 * PI, r = thin(y); k.round(S, su + (r + 0.16) * cos(g), sv + (r + 0.16) * sin(g), [[0.1, y - 0.3], [0.32, y], [0.05, y + 0.6]], 4); }
  k.round(S, su, sv, [[0.2, 132.6], [0.8, 133.2], [0.3, 133.8]], 8); k.round(GOLD, su, sv, [[0.08, 133.8], [0.4, 134.4], [0.08, 135]], 8); k.bar(GOLD, [su, sv, 134.8], [su, sv, 136.4], 0.16); k.bar(GOLD, [su - 0.55, sv, 135.7], [su + 0.55, sv, 135.7], 0.14);
  // The north tower was never finished. A small dome covers the great bell.
  const [nu, nv] = [8.6, 23.6]; storey(nu, nv, 8.4, LOW, 34); storey(nu, nv, 7, 34, 51.5); const drum = ngon(nu, nv, 4.7, 8, { turn: PI / 8 }); k.prism(S, drum, 51.5, 59); k.windows(edges(drum), { y: 53, tall: 3, wide: 1.6, pitch: 9, margin: 0.4, many: 1, arch: 1, frame: S }); k.ledge(S, drum, 58.2, 59.2, 0.4);
  k.round(COPPER, nu, nv, [[5, 59.2], [4.7, 61.4], [3.6, 63.4], [1.8, 64.8], [1.2, 65.2], [1.2, 66.4], [0.15, 67.6]], 16, { turn: PI / 8 }); k.round(GOLD, nu, nv, [[0.06, 67.5], [0.3, 67.9], [0.04, 68.7]], 6);
  // The low vestries on both sides.
  for (const p of [rc(-27, -2.4, -30.8, -20.2), rc(-25.6, -0.4, 17.4, 25.6)]) { k.prism(S, p, LOW, 5); k.ledge(S, p, 4.6, 5.2, 0.4); k.stack(COPPER, p, [[-0.4, 5.2], [4, 7.4]]); k.windows(edges(p), { y: 1.6, tall: 1.8, wide: 1.2, pitch: 4, margin: 2, frame: S }); }
  return k.s;
}

// ---- Giant Ferris Wheel ----
function wheel() {
  const k = kit(), I = "metal #6d6f6e", L = "metal #8b8e8d", RED = "paint #a8382f", HUB = 34.27, A = 3.1, N = 30, on = (g, r, u) => [u, r * cos(g), HUB + r * sin(g)], turn = (i) => (i / N) * 2 * PI;
  for (const u of [-A, A]) for (let i = 0; i < N; i++) {
    const [g, h] = [turn(i), turn(i + 1)]; k.bar(I, on(g, 28.6, u), on(h, 28.6, u), 0.34); k.bar(I, on(g, 25.8, u), on(h, 25.8, u), 0.3); k.bar(I, on(g, 25.8, u), on(g, 28.6, u), 0.22); k.bar(I, on(i % 2 ? g : h, 25.8, u), on(i % 2 ? h : g, 28.6, u), 0.14);
    for (const [r, off] of [[0, 0], [0.5, 1]]) k.bar(L, on(turn(i + r), 1.1, u * 0.55), on(turn(i + r), 25.8, u), 0.07 + off * 0);
  }
  for (let i = 0; i < N; i++) { const g = turn(i); for (const r of [25.8, 28.6]) k.bar(I, on(g, r, -A), on(g, r, A), 0.2); k.bar(I, on(g, 25.8, -A), on(turn(i + 1), 25.8, A), 0.1); }
  k.bar(I, [-6.4, 0, HUB], [6.4, 0, HUB], 0.9); for (const u of [-1.7, 1.7]) k.bar(I, [u - 0.2, 0, HUB], [u + 0.2, 0, HUB], 2.6);
  // The 15 cabins hang upright, so they keep their floor level.
  for (let i = 0; i < 15; i++) {
    const [, v, y] = on(turn(i * 2) + PI / 2, 28.6, 0), p = rc(-2.75, 2.75, v - 1.3, v + 1.3); k.prism(RED, p, y - 1.5, y + 1.1); k.s.quad(RED, ...at(p, y - 1.5).reverse());
    k.windows(edges(p), { y: y - 0.45, tall: 1.1, wide: 0.72, pitch: 0.9, margin: 0.5, glass: "glass #59656b" }); for (const e of edges(p)) { const l = hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]); k.slab("paint #ece6d8", e, l / 2, l, y - 0.75, y - 0.6, 0.06); k.slab("paint #ece6d8", e, l / 2, l, y + 0.8, y + 0.95, 0.06); }
    k.stack("metal #b9bfc2", p, [[-0.2, y + 1.1], [0.5, y + 1.65], [1.1, y + 1.8]]);
  }
  // Two lattice towers carry the axle.
  for (const g of [-1, 1]) {
    const foot = [[4.6, -9.5], [12.4, -9.5], [12.4, 9.5], [4.6, 9.5]].map(([u, v]) => [g * u, v]), top = [[4.4, -0.9], [6.4, -0.9], [6.4, 0.9], [4.4, 0.9]].map(([u, v]) => [g * u, v]), q = (i, t) => [0, 1].map((j) => foot[i % 4][j] * (1 - t) + top[i % 4][j] * t).concat(LOW + (HUB - 0.6 - LOW) * t), lv = [0, 0.16, 0.32, 0.47, 0.61, 0.74, 0.86, 1];
    for (let i = 0; i < 4; i++) { k.bar(I, q(i, 0), q(i, 1), 0.6); for (let j = 0; j + 1 < lv.length; j++) { k.bar(L, q(i, lv[j + 1]), q(i + 1, lv[j + 1]), 0.24); k.bar(L, q(i, lv[j]), q(i + 1, lv[j + 1]), 0.16); k.bar(L, q(i + 1, lv[j]), q(i, lv[j + 1]), 0.16); } }
    k.s.box(I, g * 5.4, 0, 3, 3, HUB - 0.7, HUB - 0.4); k.s.box("stone #a9a59b", g * 8.5, 0, 9.4, 20.6, LOW, 0.5);
  }
  return k.s;
}

// ---- Peterskirche ----
/** Trim along a list of sides, as a thin band that stands out. */
const bands = (k, m, list, rows) => { for (const e of list) { const l = hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]); for (const [y0, y1, out] of rows) k.slab(m, e, l / 2, l + out * 2, y0, y1, out); } };
const long = (plan, least = 4) => edges(plan).filter(([a, b]) => hypot(b[0] - a[0], b[1] - a[1]) >= least);
function peterskirche() {
  const k = kit(), W = "paint #ece5d3", T = "stone #dccdaa", G = "copper #7db39e", RIB = "copper #6a9c8a", DARK = "paint #3d3a36";
  const body = [[-15.5, -10.8], [-9.2, -13.4], [-2.6, -15], [2.9, -14.6], [8.3, -10.5], [15, -7.2], [15.4, 5.2], [10, 11.5], [6.2, 13.8], [-1.1, 14.5], [-8.1, 13.2], [-14.2, 11.5], [-20, 7.9], [-21.6, 7.2], [-22.8, 4.6], [-22.9, -3], [-22.1, -5.9], [-20.5, -6.5]];
  k.prism(W, body, LOW, 24.8); bands(k, T, edges(body), [[LOW, 1.2, 0.25], [12, 13, 0.5], [22.4, 23.6, 0.7], [24.4, 24.9, 0.3]]);
  k.piers(T, long(body), { y0: 1.2, y1: 22.4, wide: 0.95, out: 0.3, pitch: 3.4, margin: 0.6 }); k.windows(long(body, 6), { y: 15, tall: 3.6, wide: 1.7, pitch: 9, margin: 1.5, many: 1, arch: 1, frame: T });
  // The choir with its roof, and the two low rooms beside it.
  const choir = [[14, -7], [21.2, -7.2], [26.2, -6.9], [28.3, -4.5], [28.8, 1.3], [26.6, 4.4], [22.2, 5], [14, 5.2]];
  k.prism(W, choir, LOW, 23.6); bands(k, T, edges(choir), [[LOW, 1.2, 0.25], [12, 13, 0.4], [22.4, 23.6, 0.6]]); k.stack(G, choir, [[-0.5, 23.6], [1.6, 25.6], [3, 26.9]]); k.piers(T, edges(choir), { y0: 1.2, y1: 22.4, wide: 0.9, pitch: 3, margin: 0.4 });
  k.slab(T, [choir[3], choir[4]], 2.9, 4.6, 4, 10.6, 0.25); k.slab("stone #b9a988", [choir[3], choir[4]], 2.9, 4, 4.3, 10.3, 0.32, { thick: false }); k.windows([[choir[3], choir[4]]], { y: 15.4, tall: 2.6, wide: 3, pitch: 9, many: 1, arch: 0.5, frame: T });
  for (const p of [rc(8, 21.4, -14.6, -7), rc(9, 22, 5, 12.4)]) { k.prism(W, p, LOW, 14); bands(k, T, edges(p), [[12.9, 14, 0.4]]); k.stack(G, p, [[-0.4, 14], [2.6, 16]]); k.windows(edges(p), { y: 3, tall: 2.4, wide: 1.3, pitch: 3.8, margin: 1.4, frame: T }); k.windows(edges(p), { y: 8.4, tall: 2.2, wide: 1.3, pitch: 3.8, margin: 1.4, frame: T }); }
  // The oval drum, the dome and its lantern.
  const [cu, cv, KV] = [-1, -0.5, 0.87], oval = (r) => ngon(cu, cv, r, 48, { kv: KV }), eight = (off = 0) => Array.from({ length: 8 }, (_, i) => ((i + off) / 8) * 2 * PI), wallAt = (g, r, w) => { const p = [cu + r * cos(g), cv + r * KV * sin(g)], n = [cos(g) * KV, sin(g)], l = hypot(...n), t = [-n[1] / l, n[0] / l]; return [[p[0] - (t[0] * w) / 2, p[1] - (t[1] * w) / 2], [p[0] + (t[0] * w) / 2, p[1] + (t[1] * w) / 2]]; };
  k.prism(W, oval(13.2), 24, 36); k.ledge(T, oval(13.2), 25.6, 26.2, 0.3); k.ledge(T, oval(13.2), 35, 36.6, 0.8);
  for (const g of eight(0.5)) { k.slab(T, wallAt(g, 13.15, 3.4), 1.7, 3.2, 27.4, 32, 0.25, { arch: 1 }); k.slab(GLASS, wallAt(g, 13.15, 3.4), 1.7, 2.2, 28, 32, 0.32, { arch: 1, thick: false }); }
  for (const g of eight()) for (const d of [-0.1, 0.1]) k.slab(T, wallAt(g + d, 13.1, 1.2), 0.6, 1, 26.2, 35.2, 0.5);
  const dome = (t) => [13.7 * cos(t), 36.6 + 11.8 * sin(t)], steps = Array.from({ length: 13 }, (_, i) => dome((i / 12) * 1.33));
  k.s.skin(G, steps.map(([r, y]) => at(oval(r), y)));
  for (const g of [...eight(), ...eight(0.5)]) for (let j = 0; j + 1 < steps.length; j++) { const p = ([r, y]) => [cu + r * cos(g), cv + r * KV * sin(g), y]; k.bar(RIB, p(steps[j]), p(steps[j + 1]), 0.3, 0.3); }
  for (const g of eight(0.25)) { const [r, y] = dome(0.42), e = wallAt(g, r - 0.5, 1.6); k.slab(G, e, 0.8, 1.5, y - 0.8, y + 1, 0.9, { peak: 0.7 }); k.slab(DARK, e, 0.8, 0.8, y - 0.2, y + 0.9, 0.95, { thick: false }); }
  k.round(T, cu, cv, [[3.4, 47.6], [3.4, 48.9], [2.4, 49], [2.2, 49.4], [2.2, 53], [2.8, 53.3], [2.8, 53.8]], 16);
  for (const g of eight()) { const e = [[cu + 2.15 * cos(g) + 0.6 * sin(g), cv + 2.15 * sin(g) - 0.6 * cos(g)], [cu + 2.15 * cos(g) - 0.6 * sin(g), cv + 2.15 * sin(g) + 0.6 * cos(g)]]; k.slab(DARK, e, 0.6, 0.85, 49.9, 52, 0.12, { arch: 1, thick: false }); }
  k.round(G, cu, cv, [[2.8, 53.8], [2.5, 55], [1.3, 56], [0.5, 56.4], [0.4, 57]], 16); k.round(GOLD, cu, cv, [[0.1, 56.9], [0.45, 57.4], [0.1, 57.9]], 10); k.bar(GOLD, [cu, cv, 57.8], [cu, cv, 59.6], 0.16); k.bar(GOLD, [cu, cv - 0.55, 59], [cu, cv + 0.55, 59], 0.15);
  // The two front towers stand at an angle to each other.
  for (const [u, v, turn] of [[-18.1, 11, 15.5], [-19.2, -9.9, -23]]) {
    const q = (r) => ngon(u, v, r, 4, { turn: ((turn + 45) * PI) / 180 }), p = q(3.95), e = edges(p);
    k.prism(W, p, LOW, 30.4); bands(k, T, e, [[LOW, 1.2, 0.25], [12, 13, 0.45], [22.4, 23.6, 0.6]]); k.ledge(T, p, 30, 31.2, 0.7);
    for (const s of e) for (const d of [0.55, 5.05]) k.slab(T, s, d, 0.9, 1.2, 30, 0.28);
    k.windows(e, { y: 25, tall: 2.6, wide: 1.6, pitch: 9, many: 1, arch: 1, frame: T, glass: DARK }); k.windows(e, { y: 15.4, tall: 2.6, wide: 1.4, pitch: 9, many: 1, arch: 1, frame: T, glass: "stone #b9a988" }); k.windows(e, { y: 5, tall: 2.6, wide: 1.4, pitch: 9, many: 1, arch: 1, frame: T, glass: "stone #b9a988" });
    k.s.skin(G, [[4.7, 31.2], [4.2, 31.8], [3.2, 32.4], [2.5, 33.6], [2.4, 34.8], [2.9, 35.1], [2.6, 35.7], [1.3, 36.6], [0.9, 37.6], [0.35, 38.8]].map(([r, y]) => at(q(r), y)));
    k.round(GOLD, u, v, [[0.08, 38.7], [0.42, 39.2], [0.08, 39.7]], 8); k.bar(GOLD, [u, v, 39.6], [u, v, 41.4], 0.14); k.bar(GOLD, [u, v - 0.5, 40.9], [u, v + 0.5, 40.9], 0.13);
  }
  // The middle of the front: the porch on columns, a tall window and the clock.
  const front = [[-22.8, 4.6], [-22.9, -3]], porch = rc(-25.6, -22.6, -2.9, 4.5);
  k.windows([front], { y: 14.6, tall: 4.2, wide: 2.6, pitch: 9, many: 1, arch: 0.35, frame: T }); k.disc(DARK, [-22.95, 0.8, 21], [-1, 0], 0.95, 0.35); k.disc(GOLD, [-22.95, 0.8, 21], [-1, 0], 0.7, 0.4);
  k.prism(T, porch, LOW, 0.8); for (const v of [-2.3, -0.9, 2.5, 3.9]) k.round(T, -25, v, [[0.5, 0.8], [0.4, 1.1], [0.36, 6.8], [0.55, 7.4]], 12); k.prism(T, porch, 7.4, 8.8); k.ledge(T, porch, 8.4, 8.9, 0.35); k.slab(DARK, front, 3.8, 2.2, 0.2, 4.6, 0.3, { arch: 1, thick: false });
  k.stack("stone #8f897c", rc(-25.2, -23, -1.2, 2.8), [[0, 8.9], [0.5, 10.4], [1, 11.4]]); for (const [v, y, h] of [[-1.9, 8.9, 2], [0.8, 11.2, 2.2], [3.5, 8.9, 2]]) k.figure("stone #8f897c", -24.3, v, y, h);
  return k.s;
}

// ---- City Hall ----
function rathaus() {
  const k = kit(), S = "stone #b8ab8b", T = "stone #cdc1a2", R = "slate #59616a", DARK = "paint #3a3835", ends = (y, lo = 0.4) => [[LOW, 1.2, 0.3], [6.6, 7.2, 0.3], [13, 13.6, 0.3], [21, 21.6, 0.3], [y - 1, y, lo + 0.2]];
  const rows = (list, margin = 2) => { k.windows(list, { y: 2, tall: 2.6, wide: 1.9, pitch: 4.8, margin, arch: 1, frame: T }); k.windows(list, { y: 8.4, tall: 3, wide: 2, pitch: 4.8, margin, frame: T }); k.windows(list, { y: 14.6, tall: 3.8, wide: 2.5, pitch: 4.8, margin, peak: 1.4, frame: T }); k.windows(list, { y: 22.8, tall: 2.6, wide: 1, pitch: 2.4, margin, arch: 1 }); };
  const sides = massing(k, [[-62, 62, -76, 76]], [[-40, 40, -17, 17], [-44, -19, 37, 58], [-7, 8, 37, 58], [20, 40, 37, 58], [-44, -19, -58, -37], [-8, 8, -58, -37], [19, 40, -58, -37]], { y0: LOW, eaves: 29, slope: 1.4, rise: 6.4, wall: S, roof: R });
  const outer = sides.filter(([a, b]) => (a[0] === b[0] && abs(a[0]) === 62) || (a[1] === b[1] && abs(a[1]) === 76)), inner = sides.filter((e) => !outer.includes(e));
  rows(outer); bands(k, T, outer, ends(29)); k.piers(T, outer, { y0: 1.2, y1: 28, wide: 0.7, out: 0.35, pitch: 4.8, margin: -0.3 });
  bands(k, T, inner, [[28, 29, 0.4]]); for (const y of [2.4, 8.6, 15, 22.4]) k.windows(inner, { y, tall: 3, wide: 1.8, pitch: 4.6, margin: 2, arch: 1 });
  // Higher blocks: the corners, the middle of both sides and of the back.
  for (const u of [-56.8, 56.8]) for (const v of [-71.4, 71.4]) { const p = rc(u - 6.3, u + 6.3, v - 6.3, v + 6.3); k.prism(S, p, LOW, 31.4); bands(k, T, edges(p), ends(31.4)); rows(edges(p), 1.6); k.stack(R, p, [[-0.3, 31.4], [3.2, 42], [3.4, 43], [3, 43.4], [3.2, 44]]); for (const a of [-1, 1]) for (const b of [-1, 1]) k.spire(T, u + a * 5.7, v + b * 5.7, 0.5, 31.4, 36.5); }
  const middle = (p, shown, spots, y0, y1) => { k.prism(S, p, LOW, y0); const e = shown.map((i) => edges(p)[i]); rows(e, 1.6); bands(k, T, e, ends(y0)); k.windows(e, { y: 27.6, tall: 2.6, wide: 1.1, pitch: 2.4, margin: 2, arch: 1 }); k.stack(R, p, [[-0.3, y0], [4, y1 - 0.6], [5, y1]]); for (const [u, v] of spots) { const q = rc(u - 3, u + 3, v - 3, v + 3); k.prism(S, q, LOW, y0 + 1.6); k.ledge(T, q, y0 + 0.6, y0 + 1.6, 0.4); k.s.skin(R, [[0, y0 + 1.6], [1.7, y0 + 8], [2.9, y0 + 13]].map(([i, y]) => at(grow(q, -i), y))); } };
  middle(rc(-15, 16, 64, 78.4), [1, 2, 3], [[-11.6, 74.8], [12.6, 74.8]], 34.4, 42); middle(rc(-15, 15, -78.4, -64), [0, 1, 3], [[-11.6, -74.8], [11.6, -74.8]], 34.4, 42); middle(rc(-68, -54, -19, 19), [0, 2, 3], [[-64.4, 15.6], [-64.4, -15.6]], 34.4, 43);
  // The great hall behind the front, with the arcade before it.
  const hall = rc(41, 62, -40, 39.5), front = rc(61, 66.5, -42.6, 41.8), f = edges(front)[1];
  k.prism(S, hall, 28, 34); k.stack(R, hall, [[-0.3, 34], [5, 43.6], [7.4, 46.4]]); k.prism(S, front, LOW, 31.4); bands(k, T, [edges(front)[0], f, edges(front)[2]], [[LOW, 1, 0.3], [9.6, 10.6, 0.5], [22.4, 23.2, 0.4], [30, 31.4, 0.5]]); k.piers(T, [f], { y0: 31.4, y1: 32.6, wide: 0.35, out: 0.1, pitch: 0.95 }); k.slab(T, f, 42.2, 84.4, 32.4, 32.7, 0.2);
  k.windows([f], { y: 0.3, tall: 5.4, wide: 3.1, pitch: 4.7, margin: 1.6, peak: 2, frame: T, glass: DARK }); k.windows([f], { y: 11.6, tall: 6.4, wide: 2.9, pitch: 4.7, margin: 1.6, peak: 1.9, frame: T }); k.windows([f], { y: 24.4, tall: 3, wide: 1.2, pitch: 2.35, margin: 1.4, arch: 1, frame: T });
  k.piers(T, [f], { y0: 0, y1: 31, wide: 0.6, out: 0.55, pitch: 4.7, margin: -0.7 });
  for (const v of [20, 38.1, -21.1, -39]) {
    const u = 63.5, q = rc(u - 3.9, u + 4, v - 4, v + 4), up = (r) => ngon(u, v, r, 8, { turn: PI / 8 });
    k.prism(S, q, LOW, 36.4); bands(k, T, edges(q), [[9.6, 10.6, 0.4], [22.4, 23.2, 0.4], [30, 31.2, 0.4]]); k.ledge(T, q, 35.4, 36.6, 0.5); k.windows(edges(q), { y: 0.3, tall: 5, wide: 2.6, pitch: 9, many: 1, peak: 1.7, frame: T, glass: DARK }); k.windows(edges(q), { y: 12, tall: 6, wide: 2.4, pitch: 9, many: 1, peak: 1.6, frame: T }); k.windows(edges(q), { y: 25, tall: 6.6, wide: 1.1, pitch: 2, margin: 2, many: 2, arch: 1, frame: T });
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.spire(T, u + a * 3.4, v + b * 3.4, 0.55, 36.4, 43.4);
    k.prism(S, up(3.1), 36.4, 44.6); k.ledge(T, up(3.1), 43.8, 45, 0.4); k.windows(edges(up(3.1)), { y: 38.4, tall: 3.6, wide: 1, pitch: 5, many: 1, peak: 0.8, glass: DARK }); k.prism(T, up(2.1), 45, 48.8); k.ledge(T, up(2.1), 48.4, 49.2, 0.35); k.windows(edges(up(2.1)), { y: 45.6, tall: 1.9, wide: 0.7, pitch: 5, many: 1, peak: 0.5, glass: DARK }); for (const [a, b] of up(2.9)) k.spire(T, a, b, 0.25, 45, 48.6); k.s.skin(T, [[1.9, 49.2], [1.2, 52], [1.35, 52.2], [0.6, 55], [0.75, 55.2], [0.08, 57.4]].map(([r, y]) => at(up(r), y)));
  }
  // The tower: a square shaft, an open eight-sided floor and a pierced spire with the iron knight on top.
  const [cu, cv] = [70.2, -0.5], sq = (e) => rc(cu - e, cu + e, cv - e, cv + e), oct = (r) => ngon(cu, cv, r, 8, { turn: PI / 8 }), e = edges(sq(4.3));
  k.prism(S, rc(64, 74.6, -7, 6), LOW, 31.4); k.ledge(T, rc(64, 74.6, -7, 6), 30.2, 31.4, 0.4); k.windows([edges(rc(64, 74.6, -7, 6))[1]], { y: 0.3, tall: 7, wide: 4.4, pitch: 9, many: 1, peak: 3, frame: T, glass: DARK });
  k.prism(S, sq(4.3), LOW, 64); k.windows(e, { y: 34.6, tall: 13, wide: 2.7, pitch: 3.6, many: 2, margin: 0, peak: 2, frame: T, glass: DARK }); k.windows(e, { y: 12, tall: 12, wide: 3.4, pitch: 9, many: 1, peak: 2.4, frame: T });
  for (const y of [32.6, 52.4, 63]) k.ledge(T, sq(4.3), y, y + 1.1, 0.7); for (const [a, b] of sq(4.2)) { k.prism(S, ngon(a, b, 1.1, 8), LOW, 64); k.spire(T, a, b, 0.75, 64, 73); }
  k.windows(e, { y: 54, tall: 1.6, wide: 0.9, pitch: 1.7, many: 4, margin: 0, arch: 1, glass: DARK }); for (const [n, p] of [[[1, 0], [cu + 4.3, cv]], [[-1, 0], [cu - 4.3, cv]], [[0, 1], [cu, cv + 4.3]], [[0, -1], [cu, cv - 4.3]]]) { k.disc(T, [...p, 59.4], n, 2, 0.35); k.disc("lamp #f1ead6", [...p, 59.4], n, 1.7, 0.42); }
  k.prism(S, oct(3.7), 64, 75); k.ledge(T, oct(3.7), 74, 75.4, 0.5); k.windows(edges(oct(3.7)), { y: 66, tall: 5.6, wide: 1.5, pitch: 9, many: 1, peak: 1.2, frame: T, glass: DARK }); for (const [a, b] of oct(3.9)) k.spire(T, a, b, 0.4, 75, 80.4);
  k.prism(T, oct(2.7), 75.4, 81.4); k.ledge(T, oct(2.7), 80.8, 81.8, 0.4); k.windows(edges(oct(2.7)), { y: 76.4, tall: 3, wide: 1, pitch: 9, many: 1, peak: 0.8, glass: DARK }); k.s.skin(T, [[2.4, 81.8], [1.7, 86], [1.95, 86.3], [1.1, 90], [1.3, 90.3], [0.35, 94.4]].map(([r, y]) => at(oct(r), y))); k.figure("copper #4b5a55", cu, cv, 94.4, 3.1); k.bar("metal #55585a", [cu + 0.5, cv, 94.6], [cu + 0.5, cv, 98], 0.12);
  return k.s;
}

// ---- Parliament ----
/** A gable roof along u, with a pediment at both ends. */
function gabled(k, stone, roof, [u0, u1, v0, v1], y0, y1, over = 0.6) {
  const m = (v0 + v1) / 2, [a, b] = [v0 - over, v1 + over];
  for (const [u, s] of [[u0 - over, 1], [u1 + over, -1]]) { const t = [P(u, a, y0), P(u, b, y0), P(u, m, y1)]; if (s > 0) k.s.tri(stone, t[1], t[0], t[2]); else k.s.tri(stone, ...t); for (const v of [a, b]) k.bar(stone, [u, v, y0], [u, m, y1], 0.5, 0.5); }
  k.s.quad(roof, P(u0 - over, a, y0), P(u1 + over, a, y0), P(u1 + over, m, y1), P(u0 - over, m, y1)); k.s.quad(roof, P(u1 + over, b, y0), P(u0 - over, b, y0), P(u0 - over, m, y1), P(u1 + over, m, y1));
}
/** Four horses, a chariot and a winged driver, only as a group of simple shapes. */
function quadriga(k, m, u, v, y, way, size = 1) {
  const at3 = (a, b, h) => [u + way * a * size, v + b * size, y + h * size];
  for (const b of [-1.35, -0.45, 0.45, 1.35]) { k.bar(m, at3(-0.4, b, 1.5), at3(1.2, b, 1.7), 0.5 * size, 0.6 * size); k.bar(m, at3(1.1, b, 1.7), at3(1.8, b, 2.7), 0.35 * size, 0.4 * size); k.bar(m, at3(1.7, b, 2.7), at3(2.2, b, 2.4), 0.28 * size, 0.28 * size); for (const a of [-0.3, 1.1]) k.bar(m, at3(a, b, 0), at3(a, b, 1.4), 0.18 * size, 0.18 * size); }
  k.bar(m, at3(-2.2, 0, 0.9), at3(-0.9, 0, 0.9), 1.5 * size, 1 * size); k.figure(m, ...at3(-1.6, 0, 1.2).slice(0, 2), y + 1.2 * size, 2.7 * size); for (const b of [-1, 1]) k.bar(m, at3(-1.8, b * 0.2, 2.9), at3(-2.3, b * 1.3, 3.9), 0.12 * size, 0.7 * size);
}
function parlament() {
  const k = kit(), W = "stone #e4dcca", T = "stone #efe8d8", R = "lead #9ba2a5", BASE = "stone #cfc6b2", BR = "copper #3d4a46", G = "glass #39424a", DARK = "paint #5b554b";
  const rows = (list, tops, margin = 2) => { bands(k, BASE, list, [[LOW, 6, 0.2]]); bands(k, T, list, [[6, 6.6, 0.4], [tops - 1.6, tops, 0.5]]); k.windows(list, { y: 2.2, tall: 1.8, wide: 1.3, pitch: 4, margin, glass: G }); k.windows(list, { y: 8.4, tall: 3.8, wide: 1.6, pitch: 4, margin, frame: T, glass: G }); k.piers(T, list, { y0: 6.6, y1: tops - 1.6, wide: 0.7, out: 0.2, pitch: 4, margin: 0 }); };
  const block = (r, top, shown = [0, 1, 2, 3]) => { const p = rc(...r); k.prism(W, p, LOW, top); rows(shown.map((i) => edges(p)[i]), top); return p; };
  // A porch on columns before a wall that faces along u: way is 1 toward the Ring.
  const porch = (wall, out, v0, v1, y0, y1, n, way, r = 0.62) => { const edge = wall + way * out; k.prism(BASE, rc(min(wall, edge), max(wall, edge), v0, v1), LOW, y0); for (let i = 0; i < n; i++) k.round(T, edge - way * (r + 0.3), v0 + r + 0.3 + (i * (v1 - v0 - 2 * r - 0.6)) / (n - 1), [[r * 1.3, y0], [r * 1.3, y0 + 0.3], [r, y0 + 0.6], [r * 0.85, y1 - 1.2], [r * 1.3, y1 - 0.1], [r * 1.3, y1]], 14); };
  // The middle: a hall from front to back, with the great porch.
  block([-53.6, 51.4, -13.4, 13.8], 21.4, [0, 2, 3]); porch(51.4, 5.4, -13.4, 13.8, 6.4, 18.8, 8, 1, 0.75); k.prism(T, rc(51, 56.8, -13.6, 14), 18.8, 21.4); k.ledge(T, rc(-53.6, 56.8, -13.6, 14), 20.6, 21.4, 0.5); gabled(k, T, R, [-53.6, 56.8, -13.6, 14], 21.4, 25);
  k.windows([[[51.4, -13.4], [51.4, 13.8]]], { y: 6.8, tall: 7, wide: 2.2, pitch: 6.4, margin: 3, frame: T, glass: DARK }); for (const v of [-8, -4, 0.2, 4.4, 8.4]) k.figure("stone #d8c48f", 56.9, v, 21.5, 2.4 - abs(v - 0.2) * 0.17); for (const u of [-54, 57]) for (const v of [-13.4, 0.2, 13.8]) k.figure(T, u, v, v === 0.2 ? 25 : 21.6, 2);
  for (const g of [-1, 1]) {
    const span = (a, b) => (g > 0 ? [a, b] : [-b, -a]), face = g > 0 ? 2 : 0;
    // The two chambers, higher than the wings, with four horses on every corner.
    const c = block([-22.5, 22.3, ...span(32.6, 77.3)], 23, [face, 1, 3]); k.ledge(T, c, 22, 23.2, 0.6); k.windows([edges(c)[face], edges(c)[1], edges(c)[3]], { y: 17, tall: 1.8, wide: 1.4, pitch: 4, margin: 2, glass: G }); k.prism(R, grow(c, -1.2), 23, 23.8);
    for (const u of [-19.2, 19]) for (const v of [36.4, 73.6]) { k.prism(W, rc(u - 2.9, u + 2.9, g * v - 3.4, g * v + 3.4), 23, 26); k.ledge(T, rc(u - 2.9, u + 2.9, g * v - 3.4, g * v + 3.4), 25.4, 26.1, 0.3); quadriga(k, BR, u, g * v, 26.1, u > 0 ? 1 : -1, 1.15); }
    for (let v = 42; v < 70; v += 5.4) for (const u of [-21.9, 21.7]) k.figure(T, u, g * v, 23.2, 2.4); for (let u = -13; u <= 13; u += 5.2) k.figure(T, u, g * 76.7, 23.2, 2.4);
    if (g > 0) k.stack("glass #6f8f97", rc(-12.4, 12.4, 41, 60), [[0, 23.8], [0.2, 25], [6, 26.6]]); else k.round("glass #4a565c", 0, -47.2, [[14, 23.8], [13.6, 24.4], [11, 25.4], [6.5, 26.3], [0.6, 26.7]], 40);
    block([-21.6, 21.4, ...span(13.8, 32.6)], 21.6, [1, 3]); k.s.quad("glass #6f8f97", ...at(rc(-8, 8, ...span(15, 20)), 21.75)); k.s.quad("glass #6f8f97", ...at(rc(-8, 8, ...span(27, 32)), 21.75));
    for (const s of [span(28.5, 40.6), span(58.5, 69.8)]) { const p = rc(-30, 30, ...s); k.prism(W, p, LOW, 15.4); k.ledge(T, p, 14.6, 15.6, 0.4); }
    // The long wings, each ending in a small temple front.
    for (const w of [-1, 1]) {
      const [a, b] = w > 0 ? [29.6, 48] : [-48.2, -29.6], out = w > 0 ? 1 : 3; block([a, b, ...span(13.8, 58)], 16.2, [1, 3]); gabledV(k, R, [a, b, ...span(13.8, 58)], 16.2, 18);
      const wall = w * 49.8, [v0, v1] = span(57.6, 71.7), box = [min(w * 29.6, wall), max(w * 29.6, wall), v0, v1]; block(box, 16.4, [0, 2, 4 - out]);
      porch(wall, 2.5, v0, v1, 6.4, 14.6, 6, w, 0.5); const top = rc(min(w * 29.6, w * 52.3), max(w * 29.6, w * 52.3), v0, v1); k.prism(T, top, 14.6, 16.4); k.ledge(T, top, 15.6, 16.4, 0.4); gabled(k, T, R, [min(w * 29.6, w * 52.3), max(w * 29.6, w * 52.3), v0, v1], 16.4, 19); k.windows([w > 0 ? [[wall, v0], [wall, v1]] : [[wall, v1], [wall, v0]]], { y: 7.4, tall: 4.4, wide: 1.6, pitch: 3.6, margin: 2, frame: T, glass: G });
    }
  }
  // Pallas Athena on her fountain.
  k.round(BASE, 75.8, 0, [[5.6, LOW], [5.6, 0.9], [5.1, 0.95], [5, 0.6]], 24); k.round(T, 75.8, 0, [[1.9, 0], [1.8, 2.2], [1.1, 2.6], [0.95, 4.4], [1.35, 4.8]], 12); for (const [a, b] of [[2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]]) k.figure(T, 75.8 + a, b, 0.6, 2.4); k.figure(T, 75.8, 0, 4.8, 4.4); k.round(GOLD, 75.8, 0, [[0.36, 8.7], [0.4, 9], [0.22, 9.4], [0.08, 9.7]], 8); k.bar(GOLD, [75.9, 1.3, 4.9], [75.9, 1.3, 10], 0.1);
  return k.s;
}
/** A low gable roof along v. */
function gabledV(k, roof, [u0, u1, v0, v1], y0, y1) { const m = (u0 + u1) / 2; k.s.quad(roof, P(u1, v0, y0), P(u1, v1, y0), P(m, v1, y1), P(m, v0, y1)); k.s.quad(roof, P(u0, v1, y0), P(u0, v0, y0), P(m, v0, y1), P(m, v1, y1)); k.s.tri(roof, P(u0, v0, y0), P(u1, v0, y0), P(m, v0, y1)); k.s.tri(roof, P(u1, v1, y0), P(u0, v1, y0), P(m, v1, y1)); }

// ---- State Opera ----
function staatsoper() {
  const k = kit(), S = "stone #cbbb98", T = "stone #ddd0b2", C = "copper #8dbba7", BR = "copper #40504a", DARK = "paint #3a3631";
  const arcade = (list, margin = 1.4) => k.windows(list, { y: 0.2, tall: 3.6, wide: 2.7, pitch: 4.3, margin, arch: 1, frame: T, glass: DARK });
  const floors = (list, top, margin = 1.4) => { bands(k, T, list, [[LOW, 0.6, 0.25], [6.4, 7.2, 0.5], [15, 15.8, 0.4], [top - 1.1, top, 0.7]]); k.windows(list, { y: 8.2, tall: 3.6, wide: 2.5, pitch: 4.3, margin, arch: 0.9, frame: T }); if (top > 20) k.windows(list, { y: 17, tall: 2.3, wide: 1.5, pitch: 4.3, margin, arch: 1, frame: T }); k.piers(T, list, { y0: 7.2, y1: top - 1.1, wide: 0.6, out: 0.3, pitch: 4.3, margin: margin - 2.15 }); };
  const rail = (list, y) => { for (const e of list) { const l = hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]); k.slab(T, e, l / 2, l, y + 0.8, y + 1.1, 0.15); k.piers(T, [e], { y0: y, y1: y + 0.8, wide: 0.35, out: 0.1, pitch: 0.95, margin: 0.2 }); } };
  // The great hall, with a round copper roof and a raised strip along its top.
  const hall = rc(-25, 12.6, -50, 54.7), h = edges(hall);
  k.prism(S, hall, LOW, 29.6); bands(k, T, h, [[15, 15.8, 0.4], [22.4, 23.2, 0.4], [28.2, 29.6, 0.8]]); k.windows(h, { y: 24.4, tall: 2, wide: 1.4, pitch: 4.3, margin: 2, frame: T }); k.stack(C, hall, [[-0.6, 29.6], [2.4, 31], [5, 32.6], [8.8, 36.2], [12, 38], [15, 39]]); k.stack(C, rc(-9, -3.4, -36, 41), [[0, 38], [0, 41], [2.4, 41.9]]);
  for (const [i, m] of [[1, 1], [3, 1]]) for (const d of k.spots(h[i], 8.6, 13)) { const v = i === 1 ? -50 + d : 54.7 - d, g = i === 1 ? 1 : -1; for (const [[a, y0], [b, y1]] of [[[18.8, 30.2], [13.8, 32.7]], [[13.8, 32.7], [10, 36.3]], [[10, 36.3], [6.8, 38.1]]]) k.bar("copper #83b09d", [-6.2 + g * a, v, y0], [-6.2 + g * b, v, y1], 0.25 * m, 0.3); }
  arcade([h[2]]); floors([h[2]], 22.4); for (const [u, v] of [[-23.6, 53.3], [11.2, 53.3], [-23.6, -48.6], [11.2, -48.6]]) { k.prism(T, rc(u - 1.2, u + 1.2, v - 1.2, v + 1.2), 29.6, 32); k.round(T, u, v, [[0.9, 32], [0.5, 32.6], [0.7, 33.2], [0.1, 33.8]], 8); }
  // The front to the Ring: five arches below and five above, with two bronze riders.
  const front = rc(-25, 12.5, -60, -49), box = rc(-21.8, 9.7, -65, -59), f = edges(box)[0], l = 31.5;
  k.prism(S, front, LOW, 21.4); bands(k, T, edges(front), [[6.6, 7.4, 0.4], [20, 21.4, 0.7]]); k.prism(S, box, LOW, 19.8); bands(k, T, [f, edges(box)[1], edges(box)[3]], [[LOW, 0.6, 0.3], [6.6, 7.8, 0.5], [16.2, 16.8, 0.4], [18.6, 19.8, 0.9]]); rail([f], 19.8);
  for (let i = 0; i < 5; i++) { const d = l / 2 + (i - 2) * 4.9; k.slab(T, f, d, 4, 0.2, 3.9, 0.3, { arch: 1 }); k.slab(DARK, f, d, 3.3, 0.2, 3.9, 0.36, { arch: 1, thick: false }); k.slab(T, f, d, 4, 8.2, 13, 0.3, { arch: 1 }); k.slab("glass #2f3a40", f, d, 3.4, 8.4, 13, 0.36, { arch: 1, thick: false }); k.figure(BR, -21.8 + d, -65.15, 8.6, 2.6); }
  for (let i = 0; i < 6; i++) k.slab(T, f, l / 2 + (i - 2.5) * 4.9, 0.7, 0.6, 16.2, 0.6); for (const u of [-19.8, 7.7]) { k.prism(T, rc(u - 1.8, u + 1.8, -64, -60.2), 19.8, 21.6); k.bar(BR, [u, -62.9, 23.2], [u, -61.2, 23], 0.7, 0.8); k.bar(BR, [u, -62.8, 23.3], [u, -63.5, 24.6], 0.4, 0.45); for (const a of [-0.25, 0.25]) for (const v of [-62.8, -61.3]) k.bar(BR, [u + a, v, 21.6], [u + a, v, 23], 0.18, 0.18); for (const g of [-1, 1]) k.bar(BR, [u + g * 0.3, -62, 23.4], [u + g * 1.5, -61.4, 24.9], 0.12, 0.8); k.figure(BR, u, -62, 23.2, 2.2); }
  k.stack(T, rc(-10.4, -2, -59.6, -58), [[0, 21.4], [0, 24], [2, 25.6]].map(([e, y]) => [min(e, 0.7), y]));
  // Lower rooms beside the front, with terraces on top.
  for (const p of [rc(-35.2, -24, -57.3, -11.8), rc(11.6, 22.6, -57.3, -11.8)]) { const e = [edges(p)[0], edges(p)[p[0][0] < -30 ? 3 : 1]]; k.prism(S, p, LOW, 16.6); arcade(e); floors(e, 16.6); rail(e, 16.6); }
  // Two wide cross wings on each side, joined by lower ones with an arcade.
  for (const [v0, v1] of [[-11.9, 4.9], [33.1, 49.8]]) for (const [u0, u1, out] of [[-55.2, -25, 3], [12.6, 42.4, 1]]) {
    const p = rc(u0, u1, v0, v1), e = [0, 2, out].map((i) => edges(p)[i]); k.prism(S, p, LOW, 23.2); arcade(e); floors(e, 23.2); rail(e, 23.2); k.stack(C, grow(p, -1), [[0, 23.3], [3.4, 25.4], [5.5, 26.3]]);
    for (const [u, v] of p) if (abs(u + 6) > 30) { const [a, b] = [u + (u < -6 ? 1 : -1), v + (v === v0 ? 1 : -1)]; k.prism(T, rc(a - 0.9, a + 0.9, b - 0.9, b + 0.9), 23.2, 25.2); k.round(T, a, b, [[0.6, 25.2], [0.35, 25.7], [0.5, 26.2], [0.1, 26.6]], 8); }
  }
  for (const [u0, u1, out] of [[-49.5, -40.7, 3], [28.7, 36.6, 1]]) { const r = [u0, u1, 4.9, 33.1], p = rc(...r), e = [edges(p)[out]]; k.prism(S, p, LOW, 16.4); arcade(e); floors(e, 16.4); gabledV(k, C, r, 16.4, 20.4); }
  for (const p of [rc(-31.8, -24.8, 4.9, 33.1), rc(12.4, 18.2, 4.9, 33.1)]) { k.prism(S, p, LOW, 22.4); k.windows(edges(p), { y: 17.4, tall: 2.4, wide: 1.5, pitch: 4.3, margin: 2 }); }
  return k.s;
}

// ---- Hofburg ----
/** Cuts a shape without dents down to one square. */
function clip(shape, u0, u1, v0, v1) {
  for (const [j, edge, sign] of [[0, u0, 1], [0, u1, -1], [1, v0, 1], [1, v1, -1]]) {
    const out = [];
    shape.forEach((a, i) => { const b = shape[(i + 1) % shape.length], [da, db] = [(a[j] - edge) * sign, (b[j] - edge) * sign]; if (da >= 0) out.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) { const t = da / (da - db), q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; q[j] = edge; out.push(q); } });
    if ((shape = out).length < 3) return [];
  }
  return shape;
}
/** The whole palace: walls along the mapped outline and its courts, roofs as the scan sees them, and its best-known fronts drawn by hand. */
function hofburg() {
  const k = kit(), { step: D, from: [I0, J0], rings, kinds, roofs } = JSON.parse(readFileSync(new URL("./vienna-hofburg.json", import.meta.url), "utf8"));
  const OLD = "paint #e9e2d0", TRIM = "stone #d9ccae", NEW = "stone #cfc2a3", LIGHT = "stone #ddd2b8", DARK = "paint #3a3732", ROOF = { s: "slate #6b6a68", t: "tile #7d5244", c: "copper #86aa98" }, GREEN = "copper #79b3a0", BR = "copper #4f7568";
  // Domes and the church tower are drawn by themselves, so the roof stays flat under them.
  const flat = [[98.5, 105, 12.5, 30], [124, 152.6, 7.5, 29], [135, 63.6, 7.5, 29], [64, -172.5, 16, 31]];
  const spot = (i, j) => { const h = roofs[j - J0]?.[i - I0]; if (!h) return 0; for (const [u, v, r, most] of flat) if (hypot(i * D - u, j * D - v) < r) return min(h, most); return h; };
  // How high the ridge stands near a spot: what a fifth of the scan's roof around it reaches, evened out.
  const wide = (j0, i0, reach, pick) => { const near = []; for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) if (hypot(a, b) <= reach) { const h = pick(i0 + a, j0 + b); if (h) near.push(h); } return near; }, kept = new Map(), keep = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); };
  const ridge = (i, j) => keep("r" + i + "," + j, () => { const n = wide(j, i, 3, spot).sort((a, b) => a - b); return spot(i, j) && n.length ? n[floor(n.length * 0.8)] : 0; }), calmRidge = (i, j) => keep("c" + i + "," + j, () => { const n = wide(j, i, 2, ridge); return n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0; });
  const sides = rings.flatMap((r) => edges(r));
  const top = (u, v) => { const x = u / D, y = v / D, i = floor(x + 1e-9), j = floor(y + 1e-9), a = x - i, b = y - j; let sum = 0, all = 0; for (const [n, m, w] of [[i, j, (1 - a) * (1 - b)], [i + 1, j, a * (1 - b)], [i, j + 1, (1 - a) * b], [i + 1, j + 1, a * b]]) { const h = calmRidge(n, m); if (h && w > 1e-9) { sum += h * w; all += w; } } return all ? sum / all : 20; };
  // Clean slopes from every eave up to the ridge. In a corner the higher wall wins.
  // Terraces in front of the Neue Burg, and the roof under its gate, are level: [from u, to u, from v, to v, height].
  const LEVEL = [[-126, -104.2, -40, -19, 18.9], [-122.7, -100.4, -81.1, -75, 23.1], [-124.6, -101.4, -75, -40, 35], [-230.3, -212.7, -1.6, 4.3, 14]];
  const high = (u, v) => keep(u.toFixed(2) + " " + v.toFixed(2), () => { for (const [a, b, c, d, h] of LEVEL) if (u > a && u < b && v > c && v < d) return h; let far = 1e9, eaves = 0; for (const [a, b] of sides) { const [x, y] = [b[0] - a[0], b[1] - a[1]], t = max(0, min(1, ((u - a[0]) * x + (v - a[1]) * y) / (x * x + y * y || 1))), d = hypot(u - a[0] - x * t, v - a[1] - y * t); if (d < far - 0.05 || (d < far + 0.05 && a[3] > eaves)) { far = min(far, d); eaves = a[3]; } } for (const [a, b, c, most] of flat) if (hypot(u - a, v - b) < c) eaves = min(eaves, most - 3); const r = top(u, v); return r >= eaves ? min(eaves + far * 0.85, r) : max(r, eaves - far * 2); });
  const roofOf = (i, j) => { for (const [a, b] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) { const q = kinds[j + b - J0]?.[i + a - I0]; if (ROOF[q]) return ROOF[q]; } return ROOF.s; }, up = (p) => P(p[0], p[1], high(...p)), paintOf = (u, v) => (u < -27 && v < 12 ? NEW : OLD);
  // The step up from a terrace is a wall, not a slope.
  const skinOf = (i, j, list) => { const y = list.map((p) => p[1]); return max(...y) - min(...y) > 5 && LEVEL.some(([a, b, c, d]) => i * D > a - 3 && i * D < b + 1 && j * D > c - 3 && j * D < d + 1) ? paintOf(i * D, j * D) : roofOf(i, j); };
  const inside = (u, v) => { let hit = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > v !== r[j][1] > v && u < ((r[j][0] - r[i][0]) * (v - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) hit = !hit; return hit; };
  // Walls, cut where they cross the grid, so they meet the roof without gaps.
  const cut = new Set(), walls = [];
  rings.forEach((ring, n) => edges(ring).forEach(([a, b]) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]), ts = [0, 1]; if (l < 0.02) return;
    for (const j of [0, 1]) for (let q = floor(min(a[j], b[j]) / D); q <= floor(max(a[j], b[j]) / D) + 1; q++) { const t = (q * D - a[j]) / (b[j] - a[j]); if (t > 1e-6 && t < 1 - 1e-6) ts.push(t); }
    ts.sort((x, y) => x - y); const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], stone = paintOf(...m), on = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], foot = min(a[2], b[2]) - 2.5; let eaves = 99;
    for (let i = 0; i + 1 < ts.length; i++) { const [p, q] = [on(ts[i]), on(ts[i + 1])], c = on((ts[i] + ts[i + 1]) / 2), [hp, hq] = [high(...p), high(...q)]; cut.add(floor(c[0] / D) + "," + floor(c[1] / D)); eaves = min(eaves, hp, hq); k.s.quad(stone, P(...p, foot), P(...q, foot), P(...q, hq), P(...p, hp)); }
    walls.push({ e: [a, b], l, m, ground: (a[2] + b[2]) / 2, eaves, court: n > 0 && rings[0].length > ring.length, stone });
  }));
  const us = rings.flat().map((p) => p[0]), vs = rings.flat().map((p) => p[1]);
  for (let j = floor(min(...vs) / D); j <= floor(max(...vs) / D); j++) for (let i = floor(min(...us) / D); i <= floor(max(...us) / D); i++) {
    if (cut.has(i + "," + j) || !inside((i + 0.5) * D, (j + 0.5) * D)) continue;
    const [a, b, c, d] = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([x, y]) => up([x * D, y * D])), m = skinOf(i, j, [a, b, c, d]); if (abs(a[1] - c[1]) <= abs(b[1] - d[1])) k.s.quad(m, a, b, c, d); else k.s.quad(m, b, c, d, a);
  }
  const outer = rings.reduce((a, b) => (a.length > b.length ? a : b)), holes = rings.filter((r) => r !== outer), flatList = [outer, ...holes].flat();
  for (const t of ShapeUtils.triangulateShape(outer.map((p) => new Vector2(p[0], p[1])), holes.map((r) => r.map((p) => new Vector2(p[0], p[1]))))) {
    let tri = t.map((i) => flatList[i].slice(0, 2)); if ((tri[1][0] - tri[0][0]) * (tri[2][1] - tri[0][1]) - (tri[2][0] - tri[0][0]) * (tri[1][1] - tri[0][1]) < 0) tri = tri.reverse();
    const x = tri.map((p) => p[0]), y = tri.map((p) => p[1]);
    for (let j = floor(min(...y) / D); j <= floor(max(...y) / D); j++) for (let i = floor(min(...x) / D); i <= floor(max(...x) / D); i++) { if (!cut.has(i + "," + j)) continue; const q = clip(tri, i * D, (i + 1) * D, j * D, (j + 1) * D).map(up), m = q.length ? skinOf(i, j, q) : ""; for (let n = 1; n + 1 < q.length; n++) k.s.tri(m, q[0], q[n], q[n + 1]); }
  }
  // The long curve of the Neue Burg on Heldenplatz: a high base with arched windows, and a row of paired columns above it.
  const curved = ({ e: [a, b], l, court }) => !court && l > 5 && abs(b[0] - a[0]) > 2 && [a, b].every(([u, v]) => v < -1 && v > -38 && ((u > -104.6 && u < -52) || (u < -124.5 && u > -181)));
  const out = ([a, b], l, d, o) => [a[0] + ((b[0] - a[0]) * d) / l + ((b[1] - a[1]) / l) * o, a[1] + ((b[1] - a[1]) * d) / l - ((b[0] - a[0]) / l) * o];
  for (const w of walls.filter(curved)) {
    const { e, l, ground: g } = w, n = max(1, round(l / 5)); for (const [m, y0, y1, o] of [[NEW, g - 2.5, g + 12.4, 1.7], [LIGHT, g + 12.4, g + 13.6, 2.1], [NEW, g + 24.4, g + 26.6, 1.7], [LIGHT, g + 26.6, g + 28, 2.3], [LIGHT, g + 29, g + 29.4, 1.9]]) k.slab(m, e, l / 2, l + 0.5, y0, y1, o); k.piers(LIGHT, [e], { y0: g + 28, y1: g + 29, wide: 0.4, out: 1.8, pitch: 1.1 });
    for (let i = 0; i < n; i++) { const d = ((i + 0.5) * l) / n; k.slab(LIGHT, e, d, 3.3, g + 1.6, g + 6.6, 1.8, { arch: 1 }); k.slab(GLASS, e, d, 2.5, g + 1.8, g + 6.6, 1.9, { arch: 1, thick: false }); k.disc(DARK, [...out(e, l, d, 1.75), g + 10.4], [(e[1][1] - e[0][1]) / l, (e[0][0] - e[1][0]) / l], 0.6, 0.1); k.slab(LIGHT, e, d, 2.7, g + 14.4, g + 19.4, 0.2, { arch: 1 }); k.slab(GLASS, e, d, 2, g + 14.6, g + 19.4, 0.3, { arch: 1, thick: false }); for (const q of [-0.62, 0.62]) { const c = out(e, l, (i * l) / n + q + 0.7, 1.1); k.round(LIGHT, ...c, [[0.62, g + 13.6], [0.5, g + 14.2], [0.42, g + 23.2], [0.68, g + 24.4]], 10); } k.figure(LIGHT, ...out(e, l, (i * l) / n + 0.7, 2), g + 2.2, 2.6); }
  }
  // Every other front gets windows in even rows, counted from its own street and its own eaves.
  for (const w of walls) {
    if (curved(w) || w.l < 2) continue;
    const { e, l, ground: g, eaves, stone, court } = w, tall = eaves - g, margin = l < 3.6 ? 0.4 : 1.2, T = stone === NEW ? LIGHT : TRIM; if (tall < 4) continue;
    k.slab(T, e, l / 2, l + 0.3, eaves - 1, eaves - 0.05, 0.5); const grand = stone === NEW && !court && tall > 24;
    if (grand) { k.slab(T, e, l / 2, l + 0.2, g + 12.4, g + 13.4, 0.5); for (const [y, h, wide, arch] of [[1.8, 4.4, 2.2, 1], [9.4, 1.8, 1.6, 0], [15, 4.6, 1.9, 0], [22, 2, 1.6, 0]]) if (y + h + 2 < tall) k.windows([e], { y: g + y, tall: h, wide, pitch: 5.2, margin: min(1.5, margin), arch, frame: T }); continue; }
    const front = !court && w.m[0] > 112 && w.m[1] > 50 && w.m[1] < 175 && tall > 20, floors = max(1, floor((tall - 2) / 5.1)), rise = (tall - 1.6) / floors;
    if (!court) { k.slab(T, e, l / 2, l + 0.2, g - 2.5, g + 0.8, 0.2); if (floors > 2) k.slab(T, e, l / 2, l + 0.1, g + rise * 2 - 0.5, g + rise * 2, 0.35); }
    for (let f = 0; f < floors; f++) k.windows([e], { y: g + f * rise + 1.5, tall: min(rise - 2.2, f && f < floors - 1 ? 3.1 : 2.1), wide: 1.4, pitch: 3.9, margin, arch: front && f === 2 ? 1 : 0, frame: court ? undefined : T });
    if (front && l > 3.6) k.piers(T, [e], { y0: g + rise * 2, y1: eaves - 1, wide: 0.8, out: 0.45, pitch: 3.9, margin: -0.3 });
  }
  // The gate in the middle of the Neue Burg, with columns, the great arch and the eagle.
  const B = 3, gate = [[-123.4, -76], [-101.3, -74.4], [-104.1, -35.8], [-125, -37.2]], g0 = edges(gate)[2], gl = 20.95;
  k.prism(NEW, gate, 12, B + 34.4); k.ledge(LIGHT, gate, B + 33, B + 35, 0.9); k.prism(NEW, grow(gate, -1.2), B + 35, B + 40.4); k.ledge(LIGHT, grow(gate, -1.2), B + 39.4, B + 40.6, 0.5); k.stack("slate #6b6a68", grow(gate, -2), [[0, B + 40.4], [6, B + 41]]); k.slab(LIGHT, g0, gl / 2, 8.6, B + 15.9, B + 24.6, 0.3, { arch: 1 }); k.slab(DARK, g0, gl / 2, 7.2, B + 15.9, B + 24.6, 0.4, { arch: 1, thick: false }); k.windows([edges(gate)[0]], { y: B + 19, tall: 6, wide: 2.4, pitch: 5, margin: 2, arch: 1, frame: LIGHT }); k.windows([edges(gate)[0]], { y: B + 29, tall: 2, wide: 2, pitch: 5, margin: 2, frame: LIGHT });
  for (const d of [1.6, 4, gl - 4, gl - 1.6]) { k.round(LIGHT, ...out(g0, gl, d, 1.5), [[0.95, B + 15.8], [0.8, B + 16.6], [0.66, B + 30], [1, B + 31.4]], 14); } for (const d of [2.8, gl - 2.8]) { k.slab(LIGHT, g0, d, 4.6, B + 31.4, B + 34.6, 2.6); for (const q of [-1, 0.4]) k.figure(BR, ...out(g0, gl, d + q, 1.4), B + 34.8, 3.6); }
  { const [u, v] = out(g0, gl, gl / 2, -1.8); k.round(GOLD, u, v, [[0.9, B + 40.6], [0.8, B + 41.4], [0.5, B + 42.4], [0.1, B + 43]], 8); for (const s of [-1, 1]) k.bar(GOLD, [u + s * 0.4, v, B + 41.4], [u + s * 2.8, v, B + 42.8], 0.2, 1.3); for (const s of [-5, 5]) k.figure(BR, u + s, v, B + 40.6, 3); }
  k.slab(LIGHT, [[-110.5, -19.1], [-120.9, -19.9]], 5.2, 6.2, B, B + 7.4, 0.35, { arch: 1 }); k.slab(DARK, [[-110.5, -19.1], [-120.9, -19.9]], 5.2, 4.8, B, B + 7.4, 0.45, { arch: 1, thick: false });
  for (const [u, v] of [[-56, 2], [-184, -4]]) { const y = high(u, v); k.prism(LIGHT, rc(u - 1.2, u + 1.2, v - 1.2, v + 1.2), y - 3, y + 1.6); k.figure(BR, u, v, y + 1.6, 4); for (const s of [-1, 1]) k.bar(BR, [u + s * 0.3, v, y + 4], [u + s * 1.8, v, y + 5.8], 0.15, 1); }
  // Michaelerplatz: the great dome over the gate, and a small one at each end.
  const dome = (m, [u, v], r, y0, y1, y2, rib, n) => { const steps = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * 1.42; return [r * cos(a), y1 + (y2 - y1) * sin(a)]; }); k.round(m, u, v, [[r + 0.2, y0], [r + 0.2, y1 - 2.2]], 32); k.round(rib, u, v, [[r + 0.5, y1 - 2.2], [r + 0.5, y1 - 1.5], [r + 0.2, y1 - 1.4], [r + 0.2, y1 - 0.5], [r + 0.6, y1 - 0.4], [r + 0.6, y1]], 32); k.round(m, u, v, steps, 32); for (let q = 0; q < n; q++) { const a = (q / n) * 2 * PI; for (let i = 0; i < 10; i++) k.bar(rib, [u + steps[i][0] * cos(a), v + steps[i][0] * sin(a), steps[i][1]], [u + steps[i + 1][0] * cos(a), v + steps[i + 1][0] * sin(a), steps[i + 1][1]], 0.3, 0.25); } };
  dome(GREEN, [98.5, 105], 9.5, 27, 36, 48.8, GOLD, 8); k.round(GREEN, 98.5, 105, [[1.7, 48.4], [1.5, 49.4], [0.8, 49.8]], 12); k.round(GOLD, 98.5, 105, [[0.7, 49.7], [1.1, 50.6], [0.8, 51.6], [1, 52], [0.1, 52.8]], 10);
  for (let q = 0; q < 8; q++) { const a = ((q + 0.5) / 8) * 2 * PI, [n0, n1] = [cos(a), sin(a)]; k.disc(GOLD, [98.5 + 7 * n0, 105 + 7 * n1, 44.2], [n0, n1], 0.9, 0.75); k.disc(DARK, [98.5 + 7 * n0, 105 + 7 * n1, 44.2], [n0, n1], 0.65, 0.85); }
  for (const [c, m] of [[[124, 152.6], GREEN], [[135, 63.6], "lead #4c5350"]]) { dome(m, c, 4.9, 26, 31.4, 36.6, GOLD, 8); k.round(GOLD, ...c, [[0.5, 36.4], [0.6, 37.2], [0.1, 38.3]], 8); }
  const near = walls.filter((w) => !w.court && hypot(w.m[0] - 120.6, w.m[1] - 107) < 6), g1 = near.length ? near[0].ground : 0, f = [[121.6, 100.4], [120.4, 114]], fl = hypot(1.2, 13.6);
  for (const v of [94.6, 97.4, 100, 102.4, 111.8, 114.2, 116.8, 119.6]) k.round(TRIM, 122.6 - (v - 94.6) * 0.075, v, [[0.95, g1 - 1], [0.95, g1 + 10.6], [0.7, g1 + 11], [0.6, g1 + 23], [0.95, g1 + 24.4]], 12); k.slab(TRIM, [[122.4, 93.6], [120.3, 120.6]], 13.5, 27, g1 + 24.4, g1 + 27, 1.1); k.prism(OLD, rc(111, 120, 95.5, 118.5), 24, 30.6); k.ledge(TRIM, rc(111, 120, 95.5, 118.5), 29.6, 30.8, 0.5); for (const v of [97, 103.5, 107, 110.5, 117]) k.figure(TRIM, 118.6, v, 30.8, v === 107 ? 4 : 3); k.slab(TRIM, f, fl / 2, 7.4, g1 - 1, g1 + 9.4, 0.7, { arch: 1 }); k.slab(DARK, f, fl / 2, 5.8, g1 - 1, g1 + 9.4, 0.8, { arch: 1, thick: false });
  // The church of the Augustinians has a slim tower.
  { const [u, v] = [63.6, -172.7], q = (r) => ngon(u, v, r, 4, { turn: PI / 4 }); k.prism(OLD, q(3.1), 24, 45); k.ledge(TRIM, q(3.1), 44, 45.2, 0.4); k.windows(edges(q(3.1)), { y: 38, tall: 4, wide: 1.3, pitch: 9, many: 1, peak: 1, glass: DARK }); k.s.skin("copper #6f9484", [[2.9, 45.2], [1.6, 50], [0.08, 61.2]].map(([r, y]) => at(ngon(u, v, r, 8, { turn: PI / 8 }), y))); }
  return k.s;
}

const SCAN = "Heights and the plan follow Austria's laser scan of 2023 (BEV, CC BY 4.0) and OpenStreetMap. ";
export const LANDMARKS = {
  "st-stephens-cathedral": { building: "w212496461", name: "St. Stephen's Cathedral", at: [48.208493, 16.373169], turn: -33.6, draw: stephansdom, notes: SCAN + "Fronts, windows and the roof's tile pattern are read from photos on Wikimedia Commons and simplified, so small parts are estimated. The eagles stand on both sides of the choir roof, although one side has the arms of the city beside them. The scan sees the thin south tower only up to 132.5 m, so its last meters are estimated." },
  "schonbrunn-palace": { building: "w8756754", name: "Schönbrunn Palace", at: [48.184992, 16.312334], turn: -19.96, draw: schoenbrunn, notes: SCAN + "Windows, trim and colors are read from photos on Wikimedia Commons. The curved stairs are drawn straight, and the number of windows and statues is estimated." },
  "giant-ferris-wheel": { building: "w97979331", name: "Giant Ferris Wheel", replaces: ["w97979333"], at: [48.216648, 16.395893], turn: -6.35, open: true, draw: wheel, notes: SCAN + "The rim, its 15 cabins and the lattice towers are read from photos on Wikimedia Commons. The number of cables and braces is estimated." },
  karlskirche: { building: "w8097149", name: "Karlskirche", at: [48.19828, 16.371798], turn: 26.6, draw: karlskirche, notes: SCAN + "Fronts and colors are read from photos on Wikimedia Commons. The reliefs on the two columns are drawn only as a winding edge, the passages under the side towers as dark arches, and statues are simple stand-ins." },
  "upper-belvedere": { building: "w5887599", name: "Upper Belvedere", at: [48.191539, 16.380903], turn: 8.04, draw: belvedere, notes: SCAN + "Fronts and colors are read from photos on Wikimedia Commons. Ornaments are left out, and the statues on the roofs are simple stand-ins." },
  peterskirche: { building: "w23329490", name: "Peterskirche", at: [48.209436, 16.369976], turn: 43.63, draw: peterskirche, notes: SCAN + "Fronts and colors are read from photos on Wikimedia Commons. The crosses on top, the porch's statues and the ornaments are estimated." },
  "vienna-city-hall": { building: "r11101", name: "Vienna City Hall", at: [48.210842, 16.35732], turn: -10.9, draw: rathaus, notes: SCAN + "The tower's height of 98 m is from OpenStreetMap, because the scan sees its thin top only up to 89 m. Windows, tracery and pinnacles are read from photos on Wikimedia Commons and simplified, and their number is estimated." },
  "parliament-building": { building: "r54286", name: "Austrian Parliament Building", at: [48.208089, 16.358447], turn: -10.93, draw: parlament, notes: SCAN + "Fronts are read from photos on Wikimedia Commons. The chariots, statues and the fountain of Pallas Athena are simple stand-ins, and the height of the glass dome is estimated, because the scan looks through glass." },
  "vienna-state-opera": { building: "w8097595", name: "Vienna State Opera", at: [48.203273, 16.369211], turn: -18.58, draw: staatsoper, notes: SCAN + "Fronts are read from photos on Wikimedia Commons. Ornaments are left out, the two riders are simple stand-ins, and the number of arches along the sides is estimated." },
  hofburg: { building: "r3898175", name: "Hofburg", replaces: ["r4523037"], houses: true, at: [48.206333, 16.365798], turn: 37.42, draw: hofburg, notes: "The outline is from OpenStreetMap, the heights of eaves and ridges from Austria's laser scan of 2023 (BEV, CC BY 4.0), and the roof colors from the city's photo of 2025 (CC BY 4.0). The slopes between them are simplified. The Neue Burg's curve and the front on Michaelerplatz follow photos on Wikimedia Commons. Windows elsewhere are spaced evenly, so their number is estimated, and so are the statues and the passages, which are drawn as dark arches." },
};

if (process.argv[1]?.endsWith("vienna.mjs")) {
  const [out = ".", ...rest] = process.argv.slice(2), put = rest.includes("--place"), only = rest.filter((q) => q !== "--place");
  mkdirSync(out, { recursive: true });
  for (const [id, l] of Object.entries(LANDMARKS)) {
    if (only.length && !only.includes(id)) continue;
    const s = l.draw().turn(l.turn), file = join(out, id + ".glb"), ys = [...s.sets.values()].flatMap((p) => p.filter((_, i) => i % 3 === 1));
    writeFileSync(file, glb(s));
    console.log(id, "up to", ys.reduce((a, b) => max(a, b), 0).toFixed(1), "m,", [...s.sets.values()].reduce((n, p) => n + p.length / 9, 0), "triangles");
    if (put) await addLandmark("places/at/vienna", file, { id, building: l.building, name: l.name, by: "armandParser", at: l.at, open: l.open, replaces: l.replaces, houses: l.houses, source: `https://www.openstreetmap.org/${l.building[0] === "r" ? "relation" : "way"}/${l.building.slice(1)}`, license: "ODbL-1.0", credit: "OpenStreetMap contributors", notes: l.notes }, console.log);
  }
}

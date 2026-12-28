// The St. George Utah Temple: white plastered walls that step in at every ledge, weathered buttresses, two rows of round and arched windows, battlements all around, and a square tower at the east end with two octagons, a dark dome and a weather vane.
// Its plan and the height of every ledge come from the public 2017 laser scan. Windows, doors, stairs, the railing and the dome follow openly licensed photos on Wikimedia Commons. SOURCES.md in places/us/st-george names each photo and its author.
// The temple was dedicated in 1877, and its tower was rebuilt after a fire in the same century, so the design is from long before December 1990. Only the annex of 2023 and the new wing at the west end are newer, and they are plain blocks. They follow the public domain aerial photos of 2021 and 2024 (USDA NAIP).
//   node site/scripts/art/st-george-temple.mjs OUT.glb
import { existsSync } from "node:fs";
import { text } from "./temple-letters.mjs";
import { gon, kit, rect } from "./temple-kit.mjs";
import { blocks } from "./plain-blocks.mjs";
import { lift } from "./st-george.mjs";

const [out] = process.argv.slice(2), { PI, abs, cos, sin, hypot, max, min, round, sqrt } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/st-george-temple.mjs OUT.glb");
const k = kit(), WALL = "paint #f3f2ee", TRIM = "paint #f7f6f2", SHADE = "paint #e6e4de", ROOF = "paint #d9d7d1", FRAME = "paint #f5f4ef", GLASS = "glass #6f877a", DARK = "metal #3b4044", STEP = "stone #8d6252", LETTER = "paint #4b4d4f", PORT = "dull #2c3134", LOW = -4, PLAIN = "paint #f3f2ec";
/** The land at the walls, and the middle line of the building, in the scan's numbers. */
const G = 0.55, CY = -0.75;
/** Heights of the ledges: the base, the band between the two rows, the cornice, and the battlements. */
const Z1 = 4.3, Z2 = 13.4, Z3 = 21.9, TOP = 23.1, NOTCH = 23.85, MERLON = 24.72, PIER = 25.62;
/** How far each level stands out from the upper wall. */
const BASE = 0.8, LOWER = 0.42;

// Bars get their faces the right way around, so they catch the light.
// The thin bars of a window are only seen from outside, so each is a small ridge that faces the way `face` says.
let face = null;
const bar = k.bar; k.bar = (m, a, b, w, h = w) => {
  if (!face || m !== FRAME || w > 0.075) return bar(m, a, b, -w, h);
  const d = [0, 1, 2].map((i) => b[i] - a[i]), l = hypot(...d) || 1, s = [face[1] * d[2], -face[0] * d[2], face[0] * d[1] - face[1] * d[0]].map((v) => (v / l) * w * 0.55), at = (p, e, o) => [p[0] + s[0] * e + face[0] * o, p[1] + s[1] * e + face[1] * o, p[2] + s[2] * e], f = w * 0.5;
  k.quad(m, at(b, 1, 0), at(a, 1, 0), at(a, 0, f), at(b, 0, f)); k.quad(m, at(b, 0, f), at(a, 0, f), at(a, -1, 0), at(b, -1, 0));
};

// Soft shade is kept only at corners, and flat pieces of one color are joined into large ones. So plain walls are laid in small squares of two whites that nobody can tell apart, and the shade stays smooth.
const quad = k.quad, TWIN = "paint #f3f2ed"; k.quad = (m, a, b, c, d) => {
  if (m !== WALL) return quad(m, a, b, c, d);
  const far = (p, q) => hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), wide = max(far(a, b), far(d, c)), high = max(far(b, c), far(a, d)), slim = min(wide, high) < 0.14, n = slim && wide < high ? 1 : max(1, round(wide / 1.15)), t = slim && high <= wide ? 1 : max(1, round(high / 1.15)); if (n * t === 1) return quad(m, a, b, c, d);
  const p = (u, v) => [0, 1, 2].map((i) => (a[i] * (1 - u) + b[i] * u) * (1 - v) + (d[i] * (1 - u) + c[i] * u) * v); for (let i = 0; i < n; i++) for (let j = 0; j < t; j++) quad((i + j) % 2 ? TWIN : WALL, p(i / n, j / t), p((i + 1) / n, j / t), p((i + 1) / n, (j + 1) / t), p(i / n, (j + 1) / t));
};

// ---- Small parts ----

/** A block on a wall with a back too, for what stands free above the roof. `z1` may be two heights, for a slope along the wall. */
function solid(w, m, u0, u1, z0, z1, front, back) {
  const [a, b] = [].concat(z1, z1), p = w.p;
  k.quad(m, p(u0, z0, front), p(u1, z0, front), p(u1, b, front), p(u0, a, front)); k.quad(m, p(u1, z0, back), p(u0, z0, back), p(u0, a, back), p(u1, b, back));
  k.quad(m, p(u0, z0, back), p(u0, z0, front), p(u0, a, front), p(u0, a, back)); k.quad(m, p(u1, z0, front), p(u1, z0, back), p(u1, b, back), p(u1, b, front));
  k.quad(m, p(u0, a, front), p(u1, b, front), p(u1, b, back), p(u0, a, back)); k.quad(m, p(u0, z0, back), p(u1, z0, back), p(u1, z0, front), p(u0, z0, front));
}
/** A stone cap that slopes to both sides. */
const cap = (w, u0, u1, z, front, back, h = 0.14) => { solid(w, TRIM, u0 - 0.07, u1 + 0.07, z, z + h * 0.6, front + 0.08, back - 0.08); solid(w, TRIM, u0, u1, z + h * 0.6, z + h, front, back); };
/** An arched window with a deep splayed edge, a molding around it, and small panes that end in crossing curves. */
function arched(w, u, z0, top, wide, { rows = 6, transom, out = 0.1, deep = 0.42, glass = GLASS } = {}) {
  const spring = top - wide / 2; face = w.n; w.window(u, z0, spring, wide, { arch: "round", deep, glass, frame: FRAME, jamb: WALL, bars: 4, rows, bar: 0.035, hood: out, hoodOf: TRIM, hoodWide: 0.17, sill: 0.12, parts: 14 });
  // The molding runs down to the sill.
  for (const s of [-1, 1]) w.block(TRIM, u + s * (wide / 2 + 0.085) - 0.085, u + s * (wide / 2 + 0.085) + 0.085, z0, spring - 0.4, out);
  // The inner frame, the meeting rail and the curves.
  const o = -deep + 0.05, r = wide / 2; for (const s of [-1, 1]) w.block(FRAME, u + s * (r - 0.05) - 0.05, u + s * (r - 0.05) + 0.05, z0, spring, o + 0.08, { back: o - 0.04 });
  w.block(FRAME, u - r, u + r, (transom ?? (z0 + spring) / 2) - 0.05, (transom ?? (z0 + spring) / 2) + 0.05, o + 0.07, { back: o - 0.04 });
  for (const s of [-1, 1]) for (const c of [0, 1, 2]) { const x0 = -s * r + s * (c * r) / 2; let last = null; for (let i = 0; i <= 5; i++) { const a = (i / 5) * 1.05, x = x0 + s * r * 1.0 * (1 - cos(a)), z = r * sin(a) * 1.0; if (hypot(x, z) > r - 0.02) break; const p = w.p(u + x, spring + z, o); if (last) k.bar(FRAME, last, p, 0.03); last = p; } }
}
/** A round window in a deep ring, with twelve panes and a small ring inside. */
function round12(w, u, z, r = 0.6, { deep = 0.38, glass = GLASS } = {}) {
  face = w.n;
  w.rose(u, z, r, { deep, glass, frame: FRAME, spokes: 12, hood: 0, bar: 0.032, n: 24 });
  // A cone-shaped edge outside, and a molding.
  const n = 24, c = (q, i, o) => w.p(u + q * cos((i / n) * TAU), z + q * sin((i / n) * TAU), o);
  for (let i = 0; i < n; i++) { k.quad(TRIM, c(r, i, 0.02), c(r + 0.08, i, 0.1), c(r + 0.08, i + 1, 0.1), c(r, i + 1, 0.02)); k.quad(TRIM, c(r + 0.08, i, 0.1), c(r + 0.3, i, 0.13), c(r + 0.3, i + 1, 0.13), c(r + 0.08, i + 1, 0.1)); k.quad(TRIM, c(r + 0.3, i, 0.13), c(r + 0.36, i, 0), c(r + 0.36, i + 1, 0), c(r + 0.3, i + 1, 0.13)); k.bar(FRAME, c(r * 0.55, i, -deep + 0.06), c(r * 0.55, i + 1, -deep + 0.06), 0.03); if (i % 2 === 0) k.tri(FRAME, w.p(u, z, -deep + 0.09), c(0.1, i, -deep + 0.09), c(0.1, i + 2, -deep + 0.09)); }
}
/** Two paneled doors under a fan of glass. */
function door(w, u, z0, top, wide) {
  face = w.n;
  const r = wide / 2, spring = top - r, deep = 0.5; w.window(u, z0, spring, wide, { arch: "round", deep, glass: GLASS, frame: FRAME, jamb: WALL, bars: 1, bar: 0.05, hood: 0.12, hoodOf: TRIM, hoodWide: 0.24, parts: 16 });
  for (const s of [-1, 1]) w.block(TRIM, u + s * (r + 0.12) - 0.12, u + s * (r + 0.12) + 0.12, z0, spring - 0.4, 0.12);
  w.block(FRAME, u - r, u + r, spring - 0.12, spring + 0.04, -deep + 0.2, { back: -deep }); for (let i = 1; i < 8; i++) { const a = (i / 8) * PI; k.bar(FRAME, w.p(u + 0.18 * cos(a), spring + 0.18 * sin(a), -deep + 0.05), w.p(u + (r - 0.04) * cos(a), spring + (r - 0.04) * sin(a), -deep + 0.05), 0.03); }
  for (const s of [-1, 1]) { const a = s < 0 ? u - r + 0.05 : u + 0.012, b = a + r - 0.062; w.block(TRIM, a, b, z0, spring - 0.12, -deep + 0.1, { back: -deep }); for (const [c, d] of [[0.15, 0.95], [1.1, spring - z0 - 0.32]]) for (const h of [0, 1]) { const e = a + 0.09 + h * ((b - a - 0.09) / 2), f = e + (b - a - 0.27) / 2; w.block(SHADE, e, f, z0 + c, z0 + d, -deep + 0.115, { back: -deep + 0.05 }); w.block(TRIM, e + 0.06, f - 0.06, z0 + c + 0.06, z0 + d - 0.06, -deep + 0.135, { back: -deep + 0.05 }); } w.block(DARK, u + s * 0.09 - 0.02, u + s * 0.09 + 0.02, z0 + 0.95, z0 + 1.25, -deep + 0.2, { back: -deep + 0.1 }); }
}
/** A tall window of three lights, the middle one wider and higher, set on a surface at `o`. `breaks` are the heights of its crossbars. */
function triple(w, u, z0, top, o, breaks) {
  face = w.n;
  const mid = 0.52, side = 0.27, gap = 0.15, T = 0.13;
  const light = (c, half, peak) => {
    const spring = peak - half, n = 12, arc = Array.from({ length: n + 1 }, (_, i) => { const a = PI - (i / n) * PI; return [c + half * cos(a), spring + half * sin(a)]; }), P = (q, d) => w.p(q[0], q[1], o + d);
    k.quad(GLASS, P([c - half, z0], 0.03), P([c + half, z0], 0.03), P([c + half, spring], 0.03), P([c - half, spring], 0.03)); for (let i = 0; i < n; i++) k.tri(GLASS, P([c, spring], 0.03), P(arc[i + 1], 0.03), P(arc[i], 0.03));
    // Its frame and the molding over it.
    const wide = (q, d) => { const e = (v) => [c + (v[0] - c) * ((half + q) / half), spring + (v[1] - spring) * ((half + q) / half)]; for (let i = 0; i < n; i++) { const [a, b, f, g] = [arc[i], arc[i + 1], e(arc[i + 1]), e(arc[i])]; k.quad(FRAME, P(a, d), P(b, d), P(f, d), P(g, d)); k.quad(FRAME, P(g, d), P(f, d), P(f, 0), P(g, 0)); k.quad(FRAME, P(b, d), P(a, d), P(a, 0.03), P(b, 0.03)); } }; wide(T, 0.16);
    const many = half > 0.4 ? 4 : 2; for (let i = 1; i < many; i++) { const x = c - half + (2 * half * i) / many; k.bar(FRAME, w.p(x, z0, o + 0.05), w.p(x, spring + sqrt(max(0, half ** 2 - (x - c) ** 2)), o + 0.05), 0.028); }
    for (let z = z0 + 0.52; z < spring + 0.1; z += 0.52) k.bar(FRAME, w.p(c - half, z, o + 0.05), w.p(c + half, z, o + 0.05), 0.028);
  };
  light(u, mid, top); for (const s of [-1, 1]) light(u + s * (mid + gap + side), side, top - 0.42);
  for (const s of [-1, 1]) { const a = u + s * (mid + gap / 2); w.block(FRAME, a - gap / 2, a + gap / 2, z0, top - 0.6, o + 0.17, { back: o }); const b = u + s * (mid + gap + 2 * side + T / 2); w.block(FRAME, b - T / 2, b + T / 2, z0, top - 0.68, o + 0.17, { back: o }); }
  const W = mid + gap + 2 * side + T; for (const z of breaks) w.block(FRAME, u - W, u + W, z - 0.11, z + 0.11, o + 0.2, { back: o }); w.block(TRIM, u - W - 0.12, u + W + 0.12, z0 - 0.2, z0, o + 0.26, { back: o });
}
/** A buttress in three levels. Each one ends in a slope that meets the wall. */
function buttress(W, t, half = 0.4, { base = true } = {}) {
  const [b, l, u] = W, B = b.at(t), L = l.at(t), U = u.at(t);
  if (base) { b.block(WALL, B - half - 0.06, B + half + 0.06, LOW, Z1 - 0.15, 0.78, { back: -0.1 }); b.block(TRIM, B - half - 0.1, B + half + 0.1, Z1 - 0.15, Z1 + 0.02, 0.86, { back: -0.1 }); b.block(TRIM, B - half - 0.1, B + half + 0.1, Z1 + 0.02, Z1 + 0.75, 0.86, { lean: 0.48, back: -0.1 }); }
  l.block(WALL, L - half, L + half, Z1, Z2 - 0.45, 0.76, { back: -0.1 }); l.block(TRIM, L - half - 0.05, L + half + 0.05, Z2 - 0.45, Z2 - 0.28, 0.84, { back: -0.1 }); l.block(TRIM, L - half - 0.05, L + half + 0.05, Z2 - 0.28, Z2 + 0.95, 0.84, { lean: 0.72, back: -0.5 });
  u.block(WALL, U - half, U + half, Z2, Z3 - 1.55, 0.52, { back: -0.1 }); u.block(TRIM, U - half - 0.04, U + half + 0.04, Z3 - 1.55, Z3 - 1.42, 0.58, { back: -0.1 }); u.block(TRIM, U - half - 0.04, U + half + 0.04, Z3 - 1.42, Z3 + 0.1, 0.58, { lean: 0.54, back: -0.1 });
}
/** Battlements between the piers: a step up beside each pier and a notch between. */
function battlements(w, piers, { half = 0.42, from = 0, to = w.long } = {}) {
  const F = 0.06, B = -0.46; solid(w, WALL, from, to, TOP - 0.15, NOTCH, F, B); cap(w, from, to, NOTCH, F, B, 0.12);
  for (const t of piers) { solid(w, WALL, t - half, t + half, NOTCH - 0.6, PIER - 0.3, F + 0.14, B - 0.12); solid(w, TRIM, t - half - 0.12, t + half + 0.12, PIER - 0.3, PIER - 0.06, F + 0.27, B - 0.25); solid(w, TRIM, t - half - 0.02, t + half + 0.02, PIER - 0.06, PIER + 0.16, F + 0.16, B - 0.14); }
  for (let i = 0; i + 1 < piers.length; i++) { const a = piers[i] + half, b = piers[i + 1] - half, L = b - a; if (L < 1) continue; const m = L > 2 ? L * 0.33 : L * 0.3; for (const [c, d] of [[a, a + m], [b - m, b]]) { solid(w, WALL, c, d, NOTCH - 0.2, MERLON - 0.12, F, B); cap(w, c, d, MERLON - 0.12, F, B, 0.14); } }
}
/** Walls around an outline, in three levels that step in, with their ledges. `edges[i]` gives what side `i` has, or null when it is hidden. */
function mass(ring, edges) {
  const n = ring.length, R = [k.inset(ring, -BASE), k.inset(ring, -LOWER), ring];
  for (let i = 0; i < n; i++) {
    const e = edges[i]; if (!e) continue; const j = (i + 1) % n, d0 = ring[i], L = hypot(ring[j][0] - d0[0], ring[j][1] - d0[1]);
    const W = [[0, LOW, Z1 + 0.05], [1, Z1, Z2 + 0.1], [2, Z2, TOP]].map(([q, a, b]) => { const w = k.wall(WALL, R[q][i], R[q][j], a, b), s = (d0[0] - R[q][i][0]) * w.d[0] + (d0[1] - R[q][i][1]) * w.d[1]; w.at = (t) => t + s; return w; });
    for (const [t, kind] of e.bays ?? []) {
      const [b, l, u] = W; if (kind === "none") continue;
      if (e.cellar !== false && kind !== "door") arched(b, b.at(t), G + 0.25, 2.95, 1, { rows: 3, out: 0.08 });
      if (kind === "tall") arched(l, l.at(t), 5.35, 12.25, 1, { rows: 11, transom: 8.35 }); else { round12(l, l.at(t), 11.5); if (kind === "door") door(l, l.at(t), 4.72, 8.75, 1.86); else arched(l, l.at(t), 5.3, 9.3, 1.24); }
      arched(u, u.at(t), 14.65, 17.95, kind === "tall" ? 1.06 : 1.24, { rows: 5 }); round12(u, u.at(t), 20.85, kind === "tall" ? 0.52 : 0.6);
    }
    e.more?.(W, L); for (const w of W) w.done(); for (const t of e.butts ?? []) buttress(W, t); e.after?.(W, L);
    if (e.top !== false) battlements(W[2], e.piers ?? [0.42, L - 0.42]);
  }
  // Ledges run around the whole outline. Where a side is hidden they are inside the next block.
  k.molding(TRIM, ring, [[BASE, Z1 - 0.15], [BASE + 0.12, Z1 - 0.08], [BASE + 0.12, Z1 + 0.12], [LOWER, Z1 + 0.6]]); k.molding(TRIM, ring, [[LOWER, Z2 - 0.1], [LOWER + 0.16, Z2 + 0.02], [LOWER + 0.16, Z2 + 0.24], [0, Z2 + 0.74]]);
  k.molding(TRIM, ring, [[0, Z3], [0.1, Z3 + 0.06], [0.1, Z3 + 0.26], [0.2, Z3 + 0.34], [0.52, Z3 + 0.62], [0.66, Z3 + 0.68], [0.66, Z3 + 0.88], [0.06, TOP + 0.02]]);
}

// ---- The long body ----

const S = CY - 13.4, N = CY + 13.4, E = 23.55, W0 = -16.6, T = 15.2;
const body = [[W0, S], [T, S], [T + 1.8, S - 1.8], [E - 1.8, S - 1.8], [E, S], [E, N], [E - 1.8, N + 1.8], [T + 1.8, N + 1.8], [T, N], [W0, N]];
{
  // Eight bays on each long side. The buttresses between them go up through the battlements.
  const step = 3.83, first = -14.8 - W0, posts = Array.from({ length: 8 }, (_, i) => first + i * step), bays = Array.from({ length: 8 }, (_, i) => [min(first + (i + 0.5) * step, 30.45), "side"]), L = T - W0, flip = (a) => a.map((v) => (Array.isArray(v) ? [L - v[0], v[1]] : L - v)).reverse();
  const f = E - 1.8 - T - 1.8, turret = { bays: [[f / 2, "tall"]], butts: [0.42, f - 0.42], piers: [0.42, f - 0.42] }, chamfer = { piers: [], after() {} }, half = N - S, m = half / 2;
  const front = { bays: [[m - 12, "tall"], [m - 6.73, "door"], [m + 6.73, "door"], [m + 12, "tall"]], butts: [m - 10.6, m + 10.6, m - 13.2, m + 13.2], top: false, after([, , u]) {
    // The battlements stop short of the tower, where the wall rises to it in a slope.
    const F = 0.06, B = -0.46; for (const s of [-1, 1]) { const at = (v) => m + s * v, span = (a, b) => (s < 0 ? [at(b), at(a)] : [at(a), at(b)]), [a, b] = span(5, 8.7); solid(u, WALL, a, b, TOP - 0.15, s < 0 ? [24.0, 24.62] : [24.62, 24.0], F, B); solid(u, TRIM, a, b, 23.9, s < 0 ? [24.16, 24.78] : [24.78, 24.16], F + 0.08, B - 0.08); }
    for (const s of [-1, 1]) { const w = u, list = s < 0 ? [m - 13.2, m - 10.6] : [m + 10.6, m + 13.2]; battlements(w, list, { from: s < 0 ? 0 : m + 8.7, to: s < 0 ? m - 8.7 : w.long }); const c = m + s * 9.75; solid(w, WALL, c - 0.42, c + 0.42, NOTCH - 0.2, MERLON - 0.12, F, B); cap(w, c - 0.42, c + 0.42, MERLON - 0.12, F, B); }
  } };
  mass(body, [{ bays, butts: posts, piers: posts }, chamfer, turret, chamfer, front, chamfer, turret, chamfer, { bays: flip(bays), butts: flip(posts), piers: flip(posts), cellar: false }, { bays: [], piers: Array.from({ length: 8 }, (_, i) => 0.5 + (i * (half - 1)) / 7) }]);
  // The low roof between the battlements.
  const x0 = W0 + 0.4, x1 = E - 0.4, r = 24.68; k.quad(ROOF, [x0, S + 0.4, 23.35], [x1, S + 0.4, 23.35], [x1, CY, r], [x0, CY, r]); k.quad(ROOF, [x1, N - 0.4, 23.35], [x0, N - 0.4, 23.35], [x0, CY, r], [x1, CY, r]); for (const [x, s] of [[x0, -1], [x1, 1]]) { const p = [[x, S + 0.4, 23.35], [x, N - 0.4, 23.35], [x, CY, r]]; k.tri(ROOF, ...(s > 0 ? p : p.reverse())); }
  for (const s of [-1, 1]) { const y = s < 0 ? S : N; k.flat(ROOF, s < 0 ? [[T, y + 0.5], [T + 1.8, y - 1.5], [E - 1.8, y - 1.5], [E - 0.4, y + 0.5]] : [[E - 0.4, y - 0.5], [E - 1.8, y + 1.5], [T + 1.8, y + 1.5], [T, y - 0.5]], 23.36); }
}

// ---- The new wing at the west end ----

// It is newer than the scan. The aerial photo of 2024 shows its length, and that its roof lies about a meter lower than the battlements.
blocks(k, { wall: PLAIN, roof: ROOF, low: LOW, cuts: [[W0 - 1], []], open: (x) => x < W0 - 0.01 }, [[-28.8, S + 1.35, W0, N - 1.35, 23.6]]);

// ---- The tower ----

const TX = 19.95, TH = 5.12, X1 = 25.05, X0 = 2 * TX - X1;
{
  const ring = [[E - 1, CY - TH], [X1, CY - TH], [X1, CY + TH], [E - 1, CY + TH]], m = TH;
  mass(ring, [{ top: false }, { top: false, butts: [m - 4.05, m + 4.05], more([b, l, u]) {
    // Below: a wide door under a flat arch. Over it a square panel, and a round one above, each with a tall window of three lights.
    b.window(b.at(m), G - 0.1, 2.65, 3.3, { arch: "round", rise: 0.28, deep: 0.55, glass: "metal #565c5d", frame: FRAME, jamb: WALL, bars: 2, bar: 0.12, hood: 0.1, hoodOf: TRIM, hoodWide: 0.2 });
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) for (const e of [-1, 1]) k.bar(FRAME, b.p(b.at(m) + s * 0.82 - e * 0.66, 0.8 + i * 0.3, -0.47), b.p(b.at(m) + s * 0.82 + e * 0.66, 1.1 + i * 0.3, -0.47), 0.035);
    l.window(l.at(m), 5.1, 13, 5.2, { deep: 0.34, glass: WALL, frame: WALL, jamb: SHADE, bars: 1, bar: 0.02 }); triple(l, l.at(m), 5.35, 12.35, -0.34, [8.05, 10.25]);
    u.window(u.at(m), 14.5, 18.95, 5.2, { arch: "round", deep: 0.34, glass: WALL, frame: WALL, jamb: SHADE, bars: 1, bar: 0.02, parts: 28 }); triple(u, u.at(m), 14.8, 21.15, -0.34, [17.6]);
  } }, { top: false }, null]);
  // The square part over the roof: three blind arches on each side.
  const q = TH - 0.1, sq = rect(TX, CY, 2 * (X1 - TX - 0.1), 2 * q); for (let i = 0; i < 4; i++) {
    const w = k.wall(WALL, sq[i], sq[(i + 1) % 4], 22.6, 28.3), c = w.long / 2, front = i === 1;
    for (const s of [-1, 0, 1]) w.window(c + s * 3.05, 23.45, 26.45, 1.86, { arch: "round", deep: 0.24, glass: WALL, frame: WALL, jamb: SHADE, bars: 1, bar: 0.02, parts: 16 }); w.done();
    if (!front) continue;
    // The round window and the carved words of the east side.
    const o = -0.215; const n = 20, C = (r, j, d) => w.p(c + r * cos((j / n) * TAU), 26.5 + r * sin((j / n) * TAU), d); for (let j = 0; j < n; j++) { k.tri(PORT, w.p(c, 26.5, o), C(0.36, j, o), C(0.36, j + 1, o)); k.quad(TRIM, C(0.36, j, o + 0.05), C(0.43, j, o + 0.05), C(0.43, j + 1, o + 0.05), C(0.36, j + 1, o + 0.05)); }
    for (const v of [-0.12, 0.12]) k.bar(TRIM, w.p(c + v, 26.18, o + 0.03), w.p(c + v * 1.2, 26.8, o + 0.03), 0.035); k.bar(TRIM, w.p(c, 26.15, o + 0.03), w.p(c, 26.85, o + 0.03), 0.03);
    const words = "HOLINESS TO THE LORD", r = 0.58; [...words].forEach((ch, j) => { if (ch === " ") return; const a = PI * (1.06 - (1.12 * (j + 0.5)) / words.length); text(k, LETTER, ch, 0.17, (e, z) => w.p(c + (r + z) * cos(a) + e * sin(a), 26.5 + (r + z) * sin(a) - e * cos(a), o)); });
    for (const [s, h, z] of [["THE", 0.17, 25.7], ["HOUSE", 0.27, 25.33], ["OF THE", 0.17, 25.08], ["LORD", 0.27, 24.72], ["ERECTED BY", 0.11, 24.46], ["THE CHURCH OF", 0.11, 24.3], ["JESUS CHRIST", 0.11, 24.14], ["OF LATTER-DAY", 0.11, 23.98], ["SAINTS", 0.11, 23.82], ["1871", 0.22, 23.52]]) text(k, LETTER, s, h, (e, y) => w.p(c + e, z + y, o));
  }
  const base = rect(TX, CY, 2 * (X1 - TX - 0.1), 2 * q); k.molding(TRIM, base, [[0, 27.75], [0.08, 27.82], [0.08, 27.98], [0.2, 28.06], [0.48, 28.34], [0.58, 28.38], [0.58, 28.62], [0.5, 28.7], [-0.5, 28.78]]); k.prism(ROOF, rect(TX, CY, 9.6, 9.6), 28.4, 28.79);
  // The railing: posts, and a row of rings between two rails.
  const rail = rect(TX, CY, 2 * (X1 - TX) - 0.5, 2 * TH - 0.5); for (let i = 0; i < 4; i++) {
    const w = k.wall(TRIM, rail[i], rail[(i + 1) % 4], 28.75, 30), L = w.long, posts = [0, L / 3, (2 * L) / 3, L]; solid(w, TRIM, 0, L, 28.74, 28.98, 0.13, -0.13); solid(w, TRIM, 0, L, 29.78, 29.98, 0.15, -0.15);
    for (const [j, u] of posts.entries()) { if (j === 3) continue; solid(w, TRIM, u - 0.26, u + 0.26, 28.74, 30.08, 0.26, -0.26); solid(w, TRIM, u - 0.32, u + 0.32, 30.08, 30.24, 0.32, -0.32); }
    for (let j = 0; j < 3; j++) { const a = posts[j] + 0.26, b = posts[j + 1] - 0.26, many = 4, st = (b - a) / many; for (let q = 0; q < many; q++) { const c = a + (q + 0.5) * st, r = 0.4; for (let v = 0; v < 14; v++) { const [e, f] = [v, v + 1].map((t) => (t / 14) * TAU); k.bar(TRIM, w.p(c + r * cos(e), 29.38 + r * sin(e), 0), w.p(c + r * cos(f), 29.38 + r * sin(f), 0), 0.11, 0.12); } if (q) solid(w, TRIM, a + q * st - 0.05, a + q * st + 0.05, 29.3, 29.46, 0.06, -0.06); } }
  }
}
/** An eight-sided ring whose flat sides are `a` meters from the middle. */
const oct = (a) => gon(TX, CY, a / cos(PI / 8), 8);
/** Its eight walls. `f(w, i)` puts something on each. */
const sides = (a, low, high, f, m = WALL) => { const r = oct(a); for (let i = 0; i < 8; i++) { const w = k.wall(m, r[i], r[(i + 1) % 8], low, high); f(w, i); } };
{
  // The lower octagon: posts at its corners, three narrow panels on each side with a round opening in each.
  sides(2.98, 28.7, 35.6, (w) => {
    const L = w.long, c = L / 2; for (const s of [-1, 0, 1]) w.rose(c + s * 0.53, 32, 0.17, { deep: 0.3, glass: PORT, frame: TRIM, spokes: 0, hood: 0, bar: 0.03, n: 14 }); w.done(); for (const s of [-1, 0, 1]) for (let j = 0; j < 14; j++) { const C = (r, q, o) => w.p(c + s * 0.53 + r * cos((q / 14) * TAU), 32 + r * sin((q / 14) * TAU), o); k.quad(TRIM, C(0.17, j, 0.02), C(0.26, j, 0.08), C(0.26, j + 1, 0.08), C(0.17, j + 1, 0.02)); }
    for (const u of [0.17, L - 0.17]) { w.block(TRIM, u - 0.2, u + 0.2, 28.7, 34.35, 0.17); w.block(TRIM, u - 0.25, u + 0.25, 34.35, 34.6, 0.25); w.block(TRIM, u - 0.24, u + 0.24, 28.7, 29.2, 0.22); }
    for (const s of [-1.5, -0.5, 0.5, 1.5]) w.block(TRIM, c + s * 0.53 - 0.055, c + s * 0.53 + 0.055, 29.3, 34.35, 0.08); for (const [a, b] of [[29.2, 29.36], [31.5, 31.62], [32.38, 32.5], [34.2, 34.36]]) w.block(TRIM, c - 0.85, c + 0.85, a, b, 0.08);
  });
  const o = oct(2.98); k.molding(TRIM, o, [[0, 34.6], [0.2, 34.64], [0.2, 34.86], [0.3, 34.94], [0.3, 35.2], [0.55, 35.24], [0.82, 35.5], [0.92, 35.54], [0.92, 35.8], [1, 35.86], [1.03, 36.08], [0.98, 36.16], [-0.6, 36.4]]);
  sides(3.3, 34.9, 35.2, (w) => { const many = 13, st = w.long / many; for (let i = 0; i < many; i++) w.block(TRIM, (i + 0.25) * st, (i + 0.75) * st, 34.98, 35.2, 0.12); }); k.flat(ROOF, oct(2.6), 36.38);
  // A low railing with a ball on each corner.
  sides(3.45, 36.2, 37, (w) => { const L = w.long; solid(w, TRIM, 0, L, 36.2, 36.42, 0.09, -0.09); solid(w, TRIM, 0, L, 36.86, 36.98, 0.1, -0.1); for (let i = 0; i < 5; i++) { const c = 0.3 + ((L - 0.6) * (i + 0.5)) / 5; for (let v = 0; v < 8; v++) { const [e, f] = [v, v + 1].map((t) => (t / 8) * PI); k.bar(TRIM, w.p(c + 0.21 * cos(e), 36.44 + 0.3 * sin(e), 0), w.p(c + 0.21 * cos(f), 36.44 + 0.3 * sin(f), 0), 0.07); } } });
  for (const [x, y] of oct(3.45)) { k.box(TRIM, x, y, 0.42, 0.42, 36.18, 37.1); k.box(TRIM, x, y, 0.54, 0.54, 37.1, 37.2); k.lathe(TRIM, x, y, [[0.1, 37.2], [0.1, 37.28], ...Array.from({ length: 9 }, (_, i) => { const a = -1.2 + (i / 8) * 2.5; return [0.27 * cos(a), 37.54 + 0.27 * sin(a)]; }), [0.05, 37.86], [0.01, 37.95]], 14); }
  // The upper octagon: two slender arches on each side, and a band of stars and clovers.
  sides(1.86, 36.3, 41, (w, i) => {
    const L = w.long, c = L / 2; for (const s of [-1, 1]) w.window(c + s * 0.26, 36.9, 39.15, 0.4, { arch: "round", deep: 0.09, glass: WALL, frame: WALL, jamb: SHADE, bars: 1, bar: 0.02, parts: 10 }); w.done();
    for (const u of [0.12, L - 0.12]) { w.block(TRIM, u - 0.14, u + 0.14, 36.3, 39.55, 0.12); w.block(TRIM, u - 0.18, u + 0.18, 39.55, 39.75, 0.18); } w.block(TRIM, 0, L, 39.75, 39.86, 0.08);
    for (const [dx, dz] of [[0.075, 0], [-0.075, 0], [0, 0.075], [0, -0.075]]) for (let j = 0; j < 8; j++) { const [e, f] = [j, j + 1].map((t) => (t / 8) * TAU), P = (a) => w.p(c + dx + 0.07 * cos(a), 40.2 + dz + 0.07 * sin(a), 0.012); k.tri(PORT, w.p(c + dx, 40.2 + dz, 0.012), P(e), P(f)); }
    for (const s of [-1, 1]) { const P = (j) => { const a = PI / 2 + (j / 10) * TAU, r = j % 2 ? 0.05 : 0.13; return w.p(c + s * 0.42 + r * cos(a), 40.2 + r * sin(a), 0.03); }; for (let j = 0; j < 10; j++) k.tri("paint #cfccc4", w.p(c + s * 0.42, 40.2, 0.03), P(j), P(j + 1)); } void i;
  });
  k.molding(TRIM, oct(1.86), [[0, 40.5], [0.1, 40.54], [0.1, 40.7], [0.36, 40.98], [0.46, 41.02], [0.46, 41.26], [0.54, 41.32], [0.56, 41.52], [0.5, 41.6], [-0.2, 41.7]]);
  // The dark dome with its eight ribs, a small neck, the ball and the weather vane.
  const dome = [[2.02, 41.62], [2.02, 41.86], [1.92, 41.92], [1.9, 42.1], [1.86, 42.45], [1.74, 42.85], [1.52, 43.25], [1.2, 43.6], [0.82, 43.86], [0.5, 43.98]]; k.skin(DARK, dome.map(([a, z]) => [oct(a), z])); for (let i = 0; i < 8; i++) for (let j = 3; j + 1 < dome.length; j++) { const p = ([a, z]) => [...oct(a + 0.02)[i], z]; k.bar(DARK, p(dome[j]), p(dome[j + 1]), 0.08); }
  k.lathe(DARK, TX, CY, [[0.5, 43.9], [0.46, 44.2], [0.38, 44.5], [0.36, 44.62], [0.56, 44.72], [0.6, 44.8], [0.56, 44.9], [0.34, 44.96], [0.24, 45.04], ...Array.from({ length: 9 }, (_, i) => { const a = -1 + (i / 8) * 2.3; return [0.4 * cos(a), 45.4 + 0.4 * sin(a)]; }), [0.09, 45.82], [0.07, 47], [0.1, 47.04], [0.05, 47.12], [0.03, 47.95]], 20);
  const a = 0.5, V = (t, z, o = 0) => [TX + cos(a) * t - sin(a) * o, CY + sin(a) * t + cos(a) * o, z], plate = (...q) => { k.quad(DARK, ...q); k.quad(DARK, ...[...q].reverse()); };
  k.bar(DARK, V(-1.3, 47.2), V(1.3, 47.2), 0.055); plate(V(1.2, 47.06), V(1.62, 47.2), V(1.62, 47.2), V(1.2, 47.34)); plate(V(-1.45, 47), V(-0.55, 47.1), V(-0.55, 47.3), V(-1.45, 47.4)); plate(V(-0.13, 47.9), V(0.13, 47.9), V(0.03, 48.2), V(-0.03, 48.2));
}

// ---- The annex to the north, finished in 2023 ----

// Plain walls and roofs, because the design is from after 1990. The outlines follow the public aerial photo of June 2024, and the heights the length of the shadows in those of 2021 and 2024.
blocks(k, { wall: PLAIN, roof: ROOF, low: LOW }, [[-38, 20, -16.8, 66, 6.45], [-46.2, 48.2, -37.6, 59.4, 5.2], [-4.2, 24, 15.2, 66, 6.45], [-16.8, 12.5, 6.6, 24.2, 6.4], [-28.4, 65.4, -17, 69.4, 6.95], [-4.4, 65.4, 6.8, 69.4, 6.95], [-17.2, 16.4, -3.8, 70, 9.3], [-19.6, 69, -1.8, 73.2, 7.6], [-14.7, 68, -6.7, 74.6, 11.2]]);

// ---- The two flights of stairs to the east doors ----

{
  const count = 22, z = 4.66, rise = (z - G + 0.1) / count, run = 0.315, x0 = E + LOWER, land = 1.3;
  for (const s of [-1, 1]) {
    const y = CY + s * 6.73, foot = x0 + land + count * run, half = 1.3; k.box(STEP, x0 + land / 2 - 0.2, y, land + 0.4, 2 * half, G - 1, z); k.steps(STEP, x0 + land, y, 2 * half, count, 0, { rise, run, low: G - 0.1 });
    for (const e of [-1, 1]) {
      // A white wall beside the steps, which ends in a curl at a round post.
      const a = y + e * half, b = y + e * (half + 0.42), [lo, hi] = [min(a, b), max(a, b)], line = [[x0 - 0.2, z + 0.62], [x0 + land - 0.1, z + 0.62], [foot - 1, G + 1.4], [foot - 0.35, G + 1.05], [foot + 0.35, G + 0.95]];
      for (let i = 0; i + 1 < line.length; i++) { const [p, q] = [line[i], line[i + 1]]; for (const [m, d, u, t] of [[WALL, 0, null, 0], [TRIM, 0.08, -0.02, 0.15]]) { const f = lo - d, g = hi + d, low = (v) => (u === null ? LOW : v[1] + u), top = (v) => v[1] + t; k.quad(m, [p[0], f, low(p)], [q[0], f, low(q)], [q[0], f, top(q)], [p[0], f, top(p)]); k.quad(m, [q[0], g, low(q)], [p[0], g, low(p)], [p[0], g, top(p)], [q[0], g, top(q)]); k.quad(m, [p[0], f, top(p)], [q[0], f, top(q)], [q[0], g, top(q)], [p[0], g, top(p)]); if (i === line.length - 2) k.quad(m, [q[0], f, low(q)], [q[0], g, low(q)], [q[0], g, top(q)], [q[0], f, top(q)]); } }
      const c = (lo + hi) / 2; k.lathe(TRIM, foot + 0.65, c, [[0.46, LOW + 3], [0.46, G + 0.3], [0.4, G + 0.36], [0.4, G + 1.55], [0.47, G + 1.6], [0.47, G + 1.76], [0.38, G + 1.8], [0.36, G + 1.95], [0.41, G + 1.99], [0.4, G + 2.1], [0.3, G + 2.3], [0.12, G + 2.42], [0.01, G + 2.45]], 24);
    }
  }
}

void [abs, round];
const up = existsSync(new URL("../../../places/us/st-george/scene.json", import.meta.url)) ? lift() : 0; console.log(`The scan's zero lies ${up.toFixed(2)} m over the land at the model's spot.`);
for (const p of k.s.sets.values()) for (let i = 1; i < p.length; i += 3) p[i] += up;
k.save(out);

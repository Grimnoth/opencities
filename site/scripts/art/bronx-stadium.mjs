// Yankee Stadium in the Bronx: the bowl of seats, the canopy with its white frieze, the pale stone outside with tall arches, and the ball field.
// Every height is measured in the public domain USGS 3DEP laser scan, and the outline is OpenStreetMap's (bronx-stadium.json). The field's plan is the public domain USDA NAIP aerial photo's.
// The arches' number and size, the frieze's pattern and the colors are estimated. Signs, words and logos are left out. The real field lies below the street, and is drawn at street level here because the map's ground would hide it.
//   node site/scripts/art/bronx-stadium.mjs OUT.glb
import { readFileSync } from "node:fs";
import { inside, kit, rect } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { PI, abs, cos, sin, hypot, max, min, round } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/bronx-stadium.mjs OUT.glb");
const { middle: C, first, step, ring, heights } = JSON.parse(readFileSync(new URL("./bronx-stadium.json", import.meta.url), "utf8"));
const k = kit(), N = heights.length, STREET = 80;
const GRASS = "dull #4f7a3a", DIRT = "dull #a9764f", SEAT = ["paint #2f4066", "paint #35486f"], DECK = "concrete #b9b6ae", TOP = "paint #dcdcd8", STONE = "stone #d9cfbb", TRIM = "stone #e6dfcf", DARK = "glass #35424f", WHITE = "paint #f1f1ee", UNDER = "paint #4a566e", STEEL = "metal #9aa0a6";

// ---- The measured bowl ----
/** How far the outline is from the middle, on each line. */
const edge = Array.from({ length: N }, (_, a) => { const t = (a / N) * 2 * PI, d = [cos(t), sin(t)]; let far = 0; ring.forEach(([x, y], i) => { const [u, v] = ring[(i + 1) % ring.length], e = [u - x, v - y], q = d[0] * e[1] - d[1] * e[0]; if (Math.abs(q) < 1e-9) return; const w = [x - C[0], y - C[1]], r = (w[0] * e[1] - w[1] * e[0]) / q, s = (w[0] * d[1] - w[1] * d[0]) / q; if (r > 0 && s >= 0 && s <= 1) far = max(far, r); }); return far; });
const raw = (a, i) => { const list = [-1, 0, 1].map((d) => heights[(a + d + N) % N][i]).filter((v) => v !== null).sort((p, q) => p - q); return list.length ? list[list.length >> 1] : null; };
/** Above the street. What lies below it is squeezed into the first 4 m, so the field shows. */
const up = (v) => (v > 120 ? (v - STREET) / 10 : 0.15 + (max(0, v - 57) / 63) * 3.85);
const spot = (a, r, z) => [C[0] + r * cos((a / N) * 2 * PI), C[1] + r * sin((a / N) * 2 * PI), z];
const lines = Array.from({ length: N }, (_, a) => {
  const line = []; let last = 45; for (let i = 0; i < heights[a].length; i++) { const r = first + i * step; if (r > edge[a] - 0.8) break; last = raw(a, i) ?? last; line.push([r, last]); }
  const on = (v, from = 0) => line.find(([r, h]) => r >= from && h > v)?.[0], field = on(57) ?? line.at(-1)[0], roof = line.filter(([, v]) => v > 405).map(([r]) => r);
  return { line, field, stand: roof.length > 2, low: on(120, field), high: on(240, field), roof: roof[0], back: roof.at(-1), wall: on(285, field) };
});
/** Evens out one of the distances around the bowl, over the lines that have it, so rows of seats run smoothly. */
function even(key, has) { const was = lines.map((l) => (has(l) ? l[key] : null)); lines.forEach((l, a) => { if (was[a] === null) return; const near = [-3, -2, -1, 0, 1, 2, 3].map((d) => was[(a + d + N) % N]).filter((v) => v != null).sort((p, q) => p - q); l[key] = near[near.length >> 1]; }); const mid = lines.map((l) => l[key]); lines.forEach((l, a) => { if (was[a] === null) return; const near = [-1, 0, 1].map((d) => (was[(a + d + N) % N] == null ? null : mid[(a + d + N) % N])).filter((v) => v != null); l[key] = near.reduce((p, q) => p + q, 0) / near.length; }); }
// A gap of a line or two in the canopy is a hole in the scan.
lines.forEach((l, a) => { const n = [-2, -1, 1, 2].filter((d) => lines[(a + d + N) % N].stand).length; if (!l.stand && n === 4) { const [p, q] = [lines[(a - 1 + N) % N], lines[(a + 1) % N]]; for (const k of ["low", "high", "roof", "back"]) l[k] = (p[k] + q[k]) / 2; l.stand = true; } });
even("field", () => true); for (const key of ["low", "high", "roof", "back"]) even(key, (l) => l.stand);
/** The stand from the field out, as [distance, height, what it is]: each piece reaches from the one before. The levels are the middle of the measured ones. */
const FRONT = 38.6, tiers = (l, a) => { const o = edge[a] - 0.4; return [[l.field, 0.2], [l.field, 1.4, DECK], [l.low, 5.2, "seats"], [l.low, 6, DECK], [l.high, 7.8, "seats"], [l.high, 19, DECK], [l.roof + 2.5, 25.6, "seats"], [l.roof + 2.5, 36.4, UNDER], [l.roof, 36.4, UNDER], [l.roof, FRONT, WHITE], [l.back, 36.4, TOP], [l.back, 27.2, DECK], [(l.back + o) / 2, 27.2, TOP], [(l.back + o) / 2, 23.2, DECK], [o, 23.2, TOP]]; };
/** Past the ends of the stand: the bleachers and the low decks behind them, from the heights around each spot. */
const COLS = 14, low = lines.map((l, a) => Array.from({ length: COLS + 1 }, (_, j) => { const near = []; for (let d = -3; d <= 3; d++) { const b = (a + d + N) % N, m = lines[b]; if (m.stand) continue; const end = m.line.at(-1)[0], r = m.field + ((end - m.field) * j) / COLS; for (const e of [-1, 0, 1]) near.push(m.line[min(m.line.length - 1, max(0, round((r - first) / step) + e))][1]); } near.sort((p, q) => p - q); return near.length ? min(13, up(near[near.length >> 1])) : 8; }));
const rows = (m, a, p, q) => { // Rows of seats as real steps.
  const n = max(1, round(hypot(p[0][0] - p[1][0], 0) / 1.7)); for (let i = 0; i < n; i++) { const g = ([x, y], t) => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t], [p0, p1, q0, q1] = [g(p, i / n), g(p, (i + 1) / n), g(q, i / n), g(q, (i + 1) / n)]; k.quad(DECK, spot(a, p0[0], p0[1]), spot(a, p0[0], p1[1]), spot(a + 1, q0[0], q1[1]), spot(a + 1, q0[0], q0[1])); k.quad(m[i % 2], spot(a, p0[0], p1[1]), spot(a, p1[0], p1[1]), spot(a + 1, q1[0], q1[1]), spot(a + 1, q0[0], q1[1])); }
};
for (let a = 0; a < N; a++) {
  const b = (a + 1) % N, [l, m] = [lines[a], lines[b]];
  if (l.stand && m.stand) { const [p, q] = [tiers(l, a), tiers(m, b)]; for (let j = 1; j < p.length; j++) { if (p[j][2] === "seats") { if (a % 4 === 3) rows([DECK, DECK], a + 0.86, [p[j - 1], p[j]].map((v) => [v[0], v[1] + 0.02]), [q[j - 1], q[j]].map((v) => [v[0], v[1] + 0.02])); rows(SEAT, a, [p[j - 1], p[j]], [q[j - 1], q[j]]); } else k.quad(p[j][2], spot(a, p[j - 1][0], p[j - 1][1]), spot(a, p[j][0], p[j][1]), spot(a + 1, q[j][0], q[j][1]), spot(a + 1, q[j - 1][0], q[j - 1][1])); } continue; }
  const at = (c, j, e) => { const L = lines[c], end = edge[c] - 0.4; return spot(e, L.field + ((end - L.field) * j) / COLS, low[c][j]); };
  for (let j = 0; j < COLS; j++) k.quad(j < 6 ? SEAT[(j >> 1) % 2] : DECK, at(a, j, a), at(a, j + 1, a), at(b, j + 1, a + 1), at(b, j, a + 1));
  k.quad(DECK, spot(a, l.field, 0.2), at(a, 0, a), at(b, 0, a + 1), spot(a + 1, m.field, 0.2));
  // The stand's two ends.
  if (l.stand !== m.stand) { const [c, e] = l.stand ? [a, a] : [b, a + 1], T = tiers(lines[c], c), at0 = (p) => spot(e, p[0], p[1]), foot = (p) => spot(e, p[0], 0); for (let j = 1; j < T.length; j++) if (T[j][0] !== T[j - 1][0] && T[j][2] !== UNDER) for (const flip of [0, 1]) { const Q = [foot(T[j - 1]), foot(T[j]), at0(T[j]), at0(T[j - 1])]; k.quad(DECK, ...(flip ? Q.reverse() : Q)); } }
}
// The scoreboard behind center field: its place and height are the scan's.
const board = lines.map((l, a) => ({ a, l })).filter(({ l, a }) => !l.stand && l.wall && a / N < 0.16);
if (board.length > 3) { const mid = board[board.length >> 1], r = mid.l.wall, t = (mid.a / N) * 360; const [x, y] = spot(mid.a, r, 0); k.box("paint #3a4352", x, y, 3, 48, 10, 27, t); k.box("lamp #3c4c60", x - 1.7 * cos((t * PI) / 180), y - 1.7 * sin((t * PI) / 180), 0.2, 31, 12, 25.5, t); }

// ---- The frieze, along the canopy's front ----
for (let a = 0; a < N; a++) {
  const b = (a + 1) % N; if (!lines[a].stand || !lines[b].stand) continue;
  const [p, q] = [lines[a].roof, lines[b].roof], z = FRONT, foot = 34.4, A = (t, h) => spot(a + t, p + (q - p) * t - 0.25, h), both = (...c) => { k.quad(WHITE, ...c); k.quad(WHITE, ...c.reverse()); };
  both(A(0, z - 1.4), A(0, z), A(1, z), A(1, z - 1.4));
  for (const s of [0, 0.5]) for (let i = 0; i < 8; i++) { const e = (n) => { const x = (n / 8) * 2 - 1; return z - 1.4 - (z - 1.4 - foot) * x * x * abs(x); }, [t, u] = [s + i / 16, s + (i + 1) / 16]; both(A(t, e(i)), A(t, z - 1.4), A(u, z - 1.4), A(u, e(i + 1))); }
}

// ---- The outside ----
const turn = ring.reduce((t, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return t + x * v - u * y; }, 0) > 0 ? ring : [...ring].reverse();
const topAt = (x, y) => { const a = round((((Math.atan2(y - C[1], x - C[0]) / (2 * PI)) * N) + N) % N) % N; return lines[a].stand ? 23.6 : max(9, low[a][COLS]); };
turn.forEach((a, i) => {
  const b = turn[(i + 1) % turn.length], long = hypot(b[0] - a[0], b[1] - a[1]); if (long < 0.5) return;
  const high = topAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), w = k.wall(STONE, a, b, 0, high), bays = Math.floor(long / 7.2);
  for (let n = 0; n < bays; n++) {
    const u = ((n + 0.5) * long) / bays;
    if (high > 17) { w.window(u, 1, 11, 4.2, { arch: "round", deep: 0.8, glass: DARK, frame: TRIM, bars: 2, rows: 4, parts: 8 }); if (high > 20) w.window(u, 16.2, 18.4, 3.6, { deep: 0.4, glass: DARK, frame: TRIM, bars: 3 }); }
    else w.window(u, 1, 5.5, 4, { deep: 0.5, glass: DARK, frame: TRIM, bars: 2, rows: 2 });
  }
  w.done(); w.block(TRIM, 0, long, high - 1, high, 0.45); if (high > 17) w.block(TRIM, 0, long, 14.4, 15, 0.3);
});

// ---- The field ----
const F = Array.from({ length: N }, (_, a) => spot(a, lines[a].field, 0).slice(0, 2)), G = F.map(([x, y]) => { const d = hypot(x - C[0], y - C[1]), s = (d - 4.6) / d; return [C[0] + (x - C[0]) * s, C[1] + (y - C[1]) * s]; });
k.flat(DIRT, F, 0.16); k.flat(GRASS, G, 0.2);
// The mound stands 18.4 m from home plate, on the line to center field.
const D = (15 * PI) / 180, home = [-37.4, -12.8], go = (along, left) => [home[0] + along * cos(D) - left * sin(D), home[1] + along * sin(D) + left * cos(D)], disc = (c, r, z, m, n = 28) => k.flat(m, Array.from({ length: n }, (_, i) => [c[0] + r * cos((i / n) * 2 * PI), c[1] + r * sin((i / n) * 2 * PI)]), z);
const arc = [go(-1, 0)]; for (let i = 0; i <= 24; i++) { const t = -PI / 2.02 + (i / 24) * (PI / 1.01), q = [18.4 + 29 * cos(t), 29 * sin(t)]; arc.push(go(...q)); }
k.flat(DIRT, arc, 0.24); k.flat(GRASS, rect(...go(19.4, 0), 23.4, 23.4, 15 + 45), 0.28);
disc(home, 4, 0.31, DIRT); disc(go(18.4, 0), 2.75, 0.34, DIRT); k.box(WHITE, ...go(18.4, 0), 0.15, 0.6, 0.34, 0.42, 15);
for (const [x, y] of [[19.4, 19.4], [38.8, 0], [19.4, -19.4]]) k.box(WHITE, ...go(x, y), 0.45, 0.45, 0.24, 0.4, 60);
for (const s of [1, -1]) for (let r = 4; r < 92; r += 4) { const a = go(r * Math.SQRT1_2, s * r * Math.SQRT1_2), b = go((r + 4) * Math.SQRT1_2, s * (r + 4) * Math.SQRT1_2); if (inside(b, F)) k.bar(WHITE, [...a, 0.33], [...b, 0.33], 0.14, 0.04); }

// ---- Lights on the canopy ----
for (let a = 0; a < N; a += 3) if (lines[a].stand) { const [x, y] = spot(a, lines[a].roof + 2, 0); k.box(STEEL, x, y, 0.4, 0.4, 37.6, 40); k.box("lamp #f6f3e6", x, y, 0.6, 3.6, 39.4, 41, (a / N) * 360); }
k.save(out);

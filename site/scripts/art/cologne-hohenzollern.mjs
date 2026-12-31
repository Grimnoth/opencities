// The Hohenzollern Bridge, drawn by cologne.mjs.
// x is meters along the bridge toward the east bank, from the middle of its line on the map, v across it toward the north, and y above the deck.
// The three spans are published. The piers, the three parts and the paths come from OpenStreetMap. The height of the arches is measured in an openly licensed photo from the river, with the main span as its scale.
import { masonry, sides, box } from "./masonry.mjs";
import { mix } from "./tools.mjs";

const { PI, cos, max, min, round, sin } = Math;
const STEEL = "metal #6c7d6e", LIGHT = "metal #808f7f", THIN = "metal #617264", DECK = "concrete #77797a", LOCKS = ["paint #8a5148", "paint #7e6f62", "paint #8f7a4d", "paint #5f6770"], FENCE = "paint #5b6a60", SAND = "ashlar #9a8672", BRICK = "ashlar #7b5f52", CAP = "stone #a39784", LAMP = "lamp #ffe2b0", POLE = "metal #a3a8aa";
/** The deck's ends, the middles of the two river piers, and the published spans between them. */
export const LINE = { west: -190.5, piers: [-71.6, 96.8], east: 219.6 };
/** Meters from the deck down to the river at its mean level. */
export const DROP = 15.5;
/** The arches stand in pairs, one pair for each part of the bridge. */
const PAIRS = [[-11.9, -2.1], [-0.3, 9.5], [11.4, 20.9]], WALKS = [[-15.7, -12.3], [21.3, 24.9]];

/** `far` draws the version for people at a distance, which leaves out the thinnest bars and the locks. The map lays the tracks on the deck (cologne-rails.mjs). */
export function hohenzollern(far = false) {
  const k = masonry(), { s } = k;
  if (far) s.bar = (m, a, b, w, h = w) => { if (w * h < 0.09 || [FENCE, POLE].includes(m)) return; const d = [0, 1, 2].map((i) => b[i] - a[i]), l = Math.hypot(...d), t = Math.hypot(d[0], d[2]), n = t < l * 0.3 ? [[w / 2, 0, 0], [0, 0, w / 2]] : [[(d[2] / t) * w / 2, 0, (-d[0] / t) * w / 2], [0, h / 2, 0]], at = (p, i, j) => p.map((v, q) => v + n[0][q] * i + n[1][q] * j), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; c.forEach(([i, j], q) => { const [x, y] = c[(q + 1) % 4], r = [at(a, i, j), at(a, x, y), at(b, x, y), at(b, i, j)]; s.quad(m, ...(t < l * 0.3 && d[1] > 0 ? r.reverse() : r)); }); };
  const P = (x, y, v) => [x, y, -v];
  const spans = [[LINE.west, LINE.piers[0], 14, 24, 4.7], [LINE.piers[0], LINE.piers[1], 20, 31, 5.4], [LINE.piers[1], LINE.east, 14, 24, 4.7]];
  const END = 8.4;
  for (const [x0, x1, n, top, deep] of spans) {
    const up = (t) => END + (top - END) * 4 * t * (1 - t), low = (t) => (top - deep) * 4 * t * (1 - t), X = (t) => mix(x0 + 0.6, x1 - 0.6, t);
    for (const pair of PAIRS) {
      for (const v of pair) for (let i = 0; i <= n; i++) {
        const t = i / n, x = X(t), a = P(x, up(t), v), b = P(x, max(0.2, low(t)), v);
        s.bar(STEEL, a, b, 0.55, i && i < n ? 0.42 : 0.9); if (low(t) > 1.5) s.bar(STEEL, b, P(x, 0, v), 0.5, 0.3);
        if (i === n) continue;
        const q = (i + 1) / n, y = X(q); s.bar(LIGHT, a, P(y, up(q), v), 0.85, 0.75); s.bar(STEEL, b, P(y, max(0.2, low(q)), v), 0.95, 0.9);
        // Each panel has one slanting bar, which falls toward the middle of the span.
        s.bar(STEEL, ...(q <= 0.5 ? [a, P(y, low(q), v)] : [P(y, up(q), v), b]), 0.5, 0.45);
      }
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = X(t), [v0, v1] = pair, vm = (v0 + v1) / 2; s.bar(THIN, P(x, up(t) - 0.2, v0), P(x, up(t) - 0.2, v1), 0.32); if (low(t) > 6.5) s.bar(THIN, P(x, low(t), v0), P(x, low(t), v1), 0.34);
        if (up(t) > 13) { s.bar(THIN, P(x, up(t) - 0.3, v0), P(x, max(6.5, low(t)), vm), 0.2); s.bar(THIN, P(x, up(t) - 0.3, v1), P(x, max(6.5, low(t)), vm), 0.2); }
        if (i < n) { const q = (i + 1) / n, y = X(q); s.bar(THIN, P(x, up(t), v0), P(y, up(q), v1), 0.22); s.bar(THIN, P(x, up(t), v1), P(y, up(q), v0), 0.22); if (min(low(t), low(q)) > 6.5) { s.bar(THIN, P(x, low(t), v0), P(y, low(q), v1), 0.2); s.bar(THIN, P(x, low(t), v1), P(y, low(q), v0), 0.2); } }
      }
    }
    // The deck and the girders below it.
    for (let i = 0; i <= n; i++) s.bar(THIN, P(X(i / n), -1.1, WALKS[0][0] + 0.4), P(X(i / n), -1.1, WALKS[1][1] - 0.4), 0.5, 1.1);
    for (const v of PAIRS.flat()) s.bar(STEEL, P(x0, -0.75, v), P(x1, -0.75, v), 0.7, 1.7);
  }
  const { west, east } = LINE;
  s.skin(DECK, [-0.35, 0].map((y) => box(west, east, WALKS[0][0], WALKS[1][1]).map(([x, v]) => P(x, y, v))), { base: true });
  // A path on each side, with a railing toward the river and a fence full of locks toward the trains.
  WALKS.forEach(([v0, v1], side) => {
    const outer = side ? v1 : v0, inner = side ? v0 : v1, n = far ? 6 : round((east - west) / 2.4); s.bar(STEEL, P(west, -0.45, outer), P(east, -0.45, outer), 0.25, 0.9);
    for (const y of [1.15, 0.2]) s.bar(FENCE, P(west, y, outer), P(east, y, outer), 0.08);
    for (let i = 0; i <= n; i++) { const x = mix(west, east, i / n); s.bar(FENCE, P(x, 0, outer), P(x, 1.2, outer), 0.12); s.bar(FENCE, P(x, 0, inner), P(x, 1.9, inner), 0.1); if (i < n) for (let j = 1; j < 8; j++) { const q = mix(x, mix(west, east, (i + 1) / n), j / 8); s.quad(FENCE, P(q - 0.02, 0.2, outer), P(q + 0.02, 0.2, outer), P(q + 0.02, 1.15, outer), P(q - 0.02, 1.15, outer)); } }
    // The locks hang closer together in some places than in others, so the fence is a patchwork of colors.
    for (let i = 0; i < n * 2; i++) { const a = mix(west, east, i / (n * 2)), b = mix(west, east, (i + 1) / (n * 2)), rows = side ? 2 : 4; for (let r = 0; r < rows; r++) { const c = LOCKS[far ? 1 : (i * 7 + r * 3 + ((i * i) % 5)) % 4], y = 0.25 + r * 0.38; s.quad(c, P(a, y, inner), P(b, y, inner), P(b, y + 0.36, inner), P(a, y + 0.36, inner)); } }
    for (let i = 0; i < 17; i++) { const x = mix(west + 8, east - 8, i / 16); s.bar(POLE, P(x, 0, outer), P(x, 6.4, outer), 0.13); s.bar(POLE, P(x, 6.4, outer), P(x, 6.5, mix(outer, inner, 0.4)), 0.09); s.box(LAMP, x, -mix(outer, inner, 0.42), 0.5, 0.5, 6.3, 6.5); }
  });
  // The river piers: brick between two rounded heads of rough sandstone, under a broad cap.
  for (const x of LINE.piers) {
    const [v0, v1] = [-16.2, 25.4], r = 4.1, foot = -DROP - 8, head = (e, q) => Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * PI; return e < 0 ? [x - q * cos(a), v0 + 2 - (q * sin(a)) * 0.8] : [x + q * cos(a), v1 - 2 + (q * sin(a)) * 0.8]; });
    const plan = (q) => [...head(-1, q), ...head(1, q)], ring = (q, y) => plan(q).map(([e, v]) => P(e, y, v));
    s.skin(SAND, [ring(r + 0.9, foot), ring(r + 0.9, -DROP + 0.7), ring(r, -DROP + 1.2), ring(r - 0.25, -3.1)], { cap: false }); s.skin(CAP, [ring(r - 0.25, -3.1), ring(r + 0.3, -2.8), ring(r + 0.3, -2.2)]);
    for (const f of sides(box(x - r, x + r, v0 + 4.5, v1 - 4.5)).filter((_, i) => i % 2)) k.pane(BRICK, f, -f.long / 2, f.long / 2, -DROP + 1.2, -3.3, 0.06);
    for (const v of PAIRS.flat()) s.box(THIN, x, -v, 3, 1.1, -2.2, -1.5);
  }
  // The abutments on both banks, with a stone block at every corner for the statues.
  for (const [x, e] of [[west, -1], [east, 1]]) {
    k.s.box(SAND, x + e * 3, -(WALKS[0][0] + WALKS[1][1]) / 2, 7, WALKS[1][1] - WALKS[0][0] + 1.2, -DROP - 4, -0.36);
    for (const v of [WALKS[0][0] - 2.2, WALKS[1][1] + 2.2]) { s.box(SAND, x + e * 4, -v, 5.6, 4.2, -DROP - 4, 0.8); s.box(CAP, x + e * 4, -v, 6, 4.6, 0.8, 1.2); s.box(SAND, x + e * 4, -v, 4.2, 2.6, 1.2, 4); s.box(CAP, x + e * 4, -v, 4.6, 3, 4, 4.4); }
  }
  return k;
}

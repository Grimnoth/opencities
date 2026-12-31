// Draws four landmarks of Barcelona. The Sagrada Família has its own script beside this one.
//   node site/scripts/art/barcelona.mjs mila .cache/mila.glb     (or guell, camp, cathedral)
// barcelona.json holds outlines from OpenStreetMap, in meters east and north of a spot in the middle. Sizes that no outline gives are estimates, drawn without photos to compare.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { along, glb, mix, shape } from "./tools.mjs";

export const SPOTS = { guell: "41.413556, 2.153191", mila: "41.3953, 2.1619", camp: "41.3809, 2.1228", cathedral: "41.3840, 2.1762" };
const { PI, cos, sin, abs, max, min, hypot, floor } = Math, MAP = JSON.parse(readFileSync(new URL("barcelona.json", import.meta.url), "utf8"));
const [, , which, file] = process.argv, s = shape(), at = (e, n, y) => [e, y, -n], outlines = MAP[which];
const area = (p) => p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * y; }, 0) / 2, ccw = (p) => (area(p) < 0 ? [...p].reverse() : p);
const lid = (m, out, holes, y) => { const v = (p) => p.map(([a, b]) => new Vector2(a, b)), o = ccw(out), h = holes.map((q) => [...ccw(q)].reverse()), all = [...o, ...h.flat()]; for (const f of ShapeUtils.triangulateShape(v(o), h.map(v))) { const p = f.map((i) => all[i]); s.tri(m, ...(area(p) < 0 ? p.reverse() : p).map(([a, b]) => at(a, b, y))); } };
const walls = (m, out, y0, y1) => { const o = ccw(out); o.forEach((p, i) => { const q = o[(i + 1) % o.length]; s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1)); }); };
const courts = (m, holes, y0, y1) => holes.forEach((h) => { const o = [...ccw(h)].reverse(); o.forEach((p, i) => { const q = o[(i + 1) % o.length]; s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1)); }); });
const prism = (m, out, y0, y1, { holes = [], roof = m, court = m } = {}) => { walls(m, out, y0, y1); courts(court, holes, y0, y1); lid(roof, out, holes, y1); };
const turned = (m, e, n, list, sides = 12, { flute = 0, twist = 0, turn = 0 } = {}) => s.skin(m, list.map(([y, r]) => Array.from({ length: sides }, (_, i) => { const a = (i / sides) * 2 * PI + turn + twist * (y - list[0][0]), q = max(r, 0.02) * (flute && i % 2 ? 1 - flute : 1); return at(e + q * cos(a), n + q * sin(a), y); })), { base: true });
const resample = (line, step) => { const out = []; let left = 0; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]); let d = left; for (; d < l; d += step) out.push([mix(a[0], b[0], d / l), mix(a[1], b[1], d / l)]); left = d - l; } return out; };
/** The outward direction at each point of a line that runs counterclockwise. */
const outward = (line, closed = false) => line.map((_, i) => { const n = line.length, a = closed ? line[(i + n - 2) % n] : line[max(0, i - 2)], b = closed ? line[(i + 2) % n] : line[min(n - 1, i + 2)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
const cross4 = (m, e, n, y, r, w) => { s.bar(m, at(e, n, y - r * 1.6), at(e, n, y + r), w); for (const a of [0.4, 0.4 + PI / 2]) s.bar(m, at(e - r * cos(a), n - r * sin(a), y), at(e + r * cos(a), n + r * sin(a), y), w); };
const DARK = "paint #3b3a3c", GLASS = "glass #566b78", WHITE = "paint #f0ece1";

const draw = {
  // A quarry of stone in waves, under a pale attic and a roof full of helmets.
  mila() {
    const STONE = "stone #ddd2ba", ATTIC = "paint #efe9da", TOP = 22.4, ring = ccw(outlines.walls), near = ([x, y]) => ring.reduce((b, p, i) => (hypot(p[0] - x, p[1] - y) < hypot(ring[b][0] - x, ring[b][1] - y) ? i : b), 0);
    const a = near([-34.2, 1.5]), b = near([30.4, 16.7]), turnedRing = [...ring.slice(a), ...ring.slice(0, a)], front = turnedRing.slice(0, ((b - a + ring.length) % ring.length) + 1), holes = [outlines.patioA, outlines.patioB];
    prism("concrete #cfc4ad", ring, 0, TOP, { holes, roof: "stone #cbbb9f", court: "paint #d9c79b" });
    const line = resample(front, 0.7), out = outward(line), floors = [0, 5, 8.6, 12, 15.4, 18.8, TOP], n = line.length;
    const push = (i, d, y) => at(line[i][0] + out[i][0] * d, line[i][1] + out[i][1] * d, y), end = (i) => min(1, i / 4, (n - 1 - i) / 4), wave = (i, f) => (0.35 + 0.45 * sin(i * 0.31 + f * 1.25)) * end(i);
    // Every floor swells out to a ledge like an eyebrow, and draws back under the next.
    for (let f = 0; f < 6; f++) { const [y0, y1] = [floors[f], floors[f + 1]], rows = [[y0, 0.15, 0], [y0 + 0.5, 0.35, 0.5], [mix(y0, y1, 0.3), 0.12, 0.5], [mix(y0, y1, 0.72), 0.12, 0.7], [y1 - 0.45, 0.75, 1], [y1 - 0.1, 0.7, 1], [y1, 0.15, 0]];
      for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i + 1 < n; i++) { const p = (k, [y, d, w]) => push(k, d * end(k) + 0.05 + w * wave(k, f + (y > y1 - 1 ? 0.4 : 0)), y); s.quad(STONE, p(i, rows[r]), p(i + 1, rows[r]), p(i + 1, rows[r + 1]), p(i, rows[r + 1])); }
      for (let i = 3 + ((f * 2) % 3); i + 6 < n; i += 6) { const lo = f ? y0 + 0.75 : 0.2, hi = y1 - 0.85, w = f ? 3 : 4, d = (k) => 0.24 + 0.72 * wave(k, f); for (let k = 0; k < w; k++) { const rise = (q) => hi - (q === 0 || q === w ? 0.65 : 0); s.quad(k % 2 ? GLASS : "glass #3f4c54", push(i + k, d(i + k), lo), push(i + k + 1, d(i + k + 1), lo), push(i + k + 1, d(i + k + 1), rise(k + 1)), push(i + k, d(i + k), rise(k))); }
        // Balconies of twisted iron, like seaweed.
        if (f > 1 && (i + f) % 3) for (let k = 0; k <= 4; k++) { const q = min(n - 2, i + k); s.quad(DARK, push(q, d(q) + 0.55 * sin(((k + 0.3) / 5) * PI), lo - 0.25), push(q + 1, d(q + 1) + 0.55 * sin(((k + 1.3) / 5.6) * PI), lo - 0.25), push(q + 1, d(q + 1) + 0.75 * sin(((k + 1.3) / 5.6) * PI), lo + 0.75 + 0.12 * sin(q * 2.1)), push(q, d(q) + 0.75 * sin(((k + 0.3) / 5) * PI), lo + 0.75 + 0.12 * sin(q * 1.7))); }
      } }
    // The attic with its small windows, and the roof that rises and falls like steps.
    const attic = ccw(outlines.attic), inside = [outlines.holeA, outlines.holeB]; prism(ATTIC, attic, TOP, 26, { holes: inside, roof: "brick #b98d6d" });
    { const l = resample([...attic, attic[0]], 1), o = outward(l, true); for (let i = 0; i + 1 < l.length; i++) { const p = (k, d, y) => at(l[k][0] + o[k][0] * d, l[k][1] + o[k][1] * d, y), h = (k) => 26.6 + 0.55 * sin(k * 0.24); s.quad(ATTIC, p(i, 0.12, TOP), p(i + 1, 0.12, TOP), p(i + 1, 0.12, h(i + 1)), p(i, 0.12, h(i))); s.quad(ATTIC, p(i + 1, -0.25, 25.9), p(i, -0.25, 25.9), p(i, -0.25, h(i)), p(i + 1, -0.25, h(i + 1))); s.quad(ATTIC, p(i, 0.12, h(i)), p(i + 1, 0.12, h(i + 1)), p(i + 1, -0.25, h(i + 1)), p(i, -0.25, h(i))); if (i % 3 === 0) for (const y of [23.4, 25]) s.quad(DARK, p(i, 0.18, y), p(i + 1, 0.18, y).map((v, j) => mix(p(i, 0.18, y)[j], v, 0.6)), p(i + 1, 0.18, y + 0.55).map((v, j) => mix(p(i, 0.18, y + 0.55)[j], v, 0.6)), p(i, 0.18, y + 0.55)); } }
    // The six exits of the stairs, and the chimneys in small groups.
    [[-7.3, -7, 31.2], [5, 1.2, 30.6], [22, 17.2, 31], [-19.8, 9.6, 30.2], [-4.6, 9.6, 30.4], [16, 24.6, 30.2]].forEach(([e, n0, top], i) => { const m = i < 4 ? WHITE : "paint #d8c3a0"; turned(m, e, n0, [[25.9, 1.9], [27.2, 2], [28.4, 1.75], [29.2, 1.3], [top - 1.1, 0.55], [top - 0.9, 0.7], [top - 0.6, 0.4]], 14, { flute: 0.14, twist: 0.35 }); cross4(m, e, n0, top - 0.42, 0.42, 0.26); });
    [[-1.4, -3.4], [11.5, 7.5], [25, 21], [-25, 1.8], [-12.6, 13.4], [9.8, 28.8], [-14, -8.6]].forEach(([e, n0], g) => { for (let i = 0; i < (g % 2 ? 3 : 4); i++) { const x = e + 0.75 * cos(i * 1.6 + g), y = n0 + 0.75 * sin(i * 1.6 + g), t = 28.7 + (i % 3) * 0.35; turned("paint #cbb08a", x, y, [[25.9, 0.34], [t - 0.9, 0.24]], 6, { twist: 0.8 }); turned("paint #cbb08a", x, y, [[t - 0.9, 0.3], [t - 0.45, 0.42], [t - 0.1, 0.32], [t + 0.2, 0.05]], 7); } });
  },

  // The long terrace on its columns, the bench of broken tiles, the stairs, and the two houses at the gate. Heights count from the ground at the house on the right.
  guell() {
    const G0 = 135.2, Y = (up) => up - G0, FLOOR = Y(152.9), TILE = ["paint #e9e4d6", "paint #3f78a8", "paint #e9e4d6", "paint #d9a441", "paint #e9e4d6", "paint #5e9a6b", "paint #e9e4d6", "paint #b85a48"], RUBBLE = "stone #a5825c", FRIEZE = "stone #d8c49b";
    const bench = outlines.bench, edge = [...bench, ...outlines.top.slice(1)], plaza = [...edge, ...outlines.west.slice(0, -1)];
    lid("concrete #d9c39a", plaza, [], FLOOR);
    const line = resample(bench, 0.8), o = outward(area(plaza) < 0 ? [...line].reverse() : line), dir = area(plaza) < 0 ? [...o].reverse() : o, p = (i, d, y) => at(line[i][0] + dir[i][0] * d, line[i][1] + dir[i][1] * d, y), Q = (m, a, b, c, d) => (area(plaza) < 0 ? s.quad(m, b, a, d, c) : s.quad(m, a, b, c, d));
    for (let i = 0; i + 1 < line.length; i++) {
      const c = TILE[floor(i / 2) % 8], band = (m, d0, y0, d1, y1) => Q(m, p(i, d0, y0), p(i + 1, d0, y0), p(i + 1, d1, y1), p(i, d1, y1));
      band(FRIEZE, 0.1, FLOOR - 2.2, 0.1, FLOOR - 0.9); band(FRIEZE, 0.1, FLOOR - 0.9, 0.75, FLOOR - 0.6); band(FRIEZE, 0.75, FLOOR - 0.6, 0.75, FLOOR - 0.2); band(c, 0.6, FLOOR - 0.2, 0.75, FLOOR + 1.05); band(c, 0.75, FLOOR + 1.05, 0.5, FLOOR + 1.1); band(c, 0.5, FLOOR + 1.1, 0.25, FLOOR + 0.5); band("paint #efeade", 0.25, FLOOR + 0.5, -0.35, FLOOR + 0.45); band(c, -0.35, FLOOR + 0.45, -0.3, FLOOR);
      band(DARK, -0.4, FLOOR - 2.2, 0.1, FLOOR - 2.2);
    }
    walls("stone #a98c66", plaza.map(([e, n]) => { const c = [-15, 28], l = hypot(e - c[0], n - c[1]); return [mix(e, c[0], 4 / l), mix(n, c[1], 4 / l)]; }), 1, FLOOR - 0.1);
    // The outer columns lean in, as Gaudí drew them. White tiles cover their feet.
    { const l = resample(ccw(plaza), 3.9), out = outward(l, true); l.forEach(([e, n], i) => { if (n > 34 || e < -24) return; const [x, y] = [e - out[i][0] * 1.1, n - out[i][1] * 1.1], foot = Y(143), k = [out[i][0] * 0.35, out[i][1] * 0.35], ringAt = (r, up, t) => Array.from({ length: 12 }, (_, j) => at(x + k[0] * t + r * cos((j / 12) * 2 * PI) * (j % 2 ? 0.93 : 1), y + k[1] * t + r * sin((j / 12) * 2 * PI) * (j % 2 ? 0.93 : 1), up)); s.skin(WHITE, [ringAt(0.68, foot, 1), ringAt(0.64, foot + 2.6, 0.7)]); s.skin(FRIEZE, [ringAt(0.63, foot + 2.6, 0.7), ringAt(0.56, FLOOR - 3, 0.1), ringAt(1, FLOOR - 2.5, 0), ringAt(1.05, FLOOR - 2.2, 0)]); }); }
    // The stairs climb from the gate in two flights beside the dragon.
    const A = [31.5, -23.5], d = [-0.64, 0.768], w = [0.768, 0.64], S = (t, q, y) => at(A[0] + d[0] * t + w[0] * q, A[1] + d[1] * t + w[1] * q, y), slab = (m, t0, t1, q0, q1, y0, y1) => s.skin(m, [y0, y1].map((y) => [S(t0, q1, y), S(t1, q1, y), S(t1, q0, y), S(t0, q0, y)]), { base: true }), up = (t) => along([[10, Y(137.4)], [16, Y(139.4)], [18, Y(139.4)], [24, Y(141.6)], [26, Y(141.6)], [33, Y(144.4)]], t);
    for (const k of [-1, 1]) { const [a, b] = k > 0 ? [2, 6] : [-6, -2]; for (let t = 10; t < 33; t++) slab("stone #cdbb9c", t, t + 1, a, b, 0.4, up(t + 1)); for (let t = 10, i = 0; t < 33; t += 1.5, i++) { const [q0, q1] = k > 0 ? [6, 6.8] : [-6.8, -6]; slab(i % 2 ? WHITE : TILE[(i * 3 + 1) % 8], t, t + 1.5, q0, q1, 0.4, up(t + 1) + (i % 2 ? 1.9 : 1.6)); } }
    for (const [t0, t1] of [[10, 16], [18, 24], [26, 32]]) { slab(RUBBLE, t0, t1, -2, 2, 0.4, up(t0) + 1.5); slab("paint #4f7a45", t0 + 0.5, t1 - 0.5, -1.5, 1.5, up(t0) + 1.5, up(t0) + 1.9); }
    { const y = up(18) + 2, body = [[17.6, 0.1, 0.12], [18.1, 0.35, 0.32], [19, 0.3, 0.42], [20, 0.4, 0.45], [21, 0.2, 0.25], [22, 0.7, 0.05]]; for (let i = 0; i + 1 < body.length; i++) s.bar(["paint #4b8fa5", "paint #d98d3a", "paint #7aa653"][i % 3], S(body[i][0], i % 2 ? 0.2 : -0.1, y + body[i][1]), S(body[i + 1][0], i % 2 ? -0.1 : 0.2, y + body[i + 1][1]), body[i][2] * 2 + 0.2); }
    // The house of the porter on the right, and the office with the checked tower on the left.
    const mid = (l) => l.reduce(([a, b], [e, n]) => [a + e / l.length, b + n / l.length], [0, 0]), house = (out, foot, high, roof, top, cap) => { const c = mid(out), o = ccw(resample([...out, out[0]], 1.1)), R = (k, y) => o.map(([e, n]) => at(mix(c[0], e, k), mix(c[1], n, k), y)); s.skin(RUBBLE, [R(1, 0), R(1, foot + high)]); for (const y of [foot + 1.4, foot + 4.9]) o.forEach((q, i) => { if (i % 4 || y > foot + high - 2) return; const e = o[(i + 1) % o.length], g = (z, h) => at(mix(c[0], z[0], 1.02), mix(c[1], z[1], 1.02), h); s.quad(WHITE, g(q, y - 0.2), g(e, y - 0.2), g(e, y + 2), g(q, y + 2)); const j = (z, t) => [mix(q[0], e[0], t), mix(q[1], e[1], t)], h = (t, v) => { const z = j(0, t); return at(mix(c[0], z[0], 1.03), mix(c[1], z[1], 1.03), v); }; s.quad(DARK, h(0.15, y), h(0.85, y), h(0.85, y + 1.75), h(0.15, y + 1.75)); });
      s.skin(WHITE, [R(1.0, foot + high), R(1.1, foot + high + 0.3), R(1.1, foot + high + 0.7)], { cap: false }); s.skin(roof, [R(1.1, foot + high + 0.7), R(1.0, foot + high + 1.5), R(0.82, foot + high + 1.9), R(0.72, foot + high + 3), R(0.5, foot + high + 4), R(0.28, top)]); cap(c, top); return c; };
    house(outlines.lodge, Y(135.5), 7.6, "paint #b88a5e", Y(135.5) + 13, ([e, n], y) => { turned(WHITE, e, n, [[y - 0.2, 1.4], [y + 1.6, 1.1]], 12); turned("paint #b4493a", e, n, [[y + 1.4, 1.7], [y + 2, 1.9], [y + 2.9, 1.4], [y + 3.5, 0.3]], 12); for (let i = 0; i < 7; i++) turned(WHITE, e + 1.55 * cos(i * 0.9), n + 1.55 * sin(i * 0.9), [[y + 2.2, 0.2], [y + 2.65, 0.05]], 5); });
    { const foot = Y(136.6), [e, n] = house(outlines.office, foot, 6, "paint #a97f58", foot + 10.5, () => {}), x = e - 2.5, y = n + 2.5, base = foot + 7; for (let i = 0; i < 9; i++) { const a = base + i * 1.7, r = (h) => along([[base, 1.75], [base + 8, 1.15], [base + 15.4, 1.35]], h); for (let k = 0; k < 10; k++) { const q = (j, h) => at(x + r(h) * cos((j / 10) * 2 * PI), y + r(h) * sin((j / 10) * 2 * PI), h); s.quad((i + k) % 2 ? "paint #3f78b0" : WHITE, q(k, a), q(k + 1, a), q(k + 1, a + 1.7), q(k, a + 1.7)); } } const t = base + 15.3; turned(WHITE, x, y, [[t, 1.35], [t + 0.4, 1.7], [t + 1.1, 1.6], [t + 1.4, 0.9], [t + 2.6, 0.35]], 10); cross4(WHITE, x, y, t + 4.3, 1.15, 0.5); }
    // The wall along the street, with its band of red and white tiles.
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) slab(RUBBLE, -1.2, -0.4, k > 0 ? 3 + i * 0.7 : -3.7 - i * 0.7, k > 0 ? 3.7 + i * 0.7 : -3 - i * 0.7, 0, 3.2);
  },

  // The rebuilt stadium as a simple shape, as it stood in December 2026: three seating tiers
  // and a double hospitality ring inside, three open terrace rings outside, and no roof yet,
  // because the cable roof was not installed then. Spain's exception names pictures, not 3D
  // models, so this stays massing and generic stadium parts: no crest, lettering, seat pattern
  // or copied facade detail. Outline and pitch from the map; heights are estimates.
  camp() {
    const N = 96, CONCRETE = "concrete #d8d3c8", PALE = "paint #e8e2d4", STEEL = "metal #46525c", DARK = "paint #26313a", GLASS = "glass #4d6472", SEAT = "paint #315a8c", SEAT2 = "paint #7a3049", SEAT3 = "paint #3d6a9e", GRASS = "lawn #4d7a3c", GRASS2 = "lawn #5d8a46", WHITE = "paint #f2f0e8";
    const hit = (line, a) => { const d = [cos(a), sin(a)]; let far = 0; line.forEach((p, i) => { const q = line[(i + 1) % line.length], v = [q[0] - p[0], q[1] - p[1]], k = d[0] * v[1] - d[1] * v[0]; if (abs(k) < 1e-9) return; const t = (p[0] * v[1] - p[1] * v[0]) / k, u = (p[0] * d[1] - p[1] * d[0]) / k; if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) far = max(far, t); }); return far; };
    const smooth = (l) => { for (let k = 0; k < 3; k++) l = l.map((v, i) => (l[(i + N - 1) % N] + 2 * v + l[(i + 1) % N]) / 4); return l; }, turn = Array.from({ length: N }, (_, i) => (i / N) * 2 * PI), I = smooth(turn.map((a) => hit(outlines.inner, a))), O = smooth(turn.map((a) => hit(outlines.outer, a)));
    const q = (i, t, y, extra = 0) => { const k = ((i % N) + N) % N, r = mix(I[k], O[k], t) + extra; return at(r * cos(turn[k]), r * sin(turn[k]), y); };
    const strip = (m, t0, y0, t1, y1, e0 = 0, e1 = e0, pick = null) => { for (let i = 0; i < N; i++) s.quad(pick ? pick(i) : m, q(i, t0, y0, e0), q(i, t1, y1, e1), q(i + 1, t1, y1, e1), q(i + 1, t0, y0, e0)); };
    const tier = (t0, y0, t1, y1, phase) => { for (let r = 0; r < 4; r++) strip(r % 2 ? SEAT3 : SEAT, mix(t0, t1, r / 4), mix(y0, y1, r / 4), mix(t0, t1, (r + 1) / 4), mix(y0, y1, (r + 1) / 4), 0, 0, (i) => Math.floor(i / 4) % 16 === phase ? SEAT2 : r % 2 ? SEAT3 : SEAT); };
    // Pitch and apron. The mapped pitch is the 105 by 68 m playing area, turned NNW-SSE.
    for (let i = 0; i < N; i++) s.tri(i % 2 ? GRASS : GRASS2, at(0, 0, 2.4), q(i, 0, 2.4), q(i + 1, 0, 2.4));
    lid(GRASS, outlines.pitch, [], 2.55);
    { const p = outlines.pitch, mid = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2], line = (a, b) => s.bar(WHITE, at(a[0], a[1], 2.72), at(b[0], b[1], 2.72), 0.28, 0.08);
      for (let i = 0; i < 4; i++) line(p[i], p[(i + 1) % 4]);
      line([(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], [(p[2][0] + p[3][0]) / 2, (p[2][1] + p[3][1]) / 2]);
      for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, b = ((i + 1) / 24) * 2 * PI, u = [p[3][0] - p[2][0], p[3][1] - p[2][1]], v = [p[1][0] - p[2][0], p[1][1] - p[2][1]], at2 = (t) => [mid[0] + (u[0] * cos(t)) / 105 * 9.15 + (v[0] * sin(t)) / 68 * 9.15, mid[1] + (u[1] * cos(t)) / 105 * 9.15 + (v[1] * sin(t)) / 68 * 9.15]; line(at2(a), at2(b)); } }
    // Three tiers, with walkways and the double hospitality ring between the second and third.
    strip(CONCRETE, 0, 2.4, 0.07, 4.2);
    tier(0.07, 4.2, 0.34, 15, 15);
    strip(CONCRETE, 0.34, 15, 0.39, 15.7);
    tier(0.39, 15.7, 0.62, 26.5, 7);
    strip(DARK, 0.62, 26.5, 0.645, 29.2); strip(PALE, 0.645, 29.2, 0.65, 29.7); strip(GLASS, 0.65, 29.7, 0.675, 32.2);
    tier(0.675, 32.2, 0.9, 43.5, 11);
    strip(CONCRETE, 0.9, 43.5, 0.97, 44.4);
    // Outside: a glazed ground floor and three open terrace rings with sloping eaves. The dark
    // bands between them are the recessed structure seen in construction photos.
    strip(GLASS, 0.97, 0, 0.97, 7, -1.5);
    for (const [y, e] of [[7, 1.2], [18.5, 1.8], [30, 2.4]]) {
      strip(PALE, 0.97, y, 1, y + 1.1, -1.5, e);
      strip(CONCRETE, 1, y + 1.1, 1, y + 0.2, e);
      strip(GLASS, 0.985, y + 1.1, 0.985, y + 11.5, -2.2); strip(PALE, 1, y + 1.1, 1, y + 2, e);
    }
    strip(PALE, 0.985, 41.5, 1, 44.4, -2.2, 2.8);
    strip(CONCRETE, 1, 44.4, 1, 43.2, 2.8);
    // Twelve pale circulation cores and a plain diagonal rhythm between the terrace rings.
    for (let i = 0; i < N; i += 8) s.bar(PALE, q(i, 1, 0, 0.4), q(i, 1, 44.4, 1.6), 5, 2.6);
    for (const y of [8.1, 19.6, 31.1]) for (let i = 0; i < N; i += 4) s.bar(STEEL, q(i, 0.99, y, -0.8), q(i + 4, 0.99, y + 10.2, -0.8), 0.75);
    for (let i = 4; i < N; i += 8) s.quad(DARK, q(i - 1, 0.98, 0.2, -0.7), q(i + 1, 0.98, 0.2, -0.7), q(i + 1, 0.98, 6.4, -0.7), q(i - 1, 0.98, 6.4, -0.7));
    // No roof: in December 2026 the cable roof was not yet installed, so the stands stay open
    // to the sky as they were then. Add the roof here once it is in place.
  },

  // Gothic stone around a low roof. The front and the openwork spire over the door are the youngest parts.
  cathedral() {
    const STONE = "ashlar #b7a78a", PALE = "stone #c9bb9d", TILE = "brick #a97a58", M = [7.5, 20], a = [0.755, -0.655], b = [0.655, 0.755], E = (u, v) => [M[0] + a[0] * u + b[0] * v, M[1] + a[1] * u + b[1] * v], C = (u, v, y) => at(...E(u, v), y), block = (m, u0, u1, v0, v1, y0, y1, roof) => prism(m, [E(u0, v0), E(u1, v0), E(u1, v1), E(u0, v1)], y0, y1, { roof: roof ?? m }), post = (m, u, v, list, n = 8, o = {}) => turned(m, ...E(u, v), list, n, { turn: PI / n + 0.714, ...o });
    const spike = (u, v, y0, y1, r) => { post(STONE, u, v, [[y0, r], [mix(y0, y1, 0.62), r * 0.9], [mix(y0, y1, 0.64), r * 1.15], [mix(y0, y1, 0.68), r * 0.75], [y1, 0.05]], 4); };
    const glass = (u, v, side, wide, y0, y1) => { const w = wide / 2, p = (q, y) => (side[0] ? C(u + side[0] * 0.08, v + q * side[0], y) : C(u - q * side[1], v + side[1] * 0.08, y)); s.quad(GLASS, p(-w, y0), p(w, y0), p(w, y1 - w), p(-w, y1 - w)); s.tri(GLASS, p(-w, y1 - w), p(w, y1 - w), p(0, y1 + w * 0.5)); };
    block(STONE, -9, 47, -17.6, 17.6, 0, 15, PALE); block(STONE, -9, 47, -13, 13, 15, 23.5, PALE); block(STONE, -9, 47, -6.8, 6.8, 23.5, 26.6, TILE);
    for (const k of [-1, 1]) { const q = [C(-9, k * 6.8, 26.6), C(47, k * 6.8, 26.6), C(47, 0, 28), C(-9, 0, 28)]; if (k > 0) q.reverse(); s.quad(TILE, ...[...q].reverse()); s.quad(TILE, ...q); }
    for (const k of [-1, 1]) for (let i = 0; i < 7; i++) { const u = -5 + i * 6.6; glass(u + 3.3, k * 17.6, [0, k], 2, 4, 12.5); glass(u + 3.3, k * 13, [0, k], 2.2, 16.5, 22); post(STONE, u, k * 17.6, [[0, 0.95], [16.5, 0.85], [17, 0.3]], 4); spike(u, k * 13, 15, 27.5, 0.75); s.bar(STONE, C(u, k * 13, 23), C(u, k * 6.8, 25.6), 0.6); }
    // The east end with its ring of chapels.
    { const half = (r, y0, y1, roof) => { const o = [E(44, -r), ...Array.from({ length: 11 }, (_, i) => { const t = -PI / 2 + (i / 10) * PI; return E(47 + r * 1.08 * cos(t), r * sin(t)); }), E(44, r)]; prism(STONE, o, y0, y1, { roof }); }; half(17.6, 0, 15, PALE); half(12, 15, 23.5, PALE); half(6.8, 23.5, 26.8, TILE); for (let i = 0; i <= 9; i++) { const t = -PI / 2 + ((i + 0.5) / 10) * PI; spike(47 + 13 * cos(t), 12 * sin(t), 14, 27, 0.7); post(STONE, 47 + 19 * cos(t), 17.6 * sin(t), [[0, 1.1], [16.5, 0.9], [17.2, 0.2]], 4); } }
    // Two bell towers of eight sides, 54 m tall.
    for (const v of [15.4, -18.9]) { const u = v > 0 ? 40.8 : 39; post(STONE, u, v, [[0, 5.3], [24, 5.2], [24.4, 5.5], [24.9, 5.1], [38, 5.05], [38.4, 5.4], [38.9, 5], [51.6, 5], [52, 5.5], [53, 5.5], [53.1, 4.9]], 8); const o = E(u, v); for (let i = 0; i < 8; i++) { const t = (i / 8) * 2 * PI + 0.714, r = 5 * cos(PI / 8) + 0.1, p = (q, y) => at(o[0] + r * cos(t) - q * sin(t), o[1] + r * sin(t) + q * cos(t), y); s.quad(DARK, p(-0.85, 41), p(0.85, 41), p(0.85, 48), p(-0.85, 48)); s.tri(DARK, p(-0.85, 48), p(0.85, 48), p(0, 50)); s.quad(DARK, p(-0.35, 28), p(0.35, 28), p(0.35, 33), p(-0.35, 33)); const c = t + PI / 8; turned(STONE, o[0] + 5 * cos(c), o[1] + 5 * sin(c), [[52.8, 0.4], [54, 0.3]], 4); } if (v > 0) { for (const k of [-1, 1]) s.bar(DARK, at(o[0] + k * 1.6, o[1], 53), at(o[0], o[1], 54), 0.14); } }
    // The front: a deep door under a steep gable, tall windows, and slim towers with pierced points.
    block(PALE, -15, -9, -17.6, 17.6, 0, 22); block(PALE, -15.4, -9, -7, 7, 22, 27.5);
    const gable = (u, v, wide, y0, y1, m = PALE, thick = 0.8) => { const p = (q, y, d) => C(u - d, v + q, y), w = wide / 2; s.tri(m, p(w, y0, thick), p(-w, y0, thick), p(0, y1, thick)); s.quad(m, p(-w, y0, thick), p(-w, y0, 0), p(0, y1, 0), p(0, y1, thick)); s.quad(m, p(w, y0, 0), p(w, y0, thick), p(0, y1, thick), p(0, y1, 0)); s.tri(m, p(-w, y0, 0), p(w, y0, 0), p(0, y1, 0)); }, hole = (u, v, wide, y0, y1, m) => { const w = wide / 2, p = (q, y) => C(u - 0.1, v + q, y); s.quad(m, p(w, y0), p(-w, y0), p(-w, y1 - w), p(w, y1 - w)); s.tri(m, p(w, y1 - w), p(-w, y1 - w), p(0, y1 + w * 0.6)); };
    for (const [d, wide, y] of [[16.2, 9.4, 13.5], [16.9, 11, 14.8]]) { for (const k of [-1, 1]) block(PALE, -d, -15, k > 0 ? wide / 2 - 0.9 : -wide / 2, k > 0 ? wide / 2 : 0.9 - wide / 2, 0, y - 3); } hole(-15.4, 0, 7.4, 0, 11.5, "wood #4a372a"); gable(-15.6, 0, 11.4, 11.4, 25.5); gable(-15.4, 0, 13, 27.4, 35.5); hole(-15.4, 0, 3, 19.5, 26.8, GLASS);
    for (const v of [-10.2, 10.2]) { hole(-15, v, 3.4, 6, 17.5, GLASS); gable(-15.1, v, 6, 18, 25); gable(-15, v, 6.6, 22, 27); }
    for (const v of [-7, 7, -13.8, 13.8]) spike(-15.6, v, 0, abs(v) < 8 ? 37 : 30, 0.95);
    for (const v of [-16.4, 16.2]) { post(PALE, -11.5, v, [[0, 3.2], [22, 3.1], [22.5, 3.4], [23, 2.9], [31.5, 2.7], [32, 3.1], [32.6, 2.4], [40, 0.08]], 8); for (let i = 0; i < 8; i++) { const t = (i / 8) * 2 * PI + 0.714, o = E(-11.5, v), p = (r, q, y) => at(o[0] + r * cos(t) - q * sin(t), o[1] + r * sin(t) + q * cos(t), y); s.quad(DARK, p(2.72, -0.45, 24.5), p(2.72, 0.45, 24.5), p(2.6, 0.45, 30.5), p(2.6, -0.45, 30.5)); const c = t + PI / 8; turned(PALE, o[0] + 2.9 * cos(c), o[1] + 2.9 * sin(c), [[31, 0.4], [33.5, 0.3], [35.5, 0.03]], 4); } }
    // The cimborio: a lantern of eight sides and a spire cut through like lace, 70 m to the cross.
    { post(PALE, 0, 0, [[22, 7.5], [27.5, 7.3], [28, 7.7], [28.5, 7], [39.5, 6.7], [40, 7.2], [41.2, 7.2], [41.3, 5.9]], 8); const [e, n] = M, rib = (t, r, y) => at(e + r * cos(t), n + r * sin(t), y), R = (y) => along([[41, 5.6], [47, 4], [55, 2.3], [63, 0.9], [66, 0.35]], y);
      for (let i = 0; i < 8; i++) { const t = (i / 8) * 2 * PI + 0.714, r = 6.75 * cos(PI / 8) + 0.18, p = (q, y) => at(e + r * cos(t) - q * sin(t), n + r * sin(t) + q * cos(t), y); s.quad(GLASS, p(-1.4, 30), p(1.4, 30), p(1.4, 35.5), p(-1.4, 35.5)); s.tri(GLASS, p(-1.4, 35.5), p(1.4, 35.5), p(0, 38)); s.bar(PALE, p(0, 30), p(0, 37), 0.22); { const g = (q, y) => at(e + (r + 0.35) * cos(t) - q * sin(t), n + (r + 0.35) * sin(t) + q * cos(t), y); s.tri(PALE, g(-2.2, 39.6), g(2.2, 39.6), g(0, 45)); s.tri(PALE, g(2.2, 39.6), g(-2.2, 39.6), g(0, 45)); }
        const c = t + PI / 8; turned(PALE, e + 6.9 * cos(c), n + 6.9 * sin(c), [[22, 0.8], [41, 0.75], [45, 0.6], [45.3, 0.8], [45.8, 0.5], [50, 0.04]], 4, { turn: c }); s.bar(PALE, rib(c, 6.6, 44), rib(c, R(48), 48), 0.35); for (const [y0, y1] of [[41, 47], [47, 55], [55, 63], [63, 66]]) s.bar(PALE, rib(c, R(y0), y0), rib(c, R(y1), y1), 0.5); for (const y of [44, 47, 50, 53, 56, 59, 62]) s.bar(PALE, rib(c, R(y), y), rib(c + PI / 4, R(y), y), 0.32); for (let y = 41; y < 62; y += 3) s.bar(PALE, rib(c, R(y), y), rib(c + PI / 4, R(y + 3), y + 3), 0.2); }
      turned("stone #8d8068", e, n, [[41, 4.7], [47, 3.3], [55, 1.8], [63, 0.6]], 8); turned(PALE, e, n, [[65.6, 0.5], [66.2, 0.8], [66.8, 0.4], [68.4, 0.3]], 8); s.bar(DARK, at(e, n, 67), at(e, n, 70), 0.22); s.bar(DARK, at(e - 0.7 * b[0], n - 0.7 * b[1], 69), at(e + 0.7 * b[0], n + 0.7 * b[1], 69), 0.22); }
    // The cloister around its garden, and the rooms beside it.
    for (const [k, y] of [["cloister", 10], ["w1", 15], ["w2", 14], ["w3", 14], ["w4", 12], ["w5", 15], ["w6", 13]]) prism(STONE, outlines[k], 0, y, { roof: TILE });
  },
};
draw[which]();
// The model of the park stands on the house at the gate, the lowest spot, 41 m east and 16 m south of the outlines' own.
if (which === "guell") for (const p of s.sets.values()) for (let i = 0; i < p.length; i += 3) { p[i] -= 41; p[i + 2] -= 16; }
writeFileSync(file, glb(s));
let n = 0, high = 0; for (const p of s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
console.log(`${which}: ${n} triangles, ${high.toFixed(1)} m tall, at ${SPOTS[which]}`);

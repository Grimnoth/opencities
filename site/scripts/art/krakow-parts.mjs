// Parts that Kraków's churches and houses share, on top of gothic.mjs: round windows, scrolls, vases, crosses and robed statues.
import { gothic, sides } from "./gothic.mjs";
import { cross, plus, sub, unit } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot } = Math;

export function parts() {
  const g = gothic(), { s, xyz } = g;
  // A straight bar whose faces all look outward.
  s.bar = (m, a, b, w, h = w) => {
    const d = unit(sub(b, a)), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]], at = (q, [i, j]) => plus(plus(q, side, (i * w) / 2), up, (j * h) / 2);
    k.forEach((c, n) => { const e = k[(n + 1) % 4]; s.quad(m, at(a, c), at(b, c), at(b, e), at(a, e)); }); s.quad(m, ...[...k].reverse().map((c) => at(b, c))); s.quad(m, ...k.map((c) => at(a, c)));
  };
  const p = {
    ...g,
    /** The side of a building from one corner to another, seen from outside. It runs from `a` to `b`, and `u` turns an x (or a y, along the longer way) into meters along it. */
    side(from, to) { const f = sides([from, to, [from[0] - (to[1] - from[1]), from[1] + to[0] - from[0]]])[0], i = abs(to[0] - from[0]) > abs(to[1] - from[1]) ? 0 : 1, k = f.long / (to[i] - from[i]); return { ...f, a: -f.long / 2, b: f.long / 2, u: (v) => (v - f.mid[i]) * k }; },
    /** A flat piece of roof with three or more [x, y, height] corners, the first two on the eave, with raised seams that climb from it. */
    deck(m, corners, { seam, pitch = 0.7, thick = 0.06 } = {}) {
      const q = corners.map((c) => xyz(c, c[2])); for (let i = 1; i + 1 < q.length; i++) s.tri(m, q[0], q[i], q[i + 1]); if (!seam) return;
      const [A, B] = corners, l = hypot(B[0] - A[0], B[1] - A[1]), e = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], along = ([x, y]) => (x - A[0]) * e[0] + (y - A[1]) * e[1], rest = [...corners.slice(1), A], n = max(2, Math.round(l / pitch));
      for (let i = 1; i < n; i++) { const u = (i / n) * l; for (let j = 0; j + 1 < rest.length; j++) { const a = along(rest[j]), b = along(rest[j + 1]); if ((a - u) * (b - u) > 0 || abs(a - b) < 1e-6) continue; const t = (u - a) / (b - a), top = rest[j].map((v, k) => v + (rest[j + 1][k] - v) * t); s.bar(seam, xyz([A[0] + e[0] * u, A[1] + e[1] * u], A[2] + (B[2] - A[2]) * (u / l) + 0.02), xyz(top, top[2] + 0.02), thick); break; } }
    },
    /** A window with crossbars at the back of a square hole: `lights` panes wide, with its upper third apart. */
    panes(f, u, w, y0, y1, d, { lights = 2, bar = "paint #f3f0e8", glass = "glass #46525b", thick = 0.07 } = {}) { g.pane(glass, f, u - w / 2, u + w / 2, y0, y1, d); const t = thick, q = d + 0.06; for (const [a, b, c, e] of [[-w / 2, w / 2, y0, y0 + t], [-w / 2, w / 2, y1 - t, y1], [-w / 2, -w / 2 + t, y0, y1], [w / 2 - t, w / 2, y0, y1]]) g.block(bar, f, u + a, u + b, c, e, d, q); for (let i = 1; i < lights; i++) { const v = u - w / 2 + (w * i) / lights; g.block(bar, f, v - t * 0.65, v + t * 0.65, y0, y1, d, q); } const m = y0 + (y1 - y0) * 0.65; g.block(bar, f, u - w / 2, u + w / 2, m - t * 0.6, m + t * 0.6, d, q); g.block(bar, f, u - w / 2, u + w / 2, y0 + (m - y0) * 0.5 - 0.02, y0 + (m - y0) * 0.5 + 0.02, d, q - 0.01); },
    /** What `wall` needs to cut a square hole. `fill` gets how far back it ends. */
    square4(u, w, y0, y1, fill, deep, side) { return { u0: u - w / 2, u1: u + w / 2, y0, y1, deep, side, fill: (_, d) => fill(d) }; },
    /** A frame of molded plaster or stone around a square window, over a sill covered with metal. */
    trim(rim, m, f, u, w, y0, y1, wide = 0.2, d = 0.07, top = wide) { for (const e of [-1, 1]) { const a = u + e * (w / 2), b = a + e * wide; g.block(m, f, min(a, b), max(a, b), y0, y1 + top, 0, d); } g.block(m, f, u - w / 2, u + w / 2, y1, y1 + top, 0, d); g.block(m, f, u - w / 2 - wide - 0.1, u + w / 2 + wide + 0.1, y0 - 0.14, y0, 0, d + 0.1); g.block(rim, f, u - w / 2 - wide - 0.1, u + w / 2 + wide + 0.1, y0, y0 + 0.02, 0.02, d + 0.12); },
    /** A small cornice over a window. */
    hood(rim, m, f, u, w, y, h = 0.32) { g.mould(m, f, u - w / 2, u + w / 2, [[0.05, y - h], [0.1, y - h * 0.5], [0.22, y - 0.08], [0.24, y]]); for (const e of [-1, 1]) { const q = [[0, y - h], [0.05, y - h], [0.1, y - h * 0.5], [0.22, y - 0.08], [0.24, y], [0, y]].map(([d, h2]) => f.at(u + (e * w) / 2, h2, d)); for (let i = 1; i + 1 < q.length; i++) s.tri(m, ...(e > 0 ? [q[0], q[i], q[i + 1]] : [q[0], q[i + 1], q[i]])); } g.block(rim, f, u - w / 2 - 0.05, u + w / 2 + 0.05, y, y + 0.05, 0, 0.3); },
    /** What `wall` needs to cut a round window. `r` is the opening's radius in the wall, `inner` that of the glass at the back of the splay. */
    porthole(m, f, u, y, r, inner, deep, fill, { tall = 1, n = 24, splay = m } = {}) {
      return { u0: u - r, u1: u + r, y0: y - r * tall, y1: y + r * tall, deep: 0, open: true, fill: (_, d) => {
        const at = (q, i, e) => { const a = (i / n) * 2 * PI; return f.at(u + q * cos(a), y + q * tall * sin(a), e); }, edge = (i) => { const a = (i / n) * 2 * PI, k = r / max(abs(cos(a)), abs(sin(a))); return f.at(u + k * cos(a), y + k * tall * sin(a), d); };
        for (let i = 0; i < n; i++) { s.quad(m, at(r, i, d), edge(i), edge(i + 1), at(r, i + 1, d)); s.quad(splay, at(inner, i, d - deep), at(r, i, d), at(r, i + 1, d), at(inner, i + 1, d - deep)); s.tri(fill ?? "glass #39444c", f.at(u, y, d - deep), at(inner, i, d - deep), at(inner, i + 1, d - deep)); }
      } };
    },
    /** A ring of stones around a round window, long and short by turns. */
    stones(m, f, u, y, r, [long, short], d, count = 20) {
      for (let i = 0; i < count; i++) {
        const R = r + (i % 2 ? short : long), a = ((i + 0.04) / count) * 2 * PI, b = ((i + 0.96) / count) * 2 * PI, at = (q, t, e) => f.at(u + q * cos(t), y + q * sin(t), e);
        s.quad(m, at(r, a, d), at(R, a, d), at(R, b, d), at(r, b, d)); s.quad(m, at(R, a, d), at(R, a, 0), at(R, b, 0), at(R, b, d)); s.quad(m, at(r, a, 0), at(R, a, 0), at(R, a, d), at(r, a, d)); s.quad(m, at(r, b, d), at(R, b, d), at(R, b, 0), at(r, b, 0));
      }
    },
    /** A flat band along a line of [right, up] points on a side, `wide` across. */
    ribbon(m, f, points, wide, d0, d1) {
      const w = (i) => (Array.isArray(wide) ? wide[0] + ((wide[1] - wide[0]) * i) / (points.length - 1) : wide), row = points.map((q, i) => { const a = points[max(0, i - 1)], b = points[min(points.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (-(b[1] - a[1]) / l) * w(i) * 0.5, y = ((b[0] - a[0]) / l) * w(i) * 0.5; return [[q[0] + x, q[1] + y], [q[0] - x, q[1] - y]]; });
      for (let i = 0; i + 1 < row.length; i++) { const [a, b] = row[i], [c, e] = row[i + 1]; s.quad(m, f.at(...b, d1), f.at(...e, d1), f.at(...c, d1), f.at(...a, d1)); s.quad(m, f.at(...a, d1), f.at(...c, d1), f.at(...c, d0), f.at(...a, d0)); s.quad(m, f.at(...b, d0), f.at(...e, d0), f.at(...e, d1), f.at(...b, d1)); }
    },
    /** A scroll: a spiral around [right, up] that starts at radius r and angle `from`, in turns. `turn` is 1 or -1. */
    scroll(m, f, [u, y], r, d0, d1, { from = 0, turn = 1, turns = 1.4, wide = r * 0.34 } = {}) {
      const n = 18, pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = (from + turn * turns * t) * 2 * PI, q = r * (1 - 0.82 * t); return [u + q * cos(a), y + q * sin(a)]; }); p.ribbon(m, f, pts, [wide, wide * 0.6], d0, d1);
      p.face(m, f, Array.from({ length: 8 }, (_, i) => [u + r * 0.26 * cos((i * PI) / 4), y + r * 0.26 * sin((i * PI) / 4)]), d1 + 0.02);
      p.face(m, f, Array.from({ length: 14 }, (_, i) => [u + r * cos((i * PI) / 7), y + r * sin((i * PI) / 7)]), d0 + (d1 - d0) * 0.35);
    },
    /** A round limb from one point to another. */
    limb(m, a, b, r, q = r, n = 6) { const d = unit(sub(b, a)), x = unit(cross(abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], d)), y = cross(d, x), ring = (c, e) => Array.from({ length: n }, (_, i) => plus(plus(c, x, e * cos((i / n) * 2 * PI)), y, e * sin((i / n) * 2 * PI))); s.skin(m, [ring(a, r), ring(b, q)], { base: true }); },
    /** A stone vase, or with `flame` one that burns. */
    vase(m, c, y, tall, turn = 12) { const h = tall; g.turned(m, ...c, [[0.2, 0], [0.2, 0.08], [0.1, 0.13], [0.09, 0.2], [0.24, 0.36], [0.28, 0.5], [0.24, 0.62], [0.15, 0.68], [0.18, 0.72], [0.1, 0.8], [0.13, 0.88], [0.02, 1]].map(([r, z]) => [r * h * 0.85, y + z * h]), turn); },
    /** An iron cross with a ball under it. `along` is the way its arms point, in degrees from east. */
    crossOn(c, y0, ball, tip, { r = 0.2, along = 0, arm = 0.28, thick = 0.05, iron = "metal #3a3d3f", gold = "gold #c29a45" } = {}) {
      g.turned(iron, ...c, [[r * 0.7, y0], [r * 0.25, ball - r]], 6); g.turned(gold, ...c, [[0.02, ball - r], [r * 0.75, ball - r * 0.65], [r, ball], [r * 0.75, ball + r * 0.65], [0.02, ball + r]], 12);
      const a = (along * PI) / 180, w = (tip - ball - r) * arm, h = ball + r + (tip - ball - r) * 0.64, at = (e, y) => xyz([c[0] + e * cos(a), c[1] + e * sin(a)], y); s.bar(iron, at(0, ball + r * 0.8), at(0, tip), thick); s.bar(iron, at(-w, h), at(w, h), thick);
      for (const [e, y] of [[-w, h], [w, h], [0, tip]]) s.bar(iron, at(e - thick * 1.4, y), at(e + thick * 1.4, y), thick * 2.4, thick);
    },
    /**
     * A robed statue, `tall` meters from its feet to the top of its head, looking `facing` degrees counterclockwise from east.
     * `hold` is what it carries: staff, cross, slant (a slanted cross), sword, book, saw, club, spear, keys, plank or chalice, or a gesture: raise, open or chest. `hat` is mitre or beard-only (none). `seed` changes its folds and stance.
     */
    figure(m, c, y0, tall, facing, { hold = "book", hat, seed = 0, arm = 1, wings, wide = 1, fine = false } = {}) {
      const a = (facing * PI) / 180, F = [cos(a), sin(a)], R = [sin(a), -cos(a)], sway = (seed % 2 ? 1 : -1) * 0.022, lean = (h) => sway * sin(h * PI * 1.25);
      // [right, up, forward] in parts of its height.
      const at = (x, h, z) => xyz([c[0] + tall * (R[0] * (x + lean(h)) + F[0] * z), c[1] + tall * (R[1] * (x + lean(h)) + F[1] * z)], y0 + tall * h);
      const N = fine ? 28 : 18, k = arm, rings = [[0, 0.15, 0.12], [0.02, 0.165, 0.135], [0.16, 0.15, 0.12], [0.34, 0.142, 0.115], [0.48, 0.135, 0.1], [0.58, 0.128, 0.098], [0.68, 0.14, 0.1], [0.76, 0.15, 0.095], [0.81, 0.132, 0.08], [0.84, 0.075, 0.06], [0.855, 0.045, 0.048]];
      if (fine) {
        // Deep folds that fan out from the raised hip, a bent knee, and a mantle gathered across the waist.
        const wd = (h, q) => { let i = 1; while (i < rings.length - 1 && rings[i][0] < h) i++; const [a0, a1, a2] = rings[i - 1], [b0, b1, b2] = rings[i], t = (h - a0) / (b0 - a0); return q ? a2 + (b2 - a2) * t : a1 + (b1 - a1) * t; }, R = 18;
        const body = (h, t, more = 0) => { const lo = max(0, 1 - h / 0.72), x = cos(t), z = sin(t), fold = (0.12 * lo + 0.015) * (abs(sin(3.5 * t + seed + k * h * 3.2 + 0.5 * sin(9 * h + seed))) * 2 - 1.1), knee = 0.05 * Math.exp(-(((h - 0.33) / 0.12) ** 2)) * max(0, cos(t - PI / 2 + k * 0.6)) ** 3, hem = h < 0.03 ? 0.04 * cos(7 * t + seed) : 0; const q = wide * (1 + fold + hem); return at(wd(h) * q * x + more * x - k * knee * 0.4, h, wd(h, 1) * q * z + knee + more * z); };
        s.skin(m, Array.from({ length: R + 1 }, (_, j) => { const h = (0.855 * j) / R; return Array.from({ length: N }, (_, i) => body(h, (i / N) * 2 * PI)); }), { base: true });
        // The mantle runs from one shoulder, around the front, to the other hip, in ropes of cloth, and one end falls to the knee.
        const rope = (from, to, h0, h1, r, sag = 0.05) => { const n = 9, ring = (i) => { const u = i / n, t = from + (to - from) * u, h = h0 + (h1 - h0) * u - sag * sin(PI * u), o = body(h, t, 0.006), x = body(h, t, 0.006 + r), y = sub(x, o), q = r * (0.55 + 0.45 * sin(PI * min(1, u * 1.15))), l = unit(y); return Array.from({ length: 6 }, (_, j) => { const b = (j / 6) * 2 * PI; return plus([o[0], o[1] + q * tall * sin(b) * 1.15, o[2]], l, q * tall * cos(b)); }); }; for (let i = 0; i < n; i++) { const a0 = ring(i), b0 = ring(i + 1); a0.forEach((v, j) => { const e = (j + 1) % 6; if (k < 0) s.quad(m, v, b0[j], b0[e], a0[e]); else s.quad(m, v, a0[e], b0[e], b0[j]); }); } };
        const L = k > 0 ? PI * 0.98 : PI * 0.02, Q = k > 0 ? PI * 0.04 : PI * 0.96; for (let i = 0; i < 4; i++) rope(L, Q - k * 0.3 * (i % 2), 0.8 - i * 0.05, 0.6 - i * 0.055, 0.036 - i * 0.003, 0.02 + 0.025 * i + 0.012 * sin(seed + i * 2)); for (let i = 0; i < 2; i++) rope(Q - k * 0.2 * i, Q - k * (0.25 + 0.3 * i), 0.56, 0.2 + 0.08 * i, 0.034, 0); rope(k > 0 ? PI * 0.8 : PI * 0.2, k > 0 ? PI * 0.2 : PI * 0.8, 0.8, 0.8, 0.024, 0.06);
      } else s.skin(m, rings.map(([h, w, d]) => Array.from({ length: N }, (_, i) => { const t = (i / N) * 2 * PI, k = 1 + (h < 0.7 ? 0.13 * (1 - h) * cos(6 * t + seed * 1.7 + h * 5) + 0.06 * cos(3 * t - h * 9 + seed) : 0.02 * cos(5 * t)); return at(w * wide * k * cos(t), h, d * wide * k * sin(t)); })), { base: true });
      const head = (h, w, d, z = 0.012) => Array.from({ length: 10 }, (_, i) => { const t = (i / 10) * 2 * PI; return at(w * cos(t), h, z + d * sin(t)); });
      s.skin(m, [head(0.845, 0.036, 0.04), head(0.862, 0.042, 0.05, 0.02), head(0.89, 0.052, 0.062, 0.016), head(0.93, 0.056, 0.064), head(0.965, 0.05, 0.056), head(0.99, 0.03, 0.034), head(1, 0.008, 0.01)]);
      if (fine) for (let i = 0; i < 24; i++) { const t = i * 2.4 + seed, h = 0.89 + 0.105 * ((i * 0.4142) % 1), w = 0.056 * Math.sqrt(max(0.05, 1 - ((h - 0.93) / 0.078) ** 2)), x = w * cos(t), z = w * 1.1 * sin(t); if (z > 0.02 && h < 0.965) continue; const c0 = at(x, h, z), r0 = tall * 0.02; s.skin(m, [-1, 0.1, 1].map((v) => Array.from({ length: 5 }, (_, j) => { const b = (j / 5) * 2 * PI, q = r0 * Math.sqrt(max(0.02, 1 - v * v)); return [c0[0] + q * cos(b), c0[1] + r0 * v, c0[2] - q * sin(b)]; }))); }
      // Hair and a beard.
      s.skin(m, [head(0.8, 0.012, 0.012, 0.085), head(0.835, 0.03, 0.022, 0.075), head(0.87, 0.036, 0.026, 0.055)]);
      if (hat === "mitre") { const e = (x, h, z) => at(x, h, z + 0.012); for (const z of [0.05, -0.05]) { const q = [e(-0.062, 0.955, z), e(0.062, 0.955, z), e(0.07, 1.03, z * 0.7), e(0, 1.13, z * 0.2), e(-0.07, 1.03, z * 0.7)]; for (let i = 1; i < 4; i++) { s.tri(m, q[0], q[i], q[i + 1]); s.tri(m, q[0], q[i + 1], q[i]); } } for (const x of [-1, 1]) { const q = [e(x * 0.062, 0.955, 0.05), e(x * 0.062, 0.955, -0.05), e(x * 0.07, 1.03, -0.035), e(x * 0.07, 1.03, 0.035)]; s.quad(m, ...(x < 0 ? q : q.reverse())); } }
      // The mantle: a thick fold from one shoulder across the body, and its end hanging down.
      if (!fine) { p.limb(m, at(-k * 0.13, 0.78, 0.07), at(k * 0.1, 0.52, 0.12), tall * 0.032, tall * 0.045); p.limb(m, at(k * 0.1, 0.52, 0.12), at(k * 0.155, 0.22, 0.05), tall * 0.045, tall * 0.02); p.limb(m, at(-k * 0.13, 0.78, 0.07), at(-k * 0.1, 0.8, -0.06), tall * 0.032); }
      const limb = (side, elbow, hand) => { const o = fine ? 9 : 6; p.limb(m, at(side * 0.125, 0.775, 0), at(...elbow), tall * 0.046, tall * 0.046, o); if (fine) { p.limb(m, at(...elbow), at(elbow[0] * 0.4 + hand[0] * 0.6, elbow[1] * 0.4 + hand[1] * 0.6, elbow[2] * 0.4 + hand[2] * 0.6), tall * 0.045, tall * 0.05, o); p.limb(m, at(...elbow), at(elbow[0] * 0.92, elbow[1] - 0.13, elbow[2]), tall * 0.042, tall * 0.012, o); } p.limb(m, at(...elbow), at(...hand), tall * 0.037, tall * 0.022, o); p.limb(m, at(...hand), at(hand[0] * 0.97, hand[1] + 0.03, hand[2] + 0.02), tall * 0.022, tall * 0.014); };
      const rod = (x0, h0, z0, x1, h1, z1, w) => s.bar(m, at(x0, h0, z0), at(x1, h1, z1), tall * w);
      limb(-k, [-k * 0.2, 0.6, 0.04], hold === "book" ? [-k * 0.05, 0.64, 0.15] : [-k * 0.09, 0.68, 0.14]);
      const reach = k * 0.21, bare = ["raise", "open", "chalice", "plank", "chest"].includes(hold);
      if (hold === "raise" || hold === "plank") limb(k, [k * 0.24, 0.8, 0.03], [k * 0.25, 1, 0.07]);
      else if (hold === "open") limb(k, [k * 0.22, 0.64, 0.05], [k * 0.33, 0.66, 0.14]);
      else limb(k, [k * 0.205, 0.61, 0.02], hold === "book" ? [k * 0.09, 0.6, 0.15] : [reach, 0.64, 0.13]);
      if (hold === "plank") s.bar(m, at(k * 0.17, 0.5, 0.1), at(k * 0.27, 1.17, 0.06), tall * 0.07, tall * 0.025);
      if (hold === "chalice") s.skin(m, [[0.03, 0.63], [0.01, 0.65], [0.01, 0.69], [0.036, 0.72], [0.04, 0.77]].map(([w, h]) => Array.from({ length: 8 }, (_, i) => at(reach + w * cos((i * PI) / 4), h, 0.15 + w * sin((i * PI) / 4)))));
      if (hold === "staff" || hold === "spear" || hold === "cross" || hold === "crozier") rod(reach, 0, 0.14, reach, hold === "spear" ? 1.12 : 1.06, 0.14, 0.018);
      if (hold === "spear") p.limb(m, at(reach, 1.1, 0.14), at(reach, 1.2, 0.14), tall * 0.022, tall * 0.002, 4);
      if (hold === "cross") { rod(reach - 0.09, 0.96, 0.14, reach + 0.09, 0.96, 0.14, 0.02); }
      if (hold === "crozier") for (let i = 0; i < 8; i++) { const q = (t) => { const b = (t / 8) * 2 * PI * 1.1; return [reach + k * 0.05 * (1 - cos(b) * (1 - t / 16)) - 0, 1.06 + 0.055 * sin(b), 0.14]; }; rod(...q(i), ...q(i + 1), 0.018); }
      if (hold === "slant") { rod(-0.2, 0.02, 0.17, 0.24, 0.86, 0.13, 0.036); rod(0.2, 0.02, 0.17, -0.22, 0.8, 0.13, 0.036); }
      if (hold === "sword") { rod(reach, 0.02, 0.14, reach, 0.66, 0.14, 0.02); rod(reach - 0.055, 0.6, 0.14, reach + 0.055, 0.6, 0.14, 0.018); }
      if (hold === "saw") { const q = [at(reach - 0.03, 0.1, 0.14), at(reach + 0.045, 0.1, 0.14), at(reach + 0.03, 0.75, 0.14), at(reach - 0.02, 0.75, 0.14)]; s.quad(m, ...q); s.quad(m, ...[...q].reverse()); }
      if (hold === "club") p.limb(m, at(reach, 0.08, 0.14), at(reach, 0.68, 0.13), tall * 0.035, tall * 0.016);
      if (hold === "keys") { rod(-k * 0.09, 0.74, 0.17, -k * 0.09, 0.56, 0.17, 0.018); rod(-k * 0.09, 0.57, 0.17, -k * 0.04, 0.57, 0.17, 0.02); }
      if (hold !== "keys" && hold !== "crozier" && !bare) { const b = [[-0.05, 0.62], [0.05, 0.62], [0.05, 0.74], [-0.05, 0.74]].map(([x, h]) => [x + (hold === "book" ? 0.01 : -k * 0.1), h + 0.01]); const front = b.map(([x, h]) => at(x, h, 0.185)), back = b.map(([x, h]) => at(x, h, 0.15)); s.quad(m, ...[...front].reverse()); front.forEach((q, i) => { const n = (i + 1) % 4; s.quad(m, back[n], back[i], q, front[n]); }); }
      if (wings) for (const e of [-1, 1]) { const q = [[0.08, 0.62], [0.34, 0.6], [0.42, 0.86], [0.26, 0.96], [0.1, 0.8]].map(([x, h]) => at(e * x, h, -0.07)); for (let i = 1; i < 4; i++) { s.tri(m, q[0], q[i], q[i + 1]); s.tri(m, q[0], q[i + 1], q[i]); } }
    },
  };
  return p;
}

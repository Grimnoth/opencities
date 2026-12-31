// The rides of an amusement park, shared by the scripts that draw Gröna Lund in Stockholm and Liseberg in Gothenburg: coaster tracks with their posts and trains, open towers, seats and tents.
import { shape } from "./tools.mjs";

const { PI, cos, sin, hypot, max, round } = Math, BULB = "lamp #ffe2a0", CREAM = "paint #efe3c6", GOLD = "gold #c79b45";
/** Tools for one drawing, from its `kit` and the `more` made with it. `afar` collects the plain shapes that show from far away. */
export function rides({ s, P, local, land }, x) {
  /** The track every `step` meters, with smooth heights made from the levels. On a hill, `ground` counts the levels from the ground below. Each of `peaks` is a spot with extra height as [meters east, meters north, height, meters before, meters after]. */
  function path(list, level, { step = 2.5, soft = 4, wave = () => 0, ground = false, peaks = [] } = {}) {
    const p = list.map(([a, b, l]) => [...local([a, b]), level[l]]), out = []; let left = 0;
    for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], d = hypot(b[0] - a[0], b[1] - a[1]); let t = left; for (; t < d; t += step) out.push([a[0] + ((b[0] - a[0]) * t) / d, a[1] + ((b[1] - a[1]) * t) / d, b[2]]); left = t - d; }
    const n = out.length; let z = out.map((q) => q[2] + (ground ? land(q[0], q[1]) : 0));
    for (const [a, b, tall, before, after] of peaks) { const [u, v] = local([a, b]); let top = 0; out.forEach((q, i) => { if (hypot(q[0] - u, q[1] - v) < hypot(out[top][0] - u, out[top][1] - v)) top = i; }); z = z.map((h, i) => { const far = (((i - top + n * 1.5) % n) - n / 2) * step, wide = far < 0 ? before : after; return h + tall * Math.exp(-((far / wide) ** 2) * 2); }); } for (let r = 0; r < 3; r++) z = z.map((_, i) => { let sum = 0; for (let j = -soft; j <= soft; j++) sum += z[(i + j + n) % n]; return sum / (2 * soft + 1); });
    const flat = out.map((_, i) => [0, 1].map((c) => (out[(i + n - 1) % n][c] + 2 * out[i][c] + out[(i + 1) % n][c]) / 4)); return flat.map(([u, v], i) => [u, v, z[i] + wave((i / n) * 2 * PI)]);
  }
  /** A square pipe along a closed line of [u, v, z] spots, `aside` meters to the right and `down` meters below. */
  function pipe(m, p, w, aside = 0, down = 0) {
    const n = p.length, rings = p.map((q, i) => { const a = p[(i + n - 1) % n], b = p[(i + 1) % n], d = hypot(b[0] - a[0], b[1] - a[1]) || 1, r = [(b[1] - a[1]) / d, -(b[0] - a[0]) / d]; return [[1, -1], [-1, -1], [-1, 1], [1, 1]].map(([e, f]) => P(q[0] + r[0] * (aside + e * w), q[1] + r[1] * (aside + e * w), q[2] - down + f * w)); });
    s.skin(m, [...rings, rings[0]], { cap: false });
  }
  const across = (p, i) => { const n = p.length, a = p[(i + n - 1) % n], b = p[(i + 1) % n], d = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / d, -(b[0] - a[0]) / d]; };
  /** What shows from far away: one plain ribbon for the track with a few legs, because rails and posts are too thin to load with the city. */
  const afar = shape(), sheet = (m, a, b, c, d) => { const l = hypot(b[0] - a[0], b[2] - a[2]) || 1, n = [((b[2] - a[2]) / l) * 0.3, 0, (-(b[0] - a[0]) / l) * 0.3], back = (p) => p.map((v, i) => v + n[i]); afar.quad(m, a, b, c, d); afar.quad(m, back(d), back(c), back(b), back(a)); };
  const ribbon = (p, m, leg) => { const q = p.filter((_, i) => i % 4 === 0); q.forEach(([u, v, z], i) => { const [a, b, c] = q[(i + 1) % q.length], g = land(u, v); sheet(m, P(u, v, z - 0.8), P(a, b, c - 0.8), P(a, b, c + 0.3), P(u, v, z + 0.3)); if (i % 2 === 0 && z > g + 4) { const d = hypot(a - u, b - v) || 1, e = [((a - u) / d) * 0.35, ((b - v) / d) * 0.35]; sheet(leg, P(u - e[0], v - e[1], g), P(u + e[0], v + e[1], g), P(u + e[0], v + e[1], z), P(u - e[0], v - e[1], z)); } }); };
  /** Rails with a spine under them, ties between, and posts down to the ground. */
  function steel(p, { rail, spine, post, every, thick = 0.22, gauge = 0.55, pipes = 0.09, back = 0.2 }) {
    ribbon(p, rail, post); for (const e of [-gauge, gauge]) pipe(rail, p, pipes, e); pipe(spine, p, back, 0, 0.55);
    p.forEach((q, i) => { const r = across(p, i); if (i % 2 === 0) s.bar(spine, P(q[0] - r[0] * gauge, q[1] - r[1] * gauge, q[2] - 0.12), P(q[0] + r[0] * gauge, q[1] + r[1] * gauge, q[2] - 0.12), 0.1);
      if (i % every || q[2] < 2.5) return; const g = land(q[0], q[1]) - 0.3; if (p.some((w) => w[2] < q[2] - 2 && hypot(w[0] - q[0], w[1] - q[1]) < 1.7)) return;
      s.bar(post, P(q[0], q[1], g), P(q[0], q[1], q[2] - 0.7), thick * 2); if (q[2] > 14) { const o = 3.2; s.bar(post, P(q[0] + r[0] * o, q[1] + r[1] * o, g), P(q[0], q[1], q[2] - 1), thick * 1.6); } });
  }
  /** Cars on the track, as small boxes in a row. */
  const train = (p, from, cars, m, w = 1.3) => { for (let c = 0; c < cars; c++) { const i = (from + c) % p.length, a = p[i], b = p[(i + 1) % p.length], q = (t, h) => P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + h); s.bar(m, q(0.08, 0.5), q(0.88, 0.5), w, 0.7); for (const t of [0.3, 0.68]) s.bar("paint #2b2f38", q(t, 0.8), q(t, 1.45), w * 0.75, 0.22); } };

  /** Where on the track a train of `cars` stands most level, above the ground's own tracks. */
  const level = (p, cars) => { const bump = (i) => { let most = 0; for (let j = 0; j < cars; j++) most = max(most, Math.abs(p[(i + j + 1) % p.length][2] - p[(i + j) % p.length][2])); return most; }; return p.map((q, i) => [bump(i) - q[2] / 1000, i]).sort((a, b) => a[0] - b[0])[0][1]; };

  /** A square mast of open steel, `w` meters wide. */
  function mast(u, v, z0, z1, w, m, brace = m, step = w * 1.5) {
    afar.bar(m, P(u, v, z0), P(u, v, z1), w * 0.6); const h = w / 2, c = [[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => [u + a, v + b]); for (const p of c) s.bar(m, P(...p, z0), P(...p, z1), w * 0.17);
    const n = max(2, round((z1 - z0) / step)), d = (z1 - z0) / n; for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = c[j], b = c[(j + 1) % 4], z = z0 + i * d; s.bar(brace, P(...a, z + d), P(...b, z + d), w * 0.08); s.bar(brace, P(...((i + j) % 2 ? a : b), z), P(...((i + j) % 2 ? b : a), z + d), w * 0.07); }
  }
  const seats = (u, v, z, r, n, m) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; s.bar(m, P(u + r * cos(a), v + r * sin(a), z), P(u + r * cos(a), v + r * sin(a), z + 1.3), 0.55, 0.45); } };
  /** A striped tent from [height, radius] pairs, with a row of lamps along its edge. */
  function tent(u, v, g, r, z, rise, a, b, n = 20) { const q = (i, d) => [u + d * cos((i / n) * 2 * PI), v + d * sin((i / n) * 2 * PI)]; for (let i = 0; i < n; i++) { const m = i % 2 ? a : b; s.tri(m, P(...q(i, r), g + z), P(...q(i + 1, r), g + z), P(u, v, g + z + rise)); s.quad(m, P(...q(i, r), g + z - 0.7), P(...q(i + 1, r), g + z - 0.7), P(...q(i + 1, r), g + z), P(...q(i, r), g + z)); s.bar(BULB, P(...q(i + 0.5, r + 0.02), g + z - 0.45), P(...q(i + 0.5, r + 0.02), g + z - 0.2), 0.2); } x.turned(CREAM, u, v, [[g + z - 0.68, 0.5], [g + z - 0.66, r - 0.05]], n, 0); x.turned(GOLD, u, v, [[g + z + rise - 0.1, 0.12], [g + z + rise + 0.3, 0.4], [g + z + rise + 0.7, 0.05]], 8); }
  /** A wooden coaster: `rail` colored rails on a forest of posts and braces. */
  function wooden(p, { rail, post }) {
    ribbon(p, post, post); for (const e of [-0.65, 0.65]) pipe(rail, p, 0.16, e); for (const e of [-1.35, 1.35]) pipe(post, p, 0.06, e, -0.7);
    const foot = (q, r, e) => { const u = q[0] + r[0] * e * 1.5, v = q[1] + r[1] * e * 1.5; return [u, v, land(u, v) - 0.3]; };
    p.forEach((q, i) => { const r = across(p, i); s.bar(rail, P(q[0] - r[0] * 1.4, q[1] - r[1] * 1.4, q[2] - 0.25), P(q[0] + r[0] * 1.4, q[1] + r[1] * 1.4, q[2] - 0.25), 0.14); const a = foot(q, r, -1), b = foot(q, r, 1), h = q[2] - 0.3; for (const c of [a, b]) s.bar(post, P(...c), P(c[0], c[1], h), 0.2);
      for (let z = a[2] + 2.8, j = i; z < h - 0.6; z += 3.4, j++) { s.bar(post, P(a[0], a[1], z), P(b[0], b[1], z), 0.11); s.bar(post, ...(j % 2 ? [P(a[0], a[1], z), P(b[0], b[1], z - 3.2)] : [P(b[0], b[1], z), P(a[0], a[1], z - 3.2)]), 0.09); }
      const n = p[(i + 1) % p.length], w = foot(n, across(p, (i + 1) % p.length), 1); if (hypot(w[0] - b[0], w[1] - b[1]) < 5) for (let z = b[2] + 3.4; z < h - 0.4 && z < n[2] - 0.7; z += 3.4) s.bar(post, P(b[0], b[1], z), P(w[0], w[1], i % 2 ? z : z - 3.2), 0.09); });
  }
  return { path, pipe, across, afar, ribbon, steel, train, level, mast, seats, tent, wooden };
}

// Parque Constitución in Culiacán, in three models: the park with its courts, the zoo, and the baseball ground.
// Outlines and paths are from OpenStreetMap (ODbL). Colors, roofs, and what stands between them follow an aerial photo by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0), which was laid over the map with its courts and roofs.
// All points are meters east and north of the map's center. `culiacan.mjs` hands over its drawing tools as K.
const { PI, cos, sin, min, max, hypot, abs } = Math;
const WHITE = "paint #f0efe9", GRAY = "concrete #a9a59b", PALE = "concrete #aaa292", STEEL = "metal #8f9599", PIPE = "metal #5b6063", MESH = "metal #45584c", RED = "paint #a84a40", GREEN = "paint #3f8a5c", BLUE = "paint #4a7ea6", TEAL = "paint #4aa58e", PINK = "stone #b9776a", SAND = "stone #c6ab8d", LAWN = "lawn #6f8449", PLANT = "planting #55713e", LAMP = "lamp #fff1d0";
const quad = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** The tools of one model: `s` is the full shape and `light` the one for far away. */
function tools(K) {
  const { ground, pave, strip, lerp, len, up3, away, ccw, grow, area } = K, s = K.shape(), light = K.shape(), both = [s, light], solid = [];
  const mid = (r) => r.reduce((t, p) => [t[0] + p[0] / r.length, t[1] + p[1] / r.length], [0, 0]);
  /** A four-sided outline in its own directions, from its middle: u runs along its first side, or along its longer one. */
  const frame = (ring, longest = true) => {
    const r = ccw(ring), i = longest && len(r[1], r[2]) > len(r[0], r[1]) ? 1 : 0, [a, b, c, e] = [0, 1, 2, 3].map((k) => r[(i + k) % 4]), L = (len(a, b) + len(c, e)) / 2, W = (len(b, c) + len(e, a)) / 2, m = mid(r), p = lerp(a, e, 0.5), q = lerp(b, c, 0.5), l = len(p, q), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], g = ground(...m);
    const at = (u, v) => [m[0] + d[0] * u - d[1] * v, m[1] + d[1] * u + d[0] * v];
    return { U: L / 2, V: W / 2, g, d, at, up: (u, v, h) => up3(at(u, v), h), P: (u, v, h) => { const [x, y] = at(u, v); return [x, g + h, -y]; }, box: (u0, v0, u1, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)] };
  };
  const lay = (t, ring, m, h) => pave(t, ccw(ring), m, h);
  const line = (f, u0, v0, u1, v1, m = WHITE, w = 0.07) => lay(s, strip(f.at(u0, v0), f.at(u1, v1), w), m, 0.125);
  const lines = (f, ...rows) => rows.forEach((r) => line(f, ...r));
  const arc = (f, u, v, r, a0, a1, n = 16, m = WHITE, w = 0.07) => { const q = (k) => { const a = a0 + ((a1 - a0) * k) / n; return [u + r * cos(a), v + r * sin(a)]; }; for (let k = 0; k < n; k++) line(f, ...q(k), ...q(k + 1), m, w); };
  const disc = (f, u, v, r, m, h, a0 = 0, a1 = 2 * PI, n = 18) => lay(s, Array.from({ length: n + (a1 - a0 < 6 ? 1 : 0) }, (_, k) => { const a = a0 + ((a1 - a0) * k) / n; return f.at(u + r * cos(a), v + r * sin(a)); }), m, h);
  const box = (ts, m, f, u0, v0, u1, v1, h0, h1) => { for (const t of ts) t.skin(m, [h0, h1].map((h) => [f.P(u0, v0, h), f.P(u1, v0, h), f.P(u1, v1, h), f.P(u0, v1, h)]), { base: h0 > 0.2 }); };
  /** A thin upright of three sides, for what a fence has hundreds of. */
  const rod = (t, m, p, h, r = 0.02) => { const q = [0, 1, 2].map((k) => [p[0] + r * cos((k * 2 * PI) / 3), p[1], p[2] - r * sin((k * 2 * PI) / 3)]); q.forEach((a, k) => { const b = q[(k + 1) % 3]; t.quad(m, a, b, [b[0], b[1] + h, b[2]], [a[0], a[1] + h, a[2]]); }); };
  /** The edges of a way of some width, with its corners joined. */
  const sides = (pts, w) => {
    const shut = len(pts[0], pts.at(-1)) < 0.1, r = shut ? pts.slice(0, -1) : pts, n = r.length, out = r.map((p, i) => {
      const a = r[i - 1] ?? (shut ? r[n - 1] : null), b = r[i + 1] ?? (shut ? r[0] : null), dir = (x, y) => { const l = len(x, y); return [(y[0] - x[0]) / l, (y[1] - x[1]) / l]; }, e = a ? dir(a, p) : dir(p, b), f = b ? dir(p, b) : e, k = max(0.5, 1 + e[0] * f[0] + e[1] * f[1]), m = [-(e[1] + f[1]) / k, (e[0] + f[0]) / k];
      return (o) => [p[0] + m[0] * o, p[1] + m[1] * o];
    });
    return (o) => { const l = out.map((q) => q(o)); return shut ? [...l, l[0]] : l; };
  };
  const ribbon = (t, pts, o0, o1, m, h) => { const q = sides(pts, 1), a = q(o0), b = q(o1); for (let i = 0; i + 1 < a.length; i++) lay(t, [a[i], a[i + 1], b[i + 1], b[i]], m, h); };
  const walk = (pts, w, m = PALE, edge = "concrete #9b8f7e", h = 0.05) => { ribbon(s, pts, -w / 2, w / 2, m, h); ribbon(light, pts, -w / 2, w / 2, m, h); for (const e of [-1, 1]) ribbon(s, pts, e * w / 2 - 0.12, e * w / 2 + 0.12, edge, h + 0.03); };
  const steps = (pts, gap, fn, start = gap / 2) => { let next = start; let run = 0; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = len(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; while (next < run + l) { fn(lerp(a, b, (next - run) / l), d); next += gap; } run += l; } };
  const free = (p) => !solid.some((r) => K.holds(p, r));
  const lamp = (p, d = [1, 0]) => { if (!free(p)) return; const P = (o, h) => { const q = up3(p, h); return [q[0] + d[0] * o, q[1], q[2] - d[1] * o]; }; s.bar("concrete #bdb7ab", P(0, 0), P(0, 0.35), 0.4); s.bar("metal #3f4648", P(0, 0.3), P(0, 4.6), 0.12); s.bar("metal #3f4648", P(0, 4.5), P(0.9, 4.75), 0.07); s.bar(LAMP, P(0.75, 4.68), P(1.35, 4.72), 0.24, 0.08); };
  const bin = (p) => { if (!free(p)) return; const [x, y, z] = up3(p); s.bar(PIPE, [x, y, z], [x, y + 0.5, z], 0.06); s.skin("paint #3d6f55", [[0.2, 0.3], [0.25, 0.95]].map(([r, h]) => K.round(r, y + h, 8, x, z)), { base: true }); };
  const bench = (p, d, m = "concrete #d5d0c4") => { if (free(p)) K.bench(s, p, d, m); };
  /** Lamps, benches and bins beside a walk. */
  const furnish = (pts, w, { lamps = 24, seats = 30, side = 1 } = {}) => {
    steps(pts, lamps, (p, d) => lamp([p[0] - d[1] * (w / 2 + 0.6) * side, p[1] + d[0] * (w / 2 + 0.6) * side], [d[1] * side, -d[0] * side]));
    steps(pts, seats, (p, d) => { const q = (o, a = 0) => [p[0] + d[1] * o * side + d[0] * a, p[1] - d[0] * o * side + d[1] * a]; bench(q(w / 2 + 0.6), [-d[0] * side, -d[1] * side]); bin(q(w / 2 + 0.6, 1.8)); }, seats * 0.7);
  };
  /** A tall pole with floodlights, looking one way. */
  const flood = (p, look, high = 10, wide = 1.6) => { const q = up3(p), l = hypot(...look), d = [look[0] / l, look[1] / l], P = (a, o, h) => [q[0] + d[0] * o - d[1] * a, q[1] + h, q[2] - (d[1] * o + d[0] * a)]; for (const t of both) t.bar("paint #d9dad6", P(0, 0, 0), P(0, 0, high), 0.18); s.bar("paint #d9dad6", P(-wide / 2, 0, high - 0.1), P(wide / 2, 0, high - 0.1), 0.09); for (const a of [-0.38, 0, 0.38]) { s.bar("paint #eceae4", P(a * wide, 0.05, high), P(a * wide, 0.4, high - 0.14), 0.42, 0.34); s.bar("lamp #fff4d6", P(a * wide, 0.4, high - 0.14), P(a * wide, 0.46, high - 0.17), 0.36, 0.28); } };
  /** Posts, rails and a mesh, drawn as a coarse grid of wires. `cloth` is a windbreak on its lower part. */
  const cage = (pts, high, { post = 3, m = PIPE, wire = 1, cloth, gaps = [] } = {}) => {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]], n = max(1, Math.round(len(a, b) / post)), at = (k) => lerp(a, b, k / n);
      for (let k = 0; k <= n; k++) { if (k < n || i === pts.length - 1) s.bar(m, up3(at(k)), up3(at(k), high), 0.07);
        if (k === n || gaps.some((g) => len(g, at(k + 0.5)) < post * 0.6)) continue;
        for (const h of [0.06, high / 2, high - 0.03]) s.bar(m, up3(at(k), h), up3(at(k + 1), h), 0.045);
        const c = max(1, Math.round(post / wire)); for (let j = 1; j < c; j++) rod(s, MESH, up3(at(k + j / c), 0.06), high - 0.1, 0.014); for (let h = wire; h < high - 0.3; h += wire) s.quad(MESH, up3(at(k), h), up3(at(k + 1), h), up3(at(k + 1), h + 0.025), up3(at(k), h + 0.025)), s.quad(MESH, up3(at(k + 1), h), up3(at(k), h), up3(at(k), h + 0.025), up3(at(k + 1), h + 0.025));
        if (cloth) for (const [p, q] of [[k, k + 1], [k + 1, k]]) s.quad(cloth, up3(at(p), 0.1), up3(at(q), 0.1), up3(at(q), high * 0.62), up3(at(p), high * 0.62)); }
    }
  };
  /** The park's edge: a low wall with an iron fence on it. No open photo shows it, so it is a plain one. */
  const fence = (pts, { high = 2.3, wall = "concrete #aaa498", m = "metal #6d7476", gap = 0.42, gates = [] } = {}) => {
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]], n = max(1, Math.round(len(a, b) / 3)), at = (k) => lerp(a, b, k / n);
      for (let k = 0; k < n; k++) {
        if (gates.some(([g, r]) => len(g, at(k + 0.5)) < r)) continue;
        for (const t of both) t.bar(wall, up3(at(k), 0.22), up3(at(k + 1), 0.22), 0.22, 0.56);
        s.bar(wall, up3(at(k)), up3(at(k), high + 0.1), 0.26); s.bar(m, up3(at(k), high - 0.15), up3(at(k + 1), high - 0.15), 0.05); s.bar(m, up3(at(k), 0.7), up3(at(k + 1), 0.7), 0.05);
        const c = Math.round(len(a, b) / n / gap); for (let j = 1; j < c; j++) rod(s, m, up3(at(k + j / c), 0.5), high - 0.5, 0.018);
      }
    }
  };
  /** Two pillars with a beam and two open leaves of bars. `d` points into the park. */
  const gate = (p, d, wide = 5, m = "concrete #aaa498", high = 3) => {
    const l = hypot(...d), n = [d[0] / l, d[1] / l], at = (a, o) => [p[0] - n[1] * a + n[0] * o, p[1] + n[0] * a + n[1] * o];
    for (const e of [-1, 1]) { const c = at((e * wide) / 2, 0); for (const t of both) t.bar(m, up3(c, -0.1), up3(c, high), 0.6); s.bar("concrete #b8b0a0", up3(c, high), up3(c, high + 0.16), 0.78); for (const h of [0.2, 1.1, 2]) s.bar("metal #6d7476", up3(at((e * wide) / 2 - e * 0.3, 0.3), h), up3(at((e * wide) / 2 - e * 0.1, wide / 2), h), 0.05); for (let k = 0; k <= 10; k++) rod(s, "metal #6d7476", up3(at((e * wide) / 2 - e * (0.3 - 0.02 * k), 0.3 + ((wide / 2 - 0.3) * k) / 10), 0.12), 2, 0.018); }
    lay(s, [at(-wide / 2, -2), at(wide / 2, -2), at(wide / 2, 3), at(-wide / 2, 3)], "concrete #b9b1a2", 0.065);
  };
  /** A roof bent across v, from u0 to u1: a thin sheet with steel arches and posts beneath. `bend(t)` is its height at t from -1 to 1. */
  const vault = (f, { m, u0 = -f.U, u1 = f.U, V = f.V, low = 6, rise = 3, bays = 6, post = "paint #e7e6df", feet = 0.4, n = 12 }) => {
    const bend = (t) => low + rise * (1 - t * t);
    for (const t of both) { const k = t === s ? n : 4; for (let i = 0; i < k; i++) { const [a, b] = [i, i + 1].map((j) => -1 + (2 * j) / k); for (const [dy, e] of [[0, -99], [-0.12, 99]]) away(t, m, f.P(0, 0, e), f.P(u0, a * V, bend(a) + dy), f.P(u1, a * V, bend(a) + dy), f.P(u1, b * V, bend(b) + dy), f.P(u0, b * V, bend(b) + dy)); } }
    for (const u of [u0, u1]) for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((j) => -1 + (2 * j) / n); s.bar(m, f.P(u, a * V, bend(a) - 0.12), f.P(u, b * V, bend(b) - 0.12), 0.14, 0.34); }
    for (let i = 0; i <= bays; i++) {
      const u = u0 + feet + ((u1 - u0 - feet * 2) * i) / bays, q = (t, d) => f.P(u, t * (V - feet), bend(t) - d);
      for (const e of [-1, 1]) for (const t of both) t.bar(post, f.up(u, e * (V - feet), -0.2), q(e, 0.2), 0.3);
      for (let j = 0; j < 8; j++) { const [a, b] = [j, j + 1].map((k) => -1 + k / 4); s.bar(post, q(a, 0.25), q(b, 0.25), 0.1); s.bar(post, q(a * 0.97, 0.85), q(b * 0.97, 0.85), 0.08); s.bar(post, q(a, 0.25), q((a + b) / 2 * 0.97, 0.85), 0.05); s.bar(post, q((a + b) / 2 * 0.97, 0.85), q(b, 0.25), 0.05); }
    }
    for (const t of [-0.66, -0.33, 0, 0.33, 0.66]) s.bar(post, f.P(u0, t * V, bend(t) - 0.2), f.P(u1, t * V, bend(t) - 0.2), 0.08);
  };
  /** A hoop on its post behind the end line. `e` is the end, -1 or 1. */
  const hoop = (f, e, U, v = 0, reach = 1.2) => {
    const Q = (o, w, h) => f.up(e * (U - o), v + w, h), M = "metal #4b5357"; s.bar(M, Q(-0.9, 0, 0), Q(-0.9, 0, 3), 0.18); s.bar(M, Q(-0.9, 0, 2.9), Q(reach - 0.05, 0, 3.25), 0.12); s.bar(M, Q(-0.9, 0, 2.2), Q(reach - 0.4, 0, 3.05), 0.07);
    s.bar("paint #eeeeea", Q(reach, -0.9, 3.42), Q(reach, 0.9, 3.42), 0.05, 1.05); s.bar("paint #b5483a", Q(reach + 0.035, -0.3, 3.3), Q(reach + 0.035, 0.3, 3.3), 0.02, 0.05);
    const R = "paint #d2622f", c = reach + 0.38, q = (k, r, h) => Q(c + r * cos((k * PI) / 4), r * sin((k * PI) / 4), h); for (let k = 0; k < 8; k++) { s.bar(R, q(k, 0.23, 3.05), q(k + 1, 0.23, 3.05), 0.03); s.bar("paint #e9e9e4", q(k, 0.22, 3.04), q(k + 1, 0.13, 2.62), 0.012); }
  };
  /** A basketball court inside its lines, on a painted slab. */
  const basket = (ring, { floor, key = floor, edge, lineColor = WHITE, out = 1.2, hoops = true, stripes }) => {
    const f = frame(ring), k = min(1, f.V / 7), { U, V } = f; solid.push(grow(ring, 1)); for (const t of both) lay(t, f.box(-U - out, -V - out * 0.8, U + out, V + out * 0.8), edge, 0.075); lay(s, f.box(-U, -V, U, V), floor, 0.1); lay(light, f.box(-U, -V, U, V), floor, 0.1);
    if (stripes) for (const e of [-1, 1]) lay(s, f.box(...(e > 0 ? [U + out - 1.6, -V] : [-U - out, -V]), ...(e > 0 ? [U + out, V] : [-U - out + 1.6, V])), stripes, 0.1);
    const L = (...r) => line(f, ...r, lineColor), A = (u, v, r, a, b, n) => arc(f, u, v, r, a, b, n, lineColor);
    L(-U, -V, U, -V); L(-U, V, U, V); L(-U, -V, -U, V); L(U, -V, U, V); L(0, -V, 0, V); disc(f, 0, 0, 1.8 * k, key, 0.11); A(0, 0, 1.8 * k, 0, 2 * PI, 18);
    for (const e of [-1, 1]) {
      const K0 = 5.8 * k, w = 2.45 * k, r = 6.75 * k, c = 1.575 * k, turn = Math.acos(min(1, c / r)); void turn; lay(s, f.box(...(e > 0 ? [U - K0, -w, U, w] : [-U, -w, -U + K0, w])), key, 0.11); disc(f, e * (U - K0), 0, 1.8 * k, key, 0.11, e > 0 ? PI / 2 : -PI / 2, e > 0 ? (PI * 3) / 2 : PI / 2, 10);
      L(e * U, -w, e * (U - K0), -w); L(e * U, w, e * (U - K0), w); L(e * (U - K0), -w, e * (U - K0), w); A(e * (U - K0), 0, 1.8 * k, e > 0 ? PI / 2 : -PI / 2, e > 0 ? (PI * 3) / 2 : PI / 2, 10); A(e * (U - c), 0, min(r, V - 0.3), e > 0 ? PI / 2 : -PI / 2, e > 0 ? (PI * 3) / 2 : PI / 2, 18); for (const v of [-1, 1]) L(e * U, v * min(r, V - 0.3), e * (U - c), v * min(r, V - 0.3));
      if (hoops) hoop(f, e, U, 0, 1.2 * k);
    }
    return f;
  };
  const net = (f, v, h, low = 0.05, post = "metal #41494d") => { for (const e of [-1, 1]) s.bar(post, f.up(0, e * v, 0), f.up(0, e * v, h + 0.05), 0.09); s.bar("paint #ecebe6", f.up(0, -v, h - 0.03), f.up(0, v, h - 0.03), 0.03, 0.07); const N = "dull #2f3a36"; for (let y = low; y < h - 0.1; y += 0.22) s.bar(N, f.up(0, -v, y), f.up(0, v, y), 0.016); for (let k = 1; k < v * 4; k++) rod(s, N, f.up(0, -v + k / 2, low), h - low - 0.05, 0.009); };
  /** A tennis court drawn at the lines that the map has. */
  const tennis = (ring, m) => { const f = frame(ring), u = min(11.88, f.U), v = min(5.48, f.V), w = v * 0.75; for (const t of both) lay(t, f.box(-u - 0.3, -v - 0.3, u + 0.3, v + 0.3), m, 0.1); lines(f, [-u, -v, u, -v], [-u, v, u, v], [-u, -v, -u, v], [u, -v, u, v], [-u, -w, u, -w], [-u, w, u, w], [-6.4, -w, -6.4, w], [6.4, -w, 6.4, w], [-6.4, 0, 6.4, 0], [-u, 0, -u + 0.3, 0], [u, 0, u - 0.3, 0]); net(f, v + 0.6, 1); return f; };
  const goal = (f, e, U, wide, high, deep = 1.8) => { const Q = (o, w, h) => f.up(e * (U + o), w, h), M = "paint #f1f1ec", N = "paint #c9cdca"; for (const w of [-wide / 2, wide / 2]) { s.bar(M, Q(0, w, 0), Q(0, w, high), 0.12); s.bar(M, Q(0, w, high), Q(deep * 0.45, w, high), 0.06); s.bar(M, Q(deep * 0.45, w, high), Q(deep, w, 0.05), 0.06); } s.bar(M, Q(0, -wide / 2, high), Q(0, wide / 2, high), 0.12); s.bar(M, Q(deep, -wide / 2, 0.05), Q(deep, wide / 2, 0.05), 0.06); const n = Math.round(wide / 0.5); for (let k = 1; k < n; k++) { const w = -wide / 2 + (wide * k) / n; s.bar(N, Q(deep * 0.45, w, high), Q(deep, w, 0.05), 0.016); } for (let k = 0; k < 5; k++) { const t = k / 5; s.bar(N, Q(deep * (0.45 + 0.55 * t), -wide / 2, high * (1 - t)), Q(deep * (0.45 + 0.55 * t), wide / 2, high * (1 - t)), 0.016); } };
  /** A field of artificial turf, mown-looking in bands, with its lines and goals. */
  const soccer = (ring, { a = "paint #4c7d42", b = "paint #457439", full = true, band = 10 } = {}) => {
    const f = frame(ring), { U, V } = f, u = U - 1.5, v = V - 1.5, n = max(4, Math.round((2 * U) / band)); solid.push(ring); lay(light, f.box(-U, -V, U, V), a, 0.08); for (let k = 0; k < n; k++) lay(s, f.box(-U + (2 * U * k) / n, -V, -U + (2 * U * (k + 1)) / n, V), k % 2 ? a : b, 0.08);
    const k = full ? 1 : 0.5, L = (...r) => line(f, ...r, WHITE, 0.12), box = (d, w) => { for (const e of [-1, 1]) { L(e * u, -w, e * (u - d), -w); L(e * u, w, e * (u - d), w); L(e * (u - d), -w, e * (u - d), w); } };
    L(-u, -v, u, -v); L(-u, v, u, v); L(-u, -v, -u, v); L(u, -v, u, v); L(0, -v, 0, v); arc(f, 0, 0, 9.15 * k, 0, 2 * PI, 32, WHITE, 0.12); box(16.5 * k, min(v - 2, 20.15 * k)); if (full) { box(5.5, 9.16); const w = Math.acos(5.5 / 9.15); for (const e of [-1, 1]) arc(f, e * (u - 11), 0, 9.15, e > 0 ? PI - w : -w, e > 0 ? PI + w : w, 8, WHITE, 0.12); }
    for (const e of [-1, 1]) { disc(f, e * (u - 11 * k), 0, 0.16, WHITE, 0.125, 0, 2 * PI, 8); goal(f, e, u, full ? 7.32 : 4, full ? 2.44 : 2, full ? 2 : 1.2); }
    return f;
  };
  const merge = (o) => { for (const [from, to] of [[o.s, s], [o.light, light]]) for (const [m, p] of from.sets) for (let i = 0; i < p.length; i += 9) to.tri(m, p.slice(i, i + 3), p.slice(i + 3, i + 6), p.slice(i + 6, i + 9)); };
  /** A flat roof with a raised edge, on plain walls. */
  const house = (ring, high, { wall, roof, edge = wall, lip = 0.45, foot = -0.4 }) => { const r = ccw(ring), y = ground(...mid(r)); solid.push(r); for (const t of both) { t.skin(wall, [foot, high + lip].map((h) => r.map(([a, b]) => [a, y + h, -b])), { cap: false }); K.lid(t, roof, r, y + high); } if (lip) r.forEach((p, i) => { const q = r[(i + 1) % r.length]; s.bar(edge, [p[0], y + high + lip * 0.6, -p[1]], [q[0], y + high + lip * 0.6, -q[1]], 0.3, lip); }); return y; };
  return { ...K, s, light, both, solid, mid, frame, lay, line, lines, arc, disc, box, rod, ribbon, walk, steps, free, lamp, bin, bench, furnish, flood, cage, fence, gate, vault, hoop, basket, net, tennis, goal, soccer, merge, house, area };
}

// ---------------------------------------------------------------- the park and its courts
const LOOP = [[4162.5, 1722.7], [4161.2, 1691.8], [4154.8, 1547.6], [4185.7, 1546.1], [4213.2, 1544.8], [4250.2, 1543], [4259.4, 1705.8], [4270, 1720.9], [4239.9, 1721.4], [4162.5, 1722.7]];
const MAIN = [[4254.8, 1527.2], [4211.5, 1529.7], [4185.1, 1531.2], [4085, 1537], [4024.4, 1535.5], [4008.9, 1535.1]];
const TRACK = { out: [[4158.1, 1681.3], [4162.8, 1694.3], [4171.1, 1705.4], [4182.3, 1713.5], [4195.4, 1718], [4209.2, 1718.5], [4224.6, 1713.9], [4237.6, 1704.4], [4247.3, 1691.1], [4251.9, 1675.5], [4245, 1583], [4238.9, 1568], [4227.6, 1556], [4211.8, 1549.2], [4197.2, 1547.6], [4180.1, 1551.8], [4166.7, 1560.6], [4157, 1573.4], [4152.2, 1588.8]], in: [[4167.6, 1677.1], [4162.8, 1595], [4164.2, 1583.5], [4169.1, 1573], [4176.9, 1564.5], [4186.9, 1558.8], [4198.2, 1556.5], [4209.5, 1557.7], [4220, 1562.2], [4228.5, 1569.7], [4234.4, 1579.4], [4237.1, 1590.5], [4242.4, 1672.6], [4240.8, 1683.6], [4236, 1693.7], [4228.5, 1701.9], [4218.8, 1707.6], [4207.9, 1710.1], [4196.5, 1709.3], [4185.8, 1705.1], [4176.9, 1697.8], [4170.7, 1688.2]] };

/** The red running track, with six white lanes between the map's two edges. */
function track(T) {
  const { s, light, lay, strip, lerp } = T, c = [4202, 1633], hit = (ring, a) => { const d = [cos(a), sin(a)]; let far = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], e = [q[0] - p[0], q[1] - p[1]], D = d[0] * e[1] - d[1] * e[0]; if (abs(D) < 1e-9) return; const w = [p[0] - c[0], p[1] - c[1]], t = (w[0] * e[1] - w[1] * e[0]) / D, k = (w[0] * d[1] - w[1] * d[0]) / D; if (t > 0 && k >= 0 && k <= 1) far = max(far, t); }); return [c[0] + d[0] * far, c[1] + d[1] * far]; };
  // The corners of the map's outline are kept, and points between them round it off.
  const angles = [...new Set([...TRACK.out, ...TRACK.in].map((p) => Math.round(Math.atan2(p[1] - c[1], p[0] - c[0]) * 1e4) / 1e4))].sort((a, b) => a - b), row = angles.map((a) => [hit(TRACK.in, a), hit(TRACK.out, a)]), n = row.length;
  row.forEach(([a, b], i) => { const [d, e] = row[(i + 1) % n]; for (const t of [s, light]) lay(t, [a, b, e, d], "paint #a5503f", 0.075); for (let k = 0; k <= 6; k++) { const p = 0.05 + (0.9 * k) / 6; lay(s, strip(lerp(a, b, p), lerp(d, e, p), 0.08), WHITE, 0.1); } });
}

/** A flat metal roof on posts, for the roofs of which only the outline is known. */
function shed(T, f, high, bays, feet = 0.5) {
  const { U, V } = f, M = "metal #a9aeae", big = high > 5; for (const t of T.both) T.slab(t, { p: ([x, y], h) => [x, f.g + h, -y] }, M, f.box(-U, -V, U, V), high, high + 0.18);
  for (let k = 0; k <= bays; k++) { const u = -U + feet + ((2 * U - 2 * feet) * k) / bays; for (const e of [-1, 1]) T.s.bar(PIPE, f.up(u, e * (V - feet), -0.1), f.P(u, e * (V - feet), high), big ? 0.28 : 0.14); T.s.bar(PIPE, f.P(u, -V + 0.3, high - 0.2), f.P(u, V - 0.3, high - 0.2), 0.12, big ? 0.4 : 0.16); }
}

/** The three-walled court for frontón: red floor, green walls, a yellow steel grid overhead and a stand with a striped roof at its north end. */
function fronton(T) {
  const { s, both, frame, box, lay, line, away, up3, railing } = T, f = frame([[4042.9, 1544], [4073.3, 1544.3], [4072.8, 1593.1], [4042.4, 1592.8]], false), Y = "paint #d9a33a", WALL = "paint #4d6b53", { U, V } = f, end = V - 10.2;
  // u runs east, v north. The stand takes the last ten meters.
  for (const t of both) { lay(t, f.box(-U, -V, U, end), "paint #a5574a", 0.09); lay(t, f.box(-U, end, U, V), GRAY, 0.09); }
  box(both, WALL, f, -U, -V, U, -V + 0.45, -0.4, 7.6); box(both, WALL, f, -U, -V, -U + 0.4, end, -0.4, 5.2); box(both, WALL, f, -0.2, -V, 0.2, end - 8, -0.4, 5.2);
  for (const u of [-U / 2, U / 2]) { line(f, u, -V + 0.5, u, end, WHITE, 0.08); for (const v of [-V + 9, -V + 19]) line(f, u - U / 2 + 0.3, v, u + U / 2 - 0.3, v, WHITE, 0.1); }
  s.bar("paint #e6d9a5", f.P(-U + 0.4, -V + 0.5, 1), f.P(U, -V + 0.5, 1), 0.06, 0.12);
  // The grid, on posts along both sides.
  const nu = 7, nv = 8, H = 9; for (let i = 0; i <= nu; i++) { const u = -U + 0.2 + ((2 * U - 0.4) * i) / nu; for (const t of i % 7 ? [s] : both) t.bar(Y, f.P(u, -V, H), f.P(u, end, H), 0.22, 0.34); } for (let j = 0; j <= nv; j++) { const v = -V + ((end + V) * j) / nv; for (const t of j % 8 ? [s] : both) t.bar(Y, f.P(-U, v, H), f.P(U, v, H), 0.2, 0.3); if (j % 2 === 0) for (const e of [-1, 1]) for (const t of both) t.bar(Y, f.up(e * (U - 0.2), v, 0), f.P(e * (U - 0.2), v, H), 0.26); }
  for (let j = 0; j < nv; j += 1) for (const e of [-1, 1]) { const v = (k) => -V + ((end + V) * k) / nv; for (let h = 5.6; h < H - 0.4; h += 0.8) s.bar(MESH, f.P(e * (U - 0.2), v(j), h), f.P(e * (U - 0.2), v(j + 1), h), 0.02); }
  // Seats that look south onto the courts, over rooms with a gallery.
  const rows = 6; for (let k = 0; k < rows; k++) { const v0 = end + 0.6 + k * 0.85, h = 1 + k * 0.45; box([s], "concrete #c2bbad", f, -U + 0.3, v0, U - 0.3, v0 + 0.85, -0.3, h); s.bar("paint #3f7a5a", f.P(-U + 0.5, v0 + 0.35, h + 0.04), f.P(U - 0.5, v0 + 0.35, h + 0.04), 0.42, 0.06); }
  railing(s, Y, f.P(-U + 0.3, end + 0.5, 0), f.P(U - 0.3, end + 0.5, 0), 1, 2.5); box([T.light], "concrete #c2bbad", f, -U, end + 2, U, V - 4, -0.3, 3);
  box(both, "concrete #b4ad9f", f, -U, V - 4.1, U, V - 0.4, -0.4, 5.4); box(both, "paint #55705a", f, -U - 0.1, V - 0.6, U + 0.1, V - 0.2, 5.2, 6.7);
  for (let k = 0; k < 6; k++) { const u = -U + 2.6 + k * 5; box([s], k % 3 ? "glass #4a555a" : "paint #38483f", f, u - 0.8, V - 0.42, u + 0.8, V - 0.33, k % 3 ? 1.1 : 0, k % 3 ? 2.1 : 2.15); box([s], "glass #4a555a", f, u - 1.1, V - 0.42, u + 1.1, V - 0.33, 3.6, 4.7); }
  for (const t of both) for (const [dy, e] of [[0, -99], [-0.16, 99]]) away(t, "paint #ece7da", f.P(0, 0, e), f.P(-U - 0.4, end + 0.2, 9.7 + dy), f.P(U + 0.4, end + 0.2, 9.7 + dy), f.P(U + 0.4, V + 0.6, 8.7 + dy), f.P(-U - 0.4, V + 0.6, 8.7 + dy));
  for (let k = 0; k < 6; k++) { const u = -U + 1.6 + k * 5.4; s.bar("dull #4c5054", f.P(u, end + 0.25, 9.73), f.P(u, V + 0.55, 8.73), 0.8, 0.05); }
  for (let k = 0; k <= 5; k++) { const u = -U + 0.3 + ((2 * U - 0.6) * k) / 5; for (const [v, h] of [[end + 0.4, 9.55], [V - 0.5, 8.65]]) for (const t of both) t.bar("paint #e2ded2", f.up(u, v, 0), f.P(u, v, h), 0.24); s.bar("paint #e2ded2", f.P(u, end + 0.4, 9.45), f.P(u, V + 0.4, 8.6), 0.12, 0.26); }
  T.solid.push(f.box(-U - 1, -V - 1, U + 1, V + 1)); void up3;
}

/** La Concha, the open-air theater: white cloth over steel arches, wide in the middle and low at the ends. */
function concha(T) {
  const { s, light, both, frame, box, lay, away, bench } = T, f = frame(quad(4024.9, 1485.8, 4065.5, 1514.8), false), W = "cloth #f1eee6", TUBE = "paint #dfddd4";
  T.solid.push(f.box(-15, -16, 15, 16)); for (const t of both) lay(t, f.box(-13, -17, 13, 16), "concrete #b7b0a2", 0.07);
  // Stations from south to north: where each arch stands, half its width, its top, and how high its ends are.
  const row = [[-14.4, 9.7, 8.2, 3.4], [-10, 14, 9.6, 3.1], [-5.8, 20.3, 10, 2.6], [-1.5, 15.5, 9.3, 3.6], [2.4, 12.9, 8.2, 3.6], [8, 11, 6.8, 2.8], [14.3, 9.7, 5.4, 0.4]], n = 14, at = ([v, w, top, foot], t) => [w * t, v + 0.8 * t * t, foot + (top - foot) * (1 - abs(t) ** 2.2)];
  for (const t of both) { const k = t === s ? n : 6; for (let i = 0; i + 1 < row.length; i++) for (let j = 0; j < k; j++) { const [a, b] = [j, j + 1].map((q) => -1 + (2 * q) / k), q = (r, x, d) => { const p = at(r, x); return f.P(p[0], p[1], p[2] + d); }; for (const [d, e] of [[0, -60], [-0.06, 60]]) away(t, W, f.P(0, 0, e), q(row[i], a, d), q(row[i], b, d), q(row[i + 1], b, d), q(row[i + 1], a, d)); } }
  for (const r of row) { const p = (x) => { const q = at(r, x); return f.P(q[0], q[1], q[2] - 0.12); }; for (let j = 0; j < n; j++) s.bar(TUBE, p(-1 + (2 * j) / n), p(-1 + (2 * (j + 1)) / n), 0.16); for (const e of [-1, 1]) { const q = at(r, e); for (const t of both) t.bar(TUBE, f.up(q[0], q[1], -0.2), f.P(...q), 0.2); } }
  for (const e of [-1, 1]) { const q = at(row[2], e); s.bar("metal #9aa0a0", f.P(...q), f.up(q[0] + e * 3.4, q[1], 0), 0.05); }
  // The stage at the north end, and rows of concrete benches that face it.
  box(both, "concrete #cbc4b6", f, -7.5, 5.5, 7.5, 13.6, -0.4, 1); box([s], "wood #a07b57", f, -7.2, 5.8, 7.2, 13.3, 1, 1.06); for (let k = 0; k < 3; k++) for (const e of [-1, 1]) box([s], "concrete #bdb5a6", f, e * 6.2 - 0.9, 4.4 + k * 0.36, e * 6.2 + 0.9, 5.5, -0.3, 0.3 * (k + 1)); box(both, "paint #e9e4d8", f, -7.5, 13.4, 7.5, 13.7, -0.3, 4.2);
  for (let k = 0; k < 8; k++) for (const [a, b] of [[-9.5, -1], [1, 9.5]]) { const v = 2 - k * 1.9; box([s], "concrete #cfc9bd", f, a, v - 0.22, b, v + 0.22, 0.32, 0.46); for (const u of [a + 0.6, (a + b) / 2, b - 0.6]) box([s], "concrete #aaa395", f, u - 0.12, v - 0.18, u + 0.12, v + 0.18, -0.1, 0.32); }
  // A low white planter between the theater and the walk.
  T.bed(s, quad(4050.5, 1524.6, 4060.5, 1528), "concrete #e2ddd1", PLANT); void light; void bench;
}

/** The pools under their white roof, with a tiled deck, lanes, starting blocks and blue panels along two sides. */
function pools(T) {
  const { s, both, frame, box, lay, vault, railing } = T, f = frame([[4001.9, 1562.8], [4001.6, 1595.3], [3963.2, 1595], [3963.5, 1562.5]], false), { U, V } = f, WATER = "paint #58b1c9", DECK = "stone #ddd6c6";
  // u runs north, v west.
  T.solid.push(f.box(-U - 1, -V - 1, U + 1, V + 1)); for (const t of both) lay(t, f.box(-U, -V, U, V), DECK, 0.08);
  const basin = (u0, v0, u1, v1, m) => { for (const t of both) lay(t, f.box(u0, v0, u1, v1), m, 0.13); for (const [a, b, c, d] of [[u0, v0, u1, v0], [u0, v1, u1, v1], [u0, v0, u0, v1], [u1, v0, u1, v1]]) s.bar("stone #efeade", f.up(a, b, 0.13), f.up(c, d, 0.13), 0.55, 0.22); };
  basin(-12.5, -13, 12.5, 2, WATER); basin(-6, 7, 6, 14, "paint #7cc6d6");
  for (let k = 1; k < 6; k++) { const v = -13 + 2.5 * k; for (let j = 0; j < 25; j++) s.bar(j % 2 ? "paint #e8e6df" : "paint #c44a3c", f.up(-12.4 + j * 0.99, v, 0.17), f.up(-11.45 + j * 0.99, v, 0.17), 0.1); }
  for (let k = 0; k < 6; k++) { const v = -11.75 + 2.5 * k; for (const e of [-1, 1]) { s.bar("paint #e4e2da", f.up(e * 12.95, v, 0.1), f.up(e * 12.95, v, 0.75), 0.5); s.bar("paint #3a6f9f", f.up(e * 12.7, v, 0.8), f.up(e * 13.25, v, 0.9), 0.55, 0.05); } T.lay(s, T.strip(f.at(-11.4, v), f.at(11.4, v), 0.22), "paint #2f6f92", 0.14); }
  for (const [u, v, e] of [[-9, 2.3, 1], [9, 2.3, 1], [-9, -13.3, -1], [9, -13.3, -1]]) for (const o of [-0.28, 0.28]) { s.bar("metal #c9cdcf", f.up(u + o, v, 0.1), f.up(u + o, v, 1), 0.045); s.bar("metal #c9cdcf", f.up(u + o, v, 1), f.up(u + o, v - e * 0.6, 0.95), 0.045); s.bar("metal #c9cdcf", f.up(u + o, v - e * 0.6, 0.95), f.up(u + o, v - e * 0.65, 0.1), 0.045); }
  vault(f, { m: "paint #edece6", low: 6.6, rise: 4, bays: 6, feet: 0.5 });
  // The blue panels stand below the roof on the sides that the photo shows, east and north.
  for (let k = 0; k < 6; k++) { const a = -U + 0.5 + ((2 * U - 1) * k) / 6, b = -U + 0.5 + ((2 * U - 1) * (k + 1)) / 6; if (k !== 3) box(both, "paint #2f62a3", f, a + 0.2, -V + 0.4, b - 0.2, -V + 0.52, 0.3, 2.6); } for (let k = 0; k < 7; k++) { const a = -V + 0.5 + ((2 * V - 1) * k) / 7, b = -V + 0.5 + ((2 * V - 1) * (k + 1)) / 7; box(both, "paint #2f62a3", f, U - 0.52, a + 0.15, U - 0.4, b - 0.15, 0.3, 2.6); s.bar("paint #e7e6df", f.up(U - 0.45, a, 0), f.P(U - 0.45, a, 2.8), 0.12); }
  for (const e of [-1, 1]) railing(s, "metal #c2c6c8", f.up(-7.5 * e, 5.6, 0.1), f.up(-7.5 * e, 15, 0.1), 1, 1.6); for (let k = 0; k < 4; k++) { const u = -13.6 + k * 1.05; for (let j = 0; j < 3; j++) box([s], "paint #d8d4c8", f, u * 0.98, 4.6 + 0 * j, u * 0.98 + 0.9, 5.2, 0.4, 0.48); }
}

/** The Salón de la Fama, with its cream roof in steps, the small white building beside it and the plaza around them. */
function plaza(T) {
  const { s, light, both, lay, house, frame, box, bed, bench, lamp, lid, ground, mid, round } = T, hall = [[4101.4, 1717], [4100.8, 1696.9], [4124.5, 1696.2], [4125.1, 1716.3]], CREAM = "paint #e9dfcb", f = frame(T.grow([hall[1], hall[2], hall[3], hall[0]], 0.35), false), { U, V } = f;
  for (const t of both) { lay(t, [[4097, 1719], [4127, 1718.4], [4126.4, 1694], [4133, 1693.6], [4133, 1719.6], [4131, 1729], [4100, 1729.6]], PINK, 0.05); lay(t, [[4133, 1693.6], [4146.6, 1693.2], [4147, 1729], [4131, 1729], [4133, 1719.6]], SAND, 0.05); lay(t, [[4146.6, 1693.2], [4160.2, 1692.6], [4161.4, 1723], [4147, 1729]], PINK, 0.05); }
  for (let y = 1697; y < 1728; y += 5) lay(s, T.strip([4133.2, y], [4146.6, y], 0.3), "stone #a8866d", 0.07); for (let y = 1696; y < 1722; y += 5) lay(s, T.strip([4147, y], [4160.4, y], 0.3), "stone #cfa693", 0.07);
  // u runs east and v north. The walls stand just outside the map's own block, which keeps its page, and are as high.
  const wall = "stone #ddd0b8"; T.solid.push(f.box(-U - 0.5, -V - 0.5, U + 0.5, V + 0.5));
  box(both, wall, f, -U, -V, U, V, -0.5, 5.2); box(both, CREAM, f, -U - 0.35, -V - 0.35, U + 0.35, V + 0.35, 5.2, 6.6);
  for (const [u0, v0, u1, v1, h] of [[-U - 0.1, -V - 0.1, U + 0.1, -V + 0.25, 7.2], [-U - 0.1, V - 0.25, U + 0.1, V + 0.1, 7.2], [-U - 0.1, -V, -U + 0.25, V, 7.2], [U - 0.25, -V, U + 0.1, V, 7.2], [U - 5, -V, U - 4.7, V, 6.95], [-U + 4, -V, -U + 4.3, V, 6.95], [-U + 4.2, 0.2, U - 4.8, 0.45, 6.85], [-U + 4.2, V - 5, U - 4.8, V - 4.7, 6.95]]) box([s], CREAM, f, u0, v0, u1, v1, 6.55, h);
  // The curved room on the roof, near its northwest corner.
  { const c = f.at(-U + 4.6, V - 4.6), g = f.g, r = Array.from({ length: 9 }, (_, k) => [c[0] + 4 * cos((k * PI) / 16), c[1] + 4 * sin((k * PI) / 16)]); const ring = [c, ...r]; for (const t of both) t.skin(CREAM, [6.5, 7.7].map((h) => ring.map(([x, y]) => [x, g + h, -y]))); }
  for (const [e, n] of [[1, 5], [-1, 5]]) for (let k = 0; k < n; k++) { const v = -V + 2.5 + (k * (2 * V - 5)) / (n - 1); box([s], "glass #42505a", f, e * U - 0.05, v - 1.1, e * U + 0.05, v + 1.1, 3.3, 4.6); } box([s], "glass #35424a", f, -3, -V - 0.06, 3, -V + 0.05, 0, 3); box([s], CREAM, f, -4, -V - 1.8, 4, -V, 3.1, 3.4); for (const u of [-3.8, 3.8]) s.bar(CREAM, f.up(u, -V - 1.6, 0), f.P(u, -V - 1.6, 3.1), 0.2);
  // The white building with a notch, and its gray yard.
  lay(s, quad(4125.5, 1675.5, 4136.5, 1683), "concrete #a9a39a", 0.06); const small = [[4121.2, 1684.5], [4125, 1684.4], [4125, 1683], [4134, 1683], [4134.5, 1692.5], [4121.6, 1693]]; house(small, 3.3, { wall: "paint #e8e4da", roof: "concrete #d2cbbd", edge: "paint #f1eee6" });
  { const g = ground(...mid(small)); for (const x of [4127, 4130, 4132.6]) s.bar("glass #46545b", [x - 0.6, g + 1.7, -1683], [x + 0.6, g + 1.7, -1683], 0.08, 1); s.bar("paint #6b7d80", [4122.6, g + 1.05, -1684.45], [4123.6, g + 1.05, -1684.45], 0.09, 2.1); }
  // Grass and planted strips where the photo shows green.
  for (const r of [quad(4126.4, 1695.5, 4128.2, 1717.5), quad(4095, 1696.5, 4100, 1717), quad(4112.5, 1672.5, 4120, 1682.6), quad(4112.5, 1688, 4120.5, 1693.5), quad(4097.5, 1689.3, 4111, 1693)]) for (const t of both) lay(t, r, LAWN, 0.09);
  bed(s, quad(4130.4, 1695.5, 4132.8, 1717.5), "concrete #cdbfa8", PLANT); bed(s, quad(4137, 1713, 4145, 1721), "concrete #cdbfa8", LAWN);
  for (const [p, d] of [[[4147.8, 1700], [0, 1]], [[4147.8, 1713], [0, 1]], [[4159.6, 1702], [0, -1]], [[4159.6, 1712], [0, -1]], [[4134, 1700], [0, 1]], [[4134, 1709], [0, 1]]]) bench(p, d); for (const [p, d] of [[[4146.2, 1696], [1, 0]], [[4146.2, 1720], [1, 0]], [[4160.4, 1706.8], [-1, 0]], [[4134, 1722], [-1, 0]], [[4118, 1726], [0, -1]]]) lamp(p, d);
  // The blue practice court, half a court long, with a low wall around it.
  const b = frame(quad(4097.6, 1674.4, 4111.2, 1687.4), false); T.solid.push(b.box(-b.U, -b.V, b.U, b.V)); for (const t of both) lay(t, b.box(-b.U, -b.V, b.U, b.V), BLUE, 0.09); T.lines(b, [-5.5, 5, 5.5, 5], [-5.5, 5, -5.5, -b.V], [5.5, 5, 5.5, -b.V], [-4.1, 5, -4.1, -b.V], [4.1, 5, 4.1, -b.V], [-4.1, -0.5, 4.1, -0.5], [0, -0.5, 0, -b.V]);
  T.wallAlong(both, b.at(-b.U, b.V), b.at(b.U, b.V), "concrete #d3c7b0", 0.5, 0.25); T.wallAlong(both, b.at(b.U, -b.V), b.at(b.U, b.V), "concrete #d3c7b0", 0.5, 0.25); T.wallAlong(both, b.at(-b.U, -b.V), b.at(-b.U, b.V), "concrete #d3c7b0", 0.5, 0.25); void light; void lid;
}

export function park(K) {
  const T = tools(K), { s, light, both, frame, lay, walk, furnish, basket, tennis, soccer, vault, cage, fence, gate, flood, lamp, bench, bin, box, net, lines, grow, strip, solid, bed, up3 } = T;
  // Courts for basketball. The aerial photo shows the three beside the frontón. The others take the same green and red, which is a guess.
  const court = (x, m) => basket(x, m), PLAIN = { floor: "paint #3f7f66", key: "paint #a8504a", edge: "paint #9c5348" };
  for (const r of [[[4188.6, 1522.6], [4202.5, 1521.9], [4201.1, 1494.2], [4187.2, 1494.9]], [[4143.9, 1525.7], [4157.8, 1525], [4156.5, 1497.3], [4142.5, 1498]], [[4121.9, 1510.9], [4135.8, 1510.2], [4134.5, 1482.4], [4120.5, 1483.1]], [[4159.8, 1488.2], [4173.8, 1487.5], [4172.4, 1459.8], [4158.5, 1460.5]]]) court(r, PLAIN);
  for (const r of [[[4168.1, 1495.8], [4169.2, 1515.1], [4160.2, 1515.6], [4159, 1496.3]], [[4178.6, 1495.1], [4179.8, 1514.4], [4170.7, 1514.9], [4169.6, 1495.7]]]) court(r, { ...PLAIN, out: 0.5 });
  court([[4009.3, 1568.7], [4009.8, 1543.3], [4022.9, 1543.6], [4022.4, 1569]], { floor: "paint #2f6b57", key: "paint #b0504a", edge: "paint #a8504a" }); court([[4026.2, 1569.1], [4026.7, 1543.8], [4039.9, 1544], [4039.3, 1569.4]], { floor: "paint #3f9a78", key: "paint #b0504a", edge: "paint #a8504a" }); court([[4008.7, 1598.6], [4009.2, 1573.2], [4022.3, 1573.5], [4021.8, 1598.9]], { floor: "paint #3f9a78", key: "paint #b0504a", edge: "paint #a8504a" });
  // Courts under roofs. The bent ones are in the aerial photo. The two southern ones have only an outline on the map, so they are plain flat sheets on posts.
  const roofed = (ring, m, o, floor) => { const f = frame(ring), n = o.courts ?? 1; for (const t of both) lay(t, f.box(-f.U + 0.6, -f.V + 0.6, f.U - 0.6, f.V - 0.6), floor.edge, 0.07); for (let k = 0; k < n; k++) { const L = (2 * f.U) / n, c = -f.U + L * (k + 0.5), u = min(13.85, L / 2 - 1.8), v = min(7, f.V - 1.6); basket(f.box(c - u, -v, c + u, v), { ...floor, out: 0.6 }); } vault(f, { m, ...o }); solid.push(ring); };
  for (const [r, n] of [[[[4109.8, 1530.8], [4107.1, 1463.5], [4088, 1464.3], [4090.7, 1531.5]], 2], [[[4136, 1491.4], [4158.6, 1490], [4156.4, 1455.8], [4133.8, 1457.2]], 1]]) {
    const f = frame(r), L = (2 * f.U) / n, v = min(7, f.V - 1.6), u = min(13.85, L / 2 - 1.8); for (const t of both) lay(t, f.box(-f.U + 0.6, -f.V + 0.6, f.U - 0.6, f.V - 0.6), "concrete #928e86", 0.07);
    for (let k = 0; k < n; k++) { const c = -f.U + L * (k + 0.5); basket(f.box(c - u, -v, c + u, v), { ...PLAIN, out: 0.6 }); } shed(T, f, 7, n * 5); solid.push(r);
  }
  roofed([[3972.7, 1546.8], [3972.8, 1516.3], [4001.4, 1516.4], [4001.2, 1546.9]], "paint #edece6", { low: 6, rise: 3.2, bays: 5 }, { floor: "paint #a8504a", key: "paint #8e3f3a", edge: "paint #b56257" }); roofed([[4021.7, 1602], [4022.1, 1570.6], [4041.8, 1570.8], [4041.4, 1602.3]], "paint #aebfc9", { low: 6.4, rise: 2.4, bays: 5 }, { floor: "paint #3f9a78", key: "paint #b0504a", edge: "paint #a8504a" });
  // Tennis: two green courts on red, one more beside them, and a blue pair on green.
  const slabs = [[[[4099.6, 1632.6], [4135, 1631.8], [4135.6, 1671.2], [4100.2, 1672]], RED, GREEN, [[[4104.1, 1664.7], [4114.1, 1664.6], [4114.1, 1640.7], [4103.8, 1640.8]], [[4119.8, 1664.5], [4131, 1664.3], [4130.7, 1640.5], [4119.7, 1640.6]]]], [[[4109, 1598.8], [4129.8, 1598.4], [4130.6, 1630.8], [4109.8, 1631.2]], RED, GREEN, [[[4114.7, 1626.8], [4125.2, 1626.5], [4124.6, 1602.8], [4114.1, 1603]]]], [[[4098.6, 1562], [4133.4, 1561.6], [4133.6, 1594.8], [4098.8, 1595.2]], TEAL, BLUE, [[[4103, 1590.5], [4113.1, 1590.4], [4113.1, 1566.5], [4103, 1566.6]], [[4118.8, 1590.3], [4129.7, 1590.2], [4129.7, 1566.3], [4118.8, 1566.4]]]]];
  slabs.forEach(([r, edge, m, list], i) => {
    solid.push(r); for (const t of both) lay(t, r, edge, 0.075); for (const c of list) tennis(c, m); const f = frame(r, false), at = (u, v) => f.at(u * f.U, v * f.V);
    cage([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), at(-1, -1)], 3.2, { gaps: [at(-1, 0.3)], wire: 1.05, cloth: undefined }); cage([at(-1, 1), at(1, 1)], 3.2, { wire: 9, cloth: i === 0 ? undefined : "cloth #2c5743" });
    for (const [u, v] of i === 1 ? [[-1, 0], [1, 0]] : [[-1, -0.5], [-1, 0.5], [1, -0.5], [1, 0.5]]) { const p = f.at(u * (f.U + 0.7), v * f.V); flood(p, [-u * f.d[0], -u * f.d[1]], 9, 1.4); }
    if (list.length > 1) { const c = up3(f.at(0, 0)), P = (x, h, z) => [c[0] + x, c[1] + h, c[2] + z]; s.bar(PIPE, P(0, 0, 0), P(0, 2.3, 0), 0.07); for (const [o, h] of [[0, -60], [-0.05, 60]]) for (let k = 0; k < 4; k++) { const q = [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]], [a, b] = [q[k], q[(k + 1) % 4]]; T.away(s, "cloth #58b290", P(0, h, 0), P(a[0], 2.2 + o, a[1]), P(b[0], 2.2 + o, b[1]), P(0, 2.75 + o, 0), P(0, 2.75 + o, 0.001)); } bench(f.at(-0.1, 1.3), [1, 0], "paint #3f7a5c"); bench(f.at(0.1, -1.3), [-1, 0], "paint #3f7a5c"); }
  });
  // Volleyball, in colors that are a guess.
  const beach = [[4218, 1463.4], [4247.2, 1461.8], [4248.8, 1485.6], [4219.4, 1487.2]]; solid.push(beach); for (const t of both) lay(t, beach, "paint #9c5348", 0.075);
  for (const r of [[[4236.4, 1483.5], [4235.2, 1465.3], [4245, 1464.7], [4246.2, 1482.9]], [[4221.5, 1484.6], [4220.3, 1466.4], [4230.1, 1465.7], [4231.3, 1484]]]) { const f = frame(r), { U, V } = f; for (const t of both) lay(t, r, "paint #3f7f66", 0.1); lines(f, [-U, -V, U, -V], [-U, V, U, V], [-U, -V, -U, V], [U, -V, U, V], [0, -V, 0, V], [-3, -V, -3, V], [3, -V, 3, V]); net(f, V + 0.6, 2.4, 1.45); }
  // Soccer fields, and the track around the southern one.
  T.track = track(T); soccer([[4175.2, 1816.5], [4234.7, 1813.3], [4229.9, 1725.4], [4170.4, 1728.6]]); soccer([[4167.7, 1585.5], [4173.9, 1683.4], [4238.3, 1679.3], [4232.1, 1581.5]]); soccer([[4239.8, 1728.4], [4267.1, 1726.6], [4269.8, 1767.9], [4242.5, 1769.7]], { full: false, band: 6, a: "paint #55843f", b: "paint #4d7a39" });
  for (const [p, d] of [[[4149.6, 1600], [1, 0]], [[4152.4, 1668], [1, 0]], [[4248.6, 1596], [-1, 0]], [[4253, 1664], [-1, 0]], [[4168.4, 1746], [1, 0]], [[4172, 1806], [1, 0]], [[4233, 1736], [-1, 0]], [[4236.8, 1800], [-1, 0]]]) flood(p, d, 14, 2.2);
  cage([[4168.7, 1726.7], [4231.8, 1723.4], [4236.8, 1815.4], [4173.6, 1818.7], [4168.7, 1726.7]], 4, { post: 4, wire: 2, gaps: [[4200, 1725], [4171, 1772]] }); cage([[4238.6, 1726.6], [4268.6, 1724.6], [4271.6, 1769.4], [4241.4, 1771.4], [4238.6, 1726.6]], 4, { post: 4, wire: 2, gaps: [[4240, 1749]] });
  // Two small steel stands beside the track's west straight.
  for (const y of [1622, 1642]) { const f = frame([[4147.2, y], [4147.8, y + 9], [4144.4, y + 9.2], [4143.8, y + 0.2]]), { U } = f; for (let k = 0; k < 5; k++) { const v = -1.4 + k * 0.7, h = 0.45 + (4 - k) * 0.38; void v; s.bar("metal #b8bdbf", f.P(-U, f.d[1] > 0 ? 1.4 - k * 0.7 - 0.01 : v, f.d[1] > 0 ? 0.45 + (4 - k) * 0.38 : h), f.P(U, f.d[1] > 0 ? 1.4 - k * 0.7 - 0.01 : v, f.d[1] > 0 ? 0.45 + (4 - k) * 0.38 : h), 0.34, 0.05); } for (const u of [-U + 0.3, 0, U - 0.3]) { const e = f.d[1] > 0 ? 1 : -1; s.bar(PIPE, f.up(u, e * 1.4, 0), f.P(u, e * 1.4, 1.95), 0.07); s.bar(PIPE, f.up(u, e * -1.4, 0.1), f.P(u, e * 1.4, 1.9), 0.07); } }
  fronton(T); concha(T); pools(T); plaza(T);
  // Two long roofs on posts, of which the map has only the outline.
  for (const r of [[[4179.1, 1453.2], [4200.1, 1452.4], [4200.3, 1459.5], [4179.3, 1460.2]], [[3972.6, 1453.5], [4013.3, 1453.2], [4013.3, 1460.2], [3972.6, 1460.4]]]) { const f = frame(r); solid.push(r); for (const t of both) lay(t, r, "concrete #928e86", 0.07); shed(T, f, 3.2, 6); }
  // Walks, with lamps, benches and bins.
  const ways = [[MAIN, 5, { lamps: 22, seats: 26 }], [LOOP, 3.2, { lamps: 28, seats: 36 }], [[[4185.7, 1546.1], [4185.1, 1531.2]], 3, null], [[[4154.8, 1547.6], [4138.3, 1546.3], [4141.6, 1692.4], [4161.2, 1691.8]], 3, { lamps: 26, seats: 32, side: -1 }], [[[4213.2, 1544.8], [4211.5, 1529.7], [4207, 1488.9]], 3, { lamps: 20, seats: 24 }], [[[4259.4, 1705.8], [4239.9, 1721.4]], 2.4, null], [[[4270, 1720.9], [4279.5, 1720.6]], 4, null], [[[4163, 1739], [4162.5, 1722.7]], 4, null], [[[4007.5, 1599.4], [4081.8, 1600.6]], 3, { lamps: 24, seats: 30, side: -1 }], [[[4008.9, 1535.1], [4008.5, 1554.5], [4007.5, 1599.4]], 3, { lamps: 24, seats: 400, side: 1 }], [[[4024.4, 1535.5], [4022.7, 1451]], 4.5, { lamps: 20, seats: 22 }], [[[4198.4, 1452], [4198.8, 1489], [4207, 1488.9]], 4, null], [[[4207, 1488.9], [4252.2, 1488.4], [4254.8, 1527.2]], 3, { lamps: 22, seats: 26, side: -1 }]];
  for (const [line, w] of ways) walk(line, w); for (const [line, w, o] of ways) if (o) furnish(line, w, o);
  // The service road between the park and the zoo, with its pale curbs and grass.
  const road = [[4086.5, 1541], [4090.5, 1602], [4093.3, 1636], [4093.2, 1690], [4091.5, 1728], [4087.5, 1761]]; T.ribbon(s, road, -2.9, 2.9, "concrete #8b857c", 0.045); T.ribbon(light, road, -2.9, 2.9, "concrete #8b857c", 0.045); T.ribbon(s, road, -3.15, -2.9, "concrete #d8cfbd", 0.16);
  for (const r of [[[4097.2, 1604], [4106.5, 1603.8], [4107.2, 1630], [4097.8, 1630.6]]]) for (const t of both) lay(t, r, LAWN, 0.06);
  // Planted beds beside the courts and the walk from the south gate.
  for (const r of [[[4111.6, 1497], [4115.4, 1496.8], [4116.6, 1526], [4112.9, 1526.2]], quad(4026.2, 1455, 4029, 1478), quad(4016, 1455, 4018.8, 1478)]) bed(s, r, "concrete #c9c2b3", PLANT);
  for (const r of [[[4030, 1455], [4084, 1456], [4084.5, 1478], [4030, 1478]], [[3966, 1463], [4015, 1463], [4015, 1510], [3966, 1510]], [[4112.5, 1456], [4131.5, 1455.5], [4132, 1478], [4113.4, 1479]]]) lay(s, r, LAWN, 0.035);
  // The edge of the park on its streets, with a gate where each path leaves it.
  const gates = [[[4022.6, 1450.9], 3.6], [[4198.4, 1452.4], 3.4], [[4279, 1720.6], 3.6], [[4190, 1452.5], 11.5]];
  fence([[3931, 1450.3], [3966.4, 1450.6], [4265.1, 1453], [4283.4, 1815.7]], { gates }); gate([4022.7, 1451], [0, 1], 5.6); gate([4203.4, 1452.5], [0, 1], 4); gate([4278.8, 1720.6], [-1, 0], 5.6);
  fence([[4194, 1866.9], [4088.6, 1794]], { gates: [[[4104, 1804.6], 4]] });
  // The car park.
  const ll = ([x, y]) => [K.LAT + y / K.KY, K.LON + x / K.KX], aisles = [[[4101.8, 1811], [4111, 1794.9], [4112.1, 1790.4], [4112.6, 1782.1], [4112, 1763.6], [4111.6, 1748.8], [4111.7, 1742.9], [4113.3, 1740.4]], [[4150, 1803.2], [4147.4, 1739.2]], [[4129.9, 1739.4], [4129.7, 1791.5]], [[4163, 1739], [4165.5, 1805.3], [4165.1, 1807.7], [4162.6, 1810], [4150, 1803.2], [4129.7, 1791.5], [4121.9, 1787.2], [4112.6, 1782.1]], [[4113.3, 1740.4], [4116.5, 1739.7], [4129.9, 1739.4], [4147.4, 1739.2], [4163, 1739]]];
  T.merge(K.carPark({ lot: [[4102.2, 1784.9], [4170.4, 1820], [4166.9, 1730.4], [4099.9, 1730.3]].map(ll), ways: aisles.map((line) => ({ aisle: true, line: line.map(ll) })), building: [[4177, 1836.3], [4185.7, 1824.2], [4201.4, 1835.3], [4192.8, 1847.5]].map(ll) }, { cars: 0.35, lamps: 30 })); walk([[4112, 1763.6], [4084.4, 1763.4], [4081.7, 1764.1]], 3);
  // Bars to lock bicycles to, where the map has them.
  for (let k = 0; k < 7; k++) { const P = (o, h) => up3([4088.6 + k * 0.9, 1738.6 + o], h), M = "metal #aeb4b6"; s.bar(M, P(0, 0), P(0, 0.8), 0.05); s.bar(M, P(0, 0.8), P(0.9, 0.8), 0.05); s.bar(M, P(0.9, 0.8), P(0.9, 0), 0.05); }
  void grow; void lamp; void bin;
  return { s, light, at: [4194, 1601] };
}

// ---------------------------------------------------------------- the zoo
/** The big aviary: a square frame of dusky red beams on posts, in four parts, each with wires that slope in to a lower square. */
function aviary(T, c, deg, U, H) {
  const { s, both, frame, lay, box, rod, solid } = T, a = (deg * PI) / 180, q = (u, v) => [c[0] + u * cos(a) - v * sin(a), c[1] + u * sin(a) + v * cos(a)], f = frame([q(-U, -U), q(U, -U), q(U, U), q(-U, U)], false), RUST = "paint #8f4d42", WIRE = "metal #66786a", BAR = "metal #4d5b50";
  solid.push(f.box(-U - 0.5, -U - 0.5, U + 0.5, U + 0.5)); for (const t of both) lay(t, f.box(-U, -U, U, U), "dull #8c7a5e", 0.05); lay(s, f.box(-1.2, -U, 1.2, U), GRAY, 0.075); lay(s, f.box(-U, -1.2, U, 1.2), GRAY, 0.075);
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) lay(s, f.box(...(x > 0 ? [2.6, y > 0 ? 2.6 : -U + 2, U - 2, y > 0 ? U - 2 : -2.6] : [-U + 2, y > 0 ? 2.6 : -U + 2, -2.6, y > 0 ? U - 2 : -2.6])), PLANT, 0.09);
  for (const v of [-U, 0, U]) for (const t of both) { t.bar(RUST, f.P(-U - 0.3, v, H), f.P(U + 0.3, v, H), 0.75, 0.5); t.bar(RUST, f.P(v, -U - 0.3, H), f.P(v, U + 0.3, H), 0.75, 0.5); }
  const side = [[(k) => [k, -U]], [(k) => [U, k]], [(k) => [k, U]], [(k) => [-U, k]]].map(([g]) => g), n = 8;
  for (const g of side) { for (let k = 0; k <= n; k++) { const [u, v] = g(-U + (2 * U * k) / n); s.bar(RUST, f.up(u, v, -0.2), f.P(u, v, H), 0.22); } const A = g(-U), B = g(U); T.wallAlong(both, f.at(...A), f.at(...B), "concrete #a8a094", 0.9, 0.25); for (const h of [2.4, 3.9, 5.4]) s.bar(BAR, f.P(...A, h), f.P(...B, h), 0.07); for (let k = 1; k < U * 2.5; k++) { const [u, v] = g(-U + k * 0.8); if (abs(-U + k * 0.8) < U) rod(s, WIRE, f.up(u, v, 0.8), f.g + H - f.up(u, v, 0.8)[1], 0.018); } }
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    const m = [(x * U) / 2, (y * U) / 2], R = U / 2 - 0.4, r = 2.2, low = H - 1.7, at = (u, v, h) => f.P(m[0] + u, m[1] + v, h), edge = (k, w, h) => [at(w, k, h), at(-w, k, h), at(k, w, h), at(k, -w, h)];
    for (let i = 0; i <= 8; i++) { const t = -1 + i / 4, a = [edge(t * R, R, H - 0.1), edge(t * r, r, low)]; for (let j = 0; j < 4; j++) s.bar(WIRE, a[0][j], a[1][j], 0.05); }
    for (let i = 1; i <= 5; i++) { const w = R + ((r - R) * i) / 5, h = H - 0.1 + ((low - H + 0.1) * i) / 5, q = [[-w, -w], [w, -w], [w, w], [-w, w]]; q.forEach((p, j) => s.bar(WIRE, at(...p, h), at(...q[(j + 1) % 4], h), 0.04)); }
  }
  box([s], "dull #4b5a4c", f, -0.6, -U - 0.12, 0.6, -U + 0.1, 0, 2.2);
}

/** An open yard for animals: sandy ground, a low wall with bars on it, a shelter, a trough and rocks. */
function yard(T, ring, { shade, rocks = [], wall = 1 } = {}) {
  const { s, both, lay, wallAlong, lerp, len, up3, rod, mid, frame, round, solid, ground } = T, W = "concrete #a39c8f"; solid.push(ring); for (const t of both) lay(t, ring, "dull #a48f6d", 0.05);
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], n = max(1, Math.round(len(a, b) / 3)); wallAlong(both, a, b, W, wall, 0.25); for (let k = 0; k < n; k++) { const p = lerp(a, b, k / n), q = lerp(a, b, (k + 1) / n); s.bar(PIPE, up3(p, wall), up3(p, wall + 1.7), 0.09); for (const h of [0.15, 1.65]) s.bar(PIPE, up3(p, wall + h), up3(q, wall + h), 0.05); const c = Math.round(len(p, q) / 0.3); for (let j = 1; j < c; j++) rod(s, PIPE, up3(lerp(p, q, j / c), wall), 1.65, 0.014); } });
  const c = mid(ring); if (shade) { const [x, y] = shade, f = frame(quad(x - 3, y - 2, x + 3, y + 2)); shed(T, f, 2.8, 2, 0.4); }
  const [x, y] = [c[0] + 3, c[1] - 3], g = ground(x, y); s.skin("concrete #b5ada0", [round(1.5, g - 0.1, 14, x, -y), round(1.45, g + 0.35, 14, x, -y)]); s.skin("paint #5f97a3", [round(1.2, g + 0.36, 14, x, -y), round(1.2, g + 0.38, 14, x, -y)]);
  rocks.forEach(([x, y, r], k) => { const g = ground(x, y); s.skin("stone #8f867a", [[1, -0.2], [0.92, 0.35], [0.5, 0.75]].map(([w, h]) => round(1, g + h * r, 7, 0, 0).map(([a, b, c], i) => [x + a * r * w * (1 + 0.18 * sin(i * 2.3 + k)), b, -y + c * r * w * (1 + 0.15 * cos(i * 1.7 + k))])), { cap: true }); });
}

const ZOO = [[4088.6, 1794], [4082.8, 1604.7], [3962.5, 1602.4], [3965, 1502.3], [3930.2, 1503.4], [3885.8, 1504.7], [3858, 1629.1], [3862.2, 1636.1]];
export function zoo(K) {
  const T = tools(K), { s, light, both, frame, lay, box, walk, furnish, house, solid, bed, up3, ccw, away, lerp, rod } = T;
  // The entrance hall: a wide cream roof on posts, from the outline and height that the map has, with a counter and turnstiles that are typical ones.
  { const f = frame([[4063, 1724.5], [4093.5, 1745], [4080.5, 1765], [4050, 1744.5]]), { U, V } = f, CREAM = "paint #e6dbc5", H = 8.4; solid.push(f.box(-U, -V, U, V)); for (const t of both) lay(t, f.box(-U, -V, U, V), "concrete #a59d8f", 0.09);
    for (const t of both) for (const [d, e] of [[0, -90], [-0.3, 90]]) for (const k of [-1, 1]) away(t, CREAM, f.P(0, 0, e), f.P(0, -V, H + 0.6 + d), f.P(0, V, H + 0.6 + d), f.P(k * U, V, H + d), f.P(k * U, -V, H + d));
    for (const e of [-1, 1]) { for (const t of both) { t.bar(CREAM, f.P(-U, e * V, H - 0.05), f.P(0, e * V, H + 0.55), 0.25, 0.6); t.bar(CREAM, f.P(0, e * V, H + 0.55), f.P(U, e * V, H - 0.05), 0.25, 0.6); t.bar(CREAM, f.P(e * U, -V, H - 0.05), f.P(e * U, V, H - 0.05), 0.25, 0.6); } for (let k = 1; k < 22; k++) { const u = (e * U * k) / 22, h = H + 0.6 - (0.6 * k) / 22 + 0.03; s.bar("paint #d6cab2", f.P(u, -V, h), f.P(u, V, h), 0.08); } }
    for (let i = 0; i < 4; i++) for (const v of [-V + 2, V - 2]) { const u = -U + 3 + ((2 * U - 6) * i) / 3; for (const t of both) t.bar("metal #6a7073", f.up(u, v, -0.2), f.P(u, v, H - 0.2), 0.4); } for (let i = 0; i < 4; i++) { const u = -U + 3 + ((2 * U - 6) * i) / 3; s.bar("metal #6a7073", f.P(u, -V + 0.6, H - 0.35), f.P(u, V - 0.6, H - 0.35), 0.22, 0.45); } for (const v of [-V + 2, 0, V - 2]) s.bar("metal #6a7073", f.P(-U + 0.6, v, H - 0.4), f.P(U - 0.6, v, H - 0.4), 0.18, 0.3);
    // u runs along the long side. The way in is at the end by the car park, on the northeast.
    const w = f.d[0] > 0 ? 1 : -1, B = (m, u0, v0, u1, v1, h0, h1, t = [s]) => box(t, m, f, min(w * u0, w * u1), v0, max(w * u0, w * u1), v1, h0, h1); B("concrete #b5ab9b", 6, -V + 3, 9, -1.8, -0.2, 3, both); B("concrete #b5ab9b", 6, 5, 9, V - 3, -0.2, 3, both); for (const v of [-6.6, -4.4]) { B("glass #46545b", 8.98, v - 0.7, 9.06, v + 0.7, 1.05, 2.2); B("stone #cbbfa9", 8.9, v - 0.9, 9.35, v + 0.9, 0.95, 1.05); }
    for (let k = 0; k < 4; k++) { const v = -0.9 + k * 1.7; B("metal #b4babc", 6.9, v - 0.12, 8.1, v + 0.12, 0, 1); for (const r of [0.55, 0.85]) s.bar("metal #c9cdce", f.P(w * 7.5, v + 0.1, r), f.P(w * 7.5, v + 0.85, r), 0.05); } }
  // Behind it, the cream block with its grid of roof panels, the low red-roofed rooms with a small court, and the ribbed roof with skylights.
  { const r = ccw([[4062, 1699], [4076, 1709.5], [4063.5, 1729], [4050.5, 1720.5]]), y = house(r, 4.4, { wall: "paint #ddd3c0", roof: "concrete #e0d6c4", edge: "paint #efe8da" }), f = frame(r); for (let k = 1; k < 5; k++) { const u = -f.U + (2 * f.U * k) / 5; s.bar("concrete #c5b9a4", f.P(u, -f.V, 4.42), f.P(u, f.V, 4.42), 0.14, 0.05); } for (let k = 1; k < 4; k++) { const v = -f.V + (2 * f.V * k) / 4; s.bar("concrete #c5b9a4", f.P(-f.U, v, 4.42), f.P(f.U, v, 4.42), 0.14, 0.05); } void y; box([s], "metal #d7d5cd", f, 3, 3, 4.6, 4.4, 4.4, 5.3); for (let k = 0; k < 5; k++) for (const e of [-1, 1]) { const u = -f.U + 2 + k * ((2 * f.U - 4) / 4); box([s], "glass #4a5a60", f, u - 1, e * f.V - 0.05, u + 1, e * f.V + 0.05, 0.9, 2.7); } }
  { const r = ccw([[4080, 1705.4], [4086.2, 1709.3], [4080.4, 1718.6], [4074.6, 1715]]), f = frame(r); house(r, 3.4, { wall: "paint #d9c9b2", roof: "paint #b5483c", edge: "paint #ece4d6" }); box([s], "concrete #a8a49b", f, -2.4, -1.6, 1.4, 2, 3.4, 3.44); for (const u of [-1.6, 0.4]) { box([s], "metal #dcdedb", f, u - 0.5, -0.8, u + 0.5, 0.3, 3.44, 4.3); s.skin("dull #4f5557", [T.round(0.32, f.g + 4.31, 10, f.P(u, 0, 0)[0], f.P(u, -0.25, 0)[2]), T.round(0.32, f.g + 4.33, 10, f.P(u, 0, 0)[0], f.P(u, -0.25, 0)[2])]); }
    const g = [[4074.6, 1715], [4080.4, 1718.6], [4073.8, 1731], [4066.5, 1727.6]]; for (const t of both) lay(t, g, "stone #8f7a68", 0.06); T.wallAlong(both, g[1], g[2], "brick #b06f52", 2.2, 0.3); for (const [k, c] of [[0.35, 0.3], [0.65, 0.7]]) { const p = lerp(lerp(g[0], g[3], k), lerp(g[1], g[2], k), 0.5); bed(s, quad(p[0] - 1.6, p[1] - 0.9, p[0] + 1.6, p[1] + 0.9), "concrete #b9ae9d", PLANT); void c; } }
  { const r = ccw([[4071, 1678.5], [4064.5, 1689.5], [4081, 1704], [4086.8, 1692.5], [4084.6, 1682]]), g = T.ground(...T.mid(r)), H = 4.6, RIB = "metal #8b9c8b", c = [4082.5, 1690]; solid.push(r); for (const t of both) { lay(t, r, "concrete #9d968a", 0.07); T.slab(t, { p: ([x, y], h) => [x, g + h, -y] }, "metal #9aa898", r, H, H + 0.22); }
    for (const [x, y] of r) for (const t of both) t.bar("concrete #a79f91", up3([x + (c[0] - 6 - x) * 0.06, y + (c[1] - y) * 0.06], -0.2), [x + (c[0] - 6 - x) * 0.06, g + H, -(y + (c[1] - y) * 0.06)], 0.35);
    const on = (p) => K.holds(p, r), slant = (a, off, m, w, h, skip) => { const d = [cos(a), sin(a)], n = [-d[1], d[0]], pts = []; for (let k = -40; k <= 40; k++) { const p = [4076 + d[0] * k * 0.5 + n[0] * off, 1691 + d[1] * k * 0.5 + n[1] * off]; if (on(p)) pts.push(p); } if (pts.length < 3) return; if (!skip) s.bar(m, [pts[0][0], g + H + h, -pts[0][1]], [pts.at(-1)[0], g + H + h, -pts.at(-1)[1]], w, 0.08); return pts; };
    for (let k = -13; k <= 13; k++) slant(0.72, k * 0.95, RIB, 0.1, 0.25); for (const off of [-6, -1.5, 3.5]) { const pts = slant(0.72, off, "", 0, 0, true) ?? []; for (let i = 3; i < pts.length - 3; i += 4) { const [x, y] = pts[i]; s.bar("glass #dfe8e6", [x - 0.5, g + H + 0.33, -y], [x + 0.5, g + H + 0.33, -y], 0.9, 0.16); } }
    const [x, y] = [4074, 1670.5], q = T.ground(x, y); solid.push(T.round(6.6, 0, 16, x, -y).map(([a, , b]) => [a, -b])); for (const t of both) lay(t, T.round(6.2, 0, 24, x, -y).map(([a, , b]) => [a, -b]), "concrete #a08d78", 0.08); for (let k = 0; k < 24; k++) { const p = (j, r) => up3([x + r * cos((j * PI) / 12), y + r * sin((j * PI) / 12)], 0.4); s.bar("concrete #cabf6f", p(k, 6.3), p(k + 1, 6.3), 0.35, 0.85); } s.skin("concrete #b7a48d", [T.round(1.6, q - 0.1, 16, x, -y), T.round(1.5, q + 0.3, 16, x, -y)]); }
  // The orange roof beside the fence, on posts, with a green side.
  { const f = frame([[4071.5, 1615], [4083, 1615.5], [4082.6, 1625.4], [4071, 1625]]), { U, V } = f, g = 2.7; solid.push(f.box(-U, -V, U, V)); for (const t of both) { lay(t, f.box(-U, -V, U, V), "concrete #a59d8f", 0.07); for (const [d, e] of [[0, -60], [-0.1, 60]]) for (const k of [-1, 1]) { away(t, "paint #d0703a", f.P(0, 0, e), f.P(-U * 0.4, 0, 4 + d), f.P(U * 0.4, 0, 4 + d), f.P(U, k * V, g + d), f.P(-U, k * V, g + d)); away(t, "paint #d0703a", f.P(0, 0, e), f.P(k * U * 0.4, 0, 4 + d), f.P(k * U, -V, g + d), f.P(k * U, V, g + d), f.P(k * U * 0.4, 0, 4.001 + d)); } } for (const u of [-U + 0.5, 0, U - 0.5]) for (const v of [-V + 0.5, V - 0.5]) s.bar("paint #4a6b55", f.up(u, v, 0), f.P(u, v, g), 0.16); const e = f.P(U, 0, 0)[0] > f.P(-U, 0, 0)[0] ? 1 : -1; box([s], "paint #37604c", f, e > 0 ? U - 0.5 : -U + 0.4, -V + 0.5, e > 0 ? U - 0.4 : -U + 0.5, V - 0.5, 0, 2.5); box([s], "wood #a37c56", f, -2.5, -0.4, 2.5, 0.4, 0, 1.05); }
  aviary(T, [4019, 1722.5], 34, 15.5, 7);
  // A row of dark cages on a paved clearing, west of the ribbed roof.
  for (const t of both) lay(t, [[4028.5, 1664.5], [4037, 1666.5], [4048, 1669], [4048, 1683], [4039, 1687], [4032, 1688], [4028, 1676]], GRAY, 0.055);
  { const f = frame([[4034, 1671.4], [4046.5, 1674.4], [4046, 1679], [4034, 1676]]), { U, V } = f, M = "metal #474c4c"; solid.push(f.box(-U, -V, U, V)); T.wallAlong(both, f.at(-U, -V), f.at(U, -V), "concrete #a39c8f", 0.5, 0.2); T.wallAlong(both, f.at(-U, V), f.at(U, V), "concrete #a39c8f", 2.8, 0.2); for (let k = 0; k <= 4; k++) { const u = -U + (U * k) / 2; T.wallAlong(both, f.at(u, 0), f.at(u, V), "concrete #a39c8f", 2.8, 0.2); s.bar(M, f.up(u, -V, 0), f.P(u, -V, 2.8), 0.12); s.bar(M, f.P(u, -V, 2.8), f.P(u, V, 2.8), 0.12); } for (const v of [-V, 0]) s.bar(M, f.P(-U, v, 2.8), f.P(U, v, 2.8), 0.12); for (let u = -U + 0.25; u < U; u += 0.25) { rod(s, M, f.up(u, -V, 0.5), 2.3, 0.014); s.bar(M, f.P(u, -V, 2.8), f.P(u, 0, 2.8), 0.025); } for (const t of both) T.slab(t, { p: ([x, y], h) => [x, f.g + h, -y] }, "metal #7d8486", f.box(-U, 0, U, V), 2.85, 2.97); }
  // Yards between the paths that the map has. That animals live in the open here is known, but not where each yard ends.
  yard(T, [[3932.5, 1563.5], [3949.5, 1561.2], [3945.2, 1583.5], [3932, 1586.6], [3932.4, 1577]], { shade: [3938, 1569], rocks: [[3942, 1579, 1.3], [3939.8, 1580.4, 0.9]] }); yard(T, [[3901.4, 1551.4], [3916, 1554.2], [3903.6, 1572.2], [3892.6, 1569]], { shade: [3904, 1556.4], rocks: [[3898, 1566, 1.1]] }); yard(T, [[3912, 1590], [3928, 1595.5], [3950, 1592], [3950, 1601], [3926, 1604], [3908, 1599.5]], { shade: [3942, 1597], rocks: [[3918, 1597, 1.4], [3921, 1598.4, 0.8]] }); yard(T, [[3934, 1514], [3958, 1513.2], [3957.4, 1540], [3934, 1539]], { shade: [3951, 1517.5], rocks: [[3939, 1532, 1.5], [3941.6, 1533.6, 1]] }); yard(T, [[3897, 1512], [3926, 1511.2], [3926, 1537], [3900, 1538]], { shade: [3904, 1516], rocks: [[3920, 1531, 1.3]] });
  const path = [[4008.5, 1554.5], [3969.4, 1554], [3954, 1558.1], [3948.7, 1587.1], [3929, 1591.7], [3913.9, 1583.8], [3927.7, 1576.6], [3929, 1560.8], [3920.4, 1552.2], [3904.6, 1575.9], [3888.8, 1571.3], [3898.7, 1547.6], [3954, 1558.1]]; walk(path, 2.6); furnish(path, 2.6, { lamps: 26, seats: 34 });
  // The way from the entrance past the big aviary to those paths isn't on the map, so its line is a guess.
  const guess = [[4056, 1738], [4045, 1722], [4043, 1706], [4052, 1688], [4056, 1664], [4046, 1640], [4024, 1628], [3990, 1622], [3966, 1610], [3957, 1597], [3949, 1587]]; walk(guess, 3); furnish(guess, 3, { lamps: 26, seats: 32 });
  // The paved strip on the river side of the entrance, with its pale bands, and the edge of the zoo.
  for (let k = 0; k < 5; k++) { const p = [4049.5 + k * 3.4, 1748.5 + k * 2.3]; for (const t of k % 2 ? [s] : both) lay(t, T.strip(p, [p[0] - 6.5, p[1] + 10.5], 3.8), k % 2 ? "concrete #b9ae9c" : "concrete #a2988a", 0.055); }
  T.fence([ZOO[0], [4087.6, 1766]], { wall: "concrete #c4b8a3" }); T.wallAlong(both, [4087, 1742], [4082.8, 1604.7], "concrete #c4b8a3", 1.9, 0.25); T.wallAlong(both, ZOO[1], ZOO[2], "concrete #c4b8a3", 1.9, 0.25); T.fence([ZOO[2], ZOO[3], ZOO[5], ZOO[6], ZOO[7], [4046, 1762.5]], { wall: "concrete #c4b8a3", gates: [[[3963.9, 1554], 3]] });
  return { s, light, at: [4088.8, 1794] };
}

// ---------------------------------------------------------------- the baseball ground
/** The field on its mapped outline, and the bent grandstand behind home plate. */
export function baseball(K) {
  const T = tools(K), { s, light, both, lay, strip, lerp, len, up3, away, rod, cage, ground, ccw } = T, CLAY = "dull #a9764f", home = [4258.4, 1879.6], A = [4283, 1815.6], B = [4194.9, 1863.4], C = [4264.2, 1888.6];
  const field = [[4200, 1850.1], [4209.8, 1836.9], [4221.9, 1825.7], [4235.9, 1817.9], [4248.5, 1814.6], [4257.8, 1813.4], [4269.1, 1812.9], A, [4267, 1884.5], C, [4258.5, 1889], B], dir = (p, q) => { const l = len(p, q); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }, a = dir(C, A), b = dir(C, B), at = (u, v) => [home[0] + a[0] * u + b[0] * v, home[1] + a[1] * u + b[1] * v], out = field.slice(0, 8).reverse(); out.push(B);
  for (const t of both) lay(t, field, "paint #5a8443", 0.05);
  for (let k = 0; k < 9; k++) if (k % 2) { const p = lerp(A, B, k / 9), q = lerp(A, B, (k + 1) / 9), far = (z) => { const d = dir(home, z); return [home[0] + d[0] * 62, home[1] + d[1] * 62]; }, near = (z) => { const d = dir(home, z); return [home[0] + d[0] * 38, home[1] + d[1] * 38]; }; lay(s, [near(p), near(q), far(q), far(p)], "paint #527b3d", 0.065); }
  // The infield, the bases, the mound and the lines.
  const S = 23, m = at(S / 2, S / 2), fan = [], w0 = Math.atan2(a[1], a[0]), w1 = Math.atan2(b[1], b[0]), turn = ((w0 - w1 + 3 * PI) % (2 * PI)) - PI, c = at(13, 13); for (let k = 0; k <= 18; k++) { const w = w1 + (turn * k) / 18; fan.push([home[0] + 33 * cos(w), home[1] + 33 * sin(w)]); } for (const t of both) lay(t, [at(-1.5, -1.5), ...fan], CLAY, 0.08); void c;
  lay(s, [at(2.4, 2.4), at(S - 2, 2.4), at(S - 2, S - 2), at(2.4, S - 2)], "paint #5a8443", 0.095); const round = (p, r, m, h, n = 18) => lay(s, T.round(r, 0, n, p[0], -p[1]).map(([x, , z]) => [x, -z]), m, h); round(at(0.4, 0.4), 4, CLAY, 0.11, 20); round(m, 2.6, CLAY, 0.11); { const [x, y] = m, g = ground(x, y); s.skin(CLAY, [T.round(2.4, g + 0.08, 16, x, -y), T.round(0.9, g + 0.32, 16, x, -y)]); s.bar(WHITE, [x - 0.3, g + 0.34, -y], [x + 0.3, g + 0.34, -y], 0.15, 0.03); }
  for (const [u, v] of [[S, 0], [S, S], [0, S]]) { const p = at(u, v), [x, y, z] = up3(p, 0.16); s.bar(WHITE, [x - 0.2, y, z], [x + 0.2, y, z], 0.4, 0.1); } lay(s, [at(0, 0), at(0.45, 0), at(0.45, 0.45), at(0, 0.45)], WHITE, 0.13); for (const [p, q] of [[at(0.8, 0), at(66, 0)], [at(0, 0.8), at(0, 66)]]) lay(s, strip(p, q, 0.1), WHITE, 0.13);
  cage(out, 2.4, { post: 3.5, wire: 1.2, cloth: "cloth #2f5a45" }); cage([[4284.6, 1816], [4270, 1880]], 2.4, { post: 3.5, wire: 1.2 }); cage([B, [4233, 1879.4]], 2.4, { post: 3.5, wire: 1.2 });
  // The net behind home plate, on tall posts.
  const back = [[4243.8, 1884.4], [4254, 1887.8], [4260.6, 1887.9], [4265.8, 1884], [4267.6, 1873.5]]; for (let i = 0; i < back.length; i++) for (const t of both) t.bar("metal #8f9599", up3(back[i]), up3(back[i], 7), 0.16); for (let i = 1; i < back.length; i++) { const [p, q] = [back[i - 1], back[i]]; for (let h = 0.5; h <= 7; h += 0.65) s.bar(MESH, up3(p, h), up3(q, h), 0.02); const n = Math.round(len(p, q) / 0.7); for (let k = 1; k < n; k++) rod(s, MESH, up3(lerp(p, q, k / n)), 7, 0.012); }
  // Two dugouts, typical ones, beside the lines.
  for (const [p, q, n] of [[[4236.5, 1878], [4246, 1881.6], [-0.35, 0.94]], [[4270.6, 1868.4], [4272.4, 1858.4], [0.98, 0.18]]]) { const P = (t, o, h) => { const r = lerp(p, q, t); return up3([r[0] + n[0] * o, r[1] + n[1] * o], h); }; for (const t of both) { t.bar("paint #5e7f6b", P(0, 1.1, 2.35), P(1, 1.1, 2.35), 2.7, 0.14); t.bar("concrete #b3ab9d", P(0, 2.2, 1.1), P(1, 2.2, 1.1), 0.2, 2.4); } for (const t of [0, 1]) s.bar("concrete #b3ab9d", P(t, 0.4, 1.1), P(t, 2.2, 1.1), 0.18, 2.4); s.bar("wood #a07b57", P(0.04, 1.75, 0.45), P(0.96, 1.75, 0.45), 0.4, 0.07); for (const t of [0.33, 0.66]) s.bar(PIPE, P(t, 0, 0), P(t, 0, 2.3), 0.09); for (const h of [0.5, 1]) s.bar(PIPE, P(0, 0, h), P(1, 0, h), 0.05); }
  // The grandstand on its mapped outline: concrete steps, and a flat roof over the back rows at the map's 7 m.
  const front = [[4234.6, 1881.9], [4257.9, 1891], [4264.6, 1889.7], [4268.7, 1885], [4273.1, 1861.8]], rear = [[4231, 1891.8], [4254.9, 1901.6], [4268.6, 1900.6], [4280.4, 1886.9], [4284.8, 1863.7]], g = ground(4262, 1893), rows = 8, high = (k) => 0.9 + k * 0.42, at2 = (i, t, h) => { const [x, y] = lerp(front[i], rear[i], t); return [x, g + h, -y]; }, CON = "concrete #b5ada0";
  for (let i = 0; i + 1 < front.length; i++) {
    const c = at2(i, 0.5, -20), inner = (t) => { const p = at2(i, t, 0), q = at2(i + 1, t, 0); return [(p[0] + q[0]) / 2 + (at2(i, 1, 0)[0] - at2(i, 0, 0)[0]) * 3, p[1], (p[2] + q[2]) / 2 + (at2(i, 1, 0)[2] - at2(i, 0, 0)[2]) * 3]; };
    for (let k = 0; k < rows; k++) { const [t0, t1] = [k / rows, (k + 1) / rows], h = high(k); away(s, CON, c, at2(i, t0, h), at2(i + 1, t0, h), at2(i + 1, t1, h), at2(i, t1, h)); away(s, "concrete #9f978a", inner(t0), at2(i, t0, k ? high(k - 1) : -0.6), at2(i + 1, t0, k ? high(k - 1) : -0.6), at2(i + 1, t0, h), at2(i, t0, h)); if (k) { const p = (j) => at2(j, t0 + 0.55 / rows, h + 0.04); s.bar("paint #7d9a88", p(i), p(i + 1), 0.4, 0.06); } }
    away(light, CON, c, at2(i, 0, high(0)), at2(i + 1, 0, high(0)), at2(i + 1, 1, high(rows - 1)), at2(i, 1, high(rows - 1)));
    for (const t of both) { const m = lerp(at2(i, 0.5, 2), at2(i + 1, 0.5, 2), 0.5); away(t, CON, m, at2(i, 1, -0.6), at2(i + 1, 1, -0.6), at2(i + 1, 1, high(rows - 1) + 1), at2(i, 1, high(rows - 1) + 1)); for (const [d, e] of [[0, -90], [-0.2, 90]]) { const o = at2(i, 0.6, e); away(t, "metal #b4b8b5", o, at2(i, 0.28, 7 + d), at2(i + 1, 0.28, 7 + d), at2(i + 1, 1.05, 6.5 + d), at2(i, 1.05, 6.5 + d)); } }
    s.bar("metal #9ea3a1", at2(i, 0.28, 6.9), at2(i + 1, 0.28, 6.9), 0.12, 0.35); T.railing(s, PIPE, at2(i, 0.005, high(0)), at2(i + 1, 0.005, high(0)), 0.95, 1.8);
    const n = max(1, Math.round(len(front[i], front[i + 1]) / 5)); for (let k = i ? 1 : 0; k <= n; k++) { const p = (t, h) => lerp(at2(i, t, h), at2(i + 1, t, h), k / n); s.bar(PIPE, p(0.95, 0), p(0.95, 6.5), 0.2); s.bar(PIPE, p(0.95, 5.2), p(0.3, 6.85), 0.12); s.bar(PIPE, p(0.3, 6.75), p(1.02, 6.32), 0.14, 0.2); }
  }
  for (const i of [0, front.length - 1]) for (const t of both) { const m = at2(i ? i - 1 : 1, 0.5, 1); for (let k = 0; k < rows; k++) away(t, CON, m, at2(i, k / rows, -0.6), at2(i, (k + 1) / rows, -0.6), at2(i, (k + 1) / rows, high(k)), at2(i, k / rows, high(k))); }
  T.fence([[4283.4, 1815.7], [4287.6, 1898.7], [4282.7, 1910], [4272.7, 1916.1], [4261.8, 1915.7], [4194, 1866.9]], { gates: [[[4236, 1897.8], 2.5]] }); T.gate([4236.4, 1897.6], [0.59, -0.8], 4); void ccw;
  return { s, light, at: [4225, 1824] };
}

// Draws the Emirates Stadium in a simple form: the oval of glass, the roof that dips toward the pitch, its white trusses, and the red seats inside.
//   node site/scripts/art/london-emirates.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scan. Fronts: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, landmark, mix, side, stand } from "./london-parts.mjs";

const ZERO = 31, FOOT = 33, LOW = 25;
const E = { glass: "glass #5a7f7d", frame: "metal #aab2b3", grey: "stone #aeb1ae", panel: "metal #83898a", dark: "paint #35393b", red: "paint #a8282b", roof: "metal #c5cacc", under: "metal #8a7f70", strip: "metal #d6dcdd", white: "paint #eef0ef", lamp: M.lamp };
const { abs, cos, hypot, max, min, PI, sin, sqrt } = Math;

await landmark((d) => {
  // The plan counts from the west stand, because the map finds a stadium by a point in its ring. The middle of the oval is at C.
  const { k } = d, C = [69.7, 0], N = 72, A = 98.7, D = 122.7, TOP = 62.4, at = (x, y, z) => [C[0] + x, z, -(C[1] + y)];
  const oval = (t, inset = 0) => { const a = A - inset, b = D - inset, r = 1 / sqrt((cos(t) / a) ** 2 + (sin(t) / b) ** 2); return [r * cos(t), r * sin(t)]; };
  /** Where a line from the middle at angle `t` meets a rectangle with round corners. */
  const rect = (t, w, h, up, r = 0) => { const c = cos(t), s = sin(t), inside = (q) => { const x = abs(q * c), y = abs(q * s - up); return x <= w - r || y <= h - r ? x <= w && y <= h : hypot(x - w + r, y - h + r) <= r; }; let lo = 0, hi = 200; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (inside(m)) lo = m; else hi = m; } return [lo * c, lo * s]; };
  const angle = (i) => ((i + 0.5) / N) * 2 * PI, ring = (f) => Array.from({ length: N }, (_, i) => f(angle(i), i)), join = (m, a, b, back) => a.forEach((p, i) => { const n = (i + 1) % N; k.s.quad(m, ...(back ? [b[i], b[n], a[n], a[i]] : [p, a[n], b[n], b[i]])); });
  // The roof: low along the pitch, higher at the corners and the rim.
  const W = 49.6, H = 70.6, UP = 3.9, base = (x, y) => 54.9 + 4.4 * min(abs(x) / W, abs(y - UP) / H) ** 4 + (abs(y - UP) / H > abs(x) / W ? 0.8 : 0), rim = ring((t) => at(...oval(t), TOP)), line = ring((t) => { const [x, y] = rect(t, W, H, UP); return at(x, y, base(x, y)); }), edge = ring((t) => { const [x, y] = rect(t, 42.2, 65.4, UP - 1.4, 12); return at(x, y, 53.6); }), drop = (r, z) => r.map(([x, y, w]) => [x, y - z, w]);
  join(E.roof, rim, line); join(E.strip, line, edge); join(E.white, edge, drop(edge, 0.9)); join(E.under, drop(rim, 0.9), drop(line, 0.9), true); join(E.white, drop(line, 0.9), drop(edge, 0.9), true);
  { const out = ring((t) => at(...oval(t, -0.5), TOP - 0.3)), lip = ring((t) => at(...oval(t, 1.2), TOP + 0.9)); join(E.roof, out, lip); join(E.roof, lip, ring((t) => at(...oval(t, 3), TOP - 0.2))); join(E.under, drop(rim, 0.9), out); }
  // The trusses: two long ones along the pitch, two between them, and girders out to the rim.
  const roofAt = (x, y) => { const l = hypot(x, y), t = Math.atan2(y, x), o = hypot(...oval(t)), [a, b] = rect(t, W, H, UP), i = hypot(a, b); return l < i ? mix(53.6, base(a, b), max(0, 1 - (i - l) / 6)) : mix(base(a, b), TOP, min(1, (l - i) / (o - i))); }, bar = (a, b, w) => { const [p, q] = [at(...a), at(...b)]; d.bar(E.white, [p[0], -p[2], p[1]], [q[0], -q[2], q[1]], w); };
  const truss = (a, b, n, rise, wide, thick) => { const l = hypot(b[0] - a[0], b[1] - a[1]), s = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], P = (i, o) => { const x = mix(a[0], b[0], i / n) + s[0] * o, y = mix(a[1], b[1], i / n) + s[1] * o; return [x, y, roofAt(x, y) + 0.5]; }, T = (i) => { const [x, y, z] = P(i, 0); return [x, y, rise(i / n, z)]; }; for (let i = 0; i < n; i++) { bar(T(i), T(i + 1), thick); for (const g of [-1, 1]) { bar(P(i, g * wide), P(i + 1, g * wide), thick * 0.8); bar(i % 2 ? T(i) : P(i, g * wide), i % 2 ? P(i + 1, g * wide) : T(i + 1), thick * 0.55); } bar(P(i, -wide), P(i, wide), thick * 0.5); if (i) for (const g of [-1, 1]) bar(P(i, g * wide), T(i), thick * 0.5); } };
  for (const g of [-1, 1]) { truss([g * W, -102], [g * W, 103], 28, (t, z) => max(z + 0.8, 64.2 + 5.5 * sin(PI * t)), 1.9, 0.75); truss([-W + 1.5, UP + g * H], [W - 1.5, UP + g * H], 14, (t) => 64.2 + 1.2 * sin(PI * t), 1.6, 0.6); }
  const girder = (a, b) => { const n = 6, P = (i, o) => { const x = mix(a[0], b[0], i / n), y = mix(a[1], b[1], i / n); return [x, y, roofAt(x, y) + o]; }, lift = (i) => mix(2.4, 0.9, i / n); for (let i = 0; i < n; i++) { bar(P(i, lift(i)), P(i + 1, lift(i + 1)), 0.32); bar(P(i, 0.35), P(i + 1, 0.35), 0.28); bar(P(i, i % 2 ? 0.35 : lift(i)), P(i + 1, i % 2 ? lift(i + 1) : 0.35), 0.2); bar(P(i, 0.3), P(i, lift(i)), 0.2); } };
  for (const g of [-1, 1]) { for (const y of [75, 59, 43.5, 28, 12.5, -3.5, -19.5, -35, -51, -67]) girder([g * W, y], [g * (A * sqrt(1 - (y / D) ** 2) - 2), y]); for (const x of [-40, -25, -10, 5, 20, 36]) girder([x, UP + g * H], [x, g * (D * sqrt(1 - (x / A) ** 2) - 2)]); }

  // The wall: glass between eight solid panels, under slanting white columns.
  const IN = 6.5, solid = (t) => { const q = (((t / PI) * 4 + 0.5) % 1) - 0.5; return abs(q) < 0.26; }, near = (i) => solid(angle(((i % N) + N) % N) + PI / 8);
  for (let i = 0; i < N; i++) {
    const [p, q] = [oval(angle(i), IN), oval(angle(i + 1), IN)].map(([x, y]) => [C[0] + x, C[1] + y]), f = side(p, q), L = f.long, on = near(i), top = on ? 53.8 : 56.2;
    k.pane(E.grey, f, 0, L, LOW, 36.6, 0.05); k.block(E.frame, f, 0, L, 36.6, 36.9, 0, 0.3);
    if (on) { k.pane(E.panel, f, 0, L, 36.9, 50.6, 0.3); k.block(E.red, f, 0, L, 38.2, 50, 0.3, 0.45); k.block(E.dark, f, 0, L, 50.6, 53.8, 0, 0.9); for (const y of [51.2, 52.2, 53.2]) k.block(E.panel, f, 0, L, y, y + 0.08, 0.9, 0.98); }
    else { k.pane(E.glass, f, 0, L, 36.9, top, 0); for (const y of [39.6, 42.3, 45, 47.7, 50.4, 53.1]) k.block(E.frame, f, 0, L, y, y + (y === 45 ? 0.5 : 0.14), 0, 0.16); for (const u of [0, L / 3, (L * 2) / 3]) k.block(E.frame, f, u - 0.05, u + 0.05, 36.9, top, 0, 0.18); d.curb(E.frame, f, 0, L, top - 0.15, top + 0.15, -0.1, 0.3); }
    d.face(E.grey, [0, 1, 0], ...[[0, 0.9], [L, 0.9], [L, -5], [0, -5]].map(([u, e]) => f.at(u, top, e))); if (!on && (near(i - 1) || near(i + 1))) { const g = near(i - 1) ? side(f.plan(0, -4), f.plan(0, 0)) : side(f.plan(L, 0), f.plan(L, -4)); k.pane(E.panel, g, 0, g.long, 53.8, 56.2, 0); }
    if (i % 3 === 1) { const b = [...f.plan(L / 2, -0.8), top], up = (j) => { const [x, y] = oval(angle(i + j), 2.6); return [C[0] + x, C[1] + y, TOP - 1]; }; for (const j of [-1, 2]) d.limb(E.white, b, up(j), 0.36, 0.26, 8); }
    if (on && near(i - 1) && near(i + 1)) for (const u of [L * 0.3, L * 0.7]) { k.block(E.dark, f, u - 1, u + 1, FOOT, 35.6, 0, 0.15); k.pane(E.lamp, f, u - 0.6, u + 0.6, 35.9, 36.1, 0.2); }
  }
  // Two tiers of red seats around the pitch, with a row of boxes between them.
  const loop = (f) => Array.from({ length: N + 1 }, (_, i) => { const [x, y] = f(angle(i)); return [C[0] + x, C[1] + y]; });
  stand(loop((t) => rect(t, 39, 58, 2.5, 7)), loop((t) => oval(t, IN + 0.6)), { n: N, ground: 29, lower: [0.01, 29.6, 0.42, 38.2], upper: [0.36, 44.6, 0.9, 56], even: false, ends: false, wall: E.grey, colors: { white: E.white, seat: E.red, grey: E.grey, glass: M.glass } })(d);
}, {
  zero: ZERO, turn: -1.25, building: "w193811136", replaces: ["w193811138", "w193811140"], hollow: true, id: "emirates-stadium", name: "Emirates Stadium", at: [51.5550576, -0.1094049], notes: "Plan and heights of the roof are from the Environment Agency's laser scan. The shape is kept simple because the building is recent: the walls, the trusses and the seats are estimated from photos. Names, badges and pictures are left out.",
});

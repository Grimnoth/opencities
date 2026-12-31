// Great St. Martin, drawn by cologne.mjs.
// u is meters along the church toward the river, from the middle of the crossing tower, v across it toward the north, and y above the street.
// The plan and the heights are read from two measured drawings of the 1800s that are out of copyright, and checked against OpenStreetMap's outline. The nave's heights and the tower's come from the church's article on Wikipedia.
import { gothic, ngon, square } from "./gothic.mjs";
import { box, sides } from "./masonry.mjs";
import { mix } from "./tools.mjs";

const { PI, cos, max, round, sin } = Math;
const TUFF = "ashlar #b9ab8c", PALE = "stone #cbbfa5", GRAY = "ashlar #a59a84", DEEP = "stone #7f745f", DARK = "paint #37342f", GLASS = "glass #3b444a", SLATE = "slate #4c5054", LEAD = "lead #6d7073", GOLD = "gold #c9a24a", DOOR = "paint #4c4036";
const FOOT = -4;
/** The top of the great spire, without its cross. */
export const SPIRE = 75.2;

/** `far` draws the version for people at a distance, with the same outline and windows but without the small arches. */
export function martin(far = false) {
  const g = gothic(), { s, xyz } = g;
  const line = (list) => list.slice(0, -1).map((a, i) => { const b = list[i + 1]; return sides([a, b, [(a[0] + b[0]) / 2 - (b[1] - a[1]), (a[1] + b[1]) / 2 + (b[0] - a[0])]])[0]; });
  const at = (f, u, d) => { const p = f.at(u, 0, d); return [p[0], -p[2]]; };
  const half = (w) => w / 2;
  /** A round-arched window cut into a wall. */
  const hole = (u, w, y0, y1, deep = 0.5, m = GLASS) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, m, deep, arch: true, rise: half(w), side: DEEP, fill: (h, e) => g.pane(m, h.f, u - w / 2, u + w / 2, y0, y1, e) });
  const wall = (m, f, u0, u1, y0, y1, d, list = []) => far ? (g.pane(m, f, u0, u1, y0, y1, d), list.forEach((h) => g.face(h.m, f, g.arched((h.u0 + h.u1) / 2, h.u1 - h.u0, h.y0, h.y1, h.rise, 4), d + 0.12))) : g.wall(m, f, u0, u1, y0, y1, d, list.map((h) => ({ ...h, f, fill: (_, e) => h.fill({ f }, e) })));
  /** A blind arch: a half column on each side and a round molding between them. */
  const blind = (f, u, w, y0, y1, d = 0.22, m = PALE) => {
    if (far) { if (y1 - y0 > 3.5) for (const e of [-1, 1]) g.pane(m, f, u + e * w / 2 - 0.14, u + e * w / 2 + 0.14, y0, y1 - w / 4, 0.1); return; }
    for (const e of [-1, 1]) g.block(m, f, u + e * w / 2 - 0.14, u + e * w / 2 + 0.14, y0, y1 - w / 2, 0, d);
    let last; for (let i = 0; i <= 8; i++) { const a = PI - (i / 8) * PI, p = f.at(u + (w / 2) * cos(a), y1 - w / 2 + (w / 2) * sin(a), d / 2); if (last) s.bar(m, last, p, 0.26, d); last = p; }
  };
  const cornice = (f, y, out = 0.32, m = PALE) => { if (far) { g.pane(m, f, -f.long / 2, f.long / 2, y - 0.3, y + 0.15, 0.14); return; } g.mould(m, f, -f.long / 2 - out * 0.4, f.long / 2 + out * 0.4, [[0, y - 0.35], [out * 0.6, y - 0.2], [out, y - 0.05], [out, y + 0.1], [0, y + 0.22]]); };
  /** A row of small arches on slim columns with a dark walk behind them. */
  const gallery = (f, y0, y1, step = 0.95) => {
    const n = max(1, round(f.long / step)), w = f.long / n, L = -f.long / 2; g.pane(DARK, f, L, -L, y0, y1, far ? 0.05 : -0.45);
    if (far) { for (let i = 0; i <= n; i++) g.pane(PALE, f, max(L, L + w * i - 0.13), Math.min(-L, L + w * i + 0.13), y0, y1, 0.12); return; }
    wall(PALE, f, L, -L, y0, y1, 0.02, Array.from({ length: n }, (_, i) => ({ ...hole(L + w * (i + 0.5), w * 0.74, y0 + 0.05, y1 - 0.25, 0.4), fill() {} })));
  };
  /** A frieze of sunk panels, as under the galleries of Rhineland churches. */
  const panels = (f, y0, y1) => { if (far) return; const n = max(1, round(f.long / 0.95)), w = f.long / n; for (let i = 0; i < n; i++) g.pane(DEEP, f, -f.long / 2 + w * (i + 0.2), -f.long / 2 + w * (i + 0.8), y0, y1, 0.03); };

  // The three round arms around the crossing, each with two rows of blind arches, a frieze and a gallery under a half cone.
  const R = 7.55, OUT = 9.6;
  for (const deg of [0, 90, -90]) {
    const a0 = (deg * PI) / 180, C = cos(a0), S = sin(a0), to = (u, v) => [u * C - v * S, u * S + v * C], n = 9;
    const arc = Array.from({ length: n + 1 }, (_, i) => { const a = -PI / 2 + (i / n) * PI; return to(OUT + R * cos(a), R * sin(a)); });
    const faces = line([to(6.6, -R), ...arc, to(6.6, R)]);
    faces.forEach((f, i) => {
      const L = f.long / 2, straight = i === 0 || i === n + 1, big = !straight && (i - 1) % 2 === 0;
      wall(i % 3 ? TUFF : GRAY, f, -L, L, FOOT, 9.7, 0, straight || !big ? [] : [hole(0, 0.62, 4.4, 5.9, 0.4)]); wall(TUFF, f, -L, L, 9.7, 18.9, 0, big ? [hole(0, 1.35, 10.6, 14.9, 0.6)] : []);
      if (!straight) { blind(f, 0, f.long - 0.3, 1.4, 9); blind(f, 0, f.long - 0.3, 10.3, 15.6); }
      g.block(GRAY, f, -L, L, FOOT, 1.1, 0, 0.3); cornice(f, 9.7, 0.28); cornice(f, 15.9, 0.2); panels(f, 16.2, 16.8); gallery(f, 17.05, 18.6); cornice(f, 18.95, 0.42);
    });
    // The half cone leans against a gable with a fan window.
    const rim = Array.from({ length: n + 1 }, (_, i) => { const a = -PI / 2 + (i / n) * PI; return xyz(to(OUT + (R + 0.45) * cos(a), (R + 0.45) * sin(a)), 19); }), top = xyz(to(7.3, 0), 24.4), edge = [xyz(to(6.8, -R - 0.45), 19), ...rim, xyz(to(6.8, R + 0.45), 19)];
    edge.slice(0, -1).forEach((p, i) => s.tri(SLATE, p, edge[i + 1], top));
    const [f] = line([to(7.15, -7.2), to(7.15, 7.2)]), points = [[-7.2, 18.9], [7.2, 18.9], [7.2, 20.6], [0, 28.1], [-7.2, 20.6]]; g.slab(TUFF, f, points, -1, 0);
    for (const e of [-1, 1]) s.bar(PALE, f.at(e * 7.3, 20.7, -0.3), f.at(0, 28.35, -0.3), 1.5, 0.35);
    for (let i = 0; i < 9; i++) { const a = ((i + 0.5) / 9) * PI, p = (r, w) => f.at(r * cos(a) - w * sin(a), 23.7 + r * sin(a) + w * cos(a), 0.05); s.quad(DARK, p(0.75, -0.1), p(2.5, -0.27), p(2.5, 0.27), p(0.75, 0.1)); }
    g.hoop(PALE, f, [0, 23.7], [[2.95, 0], [2.95, 0.12], [2.7, 0.12]], 20, 0, 0.5); for (const e of [-1, 1]) { g.hoop(DARK, f, [e * 3.9, 22.2], [[0.55, 0.05], [0.02, 0.05]], 8); g.hoop(PALE, f, [e * 3.9, 22.2], [[0.7, 0.05], [0.55, 0.06]], 8); }
    // Behind the gable a short roof runs back to the tower.
    for (const e of [-1, 1]) { const q = [xyz(to(7, e * 7.2), 20.6), xyz(to(5.5, e * 7.2), 20.6), xyz(to(5.5, 0), 28.1), xyz(to(7, 0), 28.1)]; s.quad(SLATE, ...(e > 0 ? q : q.reverse())); }
  }

  // The crossing tower: a square with an eight-sided turret on every corner.
  const T = 6.9, tower = sides(square([0, 0], T));
  for (const f of tower) {
    const L = T; wall(TUFF, f, -L, L, 18, 29.4, 0, [-3.6, 3.6].map((u) => hole(u, 0.7, 26.3, 28, 0.4))); panels(f, 28.7, 29.5); cornice(f, 29.9, 0.28); gallery(f, 30, 32.9, 1.1); wall(TUFF, f, -L, L, 32.9, 42.9, 0, [-3.4, 0, 3.4].flatMap((u) => [-0.58, 0.58].map((e) => hole(u + e, 0.92, 36.5, 40, 0.7, DARK))));
    cornice(f, 33.8, 0.35); for (const u of [-3.4, 0, 3.4]) { blind(f, u, 2.7, 36.4, 41); g.turned(PALE, ...at(f, u, -0.2), [[0.13, 36.5], [0.13, 39.4], [0.24, 39.7]], 6); } for (const u of [-1.7, 1.7]) g.block(PALE, f, u - 0.16, u + 0.16, 34, 42.2, 0, 0.2);
    for (let i = 0; i < 9; i++) blind(f, -4.4 + i * 1.1, 1, 41.7, 42.4, 0.16); cornice(f, 43, 0.5);
  }
  const roof = (y, r) => ngon([0, 0], r, 8).map((p) => xyz(p, y));
  // The foot of the spire is square and turns into eight sides on the way up.
  const corners = (k) => ngon([0, 0], 5.05, 8, 0).map((p) => { const wide = p.map((q) => Math.sign(q) * (T + 0.5)); return xyz([mix(p[0], wide[0], k), mix(p[1], wide[1], k)], mix(50.2, 43.1, k)); });
  s.skin(SLATE, [corners(1), corners(0), roof(66, 1.9), roof(SPIRE, 0.12)]);
  g.turned(LEAD, 0, 0, [[0.3, SPIRE - 0.8], [0.12, SPIRE + 0.2]], 8); g.turned(GOLD, 0, 0, [[0.02, SPIRE], [0.42, SPIRE + 0.45], [0.02, SPIRE + 0.9]], 10); s.bar(GOLD, [0, SPIRE + 0.8, 0], [0, SPIRE + 4.4, 0], 0.14); s.bar(GOLD, [0, SPIRE + 2.9, -0.95], [0, SPIRE + 2.9, 0.95], 0.14);
  for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const c = [i * 7, j * 7], r = 1.8, low = ngon(c, r, 8), up = ngon(c, 1.62, 8);
    for (const f of sides(low)) { const L = f.long / 2; wall(TUFF, f, -L, L, 17, 43.3, 0, [hole(0, 0.62, 30.3, 32.8, 0.35, DARK), hole(0, 0.42, 36.8, 39.6, 0.3, DARK)]); for (const [a, b] of [[24.4, 28.4], [34.2, 42]]) blind(f, 0, f.long - 0.24, a, b, 0.14); for (const y of [23.6, 29.9, 33.8, 43.2]) cornice(f, y, y > 40 ? 0.36 : 0.24); }
    for (const f of sides(up)) { const L = f.long / 2; wall(TUFF, f, -L, L, 43.3, 51, 0, [hole(0, 0.72, 44.2, 46.2, 0.5, DARK), hole(0, 0.74, 47.9, 50.2, 0.5, DARK)]); blind(f, 0, f.long - 0.2, 43.7, 46.6, 0.12); g.block(PALE, f, -0.06, 0.06, 47.9, 49.8, -0.3, -0.1); cornice(f, 47, 0.18); panels(f, 47.25, 47.65); cornice(f, 50.9, 0.3); s.tri(PALE, f.at(-L, 51, 0.16), f.at(L, 51, 0.16), f.at(0, 52.1, 0.1)); s.tri(SLATE, f.at(-L, 51, 0.2), f.at(0, 52.2, 0.14), f.at(0, 52.6, -0.9)); s.tri(SLATE, f.at(0, 52.2, 0.14), f.at(L, 51, 0.2), f.at(0, 52.6, -0.9)); }
    g.lathe(SLATE, c, 8, [[1.86, 51], [0.06, 57.8]]); g.turned(GOLD, ...c, [[0.02, 57.5], [0.24, 57.95], [0.02, 58.4]], 8); s.bar(GOLD, xyz(c, 58.3), xyz(c, 59.3), 0.09);
  }

  // The nave: a high hall with three bays, an aisle on each side, and the west front.
  const W = -39, E = -6.5, H = 6.2, A = 11.6, eaves = 21.1, ridge = 29.3;
  const [south] = line([[W, -H], [E, -H]]), [north] = line([[E, H], [W, H]]), mid = (E + W) / 2;
  for (const [f, e] of [[south, 1], [north, -1]]) {
    wall(TUFF, f, -f.long / 2, f.long / 2, 14, eaves, 0, [-34.4, -26.2, -18].map((u) => hole(e * (u - mid), 1.7, 14.9, 19.7, 0.6))); cornice(f, eaves, 0.4);
    for (const u of [-38.3, -30.3, -22.1, -13.9, -8]) g.block(PALE, f, e * (u - mid) - 0.4, e * (u - mid) + 0.4, 14, eaves - 0.5, 0, 0.3); for (let i = 0; i < 30; i++) blind(f, -f.long / 2 + 0.55 + i * 1.08, 0.95, 19.9, 20.6, 0.14);
  }
  const [aisleS] = line([[W, -A], [E, -A]]), [aisleN] = line([[E, A], [W, A]]);
  for (const [f, e] of [[aisleS, 1], [aisleN, -1]]) {
    wall(GRAY, f, -f.long / 2, f.long / 2, FOOT, 11.4, 0, [-34.4, -26.2, -18].flatMap((u) => [-1.5, 1.5].map((q) => hole(e * (u + q - mid), 1.2, 4.6, 8.6, 0.5)))); cornice(f, 11.4, 0.36); g.block(GRAY, f, -f.long / 2, f.long / 2, FOOT, 1, 0, 0.3);
    for (const u of [-38.3, -30.3, -22.1, -13.9]) g.block(PALE, f, e * (u - mid) - 0.5, e * (u - mid) + 0.5, FOOT, 10.8, 0, 0.45);
  }
  for (const e of [-1, 1]) { const q = [[W, 11.5, -e * (A + 0.4)], [E, 11.5, -e * (A + 0.4)], [E, 15, -e * H], [W, 15, -e * H]]; s.quad(SLATE, ...(e < 0 ? q : q.reverse())); const r = [[W - 0.3, eaves, -e * (H + 0.45)], [E + 0.6, eaves, -e * (H + 0.45)], [E + 0.6, ridge, 0], [W - 0.3, ridge, 0]]; s.quad(SLATE, ...(e < 0 ? r : r.reverse())); }
  s.bar(LEAD, [W - 0.3, ridge + 0.05, 0], [E, ridge + 0.05, 0], 0.3);
  const [west] = line([[W, A], [W, -A]]);
  wall(TUFF, west, -H, H, FOOT, eaves, 0, [hole(0, 2.5, 11.6, 20.2, 0.7), hole(-3.6, 1.5, 11.6, 18.2, 0.7), hole(3.6, 1.5, 11.6, 18.2, 0.7)]); g.slab(TUFF, west, [[-H, eaves], [H, eaves], [0, ridge]], -0.8, 0);
  for (const e of [-1, 1]) { s.bar(PALE, west.at(e * (H + 0.4), eaves - 0.1, -0.2), west.at(0, ridge + 0.15, -0.2), 1.1, 0.45); g.slab(TUFF, west, e < 0 ? [[-A, FOOT], [-H, FOOT], [-H, 15], [-A, 11.4]] : [[H, FOOT], [A, FOOT], [A, 11.4], [H, 15]], -0.8, 0); for (let i = 0; i < 4; i++) blind(west, e * (0.7 + i * 1.35), 1.15, 25.6 - i * 1.7, 27 - i * 1.7, 0.16); g.pane(GLASS, west, e * 8.9 - 0.7, e * 8.9 + 0.7, 5, 8.6, 0.04); blind(west, e * 8.9, 1.6, 5, 9.2); }
  { const w = 4.4; for (let i = 0; i < 4; i++) { const q = w - i * 0.62, d = 0.55 - i * 0.2; let last; for (let j = 0; j <= 10; j++) { const a = PI - (j / 10) * PI, p = west.at((q / 2) * cos(a), 4.4 + (q / 2) * 1.12 * sin(a), d / 2 + 0.05); if (last) s.bar(i % 2 ? DEEP : PALE, last, p, 0.36, max(0.12, d)); last = p; } for (const e of [-1, 1]) g.block(i % 2 ? DEEP : PALE, west, e * q / 2 - 0.18, e * q / 2 + 0.18, FOOT, 4.4, 0, max(0.1, d)); } g.pane(DOOR, west, -1.1, 1.1, 0, 3.9, 0.08); g.pane(PALE, west, -1.3, 1.3, 3.9, 4.4, 0.1); }
  // The small chapel on the north side.
  { const plan = [[-3.8, 14], [2, 14], [2, 20.6], [-3.8, 20.6]], r = 8.6; for (const f of sides(plan)) { wall(TUFF, f, -f.long / 2, f.long / 2, FOOT, r, 0, [hole(0, 1.2, 3.4, 6.8, 0.4)]); cornice(f, r, 0.25); } const m = -0.9; for (const e of [-1, 1]) { const x = e < 0 ? -4.1 : 2.3, q = [[x, r, -20.9], [x, r, -14], [m, r + 3.6, -14], [m, r + 3.6, -20.9]]; s.quad(SLATE, ...(e < 0 ? q : q.reverse())); } s.tri(TUFF, [2, r, -20.6], [-3.8, r, -20.6], [m, r + 3.5, -20.6]); }
  g.lid(LEAD, box(-7, 7, -7, 7), 19); g.lid(LEAD, box(-9, 0, -11.6, 11.6), 11.3);
  // The short arm between nave and tower.
  for (const e of [-1, 1]) { const [f] = e < 0 ? line([[-9.6, -7.4], [-5, -7.4]]) : line([[-5, 7.4], [-9.6, 7.4]]); wall(TUFF, f, -f.long / 2, f.long / 2, 11, 21, 0, []); }
  return g;
}

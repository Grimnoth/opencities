// The Weathercock House in Kobe's Kitano district, the former home of the trader Gottfried Thomas. The outline is from OpenStreetMap, roof heights are from Hyogo Prefecture's laser scan (CC BY 4.0), and the walls from openly licensed photos.
import { box, lift, sides } from "./masonry.mjs";
import { masonry } from "./osaka-kit.mjs";
import { mix } from "./tools.mjs";

const BRICK = "brick #a8523d", BASE = "ashlar #a39d91", WHITE = "paint #ece9e1", BROWN = "paint #6b4640", STONE = "stone #bdb5a3", ROOF = "slate #a88a80", EDGE = "metal #8c5f56", GLASS = "glass #46525a", COPPER = "metal #6e5148";

/** Hipped roof over a rectangle, with a ridge along its longer side. */
function hip(k, x0, x1, y0, y1, eave, top, { out = 0.6, thick = 0.28, steep } = {}) {
  const { s } = k, a = lift(box(x0 - out, x1 + out, y0 - out, y1 + out), eave), wide = x1 - x0 > y1 - y0, half = (Math.min(x1 - x0, y1 - y0) / 2 + out) * (steep ?? 1), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const ends = wide ? [[x0 - out + half, my], [x1 + out - half, my]] : [[mx, y0 - out + half], [mx, y1 + out - half]], [p, q] = ends.map(([x, y]) => [x, top, -y]);
  if (wide) { s.quad(ROOF, a[0], a[1], q, p); s.quad(ROOF, a[2], a[3], p, q); s.tri(ROOF, a[1], a[2], q); s.tri(ROOF, a[3], a[0], p); }
  else { s.quad(ROOF, a[1], a[2], q, p); s.quad(ROOF, a[3], a[0], p, q); s.tri(ROOF, a[0], a[1], p); s.tri(ROOF, a[2], a[3], q); }
  const low = a.map(([x, y, z]) => [x, y - thick, z]); s.skin(BROWN, [low, a], { cap: false, base: true });
  for (const [c, e] of wide ? [[0, p], [3, p], [1, q], [2, q]] : [[0, p], [1, p], [2, q], [3, q]]) s.bar(EDGE, a[c], e, 0.16, 0.12);
  if (Math.hypot(p[0] - q[0], p[2] - q[2]) > 0.3) s.bar(EDGE, p, q, 0.2, 0.14);
}
/** A window set into a wall: dark frame, small panes above and two large ones below. */
const sash = (k, f, cut = 0.68) => (h, e) => {
  const c = (h.u0 + h.u1) / 2, y = mix(h.y0, h.y1, cut), w = h.u1 - h.u0;
  k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, e);
  for (const u of w > 1.4 ? [h.u0 + 0.06, mix(h.u0, h.u1, 1 / 3), mix(h.u0, h.u1, 2 / 3), h.u1 - 0.06] : [h.u0 + 0.05, h.u1 - 0.05]) k.block(BROWN, f, u - 0.05, u + 0.05, h.y0, h.y1, e, e + 0.09);
  k.block(BROWN, f, h.u0, h.u1, y - 0.06, y + 0.06, e, e + 0.1); k.block(BROWN, f, h.u0, h.u1, h.y0, h.y0 + 0.09, e, e + 0.1);
  for (let i = 1; i < 4; i++) k.block(BROWN, f, mix(h.u0, h.u1, i / 4) - 0.02, mix(h.u0, h.u1, i / 4) + 0.02, y, h.y1, e, e + 0.05);
  k.block(BROWN, f, h.u0, h.u1, mix(y, h.y1, 0.5) - 0.02, mix(y, h.y1, 0.5) + 0.02, e, e + 0.05); void c;
};
/** A wall of the house: granite, then brick, then brick or white panels between brown posts. `at` lists where windows stand, from -1 to 1. */
function front(k, f, at, { upper = "timber", wide = 1.15, eave = 9.8, u0 = -f.long / 2, u1 = f.long / 2 } = {}) {
  const mid = (u0 + u1) / 2, half = (u1 - u0) / 2, hole = (y0, y1) => at.map((t) => ({ u0: mid + t * half - wide / 2, u1: mid + t * half + wide / 2, y0, y1, deep: 0.22, fill: sash(k, f) }));
  k.wall(BASE, f, u0, u1, -3, 1.5, 0.08); k.block(STONE, f, u0, u1, 1.42, 1.54, 0, 0.14);
  const low = hole(2.3, 4.7), high = hole(7, 9.1);
  k.wall(BRICK, f, u0, u1, 1.5, 6, 0, low);
  for (const h of low) { k.block(STONE, f, h.u0 - 0.18, h.u1 + 0.18, h.y1, h.y1 + 0.26, 0, 0.05); k.block(STONE, f, h.u0 - 0.14, h.u1 + 0.14, h.y0 - 0.2, h.y0, 0, 0.09); }
  if (upper === "brick") { k.wall(BRICK, f, u0, u1, 6, eave, 0, high); for (const h of high) { k.block(STONE, f, h.u0 - 0.18, h.u1 + 0.18, h.y1, h.y1 + 0.26, 0, 0.05); k.block(STONE, f, h.u0 - 0.14, h.u1 + 0.14, h.y0 - 0.2, h.y0, 0, 0.09); } return; }
  k.wall(WHITE, f, u0, u1, 6, eave, 0, high); k.block(STONE, f, u0, u1, 5.95, 6.15, 0, 0.12);
  const posts = new Set([u0 + 0.09, u1 - 0.09, ...high.flatMap((h) => [h.u0 - 0.08, h.u1 + 0.08])]);
  for (const u of posts) k.block(BROWN, f, u - 0.08, u + 0.08, 6.15, eave, 0, 0.06);
  for (const y of [6.24, 9.25, eave - 0.1]) k.block(BROWN, f, u0, u1, y - 0.08, y + 0.08, 0, 0.055);
}
/** Two floors of tall arched windows in brown wood, between u0 and u1. */
function veranda(k, f, u0, u1, n) {
  k.wall(BASE, f, u0, u1, -3, 1.1, 0.08); const step = (u1 - u0) / n;
  for (const [y0, y1] of [[1.1, 5.9], [5.9, 9.8]]) {
    const holes = Array.from({ length: n }, (_, i) => ({ u0: u0 + step * i + 0.16, u1: u0 + step * (i + 1) - 0.16, y0: y0 + 1.1, y1: y1 - 0.75, deep: 0.16, arch: true, rise: 0.62, fill: sash(k, f, 0.62) }));
    k.wall(BROWN, f, u0, u1, y0, y1, 0, holes);
    for (let i = 0; i <= n; i++) { const u = Math.min(u1 - 0.12, Math.max(u0 + 0.12, u0 + step * i)); k.block(BROWN, f, u - 0.12, u + 0.12, y0, y1, 0, 0.12); }
    for (const y of [y0 + 0.12, y0 + 1, y1 - 0.12]) k.block(BROWN, f, u0, u1, y - 0.09, y + 0.09, 0, 0.14);
    for (let u = u0 + 0.35; u < u1; u += 0.3) k.block("paint #7d554d", f, u - 0.09, u + 0.09, y0 + 0.24, y0 + 0.88, 0, 0.05);
  }
}

/** East and north in meters along the walls, before the house is turned. The tower stands at the eastern corner. */
export function weathercock() {
  const k = masonry(), { s } = k;
  const plan = [[-9.4, -6.7], [-1.8, -6.7], [-1.8, -7.4], [4, -7.4], [4, -4], [7.4, -4], [7.4, -3.2], [8.5, -3.2], [9.3, -2.2], [9.3, 2.2], [8.5, 3.2], [7.4, 3.2], [6.9, 8.6], [-3, 8.6], [-3, 5.1], [-9.6, 5], [-9.6, 2], [-10.9, 2], [-10.9, -2.8], [-9.4, -2.8]], f = sides(plan);
  veranda(k, f[0], -f[0].long / 2, f[0].long / 2, 3);
  front(k, f[1], []);
  // The front beside the tower: brick below, white panels up to a higher roof.
  {
    const g = f[2], a = -g.long / 2, b = g.long / 2, arch = { u0: -1.7, u1: 1, y0: 2, y1: 5, deep: 0.25, arch: true, rise: 0.75, fill: sash(k, g, 0.62) }, hole = { u0: -1.2, u1: 1, y0: 7, y1: 9.3, deep: 0.2, fill: sash(k, g) };
    k.wall(BASE, g, a, b, -3, 1.3, 0.08); k.wall(BRICK, g, a, b, 1.3, 6.4, 0, [arch]); k.wall(WHITE, g, a, b, 6.4, 11.6, 0, [hole]);
    for (const u of [a + 0.09, -1.28, -0.1, 1.08, b - 0.09]) k.block(BROWN, g, u - 0.08, u + 0.08, u === -0.1 ? 9.4 : 6.4, 11.6, 0, 0.06); for (const y of [6.45, 9.4, 10.2, 10.95]) k.block(BROWN, g, a, b, y - 0.08, y + 0.08, 0, 0.055);
  }
  front(k, f[6], []); for (const i of [7, 9]) front(k, f[i], [0], { wide: 0.75 }); front(k, f[8], [-0.5, 0.5]);
  front(k, f[5], []); front(k, f[10], []); front(k, f[11], [-0.35, 0.4]); front(k, f[12], [-0.62, 0, 0.62]); front(k, f[13], [0]); front(k, f[14], [-0.45, 0.45]); front(k, f[15], [0]); front(k, f[16], []); front(k, f[17], [-0.45, 0.45]); front(k, f[18], []); front(k, f[19], [0], { upper: "brick" });
  k.lid(ROOF, plan, 9.7);
  // Roofs, lower ones first.
  hip(k, -10.9, -6, -2.8, 2, 9.7, 12.4); hip(k, 3, 9.2, -3.2, 3.2, 9.6, 12.9);
  hip(k, -9.5, 7.9, -6.65, 5, 9.9, 16.1); hip(k, -3, 7, 0, 8.6, 9.9, 15.2); hip(k, -1.8, 4.6, -7.4, 1, 11.7, 15.6);
  { const body = box(-1.8, 4.6, -7.3, 0); s.skin(WHITE, [lift(body, 9.6), lift(body, 11.6)], { cap: false }); }

  // The tower: two brick floors, a room with a timber frame, and a steep roof.
  const tower = box(3.9, 8.3, -7.9, -3.5), room = box(3.75, 8.45, -8.05, -3.35), EAVE = 12.6, TIP = 20.1;
  sides(tower).forEach((g) => {
    const w = 0.85, two = (y0, y1) => [-0.62, 0.62].map((u) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, deep: 0.2, fill: sash(k, g) })), holes = [...two(2.3, 4.6), ...two(6.6, 8.6)];
    k.wall(BASE, g, -2.2, 2.2, -3, 1.5, 0.08); k.wall(BRICK, g, -2.2, 2.2, 1.5, 9.5, 0, holes);
    for (const [y0, y1] of [[2.3, 4.6], [6.6, 8.6]]) { k.block(STONE, g, -1.35, 1.35, y1, y1 + 0.3, 0, 0.06); k.block(STONE, g, -1.3, 1.3, y0 - 0.22, y0, 0, 0.1); }
    k.row(BROWN, g, -2.1, 2.1, 0.95, 0.2, 9.1, 9.45, 0, 0.28);
  });
  for (const g of sides(room)) {
    const L = g.long / 2, panes = [-0.55, 0.55].map((u) => ({ u0: u - 0.42, u1: u + 0.42, y0: 10.5, y1: 11.25, deep: 0.12, fill: (h, e) => k.pane(GLASS, g, h.u0, h.u1, h.y0, h.y1, e) })), arches = [-1.65, -0.55, 0.55, 1.65].map((u) => ({ u0: u - 0.36, u1: u + 0.36, y0: 11.42, y1: 11.95, deep: 0.1, arch: true, rise: 0.36, fill: (h, e) => k.pane(Math.abs(u) < 1 ? GLASS : WHITE, g, h.u0, h.u1, h.y0, h.y1, e) }));
    k.wall(BROWN, g, -L, L, 9.4, EAVE, 0, [...panes, ...arches]);
    for (const e of [-1, 1]) k.pane(WHITE, g, e * 1.65 - 0.36, e * 1.65 + 0.36, 9.75, 11.25, 0.03);
    for (const e of [-1, 1]) k.pane(WHITE, g, e * 0.55 - 0.4, e * 0.55 + 0.4, 9.75, 10.35, 0.03);
    k.block(BROWN, g, -L, L, 9.4, 9.65, 0, 0.1); k.block(BROWN, g, -L - 0.05, L + 0.05, 12.25, EAVE, 0, 0.18);
  }
  k.lid(BROWN, room, 9.4, true);
  const mid = [6.1, -5.7], o = 2.62, foot = lift(box(mid[0] - o, mid[0] + o, mid[1] - o, mid[1] + o), EAVE), peak = [mid[0], TIP, -mid[1]];
  foot.forEach((p, i) => { s.tri(ROOF, p, foot[(i + 1) % 4], peak); s.bar(EDGE, p, peak, 0.14); }); s.skin(BROWN, [foot.map(([x, y, z]) => [x, y - 0.16, z]), foot], { cap: false, base: true });
  // The rod with the weathercock.
  k.square(EDGE, ...mid, [[0.3, TIP - 0.55], [0.34, TIP - 0.4], [0.12, TIP + 0.2]]); k.turned(COPPER, ...mid, [[0.06, TIP], [0.24, TIP + 0.45], [0.06, TIP + 0.8]], 8);
  k.turned(COPPER, ...mid, [[0.06, TIP + 0.4], [0.04, TIP + 5]], 6);
  for (const t of [0, 1, 2, 3]) { const a = (t * Math.PI) / 2; s.bar(COPPER, [mid[0], TIP + 1.3, -mid[1]], [mid[0] + 0.42 * Math.cos(a), TIP + 1.75, -mid[1] + 0.42 * Math.sin(a)], 0.09); }
  const bird = [[-0.62, 0.62], [-0.52, 0.3], [-0.22, 0.08], [0.06, 0.02], [0.24, 0.2], [0.34, 0.5], [0.52, 0.56], [0.36, 0.72], [0.28, 0.86], [0.18, 0.72], [0.06, 0.42], [-0.14, 0.38], [-0.28, 0.66], [-0.46, 0.8]], [g] = sides(box(mid[0] - 1, mid[0] + 1, mid[1] - 0.04, mid[1] + 1.96));
  k.slab(COPPER, g, bird.map(([x, y]) => [x * 1.15, TIP + 2.7 + y * 1.15]), -0.07, 0);

  // Chimneys, where the scan found them.
  for (const [x, n, top] of [[3, -2.6, 17.4], [-6, 3, 15.7]]) { s.box(BRICK, x, -n, 0.95, 0.95, 9, top); s.box(STONE, x, -n, 1.1, 1.1, top - 0.35, top - 0.1); s.box("metal #55504c", x, -n, 0.32, 0.32, top, top + 0.9); s.box("metal #55504c", x, -n, 0.5, 0.5, top + 0.9, top + 0.98); }
  k.turn(38);
  return k;
}

// The rest house of the Nunobiki Herb Gardens and the Hyogo Prefectural Museum of Art, as plain shapes. Outlines are from OpenStreetMap, and heights from Hyogo Prefecture's laser scan (CC BY 4.0).
import { box, grow, lift, sides } from "./masonry.mjs";
import { masonry } from "./osaka-kit.mjs";

const { round: near, max } = Math;

/** Plain panes in rows along one side of a plan. */
function panes(k, m, f, from, to, pitch, wide, rows, out = 0.06) {
  const n = max(1, near((to - from) / pitch)), step = (to - from) / n;
  for (let i = 0; i < n; i++) for (const [y0, y1] of rows) { const u = from + step * (i + 0.5); k.pane(m, f, u - wide / 2, u + wide / 2, y0, y1, out); }
}

/** The museum: three long halls side by side, each under a wide flat roof, on low terraces. East and north in meters along the building, before it is turned. */
export function museum() {
  const k = masonry(), { s } = k, GLASS = "glass #586f7a", FRAME = "metal #b3b8b9", ROOF = "metal #8f9596", PALE = "concrete #b8b6af", DECK = "stone #aaa69c", PANEL = "metal #696e71", TOP = 23.1;
  const block = (m, plan, y0, y1, top = m) => { s.skin(m, [lift(plan, y0), lift(plan, y1)], { cap: false }); k.lid(top, plan, y1); };
  // The terraces around and between the halls.
  block(DECK, box(-54.8, 7, 11, 56.4), -1, 11.8, PALE); block(DECK, box(-54.8, -44, -11, 11.2), -1, 7.2, PALE); block(DECK, box(-54.6, -44, -50, -11.1), -1, 5.6, PALE);
  block(DECK, box(-49.8, 25.6, -58.5, -45), -1, 11, PALE); block(DECK, box(-49.7, 11, -50, 50), -1, 10.9, PALE);
  block(DECK, box(10.9, 24, -45.1, 2), -1, 5.6, PALE); block(DECK, box(23.9, 57.4, -51, -40), -1, 6.3, PALE); block(DECK, box(50, 57.3, -40.1, 50), -1, 6, PALE);
  block(PALE, box(5, 26, 3, 15), -1, 10.2); block(PALE, box(8, 26.1, 14.9, 30.4), -1, 15.4); block(PANEL, box(8.5, 26, 30.3, 45), -1, 20.4);
  // The high roof over the entrance.
  s.skin(ROOF, [lift(box(4.6, 25, 30.3, 60.6), 20.2), lift(box(4.6, 25, 30.3, 60.6), 21.1)], { base: true }); s.box(PALE, 15, -57.4, 1.1, 1.1, 11, 20.3);
  // A glass roof over the passage between the two halls in the west.
  block(GLASS, box(-22.4, -18, -25, 38), 9, 16, "metal #9aa3a5");
  for (const [x0, x1, y0, y1] of [[-46.4, -21.6, -50, 50], [-18.4, 9.4, -50, 50], [23.4, 53.6, -50, 50]]) {
    const CUT = -26, north = box(x0 + 2.2, x1 - 2.2, CUT, y1 - 2), south = box(x0 + 2.2, x1 - 2.2, y0 + 5, CUT), core = grow(south, -2.6), roof = box(x0, x1, y0, y1);
    // Dark panels around the galleries in the north, and a glass hall around a core of stone toward the sea.
    s.skin(PANEL, [lift(north, -1), lift(north, TOP - 0.9)], { cap: false }); s.skin(DECK, [lift(core, 5), lift(core, TOP - 1)], { cap: false });
    s.skin(DECK, [lift(south, -1), lift(south, 6)], { cap: false }); s.skin(GLASS, [lift(south, 6), lift(south, TOP - 0.9)], { cap: false });
    for (const f of sides(south).filter((_, i) => i !== 2)) { const n = near(f.long / 3.2); for (let i = 0; i <= n; i++) k.block(FRAME, f, -f.long / 2 + (f.long * i) / n - 0.07, -f.long / 2 + (f.long * i) / n + 0.07, 6, TOP - 0.9, 0, 0.12); for (const y of [6, 11.2, 16.6]) k.block(FRAME, f, -f.long / 2, f.long / 2, y - 0.12, y + 0.12, 0, 0.14); }
    s.skin(ROOF, [lift(grow(roof, -0.5), TOP - 0.9), lift(roof, TOP - 0.45), lift(roof, TOP)], { base: true });
    // Rows of roof lights.
    const mid = (x0 + x1) / 2, half = (x1 - x0) / 2 - 7; for (let i = 0; i < 11; i++) { const y = 41 - i * 6.3; k.lid("metal #6f7a7e", box(mid - half, mid + half, y - 4.2, y), TOP + 0.05); }
  }
  k.turn(25.6);
  return k;
}

/** The rest house: a long hall, a wing at an angle and a brick tower around a court, as plain shapes. Meters east and south, before it is turned. */
export function restHouse() {
  const k = masonry(), { s } = k, WALL = "paint #e4dfd2", ROOF = "tile #6a4c40", BRICK = "brick #9a4e3c", GLASS = "glass #4c5a60", BASE = "stone #a39d90", TRIM = "paint #5a4336";
  /** A block with a roof whose ridge runs along x. */
  const gabled = ([x, z], turn, long, wide, eave, top, { out = 0.8, rows = [], ends = 0, dormers = [], back = 0 } = {}) => {
    const part = masonry(), p = part.s, plan = box(-long / 2, long / 2, -wide / 2, wide / 2), L = long / 2 + 0.6, W = wide / 2 + out, low = eave - (out * (top - eave)) / (wide / 2);
    p.skin(BASE, [lift(plan, -3), lift(plan, 0.8)], { cap: false }); p.skin(WALL, [lift(plan, 0.8), lift(plan, eave)], { cap: false });
    for (const e of [-1, 1]) { const t = [[(e * long) / 2, eave, (e * wide) / 2], [(e * long) / 2, eave, (-e * wide) / 2], [(e * long) / 2, top - 0.1, 0]]; p.tri(WALL, ...t); }
    for (const e of [-1, 1]) { const a = [-e * L, low, e * W], b = [e * L, low, e * W], c = [e * L, top, 0], d = [-e * L, top, 0]; p.quad(ROOF, a, b, c, d); const down = (q) => [q[0], q[1] - 0.3, q[2]]; p.quad(TRIM, down(d), down(c), down(b), down(a)); p.quad(TRIM, down(a), down(b), b, a); p.quad(TRIM, down(b), down(c), c, b); p.quad(TRIM, down(d), down(a), a, d); }
    p.bar(ROOF, [-L, top, 0], [L, top, 0], 0.4, 0.3);
    sides(plan).forEach((f, i) => { if (i % 2 ? ends : !(back && i === 2)) panes(part, GLASS, f, -f.long / 2 + 0.6, f.long / 2 - 0.6, 2.9, 1.5, rows); });
    // Small cross gables.
    for (const [u, side, half, high] of dormers) { const reach = wide / 2 + 0.1, inner = (reach * (top - high)) / (top - eave) - 0.4, at = (x, y, o) => [u + x, y, side * o], face = [at(-half, eave - 0.6, reach), at(half, eave - 0.6, reach), at(half, eave, reach), at(0, high - 0.1, reach), at(-half, eave, reach)]; for (const q of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) p.tri(WALL, ...(side > 0 ? q : q.toReversed()).map((n) => face[n])); for (const e of [-1, 1]) { const q = [at(e * (half + 0.5), eave - 0.5 * ((high - eave) / half), reach + 0.5), at(0, high, reach + 0.5), at(0, high, inner), at(e * (half + 0.5), eave - 0.5 * ((high - eave) / half), inner)]; p.quad(ROOF, ...(e * side < 0 ? q : q.toReversed())); p.quad(TRIM, ...(e * side < 0 ? q.toReversed() : q).map((v) => [v[0], v[1] - 0.2, v[2]])); } p.quad(GLASS, ...(side > 0 ? [[-0.6, 0], [0.6, 0], [0.6, 1.3], [-0.6, 1.3]] : [[0.6, 0], [-0.6, 0], [-0.6, 1.3], [0.6, 1.3]]).map(([x, y]) => at(x, eave - 0.3 + y, reach + 0.05))); }
    part.turn(turn);
    for (const [m, list] of p.sets) for (let i = 0; i < list.length; i += 9) s.tri(m, ...[0, 3, 6].map((j) => [list[i + j] + x, list[i + j + 1], list[i + j + 2] + z]));
  };
  const rows = [[1, 3.2], [4.7, 6.2]];
  // The long hall with its lower aisle in the west, and the wing toward the tower.
  gabled([-6.1, -9.9], 0, 31.4, 15.6, 7.9, 15.1, { rows, ends: 1, dormers: [[-12.2, 1, 2.6, 11.1], [0.2, 1, 2.6, 11.1], [11.4, 1, 2.6, 11.1], [-12.2, -1, 2.6, 11.1]] });
  k.lid(BASE, box(9, 19.4, 5.9, 14.6), 4.4); s.skin(WALL, [lift(box(9, 19.4, 5.9, 14.6), -3), lift(box(9, 19.4, 5.9, 14.6), 4.4)], { cap: false });
  gabled([15.2, 1.6], -60, 21, 9.6, 7.7, 11, { out: 0.6, rows });
  // The tower.
  {
    const part = masonry(), plan = box(-4.6, 4.6, -4.6, 4.6), eave = 12.4, foot = lift(grow(plan, 0.45), eave), peak = [0, 17.3, 0];
    part.s.skin(BASE, [lift(plan, -3), lift(plan, 0.8)], { cap: false }); part.s.skin(BRICK, [lift(plan, 0.8), lift(plan, eave)], { cap: false }); part.s.skin(WALL, [lift(grow(plan, 0.12), eave - 0.6), lift(grow(plan, 0.45), eave)], { cap: false });
    foot.forEach((p, i) => part.s.tri(ROOF, p, foot[(i + 1) % 4], peak));
    for (const f of sides(plan)) { panes(part, GLASS, f, -1.4, 1.4, 3, 1.9, [[1, 3.6], [8.4, 10.8]]); }
    part.turn(-28); for (const [m, list] of part.s.sets) for (let i = 0; i < list.length; i += 9) s.tri(m, ...[0, 3, 6].map((j) => [list[i + j] + 15.4, list[i + j + 1], list[i + j + 2] + 15]));
  }
  k.turn(70);
  return k;
}

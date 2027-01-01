// The Sapporo Beer Museum: a red brick factory of 1890 with its chimney. The outline is the map's, the heights of its parts are from PLATEAU (CC BY 4.0), and the shape of the roofs follows the open aerial photo of GSI Japan. The chimney's height is from its shadow there. Windows and colors are estimated. The stars and the lettering are left out.
import { masonry } from "./osaka-kit.mjs";
import { box, grow, lift, sides } from "./masonry.mjs";
import { mix, round } from "./tools.mjs";

const { PI, cos, sin, max, min, abs } = Math;
const BRICK = "brick #9c4a38", DEEP = "brick #83392b", STONE = "stone #cbc3b2", BASE = "ashlar #9f998c", ROOF = "metal #878f8b", RIDGE = "metal #6f7874", GRAY = "slate #6f777c", GLASS = "glass #3d474b", SASH = "paint #d9d6ca", DOOR = "paint #54392c";
export const BEER_MUSEUM = [43.0715, 141.369];

/** u runs to the northeast, across the long hall, and v to the northwest, along it. Meters from BEER_MUSEUM. */
export function beerMuseum() {
  const k = masonry(), { s } = k;
  const window = (f, u, w, y0, y1) => ({ u0: u - w / 2, u1: u + w / 2, y0, y1, arch: true, rise: w * 0.5, deep: 0.35, side: DEEP, fill: (h, d) => { k.pane(GLASS, f, h.u0, h.u1, y0, y1, d); for (let i = 1; i < 3; i++) k.pane(SASH, f, h.u0 + (w * i) / 3 - 0.035, h.u0 + (w * i) / 3 + 0.035, y0, y1, d + 0.03); for (let i = 1; i < 3; i++) { const y = y0 + ((y1 - y0) * i) / 3; k.pane(SASH, f, h.u0, h.u1, y - 0.035, y + 0.035, d + 0.03); } } });
  /** Walls with rows of windows under round-headed brick. `rows` lists the foot and the top of each row. */
  const walls = (plan, top, rows, { pitch = 3.9, wide = 1.25, skip = () => false } = {}) => { for (const f of sides(plan)) {
    const L = f.long / 2, n = max(1, Math.round((f.long - 1) / pitch)), step = (f.long - 1) / n, holes = [];
    if (skip(f)) { k.pane(BRICK, f, -L, L, -1, top, 0); continue; }
    for (let i = 0; i < n; i++) { const u = (i + 0.5 - n / 2) * step; for (const [y0, y1] of rows) { holes.push(window(f, u, wide, y0, y1)); k.block(STONE, f, u - wide / 2 - 0.15, u + wide / 2 + 0.15, y0 - 0.2, y0, 0, 0.12); k.block(DEEP, f, u - wide / 2 - 0.12, u + wide / 2 + 0.12, y1 + 0.04, y1 + 0.3, 0, 0.07); } }
    k.wall(BRICK, f, -L, L, 0.7, top, 0, holes); k.block(BASE, f, -L - 0.06, L + 0.06, -1, 0.8, -0.2, 0.12);
    for (let i = 0; i <= n; i++) { const u = (i - n / 2) * step; k.block(BRICK, f, max(-L, u - 0.38), min(L, u + 0.38), 0.7, top - 0.7, 0, 0.16); }
    k.block(DEEP, f, -L, L, top - 0.7, top - 0.45, 0, 0.2); k.row(BRICK, f, -L, L, 0.8, 0.38, top - 0.45, top - 0.12, 0, 0.26); k.block(BRICK, f, -L, L, top - 0.12, top + 0.1, 0, 0.34);
  } };
  /** A gabled roof. `along` is "v" or "u", the way its ridge runs. Its ends are brick walls that stand a little above it. */
  const gable = ([u0, u1, v0, v1], eave, top, along, { m = ROOF, ends = [1, 1], over = 0.45, rise = 0.3 } = {}) => {
    const P = along === "v" ? (a, y, b) => [a, y, -b] : (a, y, b) => [b, y, a], [a0, a1, b0, b1] = along === "v" ? [u0, u1, v0, v1] : [-v1, -v0, u0, u1], c = (a0 + a1) / 2, slope = (top - eave) / (a1 - c), low = eave - over * slope;
    s.quad(m, P(a1 + over, low, b0), P(a1 + over, low, b1), P(c, top, b1), P(c, top, b0)); s.quad(m, P(a0 - over, low, b1), P(a0 - over, low, b0), P(c, top, b0), P(c, top, b1)); s.bar(RIDGE, P(c, top, b0), P(c, top, b1), 0.4, 0.3);
    for (const [e, b] of [[-1, b0], [1, b1]].filter((_, i) => ends[i])) { const plan = along === "v" ? box(u0, u1, v0, v1) : box(u0, u1, v0, v1), f = sides(plan).find((g) => (along === "v" ? g.out[1] : g.out[0]) * e > 0.9), L = f.long / 2;
      k.slab(BRICK, f, [[-L, eave - 0.2], [L, eave - 0.2], [L, eave + rise], [0.9, top + rise], [-0.9, top + rise], [-L, eave + rise]], -0.5, 0.06); for (const g of [-1, 1]) s.bar(STONE, f.at(g * (L + 0.1), eave + rise + 0.08, -0.2), f.at(g * 0.9, top + rise + 0.1, -0.2), 0.75, 0.2); s.bar(STONE, f.at(-1, top + rise + 0.12, -0.2), f.at(1, top + rise + 0.12, -0.2), 0.75, 0.24);
      const y = eave + (top - eave) * 0.34; k.hoop(DEEP, f, [0, y], [[0.95, 0.06], [0.95, 0.18], [0.68, 0.18]], 16); k.hoop(GLASS, f, [0, y], [[0.68, 0.1], [0.01, 0.1]], 16); k.block(DEEP, f, -L, L, eave - 0.1, eave + 0.2, 0.06, 0.2);
    }
  };
  /** A small three-sided dormer on the long roof. */
  const dormer = (v, e, eave, top) => { const c = -6.65, half = 9.55, y = (t) => mix(eave, top, t), a = (t) => c + e * half * (1 - t), front = 0.14, back = 0.62, h = y(back), p = [a(front), h, -v], w = 1.45, q = [a(front), y(front), -(v - w)], r = [a(front), y(front), -(v + w)], b = [a(back), h, -v]; const T = (m, x, z, t) => (e > 0 ? s.tri(m, x, z, t) : s.tri(m, x, t, z)); T(SASH, q, r, p); T(ROOF, q, p, b); T(ROOF, r, b, p); T(GLASS, [q[0] + e * 0.05, q[1] + 0.35, q[2] * 1 - 0.75], [r[0] + e * 0.05, r[1] + 0.35, r[2] + 0.75], [p[0] + e * 0.05, p[1] - 0.75, p[2]]); };

  // The long hall in two halves, with a taller cross wing where they meet.
  const three = [[1.6, 4], [5.5, 7.9], [9.2, 11.2]], E = 12.3, TOP = 18.6;
  walls([[-16.2, -37.4], [2.9, -37.4], [2.9, 51], [-16.2, 51]], E, three);
  gable([-16.2, 2.9, -37.4, 2.4], E, TOP, "v", { ends: [1, 0] }); gable([-16.2, 2.9, 2.4, 51], E, TOP, "v", { ends: [0, 1] });
  walls(box(-16.9, 3.6, -0.6, 6.4), 14.4, [...three, [11.7, 13.2]], { pitch: 3.3 }); gable([-16.9, 3.6, -0.6, 6.4], 14.4, 19.2, "u", { rise: 0.7 });
  k.square(BRICK, -6.6, 2.9, [[1.1, 17.5], [1.1, 20], [1.25, 20.1], [1.25, 20.4], [0.9, 20.7]]);
  for (const v of [45, 38.6, 32.2, -5.5, -17.5, -24, -30.5]) for (const e of [-1, 1]) if (!(e < 0 && (v === 32.2 || v === -24 || v === -17.5))) dormer(v, e, E, TOP);
  // Two wings on the west.
  walls(box(-24.1, -16.2, 21.9, 38.4), 10.6, three.slice(0, 2)); gable([-24.1, -12, 21.9, 38.4], 10.6, 16.4, "u", { ends: [1, 0] });
  walls(box(-28.2, -16.2, -32.9, -15), 10.6, three.slice(0, 2)); gable([-28.2, -12, -32.9, -15], 10.6, 16.4, "u", { ends: [1, 0] });
  // The pavilion on the east under a steep roof, and the link behind it.
  walls(box(2.9, 13, 4.6, 19.5), 10.4, three.slice(0, 2)); { const p = grow(box(2.9, 13, 4.6, 19.5), 0.4), a = lift(p, 10.4), c = [7.9, 16.6, -9.7], d = [7.9, 16.6, -14.4]; s.quad(ROOF, a[1], a[2], d, c); s.quad(ROOF, a[3], a[0], c, d); s.tri(ROOF, a[0], a[1], c); s.tri(ROOF, a[2], a[3], d); s.bar(RIDGE, c, d, 0.35); }
  walls(box(2.9, 5.1, 19.5, 29.2), 7, [[1.6, 4]]); k.lid(GRAY, box(2.9, 5.1, 19.5, 29.2), 7.1); walls(box(5, 13, 19.5, 26), 6.4, [[1.6, 4]]); k.lid(GRAY, box(5, 13, 19.5, 26), 6.5);
  // Lower halls in the northeast.
  walls(box(13, 32.5, 12.8, 23.4), 7.6, [[1.6, 4.2]]); gable([13, 32.5, 12.8, 23.4], 7.6, 12, "u", { m: GRAY, ends: [1, 0] });
  walls(box(32.5, 39.8, 6.1, 23.4), 7.6, [[1.6, 4.2]]); gable([32.5, 39.8, 6.1, 23.4], 7.6, 11.6, "v", { m: GRAY });
  walls(box(13, 32.5, 6.1, 12.8), 4.6, [[1.4, 3.4]]); { const [a, b, c, d] = [[13, 4.7, -6.1], [32.5, 4.7, -6.1], [32.5, 7.6, -12.8], [13, 7.6, -12.8]]; s.quad("metal #c9ccc8", a, b, c, d); }
  walls(box(10, 25, -6.3, 5.6), 5.2, [[1.6, 3.9]]); gable([10, 25, -6.3, 5.6], 5.2, 8.6, "u", { m: GRAY, rise: 0.3 });
  // The chimney: brick, eight-sided at its foot and round above, with rings of stone at the top.
  const [cu, cv] = [10.9, -33], H = CHIMNEY;
  k.square(BRICK, cu, cv, [[2.3, -1], [2.3, 5.6], [2.5, 5.7], [2.5, 6.2], [1.9, 6.5]]); k.square(BASE, cu, cv, [[2.45, -1], [2.45, 0.9], [2.3, 1]]);
  k.turned(BRICK, cu, cv, [[1.85, 6.2], [1.25, H - 2.6]], 24); k.turned(DEEP, cu, cv, [[1.25, H - 2.6], [1.5, H - 2.3], [1.5, H - 1.9], [1.3, H - 1.7], [1.3, H - 0.9], [1.62, H - 0.6], [1.62, H - 0.1], [1.2, H]], 24);
  s.skin("paint #2b2623", [round(0.9, H, 12, cu, -cv), round(0.9, H + 0.02, 16, cu, -cv)]);
  void [PI, cos, sin, abs, DOOR];
  s.turn(38.6);
  return k;
}
/** Meters, give or take 4: the length of its shadow in the aerial photo, set against the shadow of the hall's ridge. */
const CHIMNEY = 48;

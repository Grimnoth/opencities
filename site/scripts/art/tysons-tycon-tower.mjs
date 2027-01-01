// Tycon Tower at 8000 Towers Crescent Drive in Tysons, Virginia, of 1986 by John Burgee Architects with Philip Johnson. People call it the Shopping Bag.
// Fairfax County's survey of Postmodern buildings (August 2025) describes it: 17 floors of pinkish brown brick in a base, a shaft and an attic, a portico of four round columns that is 14 floors high, a brick arch over it, and round pilasters between the windows.
// The outline is OpenStreetMap's, and the heights are from the laser scan: 63 m to the roof and 72 m to the top of the arches, with a lower skylight between them. A photo by Carol M. Highsmith (Library of Congress, LC-DIG-highsm-61783, no known restrictions) shows the curve, the rows of windows and the vault across the roof.
// East is x and north is y. The middle of the model is the middle of the map's outline.
//   node site/scripts/art/tysons-tycon-tower.mjs OUT.glb
import { gon, kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), k = kit(); if (!out) throw new Error("Say where to save it.");
const BRICK = "brick #a9725c", STONE = "stone #d8cbb5", GLASS = "glass #46525a", METAL = "metal #7f8587", ROOF = "stone #8b8780", DARK = "stone #b7a994";
const FLOORS = 17, H = 63, UP = H / FLOORS, LOW = -3, ATTIC = UP * 15, PORCH = UP * 14, BASE = UP * 2;
/** Points about `each` meters apart along a line. */
const along = (line, each) => {
  const long = line.slice(1).map((b, i) => Math.hypot(b[0] - line[i][0], b[1] - line[i][1])), all = long.reduce((a, b) => a + b, 0), n = Math.max(1, Math.round(all / each));
  return Array.from({ length: n + 1 }, (_, j) => { let d = (all * j) / n, i = 0; while (i < long.length - 1 && d > long[i]) d -= long[i++]; const t = d / long[i]; return [0, 1].map((c) => line[i][c] + (line[i + 1][c] - line[i][c]) * t); });
};
/** One side: a bay for every pilaster, with a window on each floor. */
const side = (line, { round = true } = {}) => {
  const at = along(line, 4.35);
  for (let i = 0; i + 1 < at.length; i++) {
    const w = k.wall(BRICK, at[i], at[i + 1], LOW, H), m = w.long / 2, pane = (mat, h, z0, z1, o) => k.quad(mat, w.p(m - h, z0, o), w.p(m + h, z0, o), w.p(m + h, z1, o), w.p(m - h, z1, o));
    for (let f = 0; f < FLOORS; f++) {
      const z = f * UP, top = f >= 15, h = top ? 0.95 : 1.3, z0 = z + (top ? 1.1 : 0.95), z1 = z + (f < 2 ? 3.4 : 2.95);
      pane(STONE, h + 0.14, z0 - 0.28, z1 + 0.34, 0.05); pane(GLASS, h, z0, z1, 0.08); pane(STONE, 0.05, z0, z1, 0.1);
    }
    w.course(STONE, 0, w.long, [[0, BASE - 0.3], [0.35, BASE - 0.2], [0.35, BASE + 0.25], [0, BASE + 0.35]]);
    w.course(STONE, 0, w.long, [[0, ATTIC - 0.5], [0.6, ATTIC - 0.2], [0.7, ATTIC + 0.25], [0, ATTIC + 0.4]]);
    w.course(STONE, 0, w.long, [[0, H - 0.7], [0.5, H - 0.4], [0.65, H + 0.3], [0.65, H + 0.9], [-0.4, H + 0.9], [-0.4, H]]);
    w.done();
  }
  if (round) for (const [x, y] of at) k.skin(BRICK, [[gon(x, y, 0.62, 10), BASE], [gon(x, y, 0.62, 10), ATTIC - 0.3]], { cap: false });
};
const WEST = [[-33.6, 16.4], [-27.1, 10.9], [-21.8, 4.8], [-18, -0.6]], WEST2 = [[-11.1, -14.3], [-9, -21], [-7.6, -28.9], [-6.9, -36.7]], EAST = [[26.6, -39.3], [26.8, -31.4], [25.9, -23], [23.5, -14], [21.2, -7.1], [18.4, 0.2]], EAST2 = [[11.2, 14.8], [7.3, 22.7], [3.1, 27.8], [-2.5, 33.6], [-9, 39.9], [-16.4, 46]];
for (const line of [WEST, WEST2, [WEST2.at(-1), EAST[0]], EAST, EAST2, [EAST2.at(-1), WEST[0]]]) side(line);
const ring = [...WEST, ...WEST2, ...EAST, ...EAST2]; k.flat(ROOF, ring, H + 0.1);

// The portico on each side: columns, and the great arch over them.
const FRONTS = [[[-24.1, -3.3], [-16.9, -17], [-18, -0.6], [-11.1, -14.3]], [[23.3, 2.7], [16.6, 16.9], [18.4, 0.2], [11.2, 14.8]]], middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
for (const [a, b, c, d] of FRONTS) {
  const front = k.wall(BRICK, a, b, PORCH, H, { top: (u) => H + Math.sqrt(Math.max(0, (front.long / 2) ** 2 - (u - front.long / 2) ** 2)) }), W = front.long, R = W / 2;
  front.window(R, PORCH + 2.6, H, W - 5.2, { arch: "round", deep: 1.6, glass: GLASS, frame: METAL, bars: 7, rows: 3, bar: 0.16, parts: 20, hood: 0.35, hoodOf: STONE, hoodWide: 0.5 });
  front.course(STONE, 0, W, [[0, PORCH - 0.1], [0.5, PORCH], [0.6, PORCH + 0.9], [0, PORCH + 1.1]]); front.done();
  // The rim of the arch. Its short sides and the ceiling close the volume over the columns.
  const arc = Array.from({ length: 25 }, (_, i) => { const t = Math.PI * (1 - i / 24); return [R + R * Math.cos(t), H + R * Math.sin(t)]; });
  for (let i = 0; i < 24; i++) { const [p, q] = [arc[i], arc[i + 1]]; k.quad(STONE, front.p(p[0], p[1], 0.3), front.p(q[0], q[1], 0.3), front.p(q[0], q[1], -1.2), front.p(p[0], p[1], -1.2)); const s = (v) => [R + (v[0] - R) * 0.93, H + (v[1] - H) * 0.93], [e, f] = [s(p), s(q)]; k.quad(STONE, front.p(e[0], e[1], 0.3), front.p(f[0], f[1], 0.3), front.p(q[0], q[1], 0.3), front.p(p[0], p[1], 0.3)); }
  for (const [p, q] of [[c, a], [b, d]]) k.wall(BRICK, p, q, PORCH, H).done(); k.quad(DARK, [...a, PORCH], [...c, PORCH], [...d, PORCH], [...b, PORCH]);
  for (const u of [1.45, 5.6, W - 5.6, W - 1.45]) { const p = front.p(u, 0, -1.3); k.lathe(BRICK, p[0], p[1], [[1.45, LOW], [1.45, 1.4], [1.25, 1.5], [1.25, PORCH]], 20); }
  // The hall behind the columns has a wall of glass.
  const back = k.wall(BRICK, c, d, LOW, PORCH), L = back.long; for (let f = 0; f < 14; f++) { const z = f * UP; for (const u of [2.6, L / 2, L - 2.6]) k.quad(GLASS, back.p(u - 1.7, z + 0.7, 0.06), back.p(u + 1.7, z + 0.7, 0.06), back.p(u + 1.7, z + 3.2, 0.06), back.p(u - 1.7, z + 3.2, 0.06)); } back.done();
}
// A brick vault behind each arch, and a lower skylight from one to the other across the roof.
{
  const [A, B] = FRONTS.map(([a, b]) => middle(a, b)), long = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / long, (B[1] - A[1]) / long], n = [-d[1], d[0]];
  const vault = (from, to, R, base, paint, parts = 18) => { const at = (u, i) => { const t = (Math.PI * i) / parts; return [A[0] + d[0] * u + n[0] * R * Math.cos(t), A[1] + d[1] * u + n[1] * R * Math.cos(t), base + R * Math.sin(t)]; }; for (let i = 0; i < parts; i++) k.quad(paint, at(from, i), at(from, i + 1), at(to, i + 1), at(to, i)); return at; };
  for (const [from, to, end] of [[0.9, 9, 9], [long - 9, long - 0.9, long - 9]]) { const at = vault(from, to, 7.35, H, BRICK), mid = [A[0] + d[0] * end, A[1] + d[1] * end, H]; for (let i = 0; i < 18; i++) { const t = [mid, at(end, i), at(end, i + 1)]; k.tri(BRICK, ...(end === 9 ? t.reverse() : t)); } }
  k.box(ROOF, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, long - 20, 24, H, H + 1.9, (Math.atan2(d[1], d[0]) * 180) / Math.PI);
  const many = 9, step = (long - 18) / many; for (let j = 0; j < many; j++) { const at = vault(9 + j * step, 9 + (j + 1) * step, 3.4, H + 1.9, GLASS, 12); for (let i = 0; i < 12; i++) k.bar(METAL, at(9 + j * step, i), at(9 + j * step, i + 1), 0.22, 0.22); }
}
k.save(out);

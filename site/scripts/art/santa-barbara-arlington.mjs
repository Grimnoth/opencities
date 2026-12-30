// The Arlington Theatre, Santa Barbara: its white hall, the tower with the tall spire, the covered passage and the front with three arches on State Street.
// Run with: node site/scripts/art/santa-barbara-arlington.mjs, after measure. Run it again after npm run new or measure.
// The outline is OpenStreetMap's, and all heights and roofs are from the USGS laser scan of 2018. Windows, arches, colors and the sizes of small ornaments are estimated from openly licensed photos on Wikimedia Commons. The letters on the front are left out.
import { masonry, sides } from "./masonry.mjs";
import { drawing, frame, put } from "./santa-barbara-kit.mjs";

const { PI, cos, sin, max, min, round, hypot } = Math;
/** Meters along the theatre to State Street, and to the left of that. */
const HOME = [34.4243, -119.70687], TURN = 48.55, F = frame(-17.7, -46.2, TURN), GROUND = 28.9;
const WHITE = "plaster #efebe1", TILE = "tile #9c5a41", EDGE = "tile #84482f", FLAT = "plaster #c9c5ba", CREAM = "plaster #dcc79c", PALE = "plaster #efe3c8", BLUE = "paint #27304a", LINE = "paint #8f8a7c", PEACH = "plaster #d9ab78", PANE = "glass #3a4247", DARK = "paint #2d2926", IRON = "metal #33302d", BOARD = "paint #f3f1ea", GOLD = "paint #cdb277", PAVE = "stone #8a5a48", LAMP = "lamp #ffe6b3";

function theatre(how) {
  const near = how === "near", far = how === "far", d = drawing(), k = masonry(), P = (u, v, z) => [...F(u, v), z];
  /** A roof or wall through points in the theatre's own frame. */
  const quad = (m, ...q) => d.quad(m, ...q.map((p) => P(...p))), tri = (m, ...q) => d.tri(m, ...q.map((p) => P(...p)));
  const block = (m, u0, u1, v0, v1, z0, z1, o) => d.box(m, F, u0, u1, v0, v1, z0, z1, o), trim = (m, a, b, w = 0.3, h = 0.22) => d.rod(m, P(...a), P(...b), w, h);
  const LOW = GROUND - 2.5;
  /** A wall between two spots, seen from its right side when looking from a to b, with openings { at, wide, y0, y1, arch, open }. */
  const wall = (m, a, b, z0, z1, holes = [], o = {}) => {
    const [p, q] = [a, b], f = sides([p, q])[0], half = f.long / 2;
    k.wall(m, f, -half, half, z0, z1, 0, holes.map((h) => ({ u0: h.at - half - h.wide / 2, u1: h.at - half + h.wide / 2, y0: h.y0, y1: h.y1, deep: h.deep ?? 0.35, arch: h.arch && !far, rise: h.rise, open: h.open, side: o.side, ...(!h.open && { fill: (g, e) => k.pane(h.fill ?? PANE, f, g.u0, g.u1, g.y0, g.y1, e) }) })));
    return f;
  };

  // The hall. Its flat roof rises a little to the middle, with tiled slopes along the sides and around the front.
  const rows = [[-0.3, 46.5], [5.2, 48.1], [5.2, 48.5], [16.8, 49.95], [27.1, 48.45], [27.1, 47.9], [33.6, 46.1]];
  for (let i = 0; i + 1 < rows.length; i++) { const [[a, y], [b, z]] = [rows[i], rows[i + 1]]; if (b - a > 0.01) quad(i === 0 || i === 5 ? TILE : FLAT, [16.8, a, y], [56, a, y], [56, b, z], [16.8, b, z]); else quad(WHITE, [16.8, a, min(y, z)], [56, a, min(y, z)], [56, a, max(y, z)], [16.8, a, max(y, z)]); if (Math.abs(b - a) < 0.01 && z < y) quad(WHITE, [56, a, z], [16.8, a, z], [16.8, a, y], [56, a, y]); }
  // The front slope, cut at the north corner.
  quad(TILE, [56, 5.2, 48.6], [65.7, 2.4, 45.9], [65.7, 16.8, 45.9], [56, 16.8, 49.95]); quad(TILE, [56, 16.8, 49.95], [65.7, 16.8, 45.9], [65.7, 29.4, 45.9], [56, 27.1, 48.5]); quad(TILE, [56, 27.1, 48.5], [65.7, 29.4, 45.9], [62, 33.6, 46.1], [56, 33.6, 46.1]); quad(TILE, [56, -0.3, 46.5], [65.7, 2.4, 45.9], [56, 5.2, 48.6], [56, 5.2, 48.6]);
  trim(EDGE, [65.7, 2.4, 45.85], [65.7, 29.4, 45.85]); trim(EDGE, [16.8, 33.6, 46.05], [62, 33.6, 46.05]); trim(EDGE, [16.8, -0.3, 46.45], [56, -0.3, 46.45]); trim(EDGE, [62, 33.6, 46.05], [65.7, 29.4, 45.85]);
  // The stage at the back, a little higher, with a sunk roof deck.
  quad(TILE, [1, 3, 47.2], [6.8, 3, 49.8], [6.8, 27.4, 49.2], [1, 27.4, 47.2]); // the back slope
  block(WHITE, 6.8, 16.8, 9, 27.4, 45, 49.8, { cap: false }); quad(FLAT, [6.8, 9, 49.05], [16.8, 9, 49.05], [16.8, 27.4, 49.05], [6.8, 27.4, 49.05]); for (const v of [9, 27.4]) quad(WHITE, [v === 9 ? 16.8 : 6.8, v, 49], [v === 9 ? 6.8 : 16.8, v, 49], [v === 9 ? 6.8 : 16.8, v, 49.8], [v === 9 ? 16.8 : 6.8, v, 49.8]);
  block(WHITE, 6.4, 16.8, -0.2, 9, LOW, 50.55, { top: FLAT });
  quad(TILE, [12, 27.4, 47.8], [16.8, 27.4, 47.8], [16.8, 33.5, 46.1], [12, 33.5, 46.1]); quad(TILE, [1, 27.4, 47.2], [12, 27.4, 47.8], [12, 28.4, 47.4], [1, 28.4, 46.9]);
  // Its white walls.
  const side = (a, b, z0, z1, holes) => wall(WHITE, F(...a), F(...b), z0, z1, holes);
  side([16.8, -0.2], [53.3, -0.2], LOW, 46.45, [6, 14, 22, 30].map((at) => ({ at, wide: 1.1, y0: 40.2, y1: 42.4, arch: true })));
  side([65.5, 2.5], [65.5, 29.4], LOW, 45.9, near || how === "phone" ? [4.4, 8, 11.6, 15.2, 18.8, 22.4].map((at) => ({ at: at + 1.4, wide: 2.7, y0: 41.7, y1: 44.7, deep: 1.6, fill: DARK })) : []);
  side([65.5, 29.4], [62, 33.4], 36, 45.95); side([62, 33.4], [12, 33.4], LOW, 46.05, [6, 14, 22, 30, 38].map((at) => ({ at, wide: 1.1, y0: 40.2, y1: 42.4, arch: true })));
  side([12, 33.4], [12, 28.4], 36, 47.4); side([12, 28.4], [1, 28.4], 36, 46.9); side([1, 28.4], [1, 3], LOW, 47.2); side([1, 3], [6.4, 3], 36, 47.2);
  tri(WHITE, [1, 28.4, 46.9], [1, 27.4, 46.9], [1, 27.4, 47.2]);
  block(WHITE, 0.9, 12, 28.4, 33.4, LOW, 38.1, { top: FLAT }); block(WHITE, 0.9, 6.4, -0.1, 3, LOW, 37.3, { top: FLAT }); block(WHITE, 62, 65.5, 29, 33.4, LOW, 36.4, { top: TILE });

  // The tower's broad foot, with a tiled shoulder that slopes down to the southeast.
  quad(TILE, [53, -2.8, 48.1], [63.3, -2.8, 48.1], [63.3, 2.7, 50], [53, 2.7, 50]); trim(EDGE, [53, -2.8, 48.05], [63.3, -2.8, 48.05]);
  side([53.2, -2.5], [63, -2.5], LOW, 48.1, [{ at: 4.9, wide: 1, y0: 41, y1: 43, arch: true }]);
  for (const [u, s] of [[63, 1], [53.2, -1]]) { const a = [u, -2.5], b = [u, 2.7]; (s > 0 ? side(a, b, LOW, 48.1) : side(b, a, LOW, 48.1)); const q = [[u, -2.5, 48.1], [u, 2.7, 48.1], [u, 2.7, 50]]; tri(WHITE, ...(s > 0 ? q : [q[1], q[0], q[2]])); }
  // Its square shaft.
  const C = [59.25, 6.25], c = F(...C), H = 3.6, sq = (h) => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([x, y]) => F(C[0] + x, C[1] + y)), shaft = sq(H);
  shaft.forEach((a, i) => wall(WHITE, a, shaft[(i + 1) % 4], i === 1 ? LOW : 44, 56.2, [{ at: H, wide: 0.55, y0: 52, y1: 53.3 }]));
  d.lid(FLAT, sq(H), 56.2);
  k.ledge(WHITE, sq(H), [[0, 55.75], [0.14, 55.9], [0.14, 56.2], [0, 56.3]]);
  // Four small towers on its corners, around an eight-sided belfry with open arches.
  const eight = (r, turn = 22.5) => Array.from({ length: 8 }, (_, i) => { const a = ((i * 45 + turn + TURN) * PI) / 180; return [c[0] + r * cos(a), c[1] + r * sin(a)]; });
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [e, n] = F(C[0] + x * 2.95, C[1] + y * 2.95); d.box(WHITE, frame(e, n, TURN), -0.55, 0.55, -0.55, 0.55, 56.2, 57.6); if (!far) { d.turned(WHITE, [e, n], [[0.52, 57.6], [0.62, 57.72], [0.4, 57.95], [0.44, 58.3], [0.16, 58.65], [0, 58.95]], near ? 10 : 6); } }
  const bell = eight(3.05), inner = eight(2.55); d.block(WHITE, eight(3.12), 56.2, 57.5, { cap: true });
  bell.forEach((a, i) => { const b = bell[(i + 1) % 8], long = hypot(b[0] - a[0], b[1] - a[1]); if (far) { wall(WHITE, a, b, 57.5, 62.4, [{ at: long / 2, wide: 1.3, y0: 57.9, y1: 61, fill: DARK }]); return; } wall(WHITE, a, b, 57.5, 62.4, [{ at: long / 2, wide: 1.36, y0: 57.7, y1: 61.3, arch: true, deep: 0.5, open: true }]); wall(WHITE, inner[(i + 1) % 8], inner[i], 57.5, 62.4, [{ at: hypot(inner[0][0] - inner[1][0], inner[0][1] - inner[1][1]) / 2, wide: 1.36, y0: 57.7, y1: 61.3, arch: true, deep: 0.02, open: true }]); });
  if (!far) d.lid(WHITE, inner, 62.2, true);
  // The curved tile roof, the tall ribbed column, and the point.
  const skin = (m, steps, turn = 22.5) => k.s.skin(m, steps.map(([r, z]) => eight(max(r, 0.01), turn).map(([e, n]) => [e, z, -n])), { cap: false });
  skin(WHITE, [[3.05, 62.2], [3.25, 62.35], [3.3, 62.55]]); skin(EDGE, [[3.3, 62.5], [3.55, 62.55], [3.55, 62.75]]); skin(TILE, [[3.55, 62.75], [2.75, 63.25], [2.05, 64.05], [1.55, 65], [1.32, 65.95]]);
  skin(CREAM, [[1.32, 65.9], [1.38, 66.05], [1.38, 66.35], [1.12, 66.55], [1.05, 66.8], [0.95, 72.4], [1.05, 72.55], [1.08, 72.95], [0.92, 73.15], [0.88, 73.4], [0.62, 73.6], [0.55, 74.4], [0.62, 74.55], [0.4, 74.75], [0.3, 75.6], [0.12, 75.9], [0.07, 76.5]]);
  if (near) for (const [e, n] of eight(1.02)) d.rod(GOLD, [e, n, 66.8], [c[0] + (e - c[0]) * 0.93, c[1] + (n - c[1]) * 0.93, 72.4], 0.12);
  d.rod(GOLD, [...c, 75.8], [...c, 79.66], far ? 0.22 : 0.1); if (!far) d.turned(GOLD, c, [[0, 76.6], [0.2, 76.8], [0, 77]], 8);

  // The round lobby in front of the hall, under half a cone of tiles.
  { const m = 15, n = far ? 8 : 16, at = (r, i, z) => { const a = -PI / 2 + (i / n) * PI; return P(65.5 + r * cos(a), m + r * sin(a), z); };
    for (let i = 0; i < n; i++) { d.quad(WHITE, at(6.8, i, LOW), at(6.8, i + 1, LOW), at(6.8, i + 1, 35.8), at(6.8, i, 35.8)); d.tri(TILE, at(7.3, i, 35.7), at(7.3, i + 1, 35.7), at(0, 0, 38.4)); if (!far) d.rod(EDGE, at(7.3, i, 35.65), at(7.3, i + 1, 35.65), 0.22, 0.2); } }
  // The covered passage, open to small gardens through arches on both sides.
  { const [v0, v1] = [10.7, 18.4], z = 34.2, arches = [2.6, 6.4, 10.2, 14].map((at) => ({ at: at - 0.6, wide: 2.7, y0: GROUND, y1: 32.4, arch: true, open: true, deep: 0.45 }));
    const u0 = 71.6, u1 = 87.4; for (const [a, b, i, j] of [[[u0, v0], [u1, v0], [u1, v0 + 0.45], [u0, v0 + 0.45]], [[u1, v1], [u0, v1], [u0, v1 - 0.45], [u1, v1 - 0.45]]]) { side(a, b, LOW, z, far ? [] : arches); if (!far) side(i, j, GROUND, z, arches.map((h) => ({ ...h, at: u1 - u0 - h.at, deep: 0.02 }))); }
    quad(TILE, [u0 - 0.5, v0 - 0.5, z], [u1, v0 - 0.5, z], [u1, (v0 + v1) / 2, 35.2], [u0 - 0.5, (v0 + v1) / 2, 35.2]); quad(TILE, [u0 - 0.5, (v0 + v1) / 2, 35.2], [u1, (v0 + v1) / 2, 35.2], [u1, v1 + 0.5, z], [u0 - 0.5, v1 + 0.5, z]);
    if (!far) { quad(WHITE, [u0, v1, z - 0.3], [u1, v1, z - 0.3], [u1, v0, z - 0.3], [u0, v0, z - 0.3]); quad(PAVE, [u0 - 2, v0 + 0.4, GROUND + 0.12], [102.2, v0 + 0.4, GROUND + 0.32], [102.2, v1 - 0.4, GROUND + 0.32], [u0 - 2, v1 - 0.4, GROUND + 0.12]); for (const v of [v0 - 0.5, v1 + 0.5]) trim(EDGE, [u0 - 0.5, v, z - 0.05], [u1, v, z - 0.05], 0.2, 0.2); } }
  // The front on State Street: three arches, under a low roof with a small round tower.
  { const [u0, u1, v0, v1] = [87.4, 101.6, 7.9, 21.9], z = 36.5, mid = 14.9, wide = 3.5;
    const three = [2.7, 7, 11.3].map((at) => ({ at, wide, y0: GROUND, y1: 32.7, arch: true, rise: 1.2, open: true, deep: 0.8 })), passage = [{ at: 7, wide: 4.2, y0: GROUND, y1: 32.6, arch: true, open: true, deep: 0.4 }];
    side([u1, v0], [u1, v1], LOW, z, far ? three.map((h) => ({ ...h, open: false, fill: DARK })) : three); side([u0, v0], [u1, v0], LOW, z); side([u1, v1], [u0, v1], LOW, z); side([u0, v1], [u0, v0], LOW, z, far ? [] : passage);
    if (!far) {
      side([u1 - 0.8, v1], [u1 - 0.8, v0], GROUND, 34, three.map((h) => ({ ...h, at: 14 - h.at, deep: 0.02 }))); side([u0 + 0.4, v0], [u0 + 0.4, v1], GROUND, 34, passage.map((h) => ({ ...h, deep: 0.02 }))); quad(WHITE, [u0, v1, 34], [u1 - 0.8, v1, 34], [u1 - 0.8, v0, 34], [u0, v0, 34]); quad(WHITE, [u1 - 0.8, v0 + 0.01, GROUND], [u0, v0 + 0.01, GROUND], [u0, v0 + 0.01, 34], [u1 - 0.8, v0 + 0.01, 34]); quad(WHITE, [u0, v1 - 0.01, GROUND], [u1 - 0.8, v1 - 0.01, GROUND], [u1 - 0.8, v1 - 0.01, 34], [u0, v1 - 0.01, 34]); quad(PAVE, [u0, v0, GROUND + 0.28], [102.2, v0, GROUND + 0.31], [102.2, v1, GROUND + 0.31], [u0, v1, GROUND + 0.28]);
      // Peach feet of the piers, the ticket booth and two lanterns.
      for (const at of [0.48, 4.85, 9.15, 13.52]) { const w = at < 1 || at > 13 ? 0.52 : 0.46; block(PEACH, u1 - 0.86, u1 + 0.1, v0 + at - w, v0 + at + w, GROUND, 31.3, { base: false }); block(PEACH, u1 - 0.92, u1 + 0.2, v0 + at - w - 0.08, v0 + at + w + 0.08, 31.3, 31.5, { base: true }); block("paint #8c4a3c", u1 - 0.9, u1 + 0.16, v0 + at - w - 0.05, v0 + at + w + 0.05, GROUND, 29.45); }
      d.block("paint #41606b", Array.from({ length: 8 }, (_, i) => F(98.6 + 0.95 * cos((i * PI) / 4 + PI / 8), mid + 0.95 * sin((i * PI) / 4 + PI / 8))), GROUND, 30); d.block(PANE, Array.from({ length: 8 }, (_, i) => F(98.6 + 0.85 * cos((i * PI) / 4 + PI / 8), mid + 0.85 * sin((i * PI) / 4 + PI / 8))), 30, 31.1); d.turned(GOLD, F(98.6, mid), [[1.05, 31.1], [1, 31.35], [0.5, 31.8], [0, 32.2]], 8);
      for (const v of [10.6, 19.2]) d.turned(LAMP, F(95, v), [[0.12, 32.2], [0.26, 32.6], [0.12, 33]], 6);
    }
    // The low tiled roof.
    const [a, b, e, g, y] = [87, 102.6, 7.3, 22.4, 36.55], top = [94.9, mid, 38.45], ring = [[a, e, y], [b, e, y], [b, g, y], [a, g, y]]; ring.forEach((p, i) => { const q = ring[(i + 1) % 4]; tri(TILE, p, q, top); trim(EDGE, [p[0], p[1], y - 0.08], [q[0], q[1], y - 0.08], 0.3, 0.24); });
    if (!far) quad(WHITE, [a, g, y - 0.2], [b, g, y - 0.2], [b, e, y - 0.2], [a, e, y - 0.2]);
    const o = F(94.9, mid), n = far ? 8 : near ? 24 : 12; d.turned(WHITE, o, [[2.55, 36.9], [2.55, 39.75]], n); d.turned(EDGE, o, [[2.55, 39.7], [2.85, 39.75], [2.85, 39.9]], n); d.turned(TILE, o, [[2.85, 39.9], [0.35, 40.95]], n); d.turned(WHITE, o, [[0.38, 40.9], [0.3, 41.2], [0.42, 41.35], [0.12, 41.9], [0, 42.3]], 8);
    if (near) { d.rod(IRON, [...o, 42.1], [...o, 43.4], 0.06); d.rod(IRON, P(94.3, mid, 43), P(95.6, mid, 43), 0.06); }
    // The canopy over the sidewalk: slanted white boards for the names of the films, a scalloped edge, and a crest. They stay empty here.
    const X = [102, 7.5, 21.6], Y = [106.8, 9.1, 20.3], z0 = 32.95, z1 = 34.35, under = [[X[0], X[1]], [Y[0], Y[1]], [Y[0], Y[2]], [X[0], X[2]]];
    // The ceiling lies high inside the boards, which hang around it. A second board for names is on the wall over the arches.
    d.lid(PALE, under.map((p) => F(...p)), 34, true); d.lid(PALE, under.map((p) => F(...p)), z1 - 0.12); block(PALE, 101.5, 102.05, 7.5, 21.6, 33.9, z1, { base: true });
    if (!far) { block(GOLD, 101.6, 101.75, 9.3, 20.5, 32.8, 33.95, { base: true }); block(BOARD, 101.7, 101.8, 9.5, 20.3, 32.95, 33.8); const star = Array.from({ length: 16 }, (_, i) => F(104.4 + (i % 2 ? 0.55 : 1.4) * cos((i * PI) / 8), mid + (i % 2 ? 0.55 : 1.4) * sin((i * PI) / 8))); d.lid(GOLD, star, 33.94, true); }
    under.slice(0, 3).forEach((p, i) => {
      const q = under[i + 1], f = sides([F(...p), F(...q)])[0], h = f.long / 2;
      k.block(PALE, f, -h, h, z0, z1 + 0.05, -0.12, 0.04); k.pane(BOARD, f, -h + 0.25, h - 0.25, z0 + 0.22, z1 - 0.1, 0.06);
      if (near) for (let j = 1; j < 4; j++) k.pane(LINE, f, -h + 0.25, h - 0.25, z0 + 0.2 + j * 0.26, z0 + 0.22 + j * 0.26, 0.075);
      if (!far) { const m = round(f.long / 0.45); for (let j = 0; j < m; j++) { const w = f.long / m, u = -h + j * w, pts = [[0, 0.06], [0, 0], ...Array.from({ length: 5 }, (_, s) => { const t = ((s + 1) / 6) * PI; return [w / 2 - (w / 2) * cos(t), -0.2 * sin(t)]; }), [w, 0], [w, 0.06]].map(([x, y]) => [u + x, z0 + y]); for (let s = 1; s + 1 < pts.length; s++) k.s.tri(PALE, f.at(...pts[0], 0.05), f.at(...pts[s], 0.05), f.at(...pts[s + 1], 0.05)); } }
    });
    const front = sides([F(Y[0], Y[1]), F(Y[0], Y[2])])[0];
    k.slab(PALE, front, [[-3.4, z1 - 0.35], [3.4, z1 - 0.35], [3.4, 34.6], [3.05, 34.85], [3, 35.2], [1.15, 35.2], [0.95, 35.45], [0.9, 35.95], [0.5, 36], [0.45, 36.3], [-0.45, 36.3], [-0.5, 36], [-0.9, 35.95], [-0.95, 35.45], [-1.15, 35.2], [-3, 35.2], [-3.05, 34.85], [-3.4, 34.6]], -0.25, 0.09);
    if (!far) { k.slab(BLUE, front, Array.from({ length: 16 }, (_, i) => [0.46 * cos((i * PI) / 8), 35.55 + 0.62 * sin((i * PI) / 8)]), 0.08, 0.13); k.slab(PALE, front, [[-0.27, 35.8], [-0.24, 35.4], [0, 35.12], [0.24, 35.4], [0.27, 35.8], [0, 35.9]], 0.12, 0.17); }
    if (near) for (const s of [-1, 1]) { k.s.bar(IRON, front.at(s * 1.2, 35.32, -0.1), front.at(s * 2.95, 35.32, -0.1), 0.04); k.s.bar(IRON, front.at(s * 2.9, 35.2, -0.1), front.at(s * 2.9, 36, -0.1), 0.09); for (let i = 0; i < 3; i++) { const u = s * (1.5 + i * 0.5), t = 0.36 + i * 0.05; k.hoop(IRON, front, [u, 35.32], [[t * 0.62, -0.12], [t * 0.62, -0.06], [t * 0.44, -0.06], [t * 0.44, -0.12]], 12, 0, 0.5); k.s.bar(IRON, front.at(u, 35.3, -0.1), front.at(u, 35.42 + t, -0.1), 0.05); } }
    if (!far) for (const p of [Y.slice(0, 2), [Y[0], Y[2]]]) d.turned(PALE, F(...p), [[0.36, z1], [0.38, 34.55], [0.24, 34.62], [0.32, 34.8], [0.16, 34.95], [0.2, 35.1], [0, 35.35]], 8);
  }
  for (const [m, list] of k.s.sets) { const own = d.s.sets.get(m) ?? []; for (const v of list) own.push(v); d.s.sets.set(m, own); }
  return d;
}

await put("arlington-theatre", {
  home: HOME, spot: F(50, 16), zero: GROUND, make: theatre, name: "Arlington Theatre", building: "w54676718", source: "https://www.openstreetmap.org/way/54676718",
  notes: "The outline is OpenStreetMap's. Heights and roofs follow the USGS laser scan of 2018, where the point of the spire is about 51 m above the street. Windows, arches, colors and small ornaments are estimated from openly licensed photos on Wikimedia Commons. The lettering on the front is left out.",
});

// The buildings inside Agra Fort: Jahangiri Mahal, the marble palaces on the river with the Musamman Burj, Diwan-i-Khas, Diwan-i-Am, Moti Masjid and Nagina Masjid.
// Their outlines are OpenStreetMap's. The Moti Masjid follows the published plan, 187 by 234 ft (https://commons.wikimedia.org/wiki/File:Moti_Masjid_Agra_Fort_India_plan.jpg).
//   node --experimental-strip-types site/scripts/art/agra-fort-palaces.mjs places/in/agra [name]
import { about, box, bow, BUFF, CARVED, DARK, FLOOR, GOLD, GREY, grow, JALI, lift, MARBLE, mughal, ngon, put, RED, SHADE, sides, spotAt, WHITE } from "./agra-kit.mjs";

const HOME = [27.1795, 78.0211], [, , folder, only] = process.argv, { PI, abs, cos, max, round, sin } = Math;
const LINE = "stone #d9c3a8", EDGE = "stone #cfc7b8", SLATE = "slate #6a5a50", COPPER = "gold #b9924d";
const PHOTOS = "estimated from photos on Wikimedia Commons, because no published height was found.";

/** An open arcade: cusped arches between columns, with a dark or pale hall behind. */
function arcade(m, f, u0, u1, y0, y1, bays, { wall = WHITE, back = SHADE, deep = 2.4, spring = 0.55 } = {}) {
  const step = (u1 - u0) / bays, holes = [], w = step * 0.82;
  for (let i = 0; i < bays; i++) holes.push(m.niche(f, u0 + step * (i + 0.5), w, y0, y1 - 0.45, { deep, rise: (y1 - y0) * (1 - spring), back, side: wall }));
  m.wall(wall, f, u0, u1, y0, y1, 0, holes);
  // Small cusps along the inside of each arch.
  for (let i = 0; i < bays; i++) { const c = u0 + step * (i + 0.5), rise = (y1 - y0) * (1 - spring), top = y1 - 0.45 - rise, n = 9; for (let k = 0; k < n; k++) { const [a, b, q] = [k, k + 1, k + 0.5].map((t) => bow(w / 2, rise, t / n)), pull = 0.86; m.slab(wall, f, [[c + a[0], top + a[1]], [c + a[0] * 0.95 + q[0] * 0.05, top + a[1] * 0.96], [c + q[0] * pull, top + q[1] * pull], [c + b[0], top + b[1]]].reverse(), -0.3, -0.02); } }
  for (let i = 0; i <= bays; i++) { const u = u0 + step * i; m.block(wall, f, u - step * 0.13, u + step * 0.13, y0, y0 + 0.55, 0, 0.12); m.block(wall, f, u - step * 0.12, u + step * 0.12, y0 + (y1 - y0) * spring - 0.35, y0 + (y1 - y0) * spring - 0.1, 0, 0.1); }
}
/** A low wall with a pierced panel. */
const rail = (m, plan, y, h = 0.8, name = WHITE, panel = JALI, skip = () => false) => { for (const f of sides(plan)) { if (skip(f)) continue; const l = f.long / 2; m.block(panel, f, -l, l, y, y + h * 0.8, -0.14, -0.04); m.block(name, f, -l, l, y + h * 0.78, y + h, -0.18, 0); m.row(name, f, -l, l, 1.7, 0.16, y, y + h * 1.12, -0.18, 0.02); } };

const list = {
  // West front: a tall middle arch, long rows of blind arches, an open gallery and an eight-sided tower at each end.
  async "jahangiri-mahal"(id) {
    const m = mughal(), { s } = m, X0 = -39.5, X1 = 39.5, Y = 42.5, L = 11, T = 17;
    const court = box(-1, 21, -11, 11), pieces = [box(X0, X1, -Y, -11), box(X0, X1, 11, Y), box(X0, -1, -11, 11), box(21, X1, -11, 11)];
    for (const p of pieces) m.lid(FLOOR, p, T);
    for (const f of sides(box(X0, X1, -Y, Y))) {
      const west = f.out[0] < -0.9, half = f.long / 2, holes = [], n = round((half - (west ? 10 : 0)) / 2.9);
      for (const e of [-1, 1]) for (let i = 0; i < n; i++) {
        const u = e * ((west ? 9.6 : 0) + 2.9 * (i + 0.5)); if (abs(u) > half - 1.6) continue;
        holes.push(m.niche(f, u, 1.75, 2.1, 5.9, { deep: 0.22, rise: 1.2, back: CARVED, frame: LINE, line: 0.13 }));
        m.outline(LINE, f, u, 2.45, 0.5, 1.6, 0.04, 0.1); m.outline(LINE, f, u, 2.45, 7, 9.9, 0.04, 0.1); m.pane(CARVED, f, u - 0.75, u + 0.75, 7.5, 9.4, 0.03);
        holes.push(m.niche(f, u, 1.6, L + 1.2, T - 1.7, { deep: 1.8, rise: i % 3 === 2 ? 0 : 0.0, back: i % 3 === 2 ? CARVED : SHADE }));
      }
      m.wall(RED, f, -half, half, -2, T, 0, holes);
      for (const y of [L, T - 0.2]) { m.mould(CARVED, f, -half, half, [[0, y - 0.35], [0.95, y - 0.6], [0.95, y - 0.45], [0, y]]); m.row(CARVED, f, -half, half, 1.45, 0.18, y - 1, y - 0.42, 0, 0.6); }
      m.block(CARVED, f, -half, half, T, T + 0.9, -0.35, 0);
      if (!west) continue;
      m.wall(RED, f, -8.7, 8.7, -2, 19.6, 1.1, [{ u0: -4.4, u1: 4.4, y0: 0, y1: 13, deep: 1.05, arch: true, rise: 5.4, open: true, side: BUFF }]);
      for (const e of [-1, 1]) s.quad(RED, ...(e < 0 ? [f.at(-8.7, -2, -3), f.at(-8.7, -2, 1.1), f.at(-8.7, 19.6, 1.1), f.at(-8.7, 19.6, -3)] : [f.at(8.7, -2, 1.1), f.at(8.7, -2, -3), f.at(8.7, 19.6, -3), f.at(8.7, 19.6, 1.1)]));
      m.pane(RED, { at: (u, y, d) => f.at(-u, y, d) }, -8.7, 8.7, T, 19.6, -3); m.lid(FLOOR, [[-8.7, 1.1], [8.7, 1.1], [8.7, -3], [-8.7, -3]].map(([u, d]) => { const q = f.at(u, 0, d); return [q[0], -q[2]]; }), 19.6);
      m.wall(BUFF, f, -4.4, 4.4, 0, 13, 0.06, [m.niche(f, 0, 2.7, 0, 3.9, { deep: 1.6, rise: 1.5, back: SHADE, side: CARVED, frame: LINE }), m.niche(f, 0, 1.3, 6.6, 8.6, { deep: 0.6, rise: 0.7, back: SHADE, side: CARVED })]);
      m.outline("stone #c99a3f", f, 0, 10.6, 0.2, 14, 1.15, 0.6); m.outline(LINE, f, 0, 16.6, 0.4, 14.6, 1.14, 0.12); m.pane(JALI, f, -2.4, 2.4, 15, 17.4, 1.13); m.outline(LINE, f, 0, 5.2, 14.8, 17.6, 1.15, 0.14); for (const e of [-1, 1]) { m.outline(LINE, f, e * 4.4, 2.6, 14.8, 17.6, 1.15, 0.14); for (const [a, b] of [[1, 5.4], [6.2, 9.6]]) m.outline(LINE, f, e * 7, 2.1, a, b, 1.15, 0.12); }
      m.block(CARVED, f, -8.7, 8.7, 18.7, 20.2, 0.8, 1.35);
      for (const e of [-1, 1]) { m.block(CARVED, f, e * 7.3 - 1.25, e * 7.3 + 1.25, L - 0.5, L + 0.2, 1.1, 2.1); for (const u of [-1.1, 1.1]) m.block(RED, f, e * 7.3 + u - 0.12, e * 7.3 + u + 0.12, L + 0.2, L + 3.4, 1.7, 1.95); m.mould(CARVED, f, e * 7.3 - 1.6, e * 7.3 + 1.6, [[1.1, L + 3.4], [2.6, L + 3.2], [2.6, L + 3.35], [1.1, L + 3.9]]); }
    }
    // The court, two storeys high.
    m.lid(FLOOR, court, 1);
    for (const f of sides(court)) { const g = { ...f, at: (u, y, d = 0) => f.at(-u, y, -d) }; for (const [a, b] of [[1, 8.6], [9.4, 15.6]]) arcade(m, g, -11, 11, a, b, 5, { wall: RED, back: SHADE, spring: 0.6 }); m.pane(RED, g, -11, 11, 8.6, 9.4, 0); m.pane(RED, g, -11, 11, 15.6, T, 0); m.mould(CARVED, g, -11, 11, [[0, 15.6], [1.3, 15.2], [1.3, 15.35], [0, 16]]); }
    for (const y of [-Y, Y]) {
      const c = [X0 + 1.5, y * 0.99], p = ngon(6, 8, c);
      s.skin(RED, [lift(grow(p, 0.5), -2), lift(p, L), lift(p, T)], { cap: false });
      for (const f of sides(p)) { for (const u of [-1.2, 1.2]) { m.pane(CARVED, f, u - 0.6, u + 0.6, 2.2, 5.5, 0.03); m.outline(LINE, f, u, 1.55, 2, 5.8, 0.05, 0.11); m.outline(LINE, f, u, 2, 7, 9.9, 0.04, 0.1); m.outline(LINE, f, u, 2, 0.4, 1.6, 0.2, 0.1); m.pane(SHADE, f, u - 0.75, u + 0.75, L + 1.1, T - 1.8, 0.03); } }
      m.eave(CARVED, p, L, 1.2, 0.35, { pitch: 1.3 }); m.eave(CARVED, p, T, 1.5, 0.4, { pitch: 1.3 }); m.mass(RED, grow(p, -0.1), T - 0.1, T + 1);
      m.chhatri(...c, T + 1, { r: 3.4, h: 3.1, rise: 3.7, stone: RED, dome: "stone #c9b594", eave: CARVED, out: 1.5, spike: 1.9, arches: true, parts: 28, post: 0.36, cover: 0.98 });
    }
    // Hipped roofs over the halls north and south of the court.
    for (const e of [-1, 1]) { const p = about(10, e * 20, 19, 9); m.mass(RED, p, T, T + 1.6); m.eave(CARVED, p, T + 1.8, 1, 0.5); s.skin(SLATE, [lift(grow(p, 0.2), T + 1.7), lift(grow(p, -1.6), T + 4), lift(grow(p, -3), T + 5.2)]); }
    for (const [x, y] of [[37, -40], [37, 40], [37, -14], [37, 14]]) m.chhatri(x, y, T + 0.2, { sides: 4, r: 1.5, h: 2.4, rise: 1.6, stone: RED, dome: "stone #c9b594", eave: CARVED, out: 0.8 });
    m.turn(4);
    await put(folder, m, { id, deep: 10.7, name: "Jahangiri Mahal", building: "w803411492", at: spotAt(HOME, [216.6, -194.7]), notes: `Outline from OpenStreetMap. The front follows photos on Wikimedia Commons. All heights, the court and the river side are ${PHOTOS}` });
  },

  // Three marble pavilions in a row on the river wall, and the eight-sided tower where Shah Jahan was held.
  async "musamman-burj"(id) {
    const m = mughal(), { s } = m, O = [246, -100], C = "stone #c9a86b";
    const q = ([x, y]) => [x - O[0], y - O[1]], F = 2.4;
    m.mass(RED, [[232, -147.5], [255.2, -147.5], [253.5, -128], [252, -104], [251.2, -84.6], [229, -84.7]].map(q), -8, F, "stone #cfc4b2");
    // Khas Mahal, with five arches toward the garden and kiosks on its roof.
    { const p = about(...q([243, -116]), 17.5, 21.5), H = F + 7.2; m.lid(WHITE, p, H);
      for (const f of sides(p)) { const h = f.long / 2, garden = f.out[0] < -0.9; if (garden) arcade(m, f, -h, h, F + 0.4, H - 1.3, 5, { back: "stone #d2c8b6", deep: 5 }); else m.wall(WHITE, f, -h, h, F, H - 1.3, 0, Array.from({ length: 5 }, (_, i) => m.niche(f, -h + (f.long / 5) * (i + 0.5), 1.7, F + 1, F + 4.6, { deep: 0.4, rise: 1.1, back: JALI, side: WHITE, frame: EDGE }))); m.pane(WHITE, f, -h, h, garden ? H - 1.3 : H - 1.3, H, 0); if (garden) m.pane(WHITE, f, -h, h, F, F + 0.4, 0); }
      m.eave(EDGE, p, H - 0.6, 2.1, 0.9, { pitch: 1.6 }); for (const f of sides(p)) m.block(WHITE, f, -f.long / 2, f.long / 2, H, H + 0.9, -0.3, 0);
      for (const [x, y] of p.map(([a, b]) => { const c = q([243, -116]); return [c[0] + (a - c[0]) * 0.86, c[1] + (b - c[1]) * 0.88]; })) { m.mass(WHITE, about(x, y, 2.6, 2.6), H, H + 1.6); m.chhatri(x, y, H + 1.6, { sides: 4, r: 1.05, h: 1.9, rise: 1.25, stone: WHITE, dome: COPPER, eave: EDGE, out: 0.7, spike: 0.9 }); } }
    // The two pavilions with curved copper roofs.
    for (const y of [-138.5, -93.5]) {
      const [cx, cy] = q([245, y]), w = 12.5, d = 8.5, p = about(cx, cy, w, d), H = F + 4.3;
      for (const f of sides(p)) { const h = f.long / 2; if (abs(f.out[0]) > 0.9) arcade(m, f, -h, h, F, H, 3, { back: "stone #d2c8b6", spring: 0.6 }); else m.wall(WHITE, f, -h, h, F, H, 0, [-1, 0, 1].map((i) => m.niche(f, i * 3.6, 1.4, F + 0.8, F + 3.2, { deep: 0.25, rise: 0.8, back: JALI, side: WHITE, frame: C, line: 0.08 }))); }
      // The roof's edges bend down at the corners and its ridge rises in the middle.
      const n = 14, over = 1.1, at = (i, j) => { const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1; return [cx + v * (w / 2 + over), H + 0.25 + 2.5 * (1 - abs(v) ** 1.7) * (1 - 0.35 * u * u) - 0.75 * u * u - 0.35 * v * v, -(cy + u * (d / 2 + over))]; };
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { s.quad(COPPER, at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)); s.quad(EDGE, at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); }
      m.lid(WHITE, p, H); for (const u of [-1.6, 0, 1.6]) m.finial(DARK, cx, cy + u, H + 2.55, 1.1, 0.1);
    }
    // The tower: a gallery of slim columns, a walk with a railing, and an eight-sided kiosk with a copper dome.
    { const c = q([254.7, -73.2]), p = ngon(6.6, 8, c), G = F + 4, W = q([241, -75.6]);
      s.skin(RED, [lift(grow(p, 0.8), -14), lift(p, F - 0.3)], { cap: false }); m.ledge(WHITE, p, [[0, F - 0.6], [0.7, F - 0.1], [0.7, F + 0.15], [0, F + 0.15]]); m.lid(WHITE, p, F + 0.12);
      for (const f of sides(p)) { arcade(m, f, -f.long / 2, f.long / 2, F + 0.1, G, 4, { back: null, deep: 0.45, spring: 0.68 }); m.pane(WHITE, { at: (u, y, d) => f.at(-u, y, d) }, -f.long / 2, f.long / 2, G - 0.45, G, -0.45); }
      const core = ngon(3.4, 8, c); for (const f of sides(core)) m.wall(WHITE, f, -f.long / 2, f.long / 2, F, G, 0, [m.niche(f, 0, 1.4, F + 0.2, F + 2.9, { deep: 0.4, rise: 0.8, back: SHADE, side: WHITE, frame: C, line: 0.1 })]);
      rail(m, grow(p, 0.05), F + 0.15, 0.75); m.eave(EDGE, p, G + 0.35, 1.3, 0.45, { pitch: 0.95 }); m.mass(WHITE, p, G, G + 0.5); rail(m, p, G + 0.5, 0.85);
      m.chhatri(...c, G + 0.5, { r: 2.9, h: 2.9, rise: 3, stone: WHITE, dome: COPPER, eave: EDGE, out: 1.15, spike: 1.9, arches: true, parts: 28, post: 0.34, cover: 0.93, tip: GOLD });
      // The rooms beside it, round a small court.
      const r = [[229, -84.5], [251, -84.3], [251, -78.4], [246.6, -73], [247, -67.2], [242, -67], [242.6, -78.3], [229, -79.3]].map(q);
      for (const f of sides(r)) { const k = max(1, round(f.long / 2.6)); if (f.long > 4) arcade(m, f, -f.long / 2, f.long / 2, F, F + 3.7, k, { back: "stone #d2c8b6", deep: 0.8 }); else m.pane(WHITE, f, -f.long / 2, f.long / 2, F, F + 3.7, 0); m.block(WHITE, f, -f.long / 2, f.long / 2, F + 3.7, F + 4.5, -0.3, 0); }
      m.lid(WHITE, r, F + 3.7); m.mass(RED, r, -8, F); }
    m.turn(0);
    await put(folder, m, { id, name: "Musamman Burj", building: "w803411489", replaces: ["w803411490", "w490321400"], at: spotAt(HOME, O), terrainFit: true, notes: `Outlines from OpenStreetMap. The model also holds the Khas Mahal and its two pavilions with curved roofs, which stand on the same terrace. The heights, the plan of the rooms and the colors are ${PHOTOS}` });
  },

  async "diwan-i-khas"(id) {
    const m = mughal(), p = box(-10.1, 10.1, -9.8, 9.8), F = 0.9, H = F + 6.9;
    m.mass("stone #cfc4b2", grow(p, 1.4), -2.5, F);
    for (const f of sides(p)) { const h = f.long / 2; if (f.out[0] < -0.9) m.wall(WHITE, f, -h, h, F, H, 0, [-6, -2, 2, 6].map((u) => m.niche(f, u, 2, F + 0.4, F + 4.2, { deep: 0.3, rise: 1.3, back: JALI, side: WHITE, frame: EDGE }))); else { arcade(m, f, -h, h, F, H - 1.2, f.out[0] > 0.9 ? 5 : 3, { deep: 6, back: "stone #cfc4b2", spring: 0.6 }); m.pane(WHITE, f, -h, h, H - 1.2, H, 0); } m.block(WHITE, f, -h, h, H, H + 0.8, -0.3, 0); }
    m.eave(EDGE, p, H - 0.4, 1.9, 0.7, { pitch: 1.5 }); m.lid(WHITE, p, H);
    for (const [x, y] of p) m.pinnacle(WHITE, x * 0.96, y * 0.96, H + 0.4, 1.7, 0.16);
    m.turn(-10.7);
    await put(folder, m, { id, deep: 4.6, name: "Diwan-i-Khas", building: "w803411491", at: spotAt(HOME, [223.7, -67.7]), notes: `Outline from OpenStreetMap. The heights and the arches are ${PHOTOS}` });
  },

  // The hall of public audience: nine cusped arches along the court, three at each end.
  async "diwan-i-am"(id) {
    const m = mughal(), F = 1.2, H = F + 8.6, hall = box(-20, 1.5, -30.7, 30.7), back = box(1.5, 19.8, -30.7, 30.7), BASE = "ashlar #a4583f", PLASTER = "stone #ded0b8";
    m.mass(BASE, grow(hall, 1.2), -2, F, FLOOR);
    for (const f of sides(hall)) { const h = f.long / 2; if (f.out[0] > 0.9) { m.wall(PLASTER, f, -h, h, F, H, 0); continue; } arcade(m, f, -h, h, F, H - 1.5, f.long > 40 ? 9 : 3, { wall: PLASTER, back: null, deep: 1, spring: 0.56 }); m.pane(PLASTER, f, -h, h, H - 1.5, H, 0); m.pane(PLASTER, { at: (u, y, d) => f.at(-u, y, d) }, -h, h, H - 2, H - 0.8, -1); m.block(PLASTER, f, -h, h, H, H + 0.55, -0.35, 0); }
    // Columns inside, in pairs of rows, and the wall with the throne's marble recess.
    for (let i = 0; i < 2; i++) for (let j = 1; j < 9; j++) m.square(PLASTER, -20 + (i + 1) * 7.1, -30.7 + j * 6.82, [[0.75, F], [0.75, F + 0.5], [0.5, F + 0.6], [0.5, F + 4], [1.1, F + 5.2], [1.6, H - 1]]);
    { const f = sides(box(1.2, 1.5, -30.7, 30.7)).find((q) => q.out[0] < -0.9); m.wall("stone #d3c5ac", f, -30.7, 30.7, F, H - 0.8, 0, [m.niche(f, 0, 3.2, F + 2, F + 5.6, { deep: 0.2, rise: 1.7, back: WHITE, side: WHITE, frame: WHITE, line: 0.5 }), ...[-24, -17, -10, 10, 17, 24].map((u) => m.niche(f, u, 2, F + 0.4, F + 4.4, { deep: 0.2, rise: 1.2, back: CARVED, side: WHITE }))]); m.block(WHITE, f, -1.3, 1.3, F, F + 0.9, 0, 1.8); }
    m.lid(DARK, hall, H - 0.8, true); m.lid(BUFF, hall, H); m.eave(EDGE, hall, H - 0.5, 1.9, 0.75, { pitch: 1.7 });
    const T = 7.6; for (const f of sides(back)) { const h = f.long / 2, n = round(f.long / 5); m.wall(RED, f, -h, h, -2, T, 0, Array.from({ length: n }, (_, i) => m.niche(f, -h + (f.long / n) * (i + 0.5), 1.9, 1, 5, { deep: 0.4, rise: 1.2, back: i % 2 ? SHADE : CARVED, frame: LINE }))); m.block(CARVED, f, -h, h, T, T + 0.8, -0.3, 0); } m.lid(FLOOR, back, T);
    m.turn(11.2);
    await put(folder, m, { id, name: "Diwan-i-Am", building: "w490103297", at: spotAt(HOME, [142.7, -58.1]), notes: `Outline from OpenStreetMap. The heights and the rooms behind the hall are ${PHOTOS}` });
  },

  async "moti-masjid"(id) {
    const m = mughal(), { s } = m, X0 = -35.4, X1 = 35.4, Y = 28.6, F = 4.2, W = F + 7.4, HALL = X0 + 18.2, H = F + 9, all = box(X0, X1, -Y, Y);
    const small = (x, y, up, o = {}) => m.chhatri(x, y, up, { sides: 4, r: 0.8, h: 1.75, rise: 1.05, stone: WHITE, dome: WHITE, eave: WHITE, out: 0.62, spike: 0.8, parts: 14, bulb: 0.1, post: 0.17, ...o });
    // Red outside, with rows of shallow panels.
    for (const f of sides(all)) {
      const h = f.long / 2, n = round(f.long / 4.4), step = f.long / n, tall = f.out[0] < -0.9 ? H : W;
      m.wall(RED, f, -h, h, -4, tall, 0, Array.from({ length: n }, (_, i) => m.niche(f, -h + step * (i + 0.5), 2.7, F - 0.6, F + 5, { deep: 0.25, rise: 1.7, back: CARVED, frame: LINE, line: 0.1 })));
      for (let i = 0; i < n; i++) m.outline(LINE, f, -h + step * (i + 0.5), step - 0.5, -2.5, F - 1.6, 0.04, 0.1);
      m.mould(CARVED, f, -h, h, [[0, F - 1.3], [0.25, F - 1.15], [0.25, F - 1], [0, F - 0.8]]); m.mould(CARVED, f, -h, h, [[0, tall - 0.6], [0.4, tall - 0.4], [0.4, tall - 0.2], [0, tall]]); m.merlons(RED, f, -h, h, tall, { pitch: 1, high: 0.85, thick: 0.25 });
    }
    m.lid(WHITE, box(HALL, X1 - 4.6, -24, 24), F);
    // The arcades round the court.
    const inside = box(HALL, X1 - 5.4, -23.5, 23.5);
    for (const f of sides(inside)) { if (f.out[0] < -0.9) continue; const g = { ...f, at: (u, y, d = 0) => f.at(-u, y, -d) }, h = f.long / 2; arcade(m, g, -h, h, F, F + 4.6, round(f.long / 2.6), { wall: MARBLE, back: "stone #cfc8ba", deep: 2 }); m.pane(WHITE, g, -h, h, F + 4.6, F + 5.4, 0); m.mould(EDGE, g, -h, h, [[0, F + 4.7], [1, F + 4.4], [1, F + 4.5], [0, F + 5]]); }
    m.lid(WHITE, box(HALL, X1, 23.5, Y), F + 5.4); m.lid(WHITE, box(HALL, X1, -Y, -23.5), F + 5.4); m.lid(WHITE, box(X1 - 5.4, X1, -23.5, 23.5), F + 5.4);
    for (const f of sides(all)) if (f.out[0] > -0.9) m.pane(RED, { at: (u, y, d) => f.at(-u, y, d) }, -f.long / 2, f.long / 2, F + 5.4, W, -0.25);
    m.mass(WHITE, about(6, 0, 11.6, 11.6), F, F + 0.35); m.lid("stone #8fa19d", about(6, 0, 9.6, 9.6), F + 0.38);
    // The prayer hall: seven arches, a deep eave, seven kiosks and three marble domes.
    { const p = box(X0 + 0.4, HALL, -Y + 0.4, Y - 0.4), front = sides(p).find((f) => f.out[0] > 0.9), h = front.long / 2;
      arcade(m, front, -22, 22, F, H - 2.2, 7, { wall: MARBLE, back: "stone #cbc3b3", deep: 5 }); m.pane(MARBLE, front, -22, 22, H - 2.2, H, 0); for (const e of [-1, 1]) m.wall(MARBLE, front, ...(e < 0 ? [-h, -22] : [22, h]), F, H, 0, [m.niche(front, e * 25, 2, F + 0.3, F + 4, { deep: 0.4, back: EDGE, side: WHITE })]);
      m.mould(EDGE, front, -h, h, [[0, H - 1.6], [2, H - 2.3], [2, H - 2.15], [0, H - 1.2]]); m.row(WHITE, front, -h, h, 1.35, 0.18, H - 2.6, H - 1.9, 0, 1.1); m.block(WHITE, front, -h, h, H, H + 0.9, -0.5, 0); for (const f of sides(p)) if (abs(f.out[1]) > 0.9) m.pane(RED, f, -f.long / 2, f.long / 2, W, H, 0.05);
      m.lid(WHITE, p, H);
      for (let i = 0; i < 7; i++) small(HALL - 1.1, -18.86 + i * 6.286, H + 0.8);
      for (const [y, r, up] of [[0, 5, 1.7], [11.9, 4.2, 1.1], [-11.9, 4.2, 1.1]]) {
        const x = X0 + 9.8, top = H + up; m.turned(MARBLE, x, y, [[r * 0.94, H], [r * 0.94, top - 0.4], [r * 1.03, top - 0.3], [r * 1.03, top - 0.05], [r * 0.95, top]], 36);
        m.turned(MARBLE, x, y, [[0.95, 0], [1.03, 0.16], [1.06, 0.34], [1.03, 0.54], [0.93, 0.76], [0.76, 0.98], [0.54, 1.16]].map(([a, b]) => [a * r, top + b * r]), 36);
        // A lotus of stone leaves and a gilded spike.
        m.turned(EDGE, x, y, [[0.55, 1.12], [0.62, 1.15], [0.56, 1.2], [0.36, 1.32], [0.2, 1.48], [0.09, 1.66]].map(([a, b]) => [a * r, top + b * r]), 24); m.finial("gold #a8823f", x, y, top + 1.62 * r, r * 0.95, r * 0.1);
      } }
    for (const [x, y] of [[X0 + 1.4, -Y + 1.4], [X0 + 1.4, Y - 1.4], [HALL - 1.6, -Y + 1.4], [HALL - 1.6, Y - 1.4], [X1 - 1.6, -Y + 1.6], [X1 - 1.6, Y - 1.6]]) { const back = x > 0 ? F + 5.4 : H; if (x > 0) m.mass(WHITE, ngon(1.75, 8, [x, y]), back, W + 0.5); m.chhatri(x, y, x > 0 ? W + 0.5 : H + 0.2, { r: 1.4, h: 2.6, rise: 2, stone: WHITE, dome: WHITE, eave: WHITE, out: 0.8, spike: 1.1, arches: true, parts: 20, bulb: 0.1, post: 0.2, tip: "gold #a8823f" }); }
    // Gates in the middle of three sides. The eastern one has the double stair.
    for (const [x, y, w, d] of [[X1 + 0.6, 0, 9.5, 11.5], [6, Y - 1, 8, 6.6], [6, -Y + 1, 8, 6.6]]) {
      const p = about(x, y, w, d), T = W + 1.5; m.lid(WHITE, p, T);
      for (const f of sides(p)) { const east = x > 20, main = east ? f.out[0] > 0.9 : f.out[1] * y > 0; m.wall(RED, f, -f.long / 2, f.long / 2, -4, T, 0, main ? [m.niche(f, 0, 4.4, F, F + 7, { deep: 1.6, rise: 2.9, back: CARVED, frame: WHITE, line: 0.2, door: { w: 1.7, h: 3.2, frame: WHITE } })] : []); if (main) m.outline(LINE, f, 0, 6.2, F - 0.4, F + 8, 0.05, 0.14); m.merlons(RED, f, -f.long / 2, f.long / 2, T, { pitch: 1, high: 0.8, thick: 0.25 }); }
      for (const [a, b] of p) small(a * 0.985, b * (abs(y) > 5 ? 0.985 : 0.88), T + 0.1, { r: 0.7 });
    }
    { const x = X1 + 5.3; m.mass(RED, about(x + 1.2, 0, 3.6, 7), -4, F); for (const e of [-1, 1]) for (let i = 0; i < 18; i++) { const y = e * (3.5 + 0.42 * (i + 0.5)); m.mass(RED, about(x + 0.6, y, 2.4, 0.43), -4, F - 0.24 * (i + 1)); } }
    m.turn(1.5);
    await put(folder, m, { id, deep: 6.5, name: "Moti Masjid", building: "w803411508", at: spotAt(HOME, [55.5, 93]), terrainFit: true, notes: `The outline is OpenStreetMap's, and the plan follows the one of 187 by 234 ft in a book of 1902 or before (https://commons.wikimedia.org/wiki/File:Moti_Masjid_Agra_Fort_India_plan.jpg). The heights are ${PHOTOS}` });
  },

  // A little marble mosque with three domes on a raised court.
  async "nagina-masjid"(id) {
    const m = mughal(), { s } = m, F = 4.5, all = box(-12.2, 12.2, -15.1, 15.1), hall = box(-11.4, -2.8, -7, 7), H = F + 5;
    for (const f of sides(all)) { const h = f.long / 2, n = round(f.long / 4); m.wall(RED, f, -h, h, -2, F, 0, Array.from({ length: n }, (_, i) => m.niche(f, -h + (f.long / n) * (i + 0.5), 2, 0.4, 3.4, { deep: 0.8, rise: 1.1, back: SHADE, frame: LINE }))); m.block(WHITE, f, -h, h, F, F + 2.4, -0.35, 0); m.mould(EDGE, f, -h, h, [[0, F - 0.3], [0.4, F - 0.2], [0.4, F - 0.05], [0, F]]); }
    m.lid(WHITE, all, F + 0.02);
    for (const f of sides(hall)) { const h = f.long / 2; if (f.out[0] < -0.9) m.wall(WHITE, f, -h, h, F, H, 0); else arcade(m, f, -h, h, F, H - 0.9, f.long > 10 ? 3 : 2, { wall: MARBLE, back: "stone #cbc3b3", deep: 2.5, spring: 0.62 }); if (f.out[0] > -0.9) m.pane(WHITE, f, -h, h, H - 0.9, H, 0); }
    m.eave(EDGE, hall, H - 0.1, 1.5, 0.75); m.lid(WHITE, hall, H); m.mass(WHITE, grow(hall, -0.5), H, H + 0.9);
    // The eave and the roof edge bow up over the middle arch.
    { const f = sides(hall).find((q) => q.out[0] > 0.9), at = (i, d, y) => { const t = (i / 10) * PI; return f.at(-2.6 * cos(t), y + 1.15 * sin(t), d); }; for (let i = 0; i < 10; i++) { s.quad(EDGE, at(i, 1.5, H - 0.85), at(i + 1, 1.5, H - 0.85), at(i + 1, 0, H + 0.05), at(i, 0, H + 0.05)); s.quad(WHITE, at(i, 0, H + 0.05), at(i + 1, 0, H + 0.05), at(i + 1, -0.6, H + 0.5), at(i, -0.6, H + 0.5)); } }
    for (const [y, r] of [[0, 2.35], [4.5, 1.95], [-4.5, 1.95]]) { const x = -7, top = H + 1.1; m.turned(MARBLE, x, y, [[0.92, -0.2], [0.94, 0], [1.05, 0.14], [1.1, 0.34], [1.06, 0.58], [0.93, 0.8], [0.74, 1], [0.52, 1.16]].map(([a, b]) => [a * r, top + b * r]), 28); m.turned(EDGE, x, y, [[0.52, 1.1], [0.64, 1.14], [0.5, 1.22], [0.28, 1.4], [0.09, 1.66]].map(([a, b]) => [a * r, top + b * r]), 20); m.finial("gold #8a744f", x, y, top + 1.62 * r, r * 0.9, r * 0.1); }
    for (const [x, y] of hall) m.pinnacle(WHITE, x + (x < -7 ? 0.7 : -0.7), y * 0.9, H + 0.8, 1.5, 0.17);
    m.turn(-12);
    await put(folder, m, { id, deep: 3.8, name: "Nagina Masjid", building: "w490103298", at: spotAt(HOME, [214.4, -40.4]), notes: `Outline of the court from OpenStreetMap, which marks the mosque near by as a point. The place of the prayer hall on it, its size and the heights are ${PHOTOS}` });
  },
};
for (const [id, draw] of Object.entries(list)) if (!only || only === id) await draw(id);

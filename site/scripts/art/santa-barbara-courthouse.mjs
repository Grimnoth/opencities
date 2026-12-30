// Santa Barbara County Courthouse: four white buildings around a sunken garden, with the great arch, the clock tower, the round stair tower and the old jail.
// Plan and roof heights follow the USGS laser scan of 2018 (public domain), checked against the OpenStreetMap outline. Openings and colors are estimated from openly licensed photos on Wikimedia Commons, and sizes named in the National Historic Landmark record.
// Run with: node --experimental-strip-types site/scripts/art/santa-barbara-courthouse.mjs
import { bow, box, lift, masonry, sides } from "./masonry.mjs";
import { GLASS, IRON, TILE, WHITE, WOOD, put, stucco } from "./santa-barbara-stucco.mjs";

const { PI, cos, sin, max } = Math;
const STONE = "ashlar #c9b48c", TRIM = "stone #cfbd98", GRAY = "stone #a99f8b", TEAL = "paint #4f8488", DARK = "paint #3b3631", FLOOR = "stone #a3907a", DOOR = "paint #6a4430", BRONZE = "metal #6b5f47";
/** The foot of the clock tower. Its zero is 24.2 m above the sea, about a meter under the arch. */
const AT = [34.42423, -119.702466], ZERO = 24.2;

function draw(fine) {
  const k = masonry(), { s } = k;
  k.fine = fine;
  const o = stucco(k), n = fine ? 32 : 14;
  const plain = (c, y, w = 1, h = 1.3, more) => ({ c, y, w, h, ...more }), shuttered = (c, y, w = 1.05, h = 1.2) => ({ c, y, w, h, shut: TEAL }), grilled = (c, y, w = 1.4, h = 3) => ({ c, y, w, h, iron: true }), slit = (c, y, h = 1.5, w = 0.42) => ({ c, y, w, h, bars: false, sill: false });
  const every = (from, to, count, make) => Array.from({ length: count }, (_, i) => make(from + ((to - from) * i) / max(1, count - 1)));
  const balcony = (f, c, y, w, out = 0.95) => { k.block(WHITE, f, c - w / 2, c + w / 2, y - 0.26, y, 0, out); if (!fine) return; o.rail(f, c - w / 2, c + w / 2, y, 1, out - 0.05); for (const u of [c - w / 2, c + w / 2]) { s.bar(IRON, f.at(u, y + 1, 0), f.at(u, y + 1, out - 0.05), 0.05); s.bar(IRON, f.at(u, y, out - 0.05), f.at(u, y + 2.7, out - 0.05), 0.05); s.bar(IRON, f.at(u, y + 2.7, out - 0.05), f.at(u, y + 2.7, 0), 0.05); } };
  const vaneAt = (u, v, y0, y1) => { s.bar(IRON, o.at(u, v, y0), o.at(u, v, y1), 0.07); s.bar(IRON, o.at(u - 0.55, v, y1 - 0.35), o.at(u + 0.55, v, y1 - 0.35), 0.05, 0.16); s.bar(IRON, o.at(u - 0.3, v, y1 - 0.9), o.at(u + 0.3, v, y1 - 0.9), 0.04); s.bar(IRON, o.at(u, v - 0.3, y1 - 0.9), o.at(u, v + 0.3, y1 - 0.9), 0.04); };

  hallOfRecords(); annex(); arch(); tower(); anacapa(); figueroa(); stairTower(); jail();
  k.turn(-41.4);
  return k;

  function hallOfRecords() {
    // The porch at its street corner: a stone arch to the front and one to the side.
    const plan = [-57.6, -37.6, -4.7, 16.6], porch = (c) => ({ c, y: 2.35, w: 3.5, h: 4.9, rise: 2.1, deep: 3.2, side: TRIM, pane: DOOR, bars: false, sash: null, sill: false });
    const f = o.walls(plan, 0, 13.72, { front: [porch(-54.9), plain(-46.5, 4.2, 1.1, 1.5, { iron: true }), plain(-43, 4.2, 1.1, 1.5, { iron: true }), plain(-39.4, 11.2, 1, 1.2)], left: [porch(-2.1), plain(5, 4.2, 1.1, 1.5), plain(10, 4.2, 1.1, 1.5)], back: [plain(-52, 7, 1.1, 1.5), plain(-47, 7, 1.1, 1.5), plain(-42, 7, 1.1, 1.5)] });
    if (fine) for (const [g, c] of [[f.front, -54.9 + 47.6], [f.left, 5.95 + 2.1]]) {
      o.stepped(STONE, g, c, 1.75, 5.15, 2.1, 0.8, [[2.65, 5.0], [2.65, 6.2], [2.1, 6.8], [1.6, 7.3], [1.0, 7.8]], 0.1);
      for (const e of [-1, 1]) { const [x, , z] = g.at(c + e * 2.15, 0, 0.12); k.turned(TRIM, x, -z, [[0.55, 1.2], [0.55, 1.7], [0.4, 1.85], [0.38, 4.6], [0.58, 5.1], [0.58, 5.3]], 14); }
    }
    for (const g of [f.front, f.left, f.back]) k.mould(WHITE, g, -g.long / 2, g.long / 2, [[0, 12.9], [0.2, 13.1], [0.45, 13.4], [0.45, 13.6]]);
    o.hipped([-58.3, -36.9, -5.4, 17.3], 13.85, 15.15, "u", [10.6, 10.6]);
    // A narrow passage with a stone arch leads to the garden.
    const link = sides(box(-37.7, -36.1, -3.4, 3))[0];
    k.wall(WHITE, link, -0.8, 0.8, 0, 9.4, 0, [{ u0: -0.62, u1: 0.62, y0: 1.8, y1: 5.2, deep: 0.8, arch: true, side: TRIM, fill(h, d) { k.pane(DARK, link, h.u0, h.u1, h.y0, h.y1, d); } }]);
    k.lid(TILE, box(-37.7, -36.1, -3.4, 14), 9.4);
  }

  function annex() {
    const f = o.walls([-36.2, -18.6, -4.8, 14.8], -0.6, 13.72, {
      front: [{ c: -33, y: 9.6, w: 1.25, h: 2.6 }, ...[-28.4, -24.4, -20.6].flatMap((c) => [shuttered(c, 11), grilled(c, 4.7, 1.45, 3.4)]), grilled(-33, 4.9, 1.1, 2.6)],
      back: [...[-20.8, -24].map((c) => plain(c, 11, 1.2, 1.5)), ...[-29, -30.7, -32.4].map((c) => plain(c, 9.6, 1.1, 2.6)), ...every(-20.5, -33, 7, (c) => slit(c, 7.4, 1.2, 0.55)), ...every(-22, -33, 4, (c) => shuttered(c, 2.4, 1.3, 2))],
      left: [plain(1, 10.6), plain(9, 10.6)], right: null,
    });
    balcony(f.front, -33 + 27.4, 9.6, 2.4); balcony(f.back, -(-30.7 + 27.4), 9.6, 5.2);
    if (fine) { k.block(STONE, f.front, -8.8, -6.4, 0, 3.4, 0, 0.12); k.block(STONE, f.front, -6.4, 8.8, 0, 2.6, 0, 0.12); o.rafters(f.front, 13.5, 0.62, 0.9); o.rafters(f.back, 13.5, 0.62, 0.9); }
    o.hipped([-37, -18, -5.5, 15.5], 13.85, 15.45, "u", [8.6, 0]);
  }

  function arch() {
    // A gable over the passage. Its left slope is short, and on the right it runs down past the tower.
    const [a, b, c, r, mid] = [-18.9, 8.4, -10.5, 3.45, 6], high = 7.35, line = [[-19.6, 17.15], [-7, 20.02], [8.9, 16.55]], roofAt = (u) => (u < -7 ? 20.02 - ((-7 - u) * 2.87) / 12.6 : 20.02 - ((u + 7) * 3.47) / 15.9) - 0.2;
    const front = sides(box(a, -3.4, -5, 16.8))[0], back = sides(box(a, b, -5, 16.8))[2], F = (u) => u - (a - 3.4) / 2, B = (u) => (a + b) / 2 - u;
    const way = (x, deep, top) => ({ u0: x - r, u1: x + r, y0: 1.15, y1: top, deep, arch: true, rise: r, open: true, side: TRIM });
    // From the street the arch stands in a stone front, from the garden in a stepped one.
    k.wall(WHITE, front, F(a), F(-3.4), -0.6, 16.6, 0, [way(F(c), mid + 5, high + 1.2), { u0: F(c) - 0.85, u1: F(c) + 0.85, y0: 13.35, y1: 15.05, deep: 0.35, side: TRIM, fill(h, d) { k.pane(DARK, front, h.u0, h.u1, h.y0, h.y1, d); } }]);
    k.slab(WHITE, front, [[F(a), 16.6], [F(-3.4), 16.6], [F(-3.4), roofAt(-3.4)], [F(-7), roofAt(-7)], [F(a), roofAt(a)]], -0.4, 0);
    const six = every(-5.6, -15.4, 6, (u) => ({ c: u, y: 13.9, w: 1.15, h: 2, rise: 0.57, deep: 0.45, trim: WHITE }));
    k.wall(WHITE, back, B(b), B(a), -1.2, 16.2, 0, [way(B(c), 16.8 - mid, high + 2.4), ...six.map((h) => o.hole(back, B(h.c), h)), o.hole(back, B(-17.6), slit(0, 11.2, 1, 0.5)), ...every(2.6, 7, 2, (u) => o.hole(back, B(u), grilled(0, 2.6, 1.1, 2)))]);
    k.slab(WHITE, back, [[B(b), 16.2], [B(a), 16.2], [B(a), roofAt(a)], [B(-7), roofAt(-7)], [B(b), roofAt(b)]], -0.4, 0);
    const side = sides(box(a, b, -5, 16.8));
    k.wall(WHITE, side[3], -10.9, 10.9, -0.6, roofAt(a), 0, []);
    k.wall(WHITE, side[1], -10.9, 10.9, -0.6, roofAt(b), 0, []);
    // Between its two parts the passage narrows once more.
    for (const [f, x] of [[sides(box(a, b, mid, mid + 1))[0], c - (a + b) / 2], [sides(box(a, b, mid - 1, mid))[2], (a + b) / 2 - c]]) k.wall(TRIM, f, x - r, x + r, 1.15, high + 2.4, 0, [{ u0: x - r + 0.7, u1: x + r - 0.7, y0: 1.15, y1: high + 0.5, deep: 0, arch: true, open: true, side: TRIM }]);
    k.lid(FLOOR, box(c - r, c + r, -5, 16.8), 1.15);
    for (const v of [1.5, 11]) for (const e of [-1, 1]) { const f = sides(box(c - r, c + r, v - 2, v + 2))[e > 0 ? 1 : 3], g = { at: (u, y, d) => f.at(-u, y, -d) }; k.pane(DOOR, g, -0.8, 0.8, 1.15, 4, 0.05); }
    o.ridge("v", 5.3, 17.5, line, { thick: 0.28, under: WHITE });
    o.ridge("v", -5.9, 5.3, [line[0], line[1], [0, 18.49]], { thick: 0.28, under: WHITE });
    // Heavy blocks under the sloping eaves.
    if (fine) for (const [f, v, from, to] of [[front, F, -18.4, 0], [back, B, -18.4, 8]]) for (let u = from; u <= to; u += 1.65) k.block("stone #d9b7a0", f, v(u) - 0.2, v(u) + 0.2, roofAt(u) - 0.52, roofAt(u) - 0.05, 0, 0.6);
    // The stone front: columns, a heavy ledge, a carved band without its words, and two seated figures.
    const x = F(c);
    o.stepped(STONE, front, x, r, high + 1.2 - r, r, 0.4, [[8.0, 2.8, 5.4], [7.4, 3.9, 5.4], [6.9, 5.2, 5.4], [6.4, 6.6, 5.3], [5.9, 8.0, 5.3], [5.3, 9.7]], 0.3);
    k.block(TRIM, front, x - 5.4, x + 5.4, 9.7, 10.1, 0, 0.55); k.block(TRIM, front, x - 5.4, x + 5.4, 10.1, 10.6, 0, 0.7);
    if (fine) k.row(TRIM, front, x - 5.5, x + 5.5, 0.42, 0.22, 10.6, 10.82, 0, 0.95);
    k.block(TRIM, front, x - 5.7, x + 5.7, 10.8, 11.1, 0, 1.05); k.block(TRIM, front, x - 3.6, x + 3.6, 11.1, 12.2, 0, 0.6); k.block(TRIM, front, x - 3.8, x + 3.8, 12.2, 12.4, 0, 0.72);
    for (const e of [-1, 1]) {
      const [p, , q] = front.at(x + e * 4.65, 0, 0.55);
      k.block(STONE, front, x + e * 4.65 - 0.6, x + e * 4.65 + 0.6, 0.4, 4, 0, 1.1);
      k.turned(TRIM, p, -q, [[0.52, 4], [0.52, 4.2], [0.4, 4.35], [0.36, 8.7], [0.42, 8.8], [0.58, 9.55], [0.6, 9.7]], fine ? 16 : 8);
      if (fine) { k.turned(GRAY, p, -q, [[0.75, 11.1], [0.7, 11.7], [0.42, 12], [0.4, 12.5], [0.16, 12.7], [0.2, 12.9], [0.02, 13.1]], 10); k.hoop(TRIM, front, [x + e * 3.3, 8.8], [[0.62, 0.31], [0.58, 0.42], [0.46, 0.42], [0.42, 0.34]], 18); }
    }
    // The four-lobed window above it.
    for (const [du, dy] of [[0, 0.75], [0, -0.75], [0.75, 0], [-0.75, 0]]) { k.hoop(TRIM, front, [F(c) + du, 14.2 + dy], [[1.0, 0.01], [0.96, 0.1], [0.72, 0.1], [0.68, 0.04]], n); o.disc(DARK, front, [F(c) + du, 14.2 + dy], 0.7, 0.115, n); }
    o.disc(DARK, front, [F(c), 14.2], 0.8, 0.12, n);
    if (fine) { for (const e of [-0.9, -0.45, 0, 0.45, 0.9]) { s.bar(IRON, front.at(F(c) + e, 12.9, 0.2), front.at(F(c) + e, 15.5, 0.2), 0.04); s.bar(IRON, front.at(F(c) - 1.3, 14.2 + e, 0.2), front.at(F(c) + 1.3, 14.2 + e, 0.2), 0.04); } s.box(STONE, c - 5.6, 7.6, 5.2, 2.6, 0, 1.9); s.box("glass #5c8a94", c - 5.6, 7.6, 4.6, 2.0, 1.5, 1.93); k.turned(GRAY, c - 5.2, -5.9, [[1.3, 1.2], [1.1, 2.4], [0.7, 3.3], [0.2, 3.9]], 9); }
    // The stepped stone around the garden side, and the round window beside it.
    const y = B(c), top = high + 2.4;
    o.stepped(STONE, back, y, r, top - r, r, -0.8, [[8.0, 2.2], [7.7, 8.2], [6.9, 9.0], [6.1, 9.9], [5.2, 10.8], [4.2, 11.7], [2.9, 12.8]], 0.24);
    k.block(TRIM, back, y - 0.75, y + 0.75, 10.6, 13.1, 0.2, 0.5);
    if (fine) for (let i = 0; i < 26; i++) { const [p, q] = [bow(r + 0.02, r, i / 26), bow(r + 0.02, r, (i + 0.55) / 26)], at = ([m, w], e, d) => back.at(y + m * e, top - r + w * e, d); s.quad(TRIM, at(p, 1, 0.34), at(q, 1, 0.34), at(q, 1.07, 0.34), at(p, 1.07, 0.34)); }
    k.hoop(TRIM, back, [B(0.3), 12.4], [[2.35, 0.01], [2.3, 0.08], [2.0, 0.08], [1.95, 0.16], [1.3, 0.16], [1.25, 0.04]], n * 2); o.disc(GLASS, back, [B(0.3), 12.4], 1.25, 0.045, n);
    if (fine) { for (let i = 0; i < 12; i++) { const t = (i / 12) * 2 * PI; s.bar(DARK, back.at(B(0.3) + 0.25 * cos(t), 12.4 + 0.25 * sin(t), 0.07), back.at(B(0.3) + 1.25 * cos(t), 12.4 + 1.25 * sin(t), 0.07), 0.07); } o.disc(DARK, back, [B(0.3), 12.4], 0.28, 0.1, 12); }
    // Steps from the passage down to the garden.
    for (let i = 0; i < 8; i++) s.box(FLOOR, c, -(20.4 + i * 0.36), 11 + i * 0.35, 0.36, -1.4, 0.95 - i * 0.17);
    s.box(FLOOR, c, -18.5, 11, 3.45, -1.4, 1.13);
  }

  function tower() {
    const c = 1.3, v = 0.2, square = (half, dv = 0) => box(c - half, c + half, v + dv - half, v + dv + half), half = 4.95;
    for (const [i, f] of sides(square(half)).entries()) {
      k.wall(WHITE, f, -half, half, -0.6, 27, 0, i === 0 ? [o.hole(f, 2.2, grilled(0, 9.4, 1.4, 2.2)), o.hole(f, 2.2, grilled(0, 4.6, 1.4, 2.4))] : []);
      // The hours are bars set straight on the wall, with two hands.
      const stroke = (r0, r1, t, wide, d) => { const p = (r, e) => f.at(r * sin(t) + e * cos(t), 23.7 + r * cos(t) - e * sin(t), d), h = wide / 2; s.quad(DARK, p(r0, -h), p(r0, h), p(r1, h), p(r1, -h)); };
      for (let h = 0; h < 12; h++) { const t = (h / 12) * 2 * PI, wide = [0.42, 0.1, 0.22, 0.34, 0.4, 0.26, 0.36, 0.46, 0.52, 0.36, 0.24, 0.34][h]; for (const e of wide > 0.3 ? [-wide / 2, 0, wide / 2] : wide > 0.2 ? [-wide / 2, wide / 2] : [0]) stroke(1.5, 2.25, t + e / 1.9, wide > 0.3 ? 0.13 : 0.15, 0.04); }
      stroke(-0.35, 1.9, 0.95, 0.12, 0.08); stroke(-0.3, 1.25, 5.4, 0.2, 0.09); o.disc(DARK, f, [0, 23.7], 0.2, 0.1, 12);
      // The walk around the top, and three arches on each side.
      const g = sides(square(5.75))[i], w = sides(square(4.5))[i];
      o.rail(g, -5.7, 5.7, 27.92, 1.02, -0.06);
      if (fine) for (const u of [-5.7, -1.9, 1.9, 5.7]) { s.bar(IRON, g.at(u, 27.9, -0.06), g.at(u, 30.6, -0.06), 0.06); s.bar(IRON, g.at(u, 30.6, -0.06), w.at(u * 0.77, 30.6, 0), 0.05); s.bar(IRON, f.at(u * 0.85, 25.9, 0), g.at(u, 27.1, 0.1), 0.09); }
      const holes = [-2.05, 0, 2.05].map((u) => ({ u0: u - 0.78, u1: u + 0.78, y0: 27.95, y1: 31.4, deep: 0.5, arch: true, open: true, side: WHITE }));
      k.wall(WHITE, w, -4.5, 4.5, 27.8, 32.95, 0, holes);
      k.wall(WHITE, { at: (u, y, d) => w.at(-u, y, -d) }, -4, 4, 27.8, 32.9, 0.5, holes.map((h) => ({ ...h, deep: 0.01 })));
    }
    k.ledge(WHITE, square(half), [[0, 26.7], [0.35, 26.95], [0.42, 27.15], [0.78, 27.35], [0.85, 27.45], [0.85, 27.9]]);
    k.lid(FLOOR, square(5.8), 27.9);
    k.lid(WOOD, square(4), 32.6, true);
    for (const f of sides(square(4.5))) k.mould(WHITE, f, -4.5, 4.5, [[0, 32.3], [0.3, 32.55], [0.55, 32.9]]);
    o.hipped([c - 5.4, c + 5.4, -4.85, 5.95], 33.05, 34.6, "u", [5.38, 5.38], { under: WHITE });
    vaneAt(c + 0.2, 0.55, 34.4, 37.9);
  }

  function anacapa() {
    // The long range on the street, with four tall arches behind an iron rail.
    const [a, b] = [6, 31.7], loggia = every(10.8, 24.6, 4, (c) => ({ c, y: 8.35, w: 3.5, h: 4.3, rise: 1.75, deep: 1.7, bars: true, sill: false }));
    const f = o.walls([a, b, -4.8, 15.7], -0.8, 15.48, { front: [...loggia, ...every(9.8, 28.6, 6, (c) => shuttered(c, 3.6, 1.5, 2.4)), plain(29, 9.6, 1.1, 2, { iron: true }), plain(29, 13, 0.9, 1)], back: [...every(10.6, 27, 5, (c) => ({ c, y: 7.2, w: 2.5, h: 4, rise: 1.25, deep: 1.4, sill: false })), ...every(10.6, 27, 5, (c) => plain(c, 2.2, 1.3, 2, { iron: true })), ...every(12.6, 25, 3, (c) => plain(c, 12.9, 0.9, 1))], left: null, right: null });
    balcony(f.front, 17.7 - 18.85, 8.35, 19, 1.0);
    if (fine) { o.rafters(f.front, 15.2, 0.62, 0.9); o.rafters(f.back, 15.2, 0.62, 0.9); }
    o.crest(sides(box(a, b, -4.8, 15.7))[1], [[-10.25, 15.2], [10.25, 15.2], [0.1, 18.6]]);
    o.ridge("u", 5.4, 32.3, [[-5.5, 15.58], [-4, 15.72], [5.5, 18.95], [14.8, 15.8], [16.4, 15.55]]);
    // The lower end toward Figueroa Street, with the arched bell wall on its corner.
    const g = o.walls([31.7, 56.9, -4.8, 15.7], -1.6, 13.75, { front: [...every(34, 51, 5, (c) => plain(c, 10.4, 1.1, 1.4, { shut: TEAL })), ...every(34, 51, 5, (c) => grilled(c, 5, 1.4, 2.8)), ...every(34, 51, 5, (c) => plain(c, 1, 1.2, 1.4, { iron: true }))], right: [plain(1.5, 10.4, 1.1, 1.4, { shut: TEAL }), grilled(1.5, 5, 1.6, 2.6)], back: null, left: null });
    if (fine) o.rafters(g.front, 13.5, 0.62, 0.9);
    o.ridge("u", 31.5, 49, [[-5.5, 13.82], [5.5, 17.18], [16.2, 13.9]]);
    o.hipped([48.9, 57.6, -5.5, 16.5], 13.85, 17.18, "u", [0, 8]);
    for (const h of sides(box(53, 57.05, -4.95, -2.6))) {
      const w = h.long / 2, e = h.long > 3 ? 0.62 : 0.42;
      k.wall(WHITE, h, -w, w, 12.5, 15.9, 0, [{ u0: -e, u1: e, y0: 13.9, y1: 15.6, deep: 0.4, arch: true, open: true, side: WHITE }]);
      if (h.long > 3) k.slab(WHITE, h, [[-w, 15.9], [w, 15.9], [w * 0.72, 16.35], [w * 0.35, 16.7], [-w * 0.35, 16.7], [-w * 0.72, 16.35]], -2.35, 0);
    }
    k.turned(BRONZE, 55, -3.8, [[0.4, 14.4], [0.3, 14.8], [0.2, 15.2], [0.03, 15.35]], 12);
  }

  function figueroa() {
    // The Lawyers' Entrance, under a low stone-trimmed tower.
    const plan = [46.8, 57.2, 5.3, 16.6], f = o.walls(plan, -1.6, 19, { right: [{ c: 11, y: -0.4, w: 3.8, h: 6.6, rise: 1.9, deep: 1.6, side: TRIM, pane: DARK, bars: false, sash: null, sill: false }, plain(7.2, 7.6, 1, 1.6, { iron: true }), plain(14.6, 7.6, 1, 1.6, { iron: true })], front: null, back: null, left: null });
    o.walls(plan, 13.4, 19, { right: null });
    const x = 11 - 10.95;
    for (let i = 0; i < 16; i++) { const at = (j, r, d) => { const [p, q] = bow(r, r, j / 16); return f.right.at(x + p, 4.3 + q, d); }; s.quad(STONE, at(i, 1.9, 0.18), at(i + 1, 1.9, 0.18), at(i + 1, 3.6, 0.18), at(i, 3.6, 0.18)); s.quad(STONE, at(i, 3.6, 0.18), at(i + 1, 3.6, 0.18), at(i + 1, 3.6, 0), at(i, 3.6, 0)); }
    for (const e of [-1, 1]) k.block(STONE, f.right, x + (e < 0 ? -3.6 : 1.9), x + (e < 0 ? -1.9 : 3.6), -1.6, 4.3, 0, 0.18);
    if (fine) o.figure(GRAY, 57.4, 11, 11, 2.6);
    k.ledge(TRIM, box(plan[0], plan[1], plan[2], plan[3]), [[0.02, 17.5], [0.1, 17.55], [0.1, 18.7], [0.35, 18.95], [0.35, 19.05]]);
    for (const [u, v] of [[57.2, 5.3], [57.2, 16.6]]) k.turned(TRIM, u, v, [[0.05, 14.4], [0.45, 15.2], [0.45, 19.1], [0.6, 19.2], [0.35, 19.5], [0.42, 20.1], [0.15, 20.6], [0.2, 20.9], [0.02, 21.3]], 10);
    o.hipped([46.4, 57.7, 4.9, 17], 19.05, 20.65, "u", [5.4, 5.5]);
    // Lower rooms behind it.
    o.walls([40.4, 46.9, 5, 16.6], 12, 16.6, { right: null, front: null, left: null }); k.lid(TILE, box(40.4, 46.9, 7.5, 16.6), 16.7);
    // Three lengths of the long range on Figueroa Street.
    const wing = (v0, v1, eave, top, holes, y0 = -2) => { const g = o.walls([38.9, 57.2, v0, v1], y0, eave - 0.14, holes); if (fine) { o.rafters(g.right, eave - 0.35, 0.62, 0.9); o.rafters(g.left, eave - 0.35, 0.5, 0.9); } return g; };
    wing(16, 28, 15.5, 18.2, { front: null, back: null, left: null, right: [...every(18.5, 25.6, 3, (c) => plain(c, 11.8, 1.1, 1.5)), ...every(18.5, 25.6, 3, (c) => grilled(c, 6, 1.4, 2.6)), ...every(18.5, 25.6, 3, (c) => plain(c, 1, 1.1, 1.5, { iron: true }))] });
    o.ridge("v", 16, 28, [[40.8, 15.72], [48.1, 18.2], [56, 15.55], [57.8, 15.4]]);
    const court = wing(28, 66.4, 17.05, 19.9, {
      front: null, back: null,
      left: [...[31, 36.5, 41.2, 62].map((c) => plain(c, 13.9, 0.9, 1.2)), { c: 47, y: 7.4, w: 1.9, h: 3.5, pane: DOOR, sash: null, bars: false, sill: false, trim: "brick #b98f74", surround: 0.4 }, ...[30.5, 36, 42.3, 59.5].map((c) => plain(c, 8.5, 1.1, 2.4)), slit(51.5, 13.4, 1.1), ...[31, 55, 60].map((c) => plain(c, 2.4, 1.2, 1.4, { iron: true }))],
      right: [...every(33, 62, 5, (c) => ({ c, y: 9.4, w: 2.6, h: 4.8, rise: 1.3, deep: 0.5, iron: true })), ...every(31, 64, 8, (c) => grilled(c, 4.2, 1.4, 2.4)), ...every(31, 64, 8, (c) => plain(c, 0.6, 1.2, 1.3, { iron: true }))],
    });
    o.crest(sides(box(38.9, 57.2, 28, 66.4))[0], [[-9.15, 16.7], [9.15, 16.7], [0.05, 19.6]]); o.crest(sides(box(38.9, 57.2, 28, 66.4))[2], [[-9.15, 16.7], [9.15, 16.7], [-0.05, 19.6]]);
    o.ridge("v", 27.4, 66.7, [[38.3, 17.02], [39.6, 17.08], [48.1, 19.92], [56.1, 17.15], [57.9, 16.98]]);
    // The upper door to the garden opens on a long tiled terrace, under a tiled hood, and the stone doorway stands below it. The scan shows the terrace 7.4 m up, the hood's top at 12.9 m and the landing at 1.55 m.
    const L = court.left, BRICK = "brick #a8684f", y = 0.2, w = 2.5, [r, m, z] = [box(37.2, 38.9, 32.8, 49.8), 41.3, 41.3 - 47.2], T = sides(r), Q = T[3];
    k.wall(WHITE, Q, -8.5, 8.5, -1.5, 7.3, 0, [{ u0: z - 1.3, u1: z + 1.3, y0: 1.55, y1: 5.1, deep: 0.9, arch: true, rise: 1.3, side: WHITE, fill(_, d) { k.pane(DOOR, Q, z - 1.3, z + 1.3, 1.55, 5.1, d); } }, ...[43, 37].map((c) => o.hole(Q, m - c, plain(0, 3.1, 1, 1.4, { iron: true })))]);
    for (const e of [0, 2]) k.wall(WHITE, T[e], -0.85, 0.85, -1.5, 7.3, 0, []);
    k.lid(BRICK, box(37, 38.9, 32.6, 50), 7.42); for (const f of sides(box(37, 38.9, 32.6, 50))) k.block(BRICK, f, -f.long / 2, f.long / 2, 7.2, 7.42, -0.2, 0);
    s.quad(TILE, L.at(y - w, 11.7, 1.7), L.at(y + w, 11.7, 1.7), L.at(y + w - 0.7, 12.9, 0), L.at(y - w + 0.7, 12.9, 0)); s.quad(WHITE, L.at(y + w, 11.6, 1.7), L.at(y - w, 11.6, 1.7), L.at(y - w, 11.6, 0), L.at(y + w, 11.6, 0)); s.quad(TILE, L.at(y - w, 11.55, 1.7), L.at(y + w, 11.55, 1.7), L.at(y + w, 11.7, 1.7), L.at(y - w, 11.7, 1.7)); for (const e of [-1, 1]) { const t = [L.at(y + e * w, 11.7, 1.7), L.at(y + e * w, 11.7, 0), L.at(y + e * (w - 0.7), 12.9, 0)]; s.tri(TILE, ...(e > 0 ? t : t.reverse())); }
    for (let i = 0; i < 16; i++) { const at = (j, r, d) => { const [p, q] = bow(r, r, j / 16); return Q.at(z + p, 3.8 + q, d); }; s.quad(TRIM, at(i, 1.3, 0.15), at(i + 1, 1.3, 0.15), at(i + 1, 2.1, 0.15), at(i, 2.1, 0.15)); s.quad(TRIM, at(i, 2.1, 0.15), at(i + 1, 2.1, 0.15), at(i + 1, 2.1, 0), at(i, 2.1, 0)); }
    for (const e of [-1, 1]) k.block(TRIM, Q, z + (e < 0 ? -2.1 : 1.3), z + (e < 0 ? -1.3 : 2.1), 1.55, 3.8, 0, 0.15);
    // A broad brick landing, with steps with pale edges down to the lawn on two sides.
    for (let i = 0; i < 6; i++) { const [a, b, top] = [28.4 - i * 0.36, 43.2 - i * 0.36, 1.55 - i * 0.18], f = sides(box(a, 37.2, b, 51)); s.box(BRICK, (a + 37.2) / 2, -(b + 51) / 2, 37.2 - a, 51 - b, i === 5 ? -1.4 : top - 0.18, top); if (fine) for (const e of [f[0], f[3]]) k.block("stone #d8c3b0", e, -e.long / 2, e.long / 2, top - 0.05, top + 0.01, -0.06, 0.02); }
    const end = wing(66.4, 91, 15.4, 18.2, { front: null, left: [...[69, 73.5, 78, 82].flatMap((c) => [plain(c, 11.8), plain(c, 7.2, 1.2, 1.9), plain(c, 2.6, 1.1, 1.4, { iron: true })])], right: [...every(69, 88, 5, (c) => plain(c, 11.8, 1.1, 1.4)), ...every(69, 88, 5, (c) => plain(c, 6.6, 1.2, 1.9)), ...every(69, 88, 5, (c) => plain(c, 1.2, 1.1, 1.4, { iron: true }))], back: [plain(53, 11.6), plain(46, 11.6), { c: 52, y: 5.8, w: 3.2, h: 4.2, rise: 1.6, deep: 1.5, sill: false }, plain(46, 5.8, 1.2, 1.9)] });
    balcony(end.back, 48.05 - 52, 5.8, 5.6, 1.2);
    o.hipped([38.3, 57.9, 66.3, 91.7], 15.4, 18.18, "v", [0, 7.6]);
  }

  function stairTower() {
    const [u, v] = [35.8, 19.5];
    k.turned(WHITE, u, v, [[4.75, -1.4], [4.75, 17.1], [4.85, 17.4], [5.3, 18.3], [5.35, 20.15]], n);
    if (fine) for (let i = 0; i < 24; i++) {
      const t = ((i + 0.5) / 24) * 2 * PI, f = sides([[u + 5.33 * cos(t) + 0.8 * sin(t), v + 5.33 * sin(t) - 0.8 * cos(t)], [u + 5.33 * cos(t) - 0.8 * sin(t), v + 5.33 * sin(t) + 0.8 * cos(t)], [u, v]])[0];
      k.pane(GLASS, f, -0.36, 0.36, 18.3, 19.35, 0.04); for (let j = 0; j < 8; j++) { const [p, q] = [bow(0.36, 0.36, j / 8), bow(0.36, 0.36, (j + 1) / 8)]; s.tri(GLASS, f.at(0, 19.35, 0.04), f.at(q[0], 19.35 + q[1], 0.04), f.at(p[0], 19.35 + p[1], 0.04)); }
    }
    for (const [t, y, tall] of [[2.35, 13.5, 1.3], [1.9, 9, 2.2], [2.7, 5.5, 1.6]]) { const r = 4.75, f = sides([[u + r * cos(t) + 0.6 * sin(t), v + r * sin(t) - 0.6 * cos(t)], [u + r * cos(t) - 0.6 * sin(t), v + r * sin(t) + 0.6 * cos(t)], [u, v]])[0]; k.pane(GLASS, f, -0.4, 0.4, y, y + tall, 0.06); }
    k.turned(TILE, u, v, [[5.3, 20.12], [5.8, 20.2], [5.8, 20.4], [0.05, 22.0]], n);
    k.turned(WHITE, u, v, [[5.35, 20], [5.75, 20.2]], n);
  }

  function jail() {
    // The low end, with a stone column on its garden corner.
    const row = (u0, u1, count, y, w, h, more) => every(u0, u1, count, (c) => plain(c, y, w, h, { sill: false, bars: false, ...more }));
    o.walls([6.3, 15.6, 82.6, 97.8], 0, 19, { right: null, left: [...row(85.5, 95.5, 4, 12.6, 0.8, 1.9), ...row(85.5, 95.5, 4, 7, 0.8, 1.6), ...row(85.5, 95.5, 4, 3, 0.7, 1)], front: null, back: [...row(8.2, 14.4, 2, 13.6, 1, 1.6, { iron: true }), ...row(7.6, 14.6, 5, 8.6, 0.5, 2), ...row(8, 14, 3, 3.4, 0.5, 1.4)] });
    o.hipped([5.7, 15.7, 82.4, 98.4], 19.1, 20.85, "u", [6.4, 0]);
    k.turned(WHITE, 6.5, 82.8, [[0.85, 0], [0.85, 15.6]], fine ? 16 : 8); k.turned(TRIM, 6.5, 82.8, [[0.95, 15.5], [0.95, 15.7], [0.7, 15.8], [1.05, 16.9], [1.05, 17.5], [0.9, 18.6]], fine ? 16 : 8);
    // The middle, taller by a story, with a chimney.
    o.walls([15.5, 27.5, 82.6, 97.9], 0, 20.78, { right: null, left: null, front: null, back: [...row(17, 25.6, 6, 17.6, 0.95, 1, { rise: 0.47 }), ...row(16.7, 19.7, 4, 8.6, 0.5, 2), plain(20.6, 9.4, 1.4, 1.5, { iron: true })] });
    // Both share one white wall to the garden: seven windows in a frame, small arches beside a round window, and slits.
    const low = sides(box(6.3, 27.5, 82.6, 97.9))[0], high = sides(box(15.5, 27.5, 82.6, 97.9))[0], L0 = (c, h) => o.hole(low, c - 16.9, h);
    k.wall(WHITE, low, -10.6, 10.6, 0, 18, 0, [plain(9.5, 8.7, 1.2, 1.9, { trim: GRAY }), ...row(13, 22.3, 7, 12.4, 1.05, 2.3, { bars: true }), ...row(13.3, 16.7, 4, 8.6, 0.62, 2, { rise: 0.31 }), ...row(22.5, 24.7, 3, 8.6, 0.62, 2, { rise: 0.31 }), ...[11.4, 14.5, 16.8, 24.5].map((c) => plain(c, 5.6, 0.55, 1.15, { sill: false })), plain(20.5, 5.2, 0.9, 1.8)].map((h) => L0(h.c, h)));
    k.wall(WHITE, sides(box(6.3, 15.5, 82.6, 97.8))[0], -4.6, 4.6, 18, 19, 0, []);
    k.wall(WHITE, high, -6, 6, 18, 20.78, 0, row(18.6, 22.9, 3, 18.5, 0.5, 1.3).map((h) => o.hole(high, h.c - 21.5, h)));
    for (const [a, b, y0, y1] of [[12.1, 23.2, 14.95, 15.2], [12.1, 23.2, 11.95, 12.15], [12.1, 12.3, 12.15, 14.95], [23, 23.2, 12.15, 14.95]]) k.block(WHITE, low, a - 16.9, b - 16.9, y0, y1, 0, 0.16);
    if (fine) { const f = sides(box(15.5, 27.5, 82.6, 97.9)); k.hoop(TRIM, low, [20.4 - 16.9, 9.6], [[1.05, 0.02], [1, 0.12], [0.82, 0.12], [0.78, 0.03]], 28); o.disc(DARK, low, [20.4 - 16.9, 9.6], 0.8, 0.05); o.rafters(f[2], 20.5, 0.55, 0.62, WHITE, 0.4); }
    o.walls([15.5, 27.5, 84, 96], 18.5, 20.9, { front: null, back: null, right: null });
    o.crest(sides(box(15.5, 27.5, 82.6, 97.9))[3], [[-7.65, 20.7], [7.65, 20.7], [1.65, 22.45]]);
    o.ridge("u", 15.3, 27.6, [[82, 20.85], [88.6, 22.7], [98.5, 20.9]]);
    // The scan shows a round chimney at the front, and a small tiled vent where the two roofs meet.
    k.turned(WHITE, 24.1, 83.6, [[0.72, 20], [0.72, 24.2], [0.8, 24.25], [0.8, 24.5]], fine ? 14 : 8);
    s.box(WHITE, 17.2, -89.6, 1.7, 1.7, 21.5, 23.1); o.hipped([16.1, 18.3, 88.5, 90.7], 23.1, 23.65, "u", [1.08, 1.08]);
    // A gable beside the tower slopes down toward Figueroa Street.
    o.walls([24.9, 36.7, 82.3, 89.4], 0, 18.7, { left: null, back: null, front: ([plain(29.8, 8.8, 1.3, 2, { trim: TRIM, surround: 0.28, iron: true }), ...row(27.7, 34.9, 4, 5.6, 0.55, 1.15)]), right: row(83.6, 87.6, 3, 9.5, 0.6, 1.8) });
    const g = sides(box(24.9, 36.7, 82.3, 89.4))[0]; o.crest(g, [[-5.9, 18.7], [5.9, 18.7], [5.9, 18.85], [-3.4, 23.2], [-5.9, 22.6]], WHITE, 1);
    for (const u of [28.9, 30.6, 32.3]) { k.pane(GLASS, g, u - 31.03, u - 30.57, 18.9, 20.6, 0.03); if (fine) k.block(WHITE, g, u - 31.1, u - 30.5, 18.76, 18.9, 0, 0.1); }
    // Small arches on blocks carry the wall above, and a carved crest stands on the window's frame.
    if (fine) { k.row(WHITE, g, -5.2, 5.9, 1.5, 0.6, 14.5, 15.2, 0, 0.35); k.block(WHITE, g, -5.2, 5.9, 15.2, 15.45, 0, 0.35); k.slab(TRIM, g, [[-1.95, 11.05], [-0.05, 11.05], [-0.3, 11.6], [-0.7, 11.75], [-0.8, 12.3], [-1, 12.5], [-1.2, 12.3], [-1.3, 11.75], [-1.7, 11.6]], -0.1, 0.16); }
    o.ridge("v", 81.8, 89.4, [[24.8, 22.75], [27.4, 23.55], [37.1, 18.85]]);
    // Its tower, with a stone turret on the corner.
    const t = o.walls([27.5, 36.5, 89, 98.1], -2.4, 26.42, { front: null, right: [plain(94, 21.8, 0.9, 1.9), ...row(91, 95.6, 4, 16.6, 0.4, 1.3), { c: 93.4, y: 12.6, w: 2, h: 2, rise: 1, deep: 0.4, iron: true, trim: TRIM, sash: null }, ...row(91, 95, 3, 9.2, 0.7, 1.9), ...row(91, 96, 4, 4.8, 0.6, 1.2), plain(90.4, 13, 0.4, 1.2)], back: [plain(31.4, 22, 1, 1.7, { trim: GRAY, surround: 0.14 }), slit(33, 10.4, 1.4, 0.5)], left: row(92, 95, 2, 23.4, 0.8, 1.2) });
    // Above the gable its front is a plain wall.
    k.wall(WHITE, t.front, -4.5, 4.5, 18, 26.42, 0, []);
    if (fine) for (const f of Object.values(t)) k.row(WHITE, f, -4.4, 4.4, 0.75, 0.3, 25.75, 26.15, 0, 0.4);
    o.hipped([26.9, 37.1, 88.4, 98.7], 26.5, 28.15, "u", [5.05, 5.05], { under: WHITE });
    k.turned(TRIM, 36.3, 97.9, [[0.12, 20.6], [0.4, 21.3], [0.55, 22.0], [1.0, 22.9], [1.3, 23.6], [1.38, 23.9], [1.22, 24.1], [1.22, 28.3], [1.36, 28.45], [1.4, 28.85]], fine ? 20 : 10);
    k.turned("copper #7fa08f", 36.3, 97.9, [[1.32, 28.85], [1.0, 29.1], [0.5, 29.3], [0.05, 29.4]], fine ? 20 : 10);
    vaneAt(36.3, 97.9, 29.3, 30.8);
    // The stone doorway on Santa Barbara Street, and the stepped band above it.
    const B = sides(box(15.5, 36.5, 89, 98.1))[2], m = 26 - 26.6, arc = (j, r, d) => { const [p, q] = bow(r, r, j / 24); return B.at(m + p, 4.6 + q, d); };
    for (let i = 0; i < 24; i++) { s.quad(STONE, arc(i, 1.6, 0.14), arc(i + 1, 1.6, 0.14), arc(i + 1, 4.1, 0.14), arc(i, 4.1, 0.14)); s.quad(STONE, arc(i, 4.1, 0.14), arc(i + 1, 4.1, 0.14), arc(i + 1, 4.1, -0.3), arc(i, 4.1, -0.3)); s.tri(DARK, B.at(m, 4.6, 0.06), arc(i + 1, 1.6, 0.06), arc(i, 1.6, 0.06)); }
    for (const e of [-1, 1]) k.block(STONE, B, m + (e < 0 ? -4.1 : 1.6), m + (e < 0 ? -1.6 : 4.1), -1, 4.6, -0.3, 0.14);
    k.pane(DARK, B, m - 1.6, m + 1.6, 0.6, 4.6, 0.06);
    if (fine) { const band = [[-5.3, 7.6], [-5.3, 11.3], [-2.4, 11.3], [-2.4, 14.6], [2.4, 14.6], [2.4, 11.3], [5.3, 11.3], [5.3, 7.6]]; for (let i = 0; i + 1 < band.length; i++) s.bar(GRAY, B.at(m + band[i][0], band[i][1], 0.05), B.at(m + band[i + 1][0], band[i + 1][1], 0.05), 0.34, 0.34); k.slab(GRAY, B, [[m - 0.7, 11], [m, 10.4], [m + 0.7, 11], [m + 0.85, 12.3], [m, 13.3], [m - 0.85, 12.3]], -0.1, 0.25); }
    // The covered way to the courts, and the low round office below it.
    o.walls([36.4, 39, 84.8, 91], -2.4, 14.4, { left: null, right: null, front: [plain(37.7, 11.6, 0.6, 1)], back: [plain(37.7, 11.6, 0.6, 1), { c: 37.7, y: 5.2, w: 1.9, h: 4.6, rise: 0.95, deep: 0.8, side: TRIM, pane: DARK, sash: null, bars: false, sill: false }] });
    o.ridge("u", 36.4, 39, [[84.3, 14.45], [88, 14.95], [91.6, 14.45]]);
    k.turned(WHITE, 39.4, 90.6, [[4.6, -2.6], [4.6, 4.75]], n); k.turned(TILE, 39.4, 90.6, [[4.95, 4.7], [4.95, 4.85], [0.1, 6.0]], n);
    for (const t0 of [0.75, 1.3, 1.85]) { const f = sides([[39.4 + 4.6 * cos(t0) + 0.5 * sin(t0), 90.6 + 4.6 * sin(t0) - 0.5 * cos(t0)], [39.4 + 4.6 * cos(t0) - 0.5 * sin(t0), 90.6 + 4.6 * sin(t0) + 0.5 * cos(t0)], [39.4, 90.6]])[0]; k.pane(GLASS, f, -0.4, 0.4, 1.8, 3.4, 0.06); }
  }
}

const spot = (u, v) => { const a = (-41.4 * PI) / 180, e = u * cos(a) - v * sin(a), m = u * sin(a) + v * cos(a); return [AT[0] + m / 111320, AT[1] + e / 111320 / cos((AT[0] * PI) / 180)].map((x) => Math.round(x * 1e6) / 1e6); };
await put("county-courthouse", AT, ZERO, draw, {
  name: "Santa Barbara County Courthouse", building: "w54676103", replaces: [], source: "https://www.openstreetmap.org/way/54676103",
  gates: [{ width: 5, height: 6, ends: [spot(-10.5, -6.5), spot(-10.5, 18)] }],
  notes: "Original geometry. The plan and the heights of the clock tower, stair tower, jail tower and roofs follow the USGS laser scan of 2018, with its weathervane 3 m over the roof's peak. Windows, doors, the arch's stonework, statues and all colors are estimated from openly licensed photos on Wikimedia Commons. Windows on Figueroa Street are typical, not counted. Inscriptions are left out. See SOURCES.md.",
});

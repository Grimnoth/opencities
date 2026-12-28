// Draws Paddington station: four long iron and glass roofs side by side, with columns, platforms and two crossings.
//   node site/scripts/art/london-paddington.mjs places/gb/london
// Plan and heights: the Environment Agency's laser scans. Halls: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, around, bays, box, landmark, mix, side } from "./london-kit.mjs";

const ZERO = 24.27, LOW = 23, TRACK = 27, DECK = 28, GUTTER = 35; // The map's ground, the tracks, the platforms, and the gutters between the roofs.
const B = { ...M, iron: "metal #8c9296", roof: "metal #6f777a", glass: "glass #414c54", sky: "metal #a9b8bf", red: "paint #7d4638", floor: "lamp #cfc6b3", bed: "stone #6e6a64", brick: "brick #9a7a5c", rail: "metal #55504b" };
const S = -143, N = 72, SPANS = [[-68.6, -46, 38.2], [-46, -15, 40.9], [-15, 6.5, 38.2], [6.5, 37, 42.4]]; // West to east: two sides and the crown of each roof.

await landmark((d) => {
  const { k } = d, seg = 16, bar = (m, a, b, r) => k.s.bar(m, [a[0], a[2], -a[1]], [b[0], b[2], -b[1]], -r, r);
  /** The underside of something that people see from below. */
  const under = (m, a, b, c, e, z) => k.s.quad(m, [a, z, -c], [a, z, -e], [b, z, -e], [b, z, -c]), strip = (a, b, c, e, z) => { d.box(B.lamp, a, b, c, e, z, z + 0.15); under(B.lamp, a, b, c, e, z); };
  /** Height of a roof at `t`, from 0 on one side to 1 on the other. */
  const rise = (top, t) => GUTTER - 0.6 + (top - GUTTER + 0.6) * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) ** 0.9, step = (i) => 0.5 - 0.5 * Math.cos((i / seg) * Math.PI);

  // ---------- The four roofs ----------
  for (const [i, [a, b, top]] of SPANS.entries()) {
    const s = i === 3 ? -128 : S, at = (j, v, lift = 0) => { const t = step(j); return [mix(a, b, t), v, rise(top, t) + lift]; };
    for (let j = 0; j < seg; j++) { const glazed = j >= 5 && j < 11, m = glazed ? B.sky : B.roof, [p, q, r, o] = [at(j, s), at(j + 1, s), at(j + 1, N), at(j, N)]; d.roof(m, p, q, r, o); k.s.quad(glazed ? B.sky : B.red, ...[o, r, q, p].map(([u, v, z]) => [u, z - 0.12, -v])); }
    // Curved ribs inside, thin bars over the glass outside, and beams along the hall.
    const n = Math.round((N - s) / 3.05); for (let r = 0; r <= n; r++) { const v = mix(s, N, r / n), main = r % 3 === 0; for (let j = 0; j < seg; j += main ? 1 : 2) { const e = main ? 1 : 2; if (main) bar(B.iron, at(j, v, -0.35), at(j + e, v, -0.35), 0.17); if (j >= 4 && j < 11) bar(B.iron, at(j, v, 0.04), at(j + e, v, 0.04), 0.07); } } for (const j of [5, 8, 11]) bar(B.iron, at(j, s, 0.1), at(j, N, 0.1), j === 8 ? 0.35 : 0.14);
    // Glass screens at both ends, with iron bars in a fan.
    for (const [v, out] of [[N, 1], [s, -1]]) { const f = out > 0 ? side([b, v], [a, v]) : side([a, v], [b, v]), g = side(f.plan(f.long, -0.2), f.plan(0, -0.2)), c = f.long / 2, base = 33.4, line = Array.from({ length: seg + 1 }, (_, j) => { const t = step(seg - j); return [t * f.long, rise(top, t)]; }), shape = [[0, base], [f.long, base], ...line]; for (const w of [f, g]) k.slab(B.glass, w, shape, -0.04, 0); k.block(B.iron, f, 0, f.long, base - 0.5, base, -0.35, 0.3); k.block(B.iron, f, 0, f.long, 31.9, 32.1, -0.2, 0.15);
      for (let j = 0; j < seg; j++) k.s.bar(B.iron, f.at(...line[j], 0), f.at(...line[j + 1], 0), -0.28, 0.28); const y = (u) => rise(top, u / f.long); for (let u = 1.6; u < f.long - 1; u += 1.6) k.block(B.iron, f, u - 0.05, u + 0.05, base, y(u), 0, 0.1); for (const q of [0.45, 0.72]) { const h = (top - base) * q; for (let j = 0; j < 12; j++) { const p = (t) => f.at(c - (c - 1) * q * Math.cos((t * Math.PI) / 12), base + h * Math.sin((t * Math.PI) / 12), 0.1); k.s.bar(B.iron, p(j), p(j + 1), -0.08, 0.08); } } for (let u = 0; u + 2 < f.long; u += 2.05) { k.s.bar(B.iron, f.at(u, 32), f.at(u + 1.02, 32.9), -0.05, 0.05); k.s.bar(B.iron, f.at(u + 1.02, 32.9), f.at(u + 2.05, 32), -0.05, 0.05); } }
  }
  // Gutters, and rows of columns under them with beams between.
  for (const u of [-46, -15, 6.5, 37]) { d.box(B.lead, u - 0.7, u + 0.7, S, N, GUTTER - 1, GUTTER - 0.3); under(B.iron, u - 0.7, u + 0.7, S, N, GUTTER - 1); const n = 24; for (let i = 0; i <= n; i++) { const v = mix(S + 3, N - 0.6, i / n); if (u === 37 && v < -124) continue; k.turned(B.iron, u, v, [[0.5, TRACK], [0.5, 29], [0.32, 29.1], [0.3, 32.2], [0.5, 32.5], [0.5, 32.8], [0.3, 33], [0.3, 34]], 8); if (i < n) { const w = mix(S + 3, N - 0.6, (i + 1) / n); bar(B.iron, [u, v, 32.6], [u, w, 32.6], 0.16); for (let j = 0; j < 4; j++) { const [p, q] = [mix(v, w, j / 4), mix(v, w, (j + 1) / 4)]; bar(B.iron, [u, p, j % 2 ? 34 : 32.7], [u, q, j % 2 ? 32.7 : 34], 0.07); } } } }
  // The two crossings, as arched roofs that run across the first three halls.
  for (const v of [-3.5, -70]) { const w = 7.4, top = 40.2, arch = (t) => [v + w * (2 * t - 1), GUTTER + (top - GUTTER) * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))]; for (let j = 0; j < 12; j++) { const [[v0, z0], [v1, z1]] = [arch(j / 12), arch((j + 1) / 12)]; d.roof(j > 3 && j < 8 ? B.sky : B.roof, [-68.6, v1, z1], [-68.6, v0, z0], [2, v0, z0], [2, v1, z1]); if (j > 2 && j < 9) for (let u = -67; u < 2; u += 3.05) bar(B.iron, [u, v0, z0 + 0.04], [u, v1, z1 + 0.04], 0.07); } for (const f of [side([2, v - w], [2, v + w]), side([-68.6, v + w], [-68.6, v - w])]) { const pts = Array.from({ length: 13 }, (_, j) => { const [p, z] = arch(1 - j / 12); return [p - v + w, z]; }); k.slab(B.glass, f, pts, -0.1, 0); for (let j = 0; j < 12; j++) k.s.bar(B.iron, f.at(...pts[j]), f.at(...pts[j + 1]), -0.25, 0.25); } }

  // ---------- Tracks and platforms ----------
  const hall = [[-68.6, S], [21, S], [37, -126], [37, N], [-68.6, N]]; k.lid(B.bed, hall, TRACK); const end = -112;
  k.lid(B.floor, [[-68.6, S], [21, S], [37, -126], [37, end], [-68.6, end]], DECK); { const f = side([37, end], [-68.6, end]); k.pane(B.dark, f, 0, f.long, TRACK, DECK, 0); const g = side([37, N], [-68.6, N]); k.pane(B.dark, g, 0, g.long, LOW, TRACK, 0); const h = side([21, S + 0.1], [-68.6, S + 0.1]); k.pane(B.brick, h, 0, h.long, DECK, 33.4, 0); k.pane(B.glass, h, 1, h.long - 1, DECK + 0.3, 31.4, 0.05); for (let u = 1; u < h.long; u += 3) k.block(B.iron, h, u - 0.12, u + 0.12, DECK, 31.4, 0, 0.15); }
  for (const [a, b] of [[-68.6, -63], [-49.5, -42.5], [-34, -27], [-18.5, -11.5], [3, 10], [18.5, 25], [33.5, 37]]) { d.box(B.floor, a, b, end - 0.2, N, TRACK - 1, DECK); for (const u of [a + 0.35, b - 0.35]) d.box(B.white, u - 0.06, u + 0.06, end, N, DECK, DECK + 0.02); for (let v = end + 8; v < N; v += 18) { const u = (a + b) / 2; strip(u - 0.25, u + 0.25, v - 2.4, v + 2.4, 31.6); } }
  for (const c of [-58.6, -53.6, -39.8, -36.6, -24.4, -21, -9.2, -4.2, 0.6, 12.6, 16, 27.8, 31]) for (const g of [-0.72, 0.72]) d.box(B.rail, c + g - 0.05, c + g + 0.05, end + 3, N, TRACK, TRACK + 0.16);
  for (let v = S + 8; v < end; v += 9) for (let u = -62; u < 30; u += 12) strip(u - 0.3, u + 0.3, v - 1.2, v + 1.2, 32.3);

  // ---------- Walls: brick on both sides, with tall windows ----------
  const wall = (f, top, n, { m = B.brick, y = [30, 33], w = 2.2 } = {}) => { const holes = bays(0, f.long, n).map((u) => d.hole(f, u, w, y[0], y[1], { arch: true, cols: 4, rows: 4 })); k.wall(m, f, 0, f.long, LOW, top - 0.4, 0, holes); for (const h of holes) d.dress(f, h, 0, { m: B.trim }); d.cornice(f, 0, f.long, top, { out: 0.4, h: 0.5, m: B.trim, ends: [1, 1] }); };
  wall(side([-68.6, N], [-68.6, S]), 35.4, 34); { const f = side([-68, S], [-68, N]); k.pane(B.brick, f, 0, f.long, LOW, 35.4, 0); k.pane(B.trim, f, 0, f.long, 32.4, 32.8, 0.05); }
  wall(side([38, -126], [38, -70]), 35.6, 9); wall(side([22, S - 0.6], [38, -126]), 35.6, 4); wall(side([-9, S - 0.6], [22, S - 0.6]), 35.6, 5); k.lid(B.lead, [[6.5, S - 0.6], [22, S - 0.6], [38, -126], [6.5, -126]], 35.4); { const p = [[12, -141], [21, -141], [33, -128.4], [12, -128.4]]; d.prism(B.sky, B.sky, p, 35.4, 36.6); }

  // ---------- Later parts, kept plain: the hall behind the hotel, and the low halls to the east ----------
  { const p = box(-68.6, -9.4, -172, S); for (const f of around(p)) k.pane(B.brick, f, 0, f.long, LOW, GUTTER - 0.4, 0); k.lid(B.lead, p, GUTTER - 0.4); for (let i = 0; i < 6; i++) d.ridged(B.sky, -67.6 + i * 9.6, -58.6 + i * 9.6, -171, S - 1, GUTTER - 0.38, 36.8, { along: "v", hip: 2, wall: B.sky }); }
  { const p = [[38, -70], [69, -70], [69, -41.4], [55, -41.4], [54, 100], [37, 100], [37, -69.9]], f = side([55, -41.4], [54, 100]); d.prism(B.dark, B.lead, p, LOW, 35.6); for (const w of [side([38, -70], [69, -70]), side([69, -70], [69, -41.4]), side([69, -41.4], [55, -41.4]), f]) { const n = Math.round(w.long / 5); for (const u of bays(0, w.long, n)) { k.pane(B.glass, w, u - 2, u + 2, 30.2, 34, 0.04); k.block(B.iron, w, u - 0.06, u + 0.06, 30.2, 34, 0, 0.1); } d.band(w, 0, w.long, 34.8, 35.7, 0.35, B.trim, [1, 1]); } d.box(B.sky, 41, 50, -36, 94, 35.6, 36.4); }
  d.prism(B.dark, B.lead, [[36.5, 100], [53, 100], [49, 107], [59, 112], [52, 129], [60.5, 130], [60.5, 137.5], [47, 137.5], [36.5, 163], [37, 173], [21, 173], [8.4, 170]], LOW, 37.6);
}, {
  zero: ZERO, turn: 41.92, building: "w947381552", id: "paddington-station", name: "London Paddington Station", at: [51.517371, -0.177519], notes: "Plan and heights are from the Environment Agency's laser scans. The halls are estimated from photos, with fewer ribs and simpler ironwork than the real roofs. The hotel in front isn't part of this model. Trains, signs and shops are left out.",
});

// Akbar's tomb at Sikandra, Agra: an arcaded base, three open storeys of red kiosks and a marble court on top.
// The base is OpenStreetMap's outline. It is 320 ft square with gateways 70 ft high in Havell's handbook (https://franpritchett.com/00artlinks/agra_havell/14sikandra.html), and the tomb about 100 ft tall. The storeys between are measured on open photos.
//   node --experimental-strip-types site/scripts/art/agra-akbars-tomb.mjs places/in/agra
import { about, box, BUFF, CARVED, DARK, FLOOR, GREY, grow, JALI, lift, mughal, ngon, put, round4, SHADE, sides, WHITE } from "./agra-kit.mjs";

const { max } = Math, m = mughal({ low: true }), { s } = m, RED = "ashlar #a2563f", PLASTER = "stone #b5604a", INLAY = "stone #b98d7a", PALE = "stone #e0d5c6", OLIVE = "stone #a58d68", FLOWER = "stone #cbbfb2", LIME = "stone #d8c6a4", P = 0.7, L1 = P + 9.3, L2 = 14.8, L3 = 19.6, L4 = 24.4, TOP = 30.5;
const kiosk = (x, y, up, o = {}) => m.chhatri(x, y, up, { sides: 4, r: 1.35, h: 2.1, rise: 1.45, stone: RED, dome: WHITE, eave: CARVED, out: 0.75, parts: 14, spike: 0.8, base: 0.3, bulb: 0.05, ...o });
/** An open storey: pillars and small arches around a dark inside, with a wide eave. */
function storey(half, y0, y1, bays, { wall = RED, out = 1.1 } = {}) {
  const p = box(-half, half, -half, half);
  for (const f of sides(p)) {
    const step = f.long / bays, holes = [];
    for (let i = 0; i < bays; i++) holes.push(m.niche(f, -half + step * (i + 0.5), step * 0.72, y0 + 0.15, y1 - 0.75, { deep: 1.5, rise: step * 0.42, back: SHADE }));
    m.wall(wall, f, -half, half, y0, y1, 0, holes);
    m.block(BUFF, f, -half, half, y0 + 0.75, y0 + 0.87, -0.4, 0.05); m.block(CARVED, f, -half, half, y0 + 0.15, y0 + 0.75, -0.4, -0.25);
    m.row(CARVED, f, -half, half, step, 0.18, y1 - 0.8, y1 - 0.3, 0, out * 0.6);
  }
  m.eave(CARVED, p, y1, out, 0.35, { thick: 0.1 }); m.lid(FLOOR, p, y1 + 0.02);
  for (const f of sides(p)) m.block(CARVED, f, -half, half, y1, y1 + 0.55, -0.25, 0);
}

const WORN = "stone #a99e8a", SCREEN = "stone #a89a88";
/** A white grid in front of a screen, with a dark door in its middle. */
function grid(f, u, w, y0, y1, d) {
  const foot = y1 - w * 0.42, top = (x) => { for (let i = 0; i < 20; i++) { const [a, b] = [i, i + 1].map((q) => round4(w / 2, w * 0.42, q / 20)); if (x >= a[0] && x <= b[0]) return foot + a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0] || 1); } return foot; };
  for (const x of [-0.5, -0.167, 0.167, 0.5].map((q) => q * w * 0.98)) m.pane(PALE, f, u + x - 0.12, u + x + 0.12, y0, max(y0, top(x) - 0.1), d);
  for (const y of [0.32, 0.55, 0.78].map((q) => y0 + q * (y1 - y0))) { let h = w / 2; while (h > 0 && top(h) < y + 0.1) h -= 0.1; m.pane(PALE, f, u - h, u + h, y - 0.1, y + 0.1, d + 0.01); }
  m.pane(SHADE, f, u - 0.55, u + 0.55, y0, y0 + 1.8, d + 0.02);
}
const base = box(-52, 52, -52, 52);
m.mass(FLOOR, grow(base, 9), -0.6, 0.35); m.mass(FLOOR, grow(base, 5), 0, P);
// The base: ten arches on each side, a tall inlaid frame in the middle and an eight-sided kiosk on each corner.
for (const f of sides(base)) {
  const south = f.out[1] < -0.9, holes = [];
  for (const e of [-1, 1]) for (let i = 0; i < 5; i++) holes.push(m.niche(f, e * (11.7 + 7.75 * i), 5, P + 0.1, P + 6.5, { deep: 1.6, side: LIME, back: i < 2 && south ? SCREEN : SHADE, frame: CARVED, line: 0.12 }));
  for (const [a, b] of [[-52, -7.5], [7.5, 52]]) {
  m.wall(PLASTER, f, a, b, 0, L1, 0, holes);
  if (south) for (const u of [11.7, 19.45].map((v) => (a < 0 ? -v : v))) grid(f, u, 4.4, P + 0.1, P + 6.2, -1.55);
  m.mould(CARVED, f, a, b, [[0, L1 - 0.8], [0.9, L1 - 0.95], [0.9, L1 - 0.85], [0, L1 - 0.5]]); m.row(CARVED, f, a, b, 1.55, 0.2, L1 - 1.4, L1 - 0.85, 0, 0.55);
  m.block(CARVED, f, a, b, L1, L1 + 0.7, -0.35, 0);
  }
  // The frame, 15 m wide.
  const fr = box(-7.6, 7.6, 0, 6), H = P + 16.9, hole = { u0: -4.4, u1: 4.4, y0: P + 0.1, y1: P + 13.6, deep: 3.2, arch: true, rise: 3.6, open: true, side: BUFF }, d = 1.2;
  m.wall(INLAY, f, -7.6, 7.6, P, H, d, [hole]);
  for (const e of [-1, 1]) { const u = e * 7.6, q = (a) => (e < 0 ? a : [a[1], a[0], a[3], a[2]]); s.quad(RED, ...q([f.at(u, 0, -5), f.at(u, 0, d), f.at(u, H, d), f.at(u, H, -5)])); }
  m.pane(RED, { at: (u, y, w) => f.at(-u, y, w) }, -7.6, 7.6, L1, H, -5); m.lid(FLOOR, [[-7.6, d], [7.6, d], [7.6, -5], [-7.6, -5]].map(([u, w]) => { const q = f.at(u, 0, w); return [q[0], -q[2]]; }), H);
  // Panels of pierced and inlaid patterns, tall ones and short ones in turn, and seven across the top.
  const tile = (u, w, y0, y1, dark) => { m.pane(dark ? OLIVE : PALE, f, u - w / 2, u + w / 2, y0, y1, d + 0.03); m.dots(dark ? PALE : RED, f, u - w / 2, u + w / 2, y0, y1, d + 0.045, dark ? 0.55 : 0.41, dark ? 0.16 : 0.25); m.outline(RED, f, u, w + 0.24, y0 - 0.12, y1 + 0.12, d + 0.05, 0.12); };
  for (const e of [-1, 1]) for (const [i, [y0, y1]] of [[12.85, 15.2], [10.95, 12.55], [8.05, 10.6], [6.15, 7.75], [3.3, 5.85], [1.2, 3]].entries()) tile(e * 6.1, 1.7, y0, y1, i % 4 === 3);
  for (let i = 0; i < 7; i++) tile(-6.12 + i * 2.04, 1.75, 15.65, 17.25, i % 2 === 0);
  // Pale carved flowers over the arch.
  for (const e of [-1, 1]) { const c = Array.from({ length: 11 }, (_, i) => round4(4.4, 3.6, i / 20)).map(([u, v]) => [e * u, P + 10 + v]); for (let i = 0; i + 1 < c.length; i++) { const [q, w] = e > 0 ? [c[i], c[i + 1]] : [c[i + 1], c[i]]; s.quad(FLOWER, f.at(...q, d + 0.03), f.at(...w, d + 0.03), f.at(w[0], 14.95, d + 0.03), f.at(q[0], 14.95, d + 0.03)); } }
  m.outline(PALE, f, 0, 9.5, P + 0.4, 15.15, d + 0.05, 0.12); m.outline(RED, f, 0, 9.9, P + 0.4, 15.4, d + 0.05, 0.18); m.merlons(CARVED, f, -7.6, 7.6, H, { pitch: 1.05, high: 1.35, thick: 0.25, d, gap: 0.2 });
  m.wall(RED, f, -4.4, 4.4, P + 0.1, P + 8.2, d - 3.2, [m.niche(f, 0, 4.6, P + 0.15, P + 5.9, { deep: 0.5, back: south ? SCREEN : SHADE, side: LIME, frame: PALE, line: 0.15 })]); if (south) grid(f, 0, 4.6, P + 0.15, P + 5.9, d - 3.6);
  m.slab(LIME, f, [[-4.4, P + 8.2], [4.4, P + 8.2], [4.4, P + 10], [4.25, P + 10.8], [3.9, P + 11.5], [3.3, P + 12.15], [2.4, P + 12.7], [1.2, P + 13.3], [0, P + 13.75], [-1.2, P + 13.3], [-2.4, P + 12.7], [-3.3, P + 12.15], [-3.9, P + 11.5], [-4.25, P + 10.8], [-4.4, P + 10]], d - 3.3, d - 3.2);
  // Two tall shafts, a small domed kiosk, and behind it a marble pavilion with a curved roof.
  { const q = f.at(0, 0, 0.2); m.chhatri(q[0], -q[2], H, { sides: 4, r: 0.85, h: 1.1, rise: 1.25, stone: RED, dome: WHITE, eave: CARVED, out: 0.4, parts: 16, spike: 0.8, base: 0.2, bulb: 0.03 }); }
  for (const u of [-6.6, 6.6]) { const q = f.at(u, 0, d - 1); m.pinnacle(RED, q[0], -q[2], H, 3.6, 0.3, WHITE); }
  { const q = f.at(0, 0, -2.6), wide = f.out[1] ? [6.4, 3] : [3, 6.4], pl = about(q[0], -q[2], ...wide); for (const [x, y] of [...pl, ...sides(pl).map((g) => g.mid)]) m.square(WHITE, x, y, [[0.18, H], [0.14, H + 3.8]]); m.eave(WHITE, pl, H + 4.1, 0.8, 0.3); m.mass(WHITE, pl, H + 3.7, H + 4.1); s.skin(WHITE, [lift(pl, H + 4), lift(pl, H + 4.7), lift(grow(pl, -0.12), H + 5.3), lift(grow(pl, -0.45), H + 5.8), lift(grow(pl, -0.95), H + 6.15), lift(grow(pl, -1.4), H + 6.4)]); }
}
m.lid(FLOOR, base, L1 + 0.02);
for (const [x, y] of base.map((q) => q.map((v) => v * 0.93))) { m.mass(RED, ngon(3, 8, [x, y]), L1, L1 + 0.5); m.chhatri(x, y, L1 + 0.45, { r: 2.35, h: 3.1, rise: 2.5, stone: RED, dome: "stone #b98a70", eave: CARVED, out: 0.95, spike: 1.2, arches: true, parts: 24, post: 0.26 }); }
// Smaller marble-topped pavilions stand on the base's roof halfway along.
for (const [x, y] of [[-37, -45], [37, -45], [45, -37], [45, 37], [37, 45], [-37, 45], [-45, 37], [-45, -37]]) { m.mass(RED, about(x, y, 5, 5), L1, L1 + 2.2); kiosk(x, y, L1 + 2.2, { r: 1.7, h: 2.3, rise: 1.7, stone: WHITE }); }

storey(28.5, L1, L2, 21); storey(18.7, L2, L3, 12); storey(18, L3, L4, 12);
// Square pavilions on the first open storey: twin domes near the corners, single kiosks between.
for (const a of [-1, 1]) for (const b of [-1, 1]) {
  for (const flip of [false, true]) { const put2 = (x, y, ...r) => (flip ? kiosk(y, x, ...r) : kiosk(x, y, ...r)); const pl = flip ? about(b * 26.4, a * 23.6, 3.6, 6.4) : about(a * 23.6, b * 26.4, 6.4, 3.6);
    for (const [x, y] of [...pl, ...sides(pl).filter((f) => f.long > 5).map((f) => f.mid)]) m.square(RED, x, y, [[0.24, L2], [0.2, L2 + 3]]); m.eave(CARVED, pl, L2 + 3.1, 0.9, 0.35); m.mass(RED, pl, L2 + 3, L2 + 3.5);
    for (const u of [-1.6, 1.6]) { const [x, y] = flip ? [b * 26.4, a * 23.6 + u] : [a * 23.6 + u, b * 26.4]; m.dome(WHITE, x, y, L2 + 3.5, 1.4, 1.5, { tip: GREY, spike: 0.8, parts: 14 }); }
    for (const u of [14.5, 18.5]) put2(a * u, b * 27.2, L2 + 0.3, { r: 0.95, h: 1.5, rise: 1.05 }); }
}
// Kiosks step up the corners and the middle of the upper storeys.
for (const a of [-1, 1]) for (const b of [-1, 1]) {
  for (const flip of [false, true]) { const at = (x, y) => (flip ? [y, x] : [x, y]); kiosk(...at(a * 14.2, b * 20.2), L2 + 0.05, { r: 1.45, h: 5.1, rise: 1.9 }); kiosk(...at(a * 14.6, b * 17), L4 + 0.05, { r: 1.2, h: 0.45, rise: 1.7, dome: WORN }); }
  kiosk(a * 17, b * 17, L4 + 0.05, { r: 1.2, h: 0.45, rise: 1.7, dome: WORN });
}
// The marble court: latticed windows all around, and a slim kiosk on each corner.
{
  const h = 14, p = box(-h, h, -h, h);
  for (const f of sides(p)) {
    const n = 11, step = f.long / n, holes = []; for (let i = 0; i < n; i++) holes.push(m.niche(f, -h + step * (i + 0.5), 1.9, L4 + 1.1, TOP - 2, { deep: 0.25, rise: 1.1, back: "stone #c0b6a6", side: WHITE, frame: "stone #c9c1b2" }));
    m.wall(WHITE, f, -h, h, L4, TOP, 0, holes); for (let i = 0; i < n; i++) for (const u of [-0.5, 0, 0.5]) m.pane(WHITE, f, -h + step * (i + 0.5) + u - 0.06, -h + step * (i + 0.5) + u + 0.06, L4 + 1.1, TOP - 2.9, -0.2); m.block(WHITE, f, -h, h, TOP - 0.05, TOP + 0.45, -0.25, 0);
    for (let i = 0; i <= n; i++) m.block(WHITE, f, -h + step * i - 0.1, -h + step * i + 0.1, L4, TOP - 1, 0, 0.12);
    // The arcade that faces the open court.
    m.pane("stone #d9d1c3", { at: (u, y, d) => f.at(-u, y, d) }, -h + 3.2, h - 3.2, L4 + 0.1, TOP, -3.2);
  }
  m.eave(WHITE, p, TOP - 0.55, 1.05, 0.45, { pitch: 1.55 });
  for (const f of sides(p)) m.lid(WHITE, [[-h, 0], [h, 0], [h - 3.2, -3.2], [-h + 3.2, -3.2]].map(([u, d]) => { const q = f.at(u, 0, d); return [q[0], -q[2]]; }), TOP);
  m.lid(WHITE, box(-h, h, -h, h), L4 + 0.1); m.mass(WHITE, about(0, 0, 5, 5), L4 + 0.1, L4 + 0.45); m.mass(WHITE, about(0, 0, 1.2, 2.2), L4 + 0.45, L4 + 1.4);
  for (const [x, y] of p.map((q) => q.map((v) => v * 0.93))) m.chhatri(x, y, TOP + 0.05, { sides: 4, r: 1.05, h: 2.7, rise: 1.45, stone: WHITE, dome: WHITE, eave: WHITE, out: 0.75, spike: 0.95, parts: 18, post: 0.17 });
}
m.turn(-0.4);
await put(process.argv[2], m, {
  deep: 1.7,
  id: "akbars-tomb", name: "Akbar's Tomb", building: "w175509938", at: [27.22042, 77.950398],
  notes: "The base follows OpenStreetMap. The height of 100 ft (https://en.wikipedia.org/wiki/Akbar%27s_tomb) is taken as the top of the marble storey, because the page doesn't say what it includes. Its corner kiosks rise above that. The storeys, kiosks, arches and colors follow two photos of the south side, and the four sides are drawn alike.",
});

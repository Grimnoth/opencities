// The tomb of Itimad-ud-Daulah, Agra: a marble box with four corner towers and a roof pavilion, on a sandstone terrace, with the garden's east and west gates.
// Sizes in the plan come from the survey text in "India", vol. 1 (Toyo Bunko, page 41): 69 ft 2 in square, pavilion 25 ft 8 in, terrace 150 ft 10 in, gate 64 by 30 ft. See SOURCES in the notes below.
//   node --experimental-strip-types site/scripts/art/agra-itimad.mjs places/in/agra
import { about, box, BUFF, CARVED, DARK, FLOOR, GREY, grow, JALI, lift,  mughal, ngon, put, RED, round4, SHADE, sides, spotAt, WHITE } from "./agra-kit.mjs";

const MARBLE = "ashlar #e3d8c2", m = mughal({ low: true }), { s } = m, { PI, cos, sin } = Math, AT = [27.192868, 78.030995], P = 1, HALF = 21.08 / 2;
const INLAY = "stone #a98c5e", DEEP = "stone #7f7058", PANEL = "stone #d9ccb3", RIM = "stone #dccdae", EDGE = "stone #ebe4d6", SCREEN = "stone #cdbfa4", HOLE = "stone #64543f";
const four = (draw) => { for (let i = 0; i < 4; i++) draw(i); };

// The terrace, with its pierced marble band and steps on each side.
{
  const p = box(-22.985, 22.985, -22.985, 22.985);
  m.mass(RED, p, -0.6, P, FLOOR);
  for (const f of sides(p)) {
    m.pane(WHITE, f, -f.long / 2 + 0.3, f.long / 2 - 0.3, 0.2, 0.75, 0.03);
    m.dots(RED, f, -f.long / 2 + 0.3, f.long / 2 - 0.3, 0.22, 0.73, 0.045, 0.5, 0.27); m.dots(CARVED, f, -f.long / 2 + 0.55, f.long / 2 - 0.55, 0.22, 0.73, 0.045, 0.25, 0.12);
    m.mould(RED, f, -f.long / 2, f.long / 2, [[0, 0.8], [0.15, 0.88], [0.15, P + 0.01], [0, P + 0.01]]);
    for (let i = 0; i < 4; i++) m.block(RED, f, -2, 2, -0.6, P - 0.2 * (i + 1), 0, 0.4 * (i + 1));
  }
}

// The body, measured in a photo of one front (see SOURCES.md): a deep doorway, two arched recesses with screens, and two pairs of small screened windows, between panels of inlay.
const body = box(-HALF, HALF, -HALF, HALF), TOP = P + 5.5;
/** A panel of inlay in a white frame. */
const panel = (f, u, w, y0, y1, d = 0.025, step = 0.26, deep = DEEP) => { m.pane(PANEL, f, u - w / 2, u + w / 2, y0, y1, d); m.dots(INLAY, f, u - w / 2, u + w / 2, y0, y1, d + 0.012, step, 0.3); m.dots(deep, f, u - w / 2 + step / 2, u + w / 2 - step / 2, y0 + step / 2, y1 - step / 2, d + 0.016, step * 2, 0.11); m.outline(EDGE, f, u, w + 0.12, y0 - 0.06, y1 + 0.06, d + 0.03, 0.07); };
/** A pierced marble screen: light stone with dark holes. */
const pierced = (f, u, w, y0, y1, d) => { m.pane(SCREEN, f, u - w / 2, u + w / 2, y0, y1, d); m.dots(HOLE, f, u - w / 2, u + w / 2, y0, y1, d + 0.012, 0.17, 0.36); m.outline(EDGE, f, u, w + 0.16, y0 - 0.08, y1 + 0.08, d + 0.04, 0.08); };
for (const f of sides(body)) {
  const holes = [m.niche(f, 0, 2.12, P + 0.69, P + 3.57, { deep: 1.5, back: "stone #2a211b", side: PANEL, frame: EDGE, line: 0.08 })];
  for (const u of [-6.36, 6.36]) holes.push({ ...m.niche(f, u, 1.84, P + 0.69, P + 3.57, { deep: 0.6, back: PANEL, side: PANEL, frame: EDGE, line: 0.08 }) });
  for (const u of [-2.62, 2.62]) { holes.push(m.niche(f, u, 0.86, P + 0.93, P + 2.42, { rise: 0, deep: 0.1, back: SCREEN, side: EDGE })); holes.push(m.niche(f, u, 0.86, P + 2.84, P + 3.67, { deep: 0.1, back: SCREEN, side: EDGE, frame: EDGE, line: 0.08 })); }
  m.wall(MARBLE, f, -HALF, HALF, P, TOP, 0, holes);
  for (const e of [-1, 1]) {
    pierced(f, e * 6.36, 0.83, P + 0.95, P + 2.42, -0.55); m.pane(HOLE, f, e * 6.36 - 0.33, e * 6.36 + 0.33, P + 2.68, P + 3.35, -0.55); for (const u of [-0.12, 0.12]) m.pane(PANEL, f, e * 6.36 + u - 0.04, e * 6.36 + u + 0.04, P + 2.68, P + 3.35, -0.52); m.pane(PANEL, f, e * 6.36 - 0.33, e * 6.36 + 0.33, P + 2.98, P + 3.06, -0.52);
    m.dots(HOLE, f, e * 2.62 - 0.43, e * 2.62 + 0.43, P + 0.93, P + 2.42, -0.085, 0.17, 0.36); m.dots(HOLE, f, e * 2.62 - 0.43, e * 2.62 + 0.43, P + 2.84, P + 3.3, -0.085, 0.17, 0.36); m.outline(EDGE, f, e * 2.62, 1.14, P + 0.79, P + 2.56, 0.05, 0.1); m.outline(EDGE, f, e * 2.62, 1.2, P + 0.72, P + 4.08, 0.05, 0.05);
    panel(f, e * 4.24, 1.27, P + 1.82, P + 3.86, 0.025, 0.25); panel(f, e * 4.24, 2.1, P + 0.76, P + 1.66, 0.025, 0.25); panel(f, e * 1.68, 0.76, P + 0.76, P + 1.66, 0.025, 0.2); panel(f, e * 8.1, 0.95, P + 0.76, P + 1.66); panel(f, e * 8.1, 0.95, P + 1.82, P + 3.86);
    for (const u of [5.1, 3.37, 1.83, 1.42]) { m.dots(INLAY, f, e * u - 0.1, e * u + 0.1, P + 1.85, P + 4.05, 0.03, 0.2, 0.34); m.outline(DEEP, f, e * u, 0.27, P + 1.8, P + 4.1, 0.03, 0.025); }
    // Flowers over the arches.
    for (const [c, r] of [[e * 6.36, 0.98], [0, 1.12]]) for (const [u, y, z] of [[0.86, 3.62, 0.1], [0.66, 3.66, 0.08], [0.9, 3.4, 0.08], [0.45, 3.72, 0.07], [0.98, 3.2, 0.06]]) m.slab(c ? INLAY : DEEP, f, Array.from({ length: 6 }, (_, i) => [c + e * u * r + z * cos((i * PI) / 3), P + y + z * sin((i * PI) / 3)]), -0.02, 0.03);
    for (const [c, w] of [[e * 6.36, 2.1], [0, 2.4]]) m.outline(EDGE, f, c, w, P + 0.7, P + 3.9, 0.04, 0.07);
  }
  m.pane(EDGE, f, -HALF, HALF, P + 3.95, P + 4.12, 0.04); m.pane(PANEL, f, -HALF, HALF, P + 4.18, P + 4.48, 0.03); m.dots(DEEP, f, -HALF, HALF, P + 4.2, P + 4.46, 0.045, 0.26, 0.34);
  m.dots(INLAY, f, -HALF, -1.9, P + 0.24, P + 0.5, 0.14, 0.26, 0.36); m.dots(INLAY, f, 1.9, HALF, P + 0.24, P + 0.5, 0.14, 0.26, 0.36); m.block(EDGE, f, -0.75, 0.75, P, P + 0.42, 0, 0.5);
  m.mould(MARBLE, f, -HALF, HALF, [[0.25, P], [0.25, P + 0.15], [0.12, P + 0.18], [0.12, P + 0.56], [0, P + 0.64]]);
  m.pane(PANEL, f, -HALF, HALF, P + 4.6, P + 5.12, 0.02); m.row(RIM, f, -HALF + 1.6, HALF - 1.6, 0.62, 0.17, P + 4.58, P + 5.16, 0, 0.55); for (let i = 0; i < 9; i++) m.dots(DEEP, f, -8 + i * 2 - 0.25, -8 + i * 2 + 0.25, P + 4.7, P + 5.02, 0.03, 0.25, 0.4);
}
m.ledge(RIM, body, [[0, TOP - 0.42], [0.72, TOP - 0.3], [0.78, TOP - 0.12], [0, TOP]]);
m.lid(WHITE, body, TOP);
const rail = grow(body, 0.55);
for (const f of sides(rail)) { const h = f.long / 2 - 1.5; m.block(WHITE, f, -h, h, TOP - 0.12, TOP + 0.08, -0.12, 0); m.block(WHITE, f, -h, h, TOP + 0.62, TOP + 0.74, -0.12, 0); m.pane(EDGE, f, -h, h, TOP + 0.08, TOP + 0.62, -0.05); m.dots(SCREEN, f, -h, h, TOP + 0.1, TOP + 0.6, -0.04, 0.25, 0.34); s.quad(EDGE, f.at(h, TOP + 0.08, -0.07), f.at(-h, TOP + 0.08, -0.07), f.at(-h, TOP + 0.62, -0.07), f.at(h, TOP + 0.62, -0.07)); m.row(WHITE, f, -h, h, 1.35, 0.14, TOP, TOP + 0.85, -0.13, 0.01); }

// Corner towers: eight-sided below, round above, with two bracketed balconies and an open kiosk.
for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((q) => q.map((v) => v * HALF))) {
  const eight = ngon(1.86, 8, [x, y]);
  m.mass(MARBLE, eight, P, P + 5.1);
  m.ledge(RIM, eight, [[0.14, P], [0.14, P + 0.3], [0, P + 0.4]]);
  for (const f of sides(eight)) { panel(f, 0, 0.5, P + 1.95, P + 4.2, 0.02, 0.17); for (const e of [-1, 1]) m.dots(INLAY, f, e * 0.55 - 0.1, e * 0.55 + 0.1, P + 1.9, P + 4.3, 0.03, 0.2, 0.34); panel(f, 0, 1.3, P + 0.72, P + 1.66, 0.02, 0.22); }
  const balcony = (plan, y0, out) => { for (const f of sides(plan)) m.row(RIM, f, -f.long / 2, f.long / 2, 0.42, 0.16, y0 - 0.55, y0, 0, out * 0.8); m.ledge(RIM, plan, [[0, y0 - 0.02], [out, y0 + 0.04], [out, y0 + 0.32], [0, y0 + 0.32]]); };
  balcony(eight, P + 5.24, 0.68);
  // A band of small panels, then two rows of flowers and medallions on the round shaft.
  const low = ngon(1.7, 16, [x, y]); m.mass(MARBLE, low, P + 5.5, P + 7.65);
  for (const [i, f] of sides(low).entries()) { panel(f, 0, 0.46, P + 5.72, P + 6.46, 0.015, i % 2 ? 0.16 : 0.22, i % 2 ? DEEP : INLAY); panel(f, 0, 0.46, P + 6.72, P + 7.45, 0.015, i % 2 ? 0.22 : 0.16); }
  m.turned(MARBLE, x, y, [[1.72, P + 7.6], [1.76, P + 7.66], [1.68, P + 7.74], [1.63, P + 9.5]], 32);
  for (const [i, f] of sides(ngon(1.68, 16, [x, y])).entries()) for (const [r, d, name] of i % 2 ? [[0.13, 0.03, INLAY]] : [[0.42, 0.012, DEEP], [0.37, 0.024, PANEL], [0.2, 0.036, INLAY]]) m.slab(name, f, Array.from({ length: 8 }, (_, j) => [r * cos((j * PI) / 4), P + 8.7 + r * sin((j * PI) / 4)]), -0.1, d);
  balcony(ngon(1.62, 16, [x, y]), P + 9.98, 0.46);
  m.chhatri(x, y, P + 10.28, { r: 1.14, h: 1.62, rise: 1.3, stone: MARBLE, dome: MARBLE, tip: DARK, eave: RIM, out: 0.66, spike: 1.15, post: 0.2, parts: 28, bulb: 0.02, cover: 1.13, arches: true });
  m.turned(MARBLE, x, y, [[1.0, P + 12.1], [1.29, P + 12.22], [1.29, P + 12.32]], 28); m.turned(INLAY, x, y, [[1.31, P + 12.45], [1.32, P + 12.52]], 28); m.turned(INLAY, x, y, [[1.315, P + 12.72], [1.3, P + 12.79]], 28);
}

// The pavilion on the roof: latticed walls, a wide eave and a square curved roof with two finials.
{
  const h = 7.82 / 2, p = box(-h, h, -h, h), y = TOP, wall = P + 9.7, eave = P + 9.3;
  m.mass(EDGE, box(-5.79, 5.79, -5.79, 5.79), y, y + 0.35);
  for (const f of sides(p)) {
    m.wall(MARBLE, f, -h, h, y + 0.35, wall, 0);
    for (const u of [-2.45, 0, 2.45]) { const w = u ? 1.6 : 1.9; pierced(f, u, w, y + 0.6, y + 1.95, 0.03); m.dots(DEEP, f, u - w / 2, u + w / 2, y + 2.05, y + 2.3, 0.03, 0.24, 0.32); panel(f, u, w, y + 2.35, y + 3.15, 0.02, 0.24); const q = Array.from({ length: 13 }, (_, i) => round4(w * 0.4, w * 0.32, i / 12)); m.slab(PANEL, f, q.map(([a, b]) => [u + a, y + 2.42 + b]), -0.05, 0.05); m.dots(INLAY, f, u - w * 0.2, u + w * 0.2, y + 2.44, y + 2.7, 0.065, 0.2, 0.3); }
    for (const u of [-3.75, -1.3, 1.3, 3.75]) { m.block(MARBLE, f, u - 0.13, u + 0.13, y + 0.35, wall, 0, 0.12); m.block(RIM, f, u - 0.06, u + 0.06, eave - 0.35, eave + 0.1, 0, 0.5); }
  }
  m.eave(RIM, p, P + 10.1, 1.15, 0.62, { pitch: 0 });
  const at = (e, up) => lift(grow(p, e), P + up);
  s.skin(MARBLE, [at(-0.1, 9.6), at(-0.1, 10.3), at(-0.02, 10.36), at(-0.02, 10.9), at(-0.06, 11.2), at(-0.3, 11.52), at(-0.75, 11.75), at(-1.4, 11.95), at(-2.1, 12.1)]);
  for (const f of sides(p)) { m.pane(PANEL, f, -h + 0.05, h - 0.05, P + 10.42, P + 10.86, 0); m.dots(DEEP, f, -h + 0.05, h - 0.05, P + 10.44, P + 10.84, 0.02, 0.32, 0.34); }
  s.skin(RIM, [at(-1.75, 12.0), at(-1.6, 12.06), at(-1.7, 12.16), at(-2.7, 12.4)]);
  for (const u of [-1.06, 1.06]) m.finial(DARK, u, 0, P + 12.36, 2.4, 0.17);
}

// The two gates: a deep arch between two rows of arched rooms, red sandstone with white inlay.
function gate(x, y, inner) {
  const w = 9.14, l = 19.51, p = about(x, y, w, l), H = 8.2, mid = about(x, y, w + 0.9, 7.2);
  for (const f of sides(p)) {
    const long = f.long > 12, holes = [];
    if (long) for (const u of [-7.9, -5.2, 5.2, 7.9]) for (const [a, b] of [[0.5, 3.5], [4.35, 7.1]]) holes.push(m.niche(f, u, 1.7, a, b, { deep: 1.1, frame: WHITE, back: SHADE }));
    else for (const u of [-2.4, 0, 2.4]) for (const [a, b] of [[0.5, 3.5], [4.35, 7.1]]) holes.push(m.niche(f, u, 1.5, a, b, { deep: 0.25, back: CARVED, frame: WHITE }));
    for (const [a, b] of long ? [[-f.long / 2, -3.55], [3.55, f.long / 2]] : [[-f.long / 2, f.long / 2]]) m.wall(RED, f, a, b, -0.6, H, 0, holes);
    for (const h of [[-f.long / 2 + 0.2, f.long / 2 - 0.2]]) { m.pane(WHITE, f, ...h, 3.95, 4.07, 0.04); m.pane(WHITE, f, ...h, 7.45, 7.57, 0.04); }
    m.merlons(CARVED, f, -f.long / 2, f.long / 2, H + 0.1, { pitch: 0.7, high: 0.55, thick: 0.2 });
  }
  m.ledge(CARVED, p, [[0, H - 0.4], [0.45, H - 0.35], [0.45, H - 0.22], [0, H + 0.1]]); m.lid(FLOOR, p, H + 0.1);
  for (const f of sides(mid)) {
    if (f.long < 8 || f.long > 10.5) { const h = f.long / 2; m.wall(RED, f, -h, h, -0.6, 9.3, 0, [m.niche(f, 0, 4.3, -0.1, 6.9, { deep: 2.2, rise: 2.75, back: null, frame: WHITE, line: 0.18 })]);
      m.wall(CARVED, f, -2.15, 2.15, -0.1, 4.15, -2.2, [{ u0: -1.2, u1: 1.2, y0: -0.1, y1: 3.2, deep: 0.1, open: true }]);
      m.slab(CARVED, f, [[-2.15, 4.15], [2.15, 4.15], [2.2, 5.1], [2.05, 5.75], [1.6, 6.3], [0, 6.95], [-1.6, 6.3], [-2.05, 5.75], [-2.2, 5.1]], -2.25, -2.2);
      m.tunnel(DARK, f, -1.2, 1.2, -0.1, 3.2, -2.2, -(w + 0.9) / 2);
      m.outline(WHITE, f, 0, 6.3, 0.4, 8.4, 0.04, 0.16); m.merlons(CARVED, f, -h, h, 9.4, { pitch: 0.7, high: 0.6, thick: 0.2 }); }
    else m.wall(RED, f, -f.long / 2, f.long / 2, H, 9.3, 0);
  }
  m.ledge(CARVED, mid, [[0, 8.95], [0.35, 9], [0.35, 9.12], [0, 9.4]]); m.lid(FLOOR, mid, 9.4);
  for (const [a, b] of mid) m.pinnacle(CARVED, a, b, 9.3, 1.9, 0.2, WHITE);
}
gate(77.2, -0.8); gate(-79.9, 1.0);

m.turn(-15.4);
const turned = ([x, y]) => { const a = (-15.4 * PI) / 180; return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)]; };
await put(process.argv[2], m, {
  deep: 9,
  id: "itimad-ud-daulah", name: "Tomb of Itimad-ud-Daulah", building: "w378105192", replaces: ["w778503584", "w378109040"], at: AT, hollow: true,
  gates: [[72, 82.4], [-85, -74.8]].map(([a, b], i) => ({ width: 2.3, height: 3.1, ends: [a, b].map((x) => spotAt(AT, turned([x, i ? 1 : -0.8]))) })),
  notes: "Plan from OpenStreetMap. The sizes of the tomb (69 ft 2 in square), its roof pavilion, terrace and gate are in India, vol. 1, page 41 (https://dsr.nii.ac.jp/toyobunko/La-100/V-1/page/0041.html.en), and its corner towers are about 13 m tall without their finials (https://en.wikipedia.org/wiki/Tomb_of_I%27tim%C4%81d-ud-Daulah). The other heights and the arches follow a photo of one front, and all four are drawn alike. The gates' height is estimated from photos, and the inlay is simplified to rows of small diamonds.",
});

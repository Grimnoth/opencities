// Jama Masjid, Agra: a sandstone prayer hall with three zigzag domes on a high platform, with arcades on two sides of its court.
// The platform is OpenStreetMap's outline. No plan or height was found, so the rest is measured on open photos taken from the court, scaled by the platform's width.
//   node --experimental-strip-types site/scripts/art/agra-jama-masjid.mjs places/in/agra
import { about, box, BUFF, CARVED, DARK, FLOOR, GREY, grow, lift, mughal, ngon, put, RED, SHADE, sides, WHITE } from "./agra-kit.mjs";

const m = mughal(), { s } = m, { PI, cos, sin, abs } = Math, P = 5, LINE = "stone #dccdb8", PINK = "stone #cfa894";
const HALL = box(-51, -20, -41, 41), TOP = P + 14.2, FRONT = 17.4;
const roofed = (x, y, up, o) => m.chhatri(x, y, up, { sides: 4, r: 0.95, h: 1.55, rise: 0.95, stone: RED, dome: WHITE, eave: CARVED, out: 0.55, parts: 12, spike: 0.5, base: 0.25, bulb: 0.05, ...o });

// The platform, with shops in its sides and a rounded landing on the east.
{
  const east = Array.from({ length: 11 }, (_, i) => { const a = -PI / 2 + (PI * i) / 10; return [51 + 7 * cos(a), 11.2 * sin(a)]; }), p = [[-51, -42], [51, -42], ...east, [51, 42], [-51, 42]];
  s.skin(RED, [lift(p, -1), lift(p, P)], { cap: false }); m.lid(FLOOR, p, P);
  for (const f of sides(p)) {
    if (f.long > 20) { const n = Math.floor(f.long / 4.2), step = f.long / n; for (let i = 0; i < n; i++) { const u = -f.long / 2 + step * (i + 0.5); m.pane(SHADE, f, u - 1.25, u + 1.25, 0, 2.7, 0.02); m.outline(CARVED, f, u, 3.1, 0, 3.2, 0.06, 0.25); } }
    m.mould(CARVED, f, -f.long / 2, f.long / 2, [[0, P - 0.5], [0.3, P - 0.4], [0.3, P - 0.2], [0, P]]);
    if (f.mid[0] > 50) m.block(CARVED, f, -f.long / 2, f.long / 2, P, P + 0.95, -0.4, 0);
  }
}

// The prayer hall. Windows and panels sit in thin white lines, and white leaves run along its top.
for (const f of sides(HALL)) {
  const half = f.long / 2, east = f.out[0] > 0.9, holes = [];
  if (east) for (const u of [-26.6, -15, 15, 26.6]) holes.push(m.niche(f, u, 5.2, P + 0.35, P + 7.9, { deep: 3, rise: 3.4, back: SHADE, frame: LINE, line: 0.5 }));
  if (east) holes.push({ u0: -5.5, u1: 5.5, y0: P + 0.3, y1: P + 14.1, deep: 0.1, open: true });
  m.wall(RED, f, -half, half, P - 0.1, TOP, 0, holes);
  m.pane(LINE, f, -half + 0.2, half - 0.2, P + 0.1, P + 0.9, 0.03);
  if (east) {
    for (const e of [-1, 1]) {
      for (const u of [15, 26.6]) { m.outline(LINE, f, e * u, 7.2, P + 1, P + 9.2, 0.05, 0.14); m.outline(LINE, f, e * u, 6.6, P + 10, P + 12.6, 0.05, 0.14); m.pane(BUFF, f, e * u - 2.6, e * u + 2.6, P + 10.6, P + 12, 0.03); }
      for (const u of [10.1, 20.8, 32.6, 37]) for (const [a, b] of [[1.2, 4.6], [5, 9.2], [10, 12.6]]) { const w = u === 10.1 ? 1.7 : 3.4; m.outline(LINE, f, e * u, w, P + a, P + b, 0.05, 0.12); if (w > 2) m.pane(CARVED, f, e * u - 1, e * u + 1, P + a + 0.5, P + b - 0.5, 0.03); }
    }
  } else { const n = Math.round(f.long / 5.2), step = f.long / n; for (let i = 0; i < n; i++) for (const [a, b] of [[1.2, 6], [6.6, 12.6]]) { const u = -half + step * (i + 0.5); m.outline(LINE, f, u, step - 0.9, P + a, P + b, 0.05, 0.14); m.pane(CARVED, f, u - step / 4, u + step / 4, P + a + 0.7, P + b - 0.7, 0.03); } }
  m.mould(CARVED, f, -half, half, [[0, TOP - 0.7], [0.35, TOP - 0.45], [0.35, TOP - 0.2], [0, TOP]]);
  m.block(CARVED, f, -half, half, TOP, TOP + 1.25, -0.4, 0); m.row(LINE, f, -half + 0.3, half - 0.3, 0.75, 0.4, TOP + 0.25, TOP + 1, -0.1, 0.04);
}
m.lid(BUFF, HALL, TOP + 0.05);

// The tall frame of the middle arch, faced with pale marble, and the slim tower on its south side.
{
  const w = FRONT / 2, H = P + 18, box1 = box(-23, -18.9, -w, w);
  for (const f of sides(box1)) {
    const front = f.out[0] > 0.9, hole = { u0: -5.4, u1: 5.4, y0: P + 0.35, y1: P + 14, deep: 3.4, arch: true, rise: 7.1, side: WHITE, open: true };
    m.wall(front ? RED : RED, f, -f.long / 2, f.long / 2, P, H, 0, front ? [hole] : []);
    if (front) {
      m.wall(WHITE, f, -7.1, 7.1, P + 0.35, P + 16.3, 0.06, [{ ...hole, deep: 0.1 }]);
      m.outline(RED, f, 0, 12.6, P + 0.9, P + 15.6, 0.09, 0.14); m.outline(LINE, f, 0, 16.4, P + 0.5, P + 17.3, 0.05, 0.18);
      m.slab(WHITE, f, [[-5.4, P + 6.9], [5.4, P + 6.9], [5.1, P + 9.6], [3.8, P + 11.7], [2, P + 13.1], [0, P + 14], [-2, P + 13.1], [-3.8, P + 11.7], [-5.1, P + 9.6]], -3.5, -3.4);
      m.wall(WHITE, f, -5.4, 5.4, P + 0.35, P + 6.9, -3.4, [m.niche(f, 0, 4.4, P + 0.35, P + 6.4, { deep: 1.5, rise: 2.9, back: SHADE, side: WHITE, frame: CARVED, line: 0.2 })]);
    }
    m.mould(CARVED, f, -f.long / 2, f.long / 2, [[0, H - 0.5], [0.3, H - 0.3], [0.3, H - 0.1], [0, H]]);
    m.block(CARVED, f, -f.long / 2, f.long / 2, H, H + 0.9, -0.35, 0); m.row(LINE, f, -f.long / 2 + 0.2, f.long / 2 - 0.2, 0.75, 0.4, H + 0.15, H + 0.7, -0.1, 0.04);
  }
  m.lid(BUFF, box1, H);
  for (let i = 0; i < 6; i++) roofed(-19.6, -w + 1.2 + (i * (FRONT - 2.4)) / 5, H + 0.6, {});
  const [x, y] = [-20, -w - 0.95], top = P + 25.2;
  m.turned(RED, x, y, [[1.05, P], [1.05, P + 1], [0.86, P + 1.2], [0.8, top], [1.25, top + 0.5], [1.25, top + 0.8]], 12);
  for (let i = 1; i < 8; i++) m.turned(LINE, x, y, [[0.89, P + i * 3], [0.89, P + i * 3 + 0.2]], 12);
  m.chhatri(x, y, top + 0.7, { r: 0.72, h: 1.5, rise: 0.85, stone: RED, dome: RED, eave: CARVED, tip: GREY, out: 0.4, parts: 12, spike: 0.8 });
  m.turned(RED, -20, w + 0.6, [[0.75, P], [0.75, H]], 12);
}

// Three domes with red and white zigzags. Each ring turns by half a step, so the bands run in points.
function zigzag(x, y, up, r, h) {
  const at = [[0, 1], [0.1, 1.035], [0.21, 1.045], [0.32, 1.02], [0.43, 0.96], [0.54, 0.87], [0.65, 0.74], [0.76, 0.57], [0.87, 0.36], [0.95, 0.19]], n = 28;
  const fit = (t) => { for (let i = 1; i < at.length; i++) if (t <= at[i][0]) { const [a, b] = [at[i - 1], at[i]]; return a[1] + ((b[1] - a[1]) * (t - a[0])) / (b[0] - a[0]); } return at.at(-1)[1]; };
  const rows = 18, spot = (i, j) => { const t = ((i + (j % 2 ? 0.85 : 0)) / (rows + 0.85)) * 0.95, a = (j / (n * 2)) * 2 * PI, q = fit(t) * r; return [x + q * cos(a), up + t * h, -(y + q * sin(a))]; };
  for (let i = 0; i < rows; i++) for (let j = 0; j < n * 2; j++) s.quad(i % 2 ? "stone #b0694f" : LINE, spot(i, j), spot(i, j + 1), spot(i + 1, j + 1), spot(i + 1, j));
  m.turned(RED, x, y, [[r * 1.03, up - 1.6], [r * 1.03, up + 0.55]], 40);
  m.turned(LINE, x, y, [[r * 0.33, up + h * 0.87], [r * 0.2, up + h * 0.96], [r * 0.06, up + h * 1.03]], 16);
  m.finial(GREY, x, y, up + h * 1.02, h * 0.3, h * 0.03);
}
zigzag(-35.5, 0, P + 17.6, 6.7, 10.2); zigzag(-35.5, 23.5, P + 15.8, 5.8, 8.6); zigzag(-35.5, -23.5, P + 15.8, 5.8, 8.6);

// Kiosks: a large one on each corner tower, small ones between them.
for (const [x, y] of [[-22, -39], [-22, 39], [-49, 39], [-49, -39]]) {
  const t = ngon(2.75, 8, [x, y]); m.mass(RED, t, P, TOP + 1.3); m.ledge(CARVED, t, [[0, TOP - 0.2], [0.75, TOP + 0.5], [0.75, TOP + 0.9], [0, TOP + 1.3]]);
  for (const f of sides(t)) for (const [a, b] of [[1.2, 5], [5.5, 9], [9.5, 12.8]]) m.outline(LINE, f, 0, 1.8, P + a, P + b, 0.04, 0.1);
  m.chhatri(x, y, TOP + 1.2, { r: 2.05, h: 2.7, rise: 2.3, stone: RED, dome: WHITE, eave: CARVED, out: 1.15, spike: 1.4, arches: true, parts: 20, post: 0.26 });
}
for (const e of [-1, 1]) { for (const u of [12, 15.8, 27.8, 31.2, 34.6]) { roofed(-20.7, e * u, TOP + 0.9, {}); roofed(-50.3, e * u, TOP + 0.9, {}); } for (const x of [-44, -38, -32, -27]) roofed(x, e * 40.3, TOP + 0.9, {}); }

// The arcades on the north and south, with a low roof, an eave and a kiosk over every bay.
for (const e of [-1, 1]) {
  const p = box(-20, 49, e > 0 ? 35 : -42, e > 0 ? 42 : -35), H = P + 5.6;
  for (const f of sides(p)) {
    const court = f.out[1] * e < -0.9, back = f.out[1] * e > 0.9, n = 18, step = f.long / n, holes = [];
    if (court) for (let i = 0; i < n; i++) holes.push(m.niche(f, -f.long / 2 + step * (i + 0.5), step - 0.75, P + 0.2, P + 4.3, { deep: 3.6, rise: 1.75, back: DARK }));
    m.wall(RED, f, -f.long / 2, f.long / 2, back ? P - 0.1 : P, H, 0, holes);
    if (court) { m.mould(CARVED, f, -f.long / 2, f.long / 2, [[0, H - 0.75], [1.15, H - 1.05], [1.15, H - 0.95], [0, H - 0.5]]); m.row(CARVED, f, -f.long / 2, f.long / 2, step, 0.25, H - 1.5, H - 0.8, 0, 0.7); }
    if (back) for (let i = 0; i < n; i++) m.outline(LINE, f, -f.long / 2 + step * (i + 0.5), step - 0.7, P + 0.8, H - 0.6, 0.04, 0.12);
    m.block(CARVED, f, -f.long / 2, f.long / 2, H, H + 0.6, -0.3, 0);
  }
  m.lid(BUFF, p, H);
  for (let i = 0; i < 17; i++) roofed(-20 + (69 / 18) * (i + 0.5), e * 35.8, H + 0.35, { r: 0.8, h: 1.3, rise: 0.85 });
  { const t = ngon(2.6, 8, [48.5, e * 38.5]); m.mass(RED, t, P, H + 1.8); m.ledge(CARVED, t, [[0, H + 0.6], [0.7, H + 1.2], [0.7, H + 1.5], [0, H + 1.8]]); m.chhatri(48.5, e * 38.5, H + 1.7, { r: 2.1, h: 2.7, rise: 2.4, stone: RED, dome: WHITE, eave: CARVED, out: 1.2, spike: 1.3, arches: true, parts: 20, post: 0.26 }); }
  // The gate in the middle of each arcade.
  const g = box(11, 18, e > 0 ? 34.6 : -43.2, e > 0 ? 43.2 : -34.6);
  for (const f of sides(g)) { m.wall(RED, f, -f.long / 2, f.long / 2, P - 0.1, P + 7.6, 0, abs(f.out[1]) > 0.9 ? [m.niche(f, 0, 3.6, P, P + 5.6, { deep: 2, rise: 2.4, back: SHADE, frame: LINE, line: 0.2 })] : []); if (abs(f.out[1]) > 0.9) m.outline(LINE, f, 0, 6, P + 0.5, P + 7, 0.05, 0.15); m.block(CARVED, f, -f.long / 2, f.long / 2, P + 7.6, P + 8.3, -0.3, 0); }
  m.lid(BUFF, g, P + 7.6);
  const out = sides(g).find((f) => f.out[1] * e > 0.9);
  for (let i = 0; i < 16; i++) m.block(RED, out, -3.5, 3.5, -1, P - 0.31 * (i + 1), 0, 0.4 * (i + 1));
}

// The tank in the court, with a kiosk at each corner.
m.mass(CARVED, about(16, 0, 13.5, 13.5), P, P + 0.55); m.lid("stone #7c928d", about(16, 0, 11.5, 11.5), P + 0.58);
for (const [x, y] of [[9.5, -7], [22.5, -7], [22.5, 7], [9.5, 7]]) roofed(x, y, P, { r: 1.05, h: 2, rise: 1.15 });

m.turn(-0.6);
await put(process.argv[2], m, {
  deep: 3,
  id: "jama-masjid", name: "Jama Masjid", building: "w59281879", at: [27.182037, 78.016134],
  notes: "The platform follows OpenStreetMap. No published height or plan was found, so the hall, its domes, the arcades and all heights are estimated from photos on Wikimedia Commons, scaled by the platform's 84 m width. The backs of the hall and of the arcades are simplified.",
});

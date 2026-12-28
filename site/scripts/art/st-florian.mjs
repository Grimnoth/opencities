// St. Florian's Basilica in Warsaw's Praga: brick Gothic of 1901 with two 80 m towers, flying buttresses and a transept.
// The plan follows OpenStreetMap and the architect's own drawing on Wikimedia Commons. All heights follow GUGiK's 0.5 m surface model of 2025.
// The front is measured from a straight-on Commons photo. Windows on the choir side are drawn by eye. The mosaics over the doors and the monument in front are left out.
//   node site/scripts/art/st-florian.mjs st-florian.glb [--light]
import { writeFileSync } from "node:fs";
import { gothic, ngon, sides } from "./gothic.mjs";

const { hypot, cos, sin, PI, abs, min, max } = Math, LIGHT = process.argv.includes("--light");
const BRICK = "brick #8f5443", RED = "brick #7d4638", WHITE = "paint #e6e1d6", SLATE = "slate #45474a", ROOF = "slate #55595b", GREEN = "copper #7fae9b", DEEP = "copper #5f8c7c", DARK = "metal #34373a", GLASS = "glass #39424a", BAR = "stone #d8d2c5", DOOR = "paint #33261f", FOOT = -3;
const g = gothic(), { s } = g, xyz = ([x, y], h) => [x, h, -y];
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], south = (p) => sides(p)[0];
/** A shape and its mirror image across the middle of the church. */
const both = (f) => { f((x) => x, 1); f((x) => -x, -1); };
const span = (m, x0, x1, y0, y1) => rect(min(m(x0), m(x1)), max(m(x0), m(x1)), y0, y1);
/** Walls all around, without a lid. */
const ring = (m, plan, y0, y1) => s.skin(m, [y0, y1].map((h) => plan.map((p) => xyz(p, h))), { cap: true });

// ---------------------------------------------------------------- windows, blind niches and ledges
/** A pointed window with stone bars and a ring. */
function window(f, u, w, y0, y1, { rise = w * 0.85, lights = 2, d = 0, frame = RED, cross = 1.6 } = {}) {
  if (LIGHT) return g.face(GLASS, f, g.arched(u, w, y0, y1, rise, 6), d + 0.04);
  g.face(frame, f, g.arched(u, w + 0.6, y0 - 0.25, y1 + 0.35, rise + 0.2, 8), d + 0.04);
  g.face(BAR, f, g.arched(u, w + 0.16, y0, y1 + 0.08, rise, 8), d + 0.07);
  g.glazing(f, { u, w, y0, y1, rise }, d + 0.1, { glass: GLASS, bar: BAR, lights, cross, thick: 0.13 });
  g.block(SLATE, f, u - w / 2 - 0.3, u + w / 2 + 0.3, y0 - 0.4, y0 - 0.2, 0, d + 0.25);
}
/** One of the white niches that give the church its pattern. */
const niche = (f, u, w, y0, y1, d = 0) => { if (!LIGHT) g.face(RED, f, g.arched(u, w + 0.24, y0 - 0.12, y1 + 0.16, w * 0.9, 6), d + 0.03); g.face(WHITE, f, g.arched(u, w, y0, y1, w * 0.8, 6), d + 0.06); };
const niches = (f, u0, u1, n, w, y0, y1, d) => { for (let i = 0; i < n; i++) niche(f, u0 + ((u1 - u0) * (i + 0.5)) / n, w, y0, y1, d); };
/** A band of white teeth under a slate ledge. */
function belt(f, u0, u1, y, d = 0, out = 0.4) { if (!LIGHT) { g.row(WHITE, f, u0, u1, 0.62, 0.3, y - 0.95, y - 0.4, 0, d + 0.1); g.block(BRICK, f, u0, u1, y - 0.4, y, 0, d + out * 0.7); } g.block(SLATE, f, u0 - 0.05, u1 + 0.05, y, y + 0.22, 0, d + out); }
/** A small brick turret with a pointed cap. */
const pin = (c, r, y0, y1, cap = 0.3) => { const t = y1 - (y1 - y0) * cap; g.lathe(BRICK, c, 4, [[r, y0], [r, t]]); if (!LIGHT) { g.lathe(SLATE, c, 4, [[r * 1.3, t - 0.1], [r * 1.3, t + 0.1]]); for (const f of sides(ngon(c, r, 4))) if (t - y0 > 1.6) niche(f, 0, r * 0.9, max(y0 + 0.3, t - 3), t - 0.35); } g.lathe(BRICK, c, 4, [[r * 0.95, t], [0.06, y1]]); };
/** A gable on a side: steps of brick with turrets, over a half width `h` from y0 up to y1. */
function gable(f, u, h, y0, y1, { d0 = -0.6, d1 = 0, steps = 3 } = {}) {
  g.slab(BRICK, f, [[u - h, y0], [u + h, y0], [u, y1]], d0, d1);
  for (const e of [-1, 1]) {
    const lo = [u + e * (h + 0.1), y0], hi = [u, y1 + 0.15], q = [[lo[0], lo[1]], [hi[0], hi[1]]];
    const A = f.at(q[0][0], q[0][1], d1 + 0.15), B = f.at(q[1][0], q[1][1], d1 + 0.15), C = f.at(q[1][0], q[1][1], d0 - 0.15), D = f.at(q[0][0], q[0][1], d0 - 0.15); s.quad(SLATE, ...(e < 0 ? [A, B, C, D].reverse() : [A, B, C, D])); s.quad(SLATE, ...(e < 0 ? [A, B, C, D] : [A, B, C, D].reverse()));
    for (let i = 0; i <= steps; i++) { const t = i / (steps + 0.6), p = f.at(u + e * h * (1 - t), 0, (d0 + d1) / 2), y = y0 + (y1 - y0) * t; pin([p[0], -p[2]], 0.34, y - 1.4, y + 2.3, 0.35); }
  }
  const p = f.at(u, 0, (d0 + d1) / 2); pin([p[0], -p[2]], 0.36, y1 - 1, y1 + 2, 0.4);
}
/** A roof between two points of its ridge, falling to eaves `h` meters to each side. */
function roof(m, a, b, h, eave, ridge, over = 0.45) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, (a[0] - b[0]) / l], k = (h + over) / h, low = ridge - (ridge - eave) * k, q = (p, e, y) => xyz([p[0] + n[0] * e * h * k, p[1] + n[1] * e * h * k], y);
  s.quad(m, q(a, 1, low), q(b, 1, low), xyz(b, ridge), xyz(a, ridge)); s.quad(m, q(b, -1, low), q(a, -1, low), xyz(a, ridge), xyz(b, ridge));
}
const cross = ([x, y], h, tall) => { const m = "metal #4a4d4d"; s.bar(m, [x, h, -y], [x, h + tall, -y], 0.16); s.bar(m, [x - tall * 0.24, h + tall * 0.68, -y], [x + tall * 0.24, h + tall * 0.68, -y], 0.13); };

// ---------------------------------------------------------------- towers
const T = 8.7, TY = 5.9;
both((m, e) => {
  const c = [m(T), TY];
  // Three square stages, each smaller than the one below.
  const stages = [[4.55, FOOT, 10], [4.4, 10, 23], [4.05, 23, 30.6]];
  for (const [r, y0, y1] of stages) ring(BRICK, ngon(c, r, 4), y0, y1);
  ring(SLATE, ngon(c, 4.75, 4), FOOT, 1.1);
  sides(ngon(c, 4.4, 4)).forEach((f, i) => {
    // Side 0 looks east, 1 to the back, 2 west, 3 to the street. The inner side is hidden below the gable.
    const inner = i === (e > 0 ? 2 : 0), back = i === 1;
    if (!inner) belt(f, -4.4, 4.4, 10, 0.1); if (!inner) belt(f, -4.4, 4.4, 23.1, 0, 0.5);
    if (!inner && !back) window(f, 0, 2.7, 12.2, 20.8, { lights: 3 });
    const t = sides(ngon(c, 4.05, 4))[i];
    window(t, 0, 1.9, 24.3, 28.2, { lights: 2, cross: 0 }); niche(t, -2.05, 0.55, 24.2, 27.4); niche(t, 2.05, 0.55, 24.2, 27.4);
    gable(t, 0, 2.2, 28.3, 31.8, { d0: -0.7, d1: 0.12, steps: 0 });
  });
  // Buttresses at the corners, stepping back and ending in turrets.
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const w = 0.95, at = (r) => [c[0] + i * r, c[1] + j * r];
    for (const [r, h, y0, y1] of [[4.35, 1.35, FOOT, 9.6], [4.2, 1.2, 9.6, 20], [3.95, 1.0, 20, 28.2]]) { ring(BRICK, ngon(at(r), h, 4), y0, y1); g.lathe(SLATE, at(r), 4, [[h + 0.14, y1], [h - 0.25, y1 + 0.75]]); }
    for (const [r, h, y0, y1, n0, n1] of [[4.2, 1.2, 9.6, 20, 13.2, 17.6], [3.95, 1, 20, 28.2, 23.8, 27.4]]) for (const f of sides(ngon(at(r), h, 4))) niche(f, 0, w, n0, n1);
    pin(at(3.95), 0.62, 28.2, 34.4, 0.22); pin(at(3.1), 0.62, 29, 39.4, 0.2); if (!LIGHT) for (const [p, q] of [[3.95, 2.9], [2.9, 3.95]]) pin([c[0] + i * p, c[1] + j * q], 0.3, 28.2, 32.4, 0.3);
  }
  // Eight sides from here up.
  const oct = (m, steps) => g.lathe(m, c, 8, steps), faces = (r) => sides(ngon(c, r, 8));
  oct(BRICK, [[3.75, 30.4], [3.65, 39]]); oct(SLATE, [[3.95, 38.9], [3.95, 39.2], [3.55, 39.8]]);
  faces(3.68).forEach((f, i) => { if (i % 2) return; niche(f, 0, 1.05, 32.2, 36.6); g.face(GLASS, f, g.arched(0, 0.6, 33.4, 35.9, 0.5, 6), 0.1); if (!LIGHT) g.row(WHITE, f, -1.4, 1.4, 0.45, 0.24, 37.6, 38.3, 0, 0.08); });
  oct(BRICK, [[3.45, 39.4], [3.45, 51.2]]);
  faces(3.45).forEach((f) => {
    g.face(RED, f, g.arched(0, 1.75, 40.3, 50.1, 1.5, 8), 0.04); g.face(DARK, f, g.arched(0, 1.4, 40.6, 49.8, 1.2, 8), 0.07);
    if (!LIGHT) for (let y = 41; y < 49; y += 0.62) g.pane("paint #6b6660", f, -0.66, 0.66, y, y + 0.24, 0.1);
    g.slab(BRICK, f, [[-1.43, 50], [1.43, 50], [0, 53.2]], -0.4, 0.08); for (const q of [-1, 1]) { const a = f.at(q * 1.43, 50.1, 0.2), b = f.at(0, 53.4, 0.2), a2 = f.at(q * 1.43, 50.1, -0.4), b2 = f.at(0, 53.4, -0.4); s.quad(GREEN, a, b, b2, a2); s.quad(GREEN, a2, b2, b, a); }
  });
  for (const p of ngon(c, 3.5, 8)) pin(p, 0.27, 39.6, 52.2, 0.12);
  oct(GREEN, [[3.2, 50.6], [2.75, 53], [2.75, 54.9], [3.05, 55.1], [3.05, 55.35], [2.4, 55.5]]);
  if (!LIGHT) { for (const f of faces(3)) { g.block(DARK, f, -1.25, 1.25, 56.2, 56.28, -0.05, 0); for (let u = -1.1; u < 1.2; u += 0.31) g.block(DARK, f, u - 0.02, u + 0.02, 55.35, 56.2, -0.05, 0); } }
  const spire = [[2.35, 55.4], [0.3, 76.2]]; oct(GREEN, [...spire, [0.05, 76.8]]);
  // Ribs with hooks, and the dark slots between them.
  const R = (y) => 2.35 + ((0.3 - 2.35) * (y - 55.4)) / 20.8;
  for (let i = 0; i < 8; i++) { const a = ((i - 0.5) / 8) * 2 * PI, q = (y, k = 1) => [c[0] + (R(y) / cos(PI / 8)) * k * cos(a), y, -(c[1] + (R(y) / cos(PI / 8)) * k * sin(a))]; if (!LIGHT) { s.bar("copper #93bfac", q(55.4), q(76.2), 0.2); for (let y = 57; y < 75.5; y += 1.35) { const p = q(y), o = [p[0] + 0.42 * cos(a), y + 0.22, p[2] - 0.42 * sin(a)]; s.bar("copper #93bfac", p, o, 0.17); } } }
  faces(1).forEach((_, i) => { const a = (i / 8) * 2 * PI, dir = [cos(a), sin(a)], t = [-sin(a), cos(a)], p = (y, u) => { const r = R(y) + 0.03; return [c[0] + dir[0] * r + t[0] * u, y, -(c[1] + dir[1] * r + t[1] * u)]; }; for (let y = 56.6; y < 74; y += 1.35) { const w = R(y) * 0.25, z = y + 0.85; s.quad(DEEP, p(y, -w), p(y, w), p(z, w * 0.9), p(z, -w * 0.9)); } });
  g.turned("gold #b9974a", ...c, [[0.05, 76.5], [0.3, 76.9], [0.05, 77.3]], 8); cross(c, 76.8, 3);
});

// ---------------------------------------------------------------- the front between the towers, with its doors
{
  const f = south(rect(-4.4, 4.4, 1.7, 9)); ring(BRICK, rect(-4.4, 4.4, 1.7, 10), FOOT, 23.2); belt(f, -3.2, 3.2, 10.2, 0); belt(f, -3.6, 3.6, 23.1, 0, 0.5);
  for (const u of [-1.75, 0, 1.75]) window(f, u, 1.25, 17.3, 20.8, { cross: 0, lights: 2, rise: 0.75 });
  niches(f, -3, 3, 11, 0.32, 15.4, 16.5); for (const u of [-3.1, 3.1]) niche(f, u, 0.65, 11.2, 14.8);
  if (!LIGHT) { g.hoop(RED, f, [0, 12.9], [[1.65, 0.05], [1.35, 0.12]], 24); g.hoop(BAR, f, [0, 12.9], [[1.35, 0.1], [1.2, 0.16]], 24); } g.face(GLASS, f, Array.from({ length: 20 }, (_, i) => [1.25 * cos((i / 20) * 2 * PI), 12.9 + 1.25 * sin((i / 20) * 2 * PI)]), 0.08);
  if (!LIGHT) for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; g.hoop(BAR, f, [0.72 * cos(a), 12.9 + 0.72 * sin(a)], [[0.42, 0.13], [0.33, 0.13]], 10); }
  // The gable over the middle, with its three tall windows
  const h = south(rect(-4.6, 4.6, 2.1, 3)); g.block(BRICK, h, -4.6, 4.6, 23.1, 26.2, -1, 0); niches(h, -3.9, 3.9, 7, 0.55, 23.7, 25.4); gable(h, 0, 4.6, 26, 34.2, { steps: 3, d0: -0.9 });
  window(h, 0, 1, 26.6, 31.4, { cross: 0, rise: 1 }); for (const u of [-1.8, 1.8]) window(h, u, 0.8, 26.6, 29.2, { cross: 0, rise: 0.8 }); if (!LIGHT) for (let i = 0; i < 7; i++) for (const e of [-1, 1]) { const y = 27.4 + i * 0.9; g.block(WHITE, h, e * (4.05 - i * 0.5) - 0.12, e * (4.05 - i * 0.5) + 0.12, y - 0.9, y - 0.3, 0, 0.06); } cross([0, 2.5], 36, 1.9);
}
/** A door in a deep pointed arch under a steep gable. */
function portal(x, w, tall, y1, out) {
  const y = 1.45 - out, p = rect(x - w, x + w, y, 3), f = south(p), rise = tall * 0.38, half = w * 0.62;
  g.wall(BRICK, f, -w, w, FOOT, tall + 0.6, 0, [{ u0: -half, u1: half, y0: 0.3, y1: tall, deep: 1.1, arch: true, rise, side: RED }]);
  for (const q of [1, 3]) { const k = sides(p)[q]; g.pane(BRICK, k, -k.long / 2, k.long / 2, FOOT, tall + 0.6, 0); }
  if (!LIGHT) for (let i = 1; i < 4; i++) { const k = half - i * 0.16, d = -0.28 * i; g.wall(RED, f, -half, half, 0.3, tall, d, [{ u0: -k, u1: k, y0: 0.3, y1: tall - i * 0.2, deep: 0.28, arch: true, rise: rise - i * 0.1, side: BRICK }].map((h) => ({ ...h }))); }
  const k = half - 0.45; g.face("paint #6f8f86", f, g.arched(0, k * 2, 0.3, tall - 0.6, rise - 0.3, 8), -1.05); g.block(DOOR, f, -k * 0.72, k * 0.72, 0.3, tall - rise - 0.7, -1.04, -0.9); g.block(BAR, f, -k, k, tall - rise - 0.75, tall - rise - 0.5, -1.04, -0.86);
  g.slab(BRICK, f, [[-w, tall + 0.5], [w, tall + 0.5], [0, y1]], -1.4, 0.05);
  for (const e of [-1, 1]) { const a = f.at(e * (w + 0.15), tall + 0.3, 0.25), b = f.at(0, y1 + 0.2, 0.25), c = f.at(0, y1 + 0.2, -1.5), d = f.at(e * (w + 0.15), tall + 0.3, -1.5); s.quad(SLATE, a, b, c, d); s.quad(SLATE, d, c, b, a); pin([x + e * w, y + 0.2], 0.3, tall - 0.8, tall + 1.9, 0.35); }
  g.hoop(BAR, f, [0, (tall + y1) / 2 + 0.1], [[w * 0.26, 0.12], [w * 0.2, 0.12]], 16); g.face(GLASS, f, Array.from({ length: 14 }, (_, i) => [w * 0.21 * cos((i / 14) * 2 * PI), (tall + y1) / 2 + 0.1 + w * 0.21 * sin((i / 14) * 2 * PI)]), 0.09); pin([x, y + 0.2], 0.24, y1 - 0.4, y1 + 1, 0.5);
}
portal(0, 3.15, 7.9, 13.2, 1.5); portal(-T, 2.05, 5.9, 10.4, 1.1); portal(T, 2.05, 5.9, 10.4, 1.1);
for (const [d, y] of [[0.4, 0.1], [0, 0.3]]) ring("stone #9c968a", rect(-13.4, 13.4, -1.3 - d * 2, 3), FOOT, y);

// ---------------------------------------------------------------- nave, transept and choir
const N = 6.5, EAVE = 24, RIDGE = 32.6, HW = 13.6;
ring(BRICK, rect(-N, N, 9, 62), FOOT, EAVE - 0.05); roof(ROOF, [0, 10], [0, 62], N, EAVE, RIDGE);
ring(BRICK, rect(-19.6, 19.2, 34.7, 47.1), FOOT, EAVE - 0.35); roof(ROOF, [-19.2, 40.9], [18.8, 40.9], 6.2, EAVE - 0.3, RIDGE);
both((m, e) => {
  const side = (x, y0, y1) => sides(rect(min(m(x), 0), max(m(x), 0), y0, y1))[e > 0 ? 1 : 3], along = (f, y0, y1, y) => (e > 0 ? y - (y0 + y1) / 2 : (y0 + y1) / 2 - y);
  // Aisles with their lean-to roofs
  const lean = (x0, x1, y0, y1, low, high) => { const p = span(m, x0, x1, y0, y1); ring(BRICK, p, FOOT, low); const q = (x, y, h) => xyz([m(x), y], h), a = [q(x0, y0, high), q(x0, y1, high), q(x1 + 0.35, y1, low - 0.05), q(x1 + 0.35, y0, low - 0.05)]; s.quad(ROOF, ...(e > 0 ? [...a].reverse() : a)); for (const y of [y0, y1]) { const t = [q(x0, y, low), q(x1, y, low), q(x0, y, high)]; s.tri(BRICK, ...t); s.tri(BRICK, ...t.reverse()); } };
  lean(N, HW, 10, 34.8, 11.2, 14); lean(N, HW, 47, 52.4, 11.2, 14);
  const aisle = side(HW, 10, 34.8), high = side(N, 10, 34.8), choir = side(N, 47, 62);
  for (const y of [15, 20.9, 26.9, 32.3]) { window(aisle, along(aisle, 10, 34.8, y), 2.1, 3.6, 9.2, { lights: 2 }); window(high, along(high, 10, 34.8, y), 2.5, 16, 22, { lights: 3, cross: 2 }); }
  belt(aisle, -12.4, 12.4, 10.9, 0, 0.35); belt(high, -12.4, 12.4, 23.7, 0, 0.35); belt(choir, -7.5, 7.5, 23.7, 0, 0.35); window(choir, along(choir, 47, 62, 50), 2.3, 16, 22, { cross: 2 }); window(choir, along(choir, 47, 62, 56.5), 2.3, 16, 22, { cross: 2 });
  // Flying buttresses: a pier at the wall of the aisle and a sloping arch to the nave
  for (const y of [12, 18, 24, 30, 52.4]) {
    const far = y > 40 ? 13.6 : HW + 0.2; g.buttress(BRICK, SLATE, aisle, y > 40 ? 0 : along(aisle, 10, 34.8, y), y > 40 ? 0.01 : 1.05, FOOT, [[6, 1.25], [11, 0.8]]);
    ring(BRICK, span(m, far - 1.5, far, y - 0.5, y + 0.5), 10, 15.2); pin([m(far - 0.6), y], 0.42, 15, 18.6, 0.35); niche(sides(span(m, far - 1.5, far, y - 0.5, y + 0.5))[e > 0 ? 1 : 3], 0, 0.5, 11.6, 14.6);
    const A = (x, h, k) => xyz([m(x), y + k * 0.38], h), top = [[far - 1, 15.6], [N, 19.4]], n = 6, under = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [far - 1.4 - t * (far - 1.4 - N), 12.6 + 5.2 * sin((t * PI) / 2)]; });
    for (let i = 0; i < n; i++) { const [x0, h0] = under[i], [x1, h1] = under[i + 1], up = (x) => 15.6 + ((far - 1 - x) / (far - 1 - N)) * 3.8; for (const k of [-1, 1]) { const q = [A(x0, h0, k), A(x1, h1, k), A(x1, up(x1), k), A(x0, up(x0), k)]; s.quad(BRICK, ...q); s.quad(BRICK, ...[...q].reverse()); } const b = [A(x0, h0, -1), A(x0, h0, 1), A(x1, h1, 1), A(x1, h1, -1)]; s.quad(RED, ...b); s.quad(RED, ...[...b].reverse()); }
    const t = [A(top[0][0], top[0][1] + 0.06, -1.2), A(top[1][0], top[1][1] + 0.06, -1.2), A(top[1][0], top[1][1] + 0.06, 1.2), A(top[0][0], top[0][1] + 0.06, 1.2)]; s.quad(GREEN, ...t); s.quad(GREEN, ...t.reverse());
    if (y < 34) { const f = high, u = along(high, 10, 34.8, y); g.block(BRICK, f, u - 0.45, u + 0.45, 14, 24.4, 0, 0.4); niche(f, u, 0.5, 20, 23, 0.4); const p = f.at(u, 0, 0.2); pin([p[0], -p[2]], 0.4, 23.6, 27.4, 0.35); }
  }
  // The arm of the transept: a great window, white niches and a stepped gable
  const X = e > 0 ? 19.2 : 19.6, end = side(X, 34.7, 47.1); gable(end, 0, 6.3, EAVE - 0.4, 33, { steps: 4, d0: -0.7, d1: 0.05 }); belt(end, -5.6, 5.6, 23.2, 0.05); belt(end, -5.6, 5.6, 10.6, 0);
  window(end, -2.75, 2.8, 12.6, 21.4, { lights: 3 }); window(end, 2.75, 2.8, 12.6, 21.4, { lights: 3 }); window(end, -2.75, 1.7, 4, 8.2); window(end, 2.75, 1.7, 4, 8.2);
  window(end, 0, 1.5, 25.2, 29.4, { d: 0.05, cross: 0 }); for (const u of [-2.4, 2.4]) niche(end, u, 0.8, 24.9, 27.6, 0.05); for (const u of [-3.9, 3.9]) niche(end, u, 0.6, 24.5, 25.8, 0.05);
  for (const u of [-5.9, 0, 5.9]) { g.buttress(BRICK, SLATE, end, u, 1.3, FOOT, [[8, 1.3], [16, 1], [22.4, 0.6]]); niche(end, u, 0.6, 9, 12.6, 1); }
  for (const y of [34.7, 47.1]) for (const u of [N + 4, X - 2.6]) { const f = sides(span(m, N, X, 34.7, 47.1))[y < 40 ? 0 : 2], q = (m(u) - (m(N) + m(X)) / 2) * (y < 40 ? 1 : -1); window(f, q, 1.9, 15.6, 21.6, { cross: 2 }); } for (const i of [0, 2]) { const f = sides(span(m, N, X, 34.7, 47.1))[i]; belt(f, -f.long / 2, f.long / 2, 23.3, 0, 0.3); }
  // Sacristy or chapel beside the choir, with a gable to the side and one to the back
  const Z = 19.4, box = span(m, N, Z, 52.2, 65); ring(BRICK, box, FOOT, 11.4); roof(ROOF, [m(N), 58.6], [m(Z - 0.2), 58.6], 6.4, 11.4, 15.1, 0.3); roof(ROOF, [m(16), 58.6], [m(16), 65], 3.2, 11.4, 15.1, 0.3);
  const w = sides(box)[e > 0 ? 1 : 3], b = sides(box)[2], bu = -(m(16) - (m(N) + m(Z)) / 2); gable(w, 0, 6.4, 11.4, 15.8, { steps: 2 }); gable(b, bu, 3.2, 11.4, 15.8, { steps: 1 }); belt(w, -6.2, 6.2, 10.8, 0, 0.3); belt(b, -b.long / 2, b.long / 2, 10.8, 0, 0.3);
  for (const u of [-3.6, 0, 3.6]) window(w, u, 1.5, 4, 8.8); window(b, bu, 1.7, 4, 9); window(b, bu + 5 * e, 1.3, 4.4, 8.4); for (const u of [-6, -1.8, 1.8, 6]) g.buttress(BRICK, SLATE, w, u, 0.9, FOOT, [[5, 1], [9.4, 0.6]]); niches(w, -3, 3, 5, 0.5, 11.9, 13.4);
  // Stair turrets at the start of the apse
  const c = [m(6.7), 62.3]; g.lathe(BRICK, c, 8, [[1.35, FOOT], [1.35, 27.6]]); g.lathe(WHITE, c, 8, [[1.42, 24.6], [1.42, 25.2]]); g.lathe(SLATE, c, 8, [[1.6, 27.5], [1.6, 27.8], [0.06, 34.6]]); for (const f of sides(ngon(c, 1.35, 8))) niche(f, 0, 0.42, 25.6, 27); cross(c, 34.4, 1.2);
});
{
  // Apse, and the low passage around it
  const apse = [[-N, 62], [N, 62], [N, 63], [3.4, 68.6], [-3.4, 68.6], [-N, 63]].map(([x, y]) => [x, y]), low = [[-N, 62], [N, 62], [8.2, 65], [6.9, 69], [3.3, 71.8], [-3.3, 71.8], [-6.9, 69], [-8.2, 65]];
  ring(BRICK, apse, FOOT, EAVE - 0.05); const top = [0, 61.95], a = apse.map(([x, y]) => [x * 1.07, y > 62 ? y + 0.4 : 61.95]); for (let i = 1; i < 5; i++) s.tri(ROOF, xyz(a[i], EAVE - 0.6), xyz(a[i + 1], EAVE - 0.6), xyz(top, RIDGE));
  ring(BRICK, low, FOOT, 8.4); const inner = apse.map(([x, y]) => [x, y]); for (const [p, q, r, t] of [[1, 2, 1, 2], [2, 3, 2, 2], [3, 4, 2, 3], [4, 5, 3, 4], [5, 6, 4, 5], [6, 7, 5, 5], [7, 0, 5, 0]]) s.quad(ROOF, xyz(low[p], 8.5), xyz(low[q], 8.5), xyz(inner[t], 11.6), xyz(inner[r], 11.6));
  sides(apse).forEach((f, i) => { if (i < 2 || i > 4) return; window(f, 0, 2.2, 13.4, 21.8, { cross: 2 }); belt(f, -f.long / 2, f.long / 2, 23.6, 0, 0.3); for (const u of [-1, 1]) g.buttress(BRICK, SLATE, f, u * (f.long / 2 - 0.35), 0.7, 9, [[16, 1], [22, 0.6]]); });
  sides(low).forEach((f, i) => { if (!i) return; window(f, 0, 1.2, 3.4, 6.8); belt(f, -f.long / 2, f.long / 2, 8, 0, 0.3); g.buttress(BRICK, SLATE, f, f.long / 2 - 0.3, 0.7, FOOT, [[4, 0.9], [7.2, 0.5]]); });
}
// The small angled porch on the south side
{ const p = [[13.6, 30.2], [18.2, 31], [19, 34.8], [13.6, 34.8]]; ring(BRICK, p, FOOT, 6); p.forEach((a, i) => { const b = p[(i + 1) % 4]; s.tri(ROOF, xyz(a, 6), xyz(b, 6), xyz([16, 33], 8.6)); }); const f = sides(p)[0]; g.face(RED, f, g.arched(0, 2.2, 0, 4.4, 1.6, 8), 0.05); g.face(DOOR, f, g.arched(0, 1.6, 0, 3.9, 1.3, 8), 0.1); }
// The slender bell turret over the crossing
{
  const c = [-0.1, 41.2]; g.lathe(SLATE, c, 8, [[2.1, 30.5], [1.75, 34.2], [1.9, 34.5], [1.45, 35.2]]); g.lathe("metal #4c4642", c, 8, [[1.35, 35], [1.3, 39.6], [1.6, 39.9], [1.5, 40.3], [1.05, 40.8], [0.95, 42.6], [1.2, 42.9]]); g.lathe("gold #b9974a", c, 8, [[1.2, 42.9], [1.2, 43.2], [0.8, 43.4]]); g.lathe(SLATE, c, 8, [[0.8, 43.3], [0.12, 50.8]]); g.turned("gold #b9974a", ...c, [[0.05, 50.6], [0.32, 51.1], [0.05, 51.6]], 8); cross(c, 51.4, 2.6);
  for (const f of sides(ngon(c, 1.33, 8))) g.face("paint #22211f", f, g.arched(0, 0.6, 35.7, 39, 0.5, 6), 0.03);
}

// The model hangs on a spot in the middle of the church. The front looks a little south of west.
const O = [1325.3, 1340.7], R = [-0.5378, -0.843], MID = [O[0] + R[0] * 13.9 + 0.843 * 36, O[1] + R[1] * 13.9 - 0.5378 * 36];
if (process.argv[2] === "--at") console.log(`${(52.24 + MID[1] / 111320).toFixed(6)}, ${(21.011 + MID[0] / (111320 * cos((52.24 * PI) / 180))).toFixed(6)}`);
else { g.place(0, -36, (Math.atan2(R[1], R[0]) * 180) / PI); writeFileSync(process.argv[2], g.save()); let n = 0, high = 0; for (const p of s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); } console.log(`${n} triangles, ${high.toFixed(1)} m tall`); }

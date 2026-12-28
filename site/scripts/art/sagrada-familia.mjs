// Draws the Sagrada Família as it stands at the end of 2026, with its fourteen finished towers.
//   node site/scripts/art/sagrada-familia.mjs .cache/sagrada-familia.glb
// The spots of the towers and the plan come from OpenStreetMap. The heights come from the basilica: 172.5 m for Jesus, 138 m for Mary, 135 m for the Evangelists, and 98.5 to 112 m for the bell towers.
// The profiles, openings, gables and pinnacles are estimates, drawn without photos to compare, and the statues are left out.
import { writeFileSync } from "node:fs";
import { along, glb, mix, shape } from "./tools.mjs";

const { PI, cos, sin, sqrt, max, min, round, abs } = Math, s = shape(), H = Math.SQRT1_2;
/** Meters from the crossing: `u` runs along the nave to the southeast, `v` toward the Nativity façade in the northeast. */
const P = (u, v, y) => [(u + v) * H, y, (u - v) * H];
const NEW = "stone #d9ccb3", WARM = "stone #cbb592", OLD = "stone #a98f6d", DARK = "paint #4a4036", GLASS = "glass #5d7386", WHITE = "paint #f1eee4", GOLD = "gold #d3a03a", RED = "paint #b0432f", GREEN = "paint #54784a", GLOW = "lamp #fff1cc";

const ring = (u, v, r, y, n, { flute = 0, turn = 0 } = {}) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI + turn, q = r * (flute && i % 2 ? 1 - flute : 1); return P(u + q * cos(a), v + q * sin(a), y); });
/** A round body from [height, radius] pairs. */
const turned = (m, u, v, list, n = 16, o) => s.skin(m, list.map(([y, r]) => ring(u, v, max(r, 0.02), y, n, o)), { base: true });
const fine = (list, step) => { const out = []; for (let y = list[0][0]; y < list.at(-1)[0] - step / 2; y += step) out.push([y, along(list, y)]); return [...out, list.at(-1)]; };
const ball = (m, u, v, y, r, n = 8) => turned(m, u, v, [-1, -0.7, 0, 0.7, 1].map((k) => [y + k * r, r * sqrt(max(0, 1 - k * k)) + 0.02]), n);
const block = (m, u0, v0, u1, v1, y0, y1) => s.skin(m, [y0, y1].map((y) => [P(u0, v0, y), P(u1, v0, y), P(u1, v1, y), P(u0, v1, y)]), { base: true });
/** Openings around a body. `form` is "slot" or "peak". They lie just outside its skin. */
function openings(m, u, v, profile, { from, to, step, tall, wide, n, turn = 0, form = "slot", deep = 0, stagger = false }) {
  for (let y = from, row = 0; y + tall <= to; y += step, row++) for (let i = 0; i < n; i++) {
    const a = ((i + (stagger && row % 2 ? 0.5 : 0)) / n) * 2 * PI + turn, at = (side, h) => { const r = along(profile, h) * (1 - deep) + 0.06; return P(u + r * cos(a) - side * sin(a), v + r * sin(a) + side * cos(a), h); }, w = min(wide, along(profile, y) * 0.9) / 2;
    if (form === "peak") s.tri(m, at(-w, y), at(w, y), at(0, y + tall));
    else { s.quad(m, at(-w, y), at(w, y), at(w, y + tall * 0.75), at(-w, y + tall * 0.75)); s.tri(m, at(-w, y + tall * 0.75), at(w, y + tall * 0.75), at(0, y + tall)); }
  }
}

/** A bell tower of an apostle: a fluted sugarloaf with rows of slots, and a bright mosaic pinnacle. */
function apostle(u, v, h, stone) {
  const top = h - 23, k = top / 75, body = [[0, 4.3], [22 * k, 4.2], [42 * k, 3.9], [55 * k, 3.4], [66 * k, 2.6], [top, 1.6]];
  turned(stone, u, v, fine(body, 2.5), 24, { flute: 0.085 });
  openings(DARK, u, v, body, { from: 30, to: top - 1, step: 2.05, tall: 1.55, wide: 0.72, n: 12, turn: PI / 12, deep: 0.085 });
  turned(WARM, u, v, [[top, 1.6], [top + 1, 2], [top + 1.6, 1.5], [top + 5, 1.25]], 12);
  turned(RED, u, v, [[top + 5, 1.25], [top + 10, 0.95]], 6);
  turned(GOLD, u, v, [[top + 10, 0.95], [top + 14.2, 0.8]], 6);
  turned(WHITE, u, v, [[top + 14.2, 0.8], [top + 15, 1.5], [top + 15.6, 1.1]], 8);
  // The mitre: a folded shield with a ring of white balls.
  for (const t of [0, PI / 2]) { const e = (q, y) => P(u + q * cos(t + PI / 4), v + q * sin(t + PI / 4), y), a = top + 15.6; for (const f of [0, 1]) { const list = [e(-0.5, a), e(0.5, a), e(1.75, a + 3.4), e(0, a + 6.2), e(-1.75, a + 3.4)]; if (f) list.reverse(); for (let i = 1; i < 4; i++) s.tri(f ? GOLD : RED, list[0], list[i], list[i + 1]); } }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; ball(WHITE, u + 1.5 * cos(a), v + 1.5 * sin(a), top + 19.2, 0.32, 6); }
  turned(GOLD, u, v, [[top + 15.6, 0.7], [top + 21.6, 0.5], [h, 0.05]], 6);
}

/** A lantern over the middle: tall faceted panels with rows of three-cornered windows. */
function lantern(u, v, body, n, rows) {
  turned(NEW, u, v, fine(body, 3), n * 2, { flute: 0.05 });
  const y0 = body[0][0], y1 = body.at(-1)[0];
  openings(GLASS, u, v, body, { from: y0 + 2, to: y1 - 1, step: rows, tall: rows * 0.78, wide: 1.7, n, form: "peak" });
  openings(DARK, u, v, body, { from: y0 + 2 + rows / 2, to: y1 - 1, step: rows, tall: rows * 0.5, wide: 0.8, n, turn: PI / n, form: "peak", deep: 0.05 });
}
const R = 9.4;
for (const [i, j] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
  const u = i * R, v = j * R, body = [[42, 4.9], [60, 4.6], [85, 3.9], [105, 2.9], [119, 1.8]];
  lantern(u, v, body, 8, 4.6);
  // A winged figure in white, as large as the basilica says, without the sculptor's own forms.
  turned(WHITE, u, v, [[119, 1.8], [120, 2.3], [121, 1.7], [126.5, 1.1]], 8);
  turned(GLOW, u, v, [[126.5, 1.1], [127.2, 1.5], [127.8, 1]], 8);
  turned(WHITE, u, v, [[127.8, 0.8], [131, 1.2], [133.5, 0.8], [135, 0.1]], 8);
  for (const k of [-1, 1]) for (const f of [0, 1]) { const e = (q, y, d = 0) => P(u + k * q * H * i - d * H, v - k * q * H * j - d * H, y), list = [e(0.4, 129), e(2.1, 130.5), e(3.1, 134.6), e(1.2, 133.2)]; if (f) list.reverse(); s.quad(WHITE, ...list); }
}
{
  // Mary, over the apse.
  const u = -23.4, v = -0.4, body = [[38, 7], [60, 6.3], [80, 5.2], [100, 3.9], [113, 2.7]];
  lantern(u, v, body, 10, 5.2);
  turned(WHITE, u, v, [[113, 2.7], [114, 3.2], [115, 2.5], [122, 1.5]], 12);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, p = (r, y) => P(u + r * cos(a), v + r * sin(a), y); s.bar(WHITE, p(2.7, 113.5), p(2.9, 120), 0.18); s.bar(GOLD, p(2.9, 120), p(2.2, 121.5), 0.16); }
  turned("paint #a9c6d6", u, v, [[122, 1.5], [130.5, 0.55]], 8);
  // Her star has twelve points and is 7.5 m across.
  for (const d of [[1, 0, 0], [0, 1, 0], [0, 0, 1], [H, H, 0], [H, -H, 0], [0, H, H], [0, H, -H]]) for (const k of [-1, 1]) { const c = P(u, v, 134.25), t = c.map((q, i) => q + d[i] * k * 3.75), a = abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]], g = [a, b, a.map((q) => -q), b.map((q) => -q)].map((w) => c.map((q, i) => q + w[i] * 0.75)); for (let i = 0; i < 4; i++) { s.tri(GLOW, t, g[i], g[(i + 1) % 4]); s.tri(GLOW, t, g[(i + 1) % 4], g[i]); } }
}
{
  // Jesus: panels up to 142.5 m, a pinnacle of 12.5 m, and the cross of four arms, 17 m tall and 13.5 m wide.
  const body = [[42, 9.6], [62, 9.2], [90, 7.9], [118, 6.1], [142.5, 4.3]];
  lantern(0, 0, body, 12, 5.95);
  turned(WHITE, 0, 0, [[142.5, 4.3], [143.6, 5], [144.6, 4.2], [147, 3.6]], 12);
  turned(GOLD, 0, 0, [[147, 3.6], [147.8, 3.8], [148.4, 3.3]], 12);
  turned(WHITE, 0, 0, [[148.4, 3.3], [155.5, 1.7]], 12);
  const mid = 163.25, arm = (dir, long) => {
    const [a, b] = dir[1] ? [[1, 0, 0], [0, 0, 1]] : [[0, 1, 0], [dir[2], 0, -dir[0]]], c = [0, mid, 0];
    // Each arm swells toward its end and turns by an eighth, as Gaudí's double twist does.
    const cut = [[0.6, 1.15, 0], [2.4, 1.3, 0.2], [0.72 * long, 1.9, 0.55], [0.93 * long, 2.05, 0.75], [long, 1.35, 0.8]].map(([d, r, t]) => Array.from({ length: 8 }, (_, i) => { const e = (i / 8) * 2 * PI + t; return c.map((q, k) => q + dir[k] * d + (a[k] * cos(e) + b[k] * sin(e)) * r); }));
    const out = (dir[0] * (a[1] * b[2] - a[2] * b[1]) + dir[1] * (a[2] * b[0] - a[0] * b[2]) + dir[2] * (a[0] * b[1] - a[1] * b[0])) > 0;
    for (let i = 0; i + 1 < cut.length; i++) for (let k = 0; k < 8; k++) { const n = (k + 1) % 8, q = [cut[i][k], cut[i][n], cut[i + 1][n], cut[i + 1][k]]; if (!out) q.reverse(); s.quad(i === 2 ? GLOW : k % 2 ? "glass #b9c9cf" : WHITE, ...q); }
    const e = cut.at(-1); for (let k = 1; k < 7; k++) s.tri(GLOW, ...(out ? [e[0], e[k], e[k + 1]] : [e[0], e[k + 1], e[k]]));
  };
  arm([0, 1, 0], 172.5 - mid); arm([0, -1, 0], mid - 155.5);
  for (const [i, j] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) arm([i * H, 0, j * H], 6.75);
}

for (const [u, v, h] of [[15.3, 34.4, 98.5], [8, 34, 107.5], [-7.4, 33.8, 107.5], [-14.9, 34.3, 98.5]]) apostle(u, v, h, OLD);
for (const [u, v, h] of [[-14.2, -36.6, 102], [-7.1, -36.5, 112], [7, -35.9, 112], [14.3, -35.8, 102]]) apostle(u, v, h, WARM);

/** A pointed gable: a wall whose top runs to a point, with a tall window and fruit in mosaic on its tip. `out` is the way it faces. */
function gable(m, [u, v], out, wide, y0, y1, peak, { fruit = null, window = true, thick = 0.8 } = {}) {
  const l = Math.hypot(...out), n = out.map((q) => q / l), a = [-n[1], n[0]], at = (q, y, d = 0) => P(u + a[0] * q + n[0] * d, v + a[1] * q + n[1] * d, y), w = wide / 2, front = [[-w, y0], [w, y0], [w, y1], [0, peak], [-w, y1]];
  const flat = (mat, list, d, back) => { for (let i = 1; i + 1 < list.length; i++) { const t = [list[0], list[i], list[i + 1]].map(([q, y]) => at(q, y, d)); s.tri(mat, ...(back ? t.reverse() : t)); } };
  flat(m, front, thick / 2); flat(m, front, -thick / 2, true);
  front.forEach((p, i) => { const q = front[(i + 1) % front.length]; s.quad(m, at(...p, thick / 2), at(...p, -thick / 2), at(...q, -thick / 2), at(...q, thick / 2)); });
  if (window) { const k = w * 0.62, b = y0 + (y1 - y0) * 0.16, t = y1 - 0.4; flat(GLASS, [[-k, b], [k, b], [k, t - k], [0, t + k * 0.4], [-k, t - k]], thick / 2 + 0.05); for (const q of [-k / 3, k / 3]) flat(m, [[q - 0.12, b], [q + 0.12, b], [q + 0.12, t - k * 0.6], [q - 0.12, t - k * 0.6]], thick / 2 + 0.12); }
  if (fruit) { const c = [u, v]; turned(m, ...c, [[peak - 1, 0.7], [peak + 1.4, 0.45]], 6); ball(fruit, ...c, peak + 2.4, 1.15, 8); ball(fruit, u + a[0] * 0.8, v + a[1] * 0.8, peak + 1.7, 0.7, 6); ball(fruit, u - a[0] * 0.8, v - a[1] * 0.8, peak + 1.7, 0.7, 6); }
}
const FRUIT = [RED, GOLD, GREEN, "paint #7a4a78", "paint #d9843a"];

// The nave: a tall middle and lower aisles on both sides, seven and a half meters to a bay.
block(NEW, 9, -21.5, 50, 21.5, 0, 30); block(NEW, 9, -8, 50, 8, 30, 46);
for (const k of [-1, 1]) for (let i = 0; i < 5; i++) {
  const u = 14 + i * 7.5;
  gable(NEW, [u, k * 21.7], [0, k], 7, 3, 28, 34, { fruit: FRUIT[(i + (k > 0 ? 2 : 0)) % 5] });
  gable(NEW, [u, k * 8.2], [0, k], 7, 30, 45, 51, { fruit: FRUIT[(i + 1 + (k > 0 ? 2 : 0)) % 5] });
  for (const e of [-1, 1]) turned(NEW, u + e * 3.75, k * 21.7, [[0, 0.9], [30, 0.7], [36, 0.1]], 6);
}
s.quad(WARM, P(9, -8, 46.02), P(50, -8, 46.02), P(50, 0, 50), P(9, 0, 50)); s.quad(WARM, P(9, 0, 50), P(50, 0, 50), P(50, 8, 46.02), P(9, 8, 46.02));
// The front of the Glory façade isn't built yet, so only its plain wall and porch stand.
block("concrete #bfb7a8", 50, -23, 55, 23, 0, 24); block("concrete #c8c0b1", 50, -9, 53, 9, 24, 44);
for (const v of [-18, -12, -6, 0, 6, 12, 18]) gable("concrete #c8c0b1", [55.1, v], [1, 0], 4.6, 1, 14, 17);
// The transept, and the floor under the lanterns.
block(NEW, -15, -30, 15, 30, 0, 44); block(NEW, -15.5, -15.5, 15.5, 15.5, 44, 52);
turned(NEW, 0, 0, [[50, 15.5], [58, 11.5], [64, 9.3]], 12);
for (const k of [-1, 1]) for (const u of [-11, 11]) for (const v of [17.5, 24.5]) gable(NEW, [u > 0 ? 15.2 : -15.2, k * v], [u, 0], 6.4, 30, 42, 48, { fruit: FRUIT[(v > 20 ? 1 : 3)] });
// The apse, a half circle of chapels with gables, stepping up to Mary's tower.
{
  const half = (r, y0, y1, c = -20) => { const list = Array.from({ length: 13 }, (_, i) => { const a = PI / 2 + (i / 12) * PI; return [c + r * cos(a), r * sin(a)]; }); list.push([-14, -r], [-14, r]); s.skin(NEW, [y0, y1].map((y) => list.map(([u, v]) => P(u, v, y)))); };
  half(20.5, 0, 24); half(16, 24, 40); half(9, 40, 47);
  for (let i = 0; i < 9; i++) { const a = PI / 2 + ((i + 0.5) / 9) * PI, d = [cos(a), sin(a)]; gable(OLD, [-20 + 20.8 * d[0], 20.8 * d[1]], d, 6.2, 2, 21, 28, { thick: 1 }); gable(NEW, [-20 + 16.3 * d[0], 16.3 * d[1]], d, 5, 24, 37, 43); }
  for (let i = 0; i <= 9; i++) { const a = PI / 2 + (i / 9) * PI; turned(OLD, -20 + 21.6 * cos(a), 21.6 * sin(a), [[0, 1.2], [26, 0.9], [37, 0.5], [41, 0.9], [44, 0.05]], 8); }
}
// The Nativity façade: three deep porches under a heap of carved stone, and the green cypress with its white doves.
for (const [u, wide, h, peak] of [[0, 13, 28, 45], [-11.2, 8, 20, 34], [11.2, 8, 20, 34]]) {
  for (const [d, q] of [[36.5, 1], [35.2, 1.12], [33.8, 1.24]]) gable(OLD, [u, d], [0, 1], wide * q, 0, h * q, peak * (0.7 + q * 0.3), { window: false, thick: 1.6 });
  const at = (x, y) => P(u - x, 37.4, y), w = wide * 0.3, t = h * 0.62; s.quad(DARK, at(-w, 0), at(w, 0), at(w, t), at(-w, t)); s.tri(DARK, at(-w, t), at(w, t), at(0, t + w * 1.8));
  for (let i = 0; i < 9; i++) { const k = i / 8 - 0.5, y = mix(peak, h * 0.8, abs(k) * 2); turned(OLD, u + k * wide * 0.95, 37 + (i % 2) * 0.5, [[y * 0.55, 0.9], [y * 0.85, 0.65], [y + 1.5, 0.05]], 6); }
}
turned(OLD, 0, 35, [[44, 2.4], [50, 1.5]], 8); turned(GREEN, 0, 35, [[50, 1.2], [52.5, 2.1], [57, 1.7], [63, 0.1]], 10); for (let i = 0; i < 9; i++) ball(WHITE, 1.7 * cos(i * 2.4), 35 + 1.7 * sin(i * 2.4), 51.6 + i * 0.85, 0.3, 5); turned(RED, 0, 35, [[63, 0.3], [65, 0.3]], 4);
// The Passion façade: six leaning pillars like bones hold a porch, and a row of thin columns carries the gable above.
block(WARM, -16, -35, 16, -31, 0, 38);
for (const u of [-13.5, -8.4, -3.2, 3.2, 8.4, 13.5]) { const a = P(u * 1.16, -43.5, 0), b = P(u * 0.86, -38.8, 19); for (const [t0, t1, w] of [[0, 0.12, 2], [0.1, 0.9, 1.3], [0.88, 1, 2.1]]) s.bar(WARM, a.map((q, i) => mix(q, b[i], t0)), a.map((q, i) => mix(q, b[i], t1)), w); }
{ const roof = (u, d, y) => P(u, d, y); for (const k of [-1, 1]) { const q = [roof(k * 17, -34.5, 20), roof(k * 17, -42.5, 18.5), roof(0, -43.5, 25), roof(0, -34.5, 27)]; if (k > 0) q.reverse(); s.quad(WARM, ...q); s.quad(WARM, ...[...q].reverse().map(([x, y, z]) => [x, y - 1.2, z])); const e = [roof(k * 17, -42.5, 17.3), roof(0, -43.5, 23.8), roof(0, -43.5, 25), roof(k * 17, -42.5, 18.5)]; if (k > 0) e.reverse(); s.quad(WARM, ...e); } }
for (let i = -8; i <= 8; i++) { const u = i * 1.75, y = 28 + (1 - abs(i) / 8) * 6; s.bar(NEW, P(u, -39.5, along([[0, 25.5], [17, 19.5]], abs(u))), P(u, -38.8, y), 0.55); }
for (const k of [-1, 1]) { const q = [P(k * 16.5, -40.2, 27.4), P(0, -40.2, 35), P(0, -36.5, 36), P(k * 16.5, -36.5, 28.4)]; if (k > 0) q.reverse(); s.quad(NEW, ...q); s.quad(NEW, ...[...q].reverse().map(([x, y, z]) => [x, y - 1, z])); const e = [P(k * 16.5, -40.2, 26.4), P(k * 16.5, -40.2, 27.4), P(0, -40.2, 35), P(0, -40.2, 34)]; if (k < 0) e.reverse(); s.quad(NEW, ...e); }
s.bar(WHITE, P(0, -39.5, 35), P(0, -39.5, 42.5), 0.7); s.bar(WHITE, P(-2, -39.5, 39.8), P(2, -39.5, 39.8), 0.7);
for (const u of [-9, 0, 9]) { const at = (x, y) => P(u + x, -35.1, y), w = u ? 1.8 : 2.8, t = u ? 8 : 11; s.quad(DARK, at(-w, 0), at(w, 0), at(w, t), at(-w, t)); }
// The low cloister around the back, the baptistery's side, and the finished sacristy with its dome of twelve sides.
block(WARM, -46, -33, -17, -24, 0, 9); block(WARM, 19, -33, 50, -22, 0, 12); for (let i = 0; i < 4; i++) gable(WARM, [-41 + i * 7, -33.2], [0, -1], 5.6, 0.5, 9, 14); for (let i = 0; i < 4; i++) gable(WARM, [23.5 + i * 7.5, -33.2], [0, -1], 6, 0.5, 12, 17);
turned(WARM, -47, -31, [[0, 9.2], [17, 8.8]], 12); for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 2 * PI, d = [cos(a), sin(a)]; gable(WARM, [-47 + 8.8 * d[0], -31 + 8.8 * d[1]], d, 4.2, 1, 16, 20.5, { thick: 0.6 }); }
turned(NEW, -47, -31, fine([[17, 8.2], [24, 7], [30, 5], [34, 2.8], [36.5, 1.3]], 1.5), 24, { flute: 0.06 }); turned(WHITE, -47, -31, [[36.5, 1.3], [38, 1.6], [40, 0.1]], 8);

writeFileSync(process.argv[2], glb(s));
let n = 0, high = 0; for (const p of s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
console.log(`${round(n)} triangles, ${high.toFixed(1)} m tall`);

// The Westerplatte Monument in Gdańsk, drawn by gdansk.mjs: a granite shaft with two heavy arms, carved figures and raised letters, on a stepped base.
// x is meters toward the east-southeast, y above the top of the mound, and z toward the south-southwest, where the front is.
// Plans and heights are measured from the scan. Slabs, figures, letters and the undersides of the arms are drawn by eye from openly licensed photos.
import { ShapeUtils, Vector2 } from "three";
import { ball, box, clamp, cut, egg, join, lighten, mesh, noise, rod } from "./sculpt.mjs";
import { cross, dot, mix, shape, sub, unit } from "./tools.mjs";

const { cos, sin, PI, max, min, floor } = Math, TURN = (14 * PI) / 180, TONES = ["#7f8182", "#777a7b", "#868786", "#7b7e80", "#727576"].map((c) => `stone ${c}`), SEAM = "stone #4a4b4b", CARVED = "stone #838584", LETTER = "stone #929492";
const at = ([x, y, z]) => [x * cos(TURN) - z * sin(TURN), y, x * sin(TURN) + z * cos(TURN)];
/** The front's letters, as rows of a five by five grid. */
const FONT = Object.fromEntries("A01110 11011 11111 11011 11011|C11111 11000 11000 11000 11111|D11110 11011 11011 11011 11110|E11111 11000 11110 11000 11111|G11111 11000 11011 11001 11111|H11011 11011 11111 11011 11011|I01110 01110 01110 01110 01110|K11011 11010 11100 11010 11011|L11000 11000 11000 11000 11111|M10001 11011 11111 10101 10101|N11001 11101 11111 10111 10011|O11111 11011 11011 11011 11111|P11111 11011 11111 11000 11000|R11111 11011 11110 11011 11011|S11111 11000 11111 00011 11111|T11111 01110 01110 01110 01110|U11011 11011 11011 11011 11111|W10101 10101 11111 11111 01010|Y11011 11011 01110 01110 01110|Z11111 00110 01100 11000 11111".split("|").map((l) => [l[0], l.slice(1).split(" ")]));
const clip = (ring, x0, x1, y0, y1) => [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]].reduce((r, [k, v, g]) => r.flatMap((p, i) => { const q = r[(i + 1) % r.length], a = (p[k] - v) * g >= 0, b = (q[k] - v) * g >= 0, t = (v - p[k]) / (q[k] - p[k] || 1), x = [mix(p[0], q[0], t), mix(p[1], q[1], t)]; return a ? (b ? [p] : [p, x]) : b ? [x] : []; }), ring);

export async function monument() {
  const s = shape(); let seed = 5; const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647, tri = (m, ...p) => s.tri(m, ...p.map(at)), quad = (m, a, b, c, d) => { tri(m, a, b, c); tri(m, a, c, d); };
  /** One flat side, laid with granite slabs over dark joints. `row` is how high a course is. */
  const side = (pts, row) => {
    const n = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))), u = Math.abs(n[1]) > 0.99 ? [1, 0, 0] : unit(cross([0, 1, 0], n)), v = cross(n, u), o = pts[0], ring = pts.map((p) => [dot(sub(p, o), u), dot(sub(p, o), v)]), on = ([a, b], d) => o.map((c, i) => c + u[i] * a + v[i] * b + n[i] * d);
    const fill = (m, r, d) => { for (const t of ShapeUtils.triangulateShape(r.map((p) => new Vector2(...p)), [])) { const [a, b, c] = t.map((i) => r[i]), left = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; tri(m, ...(left ? [a, b, c] : [a, c, b]).map((p) => on(p, d))); } };
    fill(SEAM, ring, 0); const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), rows = max(1, Math.round((max(...ys) - min(...ys)) / row)), h = (max(...ys) - min(...ys)) / rows;
    for (let j = 0; j < rows; j++) for (let x = min(...xs) - next() * 1.2, y = min(...ys) + j * h; x < max(...xs); ) { const w = 1.3 + next() * 1.6, r = clip(ring, x + 0.012, x + w - 0.012, y + 0.012, y + h - 0.012); if (r.length > 2) fill(TONES[floor(next() * 5)], r, 0.012 + next() * 0.025); x += w; }
  };
  /** A solid with flat sides between two outlines that match corner by corner. */
  const solid = (a, b, row = 0.72) => { const mid = [0, 1, 2].map((i) => [...a, ...b].reduce((t, p) => t + p[i], 0) / (a.length * 2)); for (const f of [a, b, ...a.map((p, i) => { const j = (i + 1) % a.length; return [p, b[i], b[j], a[j]]; })]) { const n = cross(sub(f[1], f[0]), sub(f[2], f[0])), away = dot(n, sub(f[0], mid)) > 0; side(away ? f : [...f].reverse(), row); } };
  const level = (y, x0, x1, z0, z1) => [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], tower = (y0, y1, a, b = a, row) => solid(level(y0, ...a), level(y1, ...b), row);
  /** A small raised block on the front (f = "z"), or on the east (x) or west (-x) side. */
  const raised = (m, [x, y, z], [w, h, d], turn = 0, f = "z") => { const c = cos(turn), k = sin(turn), p = (a, b, e) => { const g = a * c - b * k, l = a * k + b * c; return f === "z" ? [x + g, y + l, z + e] : f === "x" ? [x + e, y + l, z - g] : f === "-x" ? [x - e, y + l, z + g] : [x - g, y + l, z - e]; }, r = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]; quad(m, ...r.map(([a, b]) => p(a, b, d))); r.forEach(([a, b], i) => { const [e, g] = r[(i + 1) % 4]; quad(m, p(a, b, 0), p(e, g, 0), p(e, g, d), p(a, b, d)); }); };
  const write = (text, x0, x1, y0, y1, z, d = 0.1) => { const step = (x1 - x0) / text.length, h = (y1 - y0) / 5; [...text].forEach((c, i) => FONT[c]?.forEach((l, j) => { for (const m of l.matchAll(/1+/g)) { const w = (step * 0.92) / 5; raised(LETTER, [x0 + i * step + (m.index + m[0].length / 2) * w, y1 - (j + 0.5) * h, z], [w * m[0].length, h * 1.001, d]); } })); };

  // The base: five high steps to the front and the east. The other two sides are walls.
  for (let i = 0; i < 5; i++) { const o = (4 - i) * 0.5, y1 = 0.2 + (i + 1) * 0.46, y0 = i ? y1 - 0.46 : -3, r = (y) => [[-4.7, y, 2.9 + o], [3.8 + o, y, 2.9 + o], [6.6 + o, y, -5.1], [-4.7, y, -5.1]]; solid(r(y0), r(y1), i ? 0.46 : 0.9); }
  // The body, with the western arm that ends in an edge.
  tower(2.5, 8.9, [-3.2, 2.3, -2.95, 1.8]);
  { const r = [[-3.15, 4.3], [-3.15, 8.9], [-5.05, 8.9], [-5.95, 6.95]]; solid(r.map(([x, y]) => [x, y, 1.8]), r.map(([x, y]) => [x, y, -2.95])); }
  // The shaft, the northern arm, and the notch at the top.
  tower(8.9, 9.7, [-1.95, 1.85, -2.35, 1.55]); tower(9.7, 14.2, [-2.25, 1.95, -2.4, 2.4], [-2.2, 1.88, -2.35, 2.28]); tower(14.2, 18.1, [-2.15, 1.82, -2.35, 2.15], [-2.08, 1.74, -2.25, 2.02]); tower(18.1, 22, [-2.06, 1.72, -2.25, 1.35], [-2.02, 1.66, -2.2, 1.3]);
  tower(18.2, 18.65, [-2.12, 1.8, 1, 2.42]); tower(18.75, 19.9, [-2.1, 1.82, 0.9, 2.5], [-2.08, 1.78, 0.9, 2.42]);
  tower(22, 24.95, [-2.02, 0.5, -2.2, 2.05], [-1.95, 0.5, -2.1, 1.98]); tower(22, 24.9, [0.5, 1.66, -2.2, 0], [0.5, 1.6, -2.1, 0]); tower(22, 24, [0.5, 1.66, 0, 1.05], [0.5, 1.62, 0, 1]); tower(22, 23.1, [0.5, 1.66, 1.05, 2.05], [0.5, 1.64, 1, 2.02]);
  { const r = [[2.2, 9.3], [4.85, 9.5], [5.35, 12], [4.7, 12.6], [2.2, 13.7]]; solid(r.map(([z, y]) => [-2.3, y, -z]), r.map(([z, y]) => [1.7, y, -z])); }

  // Raised letters: the names of battles.
  write("OKSYWIE", -4.95, -2.7, 7, 7.5, 1.83); write("WESTER", -2.45, -0.45, 6.32, 6.72, 1.83, 0.14); write("PLATTE", -2.35, -0.45, 5.88, 6.28, 1.83, 0.14); write("POCZTA", -3.1, -0.6, 4.5, 4.92, 1.83, 0.12); write("GDANSKA", -3.1, -0.6, 4.04, 4.46, 1.83, 0.12); write("KOSYNIERZY", -3.18, 0.5, 3.5, 3.98, 1.83, 0.14); write("GDYNI", 0.6, 2.3, 3.5, 3.98, 1.83, 0.14);
  raised(TONES[1], [-1.1, 8.75, 1.75], [1.15, 1.1, 0.5]); write("H", -1.45, -1.05, 8.85, 9.2, 2.25); write("EL", -1.4, -0.7, 8.4, 8.75, 2.25);
  ["LA MANCHE", "DUNKIERKA", "MORZE", "SRODZIEMNE", "ATLANTYK", "NARWIK", "MURMANSK"].forEach((t, i) => write(t, -2.12, 1.82, 12.35 - i * 0.44, 12.76 - i * 0.44, 2.36 + i * 0.012, 0.1));
  // The raised strips and blocks on the other sides, only as a pattern.
  for (const [z, y] of [[1.3, 12], [0, 12.2], [-3.2, 12]]) for (const t of [0.75, -0.8]) for (const o of [-0.17, 0.17]) raised(LETTER, [z < -3 ? 1.72 : 1.93, y + o, z], [1.25, 0.16, 0.1], t, "x");
  for (let i = 0; i < 16; i++) raised(LETTER, [1.72, 10.95 + (i % 2) * 0.02, 1.2 - i * 0.36], [0.27, 0.34, i < 8 ? 0.33 : 0.1], 0, "x");
  for (let i = 0; i < 44; i++) { const y = 15 + next() * 8, z = -1.9 + next() * 2.8; raised(TONES[floor(next() * 5)], [mix(1.78, 1.62, (y - 14) / 9), y, z], [0.3 + next() * 0.8, 0.13 + next() * 0.3, 0.06 + next() * 0.1], 0, "x"); }
  for (let i = 0; i < 50; i++) { const y = i < 22 ? 10.4 + next() * 3.4 : 15 + next() * 8, z = i < 22 ? -1.9 + next() * 2.4 : -1.9 + next() * 2.8; raised(TONES[floor(next() * 5)], [mix(-2.2, -2.0, (y - 10) / 14), y, z], [0.25 + next() * 0.9, 0.12 + next() * 0.28, 0.07 + next() * 0.12], i < 22 ? -0.6 + next() * 0.5 : 0, "-x"); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) if (next() > 0.2) raised(LETTER, [-1.6 + i * 0.38, 16.2 + j * 0.42 + (j > 1 ? 1.2 : 0), -2.24], [0.3, 0.33, 0.1], 0, "-z");

  // The figures, as one smooth shape each. `turned` moves into a part's own directions: sideways, up and forward.
  const turned = (x, y, z, [a, b, c], yaw, tilt = 0) => { const p = x - a, r = z - c, u = p * cos(yaw) - r * sin(yaw), w = p * sin(yaw) + r * cos(yaw), v = y - b; return [u * cos(tilt) + v * sin(tilt), -u * sin(tilt) + v * cos(tilt), w]; };
  const head = (c, yaw, r, helmet, tilt = 0) => (x, y, z) => {
    let [u, v, w] = turned(x, y, z, c, yaw, tilt); u /= r; v /= r; w /= r;
    let d = join(egg(u, v, w, 0.72, 1, 0.8), box(u, v + 0.62, w - 0.2, 0.42, 0.36, 0.5, 0.18), 0.2); d = join(d, box(u, v - 0.22, w - 0.66, 0.56, 0.1, 0.16, 0.07), 0.12);
    d = cut(d, egg(Math.abs(u) - 0.3, v - 0.02, w - 0.84, 0.2, 0.13, 0.16), 0.08); d = join(d, egg(Math.abs(u) - 0.3, v - 0.02, w - 0.67, 0.14, 0.08, 0.1), 0.03); d = join(d, rod(u, v, w, [0, 0.16, 0.76], [0, -0.24, 0.98], 0.08, 0.14), 0.08);
    d = cut(d, box(u, v + 0.5, w - 0.78, 0.26, 0.035, 0.12, 0.02), 0.05); d = join(d, box(u, v + 0.42, w - 0.7, 0.24, 0.05, 0.08, 0.04), 0.05);
    const cap = helmet ? min(max(egg(u, v - 0.3, w, 0.98, 0.95, 1.08), 0.28 - v), box(u, v - 0.34, w, 0.98, 0.07, 1.08, 0.06)) : min(box(u, v - 0.74, w, 0.84, 0.24, 0.86, 0.12), box(u, v - 0.48, w - 0.1, 0.78, 0.12, 0.84, 0.06));
    return min(d, cap) * r * 0.8;
  };
  const chunk = (c, half, yaw = 0, tilt = 0, r = 0.05) => (x, y, z) => box(...turned(x, y, z, c, yaw, tilt), ...half, r), bone = (a, b, r1, r2) => (x, y, z) => rod(x, y, z, a, b, r1, r2);
  const fist = (c, r, tilt = 0) => (x, y, z) => { const [u, v, w] = turned(x, y, z, c, 0, tilt); let d = box(u, v, w, r, r * 0.8, r * 0.7, r * 0.3); for (let i = 0; i < 4; i++) d = join(d, rod(u, v, w, [(i - 1.5) * r * 0.5, r * 0.6, r * 0.6], [(i - 1.5) * r * 0.5, -r * 0.6, r * 0.75], r * 0.24), 0.02); return d; };
  const group = async (parts, soft, bounds, cell) => { const f = (x, y, z) => { let d = Infinity; for (const p of parts) { const v = p(x, y, z); d = d === Infinity ? v : join(d, v, soft); } return d + 0.006 * noise(x * 7, y * 7, z * 7); }, part = mesh(f, bounds, cell), light = await lighten({ ...part, color: Array(part.position.length / 3).fill([1, 1, 1]) }, 0.007), p = (i) => light.position.slice(i * 3, i * 3 + 3); for (let i = 0; i < light.index.length; i += 3) tri(CARVED, ...[0, 1, 2].map((k) => Array.from(p(light.index[i + k])))); };
  // Near the top stand a sailor and a soldier, with a hilt between them.
  await group([head([-1.2, 21.3, 1.85], -0.15, 0.46, false), head([0.7, 21.35, 1.85], 0.25, 0.46, true), chunk([-1.25, 20.25, 1.6], [0.72, 0.5, 0.6], -0.1, 0.1, 0.2), chunk([0.75, 20.25, 1.6], [0.95, 0.52, 0.62], 0.15, -0.08, 0.22), chunk([-0.3, 21.05, 2.0], [0.13, 0.75, 0.13]), chunk([-0.3, 21.62, 2.0], [0.34, 0.09, 0.15]), bone([1.5, 20.55, 1.75], [0.55, 20.15, 2.35], 0.32, 0.25), bone([0.55, 20.15, 2.35], [-0.15, 20.75, 2.25], 0.24, 0.17), bone([-1.85, 20.5, 1.7], [-1.1, 20.1, 2.3], 0.27, 0.22), bone([-1.1, 20.1, 2.3], [-0.45, 20.7, 2.25], 0.22, 0.16), fist([-0.14, 20.85, 2.2], 0.2), fist([-0.46, 20.6, 2.2], 0.2)], 0.05, [-2.3, 19.6, 0.7, 2.2, 22.15, 2.9], 0.045);
  // Around the southeast corner of the body, sailors and soldiers crowd between folded coats below and rays above.
  const rays = [0, 1, 2, 3].map((i) => chunk([0.25 + i * 0.42, 7.75 + (i % 2) * 0.12, 2.05], [0.62, 0.15, 0.24], 0, 0.72, 0.03));
  await group([
    chunk([1.4, 6.3, -0.45], [1.1, 2.35, 2.35], 0, 0, 0.15), chunk([1.55, 4.55, -0.65], [1.85, 0.8, 2.35], 0, 0, 0.3), chunk([0.55, 4.7, 1.75], [0.85, 0.68, 0.55], 0, 0, 0.1), chunk([2.0, 4.75, 1.75], [0.75, 0.62, 0.62], 0.15, 0, 0.12), chunk([1.6, 8.35, -0.9], [1.35, 0.42, 1.7], 0, -0.12, 0.08), chunk([2.75, 8.2, -2.2], [0.35, 0.3, 0.55], 0.1, 0, 0.05), chunk([2.85, 5.9, 0.55], [0.3, 0.9, 0.3], 0.3, 0.15, 0.08), chunk([2.8, 6.7, -2.0], [0.32, 0.3, 0.75], -0.15, 0, 0.06), chunk([1.5, 7.9, 1.0], [1.15, 0.6, 0.9], 0.1, -0.2, 0.06),
    ...rays, head([2.75, 7.05, 1.75], 0.75, 0.55, true, 0.1), head([2.55, 6.05, 1.95], 0.55, 0.5, true, -0.15), head([0.15, 7.0, 2.0], 0.1, 0.4, false, 0.5), head([3.05, 7.75, -0.55], PI / 2, 0.62, true),
    chunk([0.15, 6.0, 1.95], [0.42, 0.55, 0.36], 0, 0.2), chunk([1.05, 6.55, 1.95], [0.36, 0.7, 0.38], 0, -0.25), chunk([1.65, 6.6, 2.0], [0.3, 0.5, 0.36], 0, 0.1), fist([0.95, 5.75, 2.25], 0.24, 0.4), fist([1.3, 6.85, 2.32], 0.22, -0.5), bone([0.5, 5.4, 2.15], [1.3, 6.7, 2.2], 0.2, 0.15), bone([1.9, 5.5, 2.2], [1.45, 6.2, 2.3], 0.22, 0.16),
    bone([3.0, 7.25, -1.0], [2.95, 7.4, -2.75], 0.46, 0.42), chunk([2.9, 7.4, -2.7], [0.5, 0.45, 0.4], 0, 0, 0.08), chunk([3.0, 6.35, -0.5], [0.42, 0.75, 0.75], 0, 0, 0.12), chunk([2.95, 6.1, -1.85], [0.4, 0.95, 0.45], 0, 0, 0.12), bone([3.2, 7.0, 0.35], [3.35, 5.7, -0.5], 0.28, 0.2), bone([3.35, 5.7, -0.5], [3.4, 6.5, -1.2], 0.2, 0.17), fist([3.4, 6.5, -1.25], 0.24), chunk([3.05, 5.5, 0.9], [0.45, 0.4, 0.5], 0.4, 0.2, 0.08), chunk([3.2, 5.25, -1.5], [0.42, 0.3, 0.85], 0, 0, 0.06), chunk([3.25, 4.9, 0.1], [0.4, 0.45, 0.5], 0.2, 0, 0.06), chunk([3.15, 4.25, -0.4], [0.42, 0.3, 2.1], 0, 0, 0.16),
  ], 0.06, [-0.6, 3.4, -3.3, 4.1, 9.1, 2.9], 0.06);
  return s;
}

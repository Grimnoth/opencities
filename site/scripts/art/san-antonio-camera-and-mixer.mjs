// A camera on a tripod, an audio mixer on a stand, a case and a lantern.
//   node site/scripts/art/san-antonio-camera-and-mixer.mjs OUT.glb   It goes on the map with `--partly`.
import { lift, turn } from "./san-antonio.mjs";
import { kit } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { cos, hypot, PI, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/san-antonio-camera-and-mixer.mjs OUT.glb");
const k = kit(), UP = lift(), ROOF = 12.82;

/** Axes of its own for something on the long roof: ahead, left and up, from a spot on the building's plan. `facing` counts counterclockwise from the building's east. */
function stand(u0, v0, facing, size = 1) {
  const a = (facing * PI) / 180, c = cos(a), s = sin(a), f = (u, v, h = 0) => [...turn([u0 + (u * c - v * s) * size, v0 + (u * s + v * c) * size]), ROOF + UP + h * size]; return tools(f, size);
}
/** Boxes and bars on those axes. */
function tools(f, size) {
  f.size = size; f.bar = (m, p, q, w, h = w) => k.bar(m, f(...p), f(...q), -w * size, h * size);
  f.box = (m, u, v, w, d, lo, hi) => { const q = (i, j, h) => f(u + (i * w) / 2, v + (j * d) / 2, h), side = (a, b) => k.quad(m, q(...a, lo), q(...b, lo), q(...b, hi), q(...a, hi)); side([-1, -1], [1, -1]); side([1, -1], [1, 1]); side([1, 1], [-1, 1]); side([-1, 1], [-1, -1]); k.quad(m, q(-1, -1, hi), q(1, -1, hi), q(1, 1, hi), q(-1, 1, hi)); k.quad(m, q(-1, 1, lo), q(1, 1, lo), q(1, -1, lo), q(-1, -1, lo)); };
  return f;
}
/** The same axes, tipped up around a point, for a camera that looks at the tower. */
const tip = (f, [u0, h0], up) => { const a = (up * PI) / 180, c = cos(a), s = sin(a); return tools((u, v, h = 0) => f(u0 + (u - u0) * c - (h - h0) * s, v, h0 + (u - u0) * s + (h - h0) * c), f.size); };
const add = (a, b, t = 1) => a.map((v, i) => v + b[i] * t), sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };
/** More spots between those of a tube, so that it bends softly. */
function bend(list, parts = 3) { if (list.length < 3) return list; const at = (i) => list[Math.max(0, Math.min(list.length - 1, i))], out = []; for (let i = 0; i + 1 < list.length; i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], near = hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) < 0.012 ? 1 : parts; for (let j = 0; j < near; j++) { const t = j / near; out.push(b.map((v, q) => q > 2 || near === 1 ? v + ((c[q] ?? v) - v) * t : 0.5 * (2 * v + (c[q] - a[q]) * t + (2 * a[q] - 5 * v + 4 * c[q] - d[q]) * t * t + (3 * v - a[q] - 3 * c[q] + d[q]) * t ** 3))); } } out.push(list.at(-1)); return out; }
/** A soft tube on those axes. */
function body(f) {
  const b = {
    /** A soft tube through spots, each [ahead, left, up, thickness, and how flat it is from the side]. */
    tube(m, few, n = 16) { const list = bend(few); let last = null; const rings = list.map((q, i) => { const a = list[Math.max(0, i - 1)], c = list[Math.min(list.length - 1, i + 1)], d = unit(sub(c.slice(0, 3), a.slice(0, 3))), first = last ? sub(last, d.map((v) => v * (last[0] * d[0] + last[1] * d[1] + last[2] * d[2]))) : cross(Math.abs(d[2]) > 0.8 ? [0, 1, 0] : [0, 0, 1], d), side = unit(hypot(...first) > 0.05 ? first : cross([0, 1, 0], d)), up = cross(d, side); last = side; return Array.from({ length: n }, (_, j) => { const t = (j / n) * TAU, r = q[3], e = q[4] ?? 1; return f(...add(add(q.slice(0, 3), side, r * cos(t)), up, r * e * sin(t))); }); }); k.s.skin(m, rings.map((r) => r.map(([x, y, z]) => [x, z, -y])), { base: true }); },
    box(m, u, v, w, d, lo, hi) { f.box(m, u, v, w, d, lo, hi); }, bar: (m, a, c, w, h) => f.bar(m, a, c, w, h),
  };
  return b;
}

// ---- The camera: on a tripod, aimed at the tower, with a bright screen on its side ----

const CAM = [0.05, 9.35], PAN = 1.36;
{
  const f = stand(...CAM, -90), K = "paint #1c1d1f", G = "metal #54585c"; for (const a of [60, 180, 300]) { const t = (a * PI) / 180, foot = [0.5 * cos(t), 0.5 * sin(t), 0.02], knee = [0.25 * cos(t), 0.25 * sin(t), 0.6]; f.bar(K, [0.03 * cos(t), 0.03 * sin(t), 1.16], knee, 0.045); f.bar(G, knee, foot, 0.032); f.bar(K, [0.02 * cos(t), 0.02 * sin(t), 0.62], [0.24 * cos(t), 0.24 * sin(t), 0.6], 0.016); }
  f.bar(K, [0, 0, 0.55], [0, 0, 1.24], 0.05); f.box(K, 0, 0, 0.13, 0.13, 1.16, 1.24); const c = tip(f, [0, PAN - 0.1], 27), b = body(c), z = PAN;
  c.box(G, 0, 0, 0.2, 0.09, z - 0.1, z - 0.07); c.box(K, -0.02, 0, 0.26, 0.115, z - 0.07, z + 0.07); c.box(K, -0.01, 0, 0.2, 0.03, z + 0.115, z + 0.135); for (const u of [-0.09, 0.07]) c.box(K, u, 0, 0.025, 0.03, z + 0.07, z + 0.12); c.box(K, -0.2, 0, 0.12, 0.08, z - 0.055, z + 0.05);
  b.tube(K, [[0.11, 0, z, 0.048], [0.16, 0, z, 0.048], [0.161, 0, z, 0.055], [0.27, 0, z, 0.056], [0.271, 0, z, 0.064], [0.31, 0, z, 0.066]], 22); for (const u of [0.18, 0.2, 0.22, 0.24]) b.tube("dull #34363a", [[u, 0, z, 0.0585], [u + 0.01, 0, z, 0.0585]], 22); b.tube("glass #2d3f66", [[0.305, 0, z, 0.056], [0.312, 0, z, 0.03]], 20); c.box(K, 0.35, 0, 0.09, 0.15, z + 0.062, z + 0.07);
  // The screen folds out to the left and looks back. A small red light says that it is recording.
  c.box(K, -0.02, 0.135, 0.016, 0.15, z - 0.045, z + 0.055); c.box("lamp #bcd9ff", -0.03, 0.135, 0.004, 0.132, z - 0.036, z + 0.046); c.box("lamp #ff3b2e", 0.112, 0.04, 0.008, 0.016, z + 0.045, z + 0.06); c.bar(K, [-0.06, -0.05, z - 0.09], [-0.36, -0.15, z - 0.2], 0.022); b.tube("dull #2b2c2f", [[-0.26, -0.116, z - 0.163, 0.018], [-0.37, -0.153, z - 0.204, 0.018]], 10);
}

// ---- The audio mixer: on a folding stand beside the camera, with knobs, faders and small level lights ----

{
  const f = stand(1.25, 9.75, -90), K = "paint #1f2124", G = "metal #54585c", TOP = 0.86, W = 0.62, D = 0.46;
  // Two crossed legs on each side, and the bars that join them.
  for (const v of [-0.24, 0.24]) { f.bar(G, [-0.24, v, 0.02], [0.2, v, TOP - 0.02], 0.032); f.bar(G, [0.24, v, 0.02], [-0.2, v, TOP - 0.02], 0.032); }
  for (const u of [-0.24, 0.24]) f.bar(G, [u, -0.3, 0.02], [u, 0.3, 0.02], 0.032); for (const u of [-0.2, 0.2]) f.bar(G, [u, -0.3, TOP - 0.02], [u, 0.3, TOP - 0.02], 0.032);
  // The board leans toward whoever stands behind it.
  const c = tip(f, [-D / 2, TOP], 9), z = TOP + 0.085; c.box(K, 0, 0, D, W, TOP, z); c.box("dull #34373b", 0, 0, D - 0.03, W - 0.03, z, z + 0.003); for (const s of [-1, 1]) c.box("paint #5b4636", 0, s * (W / 2 + 0.008), D + 0.01, 0.016, TOP - 0.005, z + 0.015);
  const CAPS = ["paint #d8d9da", "paint #c9803b", "paint #4d86b8"];
  for (let i = 0; i < 10; i++) {
    const v = W / 2 - 0.065 - i * 0.049, at = -0.125 + 0.065 * Math.abs(sin(i * 2.1 + 0.4)); c.box("dull #111214", -0.095, v, 0.15, 0.005, z + 0.003, z + 0.005); c.box(i > 7 ? "paint #b8443a" : "paint #e3e4e5", at, v, 0.026, 0.015, z + 0.004, z + 0.02);
    for (let j = 0; j < 4; j++) c.box(CAPS[j % 3], 0.02 + j * 0.032, v, 0.015, 0.015, z + 0.003, z + 0.018); c.box(i % 3 ? "lamp #5be07a" : "lamp #ffb347", 0.003, v, 0.007, 0.007, z + 0.003, z + 0.006);
  }
  // The level meter: two rows of lights, green, then amber, then red.
  for (const v of [-0.255, -0.238]) for (let j = 0; j < 9; j++) c.box(j > 7 ? "lamp #ff4a3a" : j > 5 ? "lamp #ffb347" : "lamp #5be07a", 0.03 + j * 0.016, v, 0.009, 0.01, z + 0.003, z + 0.007);
  // Cables from its back, down to the roof and over to the camera.
  const b = body(f); b.tube("dull #17181a", [[0.22, 0.12, TOP + 0.05, 0.008], [0.3, 0.12, TOP - 0.02, 0.008], [0.31, 0.13, 0.4, 0.008], [0.3, 0.2, 0.012, 0.008], [0.42, 0.6, 0.012, 0.008], [0.2, 1, 0.012, 0.008]], 7);
}

// ---- An open case, and a lantern that gives a little light ----

{ const f = stand(-1.15, 10.5, -70), b = body(f), K = "paint #26282b"; f.box(K, 0, 0, 0.46, 0.34, 0.01, 0.17); f.box("dull #4a4d52", 0, 0, 0.4, 0.28, 0.17, 0.175); for (const [u, v, w, d] of [[-0.1, 0.06, 0.16, 0.11], [0.1, 0.05, 0.12, 0.13], [0, -0.09, 0.32, 0.06]]) f.box("dull #17181a", u, v, w, d, 0.175, 0.18); f.box(K, -0.24, 0, 0.05, 0.34, 0.16, 0.48); b.tube(K, [[0.235, -0.06, 0.1, 0.01], [0.265, 0, 0.1, 0.012], [0.235, 0.06, 0.1, 0.01]], 7);
  const l = turn([-0.62, 10.25]), z = ROOF + UP; k.lathe("metal #3a3d40", ...l, [[0.075, z], [0.075, z + 0.045], [0.05, z + 0.055]], 16); k.lathe("lamp #ffe6b8", ...l, [[0.052, z + 0.055], [0.056, z + 0.12], [0.052, z + 0.185]], 16, { cap: false }); k.lathe("metal #3a3d40", ...l, [[0.066, z + 0.185], [0.06, z + 0.215], [0.012, z + 0.235]], 16); }

k.save(out);

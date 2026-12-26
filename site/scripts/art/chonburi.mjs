// Three landmarks of Chonburi, Thailand, drawn in code: the shrine of Na Ja Sa Tai Chue in Ang Sila, the seated Buddha of Wat Thammanimit, and the two hungry ghosts of the hell garden at Wat Saen Suk.
// The Buddha's height is published (see `notes`). Everything else is estimated from photos.
// Run with: node site/scripts/art/chonburi.mjs places/th/chonburi GITHUB_USERNAME [shrine|buddha|ghosts]
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { abs, ball, box, clamp, cos, egg, hypot, join, lighten, max, mesh, min, PI, rod, sin } from "./sculpt.mjs";
import { glb, round, shape } from "./tools.mjs";

/** A thick line through points, each [x, y, z, half its thickness]. */
const tube = (points, k = 0.4) => (x, y, z) => { let d = 99; for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i]; d = join(d, rod(x, y, z, a, b, a[3], b[3]), k); } return d; };
/** Meshes a solid, drops flat triangles and sorts the rest by material. `paint` gets a spot on the surface, and may give three materials at most. */
async function sculpted(g, solid, bounds, cell, error, paint) {
  const m = mesh(solid, bounds, cell, cell * 0.4), kinds = [];
  // Each corner carries its material as a color, so the edges between materials stay smooth.
  const color = Array.from({ length: m.position.length / 3 }, (_, i) => { const kind = paint(...m.position.slice(i * 3, i * 3 + 3)); if (!kinds.includes(kind)) kinds.push(kind); return [0, 1, 2].map((k) => (kinds.indexOf(kind) === k ? 9 : 0)); });
  const light = await lighten({ ...m, name: "skin", color }, error);
  g.normals ??= new Map();
  for (let t = 0; t < light.index.length; t += 3) {
    const at = [0, 1, 2].map((k) => light.index[t + k] * 3), votes = at.map((i) => light.color[i / 3].findIndex((v) => v > 5)), kind = kinds[votes[0] === votes[1] || votes[0] === votes[2] ? votes[0] : votes[1]];
    if (!g.sets.has(kind)) { g.sets.set(kind, []); g.normals.set(kind, []); }
    for (const i of at) for (let j = 0; j < 3; j++) { g.sets.get(kind).push(light.position[i + j]); g.normals.get(kind).push(light.normal[i + j]); }
  }
}

/** The Buddha sits on a throne with both feet down, his right hand beside him and his left on his knee. He faces +x, so his right is +z. */
async function buddha() {
  const g = shape(), SKIN = "paint #a8905f", HAIR = "paint #8b7759", CLOTH = "paint #e3b31c", CREAM = "stone #d3c7a6", RUBBLE = "stone #b3a68f", WHITE = "paint #e6e4dc", TEAL = "paint #2f8577", TOP = 34;
  const right = tube([[-1.6, 23.1, 5, 1.55], [-1.3, 19, 5.9, 1.35], [-0.6, 15.8, 6.4, 1.1], [0.6, 15, 6.5, 0.8], [2.2, 14.8, 6.4, 0.5]], 0.6);
  const left = tube([[-1.6, 23.1, -5, 1.55], [-1.2, 18.4, -6.2, 1.35], [1.8, 18, -5.2, 1.1], [4, 18.2, -3.6, 0.85], [5.4, 17.8, -3.2, 0.6]], 0.6);
  const solid = (x, y, z) => {
    const s = abs(z);
    // The torso narrows to the waist, and the shoulders slope.
    let d = join(egg(x + 1.9, y - 21.2, z, 2.6, 4.6, 4.7), egg(x + 1.8, y - 16.4, z, 2.8, 4, 4), 1.6);
    d = join(d, egg(x + 1.8, y - 23.6, s - 3.2, 1.8, 1.5, 2.8), 1);
    d = join(d, right(x, y, z), 0.5); d = join(d, left(x, y, z), 0.5);
    // The neck, the face with a nose and long ears, the curls and the point on top.
    d = join(d, rod(x, y, z, [-1.7, 24, 0], [-1.6, 27, 0], 1.6, 1.4), 0.7);
    d = join(d, egg(x + 1.5, y - 28.3, z, 2.25, 2.8, 2.15), 0.3);
    d = join(d, rod(x, y, z, [0.75, 28.9, 0], [1.05, 27.9, 0], 0.16, 0.34), 0.25);
    d = join(d, rod(x, y, s, [0.45, 27, 0], [0.4, 27, 0.55], 0.26, 0.16), 0.12);
    d = join(d, rod(x, y, s, [0.35, 29.3, 0.45], [-0.1, 29.4, 1.35], 0.18, 0.12), 0.15);
    d = join(d, rod(x, y, s, [-1.4, 29.2, 2.2], [-1.3, 26, 2.05], 0.3, 0.24), 0.15);
    const bumps = 0.13 * sin(x * 5.6) * sin(y * 5.6) * sin(z * 5.6 + 0.8), hair = max(egg(x + 1.75, y - 28.9, z, 2.4, 2.9, 2.4), 29.8 - y - max(0, (-1 - x) * 1.6));
    d = min(d, join(hair, egg(x + 1.7, y - 31.4, z, 1.45, 1.1, 1.45), 0.4) - bumps);
    d = join(d, rod(x, y, z, [-1.7, 32, 0], [-1.7, 33.9, 0], 0.75, 0.1), 0.35);
    // Thighs, shins and feet, under a robe that hangs between them in folds.
    d = join(d, rod(x, y, s, [-1.5, 15.2, 2.6], [4.2, 15.4, 3.2], 2.2, 2), 0.9);
    d = join(d, rod(x, y, s, [4.2, 15.2, 3.2], [3.7, 5.6, 2.8], 1.95, 1.45), 0.7);
    d = join(d, rod(x, y, s, [3.8, 4.9, 2.8], [6.4, 4.5, 3], 1, 0.6), 0.5);
    const folds = 0.16 * max(0, 1 - 4 * abs(((y * 0.36) % 1) - 0.5));
    d = join(d, box(x - 1.6, y - 10.6, z, 2.4, 5.4, 4.2 + (15 - y) * 0.12, 0.8) - folds, 0.5);
    return max(d, 3.9 - y);
  };
  const edge = (y) => 0.6 + (25.6 - y) * 0.26;
  await sculpted(g, solid, [-6.5, 3.6, -9, 8, 34.4, 9], 0.17, 0.03, (x, y, z) => {
    if (y > 29.9 || (y > 26.5 && x < -2.2 && y > 27)) return HAIR;
    if (y > 17.2 && y < 25.8 && z < edge(y) && x < 3 && !(z < -4.4 && y < 20.8 + (-4.4 - z) * 0.9) && hypot(x + 1.6, z) > (y > 24.4 ? 1.75 : 0)) return CLOTH;
    return SKIN;
  });
  // Half-closed eyes.
  for (const s of [-1, 1]) for (const [a, b, dy, w, m] of [[0.42, 1.3, 0, 0.16, "paint #ded6bf"], [0.4, 1.32, 0.14, 0.1, "paint #4d4031"]]) g.bar(m, [0.7, 28.7 + dy, s * a], [0.36, 28.75 + dy, s * b], w, w);
  // The throne, open at the sides with small columns, on a rubble base over white supports.
  g.box(WHITE, -0.4, 0, 14, 13.6, -1, 2.4);
  g.box(RUBBLE, -0.4, 0, 15, 16.4, 2.4, 5.2);
  g.box(CREAM, -3.4, 0, 6, 11.4, 5.2, 13);
  g.box(CREAM, -5.6, 0, 1.4, 12, 13, 17.4);
  for (const s of [-1, 1]) {
    for (const x of [-6.4, -2, 2.4]) { g.skin(CREAM, [[5.2, 0.62], [5.9, 0.62], [6, 0.42], [12, 0.38], [12.2, 0.6], [12.8, 0.6]].map(([y, r]) => round(r, y, 14, x, s * 7.3))); }
    for (const [y0, y1, o] of [[12.7, 13.3, 0], [13.3, 13.9, 0.35], [13.9, 14.5, 0.7]]) g.box(CREAM, -2, s * 7, 10.6 + o, 2 + o, y0, y1);
  }
  // Lotus petals under his feet.
  for (let i = 0; i < 13; i++) { const a = (i / 12 - 0.5) * PI * 0.94, c = cos(a), z = 5.6 * sin(a), x = 5 + 3 * c; for (const [m, w, h, o] of [[TEAL, 1.5, 4, 0], [WHITE, 1, 3.7, 0.14]]) g.skin(m, [[2.1, 0.3], [2.9, 0.5], [h - 0.5, 0.42], [h, 0.05]].map(([y, k]) => round(w * k * 1.4, y, 8, x + o * c, z + o * sin(a))), { base: true }); }
  g.box(WHITE, 5.4, 0, 4.6, 10.6, -1, 3.9);
  let high = 0; for (const p of g.sets.values()) for (let i = 1; i < p.length; i += 3) high = max(high, p[i]);
  for (const p of g.sets.values()) for (let i = 1; i < p.length; i += 3) if (p[i] > 0) p[i] *= TOP / high;
  return g;
}

/** The hungry ghosts Nai Ngean, in blue, and Nang Thong, in red: thin giants with long necks and tongues down to their waists. They face +x. */
async function ghosts() {
  const g = shape(), SKIN = "paint #6b5a50", HAIR = "paint #1d1b1a", TONGUE = "paint #b5524c", BLUE = "paint #2d8fc4", RED = "paint #c32a22", EYE = "paint #efece2", STONE = "stone #8c8880";
  for (const [at, woman] of [[2.1, false], [-2.1, true]]) {
    const arms = woman
      ? [tube([[0, 5.75, 0.8, 0.17], [0.3, 4.75, 1.55, 0.13], [0.7, 5.6, 2, 0.1], [0.8, 5.95, 2, 0.12]], 0.1), tube([[0, 5.75, -0.8, 0.17], [0.3, 4.75, -1.6, 0.13], [0.7, 5.6, -2.2, 0.1], [0.8, 5.95, -2.25, 0.12]], 0.1)]
      : [1, -1].map((s) => tube([[0, 5.8, s * 0.8, 0.17], [0.05, 4.3, s * 1.35, 0.13], [0.25, 3, s * 1.75, 0.1], [0.35, 2.6, s * 1.85, 0.12]], 0.1));
    const solid = (x, y, z) => {
      const s = abs(z), ribs = y > 4.75 && y < 5.75 ? 0.035 * sin(y * 30) : 0;
      let d = join(egg(x, y - 5.35, z, 0.48, 0.75, 0.82) - ribs, egg(x - 0.08, y - 4.4, z, woman ? 0.6 : 0.45, 0.6, 0.6), 0.3);
      d = join(d, rod(x, y, s, [0, 5.75, 0.3], [0, 5.8, 0.85], 0.2, 0.2), 0.2);
      d = join(d, rod(x, y, z, [0, 5.9, 0], [0.05, 6.8, 0], 0.2, 0.17), 0.15);
      d = join(d, egg(x - 0.08, y - 7.2, z, 0.45, 0.62, 0.4), 0.12);
      if (woman) d = join(d, rod(x, y, s, [0.35, 5.35, 0.32], [0.5, 4.95, 0.34], 0.13, 0.16), 0.1);
      for (const arm of arms) d = join(d, arm(x, y, z), 0.12);
      d = join(d, rod(x, y, s, [0, 4.1, 0.35], [0.05, 2.1, 0.5], 0.3, 0.2), 0.2);
      d = join(d, rod(x, y, s, [0.05, 2.1, 0.5], [0, 0.35, 0.6], 0.21, 0.15), 0.08);
      d = join(d, rod(x, y, s, [0, 0.3, 0.6], [0.55, 0.2, 0.66], 0.17, 0.12), 0.1);
      // The cloth around the hips, and the hair.
      d = min(d, max(egg(x, y - 3.9, z, 0.68, 1.25, 0.86), y - 4.35, (woman ? 3.65 : 3.05) - y));
      return min(d, max(egg(x + 0.05, y - 7.3, z, 0.56, 0.7, 0.53), (x - 0.25) - max(0, y - 7.45) * 1.2, (woman ? 6.35 : 6.8) - y));
    };
    const part = shape();
    await sculpted(part, solid, [-1.2, 0, -2.7, 1.5, 8.2, 2.7], 0.065, 0.012, (x, y, z) => (y > 6.3 && egg(x + 0.05, y - 7.3, z, 0.56, 0.7, 0.53) > -0.03 && x < 0.28 + max(0, y - 7.45) * 1.2 ? HAIR : y < 4.37 && y > (woman ? 3.62 : 3.02) && abs(z) < 0.9 && hypot(x, z) < 1 ? (woman ? RED : BLUE) : SKIN));
    // The tongue hangs from the mouth, clear of the chest.
    part.bar(TONGUE, [0.45, 6.95, 0], [0.82, 6.7, 0], 0.24, 0.08); part.bar(TONGUE, [0.8, 6.75, 0], [0.86, 3.5, 0], 0.26, 0.08);
    for (const s of [-1, 1]) part.skin(EYE, [-0.09, -0.05, 0.05, 0.09].map((y, i) => round(i % 3 ? 0.11 : 0.04, 7.32 + y, 8, 0.44, s * 0.17)), { base: true });
    for (const [m, p] of part.sets) { if (!g.sets.has(m)) g.sets.set(m, []); for (let i = 0; i < p.length; i += 3) g.sets.get(m).push(p[i], p[i + 1] + 0.25, p[i + 2] + at); }
    g.normals ??= new Map();
    for (const [m, n] of part.normals) { if (!g.normals.has(m)) g.normals.set(m, []); for (const v of n) g.normals.get(m).push(v); }
  }
  g.skin(STONE, [round(4.6, -0.4, 32), round(4.6, 0.3, 32)]);
  return g;
}

/** The shrine of Na Ja Sa Tai Chue: a hall of three open floors on a high base, with balconies, dragon columns and orange roofs. The front faces +x. */
function shrine() {
  const g = shape(), BASE = "paint #a5625a", WALL = "paint #bfae93", DEEP = "paint #7c5a48", PINK = "paint #c99a90", RED = "paint #a62a22", TILE = "slate #c9722f", EDGE = "slate #a85a27", GREEN = "paint #3f7f6a", GOLD = "gold #d3a02c", TEAL = "paint #5aa79c", STEP = "stone #8d5148", DARK = "glass #2a2320";
  const box = (m, x0, x1, z0, z1, y0, y1) => g.box(m, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, y0, y1);
  const line = (m, points, w) => { for (let i = 1; i < points.length; i++) g.bar(m, points[i - 1], points[i], w); };
  /** A dragon as a waving body with a raised head and a crest, from `a` toward `b`. */
  const dragon = (a, b, size = 1) => {
    const at = (t, up) => a.map((v, i) => v + (b[i] - v) * t + (i === 1 ? up * size : 0)), wave = (t) => 0.35 + 0.35 * sin(t * PI * 4);
    line(GOLD, Array.from({ length: 11 }, (_, i) => at(i / 10, wave(i / 10))), 0.34 * size);
    for (let i = 0; i < 10; i++) g.bar(GREEN, at(i / 10, wave(i / 10) + 0.15), at((i + 0.3) / 10, wave(i / 10) + 0.55), 0.14 * size);
    line(GOLD, [at(1, 0.35), at(1.04, 0.95), at(1.13, 1.15), at(1.24, 1)], 0.42 * size); g.bar(GREEN, at(1.05, 1.15), at(0.96, 1.7), 0.16 * size); g.bar(RED, at(1.18, 0.85), at(1.28, 0.7), 0.16 * size);
  };
  /** A red column with a dragon wound around it. */
  const column = (x, z, y0, y1, r = 0.42) => {
    g.skin(RED, [round(r, y0, 12, x, z), round(r, y1, 12, x, z)]); g.skin(GOLD, [round(r * 1.5, y0, 12, x, z), round(r * 1.5, y0 + 0.35, 12, x, z)]); g.skin(GOLD, [round(r * 1.1, y1 - 0.7, 12, x, z), round(r * 1.7, y1 - 0.2, 12, x, z)]);
    const n = 15, h = (y1 - y0) * 0.72, at = (i) => { const a = (i / n) * PI * 3.5, k = r * 1.25; return [x + k * cos(a), y0 + 0.5 + (h * i) / n, z - k * sin(a)]; };
    for (let i = 0; i < n; i++) g.bar(i % 3 ? GOLD : GREEN, at(i), at(i + 1), r * 0.55);
    const top = y0 + 0.5 + h; g.bar(GOLD, [x + r, top, z], [x + r * 3.2, top + 0.35, z], r * 0.9); g.bar(GREEN, [x + r, top + 0.3, z], [x + r * 0.9, top + 0.95, z], r * 0.5);
  };
  /** Rails along a balcony's front and sides, with gold tips on the posts. */
  const rail = (x0, x1, z0, z1, y) => {
    const run = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 2.6); for (const [h, w] of [[0.95, 0.2], [0.2, 0.2]]) g.bar(PINK, [a[0], y + h, a[1]], [b[0], y + h, b[1]], w); g.bar(TEAL, [a[0], y + 0.57, a[1]], [b[0], y + 0.57, b[1]], 0.08, 0.5); for (let i = 0; i <= n; i++) { const p = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n]; g.bar(PINK, [p[0], y, p[1]], [p[0], y + 1.1, p[1]], 0.26); g.bar(GOLD, [p[0], y + 1.1, p[1]], [p[0], y + 1.4, p[1]], 0.16); } };
    run([x1, z0], [x1, z1]); run([x0, z0], [x1, z0]); run([x0, z1], [x1, z1]);
  };
  /** A tiled roof whose eaves curve up toward the corners. `ridge` runs along z, unless `cross`. */
  const roof = (x0, x1, z0, z1, y, h, { cross = false, lift = 1.1, dragons = 2, size = 1 } = {}) => {
    const n = 10, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = (x1 - x0) / 2, d = (z1 - z0) / 2, ring = (k, up) => {
      // From the eaves (0) to the ridge (1), steeper near the top.
      const a = cross ? w * (1 - 0.3 * k) : w * (1 - k * 0.985), b = cross ? d * (1 - k * 0.985) : d * (1 - 0.3 * k), curl = lift * (1 - k) ** 3, out = [];
      for (const [p, q] of [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]) for (let i = 0; i < n; i++) { const t = i / n, c = abs(2 * t - 1) ** 5; out.push([cx + a * (p[0] + (q[0] - p[0]) * t), y + up + curl * c, cz + b * (p[1] + (q[1] - p[1]) * t)]); }
      return out;
    };
    g.skin(RED, [ring(0.1, -0.55), ring(0, -0.3)], { base: true, cap: false }); g.skin(GREEN, [ring(0, -0.3), ring(0, 0)], { cap: false });
    g.skin(TILE, [0, 0.2, 0.45, 0.72, 1].map((k) => ring(k, h * k ** 1.35)));
    // Raised lines of tiles down both long sides.
    const long = cross ? w : d, many = Math.floor(long * 2 / 0.9);
    for (let i = 1; i < many; i++) { const t = -1 + (2 * i) / many; if (abs(t) > 0.7) continue; for (const s of [-1, 1]) for (const [k, m] of [[0, 0.45], [0.45, 1]]) { const p = (v) => (cross ? [cx + t * w, y + h * v ** 1.35 + 0.05, cz + s * d * (1 - v * 0.985)] : [cx + s * w * (1 - v * 0.985), y + h * v ** 1.35 + 0.05, cz + t * d]); g.bar(EDGE, p(k), p(m), 0.16); } }
    const top = y + h + 0.25, r = 0.7 * long, end = (t, up = 0) => (cross ? [cx + t, top + up, cz] : [cx, top + up, cz + t]);
    g.bar(GREEN, end(-r), end(r), 0.4, 0.6);
    for (const s of [-1, 1]) line(GREEN, [end(s * r), end(s * (r + 0.5), 0.5), end(s * (r + 0.6), 1.5)], 0.34 * size);
    for (let i = 0; i < dragons / 2; i++) for (const s of [-1, 1]) { const span = r / (dragons / 2), a = r - i * span; dragon(end(s * (a - 0.5), 0.3), end(s * (a - span * 0.72), 0.3), size); }
    g.skin(GOLD, [[0.3, 0.15], [0.7, 0.5], [1.2, 0.5], [1.6, 0.1]].map(([u, k]) => round(k * size, top + u * size, 10, ...(([p, , q]) => [p, q])(end(0)))));
    // The ridges to the corners.
    for (const i of [0, n, 2 * n, 3 * n]) line(GREEN, [ring(0, 0.15)[i], ring(0.45, h * 0.45 ** 1.35 + 0.15)[i], ring(1, h + 0.1)[i]], 0.3);
  };
  // The high base with its windows, and three floors that step in as they rise.
  box(BASE, -14.5, 16.3, -29.6, 32.6, -0.6, 3.1);
  for (let z = -27; z < 32; z += 3.4) if (abs(z + 0.5) > 7) box(DARK, 16.3, 16.36, z - 0.8, z + 0.8, 1, 2.5);
  const FLOORS = [[-29.6, 32.6, 3.1, 8.3, 12.2], [-21.5, 22, 8.3, 13.4, 11.4], [-18.3, 18.6, 13.4, 18.3, 10.4]];
  FLOORS.forEach(([z0, z1, y0, y1, x], f) => {
    const out = [16.3, 15.4, 14.4][f];
    box(PINK, -14.5, out, z0, z1, y0 - 0.45, y0); box(WALL, -13.8, x, z0 + 2, z1 - 2, y0, y1);
    rail(-14, out - 0.2, z0 + 0.2, z1 - 0.2, y0);
    const n = [10, 8, 6][f];
    for (let i = 0; i < n; i++) {
      const z = z0 + 1.6 + ((z1 - z0 - 3.2) * i) / (n - 1); column(out - 1.1, z, y0, y1 - 0.5);
      // Painted panels between the columns, with round windows on the first floor.
      if (i + 1 < n) { const w = (z1 - z0 - 3.2) / (n - 1), m = z + w / 2; if (abs(m) < 3.4) { box(DARK, x, x + 0.08, m - 1.8, m + 1.8, y0, y1 - 1.3); box(GOLD, x, x + 0.12, m - 2, m + 2, y1 - 1.3, y1 - 0.9); } else { box(TEAL, x, x + 0.06, m - w * 0.36, m + w * 0.36, y0 + 0.6, y0 + 1.5); box(DEEP, x, x + 0.06, m - w * 0.36, m + w * 0.36, y0 + 1.8, y1 - 1.2); box(GOLD, x + 0.02, x + 0.1, m - w * 0.2, m + w * 0.2, y0 + 2.3, y1 - 1.9); } }
    }
    box(RED, out - 1.5, out - 0.7, z0 + 1, z1 - 1, y1 - 1, y1 - 0.45);
  });
  // The two sides end in roofs of their own. The main roof has a raised middle.
  roof(-14.5, 15.8, 21.6, 33.4, 9.6, 3, { cross: true, size: 0.9 }); box(WALL, -13, 13, 23, 32, 8.3, 9.4);
  roof(-14.5, 15.8, -30.4, -21.2, 9.6, 2.7, { cross: true, size: 0.9 }); box(WALL, -13, 13, -29.4, -22.4, 8.3, 9.4);
  roof(-15.8, 16, -20.6, 20.9, 18.4, 3.1, { lift: 1.4, dragons: 4, size: 1.1 }); roof(-8, 8.2, -9, 9.3, 20.7, 2, { lift: 0.6, dragons: 2, size: 1.1 });
  // The entrance: wide stairs under a tiled porch on four dragon columns.
  for (let i = 0; i < 14; i++) box(STEP, 16.2, 26 - i * 0.65, -4.4, 3, -0.4, 0.22 * (i + 1));
  for (const x of [17.6, 26.2]) for (const z of [-6, 4.6]) column(x, z, 0, 8.4, 0.62);
  box(RED, 17, 26.8, -6.6, 5.2, 8.4, 9); for (const z of [-3.6, 2.2]) box(GOLD, 26.8, 26.9, z - 2, z + 2, 8.45, 8.95);
  roof(15.8, 28.6, -8.6, 7.2, 9.5, 2.7, { size: 1.2, dragons: 2, lift: 0.9 });
  // The pool in the court, with its round steps and the golden statue.
  g.skin(TEAL, [round(9.4, -0.4, 40, 60.7, -14.5), round(9.4, 0.9, 40, 60.7, -14.5)], { cap: false }); g.skin("water #5fae9f", [round(9.3, 0.3, 40, 60.7, -14.5), round(9.3, 0.35, 40, 60.7, -14.5)]);
  g.skin(STEP, [[-0.4, 6], [1, 6], [1, 4.9], [1.7, 4.9], [1.7, 3.9], [2.4, 3.9], [2.4, 3], [3.2, 3]].map(([y, r]) => round(r, y, 40, 60.7, -14.5)));
  const at = (x, y, z) => [60.7 + x, 3.2 + y, -14.5 + z];
  g.skin(GOLD, [[0, 2.6], [0.8, 2.9], [1.4, 2.2], [2.4, 1.5], [3.2, 0.9]].map(([y, r]) => round(r, 3.2 + y, 14, 60.7, -14.5)));
  g.skin(GOLD, [[2.4, 0.8], [3.4, 1], [4.6, 0.85], [5.3, 1], [5.6, 0.4], [5.8, 0.55], [6.3, 0.66], [6.8, 0.45], [7.2, 0.2]].map(([y, r]) => round(r, 3.2 + y, 14, 61.1, -14.5)));
  for (const s of [-1, 1]) { line(GOLD, [at(0.4, 5.1, s * 0.9), at(1.2, 4.3, s * 1.5), at(1.7, 4.8, s * 0.7)], 0.45); line(GOLD, [at(0.4, 2.9, s * 0.4), at(1.1, 1.9, s * 0.8), at(1.2, 0.9, s * 0.7)], 0.55); }
  for (let i = 0; i < 9; i++) { const a = PI * (0.55 + (i / 8) * 0.9), y = 3.6 + 3 * sin((i / 8) * PI); dragon(at(1.6 * cos(a), 0.8, -2 * sin(a)), at(2 * cos(a), y, -2.6 * sin(a)), 1.1); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; line(GOLD, [[60.7 + 5.4 * cos(a), 1, -14.5 - 5.4 * sin(a)], [60.7 + 5.7 * cos(a), 1.9, -14.5 - 5.7 * sin(a)], [60.7 + 6.5 * cos(a), 2.3, -14.5 - 6.5 * sin(a)]], 0.4); }
  return g;
}

const COMMONS = "https://commons.wikimedia.org/wiki/File:", MAP = { credit: "OpenStreetMap contributors", license: "ODbL-1.0" };
const ALL = {
  shrine: [shrine, { id: "na-ja-sa-tai-chue-shrine", name: "Na Ja Sa Tai Chue Shrine", building: "w771229593", replaces: ["w771229594", "w771229595", "w771229599", "r10696879"], source: "https://www.openstreetmap.org/way/771229593", at: [13.32871, 100.92342], turn: 187, notes: `The outlines are the map's. No height was found, so about 24 m to the ridge is measured from the photo against the width of the front. The hall has four floors with its base (https://saensukcity.com/najathai.html). The roofs, columns, colors, porch and golden statue are estimated from ${COMMONS}ศาลเจ้าหน่าจาซาไท้จื้อ.JPG, and the back isn't in it.` }],
  buddha: [buddha, { id: "wat-thammanimit-buddha", name: "Golden Buddha of Wat Thammanimit", building: "w1278476046", source: "https://www.openstreetmap.org/way/1278476046", at: [13.37723, 101.00121], turn: 159, notes: `The statue is 34 m tall (https://mgronline.com/local/detail/9660000055257). Counting that from the ground to the tip makes the throne as wide as the outline on the map. The pose, the throne and the colors are estimated from ${COMMONS}Wat_Tham_Nimit_Chonburi_Thailand.JPG and ${COMMONS}พระพุทธมงคลนิมิตต์.jpg` }],
  ghosts: [ghosts, { id: "wat-saen-suk", name: "Wat Saen Suk Hell Garden", building: "r17719282", source: "https://www.openstreetmap.org/relation/17719282", at: [13.29935, 100.9155], turn: 180, notes: `The map has the temple's grounds but not its statues. Their spot in the grounds, the way they face and their height of about 8 m are estimates, the height from the smaller statues around them. The poses and colors are from ${COMMONS}The_central_area_of_Wang_Saen_Suk,_featuring_the_Pretas_and_tortured_souls,_June_2013.jpg and ${COMMONS}Wat_Saen_Suk_.jpg` }],
};
const [folder, by, only] = process.argv.slice(2);
if (!folder || !by) throw new Error("Give the place's folder and your GitHub username.");
if (folder === "preview") { for (const [k, f] of Object.entries({ shrine, buddha, ghosts })) writeFileSync(path(by, `${k}.glb`), glb(await f())); process.exit(); }
const out = mkdtempSync(path(tmpdir(), "chonburi-"));
try {
  for (const [key, [draw, about]] of Object.entries(ALL)) {
    if (only && only !== key) continue;
    const file = path(out, `${key}.glb`);
    writeFileSync(file, glb(await draw()));
    await addLandmark(folder, file, { ...MAP, ...about, by }, console.log);
  }
} finally { rmSync(out, { recursive: true }); }

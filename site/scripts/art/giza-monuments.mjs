// The three great pyramids and the Great Sphinx of Giza, as they stand today, drawn from published dimensions.
//   node site/scripts/art/giza-monuments.mjs khufu khufu.glb      also khafre, menkaure and sphinx
//   npm run landmark -- places/eg/giza khufu.glb ...              places/eg/giza/LESSONS.md has the four whole commands
// Plans come from OpenStreetMap's outlines. Sizes come from the pages named in places/eg/giza/buildings/. Proportions that no page gives were read from openly licensed photos on Wikimedia Commons, listed in places/eg/giza/SOURCES.md.
import { writeFileSync } from "node:fs";
import { along, glb, shape } from "./tools.mjs";

const { PI, sin, cos, abs, min, max, round, sqrt, sign } = Math, [what, file = `${what}.glb`] = process.argv.slice(2), s = shape();
/** Always the same number from 0 to 1 for the same two, so the model comes out the same every time. */
const roll = (a, b = 0, c = 0) => { let n = Math.imul(a + 7919, 374761393) ^ Math.imul(b + 104729, 668265263) ^ Math.imul(c + 1299709, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
/** Smooth noise from -1 to 1. */
const drift = (x, y, seed = 0) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (a, b) => roll(i + a, j + b, seed); return ((q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v) * 2 - 1; };

/**
 * A pyramid of stone courses. `half` is half its base from west to east and from south to north, `slope` its rise for each meter inward, and `top` its height today.
 * `count` is how many courses, `across` how many blocks each side is divided into. `smooth(side, u, up)` says where the casing is left, and `inside` how deep the bare core lies behind it.
 * `gap(side, u, up)` cuts holes. Sides are south, east, north and west, and `u` runs along them in meters from the middle, to the right as seen from outside.
 */
function pyramid({ half: [hx, hy], slope, top, count, across, first, core, casing, inside = 0, smooth = () => false, gap = () => 0, rough = 0.16 }) {
  // The lowest courses are the thickest, and each a little different from the next.
  const heights = Array.from({ length: count }, (_, i) => (0.62 + (first - 0.62) * Math.exp(-i / (count * 0.09))) * (0.86 + 0.28 * roll(i, 1))), all = heights.reduce((n, h) => n + h, 0), levels = [0];
  for (const h of heights) levels.push(levels.at(-1) + (h * top) / all);
  /** The wall of one course at some height: `plane` is the height whose width it has. */
  const ring = (i, up, plane) => Array.from({ length: 4 * across }, (_, k) => {
    const side = Math.floor(k / across), t = (k % across) / across, in_ = plane / slope, w = side % 2 ? hy - in_ : hx - in_, u = (t * 2 - 1) * w, cased = smooth(side, u, up);
    const wear = k % across ? inside * !cased + gap(side, u, up) + (cased ? 0 : (roll(i, k, 3) - 0.35) * 2 * rough + 0.5 * rough * drift(u / 9, up / 5, side)) : inside * !cased + rough;
    const d = (side % 2 ? hx - in_ : hy - in_) - wear, c = k % across ? u : -d;
    // At a corner both walls step back together.
    return { p: [[c, up, d], [d, up, -c], [-c, up, -d], [-d, up, c]][side], cased };
  });
  let below = null;
  for (let i = 0; i < count; i++) {
    const low = ring(i, levels[i], levels[i]), n = low.length, mid = (levels[i] + levels[i + 1]) / 2;
    const high = low.map((q, k) => { const cased = q.cased && low[(k + 1) % n].cased; const slanted = ring(i, levels[i + 1], levels[i + 1])[k]; return cased || q.cased ? slanted : { p: [q.p[0], levels[i + 1], q.p[2]], cased: false }; });
    if (i === 0) below = low.map((q) => ({ p: [q.p[0], -3, q.p[2]], cased: q.cased }));
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n, face = low[k].cased && low[m].cased ? casing : core;
      // The step on top of the course below, then this course's own wall.
      s.quad(core, below[k].p, below[m].p, low[m].p, low[k].p);
      s.quad(typeof face === "function" ? face(mid) : face, low[k].p, low[m].p, high[m].p, high[k].p);
    }
    below = high;
  }
  below.forEach((q, k) => s.tri(core, [0, top, 0], q.p, below[(k + 1) % below.length].p));
}

/** A body that lies along the east axis. `at` gives, for each spot east, its [height, half width, middle to the north]. `bulge` gives the width at each share of the height. */
function lying(m, from, to, step, at, { bulge = [[0, 1], [0.5, 0.96], [0.78, 0.86], [0.92, 0.66], [1, 0.36]], wear = () => 0, points = 22 } = {}) {
  const n = round((to - from) / step), rows = Array.from({ length: n + 1 }, (_, i) => {
    const x = from + ((to - from) * i) / n, [h, w, mid] = at(x), side = (dir) => Array.from({ length: points + 1 }, (_, k) => { const v = k / points, up = h * v; return [x + wear(x, up, dir) * 0.3, k ? up : -1.5, -(mid + dir * max(0.02, w * along(bulge, v) + wear(x, up, dir)))]; });
    return [...side(-1), ...side(1).reverse()];
  });
  const name = (y, x) => (typeof m === "function" ? m(y, x) : m);
  for (let i = 0; i < n; i++) for (let k = 0; k + 1 < rows[i].length; k++) { const [a, b, c, d] = [rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1]]; s.quad(name((a[1] + c[1]) / 2, a[0]), a, b, c, d); }
  for (const [r, flip] of [[rows[0], 1], [rows[n], 0]]) for (let k = 0; k < points; k++) { const [a, b, c, d] = [r[k], r[k + 1], r[r.length - 2 - k], r[r.length - 1 - k]]; if (flip) s.quad(name(a[1], a[0]), a, b, c, d); else s.quad(name(a[1], a[0]), d, c, b, a); }
}

const SHAPES = {
  // Today 138.5 m, and 146.6 m when new. The casing is gone, so the core starts a little inside the old base of 230.3 m.
  khufu() {
    const CORE = "stone #b99b6f", north = (side, u, up) => (side === 2 ? (up > 13 && up < 24 && u > -13.5 && u < -1.5 ? 3.2 : up > 5.5 && up < 9 && abs(u) < 1.6 ? 2.6 : 0) : 0);
    pyramid({ half: [113.2, 113.9], slope: 1.282, top: 138.5, count: 201, across: 30, first: 1.45, core: CORE, casing: CORE, gap: north, rough: 0.2 });
    // The first entrance, 7.3 m east of the middle of the north side and 17 m up, under two pairs of leaning beams.
    for (const [w, up, back] of [[3.1, 17.2, 0], [4.4, 18.4, 0.5]]) for (const e of [-1, 1]) { const z = -(113.9 - up / 1.282) + 0.6 + back; s.bar("stone #cdb48b", [7.3 + e * w, up, z], [7.3, up + w * 0.86, z], 1.5, 2.4); }
    s.box("stone #5a4a38", 7.3, -(113.9 - 16 / 1.282) + 1.9, 1.3, 0.6, 15.6, 17);
  },
  // Today 136.4 m, and 143.5 m when new. The smooth casing is left on about the top third, with a ragged lower edge.
  khafre() {
    pyramid({ half: [107.6, 107.6], slope: 1.3333, top: 136.4, count: 186, across: 30, first: 1.3, core: "stone #bd9f74", casing: (up) => (up > 128 ? "stone #bfa67e" : "stone #c9b38b"), inside: 1.5, rough: 0.24,
      smooth: (side, u, up) => up > 97 + 4.5 * drift(u / 7, side * 5, 11) + 2 * drift(u / 2.5, side * 9, 12) + (up > 131 ? 9 * roll(round(u), side) : 0) });
  },
  // Today 61 m, and 65.5 m when new. The lowest courses of its granite casing are left, and the north side has a breach.
  menkaure() {
    pyramid({ half: [51.1, 52.3], slope: 1.2497, top: 61, count: 76, across: 34, first: 1.15, core: "stone #b3916a", casing: "stone #a4846d", inside: 0.9, rough: 0.2,
      smooth: (side, u, up) => up < 6.4 + 2.6 * drift(u / 6, side * 5, 21) - (side === 3 ? 2 : 0),
      gap: (side, u, up) => (side === 2 && up > 14 && up < 39 ? 5.5 * min(1, max(0, (3.4 - (up - 14) * 0.07 - abs(u - 0.5)) * 1.4)) : 0) });
    s.box("stone #4e3d2d", 0, -(52.3 - 4.8 / 1.2497) + 0.7, 1.4, 1.2, 3.6, 5);
  },
  sphinx() {
    // Its three kinds of stone: the restored blocks low down, the weathered bands of the body, and the harder head.
    const BLOCKS = "ashlar #c3a97e", BODY = "stone #b8986a", DARK = "stone #aa8a5e", HEAD = "stone #b28d5d", SHADE = "stone #7d6142";
    const band = (up) => along([[0, 0], [4.6, 0], [5, -0.35], [5.8, 0.1], [6.6, -0.05], [7, -0.5], [7.6, 0.05], [8.6, 0.1], [9, -0.45], [9.7, 0.1], [10.5, 0], [10.9, -0.4], [11.5, 0.12], [14, 0]], up);
    const worn = (x, up, dir) => (up > 4.5 ? band(up + 0.3 * drift(x / 6, dir * 3, 5)) + 0.22 * drift(x / 1.7, up / 0.9, 6 + dir) : 0);
    const kind = (up) => (up < 4.6 ? BLOCKS : up > 8.8 && up < 9.3 ? DARK : BODY);
    // The body, from the rump in the west to the chest in the east.
    const high = [[-43.9, 0.4], [-43.2, 4.5], [-41.8, 8], [-39, 10.6], [-35, 12.2], [-30, 12.7], [-20, 12.3], [-8, 12.5], [2, 12.8], [8, 13.3], [10.2, 13], [11.4, 11.4], [12.6, 8.8], [13.8, 5.6], [15, 2.6], [15.4, 0.4]], wide = [[-43.9, 2], [-42.5, 5], [-38, 7], [-32, 6.8], [-20, 5.6], [-6, 5.6], [2, 6.2], [6, 7.6], [11, 7.2], [15.4, 5.4]];
    lying(kind, -43.9, 15.4, 0.62, (x) => [along(high, x) + 0.15 * drift(x / 2, 1, 4), along(wide, x), 0.3], { wear: worn, points: 26 });
    // The haunches with the hind paws, and the forelegs, which lie 16 m clear of the chest.
    for (const [dir, mid] of [[1, 6.15], [-1, -5.95]]) lying(BLOCKS, -42.6, -17, 0.8, (x) => [along([[-42.6, 0.6], [-41.5, 4], [-38, 7.6], [-33, 8.6], [-28.5, 7.4], [-25, 5], [-22, 2.9], [-18.6, 2.3], [-17.4, 1.7], [-17, 0.4]], x), along([[-42.6, 0.8], [-40, 2.4], [-35, 3.5], [-18, 3.4], [-17, 2.6]], x), mid], { bulge: [[0, 1], [0.4, 0.97], [0.7, 0.8], [0.9, 0.5], [1, 0.16]], points: 12, wear: (x, up) => 0.08 * drift(x, up, 30 + dir) });
    for (const [dir, mid] of [[1, 4.85], [-1, -5.35]]) {
      lying(BLOCKS, -1, 31.2, 0.6, (x) => [along([[-1, 0.5], [1, 4.4], [9, 4.7], [16, 4.1], [25, 3.5], [28.5, 3.2], [30, 2.6], [30.9, 1.5], [31.2, 0.5]], x), along([[-1, 2.4], [2, 3.4], [5, 4], [9, 3], [14, 2.35], [27, 2.25], [30, 2.1], [31.2, 1.5]], x), mid + (x < 9 ? dir * 0.5 : 0)], { bulge: [[0, 1], [0.7, 0.98], [0.9, 0.86], [1, 0.62]], points: 10 });
      for (const g of [-1.1, 0, 1.1]) s.bar(SHADE, [30.35, 2.4, -(mid + g)], [31.35, 0.1, -(mid + g)], 0.14);
    }
    // The granite stele of Thutmose IV in front of the chest, and the old blocks of masonry along the south side.
    s.box("stone #75645a", 15.9, 0, 0.7, 2.18, -1, 3.2); s.box("stone #75645a", 15.9, 0, 0.7, 1.5, 3.2, 3.6);
    s.box(BLOCKS, 2.4, 7.7, 5.2, 3, -1, 3.8); s.box(BLOCKS, 2.4, 9, 7.4, 2, -1, 1.6); s.box(BLOCKS, -9, 6.6, 2.8, 2.4, -1, 2.2);

    // The head. `E` is the front edge of the headdress, and heights count from the chin.
    const E = 8.4, CHIN = 14.35, y = (h) => CHIN + h, N = 26;
    // The neck widens into the shoulders.
    const neck = [[-2.6, 7.6, 3.9, 5], [-1.8, 6.6, 2.6, 4.2], [-0.9, 6, 1.7, 3.6], [0, 5.75, 1.4, 3.35], [0.8, 5.7, 1.3, 3.3], [1.5, 5.6, 1, 3.3]].map(([h, back, front, w], j) => Array.from({ length: 2 * N }, (_, k) => { const a = (k / N) * PI, c = cos(a), d = sin(a), r = 1 + 0.03 * drift(k / 3, j * 1.7, 40); return [E - 2.1 + (c > 0 ? (front + 2.1) * c : (back - 2.1) * c) * r, y(h), -w * d * r]; }));
    s.skin(DARK, neck, { cap: false });
    // The headdress: a flat front with the face in it, flaring sides and a rounded back that ends level with the mouth.
    const cloth = [[1.2, 6.15, 4.75], [1.5, 6.25, 4.85], [2.2, 6.15, 4.6], [3, 5.7, 4.2], [3.8, 5, 3.75], [4.5, 4.2, 3.25], [5.1, 3.2, 2.65], [5.5, 2.3, 2.05], [5.78, 1.3, 1.35], [5.85, 0.5, 0.6]];
    const nemes = cloth.map(([h, back, w], j) => [...Array.from({ length: N + 1 }, (_, k) => { const a = PI / 2 + (k / N) * PI, r = 1 + 0.012 * drift(k / 2, j * 2, 41) + (j < 9 && k % 2 ? -0.006 : 0); return [E + back * cos(a) * r, y(h) + (j ? 0 : 0.12 * roll(k, 5)), -w * sin(a) * r]; }), ...Array.from({ length: 9 }, (_, k) => [E + 0.04, y(h), w * (1 - ((k + 1) / 10) * 2)])]);
    s.skin(HEAD, nemes, { base: true });
    // The face, as a surface that bulges out of the headdress. `u` runs from its right ear to its left, seen from the front.
    const front = [[0, 1.9], [0.12, 2.75], [0.45, 2.95], [0.8, 2.8], [1, 2.95], [1.2, 3.15], [1.38, 2.95], [1.5, 3.12], [1.7, 2.85], [2, 2.62], [2.4, 2.72], [2.9, 2.6], [3.3, 2.32], [3.7, 2.5], [3.95, 2.4], [4.4, 2.2], [4.9, 1.8], [5.3, 1.25], [5.6, 0.7], [5.8, 0.1]], broad = [[0, 1.2], [0.4, 1.75], [1.2, 2.25], [2.4, 2.5], [3.5, 2.5], [4.4, 2.3], [5.1, 1.75], [5.6, 1], [5.8, 0.4]];
    const dent = (u, h, u0, h0, a, b, d) => d * Math.exp(-(((u - u0) / a) ** 2) - ((h - h0) / b) ** 2), COLS = 36, ROWS = 48;
    const face = Array.from({ length: ROWS + 1 }, (_, j) => { const h = (5.8 * j) / ROWS, f = along(front, h), w = along(broad, h); return Array.from({ length: COLS + 1 }, (_, k) => {
      const t = (k / COLS) * 2 - 1, u = t * w, round_ = sqrt(max(0, 1 - abs(t) ** 2.6)); let x = f * round_;
      for (const e of [-1, 1]) x += -dent(u, h, e * 0.98, 3.32, 0.52, 0.24, 0.34) + dent(u, h, e * 0.98, 3.3, 0.33, 0.13, 0.2) + dent(u, h, e * 1, 3.78, 0.6, 0.14, 0.12) + dent(u, h, e * 1.15, 2.35, 0.55, 0.5, 0.12) - dent(u, h, e * 0.62, 1.75, 0.2, 0.35, 0.1);
      // The nose is gone, and left a flat scar with two chisel marks.
      x += -dent(u, h, 0, 2.35, 0.48, 0.55, 0.14) + dent(u, h, 0, 3.2, 0.24, 0.5, 0.2) - dent(u, h, 0, 1.36, 0.75, 0.05, 0.1) + 0.03 * drift(u * 3, h * 3, 42);
      return [E + max(0.02, x), y(h), -u];
    }); });
    for (let j = 0; j < ROWS; j++) for (let k = 0; k < COLS; k++) s.quad(HEAD, face[j][k], face[j][k + 1], face[j + 1][k + 1], face[j + 1][k]);
    // Under the chin, where the beard broke off.
    for (let k = 0; k < COLS; k++) s.tri(DARK, [E, y(0.05), 0], face[0][k + 1], face[0][k]);
    // The ears, and the band over the forehead.
    for (const e of [-1, 1]) { s.bar(HEAD, [E + 0.35, y(2.35), e * 2.62], [E + 0.42, y(3.75), e * 2.78], 0.5, 0.36); s.bar(SHADE, [E + 0.62, y(2.75), e * 2.68], [E + 0.66, y(3.45), e * 2.76], 0.14, 0.12); }
  },
};
if (!SHAPES[what]) throw new Error(`Say which one: ${Object.keys(SHAPES).join(", ")}`);
SHAPES[what]();
writeFileSync(file, glb(s));
let count = 0, bad = 0, top = 0; for (const p of s.sets.values()) { count += p.length / 9; p.forEach((v, i) => { if (!Number.isFinite(v)) bad++; if (i % 3 === 1) top = max(top, v); }); }
console.log(`${file}: ${count} triangles, ${bad} bad numbers, ${top.toFixed(1)} m tall`);

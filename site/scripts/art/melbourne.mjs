// Draws Melbourne's landmarks: Flinders Street Station, the Royal Exhibition Building, the State Library, the Melbourne Cricket Ground and Princes Bridge.
//   node site/scripts/art/melbourne.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as flinders-street-station, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone. Run all of it again after "npm run new", which takes the models off the map.
// Outlines and heights are measured in the City of Melbourne's Digital Surface Model of 2018, which has a height every 10 cm (CC BY 4.0). Windows, ornaments and colors are estimated from openly licensed photos on Wikimedia Commons. No drawing or model was copied.
// Each building has axes of its own: x runs along it, n is to the left of that, and heights are meters above the sea until the end.
import fs from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, lift, masonry, sides } from "./masonry.mjs";

const { PI, abs, cos, hypot, max, round: near, sin, tan } = Math;
const GLASS = "glass #39434a", IRON = "metal #4a4f50", GOLD = "gold #cfa545";

/** The shared tools, with bars whose faces point outward, as in munich.mjs. The shared ones point inward and catch the light on the wrong side. */
function tools() {
  const k = masonry(), { s } = k, unit = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  s.bar = (m, a, b, w, h = w) => {
    const d = unit(b.map((v, i) => v - a[i])), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (p, i, j) => p.map((v, n) => v + (side[n] * i * w) / 2 + (up[n] * j * h) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [x, y] = c[(n + 1) % 4]; s.quad(m, at(a, x, y), at(a, i, j), at(b, i, j), at(b, x, y)); });
    s.quad(m, ...[...c].reverse().map(([i, j]) => at(b, i, j))); s.quad(m, ...c.map(([i, j]) => at(a, i, j)));
  };
  return Object.assign(k, {
    /** A block with four upright walls and a flat top. */
    mass(m, [x0, x1, n0, n1], y0, y1, top = m) { s.skin(m, [y0, y1].map((y) => lift(box(x0, x1, n0, n1), y)), { cap: false }); k.lid(top, box(x0, x1, n0, n1), y1); },
    /** Glass behind an opening, with upright and level bars. */
    lights: (bars = 1, rows = 1, m = "paint #e2dccd", glass = GLASS, wide = 0.12) => (h, e) => {
      const f = h.side0; k.pane(glass, f, h.u0, h.u1, h.y0, h.y1, e + 0.01);
      for (let i = 1; i <= bars; i++) { const u = h.u0 + ((h.u1 - h.u0) * i) / (bars + 1); k.block(m, f, u - wide / 2, u + wide / 2, h.y0, h.y1, e + 0.01, e + 0.12); }
      for (let i = 1; i <= rows; i++) { const y = h.y0 + ((h.y1 - h.y0) * i) / (rows + 1); k.block(m, f, h.u0, h.u1, y - wide / 2, y + wide / 2, e + 0.01, e + 0.1); }
    },
    /** A wall whose openings know their side. */
    front(m, f, u0, u1, y0, y1, d, holes) { k.wall(m, f, u0, u1, y0, y1, d, holes.map((h) => ({ deep: 0.35, ...h, side0: f }))); },
    /** A band that stands out from a side. */
    band(m, f, u0, u1, y0, y1, out, d = 0) { k.block(m, f, u0, u1, y0, y1, d, d + out); },
    /** A raised arch around an opening, `r` its half width and `y` where it springs. */
    arch(m, f, u, y, r, wide = 0.35, out = 0.15, d = 0, n = 14) { k.hoop(m, f, [u, y], [[r + wide, d], [r + wide, d + out], [r, d + out], [r, d]], n, 0, 0.5); },
    /** A roof over a rectangle with its ridge along x or along n. */
    gable(m, [x0, x1, n0, n1], low, high, along = "x", at) {
      const P = (x, n, y) => [x, y, -n];
      if (along === "x") { const c = at ?? (n0 + n1) / 2; s.quad(m, P(x0, n0, low), P(x1, n0, low), P(x1, c, high), P(x0, c, high)); s.quad(m, P(x1, n1, low), P(x0, n1, low), P(x0, c, high), P(x1, c, high)); s.tri(m, P(x1, n0, low), P(x1, n1, low), P(x1, c, high)); s.tri(m, P(x0, n1, low), P(x0, n0, low), P(x0, c, high)); }
      else { const c = at ?? (x0 + x1) / 2; s.quad(m, P(x1, n0, low), P(x1, n1, low), P(c, n1, high), P(c, n0, high)); s.quad(m, P(x0, n1, low), P(x0, n0, low), P(c, n0, high), P(c, n1, high)); s.tri(m, P(x0, n0, low), P(x1, n0, low), P(c, n0, high)); s.tri(m, P(x1, n1, low), P(x0, n1, low), P(c, n1, high)); }
    },
    /** A dome over a square or a many-sided plan, from [distance to a side, height] steps. The first side faces `turn` degrees. */
    dome(m, x, n, steps, count = 8, turn = 0, deep = 1) { const g = 1 / cos(PI / count); s.skin(m, steps.map(([r, y]) => Array.from({ length: count }, (_, i) => { const a = (turn * PI) / 180 + ((i + 0.5) / count) * 2 * PI; return [x + max(r, 0.02) * g * cos(a), y, -(n + max(r, 0.02) * g * sin(a) * deep)]; })), { cap: steps.at(-1)[0] > 0.05 }); },
    /** Ribs over such a dome: at its corners, and `more` between them on each side. */
    ribs(m, x, n, steps, count, turn, more, wide = 0.22, deep = 1) {
      const g = 1 / cos(PI / count), corner = (i, r) => { const a = (turn * PI) / 180 + ((i + 0.5) / count) * 2 * PI; return [r * g * cos(a), r * g * sin(a) * deep]; };
      for (let i = 0; i < count; i++) for (let j = 0; j <= more; j++) { const at = ([r, y]) => { const p = corner(i, r + 0.05), q = corner(i + 1, r + 0.05), t = j / (more + 1); return [x + p[0] + (q[0] - p[0]) * t, y + 0.03, -(n + p[1] + (q[1] - p[1]) * t)]; }; for (let e = 0; e + 1 < steps.length; e++) s.bar(m, at(steps[e]), at(steps[e + 1]), wide, 0.16); }
    },
    urn(m, x, n, y, r = 0.35) { k.turned(m, x, n, [[r * 0.8, y], [r * 0.5, y + r * 0.6], [r, y + r * 1.6], [r * 0.7, y + r * 2.6], [r * 0.2, y + r * 3.2], [0, y + r * 4.2]], 8); },
    pole(x, n, y0, y1, m = "paint #e8e6e0") { k.turned(m, x, n, [[0.11, y0], [0.05, y1], [0.16, y1 + 0.05], [0.16, y1 + 0.3], [0, y1 + 0.4]], 8); },
  });
}
/** Openings spread evenly over part of a wall. */
const spread = (u0, u1, n, w, y0, y1, o = {}) => Array.from({ length: n }, (_, i) => { const u = u0 + ((u1 - u0) * (i + 0.5)) / n; return { u0: u - w / 2, u1: u + w / 2, y0, y1, ...o }; });

/** A clock face: white, with twelve marks and two hands. */
const clock = () => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><circle cx="128" cy="128" r="127" fill="#f3efe2"/><circle cx="128" cy="128" r="118" fill="none" stroke="#2c2a27" stroke-width="5"/>${Array.from({ length: 12 }, (_, i) => `<rect x="121" y="18" width="14" height="34" fill="#2c2a27" transform="rotate(${i * 30} 128 128)"/>`).join("")}<rect x="122" y="66" width="12" height="70" fill="#2c2a27" transform="rotate(305 128 128)"/><rect x="124" y="36" width="8" height="100" fill="#2c2a27" transform="rotate(50 128 128)"/><circle cx="128" cy="128" r="9" fill="#2c2a27"/></svg>`);
const round = (r, n = 24) => Array.from({ length: n }, (_, i) => [r * cos((i / n) * 2 * PI), r * sin((i / n) * 2 * PI)]);

// ---------------------------------------------------------------- the Royal Exhibition Building
/** x runs east along the great hall and n north, from the middle of the dome. */
function exhibition() {
  const k = tools(), { s } = k, WALL = "paint #dfdacd", TRIM = "paint #ebe7dc", ROOF = "metal #a7b0b5", FLAT = "metal #b9bfc1", SLATE = "slate #7d7f88", BAND = "slate #8b6f6d", GREEN = "paint #2f5344", WHITE = "metal #d5dadb", V = 41.4, B = V - 1.6;
  const dark = k.lights(1, 1, TRIM), plain = k.lights(0, 1, TRIM), door = k.lights(1, 1, "paint #26463a", GREEN, 0.2);
  /** One side of the low outer halls: bays with three windows, a blind arch with a round shield, and a row of small windows under the roof. `doors` lists the bays that are doors. */
  const bays = (f, u0, u1, n, { doors = [], top = V + 14.7 } = {}) => {
    const w = (u1 - u0) / n, holes = [];
    for (let i = 0; i < n; i++) {
      const a = u0 + w * i, c = a + w / 2;
      if (doors.includes(i)) holes.push({ u0: c - 1.3, u1: c + 1.3, y0: V + 0.9, y1: V + 6, fill: door });
      else holes.push(...spread(c - w * 0.36, c + w * 0.36, 3, w * 0.17, V + 2.3, V + 6, { fill: plain }));
      holes.push(...spread(a + 0.6, a + w - 0.6, 5, w * 0.105, V + 11.4, V + 13.3, { fill: k.lights(0, 0) }));
    }
    k.front(WALL, f, u0, u1, B, top, 0, holes);
    for (const [y0, y1, out] of [[B, V + 1.5, 0.3], [V + 6.3, V + 6.7, 0.3], [V + 10.3, V + 10.6, 0.25], [V + 10.6, V + 10.9, 0.45], [V + 13.6, V + 13.9, 0.2], [top - 0.35, top, 0.3]]) k.band(TRIM, f, u0, u1, y0, y1, out);
    for (let i = 0; i <= n; i++) { const u = u0 + w * i, p = Math.min(u1 - 0.35, max(u0 + 0.35, u)); k.block(TRIM, f, p - 0.35, p + 0.35, B, top + 0.25, 0, 0.32); const [x, , z] = f.at(p, 0, 0.1); k.urn(TRIM, x, -z, top + 0.25, 0.28); }
    for (let i = 0; i < n; i++) { const c = u0 + w * (i + 0.5), r = w * 0.32; k.arch(TRIM, f, c, V + 6.8, r, 0.25, 0.14); k.hoop(TRIM, f, [c, V + 7.75], [[0.62, 0], [0.62, 0.16], [0.4, 0.16], [0.4, 0.06], [0, 0.1]], 12); }
  };
  /** The row of arched windows under the roof of a great hall. */
  const upper = (f, u0, u1, n) => { k.front(WALL, f, u0, u1, V + 13, V + 17.7, 0, spread(u0, u1, n, ((u1 - u0) / n) * 0.62, V + 14.6, V + 16.7, { arch: true, deep: 0.25, fill: k.lights(0, 0) })); k.band(TRIM, f, u0, u1, V + 17.3, V + 17.7, 0.3); };
  /** A square tower with a white dome and a flagpole. */
  const tower = (x, n, a, b, { foot = B, walls, dome, high, rows = [], pole }) => {
    for (const f of sides(box(x - a, x + a, n - b, n + b))) {
      const h = f.long / 2, holes = rows.flatMap(([y0, y1, c, w, arch = true]) => spread(-h * 0.45, h * 0.45, c, w, y0, y1, { arch, fill: k.lights(0, 0) }));
      k.front(WALL, f, -h, h, foot, walls, 0, holes);
      for (const e of [-1, 1]) k.block(TRIM, f, e < 0 ? -h : h - 0.9, e < 0 ? -h + 0.9 : h, foot, walls, 0, 0.18);
      for (const y of [V + 1.2, V + 6.3, V + 10.4, V + 15.4, V + 21.8].filter((y) => y > foot && y < walls - 1.5)) k.band(TRIM, f, -h, h, y, y + 0.45, 0.35);
      k.band(TRIM, f, -h - 0.3, h + 0.3, walls - 0.55, walls, 0.45);
    }
    k.lid(FLAT, box(x - a - 0.4, x + a + 0.4, n - b - 0.4, n + b + 0.4), walls);
    for (const f of sides(box(x - a, x + a, n - b, n + b))) k.block(TRIM, f, -f.long / 2, f.long / 2, walls, walls + 0.8, -0.35, 0);
    for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.urn(TRIM, x + i * (a - 0.2), n + j * (b - 0.2), walls + 0.8, 0.36);
    const r = a - 0.75, steps = [[r, walls], [r * 0.98, walls + dome * 0.2], [r * 0.88, walls + dome * 0.48], [r * 0.68, walls + dome * 0.74], [r * 0.38, walls + dome * 0.92], [0.25, walls + dome]];
    k.dome(WHITE, x, n, steps, 4, 0, (b - 0.75) / r); k.ribs(TRIM, x, n, steps, 4, 0, 0, 0.2, (b - 0.75) / r); k.pole(x, n, walls + dome - 0.1, pole);
  };

  // The low halls on both sides of the great one, with a flat strip between.
  for (const e of [-1, 1]) for (const d of [-1, 1]) {
    const X = e > 0 ? [14.4, 76.7] : [-76.7, -14.4], N = d > 0 ? [15, 25] : [-25, -15], ring = sides(box(...X, ...N));
    bays(ring[d > 0 ? 2 : 0], -31.15, 31.15, 9, { doors: [4] });
    bays(ring[e > 0 ? 1 : 3], -5, 5, 2, { doors: [0, 1] });
    k.pane(WALL, ring[d > 0 ? 0 : 2], -31.15, 31.15, V + 13, V + 14.5, 0); k.pane(WALL, ring[e > 0 ? 3 : 1], -5, 5, V + 13, V + 14.5, 0);
    k.gable(ROOF, [X[0] + 0.3, X[1] - 0.3, N[0], N[1] - 0.3], V + 14.4, V + 16.3, "x", d * 19.8);
    k.lid(FLAT, box(...(e > 0 ? [9.7, 83.4] : [-83.4, -9.7]), ...(d > 0 ? [9.4, 15] : [-15, -9.4])), V + 13.4);
  }
  // The great hall from west to east, and the ends with their arches.
  for (const e of [-1, 1]) {
    const X = e > 0 ? [15.8, 83.6] : [-83.6, -15.8], ring = sides(box(...X, -9.4, 9.4));
    for (const j of [0, 2]) upper(ring[j], -33.9, 33.9, 34);
    k.gable(ROOF, [X[0], X[1], -9.7, 9.7], V + 17.7, V + 23.35); s.bar(IRON, [X[0] + 2, V + 23.4, 0], [X[1] - 4, V + 23.4, 0], 1.5, 0.35);
    const f = sides(box(e > 0 ? 77 : -84.4, e > 0 ? 84.4 : -77, -15, 15))[e > 0 ? 1 : 3], r = 6;
    // The arch is a deep niche with doors below and a great window above.
    k.front(WALL, f, -9.6, 9.6, B, V + 18.4, 0.3, [{ u0: -r, u1: r, y0: V + 0.6, y1: V + 16.6, arch: true, deep: 3.2, open: true, fill: (h, d) => {
      k.front(WALL, f, -r, r, V, V + 10.4, d, [...spread(-r, r, 3, 2.7, V + 0.6, V + 5.2, { fill: door })]); k.pane(GLASS, f, -r, r, V + 10.4, V + 16.6, d);
      k.band(TRIM, f, -r, r, V + 10, V + 10.5, 0.35, d); for (let i = 1; i < 8; i++) { const a = (i / 8) * PI; s.bar(TRIM, f.at(1.5 * cos(a), V + 10.5 + 1.5 * sin(a), d + 0.15), f.at(5.9 * cos(a), V + 10.5 + 5.9 * sin(a), d + 0.15), 0.24); } k.hoop(TRIM, f, [0, V + 10.5], [[3.9, d], [3.9, d + 0.2], [3.6, d + 0.2], [3.6, d]], 16, 0, 0.5); k.hoop(TRIM, f, [0, V + 10.5], [[1.7, d], [1.7, d + 0.2], [1.4, d + 0.2], [1.4, d]], 12, 0, 0.5);
    } }]);
    k.arch(TRIM, f, 0, V + 10.6, r, 0.9, 0.3, 0.3, 20);
    k.slab(WALL, f, [[-9.6, V + 18.4], [9.6, V + 18.4], [0, V + 24.1]], -0.6, 0.3);
    for (const q of [-1, 1]) { s.bar(TRIM, f.at(q * 10, V + 18.4, 0.2), f.at(0, V + 24.3, 0.2), 1.2, 0.5); k.block(TRIM, f, q * 8.6 - 0.9, q * 8.6 + 0.9, B, V + 18.8, 0.3, 0.7); }
    k.band(TRIM, f, -9.9, 9.9, V + 17.6, V + 18.4, 0.55, 0.3);
    for (const q of [-1, 1]) {
      const a = q > 0 ? 9.6 : -15, b = q > 0 ? 15 : -9.6;
      k.front(WALL, f, a, b, B, V + 14.8, 0, [{ u0: (a + b) / 2 - 1.1, u1: (a + b) / 2 + 1.1, y0: V + 6.9, y1: V + 8.9, arch: true, fill: k.lights(2, 0) }]);
      for (const [y0, y1, o] of [[B, V + 1.4, 0.3], [V + 6.2, V + 6.6, 0.3], [V + 10.4, V + 10.9, 0.45], [V + 14.4, V + 14.8, 0.35]]) k.band(TRIM, f, a, b, y0, y1, o);
      for (const u of [a + 0.4, b - 0.4]) { k.block(TRIM, f, u - 0.4, u + 0.4, B, V + 15, 0, 0.35); const [x, , z] = f.at(u, 0, 0); k.urn(TRIM, x, -z, V + 15, 0.3); }
    }
    for (const j of [0, 2]) { const g = sides(box(e > 0 ? 76.7 : -84.4, e > 0 ? 84.4 : -76.7, -15, 15))[j]; k.pane(WALL, g, -3.85, 3.85, B, V + 14.8, 0); k.band(TRIM, g, -3.85, 3.85, V + 10.4, V + 10.9, 0.4); }
    k.pole(e * 83.9, 0, V + 24, V + 30);
    for (const d of [-1, 1]) tower(e * 74.65, d * 29.15, 4.75, 4.75, { walls: V + 17.1, dome: 5.7, rows: [[V + 2.4, V + 5.4, 3, 0.7, false], [V + 12.4, V + 14.6, 3, 0.75]], pole: V + 29 });
  }

  // The hall to the north, with two small towers at its end.
  const N1 = 60.2, hall = sides(box(-9.7, 9.7, 15.6, N1));
  for (const j of [1, 3]) upper(hall[j], -22.3, 22.3, 22);
  k.gable(ROOF, [-10, 10, 15.6, N1 - 0.4], V + 17.7, V + 23.35, "n"); s.bar(IRON, [0, V + 23.4, -18], [0, V + 23.4, -54], 1.5, 0.35);
  for (const e of [-1, 1]) {
    const A = e > 0 ? [9.7, 15.6] : [-15.6, -9.7], C = e > 0 ? [9.7, 12.5] : [-12.5, -9.7]; k.lid(FLAT, box(...A, 15, 52.6), V + 13.3); k.lid(FLAT, box(...C, 52.6, N1), V + 13.3);
    bays(sides(box(...A, 25, 52.6))[e > 0 ? 1 : 3], -13.8, 13.8, 5); bays(sides(box(...C, 52.6, N1))[e > 0 ? 1 : 3], -3.8, 3.8, 1);
    k.pane(WALL, sides(box(...A, 25, 52.6))[2], -2.95, 2.95, B, V + 14.7, 0);
  }
  const back = sides(box(-12.5, 12.5, 52.6, N1))[2];
  k.front(WALL, back, -12.5, -5.7, B, V + 14.8, 0, spread(-12, -6.2, 2, 1, V + 2.3, V + 5.6, { fill: plain })); k.front(WALL, back, 5.7, 12.5, B, V + 14.8, 0, spread(6.2, 12, 2, 1, V + 2.3, V + 5.6, { fill: plain }));
  k.front(WALL, back, -5.7, 5.7, B, V + 21.6, 0, [{ u0: -4.6, u1: 4.6, y0: V + 0.8, y1: V + 15.4, arch: true, deep: 2, open: true, fill: (h, d) => { k.pane(WALL, back, -4.6, 4.6, V, V + 10.6, d); k.pane(GREEN, back, -2.4, 2.4, V + 0.8, V + 5.4, d + 0.05); k.pane(GLASS, back, -4.6, 4.6, V + 10.6, V + 15.4, d); for (let i = 1; i < 6; i++) { const a = (i / 6) * PI; s.bar(TRIM, back.at(0, V + 10.7, d + 0.1), back.at(4.5 * cos(a), V + 10.7 + 4.5 * sin(a), d + 0.1), 0.2); } } }]);
  k.arch(TRIM, back, 0, V + 10.8, 4.6, 0.8, 0.3, 0, 18); k.band(TRIM, back, -5.7, 5.7, V + 20.9, V + 21.6, 0.5);
  for (const [y0, y1, o] of [[B, V + 1.4, 0.3], [V + 6.2, V + 6.6, 0.3], [V + 10.4, V + 10.9, 0.45], [V + 14.4, V + 14.8, 0.35]]) for (const q of [-1, 1]) k.band(TRIM, back, q > 0 ? 5.7 : -12.5, q > 0 ? 12.5 : -5.7, y0, y1, o);
  for (const e of [-1, 1]) tower(e * 7.95, 58, 2.25, 2.25, { foot: V + 13, walls: V + 23.6, dome: 2.7, rows: [[V + 15.8, V + 18.2, 1, 1.1], [V + 21, V + 22.7, 1, 0.8]], pole: V + 32 });

  // The south porch: a great arch between two towers.
  const porch = sides(box(-7.6, 7.6, -33.4, -24))[0], r = 5.7;
  k.front(WALL, porch, -7.6, 7.6, B, V + 24.6, 0, [{ u0: -r, u1: r, y0: V + 0.3, y1: V + 17, arch: true, deep: 5, open: true, fill: (h, d) => {
    k.front(WALL, porch, -r, r, B, V + 11, d, spread(-r, r, 3, 2.4, V + 0.6, V + 5.2, { fill: door })); k.pane(GLASS, porch, -r, r, V + 11, V + 17, d); k.band(TRIM, porch, -r, r, V + 10.6, V + 11.2, 0.4, d); for (const y of [V + 6]) k.band(TRIM, porch, -r, r, y, y + 0.4, 0.3, d);
    for (let i = 1; i < 10; i++) { const a = (i / 10) * PI; s.bar(IRON, porch.at(1.4 * cos(a), V + 11.2 + 1.4 * sin(a), d + 0.1), porch.at(5.6 * cos(a), V + 11.2 + 5.6 * sin(a), d + 0.1), 0.16); } for (const q of [1.4, 3.4]) k.hoop(IRON, porch, [0, V + 11.2], [[q + 0.12, d], [q + 0.12, d + 0.15], [q - 0.12, d + 0.15], [q - 0.12, d]], 18, 0, 0.5);
  } }]);
  k.arch(TRIM, porch, 0, V + 11.3, r, 1.1, 0.35, 0, 24); k.block(TRIM, porch, -0.6, 0.6, V + 16.8, V + 19.4, 0, 0.6); k.band(TRIM, porch, -7.6, 7.6, V + 21.6, V + 22, 0.4); k.band(TRIM, porch, -7.6, 7.6, V + 22, V + 22.5, 0.8); k.row(TRIM, porch, -7.6, 7.6, 0.8, 0.35, V + 21.2, V + 21.7, 0, 0.6);
  for (const e of [-1, 1]) k.hoop(TRIM, porch, [e * 6, V + 18.7], [[0.95, 0], [0.95, 0.2], [0.65, 0.2], [0.65, 0.06], [0, 0.06]], 16);
  k.mass(WALL, [-9.7, 9.7, -28.5, -14], V + 13, V + 23.9, FLAT); k.lid(FLAT, box(-7.6, 7.6, -33.1, -24), V + 24); k.block(TRIM, porch, -7.6, 7.6, V + 24.6, V + 25.2, -0.5, 0.05);
  for (const e of [-1, 1]) tower(e * 10.9, -28.75, 3.3, 4.75, { walls: V + 26.6, dome: 4.9, rows: [[V + 2, V + 5.6, 1, 1.9], [V + 13.2, V + 17.4, 1, 1.4], [V + 23, V + 25.4, 2, 0.75]], pole: V + 39.5 });

  // The crossing, the drum and the dome.
  const cross = [[-10.6, -15.8], [10.6, -15.8], [10.6, -10.4], [16, -10.4], [16, 10.4], [10.6, 10.4], [10.6, 15.8], [-10.6, 15.8], [-10.6, 10.4], [-16, 10.4], [-16, -10.4], [-10.6, -10.4]];
  for (const f of sides(cross)) { const h = f.long / 2; k.front(WALL, f, -h, h, V + 13, V + 26, 0, []); k.band(TRIM, f, -h - 0.3, h + 0.3, V + 24.8, V + 25.3, 0.35); k.band(TRIM, f, -h - 0.5, h + 0.5, V + 25.3, V + 26, 0.7); k.block(TRIM, f, -h, h, V + 26, V + 27.6, -0.5, 0); const n = max(1, near(h / 2.4)); for (let i = 0; i <= n; i++) { const u = -h + 0.4 + ((2 * h - 0.8) * i) / n; k.block(TRIM, f, u - 0.4, u + 0.4, V + 26, V + 27.8, -0.55, 0.1); const [x, , z] = f.at(u, 0, -0.2); k.urn(TRIM, x, -z, V + 27.8, 0.3); } }
  k.lid(FLAT, cross, V + 26);
  const oct = (a, turn = 0) => Array.from({ length: 8 }, (_, i) => { const t = ((i + 0.5) / 8) * 2 * PI + turn; return [(a / cos(PI / 8)) * cos(t), (a / cos(PI / 8)) * sin(t)]; });
  k.ledge(TRIM, oct(10.2), [[0.7, V + 26], [0.7, V + 29.6], [0.35, V + 30], [0, V + 30.2]]);
  for (const f of sides(oct(10.2))) {
    const h = f.long / 2; k.front(WALL, f, -h, h, V + 30, V + 39, 0, [-2.05, 2.05].flatMap((c) => spread(c - 1.25, c + 1.25, 2, 0.95, V + 31.6, V + 36.2, { arch: true, deep: 0.5, fill: k.lights(0, 1) })));
    for (const u of [-h + 0.4, 0, h - 0.4]) k.block(TRIM, f, u - 0.4, u + 0.4, V + 30, V + 37.6, 0, 0.3); for (const c of [-2.05, 2.05]) for (const q of [-0.62, 0.62]) k.arch(TRIM, f, c + q, V + 35.7, 0.48, 0.16, 0.12, 0, 8);
    k.band(TRIM, f, -h, h, V + 31, V + 31.4, 0.3); k.band(TRIM, f, -h - 0.2, h + 0.2, V + 37.6, V + 38.1, 0.4); k.band(TRIM, f, -h - 0.35, h + 0.35, V + 38.1, V + 38.6, 0.8);
    k.pane(WALL, f, -h, h, V + 38.6, V + 41.4, 0); k.band(TRIM, f, -h, h, V + 41, V + 41.5, 0.25);
    for (const u of [-h + 0.35, 0, h - 0.35]) { k.block(TRIM, f, u - 0.35, u + 0.35, V + 38.6, V + 41.8, 0, 0.3); const [x, , z] = f.at(u, 0, 0); k.urn(TRIM, x, -z, V + 41.8, 0.34); }
  }
  k.lid(FLAT, oct(10.2), V + 41.4);
  const steps = [[9.6, 41.4], [9.35, 43.6], [8.95, 45.8], [8.35, 48], [7.55, 50], [6.6, 51.7], [5.5, 53.2], [4.2, 54.6], [2.9, 55.7], [1.9, 56.4]].map(([a, y]) => [a, V + y]);
  for (const [i, j, m] of [[0, 1, SLATE], [1, 2, BAND], [2, 4, SLATE], [4, 5, BAND], [5, 9, SLATE]]) k.dome(m, 0, 0, steps.slice(i, j + 1), 8);
  k.ribs(WHITE, 0, 0, steps, 8, 0, 0, 0.32);
  for (const f of sides(oct(7.6))) { k.block(GREEN, f, -0.95, 0.95, V + 49.3, V + 50.6, -0.6, 0.75); k.slab(GREEN, f, round(1.25, 12).filter(([, y]) => y >= -1e-6).map(([a, b]) => [a, b + V + 50.6]), -1.4, 0.75); k.pane(GLASS, f, -0.5, 0.5, V + 49.6, V + 50.9, 0.78); }
  k.dome(GREEN, 0, 0, [[2.3, V + 56.2], [2.3, V + 56.8], [1.6, V + 57], [1.6, V + 57.6]], 8); k.dome(GLASS, 0, 0, [[1.25, V + 57.6], [1.25, V + 59.6]], 8);
  for (const [x, n] of oct(1.45)) k.turned(GREEN, x, n, [[0.17, V + 57.6], [0.17, V + 59.6]], 6);
  k.dome(GREEN, 0, 0, [[1.75, V + 59.5], [1.95, V + 59.9], [1.6, V + 60.1]], 8); k.turned(GOLD, 0, 0, [[1.6, V + 60.1], [1.6, V + 60.9], [1.3, V + 61.7], [0.7, V + 62.4], [0.3, V + 62.9], [0.2, V + 63.8], [0, V + 64]], 16); k.pole(0, 0, V + 63.5, V + 69.5);
  return { k, lower: V + 0.35 };
}

// ---------------------------------------------------------------- Flinders Street Station
/** x runs east along Flinders Street and n toward the street, from a spot on the platform side of the long range. */
function station(png) {
  const k = tools(), { s } = k, CREAM = "paint #e2c994", TRIM = "paint #ecd9ac", BRICK = "brick #a35a48", RED = "brick #8e3f35", ROOF = "metal #bcc2c4", LEAD = "metal #8f979a", COPPER = "copper #83a08d", RIB = "copper #a5bba9", DARK = "copper #4e6156", GREY = "stone #77726d", B = 2.2, face = k.addPicture(png, "paint", true);
  const sash = k.lights(1, 1, "paint #cdbf9c"), one = k.lights(0, 1, "paint #cdbf9c");
  /** One upright strip of the street front, from the awning to the parapet. `kind` is brick with three windows on each floor, or a cream bay with an arch. */
  const strip = (f, a, b, kind) => {
    const w = b - a, c = (a + b) / 2;
    if (kind === "arch") {
      k.front(CREAM, f, a, b, B, 25.2, 0.12, [{ u0: c - w * 0.27, u1: c + w * 0.27, y0: 10.8, y1: 14.2, arch: true, fill: k.lights(2, 1) }, { u0: c - w * 0.27, u1: c + w * 0.27, y0: 15.6, y1: 19.4, arch: true, fill: k.lights(2, 1) }, ...spread(a + w * 0.2, b - w * 0.2, 2, w * 0.17, 20.6, 22.5, { arch: true, fill: one })]);
      k.arch(TRIM, f, c, 19.4 - w * 0.27, w * 0.27, 0.35, 0.2, 0.12); k.arch(TRIM, f, c, 14.2 - w * 0.27, w * 0.27, 0.3, 0.18, 0.12);
      for (const e of [-1, 1]) for (let y = 10.6; y < 22.8; y += 0.95) k.block(TRIM, f, e > 0 ? b - w * 0.17 : a, e > 0 ? b : a + w * 0.17, y, y + 0.72, 0.12, 0.3);
      // A rounded gable stands on the parapet.
      const r = w * 0.44, half = [...round(r, 24).filter(([, y]) => y >= -1e-6), [-r, 0]]; k.slab(TRIM, f, half.map(([x, y]) => [c + x, 24.6 + y * 0.82]), -0.7, 0.35); k.arch(CREAM, f, c, 24.6, r * 0.62, 0.2, 0.12, 0.35, 10);
    } else {
      const n = max(2, near(w / 1.75));
      k.front(BRICK, f, a, b, B, 22.9, 0, [...spread(a + 0.3, b - 0.3, n, 0.95, 11, 13.9, { fill: one }), ...spread(a + 0.3, b - 0.3, n, 0.95, 15.5, 19.1, { fill: sash }), ...spread(a + 0.3, b - 0.3, n, 0.95, 20.5, 22.4, { arch: true, fill: one })]);
      k.pane(CREAM, f, a, b, 22.9, 25.2, 0);
      for (const h of spread(a + 0.3, b - 0.3, n, 0.95, 0, 0)) { const u = (h.u0 + h.u1) / 2; k.arch(TRIM, f, u, 21.9, 0.48, 0.24, 0.14, 0, 8); k.block(TRIM, f, u - 0.62, u + 0.62, 15.1, 15.5, 0, 0.2); k.block(TRIM, f, u - 0.62, u + 0.62, 13.9, 14.2, 0, 0.16); }
      for (let i = 0; i <= n; i++) { const u = a + 0.3 + ((w - 0.6) * i) / n; k.block(TRIM, f, u - 0.16, u + 0.16, 20.1, 21.9, 0, 0.16); }
    }
    for (const [y0, y1, o] of [[10.1, 10.7, 0.3], [14.4, 14.9, 0.35], [19.4, 19.9, 0.35], [22.8, 23.2, 0.3], [23.2, 23.6, 0.7]]) k.band(TRIM, f, a, b, y0, y1, o);
    k.row(TRIM, f, a, b, 0.7, 0.3, 22.9, 23.3, 0, 0.55); k.band(TRIM, f, a, b, 24.9, 25.25, 0.15);
  };
  const pier = (f, u, top = 25.6, w = 0.75) => { k.block(CREAM, f, u - w, u + w, B, top, 0, 0.42); k.block(TRIM, f, u - w - 0.12, u + w + 0.12, 22.7, 23.6, 0, 0.8); k.block(TRIM, f, u - w * 0.8, u + w * 0.8, top, top + 0.5, -0.8, 0.3); };
  /** The side toward the trains: deep red brick with cream bands. */
  const rear = (f, a, b) => {
    const n = near((b - a) / 3.1); k.front(RED, f, a, b, B, 25.2, 0, [...spread(a, b, n, 1.25, 12.2, 15.2, { fill: sash }), ...spread(a, b, n, 1.25, 18, 21.4, { arch: true, fill: sash })]);
    for (const h of spread(a, b, n, 1.25, 0, 0)) { const u = (h.u0 + h.u1) / 2; k.arch(TRIM, f, u, 20.77, 0.63, 0.26, 0.12, 0, 8); k.block(TRIM, f, u - 0.85, u + 0.85, 17.6, 18, 0, 0.18); k.block(TRIM, f, u - 0.85, u + 0.85, 15.2, 15.55, 0, 0.14); }
    for (const [y0, y1, o] of [[10.6, 11.2, 0.15], [16.4, 16.9, 0.25], [19.9, 20.2, 0.1], [22.6, 23, 0.25], [23, 23.4, 0.5], [24.9, 25.3, 0.15]]) k.band(TRIM, f, a, b, y0, y1, o);
  };
  /** A copper dome with a flat crown on a square base. */
  const cupola = (x, n, a, y0, y1) => {
    const h = y1 - y0, steps = [[a, y0], [a * 0.99, y0 + h * 0.18], [a * 0.9, y0 + h * 0.38], [a * 0.72, y0 + h * 0.54], [a * 0.5, y0 + h * 0.64]]; k.mass(CREAM, [x - a - 0.25, x + a + 0.25, n - a - 0.25, n + a + 0.25], y0 - 1.6, y0, LEAD);
    k.dome(COPPER, x, n, steps, 4); k.ribs(RIB, x, n, steps, 4, 0, 3, 0.12); k.square(DARK, x, n, [[a * 0.6, y0 + h * 0.63], [a * 0.6, y0 + h * 0.69]]); k.square(COPPER, x, n, [[a * 0.5, y0 + h * 0.69], [a * 0.24, y0 + h * 0.78], [a * 0.12, y0 + h * 0.86]]); k.turned(DARK, x, n, [[0.12, y0 + h * 0.86], [0.22, y0 + h * 0.9], [0.06, y0 + h * 0.95], [0, y1]], 8);
    for (const f of sides(box(x - a, x + a, n - a, n + a))) { k.block(DARK, f, -0.45, 0.45, y0 + 0.4, y0 + 1.4, -0.4, 0.15); k.slab(DARK, f, round(0.55, 10).filter(([, y]) => y >= -1e-6).map(([p, q]) => [p, q + y0 + 1.4]), -0.6, 0.15); }
  };

  // The long range between the clock tower and the corner.
  const W = -127.6, E = 74, S = 3.4, N = 14.5, long = sides(box(W, E, S, N)), at = (x) => x - (W + E) / 2;
  k.lid(ROOF, box(W, E, S, N), 24.7);
  // Along the street, brick and cream bays take turns. The bays under the domes stand in pairs.
  const marks = [[-127.6, -120, "arch"], [-120, -107.4], [-97.7, -84.8], [-84.8, -77.2, "arch"], [-77.2, -65], [-65, -57.6, "arch"], [-57.6, -36.4], [-36.4, -29, "arch"], [-29, -16.2], [-16.2, -8.4, "arch"], [-8.4, 5.6], [5.6, 13.4, "arch"], [13.4, 26], [26, 33.6, "arch"], [33.6, 54.6], [54.6, 62.2, "arch"], [62.2, 74]];
  for (const [a, b, kind] of marks) { strip(long[2], -at(b), -at(a), kind); for (const x of [a, b]) pier(long[2], -at(x)); if (!kind && b - a > 12) { const n = near((b - a) / 7); for (let i = 1; i < n; i++) pier(long[2], -at(a + ((b - a) * i) / n), 25.3, 0.45); } }
  k.block(ROOF, long[2], -at(-97.7), -at(-107.4), B, 25.2, -1, 0);
  rear(long[0], at(W), at(E)); for (let x = -120; x < 70; x += 12.4) k.block(CREAM, long[0], at(x) - 0.4, at(x) + 0.4, B, 25.5, 0, 0.3);
  // Higher roofs under the domes, and two brick boxes.
  for (const [a, b] of [[-127.6, -107], [-98, -77.2], [-16.2, 13.4]]) { k.mass(BRICK, [a, b, 5.9, 14.3], 24.6, 28, ROOF); for (const f of sides(box(a, b, 5.9, 14.3))) { k.band(TRIM, f, -f.long / 2, f.long / 2, 27.5, 28.2, 0.25); k.band(TRIM, f, -f.long / 2, f.long / 2, 25.6, 26, 0.12); } }
  for (const [a, b] of [[-63, -55.6], [51, 59]]) { k.mass(BRICK, [a, b, 6, 11], 24.6, 29.2, ROOF); k.ledge(TRIM, box(a, b, 6, 11), [[0, 28.7], [0.25, 28.9], [0.25, 29.3], [0, 29.3]]); }
  for (const x of [-124, -80.9, -12.1, 9.4]) cupola(x, 10.7, 2.95, 28.6, 34);

  // The west end, with a round dome on its corner.
  const west = sides(box(-158, W, 0.6, 16.4)); k.lid(ROOF, box(-158, W, 0.6, 16.4), 24.9); k.gable(ROOF, [-150.5, -128.4, 3.4, 13], 25, 27.3);
  for (const [a, b, kind] of [[-15.2, -7.6, "arch"], [-7.6, 7.6], [7.6, 15.2, "arch"]]) strip(west[2], a, b, kind); rear(west[0], -15.2, 15.2); strip(west[3], -7.9, 0); strip(west[3], 0, 7.9);
  for (const f of [west[2], west[3], west[0]]) for (const u of [-f.long / 2 + 0.7, f.long / 2 - 0.7]) pier(f, u, 26.4); for (const u of [-2.6]) pier(west[3], u); k.pane(RED, west[1], -7.9, 7.9, B, 25.2, 0);
  k.turned(CREAM, -153.5, 12.2, [[3.2, 24.8], [3.2, 28.2], [3.5, 28.4], [3.5, 28.8]], 16); const small = [[3, 28.8], [2.9, 29.8], [2.4, 31], [1.5, 31.9], [0.7, 32.3]]; k.turned(COPPER, -153.5, 12.2, small, 16); k.ribs(RIB, -153.5, 12.2, small, 16, 0, 0, 0.12); k.turned(DARK, -153.5, 12.2, [[0.75, 32.3], [0.5, 32.7], [0.15, 33.2], [0, 34.4]], 8);

  // The clock tower.
  const T = [-102.55, 10.55], tower = (a) => sides(box(T[0] - a, T[0] + a, T[1] - a, T[1] + a));
  for (const f of tower(4.15)) {
    k.front(BRICK, f, -4.15, 4.15, B, 41.4, 0, [...spread(-1.6, 1.6, 2, 0.8, 27.2, 30.4, { fill: one }), ...spread(-1.6, 1.6, 2, 0.8, 11.4, 14, { fill: one }), ...spread(-1.6, 1.6, 2, 0.8, 16, 19, { fill: one })]);
    for (let y = 10.6; y < 34; y += 1.5) k.block(TRIM, f, -4.15, 4.15, y, y + 0.7, 0, 0.08); for (const e of [-1, 1]) k.block(CREAM, f, e > 0 ? 2.9 : -4.15, e > 0 ? 4.15 : -2.9, B, 41.4, 0, 0.22);
    k.band(TRIM, f, -4.4, 4.4, 34, 34.6, 0.55); k.pane(CREAM, f, -4.15, 4.15, 34.6, 41.4, 0.05); k.hoop(TRIM, f, [0, 37.6], [[2.25, 0.05], [2.25, 0.35], [1.85, 0.35], [1.85, 0.15]], 28); k.picture(face, f, [0, 37.6], 0.16, round(1.87, 28), [3.76, 3.76]);
    k.arch(TRIM, f, 0, 38.8, 2.5, 0.4, 0.4, 0.05, 14); k.band(TRIM, f, -4.5, 4.5, 41.4, 41.9, 0.5); k.band(TRIM, f, -4.75, 4.75, 41.9, 42.5, 0.8);
    k.block(TRIM, f, -3, 3, 42.5, 43.5, 0.25, 0.55);
  }
  k.lid(LEAD, box(T[0] - 4.9, T[0] + 4.9, T[1] - 4.9, T[1] + 4.9), 42.5);
  for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { k.turned(CREAM, T[0] + i * 3.85, T[1] + j * 3.85, [[0.95, 42.4], [0.95, 43.6], [1.1, 43.8], [0.95, 44.1], [0.7, 44.7], [0.3, 45.1], [0, 45.2]], 12); }
  for (const f of tower(2.9)) { k.front(CREAM, f, -2.9, 2.9, 42.4, 48, 0, [{ u0: -1.1, u1: 1.1, y0: 43.4, y1: 46.8, arch: true, deep: 0.6, fill: k.lights(1, 1) }]); k.arch(TRIM, f, 0, 45.7, 1.1, 0.35, 0.2); for (const e of [-1, 1]) k.block(TRIM, f, e * 2.4 - 0.5, e * 2.4 + 0.5, 42.4, 47.4, 0, 0.3); k.band(TRIM, f, -3.2, 3.2, 47.4, 48, 0.55); }
  k.lid(LEAD, box(T[0] - 3.4, T[0] + 3.4, T[1] - 3.4, T[1] + 3.4), 48);
  k.turned(CREAM, ...T, [[2.2, 48], [2.2, 49], [1.55, 49], [1.55, 52.2]], 16); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; k.turned(TRIM, T[0] + 1.95 * cos(a), T[1] + 1.95 * sin(a), [[0.24, 49], [0.2, 52]], 8); k.turned(GLASS, T[0] + 1.4 * cos(a - PI / 8), T[1] + 1.4 * sin(a - PI / 8), [[0.4, 49.4], [0.4, 51.4]], 6); }
  k.turned(TRIM, ...T, [[2.2, 51.9], [2.6, 52.2], [2.6, 52.7]], 16); k.turned(COPPER, ...T, [[2.4, 52.7], [2.3, 53.6], [1.9, 54.7], [1.2, 55.5], [0.5, 55.9], [0.4, 56.6], [0.12, 57], [0, 58.4]], 16);

  // The corner building: two wings that meet in the great entrance.
  const plan = [[74, -15.6], [103.8, -15.6], [103.8, -6.4], [99.9, -2.5], [103, 0.7], [90.2, 13.5], [89, 12.4], [86.4, 15.1], [74, 15.1]], P = sides(plan);
  k.lid(ROOF, plan, 25.5);
  const wing = (f, o = {}) => {
    const h = f.long / 2, n = o.n ?? max(1, near(f.long / 5.2)), w = f.long / n, holes = [];
    for (let i = 0; i < n; i++) { const c = -h + w * (i + 0.5), r = Math.min(1.75, w * 0.3); if (o.plain) continue; holes.push({ u0: c - r, u1: c + r, y0: 20, y1: 20.6 + r, arch: true, deep: 0.5, fill: k.lights(2, 1, TRIM, GLASS, 0.25) }, { u0: c - r, u1: c + r, y0: 14.6, y1: 18, deep: 0.5, fill: k.lights(2, 1, TRIM, GLASS, 0.25) }, { u0: c - r, u1: c + r, y0: 8.6, y1: 12.1, arch: true, rise: r * 0.55, deep: 1.2, open: true, fill: k.lights(1, 1, IRON, "glass #2c3338") }); }
    k.front(BRICK, f, -h, h, B, 23.4, 0, holes); k.pane(CREAM, f, -h, h, 23.4, 25.5, 0); 
    if (!o.plain) for (let i = 0; i < n; i++) { const c = -h + w * (i + 0.5), r = Math.min(1.75, w * 0.3); k.arch(TRIM, f, c, 20.6, r, 0.55, 0.2, 0, 14); k.block(TRIM, f, c - r - 0.2, c + r + 0.2, 18.2, 19.8, 0, 0.18); k.block(TRIM, f, c - r - 0.3, c + r + 0.3, 14, 14.5, 0, 0.3); }
    // The ground floor is cream blocks, and so are the corners.
    if (o.plain) k.pane(CREAM, f, -h, h, B, 13.6, 0.03); else for (let i = 0; i <= n; i++) { const c = -h + w * i, r = Math.min(1.75, w * 0.3), a = max(-h, c - w / 2 + r), b = Math.min(h, c + w / 2 - r); k.block(CREAM, f, a, b, B, 13.4, 0, 0.1); }
    if (!o.plain) k.block(CREAM, f, -h, h, 12.2, 13.4, 0, 0.1);
    for (const e of [-1, 1]) for (let y = 7; y < 23; y += 0.95) k.block(CREAM, f, e > 0 ? h - 0.95 : -h, e > 0 ? h : -h + 0.95, y, y + 0.8, 0, 0.3);
    for (const [y0, y1, q] of [[13.4, 13.9, 0.4], [23.3, 23.6, 0.3], [24.2, 24.5, 0.5], [24.5, 25, 0.95]]) k.band(TRIM, f, -h - 0.2, h + 0.2, y0, y1, q); k.row(TRIM, f, -h, h, 0.75, 0.35, 23.8, 24.3, 0, 0.75);
    // The balustrade, with round knobs on its posts.
    k.block(TRIM, f, -h, h, 25.4, 25.7, -0.4, 0); k.block(TRIM, f, -h, h, 26.3, 26.55, -0.4, 0); k.row(TRIM, f, -h, h, 0.42, 0.2, 25.7, 26.3, -0.3, -0.1);
    for (const u of [-h + 0.6, h - 0.6]) { k.block(TRIM, f, u - 0.55, u + 0.55, 25.4, 26.8, -0.75, 0.1); const [x, , z] = f.at(u, 0, -0.35); k.turned(TRIM, x, -z, [[0.55, 26.8], [0.6, 27.2], [0.45, 27.6], [0, 27.85]], 10); }
  };
  wing(P[0], { n: 6 }); wing(P[1], { n: 2 }); wing(P[2], { n: 1 }); wing(P[3], { plain: true }); wing(P[5], { plain: true }); wing(P[6], { plain: true }); wing(P[7], { n: 2 }); k.pane(BRICK, P[8], -15.4, 15.4, B, 25.5, 0); k.band(TRIM, P[8], -15.4, 15.4, 24.6, 25.6, 0.3);
  // The entrance: a wide arch over the stairs, four windows between columns, and a gable with a clock.
  const g = P[4], h = g.long / 2, r = 5.3;
  k.front(CREAM, g, -h, h, B, 24.8, 0.35, [{ u0: -r, u1: r, y0: 7.2, y1: 17.2, arch: true, deep: 1.6, open: true, fill: (o, d) => {
    k.pane("glass #2a3236", g, -r, r, 12.9, 17.2, d); k.pane("paint #2b2d2c", g, -r, r, 7.2, 11.4, d - 2.5); k.block("paint #27392f", g, -r, r, 12.1, 13.1, d - 0.3, d + 0.35); k.block("paint #d8bd62", g, -r, r, 11.4, 12.1, d - 0.3, d + 0.3);
    for (let i = 0; i < 9; i++) k.picture(face, g, [-r + 0.75 + (i * (2 * r - 1.5)) / 8, 12.55], d + 0.38, round(0.3, 14), [0.62, 0.62]);
    for (let i = -3; i <= 3; i++) k.block(TRIM, g, i * 1.35 - 0.08, i * 1.35 + 0.08, 13.1, 13 + Math.sqrt(max(0, r * r - (i * 1.35) ** 2)) * 0.8, d, d + 0.2);
  } }, ...spread(-4.9, 4.9, 4, 1.35, 20.4, 22.7, { deep: 0.9, fill: sash })]);
  for (let i = 0; i < 17; i++) { const a = ((i + 0.5) / 17) * PI, q = (t, w) => [t * cos(a + w), 11.9 + t * sin(a + w)]; k.slab(i % 2 ? TRIM : CREAM, g, [q(r, -0.088), q(r + 1.35, -0.088), q(r + 1.35, 0.088), q(r, 0.088)], 0.3, 0.6); }
  for (let i = 0; i < 5; i++) { const u = -4.9 + (i * 9.8) / 4, [x, , z] = g.at(u, 0, 0.55); k.turned(GREY, x, -z, [[0.45, 20], [0.45, 20.25], [0.34, 20.4], [0.29, 22.6], [0.44, 22.8], [0.44, 23]], 12); }
  for (const e of [-1, 1]) for (let y = 7; y < 22.6; y += 0.95) { k.block(CREAM, g, e > 0 ? h - 2.5 : -h, e > 0 ? h : -h + 2.5, y, y + 0.8, 0.35, 0.75); }
  for (const [y0, y1, q] of [[19.4, 19.95, 0.75], [23, 23.5, 0.35], [23.9, 24.2, 0.6], [24.2, 24.8, 1.1]]) k.band(TRIM, g, -h - 0.3, h + 0.3, y0, y1, q, 0.35); k.row(TRIM, g, -h, h, 0.75, 0.35, 23.5, 24, 0.35, 1);
  k.slab(CREAM, g, [[-h, 24.8], [h, 24.8], [0, 29.2]], -1.2, 0.35); for (const e of [-1, 1]) { s.bar(TRIM, g.at(e * (h + 0.6), 24.9, 0.4), g.at(0, 29.55, 0.4), 1.7, 0.55); for (let i = 1; i < 11; i++) { const t = i / 11, u = e * h * (1 - t); k.block(TRIM, g, u - 0.17, u + 0.17, 24.35 + 4.4 * t, 24.8 + 4.4 * t, 0.35, 1); } }
  k.hoop(TRIM, g, [0, 25.9], [[1.65, 0.35], [1.65, 0.75], [1.12, 0.75], [1.12, 0.5]], 24); k.picture(face, g, [0, 25.9], 0.52, round(1.15, 24), [2.3, 2.3]);
  s.quad(LEAD, g.at(-h, 25, -1.2), g.at(0, 29.3, -1.2), g.at(0, 29.3, -4), g.at(-h, 25, -4)); s.quad(LEAD, g.at(0, 29.3, -1.2), g.at(h, 25, -1.2), g.at(h, 25, -4), g.at(0, 29.3, -4));
  for (const e of [-1, 1]) { const [x, , z] = g.at(e * (h - 1.3), 0, -1.4); k.turned(CREAM, x, -z, [[1.15, 25.4], [1.15, 28.3], [1.35, 28.5], [1.35, 28.8], [1.1, 29.2], [0.7, 29.8], [0, 30.1]], 14); }
  // The higher roof along the platforms, and the great dome.
  k.mass(BRICK, [74.4, 80.7, -7.3, 7.6], 25.4, 28.3, ROOF); k.ledge(TRIM, box(74.4, 80.7, -7.3, 7.6), [[0, 27.8], [0.25, 28], [0.25, 28.4], [0, 28.4]]);
  cupola(78.8, 11, 2.95, 28.3, 34.2); cupola(99.9, -11.1, 3.05, 28, 34);
  const D = [89.9, 0.35], drum = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * 2 * PI; return [D[0] + (7.6 / cos(PI / 8)) * cos(a), D[1] + (7.6 / cos(PI / 8)) * sin(a)]; });
  k.ledge(CREAM, drum, [[0.3, 25.4], [0.3, 29.4], [0.5, 29.6]]); k.ledge(TRIM, drum, [[0.5, 29.5], [0.7, 29.8], [0.7, 30.4], [0.1, 30.5]]); k.lid(LEAD, grow(drum, 0.6), 30.4);
  for (const f of sides(drum)) { k.block(TRIM, f, -f.long / 2, -f.long / 2 + 0.8, 25.4, 31.3, 0, 0.75); k.hoop(DARK, f, [0, 28], [[0.75, 0.3], [0.75, 0.42], [0, 0.42]], 14); }
  const dome = [[7.75, 30.4], [7.75, 31.6], [7.6, 33], [7.3, 34.7], [6.8, 36.1], [6, 37.3], [5, 38.3], [3.9, 39.1], [2.7, 39.7], [1.8, 40]];
  k.dome(DARK, ...D, dome.slice(0, 2)); k.dome(COPPER, ...D, dome.slice(1)); k.ribs(RIB, ...D, dome.slice(1), 8, 0, 4, 0.16);
  for (const f of sides(drum)) { k.block(DARK, f, -0.95, 0.95, 31.6, 33.7, -0.8, 0.3); k.slab(DARK, f, round(1.2, 14).filter(([, y]) => y >= -1e-6).map(([p, q]) => [p, q + 33.7]), -1.2, 0.35); k.hoop(GLASS, f, [0, 33.4], [[0.65, 0.36], [0, 0.36]], 14); }
  k.turned(DARK, ...D, [[2, 39.9], [2, 40.4], [1.35, 40.6], [1.3, 42.2], [1.75, 42.4], [1.6, 42.8], [1, 43.4], [0.55, 44], [0.4, 45], [0.15, 45.8], [0.1, 46]], 12); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; k.turned(GLASS, D[0] + 1.15 * cos(a), D[1] + 1.15 * sin(a), [[0.3, 40.8], [0.3, 42]], 6); } k.pole(...D, 45.8, 52);

  // Awnings over the street and the first platform.
  for (const [x0, x1, n0, n1, y] of [[-158, 88, 14.6, 19.3, 9.7], [-158, 54, -1.5, 3.4, 9.9]]) {
    const f = sides(box(x0, x1, n0, n1)); k.lid(LEAD, box(x0, x1, n0, n1), y); k.lid(CREAM, box(x0, x1, n0, n1), y - 0.35, true); const out = n0 > 0 ? 2 : 0; k.pane(CREAM, f[out], -f[out].long / 2, f[out].long / 2, y - 0.55, y, 0); for (const j of [1, 3]) k.pane(CREAM, f[j], -f[j].long / 2, f[j].long / 2, y - 0.45, y, 0);
    for (let x = x0 + 4; x < x1; x += 7.2) k.turned(IRON, x, n0 > 0 ? n1 - 0.6 : n0 + 0.7, [[0.13, n0 > 0 ? B : 4.2], [0.11, y - 0.3]], 8);
  }
  // A low flat range goes on to the west.
  k.mass(CREAM, [-205.4, -158, 2, 13.8], B, 9.4, LEAD);
  return { k, lower: 5.4 };
}

// ---------------------------------------------------------------- the Melbourne Cricket Ground
/** A plain bowl with the measured size and heights: rows of seats, a roof all around, lower blocks outside and light masts. Its stands are recent, so nothing of their design is drawn. */
function ground() {
  const k = tools(), { s } = k, WALL = "concrete #c9cac7", SEAT = "paint #7f8c96", AISLE = "paint #a9b0b4", ROOF = "metal #d3d6d6", UNDER = "metal #9a9fa2", DARK = "glass #55616a", STEEL = "metal #b9bdbf", LAMP = "lamp #f4f1e4", N = 72;
  const oval = ([x, y], [a, b]) => (t) => [x + a * cos(t), y + b * sin(t)], field = oval([0, -9.5], [86, 74]), lip = oval([1, -12.5], [104, 90.5]), rim = oval([-4, -5], [138, 125]);
  /** The south side and the east side are one lower stand. */
  const low = (i) => { const a = (((i + 0.5) / N) * 360 + 360) % 360; return a > 219 || a < 20; }, top = (i) => (low(i) ? 45.5 : 50.8), P = ([x, n], y) => [x, y, -n], T = (i) => (i / N) * 2 * PI;
  const between = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  for (let i = 0; i < N; i++) {
    const [a, b] = [T(i), T(i + 1)], [f0, f1, l0, l1, r0, r1] = [field(a), field(b), lip(a), lip(b), rim(a), rim(b)], h = top(i), m = i % 2 ? SEAT : i % 6 ? SEAT : AISLE, ring = (t) => [between(f0, r0, t), between(f1, r1, t)];
    s.quad(WALL, P(f0, 7), P(f1, 7), P(f1, 9), P(f0, 9));
    // Four tiers, each a slope with the front of the next one above its back.
    for (const [t0, t1, y0, y1] of [[0, 0.42, 9, 17], [0.36, 0.6, 20.5, 26], [0.56, 0.72, 28.5, 32.5], [0.68, 0.96, 35, h - 4]]) { const [p, q] = ring(t0), [u, v] = ring(t1); s.quad(m, P(p, y0), P(u, y1), P(v, y1), P(q, y0)); s.quad(WALL, P(p, y0 - 1.6), P(p, y0), P(q, y0), P(q, y0 - 1.6)); s.quad(UNDER, P(p, y0 - 1.6), P(q, y0 - 1.6), P(v, y1 - 1.6), P(u, y1 - 1.6)); }
    // The roof, and the outer wall with long rows of windows.
    s.quad(ROOF, P(l0, h + 0.6), P(r0, h - 1), P(r1, h - 1), P(l1, h + 0.6)); s.quad(UNDER, P(l0, h - 0.6), P(l1, h - 0.6), P(r1, h - 2.4), P(r0, h - 2.4)); s.quad(STEEL, P(l0, h - 0.6), P(l0, h + 0.6), P(l1, h + 0.6), P(l1, h - 0.6));
    for (const [y0, y1, w] of [[8, 14, WALL], [14, 18, DARK], [18, 21, WALL], [21, 24.5, DARK], [24.5, 28, WALL], [28, 31.5, DARK], [31.5, 36, WALL], [36, 40, DARK], [40, h - 1, WALL]]) s.quad(w, P(r0, y0), P(r1, y0), P(r1, y1), P(r0, y1));
    const j = (i + 1) % N; if (top(j) !== h) s.quad(WALL, ...(top(j) > h ? [P(l1, h), P(r1, h), P(r1, top(j)), P(l1, top(j))] : [P(r1, top(j)), P(l1, top(j)), P(l1, h), P(r1, h)]));
  }
  // The grass, mown in stripes, with the pale pitches in the middle.
  const edge = (x) => 74 * Math.sqrt(max(0, 1 - (x / 86) ** 2)); for (let x = -84; x < 84; x += 8) k.lid((x + 84) % 16 ? "paint #5f8a3f" : "paint #6c984a", [[x, edge(x) - 9.5], [x, -edge(x) - 9.5], [x + 8, -edge(x + 8) - 9.5], [x + 8, edge(x + 8) - 9.5]].reverse(), 8.2); k.lid("paint #9aa467", box(-8, 8, -20.5, 1.5), 8.3);
  // Lower blocks outside the bowl.
  for (const [i0, i1] of [[7, 15], [20, 28], [32, 38]]) for (let i = i0; i < i1; i++) { const [a, b] = [T(i), T(i + 1)], far = oval([-4, -5], [152, 143]), [r0, r1, o0, o1] = [rim(a), rim(b), far(a), far(b)]; s.quad(ROOF, P(r0, 34), P(o0, 34), P(o1, 34), P(r1, 34)); for (const [y0, y1, w] of [[8, 15, WALL], [15, 19, DARK], [19, 22, WALL], [22, 26, DARK], [26, 34, WALL]]) { s.quad(w, P(o0, y0), P(o1, y0), P(o1, y1), P(o0, y1)); if (i === i0) s.quad(w, P(r0, y0), P(o0, y0), P(o0, y1), P(r0, y1)); if (i === i1 - 1) s.quad(w, P(o1, y0), P(r1, y0), P(r1, y1), P(o1, y1)); } }
  // Six masts with floodlights.
  for (const [x, n] of MASTS) { const l = hypot(x, n + 8), d = [-x / l, -(n + 8) / l], q = [-d[1], d[0]]; k.turned(STEEL, x, n, [[1.3, 8], [0.7, 74]], 10); const at = (u, y, e) => [x + q[0] * u + d[0] * e, y, -(n + q[1] * u + d[1] * e)]; for (let i = 0; i < 5; i++) s.bar(LAMP, at(-6, 74 + i * 2.6, 1.2), at(6, 74 + i * 2.6, 1.2), 0.5, 1.7); s.quad(STEEL, at(6, 72.6, 0.6), at(-6, 72.6, 0.6), at(-6, 85.3, 0.6), at(6, 85.3, 0.6)); s.quad(STEEL, at(-6, 72.6, 0.4), at(6, 72.6, 0.4), at(6, 85.3, 0.4), at(-6, 85.3, 0.4)); }
  return { k, lower: 7.7 };
}
/** Where the light masts stand. */
const MASTS = [[5, 129], [-115, 71], [126, 51], [-123, -61], [119, -83], [-5, -142]];

// ---------------------------------------------------------------- the State Library
/** x runs from the front on Swanston Street to the back, and n to its left. */
function library() {
  const k = tools(), { s } = k, STONE = "ashlar #a8937a", TRIM = "stone #baa78d", CREAM = "paint #cfc5b2", ROOF = "lead #8f9698", PALE = "lead #a9b0b2", B = 21, V = 24.8, D = [-28.1, -1.75];
  const tall = k.lights(1, 3, "paint #d6cfc0"), column = (x, n, y0, y1, r) => { k.square(TRIM, x, n, [[r * 1.45, y0], [r * 1.45, y0 + 1.3]]); k.turned(TRIM, x, n, [[r * 1.3, y0 + 1.3], [r * 1.3, y0 + 1.55], [r, y0 + 1.8], [r * 0.97, y0 + (y1 - y0) * 0.45], [r * 0.85, y1 - r * 2.3], [r * 0.95, y1 - r * 2.2], [r * 0.95, y1 - r * 1.4], [r * 1.3, y1 - r * 0.5], [r * 1.15, y1 - r * 0.4]], 16); k.square(TRIM, x, n, [[r * 1.35, y1 - r * 0.4], [r * 1.35, y1]]); };
  /** Two rows of windows between flat pillars, a wide ledge and a balustrade. */
  const facade = (f, a, b, n, { top = 41.7, rail = true, foot = B, columns = false } = {}) => {
    const w = (b - a) / n; k.front(STONE, f, a, b, foot, top - 1.6, 0, [...spread(a, b, n, 1.7, V + 2, V + 5.6, { arch: true, fill: tall }), ...spread(a, b, n, 1.7, V + 8, V + 11.8, { arch: true, fill: tall })]);
    for (const h of spread(a, b, n, 1.7, 0, 0)) { const u = (h.u0 + h.u1) / 2; for (const y of [V + 4.75, V + 10.95]) k.arch(TRIM, f, u, y, 0.85, 0.3, 0.16, 0, 10); k.block(TRIM, f, u - 1.2, u + 1.2, V + 7.5, V + 7.9, 0, 0.25); k.block(TRIM, f, u - 1.2, u + 1.2, V + 1.6, V + 1.95, 0, 0.2); }
    for (let i = 0; i <= n; i++) { const u = Math.min(b - 0.5, max(a + 0.5, a + w * i)); if (columns) { const [x, , z] = f.at(u, 0, 0.95); column(x, -z, V, top - 3.4, 0.62); k.block(TRIM, f, u - 0.8, u + 0.8, top - 3.4, top - 1.6, 0, 1.7); } else k.block(TRIM, f, u - 0.5, u + 0.5, foot, top - 3.4, 0, 0.28); }
    for (const [y0, y1, o] of [[foot, V + 1, 0.35], [V + 6.5, V + 6.9, 0.25], [top - 3.4, top - 2.9, 0.4], [top - 2.3, top - 2, 0.6], [top - 2, top - 1.5, 1]]) k.band(TRIM, f, a, b, y0, y1, o); k.row(TRIM, f, a, b, 0.7, 0.32, top - 2.6, top - 2.2, 0, 0.75);
    if (rail) { k.block(TRIM, f, a, b, top - 1.5, top - 1.2, -0.4, 0.1); k.block(TRIM, f, a, b, top - 0.3, top, -0.4, 0.1); k.row(TRIM, f, a, b, 0.45, 0.22, top - 1.2, top - 0.3, -0.3, 0); for (let i = 0; i <= n; i++) { const u = Math.min(b - 0.5, max(a + 0.5, a + w * i)); k.block(TRIM, f, u - 0.5, u + 0.5, top - 1.5, top + 0.1, -0.5, 0.2); } }
  };
  const simple = ([x0, x1, n0, n1], top, open = [0, 1, 2, 3], roof = ROOF, m = STONE) => { sides(box(x0, x1, n0, n1)).forEach((f, i) => { const h = f.long / 2, n = max(1, near(f.long / 6)); k.front(m, f, -h, h, B, top - 0.5, 0, open.includes(i) ? [...spread(-h, h, n, 1.6, V + 2, V + 5.4, { fill: tall }), ...spread(-h, h, n, 1.6, V + 8, V + 11.6, { arch: true, fill: tall })].filter((o) => o.y1 < top - 1.6) : []); k.band(TRIM, f, -h, h, top - 1, top, 0.35); k.band(TRIM, f, -h, h, V + 6.6, V + 7, 0.2); }); k.lid(roof, box(x0, x1, n0, n1), top - 0.2); };

  // The front: a wing on each side of the portico, and a pavilion at each end.
  const front = sides(box(-80.4, -61.8, -34.5, 32.4)), w = front[3]; facade(w, -33.45, -11, 4, { columns: true, top: 41 }); facade(w, 11, 33.45, 4, { columns: true, top: 41 }); k.pane(STONE, front[1], -33.4, 33.4, 35, 39.8, 0);
  k.lid(ROOF, box(-80.4, -61.8, -34.5, 32.4), 38.9); k.gable(ROOF, [-79.2, -62, -34.4, 32.3], 39, 41.6, "n", -69.9);
  const P0 = -84.2;
  // The wall behind the columns, with the three doors.
  k.front(STONE, w, -11, 11, B, 38.2, 0, [...spread(-6.6, 6.6, 3, 2.1, V, V + 5, { fill: k.lights(1, 1, "paint #3b2f26", "paint #4a3a2e") }), ...spread(-8.4, 8.4, 5, 1.6, V + 7.4, V + 10.6, { fill: tall })]);
  const wide = 10.2, mid = -1.35; for (let i = 0; i < 8; i++) column(P0 + 0.8, mid - 8.75 + (i * 17.5) / 7, V, 36.9, 0.62); for (const e of [-1, 1]) column(-80.9, mid + e * 8.75, V, 36.9, 0.62);
  const beam = [P0 + 0.05, -78.4, mid - wide + 0.8, mid + wide - 0.8]; k.mass(TRIM, beam, 36.9, 38.4, ROOF); k.lid(STONE, box(...beam), 36.9, true); k.ledge(TRIM, box(...beam), [[0, 38.2], [0.25, 38.4], [0.75, 38.6], [0.8, 39], [0, 39.1]]);
  const gab = sides(box(P0 - 0.1, -78, mid - wide, mid + wide))[3]; k.slab(STONE, gab, [[-wide, 39], [wide, 39], [0, 41.6]], -1, -0.3); for (const e of [-1, 1]) s.bar(TRIM, gab.at(e * (wide + 0.2), 39.1, -0.1), gab.at(0, 41.95, -0.1), 1.3, 0.5); k.gable(ROOF, [P0 + 0.4, -70, mid - wide, mid + wide], 39, 41.7);
  for (let i = 0; i < 26; i++) { const t = (i + 0.5) / 26, u = -wide + 2 * wide * t; k.block(TRIM, gab, u - 0.16, u + 0.16, 38.2, 38.55, -0.2, 0.45); }
  // Steps up to the portico.
  for (let i = 0; i < 6; i++) k.mass("stone #8f8678", [P0 - 0.6 - i * 0.38, -78, mid - 10.6 - i * 0.2, mid + 10.6 + i * 0.2], B, V - 0.02 - i * 0.17);
  for (const [n0, n1, ends] of [[-45.6, -34.5, 42.4], [32.4, 43.6, 42.2]]) { const f = sides(box(-84.4, -73.8, n0, n1)); for (const j of [0, 2, 3]) { const h = f[j].long / 2; facade(f[j], -h, h, 2, { top: ends }); } k.pane(STONE, f[1], -5.5, 5.5, 38, ends - 1.4, 0); k.lid(ROOF, box(-84.4, -73.8, n0, n1), ends - 1.4); k.dome(ROOF, -79.1, (n0 + n1) / 2, [[4.6, ends - 1.4], [2.6, ends + 0.2]], 4); }
  // Ranges along La Trobe Street and Little Lonsdale Street.
  simple([-73.8, -30.7, -45.4, -35.2], 40, [0]); k.gable(ROOF, [-73.8, -30.7, -41, -35.4], 39.7, 41, "x"); simple([-73.8, -56.5, 32.2, 43.4], 42.2, [2]); simple([-56.5, -53.4, 32, 38.6], 44.8, []);
  simple([-53.4, -3.6, 32, 46.4], 47.4, [2]); simple([-30.7, -12.8, -43.2, -35.2], 45, [0]); simple([-12.8, 19.2, -46.4, -35.6], 43, [0]); k.gable(ROOF, [-12.8, 19.2, -44, -38], 42.8, 45, "x");
  simple([-3.6, 3, 38.6, 44], 44, [2]); simple([2.6, 28.4, 29.2, 46.4], 44.6, [2]); simple([6.2, 24.6, 32, 43.6], 48.6, []);
  // The middle: the low rooms around the dome, and the long hall behind it.
  k.lid(PALE, box(-62.4, 6.4, -35.3, 32.2), 36.4); for (const [x0, x1, n0, n1] of [[-62.4, -52.6, -7.5, 4.6], [-3.4, 7, -10, 6.3], [-33.8, -21.8, 22, 32.2], [-38, -18.7, -35.3, -26], [7, 19.2, -35.6, 29]]) { k.mass(CREAM, [x0, x1, n0, n1], 36, 45, ROOF); }
  simple([19.2, 64, -13.6, 9.3], 48, []); k.gable(ROOF, [19.4, 71, -6.9, 2.4], 48, 50.8); for (const [a, b] of [[-32.8, -13.6], [9.3, 28.6]]) { simple([19.2, 64, a, b], 40, []); for (let i = 0; i < 4; i++) { const q = (b - a) / 4; k.gable(PALE, [20, 63.4, a + q * i, a + q * (i + 1)], 39.9, 41.6); } }
  simple([19.2, 64, -45.2, -32.8], 46, [0]); k.gable(ROOF, [19.2, 64, -45, -33], 45.9, 47.6); simple([28.4, 64, 28.6, 42.8], 45, [2]); k.gable(ROOF, [28.4, 64, 28.8, 42.6], 44.9, 46.6);
  // The back on Russell Street.
  const back = sides(box(64, 82.6, -48, 46.4)); for (const j of [0, 1, 2]) { const h = back[j].long / 2; facade(back[j], -h, h, near(back[j].long / 5.8), { top: 46.4 }); } k.pane(STONE, back[3], -47.2, 47.2, V - 3, 45, 0); k.lid(ROOF, box(64, 82.6, -48, 46.4), 44.9); for (const [a, b] of [[-44.4, -26], [21.6, 39.8]]) k.mass(CREAM, [64.6, 78.6, a, b], 44.8, 51.2, ROOF); k.mass(STONE, [65, 81.4, -20.4, 16.6], 44.8, 48.6, ROOF);

  // The reading room: an eight-sided wall, and the dome with its glass set back behind it.
  const A = 24.9, oct = (a) => Array.from({ length: 8 }, (_, i) => { const t = ((i + 0.5) / 8) * 2 * PI; return [D[0] + (a / cos(PI / 8)) * cos(t), D[1] + (a / cos(PI / 8)) * sin(t)]; });
  for (const f of sides(oct(A))) { const h = f.long / 2; k.front(CREAM, f, -h, h, 36, 52.4, 0, spread(-h + 1.6, h - 1.6, 7, 1.35, 37, 49.6, { arch: true, deep: 0.8, fill: k.lights(1, 7, TRIM, GLASS, 0.18) })); for (const u of [-h + 0.8, h - 0.8]) k.block(TRIM, f, u - 0.75, u + 0.75, 36, 50.6, 0, 0.35); for (const [y0, y1, o] of [[50.6, 51.2, 0.5], [51.2, 51.8, 0.95]]) k.band(TRIM, f, -h - 0.3, h + 0.3, y0, y1, o); k.block(TRIM, f, -h, h, 52.3, 53.8, -0.6, 0); }
  k.lid(ROOF, oct(A - 0.2), 52.5);
  const steps = [[19.3, 52.4], [19.3, 56.6], [18, 58.3], [16.3, 60], [14.3, 61.5], [12, 62.9], [9.6, 63.9], [7.4, 64.6], [5.3, 65]], P2 = (i, t, r) => { const p = oct(r)[i], q = oct(r)[(i + 1) % 8]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; };
  k.dome(PALE, ...D, steps.slice(0, 2)); k.dome(PALE, ...D, steps.slice(1)); k.ribs(ROOF, ...D, steps.slice(1), 8, 0, 0, 0.7); k.ribs(ROOF, ...D, steps.slice(1), 8, 0, 3, 0.25);
  // Below the dome runs a ring with round windows and curved buttresses.
  for (const f of sides(oct(19.3))) { const h = f.long / 2; for (const u of [-h / 2, h / 2]) { k.hoop(TRIM, f, [u, 54.8], [[1.15, 0], [1.15, 0.2], [0.8, 0.2], [0.8, 0.06]], 16); k.hoop(GLASS, f, [u, 54.8], [[0.8, 0.07], [0, 0.07]], 16); } for (const u of [-h + 0.4, 0]) k.slab(CREAM, sides([f.at(u, 0, 0), f.at(u, 0, 4.4), f.at(u + 1, 0, 2)].map(([x, , z]) => [x, -z]))[0], [[-2.2, 52.4], [2.2, 52.4], [2.2, 53.2], [0.4, 53.7], [-1, 54.9], [-2.2, 56.6]], -0.4, 0.4); k.band(TRIM, f, -h, h, 56.2, 56.7, 0.35); }
  // Rows of glass between the ribs, in the upper half.
  for (let i = 0; i < 8; i++) for (let e = 4; e + 2 < steps.length; e++) for (let j = 0; j < 4; j++) { const q = (t, [r, y]) => { const [x, n] = P2(i, t, r + 0.04); return [x, y + 0.06, -n]; }, mix = (a, b, t) => a.map((v, z) => v + (b[z] - v) * t), a = (j + 0.17) / 4, b = (j + 0.83) / 4, lo = mix(steps[e], steps[e + 1], 0.12), hi = mix(steps[e], steps[e + 1], 0.88); s.quad("glass #6d7f88", q(a, lo), q(b, lo), q(b, hi), q(a, hi)); }
  k.dome(PALE, ...D, [[5.4, 64.8], [5.4, 67.4], [5.7, 67.6], [5.7, 67.9]]); k.dome("glass #6d7f88", ...D, [[5.2, 67.9], [2.6, 68.4], [0.1, 68.6]]);
  return { k, lower: V - 0.4 };
}

// ---------------------------------------------------------------- Princes Bridge
/** x runs over the river from the station's side, and n to the east. The bridge crosses at a slant, so its east side lies further along. */
const DECK = 10.3;
function princes() {
  const k = tools(), { s } = k, IRONWORK = "paint #c9ccc9", SHADE = "paint #a9aeae", RED = "paint #8e2f28", RIB = "paint #6b322b", STONE = "ashlar #6e6b66", CAP = "stone #7d7a74", TOP = "metal #3c4a45", LAMP = "lamp #ffe7b8", H = 15.2, SLANT = 8.4 / 30.5;
  const at = (u, n) => u + n * SLANT, P = (u, n, y) => [at(u, n), y, -n], N = 22, FOOT = 3.3, CROWN = 7.7;
  /** Three arches, from pier to pier. */
  const spans = [[-55.6, -27], [-22.6, 7.4], [11.9, 41.8]], piers = [-24.8, 9.65], under = ([a, b], t) => [a + (b - a) * t, FOOT + (CROWN - FOOT) * (1 - (2 * t - 1) ** 2)];
  // What people walk and drive on, and its dark under side.
  const plan = (n0, n1, a = -61.5, b = 57.5) => [[at(a, n0), n0], [at(b, n0), n0], [at(b, n1), n1], [at(a, n1), n1]];
  k.lid("road #4b4d50", plan(-H, H), DECK - 0.2); k.lid(RIB, plan(-H + 0.4, H - 0.4, -55.6, 41.8), 8.7, true);
  for (const e of [-1, 1]) k.lid("paving #8b8781", e > 0 ? plan(11.2, H) : plan(-H, -11.2), DECK + 0.05);
  for (const span of spans) for (let i = 0; i < N; i++) {
    const [[u0, y0], [u1, y1]] = [under(span, i / N), under(span, (i + 1) / N)];
    // Seven ribs under the road, and the fronts with their wide pale band.
    for (let j = 1; j < 8; j++) { const n = -H + (2 * H * j) / 8; for (const [d, z] of [[-0.15, 1], [0.15, -1]]) { const q = [P(u0, n + d, y0), P(u1, n + d, y1), P(u1, n + d, 8.7), P(u0, n + d, 8.7)]; s.quad(RIB, ...(z > 0 ? q : q.reverse())); } s.quad(RIB, P(u0, n + 0.15, y0), P(u1, n + 0.15, y1), P(u1, n - 0.15, y1), P(u0, n - 0.15, y0)); }
    for (const e of [-1, 1]) {
      const face = (m, d, l0, l1, h0, h1) => { const n = e * (H + d), q = [P(u0, n, l0), P(u1, n, l1), P(u1, n, h1), P(u0, n, h0)]; s.quad(m, ...(e < 0 ? q : q.reverse())); }, b0 = Math.min(8.75, y0 + 1.05), b1 = Math.min(8.75, y1 + 1.05), t = (i + 0.5) / N, red = Math.abs(t - 0.5) > 0.24 && Math.abs(t - 0.5) < 0.46;
      face(IRONWORK, 0.3, y0, y1, b0, b1); face(SHADE, 0, b0, b1, 8.8, 8.8);
      if (red && 8.3 - Math.max(b0, b1) > 0.2) face(RED, 0.06, b0 + 0.25, b1 + 0.25, 8.35, 8.35);
      for (const [a, b, up] of [[y0, y1, false], [b0, b1, true]]) { const q = [P(u0, e * H, a), P(u1, e * H, b), P(u1, e * (H + 0.3), b), P(u0, e * (H + 0.3), a)]; s.quad(IRONWORK, ...((e > 0) === up ? q.reverse() : q)); }
    }
  }
  for (const e of [-1, 1]) {
    // One long side, seen from the water.
    const f = sides(e < 0 ? box(-70, 70, -H, 0) : box(-70, 70, 0, H))[e < 0 ? 0 : 2], U = (u) => -e * at(u, e * H), run = (a, b) => [U(a), U(b)].sort((p, q) => p - q);
    for (const [a, b] of [[-57.5, 41.8]]) { const [p, q] = run(a, b); k.mould(IRONWORK, f, p, q, [[0, 8.7], [0.35, 9], [0.35, 9.25], [0.75, 9.55], [0.75, 9.95], [0.45, 10.05]]); k.row(SHADE, f, p, q, 1.7, 0.28, 8.35, 9.5, 0, 0.62); }
    for (const [a, b] of [[-57, -27.2], [-22.4, 7.3], [12, 44], [52.5, 57]]) {
      const [p, q] = run(a, b), both = (m, u0, u1, y0, y1, d0, d1) => { k.block(m, f, u0, u1, y0, y1, d0, d1); s.quad(m, f.at(u1, y0, d0), f.at(u0, y0, d0), f.at(u0, y1, d0), f.at(u1, y1, d0)); };
      both(IRONWORK, p, q, 10.05, 10.4, 0.05, 0.4); both(IRONWORK, p, q, 11.25, 11.45, 0, 0.45); both(TOP, p, q, 11.45, 11.55, 0.05, 0.4);
      const n = near((q - p) / 0.62), w = (q - p) / n; for (let i = 0; i <= n; i++) { const u = p + w * i, wide = i % 6 ? 0.1 : 0.26; both(IRONWORK, u - wide, u + wide, 10.4, 11.25, i % 6 ? 0.12 : 0.02, i % 6 ? 0.32 : 0.45); }
      // Lamps with three lights stand on the wall above the piers.
    }
    for (const u of [-55.9, ...piers, 47.6]) {
      const x = at(u, e * (H + 0.35)), n = e * (H + 0.35), r = 2.1, end = u < -50 || u > 40;
      if (!end) k.turned(STONE, x, n, [[2.9, 3.3], [2.7, 3.9], [2.25, 4.3], [2.15, 7.9], [2.5, 8.2], [2.5, 8.7], [2.2, 9.1], [2.3, 9.9], [2.55, 10.3], [2.55, 11.3], [2.2, 11.6]], 18); else k.mass(STONE, [x - 2.4, x + 2.4, n - 1.1, n + 1.1], u > 40 ? 0 : 1, 11.4, CAP);
      k.square(TOP, x, n, [[0.8, 11.4], [0.8, 11.7], [0.6, 11.9], [0.45, 12.7], [0.6, 12.9]]); k.turned(TOP, x, n, [[0.35, 12.9], [0.14, 13.5], [0.09, 15.6], [0.14, 15.8]], 8); s.bar(TOP, [x - 0.75, 15.1, -n], [x + 0.75, 15.1, -n], 0.08);
      for (const [d, y] of [[-0.75, 15.1], [0.75, 15.1], [0, 15.8]]) k.turned(LAMP, x + d, n, [[0.1, y], [0.24, y + 0.4], [0.05, y + 0.65]], 8);
    }
  }
  // The stone piers in the river, with rounded ends, and the banks that hold the ends of the bridge.
  for (const u of piers) {
    const round = (w, long) => { const out = [], half = 8; for (const e of [-1, 1]) for (let i = 0; i <= half; i++) { const a = PI + (i * PI) / half, [x, y] = [e < 0 ? cos(a) * w : -cos(a) * w, e < 0 ? sin(a) * w - long : long - sin(a) * w]; out.push([at(u, y) + x, y]); } return out; };
    s.skin(STONE, [[3, H + 1, -5], [2.8, H + 0.9, 2.6], [2.3, H - 0.3, 3.4]].map(([w, long, y]) => lift(round(w, long), y)), { cap: false }); k.lid(CAP, round(2.3, H - 0.3), 3.4);
    const wall = [[at(u - 2.1, -H + 0.3), -H + 0.3], [at(u + 2.1, -H + 0.3), -H + 0.3], [at(u + 2.1, H - 0.3), H - 0.3], [at(u - 2.1, H - 0.3), H - 0.3]]; s.skin(STONE, [3.3, 9].map((y) => lift(wall, y)), { cap: false });
  }
  for (const [a, b] of [[-61.5, -55.6], [41.8, 57.5]]) s.skin(STONE, [-5, DECK - 0.25].map((y) => lift(plan(-H + 0.02, H - 0.02, a, b), y)), { cap: false });
  return { k, lower: DECK };
}

const PLACE = new URL("../../../places/au/melbourne", import.meta.url).pathname, SOURCE = "https://data.melbourne.vic.gov.au/explore/dataset/digital-surface-model/information/";
/** A spot in a building's own axes, `turn` degrees counterclockwise from east, as latitude and longitude. */
const spot = ([lat, lon], turn, [x, n]) => { const a = (turn * PI) / 180; return [lat + (x * sin(a) + n * cos(a)) / 111000, lon + (x * cos(a) - n * sin(a)) / (111320 * cos((lat * PI) / 180))]; };
const fine = (q) => q.map((v) => near(v * 1e6) / 1e6);
export const MODELS = {
  "flinders-street-station": { name: "Flinders Street Station", building: "w271939456", at: [-37.81812, 144.96618], turn: 20.2, zero: [0, 0], draw: station },
  "royal-exhibition-building": { name: "Royal Exhibition Building", building: "w4817059", at: [-37.8047245, 144.9715256], turn: -7.73, zero: [-2.3, -3.5], draw: exhibition },
  "state-library-victoria": { name: "State Library Victoria", building: "w22820458", at: [-37.80970175, 144.965488], turn: 20.22, zero: [0, 0], draw: library },
  "princes-bridge": { name: "Princes Bridge", building: "w70955791", at: [-37.8192947, 144.96828695], turn: -69.98, zero: [0, 0], draw: princes, road: { height: DECK + 5, width: 31, ends: [[-59.5, 0], [59.5, 0]], along: [[-60, 0], [-20, 0], [20, 0], [60, 0]] }, notes: "Drawn in code by site/scripts/art/melbourne.mjs. The outline and the piers follow OpenStreetMap, and the height of the road is measured in the City of Melbourne's Digital Surface Model of 2018. The arches, railing, lamps and colors are estimated from openly licensed photos." },
  "melbourne-cricket-ground": { name: "Melbourne Cricket Ground", building: "w32000530", replaces: ["w131709272", "w131709273", "w131709274"], at: [-37.8199, 144.98345], turn: 0, zero: [0, 0], draw: ground, notes: "A plain bowl drawn in code by site/scripts/art/melbourne.mjs. Its size and heights are measured in the City of Melbourne's Digital Surface Model of 2018. The stands are recent, so their design is left out. Seats, windows and colors are estimated." },
};

if (process.argv[1]?.endsWith("melbourne.mjs")) {
  const [folder, only] = process.argv.slice(2);
  if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
  const { default: sharp } = await import("sharp");
  for (const [id, o] of Object.entries(MODELS)) {
    if (only && only !== id) continue;
    const { k, lower } = o.draw(await sharp(clock()).png().toBuffer()); k.lower(lower); k.turn(o.turn);
    const file = `${folder}/${id}.glb`; fs.writeFileSync(file, k.save());
    let n = 0, high = 0; for (const p of k.s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
    console.log(`${id}: ${near(n)} triangles, ${k.s.sets.size} colors, ${high.toFixed(1)} m tall`);
    const notes = o.notes ?? "Drawn in code by site/scripts/art/melbourne.mjs. Its plan and heights are measured in the City of Melbourne's Digital Surface Model of 2018, which has a height every 10 cm. Windows, ornaments, colors and flagpoles are estimated from openly licensed photos.";
    // Heights of a road count from the map's zero, 5 m below the sea.
    const road = o.road && { ...o.road, ends: o.road.ends.map((q) => fine(spot(o.at, o.turn, q))), along: o.road.along.map((q) => [...fine(spot(o.at, o.turn, q)), o.road.height]) };
    if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { id, ...(road && { road }), name: o.name, building: o.building, replaces: o.replaces, at: spot(o.at, o.turn, o.zero), by: "trxphxle", credit: "City of Melbourne, Digital Surface Model 2018", source: SOURCE, license: "CC-BY-4.0", notes }, console.log);
  }
}

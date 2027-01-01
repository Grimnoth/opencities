// The light shapes that people see from far away: only the big faces of each drawing, so a city still opens quickly.
import { shape } from "./tools.mjs"; import { block, chance, edges, flat, pane, side, up } from "./osaka-umeda-parts.mjs"; import { FLOORS, ring } from "./osaka-umeda-dojima.mjs"; import { PLACES, REAL, placed, stationStreet } from "./osaka-umeda-fit.mjs"; import { hallFar } from "./osaka-umeda-hall.mjs";
/** The smallest triangle that is kept, in square meters. */
const LEAST = { "osaka-station": 60, "umeda-sky-building": 40, "north-gate-building": 100, "south-gate-building": 60, "grand-front-osaka-north": 60, "grand-front-osaka-south": 25, "grand-front-owners-tower": 25 };
/** These two have too little glass for the map to light it at night, so their lit rooms are drawn below in place of the small ones. */
const ROOMS = ["north-gate-building", "south-gate-building"];
/** Heights between which the walls below replace the whole drawing. Glass has to be most of what is left, or the map doesn't light it at night. The station leaves out the slab over its halls, which would stop the people under it. */
const SKIP = { "grand-front-owners-tower": [6, 163], "osaka-station": [6.1, 6.3] };
function big(s, least, dark, [low, high] = [0, 0]) {
  const o = shape();
  for (const [m, p] of s.sets) for (let i = 0; i < p.length; i += 9) {
    if (Math.min(p[i + 1], p[i + 4], p[i + 7]) >= low && Math.max(p[i + 1], p[i + 4], p[i + 7]) <= high) continue;
    if (dark && m.startsWith("lamp")) continue;
    const [a, b] = [[3, 4, 5], [6, 7, 8]].map((k) => k.map((v, j) => p[i + v] - p[i + j]));
    if (Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) / 2 >= least) o.tri(m, p.slice(i, i + 3), p.slice(i + 3, i + 6), p.slice(i + 6, i + 9));
  }
  return o;
}
/** Walls whose windows, fins and balconies are too small to keep: one plain color with a few upright glass strips, in the frame of the drawing. */
const WALLS = {
  "grand-front-tower-a"(s) {
    const line = [[-41.8, -52], [-42.5, -36], [-36.9, -15.9], [-26.7, 5.8], [-11.6, 28.7], [9, 51.5], [20, 57.3], [37.6, 58.8], [43, 50.5]];
    for (let i = 0; i + 1 < line.length; i++) { const v = side(line[i], line[i + 1]); pane(s, "stone #aea497", v, 0, v.l, 11.5, 37.4, 0.9); pane(s, "glass #6796ab", v, v.l * 0.35, v.l * 0.65, 13, 36, 1); pane(s, "glass #a3bbbb", v, 0, v.l, 0, 11.5, 0); }
  },
  "grand-front-tower-b"(s) { const e = edges(flat(-40, 6, -6, 46)); for (const v of [e[0], e[3], side([-40, -48], [-40, -1])]) pane(s, "stone #a0937f", v, 0.3, v.l, 11.4, 37.4, 1); },
  "grand-front-tower-c"(s) { for (const v of edges(flat(-1, -34, 37, 14))) striped(s, v, 3, v.l - 3, 44, 151, 0.5, "stone #85775f", "glass #46565c", 6, 2.6); },
  "north-gate-building"(s) {
    const slab = flat(-100, -22.5, -84, 22.5), box = flat(-84, -17.5, -56, 14.5), west = side([-100, -22.5], [-100, 22.5]);
    pane(s, "glass #333d44", west, 25, 27.4, 78, 144, 0.1); pane(s, "glass #333d44", west, 36, 39.2, 0, 138, 0.1);
    for (const [t, y0, y1] of [[5.4, 14, 138], [17, 78, 144], [25, 78, 144], [36, 14, 138]]) rooms(s, west, t, t + 2.8, y0, y1, 0.55);
    for (const k of [0, 2]) rooms(s, edges(slab)[k], 6, 10, 60, 146, 0.45);
    for (const k of [0, 1, 2]) rooms(s, edges(box)[k], 1, edges(box)[k].l - 1, 73, 141, 0.42);
    rooms(s, side([-14, -22.5], [-84, -22.5]), 12, 46, 10, 50, 0.5); rooms(s, side([-84, 22.5], [-14, 22.5]), 2, 68, 12, 50, 0.3);
    rooms(s, side([27, -2], [-5, -2]), 1, 31, 6, 44, 0.6); rooms(s, side([-5, 20.5], [27, 20.5]), 1, 31, 8, 46, 0.6);
    rooms(s, side([100, -22.5], [37, -22.5]), 3, 60, 10, 46, 0.35); rooms(s, side([37, 22.5], [88, 22.5]), 2, 50, 10, 44, 0.3); rooms(s, side([100, 22.5], [100, -22.5]), 3, 42, 6, 40, 0.4);
  },
  "south-gate-building"(s) {
    const e = edges(flat(-50, -26, 50, 18)), front = side([-28, 38], [20, 38]);
    rooms(s, e[0], 4, 96, 62, 112, 0.3); rooms(s, e[2], 4, 96, 14, 112, 0.24); for (const k of [1, 3]) for (const t of [3, 34]) rooms(s, e[k], t, t + 6, k === 3 ? 14 : 30, 112, 0.4);
    rooms(s, front, 1, 22, 12, 58, 0.4, 2.1); for (const [a, b] of [[[21, 41.4], [31, 41.8]], [[31, 41.8], [39.5, 39]], [[39.5, 39], [45.6, 32.4]]]) { const w = side(a, b); rooms(s, w, 0.4, w.l - 0.4, 12, 66, 0.4, 0.8); }
  },
  "grand-front-owners-tower"(s) {
    for (const [h, y0, y1] of [[21, 7, 40], [19.5, 40, 163]]) {
      for (const v of edges(flat(-h, -h, h, h))) striped(s, v, 4, v.l - 4, y0, y1, 0.1, "stone #7f6e5b", "glass #5d7276", 5, 4.2);
      for (const x of [-1, 1]) for (const z of [-1, 1]) block(s, "glass #93b1b1", flat(x * (h - 2.6) - 2.6, z * (h - 2.6) - 2.6, x * (h - 2.6) + 2.6, z * (h - 2.6) + 2.6), y0, y1);
    }
  },
};
/** Lit rooms on a wall, one or two windows wide, in a made-up pattern. */
function rooms(s, v, a, b, y0, y1, share, out = 0.3) { const n = Math.max(1, Math.round((b - a) / 8)), p = (b - a) / n, m = Math.round((y1 - y0) / 5.4), h = (y1 - y0) / m; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (chance(i, j, a, y0, v.l) < share) { const wide = Math.min(p, chance(j, i, b) < 0.4 ? 3.8 : 7.4), t = a + i * p + (p - wide) * chance(i, b, j); pane(s, "lamp #efcd8a", v, t, t + wide, y0 + j * h + 1, y0 + j * h + 3.9, out); } }
function striped(s, v, a, b, y0, y1, out, wall, glass, n, wide) { pane(s, wall, v, a, b, y0, y1, out); const p = (b - a) / n; for (let i = 0; i < n; i++) pane(s, glass, v, a + (i + 0.5) * p - wide / 2, a + (i + 0.5) * p + wide / 2, y0 + 1, y1 - 1, out + 0.15); }
export function far(name) {
  if (name === "osaka-station-street") { const s = shape(); hallFar(s, stationStreet()); return s; }
  if (name === "one-dojima") {
    // Dark glass between white bands, one for every third floor, with fewer corners on the round ends.
    const s = shape(), few = (y, d) => ring(y, d).filter((_, k) => ![4, 6, 7, 8, 10].includes(k % 14)), top = FLOORS.at(-1);
    block(s, "glass #3a4654", few(0, 2), 0, FLOORS[1]);
    for (let i = 1; i + 1 < FLOORS.length; i += 3) { const j = Math.min(FLOORS.length - 1, i + 3), y0 = FLOORS[i], y1 = FLOORS[j], r = few((y0 + y1) / 2, 0.8), dark = i <= 35 && j > 35, cut = y0 + (y1 - y0) * (dark ? 0.1 : 0.36); s.skin("paint #e4e4e1", [up(r, y0), up(r, cut)], { cap: false }); s.skin("glass #3a4654", [up(r, cut), up(r, y1)], { cap: j === FLOORS.length - 1 }); }
    s.box("paint #e4e4e1", 0, 8, 26, 34, top, 195); return s;
  }
  const s = big(placed(name), LEAST[name], ROOMS.includes(name), SKIP[name]);
  for (const [part, move] of PLACES[name].from) if (WALLS[part]) { const o = shape(); WALLS[part](o); for (const [m, p] of o.sets) for (let i = 0; i < p.length; i += 9) s.tri(m, ...[0, 3, 6].map((k) => { const [x, z] = move(p[i + k], p[i + k + 2]); return [x, p[i + k + 1], z]; })); }
  if (name === "osaka-station") { // the roof is made of narrow strips, so it is drawn as one sheet
    const curve = [[0, 50.4], [10, 49.2], [30, 42], [45, 35], [60, 28.4], [80, 22], [91, 20.6], [100, 21.6]], P = (x, [z, y], d) => [x - 16.5, y + d, z - 48];
    for (let i = 0; i + 1 < curve.length; i++) { const [a, b] = [curve[i], curve[i + 1]]; s.quad("metal #9fb3be", P(-90, b, 1.2), P(90, b, 1.2), P(90, a, 1.2), P(-90, a, 1.2)); s.quad("metal #cdd1d1", P(-90, a, 0), P(90, a, 0), P(90, b, 0), P(-90, b, 0)); }
  }
  return s;
}

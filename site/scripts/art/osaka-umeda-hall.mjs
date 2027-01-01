// Osaka Station at street level: the Central and Midosuji Concourses under the tracks, the passages between them, and the shops and ticket gates along them.
// Meters in the station's own frame: x along the platforms toward the east, z across them toward the south, and y from the station's own spot on the street.
import { readFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { round } from "./tools.mjs";
import { abs, chance, cos, flat, floor, max, min, pane, pieces, side, sin, slab, up } from "./osaka-umeda-parts.mjs";

const GRANITE = "stone #e0ddd5", DARK = "stone #3a3b3d", GUIDE = "paint #d3ab3a", VAULT = "neon #c9cac6", TILE = "neon #8b8f91", TRIM = "paint #5b2d28", PEACH = "stone #e3cbb0", BASE = "stone #47484b", MARBLE = "stone #e4e5e3", STEEL = "metal #b7bcbe", BLUE = "paint #2d69ad", LAMP = "neon #fff4e0", SHOP = "neon #d9b886", SIGN = "paint #1d2226", WALL = "paint #cfcac0", GLASS = "glass #7c959d", CONCRETE = "concrete #a9a69e";
/** The top of the station's street floor, and the undersides of its ceilings. The tracks' bridges begin about 5.2 m above the street. */
const TOP = 6.2, HIGH = 4.4, LOW = 3.6, CURVE = [4.25, 5];

/** What people can't walk through, as four corners each, counterclockwise seen from above. */
export const SOLID = [
  [[-161.3, 52.1], [-90, 52.7], [-90, -48.7], [-159.8, -48.7]], [[-159.8, -48.7], [-146.7, -48.7], [-146.5, -58.6], [-159.7, -56.2]],
  flat(-90, -48.7, -50, 47.5), flat(-50, -48.5, -36, 2), flat(-50, 20, -36, 47.5), // west of the Central Concourse, around its ticket gates
  flat(-36, -50, -5, -46), flat(-5, -50, 113, -44), // the back of the North Gate Building
  flat(-5, -36.2, 96, 36), flat(-5, 36, 60, 47.5), flat(80, 36, 96, 47.5), flat(96, -36.2, 112, -8), flat(96, 14, 112, 47.5), // between the two concourses
  flat(-81, 57.5, 42, 63.4), flat(42, 57.5, 56, 59.6), // the back of the South Gate Building
  [[135, 48.5], [137.1, 48.4], [156.2, -40], [135, -40]], [[139.7, -40], [156.2, -40], [161.3, -63.1], [140.7, -64]], // along Midosuji
];
/** Rows of ticket gates, as thin low walls. */
const GATES = [flat(-38, 2, -36.4, 20), flat(110.4, -8, 112, 14), flat(60, 45.4, 80, 47)];
const steps = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
/** Columns: x, z, how wide, and the stone. */
const COLUMNS = [
  ...steps(-31.5, 41.5, 9).flatMap((z) => [[-29.4, z, 1.7, PEACH], [-11.6, z, 1.7, PEACH]]), ...[-41.5, 50.5].flatMap((z) => [[-29.4, z, 1.5, PEACH], [-11.6, z, 1.5, PEACH]]),
  ...steps(-31.5, 40.5, 9).flatMap((z) => [[117.2, z, 1.6, MARBLE], [129.8, z, 1.6, MARBLE]]), [124, -50.8, 1.5, MARBLE], [132.2, -51.6, 1.5, MARBLE], [120, 47.4, 1.5, MARBLE], [128, 47.6, 1.5, MARBLE],
  ...steps(62, 110, 7).map((x) => [x, 58.4, 1.3, MARBLE]),
];
/** The roof's own round columns, which stand in the halls too. */
const ROUND = [[-33.5, 41], [-33.5, 47], [0.5, 47], [33.5, 47], [67.5, 47]];

/** Where the halls are: four sides, and the height of the ceiling. The two main bays have their own ceilings. */
const HALLS = [
  [-36, -46, -5, -36, HIGH], [-36, -36, -28.4, 46, LOW], [-12.6, -36, -5, 46, LOW], [-36, 46, -5, 57.5, HIGH], [-5, -44, 114, -36.2, LOW],
  [-81, 47.5, -36, 57.5, LOW + 0.3], [-90, 47.5, -81, 52.7, LOW + 0.3], [-5, 47.5, 42, 57.5, LOW + 0.3], [42, 47.5, 112, 57.5, LOW + 0.3], [56, 57.5, 112, 59.3, LOW + 0.3],
  [-50, 2, -36, 20, LOW], [96, -8, 112, 14, LOW], [60, 36, 80, 47.5, LOW],
  [112, -36.2, 118, 42, LOW], [129, -36.2, 135, 42, LOW], [112, 42, 135, 48.6, HIGH], [114, -49, 135, -36.2, HIGH], [135, -53, 139.7, -40, HIGH], [124.6, -53, 135, -49, HIGH],
];
const BAYS = [[-28.4, -36, -12.6, 46], [118, -36.2, 129, 42]];

/** The light shape. Its tops are what stops people: a spot with nothing over it is open. The viewer looks for walls up to 6 m above the highest top, so these stay lower than the drawn slab, or the roof's long truss would close the halls. */
export function hallFar(s, y) {
  const box = (r, h) => { for (const [i, a] of r.entries()) { const b = r[(i + 1) % 4]; s.quad(CONCRETE, [a[0], y(a), a[1]], [b[0], y(b), b[1]], [b[0], h, b[1]], [a[0], h, a[1]]); } s.quad(CONCRETE, ...up(r, h)); };
  for (const r of SOLID) box(r, 5.6);
  for (const r of GATES) s.quad(CONCRETE, ...up(r, 1.2));
  for (const [x, z, w] of [...COLUMNS, ...ROUND.map(([x, z]) => [x, z, 1.5])]) s.quad(CONCRETE, ...up(flat(x - w / 2, z - w / 2, x + w / 2, z + w / 2), 3.5));
}

/** How high the street is at a spot, on a grid so that a floor and the lines on it never cut through each other. `ground` takes [x, z] and gives meters from the station's own spot. */
export function street(ground, cell = 4) {
  const known = new Map(), at = (i, j) => { const k = `${i},${j}`; if (!known.has(k)) known.set(k, ground([i * cell, j * cell])); return known.get(k); };
  return ([x, z]) => { const i = floor(x / cell), j = floor(z / cell), u = x / cell - i, v = z / cell - j; return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
}
/** The map's own ground around the station. */
export function groundAt({ at, turn }, place) {
  const read = (f) => JSON.parse(readFileSync(new URL(f, place), "utf8")), { center } = read("place.json"), g = groundFrom(read("scene.json").hills, true), t = (turn * Math.PI) / 180, c = cos(t), d = sin(t);
  const [east, north] = [(at[1] - center[1]) * 222640 * cos((center[0] * Math.PI) / 180), (at[0] - center[0]) * 222640], foot = Math.round(10 * g([east, north])) / 10;
  return ([x, z]) => g([east + 2 * (x * c - z * d), north + 2 * (-x * d - z * c)]) - foot;
}

/** The top of the slab over the halls, which is drawn with the station's roof. */
export function slabOver(s) { for (const [x0, z0, x1, z1] of [...HALLS, ...BAYS]) s.quad(CONCRETE, ...up(flat(x0, z0, x1, z1), TOP)); s.quad(CONCRETE, ...up([[112, 57.5], [112, 48.6], [122.7, 48.6], [116.6, 57.5]], TOP)); }

export function hall(s, y) {
  const lay = (m, x0, z0, x1, z1, lift) => { // something flat on the floor, in pieces that follow the street
    const nx = max(1, Math.ceil((x1 - x0) / 4)), nz = max(1, Math.ceil((z1 - z0) / 4)), p = (i, j) => { const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz; return [x, y([x, z]) + lift, z]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) s.quad(m, p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), p(i, j));
  };
  const under = (m, x0, z0, x1, z1, h) => s.quad(m, [x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]);
  const lamp = (x, z, h, r = 0.24) => { const p = round(r, h - 0.02, 8, x, z); for (let k = 1; k < 7; k++) s.tri(LAMP, p[0], p[k + 1], p[k]); };

  // ---- Floors ----
  for (const [x0, z0, x1, z1] of [...HALLS, ...BAYS]) lay(GRANITE, x0 - 0.2, z0 - 0.2, x1 + 0.2, z1 + 0.2, 0.05); // a little too wide, so no thin gap shows between two
  // Small dark squares, turned like diamonds, where four slabs meet.
  for (const [x0, z0, x1, z1] of HALLS) for (let x = Math.ceil((x0 + 0.6) / 2.6) * 2.6; x < x1 - 0.5; x += 2.6) for (let z = Math.ceil((z0 + 0.6) / 2.6) * 2.6; z < z1 - 0.5; z += 2.6) { const q = (a, b) => [x + a, y([x + a, z + b]) + 0.065, z + b], r = 0.3; s.quad(DARK, q(-r, 0), q(0, r), q(r, 0), q(0, -r)); }
  // The Central Concourse has long dark frames down the middle, and the Midosuji one a checkerboard.
  for (let z = -35; z < 45; z += 8.1) { for (const e of [-1, 1]) { lay(DARK, -20.5 + e * 4.6 - 0.35, z, -20.5 + e * 4.6 + 0.35, z + 7.3, 0.065); lay(DARK, -20.5 + e * 2.6 - 0.12, z + 1.4, -20.5 + e * 2.6 + 0.12, z + 5.9, 0.065); } for (const a of [0, 6.6]) lay(DARK, -24.75, z + a, -16.25, z + a + 0.7, 0.065); for (const a of [1.4, 5.66]) lay(DARK, -23, z + a, -18, z + a + 0.24, 0.065); }
  for (let i = 0; i < 9; i++) for (let j = 0; j < 64; j++) if ((i + j) % 2) lay(DARK, 118.15 + i * 1.2, -35.6 + j * 1.2, 119.35 + i * 1.2, -34.4 + j * 1.2, 0.065);
  // Yellow strips with bumps, which people who can't see follow.
  const guide = (x0, z0, x1, z1) => lay(GUIDE, x0, z0, x1, z1, 0.08);
  guide(-14.6, -45.5, -14.2, 52.7); guide(-88, 52.3, 118.4, 52.7); guide(118.2, -44, 118.5, 52.7); guide(-14.4, -40.3, 131, -39.9); guide(130.8, -53, 131.2, -39.9); guide(118.4, 47.4, 118.7, 48.6); guide(-36, 10.8, -14.4, 11.2); guide(112, 2.8, 118.4, 3.2);

  // ---- Ceilings ----
  for (const [x0, z0, x1, z1, h] of HALLS) {
    const m = h === HIGH ? VAULT : TILE; under(m, x0, z0, x1, z1, h);
    for (let x = x0 + 1.2; x < x1; x += 1.2) under(BASE, x - 0.02, z0, x + 0.02, z1, h - 0.01); for (let z = z0 + 1.2; z < z1; z += 1.2) under(BASE, x0, z - 0.02, x1, z + 0.02, h - 0.01);
    const nx = max(1, Math.round((x1 - x0) / 3.6)), nz = max(1, Math.round((z1 - z0) / 3.6)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) lamp(x0 + ((x1 - x0) * (i + 0.5)) / nx, z0 + ((z1 - z0) * (j + 0.5)) / nz, h);
  }
  { // The long white vault: it rises from two lit edges to a row of light panels in the middle.
    const [x0, z0, x1, z1] = BAYS[0], mid = (x0 + x1) / 2, n = 7, half = (x1 - x0) / 2 - 0.5, [a, b] = CURVE, arc = (e, t) => [mid + e * (half - (half - 0.9) * t), a + (b - a) * sin((t * Math.PI) / 2)];
    for (const e of [-1, 1]) {
      for (let k = 0; k < n; k++) { const p = arc(e, k / n), q = arc(e, (k + 1) / n), f = [[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]]; s.quad(VAULT, ...(e < 0 ? f : f.reverse())); }
      for (let k = 1; k < 3 * n; k++) { const [x, h] = arc(e, k / (3 * n)); under(STEEL, x - 0.03, z0, x + 0.03, z1, h - 0.03); }
      const edge = mid + e * (half + 0.5), l = e < 0 ? side([edge, z1], [edge, z0]) : side([edge, z0], [edge, z1]); pane(s, TRIM, l, 0, l.l, LOW, a - 0.12, 0); pane(s, LAMP, l, 0, l.l, a - 0.12, a + 0.02, 0.02); under(LAMP, min(edge, edge - e * 0.5), z0, max(edge, edge - e * 0.5), z1, a);
    }
    for (let z = z0; z < z1 - 1; z += 4.1) { under(LAMP, mid - 0.9, z + 0.15, mid + 0.9, z + 3.1, b); under(TILE, mid - 0.9, z + 3.1, mid + 0.9, z + 4.25, b); lamp(mid, z + 3.68, b, 0.3); }
    for (const [z, w] of [[z0, side([x0, z0], [x1, z0])], [z1, side([x1, z1], [x0, z1])]]) for (let k = 0; k < 2 * n; k++) { const t = (v) => { const e = v < n ? -1 : 1, [x, h] = arc(e, v < n ? v / n : (2 * n - v) / n); return [x, h, z]; }, p = t(k), q = t(k + 1), base = min(HIGH, p[1], q[1]); if (max(p[1], q[1]) > HIGH) { const f = [[p[0], base, z], [q[0], base, z], q, p]; s.quad(VAULT, ...(z === z0 ? f : f.reverse())); } void w; }
  }
  { // Gray slats, with lamps in fours.
    const [x0, z0, x1, z1] = BAYS[1]; under(TILE, x0, z0, x1, z1, HIGH + 0.2); for (let x = x0 + 0.4; x < x1; x += 0.4) under(BASE, x - 0.05, z0, x + 0.05, z1, HIGH + 0.18);
    for (const w of [side([x0, z1], [x0, z0]), side([x1, z0], [x1, z1])]) { pane(s, WALL, w, 0, w.l, LOW, HIGH + 0.2, 0); pane(s, LAMP, w, 0, w.l, HIGH, HIGH + 0.14, 0.02); }
    for (let z = z0 + 3; z < z1; z += 4.6) for (const x of [x0 + 2.4, (x0 + x1) / 2, x1 - 2.4]) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) lamp(x + i * 0.36, z + j * 0.36, HIGH + 0.17, 0.26);
  }
  // Where a low ceiling meets a higher one.
  for (const [a, b, h0, h1] of [[[-36, -36], [-28.4, -36], LOW, HIGH, 1], [[-12.6, -36], [-5, -36], LOW, HIGH, 1], [[-36, 46], [-28.4, 46], LOW, HIGH], [[-12.6, 46], [-5, 46], LOW, HIGH], [[-5, -36.2], [-5, -44], LOW, HIGH], [[114, -36.2], [114, -44], LOW, HIGH], [[-36, 57.5], [-36, 47.5], LOW + 0.3, HIGH], [[-5, 47.5], [-5, 57.5], LOW + 0.3, HIGH], [[112, 57.5], [112, 47.5], LOW + 0.3, HIGH], [[112, 42], [118, 42], LOW, HIGH], [[129, 42], [135, 42], LOW, HIGH], [[112, -36.2], [118, -36.2], LOW, HIGH], [[129, -36.2], [135, -36.2], LOW, HIGH]]) for (const w of [side(a, b), side(b, a)]) { pane(s, WALL, w, 0, w.l, h0, h1 + 0.02, 0.01); pane(s, TRIM, w, 0, w.l, h0, h0 + 0.12, 0.02); }
  // The slab under the tracks, except over the halls. That part goes with the roof, or it would keep the light of the ceilings out.
  for (const r of SOLID) s.quad(CONCRETE, ...up(r, TOP));

  // ---- Walls ----
  const foot = (w, t) => { const p = w.at(t, 0); return y([p[0], p[2]]); };
  const plain = (w, m, h, base = 0.5) => pieces(0, w.l, 4, (a, b) => { const l = min(foot(w, a), foot(w, b)) - 0.1; pane(s, m, w, a, b, l, h, 0); if (base) pane(s, BASE, w, a, b, l, l + base + 0.1, 0.03); });
  /** Shop fronts, shutters, lockers and ticket machines, in a made-up order. */
  const shops = (w, h, seed, only) => {
    plain(w, seed % 2 ? WALL : PEACH, h + 0.05); const n = floor(w.l / 6.4); if (!n) return; const p = w.l / n;
    for (let i = 0; i < n; i++) {
      const a = i * p + 0.55, b = (i + 1) * p - 0.55, l = max(foot(w, a), foot(w, b)) + 0.02, c = only ?? chance(i, seed), top = min(h - 0.5, l + 2.75);
      if (c < 0.6) { // a lit window and an open front under a plain sign
        pane(s, SHOP, w, a, b, l, top, 0.05); pane(s, GLASS, w, a, a + (b - a) * 0.38, l + 0.1, top, 0.07); for (const q of [0.5, 1.1, 1.7]) for (let t = a + (b - a) * 0.42; t < b - 0.5; t += 0.55) pane(s, [BLUE, TRIM, GUIDE, STEEL, WALL][floor(chance(t, q, seed) * 5)], w, t, t + 0.42, l + q, l + q + 0.12 + 0.28 * chance(q, t), 0.08);
        for (const t of [a, a + (b - a) * 0.4, b]) slab(s, STEEL, w, t - 0.05, t + 0.05, l, top, 0.12); slab(s, chance(i, seed, 3) < 0.55 ? SIGN : chance(i, seed, 4) < 0.5 ? WALL : TRIM, w, a - 0.1, b + 0.1, top, top + 0.42, 0.35); pane(s, LAMP, w, a, b, top - 0.07, top - 0.01, 0.13);
      } else if (c < 0.74) { pane(s, STEEL, w, a, b, l, top, 0.05); for (let q = l + 0.15; q < top; q += 0.15) pane(s, STEEL, w, a, b, q, q + 0.03, 0.06); slab(s, STEEL, w, a - 0.1, b + 0.1, top, top + 0.3, 0.25); } // a shutter
      else if (c < 0.87) { slab(s, STEEL, w, a, b, l, l + 2.1, 0.55); for (let t = a; t < b - 0.3; t += 0.45) for (let q = 0; q < 5; q++) pane(s, chance(t, q) < 0.16 ? TRIM : BLUE, w, t + 0.03, t + 0.42, l + 0.12 + q * 0.39, l + 0.46 + q * 0.39, 0.57); } // lockers
      else { slab(s, STEEL, w, a, b, l, top, 0.3); for (let t = a + 0.3; t < b - 0.9; t += 1.15) { pane(s, SIGN, w, t, t + 0.9, l + 0.85, l + 1.75, 0.32); pane(s, LAMP, w, t + 0.12, t + 0.62, l + 1.15, l + 1.6, 0.34); pane(s, GUIDE, w, t + 0.68, t + 0.8, l + 1, l + 1.5, 0.34); } pane(s, SIGN, w, a + 0.1, b - 0.1, top - 0.55, top - 0.1, 0.32); } // ticket machines
    }
  };
  const L = LOW, M = LOW + 0.3, H = HIGH;
  shops(side([-36, 47.5], [-36, 20]), L, 1); shops(side([-36, 2], [-36, -46]), L, 2); shops(side([-5, -36.2], [-5, 47.5]), L, 3); shops(side([-36, -46], [-5, -46]), H, 5, 0.1); shops(side([-5, -44], [113, -44]), L, 7); shops(side([112, -36.2], [-5, -36.2]), L, 9);
  shops(side([-90, 47.5], [-36, 47.5]), M, 11); shops(side([-5, 47.5], [60, 47.5]), M, 13); shops(side([80, 47.5], [112, 47.5]), M, 15); shops(side([42, 57.5], [-81, 57.5]), M, 17, 0.2); shops(side([56, 57.5], [42, 57.5]), M, 18, 0.7);
  shops(side([112, 47.5], [112, 14]), L, 20); shops(side([112, -8], [112, -36.2]), L, 22); shops(side([135, -40], [135, 48.5]), L, 24, 0.3); shops(side([113, -48.5], [124.6, -48.5]), H, 26); plain(side([139.7, -40], [135, -40]), MARBLE, H); plain(side([139.7, -53], [139.7, -40]), MARBLE, H); plain(side([124.6, -48.5], [124.6, -53.2]), MARBLE, H); plain(side([-90, 52.7], [-90, 47.5]), WALL, M);
  // The outside: gray panels over a dark foot, with a pale band along the top.
  for (const [a, b] of [[[-161.3, 52.1], [-90, 52.7]], [[-159.8, -48.7], [-161.3, 52.1]], [[-159.7, -56.2], [-159.8, -48.7]], [[-146.5, -58.6], [-159.7, -56.2]], [[-81, 57.5], [-81, 63.4]], [[42, 59.6], [56, 59.6]], [[56, 59.6], [56, 57.5]], [[137.1, 48.4], [156.2, -40]], [[156.2, -40], [161.3, -63.1]], [[161.3, -63.1], [140.7, -64]], [[140.7, -64], [139.7, -53]], [[135, 48.5], [137.1, 48.4]]]) { const w = side(a, b); plain(w, CONCRETE, TOP, 0.9); pane(s, WALL, w, 0, w.l, 4.3, TOP, 0.12); for (let t = 3; t < w.l - 0.5; t += 3) pane(s, BASE, w, t - 0.03, t + 0.03, 1, TOP, 0.13); }
  // Over each way in: a pale beam, a strip of light and a plain dark sign.
  for (const [a, b, h] of [[[-90, 52.7], [-81, 52.7], M], [[-81, 52.7], [-81, 57.5], M], [[56, 59.3], [112, 59.3], M], [[112, 59.3], [112, 57.5], M], [[112, 57.5], [116.6, 57.5], H], [[116.6, 57.5], [122.7, 48.6], H], [[122.7, 48.6], [135, 48.6], H], [[139.7, -53], [124.6, -53.2], H]]) { const w = side(a, b), i = side(b, a); slab(s, WALL, w, 0, w.l, h, TOP, 0.12); pane(s, LAMP, w, 0, w.l, h + 0.05, h + 0.16, 0.14); pane(s, WALL, i, 0, i.l, h - 0.02, TOP, 0); if (w.l > 6) slab(s, SIGN, w, w.l / 2 - 2.6, w.l / 2 + 2.6, h + 0.45, h + 1.25, 0.3); }
  s.quad(WALL, [112, H, 48.6], [122.7, H, 48.6], [116.6, H, 57.5], [112, H, 57.5]); lay(GRANITE, 112, 48.6, 116.6, 57.5, 0.05); for (const [x, z] of [[114, 51], [114, 55], [117.6, 51]]) lamp(x, z, H, 0.3);

  // ---- Columns ----
  for (const [x, z, w, m] of COLUMNS) {
    const l = y([x, z]) - 0.05, h = [...HALLS, ...BAYS.map((b) => [...b, HIGH + 0.2])].find(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d)?.[4] ?? LOW, r = (k, q) => up(flat(x - k, z - k, x + k, z + k), q), k = w / 2;
    s.skin(BASE, [r(k + 0.08, l), r(k + 0.08, l + 0.62)]); s.skin(m, [r(k, l + 0.6), r(k, h - 0.75)], { cap: false }); s.skin(m === PEACH ? STEEL : LAMP, [r(k, h - 0.75), r(k + 0.34, h)], { cap: false }); s.skin(BASE, [r(k + 0.03, h - 0.82), r(k + 0.03, h - 0.72)], { cap: false });
    for (const v of [side([x - k, z + k], [x + k, z + k]), side([x + k, z - k], [x - k, z - k])]) { pane(s, LAMP, v, k - 0.12, k + 0.12, l + 2.05, l + 2.4, 0.06); if (chance(x, z) < 0.45) pane(s, SIGN, v, 0.25, w - 0.25, l + 0.95, l + 1.9, 0.04); }
  }
  // ---- Ticket gates, with a blank board over them and stairs up to the platforms behind ----
  const gates = (n, at, long, turn, blue) => { for (let i = 0; i <= n; i++) { const t = i / n, [x, z] = at(t), l = y([x, z]), [a, b] = turn ? [0.13, long / 2] : [long / 2, 0.13]; s.skin(STEEL, [up(flat(x - a, z - b, x + a, z + b), l), up(flat(x - a, z - b, x + a, z + b), l + 1.02)]); const [c, d] = turn ? [0.14, long / 2 + 0.01] : [long / 2 + 0.01, 0.14]; for (const e of [-1, 1]) { const q = turn ? flat(x - c, z + e * (d - 0.15) - 0.17, x + c, z + e * (d - 0.15) + 0.17) : flat(x + e * (c - 0.15) - 0.17, z - d, x + e * (c - 0.15) + 0.17, z + d); s.skin(i % 5 === 2 ? SIGN : BLUE, [up(q, l + 0.25), up(q, l + 1.04)]); } } };
  gates(13, (t) => [-37.2, 2.4 + t * 17.2], 1.6, false); gates(16, (t) => [111.2, -7.6 + t * 21.2], 1.6, false); gates(14, (t) => [60.4 + t * 19.2, 46.2], 1.6, true);
  const board = (a, b, y0, y1, seed) => { for (const w of [side(a, b), side(b, a)]) { slab(s, SIGN, w, 0, w.l, y0, y1, 0.09); for (let i = 0; i < floor(w.l / 2.6); i++) for (let j = 0; j < 3; j++) { const t = i * 2.6 + 0.3, q = y0 + 0.12 + j * ((y1 - y0 - 0.2) / 3); pane(s, chance(i, j, seed) < 0.3 ? GUIDE : LAMP, w, t, t + 0.4, q, q + 0.09, 0.1); pane(s, LAMP, w, t + 0.6, t + 1.1 + 0.8 * chance(j, i), q, q + 0.09, 0.1); } } };
  board([-36.6, 4], [-36.6, 18], 2.75, 3.5, 1); board([111.6, -6], [111.6, 12], 2.75, 3.5, 2); board([62, 46.8], [78, 46.8], 2.8, 3.5, 3);
  const stairs = (x0, x1, z0, z1) => { const l = y([x1, (z0 + z1) / 2]); for (let i = 0; i < 12; i++) { const a = x1 + ((x0 - x1) * i) / 12, h = l + 0.17 + i * 0.27; s.quad(GRANITE, [a, h, z1], [a, h, z0], [x0, h, z0], [x0, h, z1]); s.quad(BASE, [a, h - 0.27, z1], [a, h - 0.27, z0], [a, h, z0], [a, h, z1]); } };
  shops(side([-50, 20], [-50, 2]), L, 31, 0.1); plain(side([-50, 2], [-36, 2]), PEACH, L); plain(side([-36, 20], [-50, 20]), PEACH, L); stairs(-49.8, -44, 4, 9); for (const z of [3.9, 9]) escalator(s, y, -49.8, -43.5, z + (z > 5 ? 2 : 6.6));
  shops(side([96, 14], [96, -8]), L, 33, 0.1); plain(side([96, -8], [112, -8]), MARBLE, L); plain(side([112, 14], [96, 14]), MARBLE, L); stairs(96.2, 102, -6, 0); for (const z of [4, 8.4]) escalator(s, y, 96.2, 102.4, z);
  shops(side([60, 36], [80, 36]), L, 35, 0.9); plain(side([60, 47.5], [60, 36]), PEACH, L); plain(side([80, 36], [80, 47.5]), PEACH, L);

  // ---- Hanging signs, blank ----
  const hung = (x, z, w, across, m = SIGN, q = 2.75) => { const [a, b] = across ? [[x - w / 2, z], [x + w / 2, z]] : [[x, z - w / 2], [x, z + w / 2]]; for (const v of [side(a, b), side(b, a)]) { slab(s, m, v, 0, v.l, q, q + 0.48, 0.1); pane(s, m === SIGN ? LAMP : SIGN, v, 0.3, 0.62, q + 0.09, q + 0.39, 0.11); pane(s, m === SIGN ? GUIDE : SIGN, v, 0.8, 0.8 + v.l * 0.4, q + 0.2, q + 0.28, 0.11); } for (const t of [0.15, 0.85]) s.bar(STEEL, [a[0] + (b[0] - a[0]) * t, q + 0.45, a[1] + (b[1] - a[1]) * t], [a[0] + (b[0] - a[0]) * t, LOW + 0.7, a[1] + (b[1] - a[1]) * t], 0.05); };
  for (const z of [-26, -2, 26]) hung(-20.5, z, 6.4, true); for (const z of [-20, 8, 32]) hung(123.5, z, 6, true); hung(-20.5, 49, 5, true, GUIDE, 3); hung(-20.5, -39, 5, true, GUIDE, 3); hung(123.5, 44.5, 5, true, GUIDE, 3); hung(128, -44, 5, true, GUIDE, 3); for (const x of [-60, 15, 45, 90]) hung(x, 52.5, 4, false, SIGN, 2.7); for (const x of [25, 60, 92]) hung(x, -40.1, 3.6, false, SIGN, 2.6);
  // Two square pillars with maps of the station, left plain.
  for (const z of [-15.5, 16]) { const x = -20.5, l = y([x, z]); s.skin(STEEL, [up(flat(x - 0.9, z - 0.9, x + 0.9, z + 0.9), l), up(flat(x - 0.9, z - 0.9, x + 0.9, z + 0.9), l + 2.5)]); for (const [a, b] of [[[x - 0.9, z + 0.9], [x + 0.9, z + 0.9]], [[x + 0.9, z - 0.9], [x - 0.9, z - 0.9]], [[x + 0.9, z + 0.9], [x + 0.9, z - 0.9]], [[x - 0.9, z - 0.9], [x - 0.9, z + 0.9]]]) { const v = side(a, b); pane(s, WALL, v, 0.12, 1.68, l + 0.7, l + 2.08, 0.03); for (const [a, b, q, m] of [[0.3, 1.5, 1.86, BLUE], [0.3, 1.1, 1.62, GUIDE], [0.6, 1.5, 1.38, TRIM], [0.3, 1.3, 1.14, STEEL], [0.3, 0.8, 0.9, BLUE]]) pane(s, m, v, a, b, l + q, l + q + 0.07, 0.04); pane(s, SIGN, v, 0, 1.8, l + 2.15, l + 2.5, 0.03); } }
  void abs;
}
/** A steel wedge with a glowing side, going up toward the west. */
function escalator(s, y, x0, x1, z) {
  const l = y([x1, z]), h = 3.4, w = 0.75, p = (x, q, e) => [x, q, z + e * w];
  s.quad(SIGN, p(x1, l + 0.1, 1), p(x1, l + 0.1, -1), p(x0, l + h, -1), p(x0, l + h, 1));
  for (const e of [-1, 1]) { const f = [p(x0, l, e), p(x1, l, e), p(x1, l + 0.95, e), p(x0, l + h + 0.2, e)]; s.quad(LAMP, ...(e > 0 ? f : f.reverse())); const g = [p(x0, l, e * 0.86), p(x1, l, e * 0.86), p(x1, l + 0.95, e * 0.86), p(x0, l + h + 0.2, e * 0.86)]; s.quad(GLASS, ...(e > 0 ? g.reverse() : g)); s.bar(STEEL, p(x1 + 0.3, l + 1, e), p(x0, l + h + 0.25, e), 0.16, 0.1); }
}

// The Temple of Apollo in Ortigia, as the ruin stands today:
//   node site/scripts/art/syracuse-apollo.mjs .cache/syracuse/apollo.glb
//   node site/scripts/art/syracuse-apollo.mjs --pits     prints the cut for `pits` in place.json
// Positions of the steps, the column stumps, the wall and the garden, and the heights of the garden, the steps and the wall, are from the ruin lines of the Regione Siciliana's 1:2,000 survey (CC BY 4.0). The outline of the site is OpenStreetMap's way 1163414978.
// The sizes of the stylobate, the columns (7.98 m) and the architrave (2.15 m) are from https://www.worldhistory.org/article/777/sicilian-temples-greek-metrology/.
// Estimated from photos on Wikimedia Commons: the height of each stump, the taller end of the wall with its window (about 13.4 m above the sea), the broken blocks and the low walls in the garden.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { glb, shape } from "./tools.mjs";

const { PI, cos, sin, max, min } = Math;
/** The model's spot, and how high above the sea the map's own ground is there. All heights below are above the sea. */
const SPOT = [37.063992, 15.293005], FOOT = 3.5, GARDEN = 1.45, TOP = 3.25;
/** The temple's middle, in meters east and north of the spot, and how far its long axis turns clockwise from east. */
const MIDDLE = [4, -9.9], TURN = (4.2 * PI) / 180;
const STONE = "stone #b9ab8f", PALE = "stone #c7baa0", DARK = "stone #a09378", WALL = "ashlar #bfae8c", RUBBLE = "stone #b5a68a", EARTH = "stone #a89a70";
/** The garden's edge, along the retaining walls and the railing above them, as [east, north]. */
const EDGE = [[-34.6, -16], [-33.3, -20.2], [-29.1, -23.7], [-22.9, -25.5], [0.1, -27.4], [6.6, -27.7], [11.7, -26.6], [29.4, -25.1], [37, -24], [36.1, 3.2], [28.9, 2.6], [30.4, 16.4], [-11.6, 31.4], [-18, 33.2], [-23.4, 31.6], [-26.4, 28.1], [-32.9, 7.7]];

const HALF = [27.68, 10.785], RISE = (TOP - GARDEN) / 4;
/** The height of the earth between the steps, at spots along the temple and across it: up to the feet of the columns in the east, lower in the west and north. */
const FLOOR = { "-27.5,-9.8": 2.55, "-27.5,0": 2.4, "-27.5,10": 2.25, "-18,-9.8": 2.9, "-18,0": 2.6, "-18,10": 2.3, "0,-9.8": 3.12, "0,0": 2.75, "0,10": 2.35, "14,-9.8": 3.15, "14,0": 3, "14,10": 2.5, "27,-9.8": 3.18, "27,0": 3.1, "27,10": 2.55 };
const LONG = [-27.5, -18, 0, 14, 27], WIDE = [-9.8, 0, 10];

if (process.argv.includes("--pits")) {
  const place = ([e, n], ...up) => [SPOT[0] + n / 111320, SPOT[1] + e / (111320 * cos((37.07 * PI) / 180))].map((v) => Math.round(v * 1e7) / 1e7).concat(up);
  const spot = (u, v, up) => place([MIDDLE[0] + u * cos(TURN) + v * sin(TURN), MIDDLE[1] - u * sin(TURN) + v * cos(TURN)], Math.round(up * 100) / 100);
  /** What people walk on in the temple: a little under the earth between the steps, and a slope under the steps on every side. It comes before the garden, because the first piece at a spot counts. */
  const platform = () => {
    // Three rings of the same corners: the earth, the edge of the top step, and the foot of the lowest one. The north and the west have lost their upper steps.
    const m = LONG.length + 2, k = WIDE.length + 2, OUT = 1, us = [-HALF[0] - OUT, -HALF[0], ...LONG, HALF[0], HALF[0] + OUT], vs = [-HALF[1] - OUT, -HALF[1], ...WIDE, HALF[1], HALF[1] + OUT];
    const height = (i, j) => {
      // The northwestern corner is gone down to the garden.
      if (!i || !j || i === m + 1 || j === k + 1 || (i === 1 && j >= k - 1)) return GARDEN;
      // The northeastern corner has only its two lowest steps.
      if (i === m && j >= k - 1) return 1.95;
      const u = LONG[min(max(i - 2, 0), LONG.length - 1)], v = WIDE[min(max(j - 2, 0), WIDE.length - 1)], earth = FLOOR[`${u},${v}`] - 0.06;
      return i === 1 || j === k ? min(earth, 2.15) : i === m || j === 1 ? min(earth, 2.72) : earth;
    };
    const p = (i, j) => spot(us[i], vs[j], height(i, j)), pieces = [];
    for (let i = 0; i <= m; i++) for (let j = 0; j <= k; j++) pieces.push([p(i, j), p(i + 1, j), p(i + 1, j + 1)], [p(i, j), p(i + 1, j + 1), p(i, j + 1)]);
    return pieces;
  };
  console.log(JSON.stringify({ name: "Temple of Apollo", edge: EDGE.map((p) => place(p)), floor: [...platform(), EDGE.map((p) => place(p, GARDEN))] }));
  process.exit();
}

const s = shape();
/** From along the temple (east), across it (north) and up, to the model's own corners. */
const at = (u, v, up) => [MIDDLE[0] + u * cos(TURN) + v * sin(TURN), up - FOOT, -(MIDDLE[1] - u * sin(TURN) + v * cos(TURN))];
/** The same small unevenness every time the script runs. */
let seed = 7;
const rough = (k = 1) => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647 - 0.5) * 2 * k; };
const block = (m, u0, u1, v0, v1, low, high, wear = 0) => s.skin(m, [low, high].map((up, i) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => at(u + (i ? rough(wear) : 0), v + (i ? rough(wear) : 0), up + (i ? rough(wear) : 0)))));
/** A block that lies loose, turned by any angle. */
const loose = (m, u, v, long, wide, low, high, turn) => { const c = cos(turn), d = sin(turn); s.skin(m, [low, high].map((up, i) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const a = (x * long) / 2 - rough(0.12), b = (y * wide) / 2 - rough(0.12); return at(u + a * c - b * d, v + a * d + b * c, up + (i ? rough(0.12) : 0)); }))); };

// The stepped base. It is whole along the south and the east. The north and west sides are broken off lower down.
/** One long course cut into blocks, so the joints and the worn edge show. */
const course = (m, u0, u1, v0, v1, low, high, wear, long = 2.2) => { const n = Math.round((u1 - u0) / long); for (let i = 0; i < n; i++) block(m, u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n - 0.03, v0, v1, low, high - Math.abs(rough(wear)), wear / 2); };
const across = (m, v0, v1, u0, u1, low, high, wear, long = 2.2) => { const n = Math.round((v1 - v0) / long); for (let i = 0; i < n; i++) block(m, u0, u1, v0 + ((v1 - v0) * i) / n, v0 + ((v1 - v0) * (i + 1)) / n - 0.03, low, high - Math.abs(rough(wear)), wear / 2); };
for (let k = 0; k < 4; k++) {
  const out = (3 - k) * 0.33, low = k ? GARDEN + k * RISE - 0.05 : GARDEN - 0.6, high = GARDEN + (k + 1) * RISE, back = k === 3 ? 2.35 : 1.4;
  // South side. The top course is gone at the western corner.
  course(k % 2 ? STONE : PALE, k === 3 ? -23.2 : -HALF[0] - out, HALF[0] + out, -HALF[1] - out, -HALF[1] - out + back, low, high, 0.05);
  // East front.
  across(k % 2 ? PALE : STONE, -HALF[1] - out + back, k === 3 ? 4.2 : HALF[1] + out - (k === 2 ? 3 : 0), HALF[0] + out - back, HALF[0] + out, low, high, 0.06);
  // The north side has lost its top step, and the one below it is broken in places.
  if (k < 2) course(k % 2 ? DARK : STONE, -HALF[0] - out + 1, HALF[0] + out - back, HALF[1] + out - 1.7, HALF[1] + out, low, high, 0.12, 2.6);
  else if (k === 2) for (const [a, b] of [[-17, -11], [2, 6], [9.5, 13], [15, 25]]) course(DARK, a, b, HALF[1] - 1.9, HALF[1] + 0.3, low, high, 0.14, 2);
  // The west end.
  if (k < 2) across(k % 2 ? STONE : DARK, -HALF[1] - out + back, HALF[1] + out - 1.7, -HALF[0] - out, -HALF[0] - out + 1.6, low, high, 0.14, 2.4);
}
// Earth and grass between the steps.
{
  const us = LONG, vs = WIDE, p = (u, v) => at(u, v, FLOOR[`${u},${v}`]);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) s.quad(EARTH, p(us[i], vs[j]), p(us[i + 1], vs[j]), p(us[i + 1], vs[j + 1]), p(us[i], vs[j + 1]));
}

/** Columns have 16 flat sides with a sharp edge between, 3.33 m apart along the side. A broken one ends in a slant. */
const shaft = (u, v, r, low, high, { taper = 0.8, broken = 0, sides = 16, lean = rough(PI) } = {}) => {
  const ring = (up, k, slant = 0) => Array.from({ length: sides * 2 }, (_, i) => { const a = (i / (sides * 2)) * 2 * PI, q = r * k * (i % 2 ? 0.955 : 1) * (slant ? 1 - Math.abs(rough(0.07)) : 1); return at(u + q * cos(a), v + q * sin(a), up + slant * cos(a - lean) + (slant ? rough(0.1) : 0)); });
  const whole = 7.1, to = (h) => 1 - (1 - taper) * ((h - low) / whole) ** 1.25, mid = (low + high) / 2;
  s.skin(STONE, broken ? [ring(low, 1), ring(mid, to(mid)), ring(high, to(high), broken)] : [ring(low, 1), ring(low + 2.4, to(low + 2.4)), ring(low + 4.8, to(low + 4.8)), ring(high, taper)]);
};
/** The grid of the columns, from the corner in the southeast, matched to the stumps in the survey. */
const line = (k) => 27.02 - 3.33 * k, SOUTH = -9.62, R = 0.94;
// The south side: from the second standing column to the west, how much is left of each shaft in meters.
const LEFT = [[1, 2.4], [4, 0.9], [5, 1.5], [6, 2.35], [7, 3.1], [8, 2.2], [9, 4.1], [10, 2.5], [11, 4], [12, 3.6], [13, 3.1]];
for (const [k, h] of LEFT) shaft(line(k), SOUTH, R, TOP, TOP + h, { broken: 0.12 + 0.05 * (k % 4) });
// Two monolithic columns still carry their wide capitals and a piece of the architrave. 7.98 m up to the top of the capital.
const PAIR = [line(2), line(3)], CAPITAL = TOP + 7.98;
for (const u of PAIR) {
  shaft(u, SOUTH, 0.98, TOP, CAPITAL - 1.05, { taper: 0.8 });
  const ring = (r, up, n = 32) => Array.from({ length: n }, (_, i) => at(u + r * cos((i / n) * 2 * PI), SOUTH + r * sin((i / n) * 2 * PI), up));
  s.skin(PALE, [ring(0.79, CAPITAL - 1.06), ring(0.95, CAPITAL - 0.98), ring(1.24, CAPITAL - 0.78), ring(1.4, CAPITAL - 0.56), ring(1.38, CAPITAL - 0.48)]);
  s.skin(PALE, [[1.42, CAPITAL - 0.5], [1.42, CAPITAL]].map(([r, up], i) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => at(u + x * r - (i ? rough(0.06) : 0), SOUTH + y * r - (i ? rough(0.06) : 0), up))), { base: true });
}
// The architrave: a high outer beam over the middle of both, and a low worn beam behind it.
{
  const [east, west] = PAIR, beam = (m, u0, u1, v0, v1, low, high) => s.skin(m, [[[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => at(u, v, low)), [[u0 + 0.12, v0 + 0.05], [u1 - 0.3, v0 + 0.05], [u1 - 0.3, v1 - 0.05], [u0 + 0.12, v1 - 0.05]].map(([u, v], i) => at(u, v, high - (i === 1 || i === 2 ? 0.35 : 0)))], { base: true });
  beam(STONE, west - 0.35, east + 0.45, SOUTH - 0.95, SOUTH + 0.1, CAPITAL, CAPITAL + 1.95);
  beam(DARK, west - 0.8, east + 0.1, SOUTH + 0.12, SOUTH + 0.95, CAPITAL, CAPITAL + 0.75);
}
// The east front and the second row behind it. The northern columns are gone.
for (const [u, v, h] of [[line(0), SOUTH, 2.1], [line(0), -5.9, 2.3], [line(0), -2.07, 2.45], [line(0), 2.07, 1.9], [20.9, -2.07, 2.6], [20.9, 2.07, 2.9], [20.9, -5.9, 1.1]]) shaft(u, v, 1.02, TOP - 0.1, TOP + h, { broken: 0.2 });

// The south wall of the cella: large blocks in level courses, with a taller eastern end from its time as a church, which has a pointed window.
const V = [-5.95, -4.85], H = 0.545, BASE = TOP - 0.15;
/** One course of the wall, in blocks. The face is a little uneven, and a solid core behind the joints keeps the light out. */
const lay = (m, u0, u1, low, high, wear = 0.02) => { block(m, u0 + 0.05, u1 - 0.07, V[0] + 0.07, V[1] - 0.07, low, min(high + 0.02, 13.3)); const n = max(1, Math.round((u1 - u0) / 1.35)); for (let i = 0; i < n; i++) { const out = rough(0.025); block(m, u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n - 0.02, V[0] + out, V[1] + out, low, high, wear); } };
const WEST = -20.1, EAST = 9.5, TALL = 0.6, WINDOW = [5, 6.35, 7, 10.9];
for (let k = 0; ; k++) {
  const low = BASE + k * H, high = low + H - 0.015;
  if (low > 13.3) break;
  // From the west: a low base, a half-high end, the main wall about 10.2 m above the sea, and the taller end.
  const from = low < 4.3 ? WEST : low < 6.4 ? -16.6 : low < 9.8 ? -14.2 + rough(0.4) : TALL + max(0, (low - 9.8) * 0.45), to = EAST - max(0, low - 9) * 0.1 + (k % 2 ? 0 : -0.12);
  const upper = low > 9.7, m = upper ? RUBBLE : k % 3 === 1 ? PALE : WALL;
  if (upper && high > 13.4) break;
  const [a, b, sill, head] = WINDOW;
  if (high > sill && low < head) {
    lay(m, from, a, low, high); lay(m, b, to, low, high);
  } else lay(m, from, to, low, high, upper ? 0.05 : 0.02);
}
// The top of the window: two curves that meet in a point.
{
  const [a, b, , head] = WINDOW, half = (b - a) / 2, foot = 9.55, over = BASE + Math.ceil((head - BASE) / H) * H, N = 6, curve = (i) => { const t = i / N; return [half * (1 - Math.sqrt(1 - t * t * 0.96) * 1.02 + 0.02) , foot + (head - foot) * t]; };
  for (const side of [0, 1]) for (let i = 0; i <= N; i++) {
    const [x0, y0] = curve(i), [x1, y1] = i < N ? curve(i + 1) : [half, over], [u0, u1, edge] = side ? [b - x0, b - x1, b] : [a + x0, a + x1, a], face = (v) => [at(edge, v, y0), at(u0, v, y0), at(u1, v, y1), at(edge, v, y1)], [p, q] = [face(V[0] - 0.02), face(V[1] + 0.02)];
    s.quad(PALE, ...(side ? [...p].reverse() : p)); s.quad(PALE, ...(side ? q : [...q].reverse()));
    s.quad(PALE, ...(side ? [p[1], p[2], q[2], q[1]] : [q[1], q[2], p[2], p[1]]));
  }
}
// A cut back frame around the window, on the side that faces the garden.
for (const u of [WINDOW[0] - 0.12, WINDOW[1] + 0.12]) block(PALE, u - 0.12, u + 0.12, V[1] - 0.05, V[1] + 0.05, WINDOW[2], 9.7);
// Beam holes in the main wall, drawn as small dark squares.
for (let u = -12.5; u < 4; u += 1.45) for (const v of [V[0] - 0.045, V[1] + 0.02]) block("stone #6f6550", u, u + 0.24, v, v + 0.03, 6.75, 7);
// The low foundations of the cella's north wall, of the inner rows of columns and of the cross walls.
for (const [u0, u1, v0, v1, h] of [[-15, -9, 4.9, 6, 0.3], [-3, 5, 4.9, 6, 0.4], [11, 14, 3.4, 6, 0.45], [-22, -20.4, -4.9, 1.5, 0.5], [9.8, 10.9, -4.7, 1, 0.45]]) { const n = Math.round((max(u1 - u0, v1 - v0)) / 1.6), wide = u1 - u0 > v1 - v0; for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n - 0.03, low = 2.2; block(DARK, wide ? u0 + (u1 - u0) * a : u0, wide ? u0 + (u1 - u0) * b : u1, wide ? v0 : v0 + (v1 - v0) * a, wide ? v1 : v0 + (v1 - v0) * b, low, 3 + h - Math.abs(rough(0.25)), 0.08); } }
for (const u of [-14, -10.5, -7, -3.5, 0, 3.5, 7]) for (const v of [-1.9, 1.9]) if ((u + v * 3) % 2) loose(DARK, u, v, 1.5, 1.2, 2.3, 3.05, rough(0.3));
// Fallen blocks. One large corner stone lies tipped by the western steps, and a heap of drums lies in the porch.
for (const [u, v, l, w, h, t] of [[-24.5, -7.2, 1.7, 1.3, 1.1, 0.6], [-26, -4.5, 0.9, 0.7, 0.6, 1.1], [-22.8, -6.4, 1, 0.6, 0.4, 0.2], [24, -1.4, 1.7, 1.5, 1.2, 0.5], [24.4, 0.9, 1.5, 1.3, 1, 1.2], [23.4, -4, 1.6, 1.4, 1.1, 0.2], [17, -3.2, 1.5, 1.2, 0.8, 0.9], [15.4, 2.4, 1.4, 1, 0.6, 0.4], [18, 3.6, 1.2, 0.9, 0.7, 1.3]]) loose(DARK, u, v, l, w, TOP - 0.5, TOP - 0.25 + h, t);

// The lawn, a little above the cut's own floor. The map has no green there.
EDGE.forEach((p, i) => { const q = EDGE[(i + 1) % EDGE.length], to = ([e, n]) => [e, GARDEN + 0.08 - FOOT, -n]; s.tri("paint #82914f", to([0, -3]), to(p), to(q)); });

// Low walls in the western garden, in the garden's own meters (east, north), from the survey.
const wall = (a, b, wide, high) => { const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(long / 1.4), side = [-(b[1] - a[1]) / long, (b[0] - a[0]) / long]; for (let i = 0; i < n; i++) { if (i % 7 === 5) continue; const p = [i / n, (i + 0.94) / n].map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]), h = high - Math.abs(rough(0.25)); s.skin(i % 2 ? STONE : DARK, [GARDEN - 0.4, h].map((up) => [[p[0], -1], [p[1], -1], [p[1], 1], [p[0], 1]].map(([q, k]) => [q[0] + (side[0] * k * wide) / 2, up - FOOT, -(q[1] + (side[1] * k * wide) / 2)]))); } };
wall([-31.1, 7.1], [-23.4, 6.2], 1.1, 2.6); wall([-31.4, -2.5], [-30.8, 6.6], 1, 2.45); wall([-31.4, -2.9], [-25.4, -3.7], 1, 2.55); wall([-23, 7], [-20.3, 30.5], 1.1, 2.6); wall([-18.6, 10.7], [-17.8, 18.4], 1, 2.5); wall([-17.4, 24], [-16.8, 30.5], 0.9, 2.5); wall([-30, -4], [-30.5, -20], 0.7, 1.9);

const out = process.argv[2];
if (!out) throw new Error("Say where to save the model, such as .cache/syracuse/apollo.glb");
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, glb(s));

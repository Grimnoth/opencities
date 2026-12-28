// The administration center at the gate of the steelworks in Nowa Huta, Kraków: buildings Z (north) and S (south), alike but turned half around, each around a courtyard with four domes, and the stone gate next to each.
// Architects: Janusz Ballenstedt, with Janusz and Marta Ingarden, built 1952–1956. Plans, roofs, domes and gates are measured in GUGiK's open LoD2 and surface models (0.5 m).
// Windows, ledges, parapets, the entrance and colors were counted and measured in open photos on Wikimedia Commons, scaled by the width of the front. The back wing, which no open photo shows, is guessed from the other sides.
//   node site/scripts/art/steelworks-gate.mjs <north|south> out.glb
import { writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { parts } from "./krakow-parts.mjs";
import { groundAt } from "./lod2.mjs";

const { min, max, abs, PI, cos, sin, round } = Math, [part = "north", file = "steelworks-gate.glb"] = process.argv.slice(2), NORTH = part === "north";
// The middle of each building, on Poland's grid.
const [E, N] = NORTH ? [576311.09, 246399.22] : [576323.77, 246237.6], [LON, LAT] = fromGrid(E, N); if (file === "--at") { console.log(`${LAT.toFixed(6)}, ${LON.toFixed(6)}`); process.exit(); }
const TURN = (3.95 * PI) / 180, SIGN = NORTH ? 1 : -1, GROUND = 226, ZERO = groundAt("pl/krakow")(E, N);
/** A spot on Poland's grid, in meters along the building. */
const local = (e, n) => { const x = e - E, y = n - N, c = cos(TURN), k = sin(TURN); return [SIGN * (x * c + y * k), SIGN * (y * c - x * k)]; };

const g = parts(), { s, xyz } = g, LOW = -1.6;
const WALL = "plaster #786a54", TOP = "plaster #a2906d", PALE = "stone #b3a27f", STONE = "stone #62584b", LEDGE = "stone #6e6252", CAP = "stone #4a433b", ROOF = "asphalt #69493f", GLASS = "glass #49545c", SASH = "paint #5b4a40", DARK = "paint #2c2a28", IRON = "metal #3b3a38", DOME = "stone #9b8f73", SEAM = "stone #6f664f", GATE = "stone #6f665b", GATE2 = "stone #82796c", STEP = "stone #7e776c";
const spread = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);
const mould = (m, f, a, b, y, tall, out) => g.mould(m, f, a, b, [[0, y - tall], [out * 0.35, y - tall * 0.7], [out * 0.45, y - tall * 0.35], [out, y - tall * 0.25], [out, y], [0, y + 0.06]]);

/** A window with a dark wooden cross behind a stone frame. */
function win(f, u, w, y0, y1, { trim = 0.2, deep = 0.24, side = STONE, lights = 2 } = {}) {
  if (trim) { const d = 0.07, o = trim; for (const e of [-1, 1]) { const a = u + (e * w) / 2, b = a + e * o; g.block(STONE, f, min(a, b), max(a, b), y0 - 0.1, y1 + o, 0, d); } g.pane(STONE, f, u - w / 2, u + w / 2, y1, y1 + o, d); g.block(STONE, f, u - w / 2 - o - 0.06, u + w / 2 + o + 0.06, y0 - 0.16, y0, 0, 0.16); }
  return { u0: u - w / 2, u1: u + w / 2, y0, y1, deep, side, fill: (_, d) => { g.pane(GLASS, f, u - w / 2, u + w / 2, y0, y1, d); const t = 0.08, q = d + 0.04; for (let i = 0; i <= lights; i++) { const c = u - w / 2 + t / 2 + ((w - t) * i) / lights; g.pane(SASH, f, c - t / 2, c + t / 2, y0, y1, q); } const m = y0 + (y1 - y0) * 0.68; for (const y of [y0 + t / 2, m, y1 - t / 2]) g.pane(SASH, f, u - w / 2, u + w / 2, y - t / 2, y + t / 2, q); } };
}
/** A short stone railing before a tall window. */
function rail(f, a, b, y, d, tall = 0.85) { g.block(LEDGE, f, a, b, y + tall - 0.14, y + tall, d - 0.2, d); g.block(LEDGE, f, a, b, y, y + 0.1, d - 0.2, d); const n = max(3, round((b - a) / 0.3)); for (let i = 0; i <= n; i++) { const c = a + 0.07 + ((b - a - 0.14) * i) / n; g.block(LEDGE, f, c - 0.065, c + 0.065, y + 0.1, y + tall - 0.14, d - 0.16, d - 0.04); } }
const crown = (f, u, w, y) => { g.block(STONE, f, u - w / 2, u + w / 2, y - 0.5, y - 0.18, 0, 0.12); g.block(LEDGE, f, u - w / 2 - 0.16, u + w / 2 + 0.16, y - 0.18, y, 0, 0.34); };

// Heights above the square, in meters.
const BASE = 2.1, FLOORS = [[3.85, 5.5, 1.28], [7.25, 9.9, 1.36], [11.4, 13.1, 1.26]], CORNICE = 14.6, ATTIC = [14.72, 16.65], BAND = 17.1, EDGE = 21;
/** The plastered floors: a column of windows in every bay. `grand` has one wide column, with a balcony and a crown. */
function floors(f, spots, { grand, skip = () => false, extra = [] } = {}) {
  const holes = [...extra]; for (const u of spots) FLOORS.forEach(([a, b, w], i) => { if (skip(u, i)) return; if (grand && i === 1) { holes.push(win(f, u, 1.75, a, b, { lights: 3 })); crown(f, u, 2.3, b + 0.75); rail(f, u - 1.1, u + 1.1, a - 0.1, 0.32); } else holes.push(win(f, u, w, a, b)); }); return holes;
}
/** The pale top floor: two windows a bay between flat pillars. */
function attic(f, a, b, n) {
  const step = (b - a) / n; g.wall(TOP, f, a, b, CORNICE, BAND, 0, spread(a, b, n * 2).map((u) => win(f, u, 0.78, ATTIC[0] + 0.05, ATTIC[1], { trim: 0, side: TOP, lights: 1, deep: 0.3 })));
  for (let i = 0; i < n; i++) g.block(PALE, f, a + (i + 0.5) * step - 0.36, a + (i + 0.5) * step + 0.36, CORNICE, BAND - 0.25, 0, 0.12);
}
const ledges = (f, a, b, gap) => { mould(LEDGE, f, a, b, CORNICE, 0.6, 0.5); for (const [p, q] of gap ? [[a, -4.24], [4.24, b]] : [[a, b]]) mould(LEDGE, f, p, q, BASE + 0.05, 0.3, 0.2); };
/** The parapet: a round hole in every bay, and scrolls that climb to a pillar on both sides. */
function parapet(f, a, b, n, ends = [true, true]) {
  const step = (b - a) / n, H = step / 2, line = 19.05, T = -0.42;
  g.wall(TOP, f, a, b, BAND, line, 0, spread(a, b, n).map((u) => g.porthole(TOP, f, u, 18.1, 0.42, 0.3, 0.3, DARK, { n: 16, splay: STONE })));
  s.quad(TOP, f.at(b, 17.6, T), f.at(a, 17.6, T), f.at(a, line, T), f.at(b, line, T)); mould(CAP, f, a, b, BAND + 0.06, 0.26, 0.2);
  const half = [[H, 20.55], [H - 0.42, 20.6], [H - 0.68, 20.42], [H - 0.7, 20.12], [H - 0.55, 19.85], [H - 0.72, 19.5], [H - 1.02, 19.42], [0.36, 19.55], [0.17, 19.72], [0, 19.76]];
  for (const u of spread(a, b, n)) {
    const line2 = [...half.map(([x, y]) => [u + x, y]), ...half.slice(0, -1).reverse().map(([x, y]) => [u - x, y])]; g.slab(TOP, f, [[u - H, line], [u + H, line], ...line2], T, 0); g.ribbon(CAP, f, [...line2].reverse(), 0.17, T - 0.05, 0.1);
    for (const e of [-1, 1]) for (const [d, m] of [[0.13, CAP], [T - 0.08, CAP]]) { const pts = Array.from({ length: 8 }, (_, i) => [u + e * (H - 0.45) + 0.22 * cos((i * PI) / 4), 20.33 + 0.22 * sin((i * PI) / 4)]); if (d > 0) g.face(m, f, pts, d); }
  }
  for (let i = ends[0] ? 0 : 1; i <= n - (ends[1] ? 0 : 1); i++) pillar(f, a + i * step);
}
function pillar(f, u, w = 0.74) { g.block(PALE, f, u - w / 2, u + w / 2, CORNICE, 20.7, 0, 0.2); s.quad(PALE, f.at(u + w / 2, 17.6, -0.55), f.at(u - w / 2, 17.6, -0.55), f.at(u - w / 2, 20.7, -0.55), f.at(u + w / 2, 20.7, -0.55)); for (const [e, x, y] of [[1, 0, -0.55], [-1, -0.55, 0]]) s.quad(PALE, f.at(u + (e * w) / 2, 19, x), f.at(u + (e * w) / 2, 19, y), f.at(u + (e * w) / 2, 20.7, y), f.at(u + (e * w) / 2, 20.7, x)); g.block(LEDGE, f, u - w / 2 - 0.05, u + w / 2 + 0.05, BAND - 0.18, BAND + 0.1, 0, 0.28); const o = w / 2 + 0.12; s.skin(CAP, [[o, 20.7], [o, 20.88], [0.05, 21.1]].map(([r, y]) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([p, q]) => f.at(u + p * r, y, -0.17 + q * r))), { base: true }); }
/** A whole front of `n` bays. */
function front(f, n, { grand = false, ends, holes = {} } = {}) {
  const { a, b } = f, spots = grand ? [(a + b) / 2] : spread(a, b, n); g.wall(STONE, f, a, b, LOW, BASE, 0, grand ? [] : [...(holes.low ?? []), ...spots.filter((u) => !holes.skip?.(u, 0) && !holes.wide?.(u)).map((u) => win(f, u, 0.95, 1.1, 1.62, { trim: 0, deep: 0.15, lights: 1 }))]);
  g.wall(WALL, f, a, b, BASE, CORNICE, 0, floors(f, spots, { grand, skip: holes.skip, extra: holes.extra })); ledges(f, a, b, holes.low); attic(f, a, b, n); parapet(f, a, b, n, ends);
}
const plain = (f) => { const { a, b } = f; g.wall(STONE, f, a, b, LOW, BASE, 0); g.wall(WALL, f, a, b, BASE, CORNICE, 0); g.wall(TOP, f, a, b, CORNICE, 19.6, 0); ledges(f, a, b); };

// ————— The four outer sides, with a pavilion on every corner.
const R = 29.5, O = 31.13, C = 23.6, spin = (k) => ([x, y]) => [[x, y], [-y, x], [-x, -y], [y, -x]][k], W = 13, D = 36.3;
/** The entrance: three doors up a few steps, under a loggia with columns. */
function entrance(f) {
  const gaps = [[-4, -2.4], [-1.28, 1.28], [2.4, 4]], up = [];
  const low = gaps.map(([a, b]) => ({ u0: a, u1: b, y0: BASE, y1: 5.1, deep: 0.9, side: STONE, open: true, fill: (_, d) => { g.pane(DARK, f, a, b, 1, 5.1, d); for (let y = 1.5; y < 5; y += 0.5) g.block(IRON, f, a, b, y - 0.025, y + 0.025, d, d + 0.05); const n = round((b - a) / 0.32); for (let i = 0; i <= n; i++) { const c = a + 0.04 + ((b - a - 0.08) * i) / n; g.block(IRON, f, c - 0.025, c + 0.025, 1, 5.1, d, d + 0.06); } } }));
  const under = gaps.map(([a, b]) => ({ u0: a, u1: b, y0: 1, y1: BASE, deep: 0, fill: () => { s.quad(STONE, f.at(a, 1, 0), f.at(a, 1, -0.9), f.at(a, BASE, -0.9), f.at(a, BASE, 0)); s.quad(STONE, f.at(b, 1, -0.9), f.at(b, 1, 0), f.at(b, BASE, 0), f.at(b, BASE, -0.9)); s.quad(STEP, f.at(a, 1, 0), f.at(b, 1, 0), f.at(b, 1, -0.9), f.at(a, 1, -0.9)); } }));
  up.push(...gaps.map(([a, b]) => ({ u0: a, u1: b, y0: 6.45, y1: 9.75, deep: 2.6, side: LEDGE, fill: (_, d) => { g.pane(WALL, f, a, b, 6.45, 9.75, d); g.pane(DARK, f, a + 0.25, b - 0.25, 6.45, 9.3, d + 0.03); } })));
  for (const [a, b] of gaps) { for (const [p, q] of [[a - 0.24, a], [b, b + 0.24]]) g.block(LEDGE, f, p, q, 1, 5.3, 0, 0.16); g.block(LEDGE, f, a - 0.24, b + 0.24, 5.1, 5.36, 0, 0.2); rail(f, a, b, 6.45, 0.05, 0.9); for (const u of [a + 0.17, b - 0.17]) { const p = f.at(u, 0, -0.12); g.turned(LEDGE, p[0], -p[2], [[0.17, 7.35], [0.13, 7.5], [0.11, 9.45], [0.17, 9.6], [0.17, 9.75]], 8); } }
  g.block(LEDGE, f, -4.6, 4.6, 5.55, 6.2, 0, 0.14); g.block(LEDGE, f, -4.75, 4.75, 6.2, 6.42, 0, 0.34); g.block(STONE, f, -4.5, 4.5, 9.8, 10.2, 0, 0.16); mould(LEDGE, f, -4.8, 4.8, 10.6, 0.4, 0.6); for (const e of [-1, 1]) g.block(LEDGE, f, e * 1.84 - 0.4, e * 1.84 + 0.4, 6.42, 9.8, 0, 0.12);
  for (let i = 0; i < 6; i++) g.block(STEP, f, -7.6, 7.6, LOW, 1 - i * 0.165, 0, 1.7 + i * 0.34); for (const e of [-1, 1]) g.block(STONE, f, e * 7.95 - 0.35, e * 7.95 + 0.35, LOW, 1.75, 0, 1.7);
  return { skip: (u, i) => abs(u) < 4.8 && i < 2, extra: [...low, ...up], low: under, wide: (u) => abs(u) < 8.2 };
}
for (let k = 0; k < 4; k++) {
  const q = spin(k), side = (a, b) => g.side(q(a), q(b));
  if (k === 2) { front(side([-C, -R], [-W, -R]), 3, { ends: [true, false] }); front(side([W, -R], [C, -R]), 3, { ends: [false, true] }); front(side([-W, -D], [W, -D]), 8); front(side([-W, -R], [-W, -D]), 2, { ends: [false, false] }); front(side([W, -D], [W, -R]), 2, { ends: [false, false] }); }
  else { const f = side([-C, -R], [C, -R]); front(f, 15, { holes: k ? {} : entrance(f) }); }
  front(side([C, -O], [O, -O]), 2, { grand: true }); front(side([O, -O], [O, -C]), 2, { grand: true }); plain(side([C, -R], [C, -O])); plain(side([O, -C], [R, -C]));
}

// ————— The courtyard.
const I = 15.3, J = 9.6, K = 16.3, L = 12.6, YARD = 1, EAVE = 17.85;
function yard(f, n, { ends = 0, door, holes = [], tiny } = {}) {
  const { a, b } = f, c = (a + b) / 2, spots = tiny || door ? [c] : spread(a + ends, b - ends, n), list = [...holes];
  if (tiny) for (const y of [3.6, 7.6, 11.6]) list.push(win(f, c, 0.7, y, y + 0.95, { trim: 0.12, lights: 1 }));
  else for (const u of spots) FLOORS.forEach(([y0, y1, w], i) => { if (i === 0 && (door || holes.some((h) => abs((h.u0 + h.u1) / 2 - u) < 1))) return; if (i === 1) { const v = door ? 2.1 : 1.3; list.push(win(f, u, v, y0, y1, { lights: door ? 3 : 2 })); crown(f, u, v + 0.4, y1 + 0.7); rail(f, u - v / 2 - 0.2, u + v / 2 + 0.2, y0 - 0.1, 0.3); } else list.push(win(f, u, door ? 1.5 : w, y0, y1)); });
  if (door) { list.push({ u0: c - 0.95, u1: c + 0.95, y0: YARD, y1: 4.4, deep: 0.5, side: STONE, fill: (_, d) => g.pane("wood #3c2f27", f, c - 0.95, c + 0.95, YARD, 4.4, d) }); for (const e of [-1, 1]) g.block(STONE, f, c + e * 1.13 - 0.18, c + e * 1.13 + 0.18, YARD, 4.4, 0, 0.12); crown(f, c, 2.6, 5.1); g.block(STEP, f, c - 1.9, c + 1.9, LOW, YARD + 0.15, 0, 1.3); }
  g.wall(WALL, f, a, b, LOW, CORNICE, 0, list); mould(LEDGE, f, a, b, CORNICE, 0.6, 0.42); const tops = tiny ? [c] : spread(a + ends, b - ends, door ? 3 : n * 2);
  g.wall(TOP, f, a, b, CORNICE, EAVE, 0, tops.map((u) => win(f, u, tiny ? 0.7 : 0.85, tiny ? 15.4 : ATTIC[0] + 0.1, tiny ? 16.3 : ATTIC[1], { trim: tiny ? 0.12 : 0, side: TOP, lights: 1 })));
  if (!tiny) { const st = tops.length > 1 ? tops[1] - tops[0] : 2; for (let i = 0; i <= tops.length; i++) { const u = tops[0] - st / 2 + i * st; if (u - 0.3 >= a - 0.01 && u + 0.3 <= b + 0.01) g.block(PALE, f, u - 0.3, u + 0.3, CORNICE, 17.1, 0, 0.13); } if (ends > 1) for (const e of [-1, 1]) g.block(PALE, f, c + e * ((b - a) / 2 - 0.5) - 0.3, c + e * ((b - a) / 2 - 0.5) + 0.3, CORNICE, 17.1, 0, 0.13); }
  mould(LEDGE, f, a, b, EAVE + 0.02, 0.5, 0.5);
}
for (let k = 0; k < 4; k++) {
  const q = spin(k), side = (a, b) => g.side(q(a), q(b)), f = side([-J, I], [J, I]), p = (J * 2 - 3.4) / 5;
  const doors = k % 2 ? [] : [-p, 0, p].map((u) => { for (const e of [-1, 1]) g.block(STONE, f, u + e * 1.18 - 0.16, u + e * 1.18 + 0.16, YARD, 5.6, 0, 0.14); g.block(STONE, f, u - 1.34, u + 1.34, 5.4, 5.75, 0, 0.18); return { u0: u - 1.02, u1: u + 1.02, y0: YARD, y1: 5.4, deep: 2, side: STONE, fill: (_, d) => { g.pane(WALL, f, u - 1.02, u + 1.02, YARD, 5.4, d); g.face(DARK, f, g.arched(u, 1.5, YARD, 4.4, 0.75, 8), d + 0.03); } }; });
  yard(f, 5, { ends: 1.7, holes: doors }); yard(side([J, K], [L, K]), 1, { tiny: true }); yard(side([K, L], [K, J]), 1, { tiny: true }); yard(side([L, K], [K, L]), 1, { door: true, ends: 0.45 });
  for (const e of [side([J, I], [J, K]), side([K, J], [I, J])]) { g.wall(WALL, e, e.a, e.b, LOW, CORNICE, 0); g.wall(TOP, e, e.a, e.b, CORNICE, EAVE, 0); }
}
const COURT = [0, 1, 2, 3].flatMap((k) => [[-J, I], [-J, K], [-L, K], [-K, L]].map(spin(k))); g.lid("stone #8f887c", COURT, YARD);

// ————— The flat roof, which falls a little toward the courtyard, with low boxes over the stairs.
{ const q = 0.4, out = [[-O + q, -O + q], [-C - q, -O + q], [-C - q, -R + q], [C + q, -R + q], [C + q, -O + q], [O - q, -O + q], [O - q, -C - q], [R - q, -C - q], [R - q, C + q], [O - q, C + q], [O - q, O - q], [C + q, O - q], [C + q, R - q], [W - q, R - q], [W - q, D - q], [-W + q, D - q], [-W + q, R - q], [-C - q, R - q], [-C - q, O - q], [-O + q, O - q], [-O + q, C + q], [-R + q, C + q], [-R + q, -C - q], [-O + q, -C - q]], all = [...out, ...COURT], up = ([x, y]) => xyz([x, y], max(abs(x), abs(y)) > 20 ? 18.55 : EAVE);
  for (const t of ShapeUtils.triangulateShape(out.map((p) => new Vector2(...p)), [COURT.map((p) => new Vector2(...p))])) { const [a, b, c] = t.map((i) => all[i]), left = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; s.tri(ROOF, ...(left ? [a, b, c] : [a, c, b]).map(up)); }
  const hut = (x0, x1, y0, y1, top) => { const P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; s.skin(ROOF, [17.6, top].map((y) => P.map((p) => xyz(p, y)))); };
  for (const k of [0, 1, 3]) for (const e of [-1, 1]) { const [a, b] = [[e * 12.3 - 2, -R + 0.6], [e * 12.3 + 2, -23.4]].map(spin(k)); hut(min(a[0], b[0]), max(a[0], b[0]), min(a[1], b[1]), max(a[1], b[1]), 19.35); } for (const x of [-6, 0, 6]) hut(x - 2, x + 2, 27, 33, 20.1); }

// ————— A flat dome on every corner of the courtyard, under a crown of stone.
for (const [x, y] of [[-18, -18], [18, -18], [18, 18], [-18, 18]]) {
  const rise = [[6.5, 17.9], [6.35, 18.5], [5.7, 19.35], [4.6, 20.1], [3.3, 20.55], [2.4, 20.65]], n = 16, on = (r, i, h) => xyz([x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)], h); g.turned(DOME, x, y, rise, n);
  for (let i = 0; i < n; i++) for (let j = 1; j + 1 < rise.length; j++) s.bar(SEAM, on(rise[j][0] + 0.02, i, rise[j][1] + 0.03), on(rise[j + 1][0] + 0.02, i, rise[j + 1][1] + 0.03), 0.09);
  g.turned(STONE, x, y, [[2.75, 20.4], [2.75, 20.75], [2.35, 20.85], [2.2, 20.9], [2.2, 22.3], [2.5, 22.45], [2.5, 22.65], [2.1, 22.7]], 8);
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, b = (i / 8) * 2 * PI, at = (r, t) => [x + r * cos(t), y + r * sin(t)], w = g.side(at(2.2, b), at(2.2, b + PI / 4)); g.pane(DARK, w, -0.42, 0.42, 21.1, 22.1, 0.04); g.pane(LEDGE, w, -0.3, 0.3, 21.2, 22, 0.07);
    const c = at(2.45, b); g.square(LEDGE, ...c, [[0.24, 20.7], [0.24, 22.7], [0.36, 22.75], [0.36, 22.95], [0.24, 23], [0.2, 23.5], [0.3, 23.55], [0.3, 23.65], [0.13, 23.75], [0.1, 24.05], [0.19, 24.15], [0.17, 24.35], [0.03, 24.5]], (b * 180) / PI); s.bar(CAP, xyz(at(2.4, b), 23.1), xyz(at(2.1, a), 22.75), 0.2, 0.28); s.bar(CAP, xyz(at(2.1, a), 22.75), xyz(at(2.4, b + PI / 4), 23.1), 0.2, 0.28); }
}

// ————— The gate: a stone passage with three arches from the square to the works, and blocks on its roof.
{ const [gx, gy] = NORTH ? local(576367, 246368) : local(576371.7, 246277.8), half = 9.35, deep = 2.45, arches = [-5, 0, 5], piers = [-7.85, -2.5, 2.5, 7.85];
  const side = SIGN > 0 ? [[gx - deep, gy + half], [gx - deep, gy - half]] : [[gx + deep, gy - half], [gx + deep, gy + half]], back = SIGN > 0 ? [[gx + deep, gy - half], [gx + deep, gy + half]] : [[gx - deep, gy + half], [gx - deep, gy - half]];
  for (const [i, q] of [side, back].entries()) { const f = g.side(...q);
    g.wall(GATE, f, f.a, f.b, LOW, 5.1, 0, arches.map((u) => { g.hoop(GATE2, f, [u, 3.3], [[1.4, 0], [1.4, 0.1], [1.08, 0.1], [1.08, 0]], 24, 0, 0.5); return { u0: u - 1.08, u1: u + 1.08, y0: LOW, y1: 4.38, deep, arch: true, side: GATE, open: true }; }));
    mould(GATE2, f, f.a, f.b, 5.6, 0.55, 0.32); g.pane(GATE, f, f.a, f.b, 5.05, 5.6, 0); g.block(GATE, f, f.a, -6.1, LOW, 0.7, 0, 0.12); g.block(GATE, f, 6.1, f.b, LOW, 0.7, 0, 0.12); for (const u of [-2.5, 2.5]) g.block(GATE, f, u - 1.35, u + 1.35, LOW, 0.7, 0, 0.12);
    for (const [j, u] of piers.entries()) { const w = j % 3 ? 0.75 : 0.85; g.block(GATE2, f, u - w, u + w, 1.1, 4.1, 0, 0.06); g.block(GATE2, f, u - w - 0.1, u + w + 0.1, 4.1, 4.3, 0, 0.14); }
    if (!i) for (const u of arches) { const n = 7; for (let k = 0; k <= n; k++) { const v = u - 1.03 + (2.06 * k) / n; s.bar(IRON, f.at(v, 0.1, -deep), f.at(v, 2.9, -deep), 0.04); } for (const y of [0.3, 1.5, 2.7]) s.bar(IRON, f.at(u - 1.05, y, -deep), f.at(u + 1.05, y, -deep), 0.05); } }
  for (const y of [-1, 1]) { const f = g.side(y < 0 ? [gx - deep, gy - half] : [gx + deep, gy + half], y < 0 ? [gx + deep, gy - half] : [gx - deep, gy + half]); g.wall(GATE, f, f.a, f.b, LOW, 5.6, 0); mould(GATE2, f, f.a, f.b, 5.6, 0.55, 0.32); }
  g.lid("metal #7b7a75", [[gx - deep, gy - half], [gx + deep, gy - half], [gx + deep, gy + half], [gx - deep, gy + half]], 5.62);
  const w = [1.5, 1.35, 1.35, 1.5]; piers.forEach((u, i) => { for (const e of [-1, 1]) { const x = gx + e * (deep - 0.35), P = (r, d) => [[x - d, gy + u - r], [x + d, gy + u - r], [x + d, gy + u + r], [x - d, gy + u + r]]; s.skin(GATE, [5.55, 6.35].map((y) => P(w[i], 0.45).map((p) => xyz(p, y)))); s.skin(GATE2, [6.35, 6.5].map((y) => P(w[i] + 0.08, 0.53).map((p) => xyz(p, y))), { base: true }); } });
  // The stone wall from the gate to building S.
  if (!NORTH) { const a = local(576353.6, 246264), b = local(576371.4, 246264.9), c = local(576371.2, 246268.6), wall = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [((p[1] - q[1]) / l) * 0.3, ((q[0] - p[0]) / l) * 0.3], P = [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]]; s.skin(GATE, [LOW, 3.65].map((y) => P.map((v) => xyz(v, y)))); s.skin(GATE2, [3.65, 3.9].map((y) => P.map((v) => xyz(v, y))), { base: true }); }; wall(a, b); wall(b, c); }
}

g.lower(ZERO - GROUND);
// Poland's grid is turned 0.64° from true north here.
g.turn(3.95 - 0.64 + (NORTH ? 0 : 180));
writeFileSync(file, g.save());
let n=0;for(const p of s.sets.values())n+=p.length/9;console.log(`${file}: ${round(n)} triangles, ground ${ZERO.toFixed(2)} m`);

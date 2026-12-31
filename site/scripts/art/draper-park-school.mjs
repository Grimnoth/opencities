// The Draper Park School, from 1912: two stories of yellow brick with stone belts, a toothed cornice, stepped parapets with stone tablets, and a porch with Doric columns. Behind it stand the hall of 1928 with its round-arched windows, the low wing of 1954, and the heating plant with its square brick stack.
// Its plan comes from OpenStreetMap and the public domain USGS 3DEP laser scan of 2013, which has the parapets, roofs and stack. The front follows a photo listed in SOURCES.md, and the other sides the description in its National Register form of 1980.
// Typical, not recorded: the windows of the north and east sides, and how many steps lead to the doors.
//   node site/scripts/art/draper-park-school.mjs OUT.glb
import { text } from "./south-jordan-parts.mjs";
import { kit, rect } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { PI, cos, hypot, max, min, round, sin } = Math;
if (!out) throw new Error("Say where to save it: node site/scripts/art/draper-park-school.mjs OUT.glb");
const SPOT = [40.52461, -111.86552];
const k = kit(), Z = grounds("us/draper", SPOT).ground(-22, 3) + 0.05, LOW = -3, bar0 = k.bar; k.bar = (m, a, b, w, h = w) => bar0(m, a, b, -w, h);
const BRICK = "brick #c9a052", STONE = "stone #cfc9b8", PALE = "stone #ddd8ca", BASE = "stone #c4bba6", ROOF = "dull #d5d3cc", FRAME = "metal #d9dcdc", GLASS = "glass #55646d", BLIND = "paint #cfd2cf", OAK = "paint #c79a45", STEP = "stone #b9b3a6", IRON = "metal #34393a", TAR = "dull #8d8a84";
const z = (v) => v + Z, TOP = 12.55, HIGH = 13.2, box = (m, x0, x1, y0, y1, a, b) => k.prism(m, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z(a), z(b), { base: a > 0.3 });

// ---- Walls of the old building ----

/** A group of tall metal sashes side by side, with a stone sill: `u` is its middle, `wide` its width, `many` how many. Some have their blinds down. */
function group(w, u, a, b, wide, many, { seed = 1 } = {}) {
  w.window(u, z(a), z(b), wide, { deep: 0.26, glass: GLASS, frame: FRAME, bars: many, rows: 0, bar: 0.075, jamb: BRICK });
  for (let i = 0; i < many; i++) { const c = u + ((i + 0.5) / many - 0.5) * wide, h = wide / many / 2 - 0.05, r = Math.abs(sin((seed + i) * 12.9)); if (r > 0.45) w.block(BLIND, c - h, c + h, z(b - (b - a) * (r > 0.8 ? 0.95 : 0.52)), z(b - 0.05), -0.235, { back: -0.25 }); for (const t of [0.34, 0.67]) w.block(FRAME, c - h, c + h, z(a + (b - a) * t) - 0.03, z(a + (b - a) * t) + 0.03, -0.17, { back: -0.26 }); }
  w.block(STONE, u - wide / 2 - 0.14, u + wide / 2 + 0.14, z(a - 0.2), z(a), 0.12);
}
/** The bands of stone that run around the building, and its cornice with small teeth. */
function bands(w, { u0 = 0, u1 = w.long, top = TOP } = {}) {
  w.block(BASE, u0, u1, z(LOW), z(1.5), 0.12); w.course(STONE, u0, u1, [[0.12, z(1.5)], [0.2, z(1.54)], [0.2, z(1.78)], [0.02, z(1.9)]]);
  w.block(STONE, u0, u1, z(5.55), z(5.85), 0.08); w.block(STONE, u0, u1, z(9.93), z(10.25), 0.08); w.course(STONE, u0, u1, [[0.02, z(11.1)], [0.1, z(11.14)], [0.12, z(11.3)], [0.36, z(11.42)], [0.42, z(11.6)], [0.05, z(11.72)]]);
  const n = max(1, round((u1 - u0) / 0.34)); for (let i = 0; i < n; i++) { const u = u0 + ((i + 0.5) * (u1 - u0)) / n; w.block(PALE, u - 0.085, u + 0.085, z(11.2), z(11.38), 0.24); } w.block(STONE, u0, u1, z(top), z(top + 0.14), 0.1, { back: -0.5 });
}
const wall = (a, b, f, o = {}) => { const w = k.wall(BRICK, a, b, z(LOW), z(o.top ?? TOP)); f?.(w, w.long / 2); w.done(); bands(w, o); return w; };
/** Two floors of windows, and small ones in the basement. */
const floors = (w, u, wide, many, seed) => { group(w, u, 2.85, 5.5, wide, many, { seed }); group(w, u, 7.2, 9.9, wide, many, { seed: seed + 7 }); for (let i = 0; i < 3; i++) { const c = u + (i - 1) * wide * 0.32; w.block(FRAME, c - 0.6, c + 0.6, z(0.32), z(1.28), 0.13); w.block(GLASS, c - 0.54, c - 0.03, z(0.38), z(1.22), 0.14); w.block(GLASS, c + 0.03, c + 0.54, z(0.38), z(1.22), 0.14); } };

const W0 = -19.5, W1 = -18.2, W2 = -19.7, W3 = -20.1, N = 25.6, S = -21.6, C0 = 8, C1 = -3.2, B0 = 16.1, B1 = -10.9, E = 4.5;
// The front, from north to south: a bay, a wall that lies back, the wide bay with the porch, another wall, and the south bay.
for (const [x, y0, y1, seed] of [[W0, N, B0, 1], [W3, B1, S, 4]]) {
  wall([x, y0], [x, y1], (w, u) => floors(w, u, 5.3, 4, seed));
  // The raised part of the parapet carries a stone tablet with the school's name. The letters are the building's own.
  const w = k.wall(BRICK, [x, y0], [x, y1], z(TOP), z(HIGH)), u = w.long / 2; w.block(BRICK, u - 3.6, u + 3.6, z(TOP), z(HIGH), 0, { back: -0.5 }); w.block(STONE, u - 3.7, u + 3.7, z(HIGH), z(HIGH + 0.14), 0.1, { back: -0.6 }); w.block(PALE, u - 2.9, u + 2.9, z(11.85), z(12.5), 0.07);
  text(k, "paint #6d675a", x === W0 ? "PARK GRADE SCHOOL" : "DRAPER JR. HIGH SCHOOL", x === W0 ? 0.3 : 0.255, (a, b) => w.p(u + a, z(12.02) + b, 0.085), { gap: 0.05 });
}
for (const [y0, y1, seed] of [[B0, C0, 9], [C1, B1, 13]]) wall([W1, y0], [W1, y1], (w, u) => floors(w, u, 6.4, 5, seed));
for (const [x0, x1, y] of [[W0, W1, B0], [W2, W1, C0], [W2, W1, C1], [W3, W1, B1]]) for (const s of [0, 1]) { const want = (y === B0 || y === C1) === (s === 1); if (want) wall([x1, y], [x0, y], null); else if (s === 0 && !(y === B0 || y === C1)) wall([x0, y], [x1, y], null); }
{ // The middle bay: four windows under one stone hood, one more on each side, and a parapet that rises to a low point.
  const w = k.wall(BRICK, [W2, C0], [W2, C1], z(LOW), z(TOP)), m = w.long / 2; for (const s of [-1, 1]) { w.window(m + s * 4.15, z(7.5), z(9.7), 1.15, { deep: 0.26, glass: GLASS, frame: FRAME, bars: 2, rows: 2, bar: 0.06, sill: 0.1, jamb: BRICK }); w.window(m + s * 4.15, z(3), z(5.2), 1.15, { deep: 0.26, glass: GLASS, frame: FRAME, bars: 2, rows: 2, bar: 0.06, sill: 0.1, jamb: BRICK }); }
  for (let i = 0; i < 4; i++) { const u = m + (i - 1.5) * 1.2; w.window(u, z(7.45), z(9.7), 0.86, { deep: 0.34, glass: GLASS, frame: FRAME, bars: 1, rows: 2, bar: 0.05, jamb: STONE }); } for (let i = 0; i < 5; i++) w.block(STONE, m + (i - 2) * 1.2 - 0.17, m + (i - 2) * 1.2 + 0.17, z(7.4), z(9.75), 0.1);
  w.block(STONE, m - 2.75, m + 2.75, z(7.15), z(7.42), 0.18); w.course(PALE, m - 2.9, m + 2.9, [[0.08, z(9.74)], [0.2, z(9.8)], [0.24, z(10)], [0.42, z(10.1)], [0.44, z(10.24)], [0.04, z(10.36)]]);
  w.window(m, z(1.86), z(5), 2.5, { deep: 0.5, glass: OAK, frame: OAK, bars: 1, bar: 0.09, jamb: BRICK }); w.done(); bands(w);
  // The doors, with panes above them.
  for (const s of [-1, 1]) { const c = m + s * 0.57; w.block(OAK, c - 0.52, c + 0.52, z(1.9), z(4), -0.4, { back: -0.48 }); w.block(GLASS, c - 0.3, c + 0.3, z(3.05), z(3.8), -0.385, { back: -0.42 }); w.block("paint #b0863a", c - 0.36, c + 0.36, z(2.1), z(2.85), -0.385, { back: -0.42 }); w.block(GLASS, c - 0.48, c + 0.48, z(4.2), z(4.9), -0.41, { back: -0.45 }); k.bar(IRON, w.p(m + s * 0.12, z(2.85), -0.34), w.p(m + s * 0.12, z(3.2), -0.34), 0.04); }
  const crown = [[0, TOP], [0.45, TOP], [0.45, HIGH - 0.05], [1.5, HIGH - 0.05], [1.5, HIGH + 0.4], [m, HIGH + 0.95], [w.long - 1.5, HIGH + 0.4], [w.long - 1.5, HIGH - 0.05], [w.long - 0.45, HIGH - 0.05], [w.long - 0.45, TOP], [w.long, TOP]];
  for (let i = 0; i + 1 < crown.length; i++) { const [a, ha] = crown[i], [b, hb] = crown[i + 1]; if (b - a < 0.01) { const [q, r] = [min(ha, hb), max(ha, hb)], v = [w.p(a, z(q), 0.02), w.p(a, z(q), -0.45), w.p(a, z(r), -0.45), w.p(a, z(r), 0.02)]; k.quad(BRICK, ...(hb > ha ? v.reverse() : v)); continue; } if (ha <= TOP && hb <= TOP) continue; k.quad(BRICK, w.p(a, z(TOP)), w.p(b, z(TOP)), w.p(b, z(hb)), w.p(a, z(ha))); k.quad(BRICK, w.p(b, z(TOP), -0.45), w.p(a, z(TOP), -0.45), w.p(a, z(ha), -0.45), w.p(b, z(hb), -0.45)); k.bar(STONE, w.p(a, z(ha + 0.07), -0.2), w.p(b, z(hb + 0.07), -0.2), 0.66, 0.14); }
  // The porch: two Doric columns between square piers, a plain entablature, and wide steps between two blocks.
  const p = (u, o) => { const q = w.p(m + u, 0, o); return [q[0], q[1]]; }, slab = (mm, u0, u1, o0, o1, a, b) => k.prism(mm, [p(u0, o1), p(u1, o1), p(u1, o0), p(u0, o0)], z(a), z(b), { base: a > 0.2 });
  slab(STEP, -3.4, 3.4, -0.1, 2.5, LOW, 1.86); slab(PALE, -3.2, 3.2, -0.05, 2.3, 5.55, 6.15); slab(STONE, -3.35, 3.35, -0.05, 2.45, 6.15, 6.32); slab(STONE, -3.5, 3.5, -0.05, 2.62, 6.32, 6.5); slab(PALE, -3.2, 3.2, -0.05, 2.3, 6.5, 6.75); for (let i = 0; i < 18; i++) slab(PALE, -3.05 + i * 0.355, -2.93 + i * 0.355, 2.3, 2.42, 6.02, 6.15);
  for (const s of [-1, 1]) { const [cx, cy] = p(s * 2, 1.9), f = (r, h, n = 20) => { const o = []; for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * 2 * PI, q = i % 2 ? r * 0.955 : r; o.push([cx + q * cos(a), cy + q * sin(a)]); } return [o, z(h)]; }; k.box(PALE, cx, cy, 0.86, 0.86, z(1.86), z(2.02)); k.skin(PALE, [f(0.33, 2.02), f(0.335, 2.9), f(0.32, 3.9), f(0.28, 5.12)], { cap: false }); k.lathe(PALE, cx, cy, [[0.29, z(5.1)], [0.3, z(5.16)], [0.29, z(5.2)], [0.42, z(5.38)], [0.43, z(5.42)]], 24); k.box(PALE, cx, cy, 0.92, 0.92, z(5.42), z(5.56)); slab(STONE, s * 2.95 - 0.26, s * 2.95 + 0.26, 1.6, 2.2, 1.86, 5.56); slab(STONE, s * 2.95 - 0.26, s * 2.95 + 0.26, -0.02, 0.3, 1.86, 5.56); slab(BASE, s * 3.55 - 0.42, s * 3.55 + 0.42, 2.3, 5, LOW, 1.7); slab(STONE, s * 3.55 - 0.5, s * 3.55 + 0.5, 2.25, 5.08, 1.7, 1.84); }
  for (let i = 0; i < 11; i++) slab(STEP, -3.13, 3.13, 2.4, 5.7 - i * 0.3, LOW, 0.16 + i * 0.155); const lamp = p(0, 1.2); k.lathe("lamp #fff0d2", ...lamp, [[0.02, z(5.05)], [0.2, z(5.15)], [0.2, z(5.35)], [0.05, z(5.5)]], 12);
}
// The north side, with the second entrance in a bay of its own between paired pilasters.
const NB = 26.9; wall([-9.7, N], [W0, N], (w, u) => floors(w, u, 5.6, 4, 21)); wall([E, N], [-0.3, N], (w, u) => floors(w, u, 3, 2, 25)); wall([-0.3, N], [-0.3, NB], null); wall([-9.7, NB], [-9.7, N], null);
{ const w = k.wall(BRICK, [-0.3, NB], [-9.7, NB], z(LOW), z(TOP)), m = w.long / 2; w.window(m, z(0.9), z(4.2), 2.3, { deep: 0.45, glass: OAK, frame: OAK, bars: 2, bar: 0.09, jamb: BRICK }); group(w, m, 7.2, 9.9, 4.8, 4, { seed: 31 }); w.done(); bands(w); w.block(GLASS, m - 1, m + 1, z(3.1), z(4.05), -0.4, { back: -0.46 }); for (const s of [-1, 1]) for (const d of [1.75, 2.5]) { w.block(BRICK, m + s * d - 0.24, m + s * d + 0.24, z(1.9), z(5), 0.2); w.block(PALE, m + s * d - 0.3, m + s * d + 0.3, z(5), z(5.2), 0.26); w.block(PALE, m + s * d - 0.3, m + s * d + 0.3, z(1.78), z(1.96), 0.26); } w.block(PALE, m - 3, m + 3, z(5.2), z(5.5), 0.3); const q = (u, o) => { const r = w.p(m + u, 0, o); return [r[0], r[1]]; }; for (let i = 0; i < 6; i++) k.prism(STEP, [q(-1.7, 1.9 - i * 0.3), q(1.7, 1.9 - i * 0.3), q(1.7, 0), q(-1.7, 0)], z(LOW), z(0.15 + i * 0.15)); }
// The south side and the back.
wall([W3, S], [-12, S], (w, u) => floors(w, u, 5, 4, 35)); wall([-12, S], [-12, -23.6], null); wall([-12, -23.6], [0, -23.6], (w, u) => floors(w, u, 6.4, 5, 41)); wall([E, 5], [E, N], (w) => { for (const u of [4, 11, 17]) floors(w, u, 3.6, 3, u); }); wall([3.4, -9.2], [3.4, 5], (w) => { for (const u of [3.6, 10]) floors(w, u, 3.6, 3, u + 9); }); wall([3.4, 5], [E, 5], null);
const PLAN = [[W3, S], [-12, S], [-12, -23.6], [0, -23.6], [0, -9.2], [3.4, -9.2], [3.4, 5], [E, 5], [E, N], [-0.3, N], [-0.3, NB], [-9.7, NB], [-9.7, N], [W0, N], [W0, B0], [W1, B0], [W1, C0], [W2, C0], [W2, C1], [W1, C1], [W1, B1], [W3, B1]];
/** A flat roof behind its parapet, in boxes, and the inner side of the parapet. */
function top(plan, boxes, high, deck) { for (const [x0, x1, y0, y1] of boxes) k.quad(ROOF, [x0, y0, z(deck)], [x1, y0, z(deck)], [x1, y1, z(deck)], [x0, y1, z(deck)]); plan.forEach((a, i) => { const b = plan[(i + 1) % plan.length], L = hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / L) * 0.45, ((b[0] - a[0]) / L) * 0.45], q = (p, h) => [p[0] + n[0], p[1] + n[1], z(h)]; k.quad(BRICK, q(b, deck), q(a, deck), q(a, high), q(b, high)); }); }
top(PLAN, [[W3, -12, S, B1], [-12, 0, -23.6, B1], [W1, 3.4, B1, 5], [W1, E, 5, B0], [W0, E, B0, N], [-9.7, -0.3, N, NB], [W2, W1, C1, C0]], TOP, 11.9);
for (const y of [15.2, -11.6]) { box(TAR, -15.8, -10.8, y - 0.9, y + 0.9, 11.9, 13.9); box("metal #b9bdbc", -15.95, -10.65, y - 1.05, y + 1.05, 13.9, 14.05); } for (const [x, y] of [[-6, 20], [-3, 6], [-9, -4], [-5, -17], [1, 15]]) { box("metal #b5b9b8", x - 0.8, x + 0.8, y - 0.6, y + 0.6, 11.9, 12.8); k.lathe("metal #9fa5a5", x + 2, y, [[0.15, z(11.9)], [0.15, z(12.6)], [0.28, z(12.66)], [0.28, z(12.8)], [0.02, z(12.95)]], 10); }

// ---- The hall of 1928 ----

{ const x0 = 0, x1 = 31, y0 = -28.4, y1 = -9.2, H = 12.6, plain = (a, b, f) => { const w = k.wall(BRICK, a, b, z(LOW), z(H)); f?.(w, w.long); w.done(); w.block(BASE, 0, w.long, z(LOW), z(1.5), 0.1); w.block(STONE, 0, w.long, z(1.5), z(1.7), 0.14); w.block(STONE, 0, w.long, z(11.2), z(11.45), 0.12); w.block(STONE, 0, w.long, z(H), z(H + 0.14), 0.1, { back: -0.5 }); return w; };
  // Three large round-arched windows on each side.
  const arched = (w, L) => { for (const t of [0.2, 0.5, 0.8]) { w.window(L * t, z(5.6), z(8.9), 4.2, { arch: "round", deep: 0.35, glass: GLASS, frame: FRAME, bars: 4, rows: 3, bar: 0.08, hood: 0.1, hoodOf: STONE, hoodWide: 0.3, sill: 0.16, jamb: BRICK, parts: 18 }); w.window(L * t, z(2.2), z(4.2), 3.2, { deep: 0.25, glass: GLASS, frame: FRAME, bars: 3, rows: 1, bar: 0.06, sill: 0.1, jamb: BRICK }); } for (const t of [0.035, 0.35, 0.65, 0.965]) { w.block(BRICK, L * t - 0.45, L * t + 0.45, z(1.7), z(11.2), 0.16); } };
  plain([x0, y0], [x1, y0], arched); plain([x1, y1], [3.4, y1], arched); plain([x1, y0], [x1, y1], (w, L) => { w.window(L / 2, z(0.4), z(2.9), 2.2, { deep: 0.3, glass: "paint #8f8a7d", frame: STONE, bars: 2, bar: 0.07, jamb: BRICK }); for (const s of [-1, 1]) w.block(BRICK, L / 2 + s * 5 - 1.6, L / 2 + s * 5 + 1.6, z(3.4), z(10.4), 0.1); }); plain([x0, -23.6], [x0, y0], null);
  top([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [[x0, x1, y0, y1]], H, 11.7); for (const [x, y] of [[8, -15], [18, -22], [25, -13]]) box("metal #b5b9b8", x - 1.1, x + 1.1, y - 0.8, y + 0.8, 11.7, 12.9); }

// ---- The wing of 1954, and the heating plant ----

{ const x0 = E, x1 = 37, y0 = 5.4, y1 = 24, H = 8.75, low = (a, b, f) => { const w = k.wall(BRICK, a, b, z(LOW), z(H)); f?.(w, w.long); w.done(); w.block(STONE, 0, w.long, z(LOW), z(0.7), 0.08); w.block(STONE, 0, w.long, z(H), z(H + 0.12), 0.08, { back: -0.4 }); }, strips = (w, L) => { const n = round(L / 3.6); for (let i = 0; i < n; i++) { const u = ((i + 0.5) * L) / n; for (const [a, b] of [[1.4, 3.7], [5.2, 7.5]]) w.window(u, z(a), z(b), 2.5, { deep: 0.2, glass: GLASS, frame: FRAME, bars: 3, rows: 2, bar: 0.05, jamb: STONE }); for (const s of [-1, 1]) w.block(STONE, u + s * 1.36 - 0.1, u + s * 1.36 + 0.1, z(1.2), z(7.7), 0.09); w.block("paint #8fa3a0", u - 1.25, u + 1.25, z(3.75), z(5.15), 0.03); } };
  low([x1, y1], [x0, y1], strips); low([20, y0], [x1, y0], strips); low([x1, y0], [x1, y1], (w, L) => { w.window(L / 2, z(0.1), z(2.6), 2.4, { deep: 0.4, glass: GLASS, frame: FRAME, bars: 2, rows: 1, bar: 0.07, jamb: STONE }); strips(w, L * 0.36); }); top([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [[x0, x1, y0, y1]], H, 8.2); for (const [x, y] of [[14, 14], [24, 10], [31, 17]]) box("metal #b5b9b8", x - 1.2, x + 1.2, y - 0.9, y + 0.9, 8.2, 9.3);
  // The heating plant with its tapered square stack.
  const b = (a, c) => { const w = k.wall(BRICK, a, c, z(LOW), z(7.4)); if (w.long > 6) for (const t of [0.25, 0.5, 0.75]) w.window(w.long * t, z(2.2), z(4.4), 1.5, { deep: 0.25, glass: GLASS, frame: FRAME, bars: 3, rows: 2, bar: 0.05, sill: 0.1, jamb: BRICK }); w.done(); w.block(STONE, 0, w.long, z(7.4), z(7.55), 0.1, { back: -0.4 }); }; b([6, -4.4], [19.2, -4.4]); b([19.2, -4.4], [19.2, 5.4]); b([6, 5.4], [6, -4.4]); k.quad(ROOF, [6, -4.4, z(7.1)], [19.2, -4.4, z(7.1)], [19.2, 5.4, z(7.1)], [6, 5.4, z(7.1)]);
  const q = (r, h) => [rect(17.6, 6.3, r * 2, r * 2), z(h)]; k.skin(BRICK, [q(1.25, LOW), q(1.2, 7), q(0.86, 17)], { cap: false }); k.skin(STONE, [q(0.86, 17), q(1.02, 17.15), q(1.02, 17.6), q(0.92, 17.8), q(0.6, 17.8), q(0.6, 17)], { cap: true }); }
k.save(out);

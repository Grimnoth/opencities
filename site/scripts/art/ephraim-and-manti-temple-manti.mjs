// The Manti Utah Temple (1888): a castle of cream limestone on a hill, with two end towers, eight-sided stair towers in the west, stepped buttresses, battlements and white wooden belfries under dark curved roofs.
// The outline and every ledge come from the public 2018 laser scan (USGS 3DEP), and the low rooms on the north side are a simple shape. Windows, belfries and ornament follow these photos, from Wikimedia Commons:
//   Historic American Buildings Survey, P. Kent Fairbanks, 1968, HABS UTAH,20-MANT,1-4, 1-6 and 1-7 (public domain)
//   https://commons.wikimedia.org/wiki/File:Manti_Temple_East_Wall_Distance.jpg (Itsetsyoufree32, CC BY 4.0)
//   https://commons.wikimedia.org/wiki/File:Manti_Utah_Temple_East_Wall.jpg (Itsetsyoufree32, CC BY 4.0)
//   https://commons.wikimedia.org/wiki/File:Manti_Temple_face.jpg (Itsetsyoufree32, CC BY 4.0)
//   https://commons.wikimedia.org/wiki/File:Manti_Utah_Temple_Closeup_of_Southwest_corner.jpg (Itsetsyoufree32, CC BY 4.0)
//   https://commons.wikimedia.org/wiki/File:Manti_temple.jpg (David Jay Fullmer, CC BY-SA 4.0)
// Up is measured from the drive along the south side. The middle is 26.2 m south of the map's spot for the temple.
//   node --experimental-strip-types site/scripts/art/ephraim-and-manti-temple-manti.mjs OUT.glb
import { gon, kit, rect, roll } from "./temple-kit.mjs";

const [out] = process.argv.slice(2), { PI, cos, max, min, sin, sign } = Math;
if (!out) throw new Error("Say where to save it: node --experimental-strip-types site/scripts/art/ephraim-and-manti-temple-manti.mjs OUT.glb");
const k = kit();
const STONE = "flood #e6dabd", TRIM = "stone #eee3c9", WHITE = "neon #bbb9b3", SHADE = "neon #adaba6", FRAME = "neon #bebcb7", DARK = "glass #2b343d", BLIND = "glass #b9c2c6", LAMP = "lamp #c9cfd0", GLOW = "lamp #38414a", SLATE = "slate #46505c", LEAD = "metal #8b8f92", ROOF = "dull #d8d8d5", IRON = "metal #2c3033", DOOR = "paint #efece3";
const TINTS = ["flood #dccba4", "flood #eee4cc", "flood #d9ccb0", "flood #e9d9b4", "flood #e1d8c4"];

/** Single stones a little darker or lighter than the wall. */
function speckle(w, low, high, holes, seed) {
  const n = Math.round(w.long * (high - low) * 0.2);
  for (let i = 0; i < n; i++) {
    const long = 0.6 + 0.7 * roll(i + seed), u = 0.1 + roll(seed + i * 3.1) * (w.long - long - 0.2), z = low + Math.round((roll(seed + i * 7.7) * (high - low - 0.5)) / 0.36) * 0.36; if (w.long < long + 0.3) continue;
    if (holes.some(([a, b, c, d]) => u + long > a && u < b && z + 0.36 > c && z < d)) continue;
    k.quad(TINTS[Math.floor(roll(i * 5 + seed) * 5)], w.p(u, z, 0.012), w.p(u + long, z, 0.012), w.p(u + long, z + 0.36, 0.012), w.p(u, z + 0.36, 0.012));
  }
}
/** A keystone over an arch. */
const key = (w, u, top, s = 1) => { w.block(TRIM, u - 0.15 * s, u + 0.15 * s, top - 0.05, top + 0.52 * s, 0.16); w.block(TRIM, u - 0.25 * s, u + 0.25 * s, top + 0.52 * s, top + 0.66 * s, 0.22); };
/** The molding around an arch, which ends in a small foot on each side. */
function hood(w, u, spring, r, wide = 0.2, out = 0.14, n = 14) {
  for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((v) => PI - (v / n) * PI), q = (R, t) => [u + R * cos(t), spring + R * sin(t)], R = r + wide; k.quad(TRIM, w.p(...q(r, a), out), w.p(...q(r, b), out), w.p(...q(R, b), out), w.p(...q(R, a), out)); k.quad(TRIM, w.p(...q(R, a), out), w.p(...q(R, b), out), w.p(...q(R, b), 0), w.p(...q(R, a), 0)); k.quad(TRIM, w.p(...q(r, b), out), w.p(...q(r, a), out), w.p(...q(r, a), 0), w.p(...q(r, b), 0)); }
  for (const s of [-1, 1]) w.block(TRIM, u + s * (r + wide / 2) - wide * 0.8, u + s * (r + wide / 2) + wide * 0.8, spring - 0.24, spring, out + 0.05);
}
/** A round-headed window in a white frame. The bars cross in its head, as two small pointed lights. `twin` makes the large kind with a post in the middle. */
function arched(w, holes, u, z0, top, wide, { twin = false, glass = BLIND, big = twin, sill = true, glow = false } = {}) {
  const r = wide / 2, spring = top - r, D = 0.42, o = -D + 0.07, bar = (a, b, t = 0.05) => k.bar(FRAME, w.p(...a, o), w.p(...b, o), t, 0.06), at = (v) => spring + Math.sqrt(max(0, r * r - v * v));
  w.window(u, z0, spring, wide, { arch: "round", deep: D, glass, frame: FRAME, jamb: STONE, bars: 1, rows: 0, bar: 0.1, parts: 14 });
  const lights = twin ? [[-r / 2, r / 2], [r / 2, r / 2]] : [[0, r]];
  if (twin) k.bar(FRAME, w.p(u, z0, o + 0.03), w.p(u, at(0), o + 0.03), 0.2, 0.12);
  for (const [c, h] of lights) {
    bar([u + c, z0], [u + c, spring + h * 0.9]);
    const rows = max(2, Math.round((spring - z0) / 1.05)); for (let i = 1; i <= rows; i++) { const z = z0 + ((spring - z0) * i) / rows; bar([u + c - h, z], [u + c + h, z], i === Math.round(rows / 2) ? 0.09 : 0.045); }
    // Each half has a pointed head of its own.
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const q = (v) => { const a = (v / 5) * (PI / 2.4), x = c + s * h * (1 - 1.02 * (1 - cos(a)) * 1.2), z = spring + h * 1.02 * sin(a); return [u + x, min(z, at(x) - 0.02)]; }; bar(q(i), q(i + 1), twin ? 0.09 : 0.05); }
  }
  if (big) hood(w, u, spring, r + 0.42); else for (const s of [-1, 1]) w.block(TRIM, u + s * (r + 0.36) - 0.16, u + s * (r + 0.36) + 0.16, spring - 0.12, spring, 0.07);
  key(w, u, top + (big ? 0.32 : 0.12), big ? 1.25 : 0.9);
  if (sill) w.block(TRIM, u - r - 0.2, u + r + 0.2, z0 - 0.26, z0, 0.16);
  if (glow) for (const [c, h] of lights) for (const s of [-0.5, 0.5]) k.quad(glass === DARK ? GLOW : LAMP, w.p(u + c + s * h - h * 0.3, z0 + 0.5, -D + 0.02), w.p(u + c + s * h + h * 0.3, z0 + 0.5, -D + 0.02), w.p(u + c + s * h + h * 0.3, spring - 0.1, -D + 0.02), w.p(u + c + s * h - h * 0.3, spring - 0.1, -D + 0.02));
  holes.push([u - r - 0.75, u + r + 0.75, z0 - 0.3, top + 1.1]);
}
/** An empty round-headed niche. */
function niche(w, holes, u, z0, top, wide) { w.window(u, z0, top - wide / 2, wide, { arch: "round", deep: 0.55, glass: STONE, frame: STONE, jamb: STONE, bars: 1, bar: 0.02, parts: 12 }); key(w, u, top + 0.12, 0.9); w.block(TRIM, u - wide / 2 - 0.2, u + wide / 2 + 0.2, z0 - 0.26, z0, 0.16); holes.push([u - wide / 2 - 0.4, u + wide / 2 + 0.4, z0 - 0.3, top + 0.9]); }
/** The ledges that run around the whole building. */
const LOW = 6.9, MID = 14.8, HIGH = 22.6;
const ledge = (w, z, o = 0.24, h = 0.42, from = 0, to = w.long) => w.course(TRIM, from, to, [[0, z - h], [o, z - h * 0.55], [o, z - h * 0.1], [0.02, z + 0.12]]);
/** A shaped cornice: a slim band, then the overhang. */
const cornice = (w, z, o = 0.55, from = 0, to = w.long) => { w.course(TRIM, from, to, [[0, z - 1.75], [0.12, z - 1.7], [0.2, z - 1.45], [0, z - 1.4]]); w.course(TRIM, from, to, [[0, z - 0.75], [o * 0.45, z - 0.55], [o * 0.6, z - 0.32], [o, z - 0.2], [o, z], [0, z + 0.05]]); };
/** A buttress against a wall: three stages, each farther back, with a sloping top. */
function buttress(w, u, top, { wide = 1, out = [1.6, 1.15, 0.7], from = -5, cap = 0.12, mid = true } = {}) {
  const h = wide / 2, lip = (z, o, back) => { w.block(TRIM, u - h - 0.14, u + h + 0.14, z - 0.34, z - 0.08, o + 0.14); w.block(TRIM, u - h - 0.04, u + h + 0.04, z - 0.08, z + 0.42, o + 0.06, { lean: o + 0.06 - back }); };
  if (from < LOW) { w.block(STONE, u - h, u + h, from, LOW - 0.2, out[0]); lip(LOW, out[0], out[1]); }
  w.block(STONE, u - h, u + h, max(from, LOW), MID, out[1]); if (mid) lip(MID, out[1], out[2]);
  w.block(STONE, u - h * 0.92, u + h * 0.92, MID, top, out[2]);
  if (cap) w.block(TRIM, u - h - cap, u + h + cap, top, top + 0.3, out[2] + cap, { back: -0.55 });
}
/** Battlements with thin caps. */
const teeth = (w, z, from = 0, to = w.long, { high = 0.55, base = 0.95, wide = 0.75, gap = 0.62, out = 0.1 } = {}) => {
  w.block(STONE, from, to, z, z + base, out, { back: -0.5 }); const n = max(1, Math.round((to - from + gap) / (wide + gap))), step = (to - from + gap) / n;
  for (let i = 0; i < n; i++) { const a = from + i * step, b = a + step - gap; w.block(STONE, a, b, z + base, z + base + high, out, { back: -0.45 }); w.block(TRIM, a - 0.05, b + 0.05, z + base + high, z + base + high + 0.12, out + 0.06, { back: -0.5 }); }
};
/** A square pier with a cap, on a corner of a parapet. */
const pier = (x, y, wide, low, high) => { k.prism(STONE, rect(x, y, wide, wide), low, high, { base: true }); k.prism(TRIM, rect(x, y, wide + 0.24, wide + 0.24), high, high + 0.26, { base: true }); };

// ---- The hall: seven bays of three windows a side, between eight buttresses ----

const X0 = -13.35, X1 = 19, Y = 13.1, BAYS = [-13, -8.5, -4, 0.5, 5, 9.5, 14, 18.5], EAVE = 24.5;
for (const south of [true, false]) {
  const w = south ? k.wall(STONE, [X0, -Y], [X1, -Y], -5, EAVE + 0.2) : k.wall(STONE, [X1, Y], [X0, Y], -5, EAVE + 0.2), U = (x) => (south ? x - X0 : X1 - x), holes = [];
  for (let i = 0; i < 7; i++) {
    const u = U(BAYS[i] + 2.25), open = south && i === 1;
    if (open) { w.window(u, 0.3, 2.9, 1.7, { deep: 0.6, glass: DARK, frame: FRAME, jamb: TRIM, bars: 2, rows: 2, bar: 0.12 }); holes.push([u - 1.3, u + 1.3, 0, 3.4]); arched(w, holes, u, 3.75, 5.1, 1.4, { sill: false }); }
    else if (south || i > 5) arched(w, holes, u, 1.7, 5.1, 1.42, { glow: i % 2 === 0 });
    arched(w, holes, u, 8.25, 12.5, 1.42, { glow: i % 3 !== 1 }); arched(w, holes, u, 16.05, 21.05, 1.42, { glass: DARK, glow: true });
  }
  w.done(); speckle(w, 0, EAVE - 2, holes, south ? 11 : 37);
  for (let i = 0; i < 7; i++) {
    const [a, b] = [U(BAYS[i]), U(BAYS[i + 1])].sort((p, q) => p - q), [f, t] = [a + 0.48, b - 0.48];
    ledge(w, LOW, 0.3, 0.5, f, t); ledge(w, MID, 0.26, 0.42, f, t); ledge(w, HIGH - 0.1, 0.16, 0.3, f, t);
    // A row of small blocks under the overhang.
    w.course(TRIM, f, t, [[0, EAVE - 1.02], [0.14, EAVE - 0.98], [0.14, EAVE - 0.86], [0, EAVE - 0.84]]); for (let u = f + 0.15; u < t - 0.2; u += 0.42) w.block(TRIM, u, u + 0.22, EAVE - 0.86, EAVE - 0.58, 0.3);
    w.course(TRIM, f, t, [[0, EAVE - 0.6], [0.4, EAVE - 0.55], [0.45, EAVE - 0.3], [0.68, EAVE - 0.16], [0.68, EAVE], [0, EAVE + 0.06]]); teeth(w, EAVE, f, t);
  }
  for (const x of BAYS) { const u = U(x); buttress(w, u, 27.35); w.block(TRIM, u - 0.62, u + 0.62, EAVE - 0.16, EAVE + 0.04, 1.05); w.block(TRIM, u - 0.56, u + 0.56, EAVE - 0.6, EAVE - 0.16, 0.82); }
}
// The canopy over the south door.
k.box(WHITE, -6.25, -Y - 1.5, 3.4, 3, 3.3, 3.62); k.box(TRIM, -6.25, -Y - 1.5, 3.6, 3.2, 3.62, 3.76); for (let i = 0; i < 16; i++) k.box(SHADE, -7.8 + i * 0.207, -Y - 3.02, 0.09, 0.05, 3.36, 3.52);
// The hall's ends beside the towers, where its corners stand out.
for (const e of [-1, 1]) for (const s of [-1, 1]) {
  const x = e < 0 ? X0 : X1, a = [x, s * Y], b = [x, s * 8.5], w = k.wall(STONE, ...((e > 0 ? s < 0 : s > 0) ? [a, b] : [b, a]), -5, EAVE + 0.2); w.done(); speckle(w, 0, EAVE - 2, [], 71 + e + s * 3);
  for (const [z, o] of [[LOW, 0.3], [MID, 0.26], [HIGH - 0.1, 0.16]]) ledge(w, z, o); w.course(TRIM, 0, w.long, [[0, EAVE - 0.6], [0.4, EAVE - 0.55], [0.68, EAVE - 0.16], [0.68, EAVE], [0, EAVE + 0.06]]); teeth(w, EAVE);
  const u = (e > 0 ? s < 0 : s > 0) ? 0.5 : w.long - 0.5; buttress(w, u, 27.35, { out: e < 0 ? [1.5, 1.05, 0.62] : [0.9, 0.7, 0.45] });
}
// The roof behind the battlements: two slopes a side.
for (const s of [-1, 1]) for (const [[y0, z0], [y1, z1]] of [[[12.6, 24.5], [11.3, 24.5]], [[11.3, 24.5], [4.8, 27.1]], [[4.8, 27.1], [0, 28]]]) { const q = [[X0, s * y0, z0], [X1, s * y0, z0], [X1, s * y1, z1], [X0, s * y1, z1]]; k.quad(ROOF, ...(s < 0 ? q : q.reverse())); }

// ---- The belfries: white wood, a tall window in each side, brackets, and a curved roof with a window in each slope ----

/** `x` is its middle, `low` its floor, `eave` its overhang. `line` is the roof's curve as [half width, up]. */
function belfry(x, low, eave, half, line, dormer, end) {
  const sides = [[0, -1], [1, 0], [0, 1], [-1, 0]].map(([nx, ny]) => { const c = (v, h = half) => [x + nx * h - ny * v, ny * h + nx * v]; return { a: c(-half), b: c(half), nx, ny }; });
  for (const { a, b } of sides) {
    const w = k.wall(WHITE, a, b, low, eave - 0.1), mid = half, z0 = low + 1.15, top = eave - 2.55, holes = [];
    // The window, open behind its bars as in the photos.
    const r = 0.98, spring = top - r; w.window(mid, z0, spring, r * 2, { arch: "round", deep: 0.35, glass: DARK, frame: FRAME, jamb: WHITE, bars: 1, bar: 0.1, parts: 14 });
    k.bar(FRAME, w.p(mid, z0, -0.27), w.p(mid, top, -0.27), 0.2, 0.12); for (const c of [-r / 2, r / 2]) { k.bar(FRAME, w.p(mid + c, z0, -0.28), w.p(mid + c, spring + r * 0.45, -0.28), 0.05, 0.05); for (let i = 1; i < 5; i++) k.bar(FRAME, w.p(mid + c - r / 2, z0 + ((spring - z0) * i) / 4, -0.28), w.p(mid + c + r / 2, z0 + ((spring - z0) * i) / 4, -0.28), 0.05, 0.05); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const q = (v) => { const t = (v / 5) * 1.25; return w.p(mid + c + s * (r / 2) * (1 - 1.25 * (1 - cos(t))), spring + (r / 2) * 1.05 * sin(t), -0.27); }; k.bar(FRAME, q(i), q(i + 1), 0.09, 0.06); } }
    for (const s of [-0.5, 0.5]) k.quad(GLOW, w.p(mid + s * r - 0.3, z0 + 0.4, -0.33), w.p(mid + s * r + 0.3, z0 + 0.4, -0.33), w.p(mid + s * r + 0.3, spring, -0.33), w.p(mid + s * r - 0.3, spring, -0.33));
    w.done();
    for (let i = 0; i < 12; i++) { const q = (R, v) => [mid + R * cos(PI - (v / 12) * PI), spring + R * sin((v / 12) * PI)]; k.quad(WHITE, w.p(...q(r, i), 0.1), w.p(...q(r, i + 1), 0.1), w.p(...q(r + 0.22, i + 1), 0.1), w.p(...q(r + 0.22, i), 0.1)); k.quad(SHADE, w.p(...q(r + 0.22, i), 0.1), w.p(...q(r + 0.22, i + 1), 0.1), w.p(...q(r + 0.22, i + 1), 0), w.p(...q(r + 0.22, i), 0)); }
    key({ ...w, block: (m, ...o) => w.block(WHITE, ...o) }, mid, top + 0.12, 0.9);
    // Flat posts with thin panels between them.
    for (const v of [-half + 0.2, -half + 0.95, -1.5, 1.5, half - 0.95, half - 0.2]) { const wide = Math.abs(v) > half - 0.5 ? 0.34 : 0.26; w.block(WHITE, mid + v - wide / 2, mid + v + wide / 2, low, eave - 1.15, 0.16); w.block(WHITE, mid + v - wide / 2 - 0.08, mid + v + wide / 2 + 0.08, low + 0.95, low + 1.15, 0.22); w.block(WHITE, mid + v - wide / 2 - 0.08, mid + v + wide / 2 + 0.08, eave - 1.5, eave - 1.3, 0.22); 
      // The bracket over each post.
      const [u0, u1] = [mid + v - 0.13, mid + v + 0.13]; let was = [0.14, eave - 1.2]; for (const now of [[0.3, eave - 1.0], [0.36, eave - 0.75], [0.6, eave - 0.5], [0.9, eave - 0.32]]) { k.quad(WHITE, w.p(u0, was[1], was[0]), w.p(u1, was[1], was[0]), w.p(u1, now[1], now[0]), w.p(u0, now[1], now[0])); k.quad(SHADE, w.p(u0, was[1], 0), w.p(u0, was[1], was[0]), w.p(u0, now[1], now[0]), w.p(u0, now[1], 0)); k.quad(SHADE, w.p(u1, was[1], was[0]), w.p(u1, was[1], 0), w.p(u1, now[1], 0), w.p(u1, now[1], now[0])); was = now; } }
    for (const s of [-1, 1]) { const [p, q] = [1.68, half - 1.12].map((v) => mid + s * v).sort((m, n) => m - n); w.block(SHADE, p, q, low + 1.3, eave - 1.7, 0.05); w.block(WHITE, p + 0.09, q - 0.09, low + 1.4, eave - 1.8, 0.07); }
    w.course(WHITE, 0, w.long, [[0, eave - 1.3], [0.1, eave - 1.24], [0.1, eave - 1.12], [0, eave - 1.1]]);
    // The overhang rises to a low gable over the window.
    const O = 0.98, R = 0.8, G = 1.45, h = (u) => max(0, R * (1 - Math.abs(u - mid) / G)), cuts = [-O, mid - G, mid, mid + G, w.long + O];
    for (let i = 0; i + 1 < cuts.length; i++) { const [p, q] = [cuts[i], cuts[i + 1]], [hp, hq] = [h(p), h(q)];
      k.quad(WHITE, w.p(p, eave - 0.3 + hp, O - 0.12), w.p(q, eave - 0.3 + hq, O - 0.12), w.p(q, eave - 0.12 + hq, O), w.p(p, eave - 0.12 + hp, O)); k.quad(WHITE, w.p(p, eave - 0.12 + hp, O), w.p(q, eave - 0.12 + hq, O), w.p(q, eave + 0.06 + hq, O), w.p(p, eave + 0.06 + hp, O));
      k.quad(SHADE, w.p(p, eave - 0.3 + hp, 0), w.p(q, eave - 0.3 + hq, 0), w.p(q, eave - 0.3 + hq, O - 0.12), w.p(p, eave - 0.3 + hp, O - 0.12)); k.quad(SLATE, w.p(p, eave + 0.06 + hp, O), w.p(q, eave + 0.06 + hq, O), w.p(q, eave + 0.06 + hq, -0.9), w.p(p, eave + 0.06 + hp, -0.9)); }
    k.tri(WHITE, w.p(mid - G, eave - 0.3, 0.02), w.p(mid + G, eave - 0.3, 0.02), w.p(mid, eave - 0.3 + R, 0.02));
  }
  // The curved roof, with white wood along its four edges.
  const sq = (h) => rect(x, 0, h * 2, h * 2); k.skin(SLATE, line.map(([h, z]) => [sq(h), z]), { cap: false });
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let q = 0; q + 1 < line.length; q++) k.bar(SLATE, [x + i * line[q][0], j * line[q][0], line[q][1]], [x + i * line[q + 1][0], j * line[q + 1][0], line[q + 1][1]], 0.14);
  // The roof's own windows, each in a small white house with a rounded head.
  const [d0, d1, reach] = dormer;
  for (const { nx, ny } of sides) {
    const P = (v, z, o) => [x + nx * o - ny * v, ny * o + nx * v, z], r = 0.72, spring = d1 - 0.62 - r, W = 1.2, f = reach;
    const w = k.wall(WHITE, P(-W, 0, f).slice(0, 2), P(W, 0, f).slice(0, 2), d0, d1 - 0.75); w.window(W, d0 + 0.42, spring, r * 2, { arch: "round", deep: 0.22, glass: DARK, frame: FRAME, jamb: WHITE, bars: 1, bar: 0.08, parts: 12 });
    k.bar(FRAME, w.p(W, d0 + 0.42, -0.14), w.p(W, spring + r, -0.14), 0.14, 0.08); for (const c of [-r / 2, r / 2]) { k.bar(FRAME, w.p(W + c, d0 + 0.42, -0.15), w.p(W + c, spring + r * 0.4, -0.15), 0.04, 0.04); for (let i = 1; i < 4; i++) k.bar(FRAME, w.p(W + c - r / 2, d0 + 0.42 + ((spring - d0 - 0.42) * i) / 3, -0.15), w.p(W + c + r / 2, d0 + 0.42 + ((spring - d0 - 0.42) * i) / 3, -0.15), 0.04, 0.04); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const q = (v) => { const t = (v / 4) * 1.25; return w.p(W + c + s * (r / 2) * (1 - 1.25 * (1 - cos(t))), spring + (r / 2) * 1.05 * sin(t), -0.14); }; k.bar(FRAME, q(i), q(i + 1), 0.07, 0.05); } }
    k.quad(GLOW, w.p(W - r + 0.12, d0 + 0.7, -0.2), w.p(W + r - 0.12, d0 + 0.7, -0.2), w.p(W + r - 0.12, spring, -0.2), w.p(W - r + 0.12, spring, -0.2)); w.done();
    const back = 1.4, head = [[-W, d1 - 0.75], [-W * 0.92, d1 - 0.45], [-W * 0.62, d1 - 0.14], [0, d1], [W * 0.62, d1 - 0.14], [W * 0.92, d1 - 0.45], [W, d1 - 0.75]];
    for (let i = 0; i + 1 < head.length; i++) { const [p, q] = [head[i], head[i + 1]]; k.tri(WHITE, P(0, d1 - 0.75, f), P(q[0], q[1], f), P(p[0], p[1], f)); k.tri(WHITE, P(0, d1 - 0.75, f), P(p[0], p[1], f), P(q[0], q[1], f)); k.quad(WHITE, P(...p, f + 0.18), P(...q, f + 0.18), P(...q, back), P(...p, back)); k.quad(WHITE, P(...q, f + 0.18), P(...p, f + 0.18), P(...p, back), P(...q, back)); k.bar(WHITE, P(...p, f + 0.12), P(...q, f + 0.12), 0.2, 0.18); }
    for (const s of [-1, 1]) { const q = [P(s * W, d0, f), P(s * W, d0, back), P(s * W, d1 - 0.75, back), P(s * W, d1 - 0.75, f)]; k.quad(WHITE, ...q); k.quad(WHITE, ...[...q].reverse()); w.block(WHITE, W + s * (W - 0.16) - 0.14, W + s * (W - 0.16) + 0.14, d0, d1 - 1.1, 0.12); w.block(WHITE, W + s * (W - 0.12) - 0.24, W + s * (W - 0.12) + 0.24, d1 - 1.1, d1 - 0.8, 0.22); }
    w.block(WHITE, -0.12, 2 * W + 0.12, d0, d0 + 0.22, 0.2); key({ block: (m, ...o) => w.block(WHITE, ...o) }, W, d1 - 0.5, 0.7);
  }
  end(sq);
}
/** The band of stone around a tower's top with its wooden points. */
function crownOf(x, y0, y1, xa, xb, z, tip) {
  const ring = [[xa, y0], [xb, y0], [xb, y1], [xa, y1]];
  for (let i = 0; i < 4; i++) { const w = k.wall(STONE, ring[i], ring[(i + 1) % 4], z - 0.1, z + 0.4); w.done(); const L = w.long; w.block(STONE, 0, L, z, z + 0.7, 0.1, { back: -0.4 }); for (let u = 1.45; u < L - 1.6; u += 1.42) { w.block(STONE, u, u + 0.8, z + 0.7, z + 1.1, 0.1, { back: -0.4 }); w.block(TRIM, u - 0.05, u + 0.85, z + 1.1, z + 1.22, 0.16, { back: -0.45 }); } }
  k.flat(LEAD, ring, z + 0.3);
  for (const [px, py] of ring) { const c = [px - sign(px - x) * 0.45, py - sign(py) * 0.45]; pier(...c, 1.15, z, z + 1.35); k.skin(WHITE, [[rect(...c, 0.86, 0.86), z + 1.6], [rect(...c, 0.86, 0.86), z + 1.78], [rect(...c, 0.02, 0.02), tip]], {}); }
}

// ---- The west end: the great tower with the door, between two eight-sided stair towers ----

for (const s of [-1, 1]) {
  const c = [-16.1, s * 6.6], ring = gon(...c, 3.79, 8), TOP = 29.5;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 8], m = [(a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1]], n = [m[0] / 3.5, m[1] / 3.5], flat = Math.abs(n[0]) > 0.9 || Math.abs(n[1]) > 0.9, hidden = n[1] * s < -0.5 || n[0] > 0.9, w = k.wall(STONE, a, b, -5, TOP + 0.1), holes = [], u = w.long / 2;
    if (!hidden) for (const [z0, top] of [[1.3, 5.5], [8.3, 12.9], [16.1, 20.5], [23.9, 26.7]]) flat ? arched(w, holes, u, z0, top, 1.06, { glow: z0 > 8 }) : niche(w, holes, u, z0, top, 1.06);
    w.done(); speckle(w, 0, 27.5, holes, 101 + i * 3 + s); ledge(w, LOW, 0.3, 0.5); ledge(w, MID); ledge(w, HIGH); cornice(w, TOP, 0.5); teeth(w, TOP, 0, w.long, { base: 0.75, high: 0.5, wide: 0.7, gap: 0.55, out: 0.06 });
  });
  k.flat(LEAD, ring, TOP + 0.2);
}
{
  const F = -21.9, B = -12.6, H = 4.4, TOP = 33;
  for (const [a, b, which] of [[[F, H], [F, -H], "front"], [[F, -H], [B, -H], "side"], [[B, -H], [B, H], "back"], [[B, H], [F, H], "side"]]) {
    const w = k.wall(STONE, a, b, which === "back" ? 23 : -5, TOP), holes = [], u = w.long / 2;
    if (which === "front") {
      // The door, under a fan window and a ring of long stones.
      w.window(u, 0.35, 3.95, 2.3, { arch: "round", deep: 0.7, glass: BLIND, frame: FRAME, jamb: WHITE, bars: 1, bar: 0.14, parts: 16 }); holes.push([u - 2.1, u + 2.1, 0, 6.4]);
      for (const v of [-1, 1]) { const [p, q] = [u + v * 0.05, u + v * 1.02].sort((m, n) => m - n); w.block(DOOR, p, q, 0.35, 3.7, -0.55, { back: -0.68 }); for (const [z0, z1] of [[0.6, 1.5], [1.7, 2.6], [2.8, 3.5]]) { w.block(SHADE, p + 0.14, q - 0.14, z0, z1, -0.52, { back: -0.6 }); w.block(DOOR, p + 0.22, q - 0.22, z0 + 0.08, z1 - 0.08, -0.5, { back: -0.6 }); } w.block("gold #a98a4c", u + v * 0.12 - 0.03, u + v * 0.12 + 0.03, 1.5, 1.95, -0.46, { back: -0.55 }); for (let i = 0; i < 5; i++) { const q2 = (t) => { const g = (t / 5) * 1.2; return w.p(u + v * 1.1 * (1 - (1 - cos(g)) * 1.35) , 3.95 + 1.08 * sin(g), -0.6); }; k.bar(FRAME, q2(i), q2(i + 1), 0.08, 0.06); } }
      w.block(FRAME, u - 1.15, u + 1.15, 3.7, 3.95, -0.48, { back: -0.68 });
      for (let i = 0; i < 13; i++) { const [f, t] = [i + 0.06, i + 0.94].map((v) => PI - (v / 13) * PI), q = (R, g) => [u + R * cos(g), 3.95 + R * sin(g)]; k.quad(TRIM, w.p(...q(1.25, f), 0.07), w.p(...q(1.25, t), 0.07), w.p(...q(1.72, t), 0.07), w.p(...q(1.72, f), 0.07)); }
      for (const v of [-1, 1]) for (let i = 0; i < 9; i++) { const [p, q] = [u + v * 1.25, u + v * (i % 2 ? 1.62 : 1.74)].sort((m, n) => m - n); w.block(TRIM, p, q, 0.35 + i * 0.4, 0.72 + i * 0.4, 0.07); }
      hood(w, u, 3.95, 1.75, 0.2, 0.18, 16); key(w, u, 5.35, 1.5);
      arched(w, holes, u, 8.3, 13.3, 2.35, { twin: true, glow: true }); arched(w, holes, u, 16.1, 20.9, 2.15, { twin: true, glow: true }); arched(w, holes, u, 24.3, 28.1, 1.8, { twin: true, glow: true });
    }
    w.done(); speckle(w, which === "back" ? 28 : 0, 31, holes, 211 + a[1]);
    if (which !== "back") { ledge(w, LOW, 0.34, 0.6); ledge(w, MID); ledge(w, HIGH); } cornice(w, TOP, 0.62);
    // Double buttresses hold each front corner.
    if (which === "front") for (const v of [0.62, w.long - 0.62]) { buttress(w, v, 31.2, { wide: 1.2, out: [1.75, 0.95, 0.42], cap: 0 }); w.block(TRIM, v - 0.72, v + 0.72, 30.9, 31.3, 0.52); }
    if (which === "side") { const v = a[0] === F ? 0.62 : w.long - 0.62; buttress(w, v, 31.2, { wide: 1.2, out: [1.0, 0.7, 0.36], cap: 0 }); w.block(TRIM, v - 0.72, v + 0.72, 30.9, 31.3, 0.46); }
  }
  crownOf((F + B) / 2, -H - 0.1, H + 0.1, F - 0.1, B + 0.1, TOP, 36);
  belfry(-17.2, 33.3, 41.5, 3.4, [[3.5, 41.55], [3.02, 42.25], [2.76, 43.1], [2.6, 44.1], [2.55, 45], [2.48, 45.9], [2.32, 46.8], [2.06, 47.6], [1.78, 48.3], [1.6, 49]], [42.75, 47.35, 3.3], (sq) => {
    k.skin(WHITE, [[sq(1.62), 48.95], [sq(1.68), 49.25], [sq(1.92), 49.5], [sq(1.92), 49.68]]);
    // The iron cresting.
    const h = 1.72; for (const [ax, ay, bx, by] of [[-h, -h, h, -h], [h, -h, h, h], [h, h, -h, h], [-h, h, -h, -h]]) { for (const z of [49.75, 50.12]) k.bar(IRON, [-17.2 + ax, ay, z], [-17.2 + bx, by, z], 0.045); for (let i = 0; i < 9; i++) { const t = i / 9, x = -17.2 + ax + (bx - ax) * t, y = ay + (by - ay) * t; k.bar(IRON, [x, y, 49.68], [x, y, i ? 50.3 : 50.75], i ? 0.045 : 0.07); if (!i) k.bar(IRON, [x - 0.15, y, 50.55], [x + 0.15, y, 50.55], 0.05); } }
  });
}

// ---- The east end: a taller tower between two square blocks. The hill hides its lowest 12 m ----

for (const s of [-1, 1]) {
  const [xa, xb] = [18.9, 27.95], [near, far] = [s * 4.6, s * 10.4], TOP = 30.9;
  const list = s < 0 ? [[[xa, far], [xb, far], "side"], [[xb, far], [xb, near], "east"]] : [[[xb, far], [xa, far], "side"], [[xb, near], [xb, far], "east"]]; list.push(s < 0 ? [[xa, near], [xa, far], "west"] : [[xa, far], [xa, near], "west"]);
  for (const [a, b, which] of list) {
    const w = k.wall(STONE, a, b, which === "west" ? 23 : -5, TOP), holes = [], U = (x) => (s < 0 ? x - xa : xb - x);
    if (which === "side") { for (const x of [21.6, 24.6]) { arched(w, holes, U(x), 8.3, 12.6, 1.2, { glow: true }); arched(w, holes, U(x), 16.1, 20.7, 1.2, { glow: x > 22 }); arched(w, holes, U(x), 24.2, 28, 1.2, { glass: DARK, glow: true }); }
      if (s < 0) { const u = U(23.2); w.window(u, 0.3, 2.55, 3.3, { arch: "round", deep: 0.7, glass: BLIND, frame: FRAME, jamb: TRIM, bars: 1, bar: 0.12, parts: 16 }); for (const v of [-1.1, 0, 1.1]) k.bar(FRAME, w.p(u + v, 0.3, -0.6), w.p(u + v, 3.6, -0.6), 0.09, 0.08); for (const v of [-0.55, 0.55]) for (const q of [-1, 1]) for (let i = 0; i < 5; i++) { const g = (t) => w.p(u + v * 1.5 + q * 0.8 * (1 - (1 - cos((t / 5) * 1.25)) * 1.4), 2.3 + 1.3 * sin((t / 5) * 1.25), -0.6); k.bar(FRAME, g(i), g(i + 1), 0.07, 0.06); } hood(w, u, 2.55, 2.05); key(w, u, 4.35, 1.1); holes.push([u - 2.4, u + 2.4, 0, 5.2]); } }
    else if (which === "east") { const u = w.long / 2 + (s < 0 ? -0.35 : 0.35); w.window(u, 14.9, 20.4, 1.45, { arch: "round", deep: 0.5, glass: DARK, frame: FRAME, jamb: STONE, bars: 1, bar: 0.1 }); w.block(DOOR, u - 0.66, u + 0.66, 14.9, 19.9, -0.38, { back: -0.48 }); for (const v of [-0.33, 0.33]) for (const [z0, z1] of [[15.2, 16.9], [17.2, 19.6]]) w.block(SHADE, u + v - 0.24, u + v + 0.24, z0, z1, -0.35, { back: -0.42 }); hood(w, u, 20.4, 1.1); key(w, u, 21.5, 1); holes.push([u - 1.6, u + 1.6, 14, 22.4]); arched(w, holes, u, 24.2, 28, 1.1, { big: true, glow: true }); }
    w.done(); speckle(w, which === "west" ? 27 : 0, 29, holes, 301 + s * 7 + a[0]);
    if (which !== "west") { ledge(w, LOW, 0.3, 0.5); ledge(w, MID); ledge(w, HIGH); const v = which === "side" ? U(xb - 0.55) : s < 0 ? 0.55 : w.long - 0.55; buttress(w, v, TOP - 1.7, { wide: 1.05, out: which === "side" ? [1.2, 0.75, 0.36] : [0.9, 0.6, 0.34], cap: 0 }); }
    cornice(w, TOP, 0.55); teeth(w, TOP, 0.9, w.long - 0.9, { base: 0.75, high: 0.5 });
  }
  k.flat(LEAD, [[xa, near], [xb, near], [xb, far], [xa, far]], TOP + 0.2); for (const x of [xa + 0.45, xb - 0.45]) pier(x, far - s * 0.45, 1.25, TOP, 32.75);
}
{
  const F = 28.35, B = 18.9, H = 4.7, TOP = 34.7;
  for (const [a, b, which] of [[[F, -H], [F, H], "front"], [[F, H], [B, H], "side"], [[B, H], [B, -H], "back"], [[B, -H], [F, -H], "side"]]) {
    const w = k.wall(STONE, a, b, which === "front" ? -5 : 27, TOP), holes = [], u = w.long / 2;
    if (which === "front") { arched(w, holes, u, 17, 22, 2, { twin: true, glow: true }); arched(w, holes, u, 25.1, 30.4, 2, { twin: true, glass: DARK, glow: true }); }
    w.done(); speckle(w, which === "front" ? 12 : 31, 33, holes, 401 + a[1]);
    if (which === "front") { ledge(w, 23.7, 0.2); ledge(w, MID); for (const v of [0.5, w.long - 0.5]) { buttress(w, v, 32.9, { wide: 0.95, out: [1.2, 0.7, 0.38], cap: 0 }); w.block(TRIM, v - 0.6, v + 0.6, 32.6, 33, 0.5); } }
    cornice(w, TOP, 0.62);
  }
  crownOf((F + B) / 2, -H - 0.08, H + 0.08, F, B, TOP, 37.4);
  belfry(23.6, 35, 43.6, 3.4, [[3.5, 43.65], [3.02, 44.35], [2.76, 45.2], [2.6, 46.2], [2.55, 47.1], [2.48, 48], [2.3, 48.9], [2, 49.7], [1.68, 50.4], [1.5, 51]], [44.85, 49.45, 3.15], (sq) => {
    k.skin(WHITE, [[sq(1.52), 50.95], [sq(1.58), 51.25], [sq(1.8), 51.5], [sq(1.8), 51.68], [sq(1.35), 51.72]]);
    for (const [nx, ny] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const P = (v, z, o) => [23.6 + nx * o - ny * v, ny * o + nx * v, z]; k.tri(WHITE, P(-0.75, 51.68, 1.82), P(0.75, 51.68, 1.82), P(0, 52.2, 1.82)); for (const v of [-1, 1]) { const q = [P(v * 0.75, 51.68, 1.82), P(0, 52.2, 1.82), P(0, 52.2, 0.6), P(v * 0.75, 51.68, 0.6)]; k.quad(SLATE, ...q); k.quad(SLATE, ...[...q].reverse()); } }
    k.skin(SLATE, [[sq(1.4), 51.7], [sq(1.02), 52.05], [sq(0.68), 52.5], [sq(0.46), 52.95], [sq(0.38), 53.2]]); k.skin(WHITE, [[sq(0.52), 53.2], [sq(0.56), 53.38], [sq(0.36), 53.45]], { base: true });
    k.lathe(IRON, 23.6, 0, [[0.24, 53.42], [0.12, 53.6], [0.2, 53.72], [0.2, 53.8], [0.1, 53.9], [0.16, 54.05], [0.16, 54.12], [0.09, 54.2], [0.13, 54.35], [0.12, 54.6], [0.01, 55.7]], 10);
  });
}

// ---- The low rooms on the north side, partly renovated from 2021 to 2024 ----
// A simple shape on purpose: plain walls, a plain edge, flat roofs at their heights in the scan, and one plain opening for the doors.
{
  const N = 26.2, PLAIN = "flood #e4dac3", EDGE = "stone #ede5d2";
  const low = (ring, roof) => { k.prism(PLAIN, ring, -5, roof, { cap: false }); k.flat(ROOF, ring, roof - 0.02); k.molding(EDGE, ring, [[0, roof - 0.35], [0.12, roof - 0.35], [0.12, roof + 0.02], [-0.4, roof + 0.02], [-0.4, roof - 0.05]]); };
  low([[-2.3, 13.1], [31, 13.1], [32.6, 25 + N], [20, 25 + N], [20, 34.6 + N], [4.5, 34.6 + N], [4.5, 19 + N], [-2.3, 19 + N]], 6.6);
  low([[8.4, 23.4 + N], [16.6, 23.4 + N], [16.6, 36.3 + N], [8.4, 36.3 + N]], 8.6);
  k.prism(DARK, rect(12.5, 36.3 + N, 2.7, 0.12), 0, 2.9);
}
k.save(out);

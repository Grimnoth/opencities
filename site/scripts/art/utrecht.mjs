// Draws Utrecht's landmarks: the Dom Tower, the Dom Church, De Inktpot and Rijn en Zon windmill.
//   node site/scripts/art/utrecht.mjs FOLDER [name]
// Saves a .glb file for each in FOLDER and puts it on the map. With a name, such as tower, it does only that one. DRAW_ONLY=1 saves the files and leaves the map alone. Run all of it again after "npm run new", which takes the models off the map.
// Outlines and roofs are measured from 3DBAG's roof planes (CC BY 4.0) and the half-meter laser scan AHN4 (CC0). Windows, ornaments and colors are estimated from openly licensed photos, which LESSONS.md of the place lists.
// Each building has axes of its own: x along one side and y a quarter turn to the left of it, in meters from `at`. It is turned into place at the end.
import fs from "node:fs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { gothic, ngon, square } from "./gothic.mjs";
import { box, bow, grow, lift, sides } from "./masonry.mjs";

const folder = process.argv[2], only = process.argv[3];
if (!folder) { console.error("Name a folder for the models"); process.exit(1); }
const PLACE = new URL("../../../places/nl/utrecht", import.meta.url).pathname, { PI, cos, sin, max, min, abs, hypot, round: near } = Math;
const BAG = "https://docs.3dbag.nl/en/copyright/", CREDIT = "3DBAG by tudelft3d and 3DGI", [SOUTH, EAST, NORTH, WEST] = [0, 1, 2, 3];

/** The shared Gothic tools, with bars whose faces point outward, as in amsterdam.mjs. */
function tools() {
  const k = gothic(), { s } = k, unit = (v) => { const l = hypot(...v); return v.map((q) => q / l); }, cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  s.bar = (m, a, b, w, h = w) => {
    const d = unit(b.map((v, i) => v - a[i])), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, d), at = (p, i, j) => p.map((v, n) => v + (side[n] * i * w) / 2 + (up[n] * j * h) / 2), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.forEach(([i, j], n) => { const [x, y] = c[(n + 1) % 4]; s.quad(m, at(a, x, y), at(a, i, j), at(b, i, j), at(b, x, y)); });
    s.quad(m, ...[...c].reverse().map(([i, j]) => at(b, i, j))); s.quad(m, ...c.map(([i, j]) => at(a, i, j)));
  };
  return k;
}

async function save(k, id, name, building, at, turn, notes, o = {}) {
  k.turn(turn);
  notes = `Drawn in code by site/scripts/art/utrecht.mjs. ${notes}`;
  if (notes.length > 600) throw new Error(`${id}: the notes have ${notes.length} characters`);
  const file = `${folder}/${id}.glb`;
  fs.writeFileSync(file, k.save());
  let n = 0, high = 0; for (const p of k.s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); }
  console.log(`${id}: ${near(n)} triangles, ${high.toFixed(2)} m tall`);
  if (!process.env.DRAW_ONLY) await addLandmark(PLACE, file, { id, name, building, at, by: "trxphxle", credit: CREDIT, source: BAG, license: "CC-BY-4.0", ...o, notes }, console.log);
}
/** A spot [x, y] of a building's own axes as [lat, lon]. */
const spot = ([lat, lon], turn, [x, y]) => { const a = (turn * PI) / 180, e = x * cos(a) - y * sin(a), n = x * sin(a) + y * cos(a); return [near((lat + n / 111230) * 1e6) / 1e6, near((lon + e / (111320 * cos((lat * PI) / 180))) * 1e6) / 1e6]; };

/** An upright plane that runs from a spot in a direction: u meters along it, and d meters to the right of it. */
const along = ([x, y], [dx, dy]) => ({ at: (u, h, d = 0) => [x + dx * u + dy * d, h, -(y + dy * u - dx * d)] });
/** A pointed window with stone bars, for the holes of `wall`. */
const lancet = (k, f, u, w, y0, y1, o = {}) => k.hole(f, { u, w, y0, y1, rise: o.rise ?? w * 0.85 }, o.deep ?? 0.6, (h, d) => k.glazing(f, h, d, { lights: 2, cross: 0, thick: 0.16, bar: o.bar, ...o }));
/** An openwork railing on a wall: a foot, thin posts and a rail. */
function railing(k, m, f, u0, u1, y, tall = 1.5, d = 0) { k.block(m, f, u0, u1, y, y + 0.25, d - 0.35, d); k.block(m, f, u0, u1, y + tall - 0.22, y + tall, d - 0.35, d + 0.05); k.row(m, f, u0, u1, 0.62, 0.17, y + 0.25, y + tall - 0.22, d - 0.28, d - 0.06); }
/** A steep stone gable over a window, open in the middle. */
function wimperg(k, m, f, u, w, y, top, d = 0.12) { for (const e of [-1, 1]) k.slab(m, f, e > 0 ? [[u + w / 2, y], [u + w / 2 + 0.3, y], [u, top], [u, top - 0.75]] : [[u, top - 0.75], [u, top], [u - w / 2 - 0.3, y], [u - w / 2, y]], d - 0.15, d + 0.12); k.hoop(m, f, [u, y + (top - y) * 0.4], [[w * 0.15, d + 0.05], [w * 0.15 - 0.13, d + 0.05]], 12); const [x, , z] = f.at(u, 0, d); k.turned(m, x, -z, [[0.12, top - 0.2], [0.12, top + 0.5], [0.32, top + 0.7], [0.12, top + 0.9], [0.02, top + 1.3]], 6); }
/** A roof with a straight ridge over a rectangle, along "x" or "y". `hip` lists how far each end slopes in, and without it the end is a wall. */
function ridge(k, m, wall, [x0, x1, y0, y1], low, top, dir, { at, hip = [0, 0], over = 0 } = {}) {
  const P = dir === "x" ? (a, b, y) => [a, y, -b] : (a, b, y) => [b, y, -a], [a0, a1, b0, b1] = dir === "x" ? [x0, x1, y0, y1] : [y0, y1, x0, x1], c = at ?? (b0 + b1) / 2, [p, q] = [a0 + hip[0], a1 - hip[1]], up = (s) => (dir === "x" ? s : [...s].reverse());
  const quad = (...s) => k.s.quad(m, ...up(s)), tri = (w, ...s) => k.s.tri(w, ...up(s));
  quad(P(a0, b0 - over, low), P(a1, b0 - over, low), P(q, c, top), P(p, c, top)); quad(P(a1, b1 + over, low), P(a0, b1 + over, low), P(p, c, top), P(q, c, top));
  tri(hip[1] ? m : wall, P(a1, b0, low), P(a1, b1, low), P(q, c, top)); tri(hip[0] ? m : wall, P(a0, b1, low), P(a0, b0, low), P(p, c, top));
}
/** A dial of gold bars that you can see through, with hands at ten past ten. */
function clock(k, f, u, y, r, d) {
  const GOLD = "gold #d2a94e", DARK = "metal #2c2f33";
  for (const q of [1, 0.66]) { k.hoop(DARK, f, [u, y], [[r * q + 0.12, d], [r * q + 0.12, d + 0.1], [r * q - 0.12, d + 0.1], [r * q - 0.12, d]], 28); k.hoop(GOLD, f, [u, y], [[r * q + 0.05, d + 0.12], [r * q - 0.05, d + 0.12]], 28); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI, p = (q) => f.at(u + cos(a) * r * q, y + sin(a) * r * q, d + 0.12); k.s.bar(GOLD, p(0.71), p(0.95), r * 0.09, 0.05); }
  for (const [a, l] of [[150, 0.55], [30, 0.85]]) k.s.bar(GOLD, f.at(u, y, d + 0.2), f.at(u + cos((a * PI) / 180) * r * l, y + sin((a * PI) / 180) * r * l, d + 0.2), r * 0.1, 0.05);
}

const draw = {
  // x runs east to the church, y north. Stages end at 38.60, 68.08 and 94.08 m, as published.
  async tower() {
    const k = tools(), { s } = k, BRICK = "brick #97806a", NICHE = "brick #8b7058", STONE = "ashlar #b3a68f", FINE = "stone #bdb19b", DEEP = "stone #6d6259", GLOW = "lamp #b79f7f", A = 9.75, B = 8.4, blind = (f) => (h, d) => k.face(NICHE, f, k.arched(h.u, h.w, h.y0, h.y1, h.rise), d);
    const niche = (f, u, w, y0, y1, deep = 0.7) => k.hole(f, { u, w, y0, y1, rise: w * 0.72 }, deep, blind(f)), trim = (f, u, w, y0, y1, wide = 0.32) => k.frame(FINE, f, { u, w, y0, y1, rise: w * 0.72 }, wide, 0.08, { teeth: 0.16 });
    // The lower square: two tiers of tall niches, and the gate that the street runs through.
    sides(square([0, 0], A)).forEach((f, i) => {
      const gate = i === EAST || i === WEST, open = gate ? [{ u0: -2.1, u1: 2.1, y0: -0.3, y1: 7.6, deep: A, arch: true, rise: 2.6, open: true, side: DEEP }] : [], list = [[-8.35, 1.15, 9.2, 21.8], [-5.4, 2.7, 8.2, 22.6], [5.4, 2.7, 8.2, 22.6], [8.35, 1.15, 9.2, 21.8], [-8.35, 1.15, 26, 35.6], [-5.4, 2.7, 25.8, 36.2], [5.4, 2.7, 25.8, 36.2], [8.35, 1.15, 26, 35.6], [0, 4.1, gate ? 9.4 : 8.2, 23]];
      k.wall(BRICK, f, -A, A, -0.3, 38.6, 0, [...open, ...list.map(([u, w, a, b]) => niche(f, u, w, a, b)), lancet(k, f, 0, 4.1, 25.8, 36.9, { deep: 0.8, lights: 4, bar: FINE, glass: DEEP })]);
      for (const [u, w, a, b] of [...list, [0, 4.1, 25.8, 36.9]]) trim(f, u, w, a, b);
      k.block(FINE, f, -0.12, 0.12, gate ? 9.4 : 8.2, 21.4, -0.7, -0.5); if (gate) k.hoop(FINE, f, [0, 5], [[2.6, 0], [2.6, 0.12], [2.1, 0.12], [2.1, 0]], 16, 0, 0.5);
      for (const e of [-1, 1]) k.quoins(FINE, f, e, 0, 37.6, 0.06, [0.75, 0.45], 0.9);
      k.block(STONE, f, -A, A, -0.3, 1.6, 0, 0.18); k.mould(FINE, f, -A, A, [[0, 24], [0.22, 24.2], [0.22, 24.5], [0, 24.9]]); k.mould(FINE, f, -A - 0.3, A + 0.3, [[0, 37.6], [0.35, 38], [0.35, 38.5], [-1.4, 38.6]]);
      railing(k, FINE, f, -A, A, 38.6, 2.3, 0.2); for (const u of [-6.5, -3.25, 0, 3.25, 6.5]) { const [x, , z] = f.at(u, 0, 0); k.pinnacle(FINE, [x, -z], 0.26, 38.6, 4.1); }
    });
    for (const [x, y] of square([0, 0], A - 0.2)) k.pinnacle(FINE, [x, y], 0.62, 38.6, 7.4);
    // The upper square: three tall bays on every side, with louvers and a dial in the middle one.
    sides(square([0, 0], B)).forEach((f) => {
      const bay = (u, w, top, o) => lancet(k, f, u, w, 42.6, top, { deep: 0.75, bar: FINE, ...o });
      k.wall(BRICK, f, -B, B, 38.6, 68.08, 0, [bay(-5.25, 2.7, 65, { glass: NICHE }), bay(5.25, 2.7, 65, { glass: NICHE }), bay(0, 3.9, 65.9, { deep: 1.3, lights: 3, glass: "metal #4a4540" })]);
      for (const [u, w, t] of [[-5.25, 2.7, 65], [5.25, 2.7, 65], [0, 3.9, 65.9]]) k.frame(FINE, f, { u, w, y0: 42.6, y1: t, rise: w * 0.85 }, 0.4, 0.1, { teeth: 0.2 });
      for (let y = 43.6; y < 62; y += 1.15) k.block("wood #6a5b4d", f, -1.9, 1.9, y, y + 0.3, -1.25, -0.95);
      for (const u of [-5.25, 5.25]) for (const y of [49, 57]) k.block(FINE, f, u - 1.35, u + 1.35, y, y + 0.3, -0.75, -0.5);
      for (const e of [-1, 1]) k.quoins(FINE, f, e, 38.7, 67, 0.06, [0.8, 0.5], 0.9);
      k.mould(FINE, f, -B, B, [[0, 41], [0.2, 41.2], [0.2, 41.5], [0, 41.9]]); k.mould(FINE, f, -B - 0.3, B + 0.3, [[0, 66.9], [0.38, 67.4], [0.38, 67.95], [-1.6, 68.08]]); clock(k, f, 0, 53.6, 2.15, 0.12);
      railing(k, FINE, f, -B, B, 68.08, 2.3, 0.22); for (const u of [-5.6, -2.8, 0, 2.8, 5.6]) { const [x, , z] = f.at(u, 0, 0); k.pinnacle(FINE, [x, -z], 0.24, 68.08, 4); }
    });
    for (const [x, y] of square([0, 0], B - 0.2)) k.pinnacle(FINE, [x, y], 0.58, 68.08, 7);
    k.lid(STONE, square([0, 0], A), 38.62); k.lid(STONE, square([0, 0], B), 68.1);
    // The lantern: eight walls that are nearly all window, and you see the sky through them.
    const R = 7, L = ngon([0, 0], R, 8), I = ngon([0, 0], R - 1.05, 8), hole = { u: 0, w: 3.7, y0: 71.4, y1: 93.2, rise: 4 }, cut = (deep, side) => ({ u0: -1.85, u1: 1.85, y0: 71.4, y1: 93.2, rise: 4, arch: true, deep, side });
    sides(L).forEach((f) => {
      const e = f.long / 2; k.wall(STONE, f, -e, e, 68.08, 95.4, 0, [cut(1.05, FINE)]); k.frame(FINE, f, hole, 0.3, 0.1, { teeth: 0.12 });
      for (const u of [-0.62, 0.62]) k.block(FINE, f, u - 0.12, u + 0.12, 71.4, 90.6, -0.65, -0.4); for (const y of [76.4, 82, 87]) k.block(FINE, f, -1.85, 1.85, y, y + 0.35, -0.65, -0.4);
      for (const c of [-1.23, 0, 1.23]) k.hoop(FINE, f, [c, 89.2], [[0.62, -0.4], [0.44, -0.4]], 8, 0, 0.5); k.hoop(FINE, f, [0, 90.9], [[0.85, -0.4], [0.65, -0.4]], 14); k.hoop(FINE, f, [0, 90.9], [[0.85, -0.65], [0.65, -0.65]], 14);
      wimperg(k, FINE, f, 0, 4.6, 92.2, 98.2, 0.12); k.mould(FINE, f, -e, e, [[0, 94.6], [0.3, 95], [0.3, 95.4], [-1.05, 95.5]]); railing(k, FINE, f, -e, e, 95.4, 1.6, 0.15);
      for (const u of [-1.23, 0, 1.23]) k.block(FINE, f, u - 0.2, u + 0.2, 68.4, 71, 0, 0.12);
    });
    for (const f of sides([...I].reverse())) k.wall(GLOW, f, -f.long / 2, f.long / 2, 68.08, 95.4, 0, [cut(0.02)]);
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI, q = (R + 0.15) / cos(PI / 8), c = [q * cos(a), q * sin(a)], t = (a * 180) / PI; k.square(FINE, ...c, [[0.62, 68.08], [0.62, 80], [0.5, 80.6], [0.5, 95.6]], t); k.pinnacle(FINE, c, 0.4, 95.4, 6); }
    // The bells of the carillon hang in it.
    for (const [x, y, z, r] of [[-1.6, 1.2, 76, 0.9], [1.7, 1, 76, 0.8], [0, -1.8, 76, 0.85], [-1.4, -0.8, 80.6, 0.6], [1.5, -0.9, 80.6, 0.6], [0.2, 1.6, 80.6, 0.55]]) k.turned("copper #6f6a4d", x, y, [[r, z], [r * 0.75, z + r * 0.4], [r * 0.6, z + r * 1.1], [r * 0.2, z + r * 1.5]], 10);
    for (const z of [77.4, 81.6]) for (const y of [-1.6, 0, 1.6]) s.bar("metal #5c5852", [-5.6, z, y], [5.6, z, y], 0.22);
    k.lid(STONE, I, 95.42);
    // The spire, a cross and the weathercock.
    k.lathe("slate #6e6f70", [0, 0], 8, [[5.2, 95.6], [4.9, 97], [0.3, 106.4], [0.22, 106.75]]); for (const f of sides(ngon([0, 0], 3.2, 8)).filter((_, i) => i % 2 === 0)) { k.block("lead #767c81", f, -0.45, 0.45, 100.2, 101.4, -0.6, 0.25); k.slab("lead #767c81", f, [[-0.6, 101.4], [0.6, 101.4], [0, 102.3]], -1, 0.3); }
    k.turned("gold #cfa545", 0, 0, [[0.02, 106.6], [0.42, 107], [0.42, 107.3], [0.02, 107.7]], 10); k.turned("metal #45494d", 0, 0, [[0.09, 106.7], [0.05, 111.7]], 6);
    s.bar("metal #45494d", [0, 109.3, -1.05], [0, 109.3, 1.05], 0.1); s.bar("metal #45494d", [-1.05, 109.3, 0], [1.05, 109.3, 0], 0.1); for (const [a, b] of [[1.05, 0], [-1.05, 0], [0, 1.05], [0, -1.05]]) k.turned("gold #cfa545", a, b, [[0.02, 109.1], [0.15, 109.3], [0.02, 109.5]], 6);
    k.slab("gold #cfa545", along([-0.55, 0], [1, 0]), [[0, 111.75], [0.35, 111.6], [0.8, 111.65], [0.95, 111.95], [1.1, 112.05], [0.92, 112.32], [0.72, 112.1], [0.4, 111.95], [0.1, 112.25]], -0.04, 0.04);
    const at = [52.090654, 5.121312], turn = 18.3;
    return save(k, "dom-tower", "Dom Tower", "w262779230", at, turn, "The stages end at 38.60, 68.08 and 94.08 m and the top is at 112.32 m, as published. Widths follow the map's outline, because the laser scans saw the tower in scaffolding. Niches, tracery, dials, bells and colors are estimated from openly licensed photos.", { gates: [{ width: 4, height: 6.4, ends: [spot(at, turn, [-A - 1, 0]), spot(at, turn, [A + 1, 0])] }] });
  },

  // x runs east through the choir, y north. The tower stands to the west, where the nave was until 1674.
  async church() {
    const k = tools(), { s } = k, STONE = "ashlar #958b7a", PALE = "ashlar #b5a78b", FINE = "stone #a49a87", BRICK = "brick #94674f", SLATE = "slate #62645f", GLASS = "glass #3a4248", BOT = -0.5, win = (f, u, w, a, b, o = {}) => lancet(k, f, u, w, a, b, { bar: FINE, glass: GLASS, ...o });
    const C = [13.7, 6.85], RAD = 6.85, spoke = (deg, r) => [C[0] + r * cos((deg * PI) / 180), C[1] + r * sin((deg * PI) / 180)], AT = (f, u, d = 0) => { const [x, , z] = f.at(u, 0, d); return [x, -z]; };
    /** A wall with windows, a gable over each, a railing and pinnacles between them. */
    const high = (f, u0, u1, y0, wins, posts, m = STONE) => {
      k.wall(m, f, u0, u1, y0, 30.4, 0, wins.map(([u, w, a, b, o]) => win(f, u, w, a, b, o))); for (const [u, w, a, b] of wins) { k.frame(FINE, f, { u, w, y0: a, y1: b, rise: w * 0.85 }, 0.3, 0.12, { teeth: 0 }); wimperg(k, FINE, f, u, w + 0.7, b - w * 0.55, 32.3, 0.12); }
      k.mould(FINE, f, u0, u1, [[0, 29.9], [0.35, 30.2], [0.35, 30.5], [-0.9, 30.6]]); railing(k, FINE, f, u0, u1, 30.5, 1.4, 0.2); for (const u of posts) { k.block(FINE, f, u - 0.35, u + 0.35, y0, 30.4, 0, 0.45); k.pinnacle(FINE, AT(f, u, 0.1), 0.3, 30.4, 4.6); }
    };
    // The transept, 49 m from end to end, with the bricked-up arch of the lost nave in its west wall.
    const T = box(-23.4, -7.9, -18.4, 31), t = sides(T), mid = 6.3, w = t[WEST], W = (y) => mid - y;
    high(w, W(31), W(13.9), BOT, [[W(28.2), 2.5, 14.5, 27], [W(23.3), 4, 14.5, 27.4], [W(17.4), 4, 14.5, 27.4]], [W(30.4), W(26.2), W(20.4), W(14.6)]); high(w, W(-0.2), W(-18.4), BOT, [[W(-3.8), 4, 14.5, 27.4], [W(-9.6), 4, 14.5, 27.4], [W(-14.7), 2.8, 14.5, 27]], [W(-1), W(-6.7), W(-12.4), W(-17.6)]);
    for (const [a, b] of [[31, 13.9], [-0.2, -18.4]]) k.block("lead #7d8487", w, W(a), W(b), 13.6, 14, 0, 0.35);
    { k.wall(BRICK, w, W(13.9), W(-0.2), BOT, 30.4, 0.02, []); k.slab(BRICK, w, [[W(13.9), 30.4], [W(-0.2), 30.4], [W(6.85), 41.9]], -0.9, 0.05); const c = W(6.85); k.block("brick #87594a", w, c - 4.6, c + 4.6, BOT, 21, 0.02, 0.03); k.face("brick #87594a", w, k.arched(c, 9.4, 20.9, 27.4, 6.4), 0.06); k.frame("brick #a9704f", w, { u: c, w: 9.4, y0: BOT, y1: 27.4, rise: 6.4 }, 0.7, 0.14, { teeth: 0, sill: 0 });
      for (const e of [-1, 1]) { k.block(FINE, w, c + e * 7.3 - 0.8, c + e * 7.3 + 0.8, BOT, 26, 0, 0.8); k.slab("copper #7aa596", w, e > 0 ? [[c + 7.05, 30.2], [c + 7.4, 30.2], [c, 42.5], [c, 41.9]] : [[c, 41.9], [c, 42.5], [c - 7.4, 30.2], [c - 7.05, 30.2]], -0.95, 0.12); } k.block("wood #5a4638", w, c - 1.7, c + 1.7, 0, 4.6, 0.06, 0.16); }
    const e_ = t[EAST], E = (y) => y - mid; high(e_, E(-18.4), E(0), BOT, [[E(-13.4), 3.6, 19.6, 27.4], [E(-7), 3.6, 19.6, 27.4]], [E(-17.6), E(-10.2), E(-3.8)]); high(e_, E(13.7), E(31), BOT, [[E(18.6), 3.6, 19.6, 27.4], [E(25.4), 3.6, 13, 27.4]], [E(15.4), E(22), E(29.6)]);
    ridge(k, SLATE, BRICK, [-22.8, -8.5, -17.7, 30.3], 31, 42.3, "y"); k.block("lead #8c9396", sides(box(-15.75, -15.55, -17.7, 30.3))[EAST], -24, 24, 42.1, 42.45, -0.2, 0);
    for (const i of [SOUTH, NORTH]) {
      const f = t[i], e = 7.75; k.wall(STONE, f, -e, e, BOT, 30.4, 0, [win(f, 0, 8, 8, 27.6, { lights: 6, rise: 7, deep: 1.1, thick: 0.2 }), ...(i === NORTH ? [win(f, 0, 3.4, 0.2, 6.4, { glass: "wood #5a4638" })] : [])]); k.frame(FINE, f, { u: 0, w: 8, y0: 8, y1: 27.6, rise: 7 }, 0.45, 0.2, { teeth: 0 });
      for (let u = -6.8; u <= 6.81; u += 1.05) k.block(FINE, f, u - 0.1, u + 0.1, 24 + abs(6 - min(6, abs(u))) * 0.8, 29.8, 0, 0.15); k.block(FINE, f, -4, 4, 17.2, 17.6, -1.1, -0.75); k.mould(FINE, f, -e, e, [[0, 29.8], [0.45, 30.2], [0.45, 30.6], [-0.8, 30.7]]); railing(k, FINE, f, -e, e, 30.6, 1.7, 0.25);
      k.slab(STONE, f, [[-7.4, 30.6], [7.4, 30.6], [0, 43]], -0.9, -0.2); for (const q of [-1, 1]) { k.slab(FINE, f, q > 0 ? [[7.4, 30.6], [7.8, 30.6], [0, 43.9], [0, 43.1]] : [[0, 43.1], [0, 43.9], [-7.8, 30.6], [-7.4, 30.6]], -1, 0.05); for (let j = 1; j < 9; j++) { const [x, y] = AT(f, q * 7.7 * (1 - j / 9), -0.45), h = 30.8 + (13 * j) / 9; k.turned(FINE, x, y, [[0.12, h], [0.3, h + 0.35], [0.05, h + 0.75]], 5); } }
      for (const u of [-3.4, -1.7, 0, 1.7, 3.4]) { const h = 41.6 - abs(u) * 1.72; k.block(FINE, f, u - 0.12, u + 0.12, 31, h, -0.2, 0); } for (const [u, h, r] of [[0, 37.6, 0.85], [-2.55, 34.2, 0.75], [0, 34.2, 0.75], [2.55, 34.2, 0.75]]) k.hoop(FINE, f, [u, h], [[r, 0.02], [r - 0.18, 0.02]], 14); const [x, y] = AT(f, 0, -0.45); k.turned(FINE, x, y, [[0.2, 43.4], [0.16, 44.2], [0.5, 44.5], [0.16, 44.8], [0.05, 45.3]], 6);
      for (const q of [-1, 1]) { const c = AT(f, q * 6.9, 0.9), h = q < 0 === (i === SOUTH) ? 36.4 : 33.4; k.lathe(PALE, c, 8, [[1.55, BOT], [1.55, 12], [1.4, 12.4], [1.4, h - 0.6], [1.62, h - 0.3], [1.62, h], [1.2, h]]); for (let j = 0; j < 4; j++) k.pinnacle(FINE, [c[0] + cos((j * PI) / 2 + PI / 4) * 1.15, c[1] + sin((j * PI) / 2 + PI / 4) * 1.15], 0.2, h, 2.4); k.lathe(FINE, c, 8, [[0.95, h], [0.95, h + 0.9], [0.06, h + 3.4]]); }
    }
    // The choir and its half-round end.
    const apse = [-90, -54, -18, 18, 54, 90].map((d) => spoke(d, RAD)), plan = [[-7.9, 0], ...apse, [-7.9, 13.7]], c = sides(plan), X = (x) => x - 2.9, bays = [[-5.6, 3], [0, 4], [6.5, 4], [11.7, 2.5]];
    high(c[0], X(-7.9), X(13.7), 17, bays.map(([x, q]) => [X(x), q, 21.2, 27.8]), [-3.4, 3.2, 9.7, 13.5].map(X)); high(c[6], -X(13.7), -X(-7.9), 17, bays.map(([x, q]) => [-X(x), q, 21.2, 27.8]), [-3.4, 3.2, 9.7, 13.5].map((x) => -X(x)));
    for (let i = 1; i < 6; i++) { const f = c[i]; high(f, -f.long / 2, f.long / 2, 17, [[0, 2.5, 21.2, 27.8]], []); k.pinnacle(FINE, apse[i - 1], 0.42, 24, 11.5); }
    { const low = grow(plan, -0.6), tip = [C[0], 42.3, -C[1]]; s.quad(SLATE, ...lift([low[0]], 31), ...lift([low[1]], 31), tip, [-15.7, 42.3, -C[1]]); for (let i = 1; i < 6; i++) s.tri(SLATE, ...lift([low[i]], 31), ...lift([low[i + 1]], 31), tip); s.quad(SLATE, ...lift([low[6]], 31), ...lift([low[7]], 31), [-15.7, 42.3, -C[1]], tip); k.turned("metal #55595c", ...C, [[0.12, 42], [0.05, 45.2]], 5); s.bar("metal #55595c", [C[0], 44.2, -C[1] - 0.6], [C[0], 44.2, -C[1] + 0.6], 0.09); }
    // The aisles and the walk around the choir, under roofs that lean on it.
    const lean = (a, b, p, q) => s.quad(SLATE, ...lift([a], 17.8), ...lift([b], 17.8), ...lift([q], 21), ...lift([p], 21));
    lean([-7.9, -5.2], [13.7, -5.2], [-7.9, 0], [13.7, 0]); lean([13.7, 18.9], [-7.9, 18.9], [13.7, 13.7], [-7.9, 13.7]); const ring = [-90, -54, -18, 18, 54, 90].map((d) => spoke(d, 12.05)); for (let i = 0; i < 5; i++) lean(ring[i], ring[i + 1], apse[i], apse[i + 1]);
    const flat = (r, h, m, skip = []) => { const b = box(...r); sides(b).forEach((f, i) => { if (!skip.includes(i)) k.pane(m, f, -f.long / 2, f.long / 2, BOT, h, 0); }); k.lid("lead #858c90", b, h); };
    flat([-7.9, 9.2, -10, -5.2], 17.7, PALE, [NORTH, SOUTH]); flat([-7.9, -2.4, -18.2, -10], 17.7, PALE, [NORTH, SOUTH, EAST]); { const f = sides(box(-7.9, -2.4, -18.2, -10)); for (const [i, L, w, lights] of [[SOUTH, 2.75, 2.8, 2], [EAST, 4.1, 4, 3]]) { k.wall(PALE, f[i], -L, L, BOT, 17.7, 0, [win(f[i], 0, w, 6, 14.6, { lights })]); railing(k, FINE, f[i], -L, L, 17.7, 1.2, 0.1); } k.buttress(FINE, FINE, f[SOUTH], 2.3, 0.9, BOT, [[9, 1.2], [16.5, 0.7]]); k.pinnacle(FINE, [-2.7, -18], 0.34, 17.6, 4); } flat([13.7, 16.8, -8.4, -5.2], 13, PALE, [NORTH]); flat([-7.9, 16.6, 18.9, 20.6], 17.5, PALE, [NORTH]);
    { const f = sides(box(-2.4, 9.2, -10, -5.2))[SOUTH]; k.wall(PALE, f, -5.8, 5.8, BOT, 17.7, 0, [-3, 3].map((u) => win(f, u, 3.4, 6, 14.6, { lights: 3 }))); railing(k, FINE, f, -5.8, 5.8, 17.7, 1.2, 0.1); const g = sides(box(-7.9, 16.6, 18.9, 20.6))[NORTH]; k.wall(PALE, g, -12.25, 12.25, BOT, 17.5, 0, []); railing(k, FINE, g, -12.25, 12.25, 17.5, 1.2, 0.1); }
    // Five chapels stand around the end of the choir, with deep buttresses between them.
    for (const d of [-72, -36, 0, 36, 72]) {
      const o = spoke(d, 11.2), p = ngon(o, 4.35, 8, d), out = [cos((d * PI) / 180), sin((d * PI) / 180)]; sides(p).forEach((f) => { const face = f.out[0] * out[0] + f.out[1] * out[1]; if (face < -0.2) return; k.wall(PALE, f, -f.long / 2, f.long / 2, BOT, 17.6, 0, face > 0.5 ? [win(f, 0, 1.75, 4.6, 15.2, { deep: 0.5, lights: 2 })] : []); if (face > 0.5) k.frame(FINE, f, { u: 0, w: 1.75, y0: 4.6, y1: 15.2, rise: 1.5 }, 0.22, 0.1, { teeth: 0 }); k.block(FINE, f, -f.long / 2 - 0.1, f.long / 2 + 0.1, 3.3, 3.7, 0, 0.18); k.mould(FINE, f, -f.long / 2, f.long / 2, [[0, 17], [0.3, 17.3], [0.3, 17.6], [-0.3, 17.7]]); railing(k, FINE, f, -f.long / 2, f.long / 2, 17.6, 1.2, 0.12); });
      k.s.skin(SLATE, [lift(grow(p, -0.4), 17.7), lift(grow(p, -3.6), 19.6)], { cap: true });
      for (const a of [-1, 1]) { const r = 4.35 / cos(PI / 8), v = ((d + a * 22.5) * PI) / 180, foot = [o[0] + r * cos(v), o[1] + r * sin(v)], f = along(foot, [cos(v), sin(v)]); k.slab(FINE, f, [[-0.4, BOT], [1.7, BOT], [1.7, 9], [1.25, 9.6], [1.25, 14.6], [0.5, 16.4], [-0.4, 16.8]], -0.42, 0.42); k.pinnacle(FINE, [foot[0] + cos(v) * 0.4, foot[1] + sin(v) * 0.4], 0.36, 16.4, 6.4); }
    }
    // Flying buttresses: an arch from the high wall to a tower with pinnacles.
    const flyer = (from, dir, far, h0 = 27.4, h1 = 23.4, foot = 0) => {
      const f = along(from, dir), under = Array.from({ length: 9 }, (_, i) => { const q = i / 8; return [far * q, h1 - 6 + (h0 - 1.6 - h1 + 6) * Math.sqrt(1 - q * q)]; }); k.slab(FINE, f, [[far, h1], [0, h0], ...under], -0.35, 0.35);
      const p = [from[0] + dir[0] * (far + 0.7), from[1] + dir[1] * (far + 0.7)], a = (Math.atan2(dir[1], dir[0]) * 180) / PI; k.square(STONE, ...p, [[0.95, foot], [0.95, h1 - 0.2], [1.08, h1], [1.08, h1 + 0.3], [0.8, h1 + 0.4]], a); for (const [u, v] of [[-0.45, -0.45], [0.45, -0.45], [0.45, 0.45], [-0.45, 0.45]]) k.pinnacle(FINE, [p[0] + u, p[1] + v], 0.26, h1 + 0.3, 3.4); k.pinnacle(FINE, p, 0.42, h1 + 0.3, 7);
    };
    for (const x of [-3.4, 3.2, 9.7, 13.5]) { flyer([x, 0], [0, -1], 4.6); flyer([x, 13.7], [0, 1], 5); } for (const d of [-54, -18, 18, 54]) flyer(spoke(d, RAD), [cos((d * PI) / 180), sin((d * PI) / 180)], 7, 27.4, 22.6);
    // Three gabled chapels on the north side.
    { const b = box(-4, 16.8, 20.6, 30.6), f = sides(b); f.forEach((q, i) => { if (i === NORTH) k.wall(PALE, q, -10.4, 10.4, BOT, 10.4, 0, [-6.93, 0, 6.93].map((u) => win(q, u, 3.4, 2.8, 9.6, { lights: 3 }))); else if (i !== SOUTH) k.wall(PALE, q, -5, 5, BOT, 10.4, 0, i === EAST ? [win(q, 0, 3, 2.8, 9.4)] : []); }); for (let i = 0; i < 3; i++) { const x = -4 + 6.93 * i; ridge(k, SLATE, BRICK, [x, x + 6.93, 20.6, 30.3], 10.4, 16.5, "y"); k.slab(PALE, f[NORTH], [[-10.4 + 6.93 * i, 10.4], [-3.47 + 6.93 * i, 10.4], [-6.93 + 6.93 * i, 16.9]], -0.5, 0); } for (const u of [-10.4, -3.47, 3.47, 10.4]) { k.buttress(FINE, FINE, f[NORTH], u, 0.9, BOT, [[6, 1.5], [10, 0.9]]); k.pinnacle(FINE, AT(f[NORTH], u, 0.2), 0.34, 10.2, 5); } flat([-7.9, -4, 20.6, 30.4], 10.6, PALE, [SOUTH]); }
    // The old chapter house to the south, the low rooms beside it, and the brick consistory west of the transept.
    { const r = [8.9, 17, -20, -5.2], f = sides(box(...r)); f.forEach((q, i) => { if (i === NORTH) return; const L = q.long / 2, us = i === SOUTH ? [0] : [-4.4, 0, 4.4]; k.wall(i === SOUTH ? BRICK : PALE, q, -L, L, BOT, 10.3, 0, us.flatMap((u) => [win(q, u, 1.8, 1.6, 5, {}), { u0: u - 0.7, u1: u + 0.7, y0: 6.8, y1: 9, deep: 0.4, fill: (h, d) => k.pane(GLASS, q, h.u0, h.u1, h.y0, h.y1, d) }])); k.mould(FINE, q, -L, L, [[0, 5.8], [0.2, 6], [0.2, 6.2], [0, 6.4]]); if (i !== SOUTH) for (const u of [-6.6, -2.2, 2.2, 6.6]) { k.buttress(FINE, FINE, q, u, 0.7, BOT, [[6, 1.1], [10, 0.6]]); k.pinnacle(FINE, AT(q, u, 0.1), 0.26, 10.2, 3); } }); ridge(k, SLATE, BRICK, r, 10.3, 17.2, "y"); k.slab(BRICK, f[SOUTH], [[-4.2, 10.3], [4.2, 10.3], [0, 17.7]], -0.5, 0.05); k.square(BRICK, 12.95, -19.8, [[0.4, 17], [0.4, 19.2], [0.5, 19.3], [0.5, 19.6]]); flat([-0.2, 8.9, -19.2, -10], 4.3, PALE, [NORTH, EAST]); }
    { const r = [-36.6, -23.4, -17.4, -5.6], f = sides(box(...r)); f.forEach((q, i) => { if (i === EAST) return; const L = q.long / 2; k.wall(BRICK, q, -L, L, BOT, 17, 0, (i === WEST ? [-3, 3] : [-3.4, 3.4]).map((u) => win(q, u, 2.2, 7, 14.4, { glass: i === SOUTH ? GLASS : "brick #7f5546", lights: 2 }))); k.mould(FINE, q, -L, L, [[0, 16.6], [0.35, 16.9], [0.35, 17.2], [-0.2, 17.3]]); for (const u of [-L + 0.6, 0, L - 0.6]) k.buttress(FINE, FINE, q, u, 0.9, BOT, [[8, 1], [15.4, 0.6]]); }); ridge(k, SLATE, SLATE, [-32, -23.4, -17.4, -5.6], 17.1, 21.6, "y", { hip: [3.4, 3.4], over: 0.2 }); ridge(k, SLATE, SLATE, [-36.6, -31.4, -17.4, -5.6], 17.1, 19.9, "y", { hip: [2.4, 2.4], over: 0.2 }); }
    return save(k, "dom-church", "Dom Church", "w1159618262", [52.09083, 5.12247], 18.7, "Its plan, ridges and buttresses follow 3DBAG and the laser scan AHN4. Windows, tracery, pinnacles, the great gables and colors are estimated from openly licensed photos.");
  },

  // x runs to the front on Moreelsepark, y a quarter turn to the left of it. The flying saucer on the roof is a newer work of art and stays out.
  async inktpot() {
    const k = tools(), BRICK = "brick #7f5747", DARK = "brick #6d4a3d", CAP = "brick #8a6150", GLASS = "glass #3f4a52", BAR = "metal #4d4c4a", ROOF = "lead #74787a", FLOORS = [[3.6, 6.7], [7.8, 11.1], [12.2, 15.5], [16.6, 19.9]];
    const pane = (f, bars = 2) => (h, d) => { k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, d); for (let i = 1; i <= bars; i++) { const y = h.y0 + ((h.y1 - h.y0) * i) / (bars + 1); k.pane(BAR, f, h.u0, h.u1, y - 0.05, y + 0.05, d + 0.04); } };
    /** One front: piers that rise above the roof, three tall windows in each bay on every floor, and heavy lower buttresses along the street. */
    const front = (f, u0, u1, top, { n = max(1, near((u1 - u0) / 5)), floors = FLOORS, low = true, y0 = -0.3, cellar = true, feet = 12.6, slits = 3, gate = false } = {}) => {
      const w = (u1 - u0) / n, holes = [];
      for (let i = 0; i < n; i++) { const c = u0 + w * (i + 0.5), q = (w - 1.5) / slits; for (let j = 0; j < slits; j++) { const u = c + (j - (slits - 1) / 2) * q; for (const [a, b] of floors) if (!(gate && a < 4 && i > 0 && i < n - 1)) holes.push({ u0: u - q * 0.36, u1: u + q * 0.36, y0: a, y1: b, deep: 0.45, side: DARK, fill: pane(f) }); if (cellar && !(gate && i > 0 && i < n - 1)) holes.push({ u0: u - q * 0.36, u1: u + q * 0.36, y0: 0.7, y1: 2, deep: 0.35, side: DARK, fill: pane(f, 0) }); } if (gate && i > 0 && i < n - 1) holes.push({ u0: c - w * 0.33, u1: c + w * 0.33, y0: 1.7, y1: 6.4, deep: 1.6, side: DARK, fill: (h, d) => { k.pane("glass #2c3034", f, h.u0, h.u1, h.y0, h.y1, d); k.pane("wood #57402f", f, h.u0 + 0.5, h.u1 - 0.5, h.y0, h.y0 + 3, d + 0.05); } }); }
      k.wall(BRICK, f, u0, u1, y0, top + 1.1, 0, holes); k.pane(BRICK, { at: (u, y, d) => f.at(-u, y, -0.5 - d) }, -u1, -u0, top - 0.2, top + 1.1, 0); k.block(CAP, f, u0, u1, top + 1.1, top + 1.25, -0.5, 0.06);
      k.row(CAP, f, u0, u1, 0.55, 0.28, top - 1.5, top - 1.1, 0, 0.14); k.block(CAP, f, u0, u1, top - 1.1, top - 0.9, 0, 0.16);
      for (let i = 0; i < n; i++) for (let j = 1; j < slits; j++) { const u = u0 + w * (i + 0.5) + (j - slits / 2) * ((w - 1.5) / slits); k.block(DARK, f, u - 0.14, u + 0.14, floors[0][0] - 0.3, floors.at(-1)[1] + 0.3, 0, 0.16); }
      for (let i = 0; i <= n; i++) { const u = min(u1 - 0.5, max(u0 + 0.5, u0 + w * i)); k.block(BRICK, f, u - 0.5, u + 0.5, y0, top + 1.75, -0.5, 0.45); k.block(CAP, f, u - 0.55, u + 0.55, top + 1.75, top + 1.9, -0.55, 0.5); if (low && !(gate && i > 0 && i < n)) k.buttress(BRICK, CAP, f, u, 0.95, y0, [[feet, 1.75]]); }
    };
    const block = (r, top, specs, y0 = -0.3) => { const b = box(...r); sides(b).forEach((f, i) => { const o = specs[i]; if (o) for (const [a, c] of o.parts ?? [[-f.long / 2, f.long / 2]]) front(f, a, c, top, { y0, ...o }); }); k.lid(ROOF, b, top); };
    // Four wings around two courts, at 22.7 m, with a taller block in the middle of each.
    const X0 = -43.7, X1 = 41.5, Y0 = -49.7, Y1 = 49.4, Q = { low: false, slits: 2 };
    { const f = sides(box(X0, X1, Y0, Y1)), top = 22.7; front(f[SOUTH], -42.6, -10.9, top); front(f[SOUTH], 12.1, 42.6, top); front(f[NORTH], -42.6, -11.6, top); front(f[NORTH], 11.1, 42.6, top); front(f[EAST], -49.5, -13.7, top); front(f[EAST], 13.7, 49.5, top); front(f[WEST], -49.5, -13.7, top); front(f[WEST], 13.7, 49.5, top);
      const inner = sides([...box(-25.8, 24.2, -32.5, 31.8)].reverse()); for (const g of inner) { const L = g.long / 2; front(g, -L, L, top, Q); } for (const r of [[X0, X1, Y0, -32.5], [X0, X1, 31.8, Y1], [X0, -25.8, -32.5, 31.8], [24.2, X1, -32.5, 31.8]]) k.lid(ROOF, box(...r), top); }
    const MORE = [...FLOORS, [21.2, 24.4]], tall = { floors: MORE, feet: 14.5 }, back = { ...Q, floors: MORE }, side = { ...Q, floors: [[24, 25.6]], cellar: false, slits: 2 };
    block([-11.4, 10, 25.8, 52.4], 27.2, [back, side, { ...tall, n: 5 }, side]); block([-11.4, 10, -52.6, -26.5], 27.2, [{ ...tall, n: 5 }, side, back, side]); block([-45.4, -25.2, -13.4, 13.4], 29.2, [{ ...side, floors: [[24.4, 27]] }, { ...back, n: 6 }, { ...side, floors: [[24.4, 27]] }, { ...tall, floors: [...FLOORS, [21.2, 23.6], [24.4, 27]], n: 5 }]);
    block([17, 44, -13.7, 13.6], 29.2, [{ ...side, floors: [[24.4, 27]] }, { ...tall, floors: [...FLOORS, [21.2, 23.6], [24.4, 27]], n: 5, gate: true }, { ...side, floors: [[24.4, 27]] }, { ...back, floors: [...FLOORS, [21.2, 23.6], [24.4, 27]] }]);
    // Steps up to the front door.
    { const f = sides(box(17, 44, -13.7, 13.6))[EAST]; for (let i = 0; i < 9; i++) k.block("stone #8f8578", f, -7.6, 7.6, i * 0.19 - 0.3, (i + 1) * 0.19, 0, 5.4 - i * 0.42); for (const u of [-8, 8]) { k.block(BRICK, f, u - 0.45, u + 0.45, -0.3, 2.6, 0, 6); k.block(CAP, f, u - 0.52, u + 0.52, 2.6, 2.8, 0, 6.1); } }
    // The tower stands back on a second step.
    block([17.2, 35.4, -8.4, 7.8], 40.8, [0, 1, 2, 3].map(() => ({ low: false, cellar: false, n: 4, slits: 2, floors: [[31.6, 34.2], [35.6, 38.6]] })), 29.2);
    { const b = box(22.4, 31, -4.6, 4.4), f = sides(b); f.forEach((q) => { const L = q.long / 2; k.wall(BRICK, q, -L, L, 40.6, 60, 0, [-1.35, -0.45, 0.45, 1.35].flatMap((u) => [{ u0: u - 0.2, u1: u + 0.2, y0: 43.6, y1: 53, deep: 0.5, side: DARK, fill: (h, d) => k.pane("glass #30363b", q, h.u0, h.u1, h.y0, h.y1, d) }, { u0: u - 0.2, u1: u + 0.2, y0: 54.6, y1: 57.2, deep: 0.5, side: DARK, fill: (h, d) => k.pane("glass #30363b", q, h.u0, h.u1, h.y0, h.y1, d) }])); for (const e of [-1, 1]) { k.block(BRICK, q, e * (L - 0.75) - 0.75, e * (L - 0.75) + 0.75, 40.6, 61.1, -1.2, 0.55); k.block(BRICK, q, e * 2.2 - 0.3, e * 2.2 + 0.3, 40.6, 58.4, 0, 0.4); } k.block(CAP, q, -L, L, 60, 60.2, -0.5, 0.1); k.row(CAP, q, -L + 1.6, L - 1.6, 0.5, 0.25, 58.8, 59.2, 0, 0.15); }); k.lid(ROOF, b, 59.4); }
    // The low hall between the courts.
    block([-25.4, 5, -13.9, 13.5], 8.9, [0, 1, 2, 3].map((i) => (i === WEST ? null : { ...Q, cellar: false, floors: [[1.4, 3.4], [5, 7.4]] }))); block([5, 17, -13, -7.6], 5, [{ ...Q, cellar: false, floors: [[1.4, 3.4]] }, null, { ...Q, cellar: false, floors: [[1.4, 3.4]] }, null]); k.lid(ROOF, box(-14, -6, -3, 3), 11); for (const f of sides(box(-14, -6, -3, 3))) k.pane("glass #55616a", f, -f.long / 2, f.long / 2, 8.9, 11, 0);
    return save(k, "de-inktpot", "De Inktpot", "r3571498", [52.087262, 5.115004], 28.3, "Wings, blocks and the tower follow 3DBAG's roofs. Windows, piers, the entrance and colors are estimated from openly licensed photos. The flying saucer on the roof is a work of art from 1999 and stays out, because its maker's rights still run.");
  },

  // x runs east and y north.
  async mill() {
    const k = tools(), { s } = k, BRICK = "brick #8c5b49", TRIM = "stone #d9d2c0", WHITE = "paint #ebe8de", CREAM = "paint #dccf9c", TAR = "wood #2f3130", GLASS = "glass #3b454c", C = [-0.4, 0.5], STAGE = 17.7, body = [[6, -0.3], [5.92, 4], [5.65, 8], [5.2, 12], [4.95, 15], [4.7, 18], [4.3, 22], [3.75, 27.2]], radius = (h) => { const i = max(1, body.findIndex(([, y]) => y >= h)), [a, p] = body[i - 1], [b, q] = body[i]; return a + ((b - a) * (h - p)) / (q - p); };
    k.turned(BRICK, ...C, body, 40); k.turned(CREAM, ...C, [[3.8, 27.1], [4.1, 27.5], [4.1, 28], [3.7, 28.1]], 32);
    // Windows by floor, facing eight ways.
    const window = (deg, h, w, t, frame = WHITE) => { const a = (deg * PI) / 180, dir = [cos(a), sin(a)], f = { at: (u, y, d) => { const q = radius(y) + d - 0.02 * abs(u) * abs(u), x = C[0] + dir[0] * q - dir[1] * u, n = C[1] + dir[1] * q + dir[0] * u; return [x, y, -n]; } }; k.block(frame, f, -w / 2 - 0.14, w / 2 + 0.14, h - 0.14, h + t + 0.14, -0.2, 0.05); k.pane(GLASS, f, -w / 2, w / 2, h, h + t, 0.09); for (const u of [-w / 6, w / 6]) k.pane(frame, f, u - 0.03, u + 0.03, h, h + t, 0.11); for (const y of [1, 2]) k.pane(frame, f, -w / 2, w / 2, h + (t * y) / 3 - 0.03, h + (t * y) / 3 + 0.03, 0.11); k.block("brick #7e4a37", f, -w / 2 - 0.2, w / 2 + 0.2, h + t + 0.14, h + t + 0.4, -0.2, 0.06); };
    for (const [d, h, w, t] of [[-75, 5.6, 1.4, 2], [-25, 5.6, 1.4, 2], [30, 5.6, 1.4, 2], [150, 5.6, 1.4, 2], [-105, 9.6, 1, 1.7], [-20, 9.6, 1, 1.7], [70, 9.6, 1, 1.7], [160, 9.6, 1, 1.7], [-60, 14.6, 1, 1.5], [30, 14.6, 1, 1.5], [120, 14.6, 1, 1.5], [-150, 14.6, 1, 1.5], [-80, 20.4, 0.8, 1.1], [10, 20.4, 0.8, 1.1], [100, 20.4, 0.8, 1.1], [-20, 24.6, 0.7, 0.9], [160, 24.6, 0.7, 0.9]]) window(d, h, w, t);
    // The brick base on the street corner, with a terrace on top.
    { const b = [[-6.6, -2.4], [-3.9, -7], [-1.9, -7.4], [6.8, -2.3], [7.4, -0.1], [4.5, 4.7], [0, 6]], f = sides(b); f.forEach((q, i) => {
      const L = q.long / 2; if (i > 4) return; const us = q.long > 8 ? [-3.2, 0, 3.2] : q.long > 4 ? [-1.3, 1.5] : [0]; k.wall(BRICK, q, -L, L, -0.3, 4.6, 0, us.map((u, j) => { const door = i === 2 && j === 1 || i === 3, w = q.long > 4 ? 1.7 : 1.3; return { u0: u - w / 2, u1: u + w / 2, y0: door ? 0 : 0.9, y1: 3.3, deep: 0.25, fill: (h, d) => { k.pane(GLASS, q, h.u0, h.u1, h.y0, h.y1, d); for (const v of [h.u0 + 0.05, u, h.u1 - 0.05]) k.pane(door ? "paint #2f4a3a" : WHITE, q, v - 0.05, v + 0.05, h.y0, h.y1, d + 0.04); k.pane(door ? "paint #2f4a3a" : WHITE, q, h.u0, h.u1, h.y1 - 0.8, h.y1 - 0.7, d + 0.04); } }; }));
      if (i === 2) for (const u of us) { for (let n = 0; n < 6; n++) { const a = u - 1 + n / 3; s.quad(n % 2 ? "paint #e9ebe4" : "paint #5c8f78", q.at(a, 2.7, 0.9), q.at(a + 1 / 3, 2.7, 0.9), q.at(a + 1 / 3, 3.5, 0.05), q.at(a, 3.5, 0.05)); } }
      k.block("brick #6f4334", q, -L, L, -0.3, 0.5, 0, 0.06); k.block("brick #86503c", q, -L, L, 4.6, 4.8, -0.3, 0.12); k.row(BRICK, q, -L, L, 0.42, 0.2, 4.8, 5.4, -0.25, 0); k.block("brick #86503c", q, -L, L, 5.4, 5.6, -0.32, 0.06); }); k.lid("lead #8a8b88", b, 4.65); }
    // The stage on its struts, 17.7 m up.
    { const n = 40, R = 7.95, ring = (r, h, i) => { const a = (i / n) * 2 * PI; return [C[0] + r * cos(a), h, -(C[1] + r * sin(a))]; };
      for (let i = 0; i < n; i++) { s.quad("wood #6b6459", ring(4.4, STAGE, i), ring(R, STAGE, i), ring(R, STAGE, i + 1), ring(4.4, STAGE, i + 1)); s.quad(TAR, ring(4.4, STAGE - 0.14, i + 1), ring(R, STAGE - 0.14, i + 1), ring(R, STAGE - 0.14, i), ring(4.4, STAGE - 0.14, i)); s.bar(TAR, ring(4.6, STAGE - 0.3, i), ring(R + 0.3, STAGE - 0.3, i), 0.16, 0.24); s.bar(TAR, ring(radius(13.4) - 0.05, 13.4, i), ring(R - 0.3, STAGE - 0.35, i), 0.2); s.quad(TAR, ring(R, STAGE - 0.14, i), ring(R, STAGE - 0.14, i + 1), ring(R, STAGE, i + 1), ring(R, STAGE, i)); if (i % 2 === 0) s.bar(WHITE, ring(R, STAGE, i), ring(R, STAGE + 1.15, i), 0.13); for (const h of [0.6, 1.15]) s.bar(WHITE, ring(R, STAGE + h, i), ring(R, STAGE + h, i + 1), h > 1 ? 0.14 : 0.09); for (const q of [0.35, 0.65]) s.bar(TAR, ring(radius(13.4) + (R - 0.3 - radius(13.4)) * q, 13.4 + (STAGE - 13.75) * q, i), ring(radius(13.4) + (R - 0.3 - radius(13.4)) * q, 13.4 + (STAGE - 13.75) * q, i + 1), 0.1); } }
    // The cap and sails face southwest, as when the laser scan was flown.
    { const a = (-135 * PI) / 180, F = [cos(a), sin(a)], S = [-sin(a), cos(a)], Q = (u, v, h) => [C[0] + F[0] * u + S[0] * v, h, -(C[1] + F[1] * u + S[1] * v)], N = 8, rib = (u) => { const t = (u + 4.2) / 8.6, wide = 3.9 * Math.sqrt(max(0.05, 1 - (2 * t - 0.95) ** 2 * 0.62)), high = 31.2 + 1.2 * sin(min(1, t * 1.15) * PI * 0.62); return Array.from({ length: N + 1 }, (_, j) => { const q = (j / N) * PI; return Q(u, -cos(q) * wide, 28 + (high - 28) * Math.min(1, sin(q) * 1.12) * (1 - 0.1 * abs(cos(q)))); }); }, ribs = Array.from({ length: 9 }, (_, i) => rib(-4.2 + (8.6 * i) / 8));
      for (let i = 0; i < 8; i++) for (let j = 0; j < N; j++) s.quad(TAR, ribs[i][j], ribs[i + 1][j], ribs[i + 1][j + 1], ribs[i][j + 1]);
      for (const [r, front] of [[ribs[8], true], [ribs[0], false]]) for (let j = 1; j < N; j++) s.tri(front ? CREAM : "paint #dfe0d8", ...(front ? [r[0], r[j], r[j + 1]] : [r[0], r[j + 1], r[j]]));
      const HUB = 30.2, X = 5, at = (r, b, n, d = 0) => Q(X + d, cos(b) * r + sin(b) * n, HUB + sin(b) * r - cos(b) * n); s.bar("metal #2e3230", Q(2, 0, HUB - 0.3), Q(X + 0.6, 0, HUB), 0.7);
      // 24.9 m from tip to tip.
      for (let i = 0; i < 4; i++) { const b = ((i * 90 + 4) * PI) / 180, d = (i % 2) * 0.3; s.bar("metal #33383a", at(0, b, 0, d), at(12.45, b, 0, d), 0.36, 0.3); for (const n of [0.8, 1.4, 2]) s.bar("wood #5b5a54", at(2.4, b, n, d), at(12.3, b, n, d), 0.09); for (let r = 2.4; r < 12.35; r += 0.55) s.bar("wood #5b5a54", at(r, b, -0.35, d), at(r, b, 2.02, d), 0.08); s.bar("wood #cfcabb", at(2.4, b, -0.4, d), at(12.3, b, -0.4, d), 0.1, 0.25); }
      s.bar("paint #a63a2c", Q(X - 0.3, 0, HUB), Q(X + 0.75, 0, HUB), 0.8);
      // The tail that turns the cap, with its braces.
      for (const e of [-1, 1]) { s.bar(CREAM, Q(-3.3, e * 3.3, 30.1), Q(-7.2, e * 0.35, STAGE + 1.6), 0.3); s.bar(CREAM, Q(1.4, e * 5.2, 29), Q(-7.2, e * 0.4, STAGE + 2.6), 0.3); } s.bar(CREAM, Q(-3.4, 0, 30.4), Q(-7.3, 0, STAGE + 0.7), 0.42); s.bar(CREAM, Q(-3.3, -3.6, 30.1), Q(-3.3, 3.6, 30.1), 0.38); s.bar(CREAM, Q(1.4, -5.4, 29), Q(1.4, 5.4, 29), 0.42); k.s.bar("wood #7a5a40", Q(-7.3, -0.7, STAGE + 1), Q(-7.3, 0.7, STAGE + 1), 0.12); s.bar("wood #7a5a40", Q(-7.3, 0, STAGE + 0.3), Q(-7.3, 0, STAGE + 1.7), 0.12); s.bar("metal #4a4d4e", Q(-3.5, 0.6, 31), Q(-6.6, 0.6, 34.4), 0.12); }
    { k.turned(TRIM, ...C, [[4.98, 14.7], [5.02, 14.8], [4.95, 14.95]], 40); }
    return save(k, "rijn-en-zon", "Rijn en Zon", "w264921987", [52.099337, 5.1155237], 0, "The stage at 17.7 m and the sails, 24.9 m across, have the sizes on Wikipedia, and the cap follows 3DBAG and the laser scan AHN4. The sails face southwest as in the scan, though the real ones turn with the wind. The base, struts, windows and colors are estimated from openly licensed photos.");
  },
};

fs.mkdirSync(folder, { recursive: true });
for (const [name, make] of Object.entries(draw)) if (!only || only === name) await make();

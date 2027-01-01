// St. Peter's Cathedral Basilica, University College, the Middlesex County Courthouse, Banting House and Eldon House in some detail, and Canada Life Place as plain boxes on purpose, because its architects may be living.
// Every size was read from Ontario's laser scan of 2017, half a meter to a step. Windows, doors, trim and colors are estimated from openly licensed photos.
//   node site/scripts/art/london-ontario.mjs FOLDER
// Then put each on the map with npm run landmark. LESSONS.md in places/ca/london-ontario has the commands.
import { writeFileSync } from "node:fs";
import { glb, round, shape } from "./tools.mjs";

const folder = process.argv[2] ?? ".", { PI, cos, sin, hypot, floor, min, max } = Math;
// Every building is drawn square to its own walls, in [across, along] meters, and turned at the end.
const flat = (plan, y) => plan.map(([e, n]) => [e, y, -n]), block = (s, m, plan, low, top) => s.skin(m, [flat(plan, low), flat(plan, top)]);
const box = (x0, x1, n0, n1) => [[x0, n0], [x1, n0], [x1, n1], [x0, n1]];
const save = (s, name, degrees) => writeFileSync(`${folder}/${name}.glb`, glb(s.turn(degrees)));
/** A spot on the wall from p to q: `d` meters along it, `o` out of it. Walls run counterclockwise. */
const wall = (p, q) => { const long = hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]; return { long, at: (d, y, o = 0) => [p[0] + u[0] * d + u[1] * o, y, -(p[1] + u[1] * d - u[0] * o)] }; };
/** An opening with a pointed or a flat top, with its trim. */
function opening(s, w, d, wide, low, top, { glass = "glass #353d44", trim, pointed = false, out = 0.1 } = {}) {
  const draw = (m, half, a, b, o) => {
    if (!pointed) return s.quad(m, w.at(d - half, a, o), w.at(d + half, a, o), w.at(d + half, b, o), w.at(d - half, b, o));
    const spring = b - half * 1.5, arch = [[half, spring], [half * 0.86, spring + half * 0.75], [half * 0.5, spring + half * 1.22], [0, b]], ring = [[-half, a], [half, a], ...arch, ...arch.slice(0, 3).reverse().map(([x, y]) => [-x, y])];
    for (let i = 1; i + 1 < ring.length; i++) s.tri(m, ...[ring[0], ring[i], ring[i + 1]].map(([x, y]) => w.at(d + x, y, o)));
  };
  if (trim) draw(trim, wide / 2 + 0.3, low - 0.3, top + 0.4, out - 0.05);
  draw(glass, wide / 2, low, top, out);
}
/** Openings in rows along the chosen walls of a plan. */
function rows(s, plan, floors, { every = 3.6, wide = 1.4, only, ...look } = {}) {
  plan.forEach((p, i) => { if (only && !only.includes(i)) return; const w = wall(p, plan[(i + 1) % plan.length]), count = floor((w.long - 0.8) / every); for (let k = 0; k < count; k++) for (const [low, top] of floors) opening(s, w, (w.long * (k + 0.5)) / count, wide, low, top, look); });
}
/** Battlements around the top of a plan. */
function battlements(s, m, plan, y, { every = 1.7, high = 0.9, thick = 0.45 } = {}) {
  plan.forEach((p, i) => { const w = wall(p, plan[(i + 1) % plan.length]), count = max(2, floor(w.long / every)); for (let k = 0; k < count; k++) { const a = (w.long * (k + 0.2)) / count, b = (w.long * (k + 0.8)) / count; s.skin(m, [y, y + high].map((h) => [w.at(a, h), w.at(b, h), w.at(b, h, -thick), w.at(a, h, -thick)])); } });
}
/** A gabled roof whose ridge runs along north to south (`along`) or across, with the wall's stone in its gables. */
function gable(s, m, stone, [x0, x1, n0, n1], eaves, ridge, along = true, ends = [true, true]) {
  const c = along ? (x0 + x1) / 2 : (n0 + n1) / 2, P = (e, n, y) => [e, y, -n], [a, b, d, e] = [P(x0, n0, eaves), P(x1, n0, eaves), P(x1, n1, eaves), P(x0, n1, eaves)];
  const r = along ? [P(c, n0, ridge), P(c, n1, ridge)] : [P(x0, c, ridge), P(x1, c, ridge)];
  if (along) { s.quad(m, b, d, r[1], r[0]); s.quad(m, e, a, r[0], r[1]); if (ends[0]) s.tri(stone, a, b, r[0]); if (ends[1]) s.tri(stone, d, e, r[1]); }
  else { s.quad(m, a, b, r[1], r[0]); s.quad(m, d, e, r[0], r[1]); if (ends[0]) s.tri(stone, e, a, r[0]); if (ends[1]) s.tri(stone, b, d, r[1]); }
}
const spire = (s, m, x, n, r, low, top, sides = 8) => s.skin(m, [round(r, low, sides, x, -n), round(0.05, top, sides, x, -n)]);

// --- St. Peter's Cathedral Basilica. The middle is 42.98739, -81.25024.
{
  const s = shape(), STONE = "ashlar #7d6457", TRIM = "stone #cbb893", ROOF = "slate #868b88", GREEN = "copper #7fa997", look = { trim: TRIM, pointed: true };
  const gableWindow = (w, d, low, top, wide) => opening(s, w, d, wide, low, top, look);
  // The aisles and the nave, whose roof runs on over the choir.
  for (const k of [-1, 1]) {
    const plan = k < 0 ? box(-11.6, -6.6, -28, 13.5) : box(6.6, 11.6, -28, 15.5); block(s, STONE, plan, -1, 9.2);
    const out = k * 11.9, by = k * 6.6; s.quad(ROOF, ...(k < 0 ? [[out, 9.2, 28], [by, 12.8, 28], [by, 12.8, -13.5], [out, 9.2, -13.5]] : [[by, 12.8, 28], [out, 9.2, 28], [out, 9.2, -15.5], [by, 12.8, -15.5]]));
    const end = k < 0 ? -13.5 : -15.5; s.tri(STONE, ...(k < 0 ? [[by, 9.2, end], [out, 9.2, end], [by, 12.8, end]] : [[out, 9.2, end], [by, 9.2, end], [by, 12.8, end]]));
    const w = k < 0 ? wall([-11.6, -2.4], [-11.6, -27.4]) : wall([11.6, -27.4], [11.6, -2.4]), up = k < 0 ? wall([-6.6, -2.4], [-6.6, -27.4]) : wall([6.6, -27.4], [6.6, -2.4]);
    for (let i = 0; i < 6; i++) { gableWindow(w, 2.1 + i * 4.16, 2.6, 7.2, 1.7); for (const e of [-0.75, 0.75]) opening(s, up, 2.1 + i * 4.16 + e, 0.95, 13.6, 16.2, look); s.box(STONE, k * 12, 27.4 - i * 4.16, 0.9, 0.9, -1, 7.8); }
  }
  block(s, STONE, box(-6.6, 6.6, -34.8, 19), -1, 17.2); gable(s, ROOF, STONE, [-7, 7, -34.8, 19], 16.8, 27.2, true, [true, false]);
  // The round end of the choir.
  { const ring = (r, y) => [[-r, 19], [r, 19], [r * 0.72, 19 + r * 0.42], [r * 0.3, 19 + r * 0.62], [-r * 0.3, 19 + r * 0.62], [-r * 0.72, 19 + r * 0.42]].map(([e, n]) => [e, y, -n]); s.skin(STONE, [ring(6.6, -1), ring(6.6, 17.2)]); const top = [0, 27.2, -19], r = ring(7, 16.8); for (let i = 1; i < 6; i++) s.tri(ROOF, r[i], r[(i + 1) % 6], top); for (let i = 1; i < 5; i++) { const w = wall([r[i][0] * 0.944, -r[i][2]], [r[i + 1][0] * 0.944, -r[i + 1][2]]); opening(s, w, w.long / 2, 1.3, 5, 14, { ...look, out: 0.45 }); } }
  // The arms, with a rose window at each end and a pinnacle on each corner.
  block(s, STONE, box(-17, 17, -1.8, 9.2), -1, 19.4); gable(s, ROOF, STONE, [-17, 17, -2.1, 9.5], 19.2, 25.3, false);
  for (const k of [-1, 1]) { const w = k < 0 ? wall([-17, 9.2], [-17, -1.8]) : wall([17, -1.8], [17, 9.2]); for (const e of [-3, 0, 3]) opening(s, w, 5.5 + e, 1.6, 4, e ? 10 : 11.5, look); for (const e of [-3.2, -1.1, 1.1, 3.2]) opening(s, w, 5.5 + e, 1.2, 14, 17.4, look); for (const n of [-1.6, 9]) { s.box(STONE, k * 16.8, -n, 1.6, 1.6, -1, 20.5); spire(s, "slate #6f7472", k * 16.8, n, 1.1, 20.5, 25.6); } }
  for (const [a, b] of [[[-16, -1.8], [-7, -1.8]], [[7, -1.8], [16, -1.8]], [[16, 9.2], [7, 9.2]], [[-7, 9.2], [-16, 9.2]]]) { const w = wall(a, b); for (const e of [2.4, 6.6]) for (const o of [-0.75, 0.75]) opening(s, w, e + o, 1, 13.8, 17.2, look); }
  // The thin spire where the roofs meet.
  s.skin(TRIM, [[1.3, 25], [1.15, 30.5]].map(([r, y]) => round(r, y, 8, 0, -3.8))); spire(s, "slate #55595a", 0, 3.8, 1.25, 30.5, 40.3);
  // The two towers of the front.
  for (const k of [-1, 1]) {
    const x = k * 9.6, half = 4.1, [n0, n1] = [-36, -28.2], plan = box(x - half, x + half, n0, n1); block(s, STONE, plan, -1, 29.2);
    for (const y of [11.3, 19.2, 22.2]) block(s, TRIM, box(x - half - 0.2, x + half + 0.2, n0 - 0.2, n1 + 0.2), y, y + 0.4);
    block(s, TRIM, box(x - half - 0.15, x + half + 0.15, n0 - 0.15, n1 + 0.15), 29.2, 30.4);
    for (let i = 0; i < 4; i++) {
      const w = wall(plan[i], plan[(i + 1) % 4]), c = w.long / 2;
      for (const e of [-0.95, 0.95]) opening(s, w, c + e, 1.25, 23.2, 28, { ...look, glass: "metal #2f3634" });
      for (const e of [-1.6, 0, 1.6]) opening(s, w, c + e, 0.9, 19.9, 21.6, { trim: TRIM, pointed: true });
      if (i !== 2) { opening(s, w, c, 2.3, 12.4, 17.6, look); }
      if (!i) { opening(s, w, c, 3.6, 0, 6.4, { trim: TRIM, pointed: true, glass: TRIM, out: 0.3 }); opening(s, w, c, 2.3, 0, 5, { pointed: true, glass: "wood #4a332a", out: 0.36 }); }
    }
    for (const [e, n] of plan) { const inX = e < x ? 0.35 : -0.35, inN = n < -32 ? 0.35 : -0.35, X = e + inX * 0.4, Z = -(n + inN * 0.4); s.box(STONE, X, Z, 1.9, 1.9, -1, 11.2); s.box(STONE, X, Z, 1.65, 1.65, 11.2, 22); s.box(STONE, X, Z, 1.45, 1.45, 22, 31.2); s.box(TRIM, X, Z, 1.6, 1.6, 31.2, 31.6); spire(s, GREEN, X, -Z, 0.85, 31.6, 37.8); }
  }
  // The front between them: the great door under its own gable, and the rose window.
  const w = wall([-5.5, -34.8], [5.5, -34.8]);
  opening(s, w, 5.5, 7.6, 11.4, 21.6, { trim: TRIM, pointed: true, glass: STONE, out: 0.08 });
  const disc = (m, r, o, y = 15.6) => { const c = w.at(5.5, y, o), p = Array.from({ length: 32 }, (_, i) => w.at(5.5 + r * cos((i * PI) / 16), y + r * sin((i * PI) / 16), o)); p.forEach((q, i) => s.tri(m, c, q, p[(i + 1) % 32])); };
  disc(TRIM, 3.9, 0.2); disc("glass #4a5a66", 3.2, 0.26); disc(TRIM, 0.75, 0.32); for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; s.bar(TRIM, w.at(5.5 + 0.7 * cos(a), 15.6 + 0.7 * sin(a), 0.3), w.at(5.5 + 3.2 * cos(a), 15.6 + 3.2 * sin(a), 0.3), 0.16); }
  for (const e of [-0.9, 0.9]) opening(s, w, 5.5 + e, 0.9, 21.8, 23.8, look);
  block(s, STONE, box(-5.5, 5.5, -36.8, -34.6), -1, 6.2); s.quad(ROOF, [-5.5, 6.2, 36.9], [5.5, 6.2, 36.9], [5.5, 9.8, 34.7], [-5.5, 9.8, 34.7]);
  block(s, STONE, box(-3.7, 3.7, -37.2, -34.6), -1, 5.6); gable(s, ROOF, STONE, [-3.9, 3.9, -37.3, -34.6], 5.6, 10.4, true, [true, false]);
  { const d = wall([-3.7, -37.2], [3.7, -37.2]); opening(s, d, 3.7, 4.6, 0, 7.6, { trim: TRIM, pointed: true, glass: TRIM, out: 0.2 }); opening(s, d, 3.7, 3, 0, 5.8, { pointed: true, glass: "wood #3f2c25", out: 0.26 }); }
  s.box(TRIM, 0, 34.7, 0.3, 0.3, 27, 29.2); s.box(TRIM, 0, 34.7, 1.2, 0.3, 28.2, 28.5);
  save(s, "cathedral", 21.8);
}

// --- University College at Western University. The middle is 43.0087, -81.27321, and it looks east.
{
  const s = shape(), STONE = "ashlar #a59d8b", TRIM = "stone #c9c0aa", ROOF = "slate #6d706f", look = { trim: TRIM, every: 3.7, wide: 1.9 }, low = [[1.2, 3.2], [5.2, 7.8]], high = [...low, [9.8, 12.6]];
  const wing = (plan, top, floors) => { block(s, STONE, plan, -4, top); battlements(s, TRIM, plan, top, { every: 3, high: 0.6 }); rows(s, plan, floors, look); };
  wing(box(-4.2, 8.9, 3, 48.4), 14.4, high); wing(box(-9.2, -4.2, 16, 46.6), 10.6, low); wing(box(8.9, 19, 33.4, 46.4), 10.8, low);
  wing(box(-34.6, -23, -8.6, 15), 14.8, high); wing(box(-23, 1, -6.6, 5), 15.6, high); wing(box(-10.6, 1, -62.6, -6.6), 15.6, high); wing(box(-10.6, 8.6, 5, 16.6), 15, high);
  wing(box(1, 9.2, -27, 3), 10.6, low); wing(box(9.2, 17.4, -6.4, 5), 10.8, low); wing(box(-24.6, -10.6, -62.6, -49), 15.6, high);
  // The great hall, with tall windows between buttresses.
  const hall = box(1, 17.2, -63.2, -33); block(s, STONE, hall, -4, 17.2); gable(s, ROOF, STONE, [1, 17.2, -63.2, -33], 17, 19.6);
  { const w = wall(hall[1], hall[2]); for (let i = 0; i < 6; i++) { const d = 3 + i * 4.85; opening(s, w, d, 2.9, 7.6, 14.6, { trim: TRIM, pointed: true }); for (const e of [-1, 1]) opening(s, w, d + e, 1.2, 1.4, 4.4, { trim: TRIM }); const [x, , z] = w.at(d + 2.42, 0, 0.3); s.box(STONE, x, z, 1, 1, -3, 16.6); spire(s, TRIM, x, -z, 0.6, 16.6, 19.2, 4); } }
  // The tower.
  const T = box(9.2, 18.2, -33.4, -24.8); block(s, STONE, T, -4, 35); battlements(s, TRIM, T, 35.6, { every: 1.9, high: 1.4, thick: 0.6 }); block(s, TRIM, box(9, 18.4, -33.6, -24.6), 34.6, 35.6);
  for (let i = 0; i < 4; i++) { const w = wall(T[i], T[(i + 1) % 4]), c = w.long / 2; for (const e of [-1.35, 1.35]) opening(s, w, c + e, 1.9, 24.4, 30.4, { trim: TRIM, pointed: true }); for (const y of [13.4, 18, 21.4]) opening(s, w, c, 0.9, y, y + 2, { trim: TRIM }); }
  { const w = wall(T[1], T[2]), c = w.long / 2; opening(s, w, c, 5.6, 0, 6.6, { trim: TRIM, pointed: true, glass: TRIM, out: 0.3 }); opening(s, w, c, 3.6, 0, 5, { pointed: true, glass: "wood #4b382c", out: 0.36 }); opening(s, w, c, 4.6, 8, 11, { trim: TRIM, out: 0.4 }); for (let i = 0; i < 6; i++) { const [x, , z] = w.at(c, 0, 0.9); s.box("stone #b5ad9b", x + 1.4 - i * 0.25, z, 3.6 - i * 0.5, 7, -2, -1.2 + i * 0.25); } }
  const turret = (r, y) => round(r, y, 8, 17.8, 25.2); s.skin(STONE, [turret(1.55, -4), turret(1.55, 38.4)]); s.skin(TRIM, [turret(1.75, 38.4), turret(1.75, 39)]); for (let i = 0; i < 8; i += 1) { const a = ((i + 0.5) * PI) / 4; s.box(TRIM, 17.8 + 1.45 * cos(a), 25.2 - 1.45 * sin(a), 0.6, 0.6, 39, 40); }
  s.bar("metal #d8d8d4", [17.8, 39, 25.2], [17.8, 46, 25.2], 0.14); for (const [e, n] of [T[0], T[1], T[3]]) s.box(STONE, e * 0.98 + 0.27, -(n * 0.99 - 0.3), 1.7, 1.7, -4, 36.8);
  save(s, "university-college", -10);
}

// --- The Middlesex County Courthouse. The middle is 42.98195, -81.2546, and it looks east. Its hill falls away to the west, so the walls go well below zero.
{
  const s = shape(), STONE = "ashlar #b1aca0", TRIM = "stone #c5c0b3", look = { trim: TRIM, pointed: true };
  const eight = (x, n, r, y) => round(r, y, 8, x, -n), M = box(9.2, 28.4, -4.6, 22); block(s, STONE, M, -6, 15.4); battlements(s, TRIM, M, 15.4, { every: 2.2 });
  rows(s, M, [[3.4, 5.4]], { trim: TRIM, every: 4, wide: 1.3 }); rows(s, M, [[7.6, 11.4]], { ...look, every: 4, wide: 1.5 }); rows(s, M, [[12.9, 14.3]], { trim: TRIM, every: 4, wide: 1.1 });
  const turret = (x, n, r, low, top) => { s.skin(STONE, [eight(x, n, r, low), eight(x, n, r, top)]); s.skin(TRIM, [eight(x, n, r + 0.3, top), eight(x, n, r + 0.3, top + 0.5)]); const ring = eight(x, n, r + 0.05, 0); ring.forEach(([e, , z]) => s.box(TRIM, e, z, r * 0.42, r * 0.42, top + 0.5, top + 1.3)); };
  for (const [x, n] of [[10.2, -3.6], [27.4, -3.6], [27.4, 21], [10.2, 21]]) { turret(x, n, 2.7, -6, 16.2); }
  const T = box(28.4, 34.8, 5.4, 11.8); block(s, STONE, T, -1, 18.6); block(s, TRIM, box(28.4, 35, 5.2, 12), 12.3, 12.7); battlements(s, TRIM, T, 18.6, { every: 1.5, high: 1 });
  for (let i = 0; i < 3; i++) { const w = wall(T[i], T[i + 1]), c = w.long / 2; opening(s, w, c, 1.5, 13.4, 17, look); opening(s, w, c, 1.7, 7.8, 11.6, look); if (i === 1) { opening(s, w, c, 3, 2, 6.2, { ...look, glass: "wood #4d2f27" }); } else opening(s, w, c, 2.4, 2, 6, { ...look, glass: "plain #3b3a38" }); }
  for (const [x, n] of [[29, 5.9], [34.3, 5.9], [34.3, 11.3], [29, 11.3]]) turret(x, n, 0.95, 0, 21);
  save(s, "courthouse", 21.5);
}

// --- Banting House. The middle is 42.99, -81.23177. Its front looks west to Adelaide Street.
{
  const s = shape(), BRICK = "brick #b89f74", TRIM = "paint #ddd0b0", ROOF = "slate #7d8384", glass = "glass #46525c", look = { trim: TRIM, every: 3.3, wide: 1, glass };
  const H = box(-12, 1.5, 2, 11.2); block(s, BRICK, H, -1, 6.8); block(s, TRIM, box(-12.4, 1.9, 1.6, 11.6), 6.6, 7); gable(s, ROOF, TRIM, [-12.5, 1.5, 1.4, 11.8], 6.9, 11.7, false, [true, true]);
  rows(s, H, [[1.2, 3.1], [4.4, 6.1]], look);
  { const w = wall([-12.5, 11.8], [-12.5, 1.4]); for (const e of [-1.2, 0, 1.2]) opening(s, w, 5.2 + e, 0.85, 7.6, 9.1, { trim: "paint #f0ead8", glass }); }
  // The wing behind, with its ridge turned the other way.
  const B = box(-3.4, 4.8, -0.6, 10.6); block(s, BRICK, B, -1, 6.8); gable(s, ROOF, BRICK, [-3.8, 5.2, -1, 11], 6.8, 12); rows(s, B, [[1.2, 3.1], [4.4, 6.1]], { ...look, only: [0, 1] });
  s.box("brick #7b5f4c", -4.8, -1.7, 1, 0.8, 0, 13.4); s.box("stone #8f8474", -4.8, -1.7, 1.25, 1.05, 13.1, 13.5);
  // The porch around the corner.
  const deck = [[-15, 0], [-5.5, 0], [-5.5, 2], [-12, 2], [-12, 8.4], [-15, 8.4]]; block(s, "stone #9f9686", deck, -1, 0.7);
  for (const p of [box(-15.3, -5.4, -0.3, 2), box(-15.3, -12, 2, 8.7)]) { block(s, TRIM, p, 3.3, 3.7); block(s, "slate #7a6a66", p.map(([e, n]) => [min(e, -5.4), n]), 3.7, 3.85); }
  gable(s, "slate #7a6a66", TRIM, [-15.5, -12, 4.6, 8.8], 3.8, 5, false, [true, false]);
  for (const [e, n] of [[-14.8, 0.2], [-14.8, 4.8], [-14.8, 8.2], [-10.4, 0.2], [-5.9, 0.2]]) s.skin(TRIM, [round(0.16, 0.7, 10, e, -n), round(0.13, 3.3, 10, e, -n)]);
  for (const [a, b] of [[[-14.8, 0.2], [-5.9, 0.2]], [[-14.8, 4.8], [-14.8, 0.2]]]) s.bar(TRIM, [a[0], 1.4, -a[1]], [b[0], 1.4, -b[1]], 0.12, 0.7);
  for (let k = 0; k < 4; k++) s.box("wood #8d6b50", -15.3 - k * 0.32, -6.5, 0.36, 2.6, -1, 0.5 - k * 0.2);
  opening(s, wall([-12, 11.2], [-12, 2]), 4.7, 1.1, 0.7, 2.9, { trim: TRIM, glass: "wood #9a5426" });
  // The newer part at the back.
  const N = box(4.8, 10.4, 3, 8.6), Q = box(4.8, 10.6, -3, 3); block(s, "brick #b7a07b", N, -1, 7.9); block(s, "brick #b7a07b", Q, -1, 9.6); rows(s, Q, [[1, 2.8], [5, 7]], { every: 5, wide: 3.6, glass, only: [0, 1] });
  save(s, "banting-house", 23.5);
}

// --- Eldon House. The middle is 42.98486, -81.25544. Its front looks south over the lawn, and Ridout Street is to the east.
{
  const s = shape(), WHITE = "paint #ecebe4", GREEN = "paint #24443a", ROOF = "slate #6a5c55", look = { trim: "paint #fbfaf6", glass: "glass #4a5560" };
  /** A roof that slopes on all four sides. */
  const hip = ([x0, x1, n0, n1], low, high, flat = 0.4) => { const w = min(x1 - x0, n1 - n0) / 2 - flat; s.skin(ROOF, [[0, low], [w, high]].map(([d, y]) => [[x0 + d, y, -(n0 + d)], [x1 - d, y, -(n0 + d)], [x1 - d, y, -(n1 - d)], [x0 + d, y, -(n1 - d)]])); };
  const H = box(-14.6, 1.6, -33.6, -14.6); block(s, WHITE, H, -2, 7); block(s, "paint #fbfaf6", box(-15.2, 2.2, -34.2, -14), 6.8, 7.3); hip([-15.4, 2.4, -34.4, -13.8], 7.3, 11, 1);
  // The long dormer over the front.
  { const D = box(-9.6, -3.4, -32.6, -26); block(s, "paint #fbfaf6", D, 8, 10); const w = wall(D[0], D[1]); for (let i = 0; i < 5; i++) opening(s, w, 0.7 + i * 1.2, 0.95, 8.5, 9.6, look); hip([-10.2, -2.8, -33.2, -25.4], 10, 11.3); }
  H.forEach((a, i) => { if (i === 2) return; const w = wall(a, H[(i + 1) % 4]), count = i ? 5 : 3; for (let j = 0; j < count; j++) { const d = (w.long * (j + 0.5)) / count; opening(s, w, d, 1.2, 4.6, 6.5, look); for (const e of [-0.95, 0.95]) opening(s, w, d + e, 0.5, 4.5, 6.6, { glass: GREEN, out: 0.12 }); if (i || j !== 1) opening(s, w, d, 1.4, 0.9, 3, look); } });
  // The veranda around the front and the east side, and the porch over the door.
  for (const plan of [[[-17.4, -36.8], [4.8, -36.8], [1.6, -33.6], [-14.6, -33.6]], [[4.8, -36.8], [4.8, -18], [1.6, -18], [1.6, -33.6]], [[-17.4, -22], [-17.4, -36.8], [-14.6, -33.6], [-14.6, -22]]]) { const [a, b, c, d] = plan; s.quad(ROOF, [a[0], 2.9, -a[1]], [b[0], 2.9, -b[1]], [c[0], 4.1, -c[1]], [d[0], 4.1, -d[1]]); block(s, "paint #fbfaf6", plan, 2.6, 2.9); block(s, "wood #8b8378", plan, -2, 0.35); }
  for (const [e, n] of [[-17.1, -36.5], [-13.4, -36.5], [-9.7, -36.5], [-8, -36.5], [-5, -36.5], [-3, -36.5], [0.8, -36.5], [4.5, -36.5], [4.5, -32], [4.5, -27.5], [4.5, -23], [4.5, -18.4], [-17.1, -31.5], [-17.1, -26.8], [-17.1, -22.4]]) s.box(WHITE, e, -n, 0.3, 0.3, 0.3, 2.7);
  block(s, WHITE, box(-8.6, -4.4, -37.6, -34), 2.5, 3.9); hip([-9, -4, -38, -33.6], 3.9, 4.5); opening(s, wall([-8.6, -37.6], [-4.4, -37.6]), 2.1, 2.6, 2.7, 3.7, { ...look, pointed: true }); opening(s, wall([-14.6, -33.6], [1.6, -33.6]), 8.1, 1.3, 0.35, 2.5, { glass: GREEN });
  for (const e of [-11.6, -1.6]) s.box("brick #9b8474", e, 19.5, 1.2, 1.6, 7, 12.4);
  // The rooms behind, and the coach house.
  const W = box(-6, 8.6, -14.6, -6.8); block(s, WHITE, W, -2, 6.2); gable(s, ROOF, WHITE, [-6.3, 9, -15, -6.4], 6.2, 8.4, false); rows(s, W, [[0.9, 2.5], [4, 5.6]], { ...look, every: 3.4, wide: 1.1 });
  block(s, WHITE, box(-5.2, -1, -6.8, 4), -2, 2.7); gable(s, ROOF, WHITE, [-5.5, -0.7, -6.8, 4], 2.7, 3.7);
  const C = box(-4, 9.4, 3, 8); block(s, WHITE, C, -2, 5.2); gable(s, ROOF, WHITE, [-4.3, 9.7, 2.6, 8.4], 5.2, 7.5, false); rows(s, C, [[0.6, 2.4]], { ...look, every: 3.2, wide: 1.2 });
  const B = box(4, 9.6, 8, 25.6); block(s, WHITE, B, -2, 5.4); gable(s, ROOF, WHITE, [3.7, 9.9, 7.8, 26], 5.4, 7.5); rows(s, B, [[0.5, 2.6]], { ...look, every: 3.6, wide: 1.6, only: [1, 2] });
  block(s, WHITE, box(-1.4, 4, 8, 21.6), -2, 3.7); s.quad(ROOF, [-1.7, 3.7, -8], [4, 4.7, -8], [4, 4.7, -21.8], [-1.7, 3.7, -21.8]);
  save(s, "eldon-house", 20);
}

// --- Canada Life Place, as plain boxes on purpose. The middle is 42.98228, -81.25242, and the heights are from the scan.
{
  const s = shape(), BRICK = "brick #cbb68f", PALE = "stone #d9cfba", WHITE = "metal #dfe1df";
  block(s, BRICK, box(-39, 66.5, -11.8, 42), -2, 16.4); block(s, BRICK, box(-39, 54, 42, 59), -2, 16.4);
  block(s, WHITE, box(-28, 58, -8, 56), 16.4, 24.1);
  block(s, BRICK, box(-54, -39, -11.8, 58), -3, 12); block(s, PALE, box(-67, -54, 3, 57.6), -3, 7.2);
  block(s, BRICK, box(29, 65, -17, -11.8), -2, 10.6);
  block(s, BRICK, box(54, 67.4, 42, 60), -2, 16.8);
  save(s, "canada-life-place", 20.5);
}

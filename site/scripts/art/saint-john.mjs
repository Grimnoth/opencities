// The Cathedral of the Immaculate Conception, Trinity Church, the City Market, Carleton Martello Tower and the Fort Howe Blockhouse in some detail, and the Reversing Falls Bridge in plain bars, because its engineer died less than 70 years ago.
// Sizes were read from Canada's laser scan of 2025, one meter to a step. Windows, doors, trim and colors are estimated from openly licensed photos.
//   node site/scripts/art/saint-john.mjs FOLDER
// Then put each on the map with npm run landmark. LESSONS.md in places/ca/saint-john has the commands.
import { writeFileSync } from "node:fs";
import { along, glb, round, shape } from "./tools.mjs";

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

// --- Cathedral of the Immaculate Conception. The middle is 45.278297, -66.056585. Its front looks a little south of east.
{
  const s = shape(), GRAY = "ashlar #a9a8a2", TRIM = "stone #b59f78", ROOF = "slate #55585c", GREEN = "copper #7fae98", look = { trim: TRIM, pointed: true };
  // The nave between its two aisles.
  block(s, GRAY, box(-10, 30.8, -7, 6), -1, 15); gable(s, ROOF, GRAY, [-10, 30.9, -7.4, 6.4], 14.8, 21.4, false, [false, true]);
  for (const [n, k] of [[-13.1, -1], [10.9, 1]]) {
    const inner = k < 0 ? -7 : 6, end = k < 0 ? 19 : 30.8, plan = k < 0 ? box(2, end, n, inner) : box(2, end, inner, n), out = n + k * 0.35;
    block(s, GRAY, plan, -1, 7.6); block(s, TRIM, k < 0 ? box(2, end, out, n + 0.2) : box(2, end, n - 0.2, out), 7.1, 7.7);
    s.quad(ROOF, ...(k < 0 ? [[2, 7.6, -out], [end, 7.6, -out], [end, 11.2, -inner], [2, 11.2, -inner]] : [[end, 7.6, -out], [2, 7.6, -out], [2, 11.2, -inner], [end, 11.2, -inner]]));
    for (const x of [2, end]) s.tri(GRAY, ...((x === 2) === (k < 0) ? [[x, 7.6, -inner], [x, 7.6, -out], [x, 11.2, -inner]] : [[x, 7.6, -out], [x, 7.6, -inner], [x, 11.2, -inner]]));
    const w = k < 0 ? wall([2, n], [end, n]) : wall([end, n], [2, n]), up = k < 0 ? wall([2, inner], [end, inner]) : wall([end, inner], [2, inner]), count = k < 0 ? 4 : 6;
    for (let i = 0; i < count; i++) { const d = (w.long * (i + 0.5)) / count; opening(s, w, d, 1.7, 1.9, 6.1, look); for (const e of [-0.95, 0, 0.95]) opening(s, up, d + e, 0.7, 12, 14.1, look); const [x, , z] = w.at((w.long * i) / count + 0.3, 0, 0.3); s.box(TRIM, x, z, 0.8, 0.8, -1, 6.6); }
  }
  // The arms, with a great window in each end.
  block(s, GRAY, box(-10.1, 2, -19, 15.8), -1, 16.6); gable(s, ROOF, GRAY, [-10.5, 2.4, -19.2, 16], 16.4, 21.8, true);
  for (const [a, b] of [[[-10.1, -19], [2, -19]], [[2, 15.8], [-10.1, 15.8]]]) { const w = wall(a, b); opening(s, w, 6.05, 5, 5.4, 15.4, look); for (const e of [-3.9, 3.9]) opening(s, w, 6.05 + e, 1.2, 3, 7.6, look); for (const e of [0.5, 11.6]) { const [x, , z] = w.at(e, 0, 0); s.box(TRIM, x, z, 1.5, 1.5, -1, 17.4); s.skin(TRIM, [round(0.85, 17.4, 4, x, z), round(0.05, 21.6, 4, x, z)]); } }
  // The choir and the chapels beside it.
  block(s, GRAY, box(-21, -10, -6, 5), -1, 17); gable(s, ROOF, GRAY, [-21, -10, -6.4, 5.4], 16.8, 21.3, false, [true, false]); opening(s, wall([-21, 5], [-21, -6]), 5.5, 4.4, 7, 15.6, look);
  block(s, GRAY, box(-27, -10, -18.1, -6), -1, 9.6); gable(s, ROOF, GRAY, [-27.3, -10, -18.4, -5.8], 9.4, 15, false, [true, false]); rows(s, box(-27, -10, -18.1, -6), [[2.4, 6.6]], { ...look, every: 3.8, wide: 1.4, only: [0, 3] });
  block(s, GRAY, box(-27.2, -10, 5, 15.8), -1, 9.6); gable(s, ROOF, GRAY, [-27.5, -10, 4.8, 16.1], 9.4, 13.6, false, [true, false]); rows(s, box(-27.2, -10, 5, 15.8), [[2.4, 6.6]], { ...look, every: 3.8, wide: 1.4, only: [2, 3] });
  block(s, GRAY, box(-27, -21, -6, 5), -1, 4.6);
  // The front between the tower and the north aisle: a great window, corner piers with pinnacles, and the porch.
  { const w = wall([30.8, -7], [30.8, 6]); opening(s, w, 6.5, 5.2, 9.8, 17.6, look); s.quad(TRIM, w.at(-0.2, 8.6, 0.12), w.at(13.2, 8.6, 0.12), w.at(13.2, 9.1, 0.12), w.at(-0.2, 9.1, 0.12));
    for (const n of [-7, 6]) { s.box(TRIM, 30.8, -n, 1.5, 1.5, -1, 18); s.skin(TRIM, [round(0.85, 18, 4, 30.8, -n), round(0.05, 23.4, 4, 30.8, -n)]); }
    s.box(GREEN, 31, 0.5, 0.35, 0.35, 21.3, 23.6); s.box(GREEN, 31, 0.5, 0.35, 1.3, 22.6, 22.9);
    block(s, TRIM, box(30.8, 33.8, -4.8, 3.8), -1, 6); gable(s, ROOF, TRIM, [30.8, 34.1, -5, 4], 6, 12, false, [false, true]); const d = wall([33.8, -4.8], [33.8, 3.8]); opening(s, d, 4.3, 3.6, 0, 6.8, { trim: GRAY, pointed: true, glass: "wood #4a3527", out: 0.35 });
    opening(s, wall([30.8, 6], [30.8, 10.9]), 2.45, 1.4, 2, 6, look); }
  // The tower at the south corner, with its copper spire.
  { const x = 23, n = -11, half = 4, T = box(x - half, x + half, n - half, n + half); block(s, GRAY, T, -1, 17); block(s, TRIM, T, 17, 32.6); block(s, TRIM, box(x - half - 0.25, x + half + 0.25, n - half - 0.25, n + half + 0.25), 31.8, 33.2);
    for (const y of [8.2, 16.6]) block(s, TRIM, box(x - half - 0.15, x + half + 0.15, n - half - 0.15, n + half + 0.15), y, y + 0.5);
    for (let i = 0; i < 4; i++) { const w = wall(T[i], T[(i + 1) % 4]); for (const e of [-1.1, 1.1]) opening(s, w, 4 + e, 1.3, 19.4, 27.6, { ...look, glass: "metal #4c4a42" }); for (const e of [-2.4, -0.8, 0.8, 2.4]) opening(s, w, 4 + e, 0.8, 28.8, 31, { trim: TRIM, pointed: true, glass: "stone #8d7b5c" });
      if (i !== 2) { const c = w.at(4, 12.6, 0.14), ring = (r, o) => Array.from({ length: 20 }, (_, k) => w.at(4 + r * cos((k * PI) / 10), 12.6 + r * sin((k * PI) / 10), o)); for (const [m, r, o] of [[TRIM, 1.7, 0.1], ["glass #353d44", 1.25, 0.14]]) { const p = ring(r, o), q = w.at(4, 12.6, o); p.forEach((a, k) => s.tri(m, q, a, p[(k + 1) % 20])); } s.bar(TRIM, w.at(2.8, 12.6, 0.2), w.at(5.2, 12.6, 0.2), 0.14); s.bar(TRIM, w.at(4, 11.4, 0.2), w.at(4, 13.8, 0.2), 0.14); void c; }
      if (i === 0) opening(s, w, 4, 2.6, 0, 6, { trim: TRIM, pointed: true, glass: "wood #4a3527", out: 0.3 }); else if (i === 1) for (const e of [-1.4, 1.4]) opening(s, w, 4 + e, 1, 3, 6.4, look); }
    for (const [e, m] of T) { s.box(TRIM, e, -m, 1.7, 1.7, -1, 31.4); s.box(TRIM, e, -m, 1.2, 1.2, 31.4, 34.4); s.skin(TRIM, [round(0.75, 34.4, 4, e, -m), round(0.05, 38.6, 4, e, -m)]); }
    spire(s, GREEN, x, n, 3.4, 33.2, 61.6); for (let i = 0; i < 4; i++) { const a = (i * PI) / 2, w = 1.6; s.box(TRIM, x + cos(a) * 2.7, -n - sin(a) * 2.7, w, w, 33.2, 36.6); s.skin(GREEN, [round(1.2, 36.6, 4, x + cos(a) * 2.7, -n - sin(a) * 2.7), round(0.05, 39.4, 4, x + cos(a) * 2.7, -n - sin(a) * 2.7)]); }
    s.box("gold #b99a4e", x, -n, 0.16, 0.16, 61, 62.7); s.box("gold #b99a4e", x, -n, 0.16, 0.9, 61.9, 62.1); }
  save(s, "cathedral", -24.1);
}

// --- Trinity Church. The middle is 45.272265, -66.059295. Its front looks west to Germain Street.
{
  const s = shape(), GRAY = "ashlar #a39c8c", TRIM = "stone #8c7c62", ROOF = "slate #57625c", GREEN = "copper #6fa58c", look = { trim: TRIM, pointed: true };
  // The nave, with a lower aisle on each side and a small cross gable at its east end.
  block(s, GRAY, box(-35, 8, -6.6, 4.6), -2, 12); gable(s, ROOF, GRAY, [-35.1, 8.1, -7, 5], 11.8, 20, false);
  for (const k of [-1, 1]) {
    const inner = k < 0 ? -6.6 : 4.6, n = k < 0 ? -12 : 8.6, a = k < 0 ? -27 : -34, b = 7.5, out = n + k * 0.3, w = k < 0 ? wall([a, n], [b, n]) : wall([b, n], [a, n]), count = k < 0 ? 7 : 8;
    block(s, GRAY, k < 0 ? box(a, b, n, inner) : box(a, b, inner, n), -2, 5);
    s.quad(ROOF, ...(k < 0 ? [[a, 5, -out], [b, 5, -out], [b, 9.4, -inner], [a, 9.4, -inner]] : [[b, 5, -out], [a, 5, -out], [a, 9.4, -inner], [b, 9.4, -inner]]));
    for (const x of [a, b]) s.tri(GRAY, ...((x === a) === (k < 0) ? [[x, 5, -inner], [x, 5, -out], [x, 9.4, -inner]] : [[x, 5, -out], [x, 5, -inner], [x, 9.4, -inner]]));
    for (let i = 0; i < count; i++) { opening(s, w, (w.long * (i + 0.5)) / count, 1.5, 1.2, 4.2, look); const [x, , z] = w.at((w.long * i) / count + 0.3, 0, 0.3); s.box(TRIM, x, z, 0.7, 0.8, -2, 4.4); }
  }
  block(s, GRAY, box(-4.5, 1.5, -12.6, 9.4), -2, 5.2); gable(s, ROOF, GRAY, [-4.8, 1.8, -12.8, 9.6], 5, 9.6, true);
  for (const w of [wall([-4.5, -12.8], [1.5, -12.8]), wall([1.5, 9.6], [-4.5, 9.6])]) opening(s, w, 3, 2.4, 1.6, 6.6, look);
  // The front: a great window, two corner piers with pinnacles, and the porch with its red doors.
  { const w = wall([-35, 4.6], [-35, -6.6]); opening(s, w, 5.6, 5, 6.6, 15.2, look); s.box(TRIM, -35, 1, 0.35, 0.35, 19.8, 22); s.box(TRIM, -35, 1, 0.35, 1.2, 21, 21.3);
    for (const n of [-6.6, 4.6]) { s.box(TRIM, -35, -n, 1.4, 1.4, -2, 14); s.skin(TRIM, [round(0.8, 14, 4, -35, -n), round(0.05, 18, 4, -35, -n)]); }
    block(s, GRAY, box(-39.4, -35, -6.2, 4.2), -2, 5); s.quad(ROOF, [-39.6, 5, 6.4], [-35, 7, 6.4], [-35, 7, -4.4], [-39.6, 5, -4.4]); s.tri(GRAY, [-39.4, 5, 6.2], [-35, 5, 6.2], [-35, 6.9, 6.2]); s.tri(GRAY, [-35, 5, -4.2], [-39.4, 5, -4.2], [-35, 6.9, -4.2]);
    block(s, TRIM, box(-40.4, -36, -3.6, 1.6), -2, 5); gable(s, ROOF, TRIM, [-40.6, -36, -3.9, 1.9], 4.9, 9, false); const d = wall([-40.6, 1.6], [-40.6, -3.6]); opening(s, d, 2.6, 2.8, -0.6, 5.4, { trim: GRAY, pointed: true, glass: "wood #8f2f2c", out: 0.12 });
    for (const n of [-5.2, 3.2]) opening(s, wall([-39.4, n + 0.8], [-39.4, n - 0.8]), 0.8, 0.9, 0.8, 3.8, look); }
  // The tower at the southwest corner, with its copper spire and four clocks.
  { const x = -31, n = -10.5, half = 3.7, T = box(x - half, x + half, n - half, n + half); block(s, GRAY, T, -2, 25.4); block(s, TRIM, box(x - half - 0.3, x + half + 0.3, n - half - 0.3, n + half + 0.3), 24.6, 25.8);
    for (const y of [7.6, 15.4]) block(s, TRIM, box(x - half - 0.15, x + half + 0.15, n - half - 0.15, n + half + 0.15), y, y + 0.45);
    for (const [e, m] of T) s.box(TRIM, e, -m, 1.3, 1.3, -2, 15.4);
    s.skin(GREEN, [flat(box(x - half - 0.5, x + half + 0.5, n - half - 0.5, n + half + 0.5), 25.8), flat(box(x - 3.1, x + 3.1, n - 3.1, n + 3.1), 27.6), flat(box(x - 2.2, x + 2.2, n - 2.2, n + 2.2), 32)]); spire(s, GREEN, x, n, 2.75, 31.2, 50.4);
    for (let i = 0; i < 4; i++) { const w = wall(T[i], T[(i + 1) % 4]); for (const e of [-1.15, 1.15]) opening(s, w, half + e, 1.4, 17, 23.2, { ...look, glass: "metal #8d8a7e" }); if (i !== 1) opening(s, w, half, 1.2, 9.6, 13.8, look); if (i !== 2) opening(s, w, half, 1, 2, 5.6, look);
      // Each clock sits in a small copper gable at the foot of the spire.
      const g = (d, y, o) => w.at(half + d, y, o); s.tri(GREEN, g(-2.3, 26.2, 0.15), g(2.3, 26.2, 0.15), g(0, 32.4, 0.15)); s.quad(GREEN, g(2.3, 26.2, 0.15), g(2.3, 26.2, -2), g(0, 32.4, -2), g(0, 32.4, 0.15)); s.quad(GREEN, g(-2.3, 26.2, -2), g(-2.3, 26.2, 0.15), g(0, 32.4, 0.15), g(0, 32.4, -2));
      for (const [m, r, o] of [["metal #4d6a5d", 1.15, 0.2], ["paint #ecebe4", 0.95, 0.25]]) for (let k = 0; k < 20; k++) { const q = (j) => g(r * cos((j * PI) / 10), 28.1 + r * sin((j * PI) / 10), o); s.tri(m, g(0, 28.1, o), q(k), q(k + 1)); }
      s.bar("metal #2b2a28", g(0, 28.1, 0.3), g(0, 28.8, 0.3), 0.1); s.bar("metal #2b2a28", g(0, 28.1, 0.3), g(0.5, 27.9, 0.3), 0.1); }
    s.box("metal #3f5a55", x, -n, 0.14, 0.14, 50, 52.3); s.box("gold #b99a4e", x, -n, 1.5, 0.12, 51.8, 52.1); s.box("metal #3f5a55", x, -n, 0.9, 0.9, 50.9, 51); }
  // The hall behind the church, and the low passage to it.
  block(s, GRAY, box(23, 47.4, -9.8, 7.4), -2, 8.8); gable(s, GREEN, GRAY, [22.8, 47.6, -10.1, 7.7], 8.6, 17.2, false); rows(s, box(23, 47.4, -9.8, 7.4), [[1.6, 5.6]], { ...look, every: 4, wide: 1.4, only: [0, 2] });
  for (const w of [wall([47.4, -9.8], [47.4, 7.4]), wall([23, 7.4], [23, -9.8])]) opening(s, w, 8.6, 3.4, 6.8, 13, look);
  block(s, GRAY, box(7.5, 23, 4, 7.4), -2, 3.6); block(s, ROOF, box(7.5, 23, 3.8, 7.6), 3.6, 3.9);
  save(s, "trinity-church", 13.7);
}

// --- Saint John City Market. The middle is 45.273914, -66.05997. The street climbs 5 m from one end to the other, and the roof stays level.
{
  const s = shape(), BRICK = "brick #8f4438", TRIM = "stone #b3a27c", ROOF = "metal #8d9092", SLATE = "slate #3b4148", GREEN = "copper #4f8f7c", glass = "glass #3a4650", look = { trim: TRIM, glass };
  // The long hall: a high middle with windows along both sides, and lower halls beside it.
  block(s, BRICK, box(-45, 46, -8.6, 5), -4, 9.6); gable(s, ROOF, BRICK, [-45.2, 46, -9, 5.4], 9.4, 11.8, false, [true, false]);
  for (const [n, k, a, b] of [[-14.9, -1, -45, 45], [9.8, 1, -45, 45]]) { const inner = k < 0 ? -8.6 : 5; block(s, BRICK, k < 0 ? box(a, b, n, inner) : box(a, b, inner, n), -4, 4.8); const o = n + k * 0.3; s.quad(ROOF, ...(k < 0 ? [[a, 4.8, -o], [b, 4.8, -o], [b, 7.2, -inner], [a, 7.2, -inner]] : [[b, 4.8, -o], [a, 4.8, -o], [a, 7.2, -inner], [b, 7.2, -inner]]));
    s.tri(BRICK, ...(k < 0 ? [[a, 4.8, -inner], [a, 4.8, -o], [a, 7.2, -inner]] : [[a, 4.8, -o], [a, 4.8, -inner], [a, 7.2, -inner]]));
    const up = k < 0 ? wall([-45, inner], [46, inner]) : wall([46, inner], [-45, inner]); for (let d = 2; d < up.long - 1; d += 3.1) opening(s, up, d, 2.3, 7.5, 9.1, { trim: "paint #d8d3c4", glass }); }
  for (const [n0, n1, i] of [[-18.6, -14.9, 0], [9.8, 14.8, 2]]) { const p = box(-31.6, 24.4, n0, n1); block(s, BRICK, p, -4, 4.4); block(s, TRIM, p.map(([e, n]) => [e, n]), 4.3, 4.6); const w = wall(p[i], p[(i + 1) % 4]); for (let d = 3; d < w.long - 2; d += 5) opening(s, w, d, 2.9, -0.2, 3, look); }
  // The end on Germain Street, with its clock, and the glass entrance before it.
  { const w = wall([-45, 5], [-45, -8.6]); for (const e of [-5.4, -2.6, 2.6, 5.4]) { const [x, , z] = w.at(6.8 + e, 0, 0.2); s.box("brick #7d3a30", x, z, 0.7, 0.9, -4, 10); } s.quad("metal #c9a24a", w.at(5.6, 5.4, 0.2), w.at(8, 5.4, 0.2), w.at(8, 7.4, 0.2), w.at(5.6, 7.4, 0.2));
    const p = Array.from({ length: 16 }, (_, i) => w.at(6.8 + 0.8 * cos((i * PI) / 8), 8.7 + 0.8 * sin((i * PI) / 8), 0.25)), c = w.at(6.8, 8.7, 0.25); p.forEach((q, i) => s.tri("paint #e9e6da", c, q, p[(i + 1) % 16]));
    block(s, "glass #6f8a8c", box(-55, -45, 0, 9.6), -4, 2.4); block(s, GREEN, box(-55.3, -45, -0.3, 9.9), 2.4, 2.9); block(s, "metal #a7a9ab", box(-54, -45, -5.4, 0), -4, 2.6); gable(s, "metal #a7a9ab", "metal #a7a9ab", [-54.2, -45, -5.6, 0.2], 2.6, 4.6, false, [true, false]); opening(s, wall([-54, 0], [-54, -5.4]), 2.7, 3.2, -2.4, 1.6, { trim: "metal #8b8d90", glass }); }
  // The head house on Charlotte Street: brick with sandstone arches under a slate roof with two towers.
  { const H = box(46, 62.4, -15.6, 10), base = 2.4, front = wall(H[1], H[2]), at = (px) => px + 12.8; block(s, BRICK, H, -1, 16); block(s, TRIM, box(45.8, 62.9, -16, 10.4), 15.8, 16.6); block(s, TRIM, box(46, 62.6, -15.8, 10.2), base + 4.3, base + 4.9); for (const y of [8.6, 12.8]) block(s, TRIM, box(46, 62.55, -15.75, 10.15), base + y, base + y + 0.3);
    s.skin(SLATE, [[0, 16.6], [1.5, 18.9]].map(([d, y]) => flat(box(46 + d, 62.4 - d, -15.6 + d, 10 - d), y)));
    const arch = (w, d, low, top) => { const half = 0.62, ring = (h, a, b) => [[-h, a], [h, a], ...Array.from({ length: 7 }, (_, i) => [h * cos((i * PI) / 6), b - half + h * sin((i * PI) / 6)])], fan = (m, p, o) => { for (let i = 1; i + 1 < p.length; i++) s.tri(m, ...[p[0], p[i], p[i + 1]].map(([x, y]) => w.at(d + x, y, o))); }; fan(TRIM, ring(half + 0.32, low - 0.25, top), 0.08); fan(glass, ring(half, low, top), 0.14); };
    for (const [y0, y1] of [[5.5, 8.1], [9.7, 12.2]]) { for (const [c, pair] of [[-10.1, 1], [-7, 0], [-4, 1], [0, 1], [4.2, 1], [7.2, 0], [10.2, 1]]) for (const e of pair ? [-0.75, 0.75] : [0]) arch(front, at(c + e), base + y0, base + y1); for (const w of [wall(H[0], H[1]), wall(H[2], H[3])]) for (let d = 2.4; d < 15; d += 3.8) arch(w, d, base + y0, base + y1); }
    for (const c of [-10.2, -7.2, -4.2, 4.6, 7.6, 10.4]) opening(s, front, at(c), 2.1, base + 0.4, base + 3.6, { trim: TRIM, glass: "glass #2e363d" });
    opening(s, front, at(0), 4.6, base - 0.4, base + 5, { trim: TRIM, glass: TRIM, out: 0.25 }); opening(s, front, at(0), 3.4, base - 0.4, base + 3.6, { glass: "metal #23262a", out: 0.32 });
    for (const c of [-7, 7.2]) { const n = -2.8 + c, p = box(57.4, 62.3, n - 2.4, n + 2.4); block(s, SLATE, p, 16.6, 17); s.skin(SLATE, [[0, 17], [0.7, 19], [1.2, 20.3]].map(([d, y]) => flat(box(57.4 + d, 62.3 - d, n - 2.4 + d, n + 2.4 - d), y))); block(s, TRIM, box(58.4, 61.3, n - 1.4, n + 1.4), 20.3, 20.8); block(s, TRIM, box(61, 62.5, n - 1.8, n + 1.8), 16.6, 18.6); for (const e of [-1.05, 0, 1.05]) opening(s, wall([62.5, n - 1.8], [62.5, n + 1.8]), 1.8 + e, 0.7, 16.9, 18.3, { glass }); }
    block(s, TRIM, box(60.6, 62.5, -4.2, -1.4), 16.6, 18.8); for (const e of [-0.6, 0.6]) opening(s, wall([62.5, -4.2], [62.5, -1.4]), 1.4 + e, 0.8, 16.9, 18.4, { glass }); }
  save(s, "city-market", 14.4);
}

// --- Carleton Martello Tower. The middle is 45.252031, -66.076293. The scan shows only the shelter around it during repairs, so its heights come from photos and its own width.
{
  const s = shape(), STONE = "stone #97928a", CAP = "stone #7f7b72", POST = "concrete #8b8378", DARK = "metal #2b2a28", n = 40;
  s.skin(STONE, [[7.75, -2], [7.7, 0], [7.35, 3.4], [7, 6.8], [6.85, 9.6]].map(([r, y]) => round(r, y, n))); s.skin(CAP, [[7, 9.6], [7.35, 9.8], [7.35, 10.2], [7, 10.35]].map(([r, y]) => round(r, y, n)));
  const slot = (degrees, y, wide, high, r) => { const a = (degrees * PI) / 180, u = [-sin(a), cos(a)], p = (d, h) => [r * cos(a) + u[0] * d, h, -(r * sin(a) + u[1] * d)]; s.quad(DARK, p(-wide / 2, y), p(wide / 2, y), p(wide / 2, y + high), p(-wide / 2, y + high)); };
  for (const a of [20, 110, 200, 290]) slot(a, 5, 0.8, 0.9, 7.3); for (let a = 65; a < 360; a += 90) slot(a, 1.6, 0.35, 0.6, 7.65);
  slot(155, 4, 1.5, 2.4, 7.4); for (let i = 0; i < 10; i++) { const a = (155 * PI) / 180, r = 7.6 + i * 0.42; s.box("wood #6d6358", r * cos(a), -r * sin(a), 1.2, 1.2, -1, 3.9 - i * 0.42); }
  // The wartime command post on the roof: a tall room with a round front to the bay, and a lower one behind it.
  const post = (r, y, back = 2.6) => [...Array.from({ length: 15 }, (_, i) => { const a = PI + (i * PI) / 14; return [r * cos(a), y, -(r * sin(a) - 0.6)]; }), [r, y, -back], [-r, y, -back]];
  s.skin(POST, [post(3.9, 10), post(3.9, 13.8)]); s.skin("concrete #6f6a62", [post(4.25, 13.8, 2.9), post(4.25, 14.3, 2.9)]);
  for (let i = 0; i < 5; i++) { const a = PI * (1.14 + i * 0.18), u = [-sin(a), cos(a)], p = (d, h) => [3.96 * cos(a) + u[0] * d, h, -(3.96 * sin(a) - 0.6 + u[1] * d)]; s.quad(DARK, p(-0.65, 12.3), p(0.65, 12.3), p(0.65, 13.1), p(-0.65, 13.1)); }
  block(s, POST, box(-3.4, 3.4, 2.6, 5.4), 10, 12); block(s, "concrete #6f6a62", box(-3.7, 3.7, 2.6, 5.7), 12, 12.35);
  save(s, "martello-tower", 0);
}

// --- Fort Howe Blockhouse. The middle is 45.277966, -66.070926.
{
  const s = shape(), LOGS = "wood #8a857b", DARK = "wood #5f5a52", ROOF = "wood #6d675e", low = box(-3.1, 3.1, -2.95, 2.95), high = box(-3.55, 3.55, -3.4, 3.4);
  block(s, LOGS, low, -2, 2.9); block(s, LOGS, high, 2.8, 5.4); s.quad(DARK, ...flat(high, 2.78).reverse());
  for (let y = 0.3; y < 5.3; y += 0.3) for (const [i, p] of (y < 2.7 ? low : high).entries()) { const q = (y < 2.7 ? low : high)[(i + 1) % 4], w = wall(p, q); s.quad(DARK, w.at(0, y, 0.02), w.at(w.long, y, 0.02), w.at(w.long, y + 0.035, 0.02), w.at(0, y + 0.035, 0.02)); }
  s.skin(ROOF, [flat(box(-3.85, 3.85, -3.7, 3.7), 5.3), flat(box(-0.05, 0.05, -0.05, 0.05), 9)], { base: true });
  for (let i = 0; i < 4; i++) { const w = wall(low[i], low[(i + 1) % 4]), v = wall(high[i], high[(i + 1) % 4]); for (const d of [1.5, w.long - 1.5]) opening(s, w, d, 0.7, 1.4, 1.95, { glass: DARK, out: 0.05 }); opening(s, v, v.long / 2, 0.8, 3.9, 4.6, { glass: DARK, out: 0.05 }); if (!i) opening(s, w, w.long / 2, 1.1, 0, 2.1, { glass: "wood #746e64", trim: DARK, out: 0.07 }); }
  save(s, "blockhouse", 41.6);
}

// --- Reversing Falls Bridge, in plain bars. The middle is 45.259518, -66.086714, and heights are over the road there, 32 m above the sea.
{
  const s = shape(), STEEL = "metal #8f958f", DARK = "metal #4b5450", ROAD = "concrete #8d8b86", LONG = 100, FOOT = 84, PANELS = 20;
  const road = (d) => along([[-140, 23.4], [-128, 28], [-104, 29.1], [-80, 29.8], [-56, 30.6], [-32, 31.4], [-8, 32], [8, 32], [32, 31.4], [56, 30.6], [80, 29.8], [104, 28.9], [128, 28]], d) - 32, arch = (d) => -3 - 19 * (d / FOOT) ** 2, at = (d, v, y) => [d, y, -v];
  for (let d = -LONG; d < LONG; d += 10) {
    const slab = (m, v0, v1, y0, y1) => s.skin(m, [y0, y1].map((y) => [at(d, v0, road(d) + y), at(d + 10, v0, road(d + 10) + y), at(d + 10, v1, road(d + 10) + y), at(d, v1, road(d) + y)]), { base: true });
    slab(ROAD, -4.6, 4.6, -0.7, -0.25); for (const k of [-1, 1]) { slab(ROAD, min(k * 4.6, k * 7), max(k * 4.6, k * 7), -0.4, 0.15); for (const y of [0.7, 1.25]) s.bar("metal #b9bdb9", at(d, k * 6.9, road(d) + y), at(d + 10, k * 6.9, road(d + 10) + y), 0.09); for (let e = 0; e < 10; e += 2.5) s.bar("metal #b9bdb9", at(d + e, k * 6.9, road(d + e)), at(d + e, k * 6.9, road(d + e) + 1.3), 0.1); s.bar(DARK, at(d, k * 5.4, road(d) - 1.1), at(d + 10, k * 5.4, road(d + 10) - 1.1), 0.6, 0.9); }
  }
  const step = (2 * FOOT) / PANELS, x = (i) => -FOOT + i * step;
  for (let i = 0; i <= PANELS; i++) {
    const a = x(i), b = x(i + 1);
    for (const v of [-5.4, 5.4]) { s.bar(STEEL, at(a, v, arch(a)), at(a, v, road(a) - 1), 0.5); if (i < PANELS) { s.bar(STEEL, at(a, v, arch(a)), at(b, v, arch(b)), 0.75, 1.1); const [p, q] = i < PANELS / 2 ? [a, b] : [b, a]; s.bar(STEEL, at(p, v, road(p) - 1.2), at(q, v, arch(q)), 0.4); } }
    s.bar(STEEL, at(a, -5.4, arch(a)), at(a, 5.4, arch(a)), 0.4); s.bar(DARK, at(a, -5.4, road(a) - 1.1), at(a, 5.4, road(a) - 1.1), 0.4, 0.7); if (i < PANELS) s.bar(STEEL, at(a, -5.4, arch(a)), at(b, 5.4, arch(b)), 0.25);
  }
  for (const k of [-1, 1]) for (const v of [-5.4, 5.4]) s.box("concrete #9b968b", k * (FOOT + 1.2), -v, 4, 2.6, -36, arch(FOOT) + 0.6);
  save(s, "reversing-falls-bridge", 27.5);
}

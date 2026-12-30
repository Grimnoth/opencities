// The Victoria Park Clock Tower and St. Mary Our Lady of the Seven Sorrows, both in Kitchener.
// Sizes were read from Canada's laser scan of 2018, one height a meter. The church's front follows a photo (see SOURCES.md of the place); its sides, back and roof, and all details of the clock tower, are estimated and kept plain.
//   GLB=/folder node site/scripts/art/kitchener-waterloo.mjs
// Then put each on the map with npm run landmark. LESSONS.md in places/ca/kitchener-waterloo has the commands.
import { writeFileSync } from "node:fs";
import { glb, round, shape } from "./tools.mjs";

const folder = process.env.GLB ?? process.argv[2] ?? ".", { PI, cos, sin, hypot, floor } = Math;
// Each is drawn square to its own walls, in [across, along] meters, and turned at the end.
const flat = (plan, y) => plan.map(([e, n]) => [e, y, -n]), block = (s, m, plan, low, top) => s.skin(m, [flat(plan, low), flat(plan, top)]);
const box = (x0, x1, n0, n1) => [[x0, n0], [x1, n0], [x1, n1], [x0, n1]], about = (r, x = 0, n = 0) => box(x - r, x + r, n - r, n + r);
/** A spot on the wall from p to q: `d` meters along it, `o` out of it. Walls run counterclockwise. */
const wall = (p, q) => { const long = hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / long, (q[1] - p[1]) / long]; return { long, at: (d, y, o = 0) => [p[0] + u[0] * d + u[1] * o, y, -(p[1] + u[1] * d - u[0] * o)] }; };
const walls = (plan) => plan.map((p, i) => wall(p, plan[(i + 1) % plan.length]));
const fan = (s, m, w, ring, o) => { for (let i = 1; i + 1 < ring.length; i++) s.tri(m, ...[ring[0], ring[i], ring[i + 1]].map(([x, y]) => w.at(x, y, o))); };
/** An opening with a round or a pointed top. */
function opening(s, m, w, d, wide, low, top, { pointed = false, out = 0.1 } = {}) {
  const h = wide / 2, arch = pointed ? [[h, top - h * 1.5], [h * 0.86, top - h * 0.75], [h * 0.5, top - h * 0.28], [0, top], [-h * 0.5, top - h * 0.28], [-h * 0.86, top - h * 0.75], [-h, top - h * 1.5]] : Array.from({ length: 13 }, (_, i) => [h * cos((i / 12) * PI), top - h + h * sin((i / 12) * PI)]);
  fan(s, m, w, [[d - h, low], [d + h, low], ...arch.map(([x, y]) => [d + x, y])], out);
}
const window = (s, w, d, wide, low, top) => { opening(s, BROWN, w, d, wide + 0.5, low - 0.25, top + 0.35, { pointed: true, out: 0.06 }); opening(s, PALE, w, d, wide, low, top, { pointed: true, out: 0.12 }); };
const disc = (s, m, w, d, y, r, o) => fan(s, m, w, Array.from({ length: 28 }, (_, i) => [d + r * cos((i / 14) * PI), y + r * sin((i / 14) * PI)]), o);
/** A gabled roof over a box, with the wall's brick in its gables. */
function gable(s, m, brick, [x0, x1, n0, n1], eaves, ridge, along) {
  const c = along ? (x0 + x1) / 2 : (n0 + n1) / 2, P = (e, n, y) => [e, y, -n], [a, b, d, e] = [P(x0, n0, eaves), P(x1, n0, eaves), P(x1, n1, eaves), P(x0, n1, eaves)];
  if (along) { const [f, g] = [P(c, n0, ridge), P(c, n1, ridge)]; s.quad(m, b, d, g, f); s.quad(m, e, a, f, g); s.tri(brick, a, b, f); s.tri(brick, d, e, g); }
  else { const [f, g] = [P(x0, c, ridge), P(x1, c, ridge)]; s.quad(m, a, b, g, f); s.quad(m, d, e, f, g); s.tri(brick, e, a, f); s.tri(brick, b, d, g); }
}
const BRICK = "brick #a3553f", TRIM = "stone #cfc4ad", GLASS = "glass #353d44", SLATE = "slate #6d7274", STONE = "stone #d6cdba", GREEN = "copper #7fa391", DARK = "stone #5a564f", FACE = "paint #f1eee4", BLACK = "paint #2a2a2a", BROWN = "stone #876b5a", PALE = "paint #d5d8d6", LEAD = "paint #6d7072", DOOR = "paint #6a6d5c";

// --- The Victoria Park Clock Tower. The middle is 43.44851, -80.49386.
{
  const s = shape(), step = (r, a, b, m = STONE) => block(s, m, about(r), a, b);
  step(3.5, -0.5, 0.5); step(3, 0.5, 7.4); step(3.35, 7.4, 7.9); step(2.75, 7.9, 10.9); step(3.1, 10.9, 11.4);
  for (const w of walls(about(3))) { opening(s, TRIM, w, 3, 3.4, 0.5, 6.4, { out: 0.06 }); opening(s, DARK, w, 3, 2.8, 0.5, 6.1); }
  for (const w of walls(about(2.75))) {
    disc(s, TRIM, w, 2.75, 9.4, 1.2, 0.05); disc(s, FACE, w, 2.75, 9.4, 1.02, 0.1);
    for (const [turn, long, wide] of [[0.95, 0.6, 0.09], [-0.62, 0.86, 0.06]]) { const [x, y] = [sin(turn), cos(turn)]; s.quad(BLACK, w.at(2.75 + y * wide, 9.4 - x * wide, 0.14), w.at(2.75 + y * wide + x * long, 9.4 - x * wide + y * long, 0.14), w.at(2.75 - y * wide + x * long, 9.4 + x * wide + y * long, 0.14), w.at(2.75 - y * wide, 9.4 + x * wide, 0.14)); }
  }
  s.skin(STONE, [round(2.35, 11.4, 8), round(2.35, 12.7, 8)]);
  s.skin(GREEN, [0, 0.2, 0.4, 0.6, 0.8, 0.95].map((t) => round(2.45 * cos((t * PI) / 2), 12.7 + 2.5 * sin((t * PI) / 2), 24)));
  s.skin(GREEN, [round(0.2, 15.1, 8), round(0.04, 15.8, 8)]);
  writeFileSync(`${folder}/clock-tower.glb`, glb(s.turn(-30)));
}

// --- St. Mary Our Lady of the Seven Sorrows. The middle is 43.45217, -80.4903. The front faces northwest, which is -x here.
{
  const s = shape();
  // The nave and choir under one long roof, with the round end beyond.
  const nave = box(-33.4, 8, 0.2, 18.8); block(s, BRICK, nave, -1.5, 12.9); gable(s, SLATE, BRICK, [-33.4, 8, -0.2, 19.2], 12.7, 21.4, false);
  // The arms of the cross.
  for (const plan of [box(-7.6, 0.6, -5.4, 1), box(-7.6, 0.6, 18, 23.2)]) block(s, BRICK, plan, -1.5, 13.4);
  gable(s, SLATE, BRICK, [-8, 1, -5.6, 23.5], 13.2, 19.2, true);
  // The end of the choir has many sides.
  { const end = (g, y) => [[8, 0.2 - g], [11.2 + g, 1.2 - g], [14 + g, 5.4], [14 + g, 13.6], [11.2 + g, 17.4 + g], [8, 18.8 + g]].map(([e, n]) => [e, y, -n]); s.skin(BRICK, [end(0, -1.5), end(0, 12.9)]); const r = end(0.4, 12.7), top = [8, 21.4, -9.5]; for (let i = 0; i + 1 < r.length; i++) s.tri(SLATE, r[i], r[i + 1], top);
    for (const i of [1, 2, 3]) { const p = end(0, 0), w = wall([p[i][0], -p[i][2]], [p[i + 1][0], -p[i + 1][2]]); window(s, w, w.long / 2, 1.5, 4.5, 10.5); } }
  block(s, BRICK, box(9.4, 11.6, 14, 15.8), 12, 22);
  // Low rooms beside the choir, and the priests' house on the south, joined to them.
  block(s, BRICK, box(0.6, 9, -9.4, 0.4), -1.5, 6); block(s, BRICK, box(-0.2, 16, -17.6, -9.4), -1.5, 8.2);
  { const house = box(-0.2, 16, -30.8, -17.6); block(s, BRICK, house, -1.5, 11.2); const e = flat(box(-0.5, 16.3, -31.1, -17.3), 11), [f, g] = [[6.8, 15, 24.2], [9.4, 15, 24.2]]; s.quad(SLATE, e[0], e[1], g, f); s.tri(SLATE, e[1], e[2], g); s.quad(SLATE, e[2], e[3], f, g); s.tri(SLATE, e[3], e[0], f);
    walls(house).forEach((w, i) => { if (i === 2) return; const n = floor(w.long / 3); for (let k = 0; k < n; k++) for (const y of [1, 4.4, 7.8]) s.quad(GLASS, w.at((w.long * (k + 0.5)) / n - 0.55, y, 0.08), w.at((w.long * (k + 0.5)) / n + 0.55, y, 0.08), w.at((w.long * (k + 0.5)) / n + 0.55, y + 2, 0.08), w.at((w.long * (k + 0.5)) / n - 0.55, y + 2, 0.08)); }); }
  // The long walls: windows between buttresses.
  for (const [a, b, n] of [[[-27.6, 0.2], [-7.6, 0.2], -0.2], [[-7.6, 18.8], [-27.6, 18.8], 19.2]]) { const w = wall(a, b); for (let k = 0; k < 5; k++) window(s, w, 2 + k * 4, 1.6, 3.5, 10.5); for (let k = 0; k < 5; k++) block(s, BRICK, about(0.45, -27.6 + k * 4 + 0.05, n), -1.5, 9.5); }
  for (const [a, b] of [[[-7.6, -5.4], [0.6, -5.4]], [[0.6, 23.2], [-7.6, 23.2]]]) { const w = wall(a, b); for (const d of [-1.8, 0, 1.8]) window(s, w, 4.1 + d, 1.3, 4.5, 11 + (d ? 0 : 1.6)); }
  // The tall tower on the south of the front, and the lower one on the north. Levels, openings, corner piers and pinnacles follow a photo of the front.
  const band = (plan, y, m = BROWN, high = 0.4) => { const [[x0, n0], , [x1, n1]] = plan; block(s, m, box(x0 - 0.15, x1 + 0.15, n0 - 0.15, n1 + 0.15), y, y + high); };
  const louvers = (w, d, low, top) => { opening(s, BROWN, w, d, 1.35, low - 0.25, top + 0.35, { pointed: true, out: 0.06 }); opening(s, GLASS, w, d, 0.95, low, top, { pointed: true, out: 0.1 }); for (let y = low + 0.2; y < top - 0.9; y += 0.62) s.quad(PALE, w.at(d - 0.45, y, 0.14), w.at(d + 0.45, y, 0.14), w.at(d + 0.45, y + 0.34, 0.14), w.at(d - 0.45, y + 0.34, 0.14)); };
  const lancet = (w, d, wide, low, top) => { opening(s, BROWN, w, d, wide + 0.55, low - 0.3, top + 0.4, { pointed: true, out: 0.06 }); opening(s, PALE, w, d, wide, low, top, { pointed: true, out: 0.12 }); };
  const door = (w, d, wide, top, out = 0) => { opening(s, BROWN, w, d, wide + 0.8, 0, top + 0.45, { pointed: true, out: out + 0.06 }); opening(s, PALE, w, d, wide, 0, top, { pointed: true, out: out + 0.12 }); s.quad(DOOR, w.at(d - wide / 2, 0, out + 0.16), w.at(d + wide / 2, 0, out + 0.16), w.at(d + wide / 2, top - wide * 0.72, out + 0.16), w.at(d - wide / 2, top - wide * 0.72, out + 0.16)); };
  /** Corner piers that step in at every level, with a sloping stone on each step. */
  const piers = (plan, steps, top) => { const [[x0, n0], , [x1, n1]] = plan, spots = [];
    for (const x of [x0 + 0.45, x1 - 0.45]) for (const n of [n0 + 0.45, n1 - 0.45]) { let low = -1.5; steps.forEach(([r, y], i) => { block(s, BRICK, about(r, x, n), low, y); if (steps[i + 1]) s.skin(BROWN, [flat(about(r + 0.06, x, n), y), flat(about(steps[i + 1][0], x, n), y + 0.7)]); low = y; }); spots.push([x, n]); }
    for (const [x, n] of spots) top(x, n); };
  { const plan = box(-35.4, -28.6, -3, 4.6); block(s, BRICK, plan, -1.5, 30); band(plan, 5.8); band(plan, 13.1); band(plan, 20.8); band(plan, 29.5, PALE, 0.5);
    piers(plan, [[1.0, 5.8], [0.88, 13.1], [0.76, 20.8], [0.62, 31.2]], (x, n) => { s.skin(GREEN, [flat(about(0.66, x, n), 31.2), flat(about(0.03, x, n), 34.2)]); s.bar(GREEN, [x, 34.1, -n], [x, 34.9, -n], 0.1); s.bar(GREEN, [x, 34.6, -n - 0.25], [x, 34.6, -n + 0.25], 0.1); });
    walls(plan).forEach((w, i) => { const m = w.long / 2; for (const d of [-1.4, 0, 1.4]) louvers(w, m + d, 21.8, d ? 27.6 : 28); for (const d of [-0.8, 0.8]) lancet(w, m + d, 0.9, 14.5, 19.2); lancet(w, m, 1.4, 7.4, 11.8); if (i === 3) door(w, m, 1.9, 4); }); }
  { const plan = box(-35.2, -29, 13.6, 19.6); block(s, BRICK, plan, -1.5, 19); band(plan, 5.2); band(plan, 11.1); band(plan, 18.6, PALE, 0.4);
    piers(plan, [[0.85, 5.2], [0.72, 11.1], [0.58, 20]], (x, n) => s.skin(GREEN, [flat(about(0.62, x, n), 20), flat(about(0.3, x, n), 21)]));
    walls(plan).forEach((w, i) => { const m = w.long / 2; for (const d of [-0.75, 0.75]) lancet(w, m + d, 0.8, 12, 16.6); lancet(w, m, 1.2, 6.6, 10); if (i === 3) door(w, m, 1.7, 3.8); }); }
  // The front gable between them: a rose window under a tall pointed arch, five small windows, and a porch with two doors.
  { const w = wall([-33.4, 13.4], [-33.4, 4.8]), m = w.long / 2; opening(s, BROWN, w, m, 6.6, 6.6, 17.6, { pointed: true, out: 0.06 }); opening(s, BRICK, w, m, 5.5, 7, 16.8, { pointed: true, out: 0.1 });
    disc(s, BROWN, w, m, 12.2, 2.5, 0.14); disc(s, PALE, w, m, 12.2, 2.1, 0.18); disc(s, BROWN, w, m, 15.7, 0.45, 0.14);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * PI, c = [m, 12.2]; s.bar(LEAD, w.at(c[0] - 2.1 * cos(a), c[1] - 2.1 * sin(a), 0.2), w.at(c[0] + 2.1 * cos(a), c[1] + 2.1 * sin(a), 0.2), 0.1); } disc(s, LEAD, w, m, 12.2, 0.5, 0.27); disc(s, PALE, w, m, 12.2, 0.36, 0.3);
    for (const d of [-2, -1, 0, 1, 2]) { opening(s, BROWN, w, m + d, 0.8, 7.3, 9.4, { pointed: true, out: 0.14 }); opening(s, PALE, w, m + d, 0.5, 7.5, 9.1, { pointed: true, out: 0.18 }); }
    { const n0 = 9.1 - 3.9, n1 = 9.1 + 3.9, P = (x, n, y) => [x, y, -n], f = -34.6; block(s, BRICK, box(f, -33.3, n0, n1), -1.5, 3.9); s.tri(BRICK, P(f, n1, 3.9), P(f, n0, 3.9), P(f, 9.1, 7.6)); s.quad(BROWN, P(f - 0.12, n1 + 0.1, 3.8), P(f - 0.12, 9.1, 7.8), P(-33.3, 9.1, 7.8), P(-33.3, n1 + 0.1, 3.8)); s.quad(BROWN, P(f - 0.12, 9.1, 7.8), P(f - 0.12, n0 - 0.1, 3.8), P(-33.3, n0 - 0.1, 3.8), P(-33.3, 9.1, 7.8));
      const q = wall([f, 13], [f, 5.2]), c = 3.9; for (const d of [-1.65, 1.65]) door(q, c + d, 2, 3.9); opening(s, BROWN, q, c, 1.1, 4.6, 7, { pointed: true, out: 0.08 }); opening(s, PALE, q, c, 0.55, 4.8, 6.6, { pointed: true, out: 0.14 });
      for (const [a, b] of [[[f, 13.05, 3.8], [f, 9.1, 7.75]], [[f, 9.1, 7.75], [f, 5.15, 3.8]]]) s.bar(BROWN, P(a[0], a[1], a[2]), P(b[0], b[1], b[2]), 0.3); }
    for (const [a, b] of [[[19.2, 12.8], [9.5, 21.5]], [[9.5, 21.5], [-0.2, 12.8]]]) s.bar(BROWN, [-33.45, a[1], -a[0]], [-33.45, b[1], -b[0]], 0.3);
    s.bar(LEAD, [-33.4, 21.3, -9.5], [-33.4, 23, -9.5], 0.14); s.bar(LEAD, [-33.4, 22.4, -9], [-33.4, 22.4, -10], 0.14); }
  writeFileSync(`${folder}/st-marys.glb`, glb(s.turn(-30.5)));
}

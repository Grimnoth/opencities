// The Alberta Legislature, the Hotel Macdonald and the High Level Bridge in some detail, and the Muttart Conservatory, Rogers Place and the Art Gallery of Alberta as plain masses without any detail on purpose, because their architects are living or died less than 70 years ago.
// Every size was read from the City of Edmonton's laser scan of June 2025, 20 cm to a step. Windows, columns and colors are estimated from openly licensed photos.
//   node site/scripts/art/edmonton.mjs FOLDER
// Then put each on the map with npm run landmark. LESSONS.md in places/ca/edmonton has the commands.
import { writeFileSync } from "node:fs";
import { along, glb, mix, round, shape } from "./tools.mjs";

const folder = process.argv[2] ?? ".", { PI, cos, sin, hypot, floor, max } = Math;
// Plans are lists of [east, north] in meters, counterclockwise. `flat` lays one at a height.
const flat = (plan, y) => plan.map(([e, n]) => [e, y, -n]), block = (s, m, plan, low, top) => s.skin(m, [flat(plan, low), flat(plan, top)]);
const box = (x0, x1, n0, n1) => [[x0, n0], [x1, n0], [x1, n1], [x0, n1]];
/** Windows in rows along each wall of a plan: `floors` lists the bottom and top of each row, `every` is how far apart they stand. */
function windows(s, plan, floors, { every = 3.6, wide = 1.3, glass = "glass #38434b", trim, only } = {}) {
  plan.forEach(([x, n], i) => {
    if (only && !only.includes(i)) return;
    const [p, q] = plan[(i + 1) % plan.length], long = hypot(p - x, q - n), u = [(p - x) / long, (q - n) / long], out = [u[1], -u[0]], count = floor((long - 0.8) / every), at = (d, o, y) => [x + u[0] * d + out[0] * o, y, -(n + u[1] * d + out[1] * o)];
    for (let k = 0; k < count; k++) for (const [low, top] of floors) {
      const d = (long * (k + 0.5)) / count, pane = (m, w, a, b, o) => s.quad(m, at(d - w, o, a), at(d + w, o, a), at(d + w, o, b), at(d - w, o, b));
      if (trim) pane(trim, wide / 2 + 0.25, low - 0.3, top + 0.3, 0.05);
      pane(glass, wide / 2, low, top, 0.1);
    }
  });
}
/** A roof over a four-cornered plan with its ridge along the middle, from the first side to the third. `hip` is how far the ridge stops short of each end. */
function roof(s, m, plan, eaves, ridge, [from, to] = [0, 0], wall = m) {
  const [a, b, c, d] = plan, middle = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], e = middle(a, b), f = middle(c, d), long = hypot(f[0] - e[0], f[1] - e[1]), on = (t) => [mix(e[0], f[0], t), ridge, -mix(e[1], f[1], t)], [A, B, C, D] = flat(plan, eaves), E = on(from / long), F = on(1 - to / long);
  s.tri(from ? m : wall, A, B, E); s.quad(m, B, C, F, E); s.tri(to ? m : wall, C, D, F); s.quad(m, D, A, E, F);
}

// --- The Alberta Legislature. The middle is 53.53365, -113.50657, and heights are over the lawn.
const SAND = "ashlar #c8b288", BASE = "ashlar #b9b3a6", LEDGE = "stone #d3c19c", TOP = "stone #b9ab90", TERRA = "stone #b0876f", GLASS = "glass #38434b";
{
  const s = shape(), ground = box(-17.6, 11.9, -48.5, -0.5), floors = [[1.2, 3], [5.3, 8.3], [9.8, 12.6], [13.8, 15.8]], look = { every: 3.9, wide: 1.4, trim: LEDGE };
  const wing = (k) => (k < 0 ? [[-51.4, -5.6], [-49.5, -8.4], [-34.3, -8.4], [-34.3, -0.7], [-15.6, -0.7], [-15.6, 17.8], [-34, 17.8], [-34, 20], [-50.2, 20], [-51.4, 18], [-54.5, 12.6], [-54.5, 0]] : [[10.2, -0.9], [28.8, -0.9], [28.8, -7.9], [44.3, -7.9], [45.6, -5.6], [48.2, -0.9], [48.2, 12.8], [45.2, 17.7], [44, 19.8], [28.6, 19.8], [28.6, 17.6], [10.2, 17.6]]);
  const within = (plan, d) => { const x = plan.reduce((t, p) => t + p[0], 0) / plan.length, n = plan.reduce((t, p) => t + p[1], 0) / plan.length; return plan.map(([a, b]) => [a - Math.sign(a - x) * d, b - Math.sign(b - n) * d]); };
  const body = (plan, d = 2) => { block(s, BASE, plan, -3, 4); block(s, SAND, plan, 4, 16.6); block(s, LEDGE, plan, 16.6, 17.6); block(s, SAND, within(plan, d), 17, 20.3); windows(s, plan, floors, look); };
  body(wing(-1)); body(wing(1)); body(ground, 2.2);
  block(s, SAND, box(-15.2, 9.5, -46, -8), 17, 21.4);
  // The north front: steps, six columns and a gable over them.
  const front = box(-15, 9.3, 17.6, 24.6);
  for (let k = 0; k < 9; k++) block(s, BASE, box(-11.5, 5.8, 24, 39 - k * 1.25), -1, 0.4 + k * 0.42);
  for (const x of [-13.2, 7.4]) block(s, BASE, box(x - 1.7, x + 1.7, 24, 39), -1, 2.2);
  block(s, BASE, box(-15, 9.3, 17, 28.6), -2, 4.2); block(s, SAND, front, 4, 17);
  windows(s, front, [[5, 8.2], [10, 12.6], [13.8, 15.8]], { every: 4, wide: 1.7, trim: LEDGE, only: [2] });
  for (let k = 0; k < 6; k++) { const x = -13.4 + k * 4.22; s.skin(SAND, [[0.95, 4.2], [0.9, 5], [0.85, 11], [0.72, 15.6], [1.05, 16.2], [1.1, 17]].map(([r, y]) => round(r, y, 14, x, -27.2))); }
  block(s, LEDGE, box(-15.4, 9.7, 17.6, 29), 17, 19.2);
  roof(s, TOP, [[9.9, 29.2], [-15.6, 29.2], [-15.6, 17], [9.9, 17]].reverse(), 19.2, 24, [0, 0], SAND);
  // The middle, with a smaller gable at its south side, and the drum and dome.
  block(s, SAND, box(-15.8, 10.1, -6.5, 17.9), 0, 23);
  const X = -2.8, Z = -5.5, ring = (r, y, n = 48) => round(r, y, n, X, Z), eight = (r, y) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * PI) / 4; return [X + r * cos(a), y, Z - r * sin(a)]; });
  s.skin(SAND, [eight(12.2, 22), eight(12.2, 26.4)]); s.skin(LEDGE, [eight(12.6, 26.4), eight(12.6, 27.1)]);
  s.skin(SAND, [ring(9.4, 27), ring(9.4, 32.6)], { cap: false }); s.skin(LEDGE, [ring(10.3, 32.4), ring(10.4, 33.4), ring(9, 33.7)]);
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) * PI) / 8, p = (r, d, y) => [X + r * cos(a) - d * sin(a), y, Z - r * sin(a) - d * cos(a)];
    s.quad(GLASS, p(9.45, -0.7, 28), p(9.45, 0.7, 28), p(9.45, 0.7, 31.8), p(9.45, -0.7, 31.8));
    const b = (i * PI) / 8; s.skin(SAND, [27.1, 32.6].map((y) => round(0.5, y, 10, X + 10 * cos(b), Z - 10 * sin(b))));
  }
  s.skin(TERRA, [[8.9, 33.6], [8.75, 35], [8.35, 36.8], [7.8, 38.7], [6.9, 40.8], [5.8, 42.3], [4.7, 43.3], [3.6, 44]].map(([r, y]) => ring(r, y)));
  for (let i = 0; i < 16; i++) { const a = (i * PI) / 8, at = ([r, y]) => [X + r * cos(a), y, Z - r * sin(a)], rib = [[9, 33.6], [8.45, 36.8], [7, 40.8], [4.8, 43.3], [3.6, 44.1]]; for (let k = 1; k < rib.length; k++) s.bar(SAND, at(rib[k - 1]), at(rib[k]), 0.35); }
  s.skin(LEDGE, [[3.5, 43.8], [3.4, 45.5], [2.6, 45.6]].map(([r, y]) => ring(r, y, 24)));
  s.skin(GLASS, [[1.8, 45.5], [1.8, 50.4]].map(([r, y]) => ring(r, y, 16)));
  for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; s.skin(SAND, [45.5, 50.4].map((y) => round(0.32, y, 8, X + 2.3 * cos(a), Z - 2.3 * sin(a)))); }
  s.skin(SAND, [[2.8, 50.3], [2.8, 51.8], [2, 52], [1.7, 54], [0.9, 54.8], [0.25, 55.4]].map(([r, y]) => ring(r, y, 24)));
  // The low round roof over the chamber, in the south wing.
  const low = (r, y) => round(r, y, 48, -2.4, 31.7);
  s.skin(SAND, [low(10.2, 21), low(10.2, 23)], { cap: false }); s.skin(TERRA, [low(10.4, 23), low(8, 24.4), low(4, 25.8)]); s.skin(SAND, [low(3.3, 25.6), low(3.3, 27.4), low(0.8, 27.9)]);
  writeFileSync(`${folder}/legislature.glb`, glb(s));
}

// --- The Hotel Macdonald. The middle is 53.54031, -113.48949. Its street side is higher than its garden side, so the walls go down past zero.
{
  const s = shape(), STONE = "ashlar #cdc3ad", TRIM = "stone #ddd5c3", COPPER = "copper #59605c", floors = [0, 1, 2, 3, 4, 5, 6].map((k) => [10.6 + k * 3.1, 12.5 + k * 3.1]);
  const base = [[23.6, 27.2], [22.9, 32.4], [37.7, 34.1], [39, 24.9], [41.9, -0.2], [26.2, -1.7], [7.6, -3.4], [7.9, -6.4], [7.6, -8.7], [6.7, -10.5], [5.3, -12.4], [3.5, -14], [1.4, -15.1], [0.3, -14.4], [-8.3, -25.3], [-9.6, -25.4], [-9, -31.5], [-13.1, -36.6], [-19.7, -37.3], [-25.2, -33.1], [-25.9, -27], [-27.1, -15.7], [-28.4, -3.2], [-24.3, -2.9], [-24.8, 1.4], [-17.6, 9.9], [-13.5, 14.6], [-9.4, 15.4], [-9.9, 19.6], [-8, 19.8], [-8, 21.4], [-6.1, 24], [13.4, 26.1]].reverse();
  block(s, STONE, base, -7, 5.6); block(s, STONE, base.filter(([x, n]) => n < 25), 5, 9.4);
  windows(s, base, [[1.2, 3.9], [5.8, 8.2]], { every: 4.2, wide: 2, trim: TRIM });
  // Each part: its plan, starting with the side where the ridge begins, then its eaves, its ridge and how far the ridge stops short.
  const parts = [
    [[[-10.2, -25.5], [-9.6, -13], [-13, -3], [-28.2, -4], [-25.4, -31]], [[-25.6, -29], [-10, -27.5], [-12.5, -3.5], [-28.2, -4.5]], 32, 39.5, [7, 0]],
    [[[-28.2, -4.5], [-9.4, -14], [8, 2.6], [-8.6, 15.6]], [[-28.2, -4.5], [-9.4, -13.5], [8, 2.6], [-9, 15.6]], 32.4, 45, [9, 9]],
    [[[-9.2, 14], [7, 5.8], [27, 7.8], [27, 25.6], [-9.4, 19.8]], [[-9.4, 20], [-7.8, 6], [27, 8], [27, 25]], 30.6, 37.2, [0, 0]],
    [[[25.4, -1.6], [41.6, -0.2], [39, 25.2], [24.8, 23.6]], [[25.4, -1.6], [41.6, -0.2], [39, 25.2], [24.8, 23.6]], 31, 43, [0, 0]],
  ];
  for (const [plan, over, eaves, ridge, hip] of parts) {
    block(s, STONE, plan, 0, eaves); windows(s, plan, floors, { every: 3.7, wide: 1.5, trim: TRIM });
    block(s, TRIM, plan, eaves - 0.5, eaves + 0.3); roof(s, COPPER, over, eaves + 0.3, ridge, hip, STONE);
  }
  // Cross gables on the two ends and on the tall middle.
  const gable = (x, n, facing, wide, deep, low, top) => { const a = (facing * PI) / 180, u = [cos(a), -sin(a)], o = [sin(a), cos(a)], at = (i, j) => [x + u[0] * i + o[0] * j, n + u[1] * i + o[1] * j], plan = [at(-wide / 2, 0), at(-wide / 2, -deep), at(wide / 2, -deep), at(wide / 2, 0)]; block(s, STONE, plan, low - 6, low); roof(s, COPPER, [plan[3], plan[0], plan[1], plan[2]], low, top, [0, 0.01], STONE); windows(s, [plan[3], plan[0]].concat([plan[1], plan[2]]), [[low - 2.6, low - 0.8]], { every: 2.4, wide: 1.2, trim: TRIM, only: [0] }); };
  gable(-0.6, -5.4, 135, 11, 12, 36, 43.5); gable(-18.6, 5.3, 315, 11, 12, 36, 43.5); gable(41, 6, 95, 8, 8, 33, 40); gable(39.7, 18, 95, 8, 8, 33, 40); gable(25.3, 3, 275, 7, 8, 33, 39);
  // The round end over the river, the pointed roof of the middle, the stair tower and the big chimney.
  const cone = (x, n, r, low, top, sides = 8) => s.skin(COPPER, [round(r, low, sides, x, -n), round(0.15, top, sides, x, -n)]);
  s.skin(STONE, [0, 32.2].map((y) => round(8.4, y, 8, -17.6, 28.6))); cone(-17.6, -28.6, 8.8, 32.2, 44);
  windows(s, Array.from({ length: 8 }, (_, i) => [-17.6 + 8.4 * cos((i * PI) / 4), -28.6 + 8.4 * sin((i * PI) / 4)]), floors, { every: 2.8, wide: 1.5, trim: TRIM });
  cone(-6.2, 1.4, 7.5, 40.5, 48);
  block(s, STONE, box(0.6, 5.4, 1.2, 6), 0, 42.5); windows(s, box(0.6, 5.4, 1.2, 6), [[33.5, 35.5], [38, 40.6]], { every: 2.2, wide: 1.1, trim: TRIM }); s.skin(COPPER, [flat(box(0.4, 5.6, 1, 6.2), 42.5), flat(box(2.9, 3.1, 3.5, 3.7), 48.4)]);
  block(s, STONE, box(15.2, 21.4, 15.4, 22.6), 30, 39); roof(s, COPPER, box(15.2, 21.4, 15.4, 22.6), 39, 41.6, [2.5, 2.5]);
  block(s, STONE, box(-17, -14.4, -21.4, -18), 33, 42);
  // Small dormers along the eaves.
  const dormers = (a, b, count, low) => { const facing = (Math.atan2(b[1] - a[1], -(b[0] - a[0])) * 180) / PI; for (let k = 0; k < count; k++) { const t = (k + 0.5) / count; gable(mix(a[0], b[0], t), mix(a[1], b[1], t), facing, 1.9, 3, low + 2, low + 3.2); } };
  dormers([14, 23.6], [-8, 20.4], 6, 31); dormers([8.5, 6.3], [24, 7.9], 5, 31); dormers([-27.4, -8], [-25.8, -25], 4, 32);
  writeFileSync(`${folder}/hotel-macdonald.glb`, glb(s));
}

// --- Rogers Place, as one plain mass on purpose: the outline from the map around the point 53.5467, -113.4978, and a plain roof that climbs from the south to its full height in the scan.
{
  const s = shape(), plan = [[14.2, -38.8], [24.2, -44.6], [31, -53], [34.6, -64], [37, -75.1], [38.6, -86.6], [40.6, -98.2], [45, -107.4], [53.5, -110.6], [63.4, -110], [70.3, -103], [72.8, -92.8], [74.9, -81.3], [76.6, -69.9], [77.8, -58.4], [79.1, -46.8], [80.3, -35.3], [81.1, -23.8], [81.9, -12.2], [82, -0.6], [82.1, 11], [82.1, 22.6], [82.1, 34.2], [82, 45.8], [80, 57.1], [75.4, 67.7], [68.7, 77.2], [60, 84.8], [49.7, 89.9], [38.4, 92.4], [26.8, 92.8], [15.2, 92.9], [3.6, 92.9], [-8, 93], [-19.6, 93], [-31.1, 92], [-42.2, 88.7], [-52.5, 83.4], [-61.7, 76.5], [-69.4, 67.8], [-75.6, 58.1], [-79.4, 47.2], [-81.1, 35.7], [-81.4, 24.1], [-80.4, 12.5], [-78, 1.5], [-73.6, -9.5], [-67, -19.5], [-58.5, -28], [-48, -34], [-37, -37], [-26, -37.4], [-14.4, -37.4], [-3, -37], [6, -36.6]];
  s.skin("metal #b4bcc4", [flat(plan, -4), plan.map(([x, n]) => [x, along([[-112, 20], [0, 44.4]], n), -n])]);
  writeFileSync(`${folder}/rogers-place.glb`, glb(s));
}

// --- The Art Gallery of Alberta, as five plain boxes on purpose, around 53.54498, -113.48853. Their heights are from the scan.
{
  const s = shape(), ZINC = "slate #5d656b", PALE = "concrete #cfcabd", STEEL = "metal #c3c5c4";
  block(s, ZINC, box(-34, 12, -4, 14), -2, 22.3);
  block(s, PALE, box(-17, 9, 14, 20), -2, 17.8);
  block(s, ZINC, box(12, 26, -20, 8), -2, 8.3);
  block(s, PALE, box(-12, 12, -24, -4), -2, 11);
  block(s, STEEL, box(-32, -12, -21, -4), -2, 29.9);
  writeFileSync(`${folder}/art-gallery.glb`, glb(s));
}

// --- The Muttart Conservatory, as plain pyramids on purpose: four large ones around a low hall, with a small one in its middle. The middle is 53.5353, -113.478, and heights are over the street.
{
  const s = shape(), PANE = "glass #9db4bd", WALL = "concrete #aaa395", diamond = (x, n, d) => [[x - d, n], [x, n - d], [x + d, n], [x, n + d]];
  const pyramid = (x, n, d, low, top) => flat(diamond(x, n, d), low).forEach((a, i, foot) => s.tri(PANE, a, foot[(i + 1) % 4], [x, top, -n]));
  for (const [x, n, d, top] of [[47.3, 25.5, 18.3, 20.7], [47.1, -44.7, 18.3, 20.8], [15, -9.4, 14.2, 16.8], [79.4, -9.7, 14.2, 16.5]]) { block(s, WALL, diamond(x, n, d), -2, 3.3); pyramid(x, n, d - 0.2, 3.3, top); }
  block(s, WALL, diamond(47.2, -9.6, 18.2), -2, 2.8); pyramid(47.2, -9.7, 4.2, 2.8, 6.9);
  writeFileSync(`${folder}/muttart.glb`, glb(s));
}

// --- The High Level Bridge of 1913: rails above, cars below. It runs straight for 654 m, and `at` turns meters along it, across it and up into the map's directions. The middle is 53.529624, -113.51136, and heights are over the road there, 45.2 m above the map's zero.
{
  const s = shape(), STEEL = "metal #3b3a38", CONCRETE = "concrete #a9a399", TIES = "paint #6a5f52", LONG = 654, u = [-214 / 653.72, -617.7 / 653.72], w = [-u[1], u[0]];
  // The road climbs a little toward the south. `soil` is the ground under the bridge.
  const rise = (d) => along([[0, 0], [356, 0], [460, 0.7], [564, 1.6], [654, 2.3]], d), soil = (d) => along([[-8, 35], [18, 27], [44, 19.6], [70, 14.2], [96, 10], [122, 2.7], [335, 2.7], [356, 13.5], [434, 12.6], [486, 9.3], [512, 8.7], [538, 9.8], [564, 13.8], [590, 16.3], [616, 22.8], [642, 27.6], [668, 34]], d) - 45.2;
  const at = (d, v, y) => { const m = d - LONG / 2; return [u[0] * m + w[0] * v, y, -(u[1] * m + w[1] * v)]; }, bar = (m, a, b, wide, high) => s.bar(m, at(...a), at(...b), wide, high), over = (d, v, y) => [d, v, y + rise(d)];
  const stops = [0, 356, 460, 564, 654], runs = (f) => { for (let i = 1; i < stops.length; i++) f(stops[i - 1], stops[i]); };
  runs((a, b) => {
    const slab = (m, v0, v1, y0, y1) => s.skin(m, [y0, y1].map((y) => [at(...over(a, v0, y)), at(...over(b, v0, y)), at(...over(b, v1, y)), at(...over(a, v1, y))]), { base: true });
    slab(CONCRETE, -7.6, 7.2, -0.9, -0.2);
    slab(TIES, -1.7, 2.1, 5.2, 5.8);
    for (const v of [-7.5, 7.1]) for (const y of [0.55, 1.15]) bar(STEEL, over(a, v, y), over(b, v, y), 0.09);
    for (const v of [-5, 4.6]) { bar(STEEL, over(a, v, 4.2), over(b, v, 4.2), 0.9, 0.8); bar(STEEL, over(a, v, -1.3), over(b, v, -1.3), 0.7, 1); }
    for (const v of [-0.9, 1.3]) bar(STEEL, over(a, v, 5.9), over(b, v, 5.9), 0.12, 0.2);
  });
  // Between the two decks.
  for (let d = 3; d < LONG; d += 7.3) {
    for (const v of [-5, 4.6]) { bar(STEEL, over(d, v, -1), over(d, v, 4), 0.42); bar(STEEL, over(d, v, 1.7), over(Math.min(d + 2.6, LONG), v, 4), 0.25); bar(STEEL, over(d, v, 1.7), over(max(d - 2.6, 0), v, 4), 0.25); }
    bar(STEEL, over(d, -5, 4.7), over(d, 4.6, 4.7), 0.45, 0.8);
    for (const v of [-7.5, 7.1]) bar(STEEL, over(d, v, -0.2), over(d, v, 1.2), 0.12);
  }
  for (let d = 12; d < LONG; d += 36) for (const v of [-2.4, 2.8]) bar(STEEL, over(d, v, 4.6), over(d, v, 11), 0.16);
  // Three long trusses over the river, on four piers.
  const PIERS = [81, 169, 257, 344], LOW = -10.4;
  for (let i = 1; i < PIERS.length; i++) for (const v of [-5, 4.6]) {
    const a = PIERS[i - 1], step = (PIERS[i] - a) / 10;
    bar(STEEL, [a, v, LOW], [PIERS[i], v, LOW], 0.6, 0.8);
    for (let k = 0; k <= 10; k++) { const d = a + k * step; bar(STEEL, [d, v, LOW], [d, v, -1], 0.4); if (k < 10) bar(STEEL, [d, v, k % 2 ? LOW : -1], [d + step, v, k % 2 ? -1 : LOW], 0.55); }
  }
  for (let d = PIERS[0]; d <= PIERS[3]; d += 8.77) bar(STEEL, [d, -5, LOW], [d, 4.6, LOW], 0.35);
  for (const d of PIERS) { const ring = (l, v, y) => [at(d - l, -0.2 - v, y), at(d + l, -0.2 - v, y), at(d + l, -0.2 + v, y), at(d - l, -0.2 + v, y)]; s.skin(CONCRETE, [ring(3.4, 9, Math.min(soil(d), -35) - 3), ring(2.4, 7, LOW - 3.5), ring(3, 7.6, LOW - 1.8), ring(3, 7.6, LOW - 0.4)]); }
  // Steel towers on both banks: pairs of legs that spread toward the ground, with crossed bars.
  const bents = (from, to, count) => {
    const list = Array.from({ length: count }, (_, k) => mix(from, to, k / (count - 1)));
    list.forEach((d, k) => {
      const low = soil(d) - 1, top = rise(d) - 3.6, high = top - low, foot = (v) => v + Math.sign(v) * high * 0.13;
      for (const v of [-5, 4.6]) bar(STEEL, [d, v, top], [d, foot(v), low], 0.55);
      const rows = max(Math.round(high / 9), 1), y = (r) => mix(top, low, r / rows), x = (v, r) => mix(v, foot(v), r / rows);
      for (let r = 0; r < rows; r++) { bar(STEEL, [d, x(-5, r), y(r)], [d, x(4.6, r + 1), y(r + 1)], 0.22); bar(STEEL, [d, x(4.6, r), y(r)], [d, x(-5, r + 1), y(r + 1)], 0.22); bar(STEEL, [d, x(-5, r), y(r)], [d, x(4.6, r), y(r)], 0.3); }
      if (k % 2 && k) { const p = list[k - 1], base = soil(p) - 1; for (const v of [-5, 4.6]) { bar(STEEL, [p, v, top], [d, foot(v), low], 0.22); bar(STEEL, [d, v, top], [p, foot(v), base], 0.22); } }
    });
    for (const v of [-5, 4.6]) for (let k = 1; k < list.length; k++) bar(STEEL, [list[k - 1], v, rise(list[k - 1]) - 2.6], [list[k], v, rise(list[k]) - 2.6], 0.5, 2);
  };
  bents(12, 78, 6); bents(347, 640, 20);
  writeFileSync(`${folder}/high-level-bridge.glb`, glb(s));
}

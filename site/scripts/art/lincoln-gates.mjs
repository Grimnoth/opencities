// The old gates of Lincoln and High Bridge, drawn for the map of Lincoln. Usage, from the main folder: node site/scripts/art/lincoln-gates.mjs places/gb/lincoln [newport|stonebow|highbridge|exchequergate|pottergate|priory]
// Plans follow OpenStreetMap, and heights are measured from the Environment Agency's laser scan. Fronts are read from openly licensed photos on Wikimedia Commons and Geograph.
// Each one is drawn around its own middle, with x along its front. `turn` is how far that front is turned from east to north, in degrees.
import { BLACK, BRICK, DARK, DOOR, East, GLASS, LEAD, North, PALE, RUBBLE, STONE, South, TRIM, WHITE, West, box, put, sides, stonework } from "./lincoln-kit.mjs";
import { ngon } from "./gothic.mjs";

const ROOF = "brick #7d5040"; const [where = "lincoln-gates.glb", only] = process.argv.slice(2), { cos, sin, round, max, PI } = Math;
const near = (at, turn, [x, y]) => { const a = (turn * PI) / 180, e = x * cos(a) - y * sin(a), n = x * sin(a) + y * cos(a); return [at[0] + n / 111320, at[1] + e / (111320 * cos((at[0] * PI) / 180))].map((v) => round(v * 1e6) / 1e6); };
const NOTE = (name, rest) => `Drawn in site/scripts/art/lincoln-gates.mjs. The outline follows OpenStreetMap and the heights are measured from the Environment Agency's laser scan. ${rest}`;
/** Draws one gate and puts it on the map. `ground` is the street's height above the sea, and `gates` are openings as [width, height, x, y0, y1]. */
async function draw(name, { at, turn, ground, building, title, replaces = [], gates = [], notes, more }, shape) {
  if (only && only !== name) return;
  const k = stonework(); shape(k); k.move(0, -ground, 0); k.turn(turn); console.log(name, k.count());
  await put(k.save(), where.endsWith(".glb") ? where.replace(/(\.glb)$/, `-${name}$1`) : where, { building, id: `lincoln-${name}`, name: title, at, replaces, ...(gates.length && { gates: gates.map(([width, height, x, y0, y1]) => ({ width, height, ends: [near(at, turn, [x, y0]), near(at, turn, [x, y1])] })) }), notes: NOTE(title, notes), ...more?.((p) => near(at, turn, p)) });
}
/** A passage from front to back: both arches, the walls beside them and the vault. `list` holds other openings of the front and the back. */
function through(k, m, [x0, x1, y0, y1], foot, top, arches, { front = () => [], back = () => [], mould = 0.35, orders = 2 } = {}) {
  const deep = (y1 - y0) / 2;
  for (const [f, s, list] of [[South(y0), 1, front], [North(y1), -1, back]]) {
    const [a, b] = s > 0 ? [x0, x1] : [-x1, -x0];
    k.wall(m, f, a, b, foot, top, 0, [...arches.map(([x, w, head, rise]) => ({ u0: s * x - w / 2, u1: s * x + w / 2, y0: foot, y1: head, deep, arch: true, rise, open: true })), ...list(f)]);
    for (const [x, w, head, rise] of arches) for (let i = 0; i < orders; i++) k.arch(TRIM, f, s * x, w / 2 + 0.02 + i * mould, head - rise, mould, i % 2 ? 0.22 : 0.12, 0, rise * (1 + (i * mould * 2) / w));
  }
}
const crown = (k, m, f, a, b, y, o = {}) => { const n = max(1, round((b - a) / 1.9)); k.battlement(m, f, a, b, y, { low: 0.4, high: 0.5, wide: ((b - a) / n) * 0.6, pitch: (b - a) / n, thick: 0.4, cap: m, ...o }); };

// Newport Arch, the north gate of the Roman town: rough blocks over the road, a low passage for people beside it, and the old house that leans on it
await draw("newport", { at: [53.237212, -0.538116], turn: 0, ground: 66.7, building: "w395862180", title: "Newport Arch", gates: [[4.6, 4, -5.45, -5.8, -1.6]], notes: "The arch, the passage and the wall along the road follow open photos. The house behind is estimated." }, (k) => {
  const F = 63, B = "ashlar #a8946c", s = k.s;
  const f = South(-4.7), b = North(-3), holes = (e) => [{ u0: -5.45 * e - 2.55, u1: -5.45 * e + 2.55, y0: F, y1: 70.9, deep: 0.86, arch: true, rise: 2.35, open: true }, { u0: 0.5 * e - 1.1, u1: 0.5 * e + 1.1, y0: F, y1: 68.8, deep: e > 0 ? 1.4 : 0.3, arch: true, rise: 1.05, open: e > 0 ? undefined : true, fill: (_, d) => k.pane(BLACK, e > 0 ? f : b, 0.5 * e - 1.1, 0.5 * e + 1.1, F, 69, d) }];
  k.wall(B, f, -9.3, 3.2, F, 71.4, 0, holes(1)); k.wall(B, b, -3.2, 9.3, F, 71.4, 0, [holes(-1)[0]]);
  // Big wedge-shaped stones around both openings
  for (const [g, u, r, sp, rise, n] of [[f, -5.45, 2.55, 68.55, 2.35, 15], [b, 5.45, 2.55, 68.55, 2.35, 15], [f, 0.5, 1.1, 67.75, 1.05, 9]]) for (let i = 0; i < n; i++) { const a0 = (i / n) * PI + 0.02, a1 = ((i + 1) / n) * PI - 0.02, w = 0.68 + ((i * 7) % 3) * 0.09, p = (a, q) => [u + (r + q) * cos(a), sp + (rise + q) * sin(a)]; k.gable(i % 2 ? "stone #a48c60" : "stone #b59e72", g, [p(a0, 0), p(a0, w), p(a1, w), p(a1, 0)], -0.05, 0.1 + ((i * 5) % 3) * 0.03); }
  // The broken top, a little different every meter
  [72.0, 72.3, 72.2, 72.4, 72.3, 72.5, 72.4, 72.2, 72.3, 71.9, 71.8, 71.6].forEach((y, i) => { const x = -9.3 + i * (12.5 / 12); for (const g of sides(box(x, x + 12.5 / 12, -4.7, -3))) k.wall(B, g, -g.long / 2, g.long / 2, 71.4, y); k.lid(DARK, box(x, x + 12.5 / 12, -4.7, -3), y); });
  for (const [p, y] of [[box(-9.3, -8, -3, -1.2), 71], [box(-9.3, -8, -1.2, 0.8), 69.2], [box(-2.9, -1.5, -3, 5), 72]]) { for (const g of sides(p)) k.wall(B, g, -g.long / 2, g.long / 2, F, y); k.lid(DARK, p, y); }
  k.wall(B, East(3.2), -4.7, -3, F, 71.4); k.wall(B, West(-9.3), 3, 4.7, F, 71.4);
  k.block(B, West(2.9), 1.5, 2.9, F, 72, -0.5, 0.35);
  const h = box(-1.5, 9, -1, 5); for (const [i, g] of sides(h).entries()) k.wall(RUBBLE, g, -g.long / 2, g.long / 2, F, 71.2, 0, i === 0 ? [k.window(g, 1.6, 1.1, 68, 69.4, { bar: WHITE }), k.window(g, 4, 1.1, 68, 69.4, { bar: WHITE })] : i === 2 ? [-3, 0, 3].map((u) => k.window(g, u, 1.1, 68, 69.4, { bar: WHITE })) : []);
  k.roof("brick #7a5446", RUBBLE, "x", -1.5, 9, 2, 3, 71.2, 74.8, { over: 0.15 }); for (const x of [-1, 8.6]) { k.square(BRICK, x, 2, [[0.55, 73.6], [0.55, 76.6], [0.68, 76.7], [0.68, 77]]); for (const e of [-0.25, 0.25]) k.turned("brick #b77a55", x, 2 + e, [[0.15, 77], [0.12, 77.5]], 6); }
});

// The Stonebow, the gate at the head of the High Street, with the council's old hall above it
await draw("stonebow", { at: [53.229227, -0.540452], turn: -7, ground: 8.8, building: "w279984462", title: "Stone Bow", gates: [[4.6, 3.9, -0.6, -4.6, 5]], notes: "The south front follows open photos, and the north front is plainer than in reality." }, (k) => {
  const F = 5, P = [-11, 11, -3.4, 3.9], TOP = 18.6, two = (f, u) => k.pointed(f, u, 1.0, 15, 17.1, { lights: 1, rise: 0.35, deep: 0.3, thick: 0.08, mould: 0.12 }), pair = (f, u) => [two(f, u - 0.62), two(f, u + 0.62)];
  const small = (f, u, w, a, b, o = {}) => ({ u0: u - w / 2, u1: u + w / 2, y0: a, y1: b, deep: 0.45, arch: true, rise: 0.4, fill: (_, d) => k.face(o.fill ?? GLASS, f, k.arched(u, w, a, b, 0.4, 6), d), trim: (d) => { k.arch(TRIM, f, u, w / 2 + 0.02, b - 0.4, 0.18, d + 0.12, d, 0.4); if (!o.fill) { k.block(TRIM, f, u - 0.04, u + 0.04, a, b - 0.05, -0.42, -0.36); k.block(TRIM, f, u - w / 2, u + w / 2, (a + b) / 2 - 0.04, (a + b) / 2 + 0.04, -0.42, -0.36); } } });
  through(k, STONE, P, F, TOP, [[-0.6, 4.9, 13.7, 2.4]], { front: (f) => [...[-9.2, -5.6, -2, 0.8, 4.7, 7.1].flatMap((u) => pair(f, u)), ...[-10.2, -8.6, -6.9, -5.1].flatMap((u) => [small(f, u, 0.95, 12.2, 13.9), small(f, u, 1.1, F, 11.1, { fill: u < -8 ? DOOR : BLACK })]), small(f, 4.2, 0.9, 12.5, 13.6), small(f, 7, 0.75, 12.5, 13.6), small(f, 9.6, 0.8, 12.4, 13.6), small(f, 4.1, 1.15, F, 11.2, { fill: BLACK }), small(f, 5.6, 0.85, F, 11, { fill: BLACK }), small(f, 9.5, 1, 9.6, 11, {})], back: (f) => [-9, -5.6, 0.6, 5, 8.6].flatMap((u) => [...pair(f, u), ...(Math.abs(u - 0.6) < 1 ? [] : [small(f, u, 1, 12.2, 13.8), small(f, u, 1.1, F, 11.1, { fill: BLACK })])]) });
  for (const f of [East(P[1]), West(P[0])]) k.wall(STONE, f, ...(f.at(1, 0)[2] < 0 ? [P[2], P[3]] : [-P[3], -P[2]]), F, TOP); k.lid(LEAD, box(...P), TOP + 0.02);
  const f = South(P[2]), g = North(P[3]);
  for (const [q, a, b] of [[f, P[0], P[1]], [g, -P[1], -P[0]]]) { { const c = q === f ? -0.6 : 0.6; k.string(q, a, c - 2.8, 11.7, 0.12, 0.2); k.string(q, c + 2.8, b, 11.7, 0.12, 0.2); k.string(q, a, b, 14.5, 0.12, 0.2); } k.string(q, a, b, TOP - 0.25, 0.22, 0.3); crown(k, STONE, q, a, b, TOP); }
  // Two round towers with statues in niches, the royal arms, and the clock over the middle
  for (const u of [-3.95, 2.75]) { const c = [u, P[2] - 0.1]; k.lathe(STONE, c, 12, [[0.95, F], [0.95, 9.7], [0.78, 10], [0.78, 18.4]]); k.lathe(TRIM, c, 12, [[0.78, 14.3], [0.92, 14.45], [0.92, 14.65], [0.78, 14.8]], 0, false); k.lathe(TRIM, c, 12, [[0.78, 18.1], [1, 18.35], [1, 18.7], [0.85, 18.8], [0.85, 19.9], [0.3, 20]]); k.block("stone #8f7a56", f, u - 0.35, u + 0.35, 11.9, 14, 0.5, 0.93); k.turned("stone #a08b66", u, P[2] - 1.05, [[0.2, 12], [0.24, 12.6], [0.17, 13.2], [0.1, 13.35], [0.13, 13.55], [0.03, 13.7]], 8); k.block(TRIM, f, u - 0.42, u + 0.42, 11.6, 11.9, 0.5, 1.25); k.block(TRIM, f, u - 0.4, u + 0.4, 13.85, 14.2, 0.5, 1.2); }
  k.block(TRIM, f, -1.35, 0.15, 13.7, 15.2, 0, 0.3); k.block("stone #8d7a58", f, -1.15, -0.05, 13.95, 14.95, 0.28, 0.36);
  for (const [a, b, y] of [[-3, 1.8, 19.2], [-2.3, 1.1, 19.8], [-1.75, 0.55, 21]]) k.solid(STONE, f, a, b, TOP, y, -0.5, 0.08); k.solid(TRIM, f, -1.85, 0.65, 20.9, 21.1, -0.55, 0.16);
  for (const q of [f]) { const c = [-0.6, 19.75]; k.hoop(TRIM, q, c, [[1.02, 0.08], [1, 0.2], [0.86, 0.2], [0.85, 0.1]], 28); k.face("lamp #ece6d4", q, Array.from({ length: 28 }, (_, i) => [c[0] + 0.86 * cos((i / 28) * 2 * PI), c[1] + 0.86 * sin((i / 28) * 2 * PI)]), 0.12); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; k.bar(BLACK, q.at(c[0] + 0.66 * cos(a), c[1] + 0.66 * sin(a), 0.14), q.at(c[0] + 0.8 * cos(a), c[1] + 0.8 * sin(a), 0.14), 0.07, 0.03); } k.bar(BLACK, q.at(...c, 0.15), q.at(c[0] - 0.42, c[1] + 0.2, 0.15), 0.08, 0.03); k.bar(BLACK, q.at(...c, 0.15), q.at(c[0] + 0.3, c[1] + 0.62, 0.15), 0.06, 0.03); }
  k.turned(WHITE, -0.6, 0, [[0.06, TOP], [0.04, 28]], 6);
});

// High Bridge: a medieval vault over the Witham with timber-framed houses still standing on it
await draw("highbridge", { at: [53.228514, -0.540698], turn: -11.5, ground: 8.3, building: "w727871510", title: "High Bridge", replaces: ["w727871513"],
  more: (at) => ({ road: { height: 10.3, width: 16, ends: [at([4, -6.5]), at([4, 7])],
    // The High Street over the vault, on the scan's heights above the map's zero. The map alone lets it dip into the river.
    along: [[53.228389, -0.540709, 9.5], [53.228425, -0.540696, 9.9], [53.228461, -0.540682, 10.3], [53.228569, -0.540648, 10.3], [53.228605, -0.540642, 10.2], [53.228641, -0.540636, 10]] } }), notes: "The vault, the street front and the dormers follow open photos. The shop fronts and the side toward the pool are simplified." }, (k) => {
  const F = 2.5, S = 8.28, [x0, x1, y0, y1] = [-13.3, 13.1, -5, 5.3], OLD = "ashlar #8f7f60", BOARD = "paint #2b2724", PLASTER = "paint #e9e4d8";
  // The vault runs through, from one side of the street to the other
  for (const [f, a, b, e] of [[East(x1), y0, y1, 1], [West(x0), -y1, -y0, -1]]) { k.wall(OLD, f, a, b, F, S, 0, [{ u0: e * 0.1 - 3.3, u1: e * 0.1 + 3.3, y0: F, y1: 7.4, deep: (x1 - x0) / 2, arch: true, rise: 2.7, open: true }]); for (const [r, d] of [[3.32, 0.12], [3.75, 0.22]]) k.arch(TRIM, f, e * 0.1, r, 4.7, 0.42, d, 0, 2.7 * (r / 3.3)); }
  for (const [f, a, b] of [[South(y0), x0, x1], [North(y1), -x1, -x0]]) k.wall(OLD, f, a, b, F, S - 0.02); k.lid("stone #8d8577", box(-6, x1, y0, y1), S - 0.06);
  { const f = East(x1 - 0.35); k.solid(TRIM, f, y0, y1, S - 0.1, S + 0.25, -0.1, 0.35); k.solid(TRIM, f, y0, y1, S + 0.95, S + 1.15, -0.08, 0.38); for (let u = y0 + 0.5; u < y1 - 0.3; u += 0.42) k.turned(TRIM, x1 - 0.2, u, [[0.09, S + 0.25], [0.14, S + 0.45], [0.07, S + 0.95]], 6); for (const u of [y0 + 0.2, 0.1, y1 - 0.2]) k.solid(TRIM, f, u - 0.25, u + 0.25, S - 0.1, S + 1.35, -0.12, 0.42); }
  // The house: a shop below, and two floors that each step out over the one under it
  const [a, b] = [-4.8, 9.4], n = 6, bay = (b - a) / n, back = -13.2, floors = [[S, 11.1, -6], [11.1, 13.75, -5.45], [13.75, 16.3, -5]];
  const frame = (f, u0, u1, y0, y1, count, glazed = true) => { const w = (u1 - u0) / count; k.pane(PLASTER, f, u0, u1, y0, y1, 0); const bar = (p, q, r, t, d = 0.07) => k.block(BOARD, f, p, q, r, t, 0, d);
    bar(u0, u1, y0, y0 + 0.28, 0.12); bar(u0, u1, y1 - 0.2, y1, 0.1); bar(u0, u1, y0 + 0.95, y0 + 1.07);
    for (let i = 0; i <= count; i++) bar(max(u0, u0 + i * w - 0.12), Math.min(u1, u0 + i * w + 0.12), y0, y1, 0.13);
    for (let i = 0; i < count; i++) { const c = u0 + (i + 0.5) * w; for (let j = -3; j <= 3; j++) bar(c + j * w * 0.13 - 0.06, c + j * w * 0.13 + 0.06, y0 + 0.28, y0 + 0.95); for (const e of [-1, 1]) { bar(c + e * w * 0.34 - 0.07, c + e * w * 0.34 + 0.07, y0 + 1.07, y1 - 0.2); bar(c + e * w * 0.42 - w * 0.08, c + e * w * 0.42 + w * 0.08, y0 + 1.65, y0 + 1.75); }
      if (glazed) { k.block(WHITE, f, c - w * 0.29, c + w * 0.29, y0 + 1.07, y1 - 0.32, 0, 0.14); for (let j = 0; j < 3; j++) k.pane(GLASS, f, c - w * 0.27 + j * w * 0.185, c - w * 0.27 + j * w * 0.185 + w * 0.165, y0 + 1.14, y1 - 0.4, 0.16); } } };
  floors.forEach(([lo, hi, x], i) => {
    const f = East(x); if (i) { frame(f, a, b, lo, hi, n); k.s.quad(BOARD, [floors[i - 1][2], lo, -a], [x, lo, -a], [x, lo, -b], [floors[i - 1][2], lo, -b]); for (let j = 0; j <= n; j++) k.bar(BOARD, [floors[i - 1][2], lo - 0.7, -(a + 0.1 + j * (bay - 0.03))], [x + 0.05, lo + 0.1, -(a + 0.1 + j * (bay - 0.03))], 0.16); }
    else { k.pane(BOARD, f, a, b, lo - 1, hi, 0); for (let j = 0; j < n; j++) { const c = a + (j + 0.5) * bay, door = j === 1 || j === 4; k.block(BOARD, f, c - bay * 0.45, c + bay * 0.45, lo, lo + (door ? 0.05 : 0.6), 0, 0.12); k.pane(door ? BLACK : "glass #4a4a3e", f, c - bay * 0.41, c + bay * 0.41, lo + (door ? 0.05 : 0.6), hi - 0.55, 0.06); } for (let j = 0; j < 40; j++) k.block(PLASTER, f, a + 0.1 + (j * (b - a)) / 40, a + 0.25 + (j * (b - a)) / 40, hi - 0.36, hi - 0.12, 0, 0.12); }
    for (const [g, p, q] of [[South(a), back, x], [North(b), -x, -back]]) { if (i) { k.pane(PLASTER, g, p, q, lo, hi, 0); for (let u = p; u < q; u += 1.1) k.block(BOARD, g, u, u + 0.16, lo, hi, 0, 0.06); for (const y of [lo, lo + 1.25, hi - 0.18]) k.block(BOARD, g, p, q, y, y + 0.18, 0, 0.07); } else k.wall(BRICK, g, p, q, F, hi); }
  });
  { // The side toward the pool: white plaster over the vault, with timber above
    const f = West(back); k.wall(BRICK, f, -b, -a, S - 1, 11, 0, [k.window(f, -7.6, 1.2, 9.2, 10.4, { bar: WHITE })]); k.wall(PLASTER, West(back - 0.3), -3.6, 3.4, 8.9, 13.2, 0, [k.window(West(back - 0.3), 0, 2.1, 9.7, 10.7, { lights: 4, bar: WHITE, frame: 0, deep: 0.15 }), ...[-2.4, 0, 2.4].map((u) => k.window(West(back - 0.3), u, 0.8, 11.7, 12.6, { lights: 2, bar: BOARD, frame: 0, deep: 0.15 }))]); for (const g of [South(-3.4), North(3.6)]) k.pane(PLASTER, g, ...(g.at(1, 0)[0] > 0 ? [back - 0.3, back] : [-back, -back + 0.3]), 8.9, 13.2, 0); k.lid(BOARD, box(back - 0.3, back, -3.4, 3.6), 13.2); k.lid(BOARD, box(back - 0.3, back, -3.4, 3.6), 8.9, true);
    k.wall(PLASTER, f, -b, -a, 11, 13.2); frame(West(back), -b, -a, 13.2, 15.4, n, false); }
  const eave = [-4.7, 16.25], ridge = [-8.6, 19.35], rear = [back - 0.3, 15.3], p = ([x, y], q) => [x, y, -q], { s } = k, [u0, u1] = [a - 0.12, b + 0.12];
  s.quad(ROOF, p(eave, u0), p(eave, u1), p(ridge, u1), p(ridge, u0)); s.quad(ROOF, p(rear, u1), p(rear, u0), p(ridge, u0), p(ridge, u1)); for (const q of [[eave, ridge], [ridge, rear]]) { s.quad(BOARD, p(q[1], u0), p(q[0], u0), p(q[0], u1), p(q[1], u1)); }
  s.tri(PLASTER, p([back, 15.3], a), p([-5, 16.3], a), p(ridge, a)); s.tri(PLASTER, p([-5, 16.3], b), p([back, 15.3], b), p(ridge, b)); s.tri(PLASTER, p([back, 13.75], a), p([-5, 16.3], a), p([back, 15.3], a)); s.tri(PLASTER, p([-5, 16.3], b), p([back, 13.75], b), p([back, 15.3], b));
  k.bar(ROOF, p([ridge[0], ridge[1] + 0.05], u0), p([ridge[0], ridge[1] + 0.05], u1), 0.3, 0.16);
  for (const c of [a + bay * 1, a + bay * 3, a + bay * 5]) for (const [f, x, lo] of [[East(-5.55), 1, 16.75], [West(-11.9), -1, 16.15]]) { // Dormers with steep gables
    const u = c * x, w = 0.72, hi = lo + 1.15, tip = hi + 0.95, deep = -2.4; k.wall(PLASTER, f, u - w, u + w, lo - 0.6, hi); k.gable(PLASTER, f, [[u - w, hi], [u + w, hi], [u, tip - 0.1]], deep, 0); for (const e of [-1, 1]) { s.quad(BOARD, ...(e > 0 ? [f.at(u + w, lo - 0.6, 0), f.at(u + w, lo - 0.6, deep), f.at(u + w, hi, deep), f.at(u + w, hi, 0)] : [f.at(u - w, lo - 0.6, deep), f.at(u - w, lo - 0.6, 0), f.at(u - w, hi, 0), f.at(u - w, hi, deep)])); const q = [f.at(u + e * (w + 0.25), hi - 0.25, 0.3), f.at(u + e * (w + 0.25), hi - 0.25, deep), f.at(u, tip, deep), f.at(u, tip, 0.3)]; if (e > 0) q.reverse(); s.quad(ROOF, ...q); s.quad(BOARD, ...[...q].reverse()); k.bar(BOARD, f.at(u + e * (w + 0.2), hi - 0.25, 0.22), f.at(u, tip - 0.05, 0.22), 0.14); }
    k.block(WHITE, f, u - w * 0.72, u + w * 0.72, lo + 0.05, hi - 0.08, 0, 0.06); for (const e of [-1, 0]) k.pane(GLASS, f, u + e * w * 0.66 + 0.03, u + (e + 1) * w * 0.66 - 0.03, lo + 0.12, hi - 0.15, 0.08); for (const e of [-0.35, 0, 0.35]) k.block(BOARD, f, u + e - 0.05, u + e + 0.05, hi, hi + 0.75 - Math.abs(e) * 1.4, 0, 0.06); }
});

// Exchequergate, between the castle and the cathedral: three storeys over a carriage arch and two for people on foot
await draw("exchequergate", { at: [53.234313, -0.538049], turn: 75.4, ground: 65.3, building: "w750584496", title: "Exchequergate", gates: [[3.4, 4.4, 0, -4.8, 4.8], [1.5, 3, -6.6, -4.8, 4.8], [1.5, 3, 6.6, -4.8, 4.8]], notes: "The west front follows open photos closely, and the turrets toward the cathedral are simplified." }, (k) => {
  const F = 62, P = [-11.5, 11.5, -3.4, 3.4], TOP = 76.7, win = (f, u, w, a, b) => k.pointed(f, u, w, a, b, { lights: 2, rise: w * 0.75, deep: 0.35, thick: 0.1, mould: 0.22 }), up = (f) => [-8.6, -4.6, 0, 4.6, 8.6].map((u) => win(f, u, 1.15, 73.9, 75.9)), mid = (f) => [-8.6, -4.6, 4.6, 8.6].map((u) => win(f, u, 1.25, 70.5, 73));
  through(k, PALE, P, F, TOP, [[0, 3.6, 70, 1.9], [-6.6, 1.75, 68.7, 1.2], [6.6, 1.75, 68.7, 1.2]], { front: (f) => [-8.4, -5.9, 0, 5.9, 8.4].flatMap((u) => [win(f, u, 1.1, 73.9, 75.9), ...(u ? [win(f, u, 1.1, 70.5, 73)] : [])]), back: (f) => [...up(f), ...mid(f), ...[-3.7, 3.7].map((u) => win(f, u, 1.25, 66.5, 68.2)), ...[-1.35, 1.35].map((u) => k.pointed(f, u, 0.6, 71.4, 72.7, { lights: 1, rise: 0.45, deep: 0.35, mould: 0.15 }))] });
  for (const f of [East(P[1]), West(P[0])]) k.wall(PALE, f, -3.4, 3.4, F, TOP); k.lid(LEAD, box(...P), TOP + 0.02);
  const w = North(P[3]), e = South(P[2]); for (const f of [w, e]) { k.string(f, -11.5, 11.5, 73.4, 0.14, 0.22); k.string(f, -11.5, 11.5, TOP - 0.25, 0.22, 0.32); k.solid(PALE, f, -11.5, 11.5, TOP, TOP + 0.6, -0.4, 0.05); }
  k.block(TRIM, w, -0.35, 0.35, 70.8, 71.1, 0, 0.5); k.turned("stone #a08b66", 0, P[3] + 0.28, [[0.2, 71.1], [0.25, 71.8], [0.18, 72.4], [0.13, 72.7], [0.03, 72.9]], 8); k.block(TRIM, w, -0.32, 0.32, 73, 73.3, 0, 0.5);
  // Half-round turrets toward the cathedral, with niches and battlements
  for (const u of [-10.4, -3.3, 3.3, 10.4]) { const c = [u, P[2]]; k.lathe(PALE, c, 8, [[1.25, F], [1.25, 66.4], [1.1, 66.7], [1.1, 78]], 0.5); for (const y of [70, 73.4, 77.4]) k.lathe(TRIM, c, 8, [[1.1, y - 0.15], [1.26, y], [1.1, y + 0.15]], 0.5, false); for (const f of sides(ngon(c, 1.1, 8, 0.5))) k.solid(PALE, f, -f.long * 0.32, f.long * 0.32, 78, 78.6, -0.3, 0.04); }
  crown(k, PALE, e, -9.2, -4.5, TOP + 0.6); crown(k, PALE, e, 4.5, 9.2, TOP + 0.6); crown(k, PALE, e, -2.1, 2.1, TOP + 0.6);
});

// Pottergate, a gate of the wall around the cathedral, now alone on an island between two roads
await draw("pottergate", { at: [53.233229, -0.532944], turn: 42, ground: 52.8, building: "w210671055", title: "Pottergate", gates: [[2.2, 3.4, -0.6, -3.6, 3.7]], notes: "The front toward the lower road follows open photos, and the back is estimated." }, (k) => {
  const F = 49, P = [-4, 4, -2.2, 2.3], TOP = 60.2, slit = (f, u, y) => k.window(f, u, 0.22, y, y + 1, { lights: 1, glass: BLACK, frame: 0.1 });
  through(k, STONE, P, F, TOP, [[-0.6, 2.5, 56.8, 1.7]], { orders: 2, mould: 0.26, front: (f) => [...[-0.9, -0.3].map((u) => k.pointed(f, u, 0.36, 57.8, 59, { lights: 1, rise: 0.4, glass: BLACK, mould: 0.08 })), slit(f, 2.6, 57.6), slit(f, 2.6, 54.4)], back: (f) => [...[0.3, 0.9].map((u) => k.pointed(f, u, 0.36, 57.8, 59, { lights: 1, rise: 0.4, glass: BLACK, mould: 0.08 }))] });
  for (const f of [East(P[1]), West(P[0])]) k.wall(STONE, f, ...(f.at(1, 0)[2] < 0 ? [P[2], P[3]] : [-P[3], -P[2]]), F, TOP, 0, [slit(f, 0, 57.4)]); k.lid(LEAD, box(...P), TOP - 0.02);
  for (const f of [South(P[2]), North(P[3])]) { k.string(f, -4, 4, TOP - 0.15, 0.12, 0.2); crown(k, STONE, f, -4, 4, TOP, { low: 0.35, high: 0.65 }); } for (const f of [East(P[1]), West(P[0])]) crown(k, STONE, f, -2.1, 2.1, TOP, { low: 0.35, high: 0.65 });
  for (const [x, y, r] of [[-3.8, -2, 0.95], [-3.8, 2.1, 0.95], [3.8, 2.1, 0.95]]) k.lathe(STONE, [x, y], 8, [[r * 1.25, F], [r * 1.25, 54.6], [r, 55.2], [r, 61.3], [r * 1.1, 61.4], [r * 1.1, 61.7], [r * 0.4, 61.9]], 0.5);
  const b = box(2.6, 4.9, -3, -1); for (const f of sides(b)) k.wall(STONE, f, -f.long / 2, f.long / 2, F, 61.3); k.lid(STONE, b, 61.3);
  for (const [y, t] of [[-3.1, 56], [-4, 54.4]]) { const q = box(-4.2, -2.6, y, y + 0.95); for (const f of sides(q)) k.wall(RUBBLE, f, -f.long / 2, f.long / 2, F, t); k.lid(DARK, q, t); }
});

// Priory Gate, over the road north of the cathedral, with a small arch on each side
await draw("priory", { at: [53.234891, -0.534795], turn: 0, ground: 64.7, building: "w257784588", title: "Priory Gate", gates: [[3.9, 4.6, -0.3, -2, 2]], notes: "The front follows an open photo, and the back repeats it." }, (k) => {
  const F = 61, P = [-5.6, 5.2, -0.8, 0.8], TOP = 71; through(k, RUBBLE, P, F, TOP, [[-0.3, 4.2, 70.1, 2.4], [-4.1, 1.5, 67.8, 1], [3.6, 1.5, 67.8, 1]], { orders: 1, mould: 0.4 });
  for (const f of [East(P[1]), West(P[0])]) k.wall(RUBBLE, f, -0.8, 0.8, F, TOP); k.lid(DARK, box(...P), TOP + 0.02);
  for (const f of [South(P[2]), North(P[3])]) { const s = f.at(1, 0)[0]; const [a, b] = s > 0 ? [P[0], P[1]] : [-P[1], -P[0]]; k.string(f, a, b, TOP, 0.2, 0.25); k.battlement(RUBBLE, f, a, b, TOP + 0.1, { low: 0.35, high: 0.7, wide: 1.3, pitch: 2.16, thick: 0.75, cap: TRIM }); }
});

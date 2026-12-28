// Cardiff Castle, drawn in code: the Norman keep on its mound, the walls on their Roman line with the banks behind them, the gate towers, the Victorian range with its five towers, and the Animal Wall.
// Heights and the shape of the ground are measured from the Welsh Government's laser scan (LiDAR 1 m, flown in November 2020), and the outlines come from OpenStreetMap. Fronts and colors are read from openly licensed photos on Wikimedia Commons. Anything smaller than about a meter is estimated, and so are the animals' places and the tips of the spires.
// Run with: node site/scripts/art/cardiff-castle.mjs places/gb/cardiff
// Or save it as a file: node site/scripts/art/cardiff-castle.mjs --save out.glb
import { levels, WALES } from "../../../packages/opencities/src/builder/wales.mjs";
import { arc, around, landmark, mix, side } from "./london-kit.mjs";

const { PI, cos, sin, hypot, abs, max, min, round } = Math;
const TAN = "ashlar #9a8769", BROWN = "ashlar #83705a", PALE = "ashlar #ada087", RUBBLE = "ashlar #a1947c", RED = "brick #8c5546", TRIM = "stone #bdb096", LEAD = "lead #7f868b", SLATE = "slate #5b626a", WOOD = "paint #5b4133", SHUTTER = "paint #8d3a32", GRASS = "paint #4b6b30", WATER = "paint #4a6b75", GOLD = "gold #c9a04a", WHITE = "paint #e4ddcc", BLUE = "paint #2f4a6e", GLASS = "glass #38424a", PATH = "concrete #a39a88";
/** Everything is in meters east and north of this spot, and in meters above the sea. The castle green lies 12 m up. */
const AT = [51.4823, -3.1812], ZERO = 12, HALF = 130;
/** The feet of the walls. Any lower, they would show through the lawn from far away. */
const BASE = 11.6;
const { up, n } = await levels("ground", AT, HALF);
const ground = (x, y) => { const at = (i, j) => up[min(n - 1, max(0, HALF - 1 - j)) * n + min(n - 1, max(0, i + HALF))] / 10, i = Math.floor(x - 0.5), j = Math.floor(y - 0.5), u = x - 0.5 - i, v = y - 0.5 - j; return mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), v); };

const KEEP = [-48.7, 42.6], WALLS = [[-50, -105], [10, -94], [36.4, -90], [55, -85], [76, -79], [116, -68.5], [105, -20], [95.5, 14.5], [82, 68.5], [66.5, 125.5], [23, 115.3], [-15.5, 105.2], [-29.5, 101.7], [-67, 91.8], [-112, 81], [-106.5, 52], [-88.5, -24], [-72, -72]];

/** Battlements get a color of their own, one step from their wall's. The light version joins what has the same color, and walls that lean toward their battlements can be climbed. */
const CREST = (m) => m.replace(/[0-9a-f]$/, (c) => (c === "f" ? "e" : (parseInt(c, 16) + 1).toString(16)));

function castle(d) {
  const { k, s } = d, inside = (ring, x, y) => { let q = false; for (let a = 0, c = ring.length - 1; a < ring.length; c = a++) if (ring[a][1] > y !== ring[c][1] > y && x < ((ring[c][0] - ring[a][0]) * (y - ring[a][1])) / (ring[c][1] - ring[a][1]) + ring[a][0]) q = !q; return q; };
  const turned = ([x, y], w, l, degrees) => { const a = (degrees * PI) / 180, c = cos(a), e = sin(a); return [[-w, -l], [w, -l], [w, l], [-w, l]].map(([p, q]) => [x + (p * c - q * e) / 2, y + (p * e + q * c) / 2]); };
  /** A tower with battlements over any plan. `holes` gives the windows of each wall. */
  const tower = (m, plan, z0, z1, { holes = () => [], top = LEAD, low = 0.7, h = 0.8, crest = true, w = 1, gap = 0.7, belt } = {}) => {
    around(plan).forEach((f, i) => { k.wall(m, f, 0, f.long, z0, z1, 0, holes(f, i)); if (crest) { d.band(f, -0.12, f.long + 0.12, z1 - 0.45, z1, 0.16, TRIM); d.battlements(f, 0, f.long, z1, { h, low, w, gap, m: CREST(m), cap: TRIM, d0: -0.45, d1: 0.12 }); } if (belt) d.band(f, 0, f.long, belt, belt + 0.2, 0.1, TRIM); });
    k.lid(top, plan, z1 + 0.02);
  };
  const slits = (f, list, { w = 1, tall = 1.8, cols = 2, rows = 2, arch, rise, deep = 0.3 } = {}) => list.map(([u, y]) => d.hole(f, u * f.long, w, y, y + tall, { cols, rows, arch, rise, deep, side: TRIM }));
  const octagon = ([x, y], r, turn = 22.5, count = 8) => arc([x, y], r, turn, turn + 360 * (1 - 1 / count), count - 1);
  const spire = (m, plan, [x, y], z0, z1, over = 1) => plan.forEach((p, i) => { const q = plan[(i + 1) % plan.length], at = ([a, b]) => [x + (a - x) * over, y + (b - y) * over, z0]; d.roof(m, at(p), at(q), [x, y, z1]); });

  // ---------- The ground ----------
  // The banks behind the walls, from the scan, on a grid that follows them.
  const a0 = (15.5 * PI) / 180, frame = (i, j) => [i * cos(a0) - j * sin(a0), i * sin(a0) + j * cos(a0)], CELL = 3, near = (x, y) => hypot(x - KEEP[0], y - KEEP[1]);
  for (let i = -46; i < 46; i++) for (let j = -46; j < 46; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => frame(a * CELL, b * CELL)), c = frame((i + 0.5) * CELL, (j + 0.5) * CELL);
    if (!inside(WALLS, ...c) || near(...c) < 36) continue;
    // Each half of a square is cut off where the bank rises from the green, so its edge is a smooth line on the lawn.
    const p = q.map(([x, y]) => [x, y, ground(x, y) - 0.6]), on = ZERO + 0.02;
    for (const half of [[p[0], p[1], p[2]], [p[0], p[2], p[3]]]) {
      const kept = half.flatMap((a, e) => { const b = half[(e + 1) % 3], t = (on - a[2]) / (b[2] - a[2]); return [...(a[2] >= on ? [a] : []), ...(a[2] >= on !== b[2] >= on ? [[mix(a[0], b[0], t), mix(a[1], b[1], t), on]] : [])]; });
      if (kept.length > 2) d.roof(GRASS, ...kept);
    }
  }
  // The mound and the water around it, ring by ring.
  const STEPS = 48, at = (i, r) => { const a = (i / STEPS) * 2 * PI; return [KEEP[0] + r * cos(a), KEEP[1] + r * sin(a)]; };
  const foot = Array.from({ length: STEPS }, (_, i) => { let r = 22; while (r < 42 && ground(...at(i, r)) > ZERO - 1) r += 0.5; return r; }), shore = foot.map((f, i) => { let r = f + 2; while (r < 58 && ground(...at(i, r)) < ZERO - 1.4) r += 0.5; return r; });
  for (let i = 0; i < STEPS; i++) {
    const j = (i + 1) % STEPS, rings = 7;
    for (let r = 0; r < rings; r++) { const p = (e, t) => { const [x, y] = at(e, mix(13, foot[e], t)); return [x, y, t === 1 ? ZERO - 0.2 : max(ZERO, ground(x, y))]; }; d.roof(GRASS, p(i, r / rings), p(i, (r + 1) / rings), p(j, (r + 1) / rings), p(j, r / rings)); }
    d.roof(WATER, [...at(i, foot[i] - 0.6), ZERO + 0.1], [...at(i, shore[i]), ZERO + 0.1], [...at(j, shore[j]), ZERO + 0.1], [...at(j, foot[j] - 0.6), ZERO + 0.1]);
    // A low grass lip around the water, so that it reads as a moat.
    d.roof(GRASS, [...at(i, shore[i] - 0.4), ZERO + 0.12], [...at(i, shore[i] + 0.6), ZERO + 0.45], [...at(j, shore[j] + 0.6), ZERO + 0.45], [...at(j, shore[j] - 0.4), ZERO + 0.12]);
    d.roof(GRASS, [...at(i, shore[i] + 0.6), ZERO + 0.45], [...at(i, shore[i] + 2.4), ZERO], [...at(j, shore[j] + 2.4), ZERO], [...at(j, shore[j] + 0.6), ZERO + 0.45]);
  }

  // ---------- The keep ----------
  const shell = octagon(KEEP, 15, 15, 12), court = octagon(KEEP, 12.6, 15, 12);
  around(shell).forEach((f, i) => { k.wall(RUBBLE, f, 0, f.long, 19, 30.4, 0, i % 2 ? slits(f, [[0.5, 26]], { w: 0.5, tall: 1.6, cols: 1, rows: 1 }) : []); d.battlements(f, 0, f.long, 30.4, { m: RUBBLE, cap: TRIM, h: 0.8, low: 0.6, w: 1.3, gap: 0.8, d0: -0.5, d1: 0 }); });
  around([...court].reverse()).forEach((f) => k.pane(RUBBLE, f, 0, f.long, 22, 30.4, 0));
  d.deck(TRIM, shell, [court], 30.4); k.lid(GRASS, court, 22.4);
  // Its gate tower, with a higher stair turret and a flag.
  const gate = [[-47.6, 29.6], [-44.8, 23.6], [-37.6, 26.9], [-37.2, 28.5], [-38.8, 34], [-43.4, 33.6]];
  tower(RUBBLE, gate, 17, 34.8, { holes: (f, i) => (i === 1 ? [d.hole(f, f.long / 2, 1.8, 21.4, 24.4, { arch: true, rise: 1.4, cols: 1, rows: 1, deep: 0.7, side: TRIM }), ...slits(f, [[0.3, 27], [0.7, 27], [0.5, 31]], { w: 0.7 })] : i === 0 || i === 3 ? slits(f, [[0.5, 28]], { w: 0.7 }) : []) });
  tower(RUBBLE, octagon([-40.7, 30], 2.4), 30, 44.4, { w: 0.7, gap: 0.5, h: 0.6 });
  d.pole(-40.7, 30, 44.4, 52);
  // The long stairs down the mound, and the bridge over the water.
  { const a = [-40.8, 23.2], b = [-32.6, 9.6], f = side(a, b), steps = 30; for (let i = 0; i < steps; i++) { const z = mix(21, 14.2, (i + 0.5) / steps); k.block(TRIM, { ...f, at: (u, y, o) => f.at(u, y, o) }, (i * f.long) / steps, ((i + 1) * f.long) / steps, 11, z, -1.4, 1.4); } for (const o of [-1.7, 1.7]) d.bar(RUBBLE, [...f.plan(0, o), 21.6], [...f.plan(f.long, o), 14.9], 0.35, 1.4);
    const g = side(b, [-24.4, -5.2]); k.block(WOOD, g, 0, g.long, 13.6, 14.1, -1.2, 1.2); for (const o of [-1.2, 1.2]) { d.bar(WOOD, [...g.plan(0, o), 15.1], [...g.plan(g.long, o), 13.9], 0.1, 0.1); for (let u = 0; u <= g.long; u += 2) d.bar(WOOD, [...g.plan(u, o), 13], [...g.plan(u, o), mix(15.1, 13.9, u / g.long)], 0.12, 0.12); } }
  // Low ruined walls that led from the keep to the gate.
  for (const [a, b, z] of [[[-22.6, -5.8], [-16.4, -17], 13.6], [[-16.4, -17], [-10.3, -28.6], 13.4], [[-10.3, -28.6], [-0.6, -46.6], 13.3], [[-15, -30.8], [-8.6, -41], 13], [[1.2, -48.2], [10.8, -65], 13.6], [[4.6, -50.8], [12.4, -66], 13.2]]) { const f = side(a, b); d.curb(RUBBLE, f, 0, f.long, 11.8, z, -0.9, 0.9); }

  // ---------- The walls ----------
  /** A wall between two spots with the outside on its right, with battlements on that side and a walk behind them. */
  const curtain = (a, b, top, { m = RUBBLE, thick = 2.4, belt = true, z0 = BASE } = {}) => {
    const f = side(a, b); k.block(m, f, 0, f.long, z0, top - 1.4, -thick, 0); s.quad(m, f.at(f.long, z0, -thick), f.at(0, z0, -thick), f.at(0, top - 1.4, -thick), f.at(f.long, top - 1.4, -thick));
    // The lowest courses are the Romans' own, marked by a line of red stone.
    if (belt) d.band(f, 0, f.long, 13.7, 14, 0.06, RED);
    d.battlements(f, 0, f.long, top - 1.4, { m: CREST(m), cap: TRIM, h: 0.75, low: 0.65, w: 1.7, gap: 0.8, d0: -0.55, d1: 0 });
  };
  const run = (list, top, o) => list.slice(1).forEach((b, i) => curtain(list[i], b, typeof top === "number" ? top : mix(...top, (i + 0.5) / (list.length - 1)), o));
  run([[37.6, -89.8], [55.3, -85.1], [73, -80.6], [77.8, -79.1], [93.6, -74.7], [116, -68.4]], 21.8);
  run([[116.2, -65], [105.1, -21.6], [92.8, 26.5], [79.9, 74.6], [66.5, 126]], 21.7);
  run([[65, 127.2], [23.5, 115.6], [-15.5, 105.2]], 21.6);
  run([[-27.4, 102.35], [-69.7, 91.4], [-112, 80.6]], 21);
  run([[-112.4, 80], [-107.2, 52.8]], 20.6);
  run([[-105.3, 51.2], [-96.8, 13.2], [-90.1, -17.1], [-86.9, -28.4]], 19.2, { belt: false });
  const bastion = (c, r, top) => tower(RUBBLE, octagon(c, r, 22.5, 10), BASE, top - 1.4, { top: TRIM, w: 1.1, gap: 0.6 });
  for (const [c, r, top] of [[[75.4, -81], 2.9, 22], [[115.6, -67.4], 2.6, 22.3], [[105.6, -18.6], 2.9, 22], [[92.8, 29.6], 2.9, 22], [[80.4, 77.4], 2.9, 22], [[65.2, 125.6], 2.6, 22.2], [[20.4, 116], 2.9, 21.8], [[-67.2, 93.4], 2.7, 21.4], [[-111, 80.6], 2.4, 22.6]]) bastion(c, r, top);
  // The north gate, between two towers.
  for (const c of [[-26.4, 102.9], [-18.2, 105]]) tower(RUBBLE, octagon(c, 3.2, 22.5), BASE, 23.6, { holes: (f, i) => (i === 1 || i === 2 ? slits(f, [[0.5, 18]], { w: 0.5, tall: 1.5, cols: 1, rows: 1 }) : []) });
  { const f = side([-19.6, 104.6], [-25, 103.1]); k.wall(RUBBLE, f, 0, f.long, BASE, 22, 0, [d.hole(f, f.long / 2, 2.6, BASE, 15.2, { arch: true, rise: 1.8, cols: 1, rows: 1, deep: 1, side: TRIM })]); k.block(RUBBLE, f, 0, f.long, BASE, 22, -4, -1.01); const g = side([-24.6, 99.2], [-19.2, 100.7]); k.pane(RUBBLE, g, 0, g.long, BASE, 22, 0); k.pane(GLASS, g, g.long / 2 - 1.2, g.long / 2 + 1.2, 11, 15, 0.05); }
  // The turret on the west wall.
  tower(RUBBLE, [[-107.8, 54.8], [-106.5, 49.1], [-99.6, 50.9], [-101, 56.4]], BASE, 20.6, { holes: (f) => slits(f, [[0.5, 16.5]], { w: 0.6, tall: 1.4, cols: 1, rows: 1 }) });
  // The west gate beside the lodgings.
  { tower(BROWN, [[-96.7, -66.7], [-91.4, -68], [-90.4, -61.8], [-95.6, -60.8]], 7, 18.4, { holes: (g, i) => (i === 3 ? [d.hole(g, g.long / 2, 2.8, 8, 14.6, { arch: true, rise: 1.9, cols: 1, rows: 1, deep: 1.2, side: TRIM })] : []) }); curtain([-90.6, -62.4], [-80, -58.6], 16, { m: BROWN, thick: 2, belt: false }); curtain([-110.7, -119.3], [-100.4, -71.9], 13.9, { m: BROWN, thick: 0.6, belt: false }); }

  // The wall between the clock tower and the gate has a covered walk on top, with red shutters between its battlements.
  { const f = side([-50.4, -108.1], [10.5, -96]), low = 20.4, deep = 4.6;
    k.block(RUBBLE, f, 0, f.long, BASE, low, -deep, 0); s.quad(RUBBLE, f.at(f.long, BASE, -deep), f.at(0, BASE, -deep), f.at(0, 18.6, -deep), f.at(f.long, 18.6, -deep)); d.band(f, 0, f.long, 13.7, 14, 0.06, RED);
    const count = 24, step = f.long / count; for (let i = 0; i < count; i++) { k.block(RUBBLE, f, i * step, i * step + 1.6, low, 21.6, -0.5, 0); k.pane(SHUTTER, f, i * step + 1.6, (i + 1) * step, low, 21.6, -0.2); }
    const p = (u, o, z) => [...f.plan(u, o), z]; d.roof(SLATE, p(0, 0.45, 21.5), p(f.long, 0.45, 21.5), p(f.long, -2.2, 23), p(0, -2.2, 23)); d.roof(SLATE, p(0, -deep - 0.5, 21.4), p(f.long, -deep - 0.5, 21.4), p(f.long, -2.2, 23), p(0, -2.2, 23));
    const g = side(f.plan(f.long, -deep), f.plan(0, -deep)); k.pane(WOOD, g, 0, g.long, 18.6, 19.6, 0.02); for (let u = 0.2; u < g.long; u += 2.4) d.bar(WOOD, [...g.plan(u, 0.1), 19.4], [...g.plan(u, 0.1), 21.4], 0.2, 0.2); k.pane(WOOD, g, 0, g.long, 19.6, 22.4, -3.9); d.roof(WOOD, p(0, -deep, 19.5), p(f.long, -deep, 19.5), p(f.long, 0, 19.5), p(0, 0, 19.5));
    // Doors of the rooms inside the wall, seen from the green.
    for (let u = 8; u < g.long - 6; u += 6.2) k.block(PATH, g, u, u + 1.6, 12, 14.4, 0, 0.06); }

  // ---------- The south gate ----------
  tower(RUBBLE, [[16.2, -94.6], [25.1, -92.6], [22.9, -82.9], [13.9, -85.1]], BASE, 28, { belt: 22.4, holes: (f, i) => slits(f, i === 0 ? [[0.3, 14.6], [0.7, 14.6], [0.3, 19], [0.7, 19], [0.5, 23.8]] : i === 2 ? [[0.3, 15], [0.3, 20], [0.7, 20], [0.5, 24.5]] : [[0.5, 24.5]], { w: 1.1, tall: 2 }) });
  tower(RUBBLE, [[10.5, -96], [16.2, -94.6], [14.7, -88.2], [9.1, -89.5]], BASE, 25.9, { belt: 22.4, holes: (f, i) => (i === 0 ? slits(f, [[0.5, 14.6], [0.5, 19], [0.5, 22.8]], { w: 1, tall: 1.9 }) : []) });
  tower(RUBBLE, octagon([21.9, -82.3], 2.1, 22.5, 10), BASE, 33, { w: 0.7, gap: 0.45, h: 0.7, holes: (f, i) => (i === 3 ? slits(f, [[0.5, 20], [0.5, 27]], { w: 0.35, tall: 1.4, cols: 1, rows: 1 }) : []) });
  tower(RUBBLE, [[31.4, -91.4], [36.7, -90.2], [38.2, -87.2], [36.1, -79.5], [29.1, -81.1]], BASE, 25.4, { belt: 21.6, holes: (f, i) => slits(f, i === 0 ? [[0.5, 21.9]] : i === 1 ? [[0.5, 15]] : i === 3 ? [[0.3, 16], [0.7, 20]] : [], { w: 1.2, tall: 2 }) });
  tower(RUBBLE, [[31.2, -84.6], [36.6, -83.2], [35.8, -79.9], [30.2, -81.2]], 24, 27.6, { w: 0.9, gap: 0.6 });
  { const front = side([25, -92.4], [31.6, -91]), back = side([29.9, -86], [23.9, -87.4]);
    for (const [f, z] of [[front, 21.4], [back, 21.4]]) { const c = f.long / 2, arch = { u0: c - 2, u1: c + 2, y0: 11, y1: 16.2, deep: 5.2, arch: true, rise: 2.7, side: TRIM, open: true }; k.wall(RUBBLE, f, 0, f.long, 11, z, 0, [arch]); k.hoop(TRIM, f, [c, 13.5], [[2.7, 0], [2.7, 0.22], [2, 0.22], [2, 0]], 12, 0, 0.5); d.battlements(f, 0, f.long, z, { m: RUBBLE, cap: TRIM, h: 0.8, low: 0.7, d1: 0.5 }); k.row(TRIM, f, 0, f.long, 0.8, 0.4, z - 1, z, 0, 0.5); }
    k.lid(LEAD, [front.plan(0), front.plan(front.long), back.plan(0), back.plan(back.long)], 21.4); }

  // ---------- The Victorian range ----------
  const lodgings = [[-61.8, -67.4], [-71, -38.5], [-74.4, -28.1], [-76.1, -25.1], [-83.6, -27.6], [-79.6, -37.8], [-83.7, -39.4], [-77.9, -53.4], [-72.4, -67], [-69.3, -70.5]];
  tower(TAN, lodgings, BASE, 25.2, { belt: 17.2, w: 1.2, holes: (f, i) => {
    if (i === 0) return [4.8, 10.4, 16, 21.7, 27.4].flatMap((u) => [d.hole(f, u - 0.95, 1.5, 18.2, 23.2, { arch: true, rise: 1.2, cols: 2, rows: 4, side: TRIM }), d.hole(f, u + 0.95, 1.5, 18.2, 23.2, { arch: true, rise: 1.2, cols: 2, rows: 4, side: TRIM }), d.hole(f, u, 2.6, 13, 15.8, { cols: 3, rows: 2, side: TRIM })]);
    if (i === 1 || i === 3) return slits(f, [[0.25, 13.4], [0.6, 13.4], [0.25, 19], [0.6, 19]], { w: 1.6, tall: 2.8, cols: 3, arch: true, rise: 1 });
    if (i === 6) return slits(f, [[0.2, 14], [0.2, 19.5]], { w: 1.2, tall: 2.4 });
    return []; } });
  // Slim turrets between the tall windows that face the green.
  for (const c of [[-70.9, -40.6], [-69.2, -46.7], [-67.1, -52], [-65, -57.5], [-63.1, -63.2]]) tower(PALE, octagon(c, 1.35), 11, 26.4, { crest: false, belt: 24 });
  // A long low roof behind the battlements.
  for (const [a, b] of [[[-68, -64.6], [-76.4, -39.6]]]) { const f = side(a, b), p = (u, o, z) => [...f.plan(u, o), z]; for (const e of [-1, 1]) d.roof(LEAD, p(0, e * 4, 25.3), p(f.long, e * 4, 25.3), p(f.long - 1.5, 0, 26.6), p(1.5, 0, 26.6)); for (const u of [0, f.long]) d.roof(LEAD, p(u, -4, 25.3), p(u, 4, 25.3), p(u ? u - 1.5 : 1.5, 0, 26.6)); }
  const stack = (x, y, w, l, z0, z1, turn = 17) => { const plan = turned([x, y], w, l, turn); d.prism(BROWN, TRIM, plan, z0, z1); d.prism(TRIM, TRIM, turned([x, y], w + 0.3, l + 0.3, turn), z1 - 0.5, z1 - 0.2); };
  stack(-74.3, -61.2, 1.8, 1.4, 25, 31); stack(-78, -30.2, 1.8, 1.4, 25, 29); stack(-76.2, -40.6, 1.6, 1.4, 25, 30);

  // The Bute Tower at the north end, with its stair turret.
  tower(TAN, [[-91.7, -33.5], [-89.2, -41.2], [-79.6, -37.8], [-82.1, -30.2]], BASE, 31.6, { w: 1.1, belt: 25.6, holes: (f, i) => slits(f, i === 1 ? [[0.7, 27.4]] : [[0.3, 13], [0.7, 13], [0.3, 19], [0.7, 19], [0.3, 26.8], [0.7, 26.8]], { w: 1.1, tall: 2.4, arch: true, rise: 0.8 }) });
  tower(TAN, [[-88.4, -27.8], [-86.8, -33], [-81.6, -31.2], [-83.4, -26.4]], BASE, 36.4, { w: 0.9, gap: 0.6, holes: (f, i) => (i % 2 ? slits(f, [[0.5, 16], [0.5, 23], [0.5, 30]], { w: 0.6 }) : []) });
  stack(-85.2, -39.3, 3.2, 1.3, 31, 36); stack(-81.8, -35.4, 1.3, 3, 31, 36);

  // The Beauchamp Tower: eight sides, and a tall open spire.
  { const c = [-80.8, -50.6], out = octagon(c, 5.2), inner = octagon(c, 3.4);
    tower(PALE, out, BASE, 28.2, { w: 0.9, gap: 0.6, belt: 21.6, holes: (f, i) => (i > 1 && i < 6 ? slits(f, [[0.5, 14.5], [0.5, 22.6]], { w: 0.9, tall: 2.2, arch: true, rise: 0.7 }) : []) });
    around(out).forEach((f) => k.row(TRIM, f, 0, f.long, 0.8, 0.4, 27, 27.8, 0, 0.35));
    d.prism(LEAD, LEAD, inner, 28.2, 33);
    around(inner).forEach((f) => { const u = f.long / 2; k.block(LEAD, f, u - 0.75, u + 0.75, 29, 31.6, 0, 0.15); k.slab(LEAD, f, [[u - 1, 33], [u + 1, 33], [u, 36]], -0.4, 0.1); });
    inner.forEach(([x, y]) => { k.turned(LEAD, x, y, [[0.36, 28.2], [0.36, 34], [0.02, 37.2]], 6); });
    spire(LEAD, octagon(c, 2.9), c, 33, 49.6); for (const z of [36.6, 40, 43.6]) { const r = 2.9 * (1 - (z - 33) / 16.6); octagon(c, r + 0.05).forEach(([x, y]) => k.turned(LEAD, x, y, [[0.22, z - 0.3], [0.26, z], [0.02, z + 1.3]], 5)); }
    k.turned(GOLD, ...c, [[0.12, 49.2], [0.3, 49.8], [0.06, 50.3], [0.04, 51.6]], 6); }

  // The Herbert Tower, with a steep roof.
  { const plan = turned([-76.8, -65.2], 7.6, 7, 19), c = [-76.8, -65.2];
    tower(PALE, plan, BASE, 30.2, { w: 0.9, belt: 21.8, holes: (f, i) => (i !== 1 ? slits(f, [[0.5, 13], [0.3, 18], [0.7, 18], [0.3, 25.4], [0.7, 25.4]], { w: 0.9, tall: 2.2 }) : []) });
    spire(LEAD, turned(c, 6.2, 5.6, 19), c, 30.8, 37.4); k.turned(GOLD, ...c, [[0.1, 37.2], [0.2, 37.8], [0.03, 38.8]], 6); stack(-74.3, -64.6, 2, 3, 29, 39, 19); }

  // The Guest Tower, with a tall stair turret at its corner and a red-brown roof frame.
  { const plan = [[-69.4, -80.4], [-58.1, -76.4], [-61.2, -67.9], [-72.6, -71.6]];
    tower(BROWN, plan, BASE, 33.4, { crest: false, belt: 26.6, holes: (f, i) => (i === 2 ? slits(f, [[0.3, 28.4], [0.7, 28.4]], { tall: 2.4 }) : slits(f, [[0.25, 14], [0.7, 14], [0.25, 20], [0.7, 20], [0.2, 28], [0.4, 28], [0.6, 28], [0.8, 28]], { w: 1, tall: 2.4, arch: true, rise: 0.7 })) });
    around(plan).forEach((f) => { k.row(TRIM, f, 0, f.long, 0.9, 0.45, 32, 33, 0, 0.55); k.block(WOOD, f, -0.5, f.long + 0.5, 33, 35, -0.3, 0.55); for (let u = 0.4; u < f.long; u += 1.5) k.pane(GLASS, f, u, u + 0.9, 33.6, 34.6, 0.57); });
    const c = plan.reduce((t, p) => [t[0] + p[0] / 4, t[1] + p[1] / 4], [0, 0]); plan.forEach((p, i) => { const q = plan[(i + 1) % 4], o = ([x, y], e, z) => [c[0] + (x - c[0]) * e, c[1] + (y - c[1]) * e, z]; d.roof(LEAD, o(p, 1.13, 35), o(q, 1.13, 35), o(q, 0.72, 36.2), o(p, 0.72, 36.2)); }); k.lid(LEAD, plan.map(([x, y]) => [c[0] + (x - c[0]) * 0.72, c[1] + (y - c[1]) * 0.72]), 36.2);
    tower(BROWN, turned([-61.8, -69.6], 3.4, 3.6, 19), BASE, 39, { w: 0.8, gap: 0.5, h: 0.6, holes: (f, i) => (i < 2 ? slits(f, [[0.5, 16], [0.5, 23], [0.5, 30]], { w: 0.5, cols: 1 }) : []) });
    stack(-67.6, -75.6, 3, 1.4, 36, 38.6, 19); }

  // The low rooms before the clock tower: gables, pointed roofs and a big chimney.
  tower(TAN, [[-65.4, -79], [-62, -92], [-52.6, -89], [-56.7, -83.1], [-58.6, -76.8]], BASE, 20.4, { w: 1.1, holes: (f, i) => (i === 3 || i === 1 ? slits(f, [[0.3, 14], [0.7, 14]], { w: 1.2, tall: 2.6, arch: true, rise: 0.8 }) : []) });
  { const c = [-57.6, -87.8], e = octagon(c, 4.2, 22.5); d.prism(TAN, null, e, 9, 21.6); spire(SLATE, e, c, 21.4, 27.8, 1.1); const b = [-51.2, -86.4], g = octagon(b, 2.4); d.prism(TAN, null, g, 9, 20.4); spire(SLATE, g, b, 20.3, 25.4, 1.15); stack(-62.4, -89.4, 4, 1.8, 20, 28.4); }
  curtain([-63.6, -91.8], [-61.2, -101], 22.2, { m: BROWN, thick: 4.4, belt: false });

  // ---------- The clock tower ----------
  { const c = [-55.8, -105.1], T = 15, q = (w) => turned(c, w, w, T), plan = q(9.4);
    tower(BROWN, plan, BASE, 31, { crest: false, belt: 20.6, holes: (f, i) => slits(f, i === 3 ? [[0.5, 24]] : [[0.35, 14], [0.65, 14], [0.35, 24.6], [0.65, 24.6]], { w: 0.8, tall: 2 }) });
    // The stage with the clocks, between painted figures, under a row of round windows.
    const stage = q(9.9); around(stage).forEach((f) => {
      const u = f.long / 2, bays = [0.5, 0.29, 0.71].map((t) => t * f.long);
      k.wall(BROWN, f, 0, f.long, 31, 39.4, 0, bays.slice(1).map((b) => ({ u0: b - 0.75, u1: b + 0.75, y0: 32, y1: 35.6, deep: 0.5, arch: true, side: TRIM, fill: (h, e) => k.pane(BLUE, f, h.u0, h.u1, h.y0, h.y1, e) })));
      d.band(f, 0, f.long, 30.6, 31.2, 0.25, TRIM); d.band(f, 0, f.long, 36.1, 36.4, 0.12, TRIM); k.row(TRIM, f, 0, f.long, 0.8, 0.4, 38.2, 39.4, 0, 0.6);
      k.hoop(GOLD, f, [u, 34], [[1.25, 0.02], [1.25, 0.2], [1.05, 0.2], [1.05, 0.12]], 24); k.hoop(BLUE, f, [u, 34], [[1.05, 0.13], [0.01, 0.13]], 24);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; k.hoop(GOLD, f, [u + 0.85 * cos(a), 34 + 0.85 * sin(a)], [[0.1, 0.17], [0.01, 0.17]], 6); }
      for (const [a, l] of [[PI / 3, 0.55], [2.5, 0.8]]) s.quad(GOLD, f.at(u - 0.05, 34, 0.2), f.at(u + 0.05, 34, 0.2), f.at(u + cos(a) * l + 0.03, 34 + sin(a) * l, 0.2), f.at(u + cos(a) * l - 0.03, 34 + sin(a) * l, 0.2));
      for (const b of bays.slice(1)) { const [x, y] = f.plan(b, -0.1); d.figure(x, y, 32.1, 2.9, WHITE); }
      for (let i = 0; i < 5; i++) { const w = f.long * (0.16 + 0.17 * i); k.hoop(TRIM, f, [w, 37.3], [[0.62, 0], [0.62, 0.12], [0.44, 0.12], [0.44, 0.03]], 12); k.hoop(GLASS, f, [w, 37.3], [[0.46, 0.03], [0.01, 0.03]], 12); }
    });
    // A skirt of lead, an upper room of painted wood, and the tall roof.
    const ring = (w, z) => q(w).map((p) => [...p, z]), slope = (a, b, m = LEAD) => a.forEach((p, i) => d.roof(m, p, a[(i + 1) % 4], b[(i + 1) % 4], b[i]));
    slope(ring(11.4, 39.4), ring(8.6, 41.2)); slope(ring(8.6, 41.2), ring(6.6, 43.4));
    around(q(6.4)).forEach((f) => { k.pane(SHUTTER, f, 0, f.long, 43, 45.8, 0); for (let i = 0; i < 4; i++) k.pane(GLASS, f, 0.5 + i * 1.45, 1.55 + i * 1.45, 43.9, 45.3, 0.05); });
    slope(ring(7.6, 45.6), ring(4.4, 47.4)); slope(ring(4.4, 47.4), ring(0.3, 51));
    k.turned(GOLD, ...c, [[0.14, 50.7], [0.34, 51.4], [0.08, 51.9], [0.05, 53.2]], 8);
    const t = q(7.4)[3]; tower(BROWN, octagon(t, 1.5), 31, 46, { crest: false }); spire(LEAD, octagon(t, 1.7), t, 45.9, 50.4); k.turned(GOLD, ...t, [[0.08, 50.2], [0.16, 50.7], [0.03, 51.4]], 6); const h = q(6.6)[2]; stack(...h, 2, 1.6, 40, 47.6, T); }

  // ---------- The Animal Wall ----------
  { const line = [[-216, -133.4], [-188.2, -134.2], [-162.7, -133.9], [-150.9, -133.5], [-112.6, -130.4], [-84.4, -127.7], [-72.7, -126.5], [-69, -122.4], [-69.4, -118.4], [-71, -111.8]];
    let far = 4, long = 0;
    line.slice(1).forEach((b, i) => { const a = line[i], f = side(a, b); d.curb(PALE, f, 0, f.long, 11.6, 13.5, -0.3, 0.3); d.curb(TRIM, f, 0, f.long, 13.5, 13.7, -0.42, 0.42);
      for (; far < long + f.long; far += 9.2) { if (i > 5) break; const u = far - long, [x, y] = f.plan(u), t = f.t, p = (o, w, z) => [x + t[0] * o - t[1] * w, y + t[1] * o + t[0] * w, z];
        // A pier with a crouching animal that looks over the wall.
        d.curb(PALE, f, u - 0.75, u + 0.75, 11.6, 14.1, -0.55, 0.55); d.limb(TRIM, p(-0.7, 0, 14.5), p(0.45, 0, 14.75), 0.34, 0.42, 8); d.limb(TRIM, p(0.4, 0, 14.8), p(0.75, -0.25, 15.25), 0.34, 0.26, 7); d.limb(TRIM, p(0.7, -0.2, 15.25), p(1.05, -0.45, 15.15), 0.26, 0.16, 7); for (const w of [-0.28, 0.28]) { d.limb(TRIM, p(0.4, w, 14.6), p(0.95, w, 14.15), 0.15, 0.13, 5); d.limb(TRIM, p(-0.6, w, 14.5), p(-0.35, w * 1.3, 14.15), 0.2, 0.15, 5); } }
      long += f.long; }); }
}

await landmark(castle, {
  id: "cardiff-castle", name: "Cardiff Castle", building: "w1093259587", at: AT, zero: ZERO, turn: 0, hollow: true, source: WALES.url, license: "ODbL-1.0", credit: "Welsh Government, LiDAR 1 m (2020 to 2023), Open Government Licence v3.0",
  // The south gate, from the street to the green.
  ways: [[3.6, 4.6, [28.7, -93.3], [26.6, -85]]],
  replaces: ["r1427689", "r17485246", "r17485247", "r17485248", "r17485249", "r17485250", "w809385316", "w809374612", "w809398965", "w810046741", "w810046742", "w810046747", "w810046756", "w810046763", "w810046764", "w810046765", "w810046766", "w810046767", "w810046771", "w1273567638", "w1273567642", "w1273567661", "w1286567581", "w1286567583", "w99789525"],
  notes: "Drawn in code by site/scripts/art/cardiff-castle.mjs. The mound, the banks and the heights of walls and towers are measured from the laser scan of November 2020, and the outlines come from OpenStreetMap. Windows, statues, animals, colors and the tips of the spires are estimated from photos.",
});

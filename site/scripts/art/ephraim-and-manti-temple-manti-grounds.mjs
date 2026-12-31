// The grounds of the Manti Utah Temple: the lawn on its hill, the loop drive, the stone walls that hold the hill with the long stair between them, terraces, walks, beds, lamps and parking.
// Drives and walks have their lines from OpenStreetMap, beds and paving follow the public domain aerial photo (USDA NAIP), and the walls have their tops from the public 2018 laser scan (USGS 3DEP). Stone, lamps and planting follow the photos listed at the top of ephraim-and-manti-temple-manti.mjs, and these, from Wikimedia Commons:
//   https://commons.wikimedia.org/wiki/File:Manti_Utah_Temple_at_a_Distance.jpg (Itsetsyoufree32, CC BY 4.0)
//   https://commons.wikimedia.org/wiki/File:Flagpole_Placard_Manti_Temple_-_Flagpole.jpg (Itsetsyoufree32, CC BY 4.0)
//   https://commons.wikimedia.org/wiki/File:Road_Leading_Up_to_the_Manti_Utah_Temple.jpg (Itsetsyoufree32, CC BY 4.0)
//   https://commons.wikimedia.org/wiki/File:Northeast_Courtyard_of_the_Manti_Utah_Temple.jpg (Itsetsyoufree32, CC BY 4.0)
// Run ephraim-and-manti-hill.mjs first, because everything here lies on the ground that it makes.
//   node --experimental-strip-types site/scripts/art/ephraim-and-manti-temple-manti-grounds.mjs OUT.glb
import { NORTH_WALL, SOUTH_WALL, SURVEY, behind } from "./ephraim-and-manti-hill.mjs";
import { gon, inside, rect, roll, smooth } from "./temple-kit.mjs";
import { grounds } from "./wasatch-grounds.mjs";

const [out, place = "us/ephraim-and-manti"] = process.argv.slice(2), { PI, cos, hypot, max, min, round, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node --experimental-strip-types site/scripts/art/ephraim-and-manti-temple-manti-grounds.mjs OUT.glb");
// Spots below count from the map's spot for the temple, as in the survey. The model's own middle is the temple's, 26.2 m farther south.
const SOUTH = 26.2, k = grounds(place, [SURVEY.at[0] - SOUTH / 111320, SURVEY.at[1]]), T = ([x, y, ...z]) => [x, y + SOUTH, ...z], R = (list) => list.map(T), G = (x, y) => k.ground(x, y + SOUTH);
// Everything flat is cut along the fine ground's own 2 m squares, so no layer shows through another.
const area = k.area; k.area = (m, ring, h, o = {}) => area(m, ring, h, { cell: 2, ...o });
const LAWN = "lawn #5b6c3b", ASPHALT = "dull #4e5054", WALK = "concrete #d2ccbf", PAVE = "concrete #cdc4b1", LIME = "ashlar #ece5d3", RUBBLE = "ashlar #d9c79c", CAP = "stone #efe8d6", STEP = "concrete #c3c0b8", BLACK = "metal #22262a", SOIL = "dull #4f3d2e";
const BLOOMS = [["planting #c9344d", "planting #f4c534", "planting #f6f1ea"], ["planting #d8548c", "planting #8c5cba", "planting #f6f1ea"], ["planting #e8862f", "planting #c9344d", "planting #f4c534"]];

// ---- The lawns ----
k.area(LAWN, R([[-91.5, -10], [-71, 30], [-51, 49], [32, 157], [44, 157], [36, 108], [28, 78], [11, 60], [-31.4, -11.6], [-34.7, -21], [-35, -28.2], [-33.9, -34.2], [-31, -40], [-26, -46], [-21.4, -49.3], [0, -56.8], [19, -63.6], [25.5, -68.5], [33, -84], [42.4, -104.2], [46, -121], [46, -133], [45, -186], [-92, -186]]), 0.06, { cell: 2 });
k.area(LAWN, R([[36.5, 30], [44, 53], [51, 70], [64, 103], [112, 110], [124, 60], [121, 42], [110, 50], [95, 54], [80, 50], [63, 37], [54, 31.5], [47.5, 29.5]].map(([x, y]) => { const w = behind(NORTH_WALL, [x, y]); return w.far < 3.2 ? [w.spot[0] - w.front[0] * 3.3, w.spot[1] - w.front[1] * 3.3] : [x, y]; })), 0.06, { cell: 2 });
k.area(LAWN, R([[34, -14], [35, 2], [37, 15], [41.5, 17], [41, 5], [38.6, -8], [37.4, -14]]), 0.06, { cell: 2 });

// The lawn runs on beneath the drives, up to the temple's walls and the foot of the north wall.
k.area(LAWN, R([[-31.4, -11.6], [-10, 21], [5, 44], [5, 30], [-2.4, 19], [-2.4, -13], [-21.5, -19], [-21.5, -33], [-13, -39.4], [28, -37], [28, -61], [19, -63.6], [0, -56.8], [-21.4, -49.3], [-26, -46], [-31, -40], [-33.9, -34.2], [-35, -28.2], [-34.7, -21]]), 0.055, { cell: 2 });
k.area(LAWN, R([[20, 25], [33.6, 25], [36.4, 32], [40.2, 44], [44, 56], [49, 69], [55, 84], [62, 102], [50, 106], [36, 108], [28, 78], [20, 60]]), 0.055, { cell: 2 });

// Between the south wall and the path on the hill.
k.area(LAWN, R([[37.2, -38], [38.4, -41.5], [43, -48], [50, -54.5], [58, -59.5], [60.5, -62], [58.6, -67.4], [54.6, -66.4], [46, -65.4], [38.4, -60.4], [37.2, -52]]), 0.07);
// The top of the hill, inside the path that runs around it, and the paving where the path meets the terrace.
k.area(LAWN, R([[45, -36], [49, -43], [58, -52], [70, -57.5], [90, -62], [112, -66.5], [124, -60], [124, 20], [121, 36], [112, 46], [102.4, 49], [94.5, 49.7], [87.3, 48.8], [78.8, 45.6], [71.6, 41.2], [62.4, 33.2], [54.5, 27.6], [49, 25.6], [46, 10], [43.6, -8], [43, -26]]), 0.065);
k.area(PAVE, R([[36.6, 16.4], [42.6, 16.4], [46, 25.4], [42, 28.4], [36.4, 29.6]]), 0.1);
// ---- Drives, parking and walks ----
const LOOP = [[46, -121], [42.4, -104.2], [33, -84], [25.5, -68.5], [19, -63.6], [0, -56.8], [-21.4, -49.3], [-26, -46], [-31, -40], [-33.9, -34.2], [-35, -28.2], [-34.7, -21], [-31.4, -11.6], [-10, 21], [12, 55], [21.3, 71], [26, 81.9], [36, 114], [46, 147]], EAST = [[25.5, -68.5], [50.3, -79], [73.8, -90.2], [120, -109], [157.5, -124.2]], ISLAND = [22, 58];
k.walk(R(smooth(LOOP, 2.5)), 6, { m: ASPHALT, h: 0.1, every: 0 }); k.walk(R(smooth(EAST, 3)), 7, { m: ASPHALT, h: 0.105, every: 0 });
k.area(ASPHALT, R([[8, -56.5], [15.6, -53.5], [16, -50.5], [26, -50.5], [27.5, -61], [36, -65.8], [47, -73], [52, -75], [40, -80], [27, -72], [16, -66]]), 0.115, { cell: 2 }); k.area(ASPHALT, R([[56, -72.5], [120, -99], [118, -106], [52, -79]]), 0.115, { cell: 2 });
k.area(ASPHALT, R([[10, 47], [20, 45.8], [28, 46.5], [33.2, 53], [34.6, 63], [30, 73], [21, 74], [9, 56]]), 0.115, { cell: 2 });
k.bays(R([[58, -78.5], [116, -102.4]]), 0.1, { seed: 5, full: 0.35, h: 0.16, stops: false }); for (const [x, y, t, c, big] of [[17.8, -54, 82, "#f0f1f0", true], [21.4, -54, 82, "#9da3a7", false], [30, -69.5, 20, "#23272b", false], [35.4, 82, 72, "#f0f1f0", true], [33.2, 74.5, 72, "#5b6066", false]]) k.car(...T([x, y]), t, c, big);
// A low stone curb holds the outer side of the loop.
{ const [l, r] = k.ribbon(R(smooth(LOOP.slice(4, 14), 2)), 7.2); for (const side of [l, r]) if (hypot(side[20][0] - 3, side[20][1]) > hypot((side === l ? r : l)[20][0] - 3, (side === l ? r : l)[20][1])) k.hold(side, (x, y) => k.ground(x, y) + 0.42, { m: RUBBLE, cap: CAP, thick: 0.4, every: 2.5 }); else k.curb(side.slice(14), {}); }
for (const [w, wide] of [[[[-6, -41.5], [-6, -52]], 3.6], [[[27.2, -37.6], [27.1, -60]], 1.7], [[[0.5, -47.4], [8, -48], [15.4, -50.2]], 1.3], [[[-8, -42.6], [-16, -41], [-22.4, -35], [-24.6, -29], [-24.6, -20], [-20, -14.5], [-14.5, -10.5]], 1.9], [[[38, 99.7], [31.6, 68]], 1.6], [[[34.8, 30.5], [42, 29], [48.3, 27.4], [54.5, 29.5], [62.4, 35.1], [71.6, 43.2], [78.8, 47.5], [87.3, 50.6], [94.5, 51.5], [102.4, 50.8], [111.4, 47.3]], 2], [[[48, 27], [43.6, 8], [39.4, -14.3], [38.8, -22.9], [39, -33], [40.8, -37.6], [44.2, -43.5], [49.2, -47.7], [56.5, -52.3], [66.3, -57.7]], 3.4]]) { const l = w.length > 3 ? smooth(w, 2) : w; k.walk(R(l), wide, { m: WALK, h: 0.15, every: 1.9 }); }
// Flat stones at the foot of the east tower.
k.area(PAVE, R([[19.8, -37.4], [26.3, -37.4], [26.3, -46.4], [20.4, -46.4]]), 0.14, { cell: 2 }); for (let i = 0; i < 46; i++) { const [x, y] = [20.8 + roll(i) * 4.9, -45.6 + roll(i * 3) * 7.6]; k.area(["concrete #d9c39a", "concrete #e6dcc6", "concrete #c9b58e"][i % 3], R(gon(x, y, 0.42 + 0.25 * roll(i * 7), 6, roll(i * 5) * 60)), 0.165 + (i % 4) * 0.004); }

// ---- The stone walls that hold the hill ----

/** Courses of rough stones on a wall's face. */
function stones(wall, tint, seed) {
  for (let i = 0; i + 1 < wall.length; i++) { const [a, b] = [wall[i], wall[i + 1]], L = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [d[1], -d[0]]; for (let j = 0; j < L * 7; j++) { const t = roll(seed + i * 31 + j * 3.1) * (L - 1), q = [a[0] + d[0] * t, a[1] + d[1] * t], top = a[2] + ((b[2] - a[2]) * t) / L - 0.5, g = G(q[0] + n[0] * 1.6, q[1] + n[1] * 1.6), z = g + 0.1 + roll(j * 7 + i + seed) * (top - g - 0.6); if (z + 0.4 > top || top - g < 1) continue; const w = 0.4 + 0.6 * roll(j + seed), h = 0.22 + 0.16 * roll(j * 5), p = (u, v) => T([q[0] + d[0] * u + n[0] * 0.43, q[1] + d[1] * u + n[1] * 0.43, v]); k.quad(tint[j % tint.length], p(0, z), p(w, z), p(w, z + h), p(0, z + h)); } }
}
const topOf = (wall) => (x, y) => behind(wall, [x, y - SOUTH]).top;
for (const [wall, m, teeth, tint] of [[SOUTH_WALL, LIME, true, ["ashlar #f2ecdd", "ashlar #e5dcc6", "ashlar #e9e3d3"]], [NORTH_WALL, RUBBLE, false, ["ashlar #c9b27e", "ashlar #e4d7b5", "ashlar #bfae88", "ashlar #d5c195"]]]) {
  k.hold(R(wall.map(([x, y]) => [x, y])), topOf(wall), { m, cap: teeth ? CAP : "stone #dccfae", thick: 0.8, every: 2.4, deep: 2.5 }); stones(wall, tint, teeth ? 5 : 9);
  // The strip of lawn behind the top, where the map's own ground stays low.
  for (let i = 0; i + 1 < wall.length; i++) { const [a, b] = [wall[i], wall[i + 1]], L = hypot(b[0] - a[0], b[1] - a[1]), parts = max(1, round(L / 1.5)); for (let j = 0; j < parts; j++) { const P = (t, back) => { const [x, y, z] = a.map((v, q) => v + (b[q] - v) * t), n0 = normal(wall, i, t), s = [x - n0[0] * back, y - n0[1] * back]; return T([...s, back < 1 ? min(z - 0.35, G(x - n0[0] * 4.6, y - n0[1] * 4.6) + 0.1) : min(z + 0.5, G(...s) + 0.07)]); }, [f, e] = [j / parts, (j + 1) / parts]; const v = [P(f, 0.3), P(f, 4.4), P(e, 4.4), P(e, 0.3)], up = (v[1][0] - v[0][0]) * (v[2][1] - v[0][1]) - (v[1][1] - v[0][1]) * (v[2][0] - v[0][0]) > 0; k.quad(LAWN, ...(up ? v : v.reverse())); } }
  if (teeth) k.spots(R(wall.map(([x, y]) => [x, y])), 1.75, 0.6).forEach(([x, y, turn]) => { const z = topOf(wall)(x, y); k.prism(LIME, rect(x, y, 0.95, 0.72, turn), z - 0.1, z + 0.62, { base: true }); k.prism(CAP, rect(x, y, 1.05, 0.84, turn), z + 0.62, z + 0.78, { base: true }); });
  // An iron rail along the top.
  else k.along(R(wall.map(([x, y]) => [x, y])), 2.4, (a, b) => { const [p, q] = [a, b].map((s) => [...s, topOf(wall)(...s)]), up = (s, h) => [s[0], s[1], s[2] + h]; k.bar(BLACK, up(p, 0), up(p, 1.25), 0.06); for (const h of [0.2, 1.2]) k.bar(BLACK, up(p, h), up(q, h), 0.045); for (let i = 1; i < 12; i++) { const s = p.map((v, j) => v + ((q[j] - v) * i) / 12); k.bar(BLACK, up(s, 0.2), up(s, 1.2), 0.025); } });
}
function normal(wall, i, t) { const n = (j) => { const [a, b] = [wall[max(0, min(wall.length - 2, j))], wall[max(0, min(wall.length - 2, j)) + 1]], L = hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; }, m = (a, b) => { const v = [a[0] + b[0], a[1] + b[1]], l = hypot(...v); return [v[0] / l, v[1] / l]; }, [p, q] = [m(n(i - 1), n(i)), m(n(i), n(i + 1))]; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }

// The long stair from the drive to the terrace behind the temple, between the outer wall and a lower one.
k.stairs(T([30.5, -57.6]), T([30.5, -36.6]), 3.7, { m: STEP, from: 0.15, to: 12.05 });
{ const top = (y) => { const L = [[-57.6, 2.3], [-54, 3.6], [-50, 5.5], [-46, 7.1], [-42, 8.9], [-38, 11.2], [-36.8, 12.6]]; for (let i = 0; i + 1 < L.length; i++) if (y <= L[i + 1][0]) return L[i][1] + ((L[i + 1][1] - L[i][1]) * (y - L[i][0])) / (L[i + 1][0] - L[i][0]); return 12.6; };
  const inner = [[28.35, -36.9], [28.35, -46], [28.35, -57.6]]; k.hold(R(inner), (x, y) => top(y - SOUTH), { m: LIME, cap: CAP, thick: 0.6, every: 2, deep: 1 }); for (let y = -56.5; y < -38; y += 2.1) k.prism(LIME, rect(...T([28.35, y]), 0.62, 0.9), top(y) - 0.2, top(y) + 0.5, { base: true });
  for (const x of [28.4, 32.2]) k.bar(BLACK, T([x, -57.4, 1.1 + (x < 30 ? 1.4 : 0)]), T([x, -37, 13]), 0.06);
  // Its gate: two posts with rounded caps and iron bars.
  for (const x of [28.35, 32.3]) { const [a, b] = T([x, -58.3]); k.prism(LIME, rect(a, b, 0.95, 0.95), -1, 2.1); k.prism(CAP, rect(a, b, 1.1, 1.1), 2.1, 2.25, { base: true }); k.lathe(CAP, a, b, [[0.52, 2.25], [0.45, 2.5], [0.25, 2.68], [0.02, 2.75]], 12); }
  for (let i = 0; i < 9; i++) { const x = 28.95 + i * 0.14; k.bar(BLACK, T([x, -58.3 - i * 0.12, 0.2]), T([x, -58.3 - i * 0.12, 2.1 - i * 0.07]), 0.035); } for (const z of [0.35, 1.3]) k.bar(BLACK, T([28.85, -58.2, z]), T([30.1, -59.3, z]), 0.05);
  k.steps(STEP, ...T([30.4, -58.4]), 3.4, 3, -90, { rise: 0.15, run: 0.4, low: -0.45 }); }

// ---- The terrace behind the temple, with the steps to its two east doors ----
{ const LEVEL = 12.02; k.area(PAVE, R([[28.3, -36.6], [38.2, -37.5], [38, -28], [37.6, -14], [28.3, -13.6]]), 0.03, { cell: 2, level: () => LEVEL });
  for (const y of [-18.35, -34.05]) { k.stairs(T([33.4, y]), T([29.6, y]), 1.7, { m: STEP, from: LEVEL + 0.1, to: 14.85 }); k.prism(STEP, rect(...T([28.9, y]), 1.5, 1.7), 10, 14.87); for (const s of [-1, 1]) { const q = (x, z) => T([x, y + s * 1.05, z]); k.hold(R([[28.3, y + s * 1.05], [29.8, y + s * 1.05], [33.5, y + s * 1.05]]), (x) => (x < 29.8 ? 15.2 : 15.2 - ((x - 29.8) / 3.7) * 2.8), { m: LIME, cap: CAP, thick: 0.3, every: 3 }); k.bar(BLACK, q(28.4, 15.9), q(29.8, 15.9), 0.05); k.bar(BLACK, q(29.8, 15.9), q(33.4, 13.1), 0.05); } } }

// ---- The west door, the north terrace and the court before the front hall ----
k.stairs(T([-30.8, -26.2]), T([-26, -26.2]), 3.2, { m: STEP, to: 0.05, rail: BLACK }); k.prism(PAVE, rect(...T([-24, -26.2]), 4.2, 5), -1.5, 0.2);
k.prism(RUBBLE, rect(...T([-8, -2]), 10.6, 11), -3, 0.28); k.prism(CAP, rect(...T([-8, -2]), 10.9, 11.3), 0.28, 0.42); for (const [a, b] of [[[-13.2, -7.4], [-13.2, 3.4]], [[-13.2, 3.4], [-2.9, 3.4]]]) { const L = hypot(b[0] - a[0], b[1] - a[1]); for (let i = 0; i <= 8; i++) { const s = [a[0] + ((b[0] - a[0]) * i) / 8, a[1] + ((b[1] - a[1]) * i) / 8]; k.bar(BLACK, T([...s, 0.4]), T([...s, 1.4]), 0.05); } for (const z of [0.9, 1.4]) k.bar(BLACK, T([...a, z]), T([...b, z]), 0.05); void L; }
{ const [x0, x1, y0, y1] = [6.4, 18.6, 36.2, 41.4]; k.prism(RUBBLE, R([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]), -4, -0.16); k.prism(PAVE, R([[x0 - 0.15, y0], [x1 + 0.15, y0], [x1 + 0.15, y1 + 0.15], [x0 - 0.15, y1 + 0.15]]), -0.16, 0);
  k.stairs(T([12.5, 44.8]), T([12.5, 41.5]), 5, { m: STEP, to: -0.02, rail: BLACK }); for (const [a, b] of [[[x0, y1], [9.8, y1]], [[15.2, y1], [x1, y1]], [[x0, y0 + 0.4], [x0, y1]], [[x1, y0 + 0.4], [x1, y1]]]) { for (let i = 0; i <= 3; i++) { const s = [a[0] + ((b[0] - a[0]) * i) / 3, a[1] + ((b[1] - a[1]) * i) / 3]; k.bar(BLACK, T([...s, 0]), T([...s, 1.05]), 0.05); } for (const z of [0.5, 1.05]) k.bar(BLACK, T([...a, z]), T([...b, z]), 0.05); }
  for (const x of [8.4, 16.6]) { const [a, b] = T([x, 37.6]); k.lathe("stone #cfc6b4", a, b, [[0.3, 0], [0.45, 0.6], [0.52, 0.64], [0.52, 0.72], [0.4, 0.72]], 14); k.bush(a, b, 0.5, 0.75, "planting #2f5a30", { z: 0.62 }); } }
k.area(PAVE, R([[5, 44.6], [21, 44.6], [27, 42], [32.5, 36], [34, 37], [30.4, 46], [20, 46.6], [9.4, 47.6]]), 0.13, { cell: 2 });
{ const bed = [[20.6, 35.2], [20.6, 28.4], [32.4, 27.6], [33.6, 31], [30.4, 36], [26, 40], [20.6, 41]]; k.cover(R(bed), { m: ["planting #55713c", "planting #7d8a5a", "planting #8e7f9c", "planting #a48a55"], step: 1, high: 0.45, soil: SOIL, h: 0.12 }); for (const [line, up] of [[[[20.4, 41.4], [26.3, 40.4], [31, 36.2], [34, 31]], 0.55], [[[20.4, 35.4], [25, 34.8], [29.4, 32.4], [32.4, 28.4]], 1.05]]) k.hold(R(smooth(line, 1.5)), (x, y) => k.ground(x, y) + up, { m: RUBBLE, cap: CAP, thick: 0.45, every: 1.6 }); }
for (const [x, y] of [[7, 46.4], [11, 46.2], [15, 46], [19, 45.7], [24, 44.6], [28.6, 42.6]]) k.post(BLACK, ...T([x, y]), [[0.2, -0.1], [0.2, 0.32], [0.12, 0.36], [0.12, 0.95], [0.16, 0.99], [0.16, 1.06], [0.1, 1.16], [0.02, 1.26]], 10);
// The round island in the turning circle.
k.area(LAWN, R(gon(...ISLAND, 5.4, 24)), 0.2); k.curb(R([...gon(...ISLAND, 5.4, 24), gon(...ISLAND, 5.4, 24)[0]]), {}); k.flowers(R(gon(...ISLAND, 2.6, 16)), { colors: BLOOMS[0], step: 0.55 });

// ---- Beds, shrubs and lawn along the south and west sides ----
k.flowers(R([[-2.6, -42], [10, -42.2], [18.4, -42.2], [19.2, -43.8], [18.4, -46], [8, -45.4], [-1.6, -44]]), { colors: BLOOMS[0], step: 0.6, high: 0.4, edge: CAP });
k.area(LAWN, R([[1.6, -48.7], [8, -49.2], [14.6, -51.2], [15, -53], [12.6, -54.8], [8, -55], [2.4, -53]]), 0.12); k.area(LAWN, R([[-2, -44.8], [8, -46], [19.6, -46.8], [26, -46.8], [26, -50], [16.2, -49.6], [8, -47.2], [-2, -46.6]]), 0.1);
for (const r of [[[-29.6, -28.6], [-26, -28.6], [-24.2, -35.8], [-17, -42.4], [-8.4, -44.2], [-8.4, -51], [-20, -46.6], [-25.4, -42], [-29, -36]], [[-29.8, -23.8], [-26, -23.8], [-26, -19.4], [-21, -13.2], [-16.4, -10], [-14.6, -4], [-21, -7], [-27.6, -16]]]) {
  k.area(SOIL, R(r), 0.12, { cell: 2 }); const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); let i = 0; for (let x = min(...xs); x < max(...xs); x += 1.35) for (let y = min(...ys) + (i++ % 2) * 0.7; y < max(...ys); y += 1.35) { const q = [x + (roll(x + y * 3) - 0.5) * 0.6, y + (roll(y + x * 5) - 0.5) * 0.6]; if (inside(q, r) && inside([q[0] + 0.6, q[1]], r) && inside([q[0] - 0.6, q[1]], r)) k.bush(...T(q), 0.45 + 0.25 * roll(x * 3), 0.55 + 0.4 * roll(y * 3), ["planting #4f7238", "planting #8a4d3a", "planting #6b8a45", "planting #b0632f", "planting #3f6136"][Math.floor(roll(x * 9 + y) * 5)], { sides: 10, rings: 5 }); } }
k.flowers(R([[-23.6, -33.4], [-20.6, -37], [-16.4, -40], [-17.2, -41], [-21.6, -37.8], [-24.6, -34]]), { colors: BLOOMS[1], step: 0.55, edge: CAP });
for (const x of [-10.6, 2.8, 7.2, 11.8, 16.2]) k.cone(...T([x, -40.9]), 0.4, 1.7, "planting #35563a"); for (const [x, y] of [[-18.5, -43.4], [-27.4, -32.5], [-24, -14.6], [14, -52.6]]) k.small(...T([x, y]), 3.8, 1.5, "planting #8f6a35");
for (let i = 0; i < 14; i++) { const [x, y] = [20.4 + roll(i * 3) * 6, -47.4 + (roll(i * 5) - 0.5) * 1]; k.bush(...T([x, y]), 0.4, 0.5, "planting #4f7238", { sides: 9, rings: 4 }); } for (const [x, y, r] of [[21.6, -38.4, 0.6], [24.9, -38.3, 0.75], [23.4, -46, 0.5]]) k.bush(...T([x, y]), r, r * 0.9, "stone #d8c9a4", { sides: 6, rings: 2 });

// ---- The pole on the west edge, lamps, lights and benches ----
{ const [x, y] = T([-4.2, 37.4]), g = k.ground(x, y); k.area(PAVE, gon(x, y, 2, 12), 0.12); k.post("metal #e6e8e8", x, y, [[0.13, 0], [0.12, 4], [0.07, 12.4]], 12); k.lathe("gold #e0ab3a", x, y, [[0.02, g + 12.4], [0.15, g + 12.5], [0.15, g + 12.65], [0.02, g + 12.78]], 10); k.prism(CAP, rect(x + 0.6, y - 0.5, 0.6, 0.5, 40), g - 0.2, g + 0.75); k.prism("metal #4a4f55", rect(x + 0.6, y - 0.5, 0.5, 0.4, 40), g + 0.75, g + 0.79, { base: true }); }
{ const [l, r] = k.ribbon(R(smooth(LOOP, 2.5)), 8.6); for (const [side, first] of [[l, 8], [r, 22]]) k.spots(side, 28, first).forEach(([x, y]) => { const p = [x, y - SOUTH]; if (hypot(p[0] - ISLAND[0], p[1] - ISLAND[1]) < 16 || (p[0] > 4 && p[1] > -72 && p[1] < 46) || p[0] > 48) return; k.lamp(x, y, { tall: 4.2, iron: BLACK }); }); }
for (const [x, y] of [[-3.2, -47], [-9, -41.6], [25.6, -49.6], [21.6, 42.4], [29, 38.6], [40.8, -19], [40.8, -4], [43.6, 12]]) k.lamp(...T([x, y]), { tall: 3.6, iron: BLACK });
for (const [x, y, turn] of [[-1, -58.8, 70], [-38.6, -36, 10], [-22, 18, -30]]) { const [a, b] = T([x, y]), g = k.ground(a, b); k.post("concrete #b9b4a8", a, b, [[0.35, -0.2], [0.35, 0.5]], 10); k.post("dull #4b3a30", a, b, [[0.11, 0.5], [0.09, 5.4]], 8); for (const s of [-0.7, 0, 0.7]) { const t = (turn * PI) / 180, c = [a + cos(t) * s, b + sin(t) * s]; k.bar("dull #4b3a30", [a, b, g + 5.3], [...c, g + 5.3], 0.06); k.prism("metal #6d6f70", rect(...c, 0.5, 0.36, turn), g + 5.3, g + 5.75, { base: true }); } }
for (const [x, y, t] of [[4, -47, 180], [11, -47.9, 186], [33, -24, 90], [33, -29, 90], [30, 45, 210]]) k.bench(...T([x, y]), t, { wood: "paint #6d5846" });
k.save(out);

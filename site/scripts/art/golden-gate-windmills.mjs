// The two windmills at the west end of Golden Gate Park: the Dutch Windmill (1903), round and shingled, and the Murphy Windmill (1908), with eight sides and white sails.
//   node site/scripts/art/golden-gate-windmills.mjs examples/ocean-beach/map
// Where they stand, the width of each tower at every height, the galleries, the caps, the fantails, and the place, slant and direction of all eight sails: the 2023 laser scan of the US Geological Survey (CA_SanFrancisco_1_B23).
// The struts, windows, doors, bars and colors: openly licensed photos on Wikimedia Commons, named in examples/ocean-beach/map/SOURCES.md.
// Points are [east, north, up] in meters from the middle of the tower on the ground.
import { kit, put } from "./nottingham-kit.mjs";

const { PI, abs, ceil, cos, hypot, sin, tan } = Math, mix = (a, b, t) => a + (b - a) * t, rad = (d) => (d * PI) / 180;

function mill() {
  const k = kit(), { s } = k, up = ([e, n, y]) => [e, y, -n];
  const bar = (m, a, b, w = 0.1, h = w) => {
    const d = b.map((v, i) => v - a[i]), l = hypot(...d), e = d.map((v) => v / l), z = abs(e[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], unit = (p) => p.map((v) => v / hypot(...p)), x = unit(cross(z, e)), y = cross(e, x);
    const at = (p, i, j) => up(p.map((v, n) => v + (x[n] * i * w) / 2 + (y[n] * j * h) / 2)), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    C.forEach((c, i) => { const n = C[(i + 1) % 4]; s.quad(m, at(a, ...c), at(a, ...n), at(b, ...n), at(b, ...c)); });
    s.quad(m, ...C.map((c) => at(b, ...c))); s.quad(m, ...[...C].reverse().map((c) => at(a, ...c)));
  };
  /** A thin board seen from both sides. */
  const board = (m, ...p) => { const q = p.map(up); s.quad(m, ...q); s.quad(m, ...[...q].reverse()); };
  /** A spot on a circle around the tower. */
  const ring = (degrees, r, y) => [r * cos(rad(degrees)), r * sin(rad(degrees)), y];
  /** The wall on one side: `r(y)` is how far it stands from the middle. */
  const wall = (degrees, r, y0) => { const c = cos(rad(degrees)), n = sin(rad(degrees)), slope = r(y0 + 1) - r(y0); return { at: (u, y, d = 0) => { const q = r(y0) + (y - y0) * slope + d; return [q * c - u * n, y, -(q * n + u * c)]; } }; };
  /** A small window with a frame. */
  const window = (degrees, r, y, w, h, frame, glass, bars = true) => {
    const f = wall(degrees, r, y);
    k.block(frame, f, -w / 2 - 0.12, w / 2 + 0.12, y - 0.14, y + h + 0.12, -0.3, 0.07); k.pane(glass, f, -w / 2, w / 2, y, y + h, 0.09);
    if (bars) { k.pane(frame, f, -0.025, 0.025, y, y + h, 0.11); k.pane(frame, f, -w / 2, w / 2, y + h / 2 - 0.03, y + h / 2 + 0.03, 0.11); }
  };
  /** The gallery around the tower: a floor on struts, and a railing. */
  const gallery = ({ n, R, y, inner, rail, wood, floor, posts, foot, low, thick, turn = 0, beams }) => {
    const step = 360 / n, p = (i, r, h) => ring(turn + i * step, r, h);
    for (let i = 0; i < n; i++) {
      board(floor, p(i, inner, y), p(i, R, y), p(i + 1, R, y), p(i + 1, inner, y)); board(wood, p(i, inner, y - 0.25), p(i, R, y - 0.25), p(i + 1, R, y - 0.25), p(i + 1, inner, y - 0.25));
      bar(wood, p(i, R, y - 0.18), p(i + 1, R, y - 0.18), 0.16, 0.42);
      for (const h of [0.96, 0.5]) bar(rail, p(i, R - 0.06, y + h), p(i + 1, R - 0.06, y + h), h > 0.9 ? 0.12 : 0.07);
      for (let j = 0; j < posts; j++) { const a = p(i, R - 0.06, y), b = p(i + 1, R - 0.06, y), q = a.map((v, z) => mix(v, b[z], j / posts)); bar(rail, q, [q[0], q[1], y + 0.96], 0.1); }
    }
    for (let i = 0; i < beams; i++) { const a = turn + (i * 360) / beams; bar(wood, ring(a, foot, low), ring(a, R * 0.8, y - 0.4), thick); bar(wood, ring(a, foot - 0.4, y - 0.42), ring(a, R - 0.1, y - 0.42), thick, 0.35); }
  };
  /** What turns with the wind: `t` meters toward the sails, `l` to their left, `y` up. */
  const facing = (degrees) => { const c = cos(rad(degrees)), n = sin(rad(degrees)); return (t, l, y) => [t * c - l * n, t * n + l * c, y]; };
  /** Four sails on a shaft that tips up. `side` is 1 when the bars stand counterclockwise of the beam, seen from the front. */
  const sails = (to, { hub, tip, first, R, from, wide, side, beam, bars, wood, edge, solid }) => {
    bar(wood, to(1, 0, hub[1] - (hub[0] - 1) * tip), to(hub[0] + 0.5, 0, hub[1] + 0.5 * tip), 0.6);
    for (let q = 0; q < 4; q++) {
      const a = rad(first + q * 90), at = (r, o, d = 0) => { const v = r * cos(a) - o * sin(a), h = r * sin(a) + o * cos(a); return to(hub[0] + d - h * tip, v, hub[1] + h); };
      // The bars lean 20 degrees near the shaft and 5 at the tip.
      const back = (r, o) => at(r, o * side, -abs(o) * tan(rad(mix(20, 5, (r - from) / (R - from))))), n = ceil((R - from) / 0.42);
      bar(beam, at(0, 0, 0.1), at(R * 0.55, 0, 0.1), 0.36, 0.36); bar(beam, at(R * 0.55, 0, 0.08), at(R, 0, 0.06), 0.26, 0.26);
      for (let i = 0; i <= n; i++) bar(bars, back(mix(from, R - 0.1, i / n), 0), back(mix(from, R - 0.1, i / n), wide), 0.07);
      for (let j = 1; j <= 5; j++) for (let i = 0; i < 6; i++) bar(bars, back(mix(from, R - 0.1, i / 6), (wide * j) / 5), back(mix(from, R - 0.1, (i + 1) / 6), (wide * j) / 5), 0.06);
      // The boards along the front edge.
      const m = ceil((R - from) / 1.3), lead = (r, o, d) => at(r, -o * side, d);
      for (let i = 0; i < m; i++) { const [r0, r1] = [mix(from, R, i / m), mix(from, R, (i + 1) / m) - 0.05]; board(edge, lead(r0, 0.1, 0.12), lead(r1, 0.1, 0.12), lead(r1, solid, 0.26), lead(r0, solid, 0.26)); }
    }
  };
  /** The fantail: a small wheel across the wind on a deck behind the cap. */
  const fantail = (to, { back, end, deck, wide, middle, r, blades, wood, frame }) => {
    board(frame, to(-back, -wide, deck), to(-back, wide, deck), to(-end, wide, deck), to(-end, -wide, deck));
    bar(frame, to(-end, -wide, deck), to(-end, wide, deck), 0.2);
    for (const l of [-wide, wide]) {
      bar(frame, to(-back, l, deck - 0.1), to(-end, l, deck - 0.1), 0.22, 0.3); bar(frame, to(-back + 0.6, l, deck - 1.1), to(-end + 0.6, l, deck - 0.2), 0.18);
      for (const h of [0.55, 1.05]) bar(frame, to(-back, l, deck + h), to(-end, l, deck + h), 0.08);
      for (let i = 1; i <= 3; i++) bar(frame, to(-mix(back, end, i / 3), l, deck), to(-mix(back, end, i / 3), l, deck + 1.05), 0.1);
      const [t, y] = middle; bar(frame, to(-t + 0.9, l * 0.8, deck), to(-t, l * 0.3, y), 0.16); bar(frame, to(-t - 0.6, l * 0.8, deck), to(-t, l * 0.3, y), 0.16); bar(frame, to(-back + 0.4, l * 0.8, deck + 1.6), to(-t, l * 0.3, y), 0.12);
    }
    const [t, y] = middle, at = (q, o, d) => (a) => to(-t + q * cos(a) - o * sin(a), d, y + q * sin(a) + o * cos(a));
    bar(frame, to(-t, -wide * 0.4, y), to(-t, wide * 0.4, y), 0.2);
    for (let i = 0; i < blades; i++) { const a = (i * 2 * PI) / blades, half = (PI * r) / blades; board(wood, at(r * 0.42, -half * 0.36, -0.12)(a), at(r, -half * 0.8, -0.16)(a), at(r, half * 0.8, 0.16)(a), at(r * 0.42, half * 0.36, 0.12)(a)); bar(frame, at(0.05, 0, 0)(a), at(r * 0.95, 0, 0)(a), 0.05); }
  };
  /** Rows of wooden shingles, each patch a slightly different shade. `spot(i, y)` is a point on the wall. */
  const shingles = (tones, spot, n, y0, y1, tall) => {
    const rows = Math.round((y1 - y0) / tall), y = (j) => mix(y0, y1, j / rows);
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) s.quad(tones[(i * 7 + j * 11 + ((i * j) % 5) + ((i * i + j * 3) % 7)) % tones.length], up(spot(i, y(j))), up(spot(i + 1, y(j))), up(spot(i + 1, y(j + 1))), up(spot(i, y(j + 1))));
  };
  return { ...k, up, shingles, bar, board, ring, wall, window, gallery, facing, sails, fantail };
}

const line = (y0, r0, y1, r1) => (y) => mix(r0, r1, (y - y0) / (y1 - y0));

function dutch() {
  const k = mill(), { s } = k, SHINGLES = ["paint #6b6157", "paint #665d53", "paint #71675c", "paint #625950", "paint #766b60"], BASE = "concrete #957c66", WOOD = "paint #4b4138", GREY = "paint #8b8478", DARK = "paint #37322d", GLASS = "glass #2f3538", PALE = "paint #b9b0a0";
  const base = line(0, 5.15, 7.9, 4.6), tower = line(8, 4.45, 21.6, 3.2);
  k.turned(BASE, 0, 0, [[base(-1.5), -1.5], [base(4), 4], [base(7.9), 7.9]], 40);
  k.shingles(SHINGLES, (i, y) => k.ring(i * 5, tower(y), y), 72, 8, 21.6, 0.22);
  // The arched door faces south and small windows climb the wall.
  { const f = k.wall(-90, base, 0), arch = Array.from({ length: 13 }, (_, i) => [1.15 * cos((i * PI) / 12), 2.5 + 1.15 * sin((i * PI) / 12)]); const fill = (m, d, g) => { const p = [[1.15 + g, 0], ...arch.map(([u, y]) => [u * (1 + g / 1.15), y + (y > 2.5 ? g * (y - 2.5) / 1.15 : 0)]), [-1.15 - g, 0]]; for (let i = 0; i + 1 < p.length; i++) s.quad(m, f.at(p[i][0], p[i][1], d), f.at(p[i + 1][0], p[i + 1][1], d), f.at(0, 1, d), f.at(0, 1, d)); s.tri(m, f.at(-1.15 - g, 0, d), f.at(1.15 + g, 0, d), f.at(0, 1, d)); }; fill(PALE, 0.06, 0.28); fill(DARK, 0.1, 0); }
  for (const [turn, list] of [[-90, [11, 15.2]], [180, [13, 17.2]], [0, [10.2, 14.6]], [90, [11, 15.2]]]) for (const y of list) k.window(turn, tower, y, 0.45, 0.95, PALE, GLASS, false);
  for (const turn of [-150, -30, 30, 150]) k.window(turn, base, 2.4, 0.5, 1, PALE, GLASS, false);
  k.gallery({ n: 32, R: 9.15, y: 8.1, inner: 4.2, rail: GREY, wood: WOOD, floor: GREY, posts: 1, foot: 4.85, low: 4.6, thick: 0.24, beams: 16 });
  // The cap is a copper dome in diamonds, weathered to grey and brown.
  k.turned(DARK, 0, 0, [[3.1, 21.5], [4.3, 21.95], [4.45, 22.05], [4.45, 22.5], [4.2, 22.6]], 40);
  const DOME = [[4.22, 22.6], [4.16, 23.1], [3.98, 23.65], [3.72, 24.15], [3.36, 24.6], [2.9, 25], [2.35, 25.34], [1.72, 25.6], [1, 25.8], [0.05, 25.9]], n = 28, TONES = ["paint #a39c8c", "paint #979284", "paint #a89a86", "paint #90928a"];
  const spot = (i, j) => k.up(k.ring((i * 360) / n, ...DOME[j]));
  for (let j = 0; j + 1 < DOME.length; j++) for (let i = 0; i < n; i++) {
    const o = j % 2 ? 0.5 : 0, m = TONES[(i * 7 + j * 5 + ((i * j) % 3)) % 4];
    s.tri(m, spot(i + o, j), spot(i + 1 + o, j), spot(i + 0.5 + o, j + 1)); s.tri(TONES[(i * 3 + j * 7 + 2) % 4], spot(i + 0.5 + o, j + 1), spot(i + 1 + o, j), spot(i + 1.5 + o, j + 1));
  }
  const to = k.facing(184.1);
  k.sails(to, { hub: [3.77, 23.9], tip: 0.166, first: 7.6, R: 15.55, from: 2.3, wide: 2.2, side: -1, beam: WOOD, bars: "paint #57504a", wood: DARK, edge: "paint #5d5349", solid: 0.72 });
  k.fantail(to, { back: 3.6, end: 7.6, deck: 22.6, wide: 1.3, middle: [6.95, 25.75], r: 1.72, blades: 18, wood: "paint #6e655a", frame: "paint #7d7568" });
  return k.save();
}

function murphy() {
  const k = mill(), { s } = k, SHINGLES = ["paint #696c70", "paint #64676c", "paint #6e7175", "paint #666a6e"], BASE = "concrete #8f715d", BAND = "concrete #a99784", WHITE = "paint #ebe9e2", BROWN = "paint #6a3f2f", LATH = "paint #5a4f47", GLASS = "glass #33404a", IRON = "paint #3f4245", COPPER = "paint #82918a";
  // The corners stand this much farther out than the walls between them.
  const C = 1 / cos(PI / 8), base = line(0, 6.05, 7.5, 5.2), tower = line(8, 4.95, 23.4, 3.35), steps = (m, list) => k.turned(m, 0, 0, list.map(([r, y]) => [r * C, y]), 8), side = (i) => 22.5 + i * 45;
  steps(BASE, [[base(-1.5), -1.5], [base(3.4), 3.4], [base(6.9), 6.9]]); steps(BAND, [[base(6.9) + 0.1, 6.9], [base(7.5) + 0.1, 7.9], [4.9, 7.95]]);
  k.shingles(SHINGLES, (i, y) => { const a = k.ring(Math.floor(i / 8) * 45, tower(y) * C, y), b = k.ring(Math.floor(i / 8 + 1) * 45, tower(y) * C, y); return a.map((v, z) => mix(v, b[z], (i % 8) / 8)); }, 64, 8, 23.4, 0.22);
  for (let i = 0; i < 8; i++) {
    k.window(side(i), base, 5.1, 0.55, 1.15, BAND, GLASS, false); if (i !== 7) k.window(side(i), base, 1.1, 0.6, 1.5, BAND, GLASS, false);
    for (const y of i % 2 ? [14.2] : [8.9, 19.6]) k.window(side(i), tower, y, 0.75, 1.35, WHITE, GLASS);
  }
  // The entrance: two white doors in a frame of granite.
  { const f = k.wall(side(7), base, 0), STONE = "stone #b9ac9b"; k.block(STONE, f, -1.45, 1.45, 0, 3.6, -0.3, 0.12); for (const u of [-1, 1]) { k.pane(WHITE, f, u > 0 ? 0.02 : -0.95, u > 0 ? 0.95 : -0.02, 0, 2.75, 0.16); for (const [a, b] of [[0.35, 1.05], [1.35, 2.5]]) k.pane("paint #dcd9cf", f, u * 0.48 - 0.3, u * 0.48 + 0.3, a, b, 0.18); } }
  k.gallery({ n: 8, R: 11.55, y: 8, inner: 4.6, rail: BROWN, wood: BROWN, floor: "paint #8a6b57", posts: 5, foot: 5.75, low: 4.4, thick: 0.42, beams: 8 });
  const to = k.facing(135.3), turned = (r, y) => Array.from({ length: 8 }, (_, i) => { const a = rad(22.5 + i * 45); return k.up(to(r * C * cos(a), r * C * sin(a), y)); });
  // The cap turns with the sails: a white ledge, copper sides and a low copper roof.
  const cap = [[3.3, 23.2], [4.15, 23.35, WHITE], [4.2, 23.75, WHITE], [3.95, 23.8, WHITE], [3.9, 25.35, COPPER], [4.05, 25.4, COPPER], [3.3, 26.15, COPPER], [2.2, 26.8, COPPER], [1.1, 27.25, COPPER], [0.05, 27.5, COPPER]];
  for (let j = 1; j < cap.length; j++) { const a = turned(cap[j - 1][0], cap[j - 1][1]), b = turned(cap[j][0], cap[j][1]); for (let i = 0; i < 8; i++) s.quad(cap[j][2], a[i], a[(i + 1) % 8], b[(i + 1) % 8], b[i]); }
  k.sails(to, { hub: [4.63, 25.75], tip: 0.214, first: 36.3, R: 17.37, from: 2.6, wide: 2.45, side: 1, beam: WHITE, bars: LATH, wood: IRON, edge: WHITE, solid: 0.6 });
  k.fantail(to, { back: 3.5, end: 8.6, deck: 24.9, wide: 1.4, middle: [7.35, 28], r: 2.15, blades: 20, wood: "paint #5b5048", frame: WHITE });
  return k.save();
}

const credit = { by: "andyszy", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/golden-gate-windmills.mjs", license: "MIT", terrainFit: true, credit: "3D drawings of both windmills, from the USGS 3D Elevation Program, OpenStreetMap and photos on Wikimedia Commons" };
const measured = "Drawn in code by site/scripts/art/golden-gate-windmills.mjs. The spot, the heights, the gallery, the cap and the direction and slant of the sails are the 2023 laser scan's.";
await put(process.argv[2], dutch(), { ...credit, id: "dutch-windmill", name: "Dutch Windmill", building: "w287921407", at: [37.770444, -122.509406], notes: `${measured} The door, windows, struts and colors follow openly licensed photos, so their sizes are estimates. The sails do not turn.` });
await put(process.argv[2], murphy(), { ...credit, id: "murphy-windmill", name: "Murphy Windmill", building: "w287927026", at: [37.765, -122.508683], notes: `${measured} The windows, struts, colors and the side of the entrance follow openly licensed photos, so their sizes are estimates. The sails do not turn.` });

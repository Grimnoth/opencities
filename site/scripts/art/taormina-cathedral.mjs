// Draws Taormina Cathedral, San Nicolò: the west front with its battlements, rose window and Baroque portal, the nave and aisles, the tall crossing, the three apses and the low tower on the south side.
//   node site/scripts/art/taormina-cathedral.mjs .cache/taormina/cathedral.glb
// All positions are meters east and north of 37.85099, 15.283045, and heights are above the square at the main door (207.5 m above the sea in the survey).
// Outlines and gutter heights are from the region's survey, Carta Tecnica 1:2000 (Regione Siciliana, CC BY 4.0). They agree with OpenStreetMap's way 230513654.
// Estimated from openly licensed photos of the west and north sides: the front, the portal, all windows and the battlements. No photo of the south and east sides was found, so their openings are plain guesses, and so is the use of the surveyed block at the south side as the bell tower.
import { arch, circle, DARK, IRON, pairs, ccw, stones } from "./taormina-stone.mjs";

const { PI, cos, sin, abs } = Math, k = stones(29), { s } = k;
const WALL = "stone #9f937b", FIELD = ["stone #bdb299", "stone #ab9e84", "stone #877b69", "stone #a38870", "stone #cbc1ab"], BLOCK = ["ashlar #d3cab8", "ashlar #c3b9a5", "ashlar #dad2c2"], TRIM = "stone #dfd6c4", MARBLE = "stone #e6dfd2", LAVA = "stone #3f3e3d", PLAIN = "stone #b8ac94", TILE = "tile #b98f6c", GLASS = "glass #4a4b48", BRONZE = "metal #4c463b", BRICK = "brick #b07f62";
/** The model's own spot: the main door, where the square's height counts. It is at 37.850974, 15.282814. */
const DOOR_AT = [-20.33, -1.76];
const LOW = -8, AISLE = 8.65, NAVE = 13.6, PEAK = 15.2, CROSS = 16.3;

const P = { nw: [-21.29, 7.56], sw: [-19.37, -11.08], nnw: [-20.71, 3.03], nsw: [-19.7, -6.35], nne: [-0.41, 4.99], nse: [0.43, -4.38], ane: [-0.81, 9.61], ase: [0.85, -9.08] };
const CROSSING = [[-0.81, 9.61], [0.85, -9.08], [11.74, -8.09], [9.86, 10.65]];
const ROOMS = { apse: [12.4, [[10.43, 4.99], [11.18, -2.49], [13.34, -1.82], [14.37, -1.12], [15.66, 0.43], [15.21, 3.16], [13.53, 4.7], [12.49, 5.17], [11.54, 5.24]]], north: [9, [[9.86, 10.65], [10.43, 4.99], [11.54, 5.24], [12.49, 5.17], [13.53, 4.7], [15.21, 3.16], [14.3, 8.59], [13.36, 9.5], [12.28, 10.01]]], south: [9.2, [[11.18, -2.49], [11.74, -8.09], [15.87, -7.28], [16.92, -7.13], [15.66, 0.43], [14.37, -1.12], [13.34, -1.82]]] };
const TOWER = [12.1, [[-0.81, -9.2], [-0.4, -16.36], [3.99, -16.12], [3.44, -8.86]]];

const front = k.face(P.nw, P.sw), north = k.face(P.ane, P.nw), south = k.face(P.sw, P.ase), M = 9.28, N0 = 4.57, N1 = 14.0;
const inside = (f, thick) => ({ p: (x, y) => f.p(f.l - x, y, -thick) });
/** The wall top that stands above a roof, with upright blocks on it. */
const parapet = (f, roof, top, n, w, { h = 0.95, thick = 0.55 } = {}) => { k.sheet(PLAIN, inside(f, thick), [[0, roof], [f.l, roof], [f.l, top], [0, top]]); s.quad(PLAIN, f.p(0, top, 0), f.p(f.l, top, 0), f.p(f.l, top, -thick), f.p(0, top, -thick)); k.merlons(WALL, f, 0, f.l, top, n, w, h, -thick, 0); };
/** A window that narrows toward the glass, between pale stones, with a hood of black lava. */
const lancet = (f, x, y0, y1, half, { splay = 0.38, deep = 0.45, lava = true, glass = GLASS, bars = 9 } = {}) => {
  const point = half * 0.35, out = arch(x, half, y0, y1, { n: 14, point }), small = arch(x, half - splay, y0 + splay * 0.6, y1 - splay * 1.1, { n: 14, point: point * 0.5 });
  out.forEach((a, i) => { const j = (i + 1) % out.length; s.quad(TRIM, f.p(...small[j], -deep), f.p(...small[i], -deep), f.p(...out[i], 0), f.p(...out[j], 0)); }); k.sheet(glass, f, small, [], -deep);
  const top = [...out.slice(1), out[0]], grow = (d) => top.map(([a, b], i) => { if (i === 0 || i === top.length - 1) return [a + (i ? -d : d), b]; const q = (i - 1) / 14 * PI; return [a + d * cos(q), b + d * sin(q)]; });
  k.band(TRIM, f, grow(0.07), 0.15, 0.13); if (lava) k.band(LAVA, f, grow(0.24), 0.19, 0.06);
  k.block(TRIM, f, x - half - 0.22, x + half + 0.22, y0 - 0.24, y0, 0, 0.18);
  const h = half - splay; if (bars) { k.block(IRON, f, x - 0.03, x + 0.03, y0 + 0.2, y1 - splay * 1.3, -deep, -deep + 0.05); for (let i = 1; i < bars; i++) { const y = y0 + ((y1 - y0 - splay) * i) / bars + 0.1; if (y < y1 - splay - h) k.block(IRON, f, x - h, x + h, y - 0.02, y + 0.02, -deep, -deep + 0.045); } }
  return out;
};
/** Whether a spot lies near one of the things on a wall, given as [x, half its width, y0, y1]. */
const near = (list) => (x, y) => list.some(([u, w, a, b]) => abs(x - u) < w + 0.32 && y > a - 0.35 && y < b + 0.35);
/** A side door under a pointed arch, in bands of black and white stone. */
const sideDoor = (f, x, half, y1) => { const out = arch(x, half, 0, y1, { n: 14, point: half * 0.35 }); k.reveal(TRIM, f, out, -0.5, 0); k.sheet("paint #5a4634", f, out, [], -0.5); k.band([LAVA, TRIM], f, [[x + half + 0.16, 0], ...out.slice(2).map(([a, b], i) => [a + 0.16 * cos((i / 14) * PI), b + 0.16 * sin((i / 14) * PI)]), [x - half - 0.16, 0]], 0.34, 0.14); return out; };

// ---- The west front ----
const crest = (x) => (x <= N0 || x >= N1 ? NAVE : NAVE + (PEAK - NAVE) * (1 - abs(x - M) / (M - N0)));
{
  const f = front, wins = [[2.75, 0.84, 2.9, 6.35], [16.2, 0.84, 2.9, 6.35]], holes = wins.map(([x, w, a, b]) => lancet(f, x, a, b, w)), DOOR = [[M - 1.3, 0], [M + 1.3, 0], [M + 1.3, 5.3], [M - 1.3, 5.3]], ROSE = [M, 13.35], eye = circle(...ROSE, 0.92, 32);
  k.sheet(WALL, f, [[0, LOW], [f.l, LOW], [f.l, AISLE], [N1, AISLE], [N1, NAVE], [M, PEAK], [N0, NAVE], [N0, AISLE], [0, AISLE]], [...holes, DOOR.map(([x, y]) => [x, y + 0.001]), eye]);
  k.rubble(FIELD, f, 0.9, N0, -1.5, AISLE - 0.1, { clear: near(wins) }); k.rubble(FIELD, f, N1, f.l - 0.9, -1.5, AISLE - 0.1, { clear: near(wins) });
  const busy = near([[M, 2.8, 0, 8], [M, 1.4, 8, 9.7], [M, 1.05, 12.3, 14.4]]); k.rubble(FIELD, f, N0 + 0.05, N1 - 0.05, -1.5, PEAK, { share: 0.65, clear: (x, y) => busy(x, y) || y > crest(x) - 0.3 || (y > AISLE && (x < N0 + 0.95 || x > N1 - 0.95)) });
  k.quoins(BLOCK, f, 0, 1, -2, AISLE); k.quoins(BLOCK, f, f.l, -1, -2, AISLE); k.quoins(BLOCK, f, N0, 1, AISLE + 0.2, NAVE); k.quoins(BLOCK, f, N1, -1, AISLE + 0.2, NAVE);
  // The gable stands free above the roof, 0.6 m thick, with nine blocks that climb to the middle.
  const T = -0.6; k.sheet(PLAIN, { p: (x, y) => f.p(-x, y, T) }, [[-N0, AISLE], [-N1, AISLE], [-N1, NAVE], [-M, PEAK], [-N0, NAVE]]);
  for (const [a, b] of [[[N0, NAVE], [M, PEAK]], [[M, PEAK], [N1, NAVE]]]) s.quad(PLAIN, f.p(...a, 0), f.p(...b, 0), f.p(...b, T), f.p(...a, T));
  k.merlons(WALL, f, N0, N1, crest, 9, 0.62, 0.95, T, 0.02); for (const [a, b] of [[0, N0 - 0.35], [N1 + 0.35, f.l]]) { k.sheet(PLAIN, { p: (x, y) => f.p(-x, y, -0.55) }, [[-a, AISLE - 1.2], [-b, AISLE - 1.2], [-b, AISLE], [-a, AISLE]]); s.quad(PLAIN, f.p(a, AISLE, 0), f.p(b, AISLE, 0), f.p(b, AISLE, -0.55), f.p(a, AISLE, -0.55)); k.merlons(WALL, f, a, b, AISLE, 4, 0.62, 0.9, -0.55, 0.02); }
  s.bar(IRON, f.p(M, PEAK + 0.9, -0.3), f.p(M, PEAK + 2, -0.3), 0.06); s.bar(IRON, f.p(M - 0.3, PEAK + 1.65, -0.3), f.p(M + 0.3, PEAK + 1.65, -0.3), 0.06);
  // The rose window: a ring of black lava, a pale ring, and round openings between stone ribs.
  const ringOf = (r) => { const c = circle(...ROSE, r, 32); return [...c, c[0]]; }; k.band(LAVA, f, ringOf(1.02), 0.22, 0.14); k.reveal(TRIM, f, eye, -0.3, 0.06, true); k.sheet(GLASS, f, eye, [], -0.3); k.band(TRIM, f, ringOf(0.76), 0.34, 0.16, -0.2);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI, c = [ROSE[0] + 0.37 * cos(a), ROSE[1] + 0.37 * sin(a)], q = circle(...c, 0.17, 12); k.band(TRIM, f, [...q, q[0]], 0.08, 0.12, -0.2); } { const q = circle(...ROSE, 0.15, 12); k.band(TRIM, f, [...q, q[0]], 0.08, 0.12, -0.2); }
  // Iron ties shaped like a Y, and a stone bench along the foot of the wall.
  for (const x of [M - 2.35, M + 2.35]) { s.bar(IRON, f.p(x, 12, 0.08), f.p(x, 12.7, 0.08), 0.09); for (const j of [-1, 1]) s.bar(IRON, f.p(x, 12.65, 0.08), f.p(x + j * 0.28, 13.1, 0.08), 0.09); }
  for (const [a, b] of [[0.2, M - 3.3], [M + 3.3, f.l - 0.2]]) { k.block(BLOCK[1], f, a, b, LOW, 0.5, 0, 0.45); k.block(TRIM, f, a, b, 0.5, 0.6, 0, 0.52); }
  // The portal: bronze doors between carved jambs, two fluted columns on high blocks, and a gable that is broken by a stone tablet.
  k.reveal(TRIM, f, DOOR, -0.4, 0.05); k.sheet(BRONZE, f, DOOR, [], -0.4); k.sheet(DARK, f, [[M - 0.62, 0.02], [M + 0.75, 0.02], [M + 0.75, 2.7], [M - 0.62, 2.7]], [], -0.37); k.block(BRONZE, f, M - 0.03, M + 0.03, 2.75, 5.3, -0.4, -0.33); k.block(BRONZE, f, M - 1.3, M + 1.3, 2.7, 2.85, -0.4, -0.33); for (const j of [-1, 1]) k.block(BRONZE, f, M + j * 0.65 - 0.2, M + j * 0.65 + 0.2, 3.2, 4.8, -0.4, -0.32);
  k.block(TRIM, f, M - 3.2, M + 3.2, LOW, 0.1, 0, 1.25);
  k.block(MARBLE, f, M - 1.78, M + 1.78, 5.3, 5.95, 0, 0.22); for (const j of [-1, 1]) { k.block(MARBLE, f, M + j * 1.54 - 0.24, M + j * 1.54 + 0.24, 0.1, 5.3, 0, 0.22); for (let i = 0; i < 5; i++) { const x = M + j * 1.54, y = 0.75 + i * 0.92; k.block(TRIM, f, x - 0.15, x + 0.15, y, y + 0.42, 0.2, 0.3); k.block(TRIM, f, x - 0.08, x + 0.08, y + 0.42, y + 0.6, 0.2, 0.31); } }
  for (let i = 0; i < 9; i++) k.block(TRIM, f, M - 1.45 + i * 0.36 - 0.11, M - 1.45 + i * 0.36 + 0.11, 5.45, 5.8, 0.2, 0.28);
  for (const j of [-1, 1]) {
    const x = M + j * 2.3, z = 0.62, c = f.p(x, 0, z), spot = [c[0], -c[2]]; k.block(WALL, f, x - 0.4, x + 0.4, 0, 6, 0, 0.12);
    k.block(MARBLE, f, x - 0.46, x + 0.46, 0.1, 1.45, 0, 1.08); k.block(TRIM, f, x - 0.54, x + 0.54, 0.1, 0.35, 0, 1.16); k.block(TRIM, f, x - 0.54, x + 0.54, 1.3, 1.47, 0, 1.16);
    k.turned(MARBLE, spot, [[1.47, 0.42], [1.58, 0.43], [1.65, 0.34], [1.72, 0.37], [1.8, 0.29], [3.4, 0.29], [5.35, 0.245]], 16); for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 2 * PI; s.bar(MARBLE, k.at(spot[0] + 0.285 * cos(a), spot[1] + 0.285 * sin(a), 1.85), k.at(spot[0] + 0.24 * cos(a), spot[1] + 0.24 * sin(a), 5.35), 0.06); }
    k.turned(TRIM, spot, [[5.35, 0.29], [5.42, 0.25], [5.65, 0.32], [5.72, 0.29], [5.9, 0.42]], 12); for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI; s.bar(TRIM, k.at(spot[0] + 0.27 * cos(a), spot[1] + 0.27 * sin(a), 5.45), k.at(spot[0] + 0.42 * cos(a), spot[1] + 0.42 * sin(a), 5.85), 0.12); }
    k.block(TRIM, f, x - 0.42, x + 0.42, 5.88, 6, 0.1, 1.04); k.block(MARBLE, f, x - 0.45, x + 0.45, 6, 6.55, 0, 0.98); k.block(TRIM, f, x - 0.6, x + 0.6, 6.55, 6.75, 0, 1.2);
    const h = [[x + j * 0.72, 6.75], [x - j * 0.52, 6.75], [x - j * 0.52, 7.75]]; k.slab(MARBLE, f, h, 0, 0.95); k.band(TRIM, f, [[x + j * 0.8, 6.83], [x - j * 0.54, 7.88]], 0.17, 1.2); k.turned(TRIM, [spot[0], spot[1]], [[7.05, 0.2], [7.5, 0.1], [7.62, 0.22], [7.85, 0.18], [8, 0.02]], 10);
  }
  k.block(MARBLE, f, M - 1.85, M + 1.85, 5.95, 6.55, 0, 0.45); k.block(TRIM, f, M - 1.75, M + 1.75, 6.55, 6.75, 0, 0.75);
  k.block(MARBLE, f, M - 1.02, M + 1.02, 6.75, 8.95, 0, 0.3); k.block("stone #f0ebe1", f, M - 0.75, M + 0.75, 7.15, 8.65, 0.28, 0.34); for (const [a, b, c, d] of [[-0.85, -0.75, 7.05, 8.75], [0.75, 0.85, 7.05, 8.75], [-0.85, 0.85, 8.65, 8.77], [-0.85, 0.85, 7.03, 7.15]]) k.block(TRIM, f, M + a, M + b, c, d, 0.28, 0.4);
  k.block(TRIM, f, M - 1.25, M + 1.25, 8.95, 9.15, 0, 0.6); for (const j of [-1, 1]) { k.slab(TRIM, f, [[M + j * 1.25, 9.15], [M + j * 0.35, 9.15], [M + j * 0.35, 9.68]], 0, 0.5); k.band(TRIM, f, [[M + j * 1.6, 6.8], [M + j * 1.38, 7.4], [M + j * 1.1, 7.6], [M + j * 1.08, 8.2]], 0.2, 0.25); }
  const oval = Array.from({ length: 20 }, (_, i) => [M + 0.36 * cos((i / 20) * 2 * PI), 6.55 + 0.52 * sin((i / 20) * 2 * PI)]); k.slab("paint #d9d2bd", f, oval, 0.7, 0.84); k.slab("paint #3f5f95", f, oval.map(([x, y]) => [M + (x - M) * 0.72, 6.55 + (y - 6.55) * 0.72]), 0.8, 0.87);
}

// ---- The aisles, with a wall top of blocks over their leaning roofs, and the nave above them ----
{
  const door = [2.7, 1.25, 0, 4.7], a = sideDoor(north, ...[door[0], door[1], door[3]]); k.sheet(WALL, north, [[0, LOW], [north.l, LOW], [north.l, AISLE], [0, AISLE]], [a.map(([x, y]) => [x, y + 0.001])]); k.rubble(FIELD, north, 0.2, north.l - 0.9, -0.5, AISLE - 0.1, { clear: near([[door[0], 1.6, 0, 5]]) }); k.quoins(BLOCK, north, north.l, -1, -2, AISLE);
  const d2 = [17, 1.15, 0, 4.3], b = sideDoor(south, d2[0], d2[1], d2[3]); k.sheet(WALL, south, [[0, LOW], [south.l, LOW], [south.l, AISLE], [0, AISLE]], [b.map(([x, y]) => [x, y + 0.001])]); k.rubble(FIELD, south, 0.9, south.l - 0.2, -4, AISLE - 0.1, { clear: near([[d2[0], 1.5, 0, 4.6]]) }); k.quoins(BLOCK, south, 0, 1, -4, AISLE);
  for (const f of [north, south]) parapet(f, AISLE - 1.2, AISLE, 17, 0.6, { h: 0.9 });
  const q = (p, y) => k.at(...p, y), lean = (o1, o2, i1, i2) => s.quad(TILE, q(o1, 7.75), q(o2, 7.75), q(i2, 9.6), q(i1, 9.6)); lean(P.sw, P.ase, P.nsw, P.nse); lean(P.ane, P.nw, P.nne, P.nnw);
  const nn = k.face(P.nne, P.nnw), ns = k.face(P.nsw, P.nse), H = NAVE - 0.25; for (const f of [nn, ns]) {
    const flip = f === nn ? (x) => x : (x) => f.l - x, wins = [4.5, 9.5, 14.5].map((x) => lancet(f, flip(x), 10.75, 12.3, 0.36, { splay: 0.12, lava: false, bars: 0, deep: 0.35 })); k.sheet(WALL, f, [[0, 7], [f.l, 7], [f.l, H], [0, H]], wins); k.rubble(FIELD, f, 0.1, f.l - 0.1, 9.7, H - 0.1, { clear: near([4.5, 9.5, 14.5].map((x) => [flip(x), 0.4, 10.6, 12.4])) }); k.block(TRIM, f, 0, f.l, H, H + 0.14, -0.4, 0.12);
  }
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r0 = mid(P.nnw, P.nsw), r1 = mid(P.nne, P.nse), y = H + 0.1, top = PEAK - 0.45; s.quad(TILE, q(P.nsw, y), q(P.nse, y), q(r1, top), q(r0, top)); s.quad(TILE, q(P.nne, y), q(P.nnw, y), q(r0, top), q(r1, top)); s.bar(TILE, q(r0, top + 0.03), q(r1, top + 0.03), 0.3, 0.16);
}

// ---- The tall crossing, with a row of small arches under its battlements ----
{
  const walls = pairs(ccw(CROSSING)).map(([a, b]) => k.face(a, b)), DECK = CROSS - 0.8; k.lid(PLAIN, CROSSING, DECK);
  for (const [i, f] of walls.entries()) {
    // The walls run west, south, east and north. Below the roofs of nave and aisles the west wall is hidden.
    const long = f.l > 15, w = i === 0 ? [[2.3, 0.4, 10.9, 12.5], [f.l - 2.3, 0.4, 10.9, 12.5]] : long ? [[3, 0.4, 13.2, 14.4], [f.l - 3, 0.4, 13.2, 14.4]] : [[f.l * 0.5, 0.75, 4.6, 9.4]], foot = i === 0 ? 7 : LOW;
    const holes = w.map(([x, h, a, b]) => lancet(f, x, a, b, h, long ? { splay: 0.1, lava: false, bars: 0 } : { splay: 0.25 })); k.sheet(WALL, f, [[0, foot], [f.l, foot], [f.l, CROSS], [0, CROSS]], holes); k.rubble(FIELD, f, long ? 0.1 : 0.9, f.l - (long ? 0.1 : 0.9), i === 0 ? 9 : -3, 14.6, { clear: near(w) }); k.rubble(FIELD, f, 0.1, f.l - 0.1, 15.35, CROSS - 0.05);
    k.block(TRIM, f, -0.12, f.l + 0.12, 15.05, 15.25, 0, 0.24); const n = Math.round(f.l / 0.52); for (let j = 0; j < n; j++) k.block(TRIM, f, ((j + 0.5) * f.l) / n - 0.11, ((j + 0.5) * f.l) / n + 0.11, 14.75, 15.05, 0, 0.16);
    for (const [x, j] of [[0, 1], [f.l, -1]]) k.quoins(BLOCK, f, x, j, foot === LOW ? -3 : 9.7, 14.7); parapet(f, DECK, CROSS, long ? 13 : 8, 0.66);
  }
  // A small lantern with a cone of tiles and a cross, seen in photos from the square.
  k.turned("plaster #c98f7c", [5.6, 5.4], [[DECK, 1.35], [CROSS + 0.45, 1.35]], 8); k.turned(TILE, [5.6, 5.4], [[CROSS + 0.4, 1.6], [CROSS + 1.1, 0.05]], 8); s.bar(IRON, k.at(5.6, 5.4, CROSS + 1), k.at(5.6, 5.4, CROSS + 2.1), 0.06); s.bar(IRON, k.at(5.62, 5.15, CROSS + 1.75), k.at(5.58, 5.65, CROSS + 1.75), 0.06);
}

// ---- The three apses and the tower ----
for (const [name, [top, ring]] of Object.entries(ROOMS)) {
  const o = ccw(ring), c = o.reduce((t, p) => [t[0] + p[0] / o.length, t[1] + p[1] / o.length], [0, 0]); k.prism(WALL, o, LOW, top, null); for (const [a, b] of pairs(o)) { const f = k.face(a, b); s.tri(TILE, f.p(0, top, 0), f.p(f.l, top, 0), k.at(...(name === "apse" ? [10.9, 1.3] : c), top + 1)); k.block(TRIM, f, 0, f.l, top - 0.22, top, 0, 0.14); if (f.l > 1.2) k.rubble(FIELD, f, 0.05, f.l - 0.05, -3, top - 0.3); }
}
for (const [a, b, y] of [[[15.66, 0.43], [15.21, 3.16], 5.2], [[15.21, 3.16], [14.3, 8.59], 4.4], [[16.92, -7.13], [15.66, 0.43], 4.4]]) { const f = k.face(a, b); lancet({ p: (x, y, z = 0) => f.p(x, y, z + 0.4) }, f.l / 2, y, y + 2.1, 0.34, { splay: 0.12, lava: false, bars: 0, deep: 0.3 }); }
{
  const [top, ring] = TOWER; k.lid(PLAIN, ring, top - 0.7);
  for (const [a, b] of pairs(ccw(ring))) { const f = k.face(a, b), n = f.l > 5 ? 2 : 1, holes = Array.from({ length: n }, (_, i) => arch((f.l * (i + 0.5)) / n, 0.55, 8.9, 11)); k.sheet(WALL, f, [[0, LOW], [f.l, LOW], [f.l, top], [0, top]], holes); for (const h of holes) { k.reveal(TRIM, f, h, -0.5, 0.05); k.sheet(DARK, f, h, [], -0.5); } k.rubble(FIELD, f, 0.7, f.l - 0.7, -4, top - 0.4, { clear: near(holes.map((h) => [(h[0][0] + h[1][0]) / 2, 0.55, 8.9, 11])) }); k.quoins(BLOCK, f, 0, 1, -4, top - 0.3, { long: 0.75, short: 0.5 }); k.quoins(BLOCK, f, f.l, -1, -4, top - 0.3, { long: 0.75, short: 0.5 }); k.block(TRIM, f, -0.1, f.l + 0.1, top - 0.25, top, 0, 0.16); parapet(f, top - 0.7, top, n * 2 + 2, 0.6, { h: 0.8, thick: 0.45 }); }
}

k.save(process.argv[2], ".cache/taormina/cathedral.glb", DOOR_AT);

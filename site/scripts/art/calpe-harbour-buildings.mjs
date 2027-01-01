// The buildings beside the boats of Calpe's harbour: the Lonja, where the fish is sold, the yacht club with its restaurant terrace, and the dive center. calpe-harbour.mjs draws them before the boats.
// The outlines are from OpenStreetMap, which has no heights for them, so they stood there as office blocks of eight floors. Colors, arches and roofs follow photos, and the heights are estimated from doors and people in them.
import { shape } from "./tools.mjs";
import { house, put, town } from "./calpe-kit.mjs";

const { atan2, hypot, max } = Math;
const WHITE = "paint #f2f1ec", BLUE = "paint #1f5fd0", NAVY = "paint #223a72", SHUTTER = "metal #24457f", CREAM = "paint #ead2a4", TILE = "tile #ae8458", DARK = "tile #8a6442", SAND = "tile #cfa673", BROWN = "tile #a97e50", GLASS = "glass #3d4f5c", RED = "paint #b8393a", INK = "paint #2a3350", AWNING = "cloth #2b4fae", CLOTH = "cloth #f1ece0", WOOD = "wood #6b3f28", DECK = "wood #8f8375", FLOOR = "concrete #c98b5c", PANEL = "glass #1f2a3c", VENT = "metal #6f665c", PLANT = "leaf #4f7a3f", POT = "concrete #e0c3a0", LINE = "paint #dedad0", OCHRE = "paint #cf9f66", TERRA = "concrete #bd7452", PORCH = "metal #a9ada9";

/** The Lonja: a low hall with a tiled roof all around, and a higher one with a gable in its middle. `u` runs from the front, which faces the town, toward the end of the mole. */
function lonja({ ground, flat, spot }) {
  const [A, B, D, E] = [[936.5, -202], [960, -209.5], [939.5, -274.5], [916, -267]], F = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], R = [(D[0] + E[0]) / 2, (D[1] + E[1]) / 2], turn = atan2(R[1] - F[1], R[0] - F[0]), L = hypot(R[0] - F[0], R[1] - F[1]), W = hypot(B[0] - A[0], B[1] - A[1]) / 2, C = [(F[0] + R[0]) / 2, (F[1] + R[1]) / 2];
  const s = shape(), h = house(s, F, turn, C), EAVE = 4.3, IN = 6.3, UP = 6.1, NAVE = 7.3, TOP = 9.1, FROM = 5.2, front = h.wall("back", 0), harbor = h.wall("left", W), sea = h.wall("right", W), rear = h.wall("front", L);
  h.block(WHITE, 0, L, -W, W, -1, EAVE); for (const [w, a, b] of [[front, -W, W], [rear, -W, W], [harbor, -L, 0], [sea, 0, L]]) w.rect(BLUE, a, b, -0.8, 1.3, 0.05);
  // The low roof around, and the high hall with vents along its sides
  const e = 0.5, y = EAVE - 0.02, low = (m, d, l) => h.tiles(m, d, ...l);
  low(TILE, DARK, [[-e, W + e, y], [-e, -W - e, y], [FROM, -IN, UP], [FROM, IN, UP]]); low(TILE, DARK, [[L + e, -W - e, y], [L + e, W + e, y], [L - FROM, IN, UP], [L - FROM, -IN, UP]]); low(TILE, DARK, [[-e, -W - e, y], [L + e, -W - e, y], [L - FROM, -IN, UP], [FROM, -IN, UP]]); low(TILE, DARK, [[L + e, W + e, y], [-e, W + e, y], [FROM, IN, UP], [L - FROM, IN, UP]]);
  h.block(WHITE, FROM, L - FROM, -IN, IN, EAVE, NAVE); for (const [side, k] of [["left", -1], ["right", 1]]) { const w = h.wall(side, IN); for (let u = FROM + 1.5; u < L - FROM - 3; u += 4.4) w.rect(VENT, ...[k * u, k * (u + 3)].sort((a, b) => a - b), UP + 0.35, NAVE - 0.2, 0.05); }
  low(TILE, DARK, [[FROM, -IN - 0.3, NAVE], [L - FROM, -IN - 0.3, NAVE], [L - FROM, 0, TOP], [FROM, 0, TOP]]); low(TILE, DARK, [[L - FROM, IN + 0.3, NAVE], [FROM, IN + 0.3, NAVE], [FROM, 0, TOP], [L - FROM, 0, TOP]]);
  // Solar panels on the slope toward the open sea
  for (let u = FROM + 7; u < L - FROM - 7; u += 3.2) { const Q = (a, v) => h.P(a, -v, NAVE + 0.22 + (1 - v / (IN + 0.3)) * (TOP - NAVE)); s.quad(PANEL, Q(u, 5.6), Q(u + 3, 5.6), Q(u + 3, 1.2), Q(u, 1.2)); }
  // Both gables. The name on the front one is left out, because names and logos stay out.
  for (const [side, off] of [["back", -FROM], ["front", L - FROM]]) { const w = h.wall(side, off), g = [[-IN - 0.5, UP - 0.2], [IN + 0.5, UP - 0.2], [IN + 0.5, NAVE + 0.25], [0, TOP + 0.45], [-IN - 0.5, NAVE + 0.25]]; w.panel(WHITE, g, 0.32); w.panel(WHITE, g.toReversed(), 0); for (const k of [-1, 1]) s.bar(TILE, w.Q(k * (IN + 0.6), NAVE + 0.32, 0.16), w.Q(0, TOP + 0.55, 0.16), 0.42, 0.14); }
  // The front, seen from the town: three blue shutters on the right, and two glass doors with awnings toward the harbor
  const arch = (w, x, wide, high, inner) => { w.arch(CREAM, x, wide + 0.6, 0, high + 0.3, (wide + 0.6) * 0.36, 0.09); w.arch(inner, x, wide, 0, high, wide * 0.36, 0.12); };
  for (const x of [1.2, 5.3, 9.6]) { arch(front, x, 2.9, 3, SHUTTER); for (let y = 0.4; y < 2; y += 0.4) front.rect("metal #1d3a6c", x - 1.4, x + 1.4, y, y + 0.05, 0.14); front.rect(LINE, x - 1.4, x + 1.4, 3.48, 3.98, 0.08); }
  for (const x of [-9.3, -4.2]) { front.arch(GLASS, x, 3.5, 0.05, 3.1, 0.8, 0.1); for (const k of [-1.72, -0.85, 0, 0.85, 1.72]) front.rect(WHITE, x + k - 0.06, x + k + 0.06, 0, 2.5, 0.15); front.rect(WHITE, x - 1.75, x + 1.75, 2.32, 2.46, 0.15); const a = [[x - 2.1, 3.3, 0.1], [x + 2.1, 3.3, 0.1], [x + 2.1, 2.75, 1.15], [x - 2.1, 2.75, 1.15]].map((q) => front.Q(...q)); s.quad(AWNING, a[3], a[2], a[1], a[0]); s.quad(AWNING, ...a); const f = [[x - 2.1, 2.45, 1.15], [x + 2.1, 2.45, 1.15], [x + 2.1, 2.75, 1.15], [x - 2.1, 2.75, 1.15]].map((q) => front.Q(...q)); s.quad(AWNING, ...f); s.quad(AWNING, ...f.toReversed()); }
  front.rect(NAVY, -8.4, -4.6, 3.5, 3.95, 0.09);
  // Arches along both sides
  for (let u = 4.5; u < L - 3; u += 6.1) { arch(harbor, -u, 3.1, 3.1, SHUTTER); arch(sea, u, 3.1, 3.1, SHUTTER); }
  for (const x of [-11.6, -6.8, 7.5]) { const q = [[x - 1, 0.25], [x + 1, 1.3]].map(([a, d]) => [a, d + 0.6]); front.rect(POT, q[0][0], q[1][0], -0.4, 0.75, 1.5); for (let k = 0; k < 3; k++) s.skin(PLANT, [[0.7, 0.32], [1.15, 0.5], [1.6, 0.18]].map(([y, r]) => Array.from({ length: 6 }, (_, i) => { const a = -(i / 6) * 2 * Math.PI; return front.Q(x - 0.6 + k * 0.6 + r * Math.cos(-a), y, 1 + r * Math.sin(a)); }))); }
  return [s, { id: "calpe-lonja", name: "Lonja de Pescadores", building: "w23949692", at: spot(C) }];
}

/** The yacht club: a white arcade along the quay under a tiled roof, and behind it a long house, a round tower and an ochre house. Their places are from Spain's official aerial photo (PNOA), and their looks from the town's own photo at https://calpe.es/en/discover-calpe/nautical-tourism/yacht-clubs/royal-nautical-club-calpe. `u` runs along the quay from north to south, and the building lies to its left. */
const CLUB = [[1159.5, -244], [1186.5, -307.5], [1188, -310], [1189.5, -311], [1192, -311], [1193.5, -309.5], [1194, -306.5], [1192, -281.5], [1187, -271], [1180.5, -254], [1171.5, -242.5], [1168.5, -241]];
function club({ ground, spot }) {
  const [A, B] = CLUB, turn = atan2(B[1] - A[1], B[0] - A[0]), L = hypot(B[0] - A[0], B[1] - A[1]), C = [1178, -276], base = ground(C), s = shape(), h = house(s, A, turn, C), t = shape(), o = house(t, A, turn, C);
  const ring = (y) => CLUB.map(([x, n]) => [x - C[0], y, -(n - C[1])]), EAVE = 4, BACK = 4.2, RISE = 5.5, quay = h.wall("right", 0);
  s.skin(WHITE, [ring(-1), ring(4.6)], { cap: false }); s.skin("concrete #dccfb8", [ring(4.2), ring(4.21)]);
  // The tiled roof over the arcade, and its ends
  h.tiles(SAND, BROWN, [-0.4, -0.7, EAVE], [L + 0.4, -0.7, EAVE], [L + 0.4, BACK, RISE], [-0.4, BACK, RISE]); for (const [u, k] of [[0, 1], [L, -1]]) { const q = [[u, 0, EAVE - 0.3], [u, BACK, EAVE - 0.3], [u, BACK, RISE - 0.1], [u, 0, EAVE]].map((p) => h.P(...p)); s.quad(WHITE, ...(k > 0 ? q.toReversed() : q)); } h.block(WHITE, 0, L, BACK - 0.2, BACK, 4, RISE);
  // Behind the arcade, from north to south as the aerial photo shows them: a glass porch, the long house with its gable roof, the round tower, the ochre house with its flat roof, and a second porch. The rest is open terrace.
  const TOP = 7.5, RIDGE = 9.2, [N0, N1, S0, S1] = [13.7, 29.4, 35, 44.5], [V0, V1] = [4.4, 13.7], mid = (V0 + V1) / 2, open = (w, x, y0, y1, wide) => { w.rect(WOOD, x - wide / 2, x + wide / 2, y0, y1, 0.05); w.rect(GLASS, x - wide / 2 + 0.12, x + wide / 2 - 0.12, y0 + 0.1, y1 - 0.1, 0.07); };
  h.block(WHITE, N0, N1, V0, V1, 4.2, TOP); for (const [side, off] of [["front", N1], ["back", -N0]]) h.wall(side, off).panel(WHITE, side === "front" ? [[V0, TOP], [V1, TOP], [mid, RIDGE]] : [[-V1, TOP], [-V0, TOP], [-mid, RIDGE]], 0);
  h.tiles(SAND, BROWN, [N0 - 0.4, V0 - 0.5, TOP - 0.05], [N1 + 0.4, V0 - 0.5, TOP - 0.05], [N1 + 0.4, mid, RIDGE + 0.1], [N0 - 0.4, mid, RIDGE + 0.1]); h.tiles(SAND, BROWN, [N1 + 0.4, V1 + 0.5, TOP - 0.05], [N0 - 0.4, V1 + 0.5, TOP - 0.05], [N0 - 0.4, mid, RIDGE + 0.1], [N1 + 0.4, mid, RIDGE + 0.1]);
  h.block(OCHRE, S0, S1, V0 + 0.4, V1, 4.2, 7.8); h.block(TERRA, S0 + 0.25, S1 - 0.25, V0 + 0.65, V1 - 0.25, 7.8, 7.83); for (const [u, v] of [[38, 8], [40.5, 8.4], [42.5, 9.2]]) h.block(WHITE, u, u + 0.9, v, v + 0.8, 7.8, 8.5);
  for (const [u0, u1] of [[8.4, N0], [S1, 54]]) { for (const u of [u0 + 0.2, u1 - 0.2]) for (const v of [V0 + 0.2, mid, V1 - 0.4]) h.bar(WHITE, [u, v, 4.2], [u, v, 6.85], 0.12); h.block(PORCH, u0, u1, V0, V1, 6.85, 6.95); }
  for (const x of [16, 19.5, 23, 26.5]) { open(h.wall("right", -V0), x, 5.75, 7, 1.6); open(h.wall("left", V1), -x, 5.2, 6.7, 1.3); } open(h.wall("left", V1), -39.5, 5.4, 6.6, 1.1); for (const x of [37.5, 41.5]) open(h.wall("right", -V0 - 0.4), x, 5.6, 7, 1.7); for (const v of [7.4, 10.6]) open(h.wall("front", S1), v, 4.25, 6.4, 2.2);
  // The tower: a round wall with a white rim, and a mast
  const [tu, tv, tr] = [32.4, 7.2, 2.8], round = (r, y) => Array.from({ length: 24 }, (_, i) => { const k = (i / 24) * 2 * Math.PI; return h.P(tu + r * Math.cos(k), tv + r * Math.sin(k), y); });
  s.skin(OCHRE, [round(tr, 4.2), round(tr, 12.2)]); s.skin(WHITE, [round(tr + 0.06, 12.1), round(tr + 0.06, 13.1)]); s.skin(TERRA, [round(tr - 0.3, 13.1), round(tr - 0.3, 13.13)]); h.bar(WHITE, [tu, tv, 13.1], [tu, tv, 17], 0.1);
  for (const [k, y] of [[-2.2, 9], [-0.6, 10.4], [0.9, 7.6], [2.4, 9.4]]) { const at = (d, w, y) => h.P(tu + (tr + d) * Math.cos(k + w), tv + (tr + d) * Math.sin(k + w), y); s.quad(GLASS, at(0.04, -0.09, y), at(0.04, 0.09, y), at(0.04, 0.09, y + 0.9), at(0.04, -0.09, y + 0.9)); }
  // Arches with dark wooden doors behind them
  const n = 16, step = L / n; for (let i = 0; i < n; i++) { const x = (i + 0.5) * step; quay.arch(LINE, x, 3.55, -0.3, 3.3, 1.15, 0.03); quay.arch(WOOD, x, 3.3, -0.3, 3.15, 1.05, 0.06); for (const k of [-1.1, 0, 1.1]) quay.rect(GLASS, x + k - 0.42, x + k + 0.42, 0.35, 2, 0.08); }
  // The land side: doors and windows on the straight parts
  CLUB.slice(6, 10).forEach((p, i) => { const q = CLUB[7 + i], long = hypot(q[0] - p[0], q[1] - p[1]), w = house(s, p, atan2(q[1] - p[1], q[0] - p[0]), C).wall("right", 0); for (let x = 2; x < long - 2.6; x += 4) { w.rect(WOOD, x, x + 1.7, 0.9, 2.7, 0.05); w.rect(GLASS, x + 0.12, x + 1.58, 1.02, 2.58, 0.07); } });
  // Outside: the terrace under white awnings, and the wooden quay. People walk here.
  const high = (u, v) => { const e = [Math.cos(turn), Math.sin(turn)]; return ground([A[0] + e[0] * u - e[1] * v, A[1] + e[1] * u + e[0] * v]) - base; }, strip = (m, v0, v1, lift) => { for (let i = 0; i < 23; i++) { const [a, b] = [(L * i) / 23, (L * (i + 1)) / 23], y = [a, b].map((u) => max(high(u, v0), high(u, v1), high(u, (v0 + v1) / 2)) + lift); t.quad(m, o.P(a, v0, y[0]), o.P(b, v0, y[1]), o.P(b, v1, y[1]), o.P(a, v1, y[0])); t.quad(m, o.P(a, v0, y[0] - 0.6), o.P(b, v0, y[1] - 0.6), o.P(b, v0, y[1]), o.P(a, v0, y[0])); } };
  strip(DECK, -6.3, -3.3, 0.3); strip(FLOOR, -3.3, 0, 0.34);
  for (let i = 0; i < n; i++) { const a = i * step + 0.12, b = (i + 1) * step - 0.12, q = [[a, -2.3, 2.75], [b, -2.3, 2.75], [b, -0.05, 3.6], [a, -0.05, 3.6]].map((p) => o.P(...p)); t.quad(CLOTH, ...q); t.quad(CLOTH, ...q.toReversed()); const f = [[a, -2.3, 2.45], [b, -2.3, 2.45], [b, -2.3, 2.75], [a, -2.3, 2.75]].map((p) => o.P(...p)); t.quad(CLOTH, ...f); t.quad(CLOTH, ...f.toReversed()); }
  for (let u = 1.6, i = 0; u < L - 1.5; u += 2.15, i++) for (const v of i % 5 === 4 ? [] : [-1.15, -2.65]) { const y = max(high(u, -3.3), high(u, -1.65), high(u, 0)) + 0.34; o.block(LINE, u - 0.38, u + 0.38, v - 0.38, v + 0.38, y + 0.7, y + 0.74); o.block(INK, u - 0.05, u + 0.05, v - 0.05, v + 0.05, y, y + 0.7); for (const k of [-1, 1]) { const c = u + k * 0.68; o.block(LINE, c - 0.21, c + 0.21, v - 0.21, v + 0.21, y + 0.4, y + 0.45); o.block(LINE, ...[c + k * 0.19, c + k * 0.24].sort((a, b) => a - b), v - 0.21, v + 0.21, y + 0.45, y + 0.85); for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.bar(LINE, [c + p * 0.18, v + q * 0.18, y], [c + p * 0.18, v + q * 0.18, y + 0.4], 0.04); } }
  for (let u = 3; u < L; u += 9.5) { const y = max(high(u, -6.3), high(u, -4.8), high(u, -3.3)) + 0.3; o.block(INK, u - 0.12, u + 0.12, -6.2, -5.96, y, y + 0.32); o.block(INK, u - 0.24, u + 0.24, -6.2, -5.96, y + 0.3, y + 0.4); }
  return [[s, { id: "calpe-yacht-club", name: "Real Club Náutico de Calpe", building: "w141309218", replaces: ["w159567752"], at: spot(C) }], [t, { id: "calpe-yacht-club-terrace", name: "Real Club Náutico de Calpe", building: "w141309218", at: spot(C), partly: true, open: true }]];
}

/** The dive center and the white hall joined to it. It faces the water in the north, with the dive center on the left. */
const HALL = [[1142, -457], [1146, -482], [1169, -479], [1177, -469], [1195, -449], [1186, -440], [1155, -453], [1155, -455]], DIVE = [[1186, -440], [1195, -449], [1209, -432], [1211, -428], [1210, -422], [1189, -431], [1191, -434], [1185, -437]];
function dive({ spot }) {
  const GRAY = "metal #a5abad", RIB = "metal #969c9f", BAND = "paint #1d5ea8", DOOR = "paint #2f7fa8", STUCCO = "paint #d9c3a0", SEA = "paint #4fa3c4", SHELL = "paint #7d7a4e", SUIT = "cloth #23272c", LIME = "cloth #d5d23c", C = [1176, -452], s = shape();
  const solid = (m, list, y0, y1) => s.skin(m, [y0, y1].map((y) => list.map(([x, n]) => [x - C[0], y, -(n - C[1])])));
  /** One side of an outline that runs counterclockwise, seen from outside. */
  const side = (list, i) => { const [a, b] = [list[i], list[(i + 1) % list.length]], turn = atan2(b[1] - a[1], b[0] - a[0]), h = house(s, a, turn, C); return { h, w: h.wall("right", 0), long: hypot(b[0] - a[0], b[1] - a[1]) }; };
  const ribs = (w, x0, x1, y0, y1, d) => { w.rect(GRAY, x0, x1, y0, y1, d); for (let x = x0 + 0.3; x < x1; x += 0.6) w.rect(RIB, x, x + 0.14, y0, y1, d + 0.04); };
  const pane = (w, x, y, wide, high) => { w.rect(WHITE, x - 0.07, x + wide + 0.07, y - 0.07, y + high + 0.07, 0.04); for (let k = 0; k < 3; k++) w.rect(GLASS, x + (wide * k) / 3 + 0.04, x + (wide * (k + 1)) / 3 - 0.04, y, y + high, 0.07); };
  // The white hall: two rows of windows, and gray ribbed metal around the top
  solid(WHITE, HALL, -1.6, 7.3); HALL.forEach((_, i) => { if (i === 4) return; const { w, long } = side(HALL, i); ribs(w, 0, long, 5.3, 7.5, 0.08); if (long > 6) for (let x = 1.6; x < long - 3.4; x += 4.6) { pane(w, x, 1.5, 2.4, 0.95); pane(w, x, 3.95, 2.4, 0.95); } });
  { const { w, long } = side(HALL, 5); w.rect(DOOR, long * 0.12, long * 0.12 + 3, -0.4, 2.2, 0.1); }
  // The dive center: a sand-colored ground floor, and a white upper floor set back from the water
  const back = DIVE.map(([x, n], i) => (i > 3 ? [x + 1.6, n - 3.7] : [x, n])); solid(STUCCO, DIVE, -1.6, 3.5); solid(WHITE, back, 3.4, 7.1);
  back.forEach((_, i) => { if (i === 0 || i === 7) return; const { w, long } = side(back, i); ribs(w, 0, long, 5.4, 7.3, 0.08); if (long > 6) for (let x = 1.4; x < long - 2.6; x += 3.9) pane(w, x, 4.15, 2.3, 0.85); });
  const { h, w, long } = side(DIVE, 4);
  // Blue shutters and doors, and a plain blue field where a wall painting is
  for (const [x, wide, low] of [[0.8, 3, 1.2], [5.2, 2.2, -0.3], [13.4, 2.4, 1.2], [18.9, 2.9, -0.3]]) { w.rect(DOOR, x, x + wide, low, 2.75, 0.06); for (let k = 1; k < 4; k++) w.rect(BAND, x + (wide * k) / 4 - 0.03, x + (wide * k) / 4 + 0.03, low, 2.75, 0.08); }
  w.rect(SEA, 8.1, 12.9, 0.9, 2.9, 0.05);
  // White posts that carry the blue board over the front, without its name, because logos and names stay out
  for (let i = 0; i <= 4; i++) { const x = 0.25 + ((long - 0.5) * i) / 4; h.block(WHITE, x - 0.24, x + 0.24, -0.5, 0, 3.3, 6.5); } h.block(WHITE, 0, long, -0.55, 0.05, 5.35, 6.65); const sign = h.wall("right", 0.55); sign.rect(BAND, 0.3, long - 0.9, 5.48, 6.52, 0.05);
  // Racks with wetsuits and fins in front of the doors
  for (const x of [1, 8.2, 14]) { for (const u of [x, x + 1.9, x + 3.8]) h.block(LINE, u - 0.05, u + 0.05, -2.45, -2.35, -0.6, 1.65); h.block(LINE, x, x + 3.8, -2.45, -2.35, 1.6, 1.7); h.block(LINE, x, x + 3.8, -2.45, -2.35, 0.35, 0.43); for (let u = x + 0.25, k = 0; u < x + 3.6; u += 0.34, k++) h.block(k % 4 === 1 ? LIME : k % 4 === 3 ? AWNING : SUIT, u, u + 0.24, -2.47, -2.33, 0.55, 1.6); }
  return [s, { id: "calpe-dive-center", name: "DIVE&DIVE Centro de Buceo", building: "w168275360", at: spot(C) }];
}

export async function addBuildings(folder, by) {
  const place = town(folder), notes = (from) => `Drawn in code by site/scripts/art/calpe-harbour-buildings.mjs. The outline is from OpenStreetMap. ${from} All heights are estimated from the doors and people in the photos. The sides that no photo shows are typical ones, and names and logos are left out.`;
  const clubNotes = notes("Where the arcade, the long house, the round tower and the ochre house stand follows Spain's official aerial photo (PNOA, CC BY 4.0, scne.es), and their looks the town's own photos at https://calpe.es/en/discover-calpe/nautical-tourism/yacht-clubs/royal-nautical-club-calpe.");
  const from = { "calpe-lonja": notes("Colors, arches and roofs follow the town's own photo at https://calpe.es/en/discover-calpe/calpes-seafaring-soul/the-fish-market-and-the-fish-auction."), "calpe-dive-center": notes("Colors, windows and the blue doors follow photos by the contributor."), "calpe-yacht-club": clubNotes, "calpe-yacht-club-terrace": clubNotes };
  for (const [drawing, o] of [lonja(place), dive(place), ...club(place)]) await put(folder, drawing, { by, notes: from[o.id], ...o });
}

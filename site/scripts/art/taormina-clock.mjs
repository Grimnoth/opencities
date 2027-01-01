// Draws the Torre dell'Orologio in Taormina: a square tower of field stones with an open archway for Corso Umberto, a clock and broad battlements.
//   node site/scripts/art/taormina-clock.mjs .cache/taormina/clock.glb
// All positions are meters east and north of 37.851521, 15.285429, and heights are above the street in the archway.
// The outline is OpenStreetMap's way 230581567 (ODbL), and the region's survey has the same one (Carta Tecnica 1:2000, Regione Siciliana, CC BY 4.0). The survey gives 14.2 m for the roof terrace, 220.6 m above the sea.
// Estimated from openly licensed photos: the battlements above the terrace, the archway, the clock, the slits and windows, and the sloping prop on the south side.
import { arch, circle, DARK, IRON, stones } from "./taormina-stone.mjs";

const { PI, cos, sin } = Math, k = stones(11), { s } = k;
const WALL = "stone #978a72", FIELD = ["stone #b6ab93", "stone #a5987d", "stone #847766", "stone #a08168", "stone #c5bba5"], BLOCK = ["ashlar #cfc6b4", "ashlar #bfb4a0", "ashlar #d6cebd"], TRIM = "stone #dcd5c6", PLAIN = "stone #b7a98f", INSIDE = "ashlar #a39a89", FACE = "paint #8f9b96", RIM = "stone #d9cfba", MARK = "paint #262a2c";
const LOW = -9, DECK = 14.2, SILL = 15.35, TOP = 16.4, THICK = 0.62;

// The tower's own frame: the street runs along it from west to east.
const turn = (15 * PI) / 180, mid = [0.5, 0.9], L = 3.0, W = 2.97, spot = (u, v) => [mid[0] + cos(turn) * u - sin(turn) * v, mid[1] + sin(turn) * u + cos(turn) * v];
const C = { sw: spot(-L, -W), se: spot(L, -W), ne: spot(L, W), nw: spot(-L, W) };
const south = k.face(C.sw, C.se), east = k.face(C.se, C.ne), north = k.face(C.ne, C.nw), west = k.face(C.nw, C.sw);

// ---- The archway, 2.7 m wide and 3.8 m high, open from end to end ----
const GATE = { x: W, half: 1.35, crown: 3.8 }, way = arch(GATE.x, GATE.half, LOW, GATE.crown);
const clock = (f, x, y, r) => {
  k.slab(RIM, f, circle(x, y, r + 0.17, 36), 0, 0.12); k.band(RIM, f, [...circle(x, y, r + 0.08, 36), circle(x, y, r + 0.08, 36)[0]], 0.17, 0.12, 0.1); k.sheet(FACE, f, circle(x, y, r, 36), [], 0.135);
  const hand = (hour, from, to, w, z = 0.15) => { const a = PI / 2 - (hour / 12) * 2 * PI; s.bar(MARK, f.p(x + from * r * cos(a), y + from * r * sin(a), z), f.p(x + to * r * cos(a), y + to * r * sin(a), z), w, 0.02); };
  for (let i = 0; i < 12; i++) { hand(i, 0.7, 0.93, i % 3 ? 0.075 : 0.12); } hand(10.17, -0.12, 0.5, 0.1, 0.17); hand(2, -0.15, 0.8, 0.065, 0.19); k.slab(MARK, f, circle(x, y, 0.09, 10), 0.13, 0.21);
};
const gateFront = (f, windows) => {
  k.sheet(WALL, f, [[0, LOW], [f.l, LOW], [f.l, SILL], [0, SILL]], [way.map(([x, y], i) => [x, i < 2 ? LOW + 0.01 : y]), ...windows]);
  // The ring of pale blocks around the arch, with its keystone.
  const n = 13, ring = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI; return [GATE.x + (GATE.half + 0.19) * cos(a), GATE.crown - GATE.half + (GATE.half + 0.19) * sin(a)]; });
  k.band([TRIM, BLOCK[0], TRIM], f, ring, 0.4, 0.12);
  for (const j of [-1, 1]) for (let y = -1; y < GATE.crown - GATE.half; y += 0.69) k.block(y > 1 ? TRIM : BLOCK[0], f, GATE.x + j * (GATE.half + 0.19) - 0.2, GATE.x + j * (GATE.half + 0.19) + 0.2, y, y + 0.67, 0, 0.12);
  k.block("stone #b98a76", f, GATE.x - 0.13, GATE.x + 0.13, GATE.crown + 0.02, GATE.crown + 0.5, 0, 0.24);
};
const box = (x, w, y0, y1) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], [x - w / 2, y1]];
const hole = (f, q, deep = 0.5) => { k.reveal(PLAIN, f, q, -deep, 0); k.sheet(DARK, f, q, [], -deep); };
const slit = (f, x, y0, y1, w = 0.09) => k.sheet(DARK, f, box(x, w, y0, y1), [], 0.045);
const nearGate = (x, y) => Math.abs(x - GATE.x) < GATE.half + 0.65 && y < GATE.crown + 0.75;

for (const f of [east, west]) {
  const w = [box(3.2, 0.7, 6.45, 7.1)]; gateFront(f, w); w.forEach((q) => hole(f, q));
  clock(f, 3.12, 13.35, 0.9);
  for (const x of [1.8, 3.35, 4.75]) slit(f, x, 9.1, 9.95); for (const x of [1.85, 4.75]) slit(f, x, 6.6, 7.2); slit(f, 1.6, 12.8, 13.3); slit(f, 4.6, 12.4, 12.95);
  k.rubble(FIELD, f, 0.15, f.l - 0.15, -1, SILL - 0.1, { each: 0.5, clear: (x, y) => nearGate(x, y) || Math.hypot(x - 3.12, y - 13.35) < 1.35 || (Math.abs(x - 3.2) < 0.65 && y > 6.2 && y < 7.4) });
}
// The passage: its walls and its round vault.
k.reveal(INSIDE, { p: (x, y, z) => east.p(x, y, z) }, way, -2 * L, 0, false);
// The two closed sides, with a tall window each.
for (const [f, x] of [[south, 3.4], [north, 2.6]]) { const q = [box(x, 0.5, 8.3, 10), box(x + 0.9, 0.7, 12.7, 13.9)]; k.sheet(WALL, f, [[0, LOW], [f.l, LOW], [f.l, SILL], [0, SILL]], q); q.forEach((o) => hole(f, o)); k.rubble(FIELD, f, 0.15, f.l - 0.15, 0, SILL - 0.1, { each: 0.5, clear: (a, b) => (Math.abs(a - x) < 0.6 && b > 8 && b < 10.3) || (Math.abs(a - x - 0.9) < 0.7 && b > 12.4 && b < 14.2) }); }
// Dressed stones strengthen the corners, up to 9.8 m.
for (const f of [south, east, north, west]) for (const [x, j] of [[0, 1], [f.l, -1]]) k.quoins(BLOCK, f, x, j, -1.5, 9.8);

// ---- The roof terrace behind its wall, and the battlements ----
k.lid(PLAIN, [C.sw, C.se, C.ne, C.nw], DECK);
for (const f of [south, east, north, west]) {
  k.sheet(PLAIN, { p: (x, y) => f.p(f.l - x, y, -THICK) }, [[0, DECK], [f.l, DECK], [f.l, SILL], [0, SILL]]); s.quad(PLAIN, f.p(0, SILL, 0), f.p(f.l, SILL, 0), f.p(f.l - THICK, SILL, -THICK), f.p(THICK, SILL, -THICK));
  for (const [a, b] of [[0, 1.05], [2.4, 3.55], [f.l - 1.3, f.l]]) k.block(WALL, f, a, b, SILL - 0.05, TOP, -THICK, 0), k.rubble(FIELD, f, a, b, SILL, TOP, { each: 0.45 });
  for (const y of [SILL + 0.35, SILL + 0.8]) s.bar(IRON, f.p(1, y, -0.3), f.p(f.l - 1.2, y, -0.3), 0.05);
}
// The bell hangs in a low iron frame, so the battlements hide it from the square.
{ const c = spot(-0.6, 0), a = spot(-0.6, -0.75), b = spot(-0.6, 0.75); for (const p of [a, b]) s.bar(IRON, k.at(...p, DECK), k.at(...p, DECK + 1.75), 0.1); s.bar(IRON, k.at(...a, DECK + 1.75), k.at(...b, DECK + 1.75), 0.12); k.turned("copper #6e6a4e", c, [[DECK + 0.75, 0.46], [DECK + 0.85, 0.42], [DECK + 1.15, 0.3], [DECK + 1.5, 0.25], [DECK + 1.65, 0.1]], 18); }
// A sloping stone prop leans against the south side, near its western end.
{ const f = k.face(spot(-L + 0.75, -W + 0.1), spot(-L + 0.75, -W - 3)), g = k.face(spot(-L, -W - 3), spot(-L, -W + 0.1)), l = g.l, side = [[0.8, LOW], [l, LOW], [l, 11.2], [l - 0.2, 11.2], [0.8, 6.9]]; k.sheet(PLAIN, g, side); k.sheet(PLAIN, f, side.map(([x, y]) => [l - x, y])); const e = (x, y) => [g.p(x, y, 0), g.p(x, y, -0.75)], [a, b] = e(0.8, LOW), [c, d] = e(0.8, 6.9), [m, n] = e(l - 0.2, 11.2); s.quad(PLAIN, b, a, c, d); s.quad(PLAIN, d, c, m, n); }

// The model's own spot is the middle of the archway, 37.851529, 15.285435.
k.save(process.argv[2], ".cache/taormina/clock.glb", mid);

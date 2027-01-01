// Three landmarks of San Antonio, as simple models: the church of the Alamo with its carved front, the Tower of the Americas, and the Alamodome.
// Outlines follow OpenStreetMap, heights the public laser scan that was published in 2019, and the fronts, ribs and bands of the first two openly licensed photos on Wikimedia Commons. The Alamo's carvings are plain shapes.
//   node site/scripts/art/san-antonio-landmarks.mjs alamo|tower|alamodome OUT.glb
import { gon, kit, rect } from "./temple-kit.mjs";

const [which, out] = process.argv.slice(2), { abs, cos, hypot, PI, round, sin } = Math, TAU = 2 * PI, k = kit();
if (!out) throw new Error("Say which one, and where to save it: node site/scripts/art/san-antonio-landmarks.mjs alamo OUT.glb");
// Bars get their faces the right way around, so they catch the light.
const raw = k.bar, bar = (m, a, b, w, h = w) => raw(m, a, b, -w, h); k.bar = bar;

const BUILD = {
  // ---- The church of the Alamo. Its front looks west, and `u` runs along it from its north end. ----
  alamo() {
    const STONE = "ashlar #d6c4a2", TRIM = "stone #ddcdae", CARVED = "stone #cfbc98", DARK = "dull #2c2622", WOOD = "paint #54402f", ROOF = "stone #b9b1a2", A = [-9.8, -5.7], Z = [-12.8, -24.3], L = hypot(Z[0] - A[0], Z[1] - A[1]), d = [(Z[0] - A[0]) / L, (Z[1] - A[1]) / L], into = [-d[1], d[0]], at = (u, deep = 0) => [A[0] + d[0] * u + into[0] * deep, A[1] + d[1] * u + into[1] * deep], M = 9.3, LOW = -1.5, THICK = 0.95;
    // The upper edge of the front, from its middle outward: the round hump, its shoulders, and the lower wall on both sides.
    const EDGE = [[0, 9.8], [0.55, 9.78], [0.95, 9.6], [1.15, 9.3], [1.3, 9.05], [1.7, 8.85], [2.15, 8.75], [2.45, 8.5], [2.8, 8.2], [3.4, 8], [4, 7.92], [4.15, 7.6], [4.75, 7.6]], top = (u) => { const x = abs(u - M); for (let i = 0; i + 1 < EDGE.length; i++) if (x <= EDGE[i + 1][0]) return EDGE[i][1] + ((EDGE[i + 1][1] - EDGE[i][1]) * (x - EDGE[i][0])) / (EDGE[i + 1][0] - EDGE[i][0]); return x < 0 ? 7.6 : u < M ? 6.7 : 7.2; };
    const wall = (u0, u1, holes) => { const w = k.wall(STONE, at(u0), at(u1), LOW, 7, { top: (v) => top(u0 + v) }); for (const [u, z0, spring, wide, o] of holes) w.window(u - u0, z0, spring, wide, { glass: DARK, frame: DARK, jamb: TRIM, bars: 1, bar: 0.03, ...o }); w.done(); return w; };
    const grille = { bars: 4, rows: 4, bar: 0.05, frame: "metal #3b3632", deep: 0.35 }, niche = { arch: "round", deep: 0.5, glass: CARVED, frame: CARVED };
    wall(0, M - 4.75, [[2.2, 4.85, 5.75, 0.62, grille], [2.2, 2.35, 3.25, 0.62, grille]]); wall(M + 4.75, L, [[L - 3.7, 5.2, 6.5, 0.72, grille], [L - 3.4, 2.5, 3.6, 0.76, grille]]);
    const c = wall(M - 1.62, M + 1.62, [[M, LOW, 2.35, 1.78, { arch: "round", deep: 0.75, glass: WOOD, frame: WOOD, bars: 2 }], [M, 5.25, 6.6, 1, { ...grille, bars: 5, rows: 5 }]]); for (const s of [-1, 1]) wall(...(s < 0 ? [M - 4.75, M - 1.62] : [M + 1.62, M + 4.75]), [[M + s * 2.68, 1.55, 3, 0.72, niche], [M + s * 2.68, 5.15, 6.45, 0.78, niche]]);
    // The back of the front, and the stones on its upper edge.
    const cuts = [0, M - 4.76, ...[...EDGE].reverse().map(([x]) => M - x), ...EDGE.slice(1).map(([x]) => M + x), M + 4.76, L]; for (let i = 0; i + 1 < cuts.length; i++) { const [a, b] = [cuts[i], cuts[i + 1]], [za, zb] = [top(a + 1e-6), top(b - 1e-6)]; k.quad(STONE, [...at(b, THICK), LOW], [...at(a, THICK), LOW], [...at(a, THICK), za], [...at(b, THICK), zb]); k.quad(TRIM, [...at(a, -0.06), za + 0.05], [...at(b, -0.06), zb + 0.05], [...at(b, THICK), zb + 0.05], [...at(a, THICK), za + 0.05]); k.quad(TRIM, [...at(a, -0.06), za - 0.1], [...at(b, -0.06), zb - 0.1], [...at(b, -0.06), zb + 0.05], [...at(a, -0.06), za + 0.05]); }
    // Four twisted columns on plinths, the ledge they carry, and a frame around the door.
    const post = (u, deep, line, m = TRIM, n = 14) => k.lathe(m, ...at(u, deep), line, n); for (const x of [-3.45, -1.95, 1.95, 3.45]) { const u = M + x, p = at(u, -0.42), t = (Math.atan2(d[1], d[0]) * 180) / PI; k.box(TRIM, ...p, 0.82, 0.8, LOW, 1.05, t); k.box(CARVED, ...p, 0.92, 0.9, 1.05, 1.17, t); post(u, -0.42, [[0.36, 1.17], [0.36, 1.3], [0.27, 1.36]]); for (let i = 0; i < 9; i++) { const z = 1.36 + i * 0.29; post(u, -0.42, [[0.25, z], [0.31, z + 0.145], [0.25, z + 0.29]], i % 2 ? TRIM : CARVED); } post(u, -0.42, [[0.26, 3.97], [0.38, 4.12], [0.42, 4.2]]); k.box(CARVED, ...p, 0.92, 0.9, 4.2, 4.3, t); }
    const f = k.wall(TRIM, at(M - 4.05), at(M + 4.05), 0, 1); f.block(TRIM, 0, 8.1, 4.3, 4.72, 0.82); f.block(CARVED, -0.1, 8.2, 4.72, 4.9, 1); for (const [a, b] of [[0, 2.7], [5.4, 8.1]]) f.block(TRIM, a, b, LOW, 0.5, 0.14); for (let i = 0; i < 16; i++) f.block(CARVED, 0.25 + i * 0.5, 0.45 + i * 0.5, 4.4, 4.62, 0.87);
    for (let i = 0; i < 12; i++) { const [a, b] = [i, i + 1].map((v) => (v / 12) * PI), p = (r, q) => c.p(1.62 + r * cos(q), 2.35 + r * sin(q), 0.14); k.quad(CARVED, p(0.89, a), p(1.24, a), p(1.24, b), p(0.89, b)); } for (const s of [-1, 1]) c.block(CARVED, 1.62 + s * 1.065 - 0.175, 1.62 + s * 1.065 + 0.175, LOW, 2.35, 0.14); c.block(TRIM, 1.42, 1.82, 3.5, 4.1, 0.2); c.block(CARVED, 0.98, 2.26, 5.05, 5.22, 0.1); c.block(CARVED, 0.98, 2.26, 6.62, 6.8, 0.1);
    // The church behind it, with a roof that curves over the nave.
    const ring = [[-9.8, -5.7], [-12.8, -24.3], [-7.4, -25.2], [-6.7, -20.9], [5.4, -22.9], [4.8, -26.3], [14.2, -27.9], [14.8, -24], [19.7, -24.8], [21.4, -14.5], [16.6, -13.8], [17.1, -10.9], [8.7, -9.5], [9.3, -6], [-3.9, -2.7], [-4.4, -6.6]].map(([x, y]) => [x + (x < -9 ? into[0] * 0.5 : 0), y + (x < -9 ? into[1] * 0.5 : 0)]);
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; if (i) { k.quad(STONE, [...p, LOW], [...q, LOW], [...q, 7.2], [...p, 7.2]); const w = k.wall(TRIM, p, q, 0, 1); w.block(TRIM, 0, w.long, 7.1, 7.32, 0.05, { back: -0.4 }); k.quad(STONE, w.p(w.long, 6.8, -0.4), w.p(0, 6.8, -0.4), w.p(0, 7.12, -0.4), w.p(w.long, 7.12, -0.4)); } });
    for (const [u, z] of [[0, 6.7], [L, 7.2]]) { const q = [[...at(u, u ? 0 : THICK), LOW], [...at(u, u ? THICK : 0), LOW], [...at(u, u ? THICK : 0), z], [...at(u, u ? 0 : THICK), z]]; k.quad(STONE, ...q); }
    k.fill(ROOF, ring, 6.9, 0.8); for (let i = 0; i < 10; i++) { const h = (t) => [M + 3.6 * cos(t), 7 + 1.75 * sin(t)], [[u0, z0], [u1, z1]] = [h((i / 10) * PI), h(((i + 1) / 10) * PI)]; k.quad(ROOF, [...at(u0, 0.9), z0], [...at(u0, 29), z0], [...at(u1, 29), z1], [...at(u1, 0.9), z1]); k.tri(STONE, [...at(M, 29), 7], [...at(u1, 29), z1], [...at(u0, 29), z0]); }
  },

  // ---- The Tower of the Americas ----
  tower() {
    const PALE = "concrete #dcd5c8", TAN = "concrete #ae9680", WHITE = "paint #ece9e2", GLASS = "glass #2f4f86", DARK = "metal #7d8084", TEAL = "glass #6fa3b5";
    // The shaft: a tan core with twelve pale ribs that run up its whole length.
    k.lathe(TAN, 0, 0, [[5.9, -3], [5.7, 166]], 24); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, p = (r, z) => [r * cos(a), r * sin(a), z]; void p; k.skin(PALE, [[rect(6 * cos(a), 6 * sin(a), 2.1, 1.35, (a * 180) / PI), -3], [rect(5.8 * cos(a), 5.8 * sin(a), 2, 1.25, (a * 180) / PI), 168]]); }
    // The top house: ribs that spread out below it, then bands of blue glass and white, a roof that slopes up, and the mast.
    k.lathe(PALE, 0, 0, [[6.6, 162.5], [9.4, 165.4], [16.2, 171.6], [16.5, 172.2]], 48); for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU, p = (r, z) => [r * cos(a), r * sin(a), z]; bar(TAN, p(7, 162.7), p(16.3, 171.6), 0.22); }
    k.lathe(WHITE, 0, 0, [[16.5, 172.2], [16.9, 172.5], [16.9, 173.4], [16.3, 173.5]], 60); k.lathe(GLASS, 0, 0, [[16.3, 173.5], [16.3, 176.2]], 60); k.lathe(WHITE, 0, 0, [[16.3, 176.2], [16.9, 176.3], [16.9, 177.2], [16.3, 177.3]], 60); k.lathe(GLASS, 0, 0, [[16.3, 177.3], [16.3, 180]], 60); k.lathe(WHITE, 0, 0, [[16.3, 180], [17, 180.2], [17, 182.2], [16.6, 182.2], [16.6, 181.6], [11.6, 184]], 60);
    for (let i = 0; i < 60; i++) { const a = ((i + 0.5) / 60) * TAU; for (const [z0, z1] of [[173.4, 176.3], [177.2, 180.1]]) bar(WHITE, [16.4 * cos(a), 16.4 * sin(a), z0], [16.4 * cos(a), 16.4 * sin(a), z1], 0.16); } k.lathe(DARK, 0, 0, [[11.6, 184], [11.2, 188.6], [10.4, 189], [0.5, 189.2]], 36);
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4, p = (r, z) => [r * cos(a), r * sin(a), z]; bar(WHITE, p(1.1, 189), p(0.5, 206), 0.22); } for (let z = 190; z < 206; z += 2) k.lathe(WHITE, 0, 0, [[1.1 - (z - 189) * 0.035, z], [1.1 - (z - 189) * 0.035, z + 0.2]], 8, { base: true }); for (let i = 0; i < 6; i++) k.lathe(i % 2 ? WHITE : "paint #b8402f", 0, 0, [[0.36 - i * 0.03, 206 + i * 3.77], [0.34 - i * 0.03, 209.77 + i * 3.77]], 10); k.lathe("lamp #ff5a48", 0, 0, [[0.1, 228.2], [0.22, 228.4], [0.02, 228.6]], 8);
    // The round entrance hall at its foot.
    k.lathe("concrete #cfc6b6", 0, 0, [[23.6, -3], [23.6, 3.9], [24.2, 4], [24.2, 4.7], [23.4, 4.7], [23.4, 4.4], [14.2, 4.6]], 56); k.lathe(TEAL, 0, 0, [[14.2, 4.6], [14.2, 8.6]], 40); k.lathe(WHITE, 0, 0, [[14.4, 8.6], [14.8, 8.7], [14.8, 9.2], [14.2, 9.3]], 40); k.lathe(TEAL, 0, 0, [[14.2, 9.3], [6.9, 11.6]], 40); for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, p = (r, z) => [r * cos(a), r * sin(a), z]; bar(WHITE, p(14.3, 4.6), p(14.3, 8.7), 0.14); bar(WHITE, p(14.3, 9.4), p(6.9, 11.7), 0.12); }
  },

  // ---- The Alamodome, a simple shape on purpose, because it is from 1993: plain walls, a plain roof and four plain masts. ----
  alamodome() {
    const WALL = "paint #cdc4b3", ROOF = "paint #d3d5d4", MAST = "paint #e4e2dc", LOW = -4;
    // The roof: four long slopes and a cut corner between each two, up to a flat rectangle in the middle.
    const O = [[-97, -99], [-70, -138], [42, -138], [69, -99], [69, 69], [42, 104], [-70, 104], [-97, 69]], zo = [37, 35.5, 35.5, 37, 37, 35.5, 35.5, 37], R = [[-44, -76], [16, -76], [16, 46], [-44, 46]], T = 48.2, o = (i) => [...O[i], zo[i]], r = (i) => [...R[i], T];
    for (const [a, b, c, d] of [[1, 2, 1, 0], [3, 4, 2, 1], [5, 6, 3, 2], [7, 0, 0, 3]]) k.quad(ROOF, o(a), o(b), r(c), r(d));
    for (const [a, b, c] of [[0, 1, 0], [2, 3, 1], [4, 5, 2], [6, 7, 3]]) k.tri(ROOF, o(a), o(b), r(c));
    k.flat(ROOF, R, T);
    O.forEach((p, i) => { const q = O[(i + 1) % 8]; k.quad(WALL, [...p, LOW], [...q, LOW], o((i + 1) % 8), o(i)); });
    for (const [x, y] of [[-75, 67], [47, 67], [-75, -100], [47, -100]]) k.lathe(MAST, x, y, [[2.6, LOW], [2.6, 93]], 16);
  },
};
if (!BUILD[which]) throw new Error(`Choose one of ${Object.keys(BUILD).join(", ")}.`);
BUILD[which](); void gon; k.save(out);

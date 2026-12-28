// Shitenno-ji, Tsutenkaku and the Central Public Hall in Osaka. Outlines and most roof heights are from PLATEAU, the government's open 3D city model (CC BY 4.0). The rest is measured in openly licensed photos, which LESSONS.md of the place lists.
import { balcony, frame, gate, hall, pagoda, put, temple } from "./japan-halls.mjs";
import { masonry, solid } from "./osaka-kit.mjs";
import { box, grow, lift, sides } from "./masonry.mjs";
import { mix, rect, round } from "./tools.mjs";

const { PI, cos, sin, max, min, abs, hypot, SQRT1_2 } = Math;

/** The middle temple of Shitenno-ji: the middle gate, the pagoda, the main hall and the lecture hall in one line, inside a covered walk. Meters east and south of its middle. */
export function shitennoji() {
  const s = solid(), RED = "paint #a2402c", WHITE = "paint #ece8dd", STONE = "stone #b9b4a6", GREEN = "paint #4f7f69", TILE = "tile #62676a", GRAVEL = "stone #a49a85";
  const red = { post: RED, wall: WHITE, low: WHITE, face: WHITE, roof: TILE };
  s.box(GRAVEL, -9.7, 17.4, 60, 74.6, -0.6, 0.06);
  // The pagoda. Its builder gives 38 m in all, 12 m of it the spire.
  const tower = pagoda({ base: [16.4, 1.5], floors: [[7.3, 15.4, 7.6], [11.7, 14.2, 6.7], [15.7, 13.2, 6], [19.4, 12.2, 5.3], [22.9, 11.3, 4.7]], top: 26, total: 38, wood: RED, wall: WHITE, under: RED, rail: GREEN, roof: TILE, metal: "metal #7d7a5c", lift: 0.7 });
  put(s, tower, { x: -8.6, z: 38.4 });
  for (const e of [-1, 1]) for (const f of [-1, 1]) { s.box(GREEN, -8.6 + e * 2.7, 38.4 + f * 3.84, 1.5, 0.12, 3, 4.9); s.box(GREEN, -8.6 + e * 3.84, 38.4 + f * 2.7, 0.12, 1.5, 3, 4.9); }
  // The main hall, with a second roof around it.
  s.box(STONE, -9.7, 7.4, 24.9, 21, -0.6, 1.5); for (const f of [-1, 1]) for (let i = 0; i < 4; i++) s.box(STONE, -9.7, 7.4 + f * (10.5 + 0.3 + i * 0.4), 5.4, 0.8 + i * 0.001, -0.6, 1.5 - (i + 1) * 0.36);
  put(s, temple({ size: [19.4, 15.6], eave: 12.6, top: 18.6, gable: 0.66, deepGable: 0.62, share: 0.36, lower: [7.5, [23.8, 19.8], 9.8], floor: 1.5, inset: 2.6, bays: 3.4, ...red }), { x: -9.7, z: 7.4 });
  { const b = solid(); balcony(b, GREEN, 16.4, 12.6, 10.2, { tall: 0.8, gap: 1.5, floor: RED }); put(s, b, { x: -9.7, z: 7.4 }); }
  for (const f of [-1, 1]) for (const x of [-3.4, 0, 3.4]) s.box(RED, -9.7 + x, 7.4 + f * 7.02, 2.5, 0.3, 1.6, 5.2);
  // The lecture hall in the north.
  put(s, temple({ size: [35.6, 18], eave: 6.4, top: 13.6, gable: 0.78, deepGable: 0.66, share: 0.24, floor: 0.9, inset: 2.8, bays: 3.8, ...red }), { x: -9.8, z: -33.9 });
  for (const x of [-11.4, -7.6, -3.8, 0, 3.8, 7.6, 11.4]) s.box(RED, -9.8 + x, -27.62, 2.7, 0.3, 1, 4.6);
  // The middle gate in the south.
  put(s, gate({ w: 13.4, d: 7.6, lower: [20.6, 14.6], first: 5.4, upper: [18.8, 13], second: 10.4, top: 15.4, post: RED, wall: WHITE, rail: GREEN, roof: TILE, face: WHITE, bays: 3 }), { x: -9.6, z: 66.3 });
  // The covered walk: posts on the inside, a wall with windows on the outside, under a tiled roof.
  const walk = (x0, z0, x1, z1, out) => {
    const long = hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / long, (z1 - z0) / long], o = [out[0], out[1]], p = (a, y, b) => [x0 + t[0] * a + o[0] * b, y, z0 + t[1] * a + o[1] * b], half = 3.7, sagged = [[half, 3.5], [half * 0.55, 4.25], [0, 5.5]], turned = t[0] * o[1] - t[1] * o[0] < 0, q = (m, a, b, c, d) => (turned ? s.quad(m, a, b, c, d) : s.quad(m, d, c, b, a));
    for (let i = 0; i < 2; i++) { const [[b, y], [c, z]] = [sagged[i], sagged[i + 1]]; q(TILE, p(0, y, b), p(0, z, c), p(long, z, c), p(long, y, b)); q(TILE, p(long, y, -b), p(long, z, -c), p(0, z, -c), p(0, y, -b)); }
    q(RED, p(0, 3.3, -half), p(0, 3.3, half), p(long, 3.3, half), p(long, 3.3, -half)); q(RED, p(long, 3.3, half), p(0, 3.3, half), p(0, 3.5, half), p(long, 3.5, half)); q(RED, p(0, 3.3, -half), p(long, 3.3, -half), p(long, 3.5, -half), p(0, 3.5, -half));
    for (const e of [0, long]) { const c = [p(e, 3.4, -half), p(e, 3.4, half), p(e, 5.5, 0)]; s.tri(WHITE, ...c); s.tri(WHITE, ...c.toReversed()); }
    s.bar("tile #4d5052", p(-0.2, 5.6, 0), p(long + 0.2, 5.6, 0), 0.5, 0.5);
    s.bar(STONE, p(0, 0.1, 0), p(long, 0.1, 0), 6.2, 0.7); s.bar(WHITE, p(0, 1.9, 2.3), p(long, 1.9, 2.3), 0.2, 3);
    const n = Math.round(long / 3.6);
    for (let i = 0; i <= n; i++) for (const b of [-2.3, 2.3]) s.bar(RED, p((long * i) / n, 0.3, b), p((long * i) / n, 3.4, b), 0.34);
    for (const [b, y] of [[-2.3, 3.1], [2.3, 3.1], [2.3, 1.2]]) s.bar(RED, p(0, y, b), p(long, y, b), 0.3);
    for (let i = 0; i < n; i++) for (const b of [2.16, 2.44]) s.bar(GREEN, p((long * (i + 0.24)) / n, 2.15, b), p((long * (i + 0.76)) / n, 2.15, b), 0.1, 1.5);
  };
  walk(-43.3, 69.8, -43.3, -34.6, [-1, 0]); walk(24, 69.8, 24, -34.6, [1, 0]);
  walk(-39.6, 66.1, -19.6, 66.1, [0, 1]); walk(0.4, 66.1, 20.3, 66.1, [0, 1]); walk(-39.6, -30.9, -27.4, -30.9, [0, -1]); walk(7.8, -30.9, 20.3, -30.9, [0, -1]);
  // Gates in the middle of its west and east sides.
  for (const x of [-43.3, 24]) { const g = solid(); frame(g, 8, 6.4, 0.2, 4.6, 3, 2, { open: true, post: RED, thick: 0.42 }); hall(g, 12.4, 10.4, 5, 8, { gable: 0.7, deepGable: 0.7, share: 0.3, face: WHITE, top: TILE, under: RED, body: [8, 6.4], deep: 0.5, lift: 0.4, thick: 0.3, ridgeWide: 0.5 }); put(s, g, { x, z: 18, turn: 90 }); }
  return s.turn(2.9);
}

/** Tsutenkaku: four leaning legs around a lift shaft, two round floors on top, and a lightning rod that ends 108 m up. Its advertising signs are left out. */
export function tsutenkaku() {
  const s = solid(), STEEL = "metal #8f9a97", PALE = "metal #c3c9c5", DARK = "metal #5d6866", PLATE = "metal #a4adaa", GLASS = "glass #4a5a5e", LAMP = "lamp #b99a62", WALL = "concrete #c4c1b8";
  const half = (y) => (y > 65 ? 4.6 : y > 42.8 ? mix(7, 4.6, (y - 42.8) / 22.2) : y > 15 ? mix(10.85, 7, (y - 15) / 27.8) : mix(12.2, 10.85, y / 15));
  const side = (k) => { const c = Math.round(cos((k * PI) / 2)), d = Math.round(sin((k * PI) / 2)); return (u, y, o) => [u * c + o * d, y, o * c - u * d]; }, all = [0, 1, 2, 3].map(side);
  // The building between its feet, with the street running under it.
  for (const e of [-1, 1]) for (const f of [-1, 1]) s.box(WALL, e * 10.5, f * 10.5, 4.4, 4.4, -0.6, 6.4);
  s.box(WALL, 0, 0, 25.6, 25.6, 6, 7.1); s.box(GLASS, 0, 0, 24.4, 24.4, 7.1, 14.2); s.box(WALL, 0, 0, 25.6, 25.6, 10.2, 10.9); s.box(WALL, 0, 0, 25.6, 25.6, 14.2, 15.2); s.box(WALL, 0, 0, 7.6, 7.6, -0.6, 6.2);
  for (const at of all) { s.bar(WALL, at(-12.7, 15.7, 12.65), at(12.7, 15.7, 12.65), 0.25, 1); for (let i = 0; i <= 10; i++) { const u = (i / 10 - 0.5) * 24.4; s.bar(PALE, at(u, 7.1, 12.25), at(u, 14.2, 12.25), 0.22); } }
  // The shaft, the legs and their bracing.
  s.box(PLATE, 0, 0, 5.4, 5.4, 15, 84); const levels = [15, 20, 25, 30.5, 36, 41.5, 47, 52.5, 58, 63.5, 68, 72.8];
  for (const at of all) {
    for (let i = 0; i + 1 < levels.length; i++) {
      const [a, b] = [levels[i], levels[i + 1]], [p, q] = [half(a), half(b)], w = 0.95 - i * 0.03, inner = 3.5;
      s.bar(STEEL, at(-p, a, p), at(-q, b, q), w); s.bar(STEEL, at(-q, b, q), at(q, b, q), 0.42, 0.55);
      // Crossed bars between each leg and the two upright strips in the middle.
      if (q - inner > 0.8) for (const e of [-1, 1]) { s.bar(DARK, at(e * p, a, p), at(e * inner, b, q), 0.3); s.bar(DARK, at(e * inner, a, p), at(e * q, b, q), 0.3); }
      else { s.bar(DARK, at(-p, a, p), at(q, b, q), 0.26); s.bar(DARK, at(p, a, p), at(-q, b, q), 0.26); }
      for (const e of [-1, 1]) s.bar(PALE, at(e * inner, a, p + 0.35), at(e * inner, b, q + 0.35), 0.62, 0.4);
      for (let j = 1; j < 4; j++) { const y = mix(a, b, j / 4), d = mix(p, q, j / 4) + 0.3; s.bar(DARK, at(-inner, y, d), at(inner, y, d), 0.12); }
    }
    // A platform with a long pointed frame on each side.
    const o = half(72.8); s.bar(STEEL, at(-o - 1.6, 72.8, o + 1), at(o + 1.6, 72.8, o + 1), 2, 0.35); for (const h of [73.5, 74]) s.bar(PALE, at(-o - 1.6, h, o + 1.9), at(o + 1.6, h, o + 1.9), 0.1);
    for (const e of [-1, 1]) { const tip = [e * 0.2, 72.8, 15.6]; s.bar(STEEL, at(e * 2.6, 72.8, o + 1), at(...tip), 0.3); s.bar(STEEL, at(e * 2.6, 68, o), at(...tip), 0.24); s.bar(STEEL, at(e * 2.6, 76.6, o), at(...tip), 0.24);
      for (const t of [0.3, 0.6]) { const p = (y) => at(mix(e * 2.6, tip[0], t), mix(y, 72.8, t), mix(o + (y === 72.8 ? 1 : 0), 15.6, t)); s.bar(STEEL, p(68), p(72.8), 0.18); s.bar(STEEL, p(72.8), p(76.6), 0.18); } }
  }
  // Eight-sided floors that widen upward. Its four main sides are a little narrower than the four between them.
  const ring = (w, y) => { const a = w / 2, b = w * 0.176; return [[-b, a], [b, a], [a, b], [a, -b], [b, -a], [-b, -a], [-a, -b], [-a, b]].map(([x, z]) => [x, y, z]); };
  s.skin(PLATE, [ring(9.2, 68), ring(9.2, 77)], { base: true });
  for (const [w, y] of [[10.6, 77], [12, 79.3], [13.4, 81.5]]) { s.skin(PALE, [ring(w - 1.2, y - 0.2), ring(w, y), ring(w + 0.2, y + 1)], { base: true }); s.skin(DARK, [ring(w - 2.2, y + 0.9), ring(w - 1.4, y + 2.4)]); }
  s.skin(PALE, [ring(14, 83.4), ring(15.6, 83.8), ring(16.4, 84.9)], { base: true }); s.skin(GLASS, [ring(16.3, 84.9), ring(17.3, 87.4)]); s.skin(PALE, [ring(17.5, 87.4), ring(18.4, 89.4)], { base: true }); s.skin(GLASS, [ring(18.3, 89.4), ring(19.9, 92.4)]); s.skin(PALE, [ring(20.4, 92.4), ring(20.7, 94)], { base: true });
  s.skin(LAMP, [ring(17.36, 87), ring(17.5, 87.35)]); s.skin(LAMP, [ring(19.75, 92), ring(20, 92.38)]);
  for (const [w0, y0, w1, y1] of [[16.3, 84.9, 17.4, 87.4], [18.3, 89.4, 20, 92.4]]) { const a = ring(w0 + 0.1, y0), b = ring(w1 + 0.1, y1); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, n = 5; for (let t = 0; t < n; t++) s.bar(PALE, a[i].map((v, c) => mix(v, a[j][c], t / n)), b[i].map((v, c) => mix(v, b[j][c], t / n)), t ? 0.14 : 0.35); } }
  for (const [w, y] of [[18.6, 84.3], [21.2, 88.8]]) { const a = ring(w, y); for (let i = 0; i < 8; i++) for (const h of [0, 1]) s.bar(STEEL, [a[i][0], y + h, a[i][2]], [a[(i + 1) % 8][0], y + h, a[(i + 1) % 8][2]], h ? 0.1 : 0.5, h ? 0.1 : 0.15); }
  { const a = ring(19, 94); for (let i = 0; i < 8; i++) for (const h of [0.6, 1.3, 2]) s.bar(PALE, [a[i][0], 94 + h, a[i][2]], [a[(i + 1) % 8][0], 94 + h, a[(i + 1) % 8][2]], 0.1); }
  // The room, the drum and the rod on the roof.
  s.box(PLATE, 0, 0, 6.8, 6.8, 94, 99.4); for (const at of all) for (const e of [-1, 1]) s.bar(PALE, at(e * 1.65, 97.6, 3.42), at(e * 1.65 + 0.01, 97.6, 3.42), 0.1, 2.4), s.quad(GLASS, at(e * 1.65 - 1.1, 96, 3.45), at(e * 1.65 + 1.1, 96, 3.45), at(e * 1.65 + 1.1, 98.6, 3.45), at(e * 1.65 - 1.1, 98.6, 3.45));
  s.skin("lamp #c9ccc6", [round(3.15, 99.4, 20), round(3.15, 103, 20)]); for (const y of [99.5, 101.2, 102.9]) s.skin(PALE, [round(3.25, y - 0.12, 20), round(3.25, y + 0.12, 20)], { base: true });
  s.bar(STEEL, [0, 103, 0], [0, 108, 0], 0.16); for (const [x, z] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) s.bar(STEEL, [x, 103, z], [0, 105.4, 0], 0.08);
  // A white clock with eight sides, on the side of the main street.
  { const at = all[0], o = (r, d) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * PI) / 4; return at(r * cos(a), 80 + r * sin(a), d); }), face = o(3, 8.3), back = o(3, 7), black = o(2.1, 8.34), white = o(1.75, 8.38);
    for (const [m, p] of [["paint #e9e8e2", face], ["paint #2a2b2b", black], ["paint #e9e8e2", white]]) for (let i = 1; i < 7; i++) s.tri(m, p[0], p[i], p[i + 1]); for (let i = 0; i < 8; i++) s.quad("paint #b8b7b0", back[i], back[(i + 1) % 8], face[(i + 1) % 8], face[i]);
    s.bar("paint #8b6b35", at(0, 80, 8.5), at(-0.75, 81, 8.5), 0.26, 0.1); s.bar("paint #8b6b35", at(0, 80, 8.5), at(1.6, 80.5, 8.5), 0.2, 0.1); }
  return s;
}

/** The Central Public Hall: brick with bands of pale stone, a great arch over the entrance, and small copper domes. x is to the east, where the entrance is, and y to the north. */
export function publicHall() {
  const k = masonry(), { s } = k, BRICK = "brick #a5492f", STONE = "stone #c3bdb0", PALE = "stone #d3cdc0", BASE = "ashlar #a9a398", SLATE = "slate #5b6166", COPPER = "copper #7da892", EDGE = "copper #5f8f78", GLASS = "glass #3c454b", SASH = "paint #cfc7a9", DARK = "paint #2c2826";
  const top = 16.6, half = [[-29, -22], [-18.5, -22], [-18.5, -23.5], [-11, -23.5], [-11, -14.7], [10, -14.7], [10, -23.5], [17.5, -23.5], [17.5, -22], [28, -22], [28, -15.5], [31.7, -15.5], [31.7, -7.2]];
  const plan = [...half, [30, -7.2], ...half.toReversed().map(([x, y], i) => (i === 0 ? [30, 7.2] : null)).filter(Boolean), ...half.toReversed().map(([x, y]) => [x, -y]), [-29, 15.2], [-31.3, 15.2], [-31.3, 7.4], [-29, 7.4], [-29, -7.4], [-31.3, -7.4], [-31.3, -15.2], [-29, -15.2]];
  const pane = (f, across = 3, down = 4) => (h, d) => { k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1 - 0.02, d); const w = h.u1 - h.u0, high = h.y1 - h.y0; for (let i = 1; i < across; i++) k.pane(SASH, f, h.u0 + (w * i) / across - 0.05, h.u0 + (w * i) / across + 0.05, h.y0, h.y1, d + 0.04); for (let i = 1; i < down; i++) k.pane(SASH, f, h.u0, h.u1, h.y0 + (high * i) / down - 0.05, h.y0 + (high * i) / down + 0.05, d + 0.04); };
  const frameOf = (f, u, w, y0, y1, d = 0.22) => { for (const e of [-1, 1]) k.block(PALE, f, u + e * (w / 2 + 0.22) - 0.22, u + e * (w / 2 + 0.22) + 0.22, y0, y1, 0, d); k.block(PALE, f, u - w / 2 - 0.55, u + w / 2 + 0.55, y1, y1 + 0.45, 0, d + 0.1); };
  for (const f of sides(plan)) {
    const L = f.long / 2, front = f.out[0] > 0.9 && f.mid[0] === 30, tower = f.long > 7 && f.long < 8.6, small = f.long < 5;
    if (front) { entrance(f); continue; }
    if (small) { k.pane(STONE, f, -L, L, 2, top, 0); k.pane(BASE, f, -L, L, -1, 2, 0); continue; }
    const spots = tower ? [0] : Array.from({ length: max(1, Math.round((f.long - 1) / 4.6)) }, (_, i, a) => (i + 0.5 - Math.round((f.long - 1) / 4.6) / 2) * ((f.long - 1) / Math.round((f.long - 1) / 4.6))), holes = spots.flatMap((u) => [{ u0: u - 0.95, u1: u + 0.95, y0: 3.2, y1: 6.5, deep: 0.4, side: PALE, fill: pane(f) }, { u0: u - 0.9, u1: u + 0.9, y0: 11, y1: 13.8, deep: 0.4, side: PALE, fill: pane(f) }]);
    k.wall(BRICK, f, -L, L, 2, 14.4, 0, holes); k.pane(STONE, f, -L, L, 14.4, top, 0); k.pane(BASE, f, -L, L, -1, 2, 0);
    // Pale stripes on the ground floor, broken by the windows.
    for (const y of [2.35, 3.1, 3.85, 4.6, 5.35, 6.1]) { let u = -L; for (const c of [...spots, null]) { const e = c === null ? L : c - 1.4; if (e - u > 0.1) k.block(PALE, f, u, e, y, y + 0.34, 0, 0.05); u = c + 1.4; } }
    for (const u of spots) {
      frameOf(f, u, 1.9, 2.9, 6.5); k.block(PALE, f, u - 1.5, u + 1.5, 6.95, 7.15, 0, 0.45);
      if (tower) k.slab(PALE, f, [[u - 1.6, 7.15], [u + 1.6, 7.15], [u, 8]], 0, 0.42); else { k.block(PALE, f, u - 0.75, u + 0.75, 7.15, 8.1, 0, 0.2); k.hoop(PALE, f, [u, 8.1], [[0.75, 0], [0.75, 0.25], [0.42, 0.25]], 14); k.hoop(DARK, f, [u, 8.1], [[0.42, 0.21], [0.01, 0.21]], 14); }
      frameOf(f, u, 1.8, 10.8, 13.8); k.block(PALE, f, u - 1.45, u + 1.45, 10.5, 11, 0, 0.4); k.block(PALE, f, u - 1.4, u + 1.4, 2.8, 3.2, 0, 0.3); k.block(PALE, f, u - 1, u + 1, 9.6, 10.4, 0, 0.2);
    }
    // Flat columns at the corners of the towers.
    const w = tower ? 1.5 : 0.55; for (const e of [-1, 1]) { const u = e * (L - w / 2); k.block(STONE, f, u - w / 2, u + w / 2, 2, 14.4, 0, 0.16); if (tower) k.block(PALE, f, u - 0.35, u + 0.35, 13, 14.7, 0, 0.42); }
    k.block(PALE, f, -L, L, 14.3, 14.65, 0, 0.2); k.row(PALE, f, -L, L, 0.62, 0.3, 15.75, 16.1, 0, 0.45);
  }
  k.ledge(STONE, plan, [[0.02, 15.7], [0.35, 16.05], [0.5, 16.15], [0.95, 16.3], [1, 16.6], [0.1, 16.9]]); k.lid(STONE, plan, 16.85);
  k.ledge(BASE, plan, [[0.01, 1.75], [0.16, 1.75], [0.16, 2], [0.01, 2.1]]);
  // The roofs of the two ends and the middle: slate that bends inward, under flat copper.
  const steep = (x0, x1, y1) => { const p = box(x0, x1, -y1, y1), at = [[0, 16.7], [-0.12, 17.5], [-0.35, 18.4], [-0.8, 19.3], [-1.45, 20.05], [-2.3, 20.6]]; s.skin(SLATE, at.map(([e, y]) => lift(grow(p, e), y)), { cap: false }); k.lid(COPPER, grow(p, -2.3), 20.6); k.ledge(EDGE, grow(p, -2.3), [[0.1, 20.35], [0.3, 20.5], [0.3, 20.75], [-0.2, 20.8]]);
    for (const f of sides(p)) { const n = Math.floor(f.long / 7); for (let i = 0; i < n; i++) { const u = (i + 0.5 - n / 2) * (f.long / n); if (abs(f.at(u, 0, 0)[0]) > 27 && abs(f.at(u, 0, 0)[2]) < 16) continue; k.block(EDGE, f, u - 0.95, u + 0.95, 17, 18.7, -1.6, 0.1); k.pane(GLASS, f, u - 0.55, u + 0.55, 17.3, 18.8, 0.13); const q = Array.from({ length: 9 }, (_, j) => { const a = (j / 8) * PI; return [u + 0.95 * cos(a), 18.7 + 0.95 * sin(a)]; }); k.slab(EDGE, f, q, -1.6, 0.1); } } };
  steep(10.2, 27.8, 21.8); steep(-28.8, -11.2, 21.8); steep(-13, 12, 14.5);
  s.skin(COPPER, [[[-18.2, 17.2, 15], 20.6], [[-13.7, 12.8, 10.6], 24.1]].map(([[a, b, c], y]) => lift(box(a, b, -c, c), y)), { cap: false }); k.ledge(EDGE, box(-13.7, 12.8, -10.6, 10.6), [[0.25, 23.9], [0.25, 24.3], [-0.2, 24.35]]);
  { const [a, b, c, d] = lift(box(-13.7, 12.8, -10.6, 10.6), 24.1), p = [-3.3, 27.6, 0], q = [2.4, 27.6, 0]; s.quad(COPPER, a, b, q, p); s.tri(COPPER, b, c, q); s.quad(COPPER, c, d, p, q); s.tri(COPPER, d, a, p); s.bar(EDGE, p, q, 0.5); }
  for (const f of sides(box(-18.2, 17.2, -15, 15)).filter((g) => abs(g.out[1]) > 0.9)) for (let i = 0; i < 8; i++) { const u = (i - 3.5) * 3.8; k.block(EDGE, f, u - 0.55, u + 0.55, 20.8, 22.4, -3, -0.5); k.pane(GLASS, f, u - 0.4, u + 0.4, 21.1, 22.1, -0.47); }
  // The round roofs behind the arch in the east and over the west end.
  for (const [x0, x1] of [[11, 30.9], [-29.2, -12]]) { const n = 24, r = 7.35, p = (i, x) => { const a = (i / n) * PI; return [x, top + 0.1 + r * sin(a), -r * cos(a)]; }; for (let i = 0; i < n; i++) s.quad(COPPER, p(i, x1), p(i, x0), p(i + 1, x0), p(i + 1, x1)); if (x0 < 0) for (let i = 0; i < n; i++) s.tri(BRICK, [x0, top, 0], p(i, x0), p(i + 1, x0)); }
  // Towers: a square top with round windows, eight sides above it, and a dome.
  const turret = (x, y, w, tall = 1) => {
    const p = box(x - w / 2, x + w / 2, y - w / 2, y + w / 2), a = top + 0.2, b = top + 4.7 * tall;
    for (const f of sides(p)) { k.pane(STONE, f, -w / 2, w / 2, a, b, 0); k.block(BRICK, f, -w * 0.26, w * 0.26, a + 0.5, b - 0.7, 0, 0.05); for (const e of [-1, 1]) for (const v of [0.31, 0.4]) k.block(PALE, f, e * w * v - 0.22, e * w * v + 0.22, a + 0.4, b - 0.6, 0, 0.2); const m = mix(a, b, 0.48); k.hoop(PALE, f, [0, m], [[1.3, 0.05], [1.3, 0.3], [0.8, 0.3], [0.8, 0.1]], 20); k.hoop(GLASS, f, [0, m], [[0.8, 0.1], [0.01, 0.1]], 20); for (const [u, v] of [[0, 1.3], [0, -1.3], [1.3, 0], [-1.3, 0]]) k.block(PALE, f, u - 0.25, u + 0.25, m + v - 0.25, m + v + 0.25, 0.05, 0.38); }
    k.ledge(STONE, p, [[0.02, b - 0.5], [0.3, b - 0.3], [0.65, b - 0.15], [0.65, b + 0.1], [-0.1, b + 0.2], [-0.1, b + 0.9], [-0.5, b + 0.95]]); k.lid(STONE, grow(p, -0.4), b + 0.9);
    const c = b + 0.9, r = w * 0.37, n = 8, o = (q, h) => Array.from({ length: n }, (_, i) => { const t = ((i + 0.5) * PI) / 4; return [x + q * cos(t), h, -y - q * sin(t)]; }); s.skin(STONE, [o(r, c), o(r, c + 2.1), o(r + 0.35, c + 2.25), o(r + 0.35, c + 2.5), o(r * 0.86, c + 2.7)], { cap: true });
    const eight = Array.from({ length: n }, (_, i) => { const t = ((i + 0.5) * PI) / 4; return [x + r * cos(t), y + r * sin(t)]; }); for (const f of sides(eight)) { k.block(PALE, f, -0.55, 0.55, c + 0.3, c + 2, 0, 0.07); k.pane(GLASS, f, -0.4, 0.4, c + 0.45, c + 1.85, 0.09); }
    s.skin(COPPER, Array.from({ length: 7 }, (_, i) => { const t = (i / 6) * (PI / 2); return round(max(0.12, r * 0.84 * cos(t)), c + 2.7 + 1.75 * sin(t), 16, x, -y); })); k.turned(EDGE, x, y, [[0.3, c + 4.4], [0.16, c + 4.9], [0.1, c + 5.6], [0.22, c + 5.8], [0.05, c + 6.1], [0.03, c + 7.4]], 8);
  };
  for (const e of [-1, 1]) { turret(28.4, e * 11.35, 7); turret(13.75, e * 20, 6.8); turret(-14.75, e * 20, 6.8); turret(-28.2, e * 11.3, 6); }

  /** The middle of the east side: four columns, three doors, and the arch above. */
  function entrance(f) {
    const L = f.long / 2, bays = [-4.5, 0, 4.5];
    const holes = bays.flatMap((u) => [{ u0: u - 1.15, u1: u + 1.15, y0: 2, y1: 6, deep: 0.8, side: STONE, fill: (h, d) => { k.pane(DARK, f, h.u0, h.u1, h.y0, h.y1, d); k.pane("lamp #6b5434", f, h.u0 + 0.3, h.u1 - 0.3, h.y1 - 0.9, h.y1 - 0.2, d + 0.03); } }, { u0: u - 1, u1: u + 1, y0: 6.9, y1: 7.9, arch: true, deep: 0.4, side: PALE, fill: (h, d) => k.pane(GLASS, f, h.u0, h.u1, h.y0, h.y1, d) }, { u0: u - 0.85, u1: u + 0.85, y0: 11, y1: 13.6, deep: 0.4, side: PALE, fill: pane(f) }]);
    k.wall(PALE, f, -L, L, 2, 9.6, -0.9, holes.map((h) => ({ ...h }))); k.wall(BRICK, f, -L, L, 9.6, 14.4, -0.9, holes); k.pane(STONE, f, -L, L, 14.4, top, 0); s.quad(STONE, f.at(-L, 14.4, 0), f.at(-L, 14.4, -0.9), f.at(L, 14.4, -0.9), f.at(L, 14.4, 0));
    for (const e of [-1, 1]) s.quad(STONE, ...(e < 0 ? [f.at(-L, 2, 0), f.at(-L, 2, -0.9), f.at(-L, 14.4, -0.9), f.at(-L, 14.4, 0)].toReversed() : [f.at(L, 2, 0), f.at(L, 2, -0.9), f.at(L, 14.4, -0.9), f.at(L, 14.4, 0)]));
    for (const u of bays) { for (const e of [-1, 1]) k.block(PALE, f, u + e * 1.1 - 0.2, u + e * 1.1 + 0.2, 10.7, 13.6, -0.9, -0.7); k.block(PALE, f, u - 1.4, u + 1.4, 13.6, 14, -0.9, -0.6); k.block(PALE, f, u - 1.3, u + 1.3, 10.4, 11, -0.9, -0.55); k.block("glass #9fb5ab", f, u - 1.75, u + 1.75, 6.35, 6.5, -0.8, 1.9); k.block(EDGE, f, u - 1.8, u + 1.8, 6.2, 6.4, 1.7, 1.95); }
    for (const u of [-6.75, -2.25, 2.25, 6.75]) { const [x, , z] = f.at(u, 0, 0.1); k.block(STONE, f, u - 0.75, u + 0.75, 1.8, 4.7, -0.7, 0.85); k.turned(PALE, x, -z, [[0.66, 4.7], [0.7, 4.95], [0.58, 5.2], [0.57, 9], [0.5, 13.2], [0.6, 13.3]], 18); k.block(PALE, f, u - 0.75, u + 0.75, 13.3, 14.4, -0.7, 0.75); }
    k.block(PALE, f, -L, L, 14.3, 14.7, 0, 0.25); k.row(PALE, f, -L, L, 0.62, 0.3, 15.75, 16.1, 0, 0.45);
    // The steps.
    for (let i = 0; i < 9; i++) k.block(STONE, f, -L - 0.6, L + 0.6, -1, 2 - i * 0.22, -1, 1.4 + i * 0.42);
    // The arch: brick with stripes of stone around a round window, under a wide copper edge.
    const c = top + 0.1, n = 38, at = (r, a, d) => f.at(-r * cos(a), c + r * sin(a), d), arc = (m, r0, r1, a, b, d) => s.quad(m, at(r1, a, d), at(r0, a, d), at(r0, b, d), at(r1, b, d));
    for (let i = 0; i < n; i++) { const a = (i / n) * PI, b = ((i + 1) / n) * PI, white = i % 2 === 0; arc(white ? PALE : BRICK, 5.05, 6.7, a, b, white ? 0.12 : 0.05); arc(PALE, 4.8, 5.05, a, b, 0.2); arc(EDGE, 6.7, 7.5, a, b, 0.8); s.quad(EDGE, at(6.7, a, 0), at(6.7, a, 0.8), at(6.7, b, 0.8), at(6.7, b, 0)); s.quad(COPPER, at(7.5, a, 0.8), at(7.5, a, -1), at(7.5, b, -1), at(7.5, b, 0.8)); s.quad(PALE, at(4.8, b, 0.2), at(4.8, a, 0.2), at(4.8, a, -0.4), at(4.8, b, -0.4)); s.tri(GLASS, at(0, 0, -0.4), at(4.82, b, -0.4), at(4.82, a, -0.4)); }
    for (const u of [-1.9, 1.9]) { k.block(PALE, f, u - 0.32, u + 0.32, c, c + 4.4, -0.4, 0.15); k.block(PALE, f, u - 0.45, u + 0.45, c + 3.6, c + 4.2, -0.4, 0.25); }
    for (let u = -4.2; u <= 4.3; u += 0.6) { const h = Math.sqrt(max(0, 4.75 ** 2 - u * u)); if (abs(abs(u) - 1.9) > 0.3) k.pane(SASH, f, u - 0.04, u + 0.04, c, c + h, -0.36); } for (const y of [0.9, 1.8, 2.7, 3.6]) { const w = Math.sqrt(4.75 ** 2 - y * y); k.pane(SASH, f, -w, w, c + y - 0.04, c + y + 0.04, -0.36); }
    k.hoop(SASH, f, [0, c + 3], [[0.85, -0.34], [0.7, -0.34]], 20);
    // The two seated figures on top, as plain dark shapes.
    const [x, , z] = f.at(0, 0, 0.1); for (const e of [-1, 1]) { k.turned("copper #3f4a44", x, -z + e * 0.75, [[0.6, c + 7.4], [0.62, c + 8], [0.4, c + 8.5], [0.42, c + 9], [0.15, c + 9.2], [0.24, c + 9.45], [0.02, c + 9.75]], 10); s.bar("copper #3f4a44", [x + 0.1, c + 7.9, z + e * 0.9], [x + 0.2, c + 7.6, z + e * 2.1], 0.4); }
  }
  k.turn(-1.5);
  return k;
}

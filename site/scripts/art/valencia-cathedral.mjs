// Valencia Cathedral with the Micalet, its eight-sided bell tower.
// Run with: node site/scripts/art/valencia-cathedral.mjs places/es/valencia
// The plan is OpenStreetMap's. Published: the Micalet is 50.85 m to its terrace and 63 m in all, and as far around as it is high. The crossing's arches are 16.50 m high and its lantern another 19.20 m. The baroque front is over 36 m.
// The map gives the roof levels of the nave, transept and chapels. Openings and small ornaments are estimated.
import { BLUE, BRONZE, DARK, FLAT, IRON, STONE, TILE, TRIM, WOOD, facing, finish, grow, kit, lift, plan, ring, sides } from "./valencia-kit.mjs";

const { PI, cos, sin, abs, hypot } = Math, k = kit(), { s } = k;
/** The middle of the crossing. The first axis runs along the nave to the apse, the second to the north door. */
const AT = [39.4757689, -0.3749405], TURN = 49.3, NAVE = 21, ARMS = 21;
const gothic = (u, y, wide, tall, o = {}) => k.hole(u, y, wide, tall, { rise: wide * 1.05, bars: wide > 1.4 ? 1 : 0, deep: 0.6, ...o });
const rail = (p, y, skip, m = TRIM) => sides(p).forEach((f, i) => { if (skip?.(f, i)) return; const h = f.long / 2; k.block(m, f, -h, h, y + 0.85, y + 1.05, -0.3, 0); k.block(m, f, -h, h, y, y + 0.15, -0.3, 0); k.row(m, f, -h, h, 0.55, 0.18, y + 0.15, y + 0.85, -0.24, -0.06); });

// Side chapels and aisles, with low domes over the chapels on both sides.
const north = plan("-71.1,8 -8.5,7.5 -8.6,23.5 -9.4,23.5 -9.5,25.7 -16.1,25.8 -19.3,25.6 -19.2,23.3 -22.7,23.2 -23.9,24.4 -30.3,24.4 -32.9,23.1 -37,23.1 -37,25.6 -43.7,25.7 -46.8,25.5 -46.7,23 -50.6,23 -51.8,24.2 -58.2,24.2 -60.8,23 -60.8,21.6 -71.1,20.9");
const south = plan("-68.5,-9.5 -68.5,-22.8 -66.7,-25.5 -64.3,-26.5 -46.9,-25.7 -46,-35 -26.7,-30.4 -20.5,-29.9 -8.7,-29 -8.4,-7.4 -62,-7.4");
k.body(STONE, north, 0, 11.4, { ledge: 0.25, holes: (f) => (f.out[1] > 0.9 && f.long > 5 ? [k.hole(0, 4.6, 1.3, 3.2)] : []) });
k.body(STONE, plan("-62,7.4 -8.5,7.4 -8.5,16.4 -62,16.4"), 11, 13.5, { ledge: 0.2 });
k.body(STONE, south, 0, 13.5, { ledge: 0.25, holes: (f) => (f.long > 10 && f.out[1] < -0.5 ? k.line(f, 2, (u) => k.hole(u, 7, 1.3, 3)) : []) });
for (const [u, v, y] of [[-55.6, 19.7, 11.4], [-41.5, 20.1, 11.4], [-27.7, 19.9, 11.4], [-13.9, 20.4, 11.4], [-54, -20.6, 13.5], [-41.9, -20.8, 13.5], [-28.2, -20.6, 13.5], [-14.2, -21.1, 13.5]]) {
  const drum = ring(u, v, 4.35, 8, 22.5); k.body(STONE, drum, y, y + 1.6, { top: TRIM, ledge: 0.2 });
  k.dome(BLUE, u, v, 4, y + 1.6, 2.7); k.turned(TRIM, u, v, [[0.5, y + 4.2], [0.5, y + 4.9], [0.62, y + 5], [0.05, y + 5.6]], 8);
}
// Nave, arms and choir.
const nave = plan("-63.5,-7.4 -8.4,-7.4 -8.4,7.4 -63.5,7.4"), arms = plan("-8.6,-29 8.4,-29 8.4,29 -8.7,29"), choir = plan("8.4,-7.7 14,-7.6 18.6,-2.9 18.6,3.1 14.2,7.6 8.4,7.6"), bays = [-55.6, -41.8, -28, -14.6];
k.body(STONE, nave, 0, NAVE, { ledge: 0.3, holes: (f) => (abs(f.out[1]) > 0.9 ? bays.map((b) => gothic((b + 35.95) * (f.out[1] < 0 ? 1 : -1), 14.8, 2.2, 4.6)) : []) });
// A photo shows sky over the round gallery, so the choir and the walk around it are lower than the map says.
k.body(STONE, choir, 0, 17.6, { ledge: 0.3, holes: (f) => (f.long > 5 ? [gothic(0, 13.6, 1.5, 3)] : []) });
k.gable(TILE, [-62.8, 0], [-8, 0], 6.4, NAVE + 0.05, NAVE + 1.5, STONE);
for (const u of [-62, -49, -35.1, -21.1]) for (const g of [-1, 1]) { const f = sides(g > 0 ? [[u + 0.6, 7.4], [u + 0.6, 18.4]] : [[u - 0.6, -7.4], [u - 0.6, -18.4]])[0], h = f.long / 2; k.slab(STONE, f, [[-h, 11], [h, 11], [h, 15], [-h, 19.6]], -1.2, 0); }
const doors = { n: 0.2, s: 0 };
k.body(STONE, arms, 0, ARMS, { ledge: 0.35, holes: (f) => {
  if (f.out[1] > 0.9) return [k.hole(doors.n, 0.4, 8.4, 9.6, { rise: 6, deep: 0.05, open: true })];
  if (f.out[1] < -0.9) return [k.portal(doors.s, 0.4, 5.6, 6.6, 2.8, { steps: 4, step: 0.38 }), ...[-3.4, 0, 3.4].map((u) => gothic(u, 11.4, 1.5, 5.6))];
  return [];
} });
for (const g of [-1, 1]) k.gable(TILE, [0, g * 8], [0, g * 28.4], 7.2, ARMS + 0.05, ARMS + 1.5, STONE);
{ // The Apostles' door: a stone front that stands out, with a row of niches over the arch, and above it the round window with its star between two tall posts.
  const f = facing(arms, 0, 1), c = doors.n, out = 0.95, w = 6.6, steps = 5, step = 0.45; k.now = f;
  k.wall(TRIM, f, c - w, c + w, 0, 10.2, out, [k.portal(c, 0.4, 8.4, 9.6, 6, { steps, step, fill: TRIM })]); k.block(WOOD, f, c - 1.75, c + 1.75, 0.4, 5.1, -1.3, -1.2); k.block(TRIM, f, c - 2, c + 2, 5.1, 5.45, -1.3, -1.1);
  for (const g of [-1, 1]) { const u = c + g * w; s.quad(TRIM, ...(g > 0 ? [f.at(u, 0, out), f.at(u, 0, 0), f.at(u, 10.2, 0), f.at(u, 10.2, out)] : [f.at(u, 0, 0), f.at(u, 0, out), f.at(u, 10.2, out), f.at(u, 10.2, 0)])); }
  k.wall(TRIM, f, c - w, c + w, 10.2, 12.4, 0.55, Array.from({ length: 10 }, (_, i) => k.hole(c + (i - 4.5) * 1.06, 10.35, 0.8, 1.85, { rise: 0.6, deep: 0.35, fill: STONE })));
  k.block(TRIM, f, c - w, c + w, 12.4, 12.65, -0.1, 0.75); k.block(TRIM, f, c - w, c + w, 10, 10.25, 0, 1.05);
  k.slab(TRIM, f, [[c - 2.4, 9.9], [c + 2.4, 9.9], [c, 12.4]], 0.5, 1); for (const g of [-1, 1]) { s.bar(TRIM, f.at(c + g * 4.5, 7.7, 1.05), f.at(c, 12.5, 1.05), 0.34, 0.3); k.block(TRIM, f, c + g * 5 - 0.32, c + g * 5 + 0.32, 0, 13.4, 0, 1.35); k.block(TRIM, f, c + g * 6.3 - 0.3, c + g * 6.3 + 0.3, 0, 12.7, 0, 1.15); }
  // The upper wall: two posts to the top, thin ribs between them, and the round window under a gable.
  for (const g of [-1, 1]) { k.block(TRIM, f, c + g * 4.9 - 0.5, c + g * 4.9 + 0.5, 12.6, 18.4, 0, 0.6); k.block(TRIM, f, c + g * 4.9 - 0.42, c + g * 4.9 + 0.42, 18.4, ARMS + 0.9, -0.4, 0.45); }
  k.block(TRIM, f, c - 4.4, c + 4.4, 12.6, ARMS, -0.1, 0.04); for (let i = 0; i <= 14; i++) { const u = c - 4.2 + i * 0.6; k.block(TRIM, f, u - 0.05, u + 0.05, 13, ARMS - 0.7, 0.04, 0.12); } k.block(TRIM, f, c - 4.4, c + 4.4, ARMS - 0.6, ARMS, 0, 0.3);
  const y = 15.1, r = 2.85, at = (q, a, d) => f.at(c + q * sin(a * 2 * PI), y + q * cos(a * 2 * PI), d);
  for (let i = 0; i < 32; i++) { s.tri(DARK, f.at(c, y, 0.14), at(r, (i + 1) / 32, 0.14), at(r, i / 32, 0.14)); s.quad(TRIM, at(r, i / 32, 0.13), at(r, (i + 1) / 32, 0.13), at(3.5, (i + 1) / 32, 0.13), at(3.5, i / 32, 0.13)); }
  k.hoop(TRIM, f, [c, y], [[3.65, 0.04], [3.55, 0.5], [3.3, 0.5], [3.1, 0.3], [r, 0.3], [r - 0.12, 0.14]], 32);
  for (let i = 0; i < 6; i++) { s.bar(TRIM, at(r, i / 6, 0.24), at(r, (i + 2) / 6, 0.24), 0.14, 0.14); const q = (i + 0.5) / 6; k.hoop(TRIM, f, [c + 2.35 * sin(q * 2 * PI), y + 2.35 * cos(q * 2 * PI)], [[0.42, 0.14], [0.4, 0.24], [0.3, 0.24], [0.28, 0.14]], 10); }
  k.hoop(TRIM, f, [c, y], [[0.45, 0.14], [0.42, 0.24], [0.3, 0.24], [0.28, 0.14]], 12); for (let i = 0; i < 12; i++) s.bar(TRIM, at(0.4, i / 12, 0.2), at(1.42, i / 12, 0.2), 0.09, 0.09); k.hoop(TRIM, f, [c, y], [[1.5, 0.14], [1.47, 0.24], [1.38, 0.24], [1.35, 0.14]], 24);
  k.slab(TRIM, f, [[c - 1.9, 18.3], [c + 1.9, 18.3], [c, 20.9]], 0, 0.35); for (const g of [-1, 1]) s.bar(TRIM, f.at(c + g * 3.9, 15.9, 0.4), f.at(c, 21, 0.4), 0.32, 0.4);
}
rail(arms, ARMS, (q) => q.out[1] > -0.5);
// The lantern over the crossing: two rows of windows on eight sides.
{
  const p = plan("3.2,7.2 -3.2,7.2 -7.3,2.9 -7.3,-2.9 -3.2,-7.2 3.2,-7.2 7.3,-2.9 7.3,2.9"), top = 35.7, foot = grow(p, 0.55);
  k.body(STONE, foot, 20, 22.6, { top: TRIM });
  const wide = (f) => f.long - 2.1, veil = "glass #8a8069"; // Thin alabaster behind stone tracery.
  k.body(STONE, p, 22, top, { top: false, holes: (f) => [k.hole(0, 23.2, wide(f), 5.1, { rise: wide(f) * 0.72, bars: 3, deep: 0.5, fill: veil }), k.hole(0, 29.2, wide(f), 5, { rise: wide(f) * 0.72, bars: 3, deep: 0.5, fill: veil })] });
  k.string(p, 28.9, 0.25, 0.4); k.ledge(TRIM, p, [[0, top - 0.5], [0.4, top - 0.25], [0.4, top], [0, top]]); for (const f of sides(p)) for (const g of [-1, 1]) s.bar(TRIM, f.at(g * wide(f) * 0.56, 32, 0.1), f.at(0, top - 0.3, 0.1), 0.26, 0.26);
  for (const [x, y] of grow(p, 0.1)) k.turned(TRIM, x, y, [[0.62, 21.5], [0.62, 28.8], [0.5, 29.1], [0.5, 32], [0.6, 32.2], [0.04, top - 0.4]], 6);
  k.lid(FLAT, p, top); k.cone(TILE, grow(p, -0.7), top + 0.05, top + 2.2); k.turned(TRIM, 0, 0, [[0.45, top + 2], [0.45, top + 2.8], [0.05, top + 3.3]], 8);
}
// The walk around the choir with its ring of chapels, and the arcades of the Renaissance gallery around them.
const walk = plan("8.4,-16.7 17.4,-15.3 21.9,-12.3 26,-6.6 27.1,-0.3 26,6.1 22.1,11.3 16.7,15.3 10.7,16.5 8.4,16.4"), back = plan("8.2,-28.8 21.6,-28.6 27.1,-25.4 34.5,-21.1 34.6,-9.1 32,4 31.7,6 30,10.6 27.1,15.9 24.5,20.1 21.5,23.9 18.1,27 13.6,28.8 8.2,28.9");
k.body(STONE, walk, 0, 13.2, { top: TILE, ledge: 0.25 });
for (const [u, v] of [[17.4, -15.3], [21.9, -12.3], [26, -6.6], [27.1, -0.3], [26, 6.1], [22.1, 11.3], [16.7, 15.3]]) { const l = hypot(u, v), a = [u, v].map((x) => x * (1 - 0.4 / l)), b = [u, v].map((x) => x * (1 + 2.6 / l)), f = sides([a, b])[0], h = f.long / 2; k.slab(STONE, f, [[-h, 11], [h, 11], [h, 12.6], [-h, 14]], -0.5, 0.5); }
{
  const gallery = (f) => f.out[0] * 0.8 + f.out[1] > 0.35 && f.long > 2.5 && f.mid[1] > 5, DECK = 10.5, LINE = 15, inner = sides(grow(back, -0.5));
  // Below, a closed wall with shallow arches and one small window to a bay. Then dark arches, two to a bay.
  k.body(STONE, back, 0, DECK, { holes: (f) => {
    if (gallery(f)) return [k.hole(0, 0.6, f.long - 1.3, 5, { rise: (f.long - 1.3) / 2 - 0.05, deep: 0.15, fill: STONE }), ...k.line(f, 2, (u) => k.hole(u, 6.5, f.long / 2 - 1.05, 3.4, { rise: (f.long / 2 - 1.05) / 2, deep: 0.5, fill: DARK }), 0.1)];
    return f.long > 7 ? k.line(f, 2, (u) => k.hole(u, 6, 1.2, 2.6)) : [];
  } });
  k.body(STONE, plan("8.2,-28.8 21.6,-28.6 27.1,-25.4 34.5,-21.1 34.6,-9.1 32,4 8.2,4"), DECK - 0.05, 12.6);
  // On top, a thin arcade open to the sky, on pairs of columns.
  sides(back).forEach((f, i) => {
    if (!gallery(f)) return;
    k.block(DARK, f, -0.5, 0.5, 2.1, 3.5, -0.14, -0.08);
    for (const [y, m] of [[6.1, TRIM], [10.5, TRIM], [LINE - 0.2, TRIM]]) k.mould(m, f, -f.long / 2, f.long / 2, [[0, y - 0.25], [0.35, y - 0.05], [0.35, y + 0.15], [0, y + 0.25]]);
    const half = f.long / 2, wide = half - 1.25, cut = (deep) => [...[-1, 1].map((g) => k.hole((g * half) / 2, 11.2, wide, 3.1, { rise: wide / 2, deep, open: true, side: TRIM })), k.hole(0, 11.2, 0.5, 1.9, { deep, open: true, side: TRIM }), k.hole(0, 13.5, 0.5, 0.65, { deep, open: true, side: TRIM })];
    k.face(TRIM, f, DECK, LINE, cut(0.5)); const g = inner[i], flip = { ...g, at: (u, y, d = 0) => g.at(-u, y, -d) }; k.now = flip; k.wall(TRIM, flip, -g.long / 2, g.long / 2, DECK, LINE, 0, cut(0.01)); k.now = f;
    const [a, b, c, d] = [f.at(-half, LINE), f.at(half, LINE), g.at(g.long / 2, LINE), g.at(-g.long / 2, LINE)]; s.quad(TRIM, a, b, c, d);
  });
  k.body(STONE, plan("8.4,-28.6 21.6,-28.6 27.1,-25.4 27,-18.8 8.4,-19.8"), 12.5, 16, { ledge: 0.2 });
}
// The chapel of the Holy Chalice, square and heavy, with a tiled roof.
{
  const p = plan("-63.5,-43.6 -45.9,-43 -46.9,-25.7 -64.3,-26.5"); k.body(STONE, p, 0, 15.2, { ledge: 0.3, holes: (f) => (f.long > 14 ? [gothic(0, 7.6, 1.7, 5)] : []) });
  s.skin(TILE, [lift(p, 15.2), lift(grow(p, -8), 18)]); for (const [u, v] of p) { const c = [u + (u < -55 ? 0.5 : -0.5), v + (v < -35 ? 0.5 : -0.5)]; k.body(STONE, ring(...c, 1.5, 4, 45), 0, 13.6, { top: TRIM }); }
  k.turned(STONE, -56.5, -27.2, [[1.1, 12], [1.1, 15.8], [1.25, 16], [1.05, 16.1]], 12); k.turned(TILE, -56.5, -27.2, [[1.2, 16], [0.03, 18]], 12);
}
// The baroque front, a curved wall between two wings.
{
  const bow = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [-65.6 + 0.9 * sin(t * PI), 4.7 - 9.3 * t]; });
  const wing = (a, b, holes) => { const f = sides([a, b])[0]; k.face(STONE, f, 0, NAVE, holes(f)); k.mould(TRIM, f, -f.long / 2, f.long / 2, [[0, 10], [0.4, 10.4], [0.4, 10.8], [0, 11]]); k.mould(TRIM, f, -f.long / 2, f.long / 2, [[0, 20.2], [0.45, 20.6], [0.45, 21], [0, 21]]); };
  wing([-69.8, 7.6], bow[0], () => [k.hole(0, 1.2, 1.3, 3.4, { rise: 0.65, fill: STONE })]); wing(bow[6], [-68.8, -9.2], () => [k.hole(0, 1.2, 1.3, 3.4, { rise: 0.65, fill: STONE })]);
  k.lid(FLAT, [[-69.8, 7.6], ...bow, [-68.8, -9.2], [-62.5, -9.2], [-62.5, 7.6]], NAVE);
  k.face(STONE, sides([[-68.8, -9.2], [-62, -9.2]])[0], 0, NAVE); k.face(STONE, sides([[-62, 9], [-69.8, 7.6]])[0], 0, NAVE);
  const all = [...bow, [-62.8, -4.6], [-62.8, 4.7]]; sides(all).forEach((f, i) => { if (i < 6) return k.face(STONE, f, 0, 30); if (i !== 6) k.face(STONE, f, NAVE, 30); else k.face(STONE, f, NAVE, 30); }); k.lid(FLAT, all, 30);
  // Door, window and the curved top stand on a flat face in the middle.
  const f = sides([[-65.35, 1.9], [-65.35, -1.8]])[0], doorway = sides([[-65.3, 4.6], [-65.3, -4.5]])[0];
  k.face(TRIM, f, 0, 29.6, [k.hole(0, 0.5, 2.7, 6.4, { rise: 1.35, fill: WOOD, deep: 0.35 })]);
  for (const side of [-1, 1]) k.block(TRIM, f, side * 1.85 - 0.05, side * 1.85 + 0.05, 0, 29.6, -1, 0);
  const oval = (q, d) => Array.from({ length: 24 }, (_, i) => f.at(q * 1.25 * cos((i / 12) * PI), 15.2 + q * 1.9 * sin((i / 12) * PI), d)), o = oval(1, 0.03), r = oval(1.22, 0.12); for (let i = 0; i < 24; i++) { const n = (i + 1) % 24; s.tri(DARK, f.at(0, 15.2, 0.03), o[i], o[n]); s.quad(TRIM, r[i], r[n], o[n], o[i]); }
  for (const [y0, y1, w] of [[0.9, 9.6, 0.48], [11.2, 19.6, 0.42], [21.4, 28.6, 0.34]]) for (const u of [-3.9, -2.6, 2.6, 3.9]) { const x = doorway.at(u, 0, 0.35); k.turned(TRIM, x[0], -x[2], [[w * 1.35, y0 - 0.9], [w * 1.35, y0], [w, y0 + 0.2], [w * 0.88, y1 - 0.7], [w * 1.4, y1], [w * 1.4, y1 + 0.1]], 12); }
  for (const y of [10, 20.2, 29.2]) k.block(TRIM, doorway, -4.7, 4.7, y, y + 0.8, -0.6, 1);
  const top = [[-4.5, 30], [4.5, 30], [4.2, 31.2], [3, 31.9], [2.5, 33.4], [1.5, 34.7], [0, 35.2], [-1.5, 34.7], [-2.5, 33.4], [-3, 31.9], [-4.2, 31.2]]; k.slab(STONE, doorway, top, -0.9, 0.2); for (let i = 1; i < 10; i++) s.bar(TRIM, doorway.at(...top[i], 0), doorway.at(...top[i + 1], 0), 0.6, 0.35); s.bar(IRON, doorway.at(0, 35.2, -0.3), doorway.at(0, 36.6, -0.3), 0.14); s.bar(IRON, doorway.at(-0.4, 36.1, -0.3), doorway.at(0.4, 36.1, -0.3), 0.12);
  // The iron fence in front.
  const line = [[-70.3, 5], [-68.6, 5.2], [-66.8, 4.2], [-66.3, 3]], posts = [line, line.map(([u, v]) => [u, -v])]; for (const l of posts) for (let i = 0; i < 3; i++) for (const y of [0.7, 3.4]) s.bar(IRON, [l[i][0] - 1.6, y, -l[i][1]], [l[i + 1][0] - 1.6, y, -l[i + 1][1]], 0.09); for (const l of posts) for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) { const q = (n) => l[i][n] + ((l[i + 1][n] - l[i][n]) * j) / 5; s.bar(IRON, [q(0) - 1.6, 0, -q(1)], [q(0) - 1.6, 3.8, -q(1)], 0.07); }
}
// The Micalet. Each of its eight sides is an eighth of 50.85 m.
{
  const [u, v] = [-75.95, 12.15], R = 50.85 / 8 / 2 / sin(PI / 8), A = 8.7, p = ring(u, v, R, 8, A), H = 49.8, bell = [37.2, 47.6], inner = grow(p, -1.5), windows = (deep) => (f) => [k.hole(0, 38.4, 2.3, 7.6, { rise: 2, deep, open: true, side: TRIM, sill: true })];
  k.body(STONE, p, 0, bell[0], { top: false, holes: (f, i) => [...(i % 2 ? [k.hole(0, 8 + i * 1.3, 0.35, 1.2, { fill: DARK })] : []), ...([1, 4].includes(i) ? [gothic(0, 28.6, 1.2, 3.2)] : []), ...(i === 5 ? [gothic(0, 18.4, 1.1, 2.8)] : [])] });
  sides(p).forEach((f) => k.face(STONE, f, bell[0], H, windows(1.5)())); sides([...inner].reverse()).forEach((f) => k.face(STONE, f, bell[0], bell[1], windows(0.02)())); k.lid(FLAT, inner, bell[0]); k.lid(STONE, inner, bell[1], true); k.lid(FLAT, p, H);
  for (const y of [13.4, 25.6, 36.6]) k.string(p, y, 0.28, 0.5);
  k.ledge(TRIM, p, [[0, H - 0.8], [0.45, H - 0.3], [0.45, H], [0, H]]); rail(grow(p, 0.4), H);
  // A gable of tracery over each window, and the ribs on the corners.
  for (const f of sides(p)) { for (const g of [-1, 1]) s.bar(TRIM, f.at(g * 1.75, 43.4, 0.12), f.at(0, 48.2, 0.12), 0.28, 0.24); for (const g of [-1, 1]) k.block(TRIM, f, g * 1.85 - 0.13, g * 1.85 + 0.13, 37.2, 45.2, 0, 0.18); const m = f.at(0, 0, -2.3), c = [m[0], -m[2]]; if (f !== sides(p)[0]) k.turned(BRONZE, ...c, [[0.95, 40.2], [0.88, 40.45], [0.62, 41], [0.52, 41.7], [0.42, 42.1], [0.05, 42.25]], 14); s.bar(WOOD, f.at(-1.5, 42.6, -2.3), f.at(1.5, 42.6, -2.3), 0.4, 0.7); }
  for (const c of ring(u, v, R + 0.12, 8, A)) k.turned(STONE, ...c, [[0.72, 0], [0.72, H - 0.5]], 8);
  // The stone bell cote of the clock on the terrace.
  const cote = ring(u, v, 1, 4, 0).map((q, i) => { const a = (30 * PI) / 180, [x, y] = [[-2.1, -1.2], [2.1, -1.2], [2.1, 1.2], [-2.1, 1.2]][i]; return [u + x * cos(a) - y * sin(a), v + x * sin(a) + y * cos(a)]; }), open = (y, w, t, d) => (f) => (f.long > 3 ? [k.hole(0, y, w, t, { rise: w / 2, deep: d, open: true, sill: true })] : []);
  k.body(TRIM, cote, H, 57, { top: STONE, holes: open(51.6, 2.2, 4, 1.2), ledge: 0.3 }); const c2 = grow(cote, -0.65), [cu, cv] = [u, v];
  k.turned(BRONZE, cu, cv, [[0.85, 52.3], [0.78, 52.5], [0.5, 53.2], [0.4, 53.9], [0.05, 54.1]], 14); s.bar(WOOD, [cu - 0.9, 54.4, -cv], [cu + 0.9, 54.4, -cv], 0.3);
  k.body(TRIM, c2, 57, 60.2, { top: STONE, holes: open(57.6, 1.3, 2, 0.55), ledge: 0.22 }); k.cone(TRIM, grow(c2, 0.1), 60.2, 61.7); k.turned(BRONZE, cu, cv, [[0.45, 57.9], [0.28, 58.4], [0.22, 58.9], [0.04, 59]], 10);
  s.bar(IRON, [cu, 61.5, -cv], [cu, 63, -cv], 0.14); s.bar(IRON, [cu - 0.45, 62.4, -cv], [cu + 0.45, 62.4, -cv], 0.12);
}
await finish(k, TURN, {
  id: "valencia-cathedral", name: "Valencia Cathedral and the Micalet", building: "w135630267", deep: 1.6, replaces: ["w625039852"], at: AT,
  notes: "Plan and most roof levels from OpenStreetMap. Published: the Micalet is 50.85 m to its terrace (city of Valencia) and 63 m in all (Wikipedia), the lantern ends 35.7 m above the floor and the baroque front is over 36 m (University of Valencia). The Apostles' front, the round gallery and the lantern were compared with a photo, and the gallery's levels and the lower choir roof are estimated from it. The other windows and doors, the small domes and the bell cote are estimated without one. Statues are left out.",
});

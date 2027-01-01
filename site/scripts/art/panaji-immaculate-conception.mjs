// Our Lady of the Immaculate Conception, Panaji: a white church above the town's main square, with a zigzag stair of 78 steps in front.
//   node --experimental-strip-types site/scripts/art/panaji-immaculate-conception.mjs places/in/panaji
import { box, goan, groundAt, PAVE, put, sides, WOOD } from "./panaji-kit.mjs";

const AT = [15.498545, 73.829736], TURN = -2.3, m = goan();
// The ground falls toward the square. The stair starts on the map's own ground there, and whatever its steps rise above the slope becomes the terrace's wall.
const g = groundAt(process.argv[2], AT) ?? ((x) => Math.max(-6, Math.min(3, x * 0.13))), spin = (x, y) => { const a = (TURN * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };
const G = (x, y) => g(...spin(x, y)), RISE = 0.165, STEPS = 45, FOOT = (G(-54, -3) + G(-54, 3)) / 2, B = FOOT + STEPS * RISE, DEEP = Math.min(FOOT, G(-45, -14), G(-45, 14)) - 3;
console.log(`Foot of the stair ${FOOT.toFixed(1)} m, terrace ${B.toFixed(1)} m from the ground at the church, which is ${G(0, 0).toFixed(1)} m.`);
const up = (y) => B + y, WHITE = "paint #f4f2ee", LIME = WHITE, TRIM = WHITE, BLUE = "paint #2f6db5", ORANGE = "wood #9a5a2c";
/** A round lamp on a short post. */
const lamp = (x, y, h) => { m.square(LIME, x, y, [[0.24, h], [0.24, h + 1.25], [0.32, h + 1.3], [0.32, h + 1.42], [0.09, h + 1.5], [0.07, h + 1.8]]); m.turned(WHITE, x, y, [[0.06, h + 1.75], [0.2, h + 1.85], [0.27, h + 2.02], [0.2, h + 2.2], [0.01, h + 2.29]], 10); };

// The terrace, with a plain white wall.
const T = box(-33, 22.5, -9.6, 9.6), WIDE = box(-33, -21.6, -12.4, 12.4);
for (const p of [T, WIDE]) { m.mass(LIME, p, DEEP, up(-0.02), PAVE); m.ledge(TRIM, p, [[0, up(-0.5)], [0.16, up(-0.4)], [0.16, up(-0.1)], [0, up(0)]]); }
for (const [i, a, b] of [[0, -5.6, 5.4], [2, -5.4, 5.6]]) m.railing(LIME, sides(WIDE)[i], a, b, up(0), up(0), { d: -0.2 });
for (const i of [0, 2]) { const f = sides(box(-21.6, 22.5, -9.6, 9.6))[i]; m.block(LIME, f, -f.long / 2, f.long / 2, up(0), up(0.9), -0.3, 0); }

// The stair. The tourism office counts 78 steps. Climbing all of them would lift the terrace far higher than in the photo, so they are both sides together: 12 in the middle and 33 on each side.
// One flight climbs from the square to the middle landing. From there it splits twice to the sides and meets again, so there are four side landings.
{
  const W = 3, w = (x0, x1, y0, y1, h) => m.mass(LIME, box(x0, x1, y0, y1), DEEP, up(h) - 0.01, PAVE), tread = 0.4;
  const h0 = -STEPS * RISE, n = [12, 11, 11, 11], h1 = h0 + n[0] * RISE, h2 = h1 + n[1] * RISE, h3 = h2 + n[2] * RISE;
  /** Steps along y from the middle to one side, or back. `e` is the side. */
  const flight = (x0, x1, y0, y1, a, count, e) => { const step = (y1 - y0) / count; for (let i = 0; i < count; i++) { const p = [y0 + step * i, y0 + step * (i + 1)].map((v) => v * e).sort((q, r) => q - r); w(x0, x1, ...p, a + (i + 1) * RISE); } };
  for (let i = 0; i < n[0]; i++) { const x = -51.72 + i * tread; w(x, x + tread + (i === n[0] - 1 ? 0.01 : 0), -2.6, 2.6, h0 + (i + 1) * RISE); }
  const X = [-46.92, -42.9, -38, -33];
  w(X[0], X[1], -3.2, 3.2, h1);
  const y0 = 3.2, y1 = y0 + n[1] * tread, end = 12.6;
  for (const e of [-1, 1]) {
    flight(X[0] + 0.6, X[1], y0, y1, h1, n[1], e); w(X[0] + 0.6, X[2], ...[y1 * e, end * e].sort((a, b) => a - b), h2);
    flight(X[1], X[2], y1, y0, h2, n[2], e); flight(X[2], X[3], y0, y1, h3, n[3], e); w(X[2], X[3], ...[y1 * e, end * e].sort((a, b) => a - b), 0);
    // Railings on the outer edge of every flight, seen from the square.
    const rail = (x, a, b, p, q) => { const f = sides(box(x, x + 1, Math.min(a, b) * 1, Math.max(a, b)))[3], L = a > b; m.railing(LIME, f, -Math.abs(b - a) / 2, Math.abs(b - a) / 2, up(L ? p : q), up(L ? q : p), { d: -0.15 }); };
    rail(X[0] + 0.6, e * y0, e * y1, h1, h2); rail(X[0] + 0.6, e * y1, e * end, h2, h2); rail(X[1], e * y1, e * y0, h2, h3); rail(X[2], e * y0, e * y1, h3, 0); rail(X[2], e * y1, e * end, 0, 0);
    const s = sides(box(X[0] + 0.6, X[2], -end, end))[e < 0 ? 0 : 2]; m.railing(LIME, s, -s.long / 2, s.long / 2, up(h2), up(h2), { d: -0.15 });
    const c = sides(box(-51.72, X[0], -2.6, 2.6))[e < 0 ? 0 : 2], L = c.long / 2; m.railing(LIME, c, -L, L, up(e < 0 ? h0 : h1), up(e < 0 ? h1 : h0), { d: -0.12 });
    for (const [x, y] of [[X[0], e * 3], [X[0] + 0.7, e * (end - 0.3)], [X[2], e * (end - 0.3)]]) lamp(x, y, up(x === X[2] ? 0 : y === e * 3 ? h1 : h2));
    lamp(X[0] + 0.8, e * (y1 + 0.1), up(h2)); lamp(X[2] + 0.2, e * (y1 + 0.1), up(0)); lamp(X[1] + 0.2, e * y0, up(h3));
  }
  w(X[1], X[2], -y0, y0, h3); { const f = sides(box(X[1], X[2], -y0, y0))[3]; m.railing(LIME, f, -y0, y0, up(h3), up(h3), { d: -0.15 }); const t = sides(box(X[2], X[3], -y0, y0))[3]; m.mass(LIME, box(X[2], X[3], -y0, y0), DEEP, up(-0.01), PAVE); m.railing(LIME, t, -y0, y0, up(0), up(0), { d: -0.15 }); }
  // The blue balcony on the middle landing, and the tall white plinth behind it. The statue on top is from 1954, so only a plain figure stands for it.
  { const f = sides(box(X[1] - 1.2, X[1], -1.3, 1.3))[3]; m.mass(BLUE, box(X[1] - 1.2, X[1], -1.3, 1.3), up(h3 - 0.35), up(h3)); for (const q of sides(box(X[1] - 1.2, X[1], -1.3, 1.3)).filter((_, n) => n !== 1)) { const L = q.long / 2; for (const y of [0.05, 1]) m.block(BLUE, q, -L, L, up(h3 + y), up(h3 + y + 0.12), -0.1, 0); const n = Math.round(q.long / 0.42); for (let a = 0; a < n; a++) { const u = -L + (q.long * a) / n, v = u + q.long / n; m.s.bar(BLUE, q.at(u, up(h3 + 0.1), -0.05), q.at(v, up(h3 + 1.05), -0.05), 0.06, 0.06); m.s.bar(BLUE, q.at(v, up(h3 + 0.1), -0.05), q.at(u, up(h3 + 1.05), -0.05), 0.06, 0.06); } } m.slab(LIME, f, [[-0.8, up(h3 - 1)], [0.8, up(h3 - 1)], [1.2, up(h3 - 0.35)], [-1.2, up(h3 - 0.35)]], -1.2, -0.25); }
  m.square(LIME, X[1] + 1.1, 0, [[0.8, up(h3)], [0.8, up(h3) + 0.5], [0.58, up(h3) + 0.6], [0.52, up(h3) + 2.7], [0.72, up(h3) + 2.85], [0.72, up(h3) + 3.05], [0.5, up(h3) + 3.1], [0.45, up(h3) + 3.4]]);
  m.turned(WHITE, X[1] + 1.1, 0, [[0.3, up(h3) + 3.4], [0.33, up(h3) + 3.9], [0.27, up(h3) + 4.5], [0.12, up(h3) + 4.75], [0.15, up(h3) + 4.9], [0.01, up(h3) + 5.08]], 10);
}

// The front: two stories of five bays, then an open tower with a balustrade on each side and, between them, a gable with a niche below and the bell above.
{
  const b = box(-21.2, -19.4, -7.75, 7.75), f = sides(b)[3], half = f.long / 2, L = [0, 5.2, 10.8], holes = [], bays = [-6.05, -3.35, 0, 3.35, 6.05];
  for (const u of bays) {
    holes.push(m.hole(f, u, up(0.15), u ? 1.25 : 1.9, u ? 2.7 : 3.7, { arch: !u, back: u ? ORANGE : WOOD, sill: false, line: 0.2 })); holes.push(m.hole(f, u, up(6.35), u ? 1.05 : 1.45, u ? 1.6 : 2.4, { bars: true, line: 0.2, arch: !u, back: ORANGE }));
    if (u) { m.pediment(LIME, f, u, 1.9, up(3.2), 0.85, 0.3); m.block(LIME, f, u - 0.85, u + 0.85, up(8.3), up(8.45), 0, 0.22); m.block(LIME, f, u - 0.7, u + 0.7, up(5.5), up(6.05), 0, 0.1); }
  }
  m.wall(LIME, f, -half, half, up(0), up(L[2]), 0, holes); for (const q of sides(b).filter((_, i) => i !== 3)) m.wall(LIME, q, -q.long / 2, q.long / 2, up(0), up(L[2]), 0); m.lid(LIME, b, up(L[2]));
  for (const [y, h] of [[L[1] - 0.2, 0.4], [9.1, 0.45], [L[2] - 0.5, 0.55]]) m.cornice(LIME, f, -half, half, up(y), { h, out: 0.45 });
  for (const u of [-7.4, -4.7, -1.75, 1.75, 4.7, 7.4]) { m.pilaster(LIME, f, u, 0.6, up(0), up(L[1] - 0.2), 0.28); m.pilaster(LIME, f, u, 0.55, up(L[1] + 0.2), up(9.1), 0.24); }
  for (const e of [-1, 1]) {
    const cy = e * 5.8, t = box(-21.2, -17.3, cy - 1.95, cy + 1.95), y0 = L[2], y1 = 14.9;
    for (const q of sides(t)) { m.wall(LIME, q, -1.95, 1.95, up(y0 - 2), up(y1), 0, [m.hole(q, 0, up(y0 + 0.45), 1.35, 2.85, { arch: true, sky: true, deep: 0.5, line: 0.18 })]); for (const u of [-1.6, 1.6]) m.pilaster(LIME, q, u, 0.55, up(y0), up(y1 - 0.4), 0.16); m.cornice(LIME, q, -1.95, 1.95, up(y1 - 0.4), { h: 0.45, out: 0.35 }); m.railing(LIME, q, -1.75, 1.75, up(y1 + 0.05), up(y1 + 0.05), { h: 1.05, d: -0.15 }); }
    m.lid(LIME, box(-20.7, -17.8, cy - 1.45, cy + 1.45), up(y1 - 0.8), true); m.lid(LIME, t, up(y1 + 0.04)); m.lid(LIME, t, up(y0 + 0.02));
    for (const [x, y] of [[-21, cy - 1.75], [-21, cy + 1.75], [-17.5, cy - 1.75], [-17.5, cy + 1.75]]) m.ball(LIME, x, y, up(y1 + 1), 1.25);
    m.turned("metal #8d8a80", -19.25, cy, [[0.42, up(y0 + 1.1)], [0.36, up(y0 + 1.25)], [0.26, up(y0 + 1.6)], [0.2, up(y0 + 1.9)], [0.05, up(y0 + 2)]], 12); m.s.bar(WOOD, [-19.25, up(y0 + 2.05), -cy - 1.5], [-19.25, up(y0 + 2.05), -cy + 1.5], 0.12, 0.12);
  }
  // The niche story with a scroll on each side, then the open arch with the bell, a small spire and a red cross.
  const y0 = L[2], yn = 14.9, y1 = 18.2, c = box(-21.2, -19.6, -2.65, 2.65), d = box(-21.2, -19.6, -2.15, 2.15), front = sides(c)[3];
  for (const [i, q] of sides(c).entries()) { m.wall(LIME, q, -q.long / 2, q.long / 2, up(y0), up(yn), 0, i === 3 ? [m.hole(q, 0, up(y0 + 1.5), 0.85, 1.7, { arch: true, back: BLUE, deep: 0.4, line: 0.25 })] : []); m.cornice(LIME, q, -q.long / 2, q.long / 2, up(yn - 0.4), { h: 0.45, out: 0.35 }); }
  m.lid(LIME, c, up(yn)); for (const u of [-2.3, 2.3]) m.pilaster(LIME, front, u, 0.6, up(y0), up(yn - 0.4), 0.18);
  for (const e of [-1, 1]) { const at = (a) => [e * (2.65 + 1.2 * a), up(y0 + 0.15 + 3.1 * (1 - a) ** 1.7)], pts = Array.from({ length: 8 }, (_, i) => at(i / 7)); m.slab(LIME, front, [[e * 2.65, up(y0)], ...pts.slice().reverse()], -1.2, -0.3); m.hoop(LIME, front, [e * 3.2, up(y0 + 0.72)], [[0.66, -0.3], [0.6, -0.1], [0.4, -0.1], [0.34, -0.28]], 14); }
  for (const i of [3, 1]) { const q = sides(d)[i]; m.wall(LIME, q, -2.15, 2.15, up(yn), up(y1), 0, [m.hole(q, 0, up(yn + 0.15), 2.4, 3.1, { arch: true, sky: true, deep: 0.8, line: 0.2, sill: false })]); for (const u of [-1.75, 1.75]) m.pilaster(LIME, q, u, 0.55, up(yn), up(y1 - 0.45), 0.2);
    for (const e of [-1, 1]) m.block(LIME, q, ...(e < 0 ? [-2.35, -1.2] : [1.2, 2.35]), up(y1 - 0.45), up(y1), 0, 0.35);
    const top = Array.from({ length: 9 }, (_, a) => { const t = (a / 8) * Math.PI; return [2 * Math.cos(t), up(y1 + 1.05 * Math.sin(t))]; }); m.slab(LIME, q, top, -0.8, 0.12); }
  for (const i of [0, 2]) { const q = sides(d)[i]; m.wall(LIME, q, -q.long / 2, q.long / 2, up(yn), up(y1), 0); } m.lid(LIME, d, up(y1));
  m.turned("metal #a3a19a", -20.4, 0, [[0.92, up(yn + 0.3)], [0.8, up(yn + 0.55)], [0.56, up(yn + 1.25)], [0.46, up(yn + 1.75)], [0.15, up(yn + 2)]], 16); m.block(ORANGE, front, -0.7, 0.7, up(yn + 2), up(yn + 2.45), -0.95, -0.65);
  m.square(LIME, -20.4, 0, [[0.95, up(y1 + 0.9)], [0.85, up(y1 + 1.5)], [1, up(y1 + 1.55)], [1, up(y1 + 1.75)], [0.5, up(y1 + 2)], [0.42, up(y1 + 2.9)], [0.6, up(y1 + 2.95)], [0.6, up(y1 + 3.1)], [0.25, up(y1 + 3.5)]]);
  m.cross("paint #a3262a", front, 0, up(y1 + 3.45), 1.45, -0.8, 0.22);
}

// The church behind its front, with lower rooms along the north.
{
  const wall = (b, high, rows, skip = "", pitch = 5) => sides(box(...b)).forEach((f, i) => { const holes = [], n = Math.max(1, Math.floor(f.long / pitch)), step = f.long / n; if (!skip.includes("senw"[i])) for (const [y, w, h] of rows) for (let j = 0; j < n; j++) holes.push(m.hole(f, -f.long / 2 + step * (j + 0.5), up(y), w, h)); m.wall(LIME, f, -f.long / 2, f.long / 2, up(0), up(high), 0, holes); });
  wall([-19.4, 20.4, -7.4, 3.6], 8.6, [[4.6, 1.2, 2.1]], "wn"); m.roof([-19.4, 20.4, -7.4, 3.6], up(8.6), up(12), { hips: "b" });
  wall([-19.4, -4.4, 3.6, 7.4], 4.6, [[1.4, 1.1, 1.8]], "ws"); m.lean([-19.4, -4.4, 3.6, 7.4], up(4.6), up(6.2), "s"); wall([8.4, 20.8, 3.6, 7.4], 4.6, [[1.4, 1.1, 1.8]], "s"); m.lean([8.4, 20.8, 3.6, 7.4], up(4.6), up(6.2), "s");
}

m.turn(TURN);
await put(process.argv[2], m, {
  id: "immaculate-conception-panaji", name: "Our Lady of the Immaculate Conception", building: "w429448104", at: AT, terrainFit: true,
  notes: "The plan and the stair's place follow OpenStreetMap, and its landings the national tourism office. Its 78 steps are taken as both sides together, because one climb of 78 would be far higher than in the photo. The front, towers, bell arch, red cross, flights, lamps, blue balcony and colors were compared with one open photo from the square. No height is published, so all are read from it by eye, and the steps are drawn 16.5 cm high. The rear and sides are estimated. The statue is a plain figure.",
});

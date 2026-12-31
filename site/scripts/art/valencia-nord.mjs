// The Estació del Nord, Valencia: the station of 1917 by Demetrio Ribes (1875 to 1921), with its great arched train hall.
// Run with: node site/scripts/art/valencia-nord.mjs places/es/valencia
// The plan is OpenStreetMap's. The city's heritage record gives the train hall: 196 m long, 45 m wide, 12 m high where its arches start and 22 m at the top, and says the front has two end towers and a middle that stand out, with crenellated pinnacles. The front follows a photo: about 14 m at the eaves, 18 m for the end towers and 22 m for their turrets, where OpenStreetMap gives 15 m for all of it.
import { DARK, PANE, facing, finish, kit, lift, plan, sides } from "./valencia-kit.mjs";
import { box } from "./masonry.mjs";

const { asin, cos, sin, max } = Math, k = kit(), { s } = k;
/** Along the front, and out from it to the street. */
const AT = [39.4670324, -0.3773116], TURN = -15.3;
const WALL = "plaster #e2d3ac", BAND = "stone #d3c19a", CLAY = "tile #9b6a4c", GREEN = "paint #41604f", ROOF = "stone #94806d", STEEL = "metal #59615f", LIGHT = "glass #a9b6b8", GREY = "stone #b3aca0";
const window = (u, y, w, h, o = {}) => k.hole(u, y, w, h, { deep: 0.4, bars: 1, side: BAND, ...o });

// The front building. On the street, every bay has a flat arch below and a pair of tall windows above, between posts that end over the roof.
const HALF = (39.5 - 17.8) / 5, bays = [-13.5, 17.8].flatMap((a) => Array.from({ length: 5 }, (_, i) => a + (i + 0.5) * HALF)), main = plan("-22,-18.6 48.3,-18.5 48.3,-0.9 -22,-0.9"), H = 13.4, SASH = "paint #4a4034", RED = "paint #8d4a38", U = (u) => 13.15 - u;
const pair = (u) => [-0.85, 0.85].map((g) => window(u + g, 8.5, 1.15, 2.9, { fill: PANE, side: SASH }));
k.body(WALL, main, 0, H, { top: GREY, holes: (f) => (f.out[1] < -0.5 ? [] : f.out[1] > 0.5 ? bays.flatMap((u) => [k.hole(U(u), 0.2, 3.5, 5, { rise: 0.8, deep: 0.5, side: BAND, bars: 2 }), ...pair(U(u))]) : k.line(f, 4, (u) => u).flatMap((u) => [window(u, 0.9, 1.7, 3.6), ...pair(u)])) });
for (const f of sides(main)) {
  if (f.out[1] < -0.5) continue;
  const h = f.long / 2; for (const [y, z, d] of [[6.9, 7.2, 0.25], [12.1, 12.4, 0.2], [H - 0.2, H + 0.1, 0.35]]) k.block(BAND, f, -h, h, y, z, 0, d); k.block(WALL, f, -h, h, H, H + 0.55, -0.35, 0);
  if (f.out[1] < 0.5) continue;
  for (const c of bays) { const u = U(c); for (const g of [-1.5, 0, 1.5]) k.block(BAND, f, u + g - 0.42, u + g + 0.42, H + 0.5, H + 1.05, -0.35, 0.05); for (const g of [-1.05, -0.35, 0.35, 1.05]) k.hoop(RED, f, [u + g, H + 0.2], [[0.17, 0.36], [0, 0.42]], 8); k.block(GREEN, f, u - 1.3, u + 1.3, 7.9, 8.2, 0, 0.08); k.block(GREEN, f, u - 1.3, u + 1.3, 11.65, 11.85, 0, 0.08); }
  for (const s0 of [-13.5, 17.8]) for (let i = 0; i <= 5; i++) { const u = U(s0 + i * HALF); k.block(WALL, f, u - 0.42, u + 0.42, 5.4, H + 1.4, -0.35, 0.35); k.block(BAND, f, u - 0.52, u + 0.52, H + 1.4, H + 1.6, -0.45, 0.45); k.block(WALL, f, u - 0.36, u + 0.36, H + 1.6, H + 2.1, -0.3, 0.3); k.block(RED, f, u - 0.13, u + 0.13, H + 0.5, H + 1.3, 0.35, 0.4); k.block(GREEN, f, u - 0.1, u + 0.1, 11.4, 12.9, 0.35, 0.39); }
}
/** A square turret with a flaring crown of green tiles. */
const turret = (u, v, y, top) => { k.square(WALL, u, v, [[0.8, y], [0.8, top - 1.9]]); k.square(BAND, u, v, [[0.95, top - 2], [0.95, top - 1.7], [0.72, top - 1.7], [0.72, top - 1.1]]); k.square(RED, u, v, [[0.76, top - 1.25], [0.8, top - 0.95]]); k.square(GREEN, u, v, [[0.8, top - 0.95], [1.12, top - 0.3], [0.86, top - 0.3]]); k.square(BAND, u, v, [[0.84, top - 0.3], [0.84, top]]); };
// The towers at the ends: three floors of windows, a floor of tile pictures and corner turrets.
for (const [a, b] of [[-22.8, -13.5], [39.5, 49]]) {
  const y = 17.6, p = box(a, b, -9.5, 7.8), split = -0.9, parts = (f) => (f.out[1] > 0.5 ? [[0, f.long]] : f.out[1] < -0.5 ? [] : [split, -9.5].map((v, i) => { const lo = i ? -9.5 : split, hi = i ? split : 7.8, c = (lo + hi) / 2 + 0.85; return [f.out[0] > 0 ? c : -c, hi - lo]; }));
  k.body(WALL, p, 0, y, { top: GREY, holes: (f) => parts(f).flatMap(([c, w]) => [[0.6, 3.7], [7.6, 3.2], [12, 2.6]].flatMap(([z, tall]) => [-1, 0, 1].map((g) => window(c + g * w * 0.27, z, g ? 1.05 : 2.1, tall, { bars: g ? 0 : 2, side: SASH })))) });
  for (const f of sides(p)) {
    const h = f.long / 2; if (f.out[1] < -0.5) { k.block(BAND, f, -h, h, y, y + 0.8, -0.35, 0); continue; } for (const [z, z2, d] of [[0, 1.4, 0.12], [6, 6.4, 0.3], [15, 15.35, 0.25]]) k.block(z ? BAND : GREY, f, -h, h, z, z2, 0, d);
    for (const [c, w] of parts(f)) {
      const e = w * 0.5, m = w * 0.14, q = w * 0.36; for (const g of [-1, 1]) { k.block(WALL, f, c + g * (e - 0.65) - 0.65, c + g * (e - 0.65) + 0.65, 0, y, 0, 0.2); k.block(WALL, f, c + g * m * 1.12 - 0.14, c + g * m * 1.12 + 0.14, 6.2, 20, 0, 0.22); k.slab(GREEN, f, g < 0 ? [[c - q, 15.7], [c - m * 1.35, 15.7], [c - m * 1.35, 17.3], [c - q, 16.8]] : [[c + m * 1.35, 15.7], [c + q, 15.7], [c + q, 16.8], [c + m * 1.35, 17.3]], 0, 0.08); }
      k.block(GREEN, f, c - m * 0.95, c + m * 0.95, 15.6, 17.5, 0, 0.08); k.block(RED, f, c - m * 0.6, c + m * 0.6, 15.7, 17.3, 0.08, 0.12);
      // The top steps up to a raised middle.
      k.slab(WALL, f, [[c - e, y - 0.1], [c + e, y - 0.1], [c + q, y + 0.5], [c + m * 1.2, y + 1], [c + m * 1.2, 19.8], [c - m * 1.2, 19.8], [c - m * 1.2, y + 1], [c - q, y + 0.5]], -0.45, 0.08); for (const g of [-1, 1]) k.block(BAND, f, c + g * m * 1.2 - 0.3, c + g * m * 1.2 + 0.3, 17.8, 20.3, -0.5, 0.25); k.block(GREEN, f, c - m * 0.95, c + m * 0.95, 19.4, 19.6, 0.08, 0.14); k.block(GREEN, f, c - m * 0.95, c + m * 0.95, 17.9, 18.1, 0.08, 0.14);
      for (const z of [6.6, 11.2]) k.block(GREEN, f, c - m * 0.8, c + m * 0.8, z, z + 0.3, 0, 0.08);
    }
  }
  for (const u of [a + 0.7, b - 0.7]) for (const v of [7.1, split, -8.8]) turret(u, v, 15.4, 21.8);
}
// The entrance in the middle, with a clock under a round arch.
{
  const p = box(8.2, 17.8, -9, 3.9), y = 14, f = facing(p, 0, 1), h = f.long / 2, C = 15;
  k.body(WALL, p, 0, y, { top: GREY, holes: (g) => (g.out[1] > 0.9 ? [k.hole(0, 0.2, 3.8, 5.3, { rise: 0.9, fill: DARK, deep: 0.6, side: BAND }), ...[-3.6, -1.05, 0, 1.05, 3.6].map((u) => window(u, 8.5, 0.8, 3.2, { bars: 0, side: SASH }))] : g.out[1] < -0.5 ? [] : [window(g.out[0] > 0 ? 4 : -4, 8.5, 1, 3.2, { bars: 0, side: SASH })]) });
  for (const g of sides(p)) if (g.out[1] > -0.5) { const w = g.long / 2; for (const [z, z2, d] of [[6.9, 7.2, 0.25], [13, 13.2, 0.2]]) k.block(BAND, g, -w, w, z, z2, 0, d); k.block(WALL, g, -w, w, y, y + 0.9, -0.4, 0); }
  const round = Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * Math.PI; return [2.5 * cos(t), C + 0.2 + 2.5 * sin(t)]; });
  k.slab(WALL, f, [[-h, y - 0.1], [h, y - 0.1], [h, y + 1], [2.9, y + 1], ...round, [-2.9, y + 1], [-h, y + 1]], -0.6, 0.12); k.hoop(GREEN, f, [0, C + 0.2], [[2.25, 0.12], [2.2, 0.2], [1.85, 0.2], [1.8, 0.12]], 20, 0, 0.5); k.block(BAND, f, -0.8, 0.8, C + 2.5, C + 3.2, -0.6, 0.12);
  k.block(DARK, f, -1.2, 1.2, y - 0.3, C + 0.2, 0.1, 0.16); k.hoop(DARK, f, [0, C + 0.2], [[1.2, 0.16], [0, 0.17]], 24); k.hoop("paint #cfd3d0", f, [0, C], [[0.85, 0.2], [0, 0.21]], 24);
  for (const u of [-h + 0.4, -2.7, 2.7, h - 0.4]) { const z = Math.abs(u) < 3 ? 17.4 : 16; k.block(WALL, f, u - 0.36, u + 0.36, 0, z, -0.4, 0.3); k.block(BAND, f, u - 0.46, u + 0.46, z, z + 0.2, -0.5, 0.4); k.block(WALL, f, u - 0.32, u + 0.32, z + 0.2, z + 0.65, -0.3, 0.25); k.block(RED, f, u - 0.12, u + 0.12, z - 1.2, z - 0.3, 0.3, 0.35); }
  const c = f.at(0, 0, -0.25); k.turned(BAND, c[0], -c[2], [[0.5, C + 3.2], [0.32, C + 3.7], [0.32, C + 4], [0.5, C + 4.2], [0.55, C + 4.5], [0.4, C + 4.85], [0.02, C + 5]], 12);
}
// Iron and glass canopies over the pavement.
for (const [a, b] of [[-13.4, 8.1], [17.9, 39.4]]) { const y = 4.9; s.quad(LIGHT, [a, y, -3.2], [b, y, -3.2], [b, y + 0.6, 0.9], [a, y + 0.6, 0.9]); s.quad(LIGHT, [a, y + 0.55, 0.9], [b, y + 0.55, 0.9], [b, y - 0.05, -3.2], [a, y - 0.05, -3.2]); s.bar(STEEL, [a, y, -3.2], [b, y, -3.2], 0.16, 0.35); for (let i = 0; i <= 6; i++) { const u = a + ((b - a) * i) / 6; s.bar(STEEL, [u, y, -3.2], [u, y + 0.6, 0.9], 0.12); s.bar(STEEL, [u, y, -3], [u, y + 2.6, 0.8], 0.06); } }
// The long side buildings along the tracks.
const wing = (p, high, roof) => {
  k.body(WALL, p, 0, high, { top: GREY, holes: (f) => (f.long > 20 && Math.abs(f.out[0]) > 0.9 ? [1, 5.4].filter((y) => y + 2.6 < high).flatMap((y) => k.line(f, Math.round(f.long / 4.4), (u) => window(u, y, 1.4, 2.5, { bars: 0 }))) : []) });
  k.ledge(BAND, p, [[0, high - 0.5], [0.35, high - 0.2], [0.35, high], [0, high]]);
  if (roof) { const [a, b] = [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0]))], [c, d] = [Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))]; s.skin(CLAY, [lift(box(a - 0.3, b + 0.3, c - 0.3, d + 0.3), high), lift(box((a + b) / 2 - 0.05, (a + b) / 2 + 0.05, c + 4.5, d - 4.5), high + 2)]); }
};
wing(box(39.7, 48.4, -113.9, -18.5), 8.6, true); wing(box(-17.8, -6, -114.2, -18.6), 8.6, true); wing(box(39.9, 48.6, -130.7, -113.9), 11.4); wing(box(-21.8, -5.8, -131, -114.2), 11.4); wing(box(40.1, 48.8, -211, -130.7), 5); wing(box(-17.4, -5.6, -211.4, -131), 5);
// The train hall: one arch of steel from side to side, 45 m wide.
{
  const mid = 17, half = 22.75, low = 12, rise = 10, R = (half * half + rise * rise) / (2 * rise), turn = asin(half / R), v0 = -18.6, v1 = -211.3, N = 28;
  const at = (t, v, d = 0) => { const a = (t * 2 - 1) * turn; return [mid + (R + d) * sin(a), low + rise - R + (R + d) * cos(a), -v]; };
  for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, glass = Math.abs((a + b) / 2 - 0.5) < 0.12 || Math.abs(Math.abs((a + b) / 2 - 0.5) - 0.3) < 0.04; s.quad(glass ? LIGHT : ROOF, at(a, v1), at(b, v1), at(b, v0 - 9), at(a, v0 - 9)); s.quad(glass ? LIGHT : STEEL, at(a, v0 - 9, -0.12), at(b, v0 - 9, -0.12), at(b, v1, -0.12), at(a, v1, -0.12)); }
  // The arches below the roof stand on the side buildings' inner walls.
  for (let j = 0; j <= 14; j++) { const v = v0 - 9.3 + ((v1 - v0 + 9.6) * j) / 14; for (let i = 0; i < N; i += 2) s.bar(STEEL, at(i / N, v, -0.55), at((i + 2) / N, v, -0.55), 0.35, 0.8); for (const g of [-1, 1]) s.bar(STEEL, [mid + g * (half - 0.35), 0, -v], [mid + g * (half - 0.35), low, -v], 0.4, 0.7); }
  // Glass over the side buildings, and in the ends of the arch.
  for (const g of [-1, 1]) { const x = mid + g * half, q = [[x, 4.9, -v0], [x, 4.9, -v1], [x, low, -v1], [x, low, -v0]]; s.quad(LIGHT, ...(g > 0 ? [q[1], q[0], q[3], q[2]].reverse() : q.slice().reverse())); s.quad(LIGHT, ...(g > 0 ? [q[1], q[0], q[3], q[2]] : q)); s.bar(STEEL, [x, low, -v0], [x, low, -v1], 0.5, 0.5); }
  for (const [v, g] of [[v1 + 0.1, -1]]) for (let i = 0; i < N; i++) { const a = at(i / N, v), b = at((i + 1) / N, v), p = [a[0], low + 0.5, -v], q = [b[0], low + 0.5, -v], y = (z) => [z[0], max(z[1], low + 0.5), z[2]]; s.quad(LIGHT, p, q, y(b), y(a)); s.quad(LIGHT, q, p, y(a), y(b)); if (i % 2 === 0) s.bar(STEEL, p, y(a), 0.16); }
  // Behind the front the roof slopes down in a hip, with glass along its foot and an open steel canopy over it.
  const back = v0 - 9; for (let i = 0; i < N; i++) { const p = (t, z) => { const q = at(t, back), y = low + 0.4; return [q[0], y + (max(q[1], y) - y) * z, -(v0 + (back - v0) * z)]; }, a = i / N, b = (i + 1) / N; s.quad(LIGHT, p(b, 0), p(a, 0), p(a, 0.25), p(b, 0.25)); s.quad(ROOF, p(b, 0.25), p(a, 0.25), p(a, 1), p(b, 1)); s.quad(STEEL, ...[p(a, 0), p(b, 0), p(b, 1), p(a, 1)].map(([x, y, z]) => [x, y - 0.2, z + 0.1])); }
  { const c = [[mid - 7, 20.3, -v0 + 2.5], [mid + 7, 20.3, -v0 + 2.5], [mid + 5, 21.9, -v0 + 8.5], [mid - 5, 21.9, -v0 + 8.5]], e = c.map(([x, y, z]) => [x, y - 0.12, z]); s.quad("metal #3f5a4a", ...c); s.quad("metal #3f5a4a", ...e.reverse()); for (let i = 0; i < 4; i++) s.bar("metal #3f5a4a", c[i], c[(i + 1) % 4], 0.25); for (const x of [-6, -2, 2, 6]) s.bar("metal #3f5a4a", [mid + x, 16, -v0 + 4], [mid + x, 20.5, -v0 + 3.5], 0.16); }
  s.bar(STEEL, [mid - half, low + 0.3, -v1], [mid + half, low + 0.3, -v1], 0.5, 0.6);
}
await finish(k, TURN, {
  id: "estacio-del-nord", name: "Estació del Nord", building: "w10153012", deep: 1.2, at: AT,
  notes: "Plan from OpenStreetMap. The train hall's 196 by 45 m, 12 m springing and 22 m top are from the city's heritage record. OpenStreetMap gives 15 m for the front. A photo shows about 14 m at its eaves and about 22 m for the turrets of its end towers, which the model follows. The street front was compared with that photo. The sides along the tracks, the canopies and the ends of the train hall are estimated. The mosaics, emblems, lettering, the eagle on the entrance and the fence are left out.",
});

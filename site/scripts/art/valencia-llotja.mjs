// The Llotja de la Seda, Valencia: the silk exchange of 1482 to 1548, with its pillared hall, square tower, consulate and orange court.
// Run with: node site/scripts/art/valencia-llotja.mjs places/es/valencia
// The plan and the heights of the three parts are OpenStreetMap's: tower 25 m, consulate 20 m, up to the battlements. A photo shows the hall only a little lower than the consulate, about 19 m, not the map's 17 m. The cut stone and the crown-shaped merlons all around are in the city's heritage record. The front's openings follow a photo. The other sides are estimated.
import { DARK, FLAT, PANE, STONE, TILE, TRIM, WOOD, finish, kit, lift, plan, sides } from "./valencia-kit.mjs";

const k = kit(), { s } = k, AT = [39.4742697, -0.3786444], TURN = -49;
// Along the front on the market square, and back from it. The front faces the negative side.
const hall = plan("3.1,4.8 26.1,4.5 26.2,43.2 2,43.5 1.9,34.7 1.7,14.4 3.1,14.3"), tower = plan("-6.6,4.9 3.1,4.8 3.1,14.3 -6.5,14.5"), consulate = plan("-25.5,4.7 -6.6,4.9 -6.5,14.5 -25.4,14.3"), low = plan("1.9,34.7 2,43.5 -24.9,43.8 -25,35");
/** A parapet with posts that end in a small crown: a wider block with four points. */
const crown = (p, y, skip = () => false) => sides(p).forEach((f) => {
  if (skip(f)) return;
  const h = f.long / 2, n = Math.max(2, Math.round((f.long - 1.1) / 2.05)), a = y + 0.9, b = a + 1;
  k.block(TRIM, f, -h, h, y, a, -0.45, 0.08); k.block(TRIM, f, -h, h, a - 0.12, a + 0.05, -0.5, 0.18);
  for (let i = 0; i <= n; i++) {
    const u = -h + 0.6 + ((f.long - 1.2) * i) / n; k.block(STONE, f, u - 0.5, u + 0.5, a, b, -0.45, 0); k.block(TRIM, f, u - 0.64, u + 0.64, b, b + 0.22, -0.55, 0.12);
    for (let j = 0; j < 4; j++) { const c = u - 0.48 + j * 0.32, q = [f.at(c - 0.16, b + 0.22, 0.1), f.at(c + 0.16, b + 0.22, 0.1), f.at(c + 0.16, b + 0.22, -0.5), f.at(c - 0.16, b + 0.22, -0.5)], z = f.at(c, b + 0.62, -0.2); q.forEach((v, t) => s.tri(TRIM, v, q[(t + 1) % 4], z)); }
  }
});
/** The pointed hood over a Gothic window. */
const hood = (f, u, y, wide, high) => { for (const g of [-1, 1]) for (const [a, b] of [[[1, 0], [0.72, 0.5]], [[0.72, 0.5], [0.2, 0.78]], [[0.2, 0.78], [0, 1.25]]]) s.bar(TRIM, f.at(u + g * a[0] * wide, y + a[1] * high, 0.1), f.at(u + g * b[0] * wide, y + b[1] * high, 0.1), 0.24, 0.26); };
const HALL = 19;
const tracery = (u, y, wide, tall) => k.hole(u, y, wide, tall, { rise: wide * 0.8, deep: 0.8, bars: wide > 2 ? 2 : 1 });

k.body(STONE, hall, 0, HALL, { top: false, holes: (f) => {
  if (f.long < 12) return [];
  if (f.out[1] < -0.9) return [k.portal(0, 0.6, 5.8, 10.4, 4.8, { steps: 4 }), tracery(-7.6, 3.1, 3, 7.1), tracery(7.6, 3.1, 3, 7.1)];
  if (f.out[0] > 0.9) return [k.portal(-6.5, 0.4, 4.6, 7.4, 3.8), tracery(-15, 3.4, 2.7, 8.4), tracery(1.6, 3.4, 2.7, 8.4), tracery(9.2, 3.4, 2.7, 8.4), k.hole(16, 1.2, 1.4, 2.4, { bars: 1 })];
  if (f.out[1] > 0.9) return [k.portal(0, 0.4, 4.4, 7, 3.6), tracery(-7.4, 3.4, 2.7, 8.4), tracery(7.4, 3.4, 2.7, 8.4)];
  return f.long > 18 ? [k.portal(6, 0.3, 3, 5, 2.4, { steps: 2 }), tracery(-4, 3.4, 2.4, 7)] : [];
} });
k.lid(FLAT, hall, HALL - 0.1); k.string(hall, 12.4, 0.25, 0.5); k.string(hall, 17.6, 0.3, 0.5); crown(hall, HALL, (f) => f.long < 3 || (f.out[0] < -0.9 && f.mid[1] < 14));
for (const f of sides(hall)) if (f.long > 20 && f.out[0] > -0.5) { const n = Math.abs(f.out[1]) > 0.5 ? 3 : 5; for (let i = 0; i <= n; i++) { const u = Math.max(-f.long / 2 + 0.4, Math.min(f.long / 2 - 0.4, (i / n - 0.5) * f.long)); if (n === 3) k.block(STONE, f, u - 0.4, u + 0.4, 0, 17.4, 0, 0.28); } }
{ const f = sides(hall).find((q) => q.long > 20 && q.out[1] < -0.9); for (const u of [-7.6, 7.6]) hood(f, u, 8, 1.75, 2.9); for (const g of [-1, 1]) s.bar(TRIM, f.at(g * 3.2, 7.2, 0.1), f.at(0, 13.6, 0.1), 0.3, 0.3); }
// The hall's low timber roof behind the battlements.
s.skin(TILE, [lift(plan("4.6,6.4 24.6,6.4 24.6,41.6 4.6,41.6"), HALL), lift(plan("13,14 16,14 16,34 13,34"), HALL + 1.7)]);

k.body(STONE, tower, 0, 25, { holes: (f) => (f.out[1] < -0.9 ? [tracery(-0.6, 5.9, 1.9, 4.6), k.hole(-0.4, 13, 2.6, 3.5, { bars: 2 }), k.hole(-0.4, 20.2, 1.5, 2.2, { bars: 1 })] : [k.hole(0, 20.2, 1.3, 2.2)]) });
{ const f = sides(tower).find((q) => q.out[1] < -0.9); hood(f, -0.6, 9.2, 1.2, 1.9); k.block(TRIM, f, -1.95, 1.15, 16.5, 16.75, 0, 0.2); k.block(TRIM, f, -1.95, 1.15, 12.75, 13, 0, 0.2); }
k.string(tower, 12.2); k.string(tower, 24.9, 0.35, 0.6); crown(tower, 25);

k.body(STONE, consulate, 0, 20, { holes: (f) => {
  const n = f.long > 15 ? 4 : 2, main = Math.abs(f.out[1]) > 0.5;
  // Plain square windows below, tall ones on the main floor, and an open gallery at the top.
  return [...k.line(f, n, (u) => k.hole(u, 3, 2.1, 2.5, { bars: 1 }), 1.6), ...k.line(f, n, (u) => k.hole(u, 8.3, 2.3, 4.2, { bars: 2, deep: 0.55 }), 1.6), ...k.line(f, main ? 8 : 5, (u) => k.hole(u, 16.9, 1.15, 2, { rise: 0.75, bars: 1, deep: 0.5, fill: WOOD }), 0.5)];
} });
k.string(consulate, 15.4, 0.3, 0.5); k.string(consulate, 16.7, 0.2, 0.3); k.string(consulate, 19.8, 0.35, 0.6); crown(consulate, 20);
for (const f of sides(consulate)) if (Math.abs(f.out[1]) > 0.5) { const step = (f.long - 1) / 8; for (let i = 0; i <= 8; i++) { const u = -f.long / 2 + 0.5 + i * step; k.block(TRIM, f, u - 0.16, u + 0.16, 15.4, 19.7, 0, 0.3); if (i < 8) hood(f, u + step / 2, 18.1, 0.75, 0.85); } k.line(f, 16, (u) => k.hoop(TRIM, f, [u, 20.42], [[0.36, 0.08], [0.32, 0.2], [0, 0.22]], 10)); }

// The low wing at the back of the court, and the court's walls.
k.body(STONE, low, 0, 5.6, { top: TILE, holes: (f) => (f.long > 20 ? k.line(f, 6, (u) => k.hole(u, 1, 1.4, 2.6, { rise: 0.7, bars: 1 }), 1) : []) }); k.string(low, 5.5);
k.body(STONE, plan("-25.6,14.3 -24.9,14.3 -24.4,35 -25,35"), 0, 5.2, { top: TRIM });
// The open stair up to the consulate, along the court side of the tower.
for (let i = 0; i < 24; i++) s.box(STONE, 0.6 - 0.36 * (i + 0.5), -15.7, 0.36, 2.2, 0, (6.6 * (i + 1)) / 24);
await finish(k, TURN, {
  id: "llotja-de-la-seda", name: "Llotja de la Seda", building: "w23377876", at: AT,
  notes: "Plan and the heights of the hall, tower and consulate from OpenStreetMap. The city's heritage record gives the hall as 35.60 by 21.39 m, three floors in the tower, cut stone walls and merlons shaped like crowns. The front on the market square was compared with a photo: its doors, windows and battlements, and a hall of about 19 m, follow it. The other sides, the court's stair and the roofs are estimated. The gargoyles and carved figures are left out.",
});

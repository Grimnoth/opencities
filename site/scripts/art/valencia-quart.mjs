// The Torres de Quart, Valencia: two gate towers of the 1400s, round toward the country and flat toward the city.
// Run with: node site/scripts/art/valencia-quart.mjs places/es/valencia
// The plan is OpenStreetMap's. The 34 m height is OpenStreetMap's too, because no official page with one was found. The round-arched gate, the gallery with battlements over it and the lime walls with stone at the foot are published. Other levels and openings are estimated.
import { BASE, DARK, FLAT, STONE, TRIM, finish, grow, kit, plan, sides, spot } from "./valencia-kit.mjs";

const { PI, cos, sin, max } = Math, k = kit(), { s } = k, AT = [39.4757531, -0.3839327], LIME = "plaster #c6b08a", SHADE = "ashlar #8f8369";
const TOP = 32.1;
const towers = [
  plan("7,-3.6 7,-4.6 6.8,-11.7 6.7,-18.3 4.1,-18.9 2.6,-19.2 0,-19.6 -3,-20 -4.8,-19.7 -6.8,-18.9 -8,-17.9 -8.9,-16.7 -9.5,-15.6 -9.9,-14.3 -10.1,-13 -10,-11.5 -9.6,-10.1 -9.1,-8.9 -8.3,-7.9 -7.3,-6.9 -6.3,-6.2 -5.2,-5.8 -4,-5.4 -2.8,-5.2 -1.6,-5 1.1,-4.7"),
  plan("5,18.8 7.6,19.2 7.5,12.8 7.5,4.2 0.5,3.4 -1,3.2 -2.5,3.3 -3.8,3.5 -5,3.9 -6.6,4.7 -7.6,5.6 -8.7,7.1 -9.2,8.4 -9.4,10.1 -9.4,11.3 -9.2,12.6 -9,13.2 -8.1,14.7 -7.1,15.9 -6.2,16.7 -4.9,17.4 -3.4,17.9 -1.9,18"),
];
for (const p of towers) {
  // The long flat side faces the city. In the south tower the map gives it an extra corner, so it is drawn as one wall.
  const flat = p.filter(([x, y]) => !(x > 6.5 && (Math.abs(y + 11.7) < 0.1 || Math.abs(y + 4.6) < 0.1 || Math.abs(y - 12.8) < 0.1)));
  k.body(LIME, flat, 0, TOP, { holes: (f, i) => {
    if (f.out[0] > 0.9 && f.long > 8) return [[11.4, 6.6], [21.4, 6.8]].map(([y, tall]) => k.hole(0, y, 6.2, tall, { rise: 4.2, deep: 2.2, fill: SHADE, side: STONE }));
    return f.out[0] < -0.8 && i % 2 ? [k.hole(0, 13.5, 0.4, 1.3, { fill: DARK }), k.hole(0, 23.5, 0.4, 1.3, { fill: DARK })] : [];
  } });
  k.ledge(BASE, flat, [[0.7, 0], [0.25, 3.4], [0, 3.6]]);
  k.string(flat, 10.6, 0.14, 0.3); k.string(flat, 20.6, 0.14, 0.3);
  k.corbels(flat, TOP - 1.1, TOP - 0.25, 0.45, 0.95); const wide = grow(flat, 0.5);
  k.ledge(TRIM, flat, [[0, TOP - 0.35], [0.5, TOP - 0.2], [0.5, TOP]]); k.crown(wide, TOP, { low: 0.75, high: 0.85, wide: 0.95, pitch: 1.7, point: 0.3 });
}
// The middle, with the vaulted way through it from west to east.
{
  const x0 = -0.4, x1 = 10.6, v0 = -4.9, v1 = 4.6, H = 18.6, c = -0.7, wide = 4.2, tall = 6.6, deep = (x1 - x0) / 2, p = [[x0, v0], [x1, v0], [x1, v1], [x0, v1]], way = (f) => { const u = f.out[0] < 0 ? -(c - (v0 + v1) / 2) : c - (v0 + v1) / 2; return k.hole(u, 0, wide, tall, { rise: wide / 2, deep, open: true, side: STONE }); };
  k.body(LIME, p, 0, H, { holes: (f) => (Math.abs(f.out[0]) > 0.5 ? [way(f), ...(f.out[0] > 0 ? [k.hole(0, 9.8, 4.6, 6, { rise: 3, deep: 1.6, fill: SHADE, side: STONE })] : [k.hole(0, 11, 1.1, 1.9, { fill: DARK })])] : []) });
  for (const f of sides(p).filter((f) => Math.abs(f.out[0]) > 0.5)) { const h = way(f), u = (h.u0 + h.u1) / 2; for (let i = 0; i < 15; i++) { const a = (i / 15) * PI + 0.02, b = ((i + 1) / 15) * PI - 0.02, q = (r, t) => f.at(u + r * cos(t), tall - wide / 2 + r * sin(t), 0.08); s.quad(TRIM, q(2.15, a), q(3.3, a), q(3.3, b), q(2.15, b)); } for (const g of [-1, 1]) k.block(TRIM, f, u + g * 2.7 - 0.55, u + g * 2.7 + 0.55, 0, tall - wide / 2, 0, 0.08); }
  // The gallery over the gate.
  const front = sides(p).find((f) => f.out[0] < -0.5), w = 3.3; k.row(TRIM, front, -w, w, 1.1, 0.42, 13.7, 15.1, 0, 1.1); k.block(STONE, front, -w, w, 15.1, 16.3, 0, 1.15); for (let i = 0; i < 4; i++) { const u = -w + 0.55 + i * 1.83; k.block(STONE, front, u - 0.5, u + 0.5, 16.3, 17.2, 0.65, 1.15); }
  k.crown(p, H, { low: 0.7, high: 0.85, point: 0.3, skip: (f) => Math.abs(f.out[1]) > 0.5 });
}
// What is left of the town wall, to the north.
{ const p = plan("5,18.8 5.2,23.2 8.2,52.9 10.7,52.7 8.5,31.1 7.8,23.1 7.6,19.2"); k.body(LIME, p, 0, 4.6, { top: FLAT }); }
const to = spot(AT, 0);
await finish(k, 0, {
  id: "torres-de-quart", name: "Torres de Quart", building: "w13073736", deep: 0.8, at: AT,
  gates: [{ width: 4, height: 5.8, ends: [to([-1.5, -0.7]), to([11.7, -0.7])] }],
  notes: "Plan and 34 m height from OpenStreetMap. No official page with a height was found. The city's heritage record describes the lime walls, round towers, gate arch and battlemented gallery. Other levels, openings and colors are estimated, without comparing photos. The marks left by cannon fire are left out.",
});

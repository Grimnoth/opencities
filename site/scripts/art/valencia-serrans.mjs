// The Torres de Serrans, Valencia: two polygonal gate towers of the 1390s with a gallery on corbels, and rooms open to the city behind large arches.
// Run with: node site/scripts/art/valencia-serrans.mjs places/es/valencia
// The plan is OpenStreetMap's. It gives the towers 33 m, but a photo shows about 29 m above the street, so the 33 m probably starts at the bottom of the dry moat. The levels are estimated from the photo.
import { DARK, FLAT, STONE, TRIM, facing, finish, grow, kit, lift, plan, sides, spot } from "./valencia-kit.mjs";

const { max } = Math, k = kit(), { s } = k, AT = [39.4792135, -0.3760175], TURN = -21.2;
const towers = [plan("-18.9,-5 -19.1,6.9 -15.5,10.5 -10.1,10.4 -7,6.9 -6.8,-5"), plan("5.4,-5 5.4,7.4 9.4,10.7 14.8,10.7 18.4,7.4 18.6,-5")];
const TOP = 27.3, WALK = 20.3, BAND = 10.3;
/** A walk carried on arches between stepped corbels. `f` is the wall, `g` the outer face of the walk. */
const arches = (f, g, out, y0, y1, n) => {
  const h = g.long / 2, step = g.long / n, wide = step - 0.5; k.now = g;
  k.wall(STONE, g, -h, h, y0, y1, 0, Array.from({ length: n }, (_, i) => k.hole(-h + step * (i + 0.5), y0, wide, y1 - y0 - 0.45, { rise: Math.min(wide / 2, y1 - y0 - 0.5), deep: out, open: true, side: STONE })));
  for (let i = 0; i <= n; i++) { const u = Math.max(-f.long / 2 + 0.22, Math.min(f.long / 2 - 0.22, (-h + step * i) * (f.long / g.long))); for (let j = 0; j < 4; j++) k.block(STONE, f, u - 0.22, u + 0.22, y0 - 0.45 * (j + 1), y0 - 0.45 * j, 0, out * (1 - j * 0.24)); }
};

for (const p of towers) {
  const back = facing(p, 0, -1), rows = [[0.3, 6.8, 2.7], [8.4, 6.8, 2.7], [16.8, 7.4, 2.8]];
  k.body(STONE, p, 0, TOP, { holes: (f) => {
    // Toward the city, one tall arch on each floor. The rooms behind them are drawn as deep shade.
    if (f.out[1] < -0.9) return rows.map(([y, tall, rise]) => ({ ...k.hole(0, y, f.long - 4.6, tall, { rise: rise * 1.6, deep: 2.6, fill: "ashlar #8f8369", side: STONE }) }));
    return f.long > 4 && f.out[1] > 0.3 ? [2.2, 9].map((y) => k.hole(0, y, 0.18, 1.1, { fill: DARK, deep: 0.3 })) : [];
  } });
  for (const [y] of rows.slice(1)) k.block(TRIM, back, -(back.long / 2 - 2.3), back.long / 2 - 2.3, y - 0.2, y + 0.9, -0.35, 0.05);
  // Nothing stands out on the flat side toward the city.
  const out = (e) => grow(p, e).map(([x, y]) => [x, max(y, -5)]);
  const skirt = (m, steps, down) => { for (let j = 0; j + 1 < steps.length; j++) { const [a, b] = [steps[j], steps[j + 1]].map(([e, y]) => lift(out(e), y)); sides(p).forEach((f, i) => { const n = (i + 1) % p.length; if (f.out[1] > -0.9) s.quad(m, ...(down ? [b[i], b[n], a[n], a[i]] : [a[i], a[n], b[n], b[i]])); }); } };
  skirt(STONE, [[0.4, 0], [0.02, BAND]]); skirt(TRIM, [[0.02, BAND - 0.1], [0.25, BAND], [0.25, BAND + 0.2], [0, BAND + 0.3]]);
  // The gallery on corbels goes round the three outer faces and the sides.
  const wide = out(1.25), keep = (f) => f.out[1] < -0.9;
  sides(p).forEach((f, i) => { if (keep(f)) return; const g = sides(wide)[i]; arches(f, g, 1.25, WALK - 1.6, WALK, max(1, Math.round(f.long / 2.6))); });
  skirt(FLAT, [[1.25, WALK], [0, WALK]]);
  k.crown(wide, WALK, { low: 1, high: 0.75, wide: 1.25, pitch: 1.75, skip: keep });
  k.crown(p, TOP, { low: 0.6, high: 0.95, wide: 1.2, pitch: 1.95 });
}
// The middle, with the vaulted passage below it.
{
  const [u0, u1, v0, v1] = [-6.85, 5.45, -5, 1.65], mid = (u0 + u1) / 2, wide = 4.4, tall = 6.8, front = sides([[u1, v1], [u0, v1]])[0], back = sides([[u0, v0], [u1, v0]])[0];
  const arch = (deep) => k.hole(0, 0, wide, tall, { rise: wide / 2, deep, open: true, side: STONE }), H = 24.4;
  k.face(STONE, front, 0, H, [arch((v1 - v0) / 2)]);
  k.face(STONE, back, 0, H, [arch((v1 - v0) / 2), k.hole(0, 9.4, 6.4, 7.2, { rise: 4, deep: 2.2, fill: "ashlar #8f8369", side: STONE })]);
  k.lid(FLAT, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], H);
  // Stones round the arch, and the tall panel of blind tracery over it.
  for (let i = 0; i < 15; i++) { const a = (i / 15) * Math.PI + 0.02, b = ((i + 1) / 15) * Math.PI - 0.02, q = (r, t) => front.at(r * Math.cos(t), tall - wide / 2 + r * Math.sin(t), 0.1); s.quad(STONE, q(2.25, a), q(3.8, a), q(3.8, b), q(2.25, b)); }
  const L = 5.9, N = 10, bay = (L * 2) / N, y2 = 16.4; k.block(TRIM, front, -6.1, 6.1, BAND - 0.1, BAND + 0.25, 0, 0.3); k.block(TRIM, front, -6.1, 6.1, y2, y2 + 0.35, 0, 0.35); k.block(TRIM, front, -L, L, BAND + 0.2, y2, 0, 0.06);
  for (let i = 0; i <= N; i++) { const u = -L + i * bay; k.block(TRIM, front, u - 0.08, u + 0.08, BAND + 0.25, 13.3, 0, 0.22); }
  // Two crossing rows of arches, and circles above them.
  for (let i = 0; i < N; i++) for (const [c, y] of [[-L + (i + 0.5) * bay, 13.3], [-L + i * bay, 14.2]]) { if (Math.abs(c) > L - 0.4) continue; for (let j = 0; j < 6; j++) { const q = (n) => { const x = (n / 6 - 0.5) * bay; return front.at(c + x, y + 1.25 * (1 - (Math.abs(x) / (bay / 2)) ** 1.7), 0.14); }; s.bar(TRIM, q(j), q(j + 1), 0.12, 0.14); } }
  for (let i = 0; i < N; i++) k.hoop(TRIM, front, [-L + (i + 0.5) * bay, 15.85], [[0.48, 0.05], [0.46, 0.2], [0.34, 0.2], [0.32, 0.05]], 12);
  // The walk over the panel, a wall behind it and the battlements.
  { const g = sides([[u1, v1 + 1.1], [u0, v1 + 1.1]])[0]; arches(front, g, 1.1, 18.4, 20.2, 4); k.crown([[u0, v1], [u1, v1], [u1, v1 + 1.1], [u0, v1 + 1.1]], 20.2, { low: 0.7, high: 0.7, wide: 1.1, pitch: 1.7, skip: (f) => f.out[1] < 0.5 }); k.lid(FLAT, [[u0, v1], [u1, v1], [u1, v1 + 1.1], [u0, v1 + 1.1]], 20.2); k.block(DARK, front, -0.6, 0.6, 21.4, 22.6, 0, 0.03); k.block(TRIM, front, -6.1, 6.1, 23.7, 24, 0, 0.25); }
  k.crown([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], H, { low: 0.7, high: 0.95, wide: 1.2, pitch: 1.95, skip: (f) => Math.abs(f.out[0]) > 0.5 });
  // The lower porch on the city side.
  const [p0, p1, q0] = [-5.4, 4.6, -9.8], porch = sides([[p0, q0], [p1, q0]])[0], deep = (v0 - q0) / 2, inner = sides([[p1, v0], [p0, v0]])[0], cut = (d) => k.hole(mid - (p0 + p1) / 2, 0, wide + 0.6, tall + 0.5, { rise: 2.5, deep: d, open: true, side: STONE });
  k.face(STONE, porch, 0, 8.6, [cut(deep)]); k.face(STONE, inner, 0, 8.6, [{ ...cut(deep), ...(() => { const h = cut(deep); return { u0: -h.u1, u1: -h.u0 }; })() }]);
  for (const f of [sides([[p1, q0], [p1, v0]])[0], sides([[p0, v0], [p0, q0]])[0]]) k.face(STONE, f, 0, 8.6);
  k.lid(FLAT, [[p0, q0], [p1, q0], [p1, v0], [p0, v0]], 8.6); k.crown([[p0, q0], [p1, q0], [p1, v0], [p0, v0]], 8.6, { low: 0.9, high: 0, wide: 99, skip: (f) => f.out[1] > 0.5 });
}
// The stair up the back of the west tower, rising toward the middle.
{
  const n = 22, x0 = -25.9, x1 = -6.9, v0 = -8.8, v1 = -5, step = (x1 - 5 - x0) / n, rise = 8.6 / n;
  for (let i = 0; i < n; i++) s.box(STONE, x0 + step * (i + 0.5), -(v0 + v1) / 2, step, v1 - v0, 0, rise * (i + 1));
  s.box(STONE, x1 - 1.75, -(v0 + v1) / 2, 6.5, v1 - v0, 0, 8.6);
  s.bar(TRIM, [x0, rise + 0.75, -v0], [x1 - 5, 8.6 + 0.75, -v0], 0.3, 1.1);
  s.bar(TRIM, [x1 - 5, 9.35, -v0], [x1 + 1.5, 9.35, -v0], 0.3, 1.1);
}
const to = spot(AT, TURN);
await finish(k, TURN, {
  id: "torres-de-serrans", name: "Torres de Serrans", building: "w9281502", deep: 2.5, at: AT,
  gates: [{ width: 4.2, height: 6, ends: [to([-0.7, -10.9]), to([-0.7, 2.8])] }],
  notes: "Plan from OpenStreetMap. The river side was compared with a photo, and its levels are estimated from it: the towers stand about 29 m above the street. OpenStreetMap's 33 m has no source and probably counts from the bottom of the dry moat, which is left out. The city side and the stair are estimated.",
});

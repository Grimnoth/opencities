// Wollaton Hall: four corner towers with curled gables, large windows on every side, and the great hall that rises out of the middle with a round turret on each corner.
// The plan and all main heights come from the Environment Agency's laser scan. Windows, gables, pinnacles and colors are drawn after openly licensed photos.
// Run with: node site/scripts/art/wollaton-hall.mjs places/gb/nottingham
import { box, sides } from "./masonry.mjs";
import { kit, put, ringOf } from "./nottingham-kit.mjs";

const { PI, cos, sin, round, max, min } = Math, k = kit(), [folder] = process.argv.slice(2);
const GOLD = "ashlar #a87e42", W = "ashlar #ad9164", PALE = "ashlar #b3a283", TRIM = "stone #b79d72", TRIM2 = "stone #bcab8a", DARK = "stone #8a714a", LEAD = "lead #7f8385", GLASS = "glass #39424a", BAR = "stone #c0ad89";
const FLOOR = [[3.5, 7.4], [9.9, 13.5], [16, 18.6]], CORNICE = [8.7, 14.5, 19.5];
const window = (f, u, w, [y0, y1], o = {}) => k.hole(f, u, w, y0, y1, { glass: GLASS, bar: BAR, lights: max(2, round(w / 0.85)), cross: 2, deep: 0.4, ...o });
const band = (plan, y, out = 0.45) => k.ledge(TRIM, plan, [[0, y - 0.55], [0.14, y - 0.5], [0.14, y - 0.2], [out, y - 0.05], [out, y + 0.12], [0, y + 0.2]]);
/** Flat pillars with a small foot and head, one for each floor. */
const pillar = (m, f, u, i, wide = 0.7) => { const y0 = i === 0 ? 2.9 : CORNICE[i - 1] + 0.2, y1 = CORNICE[i] - 0.55; k.block(m, f, u - wide / 2, u + wide / 2, y0, y1, 0, 0.24); k.block(m, f, u - wide / 2 - 0.1, u + wide / 2 + 0.1, y0, y0 + 0.7, 0, 0.34); k.block(m, f, u - wide / 2 - 0.1, u + wide / 2 + 0.1, y1 - 0.3, y1, 0, 0.34); };
const spike = (x, n, y, tall, m = TRIM2) => { k.square(m, x, n, [[0.34, y], [0.34, y + 0.7], [0.42, y + 0.75], [0.42, y + 0.9], [0.22, y + 1], [0.04, y + tall]]); };

// The body: two floors over a plinth. The middle of both fronts lies back between the wings.
const BODY = [[-16.5, -17], [-9, -17], [-9, -14], [9, -14], [9, -17], [16.5, -17], [16.5, 17], [9, 17], [9, 14], [-9, 14], [-9, 17], [-16.5, 17]];
sides(BODY).forEach((f, i) => {
  const L = f.long / 2, middle = i === 2 || i === 8, side = i === 5 || i === 11, wing = !middle && !side && f.long > 5;
  // The towers stand in front of the ends of the long sides.
  const bays = middle ? [[-6.3, 3.4], [-3.3, 1], [0, 2.6], [3.3, 1], [6.3, 3.4]] : side ? [[-12.2, 3], [-6.2, 3.6], [0, 3.6], [6.2, 3.6], [12.2, 3]] : wing ? [[i === 0 || i === 6 ? 0.6 : -0.6, 3.6]] : [];
  for (const [j, y0, y1, m] of [[0, -2, CORNICE[0], GOLD], [1, CORNICE[0], CORNICE[1], W]]) {
    k.wall(m, f, -L, L, y0, y1, 0, bays.map(([u, w]) => middle && u === 0 && j === 0 ? { u0: -1.2, u1: 1.2, y0: 3.1, y1: 6.9, deep: 0.8, arch: true, fill: (h, e) => k.pane("paint #3b2f24", f, h.u0, h.u1, 3.1, 6.9, e) } : window(f, u, w, FLOOR[j])));
    if (bays.length > 1) bays.forEach(([u], n) => { const v = n + 1 < bays.length ? (u + bays[n + 1][0]) / 2 : null; if (v !== null) for (const e of side ? [-0.6, 0.6] : [0]) pillar(TRIM, f, v + e, j, 0.55); });
    if (bays.length) for (const e of [-1, 1]) if (!side) pillar(TRIM, f, e * (L - 0.45), j, 0.7);
  }
  k.block(TRIM, f, -L, L, 2.5, 2.9, 0, 0.3);
  if (f.long > 5) k.balustrade(TRIM2, f, -L, L, 14.7, 1.35, { d: 0.2, pier: middle ? 6 : 5, step: 0.55 });
});
band(BODY, CORNICE[0]); band(BODY, CORNICE[1]); k.lid(LEAD, BODY, 14.8);
// The strapwork over the middle of each front.
for (const f of [sides(BODY)[2], sides(BODY)[8]]) { k.slab(TRIM2, f, [[-2.6, 14.7], [2.6, 14.7], [2.4, 15.9], [1.5, 16.2], [1.1, 17.1], [0, 17.7], [-1.1, 17.1], [-1.5, 16.2], [-2.4, 15.9]], -0.1, 0.35); for (const u of [-3, 3]) { const [x, , z] = f.at(u, 0, 0); spike(x, -z, 14.8, 2.6); } }
// Terraces in front of both doors, with stairs that part to the left and right.
for (const e of [-1, 1]) {
  const plan = e < 0 ? box(-8, 8, -18.4, -14) : box(-8, 8, 14, 18.4), f = sides(plan)[e < 0 ? 0 : 2]; sides(plan).forEach((g) => k.wall(TRIM, g, -g.long / 2, g.long / 2, -2, 3, 0)); k.lid("concrete #a79a80", plan, 3); k.balustrade(TRIM2, f, -8, 8, 3, 1, { pier: 4 });
  for (const s of [-1, 1]) for (let j = 0; j < 9; j++) { const u = s * (8.2 + j * 0.42); k.block(TRIM, f, min(u, u + s * 0.44), max(u, u + s * 0.44), -2, 2.8 - j * 0.33, -3, -0.6); }
  for (const u of [-5, 0, 5]) k.pane("glass #2c3034", f, u - 0.9, u + 0.9, 0.3, 2.3, 0.04);
}
// The towers.
for (const [cx, cy] of [[-19.3, -19], [19.3, -19], [19.3, 19], [-19.3, 19]]) {
  const H = 3.75, plan = box(cx - H, cx + H, cy - H, cy + H);
  sides(plan).forEach((f) => {
    [GOLD, W, PALE].forEach((m, j) => {
      k.wall(m, f, -H, H, j ? CORNICE[j - 1] : -2, CORNICE[j], 0, [window(f, 0, 2.7, FLOOR[j])]);
      for (const e of [-1, 1]) { pillar(j === 2 ? TRIM2 : TRIM, f, e * (H - 0.4), j, 0.6); pillar(j === 2 ? TRIM2 : TRIM, f, e * 1.95, j, 0.4); const y = FLOOR[j][0] + 1; k.slab(DARK, f, [[-0.33, 0], [0.33, 0], [0.33, 1.2], [0.2, 1.5], [-0.2, 1.5], [-0.33, 1.2]].map(([a, b]) => [e * 2.7 + a, y + b]), 0, 0.03); }
    });
    k.block(TRIM, f, -H, H, 2.5, 2.9, 0, 0.3);
    // A gable of curls, with a ring in the middle and a figure on top.
    const half = [[2.7, 19.7], [2.75, 20.5], [2.3, 21.1], [1.75, 21.2], [1.55, 21.9], [1.2, 22.5], [0.6, 22.8]];
    k.slab(TRIM2, f, [...half, ...half.map(([u, y]) => [-u, y]).reverse()], -0.75, -0.25);
    k.hoop(DARK, f, [0, 21.2], [[0.85, -0.25], [0.8, -0.1], [0.6, -0.1], [0.55, -0.22]], 16); k.slab("paint #3d3529", f, ringOf(0.55, 14).map(([a, b]) => [a, 21.2 + b]), -0.3, -0.23);
    for (const e of [-1, 1]) { k.hoop(TRIM2, f, [e * 2.2, 20.4], [[0.62, -0.3], [0.55, -0.08], [0.3, -0.08], [0.25, -0.3]], 12); }
    const [x, , z] = f.at(0, 0, -0.5); k.turned(TRIM2, x, -z, [[0.3, 22.7], [0.32, 23], [0.16, 23.2], [0.26, 23.7], [0.12, 23.95], [0.15, 24.15], [0.02, 24.4]], 7);
  });
  CORNICE.forEach((y) => band(plan, y)); k.lid(LEAD, plan, 19.7);
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) spike(cx + i * 3.4, cy + j * 3.4, 19.7, 3.6);
}
// The great hall.
{
  const C = -0.6, plan = box(-11.2, 11.2, C - 7.1, C + 7.1);
  sides(plan).forEach((f, i) => {
    const L = f.long / 2, at = i % 2 ? [-3.1, 3.1] : [-7.4, -2.45, 2.45, 7.4], arched = (u) => { const [y0, y1] = [23.1, 27.2]; return { ...k.hole(f, u, 2.3, y0, y1, { glass: GLASS, bar: BAR, lights: 3, cross: 1, arch: true, deep: 0.45 }) }; };
    k.wall(W, f, -L, L, 14, 21.9, 0, at.map((u) => window(f, u, 2.4, [18.9, 21.2], { arch: true, cross: 0 })));
    k.wall(PALE, f, -L, L, 21.9, 28.7, 0, at.map(arched));
    for (const u of at) { k.hoop(TRIM2, f, [u, 26.05], [[1.5, 0], [1.5, 0.16], [1.15, 0.16], [1.15, 0]], 16, 0, 0.5); k.block(TRIM2, f, u - 1.4, u + 1.4, 22.75, 23, 0, 0.25); k.hoop(BAR, f, [u, 26.3], [[0.5, -0.36], [0.38, -0.36]], 12); }
    k.balustrade(TRIM2, f, -L, L, 28.9, 1.3, { d: 0.25, pier: i % 2 ? 4.6 : 4.4, step: 0.6 });
  });
  k.ledge(TRIM2, plan, [[0, 21.6], [0.4, 21.75], [0.4, 22], [0, 22.1]]); k.ledge(TRIM2, plan, [[0, 28.4], [0.45, 28.7], [0.45, 28.95], [0, 29]]); k.lid(LEAD, plan, 28.9);
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const x = i * 11.4, n = C + j * 7.3;
    k.turned(PALE, x, n, [[0.35, 21.4], [1, 22.6], [1.65, 23.6], [1.65, 28.6]], 16); k.turned(TRIM2, x, n, [[1.65, 28.4], [1.95, 28.65], [1.95, 28.95], [1.6, 29], [1.6, 31.3], [1.9, 31.5], [1.9, 31.8], [1.5, 31.9]], 16);
    k.turned("lead #6f7674", x, n, [[1.62, 31.8], [1.55, 32.4], [1.15, 33], [0.6, 33.35], [0.2, 33.45], [0.3, 33.8], [0.05, 34.4]], 14);
    for (let q = 0; q < 6; q++) { const a = (q / 6) * 2 * PI; const g = { at: (u, y, d) => [x + (1.6 + d) * cos(a) - u * sin(a), y, -(n + (1.6 + d) * sin(a) + u * cos(a))] }; k.pane("paint #3d3529", g, -0.28, 0.28, 29.5, 30.8, 0.02); }
  }
}
// Chimneys shaped like groups of columns.
for (const [x, n, y, tall] of [[-13, -12.4, 14.8, 5.6], [13, -12.4, 14.8, 5.6], [13, 12.4, 14.8, 5.6], [-13, 12.4, 14.8, 5.6], [-4.5, -0.6, 28.9, 3.7], [4.5, -0.6, 28.9, 3.7]]) { k.square(TRIM2, x, n, [[0.95, y], [0.95, y + 1.3], [1.05, y + 1.4]]); for (const [i, j] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) k.turned(TRIM2, x + i, n + j, [[0.4, y + 1.4], [0.3, y + 1.7], [0.27, y + tall - 0.4], [0.42, y + tall - 0.25], [0.42, y + tall]], 9); }
k.turn(42.5);
console.log(round(k.count()), "triangles");
await put(folder, k.save(), {
  id: "wollaton-hall", name: "Wollaton Hall", building: "w4438894", at: [52.947993, -1.209594],
  notes: "Drawn in code by site/scripts/art/wollaton-hall.mjs. The plan and the main heights are the laser scan's. Windows, gables, pinnacles, chimneys and colors are drawn after openly licensed photos on Geograph, so their sizes are estimates.",
});

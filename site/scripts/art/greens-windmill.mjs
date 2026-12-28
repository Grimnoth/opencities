// Green's Windmill in Sneinton: a round brick tower mill with a wooden stage, a white cap, four sails and a fantail.
// Where it stands, how tall it is and which way the sails faced come from the Environment Agency's laser scan. The rest is read off openly licensed photos.
// Run with: node site/scripts/art/greens-windmill.mjs places/gb/nottingham
import { kit, put } from "./nottingham-kit.mjs";
import { mix } from "./tools.mjs";

const { PI, cos, sin, hypot } = Math;
const BRICK = "brick #84503c", WOOD = "paint #2c2b2a", WHITE = "paint #e9e9e4", CAP = "paint #dcdeda", GLASS = "glass #333b40", DARK = "plain #26282a";
const k = kit(), { s } = k, wide = (y) => mix(4.35, 2.85, y / 14);
/** A square bar between two [toward the sails, left, up] points. */
const bar = (m, a, b, w = 0.1, h = w) => {
  const d = b.map((v, i) => v - a[i]), l = hypot(...d), e = d.map((v) => v / l), up = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], unit = (p) => p.map((v) => v / hypot(...p)), x = unit(cross(up, e)), y = cross(e, x);
  const at = (p, i, j) => { const q = p.map((v, n) => v + (x[n] * i * w) / 2 + (y[n] * j * h) / 2); return [q[0], q[2], -q[1]]; }, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  C.forEach((c, i) => { const n = C[(i + 1) % 4]; s.quad(m, at(a, ...c), at(a, ...n), at(b, ...n), at(b, ...c)); });
};
/** A thin board seen from both sides. */
const board = (m, p) => { const q = p.map(([a, b, c]) => [a, c, -b]); s.quad(m, ...q); s.quad(m, ...[...q].reverse()); };

// The tower, with small windows on four sides.
k.turned(BRICK, 0, 0, Array.from({ length: 8 }, (_, i) => [wide(i * 2), i * 2 - (i ? 0 : 1)]), 32);
for (const [turn, list] of [[0.6, [2.2, 5.8, 8.9, 11.6]], [2.3, [5.8, 8.9]], [3.9, [2.2, 5.8, 8.9, 11.6]], [5.4, [5.8, 8.9]]]) for (const y of list) {
  const r = wide(y + 0.6), f = { at: (u, h, d) => { const q = r + d - (h - y - 0.6) * 0.107; return [q * cos(turn) - u * sin(turn), h, -(q * sin(turn) + u * cos(turn))]; } };
  k.block(WHITE, f, -0.5, 0.5, y - 0.1, y + 1.2, -0.3, 0.05); k.pane(GLASS, f, -0.4, 0.4, y, y + 1.1, 0.07); k.pane(WHITE, f, -0.03, 0.03, y, y + 1.1, 0.09); k.pane(WHITE, f, -0.4, 0.4, y + 0.52, y + 0.58, 0.09);
}
// The stage the miller stood on to set the sails, held up by struts.
{
  const n = 16, R = 6, y = 4.7, p = (i, r, h) => { const a = (i / n) * 2 * PI; return [r * cos(a), r * sin(a), h]; };
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [p(i, 3.6, y), p(i, R, y), p(i + 1, R, y), p(i + 1, 3.6, y)], low = (q) => [q[0], q[1], q[2] - 0.25];
    board(WOOD, [a, b, c, d]); board(WOOD, [a, b, c, d].map(low)); board(WOOD, [low(b), low(c), c, b]);
    bar(WOOD, p(i, wide(2.6) - 0.1, 2.4), p(i, R - 0.5, y - 0.2), 0.16); bar(WOOD, p(i, R - 0.06, y), p(i, R - 0.06, y + 1.15), 0.1);
    for (const h of [1.1, 0.6]) bar(WOOD, p(i, R - 0.06, y + h), p(i + 1, R - 0.06, y + h), 0.08);
    bar(WOOD, p(i, R - 0.06, y + 0.1), p(i + 1, R - 0.06, y + 1.05), 0.06);
  }
}
// The cap, shaped like an onion, with a ball on top.
k.turned(CAP, 0, 0, [[2.85, 13.9], [3.12, 14], [3.12, 14.5], [3, 15.2], [2.65, 16.1], [2, 16.9], [1.2, 17.45], [0.55, 17.9], [0.2, 18.5], [0.08, 19]], 24);
k.turned(DARK, 0, 0, [[0.02, 18.95], [0.2, 19.1], [0.2, 19.3], [0.02, 19.45]], 10);
// The sails: two with shutters and two with bare bars, on a shaft that tips up a little.
{
  const hub = [4.1, 0, 16.2], tip = 0.1;
  bar(DARK, [1.5, 0, 15.94], [4.4, 0, 16.23], 0.5);
  for (let q = 0; q < 4; q++) {
    const a = 0.86 + (q * PI) / 2, at = (r, o, d = 0) => { const v = r * cos(a) - o * sin(a), h = r * sin(a) + o * cos(a); return [hub[0] + d - h * tip, v, hub[2] + h]; }, R = 8.6;
    bar(WHITE, at(0, 0), at(R, 0), 0.24); bar(WHITE, at(1.4, 1.45, 0.05), at(R, 1.45, 0.05), 0.08); bar(WHITE, at(1.4, -0.4, 0.05), at(R, -0.4, 0.05), 0.06);
    const n = 24; for (let i = 0; i <= n; i++) { const r = mix(1.4, R, i / n); if (q % 2 && i < n) board(WHITE, [at(r, 0.1, 0.04), at(r, 1.42, 0.04), at(r + 0.22, 1.42, 0.12), at(r + 0.22, 0.1, 0.12)]); else bar(WHITE, at(r, -0.4, 0.05), at(r, 1.45, 0.05), 0.055); }
  }
}
// The fantail turns the cap into the wind.
{
  const c = [-6, 0, 18.4];
  for (const v of [-1, 1]) { bar(WHITE, [-2.4, v, 14.4], [-5.4, v, 14.9], 0.16); bar(WHITE, [-5.4, v, 14.9], [-5.8, v * 0.35, 18.4], 0.12); bar(WHITE, [-2, v, 16.3], [-5.8, v * 0.35, 18.4], 0.1); bar(WHITE, [-2.4, v, 15.5], [-5.45, v, 15.9], 0.07); for (const x of [-3.2, -4, -4.8]) bar(WHITE, [x, v, 14.6], [x, v, 15.7], 0.06); }
  board(WHITE, [[-2.6, -1, 14.45], [-2.6, 1, 14.45], [-5.4, 1, 14.9], [-5.4, -1, 14.9]]); bar(WHITE, [-5.4, -1, 14.9], [-5.4, 1, 14.9], 0.12); bar(DARK, [-5.6, 0, 18.4], [-6.15, 0, 18.4], 0.3);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI, at = (r, o, d) => [c[0] + d, r * cos(a) - o * sin(a), c[2] + r * sin(a) + o * cos(a)]; board(WHITE, [at(0.2, -0.08, 0), at(1.6, -0.38, -0.12), at(1.6, 0.38, 0.12), at(0.2, 0.08, 0)]); }
}
// In the scan the sails faced west-southwest, as they would in the usual wind.
k.turn(209.5);
await put(process.argv[2], k.save(), {
  id: "greens-windmill", name: "Green's Windmill", building: "w222030385", at: [52.952105, -1.129426],
  notes: "Drawn in code by site/scripts/art/greens-windmill.mjs. The spot, the height and the way the sails faced are the laser scan's. The stage, windows, sails, fantail and colors are drawn after openly licensed photos on Geograph, so their sizes are estimates. The sails do not turn.",
});

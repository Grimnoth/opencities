// Where the Seattle Washington Temple stands, and how high the paving before its doors lies over the land at that spot. The temple and its grounds both read this, so they always meet.
import { existsSync } from "node:fs";
import { gon } from "./temple-kit.mjs";
import { text } from "./south-jordan-parts.mjs";
import { floorOf } from "./wasatch-grounds.mjs";

export const PLACE = "us/bellevue", SEATTLE = [47.58407, -122.14096];
export const levelOf = () => (existsSync(new URL(`../../../places/${PLACE}/scene.json`, import.meta.url)) ? floorOf(PLACE, SEATTLE, [[-31, -8], [-31, -4], [-31, 0], [-31, 4], [-31, 8]]) : 0);

const { PI, abs, atan, cos, sign, sin } = Math, TRIM = "paint #efece4", CAP = "metal #a9aaa8", SOFFIT = "paint #d6d0c3", TILE = "dull #d8d4ca", GLOW = "lamp #ffe9c4", YC = 0.2;
/** The crescent canopy before the doors, on six groups of three fins. Heights are the laser scan's own, moved by `up`. */
export function canopy(k, up) {
  const Z0 = 6.42 + up, Z1 = 7.1 + up, ys = Array.from({ length: 25 }, (_, i) => -17.4 + (34.8 * i) / 24), edge = (y) => { const t = abs(y) / 17.4; return [-34 - 2.9 * t ** 2.1, -28.4 - 4.3 * t ** 1.8]; }, line = (o) => [...ys.map((y) => [edge(y)[0] - o, YC + y]), ...ys.slice().reverse().map((y) => [edge(y)[1] + o, YC + y])];
  for (let i = 0; i + 1 < ys.length; i++) { const [a, b] = [ys[i], ys[i + 1]], [p, q] = [edge(a), edge(b)]; k.quad(TILE, [p[0], YC + a, Z1 - 0.06], [q[0], YC + b, Z1 - 0.06], [q[1], YC + b, Z1 - 0.06], [p[1], YC + a, Z1 - 0.06].map((v) => v)); k.quad(TILE, [p[1], YC + a, Z1 - 0.06], [q[1], YC + b, Z1 - 0.06], [q[0], YC + b, Z1 - 0.06], [p[0], YC + a, Z1 - 0.06]); k.quad(SOFFIT, [p[0], YC + a, Z0], [q[0], YC + b, Z0], [q[1], YC + b, Z0], [p[1], YC + a, Z0]); }
  const ring = line(0).reverse(); k.molding(TRIM, ring, [[-0.05, Z0], [0.02, Z0], [0.1, Z0 + 0.3]]); k.molding(CAP, ring, [[0.12, Z0 + 0.3], [0.2, Z0 + 0.34], [0.2, Z1 - 0.02], [0.14, Z1 + 0.04], [-0.3, Z1 + 0.04], [-0.3, Z1 - 0.08]]);
  // Its link to the building.
  k.box(TILE, -27, YC, 3.8, 9.2, Z0 + 0.02, Z1 - 0.05); k.box(SOFFIT, -27, YC, 3.8, 9.1, Z0 - 0.02, Z0 + 0.04); for (const s of [1, -1]) k.box(TRIM, -26.8, YC + s * 4.65, 3.6, 0.16, Z0 - 0.05, Z1 + 0.02);
  // Six groups of three fins that widen toward the roof.
  for (const y of [-15.3, -9.2, -3.2, 3.2, 9.2, 15.3]) {
    const t = abs(y) / 17.4, x = (edge(y)[0] + edge(y)[1]) / 2 - 0.4, lean = (atan(((2.9 * 2.1 * t ** 1.1) / 17.4) * sign(y)) * 180) / PI, a = (lean * PI) / 180;
    for (const [i, base] of [[0, 180], [1, 62], [2, -62]]) { const g = ((base - lean) * PI) / 180, f = (r, z, o) => [x + cos(g) * r - sin(g) * o, YC + y + sin(g) * r + cos(g) * o, z], zs = [[3 + up, 0.62], [5 + up, 0.62], [5.6 + up, 0.68], [6 + up, 0.8], [6.25 + up, 0.98], [Z0 + 0.02, 1.25]]; for (let j = 0; j + 1 < zs.length; j++) { const [[z, r], [z1, r1]] = [zs[j], zs[j + 1]], h = 0.13, inn = 0.16; for (const s of [1, -1]) { const P = [f(inn, z, s * h), f(r, z, s * h), f(r1, z1, s * h), f(inn, z1, s * h)]; k.quad(TRIM, ...(s < 0 ? P : P.reverse())); } k.quad(TRIM, f(r, z, -h), f(r, z, h), f(r1, z1, h), f(r1, z1, -h)); k.quad(TRIM, f(inn, z, h), f(inn, z, -h), f(inn, z1, -h), f(inn, z1, h)); } }
  }
  for (const y of [-12.2, -6.2, 0, 6.2, 12.2]) k.prism(GLOW, gon((edge(y)[0] + edge(y)[1]) / 2, YC + y, 0.2, 14), Z0 - 0.03, Z0 + 0.02, { base: true });
}

/** Letters with strokes about 2 cm wider, so that thin ones aren't lost when the model is packed. */
export function bold(k, m, words, high, put, o) { for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) text(k, m, words, high, (u, z) => put(u + a * 0.009, z + b * 0.009), o); }

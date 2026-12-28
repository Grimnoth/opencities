// A stone bench on the grounds. The contributor once put a trumpet and a camera on it. They aren't always there.
//   node site/scripts/art/logan-temple-bench.mjs OUT.glb
import { grounds } from "./wasatch-grounds.mjs";

const [out] = process.argv.slice(2), { cos, hypot, PI, sin } = Math, TAU = 2 * PI;
if (!out) throw new Error("Say where to save it: node site/scripts/art/logan-temple-bench.mjs OUT.glb");
const k = grounds("us/logan", [41.73413, -111.82796]), PAVING = 0.18, X = -75, Y = -63;
const add = (a, b, t = 1) => a.map((v, i) => v + b[i] * t), sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };
const z = k.ground(X, Y) + PAVING, f = (u, v, h = 0) => [X + u, Y + v, z + h];
/** A soft tube through spots, each [east, north, up, thickness]. */
function tube(m, list, n = 10) {
  let last = null;
  k.s.skin(m, list.map((q, i) => {
    const p = list[Math.max(0, i - 1)], r = list[Math.min(list.length - 1, i + 1)], d = unit(sub(r.slice(0, 3), p.slice(0, 3)));
    const first = last ? sub(last, d.map((v) => v * (last[0] * d[0] + last[1] * d[1] + last[2] * d[2]))) : cross(Math.abs(d[2]) > 0.8 ? [0, 1, 0] : [0, 0, 1], d);
    const side = unit(hypot(...first) > 0.05 ? first : cross([0, 1, 0], d)), up = cross(d, side);
    last = side;
    return Array.from({ length: n }, (_, j) => { const t = (j / n) * TAU, [px, py, pz] = f(...add(add(q.slice(0, 3), side, q[3] * cos(t)), up, q[3] * sin(t))); return [px, pz, -py]; });
  }), { base: true });
}
const bar = (m, p, q, w, h = w) => k.bar(m, f(...p), f(...q), w, h);

// The sitting area, and on it the bench: a stone slab on two stone legs that runs north and south.
const STONE = "stone #b9b3a8", PAVE = "concrete #c6c1b7";
bar(PAVE, [0.1, -1.4, -0.1], [0.1, 1.4, -0.1], 1.6, 0.21);
bar(STONE, [0, -0.9, 0.41], [0, 0.9, 0.41], 0.44, 0.1);
for (const v of [-0.66, 0.66]) bar(STONE, [0, v - 0.08, 0.18], [0, v + 0.08, 0.18], 0.34, 0.37);
// The trumpet lies on its side on the seat, its bell to the north: about half a meter long.
{
  const B = "gold #e0ab3a", S = "metal #dfe1e2", t = (x, y, h) => [-0.02 - h, -0.42 + x, 0.525 + y], P = (list, m = B, e = 8) => tube(m, list.map(([x, y, h, r]) => [...t(x, y, h), r]), e);
  // Here x is along the horn, y up from the seat and h across it.
  P([[-0.27, 0, 0.032, 0.0065], [0.13, 0, 0.032, 0.0065], [0.165, 0, 0.026, 0.0065], [0.18, 0, 0, 0.0065], [0.165, 0, -0.028, 0.0065], [0.13, 0, -0.034, 0.0065], [-0.14, 0, -0.034, 0.0065]]);
  P([[-0.14, 0, -0.034, 0.0068], [-0.175, 0, -0.028, 0.007], [-0.19, 0, 0, 0.0074], [-0.175, 0, 0.028, 0.0078], [-0.14, 0, 0.034, 0.008], [0.1, 0, 0.034, 0.0095], [0.19, 0, 0.034, 0.014], [0.235, 0, 0.034, 0.024], [0.262, 0, 0.034, 0.042], [0.275, 0, 0.034, 0.061], [0.277, 0, 0.034, 0.063], [0.272, 0, 0.034, 0.058], [0.24, 0, 0.034, 0.02]], B, 18);
  for (const x of [-0.035, -0.008, 0.019]) { P([[x, -0.05, 0.004, 0.0118], [x, 0.05, 0.004, 0.0118]], B, 10); P([[x, 0.05, 0.004, 0.0126], [x, 0.058, 0.004, 0.0126]], S, 10); P([[x, 0.058, 0.004, 0.0035], [x, 0.077, 0.004, 0.0035]], S, 6); P([[x, 0.076, 0.004, 0.009], [x, 0.08, 0.004, 0.009]], "paint #f5f1e6", 8); }
  P([[-0.27, 0, 0.032, 0.0058], [-0.315, 0, 0.032, 0.005], [-0.335, 0, 0.032, 0.0095], [-0.345, 0, 0.032, 0.0128]], S, 10);
}
// The camera stands beside it, its lens to the east, with its strap lying on the seat.
{
  const K = "paint #1d1e20", G = "dull #2b2c2f", v = 0.3, h = 0.515;
  bar(K, [0, v - 0.072, h], [0, v + 0.072, h], 0.065, 0.095); bar(K, [0, v - 0.028, h + 0.06], [0, v + 0.028, h + 0.06], 0.055, 0.03);
  tube(G, [[0.03, v, h - 0.004, 0.038], [0.11, v, h - 0.004, 0.04]], 16); tube("glass #33466a", [[0.111, v, h - 0.004, 0.03], [0.114, v, h - 0.004, 0.022]], 16);
  bar("metal #dfe1e2", [0, v + 0.045, h + 0.048], [0, v + 0.045, h + 0.062], 0.022);
  tube(K, [[-0.01, v - 0.07, h + 0.03, 0.006], [0.02, v - 0.14, 0.47, 0.006], [0.07, v - 0.06, 0.467, 0.006], [0.09, v + 0.08, 0.467, 0.006], [0.02, v + 0.15, 0.47, 0.006], [-0.01, v + 0.07, h + 0.03, 0.006]], 6);
}
k.save(out);

/*! Jetpack City, revision 39b530f, MIT, (c) 2026 dannomayernotabot: https://github.com/dannomayernotabot/jetpack-city */
import * as THREE from "three";

// A squirrel is sewn from a few rounded sheets, after the way that Jetpack City sews its animals. Each corner knows which limb it is on, and the graphics card moves the limbs. It faces -z. See bird-paint.ts.

type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Collects the sheets of one animal. */
function sewing() {
  const position: number[] = [], normal: number[] = [], color: number[] = [], limbs: number[] = [], index: number[] = [];
  const sewn = {
    limb: 0,
    /** A net of corners, row by row, that closes on itself. `paint` gives the color of a corner by its row and its angle. */
    net(rows: V[][], paint: (row: number, angle: number) => THREE.Color) {
      const base = position.length / 3, n = rows[0].length, m = rows.length;
      rows.forEach((row, j) => row.forEach((p, i) => {
        const across = sub(row[(i + 1) % n], row[(i + n - 1) % n]), along = sub(rows[Math.min(m - 1, j + 1)][i], rows[Math.max(0, j - 1)][i]);
        let out = unit(cross(along, across));
        // Where a whole row meets in one point, outward is away from the next row.
        if (Math.hypot(...across) < 1e-5 || Math.hypot(...along) < 1e-5) out = unit(sub(p, rows[j ? 0 : m - 1][(i + (n >> 1)) % n]));
        const c = paint(j, (i / n) * Math.PI * 2);
        position.push(...p); normal.push(...out); color.push(c.r, c.g, c.b); limbs.push(sewn.limb);
      }));
      for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = base + j * n + i, b = base + j * n + (i + 1) % n, c = a + n, d = b + n; index.push(a, c, b, b, c, d); }
    },
    /** A body along some rings, each with its height, its place from front to back, and half its width and its depth. `x` puts it to one side. */
    loft(rings: [y: number, z: number, wide: number, deep: number][], paint: (row: number, angle: number) => THREE.Color, n = 10, x = 0) {
      sewn.net(rings.map(([y, z, wide, deep], j) => {
        const [y0, z0] = rings[Math.max(0, j - 1)], [y1, z1] = rings[Math.min(rings.length - 1, j + 1)], l = Math.hypot(y1 - y0, z1 - z0) || 1;
        return Array.from({ length: n }, (_, k): V => { const a = (k / n) * Math.PI * 2, up = Math.sin(a) * deep; return [x + Math.cos(a) * wide, y - ((z1 - z0) / l) * up, z + ((y1 - y0) / l) * up]; });
      }), paint);
    },
    /** An egg: its middle and half its size. */
    egg([x, y, z]: V, [a, b, c]: V, paint: THREE.Color, n = 8, m = 5) {
      sewn.net(Array.from({ length: m + 1 }, (_, j) => { const up = (j / m - 0.5) * Math.PI, w = Math.cos(up); return Array.from({ length: n }, (_, i): V => { const t = (i / n) * Math.PI * 2; return [x + a * w * Math.cos(t), y + b * Math.sin(up), z - c * w * Math.sin(t)]; }); }), () => paint);
    },
    done() {
      const g = new THREE.BufferGeometry();
      for (const [name, a, n] of [["position", position, 3], ["normal", normal, 3], ["aColor", color, 3], ["aLimb", limbs, 1]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
      return g.setIndex(index);
    },
  };
  return sewn;
}

/** Its back, its belly, its tail, and the paler tips of the tail's hairs. */
export const SQUIRRELS = { gray: ["#857d72", "#dcd6ca", "#7b7369", "#c4beb2"], red: ["#96502c", "#e8dccb", "#8a4526", "#a9663f"], brown: ["#6f5f47", "#a4673f", "#66573f", "#a58f6b"] };
/** Limbs: 0 is the body, 1 the tail and 2 the front legs, which it lifts to its mouth when it sits up. */
export function squirrelShape(paints: string[]) {
  const w = sewing(), [back, belly, tail, tips] = paints.map((p) => new THREE.Color().setStyle(p, THREE.LinearSRGBColorSpace)), dark = new THREE.Color(0.05, 0.045, 0.04);
  // Rings run from its rump to its nose, so its belly is where the angle's sine is below 0.
  const fur = (_: number, a: number) => back.clone().lerp(belly, Math.min(1, Math.max(0, (-Math.sin(a) - 0.35) * 2.6)));
  w.loft([[0.045, 0.088, 0.004, 0.004], [0.05, 0.08, 0.024, 0.026], [0.058, 0.055, 0.038, 0.042], [0.062, 0.02, 0.041, 0.045], [0.064, -0.015, 0.037, 0.04], [0.07, -0.048, 0.029, 0.031], [0.082, -0.076, 0.022, 0.024], [0.095, -0.096, 0.0215, 0.0225], [0.1, -0.113, 0.021, 0.0215], [0.097, -0.13, 0.0165, 0.016], [0.092, -0.144, 0.0105, 0.0105], [0.089, -0.153, 0.006, 0.0065], [0.088, -0.156, 0.001, 0.001]], fur, 12);
  w.egg([0, 0.0905, -0.1555], [0.0035, 0.003, 0.003], dark, 5, 3);
  for (const e of [-1, 1]) {
    w.egg([e * 0.0135, 0.1245, -0.101], [0.0065, 0.0125, 0.0045], back, 6, 4);
    w.egg([e * 0.0172, 0.103, -0.1245], [0.0033, 0.0058, 0.0064], back.clone().lerp(belly, 0.55), 7, 4); w.egg([e * 0.0188, 0.103, -0.1248], [0.0035, 0.0046, 0.005], dark, 6, 4);
    w.egg([e * 0.029, 0.04, 0.042], [0.018, 0.034, 0.036], back, 9, 6);
    w.loft([[0.008, 0.056, 0.004, 0.004], [0.008, 0.045, 0.008, 0.0075], [0.006, 0.02, 0.0075, 0.006], [0.005, 0.0, 0.0075, 0.005], [0.0045, -0.008, 0.003, 0.003]], () => back, 6, e * 0.034);
  }
  w.limb = 2;
  for (const e of [-1, 1]) w.loft([[0.062, -0.05, 0.006, 0.01], [0.048, -0.058, 0.0105, 0.012], [0.03, -0.066, 0.008, 0.008], [0.014, -0.068, 0.0058, 0.0055], [0.006, -0.073, 0.0065, 0.0055], [0.003, -0.084, 0.003, 0.003]], () => back, 6, e * 0.02);
  w.limb = 1;
  w.loft([[0.05, 0.078, 0.01, 0.01], [0.05, 0.1, 0.019, 0.016], [0.068, 0.121, 0.029, 0.02], [0.1, 0.128, 0.036, 0.024], [0.138, 0.121, 0.039, 0.025], [0.174, 0.112, 0.037, 0.025], [0.2, 0.118, 0.033, 0.024], [0.213, 0.137, 0.027, 0.022], [0.207, 0.157, 0.017, 0.016], [0.197, 0.166, 0.002, 0.002]], (j, a) => tail.clone().lerp(tips, Math.min(1, Math.abs(Math.cos(a)) ** 3 * 0.9 + (j > 7 ? 0.5 : 0))), 10);
  return w.done();
}

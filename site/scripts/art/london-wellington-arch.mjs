// Draws the Wellington Arch: Corinthian columns on both fronts, a plain block on top, and the four bronze horses.
//   node site/scripts/art/london-wellington-arch.mjs places/gb/london
// Plan and heights up to the stone's top: the Environment Agency's laser scans. The rest: photos on Wikimedia Commons, named in SOURCES.md in the place's folder.
import { M, box, landmark, moved, side } from "./london-kit.mjs";

const ZERO = 14.16, STREET = 14.2, C = [1, 0.4]; // The map's ground, the paving, and the middle of the arch.
const B = { ...M, stone: "stone #cbc2ae", trim: "stone #d6cebc", bronze: "copper #46504a" };
const LOW = STREET - 1.5, BASE = 16.1, CAP = 26.7, TOP = 29.3;

await landmark((d) => {
  const { k } = d, at = (u0, u1, v0, v1) => box(C[0] + u0, C[0] + u1, C[1] + v0, C[1] + v1), open = () => () => {}, W = 5.2, V = 9.6;
  const [south, east, north, west] = [0, 1, 2, 3].map((i) => { const p = at(-W, W, -V, V); return side(p[i], p[(i + 1) % 4]); });

  // ---------- The two fronts ----------
  for (const f of [east, west]) {
    const c = V, h = d.hole(f, c, 5.7, LOW, 24.3, { arch: true, deep: W, fill: open });
    k.wall(B.stone, f, 0, f.long, LOW, CAP, 0, [h]); d.band(f, 0, c - 2.85, STREET - 1, BASE, 0.25, B.trim); d.band(f, c + 2.85, f.long, STREET - 1, BASE, 0.25, B.trim);
    k.hoop(B.trim, f, [c, 21.45], [[3.35, 0], [3.35, 0.16], [3.1, 0.2], [2.85, 0.12], [2.85, 0]], 22, 0, 0.5); for (const g of [-1, 1]) k.block(B.trim, f, ...(g < 0 ? [c - 3.35, c - 2.86] : [c + 2.86, c + 3.35]), BASE, 21.45, 0, 0.14);
    k.slab(B.trim, f, [[c - 0.35, 24.2], [c + 0.35, 24.2], [c + 0.5, 25.4], [c - 0.5, 25.4]], 0, 0.35);
    for (const g of [-1, 1]) {
      // Two columns stand on each block, in front of flat piers, and the corner has a pier of its own.
      k.block(B.trim, f, c + g * 5.3 - 2.15, c + g * 5.3 + 2.15, LOW, BASE, 0, 2.25); d.band(moved(f, 2.25), c + g * 5.3 - 2.15, c + g * 5.3 + 2.15, BASE - 0.3, BASE, 0.12, B.trim);
      for (const u of [3.95, 6.65]) { d.column(f, c + g * u, 1.45, BASE, CAP, 0.62, { cap: "leaf", m: B.stone, trim: B.trim, n: 20 }); d.pilaster(f, c + g * u, 1.1, BASE, CAP, { cap: "leaf", m: B.stone, trim: B.trim, out: 0.2 }); }
      d.pilaster(f, c + g * (V - 0.62), 1.15, BASE, CAP, { cap: "leaf", m: B.stone, trim: B.trim, out: 0.25 }); k.block(B.trim, f, c + g * 5.3 - 0.7, c + g * 5.3 + 0.7, 17.4, 18.3, 0, 0.12);
      for (const u of [0.75, 1.75]) k.hoop(B.trim, f, [c + g * u * 1.5, 25.75], [[0.42, 0], [0.42, 0.12], [0.3, 0.1], [0.01, 0.04]], 14);
    }
  }
  // The coffered vault: raised ribs across the round ceiling.
  for (let u = -W + 0.5; u < W; u += 0.95) k.hoop(B.trim, { ...east, at: (s, y, e = 0) => east.at(s, y, e - W) }, [V, 21.45], [[2.86, u - 0.12], [2.7, u - 0.12], [2.7, u + 0.12], [2.86, u + 0.12]], 16, 0, 0.5);

  // ---------- The two ends ----------
  for (const f of [south, north]) {
    k.wall(B.stone, f, 0, f.long, LOW, CAP, 0, [d.hole(f, W, 0.95, 17.4, 20.2, { cols: 2, rows: 5 }), d.hole(f, W, 1.05, STREET, 15.9, { fill: d.plain(B.door) })]); d.dress(f, { u0: W - 0.48, u1: W + 0.48, y0: 17.4, y1: 20.2 }, 0, { m: B.trim });
    d.band(f, 0, W - 0.53, STREET - 1, BASE, 0.25, B.trim); d.band(f, W + 0.53, f.long, STREET - 1, BASE, 0.25, B.trim); d.band(f, 0, f.long, 25.1, 25.3, 0.1, B.trim);
    for (const g of [-1, 1]) d.pilaster(f, W + g * (W - 0.62), 1.15, BASE, CAP, { cap: "leaf", m: B.stone, trim: B.trim, out: 0.25 });
    k.block(B.trim, f, W - 1.7, W + 1.7, 24, 24.9, 0, 0.1); for (const u of [-1.4, 0, 1.4]) k.hoop(B.trim, f, [W + u, 25.9], [[0.42, 0], [0.42, 0.12], [0.3, 0.1], [0.01, 0.04]], 14);
  }

  // ---------- The entablature, which steps forward over the columns ----------
  const X = W + 2.1, Y = 7.45, Z = W + 0.28, Q = V + 0.28, line = [[-Z, -Q], [Z, -Q], [Z, -Y], [X, -Y], [X, Y], [Z, Y], [Z, Q], [-Z, Q], [-Z, Y], [-X, Y], [-X, -Y], [-Z, -Y]].map(([u, v]) => [C[0] + u, C[1] + v]), inner = [2, 5, 8, 11];
  for (let i = 0; i < 12; i++) {
    const f = side(line[i], line[(i + 1) % 12]), e = [inner.includes(i) ? -1 : 1, inner.includes((i + 1) % 12) ? -1 : 1];
    k.pane(B.trim, f, 0, f.long, CAP, 27.35, 0); d.band(f, 0, f.long, 27.35, 27.5, 0.12, B.trim, e); k.pane(B.stone, f, 0, f.long, 27.5, 28.4, 0); d.cornice(f, 0, f.long, TOP, { out: 0.95, h: 0.95, m: B.trim, teeth: 0.42, ends: e });
  }
  k.lid(B.trim, line, TOP + 0.03); k.lid(B.stone, at(-X, X, -Y, Y).reverse(), CAP);
  d.prism(B.stone, B.trim, at(-W - 0.1, W + 0.1, -8.1, 8.1), TOP, 30); d.prism(B.stone, B.trim, at(-4.8, 4.8, -7.6, 7.6), 30, 33.1);
  for (const [i, p] of at(-4.8, 4.8, -7.6, 7.6).entries()) { const f = side(p, at(-4.8, 4.8, -7.6, 7.6)[(i + 1) % 4]); d.cornice(f, 0, f.long, 33.3, { out: 0.35, h: 0.45, m: B.trim, ends: [1, 1] }); }
  d.prism(B.trim, B.trim, at(-4.4, 4.4, -4.3, 4.3), 33.2, 34.1);

  // ---------- The horses, the chariot and the winged figure, looking west ----------
  const m = B.bronze, p = (u, v, z) => [C[0] + u, C[1] + v, 34.1 + z], limb = (a, b, r, q) => d.limb(m, p(...a), p(...b), r, q);
  for (const [i, v] of [-2.7, -0.95, 0.95, 2.7].entries()) {
    const f = -(i % 3 ? 0.5 : 0), s = v + Math.sign(v) * 0.25; // The middle pair is a little ahead.
    limb([0.6 + f, v, 1.55], [-0.5 + f, v, 1.85], 0.55, 0.5); limb([-0.5 + f, v, 1.85], [-1.4 + f, s, 2.15], 0.52, 0.5); limb([-1.35 + f, s, 2.3], [-2.05 + f, s, 3.35], 0.42, 0.24); limb([-1.95 + f, s, 3.4], [-2.65 + f, s, 3.05], 0.25, 0.13);
    for (const g of [-0.22, 0.22]) { limb([0.75 + f, v + g, 1.5], [0.55 + f, v + g, 0.75], 0.3, 0.14); limb([0.55 + f, v + g, 0.75], [0.85 + f, v + g, 0], 0.13, 0.1); limb([-1.4 + f, s + g, 1.9], [-2.25 + f, s + g, 1.75 + g], 0.2, 0.11); limb([-2.25 + f, s + g, 1.75 + g], [-2.4 + f, s + g, 1.1 + g], 0.1, 0.09); limb([-1.92 + f, s + g * 0.6, 3.5], [-1.85 + f, s + g * 0.7, 3.78], 0.08, 0.01); }
    limb([1 + f, v, 1.75], [1.75 + f, v, 1], 0.17, 0.05); d.roof(m, p(-1.2 + f, s, 2.75), p(-1.1 + f, s + 0.05, 2.9), p(-1.75 + f, s + 0.05, 3.7), p(-1.95 + f, s, 3.6));
  }
  for (const g of [-1, 1]) { const f = side(p(1.6, g * 1.05, 0).slice(0, 2), p(3.4, g * 1.05, 0).slice(0, 2)); k.hoop(m, f, [0.9, 34.95], [[0.85, -0.07], [0.85, 0.07], [0.68, 0.07], [0.68, -0.07], [0.85, -0.07]], 18); for (let j = 0; j < 4; j++) { const a = (j * Math.PI) / 4, u = 2.5 + 0.72 * Math.cos(a), w = 2.5 - 0.72 * Math.cos(a); limb([u, g * 1.05, 0.85 + 0.72 * Math.sin(a)], [w, g * 1.05, 0.85 - 0.72 * Math.sin(a)], 0.05); } }
  d.k.turned(m, C[0] + 2.4, C[1], [[0.75, 34.9], [0.85, 35.2], [0.95, 36.1], [0.9, 36.15], [0.75, 35.5], [0.01, 35.4]], 14); limb([2.5, 0, 0.85], [-0.5, 0, 1.7], 0.1);
  // Peace steps down with her wings up.
  limb([2.6, 0, 1.6], [2.3, 0, 3.3], 0.62, 0.34); limb([2.3, 0, 3.3], [2.2, 0, 4.35], 0.32, 0.42); limb([2.2, 0, 4.35], [2.15, 0, 4.75], 0.16, 0.14); limb([2.15, 0, 4.7], [2.1, 0, 5.15], 0.22, 0.17);
  limb([2.2, -0.4, 4.25], [1.4, -1, 4.7], 0.13, 0.09); limb([1.4, -1, 4.7], [1, -1.3, 5.4], 0.09, 0.06); limb([2.2, 0.4, 4.25], [1.5, 1.1, 3.9], 0.13, 0.08); limb([1.5, 1.1, 3.9], [0.9, 1.3, 4.3], 0.08, 0.05);
  const hoop = side(p(0.9, -1.75, 0).slice(0, 2), p(0.9, -0.75, 0).slice(0, 2)); k.hoop(m, hoop, [0.45, 39.75], [[0.34, -0.05], [0.34, 0.05], [0.22, 0.05], [0.22, -0.05], [0.34, -0.05]], 12);
  for (const g of [-1, 1]) { const q = [[2.55, g * 0.2, 4.4], [2.9, g * 1, 5.6], [3.1, g * 1.75, 7.6], [3.4, g * 1.85, 6.6], [3.5, g * 1.6, 5.4], [3.3, g * 1, 4.1], [2.8, g * 0.35, 3.2]].map((x) => { const [u, v, z] = p(...x); return [u, z, -v]; }); for (const side1 of [1, -1]) d.face(m, [side1, 0, 0], ...q.map((x) => [x[0] + side1 * 0.06, x[1], x[2]])); for (let j = 0; j < 7; j++) { const a = q[j], b = q[(j + 1) % 7]; d.k.s.bar(m, a, b, -0.07, 0.07); } }
}, {
  zero: ZERO, turn: -1.18, building: "w24923117", id: "wellington-arch", name: "Wellington Arch", at: [51.502537, -0.150817], ways: [[5.4, 8.5, [-8.4, 0.4], [10.4, 0.4]]],
  notes: "Plan and heights of the stone are from the Environment Agency's laser scans. The columns are estimated from photos, and so are the bronze horses and the winged figure, which are simple shapes. The iron gates are left out.",
});

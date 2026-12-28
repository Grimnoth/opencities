// What Cambridge's old buildings share beyond `college-kit.mjs`: their stones and bricks, and the tall windows of the late Gothic chapels.
import { bow } from "./masonry.mjs";
import { lathe, ngon, tower, turret } from "./college-kit.mjs";
import { M, around, box, mix, side } from "./london-kit.mjs";

const { PI, abs, cos, max, sin } = Math, rad = PI / 180;
/** Cream stone from Northamptonshire and Lincolnshire, brown-red Tudor brick, and the pale yellow brick that the clay around the city makes. */
export const C = { cream: "ashlar #d6ccb4", pale: "ashlar #ddd6c5", trim: "stone #e0d8c6", worn: "stone #bfb49b", clunch: "ashlar #cbbd9c", red: "brick #96604a", dark: "brick #7d4c3d", gault: "brick #c3b184", tile: "slate #8a5a45", collyweston: "slate #8f8877", lead: M.lead, lawn: "paint #6f8f4e", path: "stone #b9ae98", cobble: "stone #9d968a", glass: "glass #3b4148" };

/** A late Gothic window: upright bars that run into the arch, a bar across, small arches under it, and twice as many lights in the head. */
export const upright = (d, f, { lights = 5, m = C.trim, glass = C.glass, across = [0.48], bar = 0.16, head = true } = {}) => (h, e) => {
  const { k } = d, { s } = k, w = h.u1 - h.u0, r = w / 2, u = (h.u0 + h.u1) / 2, rise = h.rise ?? r, foot = h.y1 - rise, o = e + 0.14, part = w / lights;
  const edge = Array.from({ length: 13 }, (_, i) => { const [a, b] = bow(r, rise, i / 12); return [u + a, foot + b]; });
  k.pane(glass, f, h.u0, h.u1, h.y0, foot, e); for (let i = 0; i < 12; i++) s.tri(glass, f.at(u, foot, e), f.at(...edge[i + 1], e), f.at(...edge[i], e));
  const top = (v) => { let y = foot; for (let i = 0; i <= 60; i++) { const [a, b] = bow(r, rise, i / 60); if (abs(a - v) < w / 60 + 0.01) y = max(y, foot + b); } return y; }, spring = foot - part * 0.5;
  const cusps = (y, half) => { const n = lights * half, q = w / n; for (let i = 0; i < n; i++) { const c = h.u0 + q * (i + 0.5); if (top(c - u) < y + q * 0.8) continue; for (const g of [-1, 1]) { const p = [f.at(c + g * q / 2, y, o), f.at(c + g * q / 2, y + q * 0.75, o), f.at(c, y + q * 0.75, o), f.at(c + g * q * 0.32, y + q * 0.42, o)]; s.quad(m, ...(g < 0 ? [p[0], p[3], p[2], p[1]] : p)); } k.pane(m, f, c - q / 2, c + q / 2, y + q * 0.75, y + q * 0.75 + bar * 0.8, o); } };
  for (let i = 1; i < lights; i++) k.pane(m, f, h.u0 + part * i - bar / 2, h.u0 + part * i + bar / 2, h.y0, top(h.u0 + part * i - u), o);
  for (const t of across) { const y = mix(h.y0, spring, t); cusps(y - part * 0.75, 1); }
  cusps(spring, 1);
  if (head) for (let i = 0; i < lights; i++) { const v = h.u0 + part * (i + 0.5), z = top(v - u); if (z > spring + part) k.pane(m, f, v - bar * 0.35, v + bar * 0.35, spring + part * 0.75, z, o); }
};
/** The raised stone edge over an arch. */
export function hood(d, f, h, m = C.trim, { out = 0.16, wide = 0.2, drop = 0.4 } = {}) {
  const { s } = d.k, r = (h.u1 - h.u0) / 2, u = (h.u0 + h.u1) / 2, rise = h.rise ?? r, y0 = h.y1 - rise, g = 0.16;
  for (let i = 0; i < 12; i++) { const [p, q] = [i, i + 1].map((j) => { const [a, b] = bow(r + g, rise + g, j / 12), [c, e] = bow(r + g + wide, rise + g + wide, j / 12); return [[u + a, y0 + b], [u + c, y0 + e]]; }); s.quad(m, f.at(...p[0], out), f.at(...q[0], out), f.at(...q[1], out), f.at(...p[1], out)); s.quad(m, f.at(...p[1], out), f.at(...q[1], out), f.at(...q[1], 0), f.at(...p[1], 0)); s.quad(m, f.at(...q[0], out), f.at(...p[0], out), f.at(...p[0], 0), f.at(...q[0], 0)); }
  for (const q of [u - r - g - wide, u + r + g]) d.k.block(m, f, q, q + wide, y0 - drop, y0, 0, out);
}

/** A gatehouse with a turret at each corner. `faces` is the compass-free direction of its front in degrees, counterclockwise from east. `top` is the wall's height, and `up` how far the turrets stand over it. */
export function gatehouse(d, at, { faces, w, l = w, top, up = 2.6, r = 1.2, foot = 0, arch = 3.2, high = 5, m = C.cream, trim = C.trim, cap = "battlements", arms = true, floors = 2, ...rest }) {
  const from = foot + high + 1.3, step = (top - 1 - from) / floors, wide = Math.min(1.7, (w - 2 * r) / 3);
  const t = tower(d, { at, turn: faces * rad, w, l, z0: foot - 1.5, z1: top, m, trim, arch: { w: arch, h: high, y: foot, rise: arch * 0.55 }, lines: [from - 0.5, ...Array.from({ length: floors - 1 }, (_, i) => from + step * (i + 1) - 0.4)], stages: Array.from({ length: floors }, (_, i) => ({ y: from + step * i + 0.25, w: wide, h: Math.min(2, step * 0.62), lights: 2, kind: "square", n: 2, edge: r / w + 0.06 })), turrets: { r, up, cap }, ...rest });
  // A coat of arms with a statue's niche over the arch.
  if (arms) for (const f of [t.walls[0]]) { const u = f.long / 2; d.k.block(trim, f, u - 0.75, u + 0.75, from + 0.2, from + 2.1, 0, 0.22); d.k.block("paint #7c3f35", f, u - 0.45, u + 0.45, from + 0.45, from + 1.6, 0.2, 0.3); d.k.block("gold #b99650", f, u - 0.3, u + 0.3, from + 1.6, from + 1.9, 0.2, 0.32); }
  return t;
}
/** An open lantern on a roof with a small dome. `z0` is where it leaves the roof and `z1` its very top. */
export function lantern(d, c, r, z0, z1, { m = M.white, cap = C.lead, n = 8, base = 0.35, foot = m } = {}) {
  const h = z1 - z0, a = z0 + h * base, b = z0 + h * 0.66;
  lathe(d, foot, c, n, [[r * 1.12, z0 - 1], [r * 1.12, a - 0.1], [r * 1.2, a]]); lathe(d, C.glass, c, n, [[r * 0.72, a], [r * 0.72, b]]);
  for (const [x, y] of ngon(c, r * 0.94, n)) d.k.turned(m, x, y, [[r * 0.13 + 0.05, a], [r * 0.13 + 0.05, b]], 6);
  for (const f of around(ngon(c, r, n))) d.k.block(m, f, 0, f.long, b - h * 0.05, b, -r * 0.2, 0);
  lathe(d, m, c, n, [[r, b], [r * 1.22, b + 0.12], [r * 1.22, b + 0.28], [r, b + 0.3]]); lathe(d, cap, c, n, [[r * 1.05, b + 0.28], [r * 0.95, b + h * 0.07], [r * 0.62, b + h * 0.14], [r * 0.22, b + h * 0.19], [0.06, b + h * 0.24]]);
  d.k.turned("gold #b99650", ...c, [[0.05, b + h * 0.22], [0.16, z1 - h * 0.06], [0.03, z1]], 6);
}
/** Columns in a row under a triangle. `f` is the wall behind, `c` the middle along it. */
export function portico(d, f, c, wide, y0, y1, { n = 4, out = 3, r = 0.42, rise = wide * 0.16, cap = "ionic", m = C.pale, trim = C.trim } = {}) {
  const top = y1 - r * 2.6; d.columns(f, Array.from({ length: n }, (_, i) => mix(c - wide / 2 + r * 1.4, c + wide / 2 - r * 1.4, i / (n - 1))), out - r * 1.4, y0, top, r, { cap, m, trim });
  d.k.block(m, f, c - wide / 2, c + wide / 2, top, y1, 0, out); d.pediment(f, c, wide / 2, y1, rise, -1.5, out, { m, trim, thick: 0.35, out: 0.35 }); d.k.block(trim, f, c - wide / 2 - 0.3, c + wide / 2 + 0.3, y0 - 1.5, y0, 0, out + 0.5);
}
export { M, around, box, lathe, mix, ngon, rad, side, tower, turret };

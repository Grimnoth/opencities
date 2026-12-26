// Columns, windows, railings, letters and statues shared by the gates and houses of Gdańsk's Royal Route.
// `f` is a wall from gdansk-walls.mjs: f.at(x, y, d) is x meters from its left end seen from outside, y up and d out.
import { box, egg, join, lighten, mesh, noise, rod } from "./sculpt.mjs";

const { PI, abs, atan2, cos, hypot, max, min, round, sin } = Math;
const FONT = Object.fromEntries("A01110 11011 11111 11011 11011|B11110 11011 11110 11011 11110|C11111 11000 11000 11000 11111|D11110 11011 11011 11011 11110|E11111 11000 11110 11000 11111|F11111 11000 11110 11000 11000|G11111 11000 11011 11001 11111|H11011 11011 11111 11011 11011|I01100 01100 01100 01100 01100|K11011 11010 11100 11010 11011|L11000 11000 11000 11000 11111|M10001 11011 11111 10101 10101|N11001 11101 11111 10111 10011|O11111 11011 11011 11011 11111|P11111 11011 11111 11000 11000|R11111 11011 11110 11011 11011|S11111 11000 11111 00011 11111|T11111 01110 01110 01110 01110|U11011 11011 11011 11011 11111|V11011 11011 11011 01110 00100|W10101 10101 11111 11111 01010|X11011 01110 00100 01110 11011|Y11011 11011 01110 01110 01110|Z11111 00110 01100 11000 11111|011111 11011 11011 11011 11111|101100 11100 01100 01100 11110|211111 00011 11111 11000 11111|411011 11011 11111 00011 00011|511111 11000 11111 00011 11111|611111 11000 11111 11011 11111|811111 11011 01110 11011 11111".split("|").map((l) => [l[0], l.slice(1).split(" ")]));

export function parts(k, w) {
  const { s } = k, { block, flat } = w;
  // Bars from tools.mjs face inward, which makes them dark, so they are turned here.
  const { bar, tri } = s; s.bar = (...q) => { s.tri = (m, a, b, c) => tri(m, a, c, b); bar(...q); s.tri = tri; };
  /** The sides of an opening, from depth d inward to e, seen from within it. */
  const reveal = (m, f, ring, d, e) => w.reveal(m, f, ring, e, d);
  const p = {
    reveal,
    /** A closed ledge made of slabs: [bottom, top, meters out], from `back` to that far out. It goes around the ends of whatever stands `from` meters out. */
    slabs(m, f, x0, x1, list, back = 0, from = 0) { for (const [y0, y1, d] of list) block(m, f, x0 - max(0, d - from), x1 + max(0, d - from), y0, y1, back, d); },
    ring: (x, w, y0, y1) => [[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y1], [x - w / 2, y1]],
    /** The outline of a round-headed opening. `flatter` below 1 makes a lower arch. */
    arch(x, w, y0, y1, flatter = 1, n = 12) { const r = w / 2, spring = y1 - r * flatter; return [[x - r, y0], [x + r, y0], ...Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI; return [x + r * cos(a), spring + r * flatter * sin(a)]; })]; },
    /** Glass behind an opening, with a frame and glazing bars. `bars` are [across, up], and `mid` is a thicker post. */
    sash(m, glass, f, ring, d, { bars = [3, 3], wide = 0.09, thin = 0.035, posts = 1, beams = [] } = {}) {
      const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys), c = (x0 + x1) / 2;
      const cy = (y0 + y1) / 2, inner = ring.map(([x, y]) => [x - (wide * (x - c)) / ((x1 - x0) / 2), y - (wide * (y - cy)) / ((y1 - y0) / 2)]);
      flat(glass, f, ring, d); flat(m, f, ring, d + 0.07, [inner]); reveal(m, f, inner, d + 0.07, d);
      /** How high the opening is above x. */
      const top = (x) => { let t = y0; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) t = max(t, a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1])); }); return t; };
      const across = (y) => { let r = (x1 - x0) / 2; if (y > top(x0 + 0.02)) while (r > 0.05 && top(c + r) < y) r -= 0.03; return r; };
      for (let i = 1; i < bars[0]; i++) { const x = x0 + ((x1 - x0) * i) / bars[0], fat = posts && abs(x - c) < 1e-3; block(m, f, x - (fat ? wide * 0.8 : thin) / 2, x + (fat ? wide * 0.8 : thin) / 2, y0, top(x) - 0.02, d, d + (fat ? 0.08 : 0.05)); }
      for (let i = 1; i < bars[1]; i++) { const y = y0 + ((y1 - y0) * i) / bars[1], r = across(y); s.quad(m, f.at(c - r, y - thin / 2, d + 0.045), f.at(c + r, y - thin / 2, d + 0.045), f.at(c + r, y + thin / 2, d + 0.045), f.at(c - r, y + thin / 2, d + 0.045)); }
      for (const y of beams) block(m, f, c - across(y), c + across(y), y - wide * 0.5, y + wide * 0.5, d, d + 0.09);
    },
    /** A flat border around an outline, standing out from the wall. */
    trim(m, f, ring, wide, d, foot = false) {
      const n = ring.length, out = ring.map((q, i) => { const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n], u = [q[0] - a[0], q[1] - a[1]], v = [b[0] - q[0], b[1] - q[1]], lu = hypot(...u) || 1, lv = hypot(...v) || 1, nx = u[1] / lu + v[1] / lv, ny = -u[0] / lu - v[0] / lv, g = 1 + (u[0] * v[0] + u[1] * v[1]) / (lu * lv); return [q[0] + (nx * wide) / max(g, 0.35), q[1] + (ny * wide) / max(g, 0.35)]; });
      if (!foot) { out[0] = [out[0][0], ring[0][1]]; out[1] = [out[1][0], ring[1][1]]; }
      ring.forEach((a, i) => { if (!foot && !i) return; const j = (i + 1) % n; s.quad(m, f.at(...a, d), f.at(...out[i], d), f.at(...out[j], d), f.at(...ring[j], d)); s.quad(m, f.at(...out[i], d), f.at(...out[i], 0), f.at(...out[j], 0), f.at(...out[j], d)); });
    },
    letters(m, f, text, x0, x1, y0, y1, d) { const step = (x1 - x0) / text.length, h = (y1 - y0) / 5; [...text].forEach((c, i) => FONT[c]?.forEach((l, j) => { for (const r of l.matchAll(/1+/g)) { const q = (step * 0.8) / 5, a = x0 + i * step + r.index * q, y = y1 - (j + 1) * h; s.quad(m, f.at(a, y, d), f.at(a + r[0].length * q, y, d), f.at(a + r[0].length * q, y + h, d), f.at(a, y + h, d)); } })); },
    /** A round column with its base and capital. `kind` is ionic, corinthian or tuscan. */
    column({ shaft, trim, gold }, [x, n], y0, y1, r, kind, sides = 14) {
      const t = (m, steps, q = sides) => k.turned(m, x, n, steps, q);
      k.square(trim, x, n, [[r * 1.42, y0], [r * 1.42, y0 + r * 0.45]]);
      t(gold, [[r * 1.3, y0 + r * 0.45], [r * 1.38, y0 + r * 0.62], [r * 1.2, y0 + r * 0.8], [r * 1.24, y0 + r * 0.95], [r * 1.04, y0 + r * 1.1]]);
      const cap = kind === "corinthian" ? r * 2.3 : r * 1.1, top = y1 - cap;
      t(shaft, [[r, y0 + r * 1.1], [r * 0.99, y0 + (top - y0) * 0.4], [r * 0.86, top]]);
      if (kind === "corinthian") {
        t(gold, [[r * 0.94, top - r * 0.12], [r * 0.94, top], [r * 0.86, top + 0.02], [r * 0.95, top + cap * 0.45], [r * 1.18, top + cap * 0.86]]);
        for (const [ring, a, b] of [[0, 0.02, 0.45], [1, 0.36, 0.78]]) for (let i = 0; i < 8; i++) { const g = ((i + ring * 0.5) / 8) * 2 * PI, q = (o, y, z = 0) => [x + cos(g) * o - sin(g) * z, top + cap * y, -(n + sin(g) * o + cos(g) * z)], l = r * 0.3; s.quad(gold, q(r * 0.92, a, -l), q(r * 0.92, a, l), q(r * 1.12, b, l), q(r * 1.12, b, -l)); s.quad(gold, q(r * 1.12, b, -l), q(r * 1.12, b, l), q(r * 1.34, b - 0.06, l * 0.6), q(r * 1.34, b - 0.06, -l * 0.6)); }
        for (const g of [45, 135, 225, 315]) { const a = (g * PI) / 180; s.bar(gold, [x + cos(a) * r, top + cap * 0.7, -(n + sin(a) * r)], [x + cos(a) * r * 1.62, top + cap * 0.86, -(n + sin(a) * r * 1.62)], r * 0.3, r * 0.34); }
        k.square(trim, x, n, [[r * 1.3, top + cap * 0.88], [r * 1.36, y1]]);
      } else {
        t(gold, [[r * 0.94, top - r * 0.12], [r * 0.94, top], [r * 0.88, top + 0.01], [r * 1.1, top + cap * 0.6]]);
        k.square(trim, x, n, [[r * 1.2, top + cap * 0.62], [r * 1.24, y1]]);
        if (kind === "ionic") for (const i of [-1, 1]) for (const j of [-1, 1]) { const c = [x + i * r * 1.22, top + cap * 0.42, -(n + j * r * 1.22)]; s.skin(gold, [-0.5, 0.5].map((o) => Array.from({ length: 8 }, (_, q) => { const a = (q / 8) * 2 * PI, u = cos(a) * r * 0.36, v = sin(a) * r * 0.36, e = o * r * 0.5; return [c[0] + (i * e + i * u) * 0.7071, c[1] + v, c[2] - (j * e - j * u) * 0.7071 * 1]; })), { base: true }); }
      }
    },
    /** A stone railing of turned posts between x0 and x1. */
    railing(m, post, f, x0, x1, y0, y1, d, pitch = 0.3) {
      const h = y1 - y0, n = max(1, round((x1 - x0) / pitch)), step = (x1 - x0) / n;
      block(m, f, x0, x1, y0, y0 + h * 0.12, d - 0.16, d + 0.16); block(m, f, x0, x1, y1 - h * 0.13, y1, d - 0.19, d + 0.19);
      for (let i = 0; i < n; i++) { const [x, , z] = f.at(x0 + step * (i + 0.5), 0, d), a = y0 + h * 0.12, b = h * 0.75, r = min(0.11, step * 0.36); s.skin(post, [[0.75, 0], [0.75, 0.08], [0.45, 0.12], [0.95, 0.34], [0.45, 0.66], [0.4, 0.8], [0.7, 0.92], [0.7, 1]].map(([q, t]) => Array.from({ length: 6 }, (_, j) => [x + cos((j / 6) * 2 * PI) * r * q, a + b * t, z - sin((j / 6) * 2 * PI) * r * q])), { cap: false }); }
    },
    /** A ball on a wall, or anywhere else. */
    ball(m, [x, y, z], r, n = 10, high = r) { s.skin(m, Array.from({ length: 7 }, (_, i) => { const a = -PI / 2 + (i / 6) * PI, q = max(0.01, r * cos(a)); return Array.from({ length: n }, (_, j) => [x + q * cos((j / n) * 2 * PI), y + high * sin(a), z - q * sin((j / n) * 2 * PI)]); }), { cap: false }); },
    /** Any soft shape from distance functions, joined with `soft` meters. `put` moves its points into place. */
    async carve(m, list, soft, bounds, cell, put, error = 0.005) {
      const f = (x, y, z) => { let d = Infinity; for (const q of list) { const v = q(x, y, z); d = d === Infinity ? v : join(d, v, soft); } return d + 0.003 * noise(x * 9, y * 9, z * 9); };
      const part = mesh(f, bounds, cell), light = await lighten({ ...part, color: Array(part.position.length / 3).fill([1, 1, 1]) }, error), at = (i) => put(...light.position.slice(i * 3, i * 3 + 3));
      for (let i = 0; i < light.index.length; i += 3) s.tri(m, at(light.index[i]), at(light.index[i + 1]), at(light.index[i + 2]));
    },
    /** A standing figure in a long robe. Its arms are [elbow, hand] for the viewer's left and right, `gold` are bars it holds, and `rays` crown it. `turn` is where it looks, counterclockwise from south. */
    async figure(m, gold, [x, n], y, high, { left, right, held = [], more = [], rays = 0, sway = 0, bare = false }, turn = 0) {
      const g = high / 1.84, a = (turn * PI) / 180, put = (u, v, w) => [x + g * (u * cos(a) + w * sin(a)), y + g * v, -(n + g * (u * sin(a) - w * cos(a)))];
      const lean = (v) => sway * sin(v * 1.7), robe = (u, v, w) => { const q = [[0, 0.3], [0.3, 0.27], [0.8, 0.215], [1.05, 0.17], [1.14, 0.145]], t = max(0, min(1.14, v)); let r = q[4][1]; for (let i = 1; i < 5; i++) if (t <= q[i][0]) { const e = (t - q[i - 1][0]) / (q[i][0] - q[i - 1][0]); r = q[i - 1][1] + e * (q[i][1] - q[i - 1][1]); break; } const c = u - lean(v), o = atan2(w, c), fold = 0.02 * sin(9 * o + 2.2 * v) * (1 - t / 1.2) + 0.012 * sin(5 * o - 3 * v); return max((hypot(c, w / 0.84) - r - fold) * 0.72, v - 1.16, -v); };
      const limb = (p, q, r1, r2) => (u, v, w) => rod(u, v, w, p, q, r1, r2), arm = (side, [elbow, hand]) => { const top = [lean(1.4) + side * 0.17, 1.45, 0]; return [limb(top, elbow, 0.062, 0.05), limb(elbow, hand, 0.05, 0.033), (u, v, w) => egg(u - hand[0], v - hand[1], w - hand[2], 0.045, 0.055, 0.04)]; };
      const e = lean(1.4), legs = bare ? [limb([-0.1, 0, 0.02], [-0.08, 0.5, 0.07], 0.065, 0.085), limb([-0.08, 0.5, 0.07], [e - 0.07, 0.98, 0], 0.085, 0.11), limb([0.13, 0, 0.03], [0.1, 0.5, 0.03], 0.065, 0.085), limb([0.1, 0.5, 0.03], [e + 0.07, 0.98, 0], 0.085, 0.11), (u, v, w) => egg(u + 0.1, v - 0.04, w - 0.08, 0.055, 0.05, 0.13), (u, v, w) => egg(u - 0.13, v - 0.04, w - 0.09, 0.055, 0.05, 0.13)] : [robe, limb([e - 0.18, 1.02, 0.05], [e + 0.14, 1.12, 0.09], 0.05, 0.05), limb([e + 0.16, 1.44, 0.04], [e - 0.12, 1.1, 0.12], 0.045, 0.05), limb([e + 0.2, 1.05, -0.02], [0.25, 0.45, 0.02], 0.07, 0.05)];
      await p.carve(m, [...legs, (u, v, w) => egg(u - e, v - 1.25, w - 0.01, bare ? 0.19 : 0.165, 0.26, 0.125), limb([e - 0.15, 1.44, 0], [e + 0.15, 1.44, 0], 0.07, 0.07), limb([e, 1.44, 0], [e, 1.63, 0.01], 0.06, 0.05), (u, v, w) => egg(u - e, v - 1.71, w - 0.015, 0.082, 0.112, 0.098), (u, v, w) => egg(u - e, v - 1.74, w + 0.04, 0.095, 0.1, 0.09), ...arm(-1, left), ...arm(1, right), ...more], 0.045, [-0.75, -0.03, -0.45, 0.75, 2.2, 0.5], 0.042, put);
      for (const [c, d, t = 0.035] of held) s.bar(gold, put(...c), put(...d), t * g);
      for (let i = 0; i < rays; i++) { const q = ((i / (rays - 1)) * 1.3 - 0.65) * PI; s.bar(gold, put(e + sin(q) * 0.1, 1.76 + cos(q) * 0.1, -0.02), put(e + sin(q) * 0.27, 1.76 + cos(q) * 0.27, -0.02), 0.022 * g); }
    },
    /** Rough stone blocks in rows on a wall, between x0 and x1, around `gaps(y)` that list [from, to] left free. */
    rough(m, f, x0, x1, y0, y1, d, { high = 0.39, long = 0.82, out = 0.07, gaps = () => [] } = {}) {
      const rows = max(1, round((y1 - y0) / high)), h = (y1 - y0) / rows, e = 0.035;
      for (let i = 0; i < rows; i++) {
        const a = y0 + i * h, b = a + h, free = [...gaps(a), ...gaps(b)].sort((p, q) => p[0] - q[0]), runs = []; let x = x0;
        for (const [g, j] of free) { if (g > x) runs.push([x, min(g, x1)]); x = max(x, j); } if (x < x1) runs.push([x, x1]);
        for (const [u, v] of runs) {
          if (v - u < 0.12) continue;
          const n = max(1, round((v - u) / long + (i % 2 ? 0.5 : 0) * ((v - u) / long > 1.6 ? 1 : 0))), w0 = (v - u) / n;
          for (let j = 0; j < n; j++) { const [p0, p1] = [u + j * w0 + 0.012, u + (j + 1) * w0 - 0.012], l = [[p0, a + 0.012], [p1, a + 0.012], [p1, b - 0.012], [p0, b - 0.012]], t = [[p0 + e, a + e], [p1 - e, a + e], [p1 - e, b - e], [p0 + e, b - e]].map((q) => f.at(...q, d + out)), o = l.map((q) => f.at(...q, d)); s.quad(m, ...t); for (let q = 0; q < 4; q++) s.quad(m, o[q], o[(q + 1) % 4], t[(q + 1) % 4], t[q]); }
        }
      }
    },
    /** Wedge stones around a round-headed opening, from its springing up. */
    wedges(m, f, x, r, spring, wide, n, d, out = 0.1) { for (let i = 0; i < n; i++) { const a = ((i + 0.04) / n) * PI, b = ((i + 0.96) / n) * PI, w1 = i === (n - 1) / 2 ? wide * 1.25 : wide * (i % 2 ? 0.85 : 1), l = [[r, a], [r + w1, a], [r + w1, b], [r, b]].map(([q, t]) => [x + q * cos(t), spring + q * sin(t)]), c = [0, 1].map((j) => l.reduce((v, q) => v + q[j] / 4, 0)), t = l.map((q) => f.at(q[0] + (c[0] - q[0]) * 0.1, q[1] + (c[1] - q[1]) * 0.1, d + out)), o = l.map((q) => f.at(...q, d)); s.quad(m, ...t); for (let q = 0; q < 4; q++) s.quad(m, o[q], o[(q + 1) % 4], t[(q + 1) % 4], t[q]); } },
    lump: (c, half, r = 0.03) => (x, y, z) => box(x - c[0], y - c[1], z - c[2], ...half, r), blob: (c, half) => (x, y, z) => egg(x - c[0], y - c[1], z - c[2], ...half), limb: (a, b, r1, r2 = r1) => (x, y, z) => rod(x, y, z, a, b, r1, r2),
  };
  return p;
}

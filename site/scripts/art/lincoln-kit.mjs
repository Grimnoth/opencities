// What Lincoln's stone buildings share. The drawing tools are Durham's; here are Lincoln's colors, its lancet windows and buttresses, and the last step that puts a model on the map.
// Plans are [east, north] corners in meters, counterclockwise seen from above. `u` runs to the right along a side, seen from outside.
import * as durham from "./durham-kit.mjs";

export { East, North, South, West, box, grow, lift, sides } from "./durham-kit.mjs";
/** Lincoln's limestone is honey in the sun and gray in the rain. The colors are read from open photos and evened out. */
export const STONE = "ashlar #b39a6e", DARK = "ashlar #988159", PALE = "ashlar #c3ad82", RUBBLE = "ashlar #a59270", TRIM = "stone #bfa77b", BACK = "stone #8f7a56";
export const LEAD = "lead #98a0a4", SLATE = "slate #666b6e", TILE = "brick #9c5b41", BRICK = "brick #95553f", GLASS = "glass #39434b", BLACK = "paint #2b2824", DOOR = "paint #40352b", WHITE = "paint #e6e0d2", TIMBER = "paint #2f2a26";
/** Durham's kit draws its trim in Durham's sandstone. */
const OWN = { [durham.TRIM]: TRIM, [durham.BACK]: BACK };

export function stonework() {
  const k = durham.stonework(), { s } = k, save = k.save;
  Object.assign(k, {
    save() { for (const [from, to] of Object.entries(OWN)) { const list = s.sets.get(from); if (!list) continue; const own = s.sets.get(to); if (own) for (const v of list) own.push(v); else s.sets.set(to, list); s.sets.delete(from); } return save(); },
    flat: (m, x0, x1, y0, y1, h) => k.lid(m, durham.box(x0, x1, y0, y1), h),
    /** Tall narrow windows side by side with slim shafts between them. `blind` lists the ones that are only stone, by number. */
    lancets(f, u, n, w, gap, y0, y1, { blind = [], steps = [], deep = 0.5, mould = 0.18, fill = durham.GLASS, shaft = true } = {}) {
      return Array.from({ length: n }, (_, i) => {
        const c = u + (i - (n - 1) / 2) * (w + gap), top = y1 - (steps[i] ?? 0), rise = w * 0.95, dark = !blind.includes(i);
        return { u0: c - w / 2, u1: c + w / 2, y0, y1: top, deep: dark ? deep : 0.2, arch: true, rise, fill: (_, e) => k.face(dark ? fill : BACK, f, k.arched(c, w, y0, top, rise, 8), e),
          trim: (d) => { if (mould) k.arch(TRIM, f, c, w / 2 + 0.02, top - rise, mould, d + 0.1, d, rise); if (shaft) for (const e of i ? [1] : [-1, 1]) { const v = c + e * (w / 2 + gap / 2); k.block(TRIM, f, v - 0.07, v + 0.07, y0, top - rise, d, d + 0.14); } } };
      });
    },
    /** A pointed stone band over an opening, with its feet at `y`. */
    arch(m, f, u, r, y, wide, d, foot = 0, rise = r, n = 8) {
      const a = k.arched(u, r * 2, y - 0.01, y + rise, rise, n).slice(2).reverse(), q = r + wide, b = k.arched(u, q * 2, y - 0.01, y + rise + wide, rise + wide, n).slice(2).reverse();
      for (let i = 0; i < n; i++) { s.quad(m, f.at(...a[i], d), f.at(...a[i + 1], d), f.at(...b[i + 1], d), f.at(...b[i], d)); s.quad(m, f.at(...b[i], d), f.at(...b[i + 1], d), f.at(...b[i + 1], foot), f.at(...b[i], foot)); s.quad(m, f.at(...a[i + 1], d), f.at(...a[i], d), f.at(...a[i], foot), f.at(...a[i + 1], foot)); }
    },
    /** A round window with rings of small ones in it. */
    rose(f, u, y, r, d = 0, { petals = 12, hub = 0.38, deep = 0.35 } = {}) {
      const at = (q, a) => [u + q * Math.cos(a), y + q * Math.sin(a)], round = (q, n = 32) => Array.from({ length: n }, (_, i) => at(q, (i / n) * 2 * Math.PI));
      k.face(durham.GLASS, f, round(r), d - deep + 0.02); k.hoop(TRIM, f, [u, y], [[r + 0.35, d], [r + 0.3, d + 0.14], [r, d + 0.14], [r, d - deep]], 32);
      for (let i = 0; i < petals; i++) { const a = ((i + 0.5) / petals) * 2 * Math.PI; k.hoop(TRIM, f, at(r * 0.8, a), [[r * 0.2, d - deep + 0.18], [r * 0.14, d - deep + 0.18]], 10); }
      k.hoop(TRIM, f, [u, y], [[r * 0.6, d - deep + 0.2], [r * 0.55, d - deep + 0.2]], 28); for (let i = 0; i < 4; i++) { const a = (i / 4 + 0.125) * 2 * Math.PI; k.hoop(TRIM, f, at(r * hub * 0.8, a), [[r * 0.24, d - deep + 0.19], [r * 0.19, d - deep + 0.19]], 12); }
    },
    /** A round window cut in a wall. */
    roseHole(f, u, y, r, o) { return { u0: u - r, u1: u + r, y0: y - r, y1: y + r, deep: 0.001, fill: () => { const n = 32, q = (i) => { const a = (i / n) * 2 * Math.PI; return [Math.cos(a), Math.sin(a)]; }; for (let i = 0; i < n; i++) { const [a, b] = [q(i), q(i + 1)], out = ([c, e]) => { const z = r / Math.max(Math.abs(c), Math.abs(e)); return [u + c * z, y + e * z]; }; s.quad(o?.m ?? STONE, f.at(u + a[0] * r, y + a[1] * r), f.at(...out(a)), f.at(...out(b)), f.at(u + b[0] * r, y + b[1] * r)); } k.rose(f, u, y, r, 0, o); } }; },
    /** A deep buttress that ends in a steep gable facing outward, as all around Lincoln's aisles. */
    gabled(m, f, u, wide, y0, top, out, { step = 0, cap = TRIM, back = 0 } = {}) {
      const h = wide / 2; if (step) k.buttress(m, cap, f, u, wide + 0.25, y0, [[step, out + 0.45]]);
      k.block(m, f, u - h, u + h, y0, top, -back, out); k.string(f, u - h - 0.08, u + h + 0.08, top, out + 0.1, 0.22);
      const tip = top + wide * 1.05; for (const e of [-1, 1]) { const q = [f.at(u + e * (h + 0.08), top, out + 0.08), f.at(u, tip, out + 0.08), f.at(u, tip, -back), f.at(u + e * (h + 0.08), top, -back)]; if (e > 0) q.reverse(); s.quad(cap, ...q); }
      s.tri(m, f.at(u - h, top, out), f.at(u + h, top, out), f.at(u, tip, out)); s.tri(m, f.at(u + h, top, -back), f.at(u - h, top, -back), f.at(u, tip, -back));
    },
    /** A half arch that props a high wall, from [out, height] at the buttress to [out, height] at the wall. */
    flyer(m, f, u, wide, [d0, y0], [d1, y1], { thick = 0.75, dip = 1.5 } = {}) {
      const n = 6, h = wide / 2, top = (t) => [d0 + (d1 - d0) * t, y0 + (y1 - y0) * t], low = (t) => { const [d, y] = top(t); return [d, y - thick - dip * (1 - Math.sin((t * Math.PI) / 2))]; };
      for (let i = 0; i < n; i++) { const [a, b, c, d] = [top(i / n), top((i + 1) / n), low(i / n), low((i + 1) / n)], p = (e, [q, y]) => f.at(u + e * h, y, q);
        s.quad(TRIM, p(-1, a), p(1, a), p(1, b), p(-1, b)); s.quad(m, p(1, c), p(-1, c), p(-1, d), p(1, d)); s.quad(m, p(1, c), p(1, d), p(1, b), p(1, a)); s.quad(m, p(-1, d), p(-1, c), p(-1, a), p(-1, b)); }
    },
    /** An openwork parapet: thin posts under a rail with small finials. */
    openwork(m, f, u0, u1, y, high, { pitch = 0.7, tips = 0 } = {}) {
      k.solid(m, f, u0, u1, y, y + high * 0.16, -0.3, 0.05); const n = Math.max(3, Math.round((u1 - u0) / pitch)), step = (u1 - u0) / n;
      for (let i = 0; i <= n; i++) { const u = u0 + i * step; k.solid(m, f, Math.max(u0, u - 0.09), Math.min(u1, u + 0.09), y + high * 0.16, y + high * 0.86, -0.22, -0.02); if (tips && i < n) { const p = k.near(f, u + step / 2, -0.12); k.square(m, ...p, [[0.09, y + high], [0.16, y + high + tips * 0.45], [0.05, y + high + tips * 0.6], [0.14, y + high + tips * 0.8], [0.02, y + high + tips]]); } }
      k.solid(m, f, u0, u1, y + high * 0.84, y + high, -0.3, 0.05);
    },
    /** The spot `d` meters in front of a side, as [east, north]. */
    near(f, u, d) { const [x, , z] = f.at(u, 0, d); return [x, -z]; },
    /** An eight-sided spire with a band of small gables at its foot and a knob on top. */
    spire(m, c, r, y0, y1, { gables = true, knob = 0.18, rib = 0 } = {}) {
      k.lathe(m, c, 8, [[r * 1.08, y0 - 0.12], [r * 1.12, y0 + 0.1], [r * 0.98, y0 + 0.2], [0.09, y1]]);
      if (gables) for (const f of durham.sides(k.ngon8(c, r))) { const w = f.long / 2; const q = [f.at(-w, y0 + 0.15, 0.1), f.at(w, y0 + 0.15, 0.1), f.at(0, y0 + r * 1.7, 0.02)]; s.tri(m, ...q); s.tri(m, f.at(w, y0 + 0.15, 0.05), f.at(-w, y0 + 0.15, 0.05), f.at(0, y0 + r * 1.65, -0.03)); }
      if (rib) for (const p of k.ngon8([0, 0], 1)) k.bar(m, [c[0] + p[0] * r * 0.97, y0 + 0.2, -(c[1] + p[1] * r * 0.97)], [c[0] + p[0] * 0.09, y1, -(c[1] + p[1] * 0.09)], rib);
      if (knob) k.turned(m, ...c, [[0.07, y1 - 0.2], [knob, y1 + 0.1], [knob, y1 + 0.3], [0.03, y1 + 0.55]], 6);
    },
    ngon8: ([x, y], r) => Array.from({ length: 8 }, (_, i) => { const a = ((i - 0.5) / 8) * 2 * Math.PI, q = r / Math.cos(Math.PI / 8); return [x + q * Math.cos(a), y + q * Math.sin(a)]; }),
    /** Seams across a lead roof that slopes from [out, height] to [out, height] along a side. */
    seams(f, u0, u1, a, b, pitch = 1.6, m = "lead #868f94") { const n = Math.round((u1 - u0) / pitch); for (let i = 1; i < n; i++) { const u = u0 + ((u1 - u0) * i) / n; k.bar(m, f.at(u, a[1] + 0.03, a[0]), f.at(u, b[1] + 0.03, b[0]), 0.09, 0.1); } },
  });
  return k;
}

/** Runs a script: with a place's folder it puts the model on that map, and with a file name it only writes the .glb. */
export const put = (glb, where, o) => durham.put(glb, where, o);

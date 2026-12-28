// Buildings in Kraków whose walls and roofs follow GUGiK's open LoD2 model, kept in krakow-fabric.json, with openings cut into the walls you name.
// Each entry has its spot on Poland's grid, the turn of its frame, the height of the ground there, and every roof as [x, y, height] corners in that frame, in meters.
import { readFileSync } from "node:fs";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { classic } from "./krakow-classic.mjs";
import { roofs } from "./lod2.mjs";

const { abs, hypot, min, max, ceil } = Math, DATA = JSON.parse(readFileSync(new URL("krakow-fabric.json", import.meta.url), "utf8"));
export const at = (key) => { const [lon, lat] = fromGrid(...DATA[key].spot); return `${lat.toFixed(6)}, ${lon.toFixed(6)}`; };
const area = (r) => abs(r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + (x * b - a * y) / 2; }, 0));

/** `keep(x, y, plane)` drops the roofs that are drawn by hand. */
export function fabric(key, { keep = () => true, low = -1.2, eave: EAVE = "plaster #ddd5c4", glass = "glass #3b464e", bar = "paint #e6e2d8", frame: FRAME = "stone #cfc6b2", lid = "copper #5c6063" } = {}) {
  const g = classic(), { s, xyz } = g, planes = DATA[key].roofs.filter((r) => keep(r.reduce((t, p) => t + p[0], 0) / r.length, r.reduce((t, p) => t + p[1], 0) / r.length, r)), R = roofs(planes), fronts = [];
  const hidden = ([x, y], out) => fronts.some(({ from: [a, b], to: [c, d], l, hide }) => { const u = [(c - a) / l, (d - b) / l], t = (x - a) * u[0] + (y - b) * u[1], q = abs((x - a) * u[1] - (y - b) * u[0]); return t > -0.4 && t < l + 0.4 && q < hide && u[1] * out[0] - u[0] * out[1] > 0.9; });
  const b = {
    g, s, xyz, R, turn: DATA[key].turn,
    /** A wall with openings from one corner to the next, seen from outside with the first on the left. `peak` is [u, height] of a gable over it. */
    front(from, to, m, y0, y1, make = () => [], { eave = EAVE, over = 0.4, hide = 0.7, peak, foot, footTop = 0.8, lift = 0 } = {}) {
      const f = g.side(from, to); fronts.push({ from, to, l: f.long, hide }); g.wall(m, f, f.a, f.b, y0, y1, 0, make(f) ?? []); if (peak) g.tympanum(m, f, y1, peak[1], peak[0], lift);
      if (eave) { g.mould(eave, f, f.a, f.b, [[0.02, y1 - 0.5], [0.12, y1 - 0.34], [over - 0.08, y1 - 0.12], [over - 0.06, y1]]); g.block(lid, f, f.a - 0.05, f.b + 0.05, y1 - 0.02, y1 + 0.08, 0, over); } if (foot) g.block(foot, f, f.a, f.b, y0, footTop, 0, 0.1);
      return f;
    },
    /** Hides the plain wall that would stand between two corners. */
    skip(from, to, hide = 0.7) { fronts.push({ from, to, l: hypot(to[0] - from[0], to[1] - from[1]), hide }); },
    arch(f, u, w, y0, y1, { frame = FRAME, wide = 0.2, rise = w / 2, lights = 2, deep = 0.35, cross = 1.1, bar: r = bar, teeth = 0, sill = 0.08, ring = false, thick = 0.08, blind, glass: G = glass } = {}) { const h = { u, w, y0, y1, rise }; if (frame) g.frame(frame, f, h, wide, 0.06, { teeth, sill }); return { ...g.hole(f, h, blind ? 0.2 : deep, (q, d) => (blind ? g.face(blind, f, g.arched(u, w, y0, y1, rise), d) : g.glazing(f, q, d, { glass: G, bar: r, lights, cross, thick, ring }))), side: frame || blind || undefined }; },
    box(f, u, w, y0, y1, { frame = FRAME, wide = 0.16, lights = 2, deep = 0.22, head, bar: r = bar, glass: G = glass, thick = 0.06 } = {}) { return g.window(f, u, w, y0, y1, { frame: frame ?? FRAME, wide: frame ? wide : 0, d: 0.06, lights, deep, head, bar: r, glass: G, thick }); },
    /** A brick gable of tall piers with niches between them. `steps` is [middle of a pier, its top, top of the wall inside it] from the middle outward. `inside(u, y0, y1, i)` draws in a niche, and `tip` tops the piers with small spires. */
    stepped(f, y0, steps, { mid = 0, pier = 0.62, deep = 0.55, peak, brick, cap, niche, iron = "metal #2b2e30", inside, tip = 0, wide = 0.72 } = {}) {
      const spire = (u, y) => { if (!tip) return; const p = f.at(u, 0, -deep / 2); g.square(cap, p[0], -p[2], [[pier * 0.36, y], [pier * 0.36, y + tip * 0.35], [pier * 0.5, y + tip * 0.4], [pier * 0.28, y + tip * 0.45], [0.05, y + tip * 0.85], [0.14, y + tip * 0.92], [0.02, y + tip]]); };
      steps.forEach(([u, top, wall], i) => { const next = steps[i + 1]; for (const e of [-1, 1]) { const c = mid + e * u; g.block(brick, f, c - pier / 2, c + pier / 2, y0, top, -deep, 0.12); g.block(cap, f, c - pier / 2 - 0.07, c + pier / 2 + 0.07, top, top + 0.16, -deep - 0.05, 0.2); spire(c, top + 0.16); if (!next) continue; const a = min(c, mid + e * next[0]) + pier / 2, z = max(c, mid + e * next[0]) - pier / 2; g.block(brick, f, a - 0.05, z + 0.05, y0, wall, -deep + 0.05, -0.02); g.block(cap, f, a, z, wall, wall + 0.1, -deep, 0.06); if (wall - y0 > 1) g.face(niche, f, g.arched((a + z) / 2, (z - a) * wide, y0 + 0.35, wall - 0.4, 0.5, 6), 0.01); inside?.((a + z) / 2, y0, wall, i + 1); } });
      const [u, top] = steps[0], y = top - 0.5; g.block(brick, f, mid - u, mid + u, y0, y, -deep + 0.05, -0.02); g.face(niche, f, g.arched(mid, (2 * u - pier) * 0.8, y0 + 0.35, y - 0.5, 0.45, 6), 0.01); inside?.(mid, y0, y, 0); g.block(cap, f, mid - u, mid + u, y, y + 0.1, -deep, 0.06); if (peak) { const p = f.at(mid, 0, -0.2); g.crossOn([p[0], -p[2]], y, y + 0.4, y + 2.3, { r: 0.1, along: abs(f.out[0]) > 0.5 ? 90 : 0, arm: 0.36, thick: 0.08, iron, gold: iron }); }
    },
    slit(f, u, w, y0, y1, m = "paint #1d1f21") { return g.square4(u, w, y0, y1, (d) => g.pane(m, f, u - w / 2, u + w / 2, y0, y1, d), 0.3, FRAME); },
    /** Rows of the same window along a wall: [bottom, top, options] for each floor. */
    rows(f, step, w, floors, { pad = 0.5, skip = () => false } = {}) { const n = max(1, Math.round(f.long / step)); return Array.from({ length: n }, (_, i) => f.a + (f.long * (i + pad)) / (n - 1 + 2 * pad)).flatMap((u, i) => (skip(u, i, n) ? [] : floors.map(([y0, y1, o = {}]) => (o.arch ? b.arch(f, u, o.w ?? w, y0, y1, o) : b.box(f, u, o.w ?? w, y0, y1, o))))); },
    /** The roofs, and plain walls wherever no front stands. Metal roofs get seams. */
    draw({ roof, wall, eave = () => 0.35, trim = EAVE, seam, pitch = 0.8, short = 1.5 }) {
      R.draw(s, { roof, wall: (p, plane, out, drop) => (hidden(p, out) ? null : typeof wall === "string" ? wall : wall(p, plane, out, drop)), foot: low, eave, trim, short });
      for (const p of R.list) {
        const { r, h } = p, m = typeof seam === "function" ? seam(p) : seam; if (!m || area(r) < 15) continue; const gx = h(1, 0) - h(0, 0), gy = h(0, 1) - h(0, 0), l = hypot(gx, gy); if (l < 0.1) continue;
        const u = [gx / l, gy / l], v = [-u[1], u[0]], near = r.map(([x, y]) => x * v[0] + y * v[1]);
        for (let q = ceil(min(...near) / pitch) * pitch + 0.01; q < max(...near); q += pitch) { const cut = []; r.forEach((a, i) => { const c = r[(i + 1) % r.length], n = a[0] * v[0] + a[1] * v[1], o = c[0] * v[0] + c[1] * v[1]; if ((n - q) * (o - q) < 0) { const t = (q - n) / (o - n); cut.push([a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]); } }); if (cut.length !== 2 || hypot(cut[0][0] - cut[1][0], cut[0][1] - cut[1][1]) < 1) continue; s.bar(m, ...cut.map((c) => xyz(c, h(...c) + 0.03)), 0.06, 0.07); }
      }
    },
    chimney(x, y, up = 1.4, m = "brick #8d5a48", w = 0.9, d = 0.6) { const h = R.on(x, y); if (h === null) return; s.box(m, x, -y, w, d, h - 1, h + up); s.box("stone #b9b0a0", x, -y, w + 0.16, d + 0.16, h + up, h + up + 0.12); },
    /** A dormer that faces the way [dx, dy], down the slope. */
    dormer([x, y], [dx, dy], { w = 1.2, tall = 1, wall = "plaster #ddd5c4", roof = lid } = {}) {
      const h = R.on(x, y); if (h === null) return; const t = [-dy, dx], P = (a, c, z) => xyz([x + dx * a + t[0] * c, y + dy * a + t[1] * c], h + z), up = (R.on(x - dx, y - dy) ?? h + 0.5) - h, back = -(tall + 0.25) / max(0.3, up), q = w / 2;
      s.quad(glass, P(0, -q, 0), P(0, q, 0), P(0, q, tall), P(0, -q, tall)); for (const c of [-q, 0, q]) s.bar(bar, P(0.03, c, 0), P(0.03, c, tall), 0.09); for (const z of [0, tall]) s.bar(bar, P(0.03, -q, z), P(0.03, q, z), 0.1); s.quad(roof, P(0.25, -q - 0.15, tall + 0.05), P(0.25, q + 0.15, tall + 0.05), P(back, q + 0.15, tall + 0.35), P(back, -q - 0.15, tall + 0.35)); for (const e of [-1, 1]) { const v = [P(0, e * q, 0), P(0, e * q, tall), P(back, e * q, tall + 0.3)]; s.tri(wall, ...v); s.tri(wall, v[0], v[2], v[1]); }
    },
  };
  return b;
}

// Parts that many old London buildings share: fronts with rows of windows, columns, cornices, balustrades, pediments, roofs, chimneys and domes.
// The scripts named london-*.mjs use it. Each draws one landmark, on a plan measured from the Environment Agency's laser scan.
// A plan is a list of [u, v] corners in meters, counterclockwise seen from above. Heights are meters above the sea, as in the scan.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { box, grow, masonry } from "./masonry.mjs";
import { mix, round } from "./tools.mjs";

export { box, grow, mix, round };
const { PI, cos, sin, hypot, max, min, abs, sqrt } = Math;

/** Portland stone and the other surfaces these buildings share. The far-away version keeps 18 colors, so use few. */
export const M = { stone: "stone #d3ccbd", block: "ashlar #cbc3b2", trim: "stone #ddd7c9", dark: "stone #b3ab9c", glass: "glass #38424a", white: "paint #ece9e0", slate: "slate #5d636b", lead: "lead #8d9294", copper: "copper #7fb39c", brick: "brick #8e5e48", door: "paint #2c2f33", iron: "metal #2c2e30", gold: "gold #c9a04a", pot: "brick #a8674a", lamp: "lamp #e8d9b0" };

/** Evenly spaced middles of `n` bays between two spots. */
export const bays = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * (i + 0.5)) / n);
/** A wall from one corner to the next, with the outside on the right. `at(s, y, d)` is s meters along it as seen from outside, and d meters out. */
export function side(a, b, out = 0) {
  const long = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], o = [a[0] + t[1] * out, a[1] - t[0] * out];
  return { long, t, out: [t[1], -t[0]], plan: (s, d = 0) => [o[0] + t[0] * s + t[1] * d, o[1] + t[1] * s - t[0] * d], at: (s, y, d = 0) => [o[0] + t[0] * s + t[1] * d, y, -(o[1] + t[1] * s - t[0] * d)] };
}
/** The same wall, moved out by `d` meters. */
export const moved = (f, d) => ({ ...f, plan: (s, e = 0) => f.plan(s, e + d), at: (s, y, e = 0) => f.at(s, y, e + d) });
export const around = (plan) => plan.map((p, i) => side(p, plan[(i + 1) % plan.length]));
/** The walls around a court, seen from inside it. */
export const within = (plan) => around([...plan].reverse());
/** Corners on part of a circle, counterclockwise when `to` is larger. Angles in degrees from the u axis. */
export const arc = ([x, y], r, from, to, n, q = r) => Array.from({ length: n + 1 }, (_, i) => { const a = (mix(from, to, i / n) * PI) / 180; return [x + r * cos(a), y + q * sin(a)]; });

export function london() {
  const k = masonry(), { s } = k, up = ([x, y], z) => [x, z, -y];
  const d = { ...k, k };

  /** A flat piece that faces a direction, whichever way its corners run. */
  const face = (d.face = (m, dir, ...p) => {
    const u = p[1].map((v, i) => v - p[0][i]), w = p[2].map((v, i) => v - p[0][i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], q = n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] < 0 ? [...p].reverse() : p;
    for (let i = 1; i + 1 < q.length; i++) s.tri(m, q[0], q[i], q[i + 1]);
  });
  /** A piece of roof from [u, v, height] corners. */
  const roof = (d.roof = (m, ...p) => face(m, [0, 1, 0], ...p.map(([u, v, z]) => [u, z, -v])));
  /** A flat roof with openings, such as courts. */
  d.deck = (m, plan, holes, z) => { const all = [plan, ...holes].flat(), v = (list) => list.map((p) => new Vector2(...p)); for (const t of ShapeUtils.triangulateShape(v(plan), holes.map(v))) roof(m, ...t.map((i) => [...all[i], z])); };
  d.bar = (m, [u, v, z], [x, y, w], t, h = t) => s.bar(m, [u, z, -v], [x, w, -y], -t, h);
  const block = (d.box = (m, u0, u1, v0, v1, z0, z1) => s.skin(m, [box(u0, u1, v0, v1).map((p) => up(p, z0)), box(u0, u1, v0, v1).map((p) => up(p, z1))]));
  /** A block that also has a back, for things that stand free on a roof. */
  const curb = (d.curb = (m, f, a, b, y0, y1, d0, d1) => { k.block(m, f, a, b, y0, y1, d0, d1); s.quad(m, f.at(b, y0, d0), f.at(a, y0, d0), f.at(a, y1, d0), f.at(b, y1, d0)); });
  /** Upright walls and a flat top over any plan. */
  d.prism = (wall, top, plan, z0, z1) => { for (const f of around(plan)) k.pane(wall, f, 0, f.long, z0, z1, 0); if (top) k.lid(top, plan, z1); };
  /** Slopes between a plan and the same plan higher up. */
  const slopes = (d.slopes = (m, a, z0, b, z1) => a.forEach((p, i) => { const n = (i + 1) % a.length; s.quad(m, up(p, z0), up(a[n], z0), up(b[n], z1), up(b[i], z1)); }));
  /** A steep roof that ends in a flat one, `inset` meters further in. */
  d.mansard = (m, top, plan, z0, z1, inset) => { const b = grow(plan, -inset); slopes(m, plan, z0, b, z1); k.lid(top, b, z1); };

  /** A roof with a ridge over a rectangle. `hip` is how far its ends slope in; without it, the ends are upright and made of `wall`. */
  d.ridged = (m, u0, u1, v0, v1, low, high, { along = "u", hip = 0, wall = M.stone, over = 0, cap = null } = {}) => {
    const turn = along === "v", [a0, a1, c0, c1] = turn ? [v0, v1, u0, u1] : [u0, u1, v0, v1], c = (c0 + c1) / 2, p = (a, b, z) => (turn ? [b, a, z] : [a, b, z]), drop = (over * (high - low)) / ((c1 - c0) / 2), e = hip ? over : 0;
    for (const [q, w] of [[c0, -1], [c1, 1]]) roof(m, p(a0 - e, q + w * over, low - drop), p(a1 + e, q + w * over, low - drop), p(a1 - hip, c, high), p(a0 + hip, c, high));
    for (const [a, w] of [[a0, 1], [a1, -1]]) { const t = [p(a - w * e, c0 - over, low - (hip ? drop : 0)), p(a - w * e, c1 + over, low - (hip ? drop : 0)), p(a + w * hip, c, high)]; hip ? roof(m, ...t) : face(wall, turn ? [0, 0, w] : [-w, 0, 0], ...t.map(([x, y, z]) => [x, z, -y])); }
    if (cap) d.bar(cap, p(a0 + hip, c, high + 0.05), p(a1 - hip, c, high + 0.05), 0.35, 0.25);
  };

  // ---------- Windows ----------
  /** Glass behind white bars. */
  const sash = (d.sash = (f, cols = 3, rows = 4, { bar = 0.05, edge = 0.09, m = M.white, glass = M.glass } = {}) => (h, e) => {
    const r = (h.u1 - h.u0) / 2, c = (h.u0 + h.u1) / 2, top = h.arch ? h.y1 - (h.rise ?? r) : h.y1, o = e + 0.05, rise = h.rise ?? r;
    k.pane(glass, f, h.u0, h.u1, h.y0, h.y1, e);
    for (const u of [h.u0, h.u1 - edge]) k.pane(m, f, u, u + edge, h.y0, top, o);
    k.pane(m, f, h.u0, h.u1, h.y0, h.y0 + edge, o); if (!h.arch) k.pane(m, f, h.u0, h.u1, top - edge, top, o);
    for (let i = 1; i < cols; i++) { const u = mix(h.u0, h.u1, i / cols), y = h.arch ? top + rise * 0.96 * sqrt(max(0, 1 - ((u - c) / r) ** 2)) : top; k.pane(m, f, u - bar / 2, u + bar / 2, h.y0, y, o); }
    for (let i = 1; i <= (h.arch ? rows : rows - 1); i++) { const y = mix(h.y0, top, i / rows); k.pane(m, f, h.u0, h.u1, y - bar / 2, y + bar / 2, o); }
  });
  d.plain = (m) => (f) => (h, e) => k.pane(m, f, h.u0, h.u1, h.y0, h.y1, e);
  /** The moldings around a window: a frame, a sill, and a hood. */
  const dress = (d.dress = (f, h, o = 0, { frame = 0.2, hood, sill = true, key, m = M.trim, out = 0.12 } = {}) => {
    const r = (h.u1 - h.u0) / 2, c = (h.u0 + h.u1) / 2, top = h.arch ? h.y1 - (h.rise ?? r) : h.y1;
    if (frame) { for (const [a, b] of [[h.u0 - frame, h.u0], [h.u1, h.u1 + frame]]) k.block(m, f, a, b, h.y0, top, o, o + out * 0.7); if (h.arch) k.hoop(m, f, [c, top], [[r + frame, o], [r + frame, o + out * 0.7], [r, o + out * 0.7], [r, o]], 10, 0, 0.5); else k.block(m, f, h.u0 - frame, h.u1 + frame, top, top + frame, o, o + out * 0.7); }
    if (sill) k.block(m, f, h.u0 - frame - 0.08, h.u1 + frame + 0.08, h.y0 - 0.18, h.y0, o, o + out + 0.08);
    const w = r + frame + 0.22, y = h.y1 + frame + 0.12;
    if (hood === "flat" || hood === "tri" || hood === "seg") { k.block(m, f, c - w, c + w, y, y + 0.2, o, o + 0.38); for (const e of [-1, 1]) k.block(m, f, c + e * (w - 0.16) - 0.11, c + e * (w - 0.16) + 0.11, y - 0.5, y, o, o + 0.26); }
    if (hood === "tri") k.slab(m, f, [[c - w - 0.05, y + 0.18], [c + w + 0.05, y + 0.18], [c, y + 0.18 + w * 0.46]], o, o + 0.38);
    if (hood === "seg") k.slab(m, f, Array.from({ length: 9 }, (_, i) => { const a = PI * (1 - i / 8); return [c + (w + 0.05) * cos(a), y + 0.18 + w * 0.42 * sin(a)]; }).reverse(), o, o + 0.38);
    if (key) k.slab(m, f, [[c - 0.16, h.y1 - 0.12], [c + 0.16, h.y1 - 0.12], [c + 0.26, h.y1 + key], [c - 0.26, h.y1 + key]], o, o + 0.24);
  });
  const hole = (d.hole = (f, c, w, y0, y1, { cols = 3, rows = 4, deep = 0.3, arch, rise, fill, side: m } = {}) => ({ u0: c - w / 2, u1: c + w / 2, y0, y1, deep, arch, rise, side: m, fill: fill ? fill(f) : sash(f, cols, rows) }));

  // ---------- Ledges ----------
  /** A long strip with the same outline from end to end. `ends` says how much each end is cut at an angle: 1 for an outer corner, -1 for an inner one, 0 for straight. */
  const run = (d.run = (m, f, a, b, steps, [p, q] = [0, 0]) => { for (let i = 0; i + 1 < steps.length; i++) { const [[e, y], [g, z]] = [steps[i], steps[i + 1]]; s.quad(m, f.at(a - e * p, y, e), f.at(b + e * q, y, e), f.at(b + g * q, z, g), f.at(a - g * p, z, g)); } });
  /** A cornice whose top is at `y`. */
  const cornice = (d.cornice = (f, a, b, y, { out = 0.6, h = 0.9, m = M.trim, teeth = 0, ends = [0, 0], from = 0 } = {}) => {
    run(m, moved(f, from), a, b, [[0, y - h], [out * 0.18, y - h * 0.9], [out * 0.2, y - h * 0.55], [out * 0.8, y - h * 0.45], [out * 0.85, y - h * 0.18], [out, y - h * 0.08], [out, y], [-0.3, y + 0.03]], ends);
    if (teeth) k.row(m, f, a, b, teeth, teeth * 0.45, y - h * 0.82, y - h * 0.47, from + out * 0.1, from + out * 0.68);
    for (const [u, w, e] of [[a, 1, ends[0]], [b, -1, ends[1]]]) if (!e) { const g = moved(f, from), t = [[0, y - h], [out, y - h * 0.45], [out, y], [0, y]].map(([o, z]) => g.at(u, z, o)); s.quad(m, ...(w > 0 ? t : t.reverse())); }
  });
  /** A plain band. */
  const band = (d.band = (f, a, b, y0, y1, out = 0.15, m = M.trim, ends = [0, 0], from = 0) => run(m, moved(f, from), a, b, [[0, y0], [out, y0], [out, y1], [-0.05, y1 + 0.01]], ends));
  /** Balusters between a foot and a rail, with a pier every few meters. */
  d.balustrade = (f, a, b, y0, y1, { d0 = -0.35, d1 = 0, every = 4, m = M.trim, gap = 0.36, piers = true } = {}) => {
    const n = max(1, Math.round((b - a) / every)), low = y0 + (y1 - y0) * 0.18, high = y1 - (y1 - y0) * 0.16, w = piers ? 0.3 : 0.001, c = (d0 + d1) / 2;
    curb(m, f, a, b, y0, low, d0, d1); curb(m, f, a, b, high, y1, d0 - 0.05, d1 + 0.05);
    for (let i = 0; i <= n && piers; i++) { const u = mix(a + w, b - w, i / n); curb(m, f, u - w, u + w, low, high + 0.02, d0 + 0.01, d1 - 0.01); }
    for (let i = 0; i < n; i++) { const p = mix(a + w, b - w, i / n) + w, q = mix(a + w, b - w, (i + 1) / n) - w, c0 = max(1, Math.round((q - p) / gap)); for (let j = 0; j < c0; j++) { const [x, , z] = f.at(mix(p, q, (j + 0.5) / c0), 0, c); k.turned(m, x, -z, [[0.07, low], [0.12, mix(low, high, 0.35)], [0.05, mix(low, high, 0.7)], [0.08, high]], 5); } }
  };
  /** A low wall on a roof edge with a capping stone. */
  d.parapet = (f, a, b, y0, y1, { d0 = -0.35, d1 = 0, m = M.stone, cap = M.trim } = {}) => { curb(m, f, a, b, y0, y1 - 0.18, d0, d1); curb(cap, f, a, b, y1 - 0.18, y1, d0 - 0.06, d1 + 0.08); };
  /** Battlements on a wall's top. */
  d.battlements = (f, a, b, y, { h = 0.75, low = 0.7, w = 1, gap = 0.7, d0 = -0.35, d1 = 0, m = M.brick, cap = M.trim } = {}) => {
    curb(m, f, a, b, y, y + low, d0, d1); const n = max(1, Math.round((b - a + gap) / (w + gap))), step = (b - a + gap) / n;
    for (let i = 0; i < n; i++) { const u = a + i * step, z = u + step - gap; curb(m, f, u, z, y + low, y + low + h, d0, d1); curb(cap, f, u - 0.04, z + 0.04, y + low + h, y + low + h + 0.12, d0 - 0.05, d1 + 0.06); }
  };
  /** Rows of large stones with deep joints between them. They stop at openings and follow an arch. */
  d.courses = (m, f, a, b, y0, y1, { pitch = 0.6, out = 0.08, from = 0, holes = [], joint = 0.05 } = {}) => {
    const n = max(1, Math.round((y1 - y0) / pitch)), h = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const lo = y0 + i * h + joint, hi = y0 + (i + 1) * h - joint, y = (lo + hi) / 2;
      const cuts = holes.filter((o) => o.y0 < hi && o.y1 > lo).map((o) => { const r = (o.u1 - o.u0) / 2, c = (o.u0 + o.u1) / 2, rise = o.rise ?? r, sp = o.y1 - rise, w = o.arch && y > sp ? r * sqrt(max(0, 1 - ((y - sp) / rise) ** 2)) : r; return [c - w, c + w]; }).sort((p, q) => p[0] - q[0]);
      let u = a; for (const [p, q] of [...cuts, [b, b]]) { if (p - u > 0.12) k.block(m, f, u, p, lo, hi, from, from + out); u = max(u, q); }
    }
  };

  // ---------- Columns ----------
  const spot = (f, u, e) => { const [x, , z] = f.at(u, 0, e); return [x, -z]; };
  /** The top of a column or a flat pier: `t` is half its width there. */
  const capital = (f, u, e, y1, t, top, cap, trim, flat = false) => {
    const y0 = y1 - top, [x, y] = spot(f, u, e), slab = (a, b, w) => k.block(trim, f, u - w, u + w, a, b, flat ? e - t : e - w, flat ? e + (w - t) + 0.02 : e + w);
    if (cap === "leaf") {
      if (flat) k.block(trim, f, u - t * 1.05, u + t * 1.05, y0, y1 - top * 0.12, e - t, e + 0.05); else k.turned(trim, x, y, [[t * 1.12, y0 - 0.04], [t * 1.02, y0 + top * 0.08], [t * 1.05, y0 + top * 0.5], [t * 1.35, y1 - top * 0.12]], 10);
      // Two rows of leaves that curl outward, and four scrolls at the corners.
      const leaf = (cx, cy, dx, dy, low, high, w) => { const px = -dy * w, py = dx * w, at = (o, h, q) => [cx + dx * o + px * q, y0 + top * h, -(cy + dy * o + py * q)]; s.quad(trim, at(0, low, -1), at(0, low, 1), at(t * 0.12, high - 0.05, 0.9), at(t * 0.12, high - 0.05, -0.9)); s.quad(trim, at(t * 0.12, high - 0.05, -0.9), at(t * 0.12, high - 0.05, 0.9), at(t * 0.36, high, 0.6), at(t * 0.36, high, -0.6)); };
      if (flat) { for (const [n, a, b] of [[3, 0.03, 0.42], [2, 0.36, 0.74]]) for (let i = 0; i < n; i++) { const [px, py] = spot(f, u + t * 2 * ((i + 0.5) / n - 0.5), e + 0.06); leaf(px, py, f.out[0], f.out[1], a, b, (t * 0.8) / n); } }
      else for (const [n, a, b, turn] of [[8, 0.03, 0.42, 0], [8, 0.36, 0.74, 0.5]]) for (let i = 0; i < n; i++) { const w = ((i + turn) / n) * 2 * PI; leaf(x + cos(w) * t * 1.04, y + sin(w) * t * 1.04, cos(w), sin(w), a, b, t * 0.36); }
      for (const g of [-1, 1]) for (const h of flat ? [1] : [-1, 1]) { const z = e + (flat ? 0 : h * t), p = f.at(u + g * t * 0.95, y0 + top * 0.62, flat ? e : z), q = f.at(u + g * t * 1.45, y1 - top * 0.14, flat ? e + t * 0.4 : e + h * t * 1.45); s.bar(trim, p, q, -t * 0.3, t * 0.3); }
      slab(y1 - top * 0.12, y1, t * 1.42);
    } else if (cap === "ionic") {
      slab(y0, y0 + top * 0.18, t * 1.08); slab(y1 - top * 0.2, y1, t * 1.32);
      k.block(trim, f, u - t * 1.2, u + t * 1.2, y1 - top * 0.62, y1 - top * 0.2, flat ? e - t : e - t * 0.95, flat ? e + 0.12 : e + t * 0.95);
      for (const g of [-1, 1]) for (const [a, b] of flat ? [[e, e + 0.16]] : [[e - t * 1.02, e + t * 1.02]]) { const c = [u + g * t * 1.22, y1 - top * 0.6], r = top * 0.4; k.hoop(trim, f, c, [[r, a], [r, b], [r * 0.6, b], [r * 0.5, b - 0.05], [0.01, b - 0.05]], 10); if (!flat) k.hoop(trim, f, c, [[0.01, a], [r, a]], 10); }
    } else { slab(y0, y0 + top * 0.25, t * 1.1); if (!flat) k.turned(trim, x, y, [[t, y0 + top * 0.2], [t * 1.28, y1 - top * 0.42]], 14); slab(y1 - top * 0.42, y1, t * 1.36); }
  };
  /** A round column. `cap` is "plain", "ionic" or "leaf". */
  const column = (d.column = (f, u, e, y0, y1, r, { cap = "plain", m = M.stone, trim = M.trim, n = 14, plinth = true } = {}) => {
    const [x, y] = spot(f, u, e), t = r * 0.86, top = cap === "leaf" ? t * 2.4 : cap === "ionic" ? t * 1.15 : t * 0.9;
    if (plinth) k.block(trim, f, u - r * 1.35, u + r * 1.35, y0, y0 + r * 0.35, e - r * 1.35, e + r * 1.35);
    k.turned(m, x, y, [[r * 1.3, y0 + (plinth ? r * 0.35 : 0)], [r * 1.3, y0 + r * 0.6], [r * 1.06, y0 + r * 0.9], [r, y0 + r * 1.1], [r, mix(y0, y1, 0.36)], [t, y1 - top + 0.02]], n);
    capital(f, u, e, y1, t, top, cap, trim);
  });
  d.columns = (f, list, e, y0, y1, r, o) => list.forEach((u) => column(f, u, e, y0, y1, r, o));
  /** A flat pier on a wall, `out` meters thick. */
  d.pilaster = (f, u, w, y0, y1, { out = 0.18, cap = "plain", m = M.stone, trim = M.trim, from = 0 } = {}) => {
    const t = w / 2, top = cap === "leaf" ? w * 1.15 : cap === "ionic" ? w * 0.55 : w * 0.4, e = from + out;
    k.block(trim, f, u - t * 1.18, u + t * 1.18, y0, y0 + w * 0.4, from, e + 0.06); k.block(m, f, u - t, u + t, y0 + w * 0.4, y1 - top, from, e); k.block(m, f, u - t, u + t, y1 - top, y1, from, e - 0.01); capital(f, u, e, y1, t, top, cap, trim, true);
  };
  /** A triangle over columns or a window: `half` is half its width at the foot. The roof behind it is separate. */
  d.pediment = (f, c, half, y, rise, d0, d1, { m = M.stone, trim = M.trim, thick = 0.55, out = 0.5, teeth = 0, curved = false } = {}) => {
    const line = curved ? Array.from({ length: 17 }, (_, i) => { const R = (half * half + rise * rise) / (2 * rise), a = Math.asin(min(1, half / R)) * (1 - i / 8); return [c - R * sin(a), y + rise - R + R * cos(a)]; }) : [[c - half, y], [c, y + rise], [c + half, y]];
    k.slab(m, f, [...line].reverse(), d0, d1);
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], at = ([u, z], h) => (curved ? [u + ((u - c) / half) * out * 0.7, z + h] : [c + (u - c) * (1 + out / half) , z + h / max(0.4, n[1]) - (u === c ? 0 : (out / half) * rise)]), q = [at(a, -0.05), at(b, -0.05), at(b, thick), at(a, thick)];
      const p = (e, i) => f.at(...q[i], e), e1 = d1 + out;
      s.quad(trim, p(e1, 0), p(e1, 1), p(e1, 2), p(e1, 3)); s.quad(trim, p(e1, 3), p(e1, 2), p(d0, 2), p(d0, 3)); s.quad(trim, p(d1, 0), p(d1, 1), p(e1, 1), p(e1, 0)); s.quad(trim, p(d0, 1), p(d0, 0), p(d0, 3), p(d0, 2));
      if (teeth) { const n1 = max(1, Math.round(l / teeth)); for (let j = 0; j < n1; j++) { const t = (j + 0.5) / n1, u = mix(a[0], b[0], t), z = mix(a[1], b[1], t); k.block(trim, f, u - teeth * 0.2, u + teeth * 0.2, z - 0.28, z + 0.02, d1, d1 + out * 0.7); } }
    }
    if (!curved) for (const g of [-1, 1]) { const u = c + g * (half + out), z = y - (out / half) * rise, t = thick * 1.05, w = [f.at(u, z - 0.05, d1 + out), f.at(u, z + t, d1 + out), f.at(u, z + t, d0), f.at(u, z - 0.05, d0)]; s.quad(trim, ...(g < 0 ? w : w.reverse())); }
  };

  // ---------- On the roof ----------
  /** A chimney stack with pots, turned with the plan. */
  d.chimney = (u, v, w, l, z0, z1, { m = M.brick, pots = 4, pot = M.pot, along = w > l ? "u" : "v", cap = M.trim } = {}) => {
    block(m, u - w / 2, u + w / 2, v - l / 2, v + l / 2, z0, z1 - 0.25); block(cap, u - w / 2 - 0.12, u + w / 2 + 0.12, v - l / 2 - 0.12, v + l / 2 + 0.12, z1 - 0.25, z1);
    for (let i = 0; i < pots; i++) { const t = ((i + 0.5) / pots - 0.5) * (along === "u" ? w : l); k.turned(pot, u + (along === "u" ? t : 0), v + (along === "u" ? 0 : t), [[0.17, z1], [0.13, z1 + 0.7], [0.16, z1 + 0.75]], 7); }
  };
  /** A window that stands out of a roof. `back` is how far behind the wall it ends. */
  d.dormer = (f, c, w, y0, y1, front, back, { m = M.lead, wall = m, cols = 2, rows = 3, top = "tri", rise = w * 0.3, trim = m } = {}) => {
    const a = c - w / 2, b = c + w / 2;
    k.wall(wall, f, a, b, y0, y1, front, [hole(f, c, w - 0.4, y0 + 0.15, y1 - 0.2, { cols, rows, deep: 0.08 })]);
    s.quad(wall, f.at(b, y0, front), f.at(b, y0, back), f.at(b, y1, back), f.at(b, y1, front)); s.quad(wall, f.at(a, y0, back), f.at(a, y0, front), f.at(a, y1, front), f.at(a, y1, back));
    if (top === "tri") k.slab(trim, f, [[a - 0.15, y1], [b + 0.15, y1], [c, y1 + rise]], back, front + 0.15);
    else if (top === "seg") k.slab(trim, f, Array.from({ length: 7 }, (_, i) => { const t = PI * (i / 6); return [c + (w / 2 + 0.15) * cos(t), y1 + rise * sin(t)]; }), back, front + 0.15);
    else k.block(trim, f, a - 0.12, b + 0.12, y1, y1 + 0.18, back, front + 0.15);
  };
  /** A dome from its foot up. `bend` above 1 makes it fuller, and `stop` leaves room for a lantern. */
  d.dome = (m, u, v, r, z, rise, { ribs = 0, rib = m, n = 40, steps = 12, stop = 0.94, bend = 1, wide = 0.22 } = {}) => {
    const at = (t) => { const a = (t * stop * PI) / 2; return [r * cos(a) ** (1 / bend), z + rise * sin(a) ** (1 / bend)]; }, rings = Array.from({ length: steps + 1 }, (_, i) => at(i / steps));
    s.skin(m, rings.map(([q, y]) => round(max(q, 0.02), y, n, u, -v)));
    for (let i = 0; i < ribs; i++) { const a = ((i + 0.5) / ribs) * 2 * PI; for (let j = 0; j < steps; j++) { const [p, y0] = rings[j], [q, y1] = rings[j + 1], g = 0.05; d.bar(rib, [u + cos(a) * (p + g), v + sin(a) * (p + g), y0], [u + cos(a) * (q + g), v + sin(a) * (q + g), y1], wide, 0.16); } }
    return rings.at(-1);
  };
  /** A ring of columns or posts that hold up a round ledge. */
  d.ring = (u, v, r, y0, y1, n, q, { m = M.stone, cap = "plain", turn = 0, sides = 10 } = {}) => { for (let i = 0; i < n; i++) { const a = ((i + turn) / n) * 2 * PI, f = side([u + cos(a) * r + sin(a), v + sin(a) * r - cos(a)], [u + cos(a) * r - sin(a), v + sin(a) * r + cos(a)]); column(f, 1, 0, y0, y1, q, { cap, m, n: sides }); } };
  /** Walls around a circle or oval, with one opening on each of its `n` sides. */
  d.drum = (m, plan, y0, y1, open = null, from = 0) => around(plan).forEach((f, i) => { const h = open?.(f, i); k.wall(m, f, 0, f.long, y0, y1, from, h ? [h].flat() : []); });
  d.urn = (u, v, z, h = 1.3, m = M.trim) => k.turned(m, u, v, [[0.26, 0], [0.26, 0.1], [0.1, 0.2], [0.12, 0.28], [0.32, 0.5], [0.3, 0.68], [0.14, 0.78], [0.16, 0.84], [0.02, 1]].map(([r, t]) => [r * h, z + t * h]), 10);
  d.ball = (u, v, z, r = 0.35, m = M.trim, n = 10) => k.turned(m, u, v, [[r * 0.5, z], [r * 0.4, z + r * 0.3], [r * 0.85, z + r * 0.8], [r, z + r * 1.3], [r * 0.75, z + r * 1.9], [0.02, z + r * 2.3]], n);
  /** A standing figure in a robe, in simple rounded shapes. */
  d.figure = (u, v, z, h = 2.2, m = M.trim) => { k.turned(m, u, v, [[0.15, 0], [0.14, 0.05], [0.12, 0.3], [0.1, 0.52], [0.13, 0.7], [0.12, 0.79], [0.04, 0.83], [0.045, 0.86], [0.062, 0.9], [0.06, 0.95], [0.01, 1]].map(([r, t]) => [r * h, z + t * h]), 10); for (const g of [-1, 1]) d.bar(m, [u + g * 0.12 * h, v, z + 0.76 * h], [u + g * 0.13 * h, v - 0.08 * h, z + 0.52 * h], 0.03 * h, 0.03 * h); };
  /** A round limb that changes thickness, between [u, v, height] spots. */
  d.limb = (m, a, b, r0, r1 = r0, n = 7) => {
    const w = b.map((x, i) => x - a[i]), l = hypot(...w), t = w.map((x) => x / l), p = abs(t[2]) < 0.8 ? [t[1], -t[0], 0] : [0, t[2], -t[1]], q = hypot(...p), e = p.map((x) => x / q), g = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]];
    const ring = (c, r) => Array.from({ length: n }, (_, i) => { const h = (i / n) * 2 * PI, [x, y, z] = c.map((v, j) => v + r * (cos(h) * e[j] + sin(h) * g[j])); return [x, z, -y]; });
    s.skin(m, [ring(a, 0.01), ring(a, r0), ring(b, r1), ring(b, 0.01)]);
  };
  /** Steps along a side, from the ground up to `y1`. */
  d.steps = (f, a, b, y0, y1, d0, deep = 0.36, m = M.dark) => { const n = max(1, Math.round((y1 - y0) / 0.17)); for (let i = 0; i < n; i++) k.block(m, f, a, b, y0 - 1.5, y1 - (i * (y1 - y0)) / n, d0, d0 + (i + 1) * deep); };
  d.pole = (u, v, z0, z1, m = M.white) => { k.turned(m, u, v, [[0.09, z0], [0.05, z1]], 6); d.ball(u, v, z1, 0.12, M.gold, 6); };

  // ---------- Whole fronts ----------
  /** A wall with rows of windows. `rows` lists { y: [bottom, top], w, at, arch, cols, rows, hood, frame, sill, key, skip, fill }, and `at` counts from the left end. */
  d.front = (f, a, b, y0, y1, rows, { m = M.stone, from = 0, extra = [] } = {}) => {
    const all = [...extra];
    for (const r of rows) r.at.forEach((u, i) => { if (r.skip?.includes(i)) return; const h = hole(f, u, r.w, r.y[0], r.y[1], r); all.push(h); if (r.frame !== 0 || r.hood || r.key) dress(f, h, from, r); });
    k.wall(m, f, a, b, y0, y1, from, all); return all;
  };
  return d;
}

/** Saves a drawing, or puts it on the map: node script.mjs --save out.glb, or node script.mjs places/gb/london. `parts` lists more models on the same plan, each with its own `draw`. `ways` lists the arches people can walk through: [width, height, one end, the other end], on the plan. `zero` is how high the map's ground is above the sea at `at`. */
export async function landmark(draw, { zero, turn, parts = [], ways, ...rest }) {
  const spot = ([u, v]) => { const a = (turn * PI) / 180, [lat, lon] = rest.at; return [lat + (u * sin(a) + v * cos(a)) / 111320, lon + (u * cos(a) - v * sin(a)) / (111320 * cos((lat * PI) / 180))].map((n) => Math.round(n * 1e6) / 1e6); };
  const gates = (list) => list && { gates: list.map(([width, height, a, b]) => ({ width, height, ends: [spot(a), spot(b)] })) };
  const file = (...draws) => { const d = london(); for (const f of draws) f(d); d.lower(zero); d.turn(turn); return d.save(); };
  const all = [{ draw, ...rest, ...gates(ways) }, ...parts.map(({ ways: own, ...p }) => ({ at: rest.at, building: rest.building, notes: rest.notes, ...p, ...gates(own) }))];
  if (process.argv[2] === "--save") return writeFileSync(process.argv[3], file(...all.map((p) => p.draw)));
  if (!process.argv[2]) return;
  const dir = mkdtempSync(join(tmpdir(), "landmark-")), path = join(dir, "landmark.glb");
  for (const { draw: one, ...options } of all) {
    writeFileSync(path, file(one));
    await addLandmark(process.argv[2], path, { by: "jasoncartwright", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, National LIDAR Programme", ...options }, console.log);
  }
  rmSync(dir, { recursive: true });
}

// Tools for Agra's red sandstone and marble monuments: kiosks, domes, sloping eaves, pointed niches and battlements.
// Built on masonry.mjs. A plan is a list of [east, north] corners in meters, counterclockwise seen from above.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { bow, box, grow, lift, masonry, sides } from "./masonry.mjs";

const { PI, cos, sin, max, min, round } = Math;
export { bow, box, grow, lift, sides };
export const RED = "ashlar #a4583f", CARVED = "stone #9b4f39", BUFF = "stone #bf8d68", DARK = "stone #7c3f2f", SHADE = "stone #4a2d25", WHITE = "stone #e6dfd2", MARBLE = "ashlar #ece7dd", GREY = "stone #b9b3a6", GOLD = "gold #c79a45", FLOOR = "stone #b07a5c", JALI = "stone #a9a294";

/** A regular shape with n sides. `r` reaches to the middle of a side. */
export const ngon = (r, n = 8, [x, y] = [0, 0], turn = 0) => Array.from({ length: n }, (_, i) => { const a = (turn * PI) / 180 + ((i - 0.5) / n) * 2 * PI, q = r / cos(PI / n); return [x + q * cos(a), y + q * sin(a)]; });
/** A box around a middle. */
export const about = (x, y, w, d) => box(x - w / 2, x + w / 2, y - d / 2, y + d / 2);

/** A Mughal arch, read from photos of the Taj Mahal: round shoulders, then a flat rise to a small point. Called like `bow`. It rises about 0.4 of its width. */
const HALF = [[0, 0], [0.038, 0.15], [0.117, 0.29], [0.24, 0.425], [0.46, 0.56], [0.74, 0.685], [1, 0.775]];
export function round4(r, rise, t) { const e = min(1, t < 0.5 ? t * 2 : 2 - t * 2) * 0.99999, i = Math.floor(e * 6), q = e * 6 - i, [u, v] = [0, 1].map((j) => HALF[i][j] + (HALF[i + 1][j] - HALF[i][j]) * q); return [(t < 0.5 ? -1 : 1) * r * (1 - u), (v / 0.775) * rise]; }

/** With `low`, every arch has the shape of `round4` and rises at most 0.42 of its width. */
export function mughal({ low = false } = {}) {
  const k = masonry(), { s } = k;
  const curve = low ? round4 : bow;
  const m = {
    ...k,
    wall(name, f, u0, u1, y0, y1, d, holes = []) { k.wall(name, f, u0, u1, y0, y1, d, low ? holes.map((h) => (h.arch ? { ...h, bow: round4, rise: min(h.rise ?? 99, (h.u1 - h.u0) * 0.42) } : h)) : holes); },
    count: () => [...s.sets.values()].reduce((t, l) => t + l.length / 9, 0),
    high: () => { let h = 0; for (const l of s.sets.values()) for (let i = 1; i < l.length; i += 3) h = max(h, l[i]); return h; },
    /** A solid block on any plan. */
    mass(name, plan, y0, y1, top = name) { s.skin(name, [lift(plan, y0), lift(plan, y1)], { cap: false }); k.lid(top, plan, y1); },
    /** Balls on a rod, `h` high. */
    finial(name, x, n, y, h, r = h * 0.09) { k.turned(name, x, n, [[r * 1.3, y - 0.05], [r * 0.45, y + h * 0.12], [r * 1.25, y + h * 0.26], [r * 0.4, y + h * 0.4], [r, y + h * 0.52], [r * 0.3, y + h * 0.64], [r * 0.65, y + h * 0.74], [0.01, y + h]], 8); },
    /** A dome `r` wide and `h` high, with a lotus cap and a finial. `bulb` is how much it swells above its foot. */
    dome(name, x, n, y, r, h, { bulb = 0.05, cap = name, tip = GREY, spike = h * 0.35, parts = 24 } = {}) {
      const at = [[0, 1], [0.12, 1 + bulb * 0.8], [0.26, 1 + bulb], [0.42, 0.97 + bulb * 0.6], [0.58, 0.86 + bulb * 0.2], [0.72, 0.69], [0.84, 0.46], [0.93, 0.24], [1, 0.07]].map(([t, w]) => [w * r, y + t * h]);
      k.turned(name, x, n, at, parts);
      k.turned(cap, x, n, [[r * 0.5, y + h * 0.835], [r * 0.4, y + h * 0.9], [r * 0.14, y + h * 0.99], [r * 0.08, y + h * 1.06]], min(16, parts));
      if (spike) m.finial(tip, x, n, y + h * 1.04, spike);
    },
    /** A stone eave that slopes down and out from a plan, with brackets under it. */
    eave(name, plan, y, out, drop = out * 0.35, { thick = 0.12, under = name, pitch = 0 } = {}) {
      k.ledge(name, plan, [[-0.05, y - thick], [out, y - drop - thick], [out, y - drop], [-0.05, y + 0.04]]);
      if (pitch) for (const f of sides(plan)) if (f.long > pitch) k.row(under, f, -f.long / 2, f.long / 2, pitch, 0.16, y - thick - drop * 0.6 - 0.45, y - thick - drop * 0.6, -0.02, out * 0.55);
    },
    /** An open kiosk: posts, eave, drum and dome. `r` is to the middle of a side at the posts, `h` the height of the posts, `rise` that of the dome. Four sides make a square one. */
    chhatri(x, n, y, { r, h, rise = r * 0.95, sides: count = 8, stone = RED, dome = WHITE, eave = stone, tip = dome, turn = 0, out = r * 0.42, spike = rise * 0.45, cover = 0.92, post = max(0.14, r * 0.13), base = 0.18, arches = false, parts = 16, bulb = 0.06 }) {
      const plan = ngon(r, count, [x, n], turn), full = grow(plan, post * 0.8);
      m.mass(stone, grow(plan, post), y, y + base);
      for (const [px, py] of plan) k.square(stone, px + (x - px) * 0.06, py + (n - py) * 0.06, [[post * 0.75, y + base], [post * 0.5, y + base + h * 0.12], [post * 0.5, y + h * 0.8], [post * 0.9, y + h]], turn);
      if (arches) for (const f of sides(plan)) { const half = f.long / 2 - post * 0.5, rise2 = min(half * 1.05, h * 0.4); for (let i = 0; i < 8; i++) { const [a, b] = [i, i + 1].map((q) => { const [u, v] = curve(half, low ? min(rise2, half * 0.84) : rise2, q / 8); return [u, y + h - rise2 * 1.12 + v]; }); s.quad(stone, f.at(...a, 0), f.at(...b, 0), f.at(b[0], y + h, 0), f.at(a[0], y + h, 0)); s.quad(stone, f.at(...b, -0.1), f.at(...a, -0.1), f.at(a[0], y + h, -0.1), f.at(b[0], y + h, -0.1)); } }
      m.mass(stone, full, y + h, y + h + 0.16); k.lid(stone, full, y + h, true);
      m.eave(eave, full, y + h + 0.2, out, out * 0.4, { thick: 0.07 });
      const up = y + h + 0.16, drum = max(0.12, r * 0.18);
      m.mass(stone, grow(plan, -r * 0.03), up, up + drum);
      m.dome(dome, x, n, up + drum, r * cover, rise, { tip, spike, parts, bulb });
      return up + drum + rise * 1.04 + spike;
    },
    /** A blind or real niche for `wall`: a pointed or flat recess with a colored back and, on request, a thin frame around it. */
    niche(f, u, w, y0, y1, { deep = 0.35, rise = w * 0.62, back = SHADE, side = RED, frame, line = 0.12, lattice, door, open = false } = {}) {
      if (low) rise = min(rise, w * 0.42);
      return { u0: u - w / 2, u1: u + w / 2, y0, y1, deep, arch: rise > 0, rise, side, open, fill(h, d) {
        const top = y1 - rise;
        if (back) { k.pane(back, f, h.u0, h.u1, y0, top, d); if (rise) for (let i = 0; i < 10; i++) { const at = (q) => { const [a, b] = curve(w / 2, rise, q / 10); return f.at(u + a, top + b, d); }; s.tri(back, f.at(u, top, d), at(i + 1), at(i)); } }
        if (lattice) k.pane(lattice, f, u - w * 0.36, u + w * 0.36, y0 + (y1 - y0) * 0.08, y0 + (y1 - y0) * 0.52, d + 0.05);
        if (door) { const wide = door.w / 2; k.wall(back, f, h.u0, h.u1, y0, top, d + 0.02, [m.niche(f, u, door.w, y0, y0 + door.h, { deep: 0.4, back: SHADE, side: back })]); if (door.frame) m.outline(door.frame, f, u, wide * 2 + 0.3, y0, y0 + door.h + 0.2, d + 0.05, door.line ?? 0.12); }
        if (frame) { const at = (q, e) => { const [a, b] = curve(w / 2 + e, rise + e, q / 10); return f.at(u + a, top + b, 0.04); }; if (rise) for (let i = 0; i < 10; i++) s.quad(frame, at(i, 0), at(i + 1, 0), at(i + 1, line), at(i, line)); for (const [a, b] of [[h.u0 - line, h.u0], [h.u1, h.u1 + line]]) k.pane(frame, f, a, b, y0, top, 0.04); }
      } };
    },
    /** Small diamonds in staggered rows, like inlaid stone or the holes of a pierced screen. */
    dots(name, f, u0, u1, y0, y1, d, step = 0.3, size = 0.3) {
      const nx = max(1, round((u1 - u0) / step)), ny = max(1, round((y1 - y0) / step)), sx = (u1 - u0) / nx, sy = (y1 - y0) / ny, a = sx * size, b = sy * size;
      for (let j = 0; j < ny * 2 - 1; j++) for (let i = 0; i < nx - (j % 2); i++) { const u = u0 + sx * (i + (j % 2 ? 1 : 0.5)), y = y0 + (sy * (j + 1)) / 2; s.quad(name, f.at(u - a, y, d), f.at(u, y - b, d), f.at(u + a, y, d), f.at(u, y + b, d)); }
    },
    /** The inside of a passage: two walls and a ceiling, from `d0` meters out to `d1`, which is further in. */
    tunnel(name, f, u0, u1, y0, top, d0, d1) { s.quad(name, f.at(u0, y0, d0), f.at(u0, y0, d1), f.at(u0, top, d1), f.at(u0, top, d0)); s.quad(name, f.at(u1, y0, d1), f.at(u1, y0, d0), f.at(u1, top, d0), f.at(u1, top, d1)); s.quad(name, f.at(u0, top, d1), f.at(u1, top, d1), f.at(u1, top, d0), f.at(u0, top, d0)); },
    /** A thin upright rectangle, drawn as four strips. */
    outline(name, f, u, w, y0, y1, d = 0.04, line = 0.12) { const a = u - w / 2, b = u + w / 2; k.pane(name, f, a, b, y1 - line, y1, d); k.pane(name, f, a, b, y0, y0 + line, d); k.pane(name, f, a, a + line, y0 + line, y1 - line, d); k.pane(name, f, b - line, b, y0 + line, y1 - line, d); },
    /** Pointed battlements along part of a side. */
    merlons(name, f, u0, u1, y, { pitch = 1.1, high = 0.9, thick = 0.3, d = 0, gap = 0.12, slit } = {}) {
      const n = max(1, round((u1 - u0) / pitch)), step = (u1 - u0) / n, w = step * (1 - gap) / 2;
      for (let i = 0; i < n; i++) {
        const u = u0 + step * (i + 0.5), at = [[-w, 0], [w, 0], [w, high * 0.55], [w * 0.55, high * 0.86], [0, high], [-w * 0.55, high * 0.86], [-w, high * 0.55]];
        k.slab(name, f, at.map(([a, b]) => [u + a, y + b]), d - thick, d);
        if (slit) k.pane(slit, f, u - w * 0.13, u + w * 0.13, y + high * 0.2, y + high * 0.55, d + 0.02);
      }
    },
    /** A round or many-sided post with a little cap, standing on a roof. */
    pinnacle(name, x, n, y, h, r, cap = name) { k.turned(name, x, n, [[r, y], [r * 0.9, y + h * 0.7], [r * 1.35, y + h * 0.74], [r * 1.35, y + h * 0.78]], 8); k.turned(cap, x, n, [[r * 1.1, y + h * 0.77], [r * 1.2, y + h * 0.85], [r * 0.6, y + h * 0.94], [0.01, y + h]], 8); },
  };
  return m;
}

/** The map's own ground in meters above the ground at `at`, by [east, north] meters from it. */
export function groundAt(folder, at) {
  const read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
  if (!existsSync(join(folder, "scene.json"))) throw new Error(`Build ${folder} first: the walls stand on the ground of its scene.json.`);
  const { center } = read("place.json"), g = groundOf(read("scene.json").hills), e = (at[1] - center[1]) * 111320 * cos((center[0] * PI) / 180), n = (at[0] - center[0]) * 111320, zero = g(e, -n);
  return (x, y) => g(e + x, -(n + y)) - zero;
}
/** Where a point given in meters from `at` is on the map. */
export const spotAt = (at, [e, n]) => [at[0] + n / 111320, at[1] + e / (111320 * cos((at[0] * PI) / 180))].map((v) => round(v * 1e6) / 1e6);

/** Carries every wall that ends at the street on below it, by `down` meters, because the ground falls away along a wide building. */
export function deepen(s, down) {
  for (const p of s.sets.values()) for (let i = 0; i < p.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k) => p.slice(i + k, i + k + 3)), u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.abs(n[1]) < 0.05 * Math.hypot(...n)) for (const k of [1, 4, 7]) if (p[i + k] < 0.03) p[i + k] = Math.min(p[i + k], -down);
  }
}
/** With GLB=/folder in the environment, only saves the model there. Otherwise puts it on the map. */
export async function put(folder, m, { deep, ...o }) {
  if (deep) deepen(m.s, deep);
  console.log(`${o.id}: ${round(m.count()).toLocaleString("en")} triangles, highest point ${m.high().toFixed(1)} m`);
  if (process.env.GLB) { mkdirSync(process.env.GLB, { recursive: true }); writeFileSync(join(process.env.GLB, `${o.id}.glb`), m.save()); return; }
  const tmp = mkdtempSync(join(tmpdir(), "agra-"));
  try {
    writeFileSync(join(tmp, "a.glb"), m.save());
    await addLandmark(folder, join(tmp, "a.glb"), { by: "gdilla", source: `https://www.openstreetmap.org/${{ w: "way", r: "relation" }[o.building[0]]}/${o.building.slice(1)}`, license: "ODbL-1.0", credit: "OpenStreetMap contributors", ...o }, console.log);
  } finally { rmSync(tmp, { recursive: true }); }
}

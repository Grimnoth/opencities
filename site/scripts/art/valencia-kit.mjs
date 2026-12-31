// Tools shared by Valencia's old stone landmarks: walls with openings on a mapped plan, battlements, low domes, and saving.
// Plans are [along, left] meters in each landmark's own frame, and go counterclockwise seen from above.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { bow, grow, lift, masonry, sides } from "./masonry.mjs";

const { PI, cos, sin, max, round, sqrt } = Math;
export const STONE = "ashlar #c9b392", TRIM = "stone #d6c3a0", BASE = "ashlar #b8a382", DARK = "paint #3a342c", PANE = "glass #414a4c", TILE = "tile #b98a6c", FLAT = "stone #bfa78c", BLUE = "tile #3f6793", WOOD = "paint #5a4331", BRONZE = "metal #6d5f43", IRON = "metal #3a3937";

const area = (p) => p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * y; }, 0);
/** A plan from "along,left along,left ...", in either direction. */
export const plan = (text) => { const p = text.trim().split(/\s+/).map((q) => q.split(",").map(Number)); return area(p) > 0 ? p : p.reverse(); };
export const ring = (x, y, r, n = 8, turn = 0) => Array.from({ length: n }, (_, i) => { const a = (turn * PI) / 180 + (i * 2 * PI) / n; return [x + r * cos(a), y + r * sin(a)]; });
export const facing = (p, a, l) => sides(p).reduce((best, f) => (f.out[0] * a + f.out[1] * l > best.out[0] * a + best.out[1] * l ? f : best));

export function kit() {
  const k = masonry(), { s } = k, inside = s.bar;
  // tools.mjs draws a bar with its surfaces facing in, which looks black on a pale wall. This turns them out.
  s.bar = (m, ...o) => { const from = s.sets.get(m)?.length ?? 0; inside(m, ...o); const p = s.sets.get(m); for (let i = from; i < p.length; i += 9) for (let j = 3; j < 6; j++) [p[i + j], p[i + j + 3]] = [p[i + j + 3], p[i + j]]; };
  Object.assign(k, {
    /** An opening `wide` and `tall` over a sill at `y`. With `rise` it has an arch, pointed when the rise is more than half the width. */
    hole(u, y, wide, tall, { rise = 0, deep = 0.45, fill = PANE, side = TRIM, bars = 0, open = false, sill = !open } = {}) {
      return { u0: u - wide / 2, u1: u + wide / 2, y0: y, y1: y + tall, arch: rise > 0, rise, deep, side, open: !sill, wide, tall, fill: open ? undefined : (h, e) => {
        k.pane(fill, k.now, h.u0, h.u1, h.y0, h.y1, e);
        for (let i = 1; i <= bars; i++) { const at = h.u0 + (wide * i) / (bars + 1); k.block(side, k.now, at - 0.07, at + 0.07, h.y0, h.y1 - rise * 0.35, e, e + 0.16); }
      } };
    },
    face(m, f, y0, y1, holes = [], d = 0) { k.now = f; k.wall(m, f, -f.long / 2, f.long / 2, y0, y1, d, holes); },
    /** A block on a plan. `holes(f, i)` gives the openings of each side. */
    body(m, p, y0, y1, { holes, top = FLAT, ledge = 0 } = {}) {
      sides(p).forEach((f, i) => k.face(m, f, y0, y1, holes?.(f, i) ?? []));
      if (top) k.lid(top, p, y1);
      if (ledge) k.ledge(TRIM, p, [[0, y1 - 0.5], [ledge, y1 - 0.3], [ledge, y1 - 0.05], [0, y1]]);
    },
    string(p, y, out = 0.18, high = 0.35, m = TRIM) { k.ledge(m, p, [[0, y - high * 0.6], [out, y - high * 0.2], [out, y + high * 0.3], [0, y + high * 0.6]]); },
    /** A low wall with merlons along its sides. */
    crown(p, y, { low = 0.9, high = 1.1, wide = 1.1, pitch = 1.9, thick = 0.5, point = 0, m = STONE, skip = () => false } = {}) {
      sides(p).forEach((f, i) => {
        if (skip(f, i)) return;
        const h = f.long / 2, n = max(1, round(f.long / pitch)), step = f.long / n;
        k.block(m, f, -h, h, y, y + low, -thick, 0);
        if (f.long > wide) for (let j = 0; j < n; j++) {
          const u = -h + step * (j + 0.5), a = u - wide / 2, b = u + wide / 2, z = y + low + high;
          k.block(m, f, a, b, y + low, z, -thick, 0);
          if (point) { const c = f.at(u, z + point, -thick / 2), q = [f.at(a, z, 0), f.at(b, z, 0), f.at(b, z, -thick), f.at(a, z, -thick)]; q.forEach((v, t) => s.tri(TRIM, v, q[(t + 1) % 4], c)); }
        }
      });
    },
    /** Corbels that carry a gallery standing out from a wall. */
    corbels(p, y0, y1, out, pitch = 1) { for (const f of sides(p)) if (f.long > 1) k.row(TRIM, f, -f.long / 2, f.long / 2, pitch, pitch * 0.42, y0, y1, 0, out); },
    dome(m, x, y, r, z, high, n = 24) { const R = (r * r + high * high) / (2 * high); k.turned(m, x, y, Array.from({ length: 8 }, (_, i) => { const h = (high * i) / 7, d = R - high + h; return [sqrt(max(0, R * R - d * d)), z + h]; }), n); },
    /** Triangles that meet in one point over a plan. */
    cone(m, p, y0, y1, at) { const c = at ?? p.reduce((t, q) => [t[0] + q[0] / p.length, t[1] + q[1] / p.length], [0, 0]), l = lift(p, y0), top = lift([c], y1)[0]; l.forEach((q, i) => s.tri(m, q, l[(i + 1) % l.length], top)); },
    /** A gable roof between two ends, `half` as wide to each side. */
    gable(m, a, b, half, y0, y1, wall) {
      const f = sides([a, b])[0], h = f.long / 2, A = f.at(-h, y0, half), B = f.at(h, y0, half), C = f.at(h, y1, 0), D = f.at(-h, y1, 0), E = f.at(h, y0, -half), F = f.at(-h, y0, -half);
      s.quad(m, A, B, C, D); s.quad(m, E, F, D, C); if (wall) { s.tri(wall, B, E, C); s.tri(wall, F, A, D); }
    },
    /** An arched doorway in several steps, each smaller and deeper. The first step is the opening to cut in the wall. */
    portal(u, y, wide, tall, rise, { steps = 3, step = 0.45, fill = WOOD } = {}) {
      return { ...k.hole(u, y, wide, tall, { rise, deep: step }), fill: (h, e) => {
        const f = k.now;
        for (let i = 1; i <= steps; i++) {
          const w = wide - i * step * 2, t = tall - i * step, r = rise * (w / wide), last = i === steps, o = h.u0, q = h.u1;
          k.wall(i % 2 ? TRIM : STONE, f, o, q, y, h.y1, e - (i - 1) * step, [{ u0: u - w / 2, u1: u + w / 2, y0: y, y1: y + t, arch: true, rise: r, deep: step, side: TRIM, open: true, fill: last ? (g, d) => k.pane(fill, f, g.u0, g.u1, g.y0, g.y1, d) : undefined }]);
        }
      } };
    },
    /** A round window: a dark disc, a rim and spokes. */
    rose(f, u, y, r, spokes = 12) {
      const n = 32, at = (q, i, d) => { const a = (i / n) * 2 * PI; return f.at(u + q * cos(a), y + q * sin(a), d); };
      for (let i = 0; i < n; i++) s.tri(PANE, f.at(u, y, 0.05), at(r, i, 0.05), at(r, i + 1, 0.05));
      k.hoop(TRIM, f, [u, y], [[r + 0.45, 0], [r + 0.35, 0.3], [r, 0.3], [r - 0.12, 0.06]], n);
      if (spokes) { k.hoop(TRIM, f, [u, y], [[r * 0.3, 0.06], [r * 0.28, 0.2], [r * 0.2, 0.2], [r * 0.18, 0.06]], n); for (let i = 0; i < spokes; i++) { const a = (i / spokes) * 2 * PI; s.bar(TRIM, f.at(u + r * 0.26 * cos(a), y + r * 0.26 * sin(a), 0.12), f.at(u + r * cos(a), y + r * sin(a), 0.12), 0.13, 0.13); } }
    },
    /** A line of `n` openings on a side, evenly spread. */
    line(f, n, make, pad = 0) { const long = f.long - pad * 2; return Array.from({ length: n }, (_, i) => make(-long / 2 + (long * (i + 0.5)) / n, i)); },
  });
  return k;
}

/** From a landmark's own frame to the map. */
export const spot = ([lat, lon], degrees) => ([x, y]) => { const a = (degrees * PI) / 180, e = x * cos(a) - y * sin(a), n = x * sin(a) + y * cos(a); return [lat + n / 111320, lon + e / (111320 * cos((lat * PI) / 180))].map((v) => round(v * 1e6) / 1e6); };

/** Lets the feet of the walls reach `down` meters below the ground, so none hangs in the air where the ground falls away from the middle of the plan. */
function deepen(s, down) {
  for (const p of s.sets.values()) for (let i = 0; i < p.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((q) => p.slice(i + q, i + q + 3)), u = b.map((v, q) => v - a[q]), w = c.map((v, q) => v - a[q]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.abs(n[1]) < 0.05 * Math.hypot(...n)) for (const q of [1, 4, 7]) if (p[i + q] < 0.03) p[i + q] = Math.min(p[i + q], -down);
  }
}

/** Puts the landmark in the place's folder. With GLB=/some/folder it only saves the model there. */
export async function finish(k, degrees, { deep, ...o }) {
  if (deep) deepen(k.s, deep);
  k.turn(degrees);
  const name = `valencia-${o.id}.glb`, tmp = process.env.GLB ? undefined : mkdtempSync(join(tmpdir(), "valencia-")), file = join(process.env.GLB ?? tmp, name);
  writeFileSync(file, k.save());
  if (!tmp) { console.log(file); return; }
  try {
    await addLandmark(process.argv[2] ?? "places/es/valencia", file, { by: "gdilla", source: `https://www.openstreetmap.org/way/${o.building.slice(1)}`, license: "ODbL-1.0", credit: "OpenStreetMap contributors", ...o }, console.log);
  } finally { rmSync(tmp, { recursive: true }); }
}
export { bow, grow, lift, sides };

// What the drawings of Mission Santa Barbara and the County Courthouse share: white walls with real openings, and tile roofs that follow the laser scan.
// A plan is in meters along the building: u to the right as seen from the street, v away from the street. Heights are in meters above each building's own zero.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { bow, box, sides } from "./masonry.mjs";
import { folder, groundAt } from "./santa-barbara-kit.mjs";

const { PI, cos, sin, hypot, max, round } = Math;
export const TILE = "slate #a05f49", WHITE = "paint #f2ede3", WOOD = "paint #5b4433", GLASS = "glass #39474a", IRON = "metal #2f3231";

export function stucco(k) {
  const { s } = k, at = (u, v, y) => [u, y, -v];
  const o = {
    at,
    /** A tile roof with thickness, from its line across: [spot, height] from low to high spots. It runs from a0 to a1 along `axis`. */
    ridge(axis, a0, a1, line, { mat = TILE, under = WOOD, thick = 0.2 } = {}) {
      const p = (a, [b, y], down = 0) => (axis === "u" ? at(a, b, y - down) : at(b, a, y - down)), flip = axis === "v";
      const q = (m, a, b, c, d) => (flip ? s.quad(m, d, c, b, a) : s.quad(m, a, b, c, d));
      for (let i = 0; i + 1 < line.length; i++) {
        const [x, y] = [line[i], line[i + 1]];
        q(mat, p(a0, x), p(a1, x), p(a1, y), p(a0, y));
        q(under, p(a0, y, thick), p(a1, y, thick), p(a1, x, thick), p(a0, x, thick));
        q(mat, p(a1, x, thick), p(a1, y, thick), p(a1, y), p(a1, x));
        q(mat, p(a0, y, thick), p(a0, x, thick), p(a0, x), p(a0, y));
      }
      const [x, y] = [line[0], line.at(-1)];
      q(mat, p(a0, x, thick), p(a1, x, thick), p(a1, x), p(a0, x));
      q(mat, p(a1, y, thick), p(a0, y, thick), p(a0, y), p(a1, y));
      for (let i = 1; i + 1 < line.length; i++) if (line[i][1] > line[i - 1][1] && line[i][1] > line[i + 1][1]) s.bar(mat, p(a0, line[i]), p(a1, line[i]), 0.3, 0.16);
    },
    /** A roof that also slopes at its ends. `hips` are how far the ridge stops from each end. */
    hipped([u0, u1, v0, v1], eave, top, axis, [h0, h1], { mat = TILE, under = WOOD, thick = 0.2, at: mid } = {}) {
      const c = mid ?? (axis === "u" ? (v0 + v1) / 2 : (u0 + u1) / 2), r0 = axis === "u" ? at(u0 + h0, c, top) : at(c, v0 + h0, top), r1 = axis === "u" ? at(u1 - h1, c, top) : at(c, v1 - h1, top);
      const e = [at(u0, v0, eave), at(u1, v0, eave), at(u1, v1, eave), at(u0, v1, eave)], low = e.map(([x, y, z]) => [x, y - thick, z]);
      if (axis === "u") { s.quad(mat, e[0], e[1], r1, r0); s.tri(mat, e[1], e[2], r1); s.quad(mat, e[2], e[3], r0, r1); s.tri(mat, e[3], e[0], r0); }
      else { s.tri(mat, e[0], e[1], r0); s.quad(mat, e[1], e[2], r1, r0); s.tri(mat, e[2], e[3], r1); s.quad(mat, e[3], e[0], r0, r1); }
      e.forEach((p, i) => { const n = (i + 1) % 4; s.quad(mat, low[i], low[n], e[n], p); });
      s.quad(under, ...[...low].reverse());
      const near = axis === "u" ? [r0, r1, r1, r0] : [r0, r0, r1, r1];
      e.forEach((p, i) => s.bar(mat, p, near[i], 0.28, 0.14));
      if (hypot(r0[0] - r1[0], r0[2] - r1[2]) > 0.3) s.bar(mat, r0, r1, 0.3, 0.16);
    },
    /** Rafter ends under an eave, along one side of a plan. */
    rafters(f, y, reach = 0.55, pitch = 0.95, mat = WOOD, deep = 0.2) { if (k.fine) k.row(mat, f, -f.long / 2, f.long / 2, pitch, 0.16, y - deep, y, 0, reach); },
    /** Four walls. `holes` lists openings for the front, right, back and left, each at its own u or v on the plan. `line` closes a gable under a roof line. */
    walls([u0, u1, v0, v1], y0, y1, holes = {}, mat = WHITE) {
      const mid = [(u0 + u1) / 2, (v0 + v1) / 2], made = sides(box(u0, u1, v0, v1)), names = ["front", "right", "back", "left"], out = {};
      made.forEach((f, i) => {
        const name = names[i], shift = (h) => { const c = i === 0 ? h.c - mid[0] : i === 1 ? h.c - mid[1] : i === 2 ? mid[0] - h.c : mid[1] - h.c; return o.hole(f, c, h); };
        out[name] = f;
        if (holes[name] !== null) k.wall(mat, f, -f.long / 2, f.long / 2, y0, y1, 0, (holes[name] ?? []).map(shift));
      });
      return out;
    },
    /** One opening: middle c, sill y, width w, height h. `rise` is the arch in its head, `shut` the color of open shutters, `iron` a grille and `open` a way through. */
    hole(f, c, { y, w, h, rise = 0, deep = 0.28, shut, iron, open, trim, sash = "paint #3f6d70", pane = GLASS, bars = w > 0.8, sill = true, side = WHITE, surround }) {
      const a = c - w / 2, b = c + w / 2, head = y + h - rise, arc = (i, e = 0) => { const [p, q] = bow(w / 2 + e, rise + e, i / 10); return [c + p, head + q]; };
      return { u0: a, u1: b, y0: y, y1: y + h, deep, arch: Boolean(rise), rise, open, side, fill(_, d) {
        if (!open) {
          k.pane(pane, f, a, b, y, head, d);
          if (rise) for (let i = 0; i < 10; i++) s.tri(pane, f.at(c, head, d), f.at(...arc(i + 1), d), f.at(...arc(i), d));
          if (bars && sash && k.fine) { k.pane(sash, f, c - 0.04, c + 0.04, y, y + h - 0.02, d + 0.02); for (let t = y + 0.7; t < head - 0.2; t += 0.75) k.pane(sash, f, a, b, t, t + 0.05, d + 0.02); }
          if (sash && k.fine) for (const [p, q] of [[a, a + 0.07], [b - 0.07, b]]) k.pane(sash, f, p, q, y, head, d + 0.03);
        }
        if (!k.fine) return;
        if (sill && !open && w > 0.6) k.block(trim ?? WHITE, f, a - 0.1, b + 0.1, y - 0.14, y, 0, 0.12);
        if (shut) for (const [p, q] of [[a - w * 0.52, a], [b, b + w * 0.52]]) k.block(shut, f, p, q, y, y + h, 0, 0.06);
        if (surround) { k.block(trim, f, a - surround, a, y, head, 0, 0.12); k.block(trim, f, b, b + surround, y, head, 0, 0.12); if (rise) for (let i = 0; i < 10; i++) { const [p, q, r, t] = [arc(i), arc(i + 1), arc(i + 1, surround), arc(i, surround)]; s.quad(trim, f.at(...p, 0.12), f.at(...q, 0.12), f.at(...r, 0.12), f.at(...t, 0.12)); s.quad(trim, f.at(...t, 0.12), f.at(...r, 0.12), f.at(...r, 0), f.at(...t, 0)); } else k.block(trim, f, a - surround, b + surround, head, head + surround, 0, 0.12); }
        if (iron) { for (let p = a - 0.1; p <= b + 0.11; p += (w + 0.2) / round((w + 0.2) / 0.24)) s.bar(IRON, f.at(p, y - 0.1, 0.2), f.at(p, y + h + 0.1, 0.2), 0.03); for (const t of [y - 0.1, y + h / 2, y + h + 0.1]) s.bar(IRON, f.at(a - 0.1, t, 0.2), f.at(b + 0.1, t, 0.2), 0.035); }
      } };
    },
    /** The part of a wall above its even top: [spot along the side, height] corners, counterclockwise from outside. */
    crest(f, points, mat = WHITE, thick = 0.4) { k.slab(mat, f, points, -thick, 0); },
    /** An iron rail along a side. */
    rail(f, u0, u1, y, tall = 1, d = 0) {
      s.bar(IRON, f.at(u0, y + tall, d), f.at(u1, y + tall, d), 0.06);
      s.bar(IRON, f.at(u0, y + 0.1, d), f.at(u1, y + 0.1, d), 0.04);
      const n = max(1, round((u1 - u0) / (k.fine ? 0.22 : 0.8)));
      for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; s.bar(IRON, f.at(u, y, d), f.at(u, y + tall, d), 0.028); }
    },
    /** A flat round plate on a side. */
    disc(m, f, [u, y], r, d, n = 24) { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; s.tri(m, f.at(u, y, d), f.at(u + r * cos(a), y + r * sin(a), d), f.at(u + r * cos(b), y + r * sin(b), d)); } },
    /** Stone around an arch, with stepped outer edges: `steps` lists [half width, top] from the bottom up, with another half width for the right side if it differs. */
    stepped(m, f, c, r, spring, rise, y0, steps, d) {
      const inner = (y) => (y <= spring ? r : y >= spring + rise ? 0 : r * Math.sqrt(max(0, 1 - ((y - spring) / rise) ** 2)));
      let low = y0;
      for (const [left, top, right = left] of steps) {
        const n = max(1, Math.ceil((top - low) / 0.25));
        for (const side of [-1, 1]) {
          const half = side < 0 ? left : right, cut = Array.from({ length: n + 1 }, (_, i) => { const y = low + ((top - low) * i) / n; return [c + side * inner(y), y]; }), edge = [[c + side * half, low], [c + side * half, top]];
          const ring = side > 0 ? [edge[0], edge[1], ...cut.reverse()] : [edge[1], edge[0], ...cut];
          k.slab(m, f, ring.filter((p, i, l) => { const q = l.at(i - 1); return hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; }), 0, d);
        }
        low = top;
      }
    },
    /** A plain standing figure, without any likeness. */
    figure(m, u, v, y, tall) { k.turned(m, u, v, [[0.2 * tall, y], [0.17 * tall, y + 0.45 * tall], [0.19 * tall, y + 0.72 * tall], [0.07 * tall, y + 0.83 * tall], [0.1 * tall, y + 0.9 * tall], [0.09 * tall, y + 0.96 * tall], [0.01, y + tall]], 10); },
  };
  return o;
}

/** Puts a landmark on the map, or with GLB=folder only saves its two drawings there. `draw(fine)` returns the masonry, and `zero` is the height above the sea of its own zero. */
export async function put(id, at, zero, draw, o) {
  const save = (fine, ground) => { const k = draw(fine); k.lower(ground - zero); return k.save(); };
  if (process.env.GLB) { for (const [name, fine] of [["near", true], ["far", false]]) { const file = save(fine, zero); writeFileSync(join(process.env.GLB, `${id}-${name}.glb`), file); console.log(id, name, `${round(file.length / 1024)} KB`); } return; }
  const tmp = mkdtempSync(join(tmpdir(), "santa-barbara-")), ground = groundAt(at), near = join(tmp, "near.glb"), far = join(tmp, "far.glb");
  try {
    writeFileSync(near, save(true, ground)); writeFileSync(far, save(false, ground));
    await addLandmark(folder, near, { id, at, by: "gdilla", license: "ODbL-1.0", credit: "© OpenStreetMap contributors", plain: far, terrainFit: true, ...o }, console.log);
  } finally { rmSync(tmp, { recursive: true }); }
}

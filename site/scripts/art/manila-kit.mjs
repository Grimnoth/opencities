// What Manila's landmarks share: arches, statues, rows of windows and the last step that puts a model on the map.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { bow } from "./masonry.mjs";

export function kit(k) {
  const { s } = k, q = {
    /** An opening for k.wall, round or pointed at the top when `rise` is given, with a pane behind it and an optional frame. */
    hole(f, u, y, wide, tall, { fill, side, trim, deep = 0.4, rise = 0, bars = 0, open = false, d: face = 0, ring = 0.2 } = {}) {
      const r = wide / 2, a = u - r, b = u + r;
      return { u0: a, u1: b, y0: y, y1: y + tall, deep, arch: rise > 0, rise: rise || undefined, side, open, fill(h, d) {
        const head = h.y1 - rise, n = 8, at = (i, e, out) => { const [p, z] = rise ? bow(r + e, rise + e, i / n) : [-(r + e) + (2 * (r + e) * i) / n, e]; return f.at(u + p, head + z, out); };
        if (trim) {
          for (let i = 0; i < n; i++) s.quad(trim, at(i, 0, face + 0.08), at(i + 1, 0, face + 0.08), at(i + 1, ring, face + 0.08), at(i, ring, face + 0.08));
          for (const [p, z] of [[a - ring, a], [b, b + ring]]) k.block(trim, f, p, z, y, head, face, face + 0.08);
        }
        if (!fill) return;
        k.pane(fill, f, a, b, y, head, d);
        if (rise) for (let i = 0; i < n; i++) s.tri(fill, f.at(u, head, d), at(i + 1, 0, d), at(i, 0, d));
        for (let i = 1; i <= bars; i++) { const x = a + (i * wide) / (bars + 1); k.pane(trim ?? side, f, x - 0.05, x + 0.05, y, head + rise * 0.6, d + 0.03); }
      } };
    },
    /** Round arches one inside the other, each set back. `r` lists their half widths from the outside in, and `last` draws what is at the back. */
    portal(m, f, u, y0, spring, r, step, last, d = 0) {
      const [now, ...more] = r;
      return { u0: u - now, u1: u + now, y0, y1: spring + now, deep: step, arch: true, open: true, fill(h, e) {
        if (more.length) k.wall(m, f, h.u0, h.u1, h.y0, h.y1, e, [q.portal(m, f, u, y0, spring, more, step, last, e)]); else last(h, e);
      } };
    },
    /** A standing figure, kept simple. `at` gives a point for [right, up, out]. */
    figure(m, x, n, y, tall, wide = 0.28) {
      const w = tall * wide;
      k.turned(m, x, n, [[w * 0.5, y], [w * 0.52, y + tall * 0.1], [w * 0.42, y + tall * 0.45], [w * 0.55, y + tall * 0.72], [w * 0.42, y + tall * 0.8], [w * 0.17, y + tall * 0.84], [w * 0.26, y + tall * 0.9], [w * 0.22, y + tall * 0.97], [0.02, y + tall]], 8);
    },
    cross(m, x, n, y, tall, thick, along = "n") { const h = y + tall * 0.68, a = tall * 0.3; s.bar(m, [x, y, -n], [x, y + tall, -n], thick); s.bar(m, along === "n" ? [x, h, -n - a] : [x - a, h, -n], along === "n" ? [x, h, -n + a] : [x + a, h, -n], thick); },
    /** A roof with two slopes over a box whose ridge runs along x or n. */
    gable(m, wall, [x0, x1, n0, n1], eave, ridge, axis = "x", over = 0.4) {
      const p = axis === "x" ? (a, v, y) => [a, y, -v] : (a, v, y) => [v, y, a], [a0, a1, v0, v1] = axis === "x" ? [x0, x1, n0, n1] : [-n1, -n0, x0, x1], c = (v0 + v1) / 2, drop = (over * (ridge - eave)) / (c - v0);
      s.quad(m, p(a0 - over, v0 - over, eave - drop), p(a1 + over, v0 - over, eave - drop), p(a1 + over, c, ridge), p(a0 - over, c, ridge));
      s.quad(m, p(a1 + over, v1 + over, eave - drop), p(a0 - over, v1 + over, eave - drop), p(a0 - over, c, ridge), p(a1 + over, c, ridge));
      s.tri(wall, p(a1, v0, eave), p(a1, v1, eave), p(a1, c, ridge - 0.05)); s.tri(wall, p(a0, v1, eave), p(a0, v0, eave), p(a0, c, ridge - 0.05));
    },
  };
  return q;
}

/** Saves the model for a look with GLB=/folder, or puts it on the map of the folder that was given. */
export async function place(k, o) {
  const [folder] = process.argv.slice(2), file = `${o.id}.glb`;
  if (process.env.GLB) return writeFileSync(join(process.env.GLB, file), k.save());
  if (!folder) throw new Error("Give a place folder, or GLB=/folder to save only the .glb.");
  const tmp = mkdtempSync(join(tmpdir(), "manila-"));
  try { writeFileSync(join(tmp, file), k.save()); await addLandmark(folder, join(tmp, file), { by: "gdilla", license: "ODbL-1.0", credit: "OpenStreetMap contributors", ...o }, console.log); }
  finally { rmSync(tmp, { recursive: true }); }
}

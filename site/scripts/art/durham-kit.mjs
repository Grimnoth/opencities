// What Durham's stone buildings share: their colors, round and pointed windows, arcades, battlements and roofs, and the last step that puts a model on the map.
// Plans are [east, north] corners in meters, counterclockwise seen from above. A side comes from `sides`, and `u` runs to the right along it, seen from outside.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { gothic, sides } from "./gothic.mjs";
import { box, grow, lift } from "./masonry.mjs";

const { max, round } = Math;
/** Durham's sandstone runs from honey to nearly black. The colors are read from open photos and evened out. */
export const STONE = "ashlar #a0855d", DARK = "ashlar #806c51", FRESH = "ashlar #b2976e", TRIM = "stone #ae9770", BACK = "stone #806c4d";
export const SLATE = "slate #6a6e6d", LEAD = "lead #949b9d", GLASS = "glass #39434b", BLACK = "paint #2b2824", DOOR = "paint #4b3727";
export { box, grow, lift, sides };
/** Flat walls that face one way. Along them `u` is -east on a north wall, east on a south one, north on an east one and -north on a west one. */
export const North = (n) => ({ at: (u, y, d = 0) => [-u, y, -(n + d)] }), South = (n) => ({ at: (u, y, d = 0) => [u, y, -(n - d)] }), East = (e) => ({ at: (u, y, d = 0) => [e + d, y, -u] }), West = (e) => ({ at: (u, y, d = 0) => [e - d, y, u] });

export function stonework() {
  const g = gothic(), { s } = g;
  const k = {
    ...g,
    /** A block that is also seen from behind, such as one on a parapet. */
    solid(m, f, u0, u1, y0, y1, d0, d1) { g.block(m, f, u0, u1, y0, y1, d0, d1); s.quad(m, f.at(u1, y0, d0), f.at(u0, y0, d0), f.at(u0, y1, d0), f.at(u1, y1, d0)); },
    /** A straight stone from one point to another, with a square section. */
    bar(m, a, b, w, h = w) { const from = s.sets.get(m)?.length ?? 0; s.bar(m, a, b, w, h); const p = s.sets.get(m); for (let i = from; i < p.length; i += 9) for (let j = 0; j < 3; j++) [p[i + 3 + j], p[i + 6 + j]] = [p[i + 6 + j], p[i + 3 + j]]; },
    /** A gable or another flat shape with a thickness, seen from both sides. */
    gable(m, f, points, d0, d1) { g.slab(m, f, points, d0, d1); const c = points[0]; for (let i = 1; i + 1 < points.length; i++) s.tri(m, f.at(...c, d0), f.at(...points[i + 1], d0), f.at(...points[i], d0)); },
    /** A wall with openings from the lists below. Each may draw more on the wall's face. */
    wall(m, f, u0, u1, y0, y1, d = 0, list = []) { g.wall(m, f, u0, u1, y0, y1, d, list.flat()); for (const h of list.flat()) h.trim?.(d); },
    /** A round-headed window or doorway under a raised arch. */
    norman(f, u, w, y0, y1, { deep = 0.45, mould = 0.28, fill = GLASS, bar = true } = {}) {
      return { u0: u - w / 2, u1: u + w / 2, y0, y1, deep, arch: true, rise: w / 2,
        fill: (_, e) => { g.face(fill, f, g.arched(u, w, y0, y1, w / 2, 8), e); if (bar && fill === GLASS && w > 0.9) { g.block(BLACK, f, u - 0.04, u + 0.04, y0, y1 - 0.05, e, e + 0.05); for (let y = y0 + 1.1; y < y1 - w / 2; y += 1.1) g.block(BLACK, f, u - w / 2, u + w / 2, y - 0.03, y + 0.03, e, e + 0.05); } },
        trim: (d) => mould && ring(f, u, y1 - w / 2, w / 2 + 0.02, w / 2 + mould, d + 0.12, d) };
    },
    /** A shallow round arch with nothing but wall behind it. */
    blind(f, u, w, y0, y1, { deep = 0.22, back = BACK, rise = w / 2, mould = 0 } = {}) {
      return { u0: u - w / 2, u1: u + w / 2, y0, y1, deep, arch: true, rise, fill: (_, e) => g.face(back, f, g.arched(u, w, y0, y1, rise, 8), e), trim: (d) => mould && ring(f, u, y1 - w / 2, w / 2 + 0.02, w / 2 + mould, d + 0.1, d) };
    },
    /** A row of `n` such arches with a slim column before each pier. `open` gives other fills by number, from the left. */
    arcade(f, u0, u1, y0, y1, n, { pier = 0.28, deep = 0.22, back = BACK, open = {}, pointed = false, column = true, slats = true, mould = 0 } = {}) {
      const step = (u1 - u0) / n, w = step - pier;
      return Array.from({ length: n }, (_, i) => {
        const u = u0 + step * (i + 0.5), dark = open[i], h = k.blind(f, u, w, y0, y1, { deep: dark ? 0.6 : deep, back: dark ?? back, rise: pointed ? w * 0.85 : w / 2 });
        return { ...h, trim: (d) => { if (column && i) g.block(TRIM, f, u - step / 2 - 0.07, u - step / 2 + 0.07, y0, y1 - (pointed ? w * 0.85 : w / 2), d, d + 0.1); if (mould) ring(f, u, y1 - (pointed ? w * 0.85 : w / 2), w / 2 + 0.02, w / 2 + mould, d + 0.1, d, pointed ? w * 0.85 : w / 2); if (dark === BLACK && slats) for (let y = y0 + 0.4; y < y1 - w * 0.6; y += 0.55) g.block(BACK, f, u - w / 2, u + w / 2, y - 0.05, y + 0.05, d - 0.6, d - 0.42); } };
      });
    },
    /** A pointed window with stone bars and tracery. */
    pointed(f, u, w, y0, y1, { rise = w * 0.8, lights = 3, cross = 0, deep = 0.55, thick = 0.16, mould = 0.25, glass = GLASS } = {}) {
      return { ...g.hole(f, { u, w, y0, y1, rise }, deep, (o, e) => { g.glazing(f, o, e, { glass, bar: TRIM, lights, cross, thick }); if (cross === 0 && y1 - y0 > 7) g.block(TRIM, f, u - w / 2, u + w / 2, y0 + (y1 - rise - y0) * 0.5 - 0.12, y0 + (y1 - rise - y0) * 0.5 + 0.12, e, e + 0.14); }),
        trim: (d) => mould && ring(f, u, y1 - rise, w / 2 + 0.02, w / 2 + mould, d + 0.12, d, rise) };
    },
    /** A square-headed window with stone bars. */
    window(f, u, w, y0, y1, { lights = 2, rows = 1, deep = 0.3, frame = 0.18, glass = GLASS, bar = TRIM, thick = 0.1 } = {}) {
      return { u0: u - w / 2, u1: u + w / 2, y0, y1, deep, fill: (_, e) => {
        g.pane(glass, f, u - w / 2, u + w / 2, y0, y1, e);
        for (let i = 1; i < lights; i++) g.block(bar, f, u - w / 2 + (w * i) / lights - thick / 2, u - w / 2 + (w * i) / lights + thick / 2, y0, y1, e, e + 0.1);
        for (let i = 1; i < rows; i++) g.block(bar, f, u - w / 2, u + w / 2, y0 + ((y1 - y0) * i) / rows - thick / 2, y0 + ((y1 - y0) * i) / rows + thick / 2, e, e + 0.1);
      }, trim: (d) => { if (!frame) return; const [a, b] = [u - w / 2 - frame, u + w / 2 + frame]; g.block(TRIM, f, a, b, y1, y1 + frame, d, d + 0.07); g.block(TRIM, f, a, b, y0 - frame, y0, d, d + 0.09); g.block(TRIM, f, a, u - w / 2, y0, y1, d, d + 0.05); g.block(TRIM, f, u + w / 2, b, y0, y1, d, d + 0.05); } };
    },
    ring: (f, u, y, r0, r1, d) => ring(f, u, y, r0, r1, d, 0),
    /** A string course along a side. */
    string(f, u0, u1, y, out = 0.18, high = 0.28, m = TRIM) { g.block(m, f, u0, u1, y - high / 2, y + high / 2, 0, out); },
    /** Battlements along one side: a low wall, and raised blocks on it. */
    battlement(m, f, u0, u1, y, { low = 0.7, high = 0.75, wide = 1.3, pitch = 2.3, thick = 0.4, cap = TRIM } = {}) {
      k.solid(m, f, u0, u1, y, y + low, -thick, 0.06);
      const n = max(1, round((u1 - u0) / pitch)), step = (u1 - u0) / n;
      for (let i = 0; i < n; i++) { const u = u0 + step * (i + 0.5), w = wide * (step / pitch); k.solid(m, f, u - w / 2, u + w / 2, y + low, y + low + high, -thick, 0.06); k.solid(cap, f, u - w / 2 - 0.07, u + w / 2 + 0.07, y + low + high, y + low + high + 0.12, -thick - 0.06, 0.14); }
    },
    /** A pitched roof from one spot to another along east (`x`) or north (`y`), with its gable walls. `ends` says which gables to draw. */
    roof(m, wall, axis, a0, a1, c, half, eave, ridge, { over = 0.3, ends = [1, 1], thick = 0.18 } = {}) {
      const P = axis === "x" ? (a, b, y) => [a, y, -(c + b)] : (a, b, y) => [c - b, y, -a], drop = ((ridge - eave) / half) * over;
      for (const e of [-1, 1]) {
        const low = (a) => P(a, e * (half + over), eave - drop), top = (a) => P(a, 0, ridge), under = (a) => P(a, e * (half + over), eave - drop - thick);
        if (e < 0) { s.quad(m, low(a0), low(a1), top(a1), top(a0)); s.quad(m, under(a0), under(a1), low(a1), low(a0)); } else { s.quad(m, low(a1), low(a0), top(a0), top(a1)); s.quad(m, under(a1), under(a0), low(a0), low(a1)); }
      }
      if (ends[0]) s.tri(wall, P(a0, half, eave), P(a0, -half, eave), P(a0, 0, ridge));
      if (ends[1]) s.tri(wall, P(a1, -half, eave), P(a1, half, eave), P(a1, 0, ridge));
    },
    /** A roof leaning against a taller wall: from the outer edge [spot, height] to the inner one. */
    lean(m, axis, a0, a1, [b0, y0], [b1, y1]) {
      const P = axis === "x" ? (a, b, y) => [a, y, -b] : (a, b, y) => [b, y, -a], q = [P(a0, b0, y0), P(a1, b0, y0), P(a1, b1, y1), P(a0, b1, y1)]; if ((b0 > b1) === (axis === "x")) q.reverse(); s.quad(m, ...q);
    },
    /** How many triangles there are, and how high they reach. */
    count() { let n = 0, high = -1e9; for (const p of s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); } return `${round(n)} triangles, ${high.toFixed(1)} m tall, ${s.sets.size} colors`; },
  };
  function ring(f, u, y, r0, r1, d, foot, rise = r0) {
    const n = 8, a = g.arched(u, r0 * 2, y - 0.01, y + rise, rise, n).slice(2).reverse(), b = g.arched(u, r1 * 2, y - 0.01, y + rise + r1 - r0, rise + r1 - r0, n).slice(2).reverse();
    for (let i = 0; i < n; i++) { s.quad(TRIM, f.at(...a[i], d), f.at(...a[i + 1], d), f.at(...b[i + 1], d), f.at(...b[i], d)); s.quad(TRIM, f.at(...b[i], d), f.at(...b[i + 1], d), f.at(...b[i + 1], foot), f.at(...b[i], foot)); }
  }
  return k;
}

/** Runs a script: with a place's folder it puts the model on that map, and with a file name it only writes the .glb. */
export async function put(glb, where, o) {
  if (where.endsWith(".glb")) return writeFileSync(where, glb);
  const dir = mkdtempSync(join(tmpdir(), "durham-")), file = join(dir, "model.glb");
  writeFileSync(file, glb);
  await addLandmark(where, file, { by: "jasoncartwright", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, National LIDAR Programme", ...o }, console.log);
  rmSync(dir, { recursive: true });
}

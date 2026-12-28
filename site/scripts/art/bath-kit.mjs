// Parts that Bath's Georgian buildings share, on top of london-kit.mjs: the honey-colored limestone, and long rows of houses with one front.
// The scripts named bath-*.mjs use it. Heights are meters above the sea, as in the Environment Agency's laser scan.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { M, landmark, mix, side } from "./london-kit.mjs";

export * from "./london-kit.mjs";

/** Bath stone, which is the color of honey, and the other surfaces. The far-away version keeps 18 colors, so use few. */
Object.assign(M, { stone: "stone #c9ab76", block: "ashlar #c8ab7a", trim: "stone #d2b685", dark: "stone #9c8661", slate: "slate #62676c", pot: "brick #b98a5e", door: "paint #2f3a3c", iron: "metal #2b2d2f", pave: "stone #aba08b" });

const place = process.argv[2] && process.argv[2] !== "--save" ? process.argv[2] : "places/gb/bath";
const read = (name) => JSON.parse(readFileSync(join(place, name), "utf8"));
/** How high the map's ground is above the sea at a spot, so a model stands at its real height although the map's ground is coarser. */
export function mapGround([lat, lon]) {
  const { hills } = read("scene.json"), [a, b] = read("place.json").center, k = 111320;
  return groundFrom(hills)([(lon - b) * k * Math.cos((a * Math.PI) / 180) * 2, (lat - a) * k * 2]) + hills.low;
}
export const bath = (draw, options) => landmark(draw, { turn: 0, zero: mapGround(options.at), ...options });
/** The place on Earth of a corner in a model's own meters, counted from `at` and turned by `turn` degrees. */
export const spotIn = ([lat, lon], turn, [u, v]) => { const a = (turn * Math.PI) / 180, k = 111320; return [lat + (u * Math.sin(a) + v * Math.cos(a)) / k, lon + (u * Math.cos(a) - v * Math.sin(a)) / (k * Math.cos((lat * Math.PI) / 180))].map((n) => Math.round(n * 1e6) / 1e6); };
/** Measured rows of houses, by name. */
export const rows = JSON.parse(readFileSync(new URL("./bath-rows.json", import.meta.url), "utf8"));

/** How high a roof stands `s` meters behind the front, from [distance, height] corners. */
const roofAt = (roof, s) => { const n = roof.findIndex(([d]) => d > s); if (n < 0) return roof.at(-1)[1]; if (!n) return roof[0][1]; const [a, b] = [roof[n - 1], roof[n]]; return mix(a[1], b[1], (s - a[0]) / (b[0] - a[0])); };

/** Everything behind the fronts of a row: roofs, walls between the houses, chimneys, and the backs. `gable` is where the plain walls at its two ends begin: true for the ground, false for none, or a height.
 * `points` are the corners between bays, with the street on the right. Each house runs from corner `a` to corner `b`, is `deep` meters deep and has a measured `roof`. `stacks` lists the chimneys on each wall as [from, to, top]. */
export function behind(d, { points, houses, stacks }, { foot, eave, dormers = 0.6, inset = 0.9, wall = M.stone, roof = M.slate, gable = true }) {
  const { k } = d, n = points.length;
  const inward = points.map((p, i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const at = (i, s) => [points[i][0] + inward[i][0] * s, points[i][1] + inward[i][1] * s];
  houses.forEach((h, nth) => {
    const line = [[inset, eave], ...h.roof.filter(([s]) => s > inset + 0.6), [h.deep, h.roof.at(-1)[1]]], wide = Math.hypot(points[h.b][0] - points[h.a][0], points[h.b][1] - points[h.a][1]);
    for (let i = h.a; i < h.b; i++) {
      for (let j = 0; j + 1 < line.length; j++) { const [s, z] = line[j], [t, y] = line[j + 1]; d.roof(roof, [...at(i, s), z], [...at(i + 1, s), z], [...at(i + 1, t), y], [...at(i, t), y]); }
      // The back, with a plain window in each bay on every floor.
      const f = side(at(i + 1, h.deep), at(i, h.deep)), top = line.at(-1)[1], floors = Math.max(1, Math.floor((top - foot - 2) / 3.4));
      const m = f.long / 2; k.wall(wall, f, 0, f.long, foot - 1.5, top, 0, f.long < 1.7 ? [] : Array.from({ length: floors }, (_, e) => d.hole(f, m, 1.05, foot + 1 + e * 3.4, foot + 2.9 + e * 3.4, { deep: 0.15, cols: 2, rows: 2 })));
    }
    // Dormers behind the parapet, where the front slope is high enough.
    const f = side(points[h.a], points[h.b]), count = Math.round((wide / 2.6) * dormers), rise = roofAt(line, 3.6) - eave, foot2 = roofAt(line, inset + 0.75) - 0.05;
    if (rise > 1.6) for (let i = 0; i < count; i++) d.dormer(f, (wide * (i + 0.5)) / count, 1.35, foot2, foot2 + 1.45, -inset - 0.75, -inset - 3.2, { m: M.lead, wall: M.slate, top: "flat", rows: 2 });
    // The walls that stand between this roof and its neighbors'.
    for (const [i, other] of [[h.a, houses[nth - 1]], [h.b, houses[nth + 1]]]) {
      if (other && other === houses[nth - 1]) continue;
      const deep = Math.max(h.deep, other?.deep ?? 0), g = side(at(i, 0), at(i, deep)), high = (s) => Math.max(s <= h.deep ? roofAt(line, s) : foot, other && s <= other.deep ? roofAt([[inset, eave], ...other.roof], s) : foot), steps = Math.ceil(deep), out = other ? 0.2 : 0.03;
      if (!other && !gable) continue;
      const from = gable === true ? foot - 1.5 : gable;
      const line2 = Array.from({ length: steps + 1 }, (_, j) => { const s = Math.max(inset, (deep * j) / steps); return [s, high(Math.min(s, deep - 0.01)) + (other ? 0.32 : 0.3)]; });
      for (let j = 0; j < steps; j++) { const [s, z] = line2[j], [t, y] = line2[j + 1]; if (t - s < 0.05) continue; const low = Math.min(z, y) - (other ? 2.6 : 0); k.slab(wall, g, [[s, other ? low : from], [t, other ? low : from], [t, y], [s, z]], -out, out); }
    }
  });
  stacks.forEach((list, w) => { const i = w < houses.length ? houses[w].a : houses.at(-1).b, g = side(at(i, 0), at(i, 10)); for (const [a, b, top] of list) stack(d, g, a, b, Math.min(top - 1.6, eave + 1), top); });
}

/** A chimney stack along a wall between two houses, with a row of pots. */
export function stack(d, g, a, b, z0, z1, { thick = 0.85, m = M.stone } = {}) {
  d.curb(m, g, a, b, z0, z1 - 0.2, -thick / 2, thick / 2); d.curb(M.trim, g, a - 0.1, b + 0.1, z1 - 0.2, z1, -thick / 2 - 0.1, thick / 2 + 0.1);
  const n = Math.max(2, Math.round((b - a) / 0.62)); for (let i = 0; i < n; i++) { const [u, v] = g.plan(mix(a, b, (i + 0.5) / n), 0); d.k.turned(M.pot, u, v, [[0.16, z1], [0.12, z1 + 0.62], [0.15, z1 + 0.68]], 6); }
}

/** Iron railings along a front, `out` meters before it. */
export function railings(d, f, a, b, z, { out = 2.6, h = 1.15, gap = 0.3 } = {}) {
  const { k } = d; for (let u = a + gap / 2; u < b; u += gap) k.block(M.iron, f, u - 0.018, u + 0.018, z, z + h, out - 0.018, out + 0.018); k.block(M.iron, f, a, b, z + h - 0.18, z + h - 0.13, out - 0.03, out + 0.03); d.curb(M.dark, f, a, b, z - 0.4, z + 0.12, out - 0.14, out + 0.14);
}

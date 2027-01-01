// Helpers for the old stone buildings of Trapani and Erice: flat walls with real openings, walls of rough field stones, corner stones, battlements and turned shapes.
// Every wall is seen from outside: x runs to the right from its left foot, y goes up, and z comes toward the viewer. Meters.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { METERS, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { glb, shape } from "./tools.mjs";

const { PI, cos, sin, hypot, max, floor, round } = Math;
export const DARK = "paint #2f2a24", IRON = "metal #3a3632";

export const area = (p) => p.reduce((t, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return t + x * b - a * y; }, 0) / 2, ccw = (p) => (area(p) < 0 ? [...p].reverse() : p), pairs = (p) => p.map((a, i) => [a, p[(i + 1) % p.length]]);
/** The outline of an opening with a round top, or a slightly pointed one. */
export const arch = (x, half, y0, crown, { n = 12, point = 0 } = {}) => [[x - half, y0], [x + half, y0], ...Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI; return [x + half * cos(a), crown - half - point + half * sin(a) + point * (1 - Math.abs(cos(a))) ]; })];
export const circle = (x, y, r, n = 28) => Array.from({ length: n }, (_, i) => [x + r * cos((i / n) * 2 * PI), y + r * sin((i / n) * 2 * PI)]);

/** The map's own ground around a landmark, in meters above the sea, by meters east and north of `home`. Run a landmark's script again whenever that ground changes. */
export function groundAt(home) {
  const read = (f) => JSON.parse(readFileSync(new URL(`../../../places/it/trapani/${f}`, import.meta.url), "utf8")), map = project(read("place.json").center), { hills } = read("scene.json"), up = groundFrom(hills), kx = METERS * cos((home[0] * PI) / 180);
  return (e, n) => up(map.to({ lat: home[0] + n / METERS, lon: home[1] + e / kx })) + (hills.low ?? 0);
}

/** Tools that draw into one new model. The same number always gives the same field stones. */
export function stones(seed = 7) {
  const s = shape(), at = (e, n, y) => [e, y, -n]; let r = seed;
  const random = () => ((r = (r * 48271) % 2147483647) / 2147483647);
  const k = {
    s, at, random,
    face([a, b], [c, d]) { const l = hypot(c - a, d - b), u = [(c - a) / l, (d - b) / l]; return { l, p: (x, y, z = 0) => at(a + u[0] * x + u[1] * z, b + u[1] * x - u[0] * z, y) }; },
    block(m, f, x0, x1, y0, y1, z0, z1) { s.skin(m, [y0, y1].map((y) => [f.p(x0, y, z1), f.p(x1, y, z1), f.p(x1, y, z0), f.p(x0, y, z0)]), { base: true }); },
    /** A flat sheet with holes in it. */
    sheet(m, f, out, holes = [], z = 0) { const o = ccw(out), h = holes.map((q) => ccw(q).reverse()), all = [o, ...h].flat(); for (const t of ShapeUtils.triangulateShape(o.map((q) => new Vector2(...q)), h.map((q) => q.map((w) => new Vector2(...w))))) { const q = t.map((i) => all[i]); s.tri(m, ...(area(q) < 0 ? q.reverse() : q).map(([x, y]) => f.p(x, y, z))); } },
    /** The sides of an opening, from z0 at the back to z1 at the front. */
    reveal(m, f, out, z0, z1, floorToo = true) { for (const [a, b] of pairs(ccw(out))) if (floorToo || a[1] !== b[1] || a[1] !== Math.min(...out.map((q) => q[1]))) s.quad(m, f.p(...b, z0), f.p(...a, z0), f.p(...a, z1), f.p(...b, z1)); },
    /** A flat shape with a thickness. */
    slab(m, f, out, z0, z1) { const o = ccw(out); k.sheet(m, f, o, [], z1); for (const [a, b] of pairs(o)) s.quad(m, f.p(...a, z0), f.p(...b, z0), f.p(...b, z1), f.p(...a, z1)); },
    /** A band along a line on a wall, `w` wide and `out` thick. A closed line ends where it begins. */
    band(m, f, line, w, out, z = 0) { const shut = hypot(line[0][0] - line.at(-1)[0], line[0][1] - line.at(-1)[1]) < 1e-6, n = line.length - 1, side = (i) => { const [a, b] = [line[i ? i - 1 : shut ? n - 1 : 0], line[i < n ? i + 1 : shut ? 1 : n]], l = hypot(b[0] - a[0], b[1] - a[1]); return [(-(b[1] - a[1]) / l) * w / 2, ((b[0] - a[0]) / l) * w / 2]; }; for (let i = 0; i < n; i++) { const [p, q] = [line[i], line[i + 1]], [u, v] = [side(i), side(i + 1)]; k.slab(Array.isArray(m) ? m[i % m.length] : m, f, [[p[0] - u[0], p[1] - u[1]], [q[0] - v[0], q[1] - v[1]], [q[0] + v[0], q[1] + v[1]], [p[0] + u[0], p[1] + u[1]]], z, z + out); } },
    lid(m, out, y) { const o = ccw(out), up = typeof y === "function" ? y : () => y; for (const t of ShapeUtils.triangulateShape(o.map((q) => new Vector2(...q)), [])) s.tri(m, ...t.map((i) => at(...o[i], up(...o[i])))); },
    prism(m, out, y0, y1, roof = m) { for (const [p, q] of pairs(ccw(out))) s.quad(m, at(...p, y0), at(...q, y0), at(...q, y1), at(...p, y1)); if (roof) k.lid(roof, out, y1); },
    /** Field stones of many sizes, lying a little proud of the mortar. `clear` says where none may lie. */
    rubble(tints, f, x0, x1, y0, y1, { each = 0.55, share = 0.6, clear = () => false, z = 0 } = {}) {
      const rows = floor((y1 - y0) / (each * 0.6)), cols = floor((x1 - x0) / each);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        if (random() > share) continue;
        const w = each * (0.45 + random() * 0.45), h = each * 0.6 * (0.45 + random() * 0.4), x = x0 + (i + 0.5 + (j % 2 ? 0.25 : -0.25) + (random() - 0.5) * 0.3) * ((x1 - x0) / cols), y = y0 + (j + 0.5 + (random() - 0.5) * 0.3) * ((y1 - y0) / rows);
        if (x - w / 2 < x0 || x + w / 2 > x1 || clear(x, y)) continue;
        const c = (a, b) => f.p(x + (a * w * (0.8 + random() * 0.3)) / 2, y + (b * h * (0.8 + random() * 0.3)) / 2, z + 0.035); s.quad(tints[floor(random() * tints.length)], c(-1, -1), c(1, -1), c(1, 1), c(-1, 1));
      }
    },
    /** Long and short dressed stones up a corner. `side` is 1 where the wall goes on to the right. */
    quoins(tints, f, x, side, y0, y1, { h = 0.42, long = 0.95, short = 0.6, out = 0.05 } = {}) { const n = max(1, round((y1 - y0) / h)); for (let i = 0; i < n; i++) { const w = (i % 2 ? long : short) * (0.92 + random() * 0.16), a = y0 + ((y1 - y0) * i) / n, b = y0 + ((y1 - y0) * (i + 1)) / n - 0.02; k.block(tints[floor(random() * tints.length)], f, side > 0 ? x - out : x - w, side > 0 ? x + w : x + out, a, b, -0.05, out); } },
    /** Upright blocks along a wall top, one at each end. `y` gives the height of the wall under a spot. */
    merlons(m, f, x0, x1, y, n, w, h, z0, z1, cap = m) { for (let i = 0; i < n; i++) { const x = x0 + w / 2 + ((x1 - x0 - w) * i) / (n - 1), b = typeof y === "function" ? y(x) : y; k.block(m, f, x - w / 2, x + w / 2, b - 0.3, b + h, z0, z1); if (cap !== m) k.block(cap, f, x - w / 2 - 0.02, x + w / 2 + 0.02, b + h, b + h + 0.06, z0 - 0.02, z1 + 0.02); } },
    /** A turned shape around a spot, from [height, radius] pairs. */
    turned(m, [e, n], list, sides = 16, from = 0) { s.skin(m, list.map(([y, q]) => Array.from({ length: sides }, (_, i) => { const a = ((i + from) / sides) * 2 * PI; return at(e + max(q, 0.01) * cos(a), n + max(q, 0.01) * sin(a), y); }))); },
    /** Saves the model, counted from the spot `from`. */
    save(file, hint, from = [0, 0]) { for (const p of s.sets.values()) for (let i = 0; i < p.length; i += 3) { p[i] -= from[0]; p[i + 2] += from[1]; }
       if (!file) throw new Error(`Say where to save the model, such as ${hint}`); mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, glb(s)); },
  };
  return k;
}

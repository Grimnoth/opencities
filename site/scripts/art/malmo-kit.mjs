// Tools shared by the scripts that draw Malmö: spots in meters east and north of the map's center, outlines of any shape, stepped gables, and saving with a very simple light shape.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape } from "../../../packages/opencities/src/builder/detail.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addLandmark, addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { plan } from "./plan.mjs";
import { farShape } from "./stockholm-kit.mjs";
import { glb } from "./tools.mjs";

export const folder = fileURLToPath(new URL("../../../places/se/malmo/", import.meta.url)), read = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
export const { from, to } = project(read("place.json").center), ground = groundFrom(read("scene.json").hills);
/** The sea, in the same heights as `ground`. */
export const SEA = 5.1;
const { hypot } = Math, twice = (r) => r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0);
export const left = (r) => (twice(r) < 0 ? [...r].reverse() : r);

/** Drawing around `o`, in meters from the map's center. Heights count from the ground at `o`. */
export function draw(o) {
  const half = (p) => [p[0] * 2, p[1] * 2], b = plan(half(o)), at = (p, z) => b.at(half(p), z), s = b.s;
  const d = {
    s, o, at, zero: ground(half(o)), high: (p) => ground(half(p)) - ground(half(o)),
    block: (m, r, z0, z1, cap) => b.block(m, r.map(half), z0, z1, cap),
    ridge: (m, wall, r, z0, z1, hip) => b.ridge(m, wall, r.map(half), z0, z1, hip),
    lathe: (m, c, list, n, turn) => b.lathe(m, half(c), list, n, turn),
    bar: (m, p, z0, q, z1, w) => b.bar(m, half(p), z0, half(q), z1, w),
    row: (m, p, q, ...more) => b.row(m, half(p), half(q), ...more),
    /** A flat top over an outline of any shape. */
    top(m, ring, z, holes = []) {
      const all = [ring, ...holes].flat(), v = (l) => l.map((p) => new THREE.Vector2(...p));
      for (const t of THREE.ShapeUtils.triangulateShape(v(ring), holes.map(v))) { let [a, c, e] = t.map((i) => all[i]); if ((c[0] - a[0]) * (e[1] - a[1]) < (c[1] - a[1]) * (e[0] - a[0])) [c, e] = [e, c]; s.tri(m, at(a, z), at(c, z), at(e, z)); }
    },
    sides(m, ring, z0, z1, inward = false) { const r = left(ring); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; const l = [at(p, z0), at(q, z0), at(q, z1), at(p, z1)]; s.quad(m, ...(inward ? l.reverse() : l)); }); },
    /** Upright walls and a flat top over an outline of any shape. */
    solid(m, ring, z0, z1, cap = m) { d.sides(m, ring, z0, z1); d.top(cap, ring, z1); },
    /** A single opening, `t` meters along the wall from p to q, which has its outside on the right. */
    hole(m, p, q, t, w, z0, z1, how = {}) { const long = hypot(q[0] - p[0], q[1] - p[1]), k = (x) => [p[0] + ((q[0] - p[0]) * x) / long, p[1] + ((q[1] - p[1]) * x) / long]; d.row(m, k(t - w), k(t + w), 1, w, z0, z1, how); },
    /** A flat piece on the wall from p to q: from t0 to t1 along it, `deep` meters thick. */
    slab(m, p, q, t0, t1, z0, z1, deep, back = 0.3) {
      const long = hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], n = [u[1], -u[0]], k = (t, e) => [p[0] + u[0] * t + n[0] * e, p[1] + u[1] * t + n[1] * e];
      d.block(m, [k(t0, -back), k(t0, deep), k(t1, deep), k(t1, -back)], z0, z1);
    },
    /** A stepped gable that stands on the wall from p to q, with arched niches. */
    steps(m, p, q, z0, z1, n, { thick = 0.9, niche, count = 5 } = {}) {
      const long = hypot(q[0] - p[0], q[1] - p[1]), h = (z1 - z0) / n; for (let i = 0; i < n; i++) { const w = (long * (n - i)) / n / 2; d.slab(m, p, q, long / 2 - w, long / 2 + w, z0 + i * h, z0 + (i + 1) * h, 0.12, thick); }
      if (niche) for (let i = 0; i < count; i++) { const t = (long * (i + 0.5)) / count, high = z0 + (1 - Math.abs(t - long / 2) / (long / 2)) * (z1 - z0) - h * 1.1; if (high > z0 + 1.3) { const u = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], e = [u[1] * 0.13, -u[0] * 0.13]; d.hole(niche, [p[0] + e[0], p[1] + e[1]], [q[0] + e[0], q[1] + e[1]], t, (long / count) * 0.5, z0 + 0.5, high, { arch: true }); } }
    },
    /** Saves the shape as a model, with a light shape of about `far` triangles for the view from far away. `simple` is a drawing around the same spot that serves as the light shape instead, for something so thin that nothing would be left. `gates` are ways through it: a width, a height above its ground and both ends, 1 m outside. */
    async save({ far, simple, gates, ...about }) {
      if (gates) about.gates = gates.map(([width, height, ...ends]) => ({ width, height: Math.round(height * 10) / 10, ends: ends.map((e) => { const p = from(half(e)); return [p.lat, p.lon].map((v) => Math.round(v * 1e6) / 1e6); }) }));
      const out = mkdtempSync(join(tmpdir(), "malmo-")), file = join(out, "model.glb"), data = glb(s), p = from(half(o));
      try { writeFileSync(file, data); await addLandmark(folder, file, { at: [p.lat, p.lon].map((v) => Math.round(v * 1e7) / 1e7), by: "jgerell", license: "ODbL-1.0", credit: "Landmark drawings for OpenCities, by jgerell", ...about }, () => {}); } finally { rmSync(out, { recursive: true }); }
      const light = await lightShape(simple ? (await readGlb(glb(simple.s))).soup : await farShape((await readGlb(data)).soup, far)), model = { ...read(`models/${about.id}.json`), ...light };
      saveModel(folder, model); writeFileSync(`${folder}scene.json`, JSON.stringify(addToScene(read("scene.json"), model, read("place.json").center)));
      console.log(`${about.name}: ${[...s.sets.values()].reduce((n, l) => n + l.length / 9, 0)} triangles up close, ${light.faces.reduce((n, f) => n + (f.length - 2) / 3, 0)} from far away.`);
    },
  };
  return d;
}
/** The viewer lets people stand 0.8 m outside a floor, so a floor is that much narrower than its planks on each side. It must be at least 2 m wide. */
const EDGE = 0.8;
/** One strip to walk on, `half` meters to each side of `line`. The line is spots in meters from the map's center, each with its height above the map's zero. */
export const floor = (half, line) => {
  const bend = line.filter(([, , z], i) => i === 0 || i === line.length - 1 || Math.abs(z - line[i - 1][2]) > 0.02 || Math.abs(z - line[i + 1][2]) > 0.02 || line[i].bend);
  return [Math.max(2, Math.round((half - EDGE) * 20) / 10), ...bend.flatMap(([x, y, z]) => [Math.round(x * 2), Math.round(y * 2), Math.round(z * 20) / 10])];
};
/** Strips that cover a deck of any shape at one height, except its `holes`. They run along the angle `turn` in degrees. */
export function floorsOver(ring, holes, z, turn = 0) {
  const { L } = axes([0, 0], turn), back = axes([0, 0], -turn).L, edges = [ring, ...holes].flatMap((r) => r.map((p, i) => [p, r[(i + 1) % r.length]]));
  const within = (r, [x, y]) => { let is = false; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) is = !is; }); return is; };
  const gap = ([x, y]) => Math.min(...edges.map(([[a, b], [c, d]]) => { const u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))); return hypot(a + u * t - x, b + v * t - y); }));
  const on = (p) => within(ring, p) && !holes.some((r) => within(r, p)) && gap(p) >= 0.9, spots = ring.map((p) => back(...p)), [x0, x1, y0, y1] = [0, 1].flatMap((k) => [Math.min(...spots.map((p) => p[k])), Math.max(...spots.map((p) => p[k]))]), out = [];
  for (let y = y0 + 1; y < y1; y += 1.5) { let from; for (let x = x0; x <= x1 + 0.5; x += 0.5) { const ok = x <= x1 && on(L(x, y)); if (ok && from === undefined) from = x; if (!ok && from !== undefined) { const end = Math.max(x - 0.5, from + 0.5); out.push(floor(1.8, [[...L(from, y), z], [...L(end, y), z]])); from = undefined; } } }
  return out;
}
/** Writes floors into the scene, in place of those that lie in the same area. `npm run new` leaves them out. */
export function saveFloors(floors) {
  const scene = read("scene.json"), box = (l) => [0, 1].flatMap((k) => { const v = l.flatMap((f) => f.slice(1).filter((_, i) => i % 3 === k)); return [Math.min(...v), Math.max(...v)]; }), [x0, x1, y0, y1] = box(floors);
  const others = (scene.floors ?? []).filter((f) => { const [a, b, c, d] = box([f]); return a < x0 - 2 || b > x1 + 2 || c < y0 - 2 || d > y1 + 2; });
  writeFileSync(`${folder}scene.json`, JSON.stringify({ ...scene, floors: [...others, ...floors] })); console.log(`${floors.length} floors to walk on.`);
}
/** A building's own axes: u along `angle` in degrees from east, and v to its left. */
export const axes = (o, angle) => { const a = (angle * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), L = (u, v) => [o[0] + u * c - v * n, o[1] + u * n + v * c]; return { L, rect: (u0, u1, v0, v1) => [L(u0, v0), L(u1, v0), L(u1, v1), L(u0, v1)] }; };
/** A number that is always the same for the same spot. */
export const chance = (x, y) => Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;

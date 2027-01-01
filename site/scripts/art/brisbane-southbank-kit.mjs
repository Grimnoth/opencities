// Local plans in metres. A positive angle turns the x axis north of east.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { glb, cross, plus, sub, unit, shape } from "./tools.mjs";
import { box as rectangle } from "./masonry.mjs";

// Queensland Heritage Register, CC BY 4.0. Specific record numbers accompany the plans.
export const register = "https://www.data.qld.gov.au/dataset/the-queensland-heritage-register";
export const folder = "places/au/brisbane";
export const read = (name) => JSON.parse(readFileSync(join(folder, name + ".json"), "utf8"));
export const osm = (id) => "https://www.openstreetmap.org/" + ({ w: "way", r: "relation", n: "node" })[id[0]] + "/" + id.slice(1);
export const photo = (file) => "https://commons.wikimedia.org/wiki/File:" + file;
const { PI, cos, sin, round, atan2, max, min } = Math;
export const rad = PI / 180, near = (v) => round(v * 100) / 100;
export function plan([lat, lon], angle = 0) {
  const east = 111320 * cos(lat * rad), c = cos(angle * rad), s = sin(angle * rad);
  const flat = ([x, n]) => [x * c - n * s, n * c + x * s];
  const spot = (p) => { const [x, n] = flat(p); return [lat + n / 111320, lon + x / east].map((v) => +v.toFixed(7)); };
  return { flat, spot };
}

export function building(id, name, at, angle = 0) {
  const { spot } = plan(at, angle), sections = [];
  function poly(ring, base, top, wall, roofColor = wall, windows = "none", more = {}) {
    sections.push({ outline: ring.map(spot), ...(base && { base: near(base) }), top: near(top), wall, roofColor, windows, ...more });
  }
  const box = (x0, x1, y0, y1, ...args) => poly(rectangle(x0, x1, y0, y1), ...args);
  // One plane with a height at each corner, or a close fit for a slightly twisted quad.
  function slope(points, base, wall, color = wall, windows = "none") {
    const [a, b, , d = points[2]] = points, u = b.map((v, i) => v - a[i]), v = d.map((v, i) => v - a[i]);
    const area = u[0] * v[1] - u[1] * v[0], gx = (u[2] * v[1] - v[2] * u[1]) / area, gy = (v[2] * u[0] - u[2] * v[0]) / area;
    const h = points.map((p) => p[2]), top = max(...h), rise = near(top - min(...h));
    const slopeToward = (round(atan2(-gx, -gy) / rad - angle) + 360) % 360;
    poly(points, base, top, wall, color, windows, rise > 0.02 ? { roof: "slope", roofHeight: rise, slopeToward } : {});
  }
  function save(notes, sources = [], height) {
    const data = { id, name, by: "jernejk", ...(height && { facts: { height: { ...height, checked: "2026-12-31" } } }),
      shapeSources: [osm(id), ...sources], notes, ...(sections.length && { sections }) };
    mkdirSync(join(folder, "buildings"), { recursive: true });
    writeFileSync(join(folder, "buildings", id + ".json"), JSON.stringify(data, null, 1).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, "[$1, $2]") + "\n");
    console.log(name, id, sections.length, "sections");
  }
  return { box, poly, slope, spot, save, sections };
}

// Only for ground and generic machinery. Recent buildings use sections.
export async function put(script, draw, options) {
  const dir = mkdtempSync(join(tmpdir(), "river-")), plain = join(dir, "plain.glb");
  try {
    // Long straight rails and trusses can keep one span per bar. The standard
    // five-metre subdivisions are for shading walls under ledges.
    const { soup, ...pictures } = await readGlb(glb(draw(false)));
    const { full, small, faces } = await packNear(soup, { ...pictures, long: 30 });
    writeFileSync(plain, glb(draw(true)));
    const source = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/" + script + ".mjs";
    await addLandmark(folder, plain, { by: "jernejk", license: "MIT", source, ...options });
    writeFileSync(join(folder, "near", options.id + ".bin"), full);
    writeFileSync(join(folder, "near", options.id + "-small.bin"), small);
    console.log(options.name, faces, "close-up triangles");
  } finally {
    rmSync(dir, { recursive: true });
  }
}

/** Sample the viewer's two triangles per grid cell, relative to the model's own foot. */
export function terrain(at) {
  const { center } = read("place"), { hills } = read("scene");
  const x = (at[1] - center[1]) * 111320 * cos(center[0] * rad), y = (at[0] - center[0]) * 111320;
  const foot = round(10 * groundFrom(hills)([2 * x, 2 * y])) / 10, height = groundFrom(hills, true);
  return (e, n) => height([2 * (x + e), 2 * (y + n)]) - foot;
}

/** Interpolate the mapped walk at even intervals, with a local normal to the left. */
export function track(points) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const length = lengths.at(-1);
  function xy(s) {
    s = max(0, min(length, s));
    const i = max(1, lengths.findIndex((d) => d >= s)), t = (s - lengths[i - 1]) / (lengths[i] - lengths[i - 1]);
    return points[i].map((v, j) => points[i - 1][j] * (1 - t) + v * t);
  }
  return { length, at(s, d = 0) {
    const [x, y] = xy(s), a = xy(s - 2), b = xy(s + 2), dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    return [x - d * dy / l, y + d * dx / l];
  } };
}

// Narrow rods in trusses and rails, with no end faces inside the joints.
export function structure() {
  const s = shape();
  s.bar = (m, a, b, width, height = width) => {
    const dir = unit(sub(b, a)), side = unit(cross(dir, Math.abs(dir[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0]));
    const up = cross(side, dir);
    const ring = (p) => [[-0.6, -0.41], [0, 0.69], [0.6, -0.41]].map(([w, h]) => plus(plus(p, side, width * w), up, height * h));
    s.skin(m, [ring(a), ring(b)], { cap: false });
  };
  return s;
}

// The Royal Łazienki park in Warsaw, drawn in code and put on the map: its ground, water, bridges, walls, benches, statues, the Amphitheatre and every mapped tree.
// Outlines come from OpenStreetMap (lazienki.json), and heights from GUGiK's open laser scan of 2025. The park's buildings are in places/pl/warsaw/buildings.
// Run with: node site/scripts/art/lazienki.mjs [names]. Paving follows the map's ground, so run it again after the ground changes.
import { readFileSync, writeFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { checkModel, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { lightShape, packNear, sheetOf, soup } from "../../../packages/opencities/src/builder/detail.mjs";
import { surfaceOf } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { masonry } from "./masonry.mjs";
import { ball, clamp, egg, join, mesh, mix, rod, step } from "./sculpt.mjs";

const { PI, cos, sin, hypot, max, min, floor, atan2, acos, abs } = Math;
const folder = new URL("../../../places/pl/warsaw/", import.meta.url).pathname, CENTER = [52.24, 21.011], KY = 111320, KX = KY * cos((CENTER[0] * PI) / 180);
const read = (f) => JSON.parse(readFileSync(f, "utf8")), D = read(new URL("lazienki.json", import.meta.url)), hills = read(`${folder}scene.json`).hills;
let seed = 11;
const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647, among = (list) => list[floor(chance() * list.length)];
const meters = (r) => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2] / 100, r[i * 2 + 1] / 100]);
/** Outlines on the ground are stored as changes from corner to corner. */
const unpacked = (r) => { const out = [...r]; for (let i = 2; i < out.length; i++) out[i] += out[i - 2]; return meters(out); };
const turning = (r) => r.reduce((n, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return n + x * b - a * y; }, 0) / 2;
const middle = (r) => [0, 1].map((k) => r.reduce((n, p) => n + p[k], 0) / r.length);
const inRing = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = [r[i], r[j]]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };

// The ground as the viewer draws it: two triangles in every cell, and in every finer square.
const { half, across } = hills, up = new Float32Array(hills.steps.length), cell = (2 * half) / (across - 1);
hills.steps.reduce((s, v, i) => { up[i] = (s + v) / 10; return s + v; }, 0);
const smooth = groundFrom(hills);
const viewed = groundOf(hills), ground = (x, y) => viewed(x, -y);

/** Which way the ground faces, blended across cells so that lawns and ponds show no seams. Takes [east, height, south]. */
function slope([x, , z]) { const e = (ground(x - cell, -z) - ground(x + cell, -z)) / (2 * cell), n = (ground(x, -z - cell) - ground(x, -z + cell)) / (2 * cell), l = hypot(e, 1, n); return [e / l, 1 / l, -n / l]; }

/** A model on its own spot. Everything is drawn in meters from the map's center, with heights above the ground at the spot. */
function model(spot) {
  const at = [CENTER[0] + spot[1] / KY, CENTER[1] + spot[0] / KX].map((v) => Math.round(v * 1e6) / 1e6), [x0, y0] = [(at[1] - CENTER[1]) * KX, (at[0] - CENTER[0]) * KY], foot = Math.round(10 * smooth([x0 * 2, y0 * 2])) / 10, k = masonry(), bodies = [];
  const m = {
    at, k, s: k.s,
    low: (x, y) => ground(x, y) - foot,
    /** A flat piece that already ends where the ground bends. Holes are allowed. */
    lay(name, rings, lift) {
      const all = rings.flat(), flat = rings.map((r) => r.map((p) => new Vector2(...p)));
      for (const t of ShapeUtils.triangulateShape(flat[0], flat.slice(1))) { const [a, b, c] = t.map((i) => all[i]), way = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (abs(way) > 1e-4) k.s.tri(name, ...(way > 0 ? [a, b, c] : [a, c, b]).map(([x, y]) => [x, m.low(x, y) + lift, -y])); }
    },
    /** A block over an outline. Heights are above the model's own zero. */
    block(name, ring, y0, y1, { cap = true, top = name } = {}) { const r = turning(ring) < 0 ? [...ring].reverse() : ring; k.s.skin(name, [y0, y1].map((y) => r.map(([x, n]) => [x, y, -n])), { cap: false }); if (cap) k.lid(top, r, y1); },
    /** An upright panel between two spots, seen from both sides. */
    panel(name, a, b, y0, y1, z0 = y0, z1 = y1) { const p = [[a[0], y0, -a[1]], [b[0], z0, -b[1]], [b[0], z1, -b[1]], [a[0], y1, -a[1]]]; k.s.quad(name, ...p); k.s.quad(name, ...p.reverse()); },
    bar(name, a, b, y0, y1, w, h = w) { k.s.bar(name, [a[0], y0, -a[1]], [b[0], y1, -b[1]], w, h); },
    /** A statue on its own spot, looking toward `facing` (counterclockwise from east). */
    body(name, part, [x, n], y, facing, size = 1) { bodies.push({ name, part, x, n, y, c: cos(facing), d: sin(facing), size }); },
    soup() {
      const out = soup(), push = (three, normals, color, kind) => { three.forEach((p, i) => { out.position.push(p[0] - x0, p[1], p[2] + y0); out.normal.push(...normals[i]); out.uv.push(0, 0); out.color.push(color); }); out.kind.push(kind); out.under.push(kind); out.picture.push(0); out.flat.push(0); };
      const paint = (name) => { const [what, hex] = name.split(" "); return [parseInt(hex.slice(1), 16), surfaceOf({ name: what })]; };
      for (const [name, list] of k.s.sets) { const own = paint(name), lies = name.endsWith(" ground"); for (let i = 0; i < list.length; i += 9) { const [a, b, c] = [0, 3, 6].map((j) => list.slice(i + j, i + j + 3)), u = b.map((v, j) => v - a[j]), w = c.map((v, j) => v - a[j]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...n); if (l > 1e-9) { const q = n.map((v) => v / l); push([a, b, c], lies ? [a, b, c].map(slope) : [q, q, q], ...own); } } }
      for (const { name, part, x, n, y, c, d, size } of bodies) { const own = paint(name), turn = ([a, b, e]) => [a * c + e * d, b, e * c - a * d]; for (let i = 0; i < part.index.length; i += 3) { const at = part.index.slice(i, i + 3), q = (l) => at.map((j) => l.slice(j * 3, j * 3 + 3)); push(q(part.position).map((v) => { const w = turn(v); return [x + w[0] * size, y + w[1] * size, -n + w[2] * size]; }), q(part.normal).map(turn), ...own); } }
      return out;
    },
  };
  return m;
}

// ---------------------------------------------------------------- figures, looking east, in meters
const CELL = 0.075, bodies = {
  /** Someone standing in robes, 1.9 m tall. */
  standing: [1, 2, 3].map((kind) => () => {
    const way = kind === 1 ? -1 : 1;
    return mesh((x, y, z) => {
      let d = egg(x + 0.02 * sin(y * 3), y - 0.5, z - way * 0.05 * (1 - y), 0.25, 0.86, 0.29) + 0.018 * sin(atan2(z, x) * 7 + y * 2) * min(1, max(0, (1.25 - y) * 2));
      d = join(d, egg(x, y - 1.24, z, 0.17, 0.34, 0.23), 0.14); d = join(d, rod(x, y, z, [0, 1.5, 0], [0.02, 1.64, 0], 0.07), 0.05); d = join(d, egg(x - 0.03, y - 1.76, z, 0.11, 0.145, 0.095), 0.03);
      for (const [a, b, c] of [[[0, 1.42, 0.2 * way], [-0.06, 1.12, 0.34 * way], [0.1, 0.96, 0.26 * way]], [[0, 1.42, -0.2 * way], [0.06, 1.14, -0.32 * way], [0.26, kind === 2 ? 1.5 : 1.2, -0.18 * way]]]) { d = join(d, rod(x, y, z, a, b, 0.075), 0.05); d = join(d, rod(x, y, z, b, c, 0.065), 0.04); }
      return max(d, -y);
    }, [-0.5, -0.06, -0.6, 0.5, 2, 0.6], CELL);
  }),
  /** Someone in a robe on a block of stone, 1.95 m tall. */
  seated: [() => mesh((x, y, z) => {
    let d = max(abs(x + 0.16) - 0.36, abs(y - 0.42) - 0.42, abs(z) - 0.36);
    for (const s of [-1, 1]) { d = join(d, rod(x, y, z, [-0.1, 0.95, 0.13 * s], [0.42, 0.95, 0.2 * s], 0.17, 0.13), 0.08); d = join(d, rod(x, y, z, [0.42, 0.95, 0.2 * s], [0.46, 0.08, 0.17 * s], 0.13, 0.11), 0.08); d = join(d, rod(x, y, z, [-0.1, 1.52, 0.24 * s], [0.06, 1.18, 0.34 * s], 0.09), 0.06); d = join(d, rod(x, y, z, [0.06, 1.18, 0.34 * s], [0.34, 1.12 + 0.12 * s, 0.14 * s], 0.075), 0.05); }
    d = join(d, egg(x + 0.12, y - 1.25, z, 0.2, 0.44, 0.27), 0.14); return max(join(join(d, rod(x, y, z, [-0.1, 1.6, 0], [-0.04, 1.74, 0], 0.07), 0.05), egg(x + 0.03, y - 1.84, z, 0.13, 0.16, 0.11), 0.03), -y);
  }, [-0.62, -0.06, -0.56, 0.7, 2.06, 0.56], CELL)],
  /** Someone lying on one arm, 2 m long and 1.2 m tall, with the head toward the left. */
  lying: [() => mesh((x, y, z) => {
    let d = egg(x, y - 0.1, z, 0.46, 0.2, 1.12);
    d = join(d, rod(x, y, z, [0, 0.42, -0.35], [-0.04, 0.86, -0.52], 0.2, 0.22), 0.12); d = join(d, egg(x - 0.05, y - 1.12, z + 0.56, 0.13, 0.16, 0.12), 0.05);
    d = join(d, rod(x, y, z, [0, 0.42, -0.3], [0.14, 0.62, 0.32], 0.18, 0.13), 0.1); d = join(d, rod(x, y, z, [0.14, 0.62, 0.32], [0.1, 0.24, 0.8], 0.12, 0.08), 0.06); d = join(d, rod(x, y, z, [-0.05, 0.36, -0.2], [-0.05, 0.3, 0.92], 0.15, 0.08), 0.08);
    d = join(d, rod(x, y, z, [-0.02, 0.92, -0.72], [0, 0.26, -0.92], 0.08), 0.05); d = join(d, rod(x, y, z, [0.06, 0.92, -0.36], [0.24, 0.64, 0.05], 0.075), 0.05); return max(d, -y);
  }, [-0.62, -0.06, -1.2, 0.62, 1.36, 1.2], CELL)],
  /** A lion lying down, 1.4 m tall and 2.4 m long. */
  lion: [() => mesh((x, y, z) => {
    let d = rod(x, y, z, [-0.85, 0.5, 0], [0.35, 0.68, 0], 0.4, 0.42);
    d = join(d, ball(x - 0.52, y - 0.95, z, 0.46), 0.12); d = join(d, egg(x - 0.86, y - 1, z, 0.24, 0.22, 0.2), 0.06);
    for (const s of [-1, 1]) { d = join(d, rod(x, y, z, [0.35, 0.4, 0.3 * s], [1.15, 0.13, 0.28 * s], 0.17, 0.13), 0.06); d = join(d, egg(x + 0.75, y - 0.38, z - 0.36 * s, 0.42, 0.38, 0.17), 0.08); d = join(d, rod(x, y, z, [-0.6, 0.13, 0.46 * s], [-0.15, 0.12, 0.48 * s], 0.13), 0.05); }
    return max(d, -y);
  }, [-1.4, -0.06, -0.75, 1.4, 1.5, 0.75], 0.09)],
  bust: [() => mesh((x, y, z) => { let d = egg(x, y - 0.3, z, 0.19, 0.24, 0.32); d = join(d, rod(x, y, z, [0, 0.45, 0], [0.02, 0.62, 0], 0.09), 0.06); d = join(d, egg(x - 0.03, y - 0.78, z, 0.15, 0.2, 0.13), 0.03); d = join(d, rod(x, y, z, [0, 0, 0], [0, 0.14, 0], 0.13, 0.1), 0.04); return max(d, -y); }, [-0.3, -0.06, -0.42, 0.32, 1.05, 0.42], 0.06)],
  /** Two figures who struggle or lean on each other, 1.9 m tall. */
  group: [() => mesh((x, y, z) => {
    let d = egg(x, y - 0.05, z, 0.6, 0.18, 0.7);
    for (const [px, pz, lean, high] of [[-0.05, -0.2, 0.16, 1], [0.12, 0.3, -0.2, 0.78]]) {
      const p = (h, u = 0, v = 0) => [px + u, h * high, pz + lean * h * 0.55 + v];
      for (const s of [-1, 1]) { d = join(d, rod(x, y, z, p(0.05, 0.12 * s, 0.1 * s), p(0.92, 0.03 * s, 0.07 * s), 0.1, 0.13), 0.06); d = join(d, rod(x, y, z, p(1.42, 0, 0.17 * s), p(1.15 + 0.2 * s, 0.26, 0.2 * s - lean), 0.08, 0.065), 0.05); }
      d = join(d, rod(x, y, z, p(0.95), p(1.4), 0.16, 0.19), 0.08); d = join(d, ball(x - p(1.75)[0], y - p(1.75)[1], z - p(1.75)[2], 0.13), 0.05);
    }
    return max(d, -y);
  }, [-0.7, -0.06, -0.8, 0.8, 2, 0.95], CELL)],
  /** Chopin under a willow bent by the wind, after Wacław Szymanowski, 5.6 m tall. The tree is on his right, and its crown sweeps over his head. */
  chopin: [() => mesh((x, y, z) => {
    const all = [x, y, z], wave = 0.05 * sin(atan2(z - 1.7, x) * 9 + y * 1.6) + 0.03 * sin(y * 7 + z * 5);
    let d = egg(x, y - 0.05, z - 0.1, 1.35, 0.75, 2.75) + wave * 0.6;
    for (const [a, b, r, q] of [[[-0.1, 0.1, 1.45], [-0.15, 2.4, 1.75], 0.78, 0.5], [[-0.15, 2.4, 1.75], [-0.1, 4.5, 2.15], 0.5, 0.52], [[-0.1, 4.5, 2.15], [-0.15, 5.05, 1.5], 0.5, 0.42], [[-0.15, 5.15, 1.5], [-0.1, 5.3, 0.3], 0.42, 0.4], [[-0.1, 5.3, 0.3], [0, 5, -0.9], 0.42, 0.34], [[0, 5, -0.9], [0.1, 4.1, -2], 0.34, 0.12], [[0.15, 4.75, 1.9], [0.35, 4.6, 0.4], 0.28, 0.24], [[0.35, 4.6, 0.4], [0.35, 3.95, -0.7], 0.24, 0.1], [[-0.1, 4.8, 2.1], [0.1, 5.15, 2.75], 0.3, 0.12]]) d = join(d, rod(x, y, z, a, b, r, q) + wave, 0.22);
    let m;
    { const [x, y, z] = [all[0] / 1.2, (all[1] - 0.15) / 1.2, (all[2] + 0.08) / 1.2];
    // The composer sits with a wide cloak, his right hand toward the tree and his head turned to his left.
    m = egg(x - 0.05, y - 1.15, z + 0.35, 0.8, 1.05, 0.85) + 0.05 * sin(atan2(z + 0.35, x) * 10 + y * 2);
    for (const s of [-1, 1]) { m = join(m, rod(x, y, z, [0.05, 1.45, -0.35 + 0.2 * s], [0.85, 1.4, -0.45 + 0.3 * s], 0.32, 0.25), 0.14); m = join(m, rod(x, y, z, [0.85, 1.4, -0.45 + 0.3 * s], [0.9, 0.2, -0.5 + 0.26 * s], 0.25, 0.2), 0.14); }
    m = join(m, egg(x, y - 2.2, z + 0.42, 0.38, 0.72, 0.52), 0.2);
    m = join(m, rod(x, y, z, [0, 2.6, -0.02], [0.35, 2.05, 0.6], 0.17), 0.1); m = join(m, rod(x, y, z, [0.35, 2.05, 0.6], [0.5, 2.15, 1.15], 0.13, 0.08), 0.08); m = join(m, rod(x, y, z, [0, 2.6, -0.85], [0.45, 1.95, -1], 0.17), 0.1); m = join(m, rod(x, y, z, [0.45, 1.95, -1], [0.75, 1.75, -0.55], 0.13, 0.09), 0.08);
    m = join(m, rod(x, y, z, [0, 2.75, -0.45], [0.05, 3.05, -0.55], 0.13), 0.08); m = join(m, egg(x - 0.08, y - 3.27, z + 0.62, 0.2, 0.28, 0.23), 0.04);
    m *= 1.2; }
    return max(join(d, m, 0.06), -y);
  }, [-1.6, -0.1, -2.9, 1.6, 5.8, 3.1], 0.11)],
  /** King John III on a rearing horse over two fallen soldiers, after Franciszek Pinck, 4.3 m tall. */
  king: [() => mesh((x, y, z) => {
    let d = rod(x, y, z, [-0.85, 1.5, 0], [0.45, 2, 0], 0.5, 0.48); d = join(d, ball(x + 0.95, y - 1.5, z, 0.52), 0.15);
    d = join(d, rod(x, y, z, [0.55, 2.15, 0], [1.05, 2.95, 0], 0.4, 0.24), 0.15); d = join(d, rod(x, y, z, [1.02, 3, 0], [1.55, 2.62, 0], 0.2, 0.12), 0.08); d = join(d, rod(x, y, z, [0.35, 2.5, 0], [0.92, 3.15, 0], 0.13, 0.1), 0.06);
    for (const s of [-1, 1]) {
      d = join(d, rod(x, y, z, [0.7, 1.85, 0.25 * s], [1.45, 1.95 - 0.16 * s, 0.24 * s], 0.2, 0.12), 0.08); d = join(d, rod(x, y, z, [1.45, 1.95 - 0.16 * s, 0.24 * s], [1.62, 1.35 - 0.1 * s, 0.22 * s], 0.11, 0.09), 0.05);
      d = join(d, rod(x, y, z, [-1, 1.35, 0.27 * s], [-0.55, 0.85, 0.3 * s], 0.26, 0.15), 0.1); d = join(d, rod(x, y, z, [-0.55, 0.85, 0.3 * s], [-1.05, 0.45, 0.3 * s], 0.13, 0.1), 0.05); d = join(d, rod(x, y, z, [-1.05, 0.45, 0.3 * s], [-0.85 + 0.12 * s, 0.05, 0.3 * s], 0.1, 0.11), 0.05);
      d = join(d, rod(x, y, z, [-0.2, 2.35, 0.26 * s], [0.25, 1.9, 0.55 * s], 0.2, 0.15), 0.07); d = join(d, rod(x, y, z, [0.25, 1.9, 0.55 * s], [0.12, 1.35, 0.58 * s], 0.13, 0.11), 0.05);
      d = join(d, rod(x, y, z, [-0.15, 3.2, 0.28 * s], [0.05, 2.85, 0.42 * s], 0.12), 0.06); d = join(d, rod(x, y, z, [0.05, 2.85, 0.42 * s], [0.45, 2.75, 0.18 * s], 0.1), 0.05);
    }
    d = join(d, rod(x, y, z, [-1.35, 1.75, 0], [-1.65, 1, 0], 0.17, 0.2), 0.08); d = join(d, rod(x, y, z, [-1.65, 1, 0], [-1.85, 0.05, 0], 0.2, 0.15), 0.08);
    d = join(d, egg(x + 0.15, y - 2.85, z, 0.27, 0.55, 0.36), 0.08); d = join(d, egg(x + 0.5, y - 2.75, z, 0.24, 0.62, 0.42) + 0.03 * sin(z * 14), 0.08); d = join(d, egg(x + 0.08, y - 3.6, z, 0.17, 0.22, 0.16), 0.05); d = join(d, egg(x + 0.16, y - 4, z, 0.26, 0.24, 0.12) + 0.02 * sin(x * 18), 0.05);
    let m = rod(x, y, z, [-0.9, 0.22, 0.05], [0.35, 0.5, 0.1], 0.2, 0.28); m = join(m, rod(x, y, z, [0.35, 0.5, 0.1], [0.95, 0.85, 0.1], 0.28, 0.24), 0.1); m = join(m, ball(x - 1.18, y - 1.18, z - 0.1, 0.17), 0.05); m = join(m, rod(x, y, z, [0.9, 0.95, 0.3], [0.75, 1.55, 0.36], 0.09), 0.05); m = join(m, rod(x, y, z, [0.9, 0.9, -0.15], [1.45, 0.3, -0.25], 0.1), 0.05); m = join(m, rod(x, y, z, [-0.9, 0.22, -0.3], [0.6, 0.3, -0.45], 0.17, 0.24), 0.1);
    return max(join(d, m, 0.05), -y);
  }, [-2.15, -0.06, -0.9, 1.85, 4.35, 0.9], 0.085)],
  /** Armor, a helmet with a plume and a shield, piled up as a trophy, 2.6 m tall. */
  trophy: [() => mesh((x, y, z) => {
    let d = egg(x + 0.15, y - 0.6, z, 0.55, 0.85, 0.75) + 0.04 * sin(atan2(z, x) * 8 + y * 3); d = join(d, egg(x + 0.15, y - 1.45, z, 0.32, 0.48, 0.45), 0.12); d = join(d, egg(x + 0.12, y - 2.05, z, 0.2, 0.24, 0.19), 0.04); d = join(d, egg(x + 0.2, y - 2.4, z, 0.26, 0.24, 0.14), 0.05);
    for (const s of [-1, 1]) d = join(d, rod(x, y, z, [-0.1, 1.75, 0.38 * s], [0.25, 1.2, 0.6 * s], 0.14), 0.06);
    return max(join(d, max(abs(x - 0.48 + 0.12 * z * z) - 0.07, hypot((y - 1.05) / 0.85, z / 0.55) * 0.6 - 0.6), 0.03), -y);
  }, [-0.8, -0.06, -0.9, 0.8, 2.7, 0.9], 0.085)],
}, made = new Map();
const figure = (kind, i = 0) => { const key = `${kind}${i}`; if (!made.has(key)) made.set(key, bodies[kind][i % bodies[kind].length]()); return made.get(key); };

const SAND = "stone #cdc4ae", PLINTH = "stone #b9b09c", PLASTER = "stone #ece8dd", CREAM = "stone #dcd4c2", OLD = "stone #aca391", BRONZE = "copper #4d5a4a", IRON = "metal #2a2e2b", WOOD = "wood #8d6b4c", WHITE = "paint #e6e2d8";
// Lawns and beds by the Chopin monument: https://www.lazienki-krolewskie.pl/en/ogrody/ogrod-modernistyczny-xx-wieku (checked 2026-12-29).
const LAYERS = { path: ["stone #c4b79d", 0.055], sand: ["stone #d1c4a3", 0.065], slab: ["stone #bdb6a8", 0.07], sett: ["stone #a39c90", 0.07], asphalt: ["stone #8f8d89", 0.07], wood: [WOOD, 0.09], steps: ["stone #b3aa98", 0.09], lawn: ["lawn #6f8449", 0.08], bed: ["planting #4f5c36", 0.09], water: ["glass #3f6480", 0.05] };
const FLOWERS = ["#a8324a", "#c9a24b", "#e2dccf", "#7d2b52", "#c0623a", "#8b6fa8"];

// ---------------------------------------------------------------- what every part of the park has
function common(m, zone) {
  const { k } = m, Z = D.zones[zone];
  for (const [what, pieces] of Object.entries(D.ground[zone])) for (const rings of pieces) m.lay(...[`${LAYERS[what][0]} ground`, rings.map(unpacked), LAYERS[what][1]]);
  // Flowers stand in their beds in loose clumps, each bed in two or three colors.
  for (const piece of D.ground[zone].bed ?? []) {
    const ring = unpacked(piece[0]), size = abs(turning(ring)), box = [0, 1].map((j) => [min(...ring.map((p) => p[j])), max(...ring.map((p) => p[j]))]), roses = zone === "west" && hypot(ring[0][0] - 1160, ring[0][1] + 2816) < 60, own = roses ? ["#a8324a", "#c04457"] : [among(FLOWERS), among(FLOWERS)], n = min(520, size * 3.2);
    for (let i = 0; i < n; i++) { const p = box.map(([a, b]) => a + (b - a) * chance()); if (!inRing(p, ring)) continue; const y = m.low(...p); k.square(`planting ${chance() < 0.25 ? "#567539" : among(own)}`, ...p, [[0.29, y + 0.02], [0.19, y + 0.18 + chance() * 0.14]], chance() * 90); }
  }
  for (const [x, n, a, white] of Z.benches) {
    const y = m.low(x, n) + 0.05, f = [cos(a), sin(a)], t = [-f[1], f[0]], p = (u, d) => [x + t[0] * u + f[0] * d, n + t[1] * u + f[1] * d], plank = white ? WHITE : "wood #6d5138";
    for (const d of [-0.1, 0.12]) m.bar(plank, p(-0.9, d), p(0.9, d), y + 0.44, y + 0.44, 0.2, 0.04);
    m.bar(plank, p(-0.9, -0.28), p(0.9, -0.28), y + 0.72, y + 0.72, 0.03, 0.24);
    for (const u of [-0.72, 0.72]) { m.panel(IRON, p(u, -0.3), p(u, -0.22), y, y + 0.86); m.panel(IRON, p(u, 0.12), p(u, 0.2), y, y + 0.44); }
  }
  for (const [x, n] of Z.lamps) { const y = m.low(x, n), t = 4.2; k.turned("metal #2c3a33", x, n, [[0.13, y], [0.08, y + 0.6], [0.045, y + t - 0.6], [0.13, y + t - 0.55]], 6); k.turned("lamp #ffe2ad", x, n, [[0.11, y + t - 0.55], [0.19, y + t - 0.1]], 6); k.turned("metal #2c3a33", x, n, [[0.24, y + t - 0.1], [0.03, y + t + 0.18]], 6); }
  for (const [h, r] of Z.hedges) { const ring = meters(r), y = min(...ring.map((p) => m.low(...p))); m.block("plain #4c6136", ring, y - 0.2, y + h, { top: "plain #587040" }); }
  for (const [h, r, ...holes] of Z.walls) {
    if (zone === "west" && meters(r).every(([x, n]) => hypot(x - 1164.85, n + 2816.25) < 8.5)) continue; // steps of the Chopin monument
    const ring = meters(r), y = min(...ring.map((p) => m.low(...p))), inner = holes.map(meters);
    m.block(OLD, ring, y - 0.4, y + h, { cap: !inner.length, top: SAND });
    if (inner.length) { for (const q of inner) { const back = turning(q) < 0 ? q : [...q].reverse(); k.s.skin(OLD, [y - 0.4, y + h].map((v) => back.map(([x, n]) => [x, v, -n])), { cap: false }); } const flat = [ring, ...inner], all = flat.flat(); for (const t of ShapeUtils.triangulateShape(flat[0].map((p) => new Vector2(...p)), flat.slice(1).map((q) => q.map((p) => new Vector2(...p))))) { const [a, b, c] = t.map((i) => all[i]), way = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); k.s.tri(SAND, ...(way > 0 ? [a, b, c] : [a, c, b]).map(([x, n]) => [x, y + h, -n])); } }
  }
  for (const [h, r] of Z.fences) if (!meters(r).some(([x, n]) => abs(x - 1666.5) < 6 && abs(n + 2520) < 9)) railing(m, meters(r), (p) => m.low(...p), h, h > 1.2 ? 0.34 : 0.2);
  for (const [, arched, r] of Z.bridges) bridge(m, meters(r), arched);
  for (const [x, n, r] of Z.stones) { const y = m.low(x, n), h = min(1.6, max(0.3, r * 0.9)); k.turned("stone #8f897c", x, n, [[r, y - 0.2], [r * 0.95, y + h * 0.45], [r * 0.6, y + h * 0.85], [r * 0.2, y + h]], 7); }
  Z.statues.forEach((q, i) => { if (!SPECIAL.has(q[6])) statue(m, q, i); });
}
const SPECIAL = new Set(["w1433681687", "n13176194816", "n8762618062", "w1448330230", "w1428982669", "n7564209548", "n7564209549", "n7564209550", "n7564209551", "n7564209552"]);

/** Iron bars along a line, with a rail at the top and the bottom. */
function railing(m, line, y, h, gap, name = IRON) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], long = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, Math.round(long / gap)), at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], e = [(b[0] - a[0]) / (long || 1), (b[1] - a[1]) / (long || 1)], cuts = max(1, Math.ceil(long / 12));
    if (long < 0.05) continue;
    for (let j = 0; j < cuts; j++) { const p = at(j / cuts), q = at((j + 1) / cuts); for (const [v, w] of [[0.12, 0.03], [h - 0.04, 0.045]]) m.bar(name, p, q, y(p) + v, y(q) + v, w); }
    for (let j = 0; j < n; j++) { const p = at(j / n), q = [p[0] + e[0] * 0.028, p[1] + e[1] * 0.028], v = y(p); m.panel(name, p, q, v + 0.05, v + h); if (j % Math.round(2.6 / gap) === 0) m.bar(name, p, p.map((c, l) => c + e[l] * 0.001), v, v + h + 0.08, 0.06); }
  }
}

/** A small stone bridge with an arch and solid sides, or a plain wooden deck. */
function bridge(m, ring, arched) {
  let best;
  ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], t = atan2(b[1] - a[1], b[0] - a[0]), e = [cos(t), sin(t)], q = ring.map((p) => [p[0] * e[0] + p[1] * e[1], p[1] * e[0] - p[0] * e[1]]), s = [0, 1].map((j) => [min(...q.map((p) => p[j])), max(...q.map((p) => p[j]))]), area = (s[0][1] - s[0][0]) * (s[1][1] - s[1][0]); if (!best || area < best.area) best = { area, e, s }; });
  // The way over the bridge runs from the path on one side to the path on the other, which is across the water.
  let { e, s } = best; const wet = (p) => WATER.some((r) => inRing(p, r)), from = (u, v) => [u * e[0] - v * e[1], u * e[1] + v * e[0]], mid = s.map(([a, b]) => (a + b) / 2);
  const ends = [[s[0][0] - 1, mid[1]], [s[0][1] + 1, mid[1]]].filter((p) => wet(from(...p))).length, sidesWet = [[mid[0], s[1][0] - 1], [mid[0], s[1][1] + 1]].filter((p) => wet(from(...p))).length;
  if (ends > sidesWet) { e = [-e[1], e[0]]; s = [s[1], [-s[0][1], -s[0][0]]]; }
  const [[u0, u1], [v0, v1]] = s, N = 14, long = u1 - u0, y = min(m.low(...from(u0, v0)), m.low(...from(u1, v1))), hump = arched ? min(1.5, long * 0.11) : 0.12, top = (t) => y + 0.1 + hump * (1 - (2 * t - 1) ** 2), under = (t) => { const w = (t - 0.5) / 0.36; return abs(w) < 1 ? y + (hump + 0.1) * 0.72 * Math.sqrt(1 - w * w) : y - 0.3; };
  const P = (t, v, h) => { const [x, n] = from(u0 + long * t, v); return [x, h, -n]; }, STONE = "stone #cfc6b2", deck = arched ? "stone #b1a894" : WOOD;
  for (let i = 0; i < N; i++) {
    const a = i / N, b = (i + 1) / N;
    m.s.quad(deck, P(a, v0, top(a)), P(b, v0, top(b)), P(b, v1, top(b)), P(a, v1, top(a)));
    if (!arched) continue;
    for (const [v, w] of [[v0, 1], [v1, -1]]) {
      const rail = 0.85, out = [P(a, v, under(a)), P(b, v, under(b)), P(b, v, top(b) + rail), P(a, v, top(a) + rail)], inn = [P(a, v + 0.3 * w, top(a)), P(b, v + 0.3 * w, top(b)), P(b, v + 0.3 * w, top(b) + rail), P(a, v + 0.3 * w, top(a) + rail)], cap = [P(a, v - 0.06 * w, top(a) + rail + 0.08), P(b, v - 0.06 * w, top(b) + rail + 0.08), P(b, v + 0.36 * w, top(b) + rail + 0.08), P(a, v + 0.36 * w, top(a) + rail + 0.08)];
      if (w > 0) { m.s.quad(STONE, ...out); m.s.quad(STONE, ...inn.reverse()); m.s.quad(SAND, ...cap); } else { m.s.quad(STONE, ...out.reverse()); m.s.quad(STONE, ...inn); m.s.quad(SAND, ...cap.reverse()); }
    }
    m.s.quad(STONE, P(a, v1, under(a)), P(b, v1, under(b)), P(b, v0, under(b)), P(a, v0, under(a)));
  }
  if (!arched) for (const v of [v0 + 0.08, v1 - 0.08]) railing(m, [from(u0, v), from((u0 + u1) / 2, v), from(u1, v)], () => y + 0.18, 1, 0.24);
}
const WATER = Object.values(D.ground).flatMap((g) => (g.water ?? []).map((p) => unpacked(p[0])));

/** One of the park's statues, busts, vases and stones. The figures are simple shapes, not portraits. */
function statue(m, [x, n, height, type, stuff, name, , a], i) {
  const { k } = m, y = m.low(x, n) + (/Dramaturg/.test(name) ? 6.15 : 0), color = stuff === "bronze" ? BRONZE : stuff === "iron" ? IRON : stuff === "marble" ? "stone #e3e0d8" : SAND, deg = (a * 180) / PI;
  const stand = (w, h, high = 1) => { k.square(PLINTH, x, n, [[w * 1.22, y - 0.3], [w * 1.22, y + 0.2 * high], [w * 1.05, y + 0.26 * high], [w, y + h - 0.2], [w * 1.14, y + h - 0.12], [w * 1.14, y + h]], deg); return y + h; };
  if (/^Lew/.test(name) || stuff === "iron") { const s = (height || 1.3) / 1.4, t = [-sin(a), cos(a)], f = [cos(a), sin(a)], c = (u, v) => [x + f[0] * u + t[0] * v, n + f[1] * u + t[1] * v]; m.block(PLINTH, [c(-1.3 * s, -0.6 * s), c(1.3 * s, -0.6 * s), c(1.3 * s, 0.6 * s), c(-1.3 * s, 0.6 * s)], y - 0.3, y + 0.9); return m.body(color, figure("lion"), [x, n], y + 0.88, a, s); }
  if (/Umieraj|Bug|Wis[łl]|Rzeki|rzeki/.test(name)) { const s = (height || 1.2) / 1.25, t = [-sin(a), cos(a)], f = [cos(a), sin(a)], c = (u, v) => [x + f[0] * u + t[0] * v, n + f[1] * u + t[1] * v]; m.block(PLINTH, [c(-0.62 * s, -1.2 * s), c(0.62 * s, -1.2 * s), c(0.62 * s, 1.2 * s), c(-0.62 * s, 1.2 * s)], y - 0.3, y + 1); return m.body(color, figure("lying"), [x, n], y + 0.98, a, s); }
  if (type === "obelisk") return k.square(SAND, x, n, [[0.7, y - 0.3], [0.7, y + 0.5], [0.45, y + 0.6], [0.3, y + 4], [0.02, y + 4.4]], deg);
  if (/Sfera/.test(name)) { k.turned(PLINTH, x, n, [[1.2, y - 0.3], [1.2, y + 0.25]], 24); return k.turned("copper #b08d4a", x, n, Array.from({ length: 13 }, (_, j) => [max(0.02, 0.95 * sin((j / 12) * PI)), y + 1.2 - 0.95 * cos((j / 12) * PI)]), 24); }
  if (/^Waz|Omfalos/.test(name) || (type === "sculpture" && !name)) { const h = stand(0.36, name ? 0.9 : 0.6), s = (height || 1.1) / 1.2; return k.turned(color, x, n, [[0.24, h], [0.12, h + 0.14 * s], [0.12, h + 0.24 * s], [0.4 * s, h + 0.5 * s], [0.44 * s, h + 0.8 * s], [0.34 * s, h + s], [0.48 * s, h + 1.16 * s], [0.46 * s, h + 1.2 * s]], 12); }
  if (/[Zz]egar|G[łl]az|Pies|Frileuse/.test(name) && !/Satyr/.test(name)) { k.turned(PLINTH, x, n, [[0.42, y - 0.2], [0.36, y + 0.2], [0.24, y + 0.35], [0.26, y + 0.85], [0.44, y + 0.98], [0.44, y + 1.06]], 10); return; }
  if (type === "stone" || type === "installation" && !/Satyr/.test(name)) return k.turned("stone #8f897c", x, n, [[0.8, y - 0.3], [0.85, y + 0.5], [0.6, y + 1], [0.15, y + 1.2]], 8);
  if (type === "bust" || type === "column") return m.body(color, figure("bust"), [x, n], stand(0.28, type === "column" ? 1.9 : 1.45), a, max(0.75, height || 0.95));
  if (/Satyr i Nimfa|Hermafrodyta|Tankred|Samson|koźl/.test(name)) return m.body(color, figure("group"), [x, n], stand(0.62, 1.15), a, (height || 2) / 1.95);
  if (/Dramaturg|Sienkiewicz|Siedz/.test(name)) return m.body(color, figure("seated"), [x, n], stand(0.5, /Dramaturg/.test(name) ? 0.55 : 1), a, (height || 2.2) / 1.95);
  const small = height && height < 1.4;
  m.body(color, figure("standing", i), [x, n], stand(small ? 0.26 : 0.42, small ? 0.8 : 1.3), a, (height || 1.8) / 1.95);
  if (/latarni/.test(name)) { const h = y + 0.8 + height; k.turned(IRON, x, n, [[0.06, h - 0.05], [0.05, h + 0.12], [0.15, h + 0.16]], 6); k.turned("lamp #ffe2ad", x, n, [[0.13, h + 0.16], [0.18, h + 0.5]], 6); k.turned(IRON, x, n, [[0.21, h + 0.5], [0.03, h + 0.72]], 6); }
}

/** Small buildings the map has no outline for, as blocks with flat, slanting or pointed tops. Heights are above the ground at their middle. */
function small(m, id, [x, n]) {
  const y = m.low(x, n);
  for (const [r, base, top, roof, rise, toward, wall, cover] of D.small[id]) {
    const ring = meters(r), o = turning(ring) < 0 ? [...ring].reverse() : ring, a = (toward * PI) / 180, side = `plain ${wall}`, lid = `plain ${cover}`, along = o.map(([u, v]) => u * sin(a) + v * cos(a)), [lo, hi] = [min(...along), max(...along)];
    const up = o.map((_, i) => y + top - (roof === "slope" ? (rise * (along[i] - lo)) / (hi - lo) : roof ? rise : 0)), low = y + (base || -0.4), at = (i, h) => [o[i][0], h, -o[i][1]];
    o.forEach((_, i) => { const j = (i + 1) % o.length; m.s.quad(side, at(i, low), at(j, low), at(j, up[j]), at(i, up[i])); });
    const c = middle(o); for (let i = 0; i < o.length; i++) { const j = (i + 1) % o.length; m.s.tri(lid, at(i, up[i]), at(j, up[j]), [c[0], roof === "slope" ? up.reduce((s, v) => s + v, 0) / up.length : y + top, -c[1]]); }
    if (base) k0(m, side, o, low);
  }
}
const k0 = (m, name, ring, y) => m.k.lid(name, ring, y, true);

// ---------------------------------------------------------------- the two great monuments
function chopin(m) {
  const { k } = m, C = [1164.85, -2816.25], y = m.low(...C), t = 0.144, P = (u, v) => [C[0] + u * cos(t) - v * sin(t), C[1] + u * sin(t) + v * cos(t)], rect = (a, b) => [P(-a, -b), P(a, -b), P(a, b), P(-a, b)], RED = "stone #b07c68", TOP = "stone #bd8b76";
  m.block(RED, rect(2.9, 7), y - 2.2, y + 0.3, { top: TOP }); m.block(RED, rect(2.3, 7), y + 0.3, y + 0.85, { top: TOP });
  // The pedestal curves outward toward its foot.
  const tiers = [[2.35, 3.75, 0.3], [2.2, 3.5, 0.55], [2, 3.2, 1], [1.85, 3, 1.55], [1.78, 2.9, 2.1], [1.75, 2.85, 2.5]]; k.s.skin(RED, tiers.map(([a, b, h]) => rect(a, b).map(([x, n]) => [x, y + h, -n])), { cap: false }); k.lid(TOP, rect(1.75, 2.85), y + 2.5);
  for (const h of [1.05, 1.75]) k.s.skin("stone #9a6a58", [h, h + 0.04].map((v) => { const g = v < 1.5 ? [2.0, 3.2] : [1.85, 2.98]; return rect(...g).map(([x, n]) => [x, y + v, -n]); }), { cap: false });
  m.body("copper #56706a", figure("chopin"), C, y + 2.45, PI + t);
}
function sobieski(m) {
  const { k } = m, C = [1665.75, -2511.4], t = -0.231, P = (u, v) => [C[0] + u * cos(t) - v * sin(t), C[1] + u * sin(t) + v * cos(t)], rect = (a, b, v = 0) => [P(-a, v - b), P(a, v - b), P(a, v + b), P(-a, v + b)], y = m.low(...P(0, -6)) + DECK, S = "stone #c9ab84", T = "stone #d3b793", GRAY = "stone #a09c93";
  m.block(S, rect(5.6, 2.1), y - 4, y + 1.35, { top: T }); m.block(S, rect(3.4, 1.8), y + 1.35, y + 1.7, { top: T }); m.block(S, rect(2.5, 1.35), y + 1.7, y + 2.2, { top: T }); m.block(GRAY, rect(2.05, 0.85), y + 2.2, y + 2.45);
  m.body(GRAY, figure("king"), P(0, 0), y + 2.42, PI + t, 1.05); for (const s of [-1, 1]) m.body(GRAY, figure("trophy"), P(s * 4.5, -0.3), y + 1.33, t - PI / 2, 0.98);
  railing(m, [P(-5.7, -2.2), P(5.7, -2.2)], () => y, 1.45, 0.16);
  // The bridge in front of it: a paved deck that rises from both banks, on stone sides with three low arches.
  const [u0, u1, v0, v1] = [-15.2, 20.6, -13.1, -3.7], low = y - DECK, N = 18, up = (u) => low + 0.12 + (DECK - 0.12) * step(0, 7, min(u - u0, u1 - u)), at = (u, v, h) => { const [x, n] = P(u, v); return [x, h, -n]; };
  for (let i = 0; i < N; i++) {
    const a = mix(u0, u1, i / N), b = mix(u0, u1, (i + 1) / N);
    for (const [name, v, w, h] of [["stone #a9a294", v0, v0 + 1.7, 0.1], ["stone #97918a", v0 + 1.7, v1 - 1.7, 0], ["stone #a9a294", v1 - 1.7, v1, 0.1]]) { k.s.quad(name, at(a, v, up(a) + h), at(b, v, up(b) + h), at(b, w, up(b) + h), at(a, w, up(a) + h)); }
    for (const [v, w] of [[v0 + 1.7, 0], [v1 - 1.7, 1]]) { const q = [at(a, v, up(a)), at(b, v, up(b)), at(b, v, up(b) + 0.1), at(a, v, up(a) + 0.1)]; k.s.quad("stone #b8b0a2", ...(w ? q : q.reverse())); }
    k.s.quad("stone #b8a98f", at(a, v0, low - 0.6), at(b, v0, low - 0.6), at(b, v0, up(b) + 0.1), at(a, v0, up(a) + 0.1)); k.s.quad("stone #b8a98f", at(b, v1, low - 0.6), at(a, v1, low - 0.6), at(a, v1, up(a) + 0.1), at(b, v1, up(b) + 0.1));
  }
  const mid = (u0 + u1) / 2; for (const c of [-6.2, 0, 6.2]) for (const [v, w] of [[v0 - 0.02, 1], [v1 + 0.02, -1]]) for (let j = 0; j < 10; j++) { const e = (q) => [mid + c + 2.5 * cos((q / 10) * PI) * -w, low - 0.1 + 0.72 * sin((q / 10) * PI)], [a, h] = e(j), [b, g] = e(j + 1); k.s.quad("plain #2f3a38", at(a, v, low - 0.4), at(b, v, low - 0.4), at(b, v, g), at(a, v, h)); }
  m.block(S, [P(-5.6, v1), P(5.6, v1), P(5.6, -2.1), P(-5.6, -2.1)], low - 0.4, y + 0.1, { top: T });
  const rail = (x, n) => up(clamp((x - C[0]) * cos(t) + (n - C[1]) * sin(t), u0, u1)) + 0.1, cuts = [0, 0.1, 0.2, 0.5, 0.8, 0.9, 1].map((q) => mix(u0, u1, q));
  railing(m, cuts.map((u) => P(u, v0 + 0.12)), (p) => rail(...p), 1, 0.2); railing(m, cuts.filter((u) => u < -5.8).concat(-5.8).map((u) => P(u, v1 - 0.12)), (p) => rail(...p), 1, 0.2); railing(m, [5.8, ...cuts.filter((u) => u > 5.8)].map((u) => P(u, v1 - 0.12)), (p) => rail(...p), 1, 0.2);
}
const DECK = 0.9;

// ---------------------------------------------------------------- the Amphitheatre
/** A fluted column with a leafy capital. `y1` is where a broken one ends. */
function column(m, [x, n], y0, y1, r, whole = true) {
  const flute = (rad, y) => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * PI, q = i % 2 ? rad : rad * 0.88; return [x + q * cos(a), y, -(n + q * sin(a))]; }), top = whole ? y1 - r * 2.3 : y1;
  m.k.square(CREAM, x, n, [[r * 1.4, y0], [r * 1.4, y0 + 0.14]]); m.k.turned(CREAM, x, n, [[r * 1.35, y0 + 0.14], [r * 1.35, y0 + 0.24], [r * 1.08, y0 + 0.3]], 14);
  m.s.skin(PLASTER, [flute(r, y0 + 0.3), flute(r * 0.86, whole ? top : top - chance() * 0.25)]);
  if (!whole) return;
  m.k.turned(CREAM, x, n, [[r * 0.98, top - 0.05], [r * 0.98, top + 0.04], [r * 0.9, top + 0.06]], 14);
  for (const [f, h0, h1, out] of [[0, 0, 0.45, 1.25], [0.5, 0.3, 0.8, 1.45]]) for (let i = 0; i < 8; i++) { const a = ((i + f) / 8) * 2 * PI, w = 0.3, P = (q, b, h) => [x + q * r * cos(b), top + h * r * 2, -(n + q * r * sin(b))]; m.s.quad(CREAM, P(0.9, a - w, h0), P(0.9, a + w, h0), P(out, a + w * 0.6, h1), P(out, a - w * 0.6, h1)); m.s.quad(CREAM, P(out, a - w * 0.6, h1), P(out, a + w * 0.6, h1), P(1, a + w * 0.5, h1 + 0.03), P(1, a - w * 0.5, h1 + 0.03)); }
  m.k.turned(CREAM, x, n, [[r * 0.9, top + 0.06], [r * 0.95, top + r * 1.4], [r * 1.2, top + r * 1.9]], 14); m.k.square(CREAM, x, n, [[r * 1.38, y1 - r * 0.42], [r * 1.45, y1]]);
}
function amphitheatre(m) {
  const { k } = m, C = [1737.4, -2922.1], y = m.low(1762, -2921), at = (r, t) => [C[0] + r * cos(t), C[1] + r * sin(t)], EDGE = 1741, widest = (r) => acos(min(1, (EDGE - C[0]) / r)), STEP = "stone #c3bcab", SEAT = "wood #7d654d";
  /** Part of a ring between two radii, cut off by the straight wall toward the water. */
  const arc = (name, r0, r1, y0, y1, o = {}) => { const n = max(12, Math.round(r1 * 2)), a = widest(r0), b = widest(r1), ring = [...Array.from({ length: n + 1 }, (_, i) => at(r1, -b + (2 * b * i) / n)), ...Array.from({ length: n + 1 }, (_, i) => at(r0, a - (2 * a * i) / n))]; m.block(name, ring, y0, y1, o); };
  const bench = (r, h) => { const w = widest(r) - 0.5 / r, gaps = [-0.62, 0, 0.62].filter((g) => abs(g) < w - 0.1), edges = [-w, ...gaps.flatMap((g) => [g - 0.55 / r, g + 0.55 / r]), w]; for (let i = 0; i < edges.length; i += 2) { const [a, b] = [edges[i], edges[i + 1]], n = max(2, Math.ceil(((b - a) * r) / 1.6)); for (let j = 0; j < n; j++) { const p = at(r, a + ((b - a) * j) / n), q = at(r, a + ((b - a) * (j + 1)) / n); m.bar(SEAT, p, q, y + h + 0.42, y + h + 0.42, 0.34, 0.05); m.bar(IRON, p, at(r + 0.01, a + ((b - a) * j) / n), y + h, y + h + 0.4, 0.05); } } };
  const rail = (r, h, high) => { const w = widest(r), n = Math.round(w * r); railing(m, Array.from({ length: n + 1 }, (_, i) => at(r, -w + (2 * w * i) / n)), () => y + h, high, 0.2); };
  // Three tiers, with a walkway behind the second and the third. Heights are from the laser scan.
  m.block(STEP, [[1735, -2940.4], [1741.2, -2940.4], [1741.2, -2903.3], [1735, -2903.3]], y - 1.2, y + 0.06);
  for (let i = 0; i < 6; i++) { const r = 3.75 + i * 0.76, h = 0.05 + i * 0.2; arc(STEP, r, i === 5 ? 8.35 : r + 0.78, y - 0.4, y + h + 0.1); if (r > 4.2) bench(r + 0.45, h + 0.1); }
  arc(CREAM, 8.3, 8.6, y - 0.4, y + 1.75); rail(8.45, 1.75, 0.95);
  for (let i = 0; i < 5; i++) { const r = 8.6 + i * 0.84, h = 1.75 + i * 0.22; arc(STEP, r, i === 4 ? 14 : r + 0.86, y - 0.4, y + h); bench(r + 0.5, h); }
  arc(CREAM, 13.75, 14.1, y, y + 3.75); rail(13.95, 3.75, 0.95);
  for (let i = 0; i < 4; i++) { const r = 14.1 + i * 0.86, h = 3.75 + i * 0.14; arc(STEP, r, i === 3 ? 20 : r + 0.88, y - 0.4, y + h); bench(r + 0.5, h); }
  rail(17.9, 4.17, 1.1); for (const r of [18.6, 19.3]) bench(r, 4.17);
  arc(PLASTER, 19.95, 20.72, y - 0.6, y + 5.95); arc(CREAM, 19.85, 20.9, y + 5.95, y + 6.2); arc(CREAM, 20.6, 20.86, y + 4.0, y + 4.25); arc(CREAM, 20.6, 20.82, y - 0.6, y + 0.7);
  // Flat pilasters and blind windows on the round wall behind.
  for (let i = -9; i <= 9; i++) { const t = i * 0.125, p = (r, d) => at(r, t + d / r); m.block(CREAM, [p(20.6, -0.32), p(20.84, -0.32), p(20.84, 0.32), p(20.6, 0.32)], y + 0.7, y + 4); if (i < 9) { const s = t + 0.0625, q = (r, d) => at(r, s + d / r); m.block("stone #cfc7b5", [q(20.6, -0.5), q(20.76, -0.5), q(20.76, 0.5), q(20.6, 0.5)], y + 1.4, y + 3.2); } }
  // The slanting walls that close the seats toward the water, and the stairs at both ends.
  for (const w of [-1, 1]) {
    const P = (x, v, h) => [x, y + h, -(C[1] + w * v)], tops = [[7.3, 1.95], [8.6, 2.9], [13.6, 4.7], [17.5, 5.6], [20.1, 6.2]];
    for (let i = 0; i + 1 < tops.length; i++) { const [[a, h], [b, g]] = [tops[i], tops[i + 1]], x0 = 1740.55, x1 = 1741.1, q = (name, ...p) => k.s.quad(name, ...(w > 0 ? p : p.reverse())); q(PLASTER, P(x0, b, -1), P(x0, a, -1), P(x0, a, h), P(x0, b, g)); q(PLASTER, P(x1, a, -1), P(x1, b, -1), P(x1, b, g), P(x1, a, h)); q(CREAM, P(x0, a, h), P(x1, a, h), P(x1, b, g), P(x0, b, g)); }
    m.block(PLASTER, [[1740.5, C[1] + w * 7], [1741.3, C[1] + w * 7], [1741.3, C[1] + w * 7.7], [1740.5, C[1] + w * 7.7]], y - 1, y + 2.2, { top: CREAM });
    for (let i = 0; i < 12; i++) { const t = (76 - i * 1.6) * (PI / 180), u = t - 1.65 * (PI / 180), f = (r, a) => at(r, a * w); m.block(STEP, [f(20.7, t), f(23.6, t), f(23.6, u), f(20.7, u)], y - 0.6, y + 4.6 - i * 0.36); }
    const f = (r, a) => at(r, (a * PI * w) / 180); m.block(PLASTER, [f(20.6, 81), f(23.9, 81), f(23.9, 76), f(20.6, 76)], y - 0.6, y + 5, { top: CREAM });
    // The quay in front, with a balustrade that ends in a pedestal for a dying figure.
    for (let v = 4.6; v < 17; v += 0.55) k.turned(CREAM, 1735.1, C[1] + w * v, [[0.07, y + 0.2], [0.14, y + 0.45], [0.06, y + 0.8], [0.1, y + 0.86]], 6);
    m.block(CREAM, [[1734.9, C[1] + w * 4.2], [1735.35, C[1] + w * 4.2], [1735.35, C[1] + w * 17.6], [1734.9, C[1] + w * 17.6]], y - 1.2, y + 0.2); k.s.box(CREAM, 1735.1, -(C[1] + w * 10.9), 0.42, 13.4, y + 0.86, y + 1);
    m.block(PLINTH, [[1734.4, C[1] + w * 17.6], [1736.2, C[1] + w * 17.6], [1736.2, C[1] + w * 20.3], [1734.4, C[1] + w * 20.3]], y - 1.2, y + 1.1); m.body(SAND, figure("lying"), [1735.3, C[1] + w * 18.95], y + 1.08, PI, w > 0 ? 0.95 : 1.05);
  }
  railing(m, [[1735.1, C[1] - 4.2], [1735.1, C[1] + 4.2]], () => y + 0.05, 1, 0.2);

  // The stage on its island, with ruins on both sides.
  const z = m.low(1716, -2921), DECK = 1.15, ring = (l) => l, front = [[1721.6, -2929.1], [1724.9, -2929.2], [1725.5, -2927], [1725.8, -2924.1], [1725.9, -2922.2], [1725.8, -2920.9], [1725.3, -2917.9], [1724.9, -2916.2], [1724, -2913.7], [1722.5, -2914.7], [1708.6, -2915.8], [1708.8, -2929.2]];
  m.block(PLASTER, front, z - 1, z + DECK, { top: "wood #96604a" });
  const lip = front.slice(1, 9); for (let i = 0; i + 1 < lip.length; i++) { m.bar("wood #6d4334", lip[i], lip[i + 1], z + DECK, z + DECK, 0.3, 0.12); m.bar(CREAM, lip[i], lip[i + 1], z + 0.5, z + 0.5, 0.12, 0.08); }
  const wall = [[1727.6, -2932.4], [1728.5, -2929], [1729, -2925.8], [1729.2, -2922.4], [1729.1, -2920.1], [1728.5, -2916.6], [1727.1, -2912.1], [1727.5, -2911.9], [1728.9, -2916.4], [1729.5, -2921.2], [1729.5, -2924.3], [1729.1, -2927.9], [1728, -2932.6]];
  m.block("stone #c6c0b2", ring(wall), z - 1, z + 0.95, { top: CREAM }); m.block("stone #a49c8c", [[1721.6, -2929.1], [1725.5, -2931.5], [1727.6, -2932.4], [1728.8, -2927.6], [1729.2, -2922.4], [1728.9, -2918.3], [1727.1, -2912.1], [1724, -2913.7], [1725.8, -2920.9], [1725.8, -2924.1], [1724.9, -2929.2]], z - 1, z + 0.12);
  const D0 = z + DECK, beam = (list, wide, y0, y1) => { for (let i = 0; i + 1 < list.length; i++) for (const [name, a, b, o] of [[PLASTER, y0, y0 + 0.42, 0], [CREAM, y0 + 0.42, y1, 0.14]]) { const [p, q] = [list[i], list[i + 1]], l = hypot(q[0] - p[0], q[1] - p[1]), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], w = wide / 2 + o, u = 0.5 + o, c = (s, t, v) => [s[0] + e[0] * t - e[1] * v, s[1] + e[1] * t + e[0] * v]; m.block(name, [c(p, -u, -w), c(q, u, -w), c(q, u, w), c(p, -u, w)], a, b); k.lid(name, [c(p, -u, -w), c(q, u, -w), c(q, u, w), c(p, -u, w)], a, true); } };
  // Heights of the columns from the laser scan: whole ones carry beams, and the rest are broken.
  for (const p of [[1720.55, -2929.45], [1719.1, -2929.4], [1710.5, -2928.85], [1709.3, -2928.75], [1709.2, -2927.3], [1709, -2919], [1709, -2916.3], [1710.2, -2916.2], [1711.5, -2916], [1712.8, -2915.9], [1717.1, -2913.8], [1718.7, -2915.2], [1717.2, -2915.4]]) column(m, p, D0, D0 + (p[1] === -2919 ? 3.1 : 5), 0.36, p[1] !== -2919);
  for (const [x, n, h] of [[1717.5, -2929.3, 1.3], [1716, -2929.2, 3.3], [1714.6, -2929.1, 5], [1713.1, -2929, 4.2], [1714.25, -2915.7, 2.2], [1720.3, -2908.5, 2.4]]) column(m, [x, n], n > -2910 ? z : D0, D0 + h, 0.36, h === 5);
  beam([[1722.3, -2929.7], [1719.1, -2929.4]], 0.75, D0 + 5, D0 + 5.75); beam([[1709.2, -2927.3], [1709.3, -2928.75]], 0.75, D0 + 5, D0 + 5.7); beam([[1709.3, -2928.75], [1710.5, -2928.85]], 0.75, D0 + 5, D0 + 5.7); beam([[1709, -2916.3], [1712.8, -2915.9]], 0.75, D0 + 5, D0 + 5.7); beam([[1717.2, -2915.4], [1718.7, -2915.2], [1721, -2914.2]], 0.75, D0 + 5, D0 + 5.75);
  { const f = [[1709.6, -2916.55], [1712.3, -2916.25], [1712.4, -2915.65], [1709.7, -2915.95]]; m.block(PLASTER, f, D0 + 5.7, D0 + 6.1, { top: CREAM }); }
  /** A tall broken corner of a palace: fluted pilasters at its corners, a niche toward the seats, a cornice and a stepped top. */
  const pier = ([cx, cn], a, w, d, statueOn) => {
    const e = [cos(a), sin(a)], P = (u, v) => [cx + e[0] * u - e[1] * v, cn + e[1] * u + e[0] * v], rect = (o, u0 = -w, u1 = w) => [P(u0 - o, -d - o), P(u1 + o, -d - o), P(u1 + o, d + o), P(u0 - o, d + o)], H = D0 + 5;
    m.block(CREAM, rect(0.3), z - 0.6, D0 + 0.5); m.block(PLASTER, rect(0), D0 + 0.5, H);
    for (const u of [-1, 1]) for (const v of [-1, 1]) column(m, P(u * (w - 0.12), v * (d - 0.12)), D0 + 0.45, H, 0.36);
    m.block(PLASTER, rect(0.26), H, H + 0.42); m.block(PLASTER, rect(0.2), H + 0.42, H + 0.8); m.block(CREAM, rect(0.42), H + 0.8, H + 0.92); m.block(CREAM, rect(0.68), H + 0.92, H + 1.12, { top: "copper #8fa79b" });
    for (const v of [-1, 1]) for (let u = -w - 0.3; u <= w + 0.3; u += 0.32) k.square(CREAM, ...P(u, v * (d + 0.36)), [[0.08, H + 0.66], [0.08, H + 0.8]], (a * 180) / PI);
    m.block(PLASTER, rect(-0.1, -w + 0.1, statueOn ? w : w * 0.3), H + 1.12, H + 1.75, { top: "copper #8fa79b" }); if (statueOn) { m.block(PLASTER, rect(-0.45), H + 1.75, H + 2.3, { top: CREAM }); m.body(SAND, figure("standing", 1), [cx, cn], H + 2.28, 0, 0.92); }
    // Garlands between the capitals, and the niche with its small gable.
    for (const [v, f] of [[1, 1], [-1, -1]]) {
      for (let i = 0; i < 8; i++) { const g = (t) => { const u = (w - 0.75) * (2 * t - 1); return [P(u, f * (d + 0.02)), H - 0.25 - 0.32 * (1 - (2 * t - 1) ** 2)]; }, [p, h0] = g(i / 8), [q, h1] = g((i + 1) / 8); m.bar("stone #e2dccd", p, q, h0, h1, 0.2); }
      const box = (name, u0, u1, y0, y1, o) => m.block(name, [P(u0, v * (d - 0.02)), P(u1, v * (d - 0.02)), P(u1, v * (d + o)), P(u0, v * (d + o))], y0, y1);
      box("stone #8f8a7e", -0.45, 0.45, D0 + 1.5, D0 + 3.4, 0.03); for (const u of [-0.55, 0.55]) box(CREAM, u - 0.1, u + 0.1, D0 + 1.4, D0 + 3.45, 0.14); box(CREAM, -0.75, 0.75, D0 + 1.25, D0 + 1.42, 0.22); box(CREAM, -0.75, 0.75, D0 + 3.45, D0 + 3.6, 0.2);
      const T = [P(-0.8, v * (d + 0.2)), P(0.8, v * (d + 0.2)), P(0, v * (d + 0.2))].map(([x, q], i) => [x, D0 + (i === 2 ? 4 : 3.6), -q]); k.s.tri(CREAM, ...(f > 0 ? [T[1], T[0], T[2]] : T));
      m.body(SAND, figure("standing", 0), P(0, v * (d + 0.02)), D0 + 1.45, a + (f * PI) / 2, 0.92);
    }
  };
  pier([1722.95, -2931.25], -0.45, 1.55, 0.85, true); pier([1722.2, -2912.9], 0.44, 1.4, 0.95, false);
  // The arch beside the taller ruin.
  {
    const A = [1721.2, -2932.3], B = [1718.95, -2937.1], l = hypot(B[0] - A[0], B[1] - A[1]), e = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], T = 0.62, top = D0 + 5.4, c = l / 2 - 0.1, r = 1.35, spring = D0 + 2.9, f = (s) => ({ at: (u, h, o = 0) => { const v = s * (T + o); return [A[0] + e[0] * u - e[1] * v, h, -(A[1] + e[1] * u + e[0] * v)]; } }), Q = (name, s, ...p) => k.s.quad(name, ...(s > 0 ? p.reverse() : p));
    for (const s of [-1, 1]) {
      const F = f(s); for (const [u0, u1] of [[0, c - r], [c + r, l]]) Q(PLASTER, s, F.at(u0, z - 0.5), F.at(u1, z - 0.5), F.at(u1, top), F.at(u0, top));
      for (let i = 0; i < 16; i++) { const g = (j, q = r) => { const a = PI - (j / 16) * PI; return [c + q * cos(a), spring + q * sin(a)]; }, [a, b] = [g(i), g(i + 1)], [a1, b1] = [g(i, r + 0.35), g(i + 1, r + 0.35)]; Q(PLASTER, s, F.at(...a), F.at(...b), F.at(b[0], top), F.at(a[0], top)); Q(CREAM, s, F.at(...a, 0.07), F.at(...b, 0.07), F.at(...b1, 0.07), F.at(...a1, 0.07)); if (s > 0) k.s.quad(CREAM, f(1).at(...a, 0.07), f(-1).at(...a, 0.07), f(-1).at(...b, 0.07), f(1).at(...b, 0.07)); }
    }
    const c1 = (u, v) => [A[0] + e[0] * u - e[1] * v, A[1] + e[1] * u + e[0] * v]; for (const u of [c - r, c + r]) m.panel(CREAM, c1(u, -T), c1(u, T), z - 0.5, spring); m.panel(PLASTER, c1(l, -T), c1(l, T), z - 0.5, top);
    m.block(CREAM, [c1(-0.1, -T - 0.12), c1(l + 0.12, -T - 0.12), c1(l + 0.12, T + 0.12), c1(-0.1, T + 0.12)], top, top + 0.22, { top: "copper #8fa79b" }); m.block(PLASTER, [c1(0, -T), c1(l * 0.45, -T), c1(l * 0.45, T), c1(0, T)], top + 0.22, top + 0.9, { top: "copper #8fa79b" });
    for (let i = 0; i < 6; i++) { const o = 0.75 + i * 0.4; m.block(CREAM, [c1(c - 2.2, o), c1(c + 2.2, o), c1(c + 2.2, o + 0.42), c1(c - 2.2, o + 0.42)], z - 1, z + 1.05 - i * 0.18); }
  }
  // The lion on the left, and the actors' wooden houses behind the ruins.
  m.block("stone #c6c0b2", [[1723.7, -2912.1], [1726.9, -2910.6], [1727.5, -2911.9], [1724.4, -2913.4]], z - 1, z + 1.25); m.body(SAND, figure("lion"), [1725.6, -2912], z + 1.23, -0.43, 0.98);
  for (const [r, doors] of [[[[1709.8, -2931.1], [1716, -2931.7], [1717.7, -2933.6], [1717.5, -2938.7], [1720.3, -2939], [1720, -2943.6], [1713.1, -2943.1], [1709.3, -2938.5]], 1], [[[1706.1, -2903.8], [1712.2, -2903.1], [1712.7, -2906.9], [1717.5, -2906.7], [1718.3, -2913.3], [1706.1, -2914.8]], 1]]) {
    const o = turning(r) < 0 ? [...r].reverse() : r, c = middle(o); m.block("wood #343a33", o, z - 0.5, z + 2.9, { cap: false });
    for (let h = 0.3; h < 2.8; h += 0.32) k.s.skin("wood #262b26", [z + h, z + h + 0.05].map((v) => o.map(([x, n]) => [c[0] + (x - c[0]) * 1.004, v, -(c[1] + (n - c[1]) * 1.004)])), { cap: false });
    k.s.skin("metal #93a0a3", [[1.05, 2.86], [1.05, 2.95], [0.25, 3.65]].map(([g, h]) => o.map(([x, n]) => [c[0] + (x - c[0]) * g, z + h, -(c[1] + (n - c[1]) * g)])));
    o.forEach((a, i) => { const b = o[(i + 1) % o.length], l = hypot(b[0] - a[0], b[1] - a[1]), n = floor(l / 2.4); for (let j = 0; j < n * doors; j++) { const t = (j + 0.5) / n, e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], p = (u, v) => [a[0] + (b[0] - a[0]) * t + e[0] * u + e[1] * v, a[1] + (b[1] - a[1]) * t + e[1] * u - e[0] * v]; m.block("paint #dcdcd2", [p(-0.5, 0), p(-0.5, 0.05), p(0.5, 0.05), p(0.5, 0)], z + 0.95, z + 2.35); for (const u of [-0.23, 0.23]) m.block("glass #46525a", [p(u - 0.18, 0), p(u - 0.18, 0.07), p(u + 0.18, 0.07), p(u + 0.18, 0)], z + 1.05, z + 2.25); } });
  }
}

// ---------------------------------------------------------------- on the map
const SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/lazienki.mjs", FROM = "Paths, lawns, ponds, bridges, walls, benches, lamps and the places of the statues are from OpenStreetMap. The figures are a few simple shapes, not portraits of each statue. Colors and small details are estimated from openly licensed photos on Wikimedia Commons.";
/** From far away only a small landmark shows, so that a click on the park still finds the buildings. */
const mark = (spot, draw) => { const light = model(spot); draw(light); return light; };
const ALL = {
  "lazienki-amphitheatre": {
    make() { const spot = [1745, -2922], m = model(spot); common(m, "center"); amphitheatre(m); return { m, light: mark(spot, amphitheatre) }; },
    name: "Amphitheatre", building: "w128675829", replaces: ["w128675831", "w432044626", "w1433681688", "w1433681697", ...Array.from({ length: 23 }, (_, i) => `w${1433681664 + i}`)],
    notes: `Heights of the seats, walls, columns and ruins are measured from GUGiK's open laser scan of 2025. The middle of the park around it comes with it. ${FROM}`,
  },
};
Object.assign(ALL, {
  "lazienki-chopin": {
    make() { const spot = [1240, -2816], m = model(spot); common(m, "west"); chopin(m); small(m, "w808939025", [1345, -2836.6]); return { m, light: mark(spot, chopin) }; },
    name: "Fryderyk Chopin Monument", building: "w1448330230", notes: `The west of the park comes with it. The size of the monument is estimated from photos. ${FROM}`,
  },
  "lazienki-sobieski": {
    make() { const spot = [1600, -2540], m = model(spot); common(m, "north"); sobieski(m); small(m, "w336892508", [1478.3, -2581.8]); return { m, light: mark(spot, sobieski) }; },
    name: "John III Sobieski Monument", building: "w362283963", notes: `The north of the park, with the Chinese gazebo, comes with it. The size of the monument is estimated from photos. ${FROM}`,
  },
  "lazienki-south": {
    make() { const spot = [1480, -3200], m = model(spot), sphere = (q) => { const [x, n] = [1511.01, -3105.34], y = q.low(x, n); q.k.turned(PLINTH, x, n, [[1.2, y - 0.3], [1.2, y + 0.25]], 24); q.k.turned("copper #b08d4a", x, n, Array.from({ length: 17 }, (_, j) => [max(0.02, 0.95 * sin((j / 16) * PI)), y + 1.2 - 0.95 * cos((j / 16) * PI)]), 28); }; common(m, "south"); sphere(m); return { m, light: mark(spot, sphere) }; },
    name: "Sphere within Sphere", building: "w1428982669", notes: `The south of the park comes with it. ${FROM}`,
  },
});
const chosen = process.argv.slice(2), json = (f) => read(`${folder}${f}`), place = json("place.json");
for (const [id, o] of Object.entries(ALL)) {
  if (chosen.length && !chosen.includes(id)) continue;
  const { m, light } = o.make(), s = m.soup(), { corners, faces } = await lightShape(light.soup());
  const saved = { id, name: o.name, building: o.building, by: "pablo-mano", at: m.at, source: SELF, license: "ODbL-1.0", near: true, ...(o.partly && { partly: true }), replaces: o.replaces ?? [], notes: o.notes, corners, faces };
  const scene = json("scene.json"), outlines = outlinesOf(scene);
  if (!outlines.has(o.building)) outlines.set(o.building, []);
  saved.replaces = saved.replaces.filter((r) => outlines.has(r) || o.replaces.includes(r) && scene.models?.some((q) => q.name === id));
  const bad = checkModel(saved, `${id}.json`, { center: place.center, reach: scene.reach, outlines });
  if (bad.length) throw new Error(bad.join("\n"));
  const { full, small, faces: count, smallFaces } = await packNear(s, await sheetOf([]));
  writeFileSync(`${folder}near/${id}.bin`, full); writeFileSync(`${folder}near/${id}-small.bin`, small);
  saveModel(folder, saved);
  writeFileSync(`${folder}scene.json`, JSON.stringify(addToScene(scene, saved, place.center)));
  const facts = json("facts.json"); facts[o.building] = { ...facts[o.building], name: facts[o.building]?.name ?? o.name };
  writeFileSync(`${folder}facts.json`, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
  console.log(`${o.name}: ${s.kind.length} triangles drawn, ${count} kept, ${Math.round(full.length / 1024)} KB, on a phone ${smallFaces} and ${Math.round(small.length / 1024)} KB, from far away ${faces.reduce((n, f) => n + (f.length - 2) / 3, 0)}`);
}
// The park's real trees, each as tall as the laser scan says, in place of the few that the map had.
if (!chosen.length || chosen.includes("trees")) {
  const file = `${folder}trees.bin`, b = readFileSync(file), list = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), kept = [], park = D.park.map(meters);
  for (let i = 0; i < list.length; i += 3) { const p = [list[i] / 2, list[i + 1] / 2]; if (!park.some((r) => inRing(p, r))) kept.push(list[i], list[i + 1], list[i + 2]); }
  writeFileSync(file, Buffer.from(Int16Array.from([...D.trees, ...kept]).buffer));
  console.log(`Trees: ${D.trees.length / 3} in the park, ${kept.length / 3} elsewhere`);
}

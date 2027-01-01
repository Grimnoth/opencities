// Airport pavement, in meters east and south. Cut before packing so
// even a long stripe follows the ground, including its finer squares.
import { ShapeUtils, Vector2 } from "three";
import { boxOf, inside, middle, project, sites } from "./geo.mjs";
import { clipBox } from "./shapes.mjs";

export function axis([x, z], [u, v]) {
  const length = Math.hypot(u - x, v - z), dx = (u - x) / length, dz = (v - z) / length;
  return { length, dx, dz, along: (a, b) => (a - x) * dx + (b - z) * dz,
    at: (d, w = 0) => [x + d * dx - w * dz, z + d * dz + w * dx] };
}
export const corners = (a, d, e, l, r) => [a.at(d, l), a.at(e, l), a.at(e, r), a.at(d, r)];

/** Bisect each turn so adjacent pieces meet without a gap. */
export function path(line, width, emit) {
  let before = axis(line[0], line[1]), left, right;
  line.forEach((p, i) => {
    const after = line[i + 1] ? axis(p, line[i + 1]) : before;
    const k = width * 0.5 / Math.max(0.5, 1 + before.dx * after.dx + before.dz * after.dz);
    const point = (side) => [p[0] - side * k * (before.dz + after.dz), p[1] + side * k * (before.dx + after.dx)];
    const a = point(-1), b = point(1);
    if (i) emit([left, a, b, right]);
    left = a; right = b; before = after;
  });
}

export function paving(folds) {
  const layers = [], half = folds?.half ?? 0;
  let east, north;
  function paint(points, ink, side = 0, cell = folds?.cell) {
    const coordinate = ([x, z]) => side === 0 ? x + half : side === 1 ? z + half : x + z + 2 * half;
    for (; cell && side < 3; side++) {
      const values = points.map(coordinate), lo = Math.min(...values), hi = Math.max(...values);
      const at = Math.round((lo + hi) / (cell * 2)) * cell;
      if (at <= lo + 1e-6 || at >= hi - 1e-6) continue;
      const a = [], b = [];
      let p = points.at(-1), r = coordinate(p) - at;
      for (const q of points) {
        const s = coordinate(q) - at;
        if (s * r < 0) {
          const t = r / (r - s), cross = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
          a.push(cross); b.push(cross);
        }
        if (s <= 0) a.push(q);
        if (s >= 0) b.push(q);
        p = q; r = s;
      }
      if (a.length >= 3) paint(a, ink, side, cell);
      if (b.length >= 3) paint(b, ink, side, cell);
      return;
    }
    if (folds?.fine && cell > folds.small) {
      const [x, z] = middle(points);
      if (folds.fine(Math.floor((x + half) / cell), Math.floor((z + half) / cell))) return paint(points, ink, 0, folds.small);
    }
    const ring = points.map(([x, z]) => [Math.round(x * 100), Math.round(-z * 100)]);
    const unique = ring.filter(([x, y], i) => x !== ring.at(i - 1)[0] || y !== ring.at(i - 1)[1]);
    if (unique.length < 3) return;
    if (layers.at(-1)?.[0] !== ink) { layers.push([ink]); east = north = 0; }
    const layer = layers.at(-1);
    layer.push(unique.length);
    for (const [x, y] of unique) { layer.push(x - east, y - north); east = x; north = y; }
  }
  return { layers, paint };
}

// Strokes in a 4 by 8 rectangle, read from the approach.
const glyphs = {
  0: [[0,0,0,8,4,8,4,0,0,0]], 1: [[0,6,2,8,2,0],[0,0,4,0]],
  2: [[0,8,4,8,4,4,0,4,0,0,4,0]], 3: [[0,8,4,8,4,0,0,0],[1,4,4,4]],
  4: [[0,8,0,4,4,4],[3,8,3,0]], 5: [[4,8,0,8,0,4,4,4,4,0,0,0]],
  6: [[4,8,0,8,0,0,4,0,4,4,0,4]], 7: [[0,8,4,8,1,0]],
  8: [[0,0,0,8,4,8,4,0,0,0],[0,4,4,4]], 9: [[4,4,0,4,0,8,4,8,4,0,0,0]],
  L: [[0,8,0,0,4,0]], C: [[4,8,0,8,0,0,4,0]], R: [[0,0,0,8,4,8,4,4,0,4],[1,4,4,0]],
};
const white = 0xe2e3de;
function mark({ ends, labels, offsets, width }, draw) {
  const a = axis(...ends), half = width / 2, scale = Math.min(1, width / 20, (a.length - offsets[0] - offsets[1]) / 240);
  const stripe = (...args) => draw(corners(a, ...args), white);
  for (const side of [-1, 1]) stripe(0, a.length, side * (half - 0.9), side * (half - 0.4));
  for (let d = offsets[0] + 100 * scale; d + 30 < a.length - offsets[1] - 100 * scale; d += 60) stripe(d, d + 30, -0.32, 0.32);
  for (const i of [0, 1]) {
    const at = (d, w) => i ? a.at(a.length - offsets[i] - d * scale, -w) : a.at(offsets[i] + d * scale, w);
    const band = (d, e, l, r) => draw([at(d, l), at(e, l), at(e, r), at(d, r)], white);
    if (offsets[i]) band(0, 1.8, -half, half);
    const count = width >= 60 ? 8 : width >= 45 ? 6 : width >= 30 ? 4 : width >= 23 ? 3 : 2, gap = half / (count + 0.5);
    for (const side of [-1, 1]) for (let j = 0; j < count; j++) band(6, 36, side * (j + 0.5) * gap, side * (j + 1) * gap);
    const text = labels[i] ?? "", digits = text.replace(/[LRC]$/, "");
    for (const [k, c] of [...text].entries()) for (const stroke of glyphs[c]) {
      const letter = k >= digits.length, offset = letter ? 0 : 6 * (k - (digits.length - 1) / 2);
      const line = [];
      for (let j = 0; j < stroke.length; j += 2) line.push(at((letter ? 68 : 46) + stroke[j + 1] * 1.8, (offset + stroke[j] - 2) * scale));
      path(line, 1.05 * scale, (q) => draw(q, white));
    }
  }
}

/** Convert the small geographic source file to the existing airfield layer for both map formats. */
export function airportPaving(data, place, folds, forest) {
  const { exact } = project(place.center), { paint, layers } = paving(folds), limit = place.reach;
  const local = ([lat, lon]) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) throw new Error("Invalid airport point");
    const [x, y] = exact({ lat, lon });
    if (!Number.isFinite(x + y) || Math.max(Math.abs(x), Math.abs(y)) > (limit + 10000) * 2) throw new Error("Airport point outside this map");
    return [x / 2, -y / 2];
  };
  const trees = [];
  if (forest && Number.isInteger(place.counts?.mappedTrees)) for (let i = place.counts.mappedTrees * 6; i < forest.length; i += 6) {
    trees.push([forest.readInt16LE(i) / 2, -forest.readInt16LE(i + 2) / 2, i]);
  }
  const { blocked, mark: clear } = sites(trees);
  const draw = (points, ink) => {
    const ring = points.every(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) <= limit) ? points :
      clipBox(points, [-limit, -limit, limit, limit]);
    if (!ring) return;
    if (trees.length && ink !== white && ink !== 0xe4be51) clear(...boxOf(ring), (q) => inside(q, ring));
    paint(ring, ink);
  };
  const runways = data.runways.map((r) => {
    const ends = r.ends.map(local), length = ends.length === 2 ? axis(...ends).length : 0;
    if (!(length >= 60 && length <= 7000 && Number.isFinite(r.width) && r.width >= 5 && r.width <= 150) || ![0, 2].includes(r.labels.length) ||
        !r.labels.every((v) => typeof v === "string" && /^(0?[1-9]|[12]\d|3[0-6])[LRC]?$/.test(v)) || r.offsets.length !== 2 ||
        (r.pavedBeyond !== undefined && (!r.record || !r.ways?.length || !Array.isArray(r.pavedBeyond) || r.pavedBeyond.length !== 2 || !r.pavedBeyond.every((v) => Number.isFinite(v) && v >= 0 && v <= 500))) ||
        !r.offsets.every((v) => Number.isFinite(v) && v >= 0) || r.offsets[0] + r.offsets[1] >= length) throw new Error("Invalid runway");
    return { ...r, ends };
  });
  const taxis = data.taxiways.map(({ points, width = 15 }) => {
    if (!(Number.isFinite(width) && width >= 2 && width <= 80)) throw new Error("Invalid taxiway width");
    const line = points.map(local).filter(([x, z], i, list) => !i || x !== list[i - 1][0] || z !== list[i - 1][1]);
    if (line.length < 2) throw new Error("Incomplete taxiway");
    return { line, width };
  });
  for (const { line, width } of taxis) path(line, width, (q) => draw(q, 0x69696b));
  for (const { points } of data.aprons) {
    const ring = points.map(local);
    if (ring.length < 3) throw new Error("Incomplete apron");
    for (const t of ShapeUtils.triangulateShape(ring.map(([x, z]) => new Vector2(x, z)), [])) draw(t.map((i) => ring[i]), 0xa69f94);
  }
  for (const { line } of taxis) path(line, 0.3, (q) => draw(q, 0xe4be51));
  for (const { ends, width, pavedBeyond: [before, after] = [0, 0] } of runways) {
    const a = axis(...ends);
    draw(corners(a, -before, a.length + after, -width / 2, width / 2), 0x525257);
  }
  for (const r of runways) mark(r, draw);
  if (!layers.some(([ink]) => ink === 0x525257)) throw new Error("Missing runway pavement");
  if (!blocked.size) return { layers };
  const removed = new Set([...blocked].map((q) => q[2])), kept = [];
  for (let i = 0; i < forest.length; i += 6) if (!removed.has(i)) kept.push(forest.subarray(i, i + 6));
  return { layers, trees: Buffer.concat(kept) };
}

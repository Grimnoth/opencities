// What the landmarks of Newcastle and Gateshead share: a bridge's own directions, boxes and bars along it, and the last step that puts a model on the map.
// `u` runs along a landmark from `from`, a [lat, lon], toward `facing`, in degrees counterclockwise from true east, and `v` to the left of that. Heights are meters above the sea, as in the Environment Agency's laser scan.
import { readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, shape } from "./tools.mjs";

const { PI, abs, cos, hypot, max, round, sin } = Math;
/** Reads a list of [spot, value] at any spot along it. */
export const between = (list) => (u) => {
  if (u <= list[0][0]) return list[0][1];
  for (let i = 1; i < list.length; i++) if (u <= list[i][0]) { const [[a, p], [b, q]] = [list[i - 1], list[i]]; return p + ((q - p) * (u - a)) / (b - a); }
  return list.at(-1)[1];
};
/** Cuts a stretch into even pieces of about `step` meters. */
export const pieces = (a, b, step) => { const n = max(1, round(abs(b - a) / step)); return Array.from({ length: n }, (_, i) => [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n]); };

/** `middle` is the model's own spot along `u`, and `zero` the height of its foot. `bend` is how far the middle line leaves the straight one. */
export function frame({ from, facing, middle = 0, zero, bend = () => 0 }) {
  const s = shape(), t = (facing * PI) / 180, C = cos(t), S = sin(t);
  const P = (u, v, y) => { const q = v + bend(u), a = u - middle; return [a * C - q * S, y - zero, -(a * S + q * C)]; };
  const spot = (u, v = 0) => { const q = v + bend(u), e = u * C - q * S, n = u * S + q * C; return [from[0] + n / 111320, from[1] + e / (111320 * cos((from[0] * PI) / 180))].map((x) => round(x * 1e6) / 1e6); };
  /** A flat piece that is seen from the side that `toward` points to, in the landmark's own directions [u, v, up]. */
  const flat = (m, corners, toward) => {
    const q = corners.map((c) => P(...c)), n = [0, 0, 0];
    q.forEach((a, i) => { const b = q[(i + 1) % q.length]; n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]); });
    const out = [toward[0] * C - toward[1] * S, toward[2], -(toward[0] * S + toward[1] * C)];
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) q.reverse();
    for (let i = 1; i + 1 < q.length; i++) s.tri(m, q[0], q[i], q[i + 1]);
  };
  const height = (h) => (typeof h === "function" ? h : () => h);
  const end = (m, u, v0, v1, low, high, w) => flat(m, [[u, v0, height(low)(u)], [u, v1, height(low)(u)], [u, v1, height(high)(u)], [u, v0, height(high)(u)]], [w, 0, 0]);
  /** A box along the bridge, between two heights that may change along it. `ends` leaves out the walls at its two ends. */
  const box = (m, u0, u1, v0, v1, low, high, { ends = true, under = true } = {}) => {
    const [a, b, c, d] = [height(low)(u0), height(low)(u1), height(high)(u0), height(high)(u1)];
    for (const [v, w] of [[v0, -1], [v1, 1]]) flat(m, [[u0, v, a], [u1, v, b], [u1, v, d], [u0, v, c]], [0, w, 0]);
    if (ends) { end(m, u0, v0, v1, low, high, -1); end(m, u1, v0, v1, low, high, 1); }
    flat(m, [[u0, v0, c], [u1, v0, d], [u1, v1, d], [u0, v1, c]], [0, 0, 1]);
    if (under) flat(m, [[u0, v0, a], [u1, v0, b], [u1, v1, b], [u0, v1, a]], [0, 0, -1]);
  };
  /** The same in short pieces, so it follows a slope and a bend. */
  const long = (m, u0, u1, v0, v1, low, high, step = 12, o = {}) => {
    for (const [a, b] of pieces(u0, u1, step)) box(m, a, b, v0, v1, low, high, { ...o, ends: false });
    end(m, u0, v0, v1, low, high, -1); end(m, u1, v0, v1, low, high, 1);
  };
  /** A straight bar from one spot to another, with a square section. `rod` leaves out its two ends, for bars that end inside something else. */
  const rod = (m, a, b, w, h = w, ends = false) => {
    const p = P(...a), q = P(...b), d = [0, 1, 2].map((i) => q[i] - p[i]), l = hypot(...d) || 1, e = d.map((v) => v / l), side = abs(e[1]) > 0.95 ? [S, 0, C] : [-e[2], 0, e[0]], n = hypot(...side), x = side.map((v) => v / n), y = [x[1] * e[2] - x[2] * e[1], x[2] * e[0] - x[0] * e[2], x[0] * e[1] - x[1] * e[0]];
    const at = (o, i, j) => o.map((v, k) => v + (x[k] * i * w) / 2 + (y[k] * j * h) / 2), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    k.forEach(([i, j], c) => { const [g, f] = k[(c + 1) % 4]; s.quad(m, at(q, i, j), at(q, g, f), at(p, g, f), at(p, i, j)); });
    if (ends) { s.quad(m, ...k.map(([i, j]) => at(p, i, j))); s.quad(m, ...k.toReversed().map(([i, j]) => at(q, i, j))); }
  };
  const bar = (m, a, b, w, h = w) => rod(m, a, b, w, h, true);
  /** A solid whose outline changes with its height: rings of [[u, v] corners, height], from the bottom up, with as many corners each. */
  const stack = (m, rings, top = true) => {
    for (let i = 1; i < rings.length; i++) {
      const [[p, y], [q, z]] = [rings[i - 1], rings[i]], n = p.length, area = p.reduce((a, b, j) => a + b[0] * p[(j + 1) % n][1] - b[1] * p[(j + 1) % n][0], 0), way = area < 0 ? -1 : 1;
      p.forEach((a, j) => { const k = (j + 1) % n, b = p[k]; let c = [[...a, y], [...b, y], [...q[k], z], [...q[j], z]].map((v) => P(...v)); if (way < 0) c = c.reverse(); s.quad(m, ...c); });
    }
    if (top) lid(m, ...rings.at(-1));
  };
  /** A flat top over any outline, also one that turns inward. */
  const lid = (m, outline, y, up = 1) => { const v = outline.map((p) => new Vector2(...p)); for (const t of ShapeUtils.triangulateShape(v, [])) flat(m, t.map((i) => [...outline[i], y]), [0, 0, up]); };
  /** How many triangles there are, and how high they reach, for a last look. */
  const count = () => { let n = 0, high = -1e9; for (const p of s.sets.values()) { n += p.length / 9; for (let i = 1; i < p.length; i += 3) high = max(high, p[i]); } return `${round(n)} triangles, ${(high + zero).toFixed(1)} m above the sea, ${s.sets.size} colors`; };
  return { s, P, spot, flat, box, long, bar, rod, stack, lid, count, at: spot(middle), zero, middle };
}
/** Four [u, v] corners, counterclockwise. `out` moves them all outward. */
export const rect = (u0, u1, v0, v1, out = 0) => [[u0 - out, v0 - out], [u1 + out, v0 - out], [u1 + out, v1 + out], [u0 - out, v1 + out]];
/** `n` corners on a circle or an oval, counterclockwise. */
export const ring = (u, v, r, n = 12, q = r, turn = 0) => Array.from({ length: n }, (_, i) => { const a = ((i + turn) / n) * 2 * PI; return [u + r * cos(a), v + q * sin(a)]; });

/** Saves the model as a .glb file when `place` names one, or puts it on the map. */
export async function put(s, place, o) {
  if (place.endsWith(".glb")) return writeFileSync(place, glb(s));
  const file = join(tmpdir(), "tyne-landmark.glb");
  writeFileSync(file, glb(s));
  await addLandmark(place, file, { by: "jasoncartwright", source: "https://environment.data.gov.uk/survey", license: "ODbL-1.0", credit: "Environment Agency, National LIDAR Programme", ...o }, console.log);
}
/** The map's lowest ground, from which a model's road counts its heights. */
export const lowest = (place) => (place.endsWith(".glb") ? 0 : JSON.parse(readFileSync(join(place, "scene.json"), "utf8")).hills.low);

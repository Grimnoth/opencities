// Thalassery's landmarks: original shapes drawn from OpenStreetMap outlines and openly licensed photos on Wikimedia Commons.
// Run with: node site/scripts/art/thalassery.mjs places/in/thalassery OUT_FOLDER [name ...]
// It saves a .glb file for each in OUT_FOLDER and puts it on the map. DRAW_ONLY=1 leaves the map alone.
// The models follow the ground of the map, so run it again after the place is built again.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { inside, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { glb, mix, round as circle, shape } from "./tools.mjs";

const { PI, ceil, cos, hypot, max, min, round, sin } = Math;
const [folder, out, ...only] = process.argv.slice(2), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
const { center } = read("place.json"), { hills } = read("scene.json"), ground = groundOf(hills), base = groundFrom(hills), map = project(center);

const LATERITE = "ashlar #614738", DARK = "ashlar #55402f", COPING = "stone #5d4a3c", PAVED = "stone #94644a", SHADE = "stone #1d1815", GRASS = "paint #75853f";
const PLUM = "plaster #75494c", COAT = "paint #d9b21c", HAT = "paint #26272a", SKIN = "paint #c08a6e", WHITE = "plaster #ecebe4", OCHRE = "paint #c98a2e", GLASS = "glass #6d7f86", IRON = "metal #45464a";
const YELLOW = "plaster #e6d493", TILE = "roof #744636", DOOR = "paint #3d5a72", CONCRETE = "concrete #a39479", STAINED = "concrete #7d6a53", RUST = "metal #54392c", FOOT = "concrete #5a4d41";

/** Meters east and north, with a height, as the model's own [east, up, south]. */
const at = ([e, n], y) => [e, y, -n];
const lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)], far = (a, b) => hypot(b[0] - a[0], b[1] - a[1]);
/** The map's ground at meters east and north of a spot, in meters above the map's zero, as it is drawn and walked on. The builder's own `base` is up to half a meter off on a slope, and a model's own spot is measured from that. */
const groundAt = ([lat, lon]) => { const [x, y] = map.to({ lat, lon }); return (e, n) => ground(x / 2 + e, -y / 2 - n); };

/** A flat outline between two heights. Its points run counterclockwise. */
const prism = (s, m, points, y0, y1, top = m, base = false) => { const rings = [y0, y1].map((y) => points.map((p) => at(p, y))); s.skin(m, rings, { cap: false, base }); s.skin(top, [rings[1]]); };
/** A block along a line from `a` to `b`, from `v0` to `v1` meters to its right, with heights at both ends. */
function block(s, m, a, b, v0, v1, y0, y1, top = m) {
  const long = far(a, b), r = [(b[1] - a[1]) / long, -(b[0] - a[0]) / long], q = (p, v) => [p[0] + r[0] * v, p[1] + r[1] * v], [low0, low1] = [y0, y0].flat(), [up0, up1] = Array.isArray(y1) ? y1 : [y1, y1];
  const c = [q(a, v1), q(b, v1), q(b, v0), q(a, v0)], lows = [low0, low1, low1, low0].map((y, i) => at(c[i], y)), ups = [up0, up1, up1, up0].map((y, i) => at(c[i], y));
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.quad(m, lows[i], lows[j], ups[j], ups[i]); }
  s.quad(top, ...ups);
}
/** A line of points moved `d` meters to its right, with its corners kept sharp. */
function aside(line, d) {
  return line.map((p, i) => {
    const way = [[i - 1, i], [i, i + 1]].filter(([a, b]) => line[a] && line[b]).map(([a, b]) => { const l = far(line[a], line[b]); return [(line[b][1] - line[a][1]) / l, -(line[b][0] - line[a][0]) / l]; }), [u, v = u] = way, k = d / max(0.35, 1 + u[0] * v[0] + u[1] * v[1]);
    return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k];
  });
}
const strip = (s, m, low, high) => { for (let i = 0; i + 1 < low.length; i++) s.quad(m, low[i], low[i + 1], high[i + 1], high[i]); };

/** People on the site walk up a slope, however steep, but not over a step this high, so leaning walls stand upright up to here. */
const UPRIGHT = 1.3, GUARD = 1.25;
/** A fort wall with its outside on the right. Points are [east, north, top of the guard]. The outside leans in, a guard with gaps stands on top, and a walk runs behind it. */
function rampart(s, g, corners, { thick = 3.4, lean = 0.13, back = true, merlon = 3.4, gap = 0.55 } = {}) {
  const line = [], corner = [];
  corners.forEach((b, i) => {
    const a = corners[i - 1];
    if (a) { const n = max(1, round(far(a, b) / 6)); for (let k = 1; k < n; k++) line.push([...lerp(a, b, k / n), mix(a[2], b[2], k / n)]); }
    corner.push(line.length); line.push(b);
  });
  const feet = line.map((p, i) => min(...[1, 3].map((d) => g(...aside(line, d)[i])))), tall = line.map((p, i) => p[2] - GUARD), on = (d, y) => aside(line, d).map((p, i) => at(p, y(i)));
  // Sharp corners need the same lean on both sides, so the foot moves out by the wall's own height.
  const wide = max(...line.map((_, i) => max(0, tall[i] - feet[i] - UPRIGHT))) * lean, head = on(0, (i) => tall[i]);
  const foot = on(wide, (i) => feet[i] - 2.5), knee = on(wide, (i) => feet[i] + UPRIGHT);
  strip(s, LATERITE, foot, knee); strip(s, LATERITE, knee, head);
  const inner = on(-thick, (i) => tall[i]);
  strip(s, PAVED, on(0, (i) => tall[i]), inner);
  const base = aside(line, -thick).map((p) => at(p, g(...p) - 1.5));
  if (back) strip(s, DARK, base.toReversed(), inner.toReversed());
  for (const [i, turn] of [[0, 1], [line.length - 1, -1]]) { const end = [foot[i], base[i], inner[i], head[i], knee[i]]; for (let k = 1; k + 1 < end.length; k++) s.tri(LATERITE, end[0], ...(turn > 0 ? [end[k + 1], end[k]] : [end[k], end[k + 1]])); }
  // The guard: broad pieces with narrow gaps, each with a small opening for a musket.
  for (let c = 0; c + 1 < corners.length; c++) {
    const a = corners[c], b = corners[c + 1], long = far(a, b), n = max(1, round(long / (merlon + gap)));
    for (let k = 0; k < n; k++) {
      const t0 = k / n + (k ? gap / 2 / long : 0), t1 = (k + 1) / n - (k < n - 1 ? gap / 2 / long : 0), [p, q] = [t0, t1].map((t) => lerp(a, b, t)), [up, vp] = [t0, t1].map((t) => mix(a[2], b[2], t));
      block(s, LATERITE, p, q, -0.75, 0, [up - GUARD, vp - GUARD], [up, vp], COPING);
      const w = 0.16 / long, mid = (t0 + t1) / 2, y = mix(up, vp, 0.5);
      for (const v of [0.02, -0.77]) { const o = aside([a, b], v), e = [mid - w, mid + w].map((t) => lerp(o[0], o[1], t)); if (v < 0) e.reverse(); s.quad(SHADE, at(e[0], y - 0.85), at(e[1], y - 0.85), at(e[1], y - 0.45), at(e[0], y - 0.45)); }
    }
  }
}

/** A wall with a round-headed or pointed way through it. `u` counts meters along the wall from `a`, and the wall lies between `v0` and `v1` meters to the right. */
function arched(s, m, a, b, v0, v1, low, top, mid, gap, sill, rise, inside = SHADE, pointed = false) {
  const long = far(a, b), way = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], spot = (u) => [a[0] + way[0] * u, a[1] + way[1] * u], q = (u, y, v) => at([spot(u)[0] + way[1] * v, spot(u)[1] - way[0] * v], y), spring = rise - gap * (pointed ? 0.866 : 0.5), n = 12, up = (t) => (pointed ? Math.sqrt(max(0, 4 - (Math.abs(t) + 1) ** 2)) : Math.sqrt(max(0, 1 - t * t))) * gap / 2;
  block(s, m, a, spot(mid - gap / 2), v0, v1, low, top); block(s, m, spot(mid + gap / 2), b, v0, v1, low, top);
  if (sill > low) block(s, m, spot(mid - gap / 2), spot(mid + gap / 2), v0, v1, low, sill);
  const curve = Array.from({ length: n + 1 }, (_, i) => { const t = -cos((i / n) * PI); return [mid + (gap / 2) * t, spring + up(t)]; });
  curve.slice(1).forEach(([u1, y1], i) => { const [u0, y0] = curve[i]; s.quad(m, q(u0, y0, v1), q(u1, y1, v1), q(u1, top, v1), q(u0, top, v1)); s.quad(m, q(u1, y1, v0), q(u0, y0, v0), q(u0, top, v0), q(u1, top, v0)); s.quad(inside, q(u0, y0, v0), q(u1, y1, v0), q(u1, y1, v1), q(u0, y0, v1)); s.quad(m, q(u0, top, v1), q(u1, top, v1), q(u1, top, v0), q(u0, top, v0)); });
  return q;
}

/** One of the two soldiers in relief beside the gate's window. `q` puts [along, up, out] in place. */
function soldier(s, q, u, y, side) {
  const ball = (m, x, h, v, r, tall = r) => { const rings = [-0.9, -0.4, 0.2, 0.7, 0.98].map((k) => { const w = Math.sqrt(1 - k * k) * r; return Array.from({ length: 8 }, (_, i) => q(u + x + w * cos((i / 8) * 2 * PI), y + h + k * tall, v - w * sin((i / 8) * 2 * PI))); }); s.skin(m, rings, { base: true }); };
  const tube = (m, list) => s.skin(m, list.map(([x, h, r, d = r * 0.7]) => Array.from({ length: 8 }, (_, i) => q(u + x + r * cos((i / 8) * 2 * PI), y + h, 0.12 - d * sin((i / 8) * 2 * PI)))), { base: true });
  for (const x of [-0.14, 0.14]) { tube(HAT, [[x, 0, 0.13, 0.24], [x, 0.1, 0.12, 0.2], [x, 0.12, 0.08], [x, 0.42, 0.09]]); tube(WHITE, [[x, 0.42, 0.11], [x, 0.62, 0.12]]); }
  tube(COAT, [[0, 0.55, 0.36], [0, 1.02, 0.25], [0, 1.32, 0.27], [0, 1.5, 0.16]]); tube(HAT, [[0, 0.99, 0.27], [0, 1.05, 0.27]]);
  ball(SKIN, 0, 1.66, 0.14, 0.15, 0.17);
  tube(HAT, [[0, 1.77, 0.29, 0.22], [0, 1.81, 0.27, 0.2], [0, 1.9, 0.12, 0.1]]);
  // One hand on the hip, the other arm held out.
  for (const [x0, h0, x1, h1, x2, h2] of [[0.2, 1.4, 0.48, 1.12, 0.2, 1.02], [-0.2, 1.4, -0.44, 1.2, -0.62, 1.16]]) { const p = (x, h) => q(u + x * side, y + h, 0.2); s.bar(COAT, p(x0, h0), p(x1, h1), 0.16); s.bar(COAT, p(x1, h1), p(x2, h2), 0.14); ball(SKIN, x2 * side, h2, 0.24, 0.07); }
}

/** A tiled hall on four corners, listed counterclockwise with the long side first. The second long side may have a lower eave over an open walk with posts. Its paving follows the ground, so people can step onto it. */
function hall(s, g, [a, b, c, d], { eave, low = eave, ridge, posts = 0, hips = [1, 1], windows = 3.4 }) {
  const foot = [a, b, c, d].reduce((t, p) => t + g(...p) / 4, 0) + 0.45, under = foot - 2.5, mid0 = lerp(a, d, 0.5), mid1 = lerp(b, c, 0.5), long = far(a, b), deep = far(a, d), in0 = lerp(mid0, mid1, hips[0] * deep * 0.42 / long), in1 = lerp(mid1, mid0, hips[1] * deep * 0.42 / long), walk = posts ? 2.4 / deep : 0, d2 = lerp(d, a, walk), c2 = lerp(c, b, walk);
  prism(s, YELLOW, [a, b, c2, d2], under, foot + min(low, eave) - 0.1); 
  if (eave > low) {
    block(s, YELLOW, a, b, -0.4, 0, foot, foot + eave - 0.05);
    // The end walls rise with the eaves.
    const h = foot + low - 0.1; s.tri(YELLOW, at(b, h), at(c2, h), at(b, foot + eave - 0.05)); s.tri(YELLOW, at(d2, h), at(a, h), at(a, foot + eave - 0.05));
  }
  const path = (t, v) => { const p = lerp(lerp(d, c, t), lerp(d2, c2, t), v); return at(p, g(...p) + 0.08); };
  if (posts) {
    const n = max(1, round(long / posts)), OUT = -0.15;
    for (let i = 0; i < n; i++) { const [t, u] = [i / n, (i + 1) / n], deep = (p) => [p[0], p[1] - 0.8, p[2]]; s.quad(PAVED, path(u, 1), path(u, OUT), path(t, OUT), path(t, 1)); s.quad(PAVED, deep(path(u, OUT)), deep(path(t, OUT)), path(t, OUT), path(u, OUT)); }
    for (let i = 0; i <= n; i++) { const [x, y, z] = path(mix(0.01, 0.99, i / n), 0.12); s.box(YELLOW, x, z, 0.42, 0.42, y - 0.8, foot + low - 0.05); }
  }
  // Windows and doors, a little in front of the wall.
  const holes = (p, q, y0, y1, m) => { const l = far(p, q), n = max(1, round(l / windows)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, w = 0.55 / l; block(s, m, lerp(p, q, t - w), lerp(p, q, t + w), 0, 0.05, y0, y1); } };
  holes(a, b, foot + 1, foot + 2.5, DOOR); if (eave > 5) holes(a, b, foot + 4, foot + 4.9, SHADE); 
  // The doors to the open walk start at its paving.
  if (posts) for (let i = 0, n = max(1, round(long / windows)), w = 0.55 / long; i < n; i++) { const t = (i + 0.5) / n, y = path(t, 1)[1]; block(s, DOOR, lerp(c2, d2, 1 - t - w), lerp(c2, d2, 1 - t + w), 0, 0.05, y, y + 2.1); } else holes(c2, d2, foot + 0.3, foot + 2.3, DOOR);
  holes(b, c2, foot + 0.9, foot + 2.3, DOOR); holes(d2, a, foot + 0.9, foot + 2.3, DOOR);
  const [A, B, C, D] = aside([d, a, b, c, d, a], 0.7).slice(1, 5), E = (p, y) => at(p, foot + y), R0 = E(in0, ridge), R1 = E(in1, ridge), lo = 0.12;
  s.quad(TILE, E(A, eave), E(B, eave), R1, R0); s.quad(TILE, E(C, low), E(D, low), R0, R1); s.tri(TILE, E(B, eave), E(C, low), R1); s.tri(TILE, E(D, low), E(A, eave), R0);
  s.quad(DARK, E(D, low - lo), E(C, low - lo), E(B, eave - lo), E(A, eave - lo));
  [[A, eave], [B, eave], [C, low], [D, low]].forEach(([p, y], i, l) => { const [q, z] = l[(i + 1) % 4]; s.quad(TILE, E(p, y - lo), E(q, z - lo), E(q, z), E(p, y)); });
}

/** The fort's outline on the map, clockwise. */
const OUTLINE = [[0, 0], [30.5, 28], [54.4, 4], [104.2, -45.4], [118.9, -31.6], [138.8, -50.9], [122.5, -68.3], [110.4, -55.9], [53.8, -85.9], [44.2, -73.7], [52.7, -67.4], [30.2, -44.4], [-0.7, -12.8], [-14.4, -27], [-34.6, -7.5], [-14.2, 12.9]];
/** The two long buildings inside, each with an open walk along its last side. Any roof stops people on the site, so the walks are ways through, out to the edge of the eaves. */
const HALLS = [[[4.2, -6.5], [35.1, -38.5], [41.1, -32.8], [10.2, -0.8]], [[27.9, 16.3], [4.2, -6.5], [15.9, -18.6], [39.6, 4.2]]];
const WALKS = HALLS.map(([a, b, c, d]) => ({ width: 3.2, height: 3, ends: aside([lerp(d, c, -1.2 / far(c, d)), lerp(c, d, -1.2 / far(c, d))], -0.8) }));
/** Thalassery Fort. Meters east and north of the outline's first corner, heights above the map's zero. */
function fort(spot) {
  const s = shape(), g = groundAt(spot);
  const WEST = 27, EAST = 23;
  // The outline runs clockwise on the map. Turned around, its outside is on the right.
  const gateA = [51.2, 7.2], gateB = [57.7, 0.75];
  rampart(s, g, [gateA.concat(25), [30.5, 28, 25], [0, 0, 25.4]]);
  rampart(s, g, [[104.2, -45.4, 22.6], gateB.concat(24.6)]);
  rampart(s, g, [[-0.7, -12.8, 25], [30.2, -44.4, 24.2], [52.7, -67.4, 21.4], [44.2, -73.7, 21.2], [53.8, -85.9, 20.6], [110.4, -55.9, 20.6]]);
  // The two high bastions, filled with earth and grassed on top.
  const west = [[0, 0], [-14.2, 12.9], [-34.6, -7.5], [-14.4, -27], [-0.7, -12.8]], east = [[110.4, -55.9], [122.5, -68.3], [138.8, -50.9], [118.9, -31.6], [104.2, -45.4]];
  for (const [ring, top] of [[west, WEST], [east, EAST]]) {
    rampart(s, g, ring.map((p) => [...p, top]), { back: false });
    const lawn = aside(ring, -3.4);
    // Its back wall, toward the courtyard.
    s.skin(GRASS, [[ring[0], ...lawn.slice(1, -1), ring.at(-1)].map((p) => at(p, top - GUARD + 0.02))]);
    const [a, b] = [ring.at(-1), ring[0]]; block(s, DARK, a, b, -0.8, 0, min(g(...a), g(...b)) - 2, top - GUARD + 0.02, COPING);
  }
  // The gate: laterite below, and above it the plum-red front with an arched opening between two soldiers.
  const door = g(54.4, 4), [a, b] = [lerp(gateB, gateA, -0.12), lerp(gateB, gateA, 1.12)], wide = far(a, b), mid = wide / 2, ledge = 24;
  arched(s, LATERITE, a, b, -3.8, 0.9, door - 2.5, ledge, mid, 2.9, door - 2.5, door + 4.1);
  const q = arched(s, PLUM, a, b, -0.4, 0.75, ledge, ledge + 2.75, mid, 1.75, ledge + 1.05, ledge + 2.5, PLUM), along = (m, u0, u1, v0, v1, y0, y1) => { const w = (u) => lerp(a, b, u / wide); block(s, m, w(u0), w(u1), v0, v1, y0, y1); };
  along(PLUM, -0.1, wide + 0.1, -0.4, 0.98, ledge - 0.02, ledge + 0.2);
  for (const side of [-1, 1]) {
    const u = (x) => mid + side * x, part = (x0, x1, v, y0, y1) => along(PLUM, min(u(x0), u(x1)), max(u(x0), u(x1)), 0.75, v, ledge + y0, ledge + y1);
    part(0.95, 1.55, 0.9, 0.2, 1.55); part(0.9, 1.6, 0.98, 1.55, 1.7);
    part(3.4, mid, 0.9, 0.2, 2.2); part(3.35, mid + 0.05, 1, 2.2, 2.35); part(1, mid + 0.02, 0.9, 2.42, 2.55); part(1, mid + 0.06, 1.05, 2.55, 2.78);
    soldier(s, (x, y, v) => q(x, y, 0.75 + v), u(2.45), ledge + 0.2, side);
    // A scroll beside the little gable.
    const ring = (r, v) => Array.from({ length: 14 }, (_, i) => q(u(0.62) + r * cos((i / 14) * 2 * PI), ledge + 2.98 + r * sin((i / 14) * 2 * PI), v)); s.skin(PLUM, [ring(0.34, 0.1), ring(0.34, 0.85)], { base: true }); s.skin(PLUM, [ring(0.16, 0.85), ring(0.12, 0.95)]);
  }
  along(PLUM, mid - 0.45, mid + 0.45, 0, 0.75, ledge + 2.75, ledge + 3.2);
  const knob = q(mid, ledge + 3.2, 0.4); s.skin(PLUM, [[0.1, 0], [0.22, 0.12], [0.24, 0.26], [0.12, 0.42]].map(([r, y]) => circle(r, knob[1] + y, 10, knob[0], knob[2])));
  // Pillars on the gate's inner side.
  for (const x of [-1.9, 1.9]) along(PLUM, mid + x - 0.3, mid + x + 0.3, -4.1, -3.8, door - 1, door + 4.6);
  // Inside the west bastion: steps up along the wall, and a small vaulted cell beside them.
  const steps = [[12.6, -20], [3.6, -10.8]], low = g(...steps[0]); block(s, PAVED, steps[0], steps[1], -1.3, 1.3, low - 1.5, [low - 0.2, WEST - GUARD], PAVED);
  block(s, LATERITE, steps[1], [-0.6, -6.6], -1.3, 1.3, low - 1.5, WEST - GUARD, PAVED);
  for (const v of [-1.5, 1.3]) block(s, LATERITE, steps[0], steps[1], v, v + 0.3, low - 1.5, [low + 0.4, WEST - GUARD + 0.7], COPING);
  // The buildings inside.
  hall(s, g, HALLS[0], { eave: 6, low: 3.3, ridge: 8, posts: 3.4 });
  hall(s, g, HALLS[1], { eave: 5, low: 3.3, ridge: 8.2, posts: 3.6 });
  hall(s, g, [[70.5, -15.3], [56.3, -1.2], [49.9, -7.7], [64.1, -21.8]], { eave: 3.1, ridge: 5.4 });
  // The raised platform with three steps on the lawn, and the sloping wall end behind it.
  const lawn = [70, -50], up = g(...lawn); block(s, LATERITE, [66, -46], [74, -54], -2.3, 2.3, up - 1.5, up + 1, PAVED); for (const k of [0, 1, 2]) block(s, LATERITE, [68, -48], [72, -52], 2.3, 2.3 + 0.35 * (3 - k), up - 1.5, up + 0.3 * (k + 1), PAVED);
  const ramp = [[84, -63.5], [90, -60.3]], rg = g(...ramp[0]); block(s, LATERITE, [80, -65.6], ramp[0], -1.6, 1.6, rg - 1.5, [rg + 0.4, rg + 4.6], COPING); block(s, LATERITE, ramp[0], ramp[1], -1.6, 1.6, rg - 1.5, rg + 4.6, COPING); block(s, LATERITE, ramp[1], [94, -58.2], -1.6, 1.6, rg - 1.5, [rg + 4.6, rg + 0.4], COPING);
  // The domed chamber with its vaulted entrance and stone knob, on the east bastion.
  const [de, dn] = [124, -52], y = EAST - GUARD; s.skin(DARK, [[2.7, 0], [2.6, 2.3]].map(([r, h]) => circle(r, y + h, 24, de, -dn)), { cap: false });
  s.skin(COPING, [[2.6, 2.3], [2.45, 2.75], [2, 3.45], [1.3, 4], [0.7, 4.25], [0.62, 4.35], [0.62, 4.5], [0.45, 4.55], [0.5, 4.8], [0.42, 5.1], [0.15, 5.3]].map(([r, h]) => circle(r, y + h, 24, de, -dn)));
  { const c = 9, outline = [[-1.6, 0], ...Array.from({ length: c }, (_, i) => [-1.6 * cos((i / (c - 1)) * PI), 1.2 + 1.35 * sin((i / (c - 1)) * PI)]), [1.6, 0]], at2 = ([x, h], e) => [e, y + h, -(dn + x)];
    const [e0, e1] = [de - 4.8, de - 2]; for (let i = 0; i + 1 < outline.length; i++) s.quad(DARK, at2(outline[i], e0), at2(outline[i], e1), at2(outline[i + 1], e1), at2(outline[i + 1], e0));
    const mid2 = at2([0, 0.6], e0); for (let i = 0; i + 1 < outline.length; i++) s.tri(DARK, mid2, at2(outline[i], e0), at2(outline[i + 1], e0));
    const arch = [[-0.55, 0], ...Array.from({ length: 7 }, (_, i) => [-0.55 * cos((i / 6) * PI), 1.45 + 0.45 * sin((i / 6) * PI)]), [0.55, 0]], m2 = at2([0, 0.8], e0 - 0.04); for (let i = 0; i + 1 < arch.length; i++) s.tri(SHADE, m2, at2(arch[i], e0 - 0.04), at2(arch[i + 1], e0 - 0.04)); }
  return s;
}

/** The lighthouse on the fort's west bastion: a white drum, a gallery with a rail, and a lantern under an orange dome. */
function lighthouse(spot) {
  const s = shape(), g = groundAt(spot), y = 27 - GUARD, drum = (m, list, o) => s.skin(m, list.map(([r, h]) => circle(r, y + h, 28)), o);
  drum(WHITE, [[2.35, g(0, 0) - y - 0.5], [2.35, 0.4], [2.2, 0.5], [2.05, 3.4]], { cap: false }); drum("paint #55565a", [[2.05, 3.4], [2.3, 3.5], [2.3, 3.7], [2.05, 3.75]], { cap: false });
  drum(WHITE, [[2.05, 3.75], [2.0, 4.6], [2.5, 4.85], [2.5, 5]]);
  const rail = 2.4; for (const h of [5.5, 6]) { const r = circle(rail, y + h, 28); r.forEach((p, i) => s.bar(IRON, p, r[(i + 1) % 28], 0.05)); } circle(rail, y + 5, 14).forEach((p) => s.bar(IRON, p, [p[0], y + 6, p[2]], 0.06));
  drum(WHITE, [[1.25, 5], [1.25, 5.7]]); drum(GLASS, [[1.15, 5.7], [1.15, 7]], { cap: false }); circle(1.2, y + 5.7, 8).forEach((p) => s.bar(WHITE, p, [p[0], y + 7, p[2]], 0.1));
  drum(OCHRE, [[1.4, 7], [1.4, 7.12], [1.2, 7.5], [0.8, 7.9], [0.3, 8.12], [0.18, 8.2], [0.24, 8.4], [0.12, 8.6], [0.04, 9]], { base: true });
  return s;
}

/** A frame of its own for a building that stands at an angle: `x` meters along `way`, `y` meters to the left of it. */
const frame = ([e, n], way) => { const l = hypot(...way), u = [way[0] / l, way[1] / l]; return (x, y) => [e + u[0] * x - u[1] * y, n + u[1] * x + u[0] * y]; };
const rectIn = (F, x0, x1, y0, y1) => [F(x0, y0), F(x1, y0), F(x1, y1), F(x0, y1)];
/** A tiled roof over a rectangle in a frame, with its ridge along `x`. `hip` is how far the ridge stops short of each end: 0 makes a gable. A cap instead of a ridge when `cut` is given, for a roof with another on top. */
function roof(s, F, [x0, x1, y0, y1], eave, top, { hip = (y1 - y0) / 2, hips = [hip, hip], cut, gable = WHITE, m = TILE } = {}) {
  const P = (x, y, h) => at(F(x, y), h), mid = (y0 + y1) / 2, a = P(x0, y0, eave), b = P(x1, y0, eave), c = P(x1, y1, eave), d = P(x0, y1, eave);
  if (cut) { const e = P(x0 + cut, y0 + cut, top), f = P(x1 - cut, y0 + cut, top), g = P(x1 - cut, y1 - cut, top), h = P(x0 + cut, y1 - cut, top); s.quad(m, a, b, f, e); s.quad(m, b, c, g, f); s.quad(m, c, d, h, g); s.quad(m, d, a, e, h); }
  else { const e = P(x0 + hips[0], mid, top), f = P(x1 - hips[1], mid, top); s.quad(m, a, b, f, e); s.quad(m, c, d, e, f); s.tri(hips[1] ? m : gable, b, c, f); s.tri(hips[0] ? m : gable, d, a, e); }
  const t = 0.16, q = (x, y) => P(x, y, eave - t); s.quad(DARK, q(x0, y1), q(x1, y1), q(x1, y0), q(x0, y0));
  [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach((p, i, l) => { const o = l[(i + 1) % 4]; s.quad(m, q(...p), q(...o), P(...o, eave), P(...p, eave)); });
}
const pole = (s, m, [e, n], r, y0, y1, sides = 8) => s.skin(m, [[r, y0], [r, y1]].map(([k, y]) => circle(k, y, sides, e, -n)));

/** Gundert Bungalow: one low floor under a wide hipped roof, with a covered walk around it and a porch on round columns. The long front looks west. */
function bungalow(spot) {
  const s = shape(), g = groundAt(spot), F = frame([0, 0], [-17.6, -36]), y = [[0, 0], [40, 0], [40, 25], [0, 25]].reduce((t, p) => t + g(...F(...p)) / 4, 0) + 0.5, low = y - 3;
  const PINK = "plaster #d9ab8f", BAND = "plaster #8e3f33", box = (m, x0, x1, y0, y1, h0, h1, top) => prism(s, m, rectIn(F, x0, x1, y0, y1), h0, h1, top);
  box(BAND, 0, 40, 0.4, 25.6, low, y, PAVED); box(PINK, 2.8, 37.2, 3.2, 22.8, y, y + 3.5);
  roof(s, F, [-0.6, 40.6, -0.2, 26.2], y + 3.3, y + 10, { hip: 11 });
  for (const [side, d] of [[0.7, 1], [25.3, -1]]) for (let i = 0; i <= 11; i++) { const x = 0.7 + i * 3.51; if (d > 0 && x > 14.5 && x < 26) continue; box(PINK, x - 0.22, x + 0.22, side - 0.22, side + 0.22, y, y + 3.2); if (i % 3 !== 1) box(BAND, x + 0.22, min(39.5, x + 3.3), side - 0.1, side + 0.1, y, y + 0.75); }
  for (const x of [0.7, 39.3]) for (let i = 1; i < 7; i++) box(PINK, x - 0.22, x + 0.22, 0.7 + i * 3.51 - 0.22, 0.7 + i * 3.51 + 0.22, y, y + 3.2);
  for (let i = 0; i < 9; i++) { const x = 5 + i * 3.75; block(s, DOOR, F(x + 0.55, 3.2), F(x - 0.55, 3.2), -0.05, 0, y + 0.1, y + 2.3); block(s, DOOR, F(x - 0.55, 22.8), F(x + 0.55, 22.8), -0.05, 0, y + 0.1, y + 2.3); }
  // The porch, on the west side.
  box(BAND, 15.4, 25.6, -7, 0.4, low, y - 0.1, PAVED); roof(s, F, [14.6, 26.4, -7.8, 2.6], y + 4.1, y + 7, { hip: 4.6 });
  for (const x of [16.1, 24.9]) for (const v of [-6.3, -3.2]) for (const k of [-0.5, 0.5]) pole(s, PINK, F(x + k, v), 0.36, y - 0.1, y + 4, 12);
  // The small wing at the south end.
  box(PINK, 40, 46.6, 5, 14.6, low, y + 2.9); roof(s, F, [38.4, 47.2, 4.5, 15.1], y + 2.9, y + 5.4, { hips: [0, 4] });
  return s;
}

/** St John's English Church: white walls with buttresses and pointed windows, a tiled roof between raised gables, a porch with open pointed arches to the north, and a chancel to the south. */
function church(spot) {
  const s = shape(), g = groundAt(spot), F = frame([-3.5, -2], [-9.2, -13.4]), y = g(...F(8, 5.8)) + 0.25, low = y - 2.5, L = 16.25, W = 11.7, E = 5.4, TOP = 9.8, P = (x, v, h) => at(F(x, v), y + h);
  const LIGHT = "plaster #f0eee6", WOOD = "paint #b99a62", STAIN = "glass #7f8f5a", box = (x0, x1, y0, y1, h0, h1) => prism(s, LIGHT, rectIn(F, x0, x1, y0, y1), h0, h1);
  /** A pointed shape on a wall: half its width, where it starts, where it bends and its tip. `v` puts [along, up] on the wall. */
  const pointed = (m, v, w, h0, h1, h2) => { const c = [[-w, h0], [w, h0], [w, h1], [w * 0.72, mix(h1, h2, 0.5)], [w * 0.36, mix(h1, h2, 0.82)], [0, h2], [-w * 0.36, mix(h1, h2, 0.82)], [-w * 0.72, mix(h1, h2, 0.5)], [-w, h1]]; for (let i = 1; i + 1 < c.length; i++) s.tri(m, v(...c[0]), v(...c[i]), v(...c[i + 1])); };
  box(0, L, 0, W, low, y + E); roof(s, F, [0.3, L - 0.3, -0.45, W + 0.45], y + E, y + TOP, { hips: [0, 0] });
  // Raised gables at both ends, and a small cross on the northern one.
  for (const [x, t] of [[0, 0.45], [L, -0.45]]) { const a = min(x, x + t), b = max(x, x + t), c = [[0, E - 0.4], [W, E - 0.4], [W, E + 0.25], [W / 2, TOP + 0.4], [0, E + 0.25]]; for (const [k, o] of [[b, 1], [a, -1]]) for (let i = 1; i + 1 < c.length; i++) { const q = [c[0], c[i], c[i + 1]].map(([v, h]) => P(k, v, h)); s.tri(LIGHT, ...(o > 0 ? q : q.reverse())); } for (let i = 1; i < 4; i++) { const [p, q] = [c[i], c[i + 1]]; s.quad(LIGHT, P(b, ...p), P(a, ...p), P(a, ...q), P(b, ...q)); } }
  s.bar(IRON, P(0.2, W / 2, TOP + 0.4), P(0.2, W / 2, TOP + 1.5), 0.1); s.bar(IRON, P(0.2, W / 2 - 0.3, TOP + 1.15), P(0.2, W / 2 + 0.3, TOP + 1.15), 0.1);
  for (const [v, o] of [[0, -1], [W, 1]]) {
    for (let i = 0; i <= 5; i++) { const x = i * (L / 5), a = max(0, x - 0.32), b = min(L, x + 0.32), v0 = o < 0 ? -0.75 : W, v1 = o < 0 ? 0 : W + 0.75; box(a, b, v0, v1, low, y + 3.1); box(a, b, o < 0 ? -0.4 : W, o < 0 ? 0 : W + 0.4, y + 3.1, y + 4.8); }
    for (let i = 0; i < 5; i++) { const x = (i + 0.5) * (L / 5), on = (d) => (u, h) => P(x - u * o, v + o * d, h); pointed(LIGHT, on(0.05), 0.95, 0.9, 3, 4.75); pointed(WOOD, on(0.08), 0.74, 1, 2.95, 4.45); pointed(STAIN, on(0.11), 0.62, 2.9, 3, 4.25); for (const k of [-0.3, 0.3]) { const w = on(0.11); s.quad(SHADE, w(k - 0.22, 1.1), w(k + 0.22, 1.1), w(k + 0.22, 2.75), w(k - 0.22, 2.75)); } }
  }
  // The porch: thick walls with an arch on three sides, under its own roof.
  const a0 = -4.1, b0 = 1.9, b1 = 9.8, R = [[F(0, b1), F(a0, b1), 2, 4.1], [F(a0, b1), F(a0, b0), 3.95, 7.9], [F(a0, b0), F(0, b0), 2.1, 4.1]];
  for (const [p, q, mid] of R) arched(s, LIGHT, q, p, -0.7, 0, low, y + 3.9, far(p, q) - mid, 2.3, low, y + 3.5, LIGHT, true);
  prism(s, PAVED, rectIn(F, a0, 0, b0, b1), low, y + 0.05); roof(s, F, [a0 - 0.4, 0, b0 - 0.4, b1 + 0.4], y + 3.9, y + 6.7, { hips: [0, 0] });
  pointed(DOOR, (u, h) => P(-0.04, W / 2 + u * -1, h), 0.95, 0.05, 2.1, 3.4);
  // The chancel, with three tall lights in its end wall.
  box(L, L + 4.1, 2, W - 2.2, low, y + 4.4); roof(s, F, [L, L + 4.5, 1.6, W - 1.8], y + 4.4, y + 7.6, { hips: [0, 0] });
  for (const [u, h] of [[-1, 3.8], [0, 4.3], [1, 3.8]]) { pointed(WOOD, (k, z) => P(L + 4.14, 5.75 + u + k, z), 0.42, 1.2, h - 0.8, h); pointed(STAIN, (k, z) => P(L + 4.17, 5.75 + u + k, z), 0.33, h - 1.1, h - 0.8, h - 0.12); }
  return s;
}

/** Thiruvangad Temple. The inner ring of roofs has the outline that satellites see, and the way in follows the paths and steps on the map: up from the pond, through a front with a stepped parapet, past an open hall and the flagpole. */
function temple(spot) {
  const s = shape(), g = groundAt(spot), F = frame([70.5, -50.7], [0.943, 0.333]), Y = 3.4, GOLD = "gold #c99a3a", RED = "plaster #8c4a38", CREAM = "plaster #d9c08a", BLACK = "stone #2c2a2a", COPPER = "roof #8a4f40";
  const y = g(...F(0, 0)) + 0.3, low = y - 3, box = (m, x0, x1, y0, y1, h0, h1, top) => prism(s, m, rectIn(F, x0, x1, y0, y1), h0, h1, top);
  // The ring: a yellow wall with a white edge, and a roof that slopes out over it.
  const X = 26.2, V = 17.5; box(CREAM, -X, X, -V, V, low, y + 2.5, PAVED); box(WHITE, -X - 0.25, X + 0.25, -V - 0.25, V + 0.25, y + 2.5, y + 2.75);
  roof(s, F, [-X, X, -V, V], y + 2.8, y + 5, { cut: 5 });
  // Inside it the roof falls again toward the court.
  { const P = (x, v, h) => at(F(x, v), h), o = [X - 5, V - 5], i = [X - 7.6, V - 7.6], c = ([a, b], h) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, q]) => P(p, q, h)), a = c(o, y + 5), b = c(i, y + 3.9); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; s.quad(TILE, a[k], a[n], b[n], b[k]); } s.quad(PAVED, ...b); }
  // The main shrine: a square building with two roofs, one over the other, and gilded knobs on its ridge.
  box(CREAM, -15, -4, -5.5, 5.5, y + 2, y + 6.2); roof(s, F, [-17, -2, -7.5, 7.5], y + 5, y + 7.6, { cut: 2.6, m: COPPER }); box(DARK, -14.2, -4.8, -4.7, 4.7, y + 7.5, y + 8.7);
  roof(s, F, [-15.8, -3.2, -6.3, 6.3], y + 8.6, y + 13, { hip: 4.6, m: COPPER });
  for (const x of [-10.9, -9.5, -8.1]) { const [e, n] = F(x, 0); s.skin(GOLD, [[0.05, 12.9], [0.2, 13.1], [0.24, 13.35], [0.08, 13.6], [0.03, 14.1]].map(([k, h]) => circle(k, y + h, 8, e, -n))); }
  // The long hall in front of it, with a gable toward the way in.
  box(CREAM, -2, 17, -4, 4, y + 2, y + 5.2); roof(s, F, [-3, 18.4, -6, 6], y + 4.4, y + 6.2, { cut: 1.9, m: COPPER }); box(DARK, -2, 16.6, -3.8, 3.8, y + 6.1, y + 6.9); roof(s, F, [-3.4, 17.8, -4.9, 4.9], y + 6.8, y + 9.6, { hips: [1.5, 0.9], m: COPPER });
  // The entrance in the ring, the flagpole, and the open hall with black pillars.
  box(CREAM, X - 5, X + 2.6, Y - 3.4, Y + 3.4, low, y + 3); roof(s, F, [X - 6, X + 3.4, Y - 4.4, Y + 4.4], y + 3, y + 6, { hips: [3, 0], gable: RED }); block(s, SHADE, F(X + 2.6, Y - 1), F(X + 2.6, Y + 1), 0, 0.05, y, y + 2.4);
  const ground2 = (x) => g(...F(x, Y)); { const [e, n] = F(36, Y), f = ground2(36); s.skin(LATERITE, [[1.3, f - 1], [1.3, f + 0.7], [0.8, f + 0.7], [0.8, f + 1.3]].map(([k, h]) => circle(k, h, 8, e, -n))); s.skin(GOLD, [[0.22, f + 1.3], [0.12, f + 15]].map(([k, h]) => circle(k, h, 10, e, -n))); for (let i = 0; i < 7; i++) s.skin(GOLD, [[0.3, f + 2.6 + i * 1.8], [0.3, f + 2.75 + i * 1.8]].map(([k, h]) => circle(k, h, 10, e, -n)), { base: true }); }
  const h = ground2(54) + 0.3; box(LATERITE, 47, 61, Y - 6, Y + 6, h - 2.5, h, PAVED); for (const v of [-5, -1.8, 1.8, 5]) for (let i = 0; i < 5; i++) { const p = F(48.2 + i * 2.95, Y + v); pole(s, BLACK, p, 0.3, h, h + 4.4); s.skin(BLACK, [[0.3, h + 3.8], [0.55, h + 4.2], [0.55, h + 4.4]].map(([k, z]) => circle(k, z, 8, p[0], -p[1]))); }
  roof(s, F, [45.8, 62, Y - 7.2, Y + 7.2], h + 4.4, h + 8, { hips: [5, 0], gable: RED });
  // The front above the pond: brick-red, with an arched opening, little towers and a stepped edge.
  const f = h; arched(s, RED, F(62.6, Y - 6.4), F(62.6, Y + 6.4), -1, 0, f - 3, f + 4.6, 6.4, 3, f - 3, f + 3.5, SHADE);
  for (const [w, h0, h1] of [[5.1, 4.6, 5.3], [3.8, 5.3, 6], [2.5, 6, 6.7]]) box(RED, 61.7, 62.5, Y - w, Y + w, f + h0, f + h1);
  arched(s, RED, F(62.5, Y - 1.4), F(62.5, Y + 1.4), -0.8, 0, f + 6.7, f + 9, 1.4, 1.2, f + 7, f + 8.5, RED);
  for (const [v, z] of [[-6.1, 4.6], [6.1, 4.6], [-4.7, 5.3], [4.7, 5.3], [-3.4, 6], [3.4, 6], [0, 9]]) { const [e, n] = F(62.1, Y + v); s.skin(RED, [[0.42, z], [0.42, z + 0.7], [0.55, z + 0.75], [0.4, z + 1.05], [0.1, z + 1.35], [0.04, z + 1.6]].map(([k, q]) => circle(k, f + q, 8, e, -n))); }
  for (const v of [-5.6, -2.3, 2.3, 5.6]) box(CREAM, 62.6, 62.85, Y + v - 0.3, Y + v + 0.3, f - 3, f + 4.6); box(CREAM, 62.6, 62.9, Y - 6.5, Y + 6.5, f + 4.35, f + 4.6);
  // Three tiled roofs step down over the stairs to the water, each with small gables.
  for (let i = 0; i < 3; i++) {
    const x0 = 64.2 + i * 5.2, x1 = x0 + 5.6, eave = f + 2.7 - i * 1.15, foot = ground2(x1) - 1.5; roof(s, F, [x0, x1, Y - 5.6 - i * 0.5, Y + 5.6 + i * 0.5], eave, eave + 0.01, { cut: 0.05, m: TILE });
    const P = (x, v, z) => at(F(x, v), z), w = 5.6 + i * 0.5; s.quad(TILE, P(x1, Y - w, eave), P(x1, Y + w, eave), P(x0, Y + w - 0.8, eave + 1.7), P(x0, Y - w + 0.8, eave + 1.7)); s.tri(TILE, P(x0, Y - w, eave), P(x1, Y - w, eave), P(x0, Y - w + 0.8, eave + 1.7)); s.tri(TILE, P(x1, Y + w, eave), P(x0, Y + w, eave), P(x0, Y + w - 0.8, eave + 1.7));
    for (const v of i ? [-2.7, 2.7] : [0]) { const a = P(x1 - 1.6, Y + v - 1.1, eave + 0.45), b = P(x1 - 1.6, Y + v + 1.1, eave + 0.45), t = P(x1 - 1.6, Y + v, eave + 1.5), k = P(x1 - 4.6, Y + v, eave + 1.42); s.tri(CREAM, a, b, t); s.tri(TILE, b, k, t); s.tri(TILE, k, a, t); }
    for (const v of [-1, 1]) for (const x of [x0 + 0.5, x1 - 0.5]) box(RED, x - 0.2, x + 0.2, Y + v * (w - 0.7) - 0.2, Y + v * (w - 0.7) + 0.2, foot, eave - 0.1);
    for (let k = 0; k < 4; k++) { const x = x0 + k * 1.3, z = f - 0.1 - (i * 4 + k) * 0.21; box(PAVED, x, x + 1.32, Y - 4, Y + 4, foot, max(z, foot + 0.1)); }
  }
  return s;
}

/** Overbury's Folly: a round laterite tower that leans in, with a door toward the park, windows high up, and a railed platform on top. */
function folly(spot) {
  const s = shape(), g = groundAt(spot), y = g(0, 0), tower = 6.8, R = (h) => mix(3.1, 2.45, h / tower), low = min(...circle(4, 0, 8).map(([e, , z]) => g(e, -z))) - 1.5;
  s.skin(LATERITE, [[R(0), low], [R(0), y + UPRIGHT], [R(tower), y + tower]].map(([r, h]) => circle(r, h, 32)), { cap: false });
  s.skin(WHITE, [[2.45, tower], [2.75, tower + 0.05], [2.75, tower + 0.25]].map(([r, h]) => circle(r, y + h, 32)));
  for (const h of [0.55, 1]) { const ring = circle(2.65, y + tower + 0.25 + h, 24); ring.forEach((p, i) => s.bar(IRON, p, ring[(i + 1) % 24], 0.05)); } circle(2.65, 0, 12).forEach(([e, , z]) => s.bar(IRON, [e, y + tower + 0.2, z], [e, y + tower + 1.25, z], 0.06));
  // The door faces the park, which runs north along the shore, as a photo from the tower shows. Photos show windows on this side only.
  const face = (a, w, h0, h1, m, off) => { const c = [cos(a), sin(a)], q = (u, h) => at([c[0] * (R(h) + off) - c[1] * u, c[1] * (R(h) + off) + c[0] * u], y + h); s.quad(m, q(-w, h0), q(w, h0), q(w, h1), q(-w, h1)); };
  const door = 1.41; face(door, 0.6, 0.1, UPRIGHT, SHADE, 0.2); face(door, 0.6, UPRIGHT, 2.2, SHADE, 0.2); face(door, 0.75, 2.2, 2.4, WHITE, 0.22);
  for (const turn of [-1.05, 0, 1.05]) { const a = door + turn; face(a, 0.42, 4.7, 5.9, WHITE, 0.06); face(a, 0.33, 4.8, 5.8, GLASS, 0.1); }
  return s;
}

/** The old pier. `t` counts meters from the shore, `v` meters to the left. */
const PIER = { spot: [11.7454, 75.4886], shore: [74, 7.2], end: [-0.95, -134.8], deck: 5.6 }, LONG = far(PIER.shore, PIER.end), flat = (t, v) => { const u = [(PIER.end[0] - PIER.shore[0]) / LONG, (PIER.end[1] - PIER.shore[1]) / LONG]; return [PIER.shore[0] + u[0] * t - u[1] * v, PIER.shore[1] + u[1] * t + u[0] * v]; };
function pier() {
  const s = shape(), P = (t, v, h) => at(flat(t, v), h), slab = (m, t0, t1, v0, v1, h0, h1, top = m) => prism(s, m, [[t0, v0], [t1, v0], [t1, v1], [t0, v1]].map(([t, v]) => flat(t, v)), h0, h1, top, true), D = PIER.deck;
  // The outline on the map is a little wider for its outer 69 meters.
  for (const [t0, t1, w] of [[0, 91.5, 4.9], [91.5, LONG, 5.6]]) {
    slab(CONCRETE, t0, t1, -w, w, D - 0.28, D, CONCRETE); for (const v of [-1, 1]) { slab(STAINED, t0, t1, v > 0 ? w - 0.35 : -w, v > 0 ? w : 0.35 - w, D, D + 0.22); slab(STAINED, t0, t1, v * (w - 0.9) - 0.22, v * (w - 0.9) + 0.22, D - 0.85, D - 0.28); }
    slab(STAINED, t0, t1, -0.2, 0.2, D - 0.8, D - 0.28);
    const n = round((t1 - t0) / 4.6);
    for (let i = 0; i < n; i++) {
      const t = t0 + ((i + 0.5) * (t1 - t0)) / n; slab(STAINED, t - 0.18, t + 0.18, 0.9 - w, w - 0.9, D - 0.8, D - 0.28);
      for (const v of [0.9 - w, 0, w - 0.9]) {
        const foot = 1.5 + 0.35 * sin(i * 7.3 + v); slab(FOOT, t - 0.42, t + 0.42, v - 0.42, v + 0.42, -2, foot); const [e, k] = flat(t, v);
        s.skin(RUST, [[0.17, foot], [0.15, D - 1.25], [0.32, D - 0.85]].map(([r, h]) => circle(r, h, 8, e, -k)), { cap: false });
      }
      if (i % 3 === 1) slab(RUST, t - 0.08, t + 0.08, 0.9 - w, w - 0.9, 1.9, 2.1);
    }
  }
  return s;
}
/** Where people walk on the pier. */
const floor = [9, ...[0, LONG - 0.8].flatMap((t) => { const [x, y] = map.to({ lat: PIER.spot[0], lon: PIER.spot[1] }), [e, n] = flat(t, 0); return [round(x + e * 2), round(y + n * 2), +(2 * (PIER.deck - (hills.low ?? 0))).toFixed(1)]; })];

const LANDMARKS = {
  "thalassery-fort": {
    spot: [11.7483754, 75.4861655], draw: fort, name: "Thalassery Fort", building: "w383475134", hollow: true, terrainFit: true, replaces: ["w882015800", "w965605756"], gates: [{ width: 2.8, height: 4, ends: [[56.2, 5.8], [50.4, 0]] }, ...WALKS],
    notes: "The author's own model. The walls, the buildings inside and the gate stand where OpenStreetMap has them, and their look follows openly licensed photos. Heights are estimated from the photos: the outer walls about 7 to 9 m. A domed chamber, a platform on the lawn and a sloping wall end are in the photos too, but where they stand is an estimate.",
  },
  "thalassery-lighthouse": { spot: [11.7482279, 75.4859879], draw: lighthouse, name: "Thalassery Lighthouse", building: "w1561016130", terrainFit: true, notes: "The author's own model. It stands on the fort's west bastion. Its width is from OpenStreetMap, and its height of about 9 m above the bastion is estimated from photos." },
  "overburys-folly": { spot: [11.7503421, 75.4843368], draw: folly, name: "Overbury's Folly", building: "n1668662467", terrainFit: true, notes: "The author's own model. OpenStreetMap has only a point here. The tower's size, about 6 m wide and 7 m tall, is estimated from people in openly licensed photos. Its door faces the park along the shore, as a photo taken from the tower shows." },
  "gundert-bungalow": { spot: [11.7679961, 75.4806781], draw: bungalow, name: "Gundert Bungalow", building: "w886603920", terrainFit: true, notes: "The author's own model, on OpenStreetMap's outline. The hipped roof, the covered walk and the porch follow one openly licensed photo of the front. Heights are estimated from it. No photo shows the back and the south wing, so their look is an estimate." },
  "st-johns-english-church": { spot: [11.7478253, 75.4859828], draw: church, name: "St John's English Church", building: "w383474094", terrainFit: true, notes: "The author's own model, on OpenStreetMap's outline. Walls, windows, buttresses and the porch follow openly licensed photos from 2025. Heights are estimated from them. Three windows are in the picture, and five fit the wall's length. No photo shows the far side, the porch's front and the chancel, so their look is an estimate." },
  "thiruvangad-temple": { spot: [11.7458889, 75.5028936], draw: temple, name: "Thiruvangad Temple", building: "w713458745", terrainFit: true, notes: "The author's own model. The ring of roofs stands on the outline seen by satellites, and the way in follows OpenStreetMap's paths and steps. The roofs, the front and the stairs to the pond follow two openly licensed photos. Heights, and the places of the shrine, the halls and the flagpole, are estimated from them. The entrance in the ring and the court inside aren't in the photos and are estimates too." },
  "thalassery-pier": { spot: PIER.spot, draw: pier, name: "Thalassery Pier", building: "w389387875", terrainFit: true, notes: "The author's own model, on OpenStreetMap's outline. The height of the deck and the number of columns are estimated from openly licensed photos." },
};

for (const [id, { spot, draw, gates, ...o }] of Object.entries(LANDMARKS)) {
  if (only.length && !only.includes(id)) continue;
  mkdirSync(out, { recursive: true });
  // Drawings use heights above the map's zero. The map counts a model's height from the ground at its own spot.
  const s = draw(spot), g = groundAt(spot), own = base(map.to({ lat: spot[0], lon: spot[1] })), file = join(out, `${id}.glb`);
  for (const p of s.sets.values()) for (let i = 1; i < p.length; i += 3) p[i] -= own;
  writeFileSync(file, glb(s));
  if (process.env.DRAW_ONLY) continue;
  const [x, y] = map.to({ lat: spot[0], lon: spot[1] }), place = ([e, n]) => { const { lat, lon } = map.from([x + e * 2, y + n * 2]); return [lat, lon].map((v) => round(v * 1e6) / 1e6); }, high = ({ height, ends }) => max(2, round((max(...ends.map((p) => g(...p))) + height - own) * 10) / 10);
  await addLandmark(folder, file, { id, ...(gates && { gates: gates.map((v) => ({ ...v, height: high(v), ends: v.ends.map(place) })) }), at: spot, by: "rajivjc", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/thalassery.mjs", license: "MIT", ...o }, console.log);
  if (id === "thalassery-pier") { const scene = read("scene.json"); writeFileSync(join(folder, "scene.json"), JSON.stringify({ ...scene, floors: [floor] })); }
}

// Satellite outlines count the fort's bastions and the walls beside its gate as houses, and the temple's roofs as one block. Nameless blocks whose middle is inside both, or on the fort's walls, go, and `gone` keeps their numbers, so no other building changes its look.
/** How far a spot is from the line between two others. */
const beside = (p, a, b) => { const t = max(0, min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (far(a, b) ** 2 || 1))); return far(p, lerp(a, b, t)); };
const RING = [[45, -80], [104, -59], [90, -19], [31, -40]];
for (const [id, outline] of [["thalassery-fort", OUTLINE], ["thiruvangad-temple", RING]]) {
  if (process.env.DRAW_ONLY || (only.length && !only.includes(id))) continue;
  const scene = read("scene.json"), [x, y] = map.to({ lat: LANDMARKS[id].spot[0], lon: LANDMARKS[id].spot[1] }), walls = outline.map(([e, n]) => [x + e * 2, y + n * 2]), gone = [...(scene.gone ?? [])], old = new Set(gone);
  let at = -1;
  scene.buildings = scene.buildings.filter(([own, , ...r]) => { do at++; while (old.has(at)); const k = r.length / 2, middle = [0, 1].map((j) => r.reduce((t, v, i) => t + (i % 2 === j ? v : 0), 0) / k); if (own || (!inside(middle, walls) && !(id === "thalassery-fort" && walls.some((a, i) => beside(middle, a, walls[(i + 1) % walls.length]) < 6)))) return true; gone.push(at); return false; });
  writeFileSync(join(folder, "scene.json"), JSON.stringify({ ...scene, ...(gone.length && { gone: gone.sort((a, b) => a - b) }) }));
  console.log(`Nameless blocks taken out for ${id}: ${gone.length - old.size}`);
}

// Trees are placed from the air, so some stood on the fort's walls, in its buildings or in front of its gate. Each line has room to its sides, in meters.
if (!process.env.DRAW_ONLY && (!only.length || only.includes("thalassery-fort"))) {
  const wall = aside([...OUTLINE, OUTLINE[0]], 1.7), clear = [...wall.slice(1).map((p, i) => [wall[i], p, 2.7]), ...HALLS.map(([a, b, c, d]) => [lerp(a, d, 0.5), lerp(b, c, 0.5), 6]), [[53.1, -4.5], [67.3, -18.5], 6], [[66, -46], [74, -54], 4.5], [[12.6, -20], [3.6, -10.8], 2.5], [[80, -65.6], [94, -58.2], 3], [[50, -0.4], [66, 15.6], 3.5]];
  const file = join(folder, "trees.bin"), bytes = readFileSync(file), trees = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), [x, y] = map.to({ lat: LANDMARKS["thalassery-fort"].spot[0], lon: LANDMARKS["thalassery-fort"].spot[1] }), kept = [];
  for (let i = 0; i < trees.length; i += 3) { const spot = [(trees[i] - x) / 2, (trees[i + 1] - y) / 2]; if (!clear.some(([a, b, room]) => beside(spot, a, b) < room)) kept.push(...trees.subarray(i, i + 3)); }
  writeFileSync(file, Buffer.from(Int16Array.from(kept).buffer));
  console.log(`Trees taken out at the fort: ${(trees.length - kept.length) / 3}`);
}

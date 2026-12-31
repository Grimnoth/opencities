// Punalur and Thenmala in Kerala: the suspension bridge of 1877, Palaruvi Falls, Thenmala Dam, the weir at Ottackal and the railway's bridge of thirteen arches.
// The map's usual heights lie 30 m apart and soften every cliff and river bank. So this first cuts the real drops into the ground, then draws the landmarks on them, and hangs moving water on the falls.
// Positions are OpenStreetMap's. Shapes and colors are read from the openly licensed photos named in the place's SOURCES.md.
// Run after "npm run new": node site/scripts/art/punalur.mjs GITHUB_USERNAME, and then npm run trains. To do it again, start from a scene.json and a trees.bin that "npm run new" has just made.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { finerGround } from "../../../packages/opencities/src/builder/finer.mjs";
import { METERS, inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { along, cross, dot, glb, mix, shape, sub, unit } from "./tools.mjs";
import { noise } from "./crags.mjs";

const { abs, ceil, cos, floor, hypot, max, min, round, sin, sqrt, PI } = Math;
const by = process.argv[2], folder = new URL("../../../places/in/punalur/", import.meta.url).pathname, read = (name) => JSON.parse(readFileSync(join(folder, name), "utf8"));
if (!by) throw new Error("Give your GitHub username.");
const { center } = read("place.json"), scene = read("scene.json"), low = scene.hills.low ?? 0, KX = METERS * cos((center[0] * PI) / 180);
if (scene.hills.fine) throw new Error("This ground already has its cliff. Start again from the scene.json that \"npm run new\" makes.");

// Everything below is in meters east and north of the map's center, and heights are above the sea.
const flat = ([lat, lon]) => [(lon - center[1]) * KX, (lat - center[0]) * METERS], from = ([x, y]) => [center[0] + y / METERS, center[1] + x / KX];
const add = ([a, b], [c, d], k = 1) => [a + c * k, b + d * k], away = ([a, b], [c, d]) => hypot(a - c, b - d), clamp = (v) => max(0, min(1, v)), soft = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const pairs = (r) => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2] / 2, r[i * 2 + 1] / 2]);
const boxOf = (r) => { const [xs, ys] = [0, 1].map((k) => r.map((p) => p[k])); return { r, x0: min(...xs), x1: max(...xs), y0: min(...ys), y1: max(...ys) }; };
const rivers = scene.water.map(pairs), boxes = rivers.map(boxOf), wet = (p) => boxes.some((b) => p[0] > b.x0 && p[0] < b.x1 && p[1] > b.y0 && p[1] < b.y1 && inside(p, b.r));
/** The nearest spot on a line: how far along it, and how far away. */
function beside(line, p) {
  let best = { gap: Infinity }, run = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], d = sub(b, a), l = hypot(...d), t = clamp(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / l ** 2), gap = away(p, add(a, d, t));
    if (gap < best.gap) best = { gap, run: run + t * l };
    run += l;
  }
  return best;
}
/** A straight frame: `u` runs along it from `a` toward `b`, and `v` to its left. */
function frame(a, b) {
  const d = unit(sub(b, a)), n = [-d[1], d[0]];
  return { a, d, n, long: away(a, b), at: (u, v = 0) => add(add(a, d, u), n, v), of: (p) => { const q = sub(p, a); return [q[0] * d[0] + q[1] * d[1], q[0] * n[0] + q[1] * n[1]]; } };
}
const usual = groundOf(scene.hills), before = ([x, y]) => usual(x, -y) + low;

// The suspension bridge. OpenStreetMap has the piers of both towers, 62 m apart, and the published length of 122 m leaves 30 m for each end.
const SPOT = flat([9.01806, 76.9276]), BRIDGE = frame(add(SPOT, [4.5, 1.75]), add(SPOT, [33, 14.5])), DECK = 28, HALF = 31, END = 61, HIGHWAY = 26.9, APPROACH = [[-90, -55], [-64, -42], [-47, -35]].map((p) => add(SPOT, p));
function bridgeGround(p, was) {
  const [u, v] = BRIDGE.of(p), past = abs(u) - END; if (abs(u) > 100 || abs(v) > 40) return was;
  // The highway's bridge beside it is as high.
  was = max(was, mix(was, HIGHWAY - 0.06, soft((15 - beside(APPROACH, p).gap) / 8)));
  // Under the bridge the banks stay below the boards. Past its ends the ground is level with them, and then goes over into the streets.
  if (past < 0) return abs(v) < 12 ? min(was, mix(was, DECK - 1.6, soft((12 - abs(v)) / 5)), DECK - 1.6 + max(0, abs(v) - 7)) : was;
  return mix(was, DECK - 0.06, soft((14 - abs(v)) / 7) * soft((34 - past) / 22));
}

// Palaruvi Falls. `u` runs down the stream from the spot on OpenStreetMap, and `v` to the left bank, which is on the right of the photos.
const FALLS = frame(add(flat([8.9418, 77.1654]), [-5, -3]), add(flat([8.9418, 77.1654]), [-58, 43])), LIP = 464, POOL = 374;
const slide = (u) => along([[-90, 473], [-60, 466.5], [-30, LIP], [-28, 461], [-22, 446], [-18, 444], [4, 417], [20, 394], [32, POOL + 1], [34, POOL - 0.4], [49, POOL - 0.4], [54, POOL - 1], [60, 369], [80, 368]], u);
function fallsGround(p, was) {
  const [a, b] = FALLS.of(p); if (a < -100 || a > 95 || abs(b) > 95) return was;
  // The rock curves forward on both sides, so the water comes down in a hollow.
  const v = abs(b), u = a - soft((v - 8) / 45) * 16 * (a < 40 ? 1 : 0), wall = a > 26 ? max(0, v - 13) * 0.75 * soft((62 - a) / 20 + 0.35) : max(0, v - 10) * 0.05;
  return mix(was, slide(u) + wall, soft((82 - v) / 45) * soft((a + 95) / 40) * soft((92 - a) / 25));
}

// Thenmala Dam. `u` runs along the top from the north end, and `v` is positive toward the lake.
const DAM_SPOT = flat([8.9558, 77.0692]), DAM = frame(add(DAM_SPOT, [125.4, 9]), add(DAM_SPOT, [36.4, -314])), TOP = 119, LAKE = 113.5, RIVER = 66, GATES = [172, 218];
const damFoot = (u) => along([[0, 116], [30, 104], [55, 82], [80, 72.5], [150, 68], [160, RIVER], [226, RIVER], [252, 80], [292, 104], [335, 117]], u);
function damGround(p, was) {
  const [u, v] = DAM.of(p), out = -v, past = max(0, -u, u - DAM.long); if (past > 70 || v > 160 || out > 200) return was;
  let h = was;
  if (v > 0) h = wet(p) ? mix(was, LAKE, soft((150 - v) / 60) * soft(1 - past / 60)) : was;
  else if (out < 190) {
    const bed = u > 164 && u < 224 ? RIVER : damFoot(clamp(u / DAM.long) * DAM.long) + max(0, out - 60) * 0.06;
    h = mix(was, min(was, bed), soft((185 - out) / 60) * soft(1 - past / 25));
    if (u > 164 && u < 222 && out < 136) h = RIVER;
  }
  // The road is level with the ground where it leaves the dam.
  const near = min(away(p, DAM.at(-9)), away(p, DAM.at(DAM.long + 9)));
  return past ? mix(h, TOP - 0.05, soft((40 - near) / 26)) : mix(h, min(h, TOP - 0.5), soft((16 - abs(v)) / 9));
}

// The weir at Ottackal. `u` runs along its bridge from the north bank, and `v` is positive toward the lake.
const WEIR_SPOT = flat([8.9763, 77.0383]), WEIR = frame(add(WEIR_SPOT, [45, 25]), add(WEIR_SPOT, [-48, -94])), WEIR_ROAD = 65.6, SILL = 61, WEIR_FOOT = 55.4;
function weirGround(p, was) {
  const [u, v] = WEIR.of(p), past = max(0, -u, u - WEIR.long); if (past > 40 || abs(v) > 90) return was;
  const near = min(away(p, WEIR.at(-4)), away(p, WEIR.at(WEIR.long + 4)));
  if (past) return mix(was, WEIR_ROAD - 0.06, soft((24 - near) / 14));
  was = mix(was, min(was, WEIR_ROAD - 0.5), soft((13 - abs(v)) / 9));
  if (v > 0) return wet(p) ? mix(was, SILL - 0.4, soft((90 - v) / 40)) : was;
  const bank = max(0, 26 - u, u - 128);
  return mix(was, min(was, WEIR_FOOT + bank * 0.8), soft((60 + v) / 30));
}

// The railway's thirteen arches near Kazhuthurutty. `u` runs along the track from the east. OpenStreetMap calls 200 m of it a bridge. The published length of the arches is 102.72 m, so they stand where the ground is lowest, and the rest is a bank.
const TRACK = [[88, 19.3], [77.5, 21.8], [66.9, 24.3], [40, 27.9], [12.9, 27.6], [-5.2, 25], [-22.2, 18.4], [-40.6, 8.8], [-54.8, -0.9], [-65.4, -10.5], [-82.2, -28.9], [-96.3, -48.5]].map((p) => add([5068.9, -1647.5], p)), TRACK_LONG = TRACK.reduce((s, p, i) => s + (i ? away(p, TRACK[i - 1]) : 0), 0), ARCHES = 13, FIRST = 77, LAST = FIRST + 102.72, RAIL = (u) => mix(191.6, 189.2, u / TRACK_LONG);
/** The spot `u` meters along the track, a little rounded at the bends. */
const onTrack = (u) => { const spot = (x) => { let left = x; for (let i = 0; ; i++) { const l = away(TRACK[i], TRACK[i + 1]); if (left <= l || i + 2 === TRACK.length) return add(TRACK[i], sub(TRACK[i + 1], TRACK[i]), left / l); left -= l; } }, [a, b, c] = [u - 4, u, u + 4].map(spot); return [0, 1].map((k) => (a[k] + 2 * b[k] + c[k]) / 4); };
/** The whole line around it, with the heights that the tracks get. Past the bridge they go over into the map's own heights. */
const rails = read("rails.json"), unpack = (list) => { const out = []; let at = [0, 0, 0]; for (let i = 0; i + 2 < list.length; i += 3) out.push((at = at.map((v, j) => v + list[i + j] / 10))); return out; }, pack = (points) => { let last = [0, 0, 0]; return points.flatMap((q) => { const now = q.map((v) => round(v * 10)), d = now.map((v, j) => v - last[j]); last = now; return d; }); };
const NEAR = 110, whole = (() => { const l = unpack(rails.routes[0].line), i = l.findIndex((p) => away(p, TRACK[0]) < 1), j = l.findIndex((p) => away(p, TRACK.at(-1)) < 1); if (min(i, j) < 0) throw new Error("The railway of this script is missing on the map."); const part = l.slice(max(0, min(i, j) - 9), max(i, j) + 10); return i < j ? part : part.reverse(); })();
const START = beside(whole, TRACK[0]).run, FINISH = beside(whole, TRACK.at(-1)).run;
/** How high the rails are, in meters above the sea, at `run` along the line, when the map has them at `usually`. */
const railAt = (run, usually) => { const u = run - START, out = max(0, -u, run - FINISH); return mix(RAIL(u), usually, soft(out / NEAR)); };
function trackGround(p, was) {
  const { gap, run } = beside(whole, p), u = run - START, out = max(0, -u, run - FINISH); if (gap > 40 || out > NEAR) return was;
  const bed = railAt(run, was + 0.9) - 0.75, side = max(0, gap - 3), cut = min(was, bed + side * 0.9), bank = u > FIRST - 1 && u < LAST + 1 ? cut : max(cut, bed - side * 1.45);
  return mix(was, bank, soft((NEAR - out) / 25));
}

const truth = (p) => trackGround(p, weirGround(p, damGround(p, fallsGround(p, bridgeGround(p, before(p))))));
const spots = [[BRIDGE.a, 105], [FALLS.at(0), 130], [DAM.at(DAM.long / 2, -60), 235], [WEIR.at(WEIR.long / 2), 120], [onTrack((FIRST + LAST) / 2), 150]];
scene.hills = await finerGround(scene.hills, center, spots.map(([p, r]) => [...from(p), r]), async (at) => { const [x, y] = flat(at); return (dx, dy) => truth([x + dx, y + dy]); });
console.log(`${scene.hills.fine.squares.length} squares of finer ground`);
const drawn = groundOf(scene.hills), ground = ([x, y]) => drawn(x, -y) + low;

// The three bridges that people walk over are level, and the suspension bridge brings its own boards.
const middleOf = (deck) => { const p = deck.slice(1), k = floor(p.length / 6) * 3; return [p[k] / 2, p[k + 1] / 2]; }, up = (h) => round((h - low) * 2), line = (f, spots, h) => spots.flatMap((u) => [...f.at(u).map((v) => round(v * 2)), up(h)]);
const footway = scene.decks.findIndex((d) => d[0] < 8 && beside([BRIDGE.at(-END), BRIDGE.at(END)], middleOf(d)).gap < 6), onDam = scene.decks.findIndex((d) => beside([DAM.at(0), DAM.at(DAM.long)], middleOf(d)).gap < 8), highway = scene.decks.findIndex((d) => d[0] > 8 && away(middleOf(d), BRIDGE.a) < 60);
if (min(footway, onDam, highway) < 0) throw new Error("A bridge of this script is missing on the map.");
scene.decks[footway] = [6.2, ...line(BRIDGE, [-END - 3, -30, 0, 30, END + 3], DECK)];
scene.decks[onDam] = [6, ...line(DAM, [-6, 80, 168, 255, DAM.long + 6], TOP)];
scene.decks[highway] = scene.decks[highway].map((v, i) => (i && i % 3 === 0 ? max(v, up(HIGHWAY)) : v));
scene.decks.push([3.6, ...line(WEIR, [-3, 50, 100, WEIR.long + 3], WEIR_ROAD)]); scene.deckColors?.push("");
// The railway bridge is 6 m wide, and the tracks carry people only in its middle, so this holds them up to both edges. It is a deck and not one of the scene's `floors`, which would fill the arches.
const fine = (v) => round(v * 10) / 10;
scene.decks.push([6.6, ...Array.from({ length: 53 }, (_, i) => mix(FIRST - 12, LAST + 12, i / 52)).flatMap((u) => [...onTrack(u).map((v) => fine(v * 2)), fine((RAIL(u) - 0.52 - low) * 2)])]); scene.deckColors?.push("");
scene.deckPaths = { ...scene.deckPaths, [footway]: "model", [scene.decks.length - 1]: "model" };
scene.posts = scene.posts?.filter(([x, y]) => beside([BRIDGE.at(-END - 9), BRIDGE.at(END + 9)], [x / 2, y / 2]).gap > 6 && beside([DAM.at(0), DAM.at(DAM.long)], [x / 2, y / 2]).gap > 12);

/** The same chance every time, so a new run changes nothing. */
const chance = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, pick = (list, v) => list[max(0, min(list.length - 1, floor(v * list.length)))];
const ROCK = ["#443a33", "#4e4239", "#584a3f", "#625244", "#6c5a49"], DARK = ["#2c2926", "#332f2b", "#3b3530", "#433b34"], SLAB = ["#4a3f36", "#53463b", "#5c4d40", "#655445"], MOSS = ["#3d4a2a", "#46552e", "#4d5c33"], WATER = ["#f3f6f5", "#e2eaea", "#fafbfa", "#d3dfe0"], SPRAY = ["#cdd7d7", "#dbe3e2", "#bccaca", "#e6ebea"], LEAF = ["#2f4420", "#384f25", "#2a3d20", "#43592b"];


/** A model around `at`. Its points are map meters and heights above the sea. */
/** The ground that a model's own height is counted from. The builder reads it a little differently from the viewer, up to a meter on a steep slope. */
const stands = groundFrom(scene.hills);
function model(at) {
  const g = shape(), base = round(stands(at.map((v) => v * 2)) * 10) / 10 + low, put = ([x, y, h]) => [x - at[0], h - base, at[1] - y];
  const m = {
    g,
    /** A flat face, turned so that it looks toward `out`. */
    face(color, points, out = [0, 1, 0]) { const p = points.map(put), way = cross(sub(p[1], p[0]), sub(p[2], p[0])), q = dot(way, out) < 0 ? p.reverse() : p; for (let i = 1; i + 1 < q.length; i++) g.tri(color, q[0], q[i], q[i + 1]); },
    /** A skin over rows of points. `color` is asked for the middle of each triangle. */
    sheet(columns, color, out) { for (let i = 0; i + 1 < columns.length; i++) for (let k = 0; k + 1 < columns[i].length; k++) { const q = [columns[i][k], columns[i + 1][k], columns[i + 1][k + 1], columns[i][k + 1]], odd = (i + k) % 2; for (const [t, x, y] of odd ? [[[0, 1, 3], 0.33, 0.33], [[1, 2, 3], 0.67, 0.67]] : [[[0, 1, 2], 0.67, 0.33], [[0, 2, 3], 0.33, 0.67]]) m.face(color(i + x, k + y), t.map((n) => q[n]), out); } },
    /** A rock with uneven sides, `long` times as long as wide. */
    boulder(r, [x, y], h, size, color, { long = 1, turn = r() * PI, flat: thin = 1 } = {}) {
      const n = 7, w = Array.from({ length: n }, () => 0.75 + r() * 0.4), ring = (f, z) => w.map((k, i) => { const a = (i * 2 * PI) / n, u = cos(a) * k * f * size * long, v = sin(a) * k * f * size; return put([x + u * cos(turn) - v * sin(turn), y + u * sin(turn) + v * cos(turn), z]); });
      g.skin(color, [ring(0.95, h - size * 0.9), ring(1, h + size * 0.15 * thin), ring(0.55, h + size * 0.62 * thin)]);
    },
    bush(r, [x, y], h, size) { const ring = (f, z, n = 6) => Array.from({ length: n }, (_, i) => { const a = (i * 2 * PI) / n + size, k = size * f * (0.85 + 0.3 * noise(i * 3.1, size * 9, h)); return put([x + k * cos(a), y + k * sin(a), z]); }); g.skin(`grass ${pick(LEAF, r())}`, [ring(0.55, h - size * 0.4), ring(1, h + size * 0.3), ring(0.5, h + size)]); },
    /** The same tools in a straight frame, where a point is [u, v, height]. */
    in(f) {
      const to = ([u, v, h]) => [...f.at(u, v), h], way = ([u, v, h]) => { const q = add([f.d[0] * u, f.d[1] * u], f.n, v); return [q[0], h ?? 0, -q[1]]; };
      const k = {
        face: (color, points, out = [0, 0, 1]) => m.face(color, points.map(to), way(out)),
        bar: (color, a, b, w, h = w) => { const [p, q] = [put(to(a)), put(to(b))]; rod(g, color, p, q, w, h); },
        /** A block that may get narrower toward its top. */
        block(color, u0, u1, v0, v1, h0, h1, { tight = 0, base: under = false, lid = true } = {}) {
          const t = tight, a = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], b = [[u0 + t, v0 + t], [u1 - t, v0 + t], [u1 - t, v1 - t], [u0 + t, v1 - t]], outs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
          for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.face(color, [[...a[i], h0], [...a[j], h0], [...b[j], h1], [...b[i], h1]], [...outs[i], 0]); }
          if (lid) k.face(color, b.map((q) => [...q, h1])); if (under) k.face(color, a.map((q) => [...q, h0]), [0, 0, -1]);
        },
      };
      return k;
    },
  };
  return m;
}
/** A bar with four sides and two ends, all seen from outside. */
function rod(g, color, a, b, w, h) {
  const d = unit(sub(b, a)), side = unit(cross(d, abs(d[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0])), over = cross(side, d), at = (p, i, j) => p.map((v, k) => v + (side[k] * i * w) / 2 + (over[k] * j * h) / 2), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  k.forEach(([i, j], n) => { const [x, y] = k[(n + 1) % 4]; g.quad(color, at(a, i, j), at(b, i, j), at(b, x, y), at(a, x, y)); });
}

function bridge() {
  const at = BRIDGE.a, m = model(at), k = m.in(BRIDGE), r = chance(1877), D = DECK, STONE = ["ashlar #a8926f", "ashlar #b09b7a", "ashlar #9d8765", "ashlar #a58a6b", "ashlar #978264"], TRIM = "stone #b3a182", SHADE = "stone #8a785c", IRON = "metal #2f5145", CHAIN = "metal #27463c", WOOD = ["dull #6f5f4e", "dull #7a6a58", "dull #665645", "dull #74634f"], CURB = "dull #574839";
  // The boards, with a raised beam on each side of the middle, and the iron under them
  for (let i = 0, n = 122; i < n; i++) { const a = -END + i * 1, b = a + 1; for (const [v, w] of [[-3.05, -1.75], [-1.75, 1.75], [1.75, 3.05]]) { const y = D + (w - v < 2 ? 0.05 : 0.02) + (r() - 0.5) * 0.015; k.face(pick(WOOD, r()), [[a, v, y], [b, v, y], [b, w, y], [a, w, y]]); } }
  for (const v of [-1.75, 1.75]) for (const [a, b] of [[-END, -HALF - 1.6], [-HALF + 1.6, HALF - 1.6], [HALF + 1.6, END]]) k.block(CURB, a, b, v - 0.13, v + 0.13, D, D + 0.24);
  k.face("metal #3b4a42", [[-END, -3.05, D - 0.12], [END, -3.05, D - 0.12], [END, 3.05, D - 0.12], [-END, 3.05, D - 0.12]], [0, 0, -1]);
  for (const v of [-3.1, 3.1]) k.bar(IRON, [-END, v, D - 0.2], [END, v, D - 0.2], 0.16, 0.5);
  for (let u = -END + 1; u < END; u += 1.83) k.bar(IRON, [u, -3.1, D - 0.3], [u, 3.1, D - 0.3], 0.14, 0.34);

  // Two towers of rough stone on piers that stand in the river's banks
  const SPRING = 3.85, R = 1.55, half = (h) => 3.88 - h * 0.03, deep = (h) => 1.55 - h * 0.012, open = (h) => (h < SPRING ? R : h - SPRING < R ? sqrt(R * R - (h - SPRING) ** 2) : 0);
  for (const c of [-HALF, HALF]) {
    k.block(STONE[4], c - 2.2, c + 2.2, -5.1, 5.1, ground(BRIDGE.at(c)) - 4, D - 1.5, { tight: 0.25 }); k.block(SHADE, c - 2.05, c + 2.05, -4.9, 4.9, D - 1.5, D - 1.1);
    for (const w of [-1, 1]) { const [a, b] = [w * R, w * 4.3].sort((x, y) => x - y); k.block(STONE[2], c - 1.85, c + 1.85, a, b, D - 1.2, D + 1.05); k.block(TRIM, c - 1.8, c + 1.8, a, b, D + 1.05, D + 1.25, { tight: 0.12 }); }
    const rows = 13, step = 7.95 / rows;
    for (const s of [-1, 1]) for (let i = 1; i < rows; i++) {
      const y0 = i * step, y1 = y0 + step, inner = open(y0), u = (y) => c + s * deep(y), n = inner ? 3 : 4;
      for (const w of [-1, 1]) for (let j = 0; j < n; j++) { const f = (y, t) => w * mix(inner, half(y), clamp((t + (t > 0 && t < n ? (i % 2) * 0.4 : 0)) / n)); k.face(pick(STONE, r()), [[u(y0), f(y0, j), D + y0], [u(y0), f(y0, j + 1), D + y0], [u(y1), f(y1, j + 1), D + y1], [u(y1), f(y1, j), D + y1]], [s, 0]); }
      // The wedges of the arch come out a little, with the shield and the year's stone over it.
    }
    for (const w of [-1, 1]) for (let i = 1; i < rows; i++) { const y0 = i * step, y1 = y0 + step; for (let j = 0; j < 2; j++) { const f = (y, t) => c + deep(y) * (t - 1), a = j ? 1 + (i % 2 ? 0.25 : -0.25) : 0, b = j ? 2 : 1 + (i % 2 ? 0.25 : -0.25); k.face(pick(STONE, r()), [[f(y0, a), w * half(y0), D + y0], [f(y0, b), w * half(y0), D + y0], [f(y1, b), w * half(y1), D + y1], [f(y1, a), w * half(y1), D + y1]], [0, w]); } }
    const N = 13, spot = (t, q) => [-cos(t) * q, D + SPRING + sin(t) * q];
    for (let i = 0; i < N; i++) {
      const [a, b] = [i, i + 1].map((x) => (x / N) * PI), mid = i === 6, big = mid ? 2.55 : 2.25, gap = 0;
      for (const s of [-1, 1]) { const u = c + s * (1.62 + (mid ? 0.06 : 0)), p = [[a + gap, R], [b - gap, R], [b - gap, big], [a + gap, big]].map(([t, q]) => [u, ...spot(t, q)]); k.face(i % 2 ? "stone #b9a88b" : "stone #ac9a7c", p, [s, 0]); k.face(SHADE, [[u, ...spot(a, big)], [u, ...spot(b, big)], [c + s * 1.4, ...spot(b, big)], [c + s * 1.4, ...spot(a, big)]], [0, -cos((a + b) / 2), sin((a + b) / 2)]); }
      k.face(pick(STONE, r()), [[c - 1.68, ...spot(a, R)], [c + 1.68, ...spot(a, R)], [c + 1.68, ...spot(b, R)], [c - 1.68, ...spot(b, R)]], [0, cos((a + b) / 2), -sin((a + b) / 2)]);
    }
    for (const w of [-1, 1]) k.face(STONE[1], [[c - 1.62, w * R, D + 1.2], [c + 1.62, w * R, D + 1.2], [c + 1.62, w * R, D + SPRING], [c - 1.62, w * R, D + SPRING]], [0, -w]);
    for (const s of [-1, 1]) { k.block(TRIM, ...[c + s * 1.4, c + s * 1.58].sort((x, y) => x - y), -0.45, 0.45, D + 6.5, D + 7); for (const w of [-1, 1]) k.block("dull #2b2620", ...[c + s * 1.3, c + s * 1.5].sort((x, y) => x - y), w * 3.2 - 0.34, w * 3.2 + 0.34, D + 7.05, D + 7.8); }
    // The ledge, the row of small brackets, and the heavy top
    k.block(TRIM, c - 1.62, c + 1.62, -3.8, 3.8, D + 7.9, D + 8.15, { base: true }); k.block(STONE[1], c - 1.45, c + 1.45, -3.62, 3.62, D + 8.15, D + 9);
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const v = -3.45 + (i * 6.9) / 11, [a, b] = [c + s * 1.4, c + s * 2].sort((x, y) => x - y); k.block(TRIM, a, b, v - 0.13, v + 0.13, D + 8.55, D + 9, { base: true }); }
    for (let i = 0; i < 5; i++) for (const w of [-1, 1]) { const u = c - 1.2 + i * 0.6, [a, b] = [w * 3.6, w * 4.2].sort((x, y) => x - y); k.block(TRIM, u - 0.13, u + 0.13, a, b, D + 8.55, D + 9, { base: true }); }
    k.block(TRIM, c - 2.15, c + 2.15, -4.4, 4.4, D + 9, D + 9.3, { base: true }); k.block("stone #a18f71", c - 2.3, c + 2.3, -4.55, 4.55, D + 9.3, D + 9.55, { base: true }); k.block(STONE[2], c - 1.95, c + 1.95, -4.2, 4.2, D + 9.55, D + 9.8);
  }

  // Two chains of flat iron links on each side. They hang in a curve between the towers, and run down nearly straight to the blocks at both ends.
  const TOPS = 7.45, LOWEST = 1.15, main = (u) => LOWEST + (TOPS - LOWEST) * (u / (HALF - 1.3)) ** 2, side = (u) => { const t = (abs(u) - HALF - 1.3) / (END - HALF - 1.1); return mix(TOPS, 1.15, t) - 2 * t * (1 - t); };
  const chain = (list) => { for (const v of [-3.2, 3.2]) { for (let i = 0; i + 1 < list.length; i++) for (const o of [-0.13, 0.13]) k.bar(CHAIN, [list[i][0], v + o, D + list[i][1]], [list[i + 1][0], v + o, D + list[i + 1][1]], 0.07, 0.2); for (const [u, h] of list.slice(1, -1)) k.block(CHAIN, u - 0.17, u + 0.17, v - 0.24, v + 0.24, D + h - 0.17, D + h + 0.17, { base: true }); } };
  const hang = (u, h) => { for (const v of [-3.2, 3.2]) if (h > 1.3) k.bar("metal #44564e", [u, v, D - 0.1], [u, v, D + h], 0.055); };
  chain(Array.from({ length: 18 }, (_, i) => { const u = -HALF + 1.3 + (i * (2 * HALF - 2.6)) / 17; return [u, main(u)]; }));
  for (let i = 1; i < 34; i++) { const u = -HALF + 1.3 + (i * (2 * HALF - 2.6)) / 34; hang(u, main(u)); }
  for (const s of [-1, 1]) { chain(Array.from({ length: 9 }, (_, i) => { const u = s * (HALF + 1.3 + (i * (END - HALF - 1.1)) / 8); return [u, side(u)]; })); for (let i = 1; i < 15; i++) { const u = s * (HALF + 1.3 + (i * (END - HALF - 1.1)) / 16); hang(u, side(u)); } }

  // Railings of crossed iron
  for (const [a, b] of [[-END, -HALF - 1.9], [-HALF + 1.9, HALF - 1.9], [HALF + 1.9, END]]) for (const v of [-3.02, 3.02]) {
    k.bar(IRON, [a, v, D + 1.1], [b, v, D + 1.1], 0.12, 0.09); k.bar(IRON, [a, v, D + 0.16], [b, v, D + 0.16], 0.07);
    const n = round((b - a) / 1.83), w = (b - a) / n; for (let i = 0; i < n; i++) { const u = a + i * w; k.bar(IRON, [u, v, D], [u, v, D + 1.1], 0.08); k.bar(IRON, [u, v, D + 0.16], [u + w / 2, v, D + 1.06], 0.05); k.bar(IRON, [u + w / 2, v, D + 1.06], [u + w, v, D + 0.16], 0.05); }
  }
  // The stone blocks that hold the chains, and the round shaft with a grating beside one of them
  for (const s of [-1, 1]) for (const w of [-1, 1]) {
    const [a, b] = [s * (END + 0.1), s * (END + 4.6)].sort((x, y) => x - y), [c, d] = [w * 2.75, w * 5.7].sort((x, y) => x - y), y = D;
    k.block(STONE[3], a, b, c, d, y - 3, y + 1.35); k.block(TRIM, a - 0.25, b + 0.25, c - 0.25, d + 0.25, y + 1.35, y + 1.72, { base: true }); k.block(TRIM, a - 0.1, b + 0.1, c - 0.1, d + 0.1, y + 1.72, y + 2.35, { tight: 1.35 }); k.block(TRIM, (a + b) / 2 - 0.4, (a + b) / 2 + 0.4, (c + d) / 2 - 0.3, (c + d) / 2 + 0.3, y + 2.3, y + 2.5, { tight: 0.08 });
  }
  const well = BRIDGE.at(END + 7.6, -5.2), ring = (q, h) => Array.from({ length: 18 }, (_, i) => [...add(well, [cos((i * PI) / 9), sin((i * PI) / 9)], q), h]), [w0, w1, w2] = [ring(1.75, D - 2), ring(1.75, D + 0.95), ring(1.4, D + 0.95)];
  for (let i = 0; i < 18; i++) { const j = (i + 1) % 18, o = [cos((i * PI) / 9 + 0.17), 0, -sin((i * PI) / 9 + 0.17)]; m.face("stone #7c7466", [w0[i], w0[j], w1[j], w1[i]], o); m.face("stone #8e8677", [w1[i], w1[j], w2[j], w2[i]]); }
  m.face("metal #2a2c2b", w2.map(([x, y]) => [x, y, D + 0.9]));
  return { m, at };
}

function palaruvi() {
  const at = FALLS.at(18, 0), m = model(at), k = m.in(FALLS), r = chance(91), U0 = -50, U1 = 35, STEP = 1.7, n = round((U1 - U0) / STEP), W = 56, across = 44, look = [FALLS.d[0], 0.35, -FALLS.d[1]], h0 = (u, v) => ground(FALLS.at(u, v));
  // The rock lies close on the ground, in long ledges that dip to one side.
  const ledge = (u, v) => noise(v * 0.09 + 3, u * 0.22 + v * 0.05) * 1.5 + noise(v * 0.4, u * 0.6, 4) * 0.7;
  // The middle and half width of the water, by how far down it is: a broad sheet at the edge, a narrow chute below it, and wider again at the foot
  const middle = (u) => along([[-60, 6], [-40, 2], [-30, 0], [-23, 1.5], [-18, 4], [0, 2], [20, -1.5], [40, -3]], u), wide = (u) => along([[-60, 2.5], [-42, 5], [-31, 10.4], [-24, 9.4], [-18, 5], [0, 4.3], [22, 5.2], [40, 6]], u);
  const inWater = (u, v) => 1 - abs(v - middle(u)) / wide(u);
  const rows = Array.from({ length: n + 1 }, (_, i) => { const u = U0 + i * STEP; return Array.from({ length: across + 1 }, (_, j) => {
    const v = (j / across - 0.5) * 2 * W, side = soft(min(j, across - j) / 5) * soft(min(i + 1, 5) / 5), water = soft(inWater(u, v) * 2 + 0.6), top = max(h0(u, v), h0(u + 1, v), h0(u - 1, v) - 1.5, h0(u, v + 1.5), h0(u, v - 1.5));
    return [...FALLS.at(u, v), top + mix(-1.6, 0.7 + ledge(u, v) * (1 - water * 0.85) - water * 0.3, side)];
  }); });
  m.sheet(rows, (i, j) => {
    const u = U0 + i * STEP, v = (j / across - 0.5) * 2 * W, near = inWater(u, v), moss = noise(v * 0.1, u * 0.14, 5) + noise(v * 0.5, u * 0.5, 7) * 0.25 + soft((abs(v) - 24) / 26) * 0.42, steep = u > -30 && u < 32;
    if (moss > (steep ? 0.98 : 0.86) && near < -0.6) return `grass ${pick(MOSS, r())}`;
    return `cliff ${pick(near > -0.9 && near < 0.3 ? ["#4c4a48", "#565351", "#605c58", "#55504b"] : ["#6b6761", "#77726b", "#827c73", "#6f675e", "#8b857b"], noise(v * 0.2, u * 0.5) * 0.75 + r() * 0.25)}`;
  }, look);
  // A share of the way across the water, `u` down the stream, put on the rock
  const skin = (u, v) => { const x = max(0, min(n - 0.01, (u - U0) / STEP)), y = max(0, min(across - 0.01, (v / W / 2 + 0.5) * across)), i = floor(x), j = floor(y); return mix(mix(rows[i][j][2], rows[i][j + 1][2], y - j), mix(rows[i + 1][j][2], rows[i + 1][j + 1][2], y - j), x - i); };
  const strips = 12, long = 46; for (let i = 0; i < long; i++) for (let j = 0; j < strips; j++) {
    const p = (a, b) => { const u = -52 + (a / long) * 86, t = (b / strips) * 2 - 1, v = middle(u) + t * wide(u) + (noise(a * 0.35, b * 1.7) - 0.5) * 0.9; return [u, v, skin(u, v) + 0.5]; }, u = -52 + (i / long) * 86;
    // Dark rock looks through the thin water near the foot and at the sides of the broad sheet.
    if ((u > 8 && noise(j * 1.3, i * 0.16, 3) > 0.76) || (u > -30 && u < -20 && j < 3 && noise(j * 2.2, 5) > 0.55)) continue;
    k.face(`dull ${pick(u < -31 ? SPRAY : WATER, noise(j * 0.9, i * 0.3) * 0.8 + r() * 0.2)}`, [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)], [1, 0, 0.35]);
  }
  // The pool, its foam, and the great boulders below it with a second small fall between them
  const pool = Array.from({ length: 20 }, (_, i) => { const a = (i * PI) / 10; return FALLS.at(40.5 + 8.8 * cos(a), -1 + 13 * sin(a) * (0.9 + 0.15 * noise(i, 2))); });
  m.face("dull #4f5f57", pool.map((p) => [...p, POOL + 0.12]));
  for (let i = 0; i < 22; i++) { const q = FALLS.at(33 + r() * 5, middle(35) + (r() - 0.5) * 12); m.boulder(r, q, POOL + 0.1, 0.9 + r() * 1.5, `dull ${pick(WATER, r())}`, { long: 1.5, flat: 0.25 }); }
  const stones = ["#5f4d3e", "#6b5847", "#54463b", "#776453"];
  for (const [u, v, size, long = 1.3] of [[55, 7, 4.8], [57, 0.5, 3.9, 1.6], [62, 12, 5.4], [53, -13, 3.6], [61, -13, 4.4], [67, -10, 3], [69, 5, 3.4], [73, 11, 3], [50, 13, 2.8], [66, 0, 2.2], [75, -8, 2.6], [47, -15, 2.4]]) { const q = FALLS.at(u, v); m.boulder(r, q, ground(q) + size * 0.25, size, `cliff ${pick(stones, r())}`, { long, turn: r() * PI }); }
  for (let i = 0; i < 60; i++) { const u = 44 + r() * 40, v = (r() - 0.5) * 34; if (abs(v + 5) < 3) continue; const q = FALLS.at(u, v); m.boulder(r, q, ground(q) + 0.1, 0.5 + r() ** 2 * 1.7, `cliff ${pick(stones, r())}`, { long: 1 + r() * 0.7 }); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const p = (a, b) => { const u = 50 + a * 2, v = -7.4 + b * 1.2 + noise(a, b) * 0.4; return [u, v, max(h0(u, v), h0(u - 1, v)) + 0.45]; }; k.face(`dull ${pick(SPRAY, r())}`, [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)], [1, 0, 0.6]); }
  for (const [off, known] of [[0, 8], [-0.45, 0], [0.45, 0]]) scene.falls.push(["Palaruvi Falls", 90, known, ...[-31, -24, -17, -4, 9, 21, 32].flatMap((u) => FALLS.at(u, middle(u) + off * wide(u)).map((c) => round(c * 2)))]);
  return { m, at };
}

/** The bushes around the rock are a model of their own, because people walk on the rock but between the leaves. */
function bushes() {
  const at = FALLS.at(18, 0), m = model(at), r = chance(57), U0 = -50;
  for (let i = 0; i < 150; i++) { const s = i % 2 ? 1 : -1, u = U0 + r() * 96, v = s * (u > 30 ? 15 + r() * 26 : 36 + r() * 24), q = FALLS.at(u, v); m.bush(r, q, ground(q) + 0.5, 1.3 + r() * 2.3); }
  for (let i = 0; i < 26; i++) { const v = (r() - 0.5) * 60; if (abs(v) < 11) continue; const q = FALLS.at(-36 - r() * 16, v); m.bush(r, q, ground(q) + 0.6, 1 + r() * 1.8); }
  return { m, at };
}

function dam(plain) {
  const at = DAM.at(DAM.long / 2, -30), m = model(at), k = m.in(DAM), r = chance(85), STONE = ["stone #77736a", "stone #7d7970", "stone #827e74", "stone #88837a"], DAMP = "stone #5f5c55", CAP = "stone #a19c8f", STAIN = ["stone #80705a", "stone #8b7a62", "stone #75654f", "stone #94866f"], E = 3.7, KNEE = TOP - 9, [G0, G1] = GATES;
  const bed = (u) => min(damFoot(u), ...[8, 20, 34, 45].map((o) => ground(DAM.at(u, -o)))) - 3;
  // How far the wall stands out at a height: upright at the top, and then in a curve down to the river. The lowest part stands upright, or people on foot would walk up it.
  const lean = (h) => (h > KNEE ? E : E + (KNEE - h) * 0.86 - 2.4 * (1 - Math.exp(-(KNEE - h) / 6)) * 0.9), stop = (u) => min(KNEE, max(...[E + 1, 10, 18, 26, 34, 42].filter((o) => o < lean(damFoot(u)) + 6).map((o) => (ground(DAM.at(u, -o)) > damFoot(u) - 4 ? min(ground(DAM.at(u, -lean(damFoot(u)) - 1)), ground(DAM.at(u, -o))) : 0))) + 3);
  const profile = (u, top) => { const s = stop(u), out = [[top, E]]; for (let i = 0; i <= 8; i++) { const h = mix(min(KNEE, top), s, i / 8); out.push([h, lean(h)]); } out.push([bed(u), lean(s)]); return out; };
  const wall = (a, b, top, colors) => {
    const n = ceil((b - a) / 5), list = Array.from({ length: n + 1 }, (_, i) => { const u = mix(a, b, i / n); return { u, p: profile(u, top) }; });
    for (let i = 0; i < n; i++) { const [s, e] = [list[i], list[i + 1]]; for (let j = 0; j + 1 < s.p.length; j++) k.face(j ? pick(colors, noise(i * 0.7, j * 0.22) * 0.85 + r() * 0.15) : "stone #66635c", [[s.u, -s.p[j][1], s.p[j][0]], [e.u, -e.p[j][1], e.p[j][0]], [e.u, -e.p[j + 1][1], e.p[j + 1][0]], [s.u, -s.p[j + 1][1], s.p[j + 1][0]]], [0, -1, 0.3]); k.face(DAMP, [[s.u, E, top], [e.u, E, top], [e.u, E, min(LAKE - 10, bed(s.u))], [s.u, E, min(LAKE - 10, bed(s.u))]], [0, 1]); }
    for (const [q, w] of [[list[0], -1], [list[n], 1]]) for (let j = 0; j + 1 < q.p.length; j++) { const [[h, o], [g, l]] = [q.p[j], q.p[j + 1]]; if (h - g > 0.01) k.face(colors[0], [[q.u, E, h], [q.u, -o, h], [q.u, -l, g], [q.u, E, g]], [w, 0]); }
    k.face(CAP, [[a, -E, top], [b, -E, top], [b, E, top], [a, E, top]]);
  };
  const side = (a, b, tops) => { const f = frame(DAM.at(...a), DAM.at(...b)), q = m.in(f), n = 8; for (let i = 0; i < n; i++) { const [s, e] = [i, i + 1].map((x) => (x / n) * f.long), y = (x) => mix(tops[0], tops[1], x / f.long); for (const w of [-1, 1]) q.face("stone #837c6d", [[s, w * 0.8, RIVER - 3], [e, w * 0.8, RIVER - 3], [e, w * 0.8, y(e)], [s, w * 0.8, y(s)]], [0, w]); q.face(CAP, [[s, -0.8, y(s)], [e, -0.8, y(e)], [e, 0.8, y(e)], [s, 0.8, y(s)]]); } for (const [x, w, t] of [[0, -1, tops[0]], [f.long, 1, tops[1]]]) q.face("stone #837c6d", [[x, -0.8, RIVER - 3], [x, 0.8, RIVER - 3], [x, 0.8, t], [x, -0.8, t]], [w, 0]); };
  const SPILL = TOP - 9.5, slope = (h) => E + 1.2 + (SPILL - h) * 0.9;
  // The light shape: one straight wall, the sloping foot in front of it in pieces that overlap, and everything upright for the lowest 5 m, so nobody slides in or walks up.
  if (plain) {
    k.block(STONE[1], -5, DAM.long + 5, -E, E, RIVER - 4, TOP - 0.3);
    const piece = (a, b, rows, color) => { for (let j = 0; j + 1 < rows.length; j++) { const [[h, s, e], [g, t, w]] = [rows[j], rows[j + 1]]; k.face(color, [[a, -s, h], [b, -e, h], [b, -w, g], [a, -t, g]], [0, -1, 0.3]); for (const [u, o, p, way] of [[a, s, t, -1], [b, e, w, 1]]) k.face(color, [[u, 0, h], [u, -o, h], [u, -p, g], [u, 0, g]], [way, 0]); } };
    for (const [from0, to] of [[-5, G0], [G1, DAM.long + 5]]) for (let n = ceil((to - from0) / 12), i = 0; i < n; i++) { const [a, b] = [mix(from0, to, i / n), mix(from0, to, (i + 1) / n)], s = min(KNEE, max(stop(a), stop(b)) + 2), low = min(bed(a), bed(b)), rows = [KNEE, mix(KNEE, s, 0.4), s].map((h) => [h, lean(h), lean(h)]); piece(a - 0.4, b + 0.4, [...rows, [low, lean(s), lean(s)]], STONE[i % 4]); }
    piece(G0 - 0.4, G1 + 0.4, [SPILL, RIVER + 5].map((h) => [h, slope(h), slope(h)]).concat([[RIVER - 4, slope(RIVER + 5), slope(RIVER + 5)]]), STAIN[0]);
    k.block(CAP, G0, G1, -E - 3.8, 0, SPILL - 1, TOP - 0.3);
  side([165, -36], [161, -131], [82, 71]); side([222, -36], [212, -138], [74, 69.5]);
  k.block("stone #8a8373", 161, 212, -138, -137, RIVER - 3, RIVER + 0.7);
    for (const v of [-E, 3.35]) k.block(CAP, -5, DAM.long + 5, v, v + 0.35, TOP - 0.4, TOP + 0.95);
    return { m, at };
  }
  wall(-5, G0, TOP - 0.3, STONE); wall(G1, DAM.long + 5, TOP - 0.3, STONE);
  // The spillway: three gates between four piers, over a stained slope that runs down into a pool between two walls
  const bays = 3, pier = 2.6, bay = (G1 - G0 - pier * (bays + 1)) / bays, seat = (h) => (h > SPILL ? E + 4 : slope(h));
  for (let i = 0; i < 12; i++) for (let j = 0; j < 9; j++) { const [a, b] = [i, i + 1].map((x) => mix(G0, G1, x / 12)), [y0, y1] = [j, j + 1].map((y) => mix(SPILL, RIVER + 3, y / 9)); k.face(pick(STAIN, noise(i * 1.3, j * 0.25) * 0.85 + r() * 0.15), [[a, -slope(y0), y0], [b, -slope(y0), y0], [b, -slope(y1), y1], [a, -slope(y1), y1]], [0, -1, 0.4]); }
  // It ends in an upright edge above the pool, which nobody on foot can walk up.
  k.face(STAIN[0], [[G0, -slope(RIVER + 3), RIVER + 3], [G1, -slope(RIVER + 3), RIVER + 3], [G1, -slope(RIVER + 3), RIVER - 2], [G0, -slope(RIVER + 3), RIVER - 2]], [0, -1]);
  k.face(DAMP, [[G0, E, SPILL], [G1, E, SPILL], [G1, E, LAKE - 12], [G0, E, LAKE - 12]], [0, 1]); k.face(STAIN[1], [[G0, E, SPILL], [G1, E, SPILL], [G1, -E - 1.2, SPILL], [G0, -E - 1.2, SPILL]]);
  for (let i = 0; i <= bays; i++) {
    const a = G0 + i * (bay + pier), b = a + pier, end = i % bays === 0, foot = end ? RIVER + 3.5 : SPILL - 16;
    k.block(STONE[3], a, b, -E - 3.6, E, SPILL - 1, TOP - 0.3);
    // The piers go on down the slope as low walls.
    if (end) k.block(STONE[3], a + 0.5, b - 0.5, -slope(RIVER + 3) - 2.4, -slope(RIVER + 3) + 3, RIVER - 2, RIVER + 4.4);
    const s = end ? 14 : 5; for (let j = 0; j < s; j++) { const [y0, y1] = [j, j + 1].map((y) => mix(SPILL + 1, foot, y / s)), o = (y) => seat(min(y, SPILL)) + (y > SPILL ? 0 : end ? 2.6 : 1.6); for (const [q, w] of [[a + 0.5, -1], [b - 0.5, 1]]) k.face(STONE[1], [[q, -o(y0), y0], [q, -o(y1), y1], [q, -E, y1 - 1], [q, -E, y0 - 1]], [w, 0]); k.face(STONE[3], [[a + 0.5, -o(y0), y0], [b - 0.5, -o(y0), y0], [b - 0.5, -o(y1), y1], [a + 0.5, -o(y1), y1]], [0, -1, 0.5]); }
  }
  for (let i = 0; i < bays; i++) {
    const a = G0 + pier + i * (bay + pier), b = a + bay; for (let j = 0; j < 5; j++) { const y = (t) => SPILL + t * 1.35, o = (t) => 0.6 + 1.6 * sin((t / 5) * PI * 0.8); k.face(j % 2 ? "metal #6d7a80" : "metal #7d8a90", [[a, -o(j), y(j)], [b, -o(j), y(j)], [b, -o(j + 1), y(j + 1)], [a, -o(j + 1), y(j + 1)]], [0, -1, 0.2]); }
    for (const t of [0.25, 0.75]) k.bar("metal #56636a", [mix(a, b, t), -2.4, SPILL + 3], [mix(a, b, t), -E - 2.4, SPILL + 4.6], 0.4);
    k.bar("metal #8c979c", [a, -E - 2.9, TOP - 2.6], [b, -E - 2.9, TOP - 2.6], 0.5); k.block(CAP, a - 0.1, b + 0.1, -E - 0.2, E, TOP - 1.1, TOP - 0.3, { base: true });
    // Thin water runs from the gate in the middle.
    if (i === 1) for (const t of [0.12, 0.62]) for (let j = 0; j < 9; j++) { const [y0, y1] = [j, j + 1].map((y) => mix(SPILL - 0.2, RIVER + 3, y / 9)), q = (y) => -slope(y) - 0.3, u = mix(a, b, t); k.face(`dull ${pick(SPRAY, r())}`, [[u, q(y0), y0], [u + 0.9 + j * 0.12, q(y0), y0], [u + 1 + j * 0.12, q(y1), y1], [u, q(y1), y1]], [0, -1, 0.4]); }
  }
  k.block(CAP, G0, G1, -E - 3.8, -E, TOP - 0.55, TOP - 0.3, { base: true });
  // Walls on both sides of the pool under the spillway, with the small white valve house on the one toward the power station
  side([165, -36], [161, -131], [82, 71]); side([222, -36], [212, -138], [74, 69.5]);
  k.block("stone #8a8373", 161, 212, -138, -137, RIVER - 3, RIVER + 0.7);
  k.block("stone #837c6d", 152, 161, -112, -102, RIVER - 3, RIVER + 6); k.block("plaster #dfe2e0", 153, 159, -110, -104, RIVER + 6, RIVER + 12.4); k.block("stone #a9aca9", 152.6, 159.4, -110.4, -103.6, RIVER + 12.4, RIVER + 12.8, { base: true });
  for (const h of [RIVER + 7.4, RIVER + 10]) for (const v of [-109, -106.2]) k.face("glass #4b5f6d", [[152.95, v, h], [152.95, v + 1.5, h], [152.95, v + 1.5, h + 1.4], [152.95, v, h + 1.4]], [-1, 0]);
  // The road on top has a solid parapet with lamps on both sides.
  for (const w of [-1, 1]) { const [a, b] = [w * 3.35, w * E].sort((x, y) => x - y); k.block(CAP, -5, DAM.long + 5, a, b, TOP - 0.3, TOP + 0.95); for (let u = 8; u < DAM.long; u += 21) { k.block("metal #b9bcb8", u - 0.09, u + 0.09, w * 3.52 - 0.09, w * 3.52 + 0.09, TOP + 0.9, TOP + 4.1); k.block("lamp #e9e8dc", u - 0.2, u + 0.2, w * 3.52 - 0.2, w * 3.52 + 0.2, TOP + 4.1, TOP + 4.5, { base: true }); } }
  return { m, at };
}

function weir(plain) {
  const at = WEIR.at(WEIR.long / 2, -4), m = model(at), k = m.in(WEIR), r = chance(23), STONE = "stone #98958b", DARKER = "stone #7d7a71", A = 26, B = 128, bays = 8, step = (B - A) / bays, R = WEIR_ROAD;
  // The light shape has the road's wall and the sill as two upright blocks, so nobody slides in or walks up.
  if (plain) { k.block(STONE, -3, WEIR.long + 3, -2.5, 2.6, WEIR_FOOT - 3, R - 0.25); k.block("dull #dfe6e4", A - 0.8, B + 0.8, -6.5, -2, WEIR_FOOT - 3, SILL - 1.5); return { m, at }; }
  // The water slides over a curved sill between the piers. Its foot is upright, so nobody walks up.
  const curve = [[1.5, SILL - 3], [1.2, SILL - 0.2], [0.4, SILL], [-1, SILL - 0.25], [-3, SILL - 1.5], [-5, SILL - 3], [-6.4, WEIR_FOOT + 1.9], [-6.45, WEIR_FOOT + 0.5], [-14, WEIR_FOOT + 0.35], [-14.2, WEIR_FOOT - 2.5]];
  for (let i = 0; i < bays; i++) for (let s = 0; s < 4; s++) { const a = A + i * step + (s * step) / 4, b = a + step / 4; for (let j = 0; j + 1 < curve.length; j++) { const [[v0, y0], [v1, y1]] = [curve[j], curve[j + 1]], run = j > 1 && j < 8; k.face(run ? `dull ${pick(j > 5 ? WATER : SPRAY, noise(i * 2 + s, j) * 0.7 + r() * 0.3)}` : DARKER, [[a, v0, y0], [b, v0, y0], [b, v1, y1], [a, v1, y1]], j < 1 ? [0, 1, 0.1] : [0, -1, 1]); } }
  for (let i = 0; i <= bays; i++) { const u = A + i * step; k.block(STONE, u - 0.8, u + 0.8, -5.2, 2.4, WEIR_FOOT - 1, R - 0.9); k.block(DARKER, u - 0.6, u + 0.6, -8, -5.2, WEIR_FOOT - 1, SILL - 1.5, { tight: 0.2 }); }
  // Solid ends, the beams under the road, and its railing with thin posts
  for (const [a, b] of [[-2, A], [B, WEIR.long + 2]]) k.block(DARKER, a, b, -3, 2.6, WEIR_FOOT - 2, R - 0.3);
  k.block(STONE, -3, WEIR.long + 3, -2.5, 2.5, R - 1, R - 0.25, { base: true });
  for (const w of [-1, 1]) { k.bar("stone #b2aea3", [-3, w * 2.4, R + 1], [WEIR.long + 3, w * 2.4, R + 1], 0.16); k.bar("stone #b2aea3", [-3, w * 2.4, R + 0.55], [WEIR.long + 3, w * 2.4, R + 0.55], 0.1); for (let u = -3; u <= WEIR.long + 3; u += 2.6) k.bar("stone #b2aea3", [u, w * 2.4, R - 0.3], [u, w * 2.4, R + 1], 0.16); }
  // Flat rock in the river below
  for (let i = 0; i < 46; i++) { const q = WEIR.at(A + r() * (B - A), -17 - r() * 34); m.boulder(r, q, ground(q) + 0.1, 1 + r() ** 2 * 3.2, `cliff ${pick(["#6f5e4b", "#7a6853", "#655544", "#846f59"], r())}`, { long: 1.5 + r(), flat: 0.35 }); }
  return { m, at };
}

function viaduct() {
  const at = onTrack((FIRST + LAST) / 2), m = model(at), r = chance(13), bay = (LAST - FIRST) / ARCHES, OPEN = 5.18, WALL = 3.05, PIER = 2.9, STONE = ["ashlar #8f8b83", "ashlar #98948c", "ashlar #86827a", "ashlar #928c80"], PLASTER = ["stone #7d868b", "stone #838c90", "stone #78828a"], LINING = "stone #45494b", LEDGE = "stone #aaa69c", CAP = "stone #b9bab6", under = 0.62, N = 14;
  const bottom = (p) => min(ground(p), ground(add(p, [3, 0])), ground(add(p, [-3, 0])), ground(add(p, [0, 3])), ground(add(p, [0, -3]))) - 2;
  const bed = (u) => RAIL(u) - under, crown = 2.9, STEPS = [1.8, 4];
  // The smooth gray walls of the widened bridge, with round arches that are dark inside
  for (let i = 0; i < ARCHES; i++) {
    const u0 = FIRST + i * bay, f = frame(onTrack(u0), onTrack(u0 + bay)), k = m.in(f), L = f.long, a = (L - OPEN) / 2, b = L - a, top = bed(u0 + bay / 2), spring = top - crown - OPEN / 2, color = () => pick(PLASTER, r());
    const curve = Array.from({ length: N + 1 }, (_, j) => { const t = PI * (1 - j / N); return [L / 2 + (cos(t) * OPEN) / 2, spring + (sin(t) * OPEN) / 2]; });
    for (const s of [-1, 1]) {
      const v = s * WALL; for (const [x0, x1] of [[0, a], [b, L]]) k.face(color(), [[x0, v, spring - 0.2], [x1, v, spring - 0.2], [x1, v, top], [x0, v, top]], [0, s]);
      for (let j = 0; j < N; j++) { const [p, q] = [curve[j], curve[j + 1]]; k.face(PLASTER[floor(j / 5) % 3], [[p[0], v, p[1]], [q[0], v, q[1]], [q[0], v, top], [p[0], v, top]], [0, s]); }
    }
    for (let j = 0; j < N; j++) { const [p, q] = [curve[j], curve[j + 1]]; k.face(LINING, [[p[0], -WALL, p[1]], [q[0], -WALL, q[1]], [q[0], WALL, q[1]], [p[0], WALL, p[1]]], [L / 2 - (p[0] + q[0]) / 2, 0, spring - (p[1] + q[1]) / 2]); }
    for (const [x, w] of [[a, 1], [b, -1]]) k.face(LINING, [[x, -WALL, spring - 0.2], [x, WALL, spring - 0.2], [x, WALL, spring], [x, -WALL, spring]], [w, 0]);
  }
  // The granite piers grow in two steps, each with a light ledge. Both ends go on as walls into the bank.
  for (let i = 0; i <= ARCHES; i++) {
    const u = FIRST + i * bay, f = frame(onTrack(u - 1), onTrack(u + 1)), k = m.in(f), end = i % ARCHES === 0, spring = bed(u) - crown - OPEN / 2, low = bottom(onTrack(u));
    if (!end) for (let j = 0; j < 3; j++) {
      const w = (bay - OPEN) / 2 - 0.05 + j * 0.14, d = PIER + j * 0.14, high = j ? spring - STEPS[j - 1] : spring - 0.18, foot = j < 2 ? spring - STEPS[j] : low; if (high - 0.2 < low) continue;
      const n = max(1, min(4, round((high - foot) / 1.6))); for (let c = 0; c < n; c++) k.block(pick(STONE, r()), 1 - w, 1 + w, -d, d, mix(foot, high, c / n), mix(foot, high, (c + 1) / n), { lid: false });
      if (j) for (const [x0, x1, y0, y1] of [[1 - w - 0.05, 1 + w + 0.05, -d - 0.05, -d + 0.2], [1 - w - 0.05, 1 + w + 0.05, d - 0.2, d + 0.05], [1 - w - 0.05, 1 - w + 0.2, -d + 0.2, d - 0.2], [1 + w - 0.2, 1 + w + 0.05, -d + 0.2, d - 0.2]]) k.block(LEDGE, x0, x1, y0, y1, high - 0.16, high + 0.02);
    }
    else for (let j = 0; j < 3; j++) { const o = i ? j * 4 : -j * 4 - 4, g = frame(onTrack(u + o), onTrack(u + o + 4)), q = m.in(g), top = bed(u + o + 2) - 0.02, low = min(ground(g.at(0, 3)), ground(g.at(0, -3)), ground(g.at(4, 3)), ground(g.at(4, -3))) - 2; q.block(STONE[j], -0.05, g.long + 0.05, -WALL, WALL, low, max(low + 0.2, top - crown), { lid: false }); q.block(PLASTER[j], -0.05, g.long + 0.05, -WALL - 0.02, WALL + 0.02, max(low + 0.2, top - crown), top); }
  }
  // The edge on both sides, and the gravel between them
  const from0 = FIRST - 12, n = 26, long = LAST + 12 - from0; for (let i = 0; i < n; i++) { const u = from0 + (i * long) / n, f = frame(onTrack(u), onTrack(u + long / n)), k = m.in(f), y = bed(u + long / n / 2); for (const s of [-1, 1]) { const [a, b] = [s * 2.7, s * (WALL + 0.06)].sort((x, z) => x - z); k.block(CAP, -0.06, f.long + 0.06, a, b, y - 0.12, y + 0.42, { base: true }); } k.face("stone #77716a", [[-0.02, -2.75, y + 0.1], [f.long + 0.02, -2.75, y + 0.1], [f.long + 0.02, 2.75, y + 0.1], [-0.02, 2.75, y + 0.1]]); }
  return { m, at };
}

const LANDMARKS = [
  { id: "punalur-suspension-bridge", building: "w1053191293", name: "Punalur Suspension Bridge", draw: bridge, open: true, notes: "The author's own model. Both towers stand where OpenStreetMap has their piers, 62 m apart, and the length of 122 m is the published one. Heights and details are measured in 27 openly licensed photos, with the published width of 20 feet as the scale: 9.8 m from the boards to the top of a tower, and an arch 3.1 m wide. The number of links and hanging rods, the piers below the boards and the sag of the chains are estimates. The boards are drawn level." },
  { id: "palaruvi-falls", building: "n8223978767", name: "Palaruvi Falls", draw: palaruvi, notes: "The author's own model, with moving water. The spot and the stream are OpenStreetMap's. The drop of 90 m is the published 300 feet, and a free height model agrees. The broad sheet at the top, the narrow slanting chute, the pool and the great boulders with a second small fall follow 14 openly licensed photos. The slope of the rock and the widths, 20 m at the top and about 10 m below, are estimates. The water is drawn as after rain. The place of each boulder and bush is made up." },
  { id: "palaruvi-bushes", building: "n8223978767", name: "Palaruvi Falls", draw: bushes, open: true, partly: true, notes: "The author's own model: bushes on both sides of the bare rock, as in the photos. The place of each is made up." },
  { id: "thenmala-dam", building: "w240922948", name: "Thenmala Dam", draw: dam, light: true, notes: "The author's own model. The line, the length of 335 m, the spillway's place and the two walls below it are OpenStreetMap's. The three gates, the stained slope, the piers, the valve house and the road with its lamps follow seven openly licensed photos. The top is drawn at 119 m above the sea, 3 m over the published full level of the lake, and the wall stands about 53 m above the river. Its slope is an estimate. The part below the river isn't drawn." },
  { id: "thirteen-arch-bridge", building: "w32359342", name: "Thirteen Arch Bridge", draw: viaduct, open: true, notes: "The author's own model. The line is OpenStreetMap's, and 13 arches on 102.72 m are the published numbers. The smooth gray walls of the widened bridge, the dark round arches and the granite piers with two ledges follow four openly licensed photos. Published heights contradict each other (5 and 30 m). It is drawn 16 m high, from the ground heights, and the train on one of them agrees. The widths of the arches, about 5 m, and of the bridge, 6 m, are estimates. OpenStreetMap doesn't say where the arches start, so they stand where the ground is lowest." },
  { id: "ottackal-weir", building: "w252714744", name: "Ottackal Weir", draw: weir, light: true, notes: "The author's own model. The line and the length are OpenStreetMap's. The road on piers, the curved sill under it and the flat rock below follow one openly licensed photo from the lookout above. The number of openings, eight, and all heights are estimates. The place of each rock is made up." },
];
scene.falls = [];
const made = LANDMARKS.map(({ draw, light, ...o }) => ({ ...o, ...draw(), ...(light && { light: draw(true).m }) }));

if (process.env.DRAFT) { for (const { m, at, id } of made) { writeFileSync(join(process.env.DRAFT, `${id}.glb`), glb(m.g)); let n = 0; for (const p of m.g.sets.values()) n += p.length / 9; console.log(id, n, from(at).map((v) => v.toFixed(6)).join(",")); } writeFileSync(join(process.env.DRAFT, "scene.json"), JSON.stringify(scene)); writeFileSync(join(process.env.DRAFT, "place.json"), JSON.stringify(read("place.json"))); process.exit(); }
/** Whether a spot lies on one of the landmarks, with `more` meters around it. */
const between = (f, p, u0, u1, v0, v1) => { const [u, v] = f.of(p); return u > u0 && u < u1 && v > v0 && v < v1; };
const onSight = (p, more) => between(BRIDGE, p, -END - 14 - more, END + 14 + more, -7 - more, 7 + more) || between(FALLS, p, -52 - more, 36 + more, -50 - more, 50 + more) || between(FALLS, p, 30, 78, -15 - more, 17 + more) || between(DAM, p, -14 - more, DAM.long + 14 + more, -5 - more, 5 + more) || (between(DAM, p, 0, DAM.long, -48, 0) && DAM.of(p)[1] > -8 - max(0, TOP - damFoot(DAM.of(p)[0]) - 9) * 0.9 - more) || between(DAM, p, 164 - more, 224 + more, -140 - more, 0) || between(WEIR, p, -12, WEIR.long + 12, -16 - more, 5 + more) || beside(TRACK, p).gap < 4.5 + more;
// Trees don't grow in the river, on the rock, in a street or in a house. The canopy survey counts leaves that hang over the water.
const bytes = readFileSync(join(folder, "trees.bin")), trees = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2);
const near = new Map(), BLOCK = 40, blockOf = (v) => floor(v / BLOCK), note = (points, wide, hit) => { const [xs, ys] = [0, 1].map((k) => points.map((p) => p[k])); for (let i = blockOf(min(...xs) - wide); i <= blockOf(max(...xs) + wide); i++) for (let j = blockOf(min(...ys) - wide); j <= blockOf(max(...ys) + wide); j++) { const k = `${i},${j}`; if (!near.has(k)) near.set(k, []); near.get(k).push(hit); } };
// A trunk stays half a meter off the street, and out of every house.
for (const [wide, ...line] of scene.roads) { const l = pairs(line); for (let i = 0; i + 1 < l.length; i++) { const piece = [l[i], l[i + 1]], half = wide / 2 + 0.5; note(piece, half, Object.assign((p) => beside(piece, p).gap < half, { street: (p) => beside(piece, p).gap < half - 0.9 })); } }
const onStreet = (p) => near.get(`${blockOf(p[0])},${blockOf(p[1])}`)?.some((hit) => hit.street?.(p));
for (const [, , ...r] of scene.buildings) { const ring = pairs(r); note(ring, 0, (p) => inside(p, ring)); }
/** The clearing around the pool, so the foot of the falls can be seen from below. */
const inFront = (p) => { const q = FALLS.of(p); return q[0] > 36 && q[0] < 95 && abs(q[1]) < 17; };
const bare = (p) => near.get(`${blockOf(p[0])},${blockOf(p[1])}`)?.some((hit) => hit(p)) || wet(p) || onSight(p, 1) || inFront(p), kept = [];
/** Whether a tree's shadow in the afternoon hangs more than 4 m above the ground. The map lays it on a sheet through the tree's foot, which leaves the ground at the edge of a steep slope. */
const hangs = (x, y, tall) => {
  const h = (a, b) => drawn(a, -b), [e, n] = [(h(x + 8, y) - h(x - 8, y)) / 16, (h(x, y + 8) - h(x, y - 8)) / 16], [sx, sy] = [-0.62 / 0.6, -0.5 / 0.6], long = (tall * 0.65) / max(0.3, 1 - e * sx - n * sy), [dx, dy] = [-sx * long, -sy * long];
  return h(x, y) + e * dx + n * dy + 0.5 - h(x + dx, y + dy) > 4;
};
for (let i = 0; i < trees.length; i += 3) if (!bare([trees[i] / 2, trees[i + 1] / 2]) && !hangs(trees[i] / 2, trees[i + 1] / 2, (trees[i + 2] % 1000) / 10)) kept.push(trees[i], trees[i + 1], trees[i + 2]);
writeFileSync(join(folder, "trees.bin"), Buffer.from(Int16Array.from(kept).buffer));
console.log(`${trees.length / 3} trees before, ${kept.length / 3} now`);

// Overture took rocks in the rivers and parts of the bridges and the dam for houses, and a few joined blocks reach over a street.
// Five more that only the finished map shows on a street.
const LEFT = [[8.990043, 77.026785], [8.924186, 76.927362], [9.003342, 76.937609], [8.914952, 77.053184], [9.008032, 76.925195]].map((p) => flat(p));
const rocks = scene.buildings.flatMap(([id, , ...r], i) => { const q = pairs(r), mid = [0, 1].map((k) => q.reduce((v, c) => v + c[k], 0) / q.length); return !id && (LEFT.some((p) => away(p, mid) < 4) || wet(mid) || onSight(mid, 2) || onStreet(mid)) ? [i] : []; });
if (scene.gone?.length) throw new Error("Some blocks are gone already, so the count of the rocks would be wrong.");
scene.buildings = scene.buildings.filter((_, i) => !rocks.includes(i)); if (rocks.length) scene.gone = rocks;
console.log(`${rocks.length} rocks, bridges and houses in the street taken out`);


// The trains run over the thirteen arches at the height of the model, which has piers of its own. This file has no `made`, so `npm run trains` leaves it alone.
const lifted = ([x, y, h]) => { const { gap, run } = beside(whole, [x, y]), out = max(0, START - run, run - FINISH); return gap > 6 || out > NEAR ? [x, y, h] : [x, y, railAt(run, h + low) - low]; };
const finer = (points) => points.flatMap((a, i) => { const b = points[i + 1]; if (!b) return [a]; const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = away(mid, TRACK[5]) < 260 ? max(1, round(away(a, b) / 10)) : 1; return Array.from({ length: n }, (_, k) => a.map((v, j) => mix(v, b[j], k / n))); });
rails.tracks = rails.tracks.map(([kind, ...l]) => { const points = unpack(l), on = points.every((p) => beside(TRACK, p).gap < 1); return [on && kind > 1 && kind < 4 ? kind + 2 : kind, ...pack(finer(points).map(lifted))]; });
for (const r of rails.routes) r.line = pack(finer(unpack(r.line)).map(lifted));
const masts = []; { let at = [0, 0, 0]; for (let i = 0; i < rails.masts.length; i += 4) { at = at.map((v, j) => v + rails.masts[i + j] / 10); masts.push([lifted(at), rails.masts[i + 3]]); } }
const mastSpots = pack(masts.map(([q]) => q)); rails.masts = masts.flatMap(([, turn], i) => [...mastSpots.slice(i * 3, i * 3 + 3), turn]);
delete rails.made; writeFileSync(join(folder, "rails.json"), `${JSON.stringify(rails)}\n`);

writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
const place = read("place.json"); place.counts.trees = kept.length / 3; for (const k of ["drawn", "guessed"]) place.counts[k] -= rocks.length; writeFileSync(join(folder, "place.json"), `${JSON.stringify(place, null, 2)}\n`);
const drafts = mkdtempSync(join(tmpdir(), "punalur-"));
for (const { m, at, light, ...o } of made) {
  const file = join(drafts, `${o.id}.glb`);
  const plain = light && join(drafts, `${o.id}-plain.glb`); if (plain) writeFileSync(plain, glb(light.g));
  writeFileSync(file, glb(m.g));
  await addLandmark(folder, file, { ...(plain && { plain }), ...o, by, at: from(at), source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/punalur.mjs", license: "MIT", land: true, terrainFit: true }, console.log);
}

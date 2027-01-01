// Athirappilly in Kerala: the cliff of Athirappilly Falls, the long cascade of Vazhachal, Charpa Falls beside the road, Peringalkuthu Dam and the weir at Thumboormuzhi.
// The map's usual heights lie 30 m apart and turn the cliff into a gentle slope. So this first cuts the real drop into the ground, then draws the rock in front of it, and hangs moving water on it.
// Positions are from OpenStreetMap, and from the white water in Sentinel-2 images of 40 days. Rock, water and colors are compared with the openly licensed photos named in the place's SOURCES.md.
// Run after "npm run new": node site/scripts/art/athirappilly.mjs GITHUB_USERNAME. To do it again, start from a scene.json and a trees.bin that "npm run new" has just made.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { finerGround } from "../../../packages/opencities/src/builder/finer.mjs";
import { METERS, inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { along, cross, dot, glb, mix, shape, sub, unit } from "./tools.mjs";
import { noise } from "./crags.mjs";

const { abs, ceil, cos, floor, hypot, max, min, round, sin, PI } = Math;
const by = process.argv[2], folder = new URL("../../../places/in/athirappilly/", import.meta.url).pathname, read = (name) => JSON.parse(readFileSync(join(folder, name), "utf8"));
if (!by) throw new Error("Give your GitHub username.");
const { center } = read("place.json"), scene = read("scene.json"), low = scene.hills.low ?? 0, KX = METERS * cos((center[0] * PI) / 180);
if (scene.hills.fine) throw new Error("This ground already has its cliff. Start again from the scene.json that \"npm run new\" makes.");

// Everything below is in meters east and north of the map's center, and heights are above the sea.
const flat = ([lat, lon]) => [(lon - center[1]) * KX, (lat - center[0]) * METERS], from = ([x, y]) => [center[0] + y / METERS, center[1] + x / KX];
const add = ([a, b], [c, d], k = 1) => [a + c * k, b + d * k], away = ([a, b], [c, d]) => hypot(a - c, b - d), clamp = (v) => max(0, min(1, v)), soft = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const pairs = (r) => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2] / 2, r[i * 2 + 1] / 2]);
const rivers = scene.water.map(pairs), wet = (p) => rivers.some((r) => inside(p, r));
/** The nearest spot on a line: how far along it, how far away, and on which side (positive is left). */
function beside(line, p) {
  let best = { gap: Infinity }, run = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], d = sub(b, a), l = hypot(...d), t = clamp(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / l ** 2), q = add(a, d, t), gap = away(p, q);
    if (gap < best.gap) best = { gap, run: run + t * l, side: d[0] * (p[1] - a[1]) - d[1] * (p[0] - a[0]) >= 0 ? 1 : -1 };
    run += l;
  }
  return best;
}
const lengthOf = (line) => line.reduce((s, p, i) => s + (i ? away(p, line[i - 1]) : 0), 0);
/** The spot `run` meters along a line. */
function spotAt(line, run) { let left = max(0, run); for (let i = 0; i + 1 < line.length; i++) { const l = away(line[i], line[i + 1]); if (left <= l || i + 2 === line.length) return add(line[i], sub(line[i + 1], line[i]), left / l); left -= l; } }
/** The same line, evened out, so the rock has no sharp corners. */
const evened = (line, wide = 14) => { const whole = lengthOf(line), n = ceil(whole / 3); return Array.from({ length: n + 1 }, (_, i) => { const s = (i / n) * whole, r = min(wide, s, whole - s), a = spotAt(line, s - r), b = spotAt(line, s), c = spotAt(line, s + r); return [0, 1].map((k) => (a[k] + 2 * b[k] + c[k]) / 4); }); };
const usual = groundOf(scene.hills), before = ([x, y]) => usual(x, -y) + low;
const shoreGap = (p) => (wet(p) ? 0 : min(...rivers.map((r) => beside([...r, r[0]], p).gap)));

// Athirappilly Falls. The cliff is a line on OpenStreetMap, here from southwest to northeast, so the pool lies on its left.
const FALLS = flat([10.2849, 76.5692]), POOL = 81.5, LIP = 124;
const CLIFF = evened([[-134, -84], [-105, -68], [-78, -46], [-58, -44], [-37, -32], [-22, -27], [-9, -11], [53, 18], [77, 33], [104, 46], [128, 76], [141, 97]].map((p) => add(FALLS, p)), 16), CLIFF_LONG = lengthOf(CLIFF);
function cliffGround(p, was) {
  const { gap, run, side } = beside(CLIFF, p); if (gap > 220) return was;
  const d = gap * side, ends = min(run, CLIFF_LONG - run), water = wet(p), past = ends < 0.01 ? gap : 0, share = soft(1 - past / 45) * (d > 0 ? soft((110 - d) / 50) : soft((90 + d) / 50)) * soft(0.35 + ends / 40);
  const top = water ? LIP + min(1.5, max(0, -d) * 0.02) : max(was, LIP + 0.6), foot = water ? POOL : min(max(was, POOL + 0.8), POOL + 0.8 + shoreGap(p) * 0.45);
  // The pool is level right up to its banks.
  if (d > 12 && (water || past)) return mix(was, water ? POOL : min(was, POOL + 0.8 + shoreGap(p) * 0.6), soft((220 - gap) / 60));
  return mix(was, d <= 0 ? top : d < 4 ? mix(top, foot + 3, d / 4) : foot + 3 * clamp((12 - d) / 8), share);
}

// Vazhachal: the river slides down broad slabs. Its two banks from north to south, and the water's height at each pair.
const VAZHACHAL = flat([10.3005, 76.5919]), LEFT = [[56, 163], [21, 104], [-12, 58], [-37, 12], [-64, -35], [-119, -70], [-175, -92]].map((p) => add(VAZHACHAL, p)), RIGHT = [[190, 112], [130, 62], [88, 32], [66, 2], [32, -83], [-24, -112], [-163, -151]].map((p) => add(VAZHACHAL, p)), LEVEL = [217, 214.5, 212, 203, 193.5, 187, 180];
/** Where a spot lies in the cascade: `t` from 0 at the top to 6 at the foot, and `u` from the left bank to the right one. */
function inCascade(p) {
  let best;
  const look = (t) => { const a = spotOn(LEFT, t), b = spotOn(RIGHT, t), d = sub(b, a), u = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / dot2(d), gap = away(p, add(a, d, clamp(u))); if (!best || gap < best.gap) best = { t, u, gap }; };
  for (let k = 0; k <= 48; k++) look(k / 8);
  for (let wide = 1 / 16; wide > 0.002; wide /= 2) { const { t } = best; look(max(0, t - wide)); look(min(6, t + wide)); }
  return best;
}
const dot2 = (d) => d[0] ** 2 + d[1] ** 2, spotOn = (line, t) => { const i = min(line.length - 2, floor(t)); return add(line[i], sub(line[i + 1], line[i]), t - i); }, levelAt = (t) => { const i = min(LEVEL.length - 2, floor(t)); return mix(LEVEL[i], LEVEL[i + 1], t - i); };
function cascadeGround(p, was) {
  if (away(p, VAZHACHAL) > 230) return was;
  const { t, gap } = inCascade(p), ends = soft(t / 0.8) * soft((6 - t) / 0.8);
  // The bank comes down to the water within a short, steep stretch, as in the photos.
  return mix(was, gap < 1 ? levelAt(t) : mix(levelAt(t) + 1.5 + gap * 0.5, was, soft(gap / 45)), ends);
}

// Charpa: a stream that slides down a steep rock face, right beside the road. Its line on OpenStreetMap, from the road up.
const CHARPA = flat([10.30396, 76.57962]), FACE = [[-26, -23], [-12, -11], [0, 0], [15, 28], [26, 49], [33, 72]].map((p) => add(CHARPA, p)), RISE = [[0, 184.5], [16, 186], [36, 201], [58, 213], [82, 216], [106, 219]];
function charpaGround(p, was) {
  const { gap, run } = beside(FACE, p); if (gap > 60) return was;
  return mix(was, along(RISE, run) + max(0, gap - 18) * 0.35, soft((60 - gap) / 36) * soft(run / 14) * soft((lengthOf(FACE) - run) / 14));
}

// Peringalkuthu Dam: a straight wall. The map's ground runs through it like a hill, so the river's side goes down to the river.
const DAM = [[10.3141021, 76.6335869], [10.3167347, 76.6354179]].map(flat), CREST = 425.4, DAM_LONG = away(...DAM), LAKE = 420, DEEP = 398;
const damFoot = (run) => along([[0, 421], [45, 414], [90, DEEP], [265, DEEP], [300, 411], [318, 420], [326, CREST], [340, 436]], run);
// The streets that lead onto the dam, as meters along it and to its left. The one at the north end climbs the hillside in a cutting.
const DAM_WAY = unit(sub(DAM[1], DAM[0])), byDam = ([run, off]) => add(add(DAM[0], DAM_WAY, run), [-DAM_WAY[1], DAM_WAY[0]], off), ROAD = CREST - 0.05;
const NORTH = [[318, 0], [355, 0], [398, 7], [433, 21]].map(byDam), SOUTH = [[-14, 6], [6, 0]].map(byDam);
function damGround(p, was) {
  const { gap, run, side } = beside(DAM, p); if (gap > 120) return was;
  const d = gap * side, past = run < 0.01 || run > DAM_LONG - 0.01 ? gap : 0;
  let h = d > 0 ? mix(was, max(min(was, damFoot(run) + max(0, d - 25) * 0.05), min(was, damFoot(run) - 2)), soft((95 - d) / 60) * soft(1 - past / 30)) : wet(p) ? mix(was, LAKE, soft((120 + d) / 60)) : was;
  // Both ends of the road on the dam lie level with the ground, so people can walk on and off.
  const cutting = beside(NORTH, p), bank = beside(SOUTH, p).gap;
  h = min(h, mix(ROAD, max(ROAD, was), clamp((cutting.run - 42) / 74)) + max(0, cutting.gap - 7));
  return wet(p) ? h : max(h, ROAD - max(0, bank - 9) * 0.35);
}

const truth = (p) => damGround(p, charpaGround(p, cascadeGround(p, cliffGround(p, before(p)))));
const spots = [[FALLS, 260], [VAZHACHAL, 235], [CHARPA, 120], [spotAt(DAM, DAM_LONG / 2), 260]];
scene.hills = await finerGround(scene.hills, center, spots.map(([p, r]) => [...from(p), r]), async (at) => { const [x, y] = flat(at); return (dx, dy) => truth([x + dx, y + dy]); });
console.log(`${scene.hills.fine.squares.length} squares of finer ground`);
const drawn = groundOf(scene.hills), ground = ([x, y]) => drawn(x, -y) + low;

// The road on the dam is level.
scene.decks = scene.decks.map((deck) => { const [wide, ...line] = deck, p = line.filter((_, i) => i % 3 !== 2); return beside(DAM, [p[0] / 2, p[1] / 2]).gap > 30 ? deck : [wide, ...line.map((v, i) => (i % 3 === 2 ? round((CREST + 0.1 - low) * 2) : v))]; });

/** The same chance every time, so a new run changes nothing. */
const chance = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, pick = (list, v) => list[max(0, min(list.length - 1, floor(v * list.length)))];
const ROCK = ["#443a33", "#4e4239", "#584a3f", "#625244", "#6c5a49"], DARK = ["#2c2926", "#332f2b", "#3b3530", "#433b34"], SLAB = ["#4a3f36", "#53463b", "#5c4d40", "#655445"], MOSS = ["#3d4a2a", "#46552e", "#4d5c33"], WATER = ["#f3f6f5", "#e2eaea", "#fafbfa", "#d3dfe0"], SPRAY = ["#cdd7d7", "#dbe3e2", "#bccaca", "#e6ebea"], LEAF = ["#2f4420", "#384f25", "#2a3d20", "#43592b"];

/** A model around `at`. Its points are map meters and heights above the sea. */
function model(at) {
  const g = shape(), base = ground(at), put = ([x, y, h]) => [x - at[0], h - base, at[1] - y];
  const m = {
    g,
    /** Falling water as a strip with smooth edges. `rows` hold a left and a right point, and `spot` puts a share of the way between them on the rock. */
    water(r, rows, wide, spot, out, colors = WATER) { for (let k = 0; k + 1 < rows; k++) for (let i = 0; i < wide; i++) m.face(`dull ${pick(colors, noise(i * 0.9, k * 0.3, rows) * 0.8 + r() * 0.2)}`, [spot(i / wide, k), spot((i + 1) / wide, k), spot((i + 1) / wide, k + 1), spot(i / wide, k + 1)], out); },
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
  };
  return m;
}

const falls = [];
/** Water that the site moves. It hangs 3 m in front of the ground, so it starts on the last high spot of the ground along its way. */
function flow(name, known, tall, start, out, long, top) {
  let edge = -6; for (let d = -6; d <= 8; d += 0.25) if (ground(add(start, out, d)) > top - 2.5) edge = d;
  const path = [edge - 0.5, edge + 1.5, edge + 4, edge + 7, long].map((d) => add(start, out, d));
  falls.push([name, tall, known, ...path.flatMap((p) => p.map((v) => round(v * 2)))]);
  return edge;
}

function athirappilly() {
  const at = add(FALLS, [-14, 30]), m = model(at), r = chance(77), step = 2.6, runOf = (p) => beside(CLIFF, add(FALLS, p)).run;
  // Where water goes over the edge, and how wide it is there. The first is on the left of the photos, and the last two are the pair on the right.
  const left = runOf([53, 18]), pair = [runOf([-30, -31]), runOf([-52, -42])];
  const streams = [[left, 10, 0.25], [left - 38, 2.6, 0.2], [left - 44, 1, 0.1], [pair[0] + 8, 0.9, 0], [pair[0], 6, 0.35], [mix(...pair, 0.5), 0.8, 0], [pair[1], 5.5, 0.3]];
  const A = runOf([-128, -81]), B = runOf([120, 66]), n = ceil((B - A) / step), rows = 17;
  const frame = (run) => { const a = spotAt(CLIFF, run - 5), b = spotAt(CLIFF, run + 5), d = unit(sub(b, a)); return { p: spotAt(CLIFF, run), out: [-d[1], d[0]] }; };
  // How far the drawn ground's own edge and foot stand out, so that the rock covers both.
  const reach = Array.from({ length: n + 1 }, (_, i) => { const { p, out } = frame(A + i * step), edge = [0.95, 0.75, 0.5, 0.25, 0.06].map((t) => { let far = -4; for (let d = -4; d < 13; d += 0.5) if (ground(add(p, out, d)) > mix(POOL, LIP, t)) far = d; return far; }); return edge; });
  const cover = (i, t) => { let v = 0, w = 0, most = -9; for (let k = -2; k <= 2; k++) { const e = reach[max(0, min(n, i + k))], d = along([[0.06, e[4]], [0.25, e[3]], [0.5, e[2]], [0.75, e[1]], [0.95, e[0]]], max(0.06, min(0.95, t))), f = 3 - abs(k); v += d * f; w += f; if (abs(k) < 2) most = max(most, d); } return max(v / w, most); };
  const waterAt = (run, t) => streams.findIndex(([s, half, spread]) => abs(run - s) < half * (1 + spread * (1 - t)));
  const columns = Array.from({ length: n + 1 }, (_, i) => {
    const run = A + i * step, { p, out } = frame(run), side = soft(min(i, n - i) / 7), top = LIP + 0.7 + (noise(run * 0.12, 3) - 0.5) * 2 * (waterAt(run, 1) < 0 ? 1 : 0.2) - (1 - side) * 3, c = [];
    for (let k = 0; k <= rows; k++) {
      const t = k / rows, ledge = waterAt(run, t) < 0 ? noise(run * 0.16, t * 7) * 1.7 + noise(run * 0.55, t * 2.2) * 1.2 - 0.9 : 0, d = cover(i, t) + 1.5 + ledge + 0.7 * soft((t - 0.8) / 0.15) - (1 - side) * 3;
      c.push([...add(p, out, d + (k ? 0 : 1.5)), k ? mix(POOL + 0.2, top, t) : POOL - 3]);
    }
    // The flat rock above, back to where the ground takes over.
    for (const [d, h] of [[-1.5, 0.5], [-5, 0.45], [-10, 0.3], [-16, 0.25], [-22, 0.2], [-28, -1.5]]) { const q = add(p, out, d + min(0, cover(i, 0.95))); c.push([...q, max(top - 0.4 + (noise(q[0] * 0.2, q[1] * 0.2) - 0.5) * 0.9, ground(q) + h * side - (1 - side) * 1.5)]); }
    return c;
  });
  const look = frame((A + B) / 2).out;
  m.sheet(columns.map((c) => c.slice(0, rows + 1)), (i, k) => {
    const run = A + i * step, t = k / rows, h = t * 42;
    // Rock that the spray keeps wet is darker, and the ledges between the falls are green.
    const near = min(...streams.filter((s) => s[1] > 2).map(([s, half]) => abs(run - s) - half)), moss = noise(run * 0.13, h * 0.22, 5);
    if (moss > 0.74 && t > 0.12 && t < 0.92) return `grass ${pick(MOSS, r())}`;
    return `cliff ${pick(near < 5 || (run < pair[0] && run > pair[1]) ? DARK : ROCK, noise(run * 0.5, h * 0.05) * 0.55 + noise(run * 0.1, h * 0.16, 2) * 0.35 + r() * 0.1)}`;
  }, [look[0], 0.25, -look[1]]);
  m.sheet(columns.map((c) => c.slice(rows)), (i, k) => { const run = A + i * step, water = streams.some(([s, half], j) => half > 2 && abs(run - s + (noise(k, j) - 0.5) * k * 3) < half + k * 0.8); return water && noise(i * 0.8, k * 1.1) > 0.25 ? `dull ${pick(WATER, r())}` : noise(run * 0.2, k * 0.9, 8) > 0.78 ? `grass ${pick(MOSS, r())}` : `cliff ${pick(SLAB, noise(run * 0.2, k * 0.8) * 0.85 + r() * 0.15)}`; });
  // The water itself lies on the rock. The big falls also move.
  for (const [s, half, spread] of streams) {
    const from = s + half > pair[0] + 7 && s < left - 50 ? 0.45 : 0, high = half < 1 && s < pair[0] ? 0.6 : 1, skin = (run, t) => { const i = max(0, min(n - 1, (run - A) / step)), a = floor(i), k = min(rows - 1, floor(t * rows)), at = (x, y) => columns[x][y], f = i - a, v = t * rows - k; return [0, 1, 2].map((c) => mix(mix(at(a, k)[c], at(a + 1, k)[c], f), mix(at(a, k + 1)[c], at(a + 1, k + 1)[c], f), v)); };
    m.water(r, 13, half > 2 ? ceil(half * 0.9) : 1, (u, k) => { const t = from + (high - from) * (k / 12), w = half * (1 + spread * (1 - t)), run = s + (u * 2 - 1) * w, { out } = frame(run), q = skin(run, t); return [...add(q, out, 0.55), q[2] + (k === 12 && high === 1 ? 0.25 : 0)]; }, [look[0], 0.25, -look[1]]);
  }
  // White water at the foot of each fall, then boulders in the pool and on the left bank.
  for (const [s, half] of streams) if (half > 2) { const { p, out } = frame(s), c = add(p, out, 9 + half * 0.5); for (let k = 0; k < half * 2.2; k++) { const q = add(c, [(r() - 0.5) * half * 3.2, (r() - 0.5) * half * 2.4]); m.boulder(r, q, max(ground(q), POOL) + 0.05, 1.6 + r() * 2.4, `dull ${pick(WATER, r())}`, { long: 1.5, flat: 0.22 }); } }
  for (let k = 0; k < 90; k++) { const run = A + r() * (B - A), { p, out } = frame(run), q = add(p, out, 14 + r() ** 1.5 * 62), h = ground(q); if (h > POOL + 6) continue; m.boulder(r, q, h + 0.1, (0.7 + r() ** 2 * 2.6) * (run > left ? 1.25 : 1), `cliff ${pick(run > left ? SLAB : ROCK, r())}`, { long: 1 + r() * 0.8 }); }
  // Flat slabs and tufts of grass that stand out of the river above the edge.
  for (let k = 0; k < 110; k++) { const run = A + r() * (B - A), { p, out } = frame(run), q = add(p, out, -26 - r() * 60); if (!wet(q)) continue; if (k % 4) m.boulder(r, q, ground(q) + 0.1, 1.2 + r() * 2.6, `cliff ${pick(SLAB, r())}`, { long: 1.6 + r(), flat: 0.35 }); else m.bush(r, q, ground(q) + 0.2, 0.6 + r() * 0.6); }
  // Bushes and trees close in on the bare rock from both ends.
  for (let k = 0; k < 90; k++) { const run = k % 2 ? A - 14 + r() * 24 : B + 20 - r() * 40, { p, out } = frame(max(0, run)), q = add(p, out, -9 + r() * 24); m.bush(r, q, max(ground(q), run > A && run < B && beside(CLIFF, q).side < 0 ? LIP : 0) + 0.8, 1.6 + r() * 2.2); }
  let first = true;
  for (const [s, half] of streams) for (const off of half > 8 ? [-6.5, 0, 6.5] : half > 5 ? [-2.6, 2.6] : half > 2 ? [0] : []) { const { p, out } = frame(s + off); flow("Athirappilly Falls", first ? 4 : 0, 42, p, out, 13, LIP); first = false; }
  return { m, at };
}

function vazhachal() {
  const at = add(VAZHACHAL, [18, 12]), m = model(at), r = chance(41), n = 56, across = 40;
  // Long slabs that lie slanting across the slope, with white water between them.
  const ledges = (i, j) => noise(i * 0.13 + j * 0.05, j * 0.5 - i * 0.16) * 0.7 + noise(i * 0.4, j * 0.9 - i * 0.3, 4) * 0.3;
  const lines = Array.from({ length: n + 1 }, (_, j) => { const t = 0.75 + (j / n) * 3.9, a = spotOn(LEFT, t), b = spotOn(RIGHT, t); return Array.from({ length: across + 1 }, (_, i) => { const u = i / across, q = add(a, sub(b, a), -0.01 + u * 1.02), edge = min(u, 1 - u) < 0.01 || !j || j === n, slab = ledges(i, j), h = levelAt(t) + 0.8; return [...q, edge ? min(ground(q), levelAt(t)) - 1.2 : h + 0.5 + max(0, slab - 0.45) * 3.2 + noise(i * 0.35, j * 0.4) * 0.4]; }); });
  m.sheet(lines, (j, i) => { const slab = ledges(i, j), bar = 0.53 + 0.06 * sin(j * 0.2), u = i / across; return slab > bar || u < 0.03 || u > 0.97 ? `cliff ${pick(slab > bar + 0.13 ? SLAB : DARK, noise(i * 0.3, j * 0.6) * 0.8 + r() * 0.2)}` : slab > bar - 0.035 || noise(i * 0.35, j * 0.5, 9) > 0.74 ? `dull ${pick(["#8d9c9e", "#a3b0b0", "#76878b"], r())}` : `dull ${pick(SPRAY, r())}`; });
  // Bushes hang over the water along both banks.
  for (let k = 0; k < 230; k++) { const t = k < 60 ? 1.4 + r() * 1.6 : 0.3 + r() * 4.8, a = spotOn(LEFT, t), b = spotOn(RIGHT, t), d = unit(sub(b, a)), q = k < 60 || k % 3 ? add(b, d, 1 + r() ** (k < 60 ? 1 : 1.5) * 18) : add(a, d, -1 - r() ** 1.5 * 9); m.bush(r, q, ground(q) + 0.9, 1.5 + r() * 2.4); }
  for (let k = 0; k < 70; k++) { const t = 0.8 + r() * 3.9, u = k % 3 ? r() : r() < 0.5 ? r() * 0.08 : 1 - r() * 0.08, a = spotOn(LEFT, t), q = add(a, sub(spotOn(RIGHT, t), a), u); m.boulder(r, q, max(levelAt(t), ground(q)) + 0.7, 0.6 + r() * 1.3, `cliff ${pick(DARK, r())}`, { long: 1.3 + r(), flat: 0.6 }); }
  return { m, at };
}

function charpa() {
  const at = add(CHARPA, [-24, -8]), m = model(at), r = chance(19), long = lengthOf(FACE), n = 30, across = 24, half = 21;
  // Seen from the road: a broad fall on the left, a slanting one on the right, and a mossy rib between them.
  const line = evened(FACE, 18), lines = Array.from({ length: n + 1 }, (_, j) => { const run = 13 + (j / n) * (long - 34), a = spotAt(line, run - 4), b = spotAt(line, run + 4), d = unit(sub(b, a)), side = [d[1], -d[0]], p = spotAt(line, run); return Array.from({ length: across + 1 }, (_, i) => { const u = (i / across) * 2 - 1, w = half * mix(1, 0.72, j / n), q = add(p, side, u * w), rib = 1.8 * max(0, 1 - abs(u - 0.12 - j * 0.004) * 5), edge = abs(u) > 0.99 || !j || j === n; return [...q, edge ? ground(q) - 1.5 : max(ground(q), ground(p) - 1) + 1.1 + rib + noise(i * 0.5, j * 0.35) * 1.8 + noise(i * 1.1, j * 0.9) * 0.6]; }); });
  m.sheet(lines, (j, i) => {
    const u = (i / across) * 2 - 1;
    if (abs(u - 0.12) < 0.14 && r() < 0.6 && j > 9) return `grass ${pick(MOSS, r())}`;
    return `cliff ${pick(abs(u) > 0.75 ? ROCK : DARK, noise(i * 0.5, j * 0.6) * 0.7 + r() * 0.3)}`;
  });
  const skin = (u, j) => { const x = max(0, min(across - 0.01, ((u + 1) / 2) * across)), i = floor(x); return [0, 1, 2].map((c) => mix(lines[j][i][c], lines[j][i + 1][c], x - i)); };
  for (const [mid, slant, half, spread] of [[-0.32, -0.1, 0.13, 0.27], [0.42, 0.2, 0.1, 0.09]]) m.water(r, n, half + spread > 0.3 ? 8 : 4, (v, j) => { const down = 1 - j / n, [x, y, h] = skin(mid + slant * down + (v * 2 - 1) * (half + spread * down) + (noise(j * 0.4, v * 3, mid) - 0.5) * 0.06, j); return [x, y, h + 0.55]; }, undefined, SPRAY);
  for (let k = 0; k < 46; k++) { const j = floor(r() * n), s = k % 2 ? 1 : -1, [x, y] = lines[j][s > 0 ? across : 0], mid = lines[j][across / 2], d = unit([x - mid[0], y - mid[1]]), q = add([x, y], d, r() * 5); m.bush(r, q, ground(q) + 0.8, 1.3 + r() * 1.6); }
  for (let k = 0; k < 16; k++) { const q = add(lines[0][floor(r() * across)], [(r() - 0.5) * 3, (r() - 0.5) * 3]); m.boulder(r, q, ground(q) + 0.3, 0.7 + r() * 1.4, `cliff ${pick(DARK, r())}`, { long: 1.4 }); }
  for (const mid of [-0.42, 0.62]) for (let k = 0; k < 9; k++) { const [x, y] = skin(mid + (r() - 0.5) * (mid < 0 ? 0.7 : 0.35), 0), q = [x + (r() - 0.5) * 3, y + (r() - 0.5) * 3]; m.boulder(r, q, ground(q) + 0.3, 0.9 + r() * 1.3, `dull ${pick(SPRAY, r())}`, { long: 1.4, flat: 0.4 }); }
  for (const [mid, slant, known] of [[-0.32, -0.1, 2], [0.42, 0.2, 0]]) falls.push(["Charpa Falls", 27, known, ...[n, 22, 14, 7, 1].flatMap((j) => { const [x, y] = skin(mid + slant * (1 - j / n), j); return [round(x * 2), round(y * 2)]; })]);
  return { m, at };
}

function dam() {
  const at = add(spotAt(DAM, DAM_LONG / 2), [-22, 15]), m = model(at), d = unit(sub(DAM[1], DAM[0])), out = [-d[1], d[0]], q = (run, off, h) => [...add(add(DAM[0], d, run), out, off), h], STONE = "stone #8d877b", DAMP = "stone #746f66", CAP = "stone #a39d90", way = [out[0], 0.2, -out[1]], back = [-out[0], 0.2, out[1]];
  // Eight openings with steel gates near the middle, as in the photo from the lake.
  const from = 128, bay = 11, gates = 8, to = from + bay * gates, cut = (a, b, face) => { const n = ceil((b - a) / 12); for (let i = 0; i < n; i++) face(mix(a, b, i / n), mix(a, b, (i + 1) / n)); };
  const foot = (run) => min(damFoot(run), ground(q(run, 8, 0))) - 4;
  const wall = (a, b, top, color) => {
    // The lowest part stands upright, or people on foot would walk up the wall.
    const slope = (h) => 3.4 + max(0, top - 5 - h) * 0.68, knee = (run) => min(top - 5, max(...[4, 8, 12, 17].map((off) => ground(q(run, off, 0)))) + 5.5);
    const inner = (run) => (knee(run) < top - 5.6 ? 3.65 : 3.35);
    for (const [run, side] of [[a, -1], [b, 1]]) m.face(color, [q(run, -3.4, foot(run)), q(run, -3.4, top), q(run, 3.4, top), q(run, 3.4, top - 5), q(run, slope(knee(run)), knee(run)), q(run, slope(knee(run)), foot(run))], [d[0] * side, 0, -d[1] * side]);
    cut(a, b, (s, e) => {
      m.face(color, [q(s, 3.4, top), q(e, 3.4, top), q(e, 3.4, top - 5), q(s, 3.4, top - 5)], way);
      const p = [s, e].map((run) => [slope(knee(run)), knee(run), foot(run)]);
      m.face(color, [q(s, 3.4, top - 5), q(e, 3.4, top - 5), q(e, p[1][0], p[1][1]), q(s, p[0][0], p[0][1])], way);
      m.face(color, [q(s, p[0][0], p[0][1]), q(e, p[1][0], p[1][1]), q(e, p[1][0], p[1][2]), q(s, p[0][0], p[0][2])], way);
      m.face(DAMP, [q(s, -3.4, top), q(e, -3.4, top), q(e, -3.4, LAKE - 8), q(s, -3.4, LAKE - 8)], back);
      m.face(CAP, [q(s, 3.4, top), q(e, 3.4, top), q(e, -3.4, top), q(s, -3.4, top)]);
      // Hidden inside. Without it, rounding leaves a crack under the edge of the top, and people on foot slip into cracks.
      m.face(DAMP, [q(s, inner(s), top - 5.5), q(e, inner(e), top - 5.5), q(e, -3.3, top - 5.5), q(s, -3.3, top - 5.5)]);
    });
  };
  const block = (a, b, u, v, l, h, color) => { const p = [q(a, u, 0), q(b, u, 0), q(b, v, 0), q(a, v, 0)]; for (let i = 0; i < 4; i++) { const s = p[i], e = p[(i + 1) % 4], c = q((a + b) / 2, (u + v) / 2, 0), o = [(s[0] + e[0]) / 2 - c[0], 0, c[1] - (s[1] + e[1]) / 2]; m.face(color, [[s[0], s[1], l], [e[0], e[1], l], [e[0], e[1], h], [s[0], s[1], h]], o); } m.face(color, p.map(([x, y]) => [x, y, h])); };
  wall(-4, from, CREST - 0.3, STONE); wall(to, DAM_LONG + 4, CREST - 0.3, STONE);
  // The lower middle reaches into its neighbors, so there is no crack between them.
  wall(from - 1, to + 1, CREST - 6.5, DAMP);
  for (let i = 0; i <= gates; i++) block(from + i * bay - 1, from + i * bay + 1, -3.6, 4.6, CREST - 8, CREST - 0.3, STONE);
  for (let i = 0; i < gates; i++) { block(from + i * bay + 1, from + (i + 1) * bay - 1, -2.6, -2.2, CREST - 6.6, CREST - 1.2, "metal #4c5a63"); }
  block(from, to, -3.4, 3.4, CREST - 1, CREST - 0.3, CAP);
  for (const s of [-1, 1]) block(-4, DAM_LONG + 4, s * 3.4, s * 3.05, CREST - 0.3, CREST + 0.8, CAP);
  return { m, at };
}

// The weir at Thumboormuzhi: a low wall across the river that sends water into the canals on both banks.
const WEIR = [[-17, 79], [-15, 76], [-9, 72], [-1, 70], [38, 67], [85, 64], [127, 13], [101, -3], [80, -11], [83, -46], [35, -51], [14, -57], [-7, -67], [-20, -76], [-32, -86], [-41, -101]].map((p) => add(flat([10.2963, 76.4523]), p));
function weir() {
  const at = WEIR[4], m = model(at), corner = WEIR.map((p, i) => { const a = WEIR[max(0, i - 1)], b = WEIR[min(WEIR.length - 1, i + 1)], d = unit(sub(b, a)); return [d[1], -d[0]]; }), top = max(...WEIR.slice(3, 13).map(ground)) + 1.2;
  for (let i = 0; i + 1 < WEIR.length; i++) {
    const v = (k, off, h) => [...add(WEIR[k], corner[k], off), h], o = [corner[i][0], 0.2, -corner[i][1]], low = min(ground(WEIR[i]), ground(WEIR[i + 1])) - 3;
    m.face("stone #9a958b", [v(i, -1, top), v(i + 1, -1, top), v(i + 1, 1, top), v(i, 1, top)]);
    m.face("stone #858077", [v(i, 1, top), v(i + 1, 1, top), v(i + 1, 1, low), v(i, 1, low)], o);
    m.face("stone #858077", [v(i, -1, top), v(i + 1, -1, top), v(i + 1, -1, low), v(i, -1, low)], [-o[0], 0.2, -o[2]]);
  }
  return { m, at };
}

// People on foot walk over the rock of an `open` one, and along the top of the others.
const LANDMARKS = [
  { id: "athirappilly-falls", building: "n2013145760", name: "Athirappilly Falls", draw: athirappilly, open: true, notes: "The author's own model, with moving water. The cliff's line is OpenStreetMap's. Where the falls stand is measured in Sentinel-2 images of 40 days, and their widths, the rock and the colors in twelve openly licensed photos. The drop is drawn as 42 m: two free height models give 42 to 45 m from the river above to the pool, and the falls' width in the photos agrees. Most pages say 80 feet (24 m). The water is drawn as in the wet months. The place of each boulder and bush is made up." },
  { id: "vazhachal-falls", building: "n582568263", name: "Vazhachal Falls", draw: vazhachal, open: true, notes: "The author's own model. The banks are OpenStreetMap's. The white water lies where Sentinel-2 images show it. The slope is estimated from a free height model on the river above and below, about 20 m over 100 m. The long slabs with water between them and the colors follow four openly licensed photos. The place of each slab is made up." },
  { id: "charpa-falls", building: "n2013145764", name: "Charpa Falls", draw: charpa, open: true, notes: "The author's own model. The stream and the road are OpenStreetMap's. The broad fall on the left, the slanting one on the right and the mossy rib between them follow four openly licensed photos. The height, about 27 m, and the slope are estimates from the photos and a free height model. It is drawn as in the wet months. In the dry season it is bare rock." },
  { id: "peringalkuthu-dam", building: "w469498708", name: "Peringalkuthu Dam", draw: dam, notes: "A simple shape. The line and length are OpenStreetMap's. The gates near the middle follow one openly licensed photo from the lake. The side toward the river is an estimate, because no photo shows it, and so is the height of the wall, about 27 m above the river there." },
  { id: "thumboormuzhi-weir", building: "w190680078", name: "Thumboormuzhi Weir", draw: weir, notes: "A simple shape on OpenStreetMap's line of the weir. Its height and width are estimates. The hanging bridge nearby isn't drawn, because the map doesn't say where it crosses." },
];

const made = LANDMARKS.map(({ draw, ...o }) => ({ ...o, ...draw() }));
// Trees don't grow in the river, on the rock, in a street or in a house. The canopy survey counts leaves that hang over the water.
const bytes = readFileSync(join(folder, "trees.bin")), trees = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2), boxes = rivers.map((r) => ({ r, x0: min(...r.map((p) => p[0])), x1: max(...r.map((p) => p[0])), y0: min(...r.map((p) => p[1])), y1: max(...r.map((p) => p[1])) }));
const near = new Map(), BLOCK = 40, blockOf = (v) => floor(v / BLOCK), note = (points, wide, hit) => { const [xs, ys] = [0, 1].map((k) => points.map((p) => p[k])); for (let i = blockOf(min(...xs) - wide); i <= blockOf(max(...xs) + wide); i++) for (let j = blockOf(min(...ys) - wide); j <= blockOf(max(...ys) + wide); j++) { const k = `${i},${j}`; if (!near.has(k)) near.set(k, []); near.get(k).push(hit); } };
// A trunk stays half a meter off the street, and out of every house.
for (const [wide, ...line] of scene.roads) { const l = pairs(line); for (let i = 0; i + 1 < l.length; i++) { const piece = [l[i], l[i + 1]], half = wide / 2 + 0.5; note(piece, half, (p) => beside(piece, p).gap < half); } }
for (const [, , ...r] of scene.buildings) { const ring = pairs(r); note(ring, 0, (p) => inside(p, ring)); }
const bare = (p) => near.get(`${blockOf(p[0])},${blockOf(p[1])}`)?.some((hit) => hit(p)) || boxes.some((b) => p[0] > b.x0 && p[0] < b.x1 && p[1] > b.y0 && p[1] < b.y1 && inside(p, b.r)) || beside(FACE, p).gap < 23 || beside(DAM, p).gap < 24 || (away(p, FALLS) < 200 && beside(CLIFF, p).gap < 16), kept = [];
for (let i = 0; i < trees.length; i += 3) if (!bare([trees[i] / 2, trees[i + 1] / 2])) kept.push(trees[i], trees[i + 1], trees[i + 2]);
writeFileSync(join(folder, "trees.bin"), Buffer.from(Int16Array.from(kept).buffer));
console.log(`${trees.length / 3} trees before, ${kept.length / 3} now`);

// Overture took bare rocks in the river and beside Charpa Falls for houses. Some of its houses also lie a few meters off, with their middle on a street.
const streets = new Map();
for (const [wide, ...line] of scene.roads) { const l = pairs(line); for (let i = 0; i + 1 < l.length; i++) { const piece = [l[i], l[i + 1]], [xs, ys] = [0, 1].map((k) => piece.map((p) => p[k])); for (let x = blockOf(min(...xs) - wide); x <= blockOf(max(...xs) + wide); x++) for (let y = blockOf(min(...ys) - wide); y <= blockOf(max(...ys) + wide); y++) { const k = `${x},${y}`; if (!streets.has(k)) streets.set(k, []); streets.get(k).push([piece, wide / 2 + 0.1]); } } }
/** The middle of an outline, by its area. */
const middleOf = (ring) => { const o = ring[0]; let area = 0, x = 0, y = 0; ring.forEach((a, i) => { const p = sub(a, o), q = sub(ring[(i + 1) % ring.length], o), c = p[0] * q[1] - q[0] * p[1]; area += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; }); return area ? add(o, [x, y], 1 / (3 * area)) : o; };
const middles = scene.buildings.map(([id, , ...r]) => (id ? null : middleOf(pairs(r)))), which = (hit) => middles.flatMap((p, i) => (p && hit(p) ? [i] : []));
const rocks = which((p) => wet(p) || beside(FACE, p).gap < 23), onStreets = which((p) => streets.get(`${blockOf(p[0])},${blockOf(p[1])}`)?.some(([piece, half]) => beside(piece, p).gap < half)), wrong = new Set([...rocks, ...onStreets]);
if (scene.gone?.length) throw new Error("Some blocks are gone already, so the count of the wrong houses would be wrong.");
scene.buildings = scene.buildings.filter((_, i) => !wrong.has(i)); if (wrong.size) scene.gone = [...wrong].sort((a, b) => a - b);
console.log(`${rocks.length} rocks that were drawn as houses, and ${onStreets.length} houses on a street`);

scene.falls = falls;
writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
const place = read("place.json"); place.counts.trees = kept.length / 3; for (const k of ["drawn", "guessed"]) place.counts[k] -= wrong.size; writeFileSync(join(folder, "place.json"), `${JSON.stringify(place, null, 2)}\n`);
const drafts = mkdtempSync(join(tmpdir(), "athirappilly-"));
for (const { m, at, ...o } of made) {
  const file = join(drafts, `${o.id}.glb`);
  writeFileSync(file, glb(m.g));
  await addLandmark(folder, file, { ...o, by, at: from(at), source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/athirappilly.mjs", license: "MIT", land: true, terrainFit: true }, console.log);
}

// Idukki in Kerala: the arch dam between the rock hills Kuravan and Kurathi, Cheruthoni Dam, and bare rock on the hills and on Calvary Mount.
// The map's usual heights lie 30 m apart. They turn both dams into soft slopes and leave the lake uneven. So this first makes the lake level and cuts the two valleys below the dams, then puts the walls in.
// Lines and lengths are OpenStreetMap's. The look follows the openly licensed photos named in the place's SOURCES.md. Only what visitors see from outside is drawn, as simple shapes.
// Run after "npm run new": node site/scripts/art/idukki.mjs GITHUB_USERNAME. To do it again, start from a scene.json and a trees.bin that "npm run new" has just made.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { finerGround } from "../../../packages/opencities/src/builder/finer.mjs";
import { METERS, inside } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { groundOf } from "../../../packages/opencities/src/engine/hills.ts";
import { along, cross, dot, glb, mix, shape, sub, unit } from "./tools.mjs";
import { noise } from "./crags.mjs";

const { abs, ceil, cos, floor, hypot, max, min, round, PI } = Math;
const by = process.argv[2], folder = new URL("../../../places/in/idukki/", import.meta.url).pathname, read = (name) => JSON.parse(readFileSync(join(folder, name), "utf8"));
if (!by) throw new Error("Give your GitHub username.");
const { center } = read("place.json"), scene = read("scene.json"), low = scene.hills.low ?? 0, KX = METERS * cos((center[0] * PI) / 180);
if (scene.hills.fine) throw new Error("This ground already has its dams. Start again from the scene.json that \"npm run new\" makes.");

// Everything below is in meters east and north of the map's center, and heights are above the sea.
const flat = ([lat, lon]) => [(lon - center[1]) * KX, (lat - center[0]) * METERS], from = ([x, y]) => [center[0] + y / METERS, center[1] + x / KX];
const add = ([a, b], [c, d], k = 1) => [a + c * k, b + d * k], away = ([a, b], [c, d]) => hypot(a - c, b - d), clamp = (v) => max(0, min(1, v)), soft = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const pairs = (r) => Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2] / 2, r[i * 2 + 1] / 2]);
/** Whether a spot lies in an outline, by the corners at its height only. The lake has more than 11,000 corners. */
const boxed = (r) => { const y0 = min(...r.map((p) => p[1])), rows = new Map(), row = (y) => floor((y - y0) / 25); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; for (let k = row(min(p[1], q[1])); k <= row(max(p[1], q[1])); k++) { if (!rows.has(k)) rows.set(k, []); rows.get(k).push([p, q]); } }); return { rows, row, x0: min(...r.map((p) => p[0])), x1: max(...r.map((p) => p[0])), y0, y1: max(...r.map((p) => p[1])) }; };
const within = ([x, y], { rows, row, x0, x1, y0, y1 }) => { if (x < x0 || x > x1 || y < y0 || y > y1) return false; let odd = false; for (const [[a, b], [c, d]] of rows.get(row(y)) ?? []) if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd; return odd; };
const waters = scene.water.map(pairs).map(boxed), islands = (scene.islands ?? []).map(pairs).map(boxed), LAKE_RING = waters.reduce((a, b) => ((a.x1 - a.x0) * (a.y1 - a.y0) > (b.x1 - b.x0) * (b.y1 - b.y0) ? a : b));
const inLake = (p) => within(p, LAKE_RING) && !islands.some((i) => within(p, i)), wet = (p) => waters.some((w) => within(p, w)) && !islands.some((i) => within(p, i));
/** The nearest spot on a line: how far along it, how far away, and on which side (positive is left). */
function beside(line, p) {
  let best = { gap: Infinity }, run = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], d = sub(b, a), l = hypot(...d) || 1e-9, t = clamp(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / l ** 2), q = add(a, d, t), gap = away(p, q);
    if (gap < best.gap) best = { gap, run: run + t * l, side: d[0] * (p[1] - a[1]) - d[1] * (p[0] - a[0]) >= 0 ? 1 : -1 };
    run += l;
  }
  return best;
}
const lengthOf = (line) => line.reduce((s, p, i) => s + (i ? away(p, line[i - 1]) : 0), 0);
/** The spot `run` meters along a line, also a little before its start or past its end. */
function spotAt(line, run) { let left = run; for (let i = 0; i + 1 < line.length; i++) { const l = away(line[i], line[i + 1]); if (left <= l || i + 2 === line.length) return add(line[i], sub(line[i + 1], line[i]), left / l); left -= l; } }

// The lake where OpenStreetMap's shoreline lies, and the road on both dams.
const LAKE = 724, CREST = 736;
// The arch dam, from its south end to its north end: the edge toward the lake, as mapped. The river's side is on its right.
const ARCH = [[1379.1, 361.2], [1357.1, 371.7], [1337.7, 381.1], [1315.7, 392.9], [1298.9, 402.9], [1285.3, 412.7], [1274.1, 422.7], [1262.7, 435.7], [1251.2, 450.8], [1243.9, 462.6], [1236.5, 477.4], [1230, 494.7], [1225.4, 514.3], [1222.3, 534.4], [1220.7, 552.4], [1219.9, 579.8], [1220.2, 599.9], [1222.6, 622], [1226.5, 645.4]], ARCH_LONG = lengthOf(ARCH);
// Cheruthoni Dam, from southwest to northeast. The river's side is on its left.
const WALL = [[9.8439, 76.965], [9.84756, 76.96937]].map(flat), WALL_LONG = away(...WALL), WAY = unit(sub(WALL[1], WALL[0])), byWall = (run, off) => add(add(WALL[0], WAY, run), [-WAY[1], WAY[0]], off), inWall = (p) => { const d = sub(p, WALL[0]); return [d[0] * WAY[0] + d[1] * WAY[1], d[1] * WAY[0] - d[0] * WAY[1]]; };
// Kulamavu Dam holds the other end of the lake. It isn't drawn, but its valley must stay low.
const KULAMAVU = [[9.80212, 76.88501], [9.80325, 76.88632], [9.80395, 76.88711], [9.80451, 76.88713]].map(flat);
// The gorge below the arch dam, across and down the river: a V between two rock faces.
const ACROSS = unit(sub(ARCH.at(-1), ARCH[0])), MID = add(ARCH[0], ACROSS, away(ARCH[0], ARCH.at(-1)) / 2), inGorge = (p) => { const d = sub(p, MID); return [d[0] * ACROSS[0] + d[1] * ACROSS[1], d[0] * ACROSS[1] - d[1] * ACROSS[0]]; };
const GORGE = [[-175, 757], [-150, 736], [-100, 676], [-22, 577], [-4, 577], [80, 657], [150, 736], [175, 750]];
// The river's middle, across the gorge, by meters down the river from the line between the dam's ends. At the wall it follows the photos, which show the V's lowest point near the middle.
const RIVER = [[-60, -13], [45, -13], [73, -25], [103, -24], [143, -16], [211, 6]], riverAt = (v) => along(RIVER, v), LOWEST = -13;

/** The lake is level, and its shore isn't lower than the water. */
const { half, across } = scene.hills, cell = (2 * half) / (across - 1), up = []; scene.hills.steps.reduce((s, v) => { up.push((s + v) / 10 + low); return s + v; }, 0);
{
  const spot = (k) => [(k % across) * cell - half, half - floor(k / across) * cell], level = new Set(); let raised = 0, most = 0;
  up.forEach((_, k) => { if (inLake(spot(k))) level.add(k); });
  const river = (p) => { const [run, off] = inWall(p); if (run > -20 && run < WALL_LONG + 20 && off > 0 && off < 700) return true; const a = beside(ARCH, p); if (a.side < 0 && a.gap < 400) return true; return beside(KULAMAVU, p).side > 0 && beside(KULAMAVU, p).gap < 500; };
  let edge = [...level]; const shore = new Set();
  for (let ring = 0; ring < 60 && edge.length; ring++) { const next = []; for (const k of edge) for (const q of [k - 1, k + 1, k - across, k + across]) { if (q < 0 || q >= up.length || abs((q % across) - (k % across)) > 1 || level.has(q) || shore.has(q) || up[q] >= LAKE + 0.8 || river(spot(q))) continue; shore.add(q); next.push(q); } edge = next; }
  for (const k of shore) { most = max(most, LAKE + 0.8 - up[k]); raised++; up[k] = LAKE + 0.8; }
  for (const k of level) up[k] = LAKE;
  console.log(`${level.size} corners of the lake are level, ${raised} on its shore went up, by ${most.toFixed(1)} m at most`);
  let last = 0; scene.hills = { ...scene.hills, steps: up.map((v) => { const n = round((v - low) * 10), s = n - last; last = n; return s; }) };
}

const usual = groundOf(scene.hills), before = ([x, y]) => usual(x, -y) + low;
/** How far a spot on the river's side is from the arch dam, or a negative number toward the lake. */
const belowArch = (p) => { const { gap, side } = beside(ARCH, p); return -gap * side; };
function gorgeGround(p, was) {
  const [u, v] = inGorge(p); if (abs(u) > 230 || v < -140 || v > 230) return was;
  const d = belowArch(p); if (d < 0 && d > -200 && v < 40 && abs(u) < 158) return inLake(p) || d > -14 ? LAKE : was;
  if (d < 0) return was;
  // The south face, Kuravan's, stays steep farther down the river than the north one.
  const far = u < 0 ? 210 : 170;
  return mix(was, along(GORGE, u - (riverAt(v) - LOWEST) * soft((90 - abs(u)) / 60)) + noise(p[0] * 0.05, p[1] * 0.05) * 4 - 2, soft((far - v) / 110) * soft((190 - abs(u)) / 32));
}
// The valley below Cheruthoni Dam: its floor along the wall. The map's own heights 160 m farther down the river agree within a few meters.
const VALLEY = [[-10, CREST], [22, 727], [60, 697], [100, 674], [140, 657], [220, 639], [270, 628], [306, 609], [392, 607], [430, 630], [500, 660], [540, 684], [590, 711], [618, 732], [WALL_LONG + 6, CREST]];
function wallGround(p, was) {
  const [run, off] = inWall(p); if (run < -30 || run > WALL_LONG + 30 || off < -30 || off > 260) return was;
  if (off < 5) return run > 4 && run < WALL_LONG - 4 && inLake(p) ? LAKE : was;
  const share = soft((250 - off) / 110) * soft((run + 25) / 30) * soft((WALL_LONG + 25 - run) / 30);
  return mix(was, min(was, along(VALLEY, run)), share);
}
// The four ends of the two crest roads lie level with the ground, so people can walk on and off.
const ENDS = [[add(ARCH[0], unit(sub(ARCH[0], ARCH[1])), 6), 10], [add(ARCH.at(-1), [0.1, 1], 7), 11], [byWall(-8, 3), 11], [byWall(WALL_LONG + 8, 3), 11]];
function level(p, was) { let h = was; for (const [at, r] of ENDS) { const gap = away(p, at); if (gap < r + 40) h = mix(h, CREST, soft((r + 26 - gap) / 26)); } return h; }
// The river's last stretch below the arch dam runs along that lowest line.
const gorgeSpot = (u, v) => add(add(MID, ACROSS, u), [ACROSS[1], -ACROSS[0]], v);
{
  const i = waters.findIndex((w) => w !== LAKE_RING && within(gorgeSpot(riverAt(103), 103), w)), ring = pairs(scene.water[i]), stays = (q) => inGorge(q)[1] > 70, from = ring.findIndex((q, k) => !stays(q) && stays(ring[(k + ring.length - 1) % ring.length])), turned = [...ring.slice(from), ...ring.slice(0, from)].filter(stays);
  const head = [turned.at(-1), turned[0]].map(inGorge), [first, last] = head[0][0] < head[1][0] ? [-1, 1] : [1, -1], bank = (side) => [55, 25, 0, -38].map((v) => gorgeSpot(riverAt(v) + side * 5, v));
  scene.water[i] = [...turned, ...bank(first), ...bank(last).reverse()].flatMap((q) => q.map((v) => round(v * 2))); waters[i] = boxed(pairs(scene.water[i]));
}
const truth = (p) => { const g = gorgeGround(p, wallGround(p, before(p))), d = belowArch(p), [run, off] = inWall(p); return (d > 6 && d < 60 && abs(inGorge(p)[0]) < 150) || (off > 6 && off < 60 && run > 12 && run < WALL_LONG - 12) ? g : level(p, g); };
const spots = [[add(MID, [ACROSS[1], -ACROSS[0]], 40), 260], ...[60, 220, 400, 570].map((run) => [byWall(run, 70), 190])];
scene.hills = await finerGround(scene.hills, center, spots.map(([p, r]) => [...from(p), r]), async (at) => { const [x, y] = flat(at); return (dx, dy) => truth([x + dx, y + dy]); });
console.log(`${scene.hills.fine.squares.length} squares of finer ground`);
const drawn = groundOf(scene.hills), ground = ([x, y]) => drawn(x, -y) + low;

/** The same chance every time, so a new run changes nothing. */
const chance = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, pick = (list, v) => list[max(0, min(list.length - 1, floor(v * list.length)))];
const ROCK = ["#554e45", "#5b544a", "#625b50", "#696155"], PALE = ["#756d60"], GRASS = ["#5d6040", "#636443"];

/** A model around `at`. Its points are map meters and heights above the sea. */
function model(at) {
  const g = shape(), base = ground(at), put = ([x, y, h]) => [x - at[0], h - base, at[1] - y];
  const m = {
    g,
    /** A flat face, turned so that it looks toward `out`: east, up, south. */
    face(color, points, out = [0, 1, 0]) { const p = points.map(put), way = cross(sub(p[1], p[0]), sub(p[2], p[0])), q = dot(way, out) < 0 ? p.reverse() : p; for (let i = 1; i + 1 < q.length; i++) g.tri(color, q[0], q[i], q[i + 1]); },
    /** A block with four corners on the map. */
    block(p, l, h, color) { const c = [0, 1].map((k) => p.reduce((s, q) => s + q[k] / 4, 0)); for (let i = 0; i < 4; i++) { const s = p[i], e = p[(i + 1) % 4]; m.face(color, [[...s, l], [...e, l], [...e, h], [...s, h]], [(s[0] + e[0]) / 2 - c[0], 0, c[1] - (s[1] + e[1]) / 2]); } m.face(color, p.map((q) => [...q, h])); },
  };
  return m;
}

const mix2 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
const WIDE = 7.6, STONE = ["#a19b8e", "#9c9689", "#979184"], WETTED = "stone #7a756b", CAP = "stone #b1aca0", PAVED = "stone #85827b";
/** `plain` is the light shape, which people on foot bump into. It leaves the small things out, so it needn't be simplified, which would open cracks. */
function arch(plain) {
  const m = model(MID), n = 72, rows = plain ? 2 : 7, edges = Array.from({ length: n + 1 }, (_, i) => { const run = -5 + (i / n) * (ARCH_LONG + 10), a = spotAt(ARCH, max(0, run - 9)), b = spotAt(ARCH, min(ARCH_LONG, run + 9)), d = unit(sub(b, a)); return { p: spotAt(ARCH, run), out: [d[1], -d[0]], run }; });
  // The wall is 7.6 m thick at its crest and 19.8 m at its foot, 169 m lower.
  const thick = (h) => WIDE + 12.2 * clamp((CREST - h) / 168.9), at = (e, off, h) => [...add(e.p, e.out, off), h];
  const col = edges.map((e) => { const near = [1, 6, 12, 18].map((k) => ground(add(e.p, e.out, WIDE + k))), foot = min(...near) - 5, knee = min(CREST - 3, max(...near) + 5.5); return { e, foot, knee, deep: thick(knee) }; });
  // Hidden behind the foot, the wall reaches as deep as its neighbors do.
  for (let i = 0; i < n; i++) {
    const a = col[i], b = col[i + 1], o = [a.e.out[0], 0, -a.e.out[1]], shade = floor(i / 3);
    for (let k = 0; k < rows; k++) {
      const h = (c, j) => mix(c.knee, CREST - 1.6, j / rows), q = (c, j) => at(c.e, thick(h(c, j)), h(c, j));
      m.face(`stone ${STONE[(shade * 5) % 3]}`, [q(a, k), q(b, k), q(b, k + 1), q(a, k + 1)], o);
    }
    // Rain leaves dark streaks below the crest, each narrower toward its end.
    if (!plain) for (let k = 0; k < 2; k++) { const t = (k + 0.2 + 0.6 * noise(i * 1.7, k, 2)) / 2, long = 0.12 + 0.75 * noise(i * 0.9, k * 3, 6) ** 2, wide = 0.06 + 0.1 * noise(i, k * 5, 8), way = [0, 1].map((j) => mix(a.e.out[j], b.e.out[j], t)), spot = (u, h) => [...add(mix2(a.e.p, b.e.p, u), way, thick(h) + 0.12), h], floorAt = mix(CREST - 2, mix(a.knee, b.knee, t), long); if (CREST - floorAt > 8) m.face("stone #7f796e", [spot(t - wide, CREST - 2), spot(t + wide, CREST - 2), spot(t + wide * 0.3, floorAt), spot(t - wide * 0.3, floorAt)], o); }
    // The lowest part stands upright, or people on foot would walk up the wall.
    m.face(WETTED, [at(a.e, a.deep, a.foot), at(b.e, b.deep, b.foot), at(b.e, b.deep, b.knee), at(a.e, a.deep, a.knee)], o);
    m.face(WETTED, [at(a.e, 0, LAKE - 8), at(b.e, 0, LAKE - 8), at(b.e, 0, CREST), at(a.e, 0, CREST)], [-o[0], 0, -o[2]]);
    // The road on the crest reaches a little past the wall, on a row of short supports.
    m.face(PAVED, [at(a.e, 0, CREST), at(b.e, 0, CREST), at(b.e, WIDE + 1, CREST), at(a.e, WIDE + 1, CREST)]);
    m.face(CAP, [at(a.e, WIDE + 1, CREST - 1), at(b.e, WIDE + 1, CREST - 1), at(b.e, WIDE + 1, CREST), at(a.e, WIDE + 1, CREST)], o);
    m.face(CAP, [at(a.e, WIDE - 0.4, CREST - 1), at(b.e, WIDE - 0.4, CREST - 1), at(b.e, WIDE + 1, CREST - 1), at(a.e, WIDE + 1, CREST - 1)], [0, -1, 0]);
    const inner = (c) => min(c.deep, WIDE);
    // Hidden inside. Without it, rounding leaves a crack under the edge of the road, and people on foot slip into cracks.
    m.face(WETTED, [at(a.e, 0.1, CREST - 4), at(b.e, 0.1, CREST - 4), at(b.e, inner(b) - 0.1, CREST - 4), at(a.e, inner(a) - 0.1, CREST - 4)]);
    for (const [u, v] of [[0, 0.35], [WIDE + 0.65, WIDE + 1]]) if (a.e.run > 1 && b.e.run < ARCH_LONG - 1) m.block([at(a.e, u, 0), at(b.e, u, 0), at(b.e, v, 0), at(a.e, v, 0)].map((q) => q.slice(0, 2)), CREST - 0.1, CREST + 1, CAP);
    if (plain) continue;
    const mid = add(spotAt(ARCH, (a.e.run + b.e.run) / 2), a.e.out, 0), s = [-a.e.out[1], a.e.out[0]];
    m.block([[-0.5, WIDE - 0.3], [0.5, WIDE - 0.3], [0.5, WIDE + 0.9], [-0.5, WIDE + 0.9]].map(([x, y]) => add(add(mid, s, x), a.e.out, y)), CREST - 3, CREST - 0.9, CAP);
  }
  for (const [c, s] of [[col[0], 1], [col[n], -1]]) { const o = [c.e.out[1] * s, 0, c.e.out[0] * s]; m.face(WETTED, [at(c.e, 0, c.foot), at(c.e, c.deep, c.foot), at(c.e, c.deep, c.knee), at(c.e, WIDE, CREST), at(c.e, 0, CREST)], o); }
  return { m, at: MID };
}

function cheruthoni(plain) {
  const rows = plain ? 1 : 4;
  const at = byWall(WALL_LONG / 2, 30), m = model(at), q = (run, off, h) => [...byWall(run, off), h], river = [-WAY[1], 0.2, -WAY[0]], lake = [WAY[1], 0.2, WAY[0]];
  // Five gates between six piers. The map shows the piers, 15.1 m apart.
  const from = 305, bay = 15.06, gates = 5, to = from + bay * gates, FRONT = 8.4, BACK = -1.4, SILL = 723.3;
  const foot = (run) => min(along(VALLEY, run), ...[9, 30, 60, 100].map((o) => ground(q(run, o, 0)))) - 5;
  const slope = (h) => FRONT + max(0, CREST - 9 - h) * 0.72;
  const knee = (run, top) => { let h = top - 6; for (let k = top - 6; k > foot(run) + 5; k--) { h = k; if (ground(q(run, slope(k) + 1.5, 0)) > k - 5.5) break; } return h; };
  const wall = (a, b, top, colors, wide = 0) => {
    const n = ceil((b - a) / 11), front = (h) => slope(h) + wide, side = (run, s) => m.face(WETTED, [q(run, BACK, foot(run)), q(run, front(knee(run, top)), foot(run)), q(run, front(knee(run, top)), knee(run, top)), q(run, front(top - 6), top - 6), q(run, FRONT + wide, top), q(run, BACK, top)], [WAY[0] * s, 0, -WAY[1] * s]);
    side(a, -1); side(b, 1);
    for (let i = 0; i < n; i++) {
      const s = mix(a, b, i / n), e = mix(a, b, (i + 1) / n), ks = knee(s, top), ke = knee(e, top), color = colors[i % colors.length];
      m.face(color, [q(s, FRONT + wide, top), q(e, FRONT + wide, top), q(e, front(top - 6), top - 6), q(s, front(top - 6), top - 6)], river);
      for (let k = 0; k < rows; k++) { const h = (f, t) => mix(top - 6, f, t / rows); m.face(color, [[s, ks, k], [e, ke, k], [e, ke, k + 1], [s, ks, k + 1]].map(([run, f, t]) => q(run, front(h(f, t)), h(f, t))), river); }
      m.face(WETTED, [q(s, front(ks), ks), q(e, front(ke), ke), q(e, front(ke), foot(e)), q(s, front(ks), foot(s))], river);
      m.face(WETTED, [q(s, BACK, top), q(e, BACK, top), q(e, BACK, LAKE - 8), q(s, BACK, LAKE - 8)], lake);
      m.face(PAVED, [q(s, FRONT + wide, top), q(e, FRONT + wide, top), q(e, BACK, top), q(s, BACK, top)]);
      m.face(WETTED, [q(s, FRONT - 0.2, top - 6.4), q(e, FRONT - 0.2, top - 6.4), q(e, BACK + 0.1, top - 6.4), q(s, BACK + 0.1, top - 6.4)]);
    }
  };
  const block = (a, b, u, v, l, h, color) => m.block([byWall(a, u), byWall(b, u), byWall(b, v), byWall(a, v)], l, h, color), GRAY = STONE.map((c) => `stone ${c}`);
  wall(-4, from, CREST, GRAY); wall(to, WALL_LONG + 4, CREST, GRAY);
  // The spillway reaches into its neighbors, so there is no crack between them.
  wall(from - 1, to + 1, SILL, ["stone #8a857a", "stone #827d73"]);
  for (let i = 0; i <= gates; i++) block(from + i * bay - 1.45, from + i * bay + 1.45, -7.5, 14.6, SILL - 9, CREST - 0.5, "stone #a39d90");
  for (let i = 0; i < gates; i++) block(from + i * bay + 1.4, from + (i + 1) * bay - 1.4, -3.4, -2.9, SILL - 1, SILL + 10.4, "metal #56636a");
  // The road crosses the gates on a slab.
  block(from - 1, to + 1, BACK, FRONT, CREST - 1.4, CREST, PAVED);
  for (const [u, v] of [[BACK, BACK + 0.35], [FRONT - 0.35, FRONT]]) block(1, WALL_LONG - 1, u, v, CREST - 0.1, CREST + 1, CAP);
  // Two walls guide the water down.
  for (const run of [from - 1.2, to + 1.2]) { const k = knee(run, SILL), c = [q(run, slope(k) + 5, k - 6), q(run, slope(k) + 5, k + 1), q(run, FRONT + 5, SILL - 3), q(run, FRONT - 1, SILL - 3), q(run, slope(k) - 2, k - 6)]; for (const s of [-1, 1]) m.face("stone #a39d90", c.map(([x, y, h]) => [...add([x, y], WAY, s * 1.2), h]), [WAY[0] * s, 0, -WAY[1] * s]); for (let i = 0; i < 2; i++) { const a = c[i], b = c[i + 1]; m.face("stone #a39d90", [[a, -1.2], [a, 1.2], [b, 1.2], [b, -1.2]].map(([p, s]) => [...add(p, WAY, s), p[2]]), [river[0], i ? 1 : 0.2, river[2]]); } }
  return { m, at };
}

/** Bare rock on the map's own ground: where `share` is above 0. It dives under the ground at its edges. */
function rocks(at, reach, size, share, color, top = at, keep = () => true) {
  const n = floor(reach / size), m = model(top), around = [[0, 0], [size, 0], [size, size], [0, size]];
  for (let j = -n; j < n; j++) for (let i = -n; i < n; i++) {
    if (!keep(add(at, [(i + 0.5) * size, (j + 0.5) * size]))) continue;
    const c = around.map(([a, b]) => [i * size + a, j * size + b]), v = c.map(share), cut = [];
    c.forEach((p, k) => { const w = v[(k + 1) % 4], q = c[(k + 1) % 4], f = v[k] / (v[k] - w); if (v[k] > 0) cut.push([...p, 0.35 + min(1, v[k] / 0.08) * (0.3 + 0.9 * noise(p[0] * 0.2, p[1] * 0.2, 9))]); if (v[k] > 0 !== w > 0) cut.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, -1.2]); });
    // Each triangle has its own tone, so that no squares show.
    const q = cut.map(([x, y, h]) => { const p = add(at, [x, y]); return [...p, ground(p) + h]; }), s = (i + j) % 2 && q.length === 4 ? [...q.slice(1), q[0]] : q;
    for (let k = 1; k + 1 < s.length; k++) m.face(`cliff ${color([c[0][0] + (k * size) / 3, c[0][1] + ((k % 2) * size) / 2])}`, [s[0], s[k], s[k + 1]]);
  }
  return { m, at: top };
}
const steepAt = (p) => hypot(ground(add(p, [6, 0])) - ground(add(p, [-6, 0])), ground(add(p, [0, 6])) - ground(add(p, [0, -6]))) / 12;
const KURAVAN = flat([9.8415, 76.9794]), KURATHI = flat([9.8456, 76.974]), CALVARY = flat([9.8065278, 77.0368784]);
/** The hills' bare faces: the steepest ground, close to the arch dam and down to its gorge. */
function face(top, at, reach, size, south, crown, more) {
  return rocks(at, reach, size, ([x, y]) => { const p = add(at, [x, y]), [u, v] = inGorge(p), d = belowArch(p); if (wet(p) || (d > -26 && d < 7 && abs(u) < 158)) return -1; if (d > 0 && d < 60 && abs(u) < 172) return (u < LOWEST) === south ? 0.3 : -1; const gone = hypot(x, y) / reach; return noise(x * 0.02 + 3, y * 0.03, 7) * 0.35 + noise(x * 0.09, y * 0.09, 3) * 0.2 - 0.62 + 0.62 * min(1.1, steepAt(p)) + more(u, v) - 1.4 * max(0, gone - 0.75); },
    ([x, y]) => { const p = add(at, [x, y]), [u, v] = inGorge(p), h = ground(p), s = noise(v * 0.12, u * 0.012, 4); return s > 0.76 ? PALE[0] : noise(x * 0.045, y * 0.045, 12) > 0.72 ? pick(GRASS, s) : pick(ROCK, s * 0.6 + noise(x * 0.05, y * 0.05) * 0.3 + noise(x * 0.31, y * 0.31) * 0.3); }, crown ? top : at, (p) => away(p, top) < CROWN === crown);
}
// The tour counts a stop as reached from the edge of its model. So only the rock around each summit belongs to its hill, and the faces below belong to the river's gorge. Otherwise the arch dam would check off both hills.
const CROWN = 48;
const kuravan = (crown) => face(KURAVAN, add(KURAVAN, [-95, 50]), 260, 6.5, true, crown, (u, v) => 0.3 * soft((160 - abs(v - 60)) / 80) * soft((-u + 10) / 30)), kurathi = (crown) => face(KURATHI, add(KURATHI, [190, -90]), 240, 6.5, false, crown, (u, v) => 0.12 * soft((140 - abs(v - 50)) / 80));
const calvary = () => rocks(CALVARY, 130, 4, ([x, y]) => { const p = add(CALVARY, [x, y]); return noise(x * 0.04 + 3, y * 0.05, 7) * 0.7 + noise(x * 0.13, y * 0.13, 3) * 0.3 - 0.58 + 0.45 * max(-0.3, min(0.5, steepAt(p) - 0.45)) - 0.4 * max(0, hypot(x, y) / 130 - 0.5); }, ([x, y]) => pick(ROCK, 0.3 + 0.7 * noise(x * 0.08, y * 0.08, 5)));

const LANDMARKS = [
  { id: "idukki-arch-dam", building: "w1173090303", name: "Idukki Arch Dam", draw: arch, notes: "A simple shape. The curve and the length are OpenStreetMap's. The height, 169 m from the deepest foundation, is the state electricity board's figure. The thickness, 7.6 m at the crest and 19.8 m at the foot, is an estimate. The V of the gorge and the streaks follow openly licensed photos. How high the crest lies above the sea, 736 m, is an estimate from the lake's highest level, and so is the exact line of the wall's foot." },
  { id: "cheruthoni-dam", building: "w1173097200", name: "Cheruthoni Dam", draw: cheruthoni, notes: "A simple shape. The line, the length and the six piers are OpenStreetMap's. The height, 138 m, and the size of the five gates are the state electricity board's figures. The slope of the river's side, the walls beside the spillway and the shape of the valley below are estimates, helped by one openly licensed photo of the foot." },
  { id: "kuravan-mala", building: "n3753001462", name: "Kuravan Mala", draw: () => kuravan(true), land: true, notes: "The hill itself is the map's own ground. The bare rock around its summit is drawn as a typical pattern on the steepest ground, after openly licensed photos. Where each patch lies is an estimate." },
  { id: "kurathi-mala", building: "n3753001463", name: "Kurathi Mala", draw: () => kurathi(true), land: true, notes: "The hill itself is the map's own ground. The bare rock around its summit is drawn as a typical pattern on the steepest ground, after openly licensed photos. Where each patch lies is an estimate." },
  { id: "gorge-south", building: "w826211088", name: "Periyar", draw: () => kuravan(false), land: true, partly: true, notes: "The rock face below Kuravan Mala, on the map's own ground, made steeper toward the river as photos show it. The pale streaks are a typical pattern after openly licensed photos. Where each patch lies is an estimate." },
  { id: "gorge-north", building: "w826211088", name: "Periyar", draw: () => kurathi(false), land: true, partly: true, notes: "The rock face below Kurathi Mala, on the map's own ground. The pale streaks are a typical pattern after openly licensed photos. Where each patch lies is an estimate." },
  { id: "calvary-mount", building: "n12541001884", name: "Calvary Mount", draw: calvary, land: true, notes: "The hill itself is the map's own ground. The slabs of bare rock near the top are a typical pattern on its steepest sides. Where each one lies is an estimate." },
];
const plainOf = { "idukki-arch-dam": arch, "cheruthoni-dam": cheruthoni };
const made = LANDMARKS.map(({ draw, ...o }) => ({ ...o, ...draw(false) }));

// Trees don't grow in the lake, on the dams, on bare rock, in a street or in a house. On an edge, their shadows would hang in the air.
const bytes = readFileSync(join(folder, "trees.bin")), trees = new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2);
const near = new Map(), BLOCK = 40, blockOf = (v) => floor(v / BLOCK), note = (points, wide, hit) => { const [xs, ys] = [0, 1].map((k) => points.map((p) => p[k])); for (let i = blockOf(min(...xs) - wide); i <= blockOf(max(...xs) + wide); i++) for (let j = blockOf(min(...ys) - wide); j <= blockOf(max(...ys) + wide); j++) { const k = `${i},${j}`; if (!near.has(k)) near.set(k, []); near.get(k).push(hit); } };
for (const [wide, ...line] of scene.roads) { const l = pairs(line); for (let i = 0; i + 1 < l.length; i++) { const piece = [l[i], l[i + 1]], half = wide / 2 + 0.5; note(piece, half, (p) => beside(piece, p).gap < half); } }
for (const [, , ...r] of scene.buildings) { const ring = pairs(r); note(ring, 0, (p) => inside(p, ring)); }
const dams = (p) => { const [run, off] = inWall(p), a = beside(ARCH, p); return (run > -8 && run < WALL_LONG + 8 && off > -14 && off < 16 + max(0, CREST - 9 - along(VALLEY, run)) * 0.72 + 6) || (a.gap < (a.side < 0 ? 32 : 10)); };
const bare = (p) => near.get(`${blockOf(p[0])},${blockOf(p[1])}`)?.some((hit) => hit(p)) || dams(p) || wet(p) || made.some((o) => o.land && o.covers?.(p)) || (belowArch(p) > 0 && steepAt(p) > 0.75 && away(p, MID) < 300), kept = [];
/** Whether the afternoon shadow of a tree would hang in the air. The site lays it on a flat sheet through the tree's foot, tilted like the ground there. */
const hangs = (p, tall) => { const [sx, sz] = [-0.62 / 0.6, 0.5 / 0.6], g = ([x, y]) => drawn(x, -y), gx = (g(add(p, [8, 0])) - g(add(p, [-8, 0]))) / 16, gz = (g(add(p, [0, -8])) - g(add(p, [0, 8]))) / 16, k = (tall * 0.65) / max(0.3, 1 - gx * sx - gz * sz), [ox, oz] = [-sx * k, -sz * k]; return g(p) + gx * ox + gz * oz + 0.5 - g(add(p, [ox, -oz])) > 5; };
for (let i = 0; i < trees.length; i += 3) if (!hangs([trees[i] / 2, trees[i + 1] / 2], (trees[i + 2] % 1000) / 10) && !bare([trees[i] / 2, trees[i + 1] / 2])) kept.push(trees[i], trees[i + 1], trees[i + 2]);
writeFileSync(join(folder, "trees.bin"), Buffer.from(Int16Array.from(kept).buffer));
console.log(`${trees.length / 3} trees before, ${kept.length / 3} now`);

// Overture took parts of the dams, and a rock in the gorge, for houses. Others stand in water or on a road, with their middle or with more than a third of their outline.
const lanes = new Map(); for (const [wide, ...line] of scene.roads) { const l = pairs(line); for (let i = 0; i + 1 < l.length; i++) { const piece = [l[i], l[i + 1]], [xs, ys] = [0, 1].map((k) => piece.map((p) => p[k])); for (let x = blockOf(min(...xs) - wide); x <= blockOf(max(...xs) + wide); x++) for (let y = blockOf(min(...ys) - wide); y <= blockOf(max(...ys) + wide); y++) { const k = `${x},${y}`; if (!lanes.has(k)) lanes.set(k, []); lanes.get(k).push([piece, wide / 2]); } } }
const onRoad = (p) => lanes.get(`${blockOf(p[0])},${blockOf(p[1])}`)?.some(([piece, half]) => beside(piece, p).gap < half);
/** Whether about a third of an outline, or more, lies in water or on a road. */
const mostlyOff = (ring) => { const [xs, ys] = [0, 1].map((k) => ring.map((p) => p[k])), [x0, x1, y0, y1] = [min(...xs), max(...xs), min(...ys), max(...ys)]; let all = 0, off = 0; for (let i = 0.5; i < 9; i++) for (let j = 0.5; j < 9; j++) { const p = [mix(x0, x1, i / 9), mix(y0, y1, j / 9)]; if (!inside(p, ring)) continue; all++; if (onRoad(p) || wet(p)) off++; } return off > all * 0.29; };
const blocks = scene.buildings.flatMap(([id, , ...r], i) => { const q = pairs(r), mid = [0, 1].map((k) => q.reduce((v, c) => v + c[k], 0) / q.length); return !id && (mostlyOff(q) || wet(mid) || dams(mid) || onRoad(mid) || (belowArch(mid) > 0 && belowArch(mid) < 230 && inGorge(mid)[1] < 140 && abs(inGorge(mid)[0]) < 120)) ? [i] : []; });
if (scene.gone?.length) throw new Error("Some blocks are gone already, so the count would be wrong.");
scene.buildings = scene.buildings.filter((_, i) => !blocks.includes(i)); if (blocks.length) scene.gone = blocks;
console.log(`${blocks.length} false houses on the dams, in water or on a road`);

writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
const place = read("place.json"); place.counts.trees = kept.length / 3; for (const k of ["drawn", "guessed"]) place.counts[k] -= blocks.length; writeFileSync(join(folder, "place.json"), `${JSON.stringify(place, null, 2)}\n`);
const drafts = mkdtempSync(join(tmpdir(), "idukki-"));
for (const { m, at, ...o } of made) {
  const file = join(drafts, `${o.id}.glb`);
  writeFileSync(file, glb(m.g));
  const plain = plainOf[o.id] && join(drafts, `${o.id}-plain.glb`); if (plain) writeFileSync(plain, glb(plainOf[o.id](true).m.g));
  await addLandmark(folder, file, { ...(plain && { plain }), ...o, by, at: from(at), source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/idukki.mjs", license: "MIT", land: true, terrainFit: true }, console.log);
}

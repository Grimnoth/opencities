// Visby's landmarks, drawn in code and put on the map as 3D models: the city wall with its towers and gates, the cathedral and the church ruins.
// Plans are from OpenStreetMap (visby.json), under the ODbL. Heights, windows and colors are estimated from openly licensed photos, listed in SOURCES.md in its folder.
// Everything stands on the map's ground, so run it after npm run new: node site/scripts/art/visby.mjs [part of an id]
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { plan } from "./plan.mjs";
import { glb } from "./tools.mjs";

const { PI, cos, sin, hypot, max, min, abs, sqrt, round, ceil, sign } = Math, folder = fileURLToPath(new URL("../../../places/se/visby/", import.meta.url));
const read = (f) => JSON.parse(readFileSync(f, "utf8")), { center } = read(`${folder}place.json`), { from, to } = project(center), ground = groundFrom(read(`${folder}scene.json`).hills);
const map = read(fileURLToPath(new URL("./visby.json", import.meta.url))), flat = (list) => list.map(([lat, lon]) => to({ lat, lon }));
const SELF = "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/visby.mjs", wanted = process.argv[2];
const latLon = (q) => { const p = from(q); return [p.lat, p.lon].map((v) => round(v * 1e7) / 1e7); };
const WALL = "ashlar #b9b2a1", EDGE = "stone #a69f8e", SHADE = "stone #7d776a", PALE = "ashlar #cdc7b8", RUIN = "ashlar #b3ab99", TILES = "tiles #b5583a", BLACK = "wood #2d2927", PANE = "glass #39444a", DARK = "paint #231f1c", COPPER = "copper #6b9a86", GOLD = "gold #c9a24a";
const apart = (a, b) => hypot(a[0] - b[0], a[1] - b[1]);
/** The same small unevenness at the same spot every time, from 0 to 1. */
const rough = (x, y) => { const v = sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
/** Leaves out corners that hardly bend the line, in half meters. */
const off = (p, a, b) => abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / (apart(a, b) || 1);
const eased = (ring, most = 1.4) => { const r = [...ring]; for (let i = 0; i < r.length && r.length > 4;) { if (off(r[i], r.at(i - 1), r[(i + 1) % r.length]) < most) r.splice(i, 1); else i++; } return r; };
const contains = ([x, y], r) => r.reduce((is, a, i) => { const c = r.at(i - 1); return (a[1] > y) !== (c[1] > y) && x < ((c[0] - a[0]) * (y - a[1])) / (c[1] - a[1]) + a[0] ? !is : is; }, false);
const turning = (r) => r.reduce((t, [x, y], i) => { const [a, c] = r[(i + 1) % r.length]; return t + x * c - a * y; }, 0), left = (r) => (turning(r) < 0 ? [...r].reverse() : r);

/** A wall with real openings. `base` and `top` give heights along it in meters, and each hole has its middle `u`, width `w`, `sill` and `spring`, where its pointed arch begins. */
function wall(b, m, p, q, thick, { base, top, holes = [], step = 5, cap = EDGE }) {
  const L = apart(p, q) / 2, d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], spot = (u, s, z) => b.at([p[0] + d[0] * u + d[1] * s * thick * 0.5, p[1] + d[1] * u - d[0] * s * thick * 0.5], z), n = max(1, ceil(L / step));
  if (L < 0.05) return;
  const cuts = new Set([...Array(n + 1).keys()].map((i) => (i * L) / n)), shares = [-1, -0.75, -0.4, 0, 0.4, 0.75, 1];
  for (const h of holes) for (const k of shares) cuts.add(h.u + (k * h.w) / 2);
  const line = [...cuts].sort((a, c) => a - c).filter((u, i, all) => !i || u - all[i - 1] > 1e-4), across = (u, z0, z1) => [spot(u, 1, z0), spot(u, -1, z0), spot(u, -1, z1), spot(u, 1, z1)];
  const arch = (h, u) => h.spring + (h.flat ? 0 : h.w * sqrt(max(0, 1 - ((1 + min(1, abs(u - h.u) / (h.w / 2))) / 2) ** 2)));
  const block = (u, v, l0, l1, h0, h1, under) => {
    b.s.quad(m, spot(u, 1, l0), spot(v, 1, l1), spot(v, 1, h1), spot(u, 1, h0)); b.s.quad(m, spot(v, -1, l1), spot(u, -1, l0), spot(u, -1, h0), spot(v, -1, h1));
    b.s.quad(cap, spot(u, 1, h0), spot(v, 1, h1), spot(v, -1, h1), spot(u, -1, h0)); if (under) b.s.quad(SHADE, spot(u, -1, l0), spot(v, -1, l1), spot(v, 1, l1), spot(u, 1, l0));
  };
  for (let i = 0; i + 1 < line.length; i++) {
    const u = line[i], v = line[i + 1], c = (u + v) / 2, h = holes.find((o) => abs(c - o.u) < o.w / 2);
    if (!h) { block(u, v, base(u), base(v), top(u), top(v)); continue; }
    if (h.sill > max(base(u), base(v))) block(u, v, base(u), base(v), h.sill, h.sill);
    const a = arch(h, u), e = arch(h, v); if (min(top(u), top(v)) > max(a, e) + 0.05) block(u, v, a, e, top(u), top(v), true);
  }
  for (const h of holes) { const z = max(h.sill, base(h.u)), a = h.u - h.w / 2, c = h.u + h.w / 2, high = (u) => min(h.spring, top(u)); b.s.quad(m, ...across(a, z, high(a))); b.s.quad(m, ...across(c, z, high(c)).reverse()); }
  b.s.quad(m, ...across(0, base(0), top(0)).reverse()); b.s.quad(m, ...across(L, base(L), top(L)));
}

// ---------------------------------------------------------------- the city wall
// Each stretch is a model of its own, because a model reaches at most 500 m and its gates at most 30 m above its lowest ground.
// Where streets and paths pass through: the spot, the way they run, the width and the height at the sides of the arch. All in the map's half meters, but width and height in meters.
const GATES = [[-555, 582, 15, 11, 3.4], [-277, -868, 4, -4, 3.6], [-500, -1042, 9, 40, 2.4], [603, 1154, 11, 9, 3.8], [-1103, -917, 13, 6, 2.6], [68, 1608, 10, 17, 2.6], [427, 1324, 9, 8, 2.8], [-366, 993, -50, 29, 2.2], [290, -232, 12, -8, 3.8], [535, 474, 13, -2, 2.6], [-476, -1046, 2, 30, 2.4], [-1151, -846, 5, 3, 2.4], [590, 690, 33, -8, 2.6], [-945, -1016, 0, 7, 4.2], [-144, 1372, 51, -29, 3], [-487, -1046, 0, 11, 3.8]]
  .map(([x, y, dx, dy, w]) => { const l = hypot(dx, dy); return { at: [x, y], d: [dx / l, dy / l], w }; });
// Towers that the map draws only as a bend of the wall, and the heights of all of them, in meters over the ground.
const BENDS = [[[366, -69], [384, -78], [390, -75], [390, -67], [378, -62]], [[461, 117], [474, 111], [481, 114], [478, 121], [461, 127]], [[497, 223], [509, 219], [514, 231], [504, 234]], [[529, 313], [546, 313], [548, 322], [565, 321], [569, 325], [567, 330], [530, 339]], [[568, 608], [584, 605], [588, 620], [572, 624]], [[604, 753], [620, 748], [623, 762], [607, 766]], [[634, 897], [668, 894], [672, 900], [668, 906], [634, 909]], [[627, 1025], [642, 1026], [640, 1040], [626, 1038]], [[192, 1503], [199, 1514], [199, 1518], [191, 1523], [187, 1521], [180, 1512]], [[43, -537], [52, -547], [61, -539], [52, -528]], [[-987, -1018], [-996, -1053], [-985, -1061], [-971, -1055], [-960, -1016]]];
const HIGH = { w508436750: [14, "tent"], w508436776: [15], w686918928: [14], w686918930: [17, "gable"], w1056903186: [14, "gable"], w1056903192: [15], w1111524902: [11], w1251136873: [19], w1251137387: [16], w1251162911: [16], w1251168092: [19], r14983169: [19] };
const TOWERS = [...Object.entries(map.towers).map(([id, r]) => ({ id, ring: flat(r), high: HIGH[id][0], roof: HIGH[id][1] })), ...BENDS.map((ring) => ({ ring, high: 16 }))];
const STRETCHES = [["sea", "w471666618", [["w471666618"], ["w1120321665"]], 5.5], ["north", "w471666623", [["w471666623"]], 9], ["northeast", "w471666622", [["w949620816", "w471666622", "w471666619"]], 9], ["east", "w471666621", [["w471666621"]], 9], ["southeast", "w471666592", [["w471666592"], ["w471666595"]], 9], ["south", "w471666598", [["w1251166883", "w471666598"]], 9], ["castle", "w7979178", [["w1056903156"], ["w7979178 0 9"]], 8], ["southwest", "w1251166884", [["w7979178 9 29", "w1251166884"]], 9], ["harbor", "w455294736", [["w455294736"]], 5]];
/** One way of the wall, or a piece of it from one numbered point to another. */
const lineOf = (w) => { const [id, a = 0, c = 999] = w.split(" "); return flat(map.walls[id]).slice(+a, +c + 1); };
const TOWN = [0, 300], owner = new Map();
for (const [key, , parts] of STRETCHES) for (const t of TOWERS) { const d = min(...parts.flat().flatMap(lineOf).map((q) => min(...t.ring.map((r) => apart(q, r))))); if (d <= (owner.get(t)?.d ?? 12)) owner.set(t, { key, d }); }

function stretch(key, parts, high) {
  const lines = parts.map((ways) => ways.flatMap((w, i) => lineOf(w).slice(i ? 1 : 0))), all = lines.flat(), near = all.filter((q) => all.every((r) => apart(q, r) < 940)), o = near.reduce((a, q) => (ground(q) < ground(a) ? q : a)), zero = ground(o), up = (q) => ground(q) - zero, b = plan(o), gates = new Map(), T = 1.7;
  const passing = (p, q, by) => GATES.flatMap((g) => {
    // Where the way through the gate meets this piece of wall, if it does.
    const e = [q[0] - p[0], q[1] - p[1]], D = e[0] * g.d[1] - e[1] * g.d[0]; if (abs(D) < 1e-6) return [];
    const r = [g.at[0] - p[0], g.at[1] - p[1]], t = (r[0] * g.d[1] - r[1] * g.d[0]) / D, L = apart(p, q) / 2, spot = [p[0] + e[0] * t, p[1] + e[1] * t], far = (spot[0] - g.at[0]) * g.d[0] + (spot[1] - g.at[1]) * g.d[1];
    if (t < -0.02 || t > 1.02 || abs(far) > 24 || (!by && abs(far) > 5) || L < 1.6) return [];
    const w = min(g.w, L - 0.5), u = max(w / 2 + 0.2, min(L - w / 2 - 0.2, t * L)), k = gates.get(g) ?? { lo: 0, hi: 0 }; gates.set(g, { lo: min(k.lo, far), hi: max(k.hi, far) });
    const z = up(g.at); return [{ u, w, sill: -99, spring: z + 3 }];
  });
  const mine = TOWERS.filter((t) => owner.get(t)?.key === key), within = (q) => TOWERS.some((t) => contains(q, t.ring) || t.ring.some((r) => apart(q, r) < 3));
  for (const line of lines) {
    const run = line.filter((q, i) => !i || i === line.length - 1 || !GATES.some((g) => apart(g.at, q) < 1.5) || off(q, line[i - 1], line[i + 1]) > 3 || within(q));
    for (let i = 0; i + 1 < run.length; i++) {
      const [a, c] = [run[i], run[i + 1]], long = apart(a, c); if (long < 0.5 || (within(a) && within(c) && long < 60 && TOWERS.some((t) => [a, c].every((q) => t.ring.some((r) => apart(q, r) < 3) || contains(q, t.ring))))) continue;
      const k = min(1.1, long / 4) / long, p = [a[0] - (c[0] - a[0]) * k, a[1] - (c[1] - a[1]) * k], q = [c[0] + (c[0] - a[0]) * k, c[1] + (c[1] - a[1]) * k], L = apart(p, q) / 2, on = (u) => [p[0] + ((q[0] - p[0]) * u) / L, p[1] + ((q[1] - p[1]) * u) / L];
      const holes = passing(p, q, false), base = (u) => up(on(u)) - 1.4, top = (u) => up(on(u)) + high + (rough(round(on(u)[0]), round(on(u)[1])) - 0.5) * 0.7;
      wall(b, WALL, p, q, T, { base, top, holes });
      if (high < 7) continue;
      // Pointed niches under the wall walk, on the side of the town.
      const e = [(q[0] - p[0]) / L / 2, (q[1] - p[1]) / L / 2], side = sign((TOWN[0] - p[0]) * e[1] - (TOWN[1] - p[1]) * e[0]) || 1, n = Math.floor(L / 4.6);
      for (let j = 0; j < n; j++) {
        const u = ((j + 0.5) * L) / n; if (holes.some((h) => abs(h.u - u) < h.w / 2 + 1.8)) continue;
        const z = up(on(u)), P = (x, y) => { const s = on(u + x); return b.at([s[0] + e[1] * side * (T + 0.12), s[1] - e[0] * side * (T + 0.12)], z + y); }, edge = [[-1.4, -0.6], [1.4, -0.6], [1.4, 2.6], [0.95, 3.9], [0, 4.9], [-0.95, 3.9], [-1.4, 2.6]].map(([x, y]) => P(x, y));
        for (let v = 1; v + 1 < edge.length; v++) b.s.tri(SHADE, edge[0], ...(side > 0 ? [edge[v], edge[v + 1]] : [edge[v + 1], edge[v]]));
      }
      // Slits high in the wall, on the outside.
      for (let j = 0; j < n; j += 2) { const u = ((j + 0.5) * L) / n, z = up(on(u)) + high - 2.6, P = (x, y) => { const s = on(u + x); return b.at([s[0] - e[1] * side * (T + 0.1), s[1] + e[0] * side * (T + 0.1)], z + y); }, r = [P(-0.12, 0), P(0.12, 0), P(0.12, 1.1), P(-0.12, 1.1)]; b.s.quad(DARK, ...(side > 0 ? r.reverse() : r)); }
    }
  }
  for (const { ring, high: tall, roof } of mine) {
    const r = left(eased(ring)), c = b.mid(r), z = up(c), H = z + tall, inner = b.grown(r, -0.55);
    r.forEach((p, i) => {
      const q = r[(i + 1) % r.length], P = inner[i], Q = inner[(i + 1) % r.length], L = apart(P, Q) / 2; if (L < 0.4) return;
      wall(b, WALL, P, Q, 1.1, { base: () => min(...r.map(up)) - 1.4, top: () => H, holes: passing(P, Q, true) });
      const long = apart(p, q) / 2, slits = long > 3.5 ? 2 : 1; if (long > 1.6) for (const h of [0.42, 0.72]) b.row(DARK, p, q, slits, 0.28, z + tall * h, z + tall * h + 1.3, { inset: long * 0.15 });
      if (!roof) for (let k = 0, n = max(1, round(long / 2.6)); k < n; k++) { const a = b.blend(P, Q, (k + 0.22) / n), e = b.blend(P, Q, (k + 0.78) / n); wall(b, WALL, a, e, 1.1, { base: () => H - 0.05, top: () => H + 1.4, holes: [], step: 9 }); }
    });
    b.s.skin(EDGE, [inner.map((p) => b.at(p, H - 1))]);
    if (roof === "tent") { const wide = b.grown(r, 0.5); b.s.skin(TILES, [wide.map((p) => b.at(p, H - 0.1)), b.grown(r, 0.5).map((p) => b.at(b.blend(p, c, 0.97), H + 6.8))]); b.lathe(GOLD, c, [[H + 6.6, 0.12], [H + 9, 0.05]], 6); }
    if (roof === "gable") { const f = r.length === 4 ? r : (() => { const s = [...r].sort((p, q) => apart(q, c) - apart(p, c)).slice(0, 4); return left(s.sort((p, q) => Math.atan2(p[1] - c[1], p[0] - c[0]) - Math.atan2(q[1] - c[1], q[0] - c[0]))); })(), g = b.grown(f, 0.35), e = apart(g[0], g[1]) > apart(g[1], g[2]) ? g : [g[1], g[2], g[3], g[0]]; b.ridge(TILES, WALL, e, H - 0.1, H + 4.6); }
  }
  // People walk through under the arches: from one side of the wall to the other, and through the whole tower.
  const ways = [...gates].map(([g, { lo, hi }]) => ({ width: g.w, height: round((up(g.at) + 3 + g.w * 0.7) * 10) / 10, ends: [lo - T - 2.4, hi + T + 2.4].map((k) => latLon([g.at[0] + g.d[0] * k, g.at[1] + g.d[1] * k])) }));
  return { b, o, gates: ways, replaces: mine.flatMap((t) => t.id ?? []) };
}

// ---------------------------------------------------------------- the ruins
/** A church without its roof: walls along its plan, with empty windows, broken tops, and gables where `gable` names the wall by its number. */
function ruin(id, { high, bay = 6.5, w = 1.7, sill = 3.4, gable = {}, tall = {}, broken = 1.2, thick = 1.3, more }) {
  const ring = left(eased(flat(map.churches[id]), 0.9)), b0 = plan([0, 0]), o = b0.mid(ring), b = plan(o), zero = ground(o), low = min(...ring.map(ground)) - zero, inner = b.grown(ring, -thick / 2);
  inner.forEach((p, i) => {
    const q = inner[(i + 1) % inner.length], L = apart(p, q) / 2; if (L < 0.5) return;
    const H = tall[i] ?? high, n = L < 3 ? 0 : max(1, round(L / bay)), peak = gable[i] ?? 0, holes = Array.from({ length: n }, (_, k) => ({ u: ((k + 0.5) * L) / n, w: min(w, L / n - 1.2), sill, spring: H - 2.2 - w })).filter((h) => h.w > 0.5);
    if (process.env.EDGES) console.log(id, i, L.toFixed(1), ring[i].map(round));
    wall(b, RUIN, p, q, thick, { base: () => low - 1.4, top: (u) => H + (peak ? peak * (1 - abs(u / L - 0.5) * 2) : 0) - rough(round(p[0] + u * 3), round(q[1] + i)) * broken, holes, step: 2.4 });
  });
  more?.(b, ring, low);
  return { b, o };
}
/** Meters along and across a church, from the middle `o`, as the map's half meters. */
const turned = (o, degrees) => { const a = (degrees * PI) / 180; return (u, v) => [o[0] + 2 * (u * cos(a) - v * sin(a)), o[1] + 2 * (u * sin(a) + v * cos(a))]; };
const square = (L, u0, u1, v0, v1) => [L(u0, v0), L(u1, v0), L(u1, v1), L(u0, v1)];

/** Sankta Karin: high walls, a full gable in the west, two rows of pillars with bare ribs over the nave, an open pointed gable in front of the choir. */
function karin() {
  const o = [-38, 206], b = plan(o), L = turned(o, -23), low = min(...flat(map.churches.w227838338).map(ground)) - ground(o) - 1.4, T = 1.3, EAVE = 12.5, base = () => low;
  const W = -23.2, E = 22, S = -7.7, N = 10.9, mid = (S + N) / 2, ragged = (z, k) => (u) => z - rough(round(u * 5), k) * 1.1;
  const bays = (n, long, w, sill, spring) => Array.from({ length: n }, (_, k) => ({ u: ((k + 0.5) * long) / n, w, sill, spring }));
  wall(b, RUIN, L(W, S), L(E, S), T, { base, top: ragged(EAVE, 1), step: 2.2, holes: bays(6, E - W, 1.7, 4.6, 8.6) });
  wall(b, RUIN, L(E, N), L(W, N), T, { base, top: ragged(EAVE, 2), step: 2.2, holes: bays(6, E - W, 1.7, 4.6, 8.6) });
  const wide = N - S, slope = (k) => (u) => EAVE + (1 - abs(u / wide - 0.5) * 2) * 10 - rough(round(u * 4), k) * 0.5;
  wall(b, RUIN, L(W, N), L(W, S), T, { base, top: slope(3), step: 1.6, holes: [{ u: wide / 2, w: 2.4, sill: 8.5, spring: 13 }] });
  wall(b, RUIN, L(E, S), L(E, N), T, { base, top: slope(4), step: 1.6, holes: [{ u: wide / 2, w: 8.4, sill: -99, spring: 12.4 }] });
  // The choir: five sides, each with a window from near the ground to its top.
  const apse = [[E, -3.2], [29.6, -3.2], [32, -0.9], [32, 3.5], [29.6, 6], [E, 6]];
  for (let i = 0; i + 1 < apse.length; i++) { const p = L(...apse[i]), q = L(...apse[i + 1]), long = apart(p, q) / 2; wall(b, RUIN, p, q, 1, { base, top: ragged(12.6, 5 + i), step: 2, holes: bays(long > 6 ? 2 : 1, long, 1.5, 3.4, 9.2) }); }
  // The low rooms of the monastery in the west.
  const room = [[-31.4, -8.6], [W, -8.4], [W, 1.9], [-31.6, 1.9]]; for (const i of [0, 2, 3]) wall(b, RUIN, L(...room[i]), L(...room[(i + 1) % 4]), 0.9, { base, top: ragged(4.6, 12 + i), step: 2, holes: [] });
  const rows = [mid - 3.7, mid + 3.7], posts = [-15.6, -8, -0.4, 7.2, 14.8], bend = (p, q, z, rise) => { let last; for (let i = 0; i <= 8; i++) { const t = i / 8, s = abs(t - 0.5) * 2, now = [b.blend(p, q, t), z + rise * sqrt(max(0, 1 - ((1 + s) / 2) ** 2)) * 1.155]; if (last) b.bar(PALE, last[0], last[1], now[0], now[1], 0.6); last = now; } };
  for (const v of rows) { posts.forEach((u, i) => { b.lathe(PALE, L(u, v), [[low, 1], [0.9, 0.95], [1, 0.72], [7.4, 0.68], [7.7, 0.95], [8.4, 0.95]], 8, 0.5); if (i) bend(L(posts[i - 1], v), L(u, v), 8.3, 4.2); }); bend(L(W, v), L(posts[0], v), 8.3, 4.2); bend(L(posts.at(-1), v), L(E, v), 8.3, 4.2); }
  for (const u of posts) { bend(L(u, rows[0]), L(u, rows[1]), 8.3, 5); bend(L(u, S), L(u, rows[0]), 8.3, 3); bend(L(u, rows[1]), L(u, N), 8.3, 3); }
  return { b, o };
}

/** Sankt Nicolai: a long hall with buttresses, a gable in the west and a choir of five tall windows. */
function nicolai() {
  const o = [243, 1037], b = plan(o), L = turned(o, -11.2), low = min(...flat(map.churches.w126807117).map(ground)) - ground(o) - 1.4, base = () => low, T = 1.4, H = 13.5, ragged = (z, k) => (u) => z - rough(round(u * 5), k) * 1.4;
  const [W, E, S, N] = [-26.7, 25.6, -11, 7.7], bays = (n, long, w, sill, spring) => Array.from({ length: n }, (_, k) => ({ u: ((k + 0.5) * long) / n, w, sill, spring })), wide = N - S;
  wall(b, RUIN, L(W, S), L(E, S), T, { base, top: ragged(H, 1), step: 2.2, holes: bays(7, E - W, 1.8, 5, 9.4) }); wall(b, RUIN, L(E, N), L(W, N), T, { base, top: ragged(H, 2), step: 2.2, holes: bays(7, E - W, 1.8, 5, 9.4) });
  wall(b, RUIN, L(W, N), L(W, S), T, { base, top: (u) => H + (1 - abs(u / wide - 0.5) * 2) * 8 - rough(round(u * 4), 3) * 0.6, step: 1.6, holes: [{ u: wide / 2, w: 2.6, sill: 7.5, spring: 12.5 }] });
  for (const [a, c] of [[S, -5.6], [3.4, N]]) wall(b, RUIN, L(E, a), L(E, c), T, { base, top: ragged(H, 4), step: 2, holes: [] });
  const apse = [[E, -5.6], [29.6, -5.2], [32.6, -2.8], [32.6, 0.8], [29.7, 3.4], [E, 3.4]];
  for (let i = 0; i + 1 < apse.length; i++) { const p = L(...apse[i]), q = L(...apse[i + 1]), long = apart(p, q) / 2; wall(b, PALE, p, q, 1.1, { base, top: ragged(14.4, 5 + i), step: 2, holes: bays(1, long, 1.7, 3.2, 10.8) }); }
  for (let i = 0; i <= 7; i++) for (const [v, k] of [[S, -1], [N, 1]]) { const u = W + 0.8 + (i * (E - W - 1.6)) / 7; b.block(RUIN, square(L, u - 0.6, u + 0.6, ...(k < 0 ? [v - 1.6, v] : [v, v + 1.2])), low, 8.6); }
  for (let i = 1; i < 7; i++) for (const v of [-4.6, 1.4]) { const u = W + (i * (E - W)) / 7; b.block(PALE, square(L, u - 0.75, u + 0.75, v - 0.75, v + 0.75), low, 6.2 + rough(i, v) * 4); }
  return { b, o };
}

// ---------------------------------------------------------------- the cathedral
function cathedral() {
  const o = [243, 513], b = plan(o), L = turned(o, -9.4), at = (u, v, z) => b.at(L(u, v), z), AXIS = 2.4, box = (m, u0, u1, v0, v1, z0, z1, cap = m) => b.block(m, square(L, u0, u1, v0, v1), z0, z1, cap);
  const glass = { arch: true, frame: "stone #a9a394" }, roof = (m, p, q, r, t) => b.s.quad(m, at(...p), at(...q), at(...r), at(...t));
  // The aisles under their sloping roofs, the nave above them, and the choir with its flat east gable.
  box(PALE, -19, 22.5, -13, 14.4, -4, 13.6); box(PALE, -19, 22, AXIS - 6.4, AXIS + 6.4, 12, 18.4); box(PALE, 20, 30.3, AXIS - 6.4, AXIS + 6.4, -4, 14.6);
  roof(TILES, [-19, -13.5, 13.4], [23, -13.5, 13.4], [23, AXIS - 6.3, 16.6], [-19, AXIS - 6.3, 16.6]); roof(TILES, [23, 14.9, 13.4], [-19, 14.9, 13.4], [-19, AXIS + 6.3, 16.6], [23, AXIS + 6.3, 16.6]);
  b.ridge(TILES, PALE, square(L, -19, 23, AXIS - 6.9, AXIS + 6.9), 18.2, 25.4); b.ridge(TILES, PALE, square(L, 22.5, 30, AXIS - 6.6, AXIS + 6.6), 14.4, 23.2);
  b.s.tri(PALE, at(30.45, AXIS - 6.7, 14.4), at(30.45, AXIS + 6.7, 14.4), at(30.45, AXIS, 24.2)); b.s.tri(PALE, at(29.9, AXIS + 6.7, 14.4), at(29.9, AXIS - 6.7, 14.4), at(29.9, AXIS, 24.2)); for (const k of [-1, 1]) b.s.bar(PALE, at(30.18, AXIS + k * 6.7, 14.4), at(30.18, AXIS, 24.2), 0.55);
  b.lathe(GOLD, L(30.2, AXIS), [[24, 0.12], [26, 0.08]], 6); b.bar(GOLD, L(30.2, AXIS - 0.6), 25.3, L(30.2, AXIS + 0.6), 25.3, 0.16);
  const east = [L(30.45, AXIS - 6.4), L(30.45, AXIS + 6.4)]; b.row(PANE, ...east, 3, 1.3, 2.2, 6, glass); b.row(PANE, ...east, 3, 1.4, 8.6, 12.4, glass); b.row(PANE, ...east, 2, 0.9, 15.4, 18, { ...glass, inset: 3.4 });
  b.row(PANE, L(2, -13), L(22.5, -13), 4, 2, 4, 11.4, glass); b.row(PANE, L(22.5, 14.4), L(-19, 14.4), 7, 1.7, 4.6, 11, glass); b.row(PANE, L(-19, AXIS - 6.4), L(20, AXIS - 6.4), 7, 0.8, 16.7, 18, { arch: true }); b.row(PANE, L(20, AXIS + 6.4), L(-19, AXIS + 6.4), 7, 0.8, 16.7, 18, { arch: true });
  // The Swerting Chapel on the south side, with pinnacles and a copper flèche.
  box(PALE, -26.9, 0.2, -19, -4.5, -4, 14.4); b.ridge(TILES, PALE, square(L, -26.6, 0, -18.7, -5), 14.3, 20, [0.18, 0.18]);
  b.row(PANE, L(-26.9, -19), L(-18.5, -19), 1, 3.4, 4, 12.6, glass); b.row(PANE, L(-8.6, -19), L(0.2, -19), 1, 2.8, 4, 12, glass); b.row(PANE, L(-26.9, -5), L(-26.9, -19), 1, 3.4, 4, 12.6, glass); b.row(DARK, L(-17, -19.6), L(-10, -19.6), 1, 2.4, 0, 5.4, { arch: true, frame: "stone #a9a394" });
  box(PALE, -17, -10, -19.6, -18.8, -4, 14.6); b.s.tri(PALE, at(-17, -19.6, 14.5), at(-10, -19.6, 14.5), at(-13.5, -19.6, 19.8)); b.s.tri(PALE, at(-10, -18.9, 14.5), at(-17, -18.9, 14.5), at(-13.5, -18.9, 19.8)); for (const k of [-1, 1]) b.s.bar(PALE, at(-13.5 + k * 3.5, -19.25, 14.5), at(-13.5, -19.25, 19.8), 0.7);
  for (const [u, v] of [[-26.9, -19], [-17.4, -19.7], [-9.6, -19.7], [0.2, -19], [-26.9, -10]]) { box(PALE, u - 0.75, u + 0.75, v - 1, v + 0.9, -4, 14.8); b.lathe(PALE, L(u, v), [[14.7, 0.8], [17, 0.7], [17.1, 0.85], [21.4, 0.06]], 4, 0.5); }
  b.lathe(COPPER, L(-13.5, -11.8), [[19, 1], [22.6, 1], [22.7, 1.3], [31, 0.06]], 8); b.lathe(GOLD, L(-13.5, -11.8), [[30.8, 0.1], [32.6, 0.05]], 6);
  // The sacristy in the north.
  box(PALE, 1.5, 18.9, 14, 29.2, -4, 8.4); b.ridge(TILES, PALE, square(L, 1.1, 19.3, 13.8, 29.6), 8.2, 14.6); b.row(PANE, L(18.9, 16), L(18.9, 29), 3, 1.1, 3, 6, glass); b.row(PANE, L(18.9, 29.2), L(1.5, 29.2), 4, 1.1, 3, 6, glass); b.row(PANE, L(1.5, 29), L(1.5, 16), 3, 1.1, 3, 6, glass);
  /** A dark wooden cap: a wide eave, a bulb, an open lantern and a spire, with `k` for its size. */
  const cap = (u, v, z, r, k, n, bulb) => {
    const c = L(u, v), list = bulb ? [[0, r + 0.7], [0.5, r + 0.6], [2.2, r * 0.62], [3.4, r * 0.5], [4.4, r * 0.62], [5.4, r * 0.6], [6.4, r * 0.34], [9.4, r * 0.32], [9.6, r * 0.46], [10.6, r * 0.34], [12, r * 0.12], [15.4, 0.06]] : [[0, r + 0.7], [0.5, r + 0.6], [2, r * 0.74], [2.5, r * 0.66], [7.4, r * 0.58], [7.6, r * 0.74], [8.6, r * 0.52], [9.8, r * 0.46], [10.6, r * 0.2], [12.6, 0.06]];
    b.lathe(BLACK, c, list.map(([h, w]) => [z + h * k, w]), n, 0.5); const tip = z + list.at(-1)[0] * k; b.lathe(GOLD, c, [[tip - 0.3, 0.08], [tip + 0.3, 0.32], [tip + 0.9, 0.08], [tip + 2, 0.05]], 6);
  };
  // Two slender towers beside the choir and the broad one in the west.
  for (const v of [AXIS - 8.7, AXIS + 8.7]) {
    const c = L(24.4, v), ring = (r) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * 2 * PI - (9.4 * PI) / 180; return [c[0] + 2 * r * cos(a), c[1] + 2 * r * sin(a)]; }), r = ring(3.9);
    b.block(PALE, square(L, 20.6, 28.2, v - 3.8, v + 3.8), -4, 11.6); b.block(PALE, r, 11, 25.6); for (const z of [11.6, 18.2, 25]) b.block(EDGE, ring(4.1), z, z + 0.35);
    r.forEach((p, i) => { const q = r[(i + 1) % 8]; b.row(DARK, p, q, 1, 0.75, 13, 17, { arch: true }); b.row(DARK, p, q, 1, 0.75, 20, 23.8, { arch: true }); }); b.row(DARK, L(28.2, v - 3.8), L(28.2, v + 3.8), 1, 1.1, 7, 9.6, { arch: true }); cap(24.4, v, 25.6, 4.1, 1, 8, false);
  }
  const w = square(L, -27, -14.4, AXIS - 6.3, AXIS + 6.3); b.block(PALE, w, -4, 31); w.forEach((p, i) => { const q = w[(i + 1) % 4]; b.row(DARK, p, q, 2, 1.3, 25.4, 29, { arch: true, inset: 1.6 }); b.row(DARK, p, q, 2, 0.9, 19.6, 22.2, { arch: true, inset: 2.4 }); }); b.row(DARK, w[3], w[0], 1, 2.6, 0, 5.2, { arch: true, frame: "stone #a9a394" });
  b.block(BLACK, b.grown(w, 0.6), 30.9, 31.4); b.s.skin(BLACK, [b.grown(w, 0.6).map((p) => b.at(p, 31.3)), b.grown(w, -4.2).map((p) => b.at(p, 34.4))]); cap(-20.7, AXIS, 33.6, 3.3, 0.92, 8, true);
  return { b, o };
}

// ---------------------------------------------------------------- on the map
const OLD = "Drawn in code. The plan is from OpenStreetMap. All heights, the windows and the colors are estimated from openly licensed photos on Wikimedia Commons.", church = { broken: 1.6 };
const MODELS = [
  ...STRETCHES.map(([key, building, parts, high]) => [`visby-wall-${key}`, "Visby City Wall", building, () => stretch(key, parts, high), { hollow: true }]),
  ["visby-cathedral", "Visby Cathedral", "w127396508", cathedral], ["visby-sankta-karin", "Sankta Karin", "w227838338", karin], ["visby-sankt-nicolai", "Sankt Nicolai", "w126807117", nicolai],
  ["visby-sankt-lars", "Sankt Lars", "w61048800", () => ruin("w61048800", { high: 11, ...church })], ["visby-drotten", "Drotten", "w61048801", () => ruin("w61048801", { high: 10, ...church })],
  ["visby-sankt-clemens", "Sankt Clemens", "w531813266", () => ruin("w531813266", { high: 9, ...church })], ["visby-helge-and", "Helge And", "w434370801", () => ruin("w434370801", { high: 11.5, broken: 0.6, bay: 5 })],
  ["visby-sankt-goran", "Sankt Göran", "w302506172", () => ruin("w302506172", { high: 8, broken: 0.8 })], ["visby-sankt-hans-sankt-per", "Sankt Hans and Sankt Per", "w508536373", () => ruin("w508536373", { high: 6.5, broken: 3.6, sill: 2.4, w: 1.4 })],
];
for (const [id, name, building, draw, extra = {}] of MODELS) {
  if (wanted && !id.includes(wanted)) continue;
  const { b, o, gates, replaces = [] } = draw(), out = mkdtempSync(join(tmpdir(), "visby-")), file = join(out, "model.glb");
  try { writeFileSync(file, glb(b.s)); await addLandmark(folder, file, { id, name, building, at: latLon(o), by: "jgerell", source: SELF, license: "ODbL-1.0", credit: "OpenCities, landmarks of Visby drawn in code", notes: OLD, replaces, ...(gates?.length && { gates }), ...extra }, console.log); } finally { rmSync(out, { recursive: true }); }
}

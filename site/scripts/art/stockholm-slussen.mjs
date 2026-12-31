// Slussen after its rebuilding: the square over the water, the quay, the stone building with its stairs and terraces, two glass pavilions, the golden bridge and the Katarina Elevator.
// The design is recent, so these are simple shapes: plain walls, glass without frames, and one smooth body for the bridge.
// Run with: node site/scripts/art/stockholm-slussen.mjs, after stockholm-soder-ground.mjs, and then npm run roads.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { shape } from "./tools.mjs";
import { kit, more, plan, read, turned } from "./stockholm-kit.mjs";
import { away, BASINS, BRIDGE, EDGE, inside, LAKE, LANDING, METRO, MOUTH, QUAY, QUAY_SIDE, quayHeight, QUAYS, ROAD_MOUTH, UNDER, UPPER, WALK, WATER_SQUARE } from "./stockholm-slussen-plan.mjs";

const { hypot, max, min, round, ceil, floor, PI, cos, sin } = Math, O = [40, -590], BY = { source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/stockholm-slussen.mjs", credit: "Landmark drawings for OpenCities, by jgerell" };
const scene = read("scene.json"), ground = groundFrom(scene.hills), low = scene.hills.low, sea = (x, y) => ground([x * 2, y * 2]) + low;
const STONE = "block #75706b", CAP = "stone #a7a39c", PAVE = "block #938f87", SLAB = "stone #8e8a83", WOOD = "plain #a08b70", GLASS = "glass #6d8f98", SKY = "glass #7fb0cf", ROOF = "plain #7f8460", RIM = "paint #4b4a47", STEEL = "metal #8f9599", GOLD = "metal #b39b58", DARK = "paint #26292b", ASPHALT = "plain #55575a", LINE = "paint #e6e4dc", BLACK = "paint #2b2f33";
const k = kit({ o: O, u: [1, 0], trim: CAP, pane: GLASS, bars: STEEL }), { s } = k, base = sea(...O), P = (x, y, z) => k.P(x - O[0], y - O[1], z - base), at = ([x, y]) => [x - O[0], y - O[1]], front = (a, b) => { const f = k.front(at(a), at(b)); return f; }, Z = (z) => z - base;

/** Splits a convex piece along a line, and gives the part on its left and the part on its right. */
const split = (piece, [x0, y0], [x1, y1]) => { const side = ([x, y]) => (x1 - x0) * (y - y0) - (y1 - y0) * (x - x0), a = [], b = []; piece.forEach((p, i) => { const q = piece[(i + 1) % piece.length], d = side(p), e = side(q); if (d >= 0) a.push(p); if (d <= 0) b.push(p); if ((d > 0 && e < 0) || (d < 0 && e > 0)) { const t = d / (d - e), m = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; a.push(m); b.push(m); } }); return [a, b].map((r) => (area(r) > 0.01 ? r : null)); };
const area = (r) => Math.abs(r.reduce((n, p, i) => { const q = r[(i + 1) % r.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
/** An outline with openings, as convex pieces no wider than `cell`, without what lies inside the convex `cuts`. */
function pieces(ring, holes = [], cuts = [], cell = 8) {
  const v = (l) => l.map((p) => new THREE.Vector2(...p)), all = [ring, ...holes].flat(); let list = THREE.ShapeUtils.triangulateShape(v(ring), holes.map(v)).map((t) => turned(t.map((i) => all[i])));
  const by = (n, line) => { const next = []; for (const p of list) { const l = p.map((q) => q[n]), a = ceil(min(...l) / cell + 1e-6), b = floor(max(...l) / cell - 1e-6); let rest = p; for (let i = a; i <= b && rest; i++) { const [left, right] = split(rest, ...line(i * cell)); if (right) next.push(right); rest = left; } if (rest) next.push(rest); } list = next; };
  by(0, (x) => [[x, 1], [x, 0]]); by(1, (y) => [[0, y], [1, y]]);
  for (const cut of cuts) { const c = turned(cut), next = []; for (const p of list) { if (!c.some((q) => hypot(q[0] - p[0][0], q[1] - p[0][1]) < 90)) { next.push(p); continue; } let rest = p; for (let i = 0; i < c.length && rest; i++) { const [left, right] = split(rest, c[i], c[(i + 1) % c.length]); if (right) next.push(right); rest = left; } } list = next; }
  return list.map(turned);
}
const flat = (m, list, z) => { for (const p of list) for (let i = 1; i + 1 < p.length; i++) s.tri(m, ...[p[0], p[i], p[i + 1]].map((q) => P(...q, typeof z === "number" ? z : z(q)))); };
/** A wall along a line, [x, y, top], from `foot` up. It is `thick` wide, to the left of the line, with a pale cap. */
function wall(line, foot, { m = STONE, thick = 0.5, cap = CAP } = {}) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * thick, ((b[0] - a[0]) / l) * thick], f = (q) => (typeof foot === "number" ? foot : foot(q)), [c, d] = [a, b].map((q) => [q[0] + n[0], q[1] + n[1], q[2]]);
    s.quad(m, P(a[0], a[1], f(a)), P(b[0], b[1], f(b)), P(...b), P(...a)); s.quad(m, P(d[0], d[1], f(b)), P(c[0], c[1], f(a)), P(...c), P(...d));
    const up = (q) => P(q[0], q[1], q[2] + 0.02); s.quad(cap, up(a), up(b), up(d), up(c)); s.quad(m, P(b[0], b[1], f(b)), P(d[0], d[1], f(b)), P(...d), P(...b)); s.quad(m, P(c[0], c[1], f(a)), P(a[0], a[1], f(a)), P(...a), P(...c));
  }
}
/** A railing along a line, [x, y, floor]: a rail on top, two thin ones below it and posts. */
function railing(line, tall = 1.1, gap = 2.6) {
  for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), n = max(1, round(l / gap)), p = (t, z) => P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + z); s.bar(STEEL, p(0, tall), p(1, tall), 0.09, 0.07); s.bar(STEEL, p(0, 0.62), p(1, 0.62), 0.035); s.bar(STEEL, p(0, 0.25), p(1, 0.25), 0.035); for (let j = i ? 1 : 0; j <= n; j++) s.bar(STEEL, p(j / n, 0), p(j / n, tall), 0.06); }
}
/** Stairs between two edges, each [x, y, z] from the top to the bottom, with a solid foot. */
function stairs(a, b, n, foot, m = SLAB) {
  const p = (e, t) => e[0].map((v, i) => v + (e[1][i] - v) * t);
  for (let i = 0; i < n; i++) { const z = a[0][2] + ((a[1][2] - a[0][2]) * i) / n, low = a[0][2] + ((a[1][2] - a[0][2]) * (i + 1)) / n, [q, r, u, v] = [p(a, i / n), p(b, i / n), p(b, (i + 1) / n), p(a, (i + 1) / n)]; s.quad(m, P(q[0], q[1], z), P(v[0], v[1], z), P(u[0], u[1], z), P(r[0], r[1], z)); s.quad(CAP, P(v[0], v[1], low), P(u[0], u[1], low), P(u[0], u[1], z), P(v[0], v[1], z)); s.quad(m, P(q[0], q[1], foot), P(v[0], v[1], foot), P(v[0], v[1], z), P(q[0], q[1], z)); s.quad(m, P(u[0], u[1], foot), P(r[0], r[1], foot), P(r[0], r[1], z), P(u[0], u[1], z)); }
}
const lamp = (x, y, z, tall = 7, arm = 0.9) => { s.bar(BLACK, P(x, y, z), P(x, y, z + tall), 0.16); for (const d of [-1, 1]) { s.bar(BLACK, P(x, y, z + tall - 0.3), P(x + d * arm, y, z + tall - 0.1), 0.08); more({ s, P, front }).turned("lamp #f4efe2", x + d * arm, y, [[z + tall - 0.75, 0.36], [z + tall - 0.45, 0.3], [z + tall - 0.1, 0.07]], 8); } };
const bench = (x, y, z, turn, long = 4) => { const c = cos(turn), d = sin(turn), r = [[-long / 2, -0.45], [long / 2, -0.45], [long / 2, 0.45], [-long / 2, 0.45]].map(([a, b]) => [x + a * c - b * d, y + a * d + b * c]); s.skin(WOOD, [r.map((p) => P(...p, z + 0.3)), r.map((p) => P(...p, z + 0.5))], { base: true }); for (const e of [-1, 1]) s.bar(BLACK, P(x + e * long * 0.35 * c, y + e * long * 0.35 * d, z), P(x + e * long * 0.35 * c, y + e * long * 0.35 * d, z + 0.3), 0.3); };
const bed = (ring, z, tall = 0.45) => { const r = turned(ring); s.skin(CAP, [r.map((p) => P(...p, z)), r.map((p) => P(...p, z + tall))], { cap: false }); flat("plain #6f8a4c", [r], z + tall - 0.05); };

// ——— The upper square. Its height follows the ground, evened out, and the streets across it are the map's own.
const spots = []; for (let x = -96; x < 98; x += 4) for (let y = -752; y < -578; y += 4) if (inside([x, y], UPPER) && away(EDGE, [x, y], false) > 10 && away(METRO, [x, y]) > 5) spots.push([x, y, sea(x, y) + UNDER]);
const high = ([x, y]) => { let sum = 0, all = 0; for (const [a, b, z] of spots) { const d = (a - x) ** 2 + (b - y) ** 2; if (d > 900) continue; const w = 1 / (d + 30) ** 2; sum += z * w; all += w; } return all ? max(sum / all, away(EDGE, [x, y], false) > 10 ? sea(x, y) + 0.23 : 0) : 13; };
const streets = []; for (const [w, ...r] of scene.roads) { const l = Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2] / 2, r[i * 2 + 1] / 2]); if (w < 5.5) continue; for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], len = hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]; if (![a, b].some((p) => p[0] > -110 && p[0] < 110 && p[1] > -770 && p[1] < -570)) continue; const h = w / 2 + 0.4, e = 1.5; streets.push([[a[0] - d[0] * e - d[1] * h, a[1] - d[1] * e + d[0] * h], [b[0] + d[0] * e - d[1] * h, b[1] + d[1] * e + d[0] * h], [b[0] + d[0] * e + d[1] * h, b[1] + d[1] * e - d[0] * h], [a[0] - d[0] * e + d[1] * h, a[1] - d[1] * e - d[0] * h]]); } }
const EAST = [[17, -615], [45, -628.5], [54, -635], [44.5, -640.5], [18.5, -646.5], [14.5, -642.5]], WEST = [[1.5, -606.5], [6, -641.5], [1, -647.5], [-9.5, -629], [-13, -619.5], [-5.5, -610]], STAIR = [[5.5, -640], [15, -640], [16.2, -612], [2.2, -608]];
// Södra stadshuset, the metro's hall and the houses on Ryssgården keep their own ground.
const paved = pieces(turned(UPPER), [], [...streets, STAIR, LANDING], 4); flat(PAVE, paved, high);
{ // The stone front, from the west to the golden bridge: an upper wall with its parapet.
  const top = (p) => [...p, high(p) + 1.05];
  const upperWall = [[[72, -636.5], [67, -632], [54.5, -628], [41, -619], [17, -610], [16.2, -612]], [[2.2, -608], [1, -598], [-21, -589.5], [-41.5, -580], [-52, -573.5], [-56.5, -577], [-46.5, -590]], [[-65, -604.5], [-96.5, -598.5]]];
  for (const l of upperWall) wall(l.map(top).reverse(), QUAY - 0.5, { thick: 0.6 });
  // Fill between the edge of the paving and the walls that stand a little outside it.
  for (const r of [[[-39, -585.5], [-0.5, -603], [1.5, -606.5], [2.2, -608], [1, -598], [-21, -589.5], [-41.5, -580], [-52, -573.5]], [[17, -610], [41, -619], [54.5, -628], [67, -632], [41, -619.5], [16.5, -616]]]) flat(PAVE, [r].flatMap((q) => pieces(turned(q))), (q) => high(q) - 0.01);
  { // The metro goes in under the square through a wide opening, with a pillar between the lines. The floor lies under the lowest track, which goes in 3.2 m above the sea.
    const [a, b] = MOUTH, l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], g = (e, in_) => [a[0] + d[0] * e + d[1] * in_, a[1] + d[1] * e - d[0] * in_], FLOOR = 2.6, TOP = 12.3, DEEP = 8.4, INNER = "plain #5d5b57";
    const block = (m, e0, e1, i0, i1, z0, z1) => { const r = turned([g(e0, i0), g(e1, i0), g(e1, i1), g(e0, i1)]); s.skin(m, [r.map((p) => P(...p, z0)), r.map((p) => P(...p, typeof z1 === "number" ? z1 : z1(p)))], { base: true }); };
    block(STONE, 0, l, 0, 0.6, QUAY - 0.5, FLOOR); block(STONE, 0, 0.9, 0, 0.6, FLOOR, TOP); block(STONE, l - 0.9, l, 0, 0.6, FLOOR, TOP); block(STONE, 0, l, 0, 0.6, TOP, (p) => high(p) + 1.05); block(CAP, -0.05, l + 0.05, -0.15, 0.75, TOP - 0.02, TOP + 0.5); block("stone #8a867e", 13, 13.8, 0.1, 0.9, FLOOR, TOP); block("stone #8a867e", 13, 13.8, 4.6, 5.4, FLOOR, TOP);
    const q = (m, ...c) => s.quad(m, ...c.map(([e, i, z]) => P(...g(e, i), z))); q(INNER, [0.9, 0.6, FLOOR], [0.9, DEEP, FLOOR], [l - 0.9, DEEP, FLOOR], [l - 0.9, 0.6, FLOOR]); q(INNER, [l - 0.9, 0.6, TOP], [l - 0.9, DEEP, TOP], [0.9, DEEP, TOP], [0.9, 0.6, TOP]); q(INNER, [0.9, 0.6, FLOOR], [0.9, 0.6, TOP], [0.9, DEEP, TOP], [0.9, DEEP, FLOOR]); q(INNER, [l - 0.9, DEEP, FLOOR], [l - 0.9, DEEP, TOP], [l - 0.9, 0.6, TOP], [l - 0.9, 0.6, FLOOR]); q(DARK, [0.9, DEEP, FLOOR], [0.9, DEEP, TOP], [l - 0.9, DEEP, TOP], [l - 0.9, DEEP, FLOOR]);
    for (const e of [5, 9, 17, 20]) for (const i of [2, 5]) s.bar("lamp #f4efe2", P(...g(e, i), TOP - 0.12), P(...g(e, i + 1.4), TOP - 0.12), 0.14); }
  { // The road tunnel under Mariaberget: the bridge's ramps go in above, and the street below.
    const [a, b, c] = ROAD_MOUTH, top2 = 17.2, f = front(b, c), at2 = ([x, y]) => ((x - b[0]) * (c[0] - b[0]) + (y - b[1]) * (c[1] - b[1])) / f.long, hole = (x0, x1, z0, z1) => { f.slab(CAP, x0 - 0.5, x1 + 0.5, Z(z1), Z(z1 + 0.5), 0, 0.35); f.panel(DARK, x0, x1, Z(z0), Z(z1), 0.06); };
    f.slab(STONE, 0, f.long, Z(1.5), Z(top2), -0.4, 0); f.slab(CAP, -0.1, f.long + 0.1, Z(top2), Z(top2 + 0.3), -0.5, 0.15);
    for (const [p, w] of [[[-171, -638], 8.5], [[-180, -640], 8.5], [[-189, -637], 5.5]]) { const m = at2(p); hole(m - w / 2 + 0.1, m + w / 2 - 0.1, 10.9, 15.9); } { const m = at2([-198, -642.6]); hole(m - 4.6, m + 4.6, 7.6, 13.8); }
    wall([[...b, 15.2], [...a, 15.2]].reverse(), 1.5, { thick: 0.5 }); flat(PAVE, pieces(turned([a, b, [-160, -652], [-144.5, -651], [-148.5, -640]])), 14.55); const w = front([-139, -621.6], [-150.6, -622.9]), m = 5.8; w.slab(CAP, m - 4.4, m + 4.4, Z(6.9), Z(7.4), 0, 0.3); w.panel(DARK, m - 3.9, m + 3.9, Z(2.4), Z(6.9), 0.25); }
  // The east side, above the streets to Stadsgården, with the mouths of their tunnels.
  const side = [[94, -703], [93.5, -683.5], [71, -674.5], [98.5, -661.5], [106.5, -653]]; wall(side.map(top), 1.8); const f = front([98.5, -661.5], [106.5, -653]); f.panel(DARK, 1.2, f.long - 0.8, Z(2.2), Z(7.2), 0.05);
  wall([[98, -730], [96, -712], [94, -703]].map(top), 1.8);
  // Terraces halfway up, and the walls in front of them.
  const T = 7, half = T + 1.05;
  const eastLow = [[15.5, -607, half], [24, -603.5, half], [42, -611.9, half], [60.5, -620.5, QUAY + 1]], westLow = [[7.5, -605.5, half], [3, -591, half], [-21, -582, half], [-34.5, -572.5, QUAY + 1]];
  wall([...eastLow].reverse(), QUAY - 0.5); wall(westLow, QUAY - 0.5);
  flat(SLAB, [[[17, -610], [41, -619], [42, -614.5], [41.5, -611.9], [24, -603.5], [15.5, -607]], [[1.5, -606.5], [7.5, -605.5], [3, -591], [-21, -582], [-24, -585.5], [-21, -589.5], [1, -598]], [[1.5, -606.5], [17, -610], [15.5, -607], [7.5, -605.5]]].flatMap((r) => pieces(turned(r))), T);
  // Side stairs: down from the square to the terrace, and on to the quay. A sloping wall stands between them.
  stairs([[56.5, -628.6, high([56, -628])], [42, -618.9, T]], [[58, -626.5, high([56, -628])], [42.6, -616, T]], 18, QUAY - 0.4); stairs([[42.4, -615.2, T], [60, -624.9, QUAY]], [[42, -612.6, T], [61, -621.3, QUAY]], 14, QUAY - 0.4);
  wall([[59.5, -626.4, high([58, -627]) + 1], [42.6, -615.7, T + 1]], QUAY - 0.4, { thick: 0.35 });
  stairs([[-41.8, -577.8, high([-41, -580])], [-23.6, -586.6, T]], [[-42.8, -575.4, high([-41, -580])], [-24.6, -584.4, T]], 18, QUAY - 0.4); stairs([[-24.3, -584, T], [-39, -575.3, QUAY]], [[-22.6, -581.9, T], [-37, -572.9, QUAY]], 14, QUAY - 0.4);
  wall([[-24.2, -584.4, T + 1], [-43, -575.3, high([-42, -578]) + 1]], QUAY - 0.4, { thick: 0.35 });
  // The great stairs: a straight flight between the pavilions, then a wide fan down to the quay.
  const a = high([10, -640]); stairs([[5.8, -640, a], [6.2, -608, T]], [[14.8, -640, a], [15.6, -610, T]], 20, T - 3); railing([[10.4, -640, a], [11, -609, T]]);
  for (const [x, y, u, v] of [[5.6, -640, 2.4, -608], [15, -640, 16.4, -611]]) wall([[x, y, a + 1], [u, v, high([u, v]) + 1.05]], T - 0.5, { thick: 0.3 });
  stairs([[7.4, -605.6, T], [2.6, -588.6, QUAY]], [[15.6, -607, T], [27, -600.3, QUAY]], 18, QUAY - 0.4);
  // Windows, each a dark pane under a triangle of sky.
  const pane = (p, q, t0, t1, z0, z1, up) => { const f = front(p, q); f.slab(RIM, t0 - 0.15, t1 + 0.15, Z(z0 - 0.1), Z(z1 + 0.15), 0, 0.04); f.panel(GLASS, t0, t1, Z(z0), Z(z1), 0.09); f.fan(SKY, up ? [[t0, Z(z1)], [t1 - (t1 - t0) * 0.3, Z(z0 + (z1 - z0) * 0.45)], [t1, Z(z1)]] : [[t0, Z(z1)], [t0 + (t1 - t0) * 0.3, Z(z0 + (z1 - z0) * 0.45)], [t1, Z(z1)]], 0.13); for (let t = t0 + 2; t < t1 - 0.5; t += 2) f.panel(RIM, t - 0.04, t + 0.04, Z(z0), Z(z1), 0.16); };
  pane([41, -619], [17, -610], 2, 23, T + 0.15, 11.4, false); pane([1, -598], [-21, -589.5], 2, 17, T + 0.15, 11.4, true); pane([42, -611.9], [24, -603.5], 1.5, 18, QUAY + 0.15, 6.4, false); pane([3, -591], [-21, -582], 5, 21, QUAY + 0.15, 6.4, true);
}
{ // Two pavilions with sloping green roofs, highest beside the stairs.
  for (const [ring, tops] of [[EAST, [7.2, 4.6, 3.9, 3.9, 4.6, 5]], [WEST, [6.6, 4.4, 4, 3.6, 3.8, 5.4]]]) {
    const foot = high(ring[0]), n = ring.length, order = ring.reduce((t, p, i) => t + p[0] * ring[(i + 1) % n][1] - ring[(i + 1) % n][0] * p[1], 0) > 0 ? ring.map((_, i) => i) : ring.map((_, i) => n - 1 - i);
    // One plane through three corners carries the roof, so it stays flat.
    const [a, b, c] = [0, 2, 4].map((i) => [...ring[i], foot + tops[i]]), u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], roof = ([x, y]) => a[2] - (m[0] * (x - a[0]) + m[1] * (y - a[1])) / m[2], r = order.map((i) => ring[i]);
    r.forEach((p, i) => { const q = r[(i + 1) % n], f = front(p, q), h = (e) => high(e) - 0.1; s.quad(GLASS, P(...p, h(p)), P(...q, h(q)), P(...q, roof(q) - 0.45), P(...p, roof(p) - 0.45)); s.quad(RIM, P(...p, roof(p) - 0.45), P(...q, roof(q) - 0.45), P(...q, roof(q) + 0.12), P(...p, roof(p) + 0.12)); for (let t = 2; t < f.long - 0.5; t += 2.1) { const e = [p[0] + ((q[0] - p[0]) * t) / f.long, p[1] + ((q[1] - p[1]) * t) / f.long]; s.bar(RIM, P(...e, h(e)), P(...e, roof(e)), 0.12); } });
    flat(ROOF, pieces(r), (q) => roof(q) + 0.1);
  }
}
{ // The metro's hall on Ryssgården: a low glass room under a broad white roof.
  const r = turned([[-3, -690.5], [2, -710], [22, -705], [17.5, -685.5]]), z = high([9, -698]), f = plan({ s, P, front: (a, b) => front(a, b) }), big = [[-5, -689], [0.8, -712], [24, -706.2], [18.6, -683.6]];
  f.sides(r, (g) => { g.panel(GLASS, 0, g.long, Z(z - 0.3), Z(z + 3.4)); for (let t = 2.4; t < g.long; t += 2.4) g.panel(STEEL, t - 0.05, t + 0.05, Z(z), Z(z + 3.4), 0.05); }); const b = turned(big); s.skin("paint #dedcd6", [z + 3.4, z + 4.5].map((h) => b.map((p) => P(...p, h))), { cap: false }); flat("plain #8d8f8c", [b], z + 4.5); flat("paint #dedcd6", [[...b].reverse()], z + 3.4);
}
// ——— The square over the water, the quay and the lock.
const under = (p) => away(BRIDGE.line.map((q) => q.slice(0, 2)), p, false) < BRIDGE.half + 1, north = ([x, y]) => { const t = (x - 46) / 84, line = -470 - 38 * t; return max(0, min(1, 1 - (line - y) / 26)); };
const walk = (p) => (under(p) ? WALK : WALK + north(p) * max(0, sea(p[0] - 1, max(p[1], -470 - (38 * (p[0] - 46)) / 84) + 4) + 0.2 - WALK));
const outer = turned(WATER_SQUARE); flat(PAVE, pieces(outer, BASINS.map((b) => turned(b).reverse())), walk);
flat(PAVE, pieces(turned(QUAY_SIDE), [], [turned([[2.6, -588.6], [7.4, -605.6], [15.6, -607], [27, -600.3]])]), (p) => (away([[-3, -571.5], [25, -585], [77.5, -610], [121.5, -633.5]], p, false) < 0.5 ? WALK : QUAY));
{ const d = [2.05, 4.55], up = (p) => sea(p[0] + d[0], p[1] + d[1]) + 0.1; for (let i = 0; i < 9; i++) { const [a, b] = [i / 9, (i + 1) / 9].map((t) => [46 + 91 * t, -470 - 41 * t]), out = ([x, y]) => [x + d[0], y + d[1]]; s.quad(PAVE, P(...a, walk(a)), P(...b, walk(b)), P(...out(b), up(b)), P(...out(a), up(a))); } }
for (const b of BASINS) { const r = turned(b).reverse(); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; s.quad(CAP, P(...p, LAKE - 0.4), P(...q, LAKE - 0.4), P(...q, walk(q)), P(...p, walk(p))); }); }
outer.forEach((p, i) => { const q = outer[(i + 1) % outer.length]; s.quad(CAP, P(...p, LAKE - 1.6), P(...q, LAKE - 1.6), P(...q, walk(q)), P(...p, walk(p))); });
{ const l = [[-3, -571.5], [-52, -552], [-85, -556], [-125, -548]]; l.slice(1).forEach((p, i) => { const q = l[i]; s.quad(CAP, P(...q, LAKE - 1), P(...p, LAKE - 1), P(...p, QUAY), P(...q, QUAY)); }); railing(l.map((p) => [...p, QUAY])); }
for (const b of BASINS.slice(0, 2)) railing([...b, b[0]].map((p) => [...p, walk(p)])); { const [a, b, c, d] = BASINS[2]; railing([a, d].map((p) => [...p, WALK])); railing([b, c].map((p) => [...p, WALK])); }
railing([[36.5, -491], [22.5, -520.5]].map((p) => [...p, WALK])); railing([[11.5, -541], [-3, -571.5]].map((p) => [...p, WALK])); railing([[176.5, -528], [167.5, -547]].map((p) => [...p, WALK])); railing([[163.5, -547.5], [148.5, -580]].map((p) => [...p, WALK])); railing([[138.5, -601], [124, -631.5], [121.5, -633.5]].map((p) => [...p, WALK]));
// Two pairs of gates close the lock, and pale planks cross the paving.
for (const t of [0.12, 0.9]) { const [a, b, c, d] = BASINS[2], e = (p, q, r = t) => [p[0] + (q[0] - p[0]) * r, p[1] + (q[1] - p[1]) * r], l = e(a, d), r = e(b, c), m = e(e(a, d, t + 0.035), e(b, c, t + 0.035), 0.5); for (const q of [l, r]) s.bar(BLACK, P(...q, LAKE + 0.5), P(...m, LAKE + 0.5), 0.5, 2.6); }
{ const line = (a, b, w, m, z, n = 1, gap = 0) => { const l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], one = (l - gap * (n - 1)) / n; for (let i = 0; i < n; i++) { const p = (t, e) => [a[0] + d[0] * t - d[1] * e, a[1] + d[1] * t + d[0] * e], t = i * (one + gap), r = turned([p(t, -w / 2), p(t + one, -w / 2), p(t + one, w / 2), p(t, w / 2)]); flat(m, [r], (q) => z(q) + 0.05); } };
  // The street along the quay and the cycle path over the water.
  line([-120, -561], [-57, -563], 7, ASPHALT, () => QUAY); line([-57, -563], [-2, -580.5], 7, ASPHALT, () => QUAY); line([-2, -580.5], [72, -615.5], 7, ASPHALT, () => QUAY); line([72, -615.5], [104, -636], 7, ASPHALT, () => QUAY); line([-2, -580.5], [72, -615.5], 0.15, LINE, () => QUAY + 0.03, 14, 3); line([-57, -563], [-2, -580.5], 0.15, LINE, () => QUAY + 0.03, 10, 3);
  line([27, -526], [12, -556], 3.4, "plain #8b8a86", () => WALK); line([12, -556], [4, -573], 3.4, "plain #8b8a86", () => WALK); line([27, -526], [47, -480], 3.4, "plain #8b8a86", walk);
  for (const [x, y, t] of [[18, -560, 1.12], [13, -549, 1.12], [31, -521, 1.12], [37, -507, 1.12], [100, -596, -0.45], [60, -495, -0.45], [84, -506, -0.45]]) bench(x, y, walk([x, y]), t, 5);
  for (const [x, y] of [[7, -561], [21.5, -544], [28, -531], [41, -496], [70, -494], [90, -503], [90, -603]]) { const z = walk([x, y]); more({ s, P, front }).turned(CAP, x, y, [[z, 0.9], [z + 0.7, 1.25], [z + 0.72, 1.1]], 10); more({ s, P, front }).turned("plain #7a9250", x, y, [[z + 0.7, 1.15], [z + 1.1, 1.1], [z + 1.35, 0.5]], 9); }
  for (const [x, y] of [[-85, -567], [-45, -574], [-8, -585], [32, -594], [55, -606], [8, -552], [32, -513], [64, -483], [98, -500]]) lamp(x, y, y > -555 && x < 100 && x > 0 ? walk([x, y]) : QUAY);
}
// ——— Stone quays on both sides of the old town's bridge and along Stadsgården.
const stone = (q, { s, P, front, Z, base, flat }) => { const z = (p) => quayHeight(q, p); flat(PAVE, pieces(turned(q.ring)), z); q.edge.slice(1).forEach((b, i) => { const a = q.edge[i], n = front(b, a); s.quad(CAP, P(...b, LAKE - 1.8), P(...a, LAKE - 1.8), P(...a, z(a)), P(...b, z(b))); n.slab(CAP, 0, n.long, Z(z(a)), Z(z(a) + 0.22), -0.5, 0.02); for (let t = 9; t < n.long; t += 18) { const e = n.at(t, 0, -1.4); more({ s, P: (u, v, h) => [u, h - base, v], front }).turned(BLACK, e[0], e[2], [[z(a), 0.28], [z(a) + 0.45, 0.2], [z(a) + 0.5, 0.36], [z(a) + 0.62, 0.3]], 8); } }); };
for (const q of QUAYS) if (!q.east) stone(q, { s, P, front, Z, base, flat });
// ——— Beds, benches and lamps on the upper square.
bed([[-32, -649], [-33, -652], [-50.5, -660.5], [-53.5, -659.5], [-48.5, -650]], high([-42, -654])); bed([[-60, -628], [-44, -634], [-46, -638], [-64, -633]], high([-54, -633])); bed([[-80, -621], [-70, -614], [-68, -617], [-78, -625]], high([-74, -619])); bed([[-32, -616], [-20, -612], [-19, -616], [-30, -620]], high([-25, -616]));
for (const [x, y, t] of [[-55, -612, 0.2], [-40, -622, 0.2], [-70, -630, 0.4], [-28, -604, -0.4], [-45, -600, -0.4], [58, -640, 0.2]]) bench(x, y, high([x, y]), t);
for (const [x, y] of [[-80, -612], [-52, -622], [-26, -632], [-60, -646], [-20, -650], [30, -650], [58, -644], [28, -712], [40, -690], [30, -735]]) lamp(x, y, high([x, y]), 9, 1.1);
/** One strip after another that people walk on, over an outline. */
const floors = [], strips = (ring, z, holes = []) => { const STEP = 4; for (let y = floor(min(...ring.map((p) => p[1])) / STEP) * STEP + STEP / 2; y < max(...ring.map((p) => p[1])); y += STEP) { let run = null; const end = () => { if (run && run.length > 1) floors.push([STEP - 0.6, ...run.flatMap(([x, v]) => [round(x * 2), round(v * 2), round((z([x, v]) - low) * 20) / 10])]); run = null; }; for (let x = min(...ring.map((p) => p[0])); x <= max(...ring.map((p) => p[0])); x += 3) { const p = [x, y], ok = inside(p, ring) && !holes.some((h) => inside(p, h) || away(h, p) < 1.6); if (!ok) { end(); continue; } if (run?.length > 2 && Math.abs(z(run.at(-2)) - z(p)) < 0.12) run[run.length - 1] = p; else (run ??= []).push(p); } end(); } };
strips(UPPER, high, [...streets, STAIR, LANDING, EAST, WEST]); strips(QUAY_SIDE, () => QUAY, [[[2.6, -588.6], [7.4, -605.6], [15.6, -607], [27, -600.3]]]); strips(WATER_SQUARE, walk, BASINS); for (const q of QUAYS) strips(q.ring, (p) => quayHeight(q, p));
for (const [a, b, w] of [[[10.4, -640, high([10, -640])], [11, -609, 7], 8], [[11, -608, 7], [13, -596, QUAY], 9], [[57, -627.5, high([56, -628])], [42, -617.5, 7], 2.2], [[42, -614, 7], [60.5, -623, QUAY], 2.2], [[-42, -576.6, high([-41, -580])], [-24, -585.5, 7], 2.2], [[-23.5, -583, 7], [-38, -574, QUAY], 2.2], [[18, -608.5, 7], [40, -616, 7], 5], [[1, -597, 7], [-21, -586, 7], 5], [[2, -604, 7], [17, -608.5, 7], 3]]) floors.push([w, ...[a, b].flatMap(([x, y, z]) => [round(x * 2), round(y * 2), round((z - low) * 20) / 10])]);

// ——— Far away, the paving lies a little higher, so that it doesn't flicker over the ground.
const DRAWN = "Drawn in code as simple shapes. The plan and the steps are from OpenStreetMap, and the levels from Lantmäteriet's laser scan and openly licensed photos, listed in SOURCES.md.";
await k.save({ building: "w1391913204", id: "slussen", name: "Slussen", replaces: ["w1391913205", "w634716658"], open: true, far: 1500, notes: DRAWN, ...BY });

{ // ——— The quay from the harbor terminal to the east end of the cliffs, as a shape of its own, because it is long.
  const o = [917, -930], q = kit({ o, u: [1, 0], trim: CAP, pane: GLASS, bars: STEEL }), zero = sea(...o), Q = (x, y, z) => q.P(x - o[0], y - o[1], z - zero), own = { s: q.s, P: Q, front: (a, b) => q.front([a[0] - o[0], a[1] - o[1]], [b[0] - o[0], b[1] - o[1]]), Z: (z) => z - zero, base: zero, flat: (m, list, z) => { for (const p of list) for (let i = 1; i + 1 < p.length; i++) q.s.tri(m, ...[p[0], p[i], p[i + 1]].map((c) => Q(...c, z(c)))); } };
  for (const e of QUAYS) if (e.east) stone(e, own);
  await q.save({ building: "w507898120", id: "stadsgarden-quay", name: "Stadsgården", open: true, far: 120, notes: DRAWN, ...BY });
}
{ // ——— The golden bridge: a flat road on one smooth body, thick in the middle and thin at its edges.
  const { line, half } = BRIDGE, mid = [119, -582], z0 = 4.2, q = kit({ o: mid, u: [1, 0], trim: GOLD, pane: GLASS, bars: STEEL }), b = q.s, zero = z0 - 0.2, B = (x, y, z) => q.P(x - mid[0], y - mid[1], z - zero), n = line.map((p, i) => { const a = line[max(0, i - 1)], c = line[min(line.length - 1, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]); return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; });
  const cut = (i, e, z) => B(line[i][0] + n[i][0] * e, line[i][1] + n[i][1] * e, line[i][2] + z);
  // From the west edge under the bridge to the east edge: [out from the middle, height beside the road].
  const deep = (i) => 1.5 + 1.1 * sin(min(1, i / 5) * PI), belly = (i) => [[-half, 1.05], [-half, -0.35], [-half + 8, -1.1], [-9, -deep(i)], [9, -deep(i)], [half - 8, -1.1], [half, -0.35], [half, 1.05], [half - 0.35, 1.05], [half - 0.35, -0.06], [-half + 0.35, -0.06], [-half + 0.35, 1.05]];
  for (let i = 0; i + 1 < line.length; i++) { const a = belly(i), c = belly(i + 1); a.forEach((p, j) => { const j2 = (j + 1) % a.length, m = GOLD; if (j === 9) return; b.quad(m, cut(i, ...p), cut(i, ...a[j2]), cut(i + 1, ...c[j2]), cut(i + 1, ...c[j])); });
    // The road's surface is cut into pieces, because the shade is worked out at corners and those beside the railing are dark.
    const mix = (i, t, e, z) => { const [p, q] = [cut(i, e, z), cut(i + 1, e, z)]; return p.map((v, j) => v + (q[j] - v) * t); }, over = [-half + 0.35, -half + 2.5, -8, 0, 8, half - 2.5, half - 0.35]; for (let j = 0; j + 1 < over.length; j++) for (let h = 0; h < 4; h++) b.quad("stone #918e87", mix(i, h / 4, over[j], -0.06), mix(i, h / 4, over[j + 1], -0.06), mix(i, (h + 1) / 4, over[j + 1], -0.06), mix(i, (h + 1) / 4, over[j], -0.06));
    const strip = (e0, e1, m, z) => b.quad(m, cut(i, e0, z), cut(i, e1, z), cut(i + 1, e1, z), cut(i + 1, e0, z)); strip(-half + 0.4, -half + 6.2, PAVE, 0.1); strip(-half + 6.4, -half + 9.6, "plain #6b5148", 0.08); strip(half - 6.2, half - 0.4, PAVE, 0.1); strip(half - 9.6, half - 6.4, "plain #6b5148", 0.08); }
  for (const i of [0, line.length - 1]) { const r = belly(i).slice(1, 7).map((p) => cut(i, ...p)); for (let j = 1; j + 1 < r.length; j++) b.tri(GOLD, ...(i ? [r[0], r[j], r[j + 1]] : [r[0], r[j + 1], r[j]])); }
  // Piers between the openings of the lock, and a wall under each end.
  const body = (m, ring, lo, hi) => b.skin(m, [lo, hi].map((z) => turned(ring).map((p) => B(...p, z)))); for (const [i, t] of [[1, 0.35], [3, 0.2]]) for (const e of [-13, -4.5, 4.5, 13]) { const at0 = line[i], c = line[i + 1], x = at0[0] + (c[0] - at0[0]) * t + n[i][0] * e, y = at0[1] + (c[1] - at0[1]) * t + n[i][1] * e, z = at0[2] + (c[2] - at0[2]) * t; more({ s: b, P: (u, v, h) => B(u, v, h), front }).turned("stone #9c9890", x, y, [[0, 0.8], [z - 1.2, 0.95]], 12); }
  body(STONE, [[69.5, -636], [74, -626], [112.5, -644.3], [108, -654]], 0.4, 11.6); 
  // The north end rests on a block of stone, and a ramp leads down from it to the quay.
  { const u = line.length - 1, [x0, y0, zEnd] = line[u], [ex, ey] = n[u], g = (d, e) => [x0 - ey * d + ex * e, y0 + ex * d + ey * e], quay = QUAYS.find((r) => r.name === "Skeppsbron"), foot = (d, e) => max(quayHeight(quay, g(d, e)), 2.2) + 0.05; body(STONE, [g(-15, -half + 0.1), g(-15, half - 0.1), g(-0.1, half - 0.1), g(-0.1, -half + 0.1)], 0.4, zEnd - 0.4);
    const LONG = 14, z = (d, e) => { const s = d / LONG; return (zEnd + 0.04) * (1 - s) + foot(LONG, e) * s; }; for (let e = 7; e < half - 0.2; e += 3.075) for (let d = 0; d < LONG; d += 3.5) { const [a, c] = [e, min(e + 3.075, half - 0.1)]; b.quad(PAVE, B(...g(d, a), z(d, a)), B(...g(d, c), z(d, c)), B(...g(d + 3.5, c), z(d + 3.5, c)), B(...g(d + 3.5, a), z(d + 3.5, a))); }
    const e = half - 0.1; b.quad(STONE, B(...g(0, e), 1.5), B(...g(LONG, e), 1.5), B(...g(LONG, e), z(LONG, e)), B(...g(0, e), z(0, e))); b.quad(STONE, B(...g(LONG, 7), 1.5), B(...g(LONG, 7), z(LONG, 7)), B(...g(LONG, e), z(LONG, e)), B(...g(LONG, e), 1.5));
    floors.push([14, ...[[0, 15], [LONG, 15]].flatMap(([d, q]) => [...g(d, q).map((v) => round(v * 2)), round((z(d, q) - low) * 20) / 10])]); }
  const ends = [line[0], line.at(-1)].map(([x, y]) => q.latLon(x - mid[0], y - mid[1])), along = line.map(([x, y, z]) => [...q.latLon(x - mid[0], y - mid[1]), round((z - low) * 100) / 100]);
  await q.save({ building: "w770895951", id: "slussbron", name: "Slussbron", road: { height: round((z0 - low) * 10) / 10, width: half * 2, ends, along }, far: 260, notes: DRAWN, ...BY });
  for (const e of [-half + 5, half - 5]) floors.push([8.4, ...line.flatMap((p, i) => [round((p[0] + n[i][0] * e) * 2), round((p[1] + n[i][1] * e) * 2), round((p[2] + 0.1 - low) * 20) / 10])]);
}
{ // ——— The Katarina Elevator: a tower of steel bars with a cabin on top, and the footbridge to Mosebacke behind it.
  const q = kit({ o: [89, -699.5], u: [0.23, -0.973], trim: BLACK, pane: GLASS, bars: BLACK }), b = q.s, T = 38, street = sea(89, -699.5), up = high([84, -699]) - street, m = more(q);
  const legs = [[-2, -2], [2, -2], [2, 2], [-2, 2]]; for (const [i, [u, v]] of legs.entries()) { const [x, y] = legs[(i + 1) % 4]; b.bar(BLACK, q.P(u, v, -1), q.P(u, v, T + 6), 0.36); for (let z = 0, j = 0; z < T - 1; z += 4, j++) { b.bar(BLACK, q.P(u, v, z), q.P(x, y, z), 0.2); b.bar(BLACK, ...(j % 2 ? [q.P(u, v, z), q.P(x, y, z + 4)] : [q.P(x, y, z), q.P(u, v, z + 4)]), 0.16); } }
  const box = (mat, u0, u1, v0, v1, z0, z1) => b.skin(mat, [z0, z1].map((z) => m.rect(u0, u1, v0, v1, z)), { base: true });
  box(BLACK, -4, 5, -3.6, 3.6, T, T + 0.5); box("paint #3a3f44", -3, 3, -2.8, 2.8, T + 0.5, T + 3.6); box(GLASS, -2.5, 2.5, -2.4, 2.4, T + 5.2, T + 9); box(BLACK, -3, 3, -2.8, 2.8, T + 9, T + 9.4); box(BLACK, -3, 3, -2.8, 2.8, T + 4.9, T + 5.2); for (const v of [-1.6, 1.6]) b.bar(BLACK, q.P(0, v, T + 9.4), q.P(0, v, T + 14), 0.12);
  for (const v of [-3.5, 3.5]) { b.bar(BLACK, q.P(-4, v, T + 1.6), q.P(66, v * 0.7, T + 1.6), 0.1); b.bar(BLACK, q.P(4, v * 0.8, T - 1.9), q.P(48, v * 0.7, T - 1.9), 0.3); b.bar(BLACK, q.P(4, v * 0.8, T + 0.2), q.P(66, v * 0.7, T + 0.2), 0.36); for (let u = 4, j = 0; u < 46; u += 4, j++) b.bar(BLACK, q.P(u, v * 0.78, j % 2 ? T - 1.9 : T + 0.2), q.P(u + 4, v * 0.78, j % 2 ? T + 0.2 : T - 1.9), 0.16); for (let u = 4; u < 66; u += 4) b.bar(BLACK, q.P(u, v * 0.78, T + 0.4), q.P(u, v * 0.78, T + 1.6), 0.07); }
  b.quad("plain #6b655d", q.P(4, -2.7, T + 0.42), q.P(66, -2.5, T + 0.42), q.P(66, 2.5, T + 0.42), q.P(4, 2.7, T + 0.42)); b.quad(BLACK, q.P(4, 2.7, T + 0.3), q.P(66, 2.5, T + 0.3), q.P(66, -2.5, T + 0.3), q.P(4, -2.7, T + 0.3));
  // The small waiting room at its foot.
  box("paint #4a4f53", -3.4, 3.4, -3.4, 3.4, max(0, up - 0.1), up + 3.4);
  const afar = shape(), solid = (mat, u0, u1, v0, v1, z0, z1) => afar.skin(mat, [z0, z1].map((z) => m.rect(u0, u1, v0, v1, z)), { base: true }); for (const [u, v] of legs) solid(BLACK, u - 0.35, u + 0.35, v - 0.35, v + 0.35, 0, T); for (let z = 6; z < T; z += 8) solid(BLACK, -2.3, 2.3, -2.3, 2.3, z, z + 0.7); solid(BLACK, 4, 66, -2.6, 2.6, T - 1.4, T + 0.8);
  await q.save({ building: "w103570725", id: "katarinahissen", name: "Katarinahissen", open: true, far: 120, afar, notes: DRAWN, ...BY });
}
const folder = fileURLToPath(new URL("../../../places/se/stockholm/", import.meta.url)), now = read("scene.json"); writeFileSync(`${folder}scene.json`, JSON.stringify({ ...now, floors })); console.log(`${floors.length} floors to walk on.`);

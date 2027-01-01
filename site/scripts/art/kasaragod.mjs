// Kasaragod's landmarks: original shapes drawn from OpenStreetMap outlines and openly licensed photos on Wikimedia Commons.
// Run with: node site/scripts/art/kasaragod.mjs places/in/kasaragod OUT_FOLDER [name ...]
// It saves a .glb file for each in OUT_FOLDER and puts it on the map. DRAW_ONLY=1 leaves the map alone.
// Bekal Fort follows the ground of the map, so run it again after the place is built again.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, mix, shape } from "./tools.mjs";

const { PI, atan2, ceil, cos, hypot, max, min, round, sin } = Math;
const [folder, out, ...only] = process.argv.slice(2), read = (f) => JSON.parse(readFileSync(join(folder, f), "utf8"));
const { center } = read("place.json"), ground = groundFrom(read("scene.json").hills);

const MADHUR = [12.553422, 75.009785], MALIK = [12.484809, 74.989077];

/** The map's ground around a model's own spot, in meters above that spot. Takes meters east and north. */
const groundAt = ([lat, lon]) => {
  const p = project(center), [x, y] = p.to({ lat, lon }), own = ground([x, y]);
  return (e, n) => ground([x + e * 2, y + n * 2]) - own;
};

/** Points along a line, at most `step` meters apart, each with the direction to its right. */
function walk(line, step, closed = false) {
  const points = [], ring = closed ? [...line, line[0]] : line;
  ring.slice(1).forEach((b, i) => {
    const a = ring[i], n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 0; k < n; k++) points.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]);
  });
  if (!closed) points.push(line.at(-1));
  return points.map((p, i) => {
    const a = points[i - 1] ?? (closed ? points.at(-1) : p), b = points[i + 1] ?? (closed ? points[0] : p), long = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { p, right: [(b[1] - a[1]) / long, -(b[0] - a[0]) / long] };
  });
}

/** Meters east and north, with a height, as the model's own [east, up, south]. */
const at = ([e, n], y) => [e, y, -n];
/** Evens out a list of numbers over `reach` neighbors on each side. */
const even = (list, reach) => list.map((_, i) => { const near = list.slice(max(0, i - reach), i + reach + 1); return near.reduce((s, v) => s + v, 0) / near.length; });

/** A strip between two lines of points, seen from the right of the way they run. */
function strip(s, m, low, high) {
  for (let i = 0; i + 1 < low.length; i++) s.quad(m, low[i], low[i + 1], high[i + 1], high[i]);
}

/** A piece of a round wall between two angles. */
function arcBlock(s, m, top, [e, n], inner, outer, from, to, y0, y1) {
  const k = max(1, ceil((to - from) / 0.4)), ring = (r, y) => Array.from({ length: k + 1 }, (_, i) => { const a = mix(from, to, i / k); return at([e + r * cos(a), n + r * sin(a)], y); });
  const [a, b, c, d] = [ring(outer, y0), ring(outer, y1), ring(inner, y0), ring(inner, y1)];
  strip(s, m, a, b);
  strip(s, m, c.toReversed(), d.toReversed());
  strip(s, top, b, d);
  s.quad(m, a[0], b[0], d[0], c[0]);
  s.quad(m, c[k], d[k], b[k], a[k]);
}

/** Leaning walls stand upright up to here, in meters above the ground. People on the site walk up a slope, however steep, but not over a step this high. */
const UPRIGHT = 1.3;
/** How much of its lean a wall keeps. The site makes a lighter shape from each model, for far away and for people to bump into. That loses the upright foot of a leaning wall, and people walked up to its top. So the walls of the light shape, which `plain` draws, stand upright all the way. */
let leaning = 1;
const LATERITE = "ashlar #675243", DARK = "ashlar #524339", COPING = "stone #75604f", PAVED = "stone #96705a", SHADE = "stone #201b19", IRON = "metal #5a5d60", GATE = "paint #5e2430", IRON_BLUE = "metal #4f7fae";

/** A round bastion: walls that lean in, a thin ledge, and a parapet cut by gun openings. */
function bastion(s, g, [e, n], r, tall, { sides = 20, guns = 6, turn = 0, lean = 0.13, wall = LATERITE, parapet = 1.7, guard = 0.95 } = {}) {
  const spots = Array.from({ length: 12 }, (_, i) => g(e + r * cos((i / 6) * PI), n + r * sin((i / 6) * PI))), own = g(e, n), low = min(...spots) - 1.5, top = own + tall, floor = top - parapet;
  const ring = (radius, y) => Array.from({ length: sides }, (_, i) => { const a = turn + (i / sides) * 2 * PI; return at([e + radius * cos(a), n + radius * sin(a)], y); });
  const knee = max(...spots) + UPRIGHT, wide = r + max(0, floor - knee) * lean * leaning;
  s.skin(wall, [ring(wide, low), ring(wide, knee), ring(r, floor - 0.25)], { cap: false });
  s.skin(COPING, [ring(r, floor - 0.25), ring(r + 0.14, floor - 0.15), ring(r + 0.14, floor)], { cap: false });
  s.skin(PAVED, [ring(r + 0.14, floor)]);
  const gap = 0.55 / r;
  for (let i = 0; i < guns; i++) arcBlock(s, wall, COPING, [e, n], r - guard, r, turn + (i / guns) * 2 * PI + gap / 2, turn + ((i + 1) / guns) * 2 * PI - gap / 2, floor, top);
  return { top, floor };
}

/** A long wall that follows the ground, with its outside on the right: a leaning face, a guard with a coping, a walk behind it, and the inner face. */
function curtain(s, g, line, tall, { step = 5, thick = 3.2, guard = 0.9, walkway = 1.7, slots = 3.2, closed = false } = {}) {
  const path = walk(line, step, closed), off = ({ p, right }, d) => [p[0] + right[0] * d, p[1] + right[1] * d], feet = path.map((q) => g(...off(q, 1.5)));
  const crest = even(feet, 4).map((v, i) => max(v, feet[i] - 1) + tall), points = (d, up) => path.map((q, i) => at(off(q, d), up(i)));
  const inside = path.map((q) => g(...off(q, -thick - 0.5)));
  const lean = 0.35 * leaning, foot = points(lean, (i) => feet[i] - 2.5), knee = points(lean, (i) => feet[i] + UPRIGHT), head = points(0, (i) => crest[i]), rim = points(-guard, (i) => crest[i]);
  strip(s, LATERITE, foot, knee);
  strip(s, LATERITE, knee, head);
  strip(s, COPING, head, rim);
  const deck = path.map((_, i) => max(crest[i] - walkway, inside[i] + 0.3)), edge = points(-guard, (i) => deck[i]), back = points(-thick, (i) => deck[i]), base = points(-thick, (i) => min(inside[i], deck[i]) - 1);
  strip(s, DARK, edge.toReversed(), rim.toReversed());
  strip(s, PAVED, edge, back);
  strip(s, DARK, base.toReversed(), back.toReversed());
  for (const [i, turn] of [[0, 1], [path.length - 1, -1]]) {
    const end = [foot[i], base[i], back[i], edge[i], rim[i], head[i], knee[i]];
    for (let k = 1; k + 1 < end.length; k++) s.tri(LATERITE, end[0], ...(turn > 0 ? [end[k], end[k + 1]] : [end[k + 1], end[k]]).toReversed());
  }
  // Narrow openings for muskets, just below the coping.
  if (slots) for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i].p, b = path[i + 1].p, long = hypot(b[0] - a[0], b[1] - a[1]), r = path[i].right, y = mix(crest[i], crest[i + 1], 0.5);
    for (let u = slots / 2; u < long; u += slots) {
      const t = u / long, w = 0.13 / long, [p, q] = [t - w, t + w].map((k) => [mix(a[0], b[0], k) + r[0] * 0.2, mix(a[1], b[1], k) + r[1] * 0.2]);
      s.quad(SHADE, at(p, y - 1.75), at(q, y - 1.75), at(q, y - 0.85), at(p, y - 0.85));
    }
  }
  return { path, crest };
}

/** A straight wall between two spots, as a solid block, with heights at both ends. `turn` keeps its outside on the right. */
function block(s, m, a, b, wide, y0, y1, top = COPING) {
  const long = hypot(b[0] - a[0], b[1] - a[1]), r = [((b[1] - a[1]) / long) * wide / 2, (-(b[0] - a[0]) / long) * wide / 2], [low0, low1] = [y0].flat().length > 1 ? y0 : [y0, y0], [up0, up1] = [y1].flat().length > 1 ? y1 : [y1, y1];
  const c = [[a[0] + r[0], a[1] + r[1]], [b[0] + r[0], b[1] + r[1]], [b[0] - r[0], b[1] - r[1]], [a[0] - r[0], a[1] - r[1]]], lows = [low0, low1, low1, low0].map((y, i) => at(c[i], y)), ups = [up0, up1, up1, up0].map((y, i) => at(c[i], y));
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.quad(m, lows[i], lows[j], ups[j], ups[i]); }
  s.quad(top, ...ups);
}

/** A thin straight bar. The shared tool turns its faces inward, so they are turned back here. */
function rod(s, m, a, b, w) {
  const t = shape();
  t.bar(m, a, b, w);
  for (const p of t.sets.values()) for (let i = 0; i < p.length; i += 9) s.tri(m, p.slice(i, i + 3), p.slice(i + 6, i + 9), p.slice(i + 3, i + 6));
}

/** A wall with a round-headed way through it, from `a` to `b`, `wide` thick. The way is `gap` wide and `rise` high, `where` along the wall from 0 to 1. */
function gateWall(s, m, a, b, wide, low, top, where, gap, rise) {
  const long = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], spot = (u) => [a[0] + d[0] * u, a[1] + d[1] * u], mid = long * where, spring = rise - gap / 2, n = 10;
  block(s, m, a, spot(mid - gap / 2), wide, low, top);
  block(s, m, spot(mid + gap / 2), b, wide, low, top);
  const curve = Array.from({ length: n + 1 }, (_, i) => [mid - (gap / 2) * cos((i / n) * PI), spring + (gap / 2) * sin((i / n) * PI)]), r = [d[1] * wide / 2, -d[0] * wide / 2], q = ([u, y], side) => { const p = spot(u); return at([p[0] + r[0] * side, p[1] + r[1] * side], y); };
  for (let i = 0; i < n; i++) {
    const [p, o] = [curve[i], curve[i + 1]], [pt, ot] = [[p[0], top], [o[0], top]];
    s.quad(m, q(p, 1), q(o, 1), q(ot, 1), q(pt, 1));
    s.quad(m, q(o, -1), q(p, -1), q(pt, -1), q(ot, -1));
    s.quad(SHADE, q(p, -1), q(o, -1), q(o, 1), q(p, 1));
    s.quad(COPING, q(pt, 1), q(ot, 1), q(ot, -1), q(pt, -1));
  }
}

/** A solid block of masonry with leaning walls, on an outline that runs counterclockwise seen from above. `hub` is a corner that sees all the others. */
function mass(s, g, outline, top, hub, lean = 0.13) {
  const n = outline.length, spots = outline.map((p) => g(...p)), knee = max(...spots) + UPRIGHT, d = (top - knee) * lean * leaning;
  // Each corner moves in by `d` from both of its sides.
  const inner = outline.map((p, i) => {
    const side = (a, b) => { const long = hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / long, (b[1] - a[1]) / long]; };
    const [u, v] = [side(outline.at(i - 1), p), side(p, outline[(i + 1) % n])], turn = u[0] * v[1] - u[1] * v[0];
    return [p[0] + ((v[0] - u[0]) / turn) * d, p[1] + ((v[1] - u[1]) / turn) * d];
  });
  const ring = (points, y) => points.map((p) => at(p, y)), roof = ring(inner, top);
  s.skin(LATERITE, [ring(outline, min(...spots) - 1.5), ring(outline, knee), roof], { cap: false });
  for (let i = 1; i + 1 < n; i++) s.tri(PAVED, roof[hub], roof[(hub + i) % n], roof[(hub + i + 1) % n]);
}

/** Bekal Fort. Meters east and north of its spot. On the land side the wall is the outline on the map. On the sea side that outline is the edge of the cliff, and the wall stands behind it, along the mapped path: two panoramas, from the sea bastion and from the tower, show the bastions and the door at those angles. */
function bekal(spot) {
  const s = shape(), g = groundAt(spot);
  const land = [[-250, 66], [-249, 80], [-206, 88], [-201, 88], [-147, 112], [-135, 120], [-93, 134], [-80, 138], [-59, 140]];
  const east = [[-18, 141], [27, 130], [33, 128], [103, 106], [110, 100], [136, 27], [138, 9], [137, -13], [141, -24], [141, -32], [132, -49], [130, -60], [127, -77], [127, -92], [144, -125]];
  const sea = [[146, -133], [125, -138], [119, -151], [114, -166], [109, -175], [102, -182], [93, -187], [84, -190], [60, -195], [48, -198], [27, -209], [-6, -220], [-14, -219], [-43, -204], [-67, -187], [-91, -173], [-148, -149], [-188, -100], [-193, -89], [-212, -44], [-224, -11]], west = [[-226, -4], [-230, 5], [-250, 66]];
  // The walls run clockwise seen from above, so their outside is on the left. Turned around, it is on the right.
  const wall = (line, tall, o) => curtain(s, g, line.toReversed(), tall, o);
  wall(land, 6.2); wall(east, 6.2); wall([...sea, ...west], 5.2);
  // Bastions on the map's outline, by their middle and size there.
  for (const [e, n, r, tall] of [[-254, 77, 4.4, 7], [-202.5, 93, 3.9, 7], [-141.5, 118, 6.6, 8.2], [-88, 141, 7.6, 8.4], [32.5, 134, 5.4, 8], [109.5, 107, 6.4, 8.4], [143, 19.5, 9.4, 8.6], [144.5, -28, 4.6, 7.6], [150.5, -130, 8, 8]]) bastion(s, g, [e, n], r, tall, { guns: max(4, round(r)) });
  // On the sea side, by their angles in the panorama.
  bastion(s, g, [-222, -15], 5.6, 8.2, { guns: 6 }); bastion(s, g, [-151, -141], 6.4, 7.4, { guns: 6 }); bastion(s, g, [-137, -157], 4.6, 6.6, { guns: 5 });

  // The two arms that run down to bastions by the water, each a wall with a paved walk beside it.
  for (const [from, to, r, tall] of [[[-252, 70], [-301, 7], 6.4, 5], [[158, -127], [185, -122], 9, 6.4]]) {
    const line = walk([from, to], 4), long = hypot(to[0] - from[0], to[1] - from[1]), ups = even(line.map(({ p }) => g(...p)), 2), side = from[0] < 0 ? -1 : 1;
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]], shift = (q, d) => [q.p[0] + q.right[0] * d * -side, q.p[1] + q.right[1] * d * -side];
      block(s, LATERITE, a.p, b.p, 1.2, [ups[i] - 2, ups[i + 1] - 2], [ups[i] + 2.6, ups[i + 1] + 2.6], COPING);
      block(s, LATERITE, shift(a, 2.4), shift(b, 2.4), 3.4, [ups[i] - 2, ups[i + 1] - 2], [ups[i] + 0.5, ups[i + 1] + 0.5], PAVED);
    }
    const mid = [to[0] + ((to[0] - from[0]) / long) * r * 0.85, to[1] + ((to[1] - from[1]) / long) * r * 0.85];
    bastion(s, g, mid, r, tall, { guns: 8, parapet: 1.9 });
  }

  const flat = (points, y) => points.map((p) => at(p, y));
  // The gate court on the north side: a wall with broad merlons between two round bastions, and the gate house with its arch in the middle of it.
  const door = g(-32, 190), front = [[-50, 196], [-12, 189.6]], frontTop = door + 5.4;
  for (const [a, b] of [[[-58, 141], [-55, 190]], [[-10, 184], [-18, 142]]]) curtain(s, g, [a, b].toReversed(), 5.6, { thick: 2.2, slots: 3 });
  bastion(s, g, [-53.5, 195.5], 4.1, 8, { guns: 5 }); bastion(s, g, [-9.5, 187], 4.6, 8.2, { guns: 5 });
  // `t` runs along the front from west to east, and `back` is meters behind it, inside the court.
  const [fa, fb] = front, part = (t, back = 0) => [mix(fa[0], fb[0], t) - 0.166 * back, mix(fa[1], fb[1], t) - 0.986 * back], low = min(g(...fa), g(...fb), door) - 2.5, house = [0.257, 0.543];
  // Seen from outside, the wall runs from east to west.
  for (const [t0, t1, n] of [[house[0], 0, 3], [1, house[1], 5]]) {
    block(s, LATERITE, part(t0), part(t1), 1.5, low, frontTop - 1.6, PAVED);
    for (let i = 0; i < n; i++) block(s, LATERITE, part(mix(t0, t1, (i + 0.07) / n)), part(mix(t0, t1, (i + 0.93) / n)), 1, frontTop - 1.6, frontTop + 0.05);
  }
  gateWall(s, LATERITE, part(house[1], 0.9), part(house[0], 0.9), 3.4, low, door + 7.4, 0.5, 4, door + 5);
  for (const t of [0.345, 0.455]) block(s, GATE, part(t, 2.6), part(t, 4.4), 0.1, door, door + 3.6, GATE);
  // The terrace behind the front, west of the gate house.
  block(s, LATERITE, part(0.24, 3.4), part(0.06, 3.4), 5.2, low, door + 1, PAVED);
  // Two great blocks of masonry with leaning walls, which make the way in turn twice: an L on the map, and the one behind the temple.
  mass(s, g, [[-43.7, 170.2], [-45, 161.3], [-24.8, 158.3], [-27.2, 142.3], [-21.4, 141.4], [-17.6, 166.2]], door + 6.8, 2);
  mass(s, g, [[-43.9, 153.6], [-44.3, 142], [-37, 142], [-36.5, 153.3]], door + 6.4, 0);
  // The inner gate: a gap between two high blocks in the main wall, open to the sky, with iron doors.
  const inner = g(-33, 141);
  for (const [e0, e1, up] of [[-18, -25.5, 5.4], [-25.5, -31, 6.8], [-34.6, -43, 6.8], [-43, -59, 5.4]]) block(s, LATERITE, [e0, mix(141, 140, (-18 - e0) / 41)], [e1, mix(141, 140, (-18 - e1) / 41)], 3.4, inner - 2, inner + up);
  for (const e of [-31.08, -34.52]) block(s, IRON, [e, 140.6], [e, 139], 0.08, inner - 0.2, inner + 2.9, IRON);
  // The causeway's low walls.
  for (const e of [-36.2, -29.8]) block(s, COPING, [e, 197], [e + (e < -33 ? -3 : 3), 210], 0.6, [door - 1.5, g(e, 210) - 1], [door + 0.9, g(e, 210) + 0.6]);

  // The observation tower: eight-sided, leaning in, with a ledge at two fifths of its height and a ramp up its side.
  const T = [27.8, 38.7], foot = g(...T), sides = 8, ring = (r, y) => Array.from({ length: sides }, (_, i) => { const a = ((i + 0.5) / sides) * 2 * PI + 0.35; return at([T[0] + r * cos(a), T[1] + r * sin(a)], y); });
  const wide = (r) => mix(8.9, r, leaning);
  s.skin(LATERITE, [ring(wide(10.9), foot - 1.5), ring(wide(10.9), foot + UPRIGHT), ring(wide(10.1), foot + 4.9)], { cap: false }); s.skin(COPING, [ring(wide(10.1), foot + 4.9), ring(wide(9.85), foot + 5)], { cap: false });
  s.skin(LATERITE, [ring(wide(9.85), foot + 5), ring(wide(8.35), foot + 10.5)], { cap: false }); s.skin(COPING, [ring(wide(8.35), foot + 10.5), ring(8.9, foot + 10.65), ring(8.9, foot + 10.8)], { cap: false }); s.skin(PAVED, [ring(8.9, foot + 10.8)]);
  // Its parapet is open where the ramp arrives.
  const arrive = atan2(33.1 - T[1], 22.7 - T[0]);
  for (let i = 0; i < 8; i++) { const a = arrive + 0.17 + (i / 8) * (2 * PI - 0.34), b = arrive + 0.17 + ((i + 1) / 8) * (2 * PI - 0.34); arcBlock(s, LATERITE, COPING, T, 7.2, 8.15, a + (i ? 0.035 : 0), b - (i < 7 ? 0.035 : 0), foot + 10.8, foot + 12.4); }
  const head = [22.2, 33.7], end = [4.2, 16.7], tail = g(...end) + 0.15;
  block(s, LATERITE, end, head, 3.1, [min(tail, foot) - 1.5, foot - 1.5], [tail, foot + 10.8], PAVED);
  const run = hypot(head[0] - end[0], head[1] - end[1]), side = [(head[1] - end[1]) / run * 1.45, -(head[0] - end[0]) / run * 1.45], on = (t, k, up) => at([mix(end[0], head[0], t) + side[0] * k, mix(end[1], head[1], t) + side[1] * k], mix(tail, foot + 10.8, t) + up);
  for (const k of [-1, 1]) { for (const up of [0.5, 1]) rod(s, IRON, on(0.02, k, up), on(1, k, up), 0.05); for (let i = 0; i <= 14; i++) rod(s, IRON, on(0.02 + i * 0.07, k, 0), on(0.02 + i * 0.07, k, 1), 0.05); }

  // Two watchtowers inside the walls. The outline of the third is the one on the west wall that the map puts farther in.
  bastion(s, g, [32.1, -60.3], 4.9, 6.2, { guns: 5 }); bastion(s, g, [103.7, -130.9], 4.9, 5.4, { guns: 5 }); bastion(s, g, [-177.2, -27.7], 6.5, 5.6, { guns: 6 });
  // The old wall with a walk on top, from the observation tower to the watchtower south of it.
  const spine = walk([[31.6, 28.6], [32.1, -56]], 6);
  for (let i = 0; i + 1 < spine.length; i++) { const [p, q] = [spine[i].p, spine[i + 1].p], [a0, b0] = [g(...p), g(...q)]; block(s, LATERITE, p, q, 2.2, [a0 - 1.5, b0 - 1.5], [a0 + 2.2, b0 + 2.2], PAVED); }
  // The old store beside the ruins, with a stone roof.
  const store = [[2, -49.8], [2.7, -56.1], [20.5, -54], [19.8, -47.8]], su = max(...store.map((p) => g(...p))), ridge = [at([2.35, -52.95], su + 4.4), at([20.15, -50.9], su + 4.4)];
  s.skin(LATERITE, [flat(store, su - 2), flat(store, su + 2.6)], { cap: false });
  const [a, b, c, d] = flat(store, su + 2.6); s.quad(DARK, b, c, ridge[1], ridge[0]); s.quad(DARK, d, a, ridge[0], ridge[1]); s.tri(LATERITE, a, b, ridge[0]); s.tri(LATERITE, c, d, ridge[1]);
  // Low walls: the old palace's foundations and the rim of the stepwell.
  const ruin = [[-0.9, 11.1], [1.4, -28.8], [14.6, -28.1], [12.3, 11.8]], uv = (u, v) => [mix(mix(ruin[0][0], ruin[3][0], u), mix(ruin[1][0], ruin[2][0], u), v), mix(mix(ruin[0][1], ruin[3][1], u), mix(ruin[1][1], ruin[2][1], u), v)];
  const wallAt = (p, q, up) => block(s, DARK, p, q, 0.7, [g(...p) - 1, g(...q) - 1], [g(...p) + up, g(...q) + up], COPING);
  for (const u of [0.02, 0.5, 0.98]) for (let i = 0; i < 4; i++) wallAt(uv(u, i / 4), uv(u, (i + 1) / 4), 0.6);
  for (const v of [0, 0.2, 0.38, 0.62, 0.8, 1]) wallAt(uv(0.02, v), uv(0.98, v), 0.6);
  const well = [[-137.2, 28.1], [-137.1, 19], [-127.7, 19.2], [-127.8, 28.2]]; well.forEach((p, i) => wallAt(p, well[(i + 1) % 4], 0.8));
  return s;
}

/** The Sri Mukhyaprana Temple beside the way into Bekal Fort, as a simple shape: one story with a flat orange front that looks north, a porch, and four lattice windows. */
function mukhyaprana(spot) {
  const s = shape(), g = groundAt(spot), foot = g(0, 8.5), ORANGE = "paint #cb612e", DEEP = "paint #ae4d27", BAND = "paint #66718a", DARK_RED = "paint #4a1d18", GAP = "paint #2a1914", ROOF = "stone #7d7468";
  // The map's outline, counterclockwise. `front` runs along the front from west to east, and `out` is meters before it.
  const outline = [[-5.8, 8.5], [-6.3, -8.2], [5.6, -8.6], [5.8, -3.6], [6.1, 5.6], [6.2, 8.1]], front = (u, out = 0) => [-5.8 + u, 8.5 - u * 0.033 + out];
  const ring = (y) => outline.map((q) => at(q, foot + y)), bar = (m, u0, u1, out, wide, y0, y1) => block(s, m, front(u1, out), front(u0, out), wide, foot + y0, foot + y1, m);
  s.skin(ORANGE, [ring(-1.5), ring(4.2)], { cap: false }); s.skin(ROOF, [ring(4.2)]);
  bar(ORANGE, 0, 12, 0, 0.3, -1, 4.6);
  for (const [u0, u1, y] of [[0, 1.7, 5.2], [5, 7, 5.2], [5.4, 6.6, 5.5], [10.3, 12, 5.2]]) bar(ORANGE, u0, u1, 0, 0.3, 4.6, y);
  bar(BAND, 0, 12, 0.05, 0.3, -1, 0.45); bar(DEEP, 0, 12, 0.04, 0.3, 2.15, 2.35);
  for (const u of [0.2, 2.6, 9, 11.4]) bar(DEEP, u, u + 0.4, 0.06, 0.3, 0.45, 4.3);
  for (const u of [0.8, 3.2, 7.4, 9.6]) {
    bar(GAP, u, u + 1.5, 0.02, 0.3, 1.15, 2.05);
    for (let k = 1; k < 5; k++) bar(DEEP, u + k * 0.3 - 0.03, u + k * 0.3 + 0.03, 0.05, 0.3, 1.15, 2.05);
    for (const y of [1.4, 1.75]) bar(DEEP, u, u + 1.5, 0.045, 0.3, y - 0.03, y + 0.03);
  }
  bar(DARK_RED, 5.4, 6.6, 0.07, 0.3, -1, 2.15);
  bar(DEEP, 4.8, 7.2, 0.65, 1.3, 2.4, 2.75);
  for (const u of [4.95, 6.8]) bar(DEEP, u, u + 0.25, 1.1, 0.25, -1, 2.4);
  return s;
}

/** Chandragiri Fort: a ruin of laterite walls on the map's outline. Its gate is a gap between two high walls, open to the sky, where the map's path goes in. */
function chandragiri(spot) {
  const s = shape(), g = groundAt(spot), [a, b] = [[-123.4, -102.1], [-118.6, -111.9]], inward = [0.898, 0.44];
  curtain(s, g, [b, [-113, -123], [42, -113], [63, -99], [70, -24], [64, 26], [53, 108], [34, 122], [2, 115], [-23, 82], [-37, 54], [-108, -61], [-129, -91], a], 4.8, { thick: 3.4, slots: 0, walkway: 1.1, guard: 0.6 });
  // The two walls beside the way in.
  const foot = g(-121, -107);
  for (const [e, n] of [a, b]) block(s, LATERITE, [e, n], [e + inward[0] * 9, n + inward[1] * 9], 1.6, foot - 2, foot + 4.8);
  for (const [e, n, r] of [[-114, -124, 5], [-36, -119, 5], [54, -107, 6], [70, -24, 5], [61, 50, 5], [44, 116, 6.5], [-31, 68, 5], [-129, -91, 5]]) bastion(s, g, [e, n], r, 5.2, { guns: 1, parapet: 1.1, guard: 0.6 });
  return s;
}

const TILE = "slate #9a4a35", EDGE = "paint #4d211c", PLATE = "slate #7a675f", WOOD = "paint #54281c", CARVED = "stone #b08a4a", FIGURE = "stone #cbb489", BRASS = "gold #b58a3a";

/** Madhur Temple's main shrine: round at the back, straight at the sides, with three roofs one above the other. The round end looks west. */
function madhur(spot) {
  const s = shape(), g = groundAt(spot), foot = max(g(0, 0), g(12, 0)), turn = 0.12, c = cos(turn), d = sin(turn), n = 28;
  const put = ([e, m], y) => at([e * c - m * d, e * d + m * c], y);
  // A ring: around the round end, then along the straight side to `long` meters east of its middle.
  const plan = (r, long) => [...Array.from({ length: n + 1 }, (_, i) => { const a = PI / 2 + (i / n) * PI; return [r * cos(a), r * sin(a)]; }), [long / 2, -r], [long, -r], [long, 0], [long, r], [long / 2, r]];
  const ring = (r, long, y) => plan(r, long).map((q) => put(q, foot + y));
  // Plinth and lattice wall.
  s.skin("stone #6d5a4c", [ring(9.7, 13.6, -1.5), ring(9.7, 13.6, 0.35)]);
  s.skin(WOOD, [ring(8.8, 12.7, 0.35), ring(8.8, 12.7, 3.6)], { cap: false });
  // No photo shows the front, the flat end to the east, so it stays plain.
  const around = (r, long, step) => walk(plan(r, long), step, true);
  for (const { p } of around(8.8, 12.7, 1.15)) if (p[0] < 12.6) rod(s, EDGE, put(p, foot + 0.35), put(p, foot + 3.2), 0.2);
  for (const y of [1, 1.6, 2.2, 2.8]) s.skin(EDGE, [ring(8.8, 12.7, y), ring(8.88, 12.78, y), ring(8.88, 12.78, y + 0.1), ring(8.8, 12.7, y + 0.1)], { cap: false });
  // Each roof: a soffit, a carved edge, and the slope up to the wall of the next story.
  const roof = (m, r, long, y, r2, long2, y2) => {
    s.skin(EDGE, [ring(r2, long2, y + 0.35), ring(r - 0.05, long - 0.05, y - 0.22), ring(r, long, y - 0.22), ring(r, long, y)], { cap: false });
    if (y2) s.skin(m, [ring(r, long, y), ring(mix(r, r2, 0.5), mix(long, long2, 0.5), mix(y, y2, 0.48)), ring(r2, long2, y2)], { cap: false });
  };
  roof(TILE, 10.2, 14, 2.65, 6.5, 10.2, 5.6); roof(PLATE, 8, 11.4, 7, 4.1, 7.4, 10.1);
  // The walls between the roofs, with carved panels and slanting struts under the eaves.
  for (const [r, long, y0, y1, out] of [[6.5, 10.2, 5.5, 7.5, 1.25], [4.1, 7.4, 10, 11.4, 0.95]]) {
    s.skin(CARVED, [ring(r, long, y0), ring(r, long, y1)], { cap: false });
    around(r, long, 1.05).filter(({ p }) => p[0] < long - 0.1).forEach(({ p, right }, i) => {
      // The ring runs with its outside on the right.
      const o = (k, up) => put([p[0] + right[0] * k, p[1] + right[1] * k], foot + up);
      if (i % 2) rod(s, EDGE, o(0.05, y0 + 0.25), o(out, y1 - 0.45), 0.16); else { rod(s, FIGURE, o(0.08, y0 + 0.2), o(0.08, y1 - 0.5), 0.34); rod(s, FIGURE, o(0.14, y0 + 0.75), o(0.14, y0 + 1.05), 0.5); }
    });
  }
  // The top roof rises to a point over the round end and to a ridge along the straight part, which ends in a gable.
  const [r, y, up, long] = [5.2, 10.85, 15.5, 8.1], low = ring(r, long, y), top = put([0, 0], foot + up), end = put([long - 0.6, 0], foot + up);
  s.skin(EDGE, [ring(4.1, 7.4, y + 0.35), ring(r - 0.05, long - 0.05, y - 0.22), ring(r, long, y - 0.22), low], { cap: false });
  for (let i = 0; i < n; i++) s.tri(PLATE, low[i], low[i + 1], top);
  s.tri(PLATE, low[n], low[n + 1], top); s.quad(PLATE, low[n + 1], low[n + 2], end, top); s.quad(PLATE, low[n + 4], low[n + 5], top, end); s.tri(PLATE, low[n + 5], low[0], top);
  s.tri(WOOD, low[n + 2], low[n + 3], end); s.tri(WOOD, low[n + 3], low[n + 4], end);
  for (const e of [0, 3.6, 7.2]) for (const [r0, y0, r1, y1] of [[0.1, -0.1, 0.12, 0.2], [0.34, 0.2, 0.3, 0.5], [0.1, 0.5, 0.02, 1]]) {
    const small = (q, h) => Array.from({ length: 8 }, (_, i) => put([e + q * cos((i / 4) * PI), q * sin((i / 4) * PI)], foot + up + h));
    s.skin(BRASS, [small(r0, y0), small(r1, y1)], { base: true });
  }
  // The railing for the people who wait.
  const rail = around(10.6, 14.4, 2.1).map(({ p }) => p).filter(([e]) => e < 13);
  rail.forEach((p, i) => { rod(s, IRON_BLUE, put(p, foot - 0.6), put(p, foot + 1), 0.07); const q = rail[i + 1]; if (q && hypot(q[0] - p[0], q[1] - p[1]) < 3) for (const h of [0.4, 0.7, 1]) rod(s, IRON_BLUE, put(p, foot + h), put(q, foot + h), 0.05); });
  return s;
}

/** Malik Deenar Mosque as a simple shape: a long hall of two stories with tiled hip roofs, and a narrow raised story along its ridge. The front looks east. */
function malik(spot) {
  const s = shape(), g = groundAt(spot), foot = g(19, 0), turn = -0.245, c = cos(turn), d = sin(turn), WHITE = "paint #e6dcd6", RED = "slate #a3432f", GREEN = "paint #2f5a4a";
  const put = ([e, n], y) => at([e * c - n * d, e * d + n * c], foot + y), box = (w0, w1, h, y) => [[w0, -h], [w1, -h], [w1, h], [w0, h]].map((p) => put(p, y));
  const hip = (w0, w1, h, y, up, run = h) => {
    const q = box(w0, w1, h, y), a = put([w0 + run, 0], up), b = put([w1 - run, 0], up);
    s.quad(RED, q[0], q[1], b, a); s.quad(RED, q[2], q[3], a, b); s.tri(RED, q[1], q[2], b); s.tri(RED, q[3], q[0], a);
    s.skin(GREEN, [box(w0 + 0.9, w1 - 0.9, h - 0.9, y - 0.1), box(w0, w1, h, y - 0.2), q], { cap: false });
  };
  s.skin(WHITE, [box(-20.5, 20.5, 8, -1.5), box(-20.5, 20.5, 8, 4.4)], { cap: false });
  s.skin(GREEN, [box(-20.5, 20.5, 8, 2.75), box(-21.2, 23.6, 9.8, 2.75), box(-21.2, 23.6, 9.8, 2.95)], { cap: false });
  s.skin(RED, [box(-21.2, 23.6, 9.8, 2.95), box(-20.5, 20.5, 8, 4.3)], { cap: false });
  s.skin(WHITE, [box(-20.4, 20.4, 7.9, 4.2), box(-20.4, 20.4, 7.9, 7.3)], { cap: false });
  hip(-21.6, 21.6, 9.1, 7.4, 12);
  // The raised story at the front, with two roofs.
  s.skin(WHITE, [box(-13, 17.2, 2.9, 8.4), box(-13, 17.2, 2.9, 10.9)], { cap: false });
  s.skin(RED, [box(-13.6, 17.9, 3.6, 10.8), box(-13, 17, 2.7, 11.5)], { base: true });
  s.skin(WHITE, [box(-12.9, 16.9, 2.6, 11.4), box(-12.9, 16.9, 2.6, 12.7)], { cap: false });
  const e = box(-14, 17.9, 3.5, 12.6), a = put([-13.4, 0], 14.9), b = put([17.3, 0], 14.9); s.skin(GREEN, [box(-13, 17, 2.5, 12.55), e], { cap: false });
  s.quad(RED, e[0], e[1], b, a); s.quad(RED, e[2], e[3], a, b); s.tri(GREEN, e[1], e[2], b); s.tri(GREEN, e[3], e[0], a);
  // Doors and windows as plain dark panels, and the porch.
  for (const n of [-6, -3, 0, 3, 6]) s.quad(GREEN, put([20.45, n - 0.55], 4.7), put([20.45, n + 0.55], 4.7), put([20.45, n + 0.55], 6.7), put([20.45, n - 0.55], 6.7));
  for (let k = -18; k <= 17; k += 3.5) for (const side of [-1, 1]) { const q = [[k - 0.5 * side, 4.7], [k + 0.5 * side, 4.7], [k + 0.5 * side, 6.7], [k - 0.5 * side, 6.7]].map(([x, y]) => put([x, -7.95 * side], y)); s.quad(GREEN, ...q); }
  for (const n of [-9.2, -6, -2.2, 2.2, 6, 9.2]) rod(s, WHITE, put([23, n], -0.8), put([23, n], 2.8), 0.35);
  const P = [[23.6, -2.8], [26, -2.8], [26, 2.8], [23.6, 2.8]].map((p) => put(p, 2.7)), t0 = put([20.6, 0], 4.3), t1 = put([26, 0], 4.3);
  s.quad(RED, P[0], P[1], t1, t0); s.quad(RED, P[2], P[3], t0, t1); s.tri(GREEN, P[1], P[2], t1);
  for (const n of [-2.4, 2.4]) rod(s, WHITE, put([25.6, n], -0.8), put([25.6, n], 2.75), 0.35);
  return s;
}

// `ends` of a gate are meters east and north of the model's own spot, and its `height` counts from the ground in the gate.
const LANDMARKS = {
  "bekal-fort": {
    spot: [12.3925, 75.0333], draw: bekal, plain: true, name: "Bekal Fort", building: "r22860172", hollow: true, terrainFit: true,
    // The fort's own towers and gate house, which the map draws as separate buildings.
    // The arch in the front of the gate court.
    gates: [{ width: 3.6, height: 4.6, ends: [[-34.3, 196.6], [-35.5, 188.8]] }],
    replaces: ["w670422414", "w673319409", "w673319411", "w673319412", "w673319414", "w673319415", "w1429692498", "w1591314911", "w673319417"],
    notes: "The author's own model. Walls, bastions and towers stand where OpenStreetMap's outlines and paths are, and are compared with 62 openly licensed photos. On the sea side the outline on the map is the edge of the cliff, so the wall follows the path behind it, as two panoramas show. Heights are estimated from people in the photos: the walls about 5 to 6 m, the observation tower about 12 m. Photos show the south wall only from far away inside, so its shape there is an estimate.",
  },
  "mukhyaprana-temple": {
    spot: [12.393838, 75.03284], draw: mukhyaprana, name: "Sri Mukhyaprana Temple", building: "w673319416", terrainFit: true,
    notes: "A simple shape on purpose. The outline is OpenStreetMap's. The orange front with its porch and four windows is compared with three openly licensed photos, without its signs and ornaments. The height is estimated from the door, and the sides and the back are plain because no photo shows them.",
  },
  "chandragiri-fort": {
    spot: [12.4699, 75.0033], draw: chandragiri, plain: true, name: "Chandragiri Fort", building: "w799197980", hollow: true, terrainFit: true,
    notes: "The author's own model. The walls follow OpenStreetMap's outline of the ruin, and the gate is where its path goes in. The open gate, the paved walk and the low rounded parapets are compared with 16 openly licensed photos. The walls' height is estimated from the photos. The photos show a round bastion, but not where it stands, so the places of the eight bastions are estimates.",
  },
  "madhur-temple": {
    spot: MADHUR, draw: madhur, name: "Madhur Temple", building: "w269790754",
    notes: "The author's own model of the main shrine, compared with three openly licensed photos from 2018 or earlier. Sizes are measured from people in the photos: about 20 m wide and 16 m high. The map has no outline of the shrine, so its spot comes from the gap between the buildings around it. The photos show the round back, a long side and all three roofs. No photo shows the front, so it is plain. Written descriptions say that it looks east. Carvings are only hinted at.",
  },
  "malik-deenar-mosque": {
    spot: MALIK, draw: malik, name: "Malik Deenar Mosque", building: "w361383630",
    notes: "A simple shape on purpose, because the mosque was remodeled in recent years. It shows the old roofs, as in openly licensed photos from 2018 or earlier. The windows on the long sides are partly an estimate. The outline follows a building in Overture Maps, and heights are estimated from people in the photos.",
  },
};

for (const [id, { spot, draw, gates, plain, ...o }] of Object.entries(LANDMARKS)) {
  if (only.length && !only.includes(id)) continue;
  mkdirSync(out, { recursive: true });
  const file = join(out, `${id}.glb`);
  writeFileSync(file, glb(draw(spot)));
  const light = plain && join(out, `${id}-plain.glb`);
  if (light) { leaning = 0; writeFileSync(light, glb(draw(spot))); leaning = 1; }
  if (process.env.DRAW_ONLY) continue;
  const p = project(center), [x, y] = p.to({ lat: spot[0], lon: spot[1] }), place = ([e, n]) => { const { lat, lon } = p.from([x + e * 2, y + n * 2]); return [lat, lon].map((v) => round(v * 1e6) / 1e6); };
  // The site counts a gate's height from the ground at the model's own spot, and takes no less than 2 m.
  const g = groundAt(spot), high = ({ height, ends: [a, b] }) => max(2, round((max(g(...a), g(...b)) + height) * 10) / 10);
  await addLandmark(folder, file, { id, ...(light && { plain: light }), ...(gates && { gates: gates.map((v) => ({ ...v, height: high(v), ends: v.ends.map(place) })) }), at: spot, by: "rajivjc", source: "https://github.com/william-wei-zhu/opencities/blob/main/site/scripts/art/kasaragod.mjs", license: "MIT", ...o }, console.log);
}

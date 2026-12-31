// The Halifax Citadel (Fort George): its walls, the three ravelins in the ditch, the way in over the bridge, the Cavalier, the two magazines and the masts.
// Outlines follow OpenStreetMap, and every height is read from the national laser scan. Colors, roofs, verandas and most openings were compared with one photo from the air, taken from the east. Canada's register gives what the walls are made of.
//   node site/scripts/art/halifax-citadel.mjs places/ca/halifax
// Run halifax-ground.mjs first, and halifax-paths.mjs last, which paints the bare parade and the roads. The slopes, the ditch and the parade are the map's own finer ground, and this only draws what stands upright, with a strip of turf behind each wall.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CITADEL, drawWalls, finish, folder, fort, only, turned } from "./halifax-kit.mjs";
import { bow, masonry, sides } from "./masonry.mjs";

const { PI, cos, sin, hypot, max, min, round } = Math, k = masonry(), { s } = k;
const TURF = "paint #647b4c", GRANITE = "ashlar #9b9891", TRIM = "stone #b0a896", IRONSTONE = "stone #726b63", SLATE = "slate #55585c", WHITE = "paint #e6e2d8", DARK = "paint #2c2a28", GLASS = "glass #3f474b", WOOD = "paint #7d6a53", IRON = "metal #2f3133", PALE = "ashlar #b3ac9b", GRAVEL = "paint #a99c88", TIN = "lead #b7b2a4", BROWN = "slate #6d6063", BRICKY = "stone #6e6059", GREYROOF = "slate #7a746e";
const f = await fort("citadel"), { top, walls } = f, xyz = ([x, y], z) => [x, z, -y];
let small = 2;
if (!only) { const { hills } = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")); if (!hills.fine) throw new Error("Run halifax-ground.mjs first."); small = (2 * hills.half) / (hills.across - 1) / 8; }
drawWalls(k, f, small * 2.9, TURF, { parade: GRAVEL });

/** A side of its own from one spot to another, seen from its right: what masonry.mjs draws on. */
const side = (a, b) => sides([a, b, [(a[0] + b[0]) / 2 - (b[1] - a[1]), (a[1] + b[1]) / 2 + (b[0] - a[0])]])[0];
/** An arched opening on the face of a wall: stones around it, a dark field, and a door or a window with its bars. */
function arch(g, u, foot, w, tall, { door = false, stone = TRIM, deep = 0.05 } = {}) {
  const r = w / 2, spring = foot + tall - r, dot = (q, e, d) => { const [du, dy] = bow(r + e, r + e, q / 10); return g.at(u + du, spring + dy, d); };
  k.pane(DARK, g, u - r, u + r, foot, spring, deep);
  for (let q = 0; q < 10; q++) { s.tri(DARK, g.at(u, spring, deep), dot(q + 1, 0, deep), dot(q, 0, deep)); s.quad(stone, dot(q, 0, 0.16), dot(q + 1, 0, 0.16), dot(q + 1, 0.35, 0.16), dot(q, 0.35, 0.16)); s.quad(stone, dot(q, 0.35, 0.16), dot(q + 1, 0.35, 0.16), dot(q + 1, 0.35, 0), dot(q, 0.35, 0)); s.quad(stone, dot(q + 1, 0, 0.16), dot(q, 0, 0.16), dot(q, 0, 0), dot(q + 1, 0, 0)); }
  for (const e of [-1, 1]) k.block(stone, g, u + e * (r + 0.175) - 0.175, u + e * (r + 0.175) + 0.175, foot, spring, 0, 0.16);
  if (door) k.block(WOOD, g, u - r * 0.62, u + r * 0.62, foot, foot + 2.2, 0, 0.1);
  else { k.pane(GLASS, g, u - r * 0.6, u + r * 0.6, foot + 0.9, foot + 2.3, 0.08); for (const e of [-0.6, 0, 0.6]) k.block(WHITE, g, u + e * r - 0.05, u + e * r + 0.05, foot + 0.85, foot + 2.35, 0, 0.12); for (const y of [0.85, 1.6, 2.3]) k.block(WHITE, g, u - r * 0.62, u + r * 0.62, foot + y - 0.04, foot + y + 0.06, 0, 0.12); }
}

// ————— The casemates open to the parade through round arches in the granite wall. How many there are, and which are doors, is estimated.
const parade = walls.find((w) => w.name === "parade"), GATE = [43.9, 1.4];
for (const e of parade.edges) {
  if (e.long < 12) continue;
  // Along the northwest side the photo has pairs of narrow openings, and behind the Cavalier the wide arches.
  const narrow = min(e.a[0], e.b[0]) < -90 && max(e.a[1], e.b[1]) > 70;
  const g = side(e.a, e.b), n = Math.floor((e.long - 3) / parade.arches), step = (e.long - 3) / n;
  for (let i = 0; i < n; i++) {
    const u = -e.long / 2 + 1.5 + step * (i + 0.5), r = e.at(u / e.long + 0.5), p = g.at(u, 0, 0);
    if (r.top - r.foot < 4.6 || hypot(p[0] - GATE[0], -p[2] - GATE[1]) < 5) continue;
    if (narrow) for (const [d, door] of [[-1.05, i % 2 === 1], [1.05, false]]) arch(g, u + d, r.foot + (door ? 0 : 0.5), 1.15, door ? 2.6 : 2.1, { door });
    else arch(g, u, r.foot, 2.7, 3.5, { door: i % 3 === 1 });
  }
}

// ————— Small openings high in the escarp on both sides of the gate. The photo shows them about 7 m apart. Their size is estimated.
for (const e of walls.find((w) => w.name === "escarp").edges) {
  if (min(...[e.a, e.b].map((v) => hypot(v[0] - 57.2, v[1] - 2.4))) > 16) continue;
  const g = side(e.a, e.b), n = Math.floor(e.long / 7);
  for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 7, r = e.at(u / e.long + 0.5), p = g.at(u, 0, 0), y = r.foot + (r.top - r.foot) * 0.58; const far = hypot(p[0] - 57.2, -p[2] - 2.4); if (far > 5.5 && far < 62) k.block("paint #141414", g, u - 0.5, u + 0.5, y, y + 1.2, -0.1, 0.06); }
}

// ————— The way in from the town: a wooden bridge over the ditch, and the gate through the rampart.
{
  const a = [70.5, 3.75], b = [57.6, 2.45], l = hypot(b[0] - a[0], b[1] - a[1]), along = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], turn = (Math.atan2(along[1], along[0]) * 180) / PI, q = turned(turn, a), DECK = 64.8, W = 2.1, at = (u, v, z) => xyz(q([u, v]), z);
  const plank = (m, u0, u1, v0, v1, z0, z1) => s.skin(m, [z0, z1].map((z) => [at(u0, v0, z), at(u1, v0, z), at(u1, v1, z), at(u0, v1, z)]), { base: true });
  plank(WOOD, -1, l + 0.6, -W, W, DECK - 0.3, DECK);
  for (const v of [-W + 0.1, W - 0.1]) { for (const z of [0.55, 1.05]) s.bar(WOOD, at(-1, v, DECK + z), at(l, v, DECK + z), 0.1); for (let u = -1; u <= l; u += 2) s.bar(WOOD, at(u, v, DECK), at(u, v, DECK + 1.1), 0.14); for (const u of [3.6, 7.2, 10.4]) s.bar(WOOD, at(u, v * 0.85, 57.5), at(u, v * 0.85, DECK - 0.3), 0.32); }
  for (const u of [3.6, 7.2, 10.4]) s.bar(WOOD, at(u, -W, DECK - 0.45), at(u, W, DECK - 0.45), 0.3);
  // The gate in the escarp, and the same arch toward the parade.
  for (const [wall, near, foot] of [["escarp", [57.2, 2.4], DECK], ["parade", GATE, 64.4]]) {
    const w = walls.find((v) => v.name === wall), [e, t] = w.edges.map((v) => { const c = [v.b[0] - v.a[0], v.b[1] - v.a[1]], j = ((near[0] - v.a[0]) * c[0] + (near[1] - v.a[1]) * c[1]) / v.long ** 2, m = min(1, max(0, j)); return [v, m, hypot(near[0] - v.a[0] - c[0] * m, near[1] - v.a[1] - c[1] * m)]; }).sort((x, y) => x[2] - y[2])[0];
    const g = side(e.a, e.b), half = e.long / 2, u = min(half - 3, max(3 - half, (t - 0.5) * e.long));
    k.block(GRANITE, g, u - 3.4, u - 1.95, foot - 0.4, foot + 5.6, -0.4, 0.35); k.block(GRANITE, g, u + 1.95, u + 3.4, foot - 0.4, foot + 5.6, -0.4, 0.35); k.block(GRANITE, g, u - 3.4, u + 3.4, foot + 4.75, foot + 5.6, -0.4, 0.4); k.block(TRIM, g, u - 3.6, u + 3.6, foot + 5.6, foot + 5.95, -0.4, 0.6);
    arch(g, u, foot, 3.4, 4.2, { door: true });
  }
}

/** A plain block along its own directions, with rows of openings on each side: [side, row foot, width, height, pitch]. */
const box = (q, u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(q);
function openings(g, rows) {
  const holes = [];
  for (const [foot, w, tall, pitch, door = 0] of rows) { const n = max(1, Math.floor((g.long - 1.2) / pitch)); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * pitch, way = door && i % door === (door >> 1); holes.push({ u0: u - w / 2, u1: u + w / 2, y0: way ? foot - 0.75 : foot, y1: foot + tall, deep: 0.25, fill(h, d) { k.pane(way ? WOOD : GLASS, g, h.u0, h.u1, h.y0, h.y1, d); if (!way) { k.block(WHITE, g, u - 0.05, u + 0.05, h.y0, h.y1, d, d + 0.06); for (const z of [0, 0.5, 1]) { const y = h.y0 + (h.y1 - h.y0) * z; k.block(WHITE, g, h.u0, h.u1, max(h.y0, y - 0.05), min(h.y1, y + 0.05), d, d + 0.06); } } } }); } }
  return holes;
}
// ————— The Cavalier, the long barracks on the parade. Its pale hipped roof stands back from flat ends, and along the back it breaks into seven small gables. In front a veranda of two stories runs between two pavilions of pale stone. Walls, eaves, ridges, gables and chimneys are measured. The windows and posts are counted roughly from the photo.
{
  const q = turned(-36.5, [-28.5, -10]), FOOT = 66, EAVE = 75.7, HIGH = 77, RIDGE = 80.7, U0 = -32.8, U1 = 32.2, V0 = -10.6, V1 = 7.7, OUT = 11.1, at = (u, v, z) => xyz(q([u, v]), z), plan = box(q, U0, U1, V0, V1), DECK = "stone #8b8579";
  sides(plan).forEach((g, i) => { const L = g.long / 2, end = i % 2, rows = i === 0 ? [[71.6, 1.2, 1.8, 4.4]] : [[FOOT + 1, end ? 1 : 1.3, end ? 1.7 : 2, end ? 2.6 : 3.7, i === 2 ? 3 : 0], [71, end ? 1 : 1.3, end ? 1.7 : 2, end ? 2.6 : 3.7, i === 2 ? 4 : 0]]; k.wall(end ? IRONSTONE : GRANITE, g, -L, L, FOOT - 2, EAVE, 0, openings(g, rows)); k.mould(TRIM, g, -L - 0.2, L + 0.2, [[0, EAVE - 0.4], [0.22, EAVE - 0.2], [0.22, EAVE], [0, EAVE + 0.06]]); });
  k.lid(DECK, plan, EAVE);
  // The pavilions reach as far out as the veranda.
  for (const [u0, u1] of [[U0, -26.5], [25.5, U1]]) {
    const p = box(q, u0, u1, V1 - 0.1, OUT);
    sides(p).forEach((g, i) => { if (!i) return; const L = g.long / 2; k.wall(PALE, g, -L, L, FOOT - 2, EAVE, 0, openings(g, [[FOOT + 1.2, 1.1, 1.8, 4.4], [71, 1.1, 1.8, 4.4]])); k.mould(TRIM, g, -L - 0.2, L + 0.2, [[0, EAVE - 0.5], [0.25, EAVE - 0.25], [0.25, EAVE], [0, EAVE + 0.06]]); });
    k.lid(TIN, p, EAVE + 0.02);
  }
  // A low wall with a row of small windows carries the roof.
  const [R0, R1, B, F] = [-27, 25, -8.5, 7.6];
  sides(box(q, R0 + 0.3, R1 - 0.3, B + 0.2, F - 0.2)).forEach((g, i) => k.wall(TRIM, g, -g.long / 2, g.long / 2, EAVE, HIGH, 0, i === 2 ? openings(g, [[EAVE + 0.3, 1, 0.75, 3.4]]) : []));
  const [a, b, c, d, r0, r1] = [at(R0, B, HIGH), at(R1, B, HIGH), at(R1, F, HIGH), at(R0, F, HIGH), at(-20.5, -0.2, RIDGE), at(18.5, -0.2, RIDGE)], low = (p) => [p[0], HIGH - 0.2, p[2]];
  for (const [p, o] of [[a, b], [b, c], [c, d], [d, a]]) s.quad(TRIM, low(p), low(o), o, p);
  s.quad(TIN, a, b, r1, r0); s.quad(TIN, c, d, r0, r1); s.tri(TIN, b, c, r1); s.tri(TIN, d, a, r0); s.bar(TIN, r0, r1, 0.3, 0.2);
  for (const u of [-21, -14, -8, -1, 6, 12.5, 19.5]) { const T = 79.4, tip = at(u, B, T), deep = at(u, B + ((T - HIGH) * (B + 0.2)) / (HIGH - RIDGE), T), l = at(u - 2.9, B, HIGH), r = at(u + 2.9, B, HIGH); s.tri(TRIM, l, r, tip); s.tri(TIN, tip, r, deep); s.tri(TIN, l, tip, deep); }
  // A pair of chimneys on each flat end and one on the ridge.
  for (const [u, v, foot, z] of [[-26.6, -3.5, EAVE, 80.9], [-25.4, 4, EAVE, 80.6], [24.6, -3.5, EAVE, 80], [25, 3, EAVE, 80.1], [-0.6, -0.2, RIDGE - 1.2, 82]]) { const p = box(q, u - 0.65, u + 0.65, v - 1, v + 1); s.skin(IRONSTONE, [p.map((w) => xyz(w, foot)), p.map((w) => xyz(w, z))]); k.lid(TRIM, p, z); }
  const front = sides(box(q, -26.5, 25.5, V0, V1))[2], L = front.long / 2, WIDE = OUT - V1 - 0.15;
  for (const [deck, head] of [[FOOT + 0.25, 69.6], [70, 72.9]]) {
    k.block(WOOD, front, -L, L, deck - 0.22, deck, 0, WIDE);
    for (let i = 0; i <= 15; i++) { const u = -L + 0.15 + ((front.long - 0.3) * i) / 15; k.block(WHITE, front, u - 0.11, u + 0.11, deck, head, WIDE - 0.26, WIDE - 0.04); }
    k.block(WHITE, front, -L, L, head, head + 0.24, WIDE - 0.28, WIDE); if (deck > 69) for (const y of [0.45, 1]) k.block(WHITE, front, -L, L, deck + y, deck + y + 0.08, WIDE - 0.18, WIDE - 0.1);
  }
  s.quad(TIN, front.at(-L, 73.15, WIDE + 0.25), front.at(L, 73.15, WIDE + 0.25), front.at(L, 75, 0), front.at(-L, 75, 0));
  s.quad("lead #63655f", front.at(L, 73.12, WIDE + 0.25), front.at(-L, 73.12, WIDE + 0.25), front.at(-L, 74.97, 0), front.at(L, 74.97, 0));
}
/** A powder magazine: thick plain walls under a slate gable, whose ridge runs along `v`. */
function magazine(q, u0, u1, v0, v1, foot, eaves, ridge, mid, wall = IRONSTONE, roof = SLATE) {
  const plan = box(q, u0, u1, v0, v1), at = (u, v, z) => xyz(q([u, v]), z), e = 0.35;
  sides(plan).forEach((g, i) => k.wall(wall, g, -g.long / 2, g.long / 2, foot, eaves[i === 1 ? 1 : 0] - (i % 2 ? 0 : 0.2), 0, []));
  const lo = eaves[0], hi = eaves[1];
  for (const v of [v0, v1]) { const [a, b, c] = [at(u0, v, lo), at(u1, v, hi), at(mid, v, ridge)], [d, h] = [at(u0, v, foot), at(u1, v, foot)]; v === v0 ? (s.quad(wall, d, h, b, a), s.tri(wall, a, b, c)) : (s.quad(wall, h, d, a, b), s.tri(wall, b, a, c)); }
  const slope = (ue, ze, um, zm, out) => ze - ((zm - ze) / Math.abs(um - ue)) * out;
  const A = [u0 - e, slope(u0, lo, mid, ridge, e)], B = [u1 + e, slope(u1, hi, mid, ridge, e)];
  s.quad(roof, at(A[0], v1 + e, A[1] + 0.12), at(A[0], v0 - e, A[1] + 0.12), at(mid, v0 - e, ridge + 0.12), at(mid, v1 + e, ridge + 0.12));
  s.quad(roof, at(B[0], v0 - e, B[1] + 0.12), at(B[0], v1 + e, B[1] + 0.12), at(mid, v1 + e, ridge + 0.12), at(mid, v0 - e, ridge + 0.12));
  for (const v of [v0 - e, v1 + e]) for (const E of [A, B]) s.bar(TRIM, at(E[0], v, E[1]), at(mid, v, ridge), 0.2, 0.25);
}
magazine(turned(38, [-88.7, 8]), -10, 8.3, -9.5, 9.5, 64.5, [74, 72.6], 77.6, -0.4, BRICKY, BROWN);
// The South Magazine stands in the open inside its own low wall.
{
  const q = turned(53, [39.7, -90.5]); // its ridge runs along the first direction of the scan's box, so the plan is turned by a right angle
  magazine((p) => q([p[0], p[1]]), -5.6, 8.4, -10.8, 11.4, 66.5, [69.2, 69.2], 73.6, 1.4, IRONSTONE, GREYROOF);
  // Its yard: a wall toward the parade (OpenStreetMap's way 891089480) and the stones that hold the ground beside it. Heights are the scan's.
  for (const [a, b, z] of [[[55.2, -87.1], [35.4, -72.1], 69.4], [[35.4, -72.1], [23.1, -88.4], 72.9]]) {
    const l = hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * 0.35, ((b[0] - a[0]) / l) * 0.35], ring = [[a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]], [a[0] + n[0], a[1] + n[1]]], p = sides(ring);
    p.forEach((g) => k.wall(GRANITE, g, -g.long / 2, g.long / 2, 64, z - 0.25, 0, [])); s.skin("stone #a5977f", [ring.map((v) => xyz(v, z - 0.25)), ring.map((v) => xyz(v, z))]); k.lid("stone #a5977f", ring, z);
  }
}
// The guardhouses on the south and north ravelins: low gables, whose place, size and height are the scan's.
magazine(turned(-42 + 90, [94, -104]), -4, 4, -6.8, 6.8, 68.6, [71.1, 71.1], 72.7, 0, IRONSTONE, BROWN);
magazine(turned(-33 + 90, [-120.6, 57.1]), -4, 4, -6.6, 6.6, 68.6, [70.9, 70.9], 72.4, 0, IRONSTONE, GREYROOF);
// The hut on the rampart behind the Cavalier (OpenStreetMap's way 1464076494).
magazine(turned(-36.5 + 90, [-6.3, -54.7]), -1.6, 1.6, -3, 3, 71.8, [74.7, 74.7], 75.5, 0, IRONSTONE, GREYROOF);
// The signal hut behind the masts.
magazine(turned(45, [99.8, -62.3]), -2.6, 2.6, -3.4, 3.4, 72, [75.2, 75.2], 75.9, 0, WHITE, GREYROOF);

// ————— The masts on the ramparts, each with a yard, as in the photo. The scan sees the tallest reach 101 m above the sea.
for (const [x, y, z, yard] of [[101.3, -52.4, 101, 12], [90.8, -66.7, 90.2, 9], [37.4, -118.8, 83.7, 0]]) {
  const foot = top(x + 3, y + 3) - 1.5; k.turned(WHITE, x, y, [[0.24, foot], [0.2, (foot + z) / 2], [0.09, z]], 8);
  if (yard) { const a = 0.55, h = z - 7.5; s.bar(WHITE, [x - (cos(a) * yard) / 2, h, -(y - (sin(a) * yard) / 2)], [x + (cos(a) * yard) / 2, h, -(y + (sin(a) * yard) / 2)], 0.16); }
}
// ————— The cannons that OpenStreetMap marks on the ramparts, all drawn alike and pointing outward.
for (const [x, y] of [[-71.5, 81.2], [-53.3, 66.3], [-36.7, 51.7], [43.6, 50.6], [14.1, 43.3], [44.6, 26.8], [-120.2, 9.1], [51.1, -115.7], [108.3, -47.9], [59, -18]]) {
  let best; for (const e of walls[0].edges) { const t = ((x - e.a[0]) * (e.b[0] - e.a[0]) + (y - e.a[1]) * (e.b[1] - e.a[1])) / e.long ** 2; if (t < 0 || t > 1) continue; const d = hypot(x - e.a[0] - (e.b[0] - e.a[0]) * t, y - e.a[1] - (e.b[1] - e.a[1]) * t); if (!best || d < best[0]) best = [d, e.out]; }
  if (!best) continue;
  const [ox, oy] = best[1], z = top(x, y), p = (o, l, h) => [x + ox * o - oy * l, z + h, -(y + oy * o + ox * l)];
  s.bar(IRON, p(-1.3, 0, 1.05), p(1.7, 0, 1.2), 0.42); for (const l of [-0.42, 0.42]) s.bar(WOOD, p(-1.4, l, 0.35), p(0.7, l, 0.7), 0.18, 0.6);
}

await finish(k, CITADEL, {
  building: "r1241665", name: "Halifax Citadel", open: true, hollow: true, fences: ["w624411883", "w891089480"], replaces: ["w1464076494", "w82668521", "w133763668", "w133763669", "w82668541", "w82668505", "w82668563", "w82668517"],
  notes: `Star, ditch and ravelins follow OpenStreetMap, moved up to 1 m to fit the national laser scan, which gives all heights. Where the stones end under the turf is estimated, to match the 7.6 m of the west wall (historicplaces.ca, place 4411), a page that also names the ironstone, granite and arches. Colors, the Cavalier's roof, pavilions and veranda, the magazine's yard and the guardhouses were compared with one air photo (File:Citadel_hill.jpg on Wikimedia Commons). The number and size of openings, the bridge's posts and the yards on the masts are estimated. The gates can't be walked through.`,
});

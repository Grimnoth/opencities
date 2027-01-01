// Sights of Khao Sok National Park, in Thailand, as light 3D models: the Three Rocks, the dam, the raft houses of Nang Prai, the pier and the cave Pra Kay Petch.
// Outlines and places are from OpenStreetMap. Shapes, heights and colors are estimated from openly licensed photos on Wikimedia Commons, named in each file.
// Run after "npm run new", because the dam rests on the map's ground: node site/scripts/art/khao-sok.mjs GITHUB_USERNAME
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const by = process.argv[2], place = new URL("../../../places/th/khao-sok/", import.meta.url), out = new URL("buildings/", place);
if (!by) throw new Error("Give your GitHub username.");
const { cos, sin, PI } = Math, KY = 111320, wiki = (name) => `"${name}" on Wikimedia Commons`;

/** The same chance every time, so a new run changes nothing. */
const chance = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const { hills } = JSON.parse(readFileSync(new URL("scene.json", place))), { center } = JSON.parse(readFileSync(new URL("place.json", place)));
let sum = 0; const heights = hills.steps.map((s) => hills.low + (sum += s) / 10);
/** The map's ground at a place, in meters. */
function ground([lat, lon]) {
  const cell = (2 * hills.half) / (hills.across - 1), x = ((lon - center[1]) * KY * cos((center[0] * PI) / 180) + hills.half) / cell, y = (hills.half - (lat - center[0]) * KY) / cell, i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, f = (a, b) => heights[b * hills.across + a];
  return f(i, j) * (1 - u) * (1 - v) + f(i + 1, j) * u * (1 - v) + f(i, j + 1) * (1 - u) * v + f(i + 1, j + 1) * u * v;
}

/** A light model: corners in decimeters east, up and north of a spot, and faces by color. */
function model([lat, lon]) {
  const corners = [], faces = new Map(), kx = KY * cos((lat * PI) / 180), of = (color) => faces.get(color) ?? faces.set(color, []).get(color);
  const put = ([e, n], up) => corners.push([e, up, n].map((v) => Math.round(v * 10))) - 1;
  const m = {
    /** A place on the map in meters east and north. */
    spot: ([a, b]) => [(b - lon) * kx, (a - lat) * KY],
    /** Corners as [east, north, up], counterclockwise as seen from outside. */
    face(points, color) { const p = points.map(([e, n, up]) => put([e, n], up)), f = of(color); for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1]); },
    /** A solid between two rings, counterclockwise from above, with a flat top. */
    solid(low, a, high, b, color, top = color) { const f = of(color), p = low.map((q) => put(q, a)), t = high.map((q) => put(q, b)), n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(p[i], p[j], t[j], p[i], t[j], t[i]); } const g = of(top); for (let i = 1; i + 1 < n; i++) g.push(t[0], t[i], t[i + 1]); },
    circle: ([e, n], r, k = 12) => Array.from({ length: k }, (_, i) => [e + r * cos((i * 2 * PI) / k), n + r * sin((i * 2 * PI) / k)]),
    /** A box along a line, with its width to both sides. */
    along: ([x0, y0], [x1, y1], half) => { const l = Math.hypot(x1 - x0, y1 - y0), px = (-(y1 - y0) / l) * half, py = ((x1 - x0) / l) * half; return [[x0 - px, y0 - py], [x1 - px, y1 - py], [x1 + px, y1 + py], [x0 + px, y0 + py]]; },
    save(id, name, notes) {
      const models = new URL("../models/", out); mkdirSync(models, { recursive: true });
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], notes }) + "\n");
      console.log(name, corners.length, "corners");
    },
  };
  return m;
}


const STONE = ["#77736b", "#7f7a70", "#706c65", "#88826f"], LEAF = ["#4c6b34", "#557539", "#446230", "#5f7f41"], WOOD = "#8a5433", PLANK = "#a08d74", POST = "#6f675b";
const pick = (list, r) => list[Math.floor(r() * list.length)];
/** A bush or tree crown: a lump with six sides. */
const bush = (m, r, [e, n], up, size) => { const c = pick(LEAF, r), low = m.circle([e, n], size * 0.55, 6), mid = m.circle([e, n], size, 6), top = m.circle([e, n], size * 0.45, 6); m.solid(low, up - size * 0.7, mid, up, c); m.solid(mid, up, top, up + size * 0.75, c); };
/** A long-tail boat with a canopy, its bow at `to`. */
function boat(m, from, to, roof = "#3c4043") {
  const at = (t, off) => { const l = Math.hypot(to[0] - from[0], to[1] - from[1]), x = (to[0] - from[0]) / l, y = (to[1] - from[1]) / l; return [from[0] + x * t * l - y * off, from[1] + y * t * l + x * off]; }, hull = (w, k) => [at(0, -w * 0.6), at(0.65, -w), at(0.88, -w * 0.5), at(1 + k, 0), at(0.88, w * 0.5), at(0.65, w), at(0, w * 0.6)];
  m.solid(hull(0.55, -0.06), -0.2, hull(0.9, 0), 0.65, "#4a2f22", "#a9804f"); { const q = m.along(at(0.95, 0), at(1.04, 0), 0.12); m.solid(q, 0.5, q, 1.3, "#4a2f22"); }
  const r = m.along(at(0.2, 0), at(0.75, 0), 0.95); m.solid(r, 2.05, r, 2.15, roof); for (const t of [0.22, 0.47, 0.73]) for (const s of [-0.75, 0.75]) { const q = m.circle(at(t, s), 0.05, 4); m.solid(q, 0.6, q, 2.05, "#a8452f"); }
}
/** A hut with a gable roof: a middle, the way its ridge runs, its length and width. */
function hut(m, [e, n], turn, long, wide, base, walls, wall, roof, rise = 1.5) {
  const c = cos(turn), s = sin(turn), at = (u, v) => [e + u * c - v * s, n + u * s + v * c], box = (l, w) => [at(-l, -w), at(l, -w), at(l, w), at(-l, w)], b = box(long / 2, wide / 2), E = base + walls, [p, q, r, t] = box(long / 2 + 0.5, wide / 2 + 0.6), R0 = at(-long / 2 - 0.5, 0), R1 = at(long / 2 + 0.5, 0), top = E + rise, e0 = E - 0.25;
  m.solid(b, base, b, E, wall); for (const u of [-1, 1]) { const g = [at((u * long) / 2, -u * wide / 2), at((u * long) / 2, (u * wide) / 2), at((u * long) / 2, 0)]; m.face([[...g[0], E], [...g[1], E], [...g[2], E + rise * 0.8]], wall); }
  m.face([[...p, e0], [...q, e0], [...R1, top], [...R0, top]], roof); m.face([[...r, e0], [...t, e0], [...R0, top], [...R1, top]], roof); m.face([[...q, e0], [...p, e0], [...R0, top - 0.12], [...R1, top - 0.12]], POST); m.face([[...t, e0], [...r, e0], [...R1, top - 0.12], [...R0, top - 0.12]], POST);
  { const d = [at(long / 2 + 0.03, -0.45), at(long / 2 + 0.03, 0.45)]; m.face([[...d[0], base], [...d[1], base], [...d[1], base + 1.9], [...d[0], base + 1.9]], "#3a2a20"); }
}

// The Three Rocks: three limestone towers that stand free in the lake, in the gap between a cliff and the shore. The jagged rock to their left in the photos is the foot of that cliff, which the map lacks, so it isn't drawn.
{
  const m = model([8.997, 98.7089]), r = chance(11);
  const rock = ([e, n], wide, high, { bare = 0.45, tip = 0.3, lean = 0, sides = 12, rows = 10 } = {}) => {
    const lumps = Array.from({ length: sides }, () => 0.86 + r() * 0.3), ring = (k) => { const t = k / rows, w = (wide / 2) * (t < 0.1 ? 0.93 : t < 0.55 ? 1.04 - t * 0.2 : 0.93 - ((t - 0.55) / 0.45) ** 1.6 * (0.93 - tip)); return Array.from({ length: sides }, (_, i) => { const a = (i / sides) * 2 * PI, q = w * (lumps[i] + (r() - 0.5) * 0.2); return [e + lean * t * t + q * cos(a), n + q * sin(a) * 0.9, k ? high * t + (k === rows ? r() * 2.4 : (r() - 0.5) * 0.5) : -1.5]; }); };
    const streak = Array.from({ length: sides }, () => pick(STONE, r)), all = Array.from({ length: rows + 1 }, (_, k) => ring(k));
    for (let k = 0; k < rows; k++) for (let i = 0; i < sides; i++) { const j = (i + 1) % sides, green = r() < (k / rows - bare) * 1.7, c = k === 0 ? "#a89c86" : green ? pick(LEAF, r) : r() < 0.25 ? pick(STONE, r) : streak[i]; m.face([all[k][i], all[k][j], all[k + 1][j], all[k + 1][i]], c); }
    m.face(all[rows], pick(LEAF, r));
    // Bushes hold on to the ledges and the top.
    for (let k = 0; k < high * 1.5; k++) { const t = bare + r() * (1 - bare), row = all[Math.min(rows, Math.floor(t * rows))], q = row[Math.floor(r() * sides)]; bush(m, r, [q[0], q[1]], q[2], 0.7 + r() * 0.9); }
    for (let k = 0; k < 4; k++) bush(m, r, [e + lean + (r() - 0.5) * wide * tip, n + (r() - 0.5) * wide * tip], high + 0.6, 0.9 + r() * 0.8);
  };
  rock([0, 0], 10.5, 21, { bare: 0.5, tip: 0.16 }); rock([11.2, 6], 9, 16.5, { bare: 0.3, tip: 0.5 }); rock([20.6, 11.2], 12, 19.5, { bare: 0.45, tip: 0.45 });
  // A boat gives the size, as in the photo.
  boat(m, [16, -15], [7, -9]);
  m.save("n6157946746", "Three Rocks", `Drawn in code by site/scripts/art/khao-sok.mjs. The place is from OpenStreetMap, which has no outlines of the rocks. Their shapes, spacing and height of about 20 m are estimated from the boat beside them in ${wiki("Three Friends Mountain2.jpg")}, with the other photos in SOURCES.md. Three rocks stand free in the water. The jagged one to their left in that photo is the foot of a cliff that the map lacks, so it is not drawn.`);
}

// Rajjaprabha Dam: a bank of rock with a road along its crest.
{
  const A = [8.9724643, 98.8038206], B = [8.9736336, 98.8099216], AT = [8.9732, 98.80683], m = model(AT), r = chance(5), a = m.spot(A), b = m.spot(B), L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / L, y = (b[1] - a[1]) / L, zero = ground(AT), kx = KY * cos((AT[0] * PI) / 180);
  // `t` meters along the crest and `s` meters away from the lake.
  const at = (t, s) => [a[0] + x * t + y * s, a[1] + y * t - x * s], earth = (q) => ground([AT[0] + q[1] / KY, AT[1] + q[0] / kx]) - zero, CREST = 8, ROCK = ["#80776b", "#867c6f", "#7a7166", "#8d8375"], T0 = -24, T1 = L + 24, n = Math.round((T1 - T0) / 8), far = 205;
  const line = (s) => (s < 14 ? -1 + (CREST + 1) * (s / 14) : s <= 26 ? CREST : CREST - (s - 26) / 1.8), up = (t, s) => { const q = at(t, s); return [...q, Math.max(line(s), s <= 14 && s > 0 ? line(s) : earth(q) + 0.9)]; };
  const cuts = [0, 5, 10, 14, 26, ...Array.from({ length: 18 }, (_, i) => 26 + ((i + 1) * (far - 26)) / 18)];
  for (let i = 0; i < n; i++) { const t0 = T0 + ((T1 - T0) * i) / n, t1 = T0 + ((T1 - T0) * (i + 1)) / n; for (let j = 0; j + 1 < cuts.length; j++) { const [s0, s1] = [cuts[j], cuts[j + 1]]; if (s0 >= 26 && [[t0, s0], [t1, s0], [t0, s1], [t1, s1]].every(([t, s]) => earth(at(t, s)) > line(s) - 1)) continue; m.face([up(t0, s1), up(t1, s1), up(t1, s0), up(t0, s0)], s0 === 14 ? "#8f8e8a" : pick(ROCK, r)); } }
  // White lines, a railing and lamps along the road, and the guard's hut at its west end.
  const strip = (s, w, h, d, color) => { for (let i = 0; i < n; i++) { const t0 = T0 + ((T1 - T0) * i) / n, t1 = T0 + ((T1 - T0) * (i + 1)) / n, [p, q] = [up(t0, 20), up(t1, 20)], ring = [at(t0, s + w), at(t1, s + w), at(t1, s), at(t0, s)], z = Math.max(p[2], q[2]); m.solid(ring, z + d, ring, z + h, color); } };
  strip(16, 0.25, 0.08, 0, "#e6e3da"); strip(24, 0.25, 0.08, 0, "#e6e3da"); strip(14.4, 0.15, 0.85, 0.55, "#d5d3cc"); strip(25.4, 0.15, 0.85, 0.55, "#d5d3cc");
  for (let t = 12; t < L; t += 42) { const q = m.circle(at(t, 25), 0.13, 5), z = up(t, 20)[2]; m.solid(q, z, q, z + 8, "#a3a8aa"); const arm = m.along(at(t, 25), at(t, 22.6), 0.1); m.solid(arm, z + 7.9, arm, z + 8.1, "#a3a8aa"); }
  { const [e, h] = at(6, 16.5), z = up(6, 20)[2]; const q = m.circle([e, h], 1.5, 4); m.solid(q, z, q, z + 2.4, "#eceae3"); const w = m.circle([e, h], 2.2, 4), p = m.circle([e, h], 0.1, 4); m.solid(w, z + 2.4, p, z + 3.5, "#e2e0d8"); }
  m.save("w239587239", "Rajjaprabha Dam", `Drawn in code by site/scripts/art/khao-sok.mjs. The line of the crest is from OpenStreetMap, and its width of 12 m from the operator EGAT. How far it stands above the lake (8 m), the slopes, railings and lamps are estimated from ${wiki("Rachaprapha Dam - panoramio.jpg")} and ${wiki("Chiew-lan-Dam panorama.jpg")}. The side away from the lake is only partly visible there. It rests on the map's ground.`);
}

// The raft houses of Nang Prai: decks of planks on floats, with huts along them and boats beside them.
{
  const m = model([9.0071, 98.6959]), spine = [[9.0067, 98.69555], [9.00688, 98.69547], [9.00713, 98.69581], [9.00724, 98.69595], [9.00751, 98.69638]].map(m.spot), arms = [[[9.0072, 98.69578], [9.00741, 98.69565]], [[9.0073, 98.69595], [9.00747, 98.69585]]].map((l) => l.map(m.spot));
  const deck = (a, b, half) => { const q = m.along(a, b, half); m.solid(q, 0.1, q, 0.5, PLANK); const f = m.along(a, b, half * 0.8); m.solid(f, -0.3, f, 0.1, "#4f5a5e"); };
  for (let i = 0; i + 1 < spine.length; i++) deck(spine[i], spine[i + 1], 1.7); for (const [a, b] of arms) deck(a, b, 3.4);
  const CREAM = "#d6cda4", GREEN = "#3e9a82", THATCH = "#8d7b5d"; let k = 0;
  /** Huts beside a deck, their doors toward it. */
  const row = (a, b, side, step, first = 3) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l; for (let t = first; t < l - 2; t += step) { const off = side * 4.6, c = [a[0] + x * t - y * off, a[1] + y * t + x * off], f = m.along([a[0] + x * (t - 2.6) - y * off, a[1] + y * (t - 2.6) + x * off], [a[0] + x * (t + 2.6) - y * off, a[1] + y * (t + 2.6) + x * off], 3); m.solid(f, -0.2, f, 0.5, PLANK); hut(m, c, Math.atan2(-x * side, y * side), 4.4, 3.8, 0.5, 2.2, WOOD, [CREAM, THATCH, CREAM, GREEN, THATCH][k++ % 5], 1.5); } };
  row(spine[1], spine[2], -1, 6); row(spine[3], spine[4], -1, 6); row(spine[3], spine[4], 1, 6, 14); row(spine[1], spine[2], 1, 6, 3);
  for (const [a, b] of arms) for (const t of [0.35, 0.8]) hut(m, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], Math.atan2(b[1] - a[1], b[0] - a[0]), 5.5, 4.2, 0.5, 2.3, WOOD, t < 0.5 ? THATCH : GREEN, 1.7);
  const [p, q] = [spine[0], spine[4]]; boat(m, [p[0] + 4, p[1] - 8], [p[0] + 14, p[1] - 1]); boat(m, [q[0] + 5, q[1] - 14], [q[0] + 8, q[1] - 2], "#2f7f8c"); boat(m, [2, -24], [12, -17]);
  // Kayaks on the water.
  for (const [e, n, t] of [[-4, -16, 0.4], [-1, -18, 0.9], [22, 2, 1.6]]) { const z = [[-1.9, 0], [0, -0.4], [1.9, 0], [0, 0.4]].map(([u, v]) => [e + u * cos(t) - v * sin(t), n + u * sin(t) + v * cos(t)]); m.solid(z, -0.05, z, 0.3, "#e2b32c"); }
  m.save("w764014563", "Nang Prai Raft House", `Drawn in code by site/scripts/art/khao-sok.mjs. The decks follow the outline on OpenStreetMap. The number and places of the huts, boats and kayaks are made up, and their shapes, heights and colors are estimated from two photos taken here: ${wiki("Khao Phang, Ban Ta Khun District, Surat Thani 84230, Thailand - panoramio (20).jpg")} and the same series, number 22.`);
}

// The pier where the boats leave: walkways on the water, a green-roofed raft, thatched shelters and a line of long-tail boats.
{
  const AT = [8.9777, 98.8202], m = model(AT), l1 = [[8.9779185, 98.8201459], [8.9776093, 98.8204532]].map(m.spot), l2 = [[8.9778778, 98.8201864], [8.9775641, 98.8198257]].map(m.spot), l3 = [[8.976939, 98.8191062], [8.977001, 98.819225], [8.9773768, 98.8198551]].map(m.spot), l4 = [[8.9773396, 98.8197928], [8.977145, 98.8199274]].map(m.spot);
  const deck = (a, b, half, rail = true) => { const q = m.along(a, b, half); m.solid(q, 0.35, q, 0.75, PLANK); if (!rail) return; const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l; for (const s of [-half + 0.1, half - 0.1]) { const p = (t) => [a[0] + x * t - y * s, a[1] + y * t + x * s], bar = m.along(p(0), p(l), 0.05); m.solid(bar, 1.65, bar, 1.75, "#eceae4"); for (let t = 0; t <= l; t += 3) { const c = m.circle(p(t), 0.06, 4); m.solid(c, 0.75, c, 1.7, "#eceae4"); } } };
  deck(l1[0], l1[1], 1.6); deck(l2[0], l2[1], 1.5, false); deck(l3[0], l3[1], 1.4, false); deck(l3[1], l3[2], 1.4, false); deck(l4[0], l4[1], 1.6);
  const on = ([a, b], t, off) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l; return [a[0] + x * t - y * off, a[1] + y * t + x * off]; };
  // The raft with the green roof.
  { const a = on(l2, 14, 6), b = on(l2, 36, 6), q = m.along(a, b, 4.4); m.solid(q, 0.2, q, 0.75, PLANK); const e = m.along(a, b, 4.8), g = m.along(a, b, 1.2); m.solid(e, 3.4, g, 4.3, "#3e9a6e"); for (let t = 14; t <= 36; t += 5.5) for (const s of [2, 10]) { const c = m.circle(on(l2, t, s), 0.1, 5); m.solid(c, 0.75, c, 3.4, "#dcdcd6"); } }
  const COLORS = ["#3c4043", "#2f7f8c", "#3e9a6e", "#3c4043", "#b8503a", "#3c4043", "#c9a43a"];
  for (let i = 0; i < 7; i++) boat(m, on(l2, 6 + i * 6.4, -15), on(l2, 6 + i * 6.4, -2.2), COLORS[i]); for (let i = 0; i < 9; i++) boat(m, on([l3[1], l3[2]], 5 + i * 7.6, 15), on([l3[1], l3[2]], 5 + i * 7.6, 2.2), COLORS[(i * 3) % 7]);
  // Thatched shelters on the bank.
  for (const [t, off] of [[27, 5], [33, 7], [27, -5]]) { const c = on(l4, t, off), z = Math.max(0.2, ground([AT[0] + c[1] / KY, AT[1] + c[0] / (KY * cos((AT[0] * PI) / 180))]) - ground(AT)); const f = m.circle(c, 4.2, 4); m.solid(f, z - 1.5, f, z + 0.2, "#b3aa98"); hut(m, c, Math.atan2(l4[1][1] - l4[0][1], l4[1][0] - l4[0][0]), 6, 4.6, z + 0.2, 1.9, "#a37a4e", "#8d7b5d", 2.6); }
  m.save("w47808182", "Ratchaprapha Pier", `Drawn in code by site/scripts/art/khao-sok.mjs. The walkways are from OpenStreetMap. The green roof, the shelters, all heights and colors, and the number and places of the boats are estimated from ${wiki("Khao Phang, Ban Ta Khun District, Surat Thani 84230, Thailand - panoramio (15).jpg")}.`);
}

// The cave Pra Kay Petch: a wide mouth under a cliff, hung with stalactites.
{
  const AT = [8.9677, 98.7043], m = model(AT), r = chance(23), M = [48, 22], W = 26, N = 26, x = (i) => M[0] - W + (2 * W * i) / N, mouth = (u) => (Math.abs(u) < 12 ? 1.2 + 7.6 * Math.sqrt(1 - (u / 12) ** 2) : 0), rows = 7;
  const top = Array.from({ length: N + 1 }, (_, i) => 18 + 1.6 * sin(i * 0.55) + r() * 1.5 - (Math.abs(i / N - 0.5) * 2) ** 3 * 9), rough = Array.from({ length: N + 1 }, () => Array.from({ length: rows + 1 }, () => (r() - 0.5) * 1.9));
  const front = (i, k) => { const u = x(i) - M[0], h = mouth(u), t = k / rows, up = k ? h + (top[i] - h) * t : h ? h : -2; return [x(i), M[1] + (k ? rough[i][k] + 3.5 * t * t : -0.9) + (Math.abs(u) / W) ** 2 * 7, up]; };
  for (let i = 0; i < N; i++) for (let k = 0; k < rows; k++) { const hang = k > 3 && r() < 0.35 + k * 0.05; m.face([front(i, k), front(i + 1, k), front(i + 1, k + 1), front(i, k + 1)], hang ? pick(LEAF, r) : pick(["#a39a89", "#988f7e", "#aea491", "#8d8475"], r)); }
  // Back over the hill, and down both sides.
  for (let i = 0; i < N; i++) { const a = front(i, rows), b = front(i + 1, rows); m.face([a, b, [b[0], b[1] + 14, b[2] + 1], [a[0], a[1] + 14, a[2] + 1]], pick(LEAF, r)); m.face([[a[0], a[1] + 14, a[2] + 1], [b[0], b[1] + 14, b[2] + 1], [b[0], b[1] + 34, -2], [a[0], a[1] + 34, -2]], pick(LEAF, r)); }
  for (const [i, s] of [[0, 1], [N, -1]]) { const col = Array.from({ length: rows + 1 }, (_, k) => front(i, k)), a = col[rows], side = [...col, [a[0], a[1] + 14, a[2] + 1], [a[0], a[1] + 34, -2]]; const c = [a[0], M[1] + 14, 4]; for (let k = 0; k + 1 < side.length; k++) m.face(s > 0 ? [side[k], side[k + 1], c].reverse() : [side[k], side[k + 1], c], pick(STONE, r)); }
  // A bank of earth in front of the mouth.
  { const q = [[M[0] - 24, M[1] + 5], [M[0] - 19, M[1] - 9], [M[0] - 6, M[1] - 14], [M[0] + 8, M[1] - 15], [M[0] + 20, M[1] - 8], [M[0] + 24, M[1] + 5]]; m.solid(q.map(([a, b], i) => [a + (i < 3 ? -2 : 2), b - (i && i < 5 ? 3 : 0)]), -1, q, 0.45, "#94836a", "#a08f73"); }
  // Inside, darker toward the back.
  const DARK = ["#6d5c47", "#57483a", "#40352c", "#2b2420"], arch = (z) => Array.from({ length: 13 }, (_, i) => { const a = PI - (i / 12) * PI, k = 1 - z / 34; return [M[0] + 12 * k * cos(a), M[1] - 0.6 + z, (1.2 + 7.6 * sin(a)) * k]; });
  for (let j = 0; j < 4; j++) { const p = arch(j * 4.5), q = arch((j + 1) * 4.5); for (let i = 0; i < 12; i++) m.face([p[i], q[i], q[i + 1], p[i + 1]], DARK[j]); m.face([[...p[0].slice(0, 2), 0.3], [...p[12].slice(0, 2), 0.3], [...q[12].slice(0, 2), 0.3], [...q[0].slice(0, 2), 0.3]], j ? "#5a4a3a" : "#8b7a62"); for (const [a, b] of [[p[0], q[0]], [q[12], p[12]]]) m.face([[a[0], a[1], 0], a, b, [b[0], b[1], 0]].reverse(), DARK[j]); }
  m.face(arch(18).reverse(), "#1e1916"); { const w = [arch(18)[12], arch(18)[0]]; m.face([[...w[1].slice(0, 2), 0], [...w[0].slice(0, 2), 0], w[0], w[1]], "#1e1916"); const q = [[M[0] - 12.2, M[1] + 4], [M[0] + 12.2, M[1] + 4], [M[0] + 7, M[1] + 18.5], [M[0] - 7, M[1] + 18.5]]; m.solid(q, -0.5, q, 0.6, "#6b5a46"); }
  for (let i = 0; i < 34; i++) { const u = (r() - 0.5) * 21, z = r() * 7, h = mouth(u) * (1 - z / 34) + 0.3, long = 0.8 + r() * 2.6, c = [M[0] + u * (1 - z / 34), M[1] - 0.5 + z]; m.solid(m.circle(c, 0.04, 5), Math.max(1, h - long), m.circle(c, 0.28 + r() * 0.35, 5), h + 0.4, pick(["#a08a68", "#8a7455", "#b89f7a"], r)); }
  for (let i = 0; i < 16; i++) { const u = (r() - 0.5) * 34, q = [M[0] + u, M[1] - 3 - r() * 6], w = 0.7 + r() * 1.5, d = m.circle(q, w, 6); if (Math.abs(u) > 4) m.solid(d, -0.6, m.circle(q, w * 0.5, 6), w * 0.9, pick(STONE, r)); }
  for (let i = 0; i < 26; i++) { const k = Math.floor(r() * N), a = front(k, rows); bush(m, r, [a[0], a[1] + r() * 10], a[2] + 0.8, 1.2 + r() * 1.6); }
  // Steps with a railing up to the mouth.
  for (let i = 0; i < 5; i++) { const s = [[M[0] - 1.4, M[1] - 9 + i * 1.6], [M[0] + 1.4, M[1] - 9 + i * 1.6], [M[0] + 1.4, M[1] - 7.4 + i * 1.6], [M[0] - 1.4, M[1] - 7.4 + i * 1.6]]; m.solid(s, -1, s, 0.1 + i * 0.12, "#b1a896"); for (const e of [-1.4, 1.4]) { const c = m.circle([M[0] + e, M[1] - 8.2 + i * 1.6], 0.06, 4); m.solid(c, 0, c, 1.2 + i * 0.12, "#4a4d50"); } }
  m.save("n6351567030", "Pra Kay Petch Cave", `Drawn in code by site/scripts/art/khao-sok.mjs. The place is from OpenStreetMap, which has no outline of the cave. The mouth, the stalactites, the size and the direction it faces are estimated from ${wiki("Pra Kai Petch Cave 20240520.jpg")}, taken from inside, and the cliff above it from ${wiki("Pra Kai Petch Cave 20240520 (II).jpg")}.`);
}

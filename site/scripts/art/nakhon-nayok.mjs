// Landmarks of Nakhon Nayok as light 3D models: four old temple halls of families from Vientiane, the great wihan of Wat Udom Thani and the city pillar shrine.
// Outlines are from OpenStreetMap and Overture. The wihan and the shrine are modern or undated, so they are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/nakhon-nayok.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/nakhon-nayok/models/", import.meta.url);
if (!by) throw new Error("Give your GitHub username.");
mkdirSync(models, { recursive: true });
const { cos, sin, PI } = Math, deg = (d) => (d * PI) / 180;
const WHITE = "#eceae4", CREAM = "#ebe4cf", SHADE = "#d3d0c8", GOLD = "#cf9f2e", RED = "#98402f", STONE = "#a89a86", WORN = "#a9a69c", OLD = "#7d7b74", DARK = "#43342f", WOOD = "#5a3a30", BRICK = "#a26f55", TEAL = "#7f8f82";

/** A light model: corners in decimeters east, up and north of a spot, and faces by color. `zero` is the height that its own zero stands for. */
function model([lat, lon], zero = 0) {
  const corners = [], faces = new Map(), of = (color) => faces.get(color) ?? faces.set(color, []).get(color), put = ([e, n], up) => corners.push([e, up - zero, n].map((v) => Math.round(v * 10))) - 1;
  return {
    /** Corners as [east, north, up], counterclockwise as seen from outside. */
    face(points, color) { const p = points.map(([e, n, up]) => put([e, n], up)), f = of(color); for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1]); },
    /** A solid between two rings, counterclockwise from above, with a flat top. */
    solid(low, a, high, b, color, top = color) { const f = of(color), p = low.map((q) => put(q, a)), t = high.map((q) => put(q, b)), n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(p[i], p[j], t[j], p[i], t[j], t[i]); } const g = of(top); for (let i = 1; i + 1 < n; i++) g.push(t[0], t[i], t[i + 1]); },
    save(id, name, notes, more = {}) {
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/nakhon-nayok.mjs. ${notes}` }) + "\n");
      console.log(name, corners.length, "corners", Math.max(...corners.map((c) => c[1])) / 10, "m");
    },
  };
}
const ringOf = ([x, y], r, n, turn) => Array.from({ length: n }, (_, i) => { const a = turn + ((i + 0.5) * 2 * PI) / n; return [x + r * cos(a), y + r * sin(a)]; });
/** A tower with equal sides, from [height, radius, color] rings. Each color runs up to the next ring. */
const tower = (m, c, n, turn, rings) => { for (let i = 0; i + 1 < rings.length; i++) if (rings[i + 1][0] > rings[i][0]) m.solid(ringOf(c, rings[i][1], n, turn), rings[i][0], ringOf(c, rings[i + 1][1], n, turn), rings[i + 1][0], rings[i][2]); };

/** Things drawn along an axis: `u` runs along it, `v` to its left. */
function axis(m, c, turn) {
  const x = cos(turn), y = sin(turn), at = (u, v, z) => [c[0] + x * u - y * v, c[1] + y * u + x * v, z], flat = (u, v) => at(u, v).slice(0, 2);
  const rect = (u0, u1, v0, v1) => [flat(u0, v0), flat(u1, v0), flat(u1, v1), flat(u0, v1)];
  const a = {
    at, flat, turn, m,
    box: (u0, u1, v0, v1, low, high, color, top = color) => m.solid(rect(u0, u1, v0, v1), low, rect(u0, u1, v0, v1), high, color, top),
    /** A sloped skirt of roof with four sides, and a trimmed edge. `s` is how far it draws in. */
    skirt(u0, u1, v0, v1, low, high, s, tile, trim) { a.box(u0 - 0.12, u1 + 0.12, v0 - 0.12, v1 + 0.12, low - 0.4, low, trim); m.solid(rect(u0, u1, v0, v1), low, rect(u0 + s, u1 - s, v0 + s, v1 - s), high, tile); },
    /** A shape seen from the end, as [v, up] corners counterclockwise, pulled along the axis. */
    prism(shape, u0, u1, color, end = color) { const n = shape.length; for (let i = 0; i < n; i++) { const p = shape[i], q = shape[(i + 1) % n]; m.face([at(u1, ...p), at(u0, ...p), at(u0, ...q), at(u1, ...q)], color); } m.face(shape.map((p) => at(u1, ...p)), end); m.face(shape.map((p) => at(u0, ...p)).reverse(), end); },
    /** A plain gabled roof along the axis. */
    gable: (u0, u1, v, w, eave, ridge, tile, wall) => a.prism([[v - w, eave], [v + w, eave], [v, ridge]], u0, u1, tile, wall),
  };
  return a;
}
/** Broad steps going down from `u0` outward to `u1`, between the heights `low` and `high`. */
const steps = (a, u0, u1, w, low, high, color, n = 6) => { for (let i = 0; i < n; i++) { const u = u0 + ((u1 - u0) * (i + 1)) / n; a.box(Math.min(u0, u), Math.max(u0, u), -w, w, low - 1, high - ((high - low) * (i + 0.5)) / n, color); } };

/** One level of a tower with stepped corners, from the half width `w` at `z0` to `w1` at `z1`. */
const notched = (a, w, z0, z1, color, w1 = w) => { for (const [p, q] of [[1, 0.62], [0.82, 0.82], [0.62, 1]]) { const r = (k) => [a.flat(-k * p, -k * q), a.flat(k * p, -k * q), a.flat(k * p, k * q), a.flat(-k * p, k * q)]; a.m.solid(r(w), z0, r(w1), z1, color); } };

/** Boards along the two slopes at a gable's end, with a thin finial at the top. */
function boards(a, u, w, eave, ridge, color, tip = 1.2) {
  for (const s of [1, -1]) { const p = [[s * w, eave - 0.1], [s * w, eave + 0.3], [0, ridge + 0.35], [0, ridge - 0.1]]; a.prism(s > 0 ? p : p.reverse(), u - 0.12, u + 0.12, color); }
  if (tip) tower(a.m, a.flat(u, 0), 4, 0, [[ridge, 0.14, color], [ridge + tip * 0.6, 0.07, color], [ridge + tip, 0.02, color]]);
}
/** The two lower slopes beside a gabled roof, from [v, up] outside to [v, up] inside. */
const wings = (a, u, [v0, z0], [v1, z1], tile, end) => { for (const s of [1, -1]) { const p = [[s * v0, z0 - 0.2], [s * v0, z0], [s * v1, z1], [s * v1, z1 - 0.2]]; a.prism(s > 0 ? p : p.reverse(), -u, u, tile, end); } };
/** A small shrine for a boundary stone: a square house with a stepped, pointed top. */
const stone = (m, c, h, color, base = STONE) => tower(m, c, 4, 0, [[-0.5, h * 0.42, base], [h * 0.2, h * 0.34, color], [h * 0.52, h * 0.42, color], [h * 0.6, h * 0.3, color], [h * 0.74, h * 0.16, color], [h, 0.03, color]]);

// The old ordination hall of Wat Yai Thakkhinaram, around 1780, inside its low wall with an arched gate.
{
  const m = model([14.21106, 101.22616]), a = axis(m, [-4.5, -1], 0), T = "#6b5647", F = 1.2;
  a.box(-6.2, 6.2, -3.9, 3.9, -1, 0.7, WORN); a.box(-5.6, 5.6, -3.4, 3.4, 0.7, F, SHADE); steps(a, 6.2, 7.6, 1, 0, F, WORN, 4);
  a.box(-5.1, 2.4, -2.7, 2.7, F, 5.7, WHITE); a.prism([[-2.6, 5.7], [2.6, 5.7], [0, 9.6]], -5, 2.4, WHITE);
  // Red-framed windows with small pointed tops, and two doors behind the porch.
  for (const u of [-3.7, -1.5, 0.7]) for (const s of [1, -1]) { a.box(u - 0.55, u + 0.55, Math.min(s * 2.68, s * 2.86), Math.max(s * 2.68, s * 2.86), 1.7, 3.5, "#a8604a"); a.box(u - 0.32, u + 0.32, Math.min(s * 2.8, s * 2.9), Math.max(s * 2.8, s * 2.9), 2.1, 3.25, "#9a3527"); tower(m, a.flat(u, s * 2.74), 4, 0, [[3.5, 0.42, "#a8604a"], [4.15, 0.04, "#a8604a"]]); }
  for (const v of [1.3, -1.3]) { a.box(2.35, 2.5, v - 0.7, v + 0.7, F, 3.7, "#a8604a"); a.box(2.45, 2.55, v - 0.42, v + 0.42, F, 3.3, DARK); }
  // Four tapering columns with dark lotus capitals.
  for (const [v, z] of [[2.75, 4.5], [1.05, 5.7], [-1.05, 5.7], [-2.75, 4.5]]) tower(m, a.flat(4.7, v), 8, 0, [[F, 0.36, WHITE], [z - 0.7, 0.27, DARK], [z, 0.36, DARK]]);
  wings(a, 6.3, [3.95, 4.35], [2.35, 5.75], T, RED); a.box(4.4, 5, -2.9, 2.9, 5.5, 5.8, WOOD); a.prism([[-2.35, 5.7], [2.35, 5.7], [0, 9.6]], 4.6, 4.9, DARK);
  for (const s of [1, -1]) { const p = [[s * 2.75, 5.55], [s * 2.75, 5.8], [0, 10], [0, 9.7]]; a.prism(s > 0 ? p : p.reverse(), -6.3, 6.3, T, RED); }
  for (const u of [6.35, -6.35]) { boards(a, u, 2.75, 5.7, 9.85, TEAL, 1.5); for (const s of [1, -1]) { const p = [[s * 3.95, 4.2], [s * 3.95, 4.55], [s * 2.5, 5.85], [s * 2.5, 5.5]]; a.prism(s > 0 ? p : p.reverse(), u - 0.12, u + 0.12, TEAL); for (const [v, z] of [[3.95, 4.4], [2.75, 5.7]]) tower(m, a.flat(u, s * v), 4, 0, [[z, 0.16, TEAL], [z + 1, 0.03, TEAL]]); } }
  // The wall with its posts, a shrine at each corner and side, and the gate in front.
  const U0 = -9.6, U1 = 10, V = 6.7, post = (u, v) => a.box(u - 0.28, u + 0.28, v - 0.28, v + 0.28, -0.5, 1.6, WORN, OLD);
  for (const s of [1, -1]) { a.box(U0, U1, s * V - 0.16, s * V + 0.16, -0.5, 1.15, WORN, OLD); for (let i = 1; i < 8; i++) if (i !== 4) post(U0 + (i * (U1 - U0)) / 8, s * V); a.box(U1 - 0.16, U1 + 0.16, Math.min(s * 1.3, s * V), Math.max(s * 1.3, s * V), -0.5, 1.15, WORN, OLD); post(U1, s * 3.1); post(U1, s * 4.9); post(U0, s * 2.2); post(U0, s * 4.4); }
  a.box(U0 - 0.16, U0 + 0.16, -V, V, -0.5, 1.15, WORN, OLD);
  for (const [u, v] of [[U0, V], [U0, 0], [U0, -V], [0.2, V], [0.2, -V], [U1, V], [U1, -V]]) { a.box(u - 0.75, u + 0.75, v - 0.75, v + 0.75, -0.5, 1.5, WORN); const arc = Array.from({ length: 7 }, (_, i) => [v + 0.8 * cos((i * PI) / 6), 1.5 + 0.7 * sin((i * PI) / 6)]); a.prism(arc, u - 0.8, u + 0.8, OLD); tower(m, a.flat(u, v), 4, 0, [[2.1, 0.5, WORN], [2.6, 0.32, OLD], [3.1, 0.14, OLD], [3.7, 0.02, OLD]]); }
  for (const s of [1, -1]) a.box(U1 - 0.45, U1 + 0.45, Math.min(s * 0.75, s * 1.35), Math.max(s * 0.75, s * 1.35), -0.5, 2.1, WORN);
  for (let i = 0; i < 8; i++) { const p = (r, k) => [r * cos((k * PI) / 8), 2.1 + r * sin((k * PI) / 8)]; a.prism([p(0.75, i + 1), p(0.75, i), p(1.45, i), p(1.45, i + 1)], U1 - 0.5, U1 + 0.5, OLD, WORN); }
  tower(m, a.flat(U1, 0), 4, 0, [[3.4, 0.6, WORN], [4, 0.35, OLD], [4.7, 0.14, OLD], [5.5, 0.02, OLD]]);
  m.save("w1486089407", "Wat Yai Thakkhinaram", "The old ordination hall in the style of Vientiane. The temple was built in 1780 (B.E. 2323), and the hall was restored in 2003, according to Thai Wikipedia. The outline is from OpenStreetMap. The height of about 10 m to the ridge, the wall, the gate and the colors are estimated from \"Wat Yai Thakkhinaram (Wat Yai Laos) Nakhon Nayok 13.jpg\" and 15 on Wikimedia Commons.", { open: true });
}

// The old ordination hall of Wat Dong, around 1780, with walls from 1853.
{
  const m = model([14.2065, 101.22535]), a = axis(m, [3, -8.5], 0), T = "#a3573a", F = 0.7;
  a.box(-9.4, 9.4, -6, 6, -1, 0.15, "#b06a4c"); a.box(-7.3, 7.3, -4.5, 4.5, 0.15, F, SHADE); a.box(-7, 7, -4.2, 4.2, F, 4.5, WHITE); steps(a, 7.3, 8.5, 1.6, 0.15, F, "#b06a4c", 3);
  a.box(6.9, 7.08, -1.15, 1.15, F, 3.1, WOOD); a.box(7, 7.12, -0.8, 0.8, F, 2.95, DARK); for (const v of [2.9, -2.9]) a.box(6.95, 7.06, v - 0.18, v + 0.18, 2.3, 2.95, WOOD);
  for (const u of [-5, -2.5, 0, 2.5, 5]) for (const s of [1, -1]) a.box(u - 0.3, u + 0.3, Math.min(s * 4.15, s * 4.26), Math.max(s * 4.15, s * 4.26), 1.6, 3.1, DARK);
  a.skirt(-8.7, 8.7, -5.4, 5.4, 4.2, 5.3, 1.5, T, WOOD); wings(a, 7.9, [4.4, 5.3], [3, 6.8], T, WOOD);
  for (const s of [1, -1]) { const p = [[s * 3.35, 6.5], [s * 3.35, 6.75], [0, 10.8], [0, 10.5]]; a.prism(s > 0 ? p : p.reverse(), -7.9, 7.9, T, WOOD); }
  // Dark carved wood fills both gables.
  a.prism([[-4, 5.2], [4, 5.2], [3.1, 6.5], [0, 10.4], [-3.1, 6.5]], -7.2, 7.2, WOOD, WOOD);
  for (const u of [7.95, -7.95]) boards(a, u, 3.35, 6.6, 10.6, WOOD, 0);
  for (const [u, v] of [[9.6, 6.2], [10.4, 0], [9.6, -6.2], [0, 6.6], [0, -6.6], [-9.6, 6.2], [-10.4, 0], [-9.6, -6.2]]) stone(m, a.flat(u, v), 2.3, OLD, "#8d5a45");
  m.save("w1486089412", "Wat Dong", "The old ordination hall, now the wihan of three Buddha images. It began around 1780 (B.E. 2323) as an open hall, and its walls are from 1853 (B.E. 2396), according to phetchannews.com. Thai Wikipedia gives it 8.4 by 14 m. This spot, from an Overture Maps outline, was matched with the places and directions in open photos. The height of about 11 m and the colors are estimated from \"Nakhon Nayok - Wat Dong วัดดง นครนายก (Dec 2024) - img 05.jpg\" and 12 on Wikimedia Commons.", { source: "https://docs.overturemaps.org/attribution/" });
}

// The old ordination hall of Wat Pho Sai and the brick chedi in front of it, early 1800s style.
{
  const m = model([14.2107, 101.2327]), a = axis(m, [-8.5, -3.5], deg(-13)), T = "#575350", W = "#ddd5c4";
  a.box(-6.6, 6.6, -4.3, 4.3, -1, 0.2, "#b06a4c"); a.box(-5.7, 5.7, -3.5, 3.5, 0.2, 0.8, WORN); m.solid([a.flat(-5.6, -3.4), a.flat(5.6, -3.4), a.flat(5.6, 3.4), a.flat(-5.6, 3.4)], 0.8, [a.flat(-5.3, -3.1), a.flat(5.3, -3.1), a.flat(5.3, 3.1), a.flat(-5.3, 3.1)], 1.7, WORN); a.box(-5.2, 5.2, -3, 3, 1.7, 5.3, W);
  for (const v of [1.5, -1.5]) { a.box(5.15, 5.27, v - 0.5, v + 0.5, 1.7, 3.7, DARK); for (let i = 0; i < 6; i++) a.box(5.2, 7.6 - i * 0.4, v - 0.7, v + 0.7, 0, 0.28 * (i + 1), "#b5553c"); }
  for (const u of [-3, 0, 3]) for (const s of [1, -1]) a.box(u - 0.3, u + 0.3, Math.min(s * 2.95, s * 3.07), Math.max(s * 2.95, s * 3.07), 2.7, 4.1, DARK);
  a.skirt(-6.4, 6.4, -4.1, 4.1, 5.1, 6.5, 1.7, T, DARK); a.gable(-5.2, 5.2, 0, 2.7, 6.4, 9, T, WOOD);
  for (const [u, v] of [[6.3, 4], [6.3, -4], [-6.3, 4], [-6.3, -4], [0, 4.2], [0, -4.2]]) stone(m, a.flat(u, v), 1.7, "#99907f", BRICK);
  // The chedi, worn down to its brick, with a ring of small niches and a low wall.
  const c = axis(m, [14.5, -4], deg(-13)), B = "#8f6650", L = "#75594a";
  for (const s of [1, -1]) { c.box(-3.6, 3.6, s * 3.45 - 0.15, s * 3.45 + 0.15, -0.5, 0.75, BRICK); c.box(s * 3.45 - 0.15, s * 3.45 + 0.15, -3.6, 3.6, -0.5, 0.75, BRICK); for (const v of [-1.9, -1.1, 1.1, 1.9]) { c.box(s * 2 - 0.2, s * 2 + 0.2, v - 0.22, v + 0.22, 0.4, 1.35, L); c.box(v - 0.22, v + 0.22, s * 2 - 0.2, s * 2 + 0.2, 0.4, 1.35, L); } }
  c.box(-2.4, 2.4, -2.4, 2.4, -0.5, 0.45, B);
  for (const [w, z0, z1, w1, color] of [[1.7, 0.45, 1, 1.6, B], [1.35, 1, 1.6, 1.25, L], [1.4, 1.6, 1.8, 1.4, B], [1.05, 1.8, 2.5, 0.95, B], [1.1, 2.5, 2.7, 1.1, L], [0.75, 2.7, 3.4, 0.8, B], [0.6, 3.4, 4.5, 0.22, L]]) notched(c, w, z0, z1, color, w1);
  m.save("w1486089415", "Wat Pho Sai", "The old ordination hall and the brick chedi in front of it have the style of the early Rattanakosin period, from the 24th to the 25th Buddhist century (about 1757 to 1957; the temple is from 1757), according to the culture ministry's page, http://m-culture.in.th/album/186171/. The hall's spot is from an Overture Maps outline. The chedi's spot, the heights of about 9 m and 4.5 m and the colors are estimated from \"Nakhon Nayok - Wat Pho Sai วัดโพธิ์ไทร นครนายก (Dec 2024) - img 02.jpg\", 03 and 11 on Wikimedia Commons.", { source: "https://docs.overturemaps.org/attribution/" });
}

// The old ordination hall of Wat Kaeo Ta at Wat Udom Thani, around 1777: brick walls under a new roof on posts.
{
  const m = model([14.20935, 101.22559]), a = axis(m, [0.5, 0], deg(11)), T = "#7b3f3d", P = "#e8dfc6";
  a.box(-6.6, 6.6, -4.4, 4.4, -1, 0.25, WORN);
  const wall = (u0, u1, v0, v1, z) => { a.box(u0, u1, v0, v1, 0.25, 0.9, "#8f7f70"); a.box(u0, u1, v0, v1, 0.9, z, BRICK); };
  // The top of the walls is uneven, and the front is broken open.
  for (const s of [1, -1]) { const v0 = s > 0 ? 3.05 : -3.65; for (const [u0, u1, z] of [[-6, -2.9, 3.7], [-2.9, -2, 3.5], [-0.9, 1.6, 3.6], [2.7, 6, 3.75]]) wall(u0, u1, v0, v0 + 0.6, z); for (const [u0, u1] of [[-2, -0.9], [1.6, 2.7]]) { wall(u0, u1, v0, v0 + 0.6, 1.6); a.box(u0, u1, v0, v0 + 0.6, 2.9, 3.6, BRICK); for (const u of [u0 - 0.28, u1 + 0.28]) a.box(u - 0.26, u + 0.26, s * 3.7 - 0.04, s * 3.7 + 0.04, 1.6, 2.9, WHITE); } a.box(-5.6, -3.4, s * 3.68 - 0.04, s * 3.68 + 0.04, 1.3, 3.4, "#d5c8ab"); }
  wall(-6.05, -5.45, -3.65, 3.65, 4.3); wall(5.45, 6.05, 0.9, 3.65, 4.4); wall(5.45, 6.05, -3.65, -0.7, 4.6); for (const [v0, v1] of [[1.2, 3.3], [-3.3, -1.1]]) a.box(6.04, 6.1, v0, v1, 1.5, 4, "#d9cdb2");
  for (const u of [-6.6, 0, 6.6]) for (const s of [1, -1]) m.solid(ringOf(a.flat(u, s * 4.7), 0.62, 4, a.turn), -0.5, ringOf(a.flat(u, s * 4.7), 0.42, 4, a.turn), 3.6, P);
  a.skirt(-8, 8, -5.8, 5.8, 3.7, 4.7, 1.9, T, "#5e2c2b"); a.gable(-6.5, 6.5, 0, 4, 4.7, 8.2, T, P);
  stone(m, a.flat(0, 5.9), 1.6, "#aaa294", STONE);
  m.save("w1486089424", "Wat Udom Thani", "The old ordination hall of Wat Kaeo Ta. A sign on its wall says that it was built around 1777 (B.E. 2320) by Mae Kaeo Ta, who came from Vientiane, and others: \"Nakhon Nayok - Wat Udom Thani - วัดอุดมธานี จังหวัดนครนายก - ภาพ 18.jpg\" on Wikimedia Commons. The outline is from OpenStreetMap. The brick walls, the plain new roof on posts, the height of about 8 m and the colors are estimated from pictures 10 and 11 there. The painted panels are left plain.", { open: true });
}

// The great wihan of Wat Udom Thani, a simple shape. Please keep it plain.
{
  const m = model([14.20764, 101.22601]), T = "#8a3f33", Y = "#e6d58d", sides = [0, 1, 2, 3].map((i) => axis(m, [0, 0], deg(22) + (i * PI) / 2)), a = sides[0];
  a.box(-11.5, 11.5, -10.5, 10.5, -1, 3.2, Y, SHADE); steps(a, 11.5, 17, 2, 0, 3.2, WORN, 14); for (const s of [1, -1]) a.box(11.4, 17, s * 2.2 - 0.15, s * 2.2 + 0.15, 0, 1.2, Y);
  a.box(-5.2, 5.2, -5.2, 5.2, 3.2, 12, CREAM);
  for (const [i, s] of sides.entries()) { const L = i % 2 ? 7.6 : 8.6, R = i % 2 ? 16 : 17.3; s.box(4, L - 1.6, -3, 3, 3.2, 11, CREAM); if (i !== 2) s.box(L - 1.62, L - 1.5, -0.9, 0.9, 3.2, 6.4, DARK); for (const v of [2.9, -2.9]) s.box(L - 0.5, L, v - 0.25, v + 0.25, 3.2, 11, CREAM); s.gable(-0.5, L + 0.4, 0, 4, 11, R, T, RED); wings({ ...s, prism: (p, u0, u1, ...c) => s.prism(p, 3.6, u1, ...c) }, L + 0.2, [5.6, 9.4], [3.7, 11.4], T, RED); }
  a.box(-2.7, 2.7, -2.7, 2.7, 13, 18.4, CREAM); a.box(-3, 3, -3, 3, 18.4, 18.8, WHITE);
  tower(m, [0, 0], 14, 0, [[18.8, 2.2, GOLD], [19.6, 1.7, GOLD], [20.4, 1.6, GOLD], [22.2, 1.35, GOLD], [23, 0.8, GOLD], [23.6, 0.6, DARK], [26, 0.2, GOLD], [29, 0.03, GOLD]]);
  m.save("w1486089425", "Phra Wihan Luang", "A simple shape of the great wihan of Wat Udom Thani, because we found no year for the building. The outline is from OpenStreetMap. The height of about 29 m, the terrace, the roofs and the colors are estimated from \"พระวิหารหลวงฯ วัดอุดมธานี (พระอารามหลวง) Phra Wihan Luang, Wat Udom Thani (2024) - img 12.jpg\" on Wikimedia Commons, without its ornament and statues.");
}

// The city pillar shrine, a simple shape. Please keep it plain.
{
  const m = model([14.20242, 101.21551]), sides = [0, 1, 2, 3].map((i) => axis(m, [0, 0], (i * PI) / 2)), a = sides[0], T = "#8d4038", E = "#b3342e";
  const cut = (r, k) => [[r, -k], [r, k], [k, r], [-k, r], [-r, k], [-r, -k], [-k, -r], [k, -r]].map(([u, v]) => a.flat(u, v));
  m.solid(cut(4.4, 3), -1, cut(4.2, 2.9), 1.5, WHITE, SHADE); m.solid(cut(3.8, 2.6), 1.5, cut(3.5, 2.4), 5.4, WHITE);
  for (const s of sides) { steps(s, 4.2, 6.9, 1.3, 0, 1.5, SHADE, 7); for (const v of [1.5, -1.5]) s.box(4.1, 6.9, v - 0.15, v + 0.15, -0.5, 1, WHITE); s.box(3.5, 3.86, -0.85, 0.85, 1.5, 4.2, GOLD); s.box(3.6, 3.9, -0.6, 0.6, 1.5, 3.95, DARK); s.gable(0, 3.1, 0, 2.3, 6.7, 9.6, T, E); }
  m.solid(cut(4.9, 3.2), 5.1, cut(4.9, 3.2), 5.4, E); m.solid(cut(4.9, 3.2), 5.4, cut(3, 2.1), 6.7, T); a.box(-2.2, 2.2, -2.2, 2.2, 6.5, 8.6, CREAM);
  for (const [w, z0, z1, w1] of [[1.6, 8.4, 9.6, 1.4], [1.3, 9.6, 11.4, 1.1], [1, 11.4, 13.2, 0.75], [0.7, 13.2, 14.6, 0.3]]) notched(a, w, z0, z1, "#d9c48a", w1);
  tower(m, [0, 0], 6, 0, [[14.6, 0.14, GOLD], [16, 0.02, GOLD]]);
  m.save("w1312834293", "Nakhon Nayok City Pillar Shrine", "A simple shape, because the shrine was built anew here after about 1910 and we found no year for it. The outline is from OpenStreetMap. The height of about 16 m, the four stairs and the colors are estimated from \"Nakhon Nayok City Pillar Shrine ศาลหลักเมืองนครนายก (2024) - ภาพ 03.jpg\" on Wikimedia Commons, without its carving and animal figures.");
}

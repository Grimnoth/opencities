// Landmarks of Narathiwat as light 3D models: the provincial mosque, the clock tower, the Kow Leng Jee shrine, the city museum and the Jatukam Ramathep hall.
// None of these buildings has a source for a date before 1940, so all are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/narathiwat.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/narathiwat/models/", import.meta.url);
if (!by) throw new Error("Give your GitHub username.");
mkdirSync(models, { recursive: true });
const { cos, sin, PI } = Math, deg = (d) => (d * PI) / 180;
const WHITE = "#eceae4", SHADE = "#d3d0c8", GOLD = "#cf9f2e", DARK = "#43342f";

/** A light model: corners in decimeters east, up and north of a spot, and faces by color. `zero` is the height that its own zero stands for. */
function model([lat, lon], zero = 0) {
  const corners = [], faces = new Map(), of = (color) => faces.get(color) ?? faces.set(color, []).get(color), put = ([e, n], up) => corners.push([e, up - zero, n].map((v) => Math.round(v * 10))) - 1;
  return {
    /** Corners as [east, north, up], counterclockwise as seen from outside. */
    face(points, color) { const p = points.map(([e, n, up]) => put([e, n], up)), f = of(color); for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1]); },
    /** A solid between two rings, counterclockwise from above, with a flat top. */
    solid(low, a, high, b, color, top = color) { const f = of(color), p = low.map((q) => put(q, a)), t = high.map((q) => put(q, b)), n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(p[i], p[j], t[j], p[i], t[j], t[i]); } const g = of(top); for (let i = 1; i + 1 < n; i++) g.push(t[0], t[i], t[i + 1]); },
    save(id, name, notes, more = {}) {
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [...(color.includes(" ") ? color.split(" ") : [color, "plain"]), ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/narathiwat.mjs. ${notes}` }) + "\n");
      console.log(name, corners.length, "corners", Math.max(...corners.map((c) => c[1])) / 10, "m");
    },
  };
}
const ringOf = ([x, y], r, n, turn) => Array.from({ length: n }, (_, i) => { const a = turn + ((i + 0.5) * 2 * PI) / n; return [x + r * cos(a), y + r * sin(a)]; });
/** A tower with equal sides, from [height, radius, color] rings. Each color runs up to the next ring. */
const tower = (m, c, n, turn, rings) => { for (let i = 0; i + 1 < rings.length; i++) if (rings[i + 1][0] > rings[i][0]) m.solid(ringOf(c, rings[i][1], n, turn), rings[i][0], ringOf(c, rings[i + 1][1], n, turn), rings[i + 1][0], rings[i][2], rings[i + 1][2] ?? rings[i][2]); };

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

/** The outline of an opening with a pointed arch, as [v, up] corners counterclockwise. */
const pointed = (v, w, low, spring, top, n = 5) => { const side = Array.from({ length: n + 1 }, (_, i) => { const t = (i * PI) / 3 / n; return [2 * w * cos(t) - w, spring + ((top - spring) * sin(t)) / sin(PI / 3)]; }); return [[v - w, low], [v + w, low], ...side.map(([x, z]) => [v + x, z]), ...side.slice(0, -1).reverse().map(([x, z]) => [v - x, z])]; };
/** A flat shape on a wall that faces along `u`. */
const panel = (a, u, shape, color) => a.m.face(shape.map((p) => a.at(u, ...p)), color);
// Narathiwat Provincial Mosque, from 1981. A simple shape, please keep it plain.
{
  const m = model([6.443758, 101.821831]), t = deg(-20.3), a = axis(m, [0, 0], t), U = 19.4, V = 13.4, F = 4.6, G = 10.4, R = 16.6, P = "#8c6350", K = "#4a4f55", E = "#c3d8cf", T = "#b9bdb6";
  // An open ground floor, two floors behind columns, and a wide flat roof that rises over the middle of each side.
  a.box(-U + 2.5, U - 2.5, -V + 2.5, V - 2.5, -2, F, "#7b7873"); a.box(-U, U, -V, V, F - 0.6, F, WHITE, T); a.box(-U + 1.6, U - 1.6, -V + 1.6, V - 1.6, F, R, "#8f9597"); a.box(-U + 0.3, U - 0.3, -V + 0.3, V - 0.3, G - 0.5, G + 0.3, WHITE);
  a.box(-U - 2.6, U + 2.6, -V - 2.6, V + 2.6, R, R + 1.5, E, T);
  for (const [b, u, w, k, c] of [[a, U, V, 2, 3.9], [axis(m, [0, 0], t + PI), U, V, 2, 3.9], [axis(m, [0, 0], t + PI / 2), V, U, 3, 4.4], [axis(m, [0, 0], t - PI / 2), V, U, 3, 4.4]]) {
    const s = (w - c) / k; b.box(u - 6, u + 3.4, -c - 1.8, c + 1.8, R + 0.5, R + 2.3, E, T);
    for (const q of [-1, 1]) for (let i = 0; i <= k; i++) { const v = q * Math.min(w - 0.35, c + s * i); b.box(u - 0.7, u, v - 0.32, v + 0.32, -2, R, WHITE); if (i < k) { const o = q * (c + s * (i + 0.5)); for (const z of [F, G]) panel(b, u - 1.45, [[o - s * 0.34, z + 1], [o + s * 0.34, z + 1], [o + s * 0.34, z + 4.6], [o - s * 0.34, z + 4.6]], K); } }
    // A plain brown block on each side of a tall opening.
    for (const q of [-1, 1]) b.box(u - 1, u - 0.4, Math.min(q * 1.7, q * (c - 0.35)), Math.max(q * 1.7, q * (c - 0.35)), F, R - 1.6, P); panel(b, u - 1.4, [[-1.3, F + 0.6], [1.3, F + 0.6], [1.3, R - 2], [-1.3, R - 2]], K);
  }
  const z = R + 1.5; tower(m, [0, 0], 20, 0, [[z - 0.1, 4.7, E], [z + 0.7, 4.7, E], [z + 0.7, 4.3, "#e6dfd0"], [z + 1.9, 4.5, "#e6dfd0"], [z + 3.2, 3.8, "#e6dfd0"], [z + 4.4, 2.3, "#e6dfd0"], [z + 5.2, 0.8, "#e6dfd0"], [z + 5.9, 0.12, WHITE], [z + 7.4, 0.05, WHITE]]);
  // The square minaret with balconies up two of its sides, a round gallery and an onion dome, joined to the hall by a bridge.
  const c = a.flat(-2, 21.6), b = axis(m, c, t), q = "#dfe3dc"; b.box(-2.1, 2.1, -2.1, 2.1, -2, 35, E); a.box(-3.4, -0.6, V, 19.8, R - 1.4, R - 0.2, WHITE, T); a.box(-3.4, -0.6, V, 19.8, G - 0.4, G + 0.2, WHITE, T);
  for (let i = 0; i < 4; i++) { const f = axis(m, c, t + (i * PI) / 2); if (i % 2) for (let j = 0; j < 9; j++) f.box(2, 3.6, -1.7, 1.7, 6.6 + 3.2 * j, 7.9 + 3.2 * j, q); else for (let j = 0; j < 4; j++) f.box(2, 2.25, -0.75, 0.75, 3.4 + 7.8 * j, 10.4 + 7.8 * j, P); }
  tower(m, c, 12, t, [[33.6, 2.6, q], [35, 4.3, q], [36.6, 4.3, P], [36.7, 4.3, q], [36.7, 2.5, q], [38, 2.5, q], [38, 2.1, "#e6dfd0"], [39, 2.9, "#e6dfd0"], [40, 2.9, "#e6dfd0"], [41, 2.1, "#e6dfd0"], [41.8, 0.8, "#e6dfd0"], [42.6, 0.08, WHITE], [43.4, 0.04, WHITE]]);
  m.save("w173564010", "Narathiwat Provincial Mosque", "A simple shape, because the mosque is from 1981. The outline is from OpenStreetMap, and the three floors from https://www.thailandpostmart.com/news/556. The brown walls, the minaret, the colors and the heights, about 25 m for the dome and 43 m for the minaret, are estimated from the photo at https://www.naracity.go.th/travel_top/detail/47/data.html, against the mapped width. That the front looks away from the direction of prayer, and where the minaret stands, are guesses. The arches, the patterns and the writing are left out.");
}

// Narathiwat Clock Tower. No source says how old it is, so please keep it plain.
{
  const m = model([6.43156, 101.82277]), t = deg(6), B = "#a5713f", W = "#eeece6", K = "#2b2a2d", O = "#c98f4a", sq = (r) => r * Math.SQRT2;
  tower(m, [0, 0], 16, 0, [[-1, 4.5, "#c9473d"], [0.3, 4.5, "#c9473d"], [0.3, 4.25, "#55713e"], [0.7, 4, "#55713e"]]);
  tower(m, [0, 0], 4, t, [[0.5, sq(1.95), B], [4, sq(1.7), B], [4, sq(1.9), W], [4.3, sq(1.9), W]]);
  const eight = (r, k) => [[r, -k], [r, k], [k, r], [-k, r], [-r, k], [-r, -k], [-k, -r], [k, -r]].map(([x, y]) => [x * cos(t) - y * sin(t), x * sin(t) + y * cos(t)]);
  m.solid(eight(2.1, 1.2), 4.3, eight(2.9, 1.7), 4.7, O); m.solid(eight(2.9, 1.7), 4.7, eight(2.9, 1.7), 7.9, O);
  tower(m, [0, 0], 4, t, [[7.9, sq(1.6), B], [10, sq(1.5), B], [10, sq(1.7), B], [10.3, sq(1.7), B], [10.3, sq(1.45), B], [13, sq(1.4), B], [13, sq(1.55), W], [13.2, sq(1.55), W], [13.2, sq(1.15), W], [15.3, sq(1.1), W], [15.3, sq(1.75), W], [15.55, sq(1.75), W], [15.55, sq(1.75), "#8b8f86"], [16.7, 0.1, "#8b8f86"]]);
  for (let i = 0; i < 4; i++) {
    const b = axis(m, [0, 0], t + (i * PI) / 2);
    b.box(1.6, 2.02, -0.62, 0.62, 0.5, 3.7, W); b.box(1.4, 1.7, -0.55, 0.55, 8.2, 9.7, W); panel(b, 3.02, [[-1.5, 4.95], [1.5, 4.95], [1.5, 7.65], [-1.5, 7.65]], "#3b3f46");
    panel(b, 1.56, Array.from({ length: 16 }, (_, j) => [1.02 * cos((j * PI) / 8), 11.7 + 1.02 * sin((j * PI) / 8)]), K); panel(b, 1.66, Array.from({ length: 16 }, (_, j) => [0.9 * cos((j * PI) / 8), 11.7 + 0.9 * sin((j * PI) / 8)]), "#fbfaf6"); b.box(1.6, 1.78, -0.05, 0.05, 11.7, 12.4, K); b.box(1.6, 1.78, -0.05, 0.5, 11.65, 11.75, K);
    panel(b, 1.26, pointed(0, 0.6, 13.4, 14.3, 15), K);
  }
  m.save("n1843468592", "Narathiwat Clock Tower", "A simple shape, because no source says how old the tower is. The spot is from OpenStreetMap. The brick shaft, the box of screens, the clock faces, the colors and the height of about 16 m are estimated from the photos at https://thestandard.co/unseen-narathiwat-ep1/ and http://shutterexplorer.com/2018/03/29/narathiwat-southern-smile-travel/, against the traffic circle on the map. The pictures and seals on the screens are left out.");
}

// Kow Leng Jee Shrine, rebuilt from 1954. A simple shape, please keep it plain.
{
  const m = model([6.42535, 101.82061]), t = deg(26), R = "#b3322c", D = "#4d6a66", K = "#2f2624", Y = "#e2c463", P = "#c0605a", F = "#a65a4c", G = "#5f7d63";
  const a = axis(m, [0, 0], t), r = [-9.8, 5.3], c = -1.1, w = 5.6;
  a.box(r[0], r[1] + 1.6, c - w, c + w, -1.5, 0.35, F);
  // The middle hall with three doors behind two posts, and its tiled roof.
  a.box(r[0], r[1] - 1.6, c - w, c + w, 0.3, 5.2, R); for (const s of [-1, 1]) a.box(r[1] - 1.7, r[1], Math.min(c + s * w, c + s * (w - 0.55)), Math.max(c + s * w, c + s * (w - 0.55)), 0.3, 5.2, R); a.box(r[1] - 1.7, r[1], c - w, c + w, 4.2, 5.2, R);
  for (const v of [-3.4, 0, 3.4]) panel(a, r[1] - 1.48, [[c + v - 0.85, 0.4], [c + v + 0.85, 0.4], [c + v + 0.85, 3.1], [c + v - 0.85, 3.1]], K); for (const v of [-1.7, 1.7]) { a.box(r[1] - 0.5, r[1] - 0.1, c + v - 0.2, c + v + 0.2, 0.3, 4.3, Y); panel(a, r[1] - 1.48, [[c + v - 0.5, 1], [c + v + 0.5, 1], [c + v + 0.5, 3], [c + v - 0.5, 3]], G); }
  const e = axis(m, a.flat(0, c), t + PI / 2), x = -(r[0] + r[1]) / 2, h = (r[1] - r[0]) / 2 + 0.7;
  e.gable(-w - 0.3, w + 0.3, x, h, 5.2, 7.9, D, R); e.box(-w - 0.4, w + 0.4, x - 0.25, x + 0.25, 7.6, 8.2, "#5a7f8c");
  // A lower wing on each side.
  for (const [v0, v1, u0, u1] of [[-11.2, c - w, -8, 4.4], [c + w, 14.4, -9.4, 1.2]]) {
    const d = (v0 + v1) / 2; a.box(u0, u1, v0, v1, -1.5, 3.4, "#e9d58a"); panel(a, u1 + 0.1, [[d - 0.9, 0.2], [d + 0.9, 0.2], [d + 0.9, 2.7], [d - 0.9, 2.7]], K);
    const f = axis(m, a.flat(0, d), t + PI / 2), k = (v1 - v0) / 2; f.gable(-k - 0.2, k + 0.2, -(u0 + u1) / 2, (u1 - u0) / 2 + 0.7, 3.4, 5.4, P, "#e9d58a");
  }
  m.save("n14423198022", "Kow Leng Jee Shrine", "A simple shape, because the hall was built new from 1954, by https://www.naracity.go.th/travel/detail/50. The spot is from OpenStreetMap, and the size of the hall and its wings from Overture Maps. The red walls, the three doors, the roofs, the colors and the height of about 8 m are estimated from the photo there. The page says that the first shrine looked toward the sea, so the front does too, which is a guess for the new one. The dragons, the carving, the pictures and the writing are left out.");
}

// Narathiwat City Museum. No source says how old the building is, so please keep it plain.
{
  const m = model([6.428093, 101.823556]), t = deg(12), a = axis(m, [0, 0], t), Y = "#ecdc93", K = "#39483f", R = "#b5495a", E = 8.2, T = "#c9c4b8";
  // Three long wings with a spine between them, as on the map.
  const wings = [[-19.6, 37.8, 0, 15], [-21, 20.4, 35.5, 48], [-23, 22, -31.5, -18], [-12, 4.5, -18.5, 36]];
  for (const [u0, u1, v0, v1] of wings) {
    a.box(u0, u1, v0, v1, -1.6, E, Y); a.box(u0 - 0.1, u1 + 0.1, v0 - 0.1, v1 + 0.1, 3.9, 4.2, WHITE);
    const wide = u1 - u0 > v1 - v0, du = u1 - u0, dv = v1 - v0, mid = [a.flat((u0 + u1) / 2, (v0 + v1) / 2)][0];
    for (let i = 0; i < 4; i++) { const b = axis(m, mid, t + (i * PI) / 2), e = (i % 2 ? dv : du) / 2, l = i % 2 ? du : dv, n = Math.max(1, Math.round(l / 3.6)); if (!wide && i % 2) continue; for (let j = 0; j < n; j++) { const v = -l / 2 + (l * (j + 0.5)) / n; for (const z of [1, 5.2]) panel(b, e + 0.12, [[v - 0.95, z], [v + 0.95, z], [v + 0.95, z + 2.1], [v - 0.95, z + 2.1]], K); } }
    // A hipped roof with wide eaves.
    const o = 1.5, s = Math.min(du, dv) / 2 + o - 0.05, high = E + 0.3 + s * 0.52; a.box(u0 - o, u1 + o, v0 - o, v1 + o, E, E + 0.3, T); m.solid([a.flat(u0 - o, v0 - o), a.flat(u1 + o, v0 - o), a.flat(u1 + o, v1 + o), a.flat(u0 - o, v1 + o)], E + 0.3, [a.flat(u0 - o + s, v0 - o + s), a.flat(u1 + o - s, v0 - o + s), a.flat(u1 + o - s, v1 + o - s), a.flat(u0 - o + s, v1 + o - s)], high, R);
  }
  // The entrance porch with a balcony on it, and a plain gable over the front.
  const b = axis(m, a.flat(-19.6, 7.5), t + PI); b.box(0, 5, -4.6, 4.6, -1.6, 0.4, T); b.box(0, 5, -4.6, 4.6, 3.8, 4.3, WHITE, T); for (const v of [-4.3, -1.5, 1.5, 4.3]) b.box(4.4, 5, v - 0.3, v + 0.3, 0, 3.9, WHITE); b.box(4.75, 5, -4.6, 4.6, 4.3, 5.2, WHITE); for (const s of [-1, 1]) b.box(0, 5, Math.min(s * 4.35, s * 4.6), Math.max(s * 4.35, s * 4.6), 4.3, 5.2, WHITE);
  b.prism([[-4.4, E + 0.2], [4.4, E + 0.2], [0, E + 5.6]], -4, 1.6, R, WHITE);
  m.save("w585527219", "Narathiwat City Museum", "A simple shape, because no source says how old the building is. The outline is from OpenStreetMap. It is the old provincial hall. The two floors, the yellow walls, the red hipped roofs, the porch with its balcony, the colors and the height of about 14 m are estimated from the photo at http://www2.narathiwat.go.th/nara2016/news/detail/620, against the people in it. That the porch looks to the west is a guess. The emblem and the writing on the gable are left out.", { near: false });
}

// Jatukam Ramathep Hall, begun in 2006. A simple shape, please keep it plain.
{
  const m = model([6.415776, 101.817751]), c = [2.6, 2.6], t = deg(-55), W = "#d9d9d6", S = "#aeb1b2", K = "#3d4043", T = "#c3bcae", o = 1.5;
  tower(m, c, 8, t, [[-1.5, 13.4, W], [o, 13.4, W], [o, 13.4, T], [o + 0.05, 9, T]]);
  tower(m, c, 8, t, [[o, 8.6, S], [6.8, 8.6, S], [6.6, 12, S], [7.1, 12, W], [9.3, 6.2, W], [9.3, 5, S], [10.4, 5, S], [10.4, 6, W], [10.8, 6, W], [12.6, 2.6, W], [14.2, 1.3, W], [16.4, 0.85, W], [16.4, 1.15, GOLD], [17.6, 0.75, GOLD], [19.6, 0.25, GOLD], [21.6, 0.04, GOLD]]);
  for (let i = 0; i < 4; i++) {
    const b = axis(m, c, t + (i * PI) / 2), r = 12.2;
    // A porch under a broad gable, and the way up to it.
    for (const v of [-3.4, 3.4]) b.box(r - 0.9, r, v - 0.45, v + 0.45, o, 5.4, W); b.box(6, r - 0.8, -3.6, 3.6, o, 5.3, S); panel(b, r - 0.7, [[-2.7, o], [2.7, o], [2.7, 4.6], [0, 5.2], [-2.7, 4.6]], K);
    b.prism([[-5, 5.2], [5, 5.2], [5, 5.8], [0, 8.4], [-5, 5.8]], 4, r + 1, S, W); steps(b, 12.2, 15.4, 3, 0, o, W, 5);
  }
  m.save("w1594754375", "Jatukam Ramathep Hall", "A simple shape, because the hall was begun in 2006, by https://yala-patani-naratiwat.blogspot.com/2017/04/blog-post_0.html. The spot is from OpenStreetMap and the size of the hall from Overture Maps. The eight sides, the four porches, the two roofs, the gold spire, the colors and the height of about 22 m are estimated from the photos there. The front looks to the street, which is a guess. The giants, the snakes, the writing and the four small pavilions on the drawing are left out.");
}

// Landmarks of Yala as light 3D models: the central mosque, the city pillar shrine, the cave temple of Khuha Phimuk, the clock tower and the railway station.
// None of these buildings has a source for a date before 1940, so all are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/yala.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/yala/models/", import.meta.url);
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
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [...(color.includes(" ") ? color.split(" ") : [color, "plain"]), ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/yala.mjs. ${notes}` }) + "\n");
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
/** A solid slab whose top slopes from `h0` at `u0` to `h1` at `u1`, such as the side of a staircase. */
const slope = (a, u0, u1, v0, v1, low, h0, h1, color) => { const p = (u, v, z) => a.at(u, v, z), f = a.m.face; f([p(u0, v0, low), p(u1, v0, low), p(u1, v0, h1), p(u0, v0, h0)], color); f([p(u1, v1, low), p(u0, v1, low), p(u0, v1, h0), p(u1, v1, h1)], color); f([p(u0, v0, h0), p(u1, v0, h1), p(u1, v1, h1), p(u0, v1, h0)], color); f([p(u1, v0, low), p(u1, v1, low), p(u1, v1, h1), p(u1, v0, h1)], color); f([p(u0, v1, low), p(u0, v0, low), p(u0, v0, h0), p(u0, v1, h0)], color); };

// Yala Central Mosque, rebuilt from 1979. A simple shape, please keep it plain.
{
  const m = model([6.56632, 101.294116]), t = deg(-23.5), a = axis(m, [0, 0], t), U = 14.3, V = 21.7, F = 4.8, R = 14.6, P = "#c9a99a", K = "#4a4f55", D = "#6e6a66", E = "#1f8a6c", T = "#b9b4aa";
  // An open ground floor on columns, the hall above it, and a wide flat roof.
  a.box(-U + 2.5, U - 2.5, -V + 2.5, V - 2.5, -1, F, D); a.box(-U, U, -V, V, F - 0.6, F, WHITE, T); a.box(-U + 1.3, U - 1.3, -V + 1.3, V - 1.3, F, R, SHADE); a.box(-U - 1.5, U + 1.5, -V - 1.5, V + 1.5, R, R + 1.5, WHITE, T);
  for (const [b, u, w, n] of [[a, U, V, 6], [axis(m, [0, 0], t + PI), U, V, 6], [axis(m, [0, 0], t + PI / 2), V, U, 4], [axis(m, [0, 0], t - PI / 2), V, U, 4]]) {
    const k = (2 * w) / (2 * n);
    for (let i = 0; i <= 2 * n; i++) { const v = Math.max(-w + 0.3, Math.min(w - 0.3, -w + k * i)); b.box(u - 0.6, u, v - 0.3, v + 0.3, -1, R, WHITE); }
    for (let i = 0; i < 2 * n; i++) { const v = -w + k * (i + 0.5); if (b === a && Math.abs(v) < 6) continue; panel(b, u - 1.1, [[v - k * 0.3, F + 1], [v + k * 0.3, F + 1], [v + k * 0.3, R - 1.6], [v - k * 0.3, R - 1.6]], K); }
  }
  // The middle of the front, with three plain doors.
  a.box(U - 1, U + 0.4, -5.8, 5.8, F, R, P); for (const v of [-3.7, 0, 3.7]) panel(a, U + 0.5, [[v - 1.3, F], [v + 1.3, F], [v + 1.3, F + 4], [v - 1.3, F + 4]], K);
  // The landing on its posts and the broad stairs.
  a.box(U, U + 5, -7, 7, F - 0.6, F, WHITE, T); for (const v of [-6.6, 6.6]) { a.box(U + 4, U + 4.6, v - 0.3, v + 0.3, -1, F, WHITE); a.box(U, U + 5, v - 0.2, v + 0.2, F, F + 1, WHITE); }
  steps(a, U + 5, U + 17, 6.2, 0, F, T, 6); for (const s of [-1, 1]) slope(a, U + 5, U + 17.4, Math.min(s * 6.2, s * 6.8), Math.max(s * 6.2, s * 6.8), -1, F + 1, 0.9, WHITE);
  // A plain dome with a green foot.
  const z = R + 1.5; tower(m, [0, 0], 16, 0, [[z - 0.1, 5.2, E], [z + 1.4, 5.2, E], [z + 1.4, 4.7, WHITE], [z + 3.6, 4.5, WHITE], [z + 5.6, 3.6, WHITE], [z + 7.2, 2.2, WHITE], [z + 8.4, 0.8, WHITE], [z + 9.1, 0.15, GOLD], [z + 10.6, 0.05, GOLD]]);
  m.save("w1564662719", "Yala Central Mosque", "A simple shape, because the building is from 1979 or later. The outline and the line of the stairs are from OpenStreetMap. The three floors and the broad stairs of about 30 steps are from https://yala.mots.go.th/news_view.php?nid=630. The dome with its green foot, the colors, the roof at about 16 m and the top at about 27 m are estimated from the photo there, against the mapped width. The arches, the petals on the dome and the writing are left out.");
}

// Yala City Pillar Shrine, from 1962. A simple shape, please keep it plain.
{
  const m = model([6.54117, 101.2804]), c = [-0.4, 0.1], t = deg(1.3), T = "#d9d6cf", W = "#eeede8", R = "#e2e0da", D = "#a8433f", K = "#2f2d2c", o = 1.6, p = 3.1;
  const a = axis(m, c, t); a.box(-15.5, 15.5, -14.6, 14.6, -1, o, W, T); a.box(-7.4, 7.4, -7.4, 7.4, o, p, W, T); a.box(-3.9, 3.9, -3.9, 3.9, p, 9.2, W);
  for (let i = 0; i < 4; i++) {
    const b = axis(m, c, t + (i * PI) / 2), e = i % 2 ? 14.6 : 15.5;
    // Two flights of stairs, a low wall, a porch with a door, and a gable over it.
    steps(b, e, e + 3, 3.4, 0, o, T, 8); steps(b, 7.4, 10.2, 2.6, o, p, T, 7);
    for (const s of [-1, 1]) { const v = (x, y) => [Math.min(s * x, s * y), Math.max(s * x, s * y)]; slope(b, e, e + 3.2, ...v(3.4, 3.8), -1, o + 0.9, 0.6, W); slope(b, 7.4, 10.4, ...v(2.6, 2.95), o - 0.1, p + 0.9, o + 0.6, W); b.box(7, 7.4, ...v(2.95, 7.4), p, p + 0.95, W); b.box(4.2, 4.6, ...v(2.2, 2.7), p, 8.4, W); b.box(5.9, 6.2, ...v(5.9, 6.2), p, 7.9, W); }
    b.box(0, 4.3, -2.7, 2.7, p, 8.6, W); panel(b, 4.4, [[-0.8, p], [0.8, p], [0.8, p + 2.8], [-0.8, p + 2.8]], K); for (const v of [-3.3, 3.3]) panel(b, 4.0, [[v - 0.45, p + 1], [v + 0.45, p + 1], [v + 0.45, p + 2.7], [v - 0.45, p + 2.7]], K);
    m.solid([b.flat(3, -4.2), b.flat(7, -4.2), b.flat(7, 4.2), b.flat(3, 4.2)], 8.4, [b.flat(3, -2.6), b.flat(5, -2.6), b.flat(5, 2.6), b.flat(3, 2.6)], 9.9, R); b.box(6.7, 7.1, -4.3, 4.3, 8, 8.4, D);
    b.prism([[-2.7, 9.8], [2.7, 9.8], [0, 12.4]], 0, 5, R, D); b.prism([[-2, 10], [2, 10], [0, 11.95]], 4.9, 5.12, GOLD);
  }
  a.skirt(-6.5, 6.5, -6.5, 6.5, 8.3, 9.85, 3.6, R, D);
  tower(m, c, 12, t, [[10, 2.5, W], [12.8, 2.2, W], [13, 2, W], [13.6, 2.1, W], [14.6, 1.6, W], [15.2, 1.05, W], [15.4, 0.95, W], [17.6, 0.55, W], [17.8, 0.12, GOLD], [19.4, 0.03, GOLD]]);
  m.save("n2814747825", "Yala City Pillar Shrine", "A simple shape, because the shrine is from 1962. The spot is from OpenStreetMap, and the size of the terrace from Overture Maps. The four porches, the spire, the colors and the height of about 19 m are estimated from the open photo https://commons.wikimedia.org/wiki/File:Yala_TH_City_Pillar_Shrine.jpg, against the person in it. The carving, the lamp posts and their figures are left out.");
}

// Wat Khuha Phimuk: the stairs up to the cave and the hall beside them. No source says how old they are, so please keep them plain.
// The stairs keep just above the map's ground, which climbs from 0 m at 3 m along the axis to 13.5 m at 23 m.
{
  const at = [6.5280 + 16 / 110574, 101.2241 + 74 / 110600], m = model(at), a = axis(m, [0, 0], deg(59)), h = 14.4, B = 2, L = 23, H = 11.5, W = "#eceae4", C = "#c9a764", Y = "#e6dfb9", R = "#7d5545", K = "#3a322d", S = "#8b8880";
  steps(a, L, B, 1.4, 0, h, C, 46);
  const n = 12, top = (i) => (h * i) / n + 0.95 + 0.3 * Math.sin((i * PI) / 2 + 0.6);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) slope(a, B + ((L - B) * i) / n, B + ((L - B) * (i + 1)) / n, Math.min(s * 1.4, s * 1.9), Math.max(s * 1.4, s * 1.9), -1, top(i), top(i + 1), W);
  a.box(L, L + 1.6, -2.6, 2.6, -1, h, S); a.box(L + 1.5, L + 7, -3.4, 3.4, h - 6, h + 5.6, S); panel(a, L + 1.4, pointed(0, 2.1, h, h + 2, h + 4.2).reverse(), K);
  const b = axis(m, [24.7, 2.5], deg(48)); b.box(-10, 10, -6.8, 6.8, -1, H, W, "#cfcabf"); for (const [u0, u1, v0, v1] of [[-10, -9.7, -6.8, 6.8], [9.7, 10, -6.8, 6.8], [-10, 10, -6.8, -6.5], [-10, 10, 6.5, 6.8]]) b.box(u0, u1, v0, v1, H, H + 1.1, W);
  b.box(-8, 8, -5, 5, H, H + 5.8, Y); for (const s of [-1, 1]) for (const u of [-5.4, -1.8, 1.8, 5.4]) b.box(u - 0.45, u + 0.45, Math.min(s * 4.9, s * 5.1), Math.max(s * 4.9, s * 5.1), H + 1.6, H + 3.6, K);
  const f = axis(m, [24.7, 2.5], deg(228)); for (const g of [b, f]) for (const v of [-2.4, 2.4]) panel(g, 8.12, [[v - 0.5, H + 1.6], [v + 0.5, H + 1.6], [v + 0.5, H + 3.6], [v - 0.5, H + 3.6]], K);
  b.skirt(-9.3, 9.3, -6.4, 6.4, H + 5.4, H + 7.4, 2.3, R, K); b.gable(-7.6, 7.6, 0, 4.1, H + 7.3, H + 11.4, R, W); for (const g of [b, f]) panel(g, 7.72, [[-3, H + 7.6], [3, H + 7.6], [0, H + 10.7]], GOLD);
  m.save("n8200156417", "Wat Khuha Phimuk", "A simple shape, because no source says how old the stairs and the hall are. The end of the path to the cave is from OpenStreetMap. The stairs, the hall on its white base, the colors and the sizes are estimated from the open photo https://commons.wikimedia.org/wiki/File:%E0%B8%9A%E0%B8%B1%E0%B8%99%E0%B9%84%E0%B8%94.jpg, against the person on the stairs. The spot of the hall is estimated, and all of it is fitted to the map's ground, which is smoother than the real cliff. The snakes' heads and the giant at the cave are left out.");
}

// Yala Clock Tower. No source says how old it is, so please keep it plain.
{
  const m = model([6.54793, 101.28467]), t = deg(54), W = "#eeece6", O = "#c79a4e", K = "#2b2a2d", G = "#7e8a90", sq = (r) => r * Math.SQRT2;
  tower(m, [0, 0], 4, t, [[-1, sq(1.9), W], [0.3, sq(1.9), W], [0.3, sq(1.4), O], [3.7, sq(1.35), O], [3.7, sq(1.5), W], [4, sq(1.5), W], [4, sq(1.1), W], [4.7, sq(1), W], [4.7, sq(0.95), K], [11.7, sq(0.86), K], [11.7, sq(0.9), W], [12.1, sq(0.9), W], [12.1, sq(1.1), O], [12.7, sq(1.1), O], [12.7, sq(0.9), O], [14.1, sq(0.9), O], [14.1, sq(1.1), O], [14.5, sq(1.1), O], [14.5, sq(0.9), O], [16.2, sq(0.85), O], [16.2, sq(1), O], [16.5, sq(0.9), O], [16.5, sq(0.7), O], [16.8, sq(0.65), O], [16.8, sq(0.45), O], [17.3, sq(0.1), O], [17.4, 0.05, SHADE], [18.2, 0.04, SHADE]]);
  for (let i = 0; i < 4; i++) {
    const b = axis(m, [0, 0], t + (i * PI) / 2); panel(b, 1.02, [[-0.75, 12.75], [0.75, 12.75], [0.75, 14.05], [-0.75, 14.05]], W); panel(b, 1.12, Array.from({ length: 12 }, (_, j) => [0.52 * cos((j * PI) / 6), 13.4 + 0.52 * sin((j * PI) / 6)]), "#fbfaf6"); b.box(1, 1.2, -0.04, 0.04, 13.4, 13.8, K); b.box(1, 1.2, -0.04, 0.3, 13.36, 13.44, K);
    panel(b, 1.02, pointed(0, 0.45, 14.7, 15.4, 15.9), K); panel(b, 1.52, pointed(0, 0.95, 0.3, 2.5, 3.5), W); if (!i) panel(b, 1.64, [[-0.55, 0.3], [0.55, 0.3], [0.55, 2.4], [-0.55, 2.4]], G);
  }
  m.save("n14425635048", "Yala Clock Tower", "A simple shape, because no source says how old the tower is. The spot is from OpenStreetMap. The dark shaft, the clock faces, the colors and the height of about 18 m are estimated from the photo at https://yalacity.go.th/stuff/detail/37/data.html, taking its door as about 2.4 m high. Which way the door looks is a guess.");
}

// Yala Railway Station. No source says how old the buildings are, so please keep them plain.
{
  const m = model([6.560424, 101.292865]), t = deg(-57), a = axis(m, [0, 0], t), W = "#dcdad4", K = "#5b6166", R = "#9c4438", B = "#d9c3a0", N = "#a9a39a", P = "#a07a6c", U = 37.4;
  // The long building with four floors.
  a.box(-U, U, -10.8, 2.6, -1, 14.4, W, N); a.box(-U - 0.3, U + 0.3, -11.1, 2.9, 14.4, 15.3, W, N); a.box(-U - 0.1, U + 0.1, -11.2, 3, 3.6, 3.9, SHADE);
  for (const [s, v] of [[1, 2.6], [-1, -10.8]]) { const b = axis(m, a.flat(0, 0), t + (s * PI) / 2), e = s * v; for (let k = 0; k < 15; k++) { const u = -U + 2.5 * (2 * k + 1); for (let i = 1; i < 4; i++) b.box(e, e + 0.12, u - 1.7, u + 1.7, 1.4 + 3.5 * i, 3.2 + 3.5 * i, K); if (s < 0) b.box(e, e + 0.12, u - 1.8, u + 1.8, 0.3, 3.1, K); } }
  // The first platform under its tiled roof, and the roofs on the middle platform.
  a.box(-U, U, 2.6, 15.2, -1, 0.7, P); m.solid([a.flat(-U, 2.6), a.flat(U, 2.6), a.flat(U, 11.6), a.flat(-U, 11.6)], 4.2, [a.flat(-U, 2.6), a.flat(U, 2.6), a.flat(U, 2.9), a.flat(-U, 2.9)], 6.6, R); a.box(-U, U, 2.6, 11.6, 3.9, 4.2, SHADE);
  for (let i = 0; i <= 15; i++) { const u = -U + 0.4 + ((2 * U - 0.8) * i) / 15; a.box(u - 0.2, u + 0.2, 10.6, 11, 0.7, 4, B); }
  a.box(-42, 42, 27.5, 31.9, -1, 0.7, P);
  for (const c of [11.6, -13.2]) { a.box(c - 11, c + 11, 27.6, 31.8, 4.4, 4.7, SHADE); a.gable(c - 11, c + 11, 29.7, 2.2, 4.7, 6.1, R, B); a.gable(c - 3, c + 3, 29.7, 1.7, 5.6, 7.3, R, B); for (let i = 0; i <= 5; i++) for (const v of [28.4, 31]) { const u = c - 10.4 + (20.8 * i) / 5; a.box(u - 0.17, u + 0.17, v - 0.17, v + 0.17, 0.7, 4.5, B); } }
  m.save("w952956311", "Yala Railway Station", "A simple shape, because no source says how old the buildings are. The outline is from OpenStreetMap, and the roofs on the middle platform from Overture Maps. The four floors, the red tiled roofs, the colors and the height of about 15 m are estimated from the open photos at https://commons.wikimedia.org/wiki/Category:Yala_Railway_Station. The side to the street is a guess.");
}

// Landmarks of Ranong as light 3D models: Rattana Rangsan Palace, the city pillar shrine, the stupa of Wat Suwan Khiri Wihan and the Raksawarin Hot Springs.
// The palace is a new copy and the shrine is from about 1990, so they are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/ranong.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/ranong/models/", import.meta.url);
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
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/ranong.mjs. ${notes}` }) + "\n");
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

/** A roof with four slopes and a trimmed edge, from its eave up to a short ridge or a point. `r` is half the length left at the top. */
const hip = (a, u0, u1, v0, v1, low, high, tile, trim, r = 0.05) => { const u = (u0 + u1) / 2, v = (v0 + v1) / 2; a.box(u0 - 0.1, u1 + 0.1, v0 - 0.1, v1 + 0.1, low - 0.3, low, trim); a.m.solid([a.flat(u0, v0), a.flat(u1, v0), a.flat(u1, v1), a.flat(u0, v1)], low, [a.flat(u - r, v - 0.05), a.flat(u + r, v - 0.05), a.flat(u + r, v + 0.05), a.flat(u - r, v + 0.05)], high, tile); };
/** Posts and a railing along one side, at `v`, from `u0` to `u1`. */
const rail = (a, u0, u1, v, low, high, n, color, h = 1) => { for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n; a.box(u - 0.12, u + 0.12, v - 0.12, v + 0.12, low, high, color); } a.box(u0, u1, v - 0.06, v + 0.06, low + h - 0.15, low + h, color); a.box(u0, u1, v - 0.06, v + 0.06, low + 0.35, low + 0.45, color); };


// Rattana Rangsan Palace, a new copy in wood of a palace from 1890: a house with a lookout room, a long gallery and an eight-sided tower. A simple shape, please keep it plain.
{
  const m = model([9.965461, 98.636568]), a = axis(m, [0, 0], deg(123)), W = "#a9744d", P = "#8a573a", T = "#6a4538", E = "#53352b", B = "#cfc6b6", G = "#dcd3c0";
  // u runs along it toward the northwest and v toward the front, which looks southwest over the town.
  a.box(-26.3, 26.3, 0, 6, -2, 1, B); a.box(-26.3, -10.9, 0, 12.8, -2, 1, B);
  // The house: posts and a balcony around one tall floor, and a lookout room on the roof.
  a.box(-26.3, -10.9, 0, 12.8, 1, 1.3, P); a.box(-24.6, -12.6, 1.6, 10.4, 1.3, 5.8, W); for (const u of [-22.8, -20.2, -17, -14.4]) a.box(u - 0.8, u + 0.8, 10.4, 10.52, 1.4, 4.8, G);
  rail(a, -26, -11.2, 12.5, 1.3, 5.8, 5, P); const s = axis(m, a.flat(0, 6.4), a.turn + PI / 2); for (const v of [26, 11.2]) rail(s, -6.1, 6.1, v, 1.3, 5.8, 4, P);
  a.box(-27.2, -10, -0.9, 13.7, 5.8, 6, E); m.solid([a.flat(-27.2, -0.9), a.flat(-10, -0.9), a.flat(-10, 13.7), a.flat(-27.2, 13.7)], 6, [a.flat(-21.4, 3.6), a.flat(-15.8, 3.6), a.flat(-15.8, 9.2), a.flat(-21.4, 9.2)], 9.6, T);
  a.box(-21.2, -16, 3.8, 9, 9.6, 12, W); for (const x of [0, 1, 2, 3]) { const r = axis(m, a.flat(-18.6, 6.4), a.turn + (x * PI) / 2); r.box(2.6, 2.7, -1.9, -0.15, 10.1, 11.7, G); r.box(2.6, 2.7, 0.15, 1.9, 10.1, 11.7, G); }
  hip(a, -22.3, -14.9, 2.7, 10.1, 12, 14.4, T, E, 0.6);
  // The gallery, open on both sides, with a small gable near the tower.
  a.box(-10.9, 18.9, 0, 6, 1, 1.3, P); rail(a, -10.6, 18.6, 5.7, 1.3, 4.4, 10, P); rail(a, -10.6, 18.6, 0.3, 1.3, 4.4, 10, P); a.box(-10.9, 18.9, -0.7, 6.7, 4.4, 4.6, E); a.gable(-10.5, 19.5, 3, 3.8, 4.6, 6.8, T, W); const g = axis(m, a.flat(13.6, 3), a.turn + PI / 2); g.gable(0, 4.6, 0, 2.6, 4.6, 7.4, T, W);
  // The tower: open below, with a balcony around its middle floor and a room with windows on top.
  const t = a.flat(22.6, 4.9), k = a.turn, ring = (r, z0, z1, color) => tower(m, t, 8, k, [[z0, r, color], [z1, r, color]]);
  ring(4.9, -2, 1, B); ring(5, 1, 1.3, P); ring(2.9, 1.3, 5, W); ring(5.2, 5, 5.4, P); ring(3.1, 5.4, 8.9, W);
  for (let i = 0; i < 8; i++) { const o = axis(m, t, k + (i * PI) / 4), c = k + ((i + 0.5) * PI) / 4, q = [t[0] + 4.7 * cos(c), t[1] + 4.7 * sin(c)], x = axis(m, q, c); x.box(-0.13, 0.13, -0.13, 0.13, 1.3, 5, P); x.box(-0.13, 0.13, -0.13, 0.13, 5.4, 8.9, P); o.box(4.28, 4.38, -1.75, 1.75, 6.3, 6.45, P); o.box(2.8, 2.98, -0.65, 0.65, 5.4, 8, G); o.box(2.1, 2.24, -0.6, 0.6, 11.3, 12.9, G); }
  tower(m, t, 8, k, [[8.7, 5.7, E], [8.9, 5.7, T], [11, 2.4, W], [13.3, 2.4, W]]); tower(m, t, 8, k, [[13.2, 3.7, E], [13.4, 3.7, T], [15.6, 0.9, T], [16.2, 0.15, E], [17, 0.05, E]]);
  m.save("w761933868", "Rattana Rangsan Palace", "A simple shape, because the palace is a new copy planned in 2002. The outline is from OpenStreetMap. The three floors of the house and the height of about 17 m of its eight-sided tower are from https://mgronline.com/travel/detail/9500000072298. The other heights, the roofs and the colors are estimated from \"\u0e1e\u0e23\u0e30\u0e17\u0e35\u0e48\u0e19\u0e31\u0e48\u0e07\u0e23\u0e31\u0e15\u0e19\u0e23\u0e31\u0e07\u0e2a\u0e23\u0e23\u0e04\u0e4c .jpg\" on Wikimedia Commons, taken at night.");
}

// The city pillar shrine, from about 1990: a square hall with a porch and stairs on each side, and five spires. A simple shape, please keep it plain.
{
  const m = model([9.962235, 98.640586]), t = deg(42.6), a = axis(m, [0, 0], t), W = "#f0ede6", C = "#e3d9c6";
  a.box(-6, 6, -6, 6, -1, 0.5, SHADE); a.box(-4.3, 4.3, -4.3, 4.3, 0.5, 1.4, SHADE); a.box(-3, 3, -3, 3, 1.4, 1.7, C); a.box(-2.1, 2.1, -2.1, 2.1, 1.7, 5.6, W);
  for (let i = 0; i < 4; i++) { const x = axis(m, [0, 0], t + (i * PI) / 2); steps(x, 4.3, 5.9, 1.2, 0.5, 1.4, SHADE, 4); x.box(2.1, 2.2, -0.9, 0.9, 1.7, 4.3, DARK); for (const v of [-1.35, 1.35]) x.box(2.65, 2.95, v - 0.15, v + 0.15, 1.7, 4.6, W); x.box(2, 3.1, -1.6, 1.6, 4.6, 4.9, C); x.gable(1.6, 3.2, 0, 1.75, 4.9, 6.4, W, W); }
  for (const u of [-1, 1]) for (const v of [-1, 1]) { a.box(u * 2.55 - 0.45, u * 2.55 + 0.45, v * 2.55 - 0.45, v * 2.55 + 0.45, 1.7, 5.2, W); tower(m, a.flat(u * 2.2, v * 2.2), 8, t, [[5.2, 0.85, C], [5.6, 0.7, W], [6.6, 0.6, W], [7.2, 0.25, W], [8.6, 0.04, W]]); }
  a.box(-2.4, 2.4, -2.4, 2.4, 5.6, 5.9, C); a.box(-1.8, 1.8, -1.8, 1.8, 5.9, 7.1, W); a.box(-2, 2, -2, 2, 7.1, 7.3, C); a.box(-1.3, 1.3, -1.3, 1.3, 7.3, 8.3, W); a.box(-1.5, 1.5, -1.5, 1.5, 8.3, 8.5, C);
  tower(m, [0, 0], 8, t, [[8.5, 1.1, W], [9.5, 1.05, W], [10.2, 0.55, W], [10.4, 0.4, W], [12.6, 0.12, GOLD], [13.6, 0.03, GOLD]]);
  m.save("w1424557213", "Ranong City Pillar Shrine", "A simple shape, because the shrine was built around 1990. Its size of 6 by 6 m, its height of 13.6 m, its porches, stairs and five spires, the middle one the largest, are from https://archaeology.sac.or.th/archaeology/845. The outline of its base is from OpenStreetMap. No openly licensed photo was found, so its colors and proportions are estimated.");
}

// The white stupa of Wat Suwan Khiri Wihan, about 100 years old, inside a low wall with a gate on each side.
{
  const m = model([9.979558, 98.637428]), t = deg(-4), a = axis(m, [0, 0], t), W = "#f1efe9", B = "#c9a13b";
  for (let i = 0; i < 4; i++) { const x = axis(m, [0, 0], t + (i * PI) / 2); x.box(6.8, 7.05, -7.05, -1, -0.5, 1, W); x.box(6.8, 7.05, 1, 7.05, -0.5, 1, W); for (const v of [-1.2, 1.2]) x.box(6.7, 7.15, v - 0.22, v + 0.22, -0.5, 1.5, W); x.box(2, 2.95, -0.6, 0.6, 1.1, 2.7, W); x.box(2.95, 3, -0.35, 0.35, 1.3, 2.3, SHADE); x.gable(2, 3.05, 0, 0.75, 2.7, 3.4, W, W); }
  a.box(-6.8, 6.8, -6.8, 6.8, -0.5, 0.15, "#cbc7bd"); a.box(-3.5, 3.5, -3.5, 3.5, 0, 1.1, W); for (const u of [-1, 1]) for (const v of [-1, 1]) tower(m, a.flat(u * 2.85, v * 2.85), 4, t, [[1.1, 0.6, W], [2, 0.6, W], [2.3, 0.3, W], [3, 0.03, W]]);
  tower(m, [0, 0], 8, t, [[1.1, 2.9, W], [1.7, 2.9, W], [1.9, 2.6, W], [2.4, 2.6, W], [2.6, 2.3, W], [3.1, 2.3, W], [3.3, 2.1, W], [3.8, 2.1, W], [3.9, 1.9, W]]);
  tower(m, [0, 0], 16, t, [[3.8, 1.95, W], [4.2, 1.65, W], [5, 1.5, W], [5.05, 1.6, W], [5.3, 1.6, W], [5.35, 1.45, W], [6.2, 1.15, W], [6.7, 0.85, W], [7, 0.95, W], [7.3, 0.7, W], [7.6, 0.8, W], [7.9, 0.58, W], [8.2, 0.66, W], [8.5, 0.46, W], [8.9, 0.55, W], [9.4, 0.38, W], [10.6, 0.18, W], [11, 0.55, B], [11.4, 0.36, B], [11.45, 0.42, B], [11.9, 0.22, B], [11.95, 0.27, B], [12.4, 0.1, B], [13, 0.02, B]]);
  m.save("w1424605267", "Wat Suwan Khiri Wihan", "The temple's white stupa in a Burmese style. The height of about 13 m to the top of its brass umbrella, the low wall and the four gates are from https://www2.ranong.go.th/2561/political/detail/25/data.html, which says it is about 100 years old. The square base, 7 m on each side, the eight-sided base in three tiers, the four niches and the four small shrines are from a page of the Fine Arts Department that gives about 8 m. The spot is from OpenStreetMap. No openly licensed photo was found, so its proportions are estimated.");
}

// The three round pools of the Raksawarin Hot Springs. The largest stands on a round stone terrace with two white pillars.
{
  const m = model([9.9584, 98.651324]), R = "#8f8d86", Y = "#a9a05c", O = "#7a4a35", H = "#7fa9a6", P = "#ecebe6", K = "#4b4a49";
  // `up` is each terrace's own height, because the ground climbs about 3 m from the first pool to the last. Each terrace clears the highest ground at its edge and reaches below the lowest.
  const pool = (c, r, h, terrace, up, deep) => { const ring = (low, high, wide, color) => tower(m, c, 20, 0, [[up + low, wide, color], [up + high, wide, color]]); tower(m, c, 20, 0, [[up - deep, terrace, R], [up, terrace, R]]); tower(m, c, 20, 0, [[up - 0.05, r * 1.12, Y], [up + h - 0.14, r * 0.98, Y]]); ring(h - 0.16, h, r * 1.04, O); ring(h - 0.2, h + 0.1, r * 0.93, H); };
  const first = 0.8; pool([0, 0], 1.4, 0.8, 9, first, 1.8); pool([24.8, 12], 0.75, 0.85, 3.2, 2.5, 1.1); pool([29.7, 27.6], 1, 0.9, 3.6, 3.45, 1.2);
  for (const v of [-3.6, 3.6]) tower(m, [v * 0.94, -5.6 + v * 0.1], 4, deg(6), [[0, 1, K], [0.5, 0.95, K], [0.55, 0.75, P], [2.9, 0.38, P], [2.95, 0.4, SHADE], [3.25, 0.38, SHADE]].map(([z, ...more]) => [z + first, ...more]));
  m.save("w1582227715", "Raksawarin Hot Springs", "The three pools, called Father, Mother and Daughter. Their widths and heights, 2.8 m and 0.8 m for the largest, are from https://ranong.mots.go.th/news/337. Their spots are from OpenStreetMap. The colors, the terrace and the two pillars are estimated from \"\u0e1a\u0e48\u0e2d\u0e19\u0e49\u0e33\u0e1e\u0e38(\u0e1a\u0e48\u0e2d\u0e1e\u0e48\u0e2d) - panoramio.jpg\" on Wikimedia Commons. The pattern on the pillars is left out.");
}

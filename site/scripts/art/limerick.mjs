// Landmarks of Limerick as light 3D models and buildings: King John's Castle, the two cathedrals, the Hunt Museum and the Milk Market.
// The castle, the cathedrals and the Custom House that holds the museum are from before 1940. The market's modern canopy is only a plain cone.
// Heights that no source gives are estimated from the openly licensed photos in places/ie/limerick/SOURCES.md.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/limerick.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/ie/limerick/models/", import.meta.url);
if (!by) throw new Error("Give your GitHub username.");
mkdirSync(models, { recursive: true });
const { cos, sin, PI } = Math, deg = (d) => (d * PI) / 180;
const LIME = "#a3a19a", PALE = "#b7b3a8", SLATE = "#5b5e60", DARK = "#2c3034", OLD = "#8f8b80", MOSS = "#7d7c69";

/** A light model: corners in decimeters east, up and north of a spot, and faces by color. `zero` is the height that its own zero stands for. */
function model([lat, lon], zero = 0) {
  const corners = [], faces = new Map(), of = (color) => faces.get(color) ?? faces.set(color, []).get(color), put = ([e, n], up) => corners.push([e, up - zero, n].map((v) => Math.round(v * 10))) - 1;
  return {
    /** Corners as [east, north, up], counterclockwise as seen from outside. */
    face(points, color) { const p = points.map(([e, n, up]) => put([e, n], up)), f = of(color); for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1]); },
    /** A solid between two rings, counterclockwise from above, with a flat top. */
    solid(low, a, high, b, color, top = color) { const f = of(color), p = low.map((q) => put(q, a)), t = high.map((q) => put(q, b)), n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(p[i], p[j], t[j], p[i], t[j], t[i]); } const g = of(top); for (let i = 1; i + 1 < n; i++) g.push(t[0], t[i], t[i + 1]); },
    save(id, name, notes, more = {}) {
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [...(color.includes(" ") ? color.split(" ") : [color, "plain"]), ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/limerick.mjs. ${notes}` }) + "\n");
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
    /** A shape seen from the end, as [v, up] corners counterclockwise, pulled along the axis. */
    prism(shape, u0, u1, color, end = color) { const n = shape.length; for (let i = 0; i < n; i++) { const p = shape[i], q = shape[(i + 1) % n]; m.face([at(u1, ...p), at(u0, ...p), at(u0, ...q), at(u1, ...q)], color); } m.face(shape.map((p) => at(u1, ...p)), end); m.face(shape.map((p) => at(u0, ...p)).reverse(), end); },
    /** A plain gabled roof along the axis. */
    gable: (u0, u1, v, w, eave, ridge, tile, wall) => a.prism([[v - w, eave], [v + w, eave], [v, ridge]], u0, u1, tile, wall),
  };
  return a;
}
/** A flat shape on a wall that faces along `u`. */
const panel = (a, u, shape, color) => a.m.face(shape.map((p) => a.at(u, ...p)), color);
/** A plain rectangle on a wall that faces along `u`. */
const pane = (a, u, v, w, low, high, color) => panel(a, u, [[v - w, low], [v + w, low], [v + w, high], [v - w, high]], color);

/** A pointed window or door on a wall that faces along `u`. */
const lancet = (a, u, v, w, low, high, color = DARK) => panel(a, u, [[v - w, low], [v + w, low], [v + w, high - w * 1.5], [v + w * 0.6, high - w * 0.55], [v, high], [v - w * 0.6, high - w * 0.55], [v - w, high - w * 1.5]], color);
/** A round window with twelve sides on a wall that faces along `u`. */
const rose = (a, u, v, z, r, color) => panel(a, u, Array.from({ length: 12 }, (_, i) => [v + r * cos((i * PI) / 6), z + r * sin((i * PI) / 6)]), color);
/** The four sides of a tower, each as an axis that points outward. */
const fronts = (m, c, turn) => [0, 1, 2, 3].map((i) => axis(m, c, turn + (i * PI) / 2));


/** A wall between two spots, given as [u, v] on an axis. */
const wall = (a, p, q, thick, low, top, color, cap = color) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), w = axis(a.m, a.flat((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), a.turn + Math.atan2(q[1] - p[1], q[0] - p[0])); w.box(-l / 2, l / 2, -thick / 2, thick / 2, low, top, color, cap); return w; };
/** Battlements along a straight edge at v, from u0 to u1. */
const merlons = (a, u0, u1, v0, v1, z, h, color, step = 2.4) => { const n = Math.max(1, Math.round((u1 - u0) / step)), s = (u1 - u0) / n; for (let i = 0; i < n; i++) a.box(u0 + (i + 0.2) * s, u0 + (i + 0.8) * s, v0, v1, z, z + h, color); };

// King John's Castle, completed around 1210: https://en.wikipedia.org/wiki/King_John%27s_Castle_(Limerick). The river runs along its west wall.
{
  const m = model([52.6698525, -8.6255356]), a = axis(m, [0, 0], deg(23.7)), F = -5;
  /** A round tower with a low wall around its top. */
  const drum = ([u, v], r, top, slits = 6) => { const c = a.flat(u, v); tower(m, c, 24, a.turn, [[F, r + 0.5, OLD], [0.5, r, LIME], [top - 1, r - 0.15, LIME], [top, r - 0.15, OLD]]); for (let i = 0; i < slits; i++) { const b = axis(m, c, a.turn + (i * 2 * PI) / slits); pane(b, r - 0.02, 0, 0.28, top * 0.35, top * 0.35 + 1.5, DARK); pane(b, r - 0.06, r * 0.05, 0.4, top * 0.68, top * 0.68 + 1.7, DARK); } };
  drum([-33.2, 25.2], 6.2, 12); drum([-35.2, -51.2], 6.7, 12.5); drum([28.4, 12.4], 6.1, 11);
  // The gatehouse: two round towers with a taller block behind the arch.
  drum([-2.2, 25.2], 5.3, 18); drum([10.2, 24], 5.1, 17.4); a.box(-6, 14.4, 17.4, 23.6, F, 16, LIME, OLD); a.box(2.4, 5.8, 22, 26.4, 6.4, 13, LIME, OLD); merlons(a, -6, 14.4, 17.4, 18, 16, 1.4, LIME); a.box(-6, -1, 17.4, 21.4, 16, 19.4, LIME, OLD);
  const n = axis(m, [0, 0], a.turn + PI / 2), s = axis(m, [0, 0], a.turn - PI / 2); lancet(n, 23.7, -4.1, 1.5, 0, 6); lancet(n, 26.46, -4.1, 0.6, 8.6, 11.4); lancet(s, -17.34, 4.1, 1.6, 0, 5.8); for (const u of [-3, 1, 7.4, 11.6]) lancet(s, -17.34, u, 0.6, 9, 12);
  // The walls between them, and the small gabled tower that stands out over the river.
  wall(a, [-35, 19.6], [-35, -45], 2.2, F, 5.6, LIME, OLD); wall(a, [-28, 23.8], [-7, 23.6], 2.6, F, 8.4, LIME, OLD); wall(a, [15, 22], [24, 17], 2.6, F, 8, LIME, OLD); wall(a, [27, 6.6], [27, 0.4], 3, F, 7, LIME, OLD); wall(a, [-29, -50], [15, -38], 2.6, F, 6.4, LIME, OLD);
  a.box(-39, -34.2, -6.9, 4.4, F, 6.6, LIME); const g = axis(m, a.flat(-36.6, 0), a.turn + PI / 2); g.gable(-6.9, 4.4, 0, 2.5, 6.6, 9, SLATE, LIME); const w = axis(m, [0, 0], a.turn + PI); pane(w, 39.06, 1.2, 0.35, 2, 3.8, DARK);
  // The visitor center from 2013 and later is only plain blocks.
  a.box(12.4, 30.8, -40.6, -24, F, 7.6, "#a9b4b8 glass", "#8b8f90"); a.box(18.6, 31, -24, 0.4, F, 7, "#a9b4b8 glass", "#8b8f90");
  m.save("r1304392", "King John's Castle", "The outline is from OpenStreetMap. All heights, the openings and the colors are estimated from openly licensed photos. The modern visitor center is only plain blocks.", { open: true });
}

// St Mary's Cathedral, founded in 1168, with a tower from the 14th century: https://en.wikipedia.org/wiki/St_Mary%27s_Cathedral,_Limerick
{
  const m = model([52.6683182, -8.6234494]), turn = deg(37), a = axis(m, [0, 0], turn), F = -2.5, C = -1.8, s = axis(m, [0, 0], turn - PI / 2), n = axis(m, [0, 0], turn + PI / 2), e = axis(m, [0, 0], turn), w = axis(m, [0, 0], turn + PI);
  // The low parts under battlements on both sides of the nave.
  a.box(-26, 15.5, -16.7, C - 5, F, 10, LIME, SLATE); a.box(-26, -0.2, C + 5, 16.2, F, 9.4, LIME, SLATE); a.box(-0.2, 11.1, C + 5, 12.8, F, 9, LIME, SLATE);
  merlons(a, -26, 0.6, -16.7, -16.1, 10, 1.2, PALE); merlons(a, 10.4, 15.5, -16.7, -16.1, 10, 1.2, PALE); merlons(a, -26, -0.2, 15.6, 16.2, 9.4, 1.2, PALE); merlons(a, -0.2, 11.1, 12.2, 12.8, 9, 1.2, PALE);
  a.box(-26, 21.8, C - 5.8, C + 5.8, F, 12.2, LIME); a.gable(-25.6, 21.4, C, 5.9, 12.2, 17, SLATE, LIME);
  /** A gable end with steps, on a wall that faces along `u`. */
  const steps = (b, u, c, half, eave, peak, k = 7) => { for (let i = 0; i < k; i++) { const h = eave + ((peak - eave) * (i + 1)) / k, r = half * (1 - i / k); b.box(u - 0.8, u, c - r, c + r, i ? eave + ((peak - eave) * i) / k : F, h, LIME, PALE); } };
  steps(e, 21.9, C, 5.9, 12.2, 18); steps(s, 16.9, 5.5, 5, 12, 19.4); a.box(0.6, 10.4, -16.2, C - 5, F, 11.8, LIME); s.gable(5, 16.2, 5.5, 4.9, 11.8, 18.6, SLATE, LIME); steps(w, 26.1, -C, 5.9, 12.2, 17.6);
  // Windows: five tall ones in the arm, wide ones along the side, and three in the east.
  for (const [d, h] of [[-3, 11], [-1.5, 13], [0, 14.4], [1.5, 13], [3, 11]]) lancet(s, 16.96, 5.5 + d, 0.55, 3.2, h); for (const [u, r] of [[-22.4, 1], [-16.6, 1.1], [-10.4, 1.6], [-3.6, 2]]) lancet(s, 16.76, u, r, 2, 8); lancet(s, 16.76, 13, 0.9, 2.4, 7); for (const [d, h] of [[-2.4, 10.4], [0, 13], [2.4, 10.4]]) lancet(e, 21.96, C + d, 0.8, 3.4, h);
  for (const u of [-22, -16, -10, -4]) lancet(n, 16.26, -u, 1.1, 2.2, 7.4); for (const u of [3, 8]) lancet(n, 12.86, -u, 0.9, 2.2, 7); lancet(w, 26.16, -C, 1.5, 0, 5.4); lancet(w, 26.16, -C, 0.8, 7.4, 13);
  // The tower with a stepped turret on each corner.
  const T = [-16, C], r = 4.9, o = a.flat(...T); a.box(T[0] - r, T[0] + r, T[1] - r, T[1] + r, F, 32, LIME, SLATE); a.box(T[0] - r - 0.2, T[0] + r + 0.2, T[1] - r - 0.2, T[1] + r + 0.2, 30.8, 31.2, PALE);
  for (const b of fronts(m, o, turn)) { lancet(b, r + 0.06, 0, 0.75, 23.4, 27.6); pane(b, r + 0.06, 0, 0.4, 19, 20.6, DARK); merlons(axis(m, b.flat(0, 0), b.turn + PI / 2), -2.6, 2.6, -r - 0.05, -r + 0.6, 32, 1.4, LIME, 1.8); }
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [u, v] = [T[0] + i * (r - 0.9), T[1] + j * (r - 0.9)]; a.box(u - 1.1, u + 1.1, v - 1.1, v + 1.1, 32, 35, LIME, PALE); for (const [x, y] of [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]) a.box(u + x - 0.4, u + x + 0.4, v + y - 0.4, v + y + 0.4, 35, 36.6, LIME); }
  m.save("w87651393", "St Mary's Cathedral", "The outline is from OpenStreetMap and the tower's 36.58 m from the page in SOURCES.md. The other heights, the windows and the colors are estimated from openly licensed photos.");
}

// St John's Cathedral, with a tower and spire built from 1879 to 1883: https://en.wikipedia.org/wiki/St_John%27s_Cathedral_(Limerick). Its front looks west.
{
  const m = model([52.6625412, -8.6172059]), turn = deg(-29.6), a = axis(m, [0, 0], turn), F = -2, C = -7.8, ROOF = "#5a4d4f", n = axis(m, a.flat(0, C), turn + PI / 2), s = axis(m, a.flat(0, C), turn - PI / 2), w = axis(m, a.flat(0, C), turn + PI), e = axis(m, a.flat(0, C), turn);
  a.box(-25.6, 28.6, C - 5.6, C + 5.6, F, 15, LIME); a.gable(-25.6, 28.6, C, 6, 15, 26, ROOF, LIME);
  for (const k of [1, -1]) {
    const b = k > 0 ? n : s, S = (u0, u1) => (k > 0 ? [-u1, -u0] : [u0, u1]), [p, q] = S(-25, 8);
    // Aisles under the long roof, with a gable of their own at the front.
    b.box(5.6, 11.1, p, q, F, 8, LIME); m.face([b.at(11.4, p, 8), b.at(11.4, q, 8), b.at(5.6, q, 15), b.at(5.6, p, 15)], ROOF); m.face([b.at(11.1, q, 8), b.at(5.6, q, 8), b.at(5.6, q, 15)], LIME); m.face([b.at(5.6, p, 8), b.at(11.1, p, 8), b.at(5.6, p, 15)], LIME);
    a.box(-26.2, -17, C + k * 8.2 - 3.6, C + k * 8.2 + 3.6, F, 10.4, LIME); a.gable(-26.2, -17, C + k * 8.2, 3.8, 10.4, 18, ROOF, LIME); lancet(w, 26.26, -k * 8.2, 0.9, 3.6, 11);
    for (let i = 0; i < 3; i++) { const v = (k > 0 ? -1 : 1) * (-13 + i * 5); if (k > 0 && i === 2) continue; for (const d of [-0.9, 0.9]) lancet(b, 11.16, v + d, 0.5, 2.6, 6.6); }
    // The arms of the crossing, and the chapels behind them.
    const [t0, t1] = S(8, 20.4), t = (t0 + t1) / 2, far = k > 0 ? 19.2 : 18.6, [c0, c1] = S(20.4, 28.8); b.box(5, far, t0, t1, F, 14, LIME); b.gable(5, far, t, 6.4, 14, 25, ROOF, LIME); for (const d of [-1.7, 0, 1.7]) lancet(b, far + 0.06, t + d, 0.65, 4.4, d ? 13 : 15.4); rose(b, far + 0.06, t, 18.8, 1.1, DARK);
    b.box(5, far - 0.4, c0, c1, F, 9.6, LIME); b.gable(5, far - 0.4, (c0 + c1) / 2, 4.4, 9.6, 17, ROOF, LIME); lancet(b, far - 0.34, (c0 + c1) / 2, 1, 3, 11);
  }
  // The front: a porch, three tall windows and two thin turrets beside the gable.
  w.box(25.6, 26.8, -6, 6, F, 15, LIME); w.gable(25.6, 26.8, 0, 6.1, 15, 26.8, ROOF, LIME); for (const d of [-2.3, 0, 2.3]) lancet(w, 26.86, d, 0.8, 9, d ? 16 : 18.4); rose(w, 26.86, 0, 21.6, 0.9, DARK);
  w.box(26.8, 28.6, -2.6, 2.6, F, 5.6, PALE); w.gable(26.8, 28.6, 0, 2.7, 5.6, 9.6, ROOF, PALE); lancet(w, 28.66, 0, 1.3, 0, 5.8); for (const v of [-6, 6]) tower(m, w.flat(26.2, v), 8, turn, [[F, 1, PALE], [20, 0.9, LIME], [23, 0.9, PALE], [23.4, 0.8, LIME], [28.4, 0.05, LIME]]);
  for (const [d, h] of [[-2.4, 14], [0, 17], [2.4, 14]]) lancet(e, 28.66, d, 0.9, 5, h);
  // The tower narrows floor by floor, and four turrets stand around the foot of its spire.
  const T = [2.4, 9.1], o = a.flat(...T), sq = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([u, v]) => a.flat(T[0] + u, T[1] + v));
  for (const [z, r, h, q] of [[F, 4.9, 12, 4.6], [12, 4.5, 30, 4.2], [30, 4.1, 49, 3.8]]) m.solid(sq(r), z, sq(q), h, LIME, PALE); m.solid(sq(4.2), 48.2, sq(4.2), 49, PALE); m.solid(sq(4.4), 29.4, sq(4.4), 30, PALE);
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { m.solid(ringOf(a.flat(T[0] + i * 4.6, T[1] + j * 4.6), 1.3, 4, turn), F, ringOf(a.flat(T[0] + i * 3.6, T[1] + j * 3.6), 0.9, 4, turn), 42, PALE); tower(m, a.flat(T[0] + i * 3.3, T[1] + j * 3.3), 8, turn, [[42, 1, LIME], [52, 0.95, PALE], [52.5, 0.85, LIME], [58, 0.05, LIME]]); }
  tower(m, o, 8, turn, [[49, 3.5, LIME], [62, 1.95, PALE], [62.6, 1.8, LIME], [80, 0.1, LIME], [81, 0.04, DARK]]);
  for (const b of fronts(m, o, turn)) { for (const d of [-1.1, 1.1]) lancet(b, 4.16, d, 0.7, 32, 41); for (const d of [-0.8, 0.8]) lancet(b, 4.52, d, 0.4, 18, 23); for (let i = -2; i <= 2; i++) pane(b, 4.02, i * 1.1, 0.3, 43.4, 45.6, DARK); b.box(2.2, 3.4, -1, 1, 49, 53, PALE); b.gable(1.4, 3.4, 0, 1.1, 53, 56, LIME, PALE); lancet(b, 3.46, 0, 0.5, 49.6, 53); }
  m.save("r7374756", "St John's Cathedral", "The outline is from OpenStreetMap and the 81 m of the spire from the page in SOURCES.md. The other heights, the windows and the colors are estimated from openly licensed photos.");
}

/** Writes a building made of sections. */
const building = (id, name, notes, sections, shapeSources) => { const dir = new URL("../buildings/", models); mkdirSync(dir, { recursive: true }); writeFileSync(new URL(`${id}.json`, dir), JSON.stringify({ id, name, by, shapeSources: [`https://www.openstreetmap.org/${id[0] === "r" ? "relation" : "way"}/${id.slice(1)}`, ...shapeSources], notes: `Written by site/scripts/art/limerick.mjs. ${notes}`, sections }, null, 1) + "\n"); console.log(name, sections.length, "sections"); };
const K = 111320, KX = K * cos(deg(52.665));
/** Shapes in a building's own straight axes: `o` is [lat, lon], and `turn` the direction of `u` in degrees counterclockwise from east. */
const place = ([lat, lon], turn) => (points) => points.map(([u, v]) => { const t = deg(turn), x = u * cos(t) - v * sin(t), y = u * sin(t) + v * cos(t); return [+(lat + y / K).toFixed(7), +(lon + x / KX).toFixed(7)]; });
const box = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

// The Hunt Museum in the old Custom House, built from 1765: https://en.wikipedia.org/wiki/Hunt_Museum
{
  const p = place([52.6662856, -8.6243941], -13), more = { wall: "#aaa69c", roofColor: "#5b5e60" };
  building("w87651394", "Hunt Museum", "All heights and colors are estimated from openly licensed photos. The low part in the south is a plain block.", [
    { outline: p(box(-11.4, 5.2, -4, 18.8)), top: 13, ...more, windows: "separate" }, { outline: p(box(-11.7, 5.5, -4.3, 19.1)), base: 12.6, top: 13.1, wall: "#c4c0b4", roofColor: "#c4c0b4", windows: "none" },
    { outline: p(box(-11.2, 5, -3.8, 18.6)), base: 13.1, top: 16.6, roof: "pointed", roofHeight: 3.4, ...more, windows: "none" }, { outline: p(box(-10.2, 14.7, -20.8, -4)), top: 8, ...more, windows: "separate" },
    ...[2, 5.4, 9.6, 13].map((v) => ({ outline: p(box(-3.9, -2.3, v - 0.7, v + 0.7)), base: 14, top: 19.2, wall: "#a09c91", roofColor: "#a09c91", windows: "none" })),
  ], ["https://commons.wikimedia.org/wiki/File:Hunt_Museum_Limerick.jpg", "https://commons.wikimedia.org/wiki/File:The_Hunt_Museum_-_geograph.org.uk_-_6058957.jpg"]);
}

// The Milk Market: low stone buildings around a yard, under a modern canopy that is drawn as a plain cone. The map has only its roof, which is no building there, so it is a model.
{
  const m = model([52.663624, -8.6219997]), a = axis(m, [0, 0], deg(-32.2)), O = [[-29.2, -20.1], [22.4, -29.7], [22.4, 30.4], [-28.3, 25.9]], I = [[-22.1, -16.3], [16.8, -23.5], [16.4, 22], [-21.4, 19.4]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, ring = [O[i], O[j], I[j], I[i]], mid = [0, 1].map((k) => ring.reduce((n, q) => n + q[k], 0) / 4), at = (q) => a.flat(...q), half = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [p, q] = [half(O[i], I[i]), half(O[j], I[j])].map((e) => [e[0] + (mid[0] - e[0]) * 0.03, e[1] + (mid[1] - e[1]) * 0.03]);
    m.solid(ring.map(at), -2, ring.map(at), 4.4, OLD, SLATE); const up = ([u, v], z) => a.at(u, v, z);
    m.face([up(O[i], 4.4), up(O[j], 4.4), up(q, 6.8), up(p, 6.8)], SLATE); m.face([up(I[j], 4.4), up(I[i], 4.4), up(p, 6.8), up(q, 6.8)], SLATE); m.face([up(O[j], 4.4), up(I[j], 4.4), up(q, 6.8)], OLD); m.face([up(I[i], 4.4), up(O[i], 4.4), up(p, 6.8)], OLD);
  }
  const c = [-2.5, -0.6], rim = Array.from({ length: 12 }, (_, i) => a.flat(c[0] + 18 * cos((i * PI) / 6), c[1] + 19 * sin((i * PI) / 6))), top = a.at(...c, 18);
  for (let i = 0; i < 12; i++) { const p = rim[i], q = rim[(i + 1) % 12]; m.face([[...p, 6.6], [...q, 6.6], top], "#e4e4df"); m.face([[...q, 6.6], [...p, 6.6], top], "#c9c9c4"); }
  m.save("r1605654", "Milk Market", "The outline is from OpenStreetMap. All heights and colors are estimated from openly licensed photos. The canopy is only a plain cone.", { open: true });
}

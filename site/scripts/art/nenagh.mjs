// Landmarks of Nenagh as light 3D models and buildings: Nenagh Castle, St Mary of the Rosary Church, the Courthouse, the Franciscan Friary, the priory at Tyone and the railway station.
// All are from before 1940. Heights that no source gives are estimated from the openly licensed photos in places/ie/nenagh/SOURCES.md.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/nenagh.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/ie/nenagh/models/", import.meta.url);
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
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [...(color.includes(" ") ? color.split(" ") : [color, "plain"]), ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/nenagh.mjs. ${notes}` }) + "\n");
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

/** A ruined wall across the axis from u0 to u1, with a sloping top from `eave` up to `peak` and pointed openings: [middle, half width, sill, spring, point]. */
function gableWall(a, u0, u1, v, w, low, eave, peak, holes, color) {
  const top = (x) => eave + (peak - eave) * (1 - Math.abs(x - v) / w), cuts = [...new Set([v - w, v, v + w, ...holes.flatMap(([c, h]) => [c - h, c, c + h])].map((n) => +n.toFixed(3)))].sort((x, y) => x - y);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const p = cuts[i], q = cuts[i + 1], mid = (p + q) / 2, hole = holes.find(([c, h]) => Math.abs(mid - c) < h);
    if (!hole) { a.prism([[p, low], [q, low], [q, top(q)], [p, top(p)]], u0, u1, color); continue; }
    const [c, h, sill, spring, point] = hole, up = (x) => spring + (point - spring) * (1 - Math.abs(x - c) / h);
    a.prism([[p, low], [q, low], [q, sill], [p, sill]], u0, u1, color); a.prism([[p, up(p)], [q, up(q)], [q, top(q)], [p, top(p)]], u0, u1, color);
  }
}
/** A broken wall along the axis: heights at even steps from u0 to u1. */
const broken = (a, u0, u1, v0, v1, low, heights, color) => { const s = (u1 - u0) / (heights.length - 1); for (let i = 0; i + 1 < heights.length; i++) { const p = u0 + i * s, q = p + s, [h, k] = [heights[i], heights[i + 1]], f = a.at; a.m.face([f(p, v0, low), f(q, v0, low), f(q, v0, k), f(p, v0, h)], color); a.m.face([f(q, v1, low), f(p, v1, low), f(p, v1, h), f(q, v1, k)], color); a.m.face([f(p, v0, h), f(q, v0, k), f(q, v1, k), f(p, v1, h)], color); if (!i) a.m.face([f(p, v1, low), f(p, v0, low), f(p, v0, h), f(p, v1, h)], color); if (i === heights.length - 2) a.m.face([f(q, v0, low), f(q, v1, low), f(q, v1, k), f(q, v0, k)], color); } };

// Nenagh Castle: a round keep from about 1216, with a crown of battlements from 1861: https://en.wikipedia.org/wiki/Nenagh.
{
  const m = model([52.8650195, -8.1981479]), F = -2, c = [0, 0];
  tower(m, c, 32, 0, [[F, 8, OLD], [2.6, 7.5, LIME], [22, 7.15, LIME], [25.6, 7.15, OLD], [26.6, 7.85, LIME], [28.7, 7.85, LIME]]);
  // Twenty stepped battlements stand around the walk.
  for (let i = 0; i < 20; i++) { const a = axis(m, c, (i * PI) / 10); a.box(7.1, 7.85, -0.85, 0.85, 28.7, 29.8, LIME); a.box(7.1, 7.85, -0.42, 0.42, 29.8, 30.5, PALE); a.box(7, 7.8, -0.25, 0.25, 25.2, 26.6, OLD); }
  for (let i = 0; i < 16; i++) lancet(axis(m, c, ((i + 0.5) * PI) / 8), 7.2, 0, 0.55, 22.4, 25);
  for (const [t, z] of [[-1.2, 6], [-1.3, 11.5], [-1.25, 17], [0.7, 9], [0.8, 15.5], [2.4, 7], [2.5, 13.5], [2.3, 18.5], [4, 10], [4.1, 16.5]]) pane(axis(m, c, t), 7.56 - (z * 0.35) / 20, 0, 0.3, z, z + 1.7, DARK);
  lancet(axis(m, c, -0.6), 8.02, 0, 0.8, -0.2, 2.5);
  m.save("w229024294", "Nenagh Castle", "The outline and the 30.5 m are from OpenStreetMap. The windows, battlements and colors are estimated from openly licensed photos.");
}

// St Mary of the Rosary Church, built between 1892 and 1906: https://en.wikipedia.org/wiki/St_Mary_of_the_Rosary_Church. Its front looks southeast.
{
  const m = model([52.8662152, -8.198823]), turn = deg(123), a = axis(m, [0, 0], turn), F = -2, C = -1.8, left = axis(m, a.flat(0, C), turn + PI / 2), right = axis(m, a.flat(0, C), turn - PI / 2);
  // Nave, choir, and a lower chapel on each side of the choir.
  a.box(-29.6, 13, C - 5.5, C + 5.5, F, 15.4, LIME); a.gable(-29.6, 13, C, 5.9, 15.4, 23, SLATE, LIME); a.box(13, 24.2, C - 5.5, C + 5.5, F, 14.4, LIME); a.gable(13, 24.2, C, 5.9, 14.4, 21.4, SLATE, LIME);
  for (const [b, s] of [[left, 1], [right, -1]]) {
    // `left` runs away from the nave on the tower's side, and its v runs toward the front.
    const U = (u0, u1) => (s > 0 ? [-u1, -u0].map((x) => x) : [u0, u1]), span = (u0, u1) => { const [p, q] = U(u0, u1); return [Math.min(p, q), Math.max(p, q)]; };
    const [n0, n1] = span(-23, 1.3), [c0, c1] = span(13, 20.5), [t0, t1] = span(1.3, 13), t = (t0 + t1) / 2;
    b.box(5.5, 11, n0, n1, F, 7.2, LIME); m.face([b.at(11.3, n0, 7.2), b.at(11.3, n1, 7.2), b.at(5.5, n1, 11), b.at(5.5, n0, 11)], SLATE); m.face([b.at(11, n1, 7.2), b.at(5.5, n1, 7.2), b.at(5.5, n1, 11)], LIME); m.face([b.at(5.5, n0, 7.2), b.at(11, n0, 7.2), b.at(5.5, n0, 11)], LIME);
    b.box(5.5, 11, c0, c1, F, 7.2, LIME); m.face([b.at(11.3, c0, 7.2), b.at(11.3, c1, 7.2), b.at(5.5, c1, 13), b.at(5.5, c0, 13)], SLATE); m.face([b.at(11, c1, 7.2), b.at(5.5, c1, 7.2), b.at(5.5, c1, 13)], LIME); m.face([b.at(5.5, c0, 7.2), b.at(11, c0, 7.2), b.at(5.5, c0, 13)], LIME);
    for (let i = 0; i < 5; i++) { const v = n0 + ((i + 0.5) * (n1 - n0)) / 5; for (const d of [-1, 1]) { lancet(b, 11.06, v + d, 0.45, 2.2, 5.6); lancet(b, 5.56, v + d * 1.1, 0.6, 11.8, 14.6); } if (i) b.box(11, 11.8, v - (n1 - n0) / 10 - 0.35, v - (n1 - n0) / 10 + 0.35, F, 6.2, PALE); }
    for (const d of [-1.8, 1.8]) lancet(b, 11.06, (c0 + c1) / 2 + d, 0.6, 2, 5.4);
    // The transept with its three tall windows.
    b.box(5, 17, t0, t1, F, 15, LIME); b.gable(5, 17, t, (t1 - t0) / 2 + 0.2, 15, 22.6, SLATE, LIME); for (const v of [t0, t1 - 0.9]) b.box(17, 17.8, v, v + 0.9, F, 12.6, PALE);
    lancet(b, 17.06, t, 0.8, 7.2, 16.4); for (const d of [-2.4, 2.4]) lancet(b, 17.06, t + d, 0.75, 7.2, 14.2); rose(b, 17.06, t, 18.8, 0.75, DARK);
  }
  const east = axis(m, a.flat(0, C), turn); for (const [v, h] of [[-2.4, 12.4], [0, 14.6], [2.4, 12.4]]) lancet(east, 24.26, v, 0.8, 5.2, h);
  // The front between the tower and a small stair turret.
  const w = axis(m, a.flat(0, C), turn + PI); w.box(29.6, 30.4, -4.4, 5.6, F, 15.4, LIME); w.gable(29.6, 30.4, 0, 5.7, 15.4, 23.2, SLATE, LIME); w.box(23.2, 30.6, 5.5, 12, F, 9.4, LIME, SLATE);
  for (const [v, h] of [[-2.2, 14.4], [0, 16.6], [2.2, 14.4]]) lancet(w, 30.46, v, 0.75, 7.4, h); w.box(30.4, 31.2, -1.9, 1.9, F, 4.6, PALE); w.gable(30.4, 31.2, 0, 1.9, 4.6, 6.8, SLATE, PALE); lancet(w, 31.26, 0, 1.2, 0, 4.6);
  // The tower: square floors that narrow, an eight-sided floor between four turrets, and the spire.
  const T = [-27.2, 6.75], o = a.flat(...T), sq = (r) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([u, v]) => a.flat(T[0] + u, T[1] + v));
  for (const [z, r, h, q] of [[F, 4.05, 9, 3.8], [9, 3.75, 24, 3.45], [24, 3.4, 37, 3.2]]) m.solid(sq(r), z, sq(q), h, LIME, PALE); m.solid(sq(3.55), 36.4, sq(3.55), 37, PALE);
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { m.solid(ringOf(a.flat(T[0] + u * 3.75, T[1] + v * 3.75), 0.95, 4, turn), F, ringOf(a.flat(T[0] + u * 3.05, T[1] + v * 3.05), 0.6, 4, turn), 36, PALE); tower(m, a.flat(T[0] + u * 2.55, T[1] + v * 2.55), 8, turn, [[37, 0.85, LIME], [43, 0.85, PALE], [43.4, 0.75, LIME], [47, 0.06, LIME]]); }
  tower(m, o, 8, turn, [[37, 2.9, LIME], [44.6, 2.75, PALE], [45, 2.5, LIME], [59.4, 0.12, LIME], [60.7, 0.04, DARK]]);
  for (const b of fronts(m, o, turn)) { for (const d of [-0.9, 0.9]) { lancet(b, 3.62, d, 0.45, 17.6, 21.6); lancet(b, 3.72, d, 0.45, 10.6, 14.8); lancet(b, 3.36, d, 0.6, 28, 35); } lancet(b, 2.76, 0, 0.7, 38.4, 43.4); }
  const door = axis(m, o, turn + PI / 2); door.box(3.9, 4.7, -1.9, 1.9, F, 4.4, PALE); door.gable(3.9, 4.7, 0, 1.9, 4.4, 6.6, SLATE, PALE); lancet(door, 4.76, 0, 1.2, 0, 4.4);
  m.save("w185543041", "St Mary of the Rosary Church", "The outline is from OpenStreetMap and the 60.7 m of the spire from the page in SOURCES.md. The other heights, the windows and the colors are estimated from openly licensed photos.");
}

// Nenagh Courthouse, built in 1843: https://en.wikipedia.org/wiki/Nenagh. Its portico looks southeast over Banba Square.
{
  const m = model([52.8648653, -8.2003927]), turn = deg(-40), a = axis(m, [0, 0], turn), F = -1.5, c = 3.55, hip = (u0, u1, v0, v1, z, h) => { const w = Math.min(u1 - u0, v1 - v0) / 2, l = u1 - u0 > v1 - v0, e = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => a.at(...p, z)), r = l ? [a.at(u0 + w, (v0 + v1) / 2, h), a.at(u1 - w, (v0 + v1) / 2, h)] : [a.at((u0 + u1) / 2, v0 + w, h), a.at((u0 + u1) / 2, v1 - w, h)]; if (l) { m.face([e[0], e[1], r[1], r[0]], SLATE); m.face([e[1], e[2], r[1]], SLATE); m.face([e[2], e[3], r[0], r[1]], SLATE); m.face([e[3], e[0], r[0]], SLATE); } else { m.face([e[0], e[1], r[0]], SLATE); m.face([e[1], e[2], r[1], r[0]], SLATE); m.face([e[2], e[3], r[1]], SLATE); m.face([e[3], e[0], r[0], r[1]], SLATE); } };
  a.box(-12.4, 9, -18.5, 22.6, F, 9.4, LIME); a.box(-12.7, 9.3, -18.8, 22.9, 9, 9.6, PALE); hip(-12.7, 9.3, -18.8, 22.9, 9.6, 13); a.box(-34.8, -12.4, -6.6, 10.5, F, 8.6, LIME); hip(-34.8, -12, -6.9, 10.8, 8.6, 12);
  // The middle stands higher, with an attic behind the portico.
  a.box(1, 11.6, c - 7.3, c + 7.3, F, 12.2, LIME); a.box(1, 11.8, c - 6.6, c + 6.6, 12.2, 13.8, PALE); a.box(5, 11, c - 2, c + 2, 13.8, 14.6, PALE);
  for (let i = 0; i < 5; i++) a.box(16 + (4 - i) * 0.4, 16.4 + (4 - i) * 0.4, c - 7, c + 7, F, 0.25 + i * 0.28, PALE); a.box(11.6, 16, c - 7, c + 7, F, 1.4, PALE);
  for (const v of [-5.9, -2, 2, 5.9]) { tower(m, a.flat(15.1, c + v), 12, turn, [[1.4, 0.62, PALE], [1.8, 0.5, PALE], [9.2, 0.43, PALE], [9.21, 0.6, PALE], [9.8, 0.6, PALE]]); }
  a.box(11.6, 15.8, c - 6.6, c + 6.6, 9.8, 11.2, PALE); a.gable(11.6, 16.1, c, 6.9, 11.2, 13.9, SLATE, PALE);
  const f = axis(m, [0, 0], turn); for (const v of [-3.9, 0, 3.9]) lancet(f, 11.66, c + v, 0.9, 1.4, 5.4);
  for (const v of [-15.5, -9, 16, 20]) { pane(f, 9.06, v, 1.15, 4, 7.6, PALE); lancet(f, 9.12, v, 0.8, 4.2, 7.4); pane(f, 9.1, v, 0.6, 0.8, 1.9, DARK); } for (const v of [-18.1, -12.3, -6, 13, 18, 22.2]) f.box(9, 9.25, v - 0.35, v + 0.35, F, 9, PALE);
  for (const [t, v0, lo, hi] of [[PI / 2, 22.6, -9, 12], [-PI / 2, 18.5, -9, 12]]) { const b = axis(m, [0, 0], turn + t); for (let i = 0; i < 4; i++) { const v = (t > 0 ? 1 : -1) * (-6 + i * 5.2) * (t > 0 ? -1 : -1) * 1; const x = t > 0 ? 9.5 - i * 5 : -9.5 + i * 5; if (x > lo - 3 && x < hi) lancet(b, v0 + 0.06, t > 0 ? x : x, 0.75, 4.2, 7.4); } }
  m.save("w223955943", "Nenagh Courthouse", "The outline is from OpenStreetMap. All heights, the windows and the colors are estimated from openly licensed photos. The statue on the roof is left out.");
}

// The Franciscan Friary, a ruin from the 13th century whose east wall still stands: https://en.wikipedia.org/wiki/Nenagh.
{
  const m = model([52.8629084, -8.1966071]), a = axis(m, [0, 0], deg(4)), F = -1.5;
  gableWall(a, 15.6, 16.8, 3.1, 5.1, F, 5.6, 13, [[0.4, 0.75, 1.8, 6.4, 7.8], [3.1, 0.8, 1.8, 8.6, 10.2], [5.8, 0.75, 1.8, 6.4, 7.8]], OLD); 
  gableWall(a, -28.7, -27.6, 2.2, 5.9, F, 3.8, 8.4, [[2.2, 0.8, -0.4, 2, 2.9]], OLD); a.box(-28.6, -27.7, 0.9, 1.5, 7.2, 9.8, OLD); a.box(-28.6, -27.7, 2.9, 3.5, 7.2, 9.8, OLD); a.gable(-28.6, -27.7, 2.2, 1.4, 9.8, 11, MOSS, OLD);
  broken(a, -27.6, 15.6, 7.1, 8.2, F, [4.4, 5.2, 5, 5.8, 5.6, 6, 5.4, 5.8, 5.2, 5.9, 5.6], OLD); broken(a, -27.6, -0.2, -3.7, -2.7, F, [3.8, 3, 3.4, 2.4, 3.6, 4.2, 4], OLD); broken(a, -0.2, 15.6, -3.1, -2.1, F, [4, 4.6, 3.8, 5], OLD);
  broken(a, -0.2, 7.5, -10, -9.3, F, [2.4, 2.8, 2], OLD); a.box(-0.2, 0.5, -9.3, -3.7, F, 2.4, OLD, MOSS); a.box(6.8, 7.5, -9.3, -3.1, F, 2.2, OLD, MOSS);
  const n = axis(m, [0, 0], deg(4) + PI / 2), s = axis(m, [0, 0], deg(4) - PI / 2); for (let i = 0; i < 9; i++) { lancet(n, 8.26, 23 - i * 4.2, 0.35, 2, 4.2); lancet(s, -7.04, -23 + i * 4.2, 0.35, 2, 4.2); }
  m.save("w39012048", "Franciscan Friary", "The outline is from OpenStreetMap. The heights, the openings and the colors are estimated from openly licensed photos. The graves inside are left out.", { open: true });
}

// The Priory and Hospital of St John the Baptist at Tyone, a ruin from about 1200: https://en.wikipedia.org/wiki/Nenagh.
{
  const m = model([52.8552779, -8.184269]), a = axis(m, [0, 0], 0), F = -1.5;
  a.box(16.2, 17.8, -4.5, 4.5, F, 1.6, OLD); gableWall(a, 16.4, 17.4, 0, 4.2, 1.6, 6.2, 11.4, [[0, 0.6, 4.2, 6.2, 7.2]], OLD);
  broken(a, -17.4, 16.4, 3.2, 4.2, F, [6.4, 5.4, 4.8, 5.4, 5.2, 4.4, 5, 5.6, 6], OLD); broken(a, 8.6, 16.4, -4.2, -3.2, F, [2.6, 4.6, 6], OLD); broken(a, -17.4, -13, -4.2, -3.2, F, [6.2, 6.8, 3], OLD); broken(a, -4, 0, -4.2, -3.2, F, [1, 2.2, 1.4], OLD);
  a.box(-17.4, -16.4, -3.2, -0.8, F, 5.6, OLD, MOSS); a.box(-17.4, -16.4, 1.2, 3.2, F, 6, OLD, MOSS); const s = axis(m, [0, 0], -PI / 2), n = axis(m, [0, 0], PI / 2); for (const u of [-9, 1, 9]) { lancet(n, 4.26, -u, 0.4, 1.8, 3.8); lancet(s, -3.14, u, 0.4, 1.8, 3.8); }
  m.save("w916029642", "Tyone Abbey", "The outline is from OpenStreetMap. The heights, the broken tops of the walls and the colors are estimated from openly licensed photos. The graves inside are left out.", { open: true });
}

/** Writes a building made of sections. */
const building = (id, name, notes, sections, shapeSources) => { const dir = new URL("../buildings/", models); mkdirSync(dir, { recursive: true }); writeFileSync(new URL(`${id}.json`, dir), JSON.stringify({ id, name, by, shapeSources: [`https://www.openstreetmap.org/way/${id.slice(1)}`, ...shapeSources], notes: `Written by site/scripts/art/nenagh.mjs. ${notes}`, sections }, null, 1) + "\n"); console.log(name, sections.length, "sections"); };
const K = 111320, KX = K * cos(deg(52.8635));
/** Rectangles in a building's own straight axes: `o` is [lat, lon], and `turn` the direction of `u` in degrees counterclockwise from east. */
const frame = ([lat, lon], turn) => (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => { const t = deg(turn), x = u * cos(t) - v * sin(t), y = u * sin(t) + v * cos(t); return [+(lat + y / K).toFixed(7), +(lon + x / KX).toFixed(7)]; });

// Nenagh railway station: a stone house of two floors with a low wing and a canopy over the platform.
{
  const r = frame([52.8604932, -8.1953049], 40), more = { wall: "#a7a296", roofColor: "#676a5e" }, brick = { wall: "#8a4f42", roofColor: "#8a4f42", windows: "none" };
  building("w30634981", "Nenagh railway station", "The canopy and the split between two floors and one are read from openly licensed photos. All heights and colors are estimated from them.", [
    { outline: r(-0.3, 19.6, -1.5, 7.7), top: 9.6, roof: "pointed", roofHeight: 2.6, ...more, windows: "separate" },
    { outline: r(-36.3, -0.3, -5.7, 3), top: 6, roof: "gable", roofHeight: 2.4, ...more, windows: "separate" },
    { outline: r(1.5, 15.6, -5.6, -1.5), base: 3.3, top: 3.7, ...more, windows: "none" }, ...[2, 6.4, 10.8, 15.2].map((u) => ({ outline: r(u - 0.12, u + 0.12, -5.3, -5.06), top: 3.3, wall: "#3f5a55", roofColor: "#3f5a55", windows: "none" })),
    ...[5.2, 9.7, 14.2].map((u) => ({ outline: r(u - 0.5, u + 0.5, 2.1, 4.1), base: 8, top: 11, ...brick })),
  ], ["https://commons.wikimedia.org/wiki/File:Nenagh_railway_station,_County_Tipperary_(geograph_6348180).jpg", "https://commons.wikimedia.org/wiki/File:Nenagh_Railway_Station_and_car_park,_Thurles_Road,_Nenagh,_Co._Tipperary_(geograph_3474730).jpg"]);
}

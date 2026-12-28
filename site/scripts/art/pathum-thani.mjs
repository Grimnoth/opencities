// Landmarks of Pathum Thani as light 3D models: the old provincial hall, Wat Makham, the Pathum Thani 1 Bridge, Wat Hong Pathummawat and the city pillar shrine.
// Outlines are from OpenStreetMap and Overture. The hall and Wat Makham are old and drawn with some detail. The others are modern or undated, so they are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/pathum-thani.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/pathum-thani/models/", import.meta.url);
if (!by) throw new Error("Give your GitHub username.");
mkdirSync(models, { recursive: true });
const { cos, sin, PI, SQRT2: Q } = Math, KY = 111320, deg = (d) => (d * PI) / 180;
const WHITE = "#eceae4", CREAM = "#ebe4cf", SHADE = "#d3d0c8", GOLD = "#cf9f2e", BRIGHT = "#e3ba48", RED = "#98402f", TILE = "#8b4735", EDGE = "#5b6259", STONE = "#a89a86", CONCRETE = "#bab6ac", STEEL = "#a9afb1", DARK = "#5a3b32";

/** A light model: corners in decimeters east, up and north of a spot, and faces by color. `zero` is the height that its own zero stands for. */
function model([lat, lon], zero = 0) {
  const corners = [], faces = new Map(), of = (color) => faces.get(color) ?? faces.set(color, []).get(color), put = ([e, n], up) => corners.push([e, up - zero, n].map((v) => Math.round(v * 10))) - 1;
  return {
    /** Corners as [east, north, up], counterclockwise as seen from outside. */
    face(points, color) { const p = points.map(([e, n, up]) => put([e, n], up)), f = of(color); for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1]); },
    /** A solid between two rings, counterclockwise from above, with a flat top. */
    solid(low, a, high, b, color, top = color) { const f = of(color), p = low.map((q) => put(q, a)), t = high.map((q) => put(q, b)), n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(p[i], p[j], t[j], p[i], t[j], t[i]); } const g = of(top); for (let i = 1; i + 1 < n; i++) g.push(t[0], t[i], t[i + 1]); },
    save(id, name, notes, more = {}) {
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/pathum-thani.mjs. ${notes}` }) + "\n");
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


const S = SHADE, PEACH = "#e2b083", CLAY = "#a8583a", BEAM = "#7a3a36";

// The old provincial hall of 1917: a peach-colored house with a hipped roof, and a porch of three arches under a curved gable.
{
  const m = model([14.01971, 100.534274]), a = axis(m, [0, 0], deg(4)), F = 1.1, E = 7, P = 7.6;
  a.box(-18.4, 5.1, -8.2, 8.2, -1, F, S); a.box(-18.4, 5.1, -8.2, 8.2, F, E, PEACH);
  // Windows with brown shutters, and white bands around the house.
  for (let i = 0; i < 6; i++) { const u = -16.2 + i * 3.8; a.box(u - 0.6, u + 0.6, -8.28, 8.28, F + 1, F + 3.6, DARK); a.box(u - 0.8, u + 0.8, -8.32, 8.32, F + 3.6, F + 3.8, WHITE); }
  for (const v of [-6.3, -2.1, 2.1, 6.3]) { a.box(-18.48, -18.3, v - 0.6, v + 0.6, F + 1, F + 3.6, DARK); if (Math.abs(v) > 5) a.box(5, 5.18, v - 0.5, v + 0.5, F + 1, F + 3.6, DARK); }
  a.box(-18.6, 5.3, -8.4, 8.4, F + 4.7, F + 4.95, WHITE);
  // A hipped roof.
  { const o = 0.9, x0 = -18.4 - o, x1 = 5.1 + o, y = 8.2 + o, top = 11.4, L = [[x0, -y], [x1, -y], [x1, y], [x0, y]].map((q) => a.at(...q, E + 0.15)), p = a.at(x0 + y, 0, top), q = a.at(x1 - y, 0, top); a.box(x0, x1, -y, y, E - 0.1, E + 0.15, WHITE); m.face([L[0], L[1], q, p], CLAY); m.face([L[2], L[3], p, q], CLAY); m.face([L[1], L[2], q], CLAY); m.face([L[3], L[0], p], CLAY); }
  // The porch: its front wall is cut by three round arches.
  const u0 = 5.1, u1 = 8.3, W = 4.4, arches = [-2.75, 0, 2.75], r = 1.02, spring = F + 2.9;
  a.box(u0, u1, -W, W, -1, F, S);
  for (const [v0, v1] of [[-W, arches[0] - r], [arches[0] + r, arches[1] - r], [arches[1] + r, arches[2] - r], [arches[2] + r, W]]) a.box(u1 - 0.5, u1, v0, v1, F, spring, PEACH);
  for (const s of [1, -1]) { a.box(u0, u0 + 0.7, s * W - 0.25, s * W + 0.25, F, P, PEACH); a.box(u1 - 0.9, u1, s * W - 0.25, s * W + 0.25, F, P, PEACH); }
  const arc = [...arches].flatMap((c) => Array.from({ length: 9 }, (_, i) => { const t = PI - (PI * i) / 8; return [c + r * cos(t), spring + r * sin(t)]; })), line = [[-W, spring], ...arc, [W, spring]];
  for (let i = 0; i + 1 < line.length; i++) { const [v, z] = line[i], [w, y] = line[i + 1]; if (w - v < 0.01) continue; for (const [u, s] of [[u1, 1], [u1 - 0.5, -1]]) { const f = [a.at(u, v, z), a.at(u, w, y), a.at(u, w, P), a.at(u, v, P)]; m.face(s > 0 ? f : f.reverse(), PEACH); } m.face([a.at(u1 - 0.5, v, z), a.at(u1 - 0.5, w, y), a.at(u1, w, y), a.at(u1, v, z)], S); }
  for (const s of [1, -1]) a.box(u0, u1, s * W - 0.2, s * W + 0.2, P - 1.6, P, PEACH);
  a.box(u0, u1 + 0.15, -W - 0.35, W + 0.35, P, P + 0.3, WHITE); a.box(u0, u0 + 0.08, -W + 0.3, W - 0.3, F, P - 0.1, "#a8794f"); a.box(u0 + 0.01, u0 + 0.16, -0.8, 0.8, F, F + 3, DARK);
  for (const c of arches) { a.box(u1 - 0.35, u1 - 0.15, c - r, c + r, F, F + 0.15, WHITE); a.box(u1 - 0.38, u1 - 0.12, c - r, c + r, F + 0.85, F + 1, WHITE); for (let i = 0; i < 5; i++) { const v = c - 0.8 + i * 0.4; a.box(u1 - 0.32, u1 - 0.18, v - 0.07, v + 0.07, F + 0.1, F + 0.9, WHITE); } }
  // The railing on top, and a plain curved gable in the middle.
  for (const s of [1, -1]) { const [v0, v1] = s > 0 ? [1.6, W + 0.2] : [-W - 0.2, -1.6]; a.box(u1 - 0.4, u1, v0, v1, P + 1.15, P + 1.35, WHITE); for (let v = v0 + 0.25; v < v1; v += 0.42) a.box(u1 - 0.28, u1 - 0.12, v - 0.08, v + 0.08, P + 0.3, P + 1.2, WHITE); a.box(u1 - 0.55, u1 + 0.05, s * (W + 0.05) - 0.3, s * (W + 0.05) + 0.3, P + 0.3, P + 1.75, PEACH, WHITE); }
  a.prism([[-1.6, P + 0.3], [1.6, P + 0.3], [1.6, P + 2.4], ...Array.from({ length: 7 }, (_, i) => [1.35 * cos((PI * i) / 6), P + 2.4 + 1.25 * sin((PI * i) / 6)]), [-1.6, P + 2.4]], u1 - 0.5, u1 - 0.02, PEACH);
  m.save("w1038670621", "Old Pathum Thani Provincial Hall", `The outline is from OpenStreetMap. The year on its front is B.E. 2460, or 1917. The porch, the colors and the height of about 11 m are estimated from "วัดมะขาม3.jpg" and "วัดมะขาม5.jpg" on Wikimedia Commons, which show this hall in spite of their names. The emblem and the letters on the front are left out. No open picture of the other sides was found, so their windows and the roof are guesses.`);
}

// Wat Makham: its old whitewashed hall, with thick columns all around and two tiers of orange tiles.
{
  const m = model([14.003685, 100.542049]), a = axis(m, [0, 0], deg(2)), Z = 2, E = 5.2, l = 12, w = 6.3;
  a.box(-l - 0.5, l + 0.5, -w - 0.5, w + 0.5, -1, 1.1, "#d9d5ca", WHITE); a.box(-l - 0.2, l + 0.2, -w - 0.2, w + 0.2, 1.1, Z, WHITE, S);
  const col = (u, v) => a.box(u - 0.5, u + 0.5, v - 0.5, v + 0.5, Z, E, WHITE), nu = 7, nv = 4, pu = (i) => -l + 0.6 + ((2 * l - 1.2) * i) / (nu - 1), pv = (i) => -w + 0.6 + ((2 * w - 1.2) * i) / (nv - 1);
  for (let i = 0; i < nu; i++) for (const v of [pv(0), pv(nv - 1)]) col(pu(i), v);
  for (let i = 1; i < nv - 1; i++) for (const u of [pu(0), pu(nu - 1)]) col(u, pv(i));
  // Low walls between the columns, open at the steps.
  for (let i = 0; i + 1 < nu; i++) for (const s of [1, -1]) if (!(s < 0 && i === 3)) a.box(pu(i), pu(i + 1), s * (w - 0.6) - 0.18, s * (w - 0.6) + 0.18, Z, Z + 0.95, WHITE);
  for (const s of [1, -1]) a.box(s * (l - 0.6) - 0.18, s * (l - 0.6) + 0.18, -w + 0.6, w - 0.6, Z, Z + 0.95, WHITE);
  a.box(-l + 3, l - 3, -w + 2.6, w - 2.6, Z, 7.6, WHITE); const door = (pu(3) + pu(4)) / 2; a.box(door - 0.7, door + 0.7, -w + 2.52, -w + 2.7, Z, Z + 2.5, DARK);
  for (const i of [0, 1, 2, 4, 5]) { const u = Math.max(-l + 4.2, Math.min(l - 4.2, (pu(i) + pu(i + 1)) / 2)); a.box(u - 0.45, u + 0.45, -w + 2.54, w - 2.54, Z + 0.9, Z + 2.4, DARK); }
  for (let i = 0; i < 5; i++) a.box(door - 1.1, door + 1.1, -w - 0.5 - (i + 1) * 0.42, -w - 0.4 - i * 0.42, -1, Z - (i + 0.6) * 0.38, S);
  for (const s of [1, -1]) tower(m, a.flat(door + s * 1.35, -w + 0.2), 8, 0, [[Z, 0.4, WHITE], [Z + 1.3, 0.4, WHITE], [Z + 1.5, 0.5, WHITE], [Z + 1.9, 0.35, WHITE], [Z + 2.5, 0.04, WHITE]]);
  // The lower roof goes all around. The gable stands on it.
  a.skirt(-l - 1, l + 1, -w - 1, w + 1, E, 7.2, 3.6, CLAY, BEAM); a.box(-l + 2.7, l - 2.7, -w + 2.7, w - 2.7, 7.1, 7.7, BEAM); a.gable(-l + 2.3, l - 2.3, 0, w - 2.1, 7.6, 11.4, CLAY, WHITE);
  for (const u of [-l + 2.2, l - 2.5]) for (const s of [1, -1]) a.prism(s > 0 ? [[4.2, 7.6], [4.35, 7.95], [0, 11.75], [0, 11.4]] : [[0, 11.4], [0, 11.75], [-4.35, 7.95], [-4.2, 7.6]], u, u + 0.3, WHITE);
  m.save("w480005963", "Wat Makham", `The old hall. The outline is from OpenStreetMap, and that it belongs to this hall is our reading of the photos. The temple is from about 1627, with a hall from the late Ayutthaya period, according to https://th.wikipedia.org/wiki/วัดมะขาม_(จังหวัดปทุมธานี). The columns, the roofs, the colors and the height of about 12 m are estimated from "Wat Makham, Pathum Thani 1.jpg", "Wat Makham, Pathum Thani 2.jpg" and "วัดมะขาม อ.เมือง จ.ปทุมธานี (15).jpg" on Wikimedia Commons. The stucco on the gables is left out.`);
}

// The Pathum Thani 1 Bridge of 1984: a plain concrete girder bridge.
{
  const A = [14.0280493, 100.5368423], B = [14.0240339, 100.5407732], KX = KY * cos(deg(14.026)), go = [(B[1] - A[1]) * KX, (B[0] - A[0]) * KY], long = Math.hypot(...go), TOP = 10.6, LOW = 2.2, half = long / 2, N = 44;
  const m = model([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], TOP), a = axis(m, [0, 0], Math.atan2(go[1], go[0])), road = (s) => TOP - (TOP - LOW) * Math.max(0, (Math.abs(s) - 60) / (half - 60)) ** 1.35, cuts = Array.from({ length: N + 1 }, (_, i) => -half + (long * i) / N);
  const beam = (v0, v1, top, under, color) => { for (let i = 0; i < N; i++) { const s = cuts[i], t = cuts[i + 1], p = (x, v, h) => a.at(x, v, road(x) + h); m.face([p(s, v0, top), p(t, v0, top), p(t, v1, top), p(s, v1, top)], color); m.face([p(s, v1, under), p(t, v1, under), p(t, v0, under), p(s, v0, under)], color); m.face([p(s, v0, under), p(t, v0, under), p(t, v0, top), p(s, v0, top)], color); m.face([p(t, v1, under), p(s, v1, under), p(s, v1, top), p(t, v1, top)], color); } };
  for (const s of [1, -1]) { const q = (x, y) => (s > 0 ? [x, y] : [-y, -x]); beam(...q(0.6, 13), -0.12, -0.55, CONCRETE); beam(...q(2.6, 5), -0.55, -2.1, CONCRETE); beam(...q(8.6, 11), -0.55, -2.1, CONCRETE); beam(...q(11.4, 12.7), 0.15, -0.12, S); beam(...q(12.75, 13), 1, -0.12, S); beam(...q(0.6, 0.85), 0.8, -0.12, S); }
  for (const s of [-225, -190, -155, -119.5, -60, 60, 119.5, 155, 190, 225]) { const h = road(s) - 2.1; for (const v of [-6.8, 6.8]) { a.box(s - 0.8, s + 0.8, v - 4.6, v + 4.6, h - 1.2, h, CONCRETE); a.box(s - 0.7, s + 0.7, v - 2.6, v + 2.6, -3, h - 1.2, CONCRETE); } if (Math.abs(s) < 100) a.box(s - 2.4, s + 2.4, -12.5, 12.5, -3, 0.9, S); }
  const spot = (s) => [A[0] + ((B[0] - A[0]) * (s + half)) / long, A[1] + ((B[1] - A[1]) * (s + half)) / long].map((v) => Math.round(v * 1e6) / 1e6);
  m.save("w965047592", "Pathum Thani 1 Bridge", `A simple shape. The line is from OpenStreetMap. The bridge opened in 1984. Its 239.1 m over the river, 360 m of ramps and height of 7.8 m above sea level are from https://th.wikipedia.org/wiki/สะพานปทุมธานี. No open picture was found, so the spans, the piers and the road's height of about 10.6 m are guesses.`, { open: true, road: { height: TOP, width: 26, ends: [spot(-half), spot(half)], along: Array.from({ length: 21 }, (_, i) => { const s = -half + (long * i) / 20; return [...spot(s), Math.round(road(s) * 100) / 100]; }) } });
}

// Wat Hong Pathummawat: a simple shape of its hall, high on a terrace. The hall's boundary was granted in 1981, so it counts as modern. Please keep it plain.
{
  const m = model([14.024251, 100.535315]), a = axis(m, [0, 0], deg(161)), Z = 3.4;
  a.box(-10.8, 10.8, -6.8, 6.8, -1, Z, WHITE, S); for (const s of [1, -1]) { a.box(-10.8, 10.8, s * 6.65 - 0.12, s * 6.65 + 0.12, Z, Z + 0.95, WHITE); for (const [v0, v1] of [[-6.8, -1.6], [1.6, 6.8]]) a.box(s * 10.65 - 0.12, s * 10.65 + 0.12, v0, v1, Z, Z + 0.95, WHITE); }
  for (const s of [1, -1]) steps(a, s * 10.7, s * 16, 1.5, 0, Z, STONE, 7);
  a.box(-6.6, 6.6, -4.4, 4.4, Z, Z + 6.6, PEACH); for (const u of [-9.3, 9.3]) for (const v of [-4.2, -1.9, 1.9, 4.2]) a.box(u - 0.28, u + 0.28, v - 0.28, v + 0.28, Z, Z + 6.8, PEACH);
  for (const s of [1, -1]) for (const v of [-2.4, 2.4]) { const [x, y] = s > 0 ? [6.6, 6.68] : [-6.68, -6.6]; a.box(x, y, v - 0.8, v + 0.8, Z, Z + 3.4, DARK); }
  for (const [u, w, e, r] of [[10.2, 5.8, Z + 6, Z + 10.4], [8, 4.6, Z + 7.6, Z + 11.8], [5.4, 3.5, Z + 9, Z + 13]]) a.gable(-u, u, 0, w, e, r, RED, "#b9825c");
  m.save("n4571891590", "Wat Hong Pathummawat", `A simple shape, because the temple is from 1774 but its hall's boundary was granted in 1981 (https://th.wikipedia.org/wiki/วัดหงษ์ปทุมาวาส), so the carvings and figures are left out. The outline is from Overture Maps, and that it belongs to this hall is our guess. The terrace, the roofs, the colors and the height of about 16 m are estimated from "วัดหงษ์ปทุมาวาส 01.jpg" on Wikimedia Commons.`, { source: "https://docs.overturemaps.org/attribution/" });
}

// The city pillar shrine, a plain square hall with a stepped roof.
{
  const m = model([14.02082, 100.5251]), T = deg(-10), a = axis(m, [0, 0], T), b = axis(m, [0, 0], T + PI / 2);
  a.box(-6.6, 6.6, -6.6, 6.6, -1, 1, SHADE); a.box(-4, 4, -4, 4, 1, 5.4, WHITE); a.box(-4.06, 4.06, -1, 1, 1, 3.8, DARK); a.box(-1, 1, -4.06, 4.06, 1, 3.8, DARK);
  for (const u of [-5.4, 5.4]) for (const v of [-5.4, 5.4]) a.box(u - 0.3, u + 0.3, v - 0.3, v + 0.3, 1, 5.4, WHITE);
  a.skirt(-6.3, 6.3, -6.3, 6.3, 5.4, 7.2, 2.7, TILE, WHITE); a.gable(-4.6, 4.6, 0, 3.1, 6.9, 9.6, TILE, WHITE); b.gable(-4.6, 4.6, 0, 3.1, 6.9, 9.6, TILE, WHITE);
  tower(m, [0, 0], 4, T, [[8.7, 1.3 * Q, WHITE], [10.6, 1.1 * Q, GOLD], [14.5, 0.05, GOLD]]);
  m.save("n891271924", "Pathum Thani City Pillar Shrine", "A simple shape, because no page gives the year of this shrine. Its spot is from OpenStreetMap. Neither OpenStreetMap nor Overture has its outline, and no open picture was found, so its size, the height of about 15 m, the roof and the colors are guesses.");
}

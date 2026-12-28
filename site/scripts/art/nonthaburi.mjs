// Landmarks of Nonthaburi as light 3D models: the old provincial hall, Wat Chaloem Phra Kiat, Wat Khema Phirataram, the Maha Chesadabodindranusorn Bridge and the city pillar shrine.
// Outlines are from OpenStreetMap and Overture. The halls and chedis are old and drawn with some detail. The bridge and the shrine are modern or undated, so they are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/nonthaburi.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/nonthaburi/models/", import.meta.url);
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
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/nonthaburi.mjs. ${notes}` }) + "\n");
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


const S = SHADE, RAIL = "#b08a4a", GRAY = "#6f6a64", PALE = "#e6e8e2", ROOF = "#dcd6cb", RIM = "#a8483a", GREEN = "#7f9a62", TEAL = "#6f9c8d", DIM = "#8b8880";

// The Old Nonthaburi Provincial Hall of 1910: seven wooden buildings on two floors, joined by covered galleries around a court.
{
  const m = model([13.84173, 100.49224]), T = deg(14.3), a = axis(m, [0, 0], T), b = axis(m, [0, 0], T + PI / 2), F = 0.5, MID = 4.3;
  /** A wing between u0 and u1, v0 and v1. Posts stand around it, and a hipped roof covers it. */
  const wing = (u0, u1, v0, v1, eave, top, hip = true) => {
    const long = u1 - u0 > v1 - v0, w = Math.min(u1 - u0, v1 - v0) / 2, d = Math.min(2.2, w * 0.45);
    a.box(u0, u1, v0, v1, -1, F, S); a.box(u0 + d, u1 - d, v0 + d, v1 - d, F, eave, "#cfc9b4");
    a.box(u0, u1, v0, v1, MID - 0.35, MID, PALE);
    // Louvers under both ceilings, and the railing of the upper floor.
    for (const [z, h, c, t] of [[MID - 1.35, 1, "#c5cbc3", 0.1], [eave - 1.25, 1.25, "#c5cbc3", 0.1], [MID, 0.95, RAIL, 0.08]]) { a.box(u0, u1, v0, v0 + t, z, z + h, c); a.box(u0, u1, v1 - t, v1, z, z + h, c); a.box(u0, u0 + t, v0, v1, z, z + h, c); a.box(u1 - t, u1, v0, v1, z, z + h, c); }
    const nu = Math.max(1, Math.round((u1 - u0) / 3.8)), nv = Math.max(1, Math.round((v1 - v0) / 3.8)), post = (u, v) => a.box(u - 0.13, u + 0.13, v - 0.13, v + 0.13, F, eave, WHITE);
    for (let i = 0; i <= nu; i++) for (const v of [v0 + 0.05, v1 - 0.05]) post(u0 + ((u1 - u0) * i) / nu, v);
    for (let i = 1; i < nv; i++) for (const u of [u0 + 0.05, u1 - 0.05]) post(u, v0 + ((v1 - v0) * i) / nv);
    const o = 0.9, [x0, x1, y0, y1] = [u0 - o, u1 + o, v0 - o, v1 + o], in1 = hip ? w + o : 0, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
    a.box(x0, x1, y0, y1, eave - 0.05, eave + 0.2, PALE);
    const low = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((q) => a.at(...q, eave + 0.2)), p = long ? a.at(x0 + in1, cv, top) : a.at(cu, y0 + in1, top), q = long ? a.at(x1 - in1, cv, top) : a.at(cu, y1 - in1, top);
    if (long) { m.face([low[0], low[1], q, p], GRAY); m.face([low[2], low[3], p, q], GRAY); m.face([low[1], low[2], q], hip ? GRAY : PALE); m.face([low[3], low[0], p], hip ? GRAY : PALE); }
    else { m.face([low[1], low[2], q, p], GRAY); m.face([low[3], low[0], p, q], GRAY); m.face([low[0], low[1], p], hip ? GRAY : PALE); m.face([low[2], low[3], q], hip ? GRAY : PALE); }
  };
  // The galleries come first and are lower than the seven buildings.
  wing(-39.6, -34.4, 4.4, 17.5, 7.7, 9.3, false); wing(-39.4, -34.4, -33.2, -20.2, 7.7, 9.3, false); wing(-0.2, 22.6, 52.7, 57.7, 7.7, 9.3, false); wing(-0.3, 20.9, -73, -68, 7.7, 9.3, false); wing(47.2, 52.4, 8.5, 17.3, 7.7, 9.3, false);
  wing(-48.3, -34.4, -20.2, 4.4, 8.4, 13.4);
  wing(-39.4, -25.2, 17.5, 57.8, 8.2, 12.6); wing(-25.2, -0.2, 42.8, 57.8, 8.2, 12.4); wing(22.6, 47.4, 42.8, 57.7, 8.2, 12.4); wing(47.4, 61.6, 17.3, 59.9, 8.2, 12.6); wing(47.5, 64, -25.7, 8.5, 8.2, 12.6);
  wing(-39.3, -25.3, -73, -33.2, 8.2, 12.6); wing(-25.3, -0.3, -73, -58.7, 8.2, 12.4);
  // The gabled front toward the river.
  a.box(-51.3, -48.2, -13.7, -2.1, -1, F, S); for (const v of [-13.5, -9.8, -6, -2.3]) a.box(-51.2, -50.9, v - 0.14, v + 0.14, F, 8.4, WHITE);
  a.box(-51.3, -48.2, -13.7, -2.1, MID - 0.35, MID, PALE); a.box(-51.3, -51.2, -13.7, -2.1, MID, MID + 0.95, RAIL); a.box(-51.3, -51.2, -13.7, -2.1, 7.1, 8.4, "#c5cbc3");
  a.gable(-52.1, -41.5, -7.9, 7, 8.4, 11.9, GRAY, PALE);
  m.save("w377171256", "Old Nonthaburi Provincial Hall", `The outline is from OpenStreetMap. The hall was built in 1910, according to https://travel.trueid.net/detail/GA9J3yOomopW. The two floors, the posts, railings and roofs and the height of about 13 m are estimated from "Nonthaburi1.jpg" and "ศาลากลางเก่า 450 ปี สไตล์ยุโรป.jpg" on Wikimedia Commons. The sides away from the river are drawn like the front.`, { replaces: ["w975391304"], open: true });
}

/** An old temple hall with columns all around: `l` and `w` are half the length and width of its columns, `Z` its floor. */
function temple(m, a, l, w, Z, eave, top, { nu, nv, gable, tile, rim, trim = GOLD }) {
  a.box(-l - 0.5, l + 0.5, -w - 0.5, w + 0.5, Z - 1.1, Z, WHITE, S);
  const col = (u, v) => { const r = (h) => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([x, y]) => a.flat(u + x, v + y)); m.solid(r(0.55), Z, r(0.55), eave, WHITE); };
  for (let i = 0; i < nu; i++) for (const v of [-w + 0.6, w - 0.6]) col(-l + 0.6 + ((2 * l - 1.2) * i) / (nu - 1), v);
  for (let i = 1; i < nv - 1; i++) for (const u of [-l + 0.6, l - 0.6]) col(u, -w + 0.6 + ((2 * w - 1.2) * i) / (nv - 1));
  const cu = l - 3.4, cw = w - 2.9; a.box(-cu, cu, -cw, cw, Z, eave, WHITE);
  for (const s of [1, -1]) for (const v of [-cw * 0.5, cw * 0.5]) { const [x, y] = s > 0 ? [cu, cu + 0.12] : [-cu - 0.12, -cu]; a.box(x, y, v - 1.3, v + 1.3, Z, Z + 4.6, trim); const [p, q] = s > 0 ? [cu, cu + 0.2] : [-cu - 0.2, -cu]; a.box(p, q, v - 0.9, v + 0.9, Z, Z + 3.9, DARK); }
  for (let i = 1; i < nu - 3; i += 2) { const u = -cu + ((2 * cu) * (i + 0.5)) / (nu - 2); a.box(u - 0.6, u + 0.6, -cw - 0.1, cw + 0.1, Z + 1.4, Z + 4.2, DARK); }
  // A low roof all around, and three steps of gables above it.
  const h = top - eave, e = 1.5; a.skirt(-l - e, l + e, -w - e, w + e, eave, eave + h * 0.2, w * 0.34, tile, rim);
  const steps = [[l - 1.6, 0.8, 0.17, 0.84], [l - 5, 0.8, 0.21, 0.92], [l - 9, 0.8, 0.25, 1]];
  for (const [u, k, lo, hi] of steps) { const W = w * k, E = eave + h * lo, R = eave + h * hi; a.gable(-u, u, 0, W, E, R, tile, gable);
    for (const s of [1, -1]) for (const t of [1, -1]) { const x0 = s > 0 ? u - 0.1 : -u - 0.25, x1 = x0 + 0.35; a.prism(t > 0 ? [[W, E], [W + 0.15, E + 0.5], [0, R + 0.55], [0, R]] : [[0, R], [0, R + 0.55], [-W - 0.15, E + 0.5], [-W, E]], x0, x1, rim === RIM ? "#d9c88c" : rim); }
    for (const s of [1, -1]) { const x = s * (u + 0.1); m.solid([[-0.18, -0.18], [0.18, -0.18], [0.18, 0.18], [-0.18, 0.18]].map(([p, q]) => a.flat(x + p, q)), R, [[-0.03, -0.03], [0.03, -0.03], [0.03, 0.03], [-0.03, 0.03]].map(([p, q]) => a.flat(x + s * 0.5 + p, q)), R + 2, trim); } }
}
/** Little boundary shrines, white with a pointed roof. */
const niche = (m, p, turn, z) => tower(m, p, 4, turn, [[z - 1.5, 1.25 * Q, WHITE], [z + 0.4, 1.05 * Q, WHITE], [z + 2.6, 0.95 * Q, S], [z + 2.61, 1.2 * Q, WHITE], [z + 3.3, 0.6 * Q, WHITE], [z + 4.4, 0.08, WHITE]]);

// Wat Chaloem Phra Kiat, finished in 1858: the ordination hall, the two halls beside it and the white chedi behind.
{
  const m = model([13.84832, 100.484599]), a = axis(m, [0, 0], deg(63));
  a.box(-20.4, 20.4, -12.2, 12.2, -1, 1.5, WHITE, S); a.box(-19.6, 19.6, -11.5, 11.5, 1.5, 2.3, TEAL, S);
  for (const u of [-20, 20]) for (const v of [-11.8, 0, 11.8]) if (v) niche(m, a.flat(u, v), a.turn, 1.6);
  for (const v of [-11.8, 11.8]) niche(m, a.flat(0, v), a.turn, 1.6);
  for (const v of [-5.2, 5.2]) for (const s of [1, -1]) for (let i = 0; i < 5; i++) { const u = 20.3 + i * 0.7, x = s > 0 ? [u, u + 0.7] : [-u - 0.7, -u]; a.box(...x, v - 1.6, v + 1.6, -1, 2 - i * 0.42, RED); }
  temple(m, a, 17.2, 9.2, 3.2, 13.2, 22.5, { nu: 11, nv: 6, gable: GREEN, tile: ROOF, rim: RIM });
  m.save("w658053753", "Wat Chaloem Phra Kiat", `The ordination hall. The outline is from OpenStreetMap. The temple was finished in 1858, according to https://en.wikipedia.org/wiki/Wat_Chaloem_Phra_Kiat_Worawihan. The columns, the roofs, the height of about 24 m and the colors are estimated from "พระอุโบสถวัดเฉลิมพระเกียรติวรวิหาร.jpg" and "วัดเฉลิมพระเกียรติวรวิหาร อ.เมือง จ.นนทบุรี (1).jpg" on Wikimedia Commons. The flowers on the gables are left out.`);
}
for (const [id, at, name] of [["w681113464", [13.848438, 100.484253], "Wihan Sila Khao of Wat Chaloem Phra Kiat"], ["w681113465", [13.84814, 100.484855], "Sermon Hall of Wat Chaloem Phra Kiat"]]) {
  const m = model(at), a = axis(m, [0, 0], deg(62)); a.box(-14.1, 14.1, -10.9, 10.9, -1, 0.7, S);
  temple(m, a, 12.6, 8.2, 1.3, 7.2, 14.6, { nu: 8, nv: 5, gable: "#d8d4c8", tile: ROOF, rim: RIM, trim: "#d5cfbf" });
  m.save(id, name, `The outline is from OpenStreetMap, and the temple was finished in 1858, according to https://en.wikipedia.org/wiki/Wat_Chaloem_Phra_Kiat_Worawihan. Which of the two side halls is which is our reading of the photos. The columns, the roofs, the height of about 16 m and the colors are estimated from "วัดเฉลิมพระเกียรติ นนทบุรี - panoramio.jpg" on Wikimedia Commons.`);
}
/** The upper part of a bell-shaped chedi, from `z` to `top`: bell, square box, ringed spire. `r` is the bell's radius at its foot. */
const bell = (m, c, turn, r, z, top, n = 20) => {
  const h = top - z, y = (t) => z + h * t; tower(m, c, n, 0, [[y(0), r, WHITE], [y(0.03), r * 0.95, WHITE], [y(0.12), r * 0.86, WHITE], [y(0.22), r * 0.79, WHITE], [y(0.28), r * 0.66, WHITE], [y(0.3), r * 0.5, WHITE]]);
  tower(m, c, 4, turn, [[y(0.285), r * 0.52 * Q, WHITE], [y(0.34), r * 0.52 * Q, WHITE], [y(0.341), r * 0.62 * Q, S], [y(0.36), r * 0.62 * Q, WHITE]]);
  const rings = [[y(0.36), r * 0.42, S], [y(0.39), r * 0.42, S]], N = 12; for (let i = 0; i < N; i++) { const t = i / N, q = r * 0.52 * (1 - t * 0.8), lo = 0.39 + 0.36 * t; rings.push([y(lo) + 0.001, q, WHITE], [y(lo + 0.02), q, S], [y(lo + 0.021), q * 0.86, S]); }
  tower(m, c, 10, 0, [...rings, [y(0.751), r * 0.1, WHITE], [y(1), 0.05, WHITE]]);
};
{
  const m = model([13.847949, 100.484408]), rings = [[-1, 9.3, WHITE], [1.6, 9.3, WHITE]];
  // Round steps up to the bell.
  for (const [z, r] of [[1.6, 9], [4, 8.6], [6.2, 8.1], [8.2, 7.5], [10, 6.9], [11.6, 6.3], [13, 5.7]]) rings.push([z + 0.001, r, WHITE], [z + 1.1, r - 0.25, S], [z + 1.35, r - 0.05, WHITE], [z + 1.6, r - 0.3, WHITE]);
  tower(m, [0, 0], 24, 0, [...rings, [14.9, 5.2, WHITE]]); bell(m, [0, 0], deg(62), 5.1, 14.8, 45, 24);
  m.save("w682056153", "Chedi of Wat Chaloem Phra Kiat", `The outline is from OpenStreetMap. The height of 45 m is from https://en.wikipedia.org/wiki/Wat_Chaloem_Phra_Kiat_Worawihan, which also says that the temple was finished in 1858. The steps, the bell and the spire are estimated from "CHEDI@วัดเฉลิมพระเกียรติ นนทบุรี - panoramio.jpg" and "WAT CHALOEM PHRAKIAT WORAWIHAN IN THAILAND.jpg" on Wikimedia Commons.`);
}

// Wat Khema Phirataram: the great chedi from the time of King Mongkut, and the ordination hall in front of it.
{
  const m = model([13.82181, 100.503867]), T = deg(177), a = axis(m, [0, 0], T);
  a.box(-9.5, 9.5, -9.6, 9.6, -1, 0.9, WHITE, S); a.box(-8.7, 8.7, -8.7, 8.7, 0.9, 5.4, WHITE, S);
  for (const s of [1, -1]) { a.box(-8.7, 8.7, s * 8.6 - 0.12, s * 8.6 + 0.12, 5.4, 6.3, "#cf9a45", WHITE); a.box(s * 8.6 - 0.12, s * 8.6 + 0.12, -8.7, 8.7, 5.4, 6.3, "#cf9a45", WHITE); for (const t of [-5.8, -2, 2, 5.8]) { a.box(s * 8.72 - 0.05, s * 8.72 + 0.05, t - 0.6, t + 0.6, 1.4, 4, DARK); a.box(t - 0.6, t + 0.6, s * 8.72 - 0.05, s * 8.72 + 0.05, 1.4, 4, DARK); } }
  const rings = []; for (const [z, r] of [[5.4, 6.5], [7.1, 5.9], [8.8, 5.3], [10.4, 4.7], [11.8, 4.1]]) rings.push([z + 0.001, r, WHITE], [z + 1, r - 0.2, S], [z + 1.25, r + 0.05, WHITE], [z + 1.5, r - 0.35, WHITE]);
  tower(m, [0, 0], 8, T, [...rings, [13.4, 3.7, WHITE]]); bell(m, [0, 0], T, 3.4, 13.3, 32);
  for (const u of [-7, 7]) for (const v of [-7, 7]) { const c = a.flat(u, v); tower(m, c, 8, T, [[5.4, 1.5, WHITE], [6.4, 1.3, S], [6.41, 1.4, WHITE], [7.4, 1, S], [7.41, 1.1, WHITE], [8.2, 0.9, WHITE]]); bell(m, c, T, 0.85, 8.1, 13.4, 10); }
  m.save("w1551912029", "Wat Khema Phirataram", `The great chedi. The outline is from OpenStreetMap. The temple is older than the nineteenth century, and its restorations of that time are on https://th.wikipedia.org/wiki/วัดเขมาภิรตารามราชวรวิหาร. No published height was found. The height of about 32 m, the steps, the four small chedis and the colors are estimated from "วัดเขมาภิตาราม.jpg" and "วัดเขมาภิรตารามราชวรวิหาร อ.เมือง จ.นนทบุรี.jpg" on Wikimedia Commons.`);
}

// The Maha Chesadabodindranusorn Bridge, finished in 2015, as a simple shape. The crowns on its towers are plain gold cones.
{
  const A = [13.8548015, 100.4814815], B = [13.851566, 100.4786188], KX = KY * cos(deg(13.853)), go = [(B[1] - A[1]) * KX, (B[0] - A[0]) * KY], long = Math.hypot(...go), TOP = 15.5, half = long / 2, ground = 0;
  const m = model([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], TOP), a = axis(m, [0, 0], Math.atan2(go[1], go[0])), road = (s) => TOP - 6 * (Math.abs(s) / half) ** 2, deep = (s) => 2.6 + 4.2 * Math.max(0, 1 - Math.abs(Math.abs(s) - 100) / 60) ** 2, cuts = Array.from({ length: 41 }, (_, i) => -half + (long * i) / 40);
  const beam = (v0, v1, top, under, color, w0 = v0, w1 = v1) => { for (let i = 0; i < 40; i++) { const s = cuts[i], t = cuts[i + 1], p = (x, v, h) => a.at(x, v, road(x) + h), f = (x) => (typeof under === "function" ? under(x) : under);
    m.face([p(s, v0, top), p(t, v0, top), p(t, v1, top), p(s, v1, top)], color); m.face([p(s, w1, f(s)), p(t, w1, f(t)), p(t, w0, f(t)), p(s, w0, f(s))], color); m.face([p(s, w0, f(s)), p(t, w0, f(t)), p(t, v0, top), p(s, v0, top)], color); m.face([p(t, w1, f(t)), p(s, w1, f(s)), p(s, v1, top), p(t, v1, top)], color); } };
  beam(-16.4, 16.4, -0.12, -0.6, CONCRETE); beam(-9.6, 9.6, -0.6, (s) => -deep(s), CONCRETE, -7.5, 7.5); beam(-1.5, 1.5, 0.35, -0.1, S); for (const s of [1, -1]) beam(...(s > 0 ? [16, 16.4] : [-16.4, -16]), 1, -0.1, S);
  for (const s of [-100, 100]) {
    const z = road(s); a.box(s - 5, s + 5, -11, 11, -3, 1.4, S); a.box(s - 2.4, s + 2.4, -7, 7, -3, z - 6.4, CONCRETE);
    const sq = (x, y) => [[-x, -y], [x, -y], [x, y], [-x, y]].map(([p, q]) => a.flat(s + p, q));
    m.solid(sq(2.5, 1.5), z - 0.2, sq(2.3, 1.45), z + 7, CONCRETE); m.solid(sq(2.7, 1.8), z + 7, sq(2.7, 1.8), z + 7.8, GOLD); m.solid(sq(2.2, 1.4), z + 7.8, sq(1.8, 1.3), z + 27, CONCRETE);
    tower(m, a.flat(s, 0), 12, 0, [[z + 27, 2, GOLD], [z + 29.5, 3.6, GOLD], [z + 30.6, 3.6, GOLD], [z + 32.5, 1.6, GOLD], [z + 36.5, 0.5, BRIGHT], [z + 44.5, 0.05, BRIGHT]]);
    // Twelve pairs of cables on each side, in the middle of the road.
    for (const d of [1, -1]) for (let k = 0; k < 12; k++) { const u = s + d * (24 + k * 5.6), y = z + 11 + k * 1.2, x = s + d * 1.7, e = road(u) + 0.3, t = 0.11; for (const v of [-0.6, 0.6]) { const q = (p, c, h) => a.at(p, v + c, h), n = d > 0 ? 1 : -1; for (const [c0, h0, c1, h1] of [[-t, 0, 0, t], [0, t, t, 0], [t, 0, -t, 0]]) { const f = [q(x, c0, y + h0), q(u, c0, e + h0), q(u, c1, e + h1), q(x, c1, y + h1)]; m.face(n > 0 ? f.reverse() : f, "#d8a63c"); } } }
  }
  const spot = (s) => [A[0] + ((B[0] - A[0]) * (s + half)) / long, A[1] + ((B[1] - A[1]) * (s + half)) / long].map((v) => Math.round(v * 1e6) / 1e6);
  m.save("w965044300", "Maha Chesadabodindranusorn Bridge", `A simple shape, because the bridge is modern: the crowns on its towers are plain. The line is from OpenStreetMap. The spans of 130, 200 and 130 m, the width of 32.8 m, the 27 m towers and the 48 cables on each side are from https://www.jpci.or.jp/national_report/2018/pdf/27.pdf. The road's height of about 15 m, the crowns and the colors are estimated from "Bridge at Nonthaburi 1 Road.jpg" on Wikimedia Commons.`, { open: true, road: { height: TOP, width: 32, ends: [spot(-half), spot(half)], along: Array.from({ length: 21 }, (_, i) => { const s = -half + (long * i) / 20; return [...spot(s), Math.round(road(s) * 100) / 100]; }) } });
}

// The city pillar shrine, a plain square hall with a stepped roof.
{
  const m = model([13.860648, 100.513227]), T = deg(45), a = axis(m, [0, 0], T), b = axis(m, [0, 0], T + PI / 2);
  a.box(-7.2, 7.2, -7.2, 7.2, -1, 1, SHADE); a.box(-4.6, 4.6, -4.6, 4.6, 1, 5.4, WHITE);
  a.box(-4.66, 4.66, -1.1, 1.1, 1, 4, DARK); a.box(-1.1, 1.1, -4.66, 4.66, 1, 4, DARK);
  for (const u of [-6, 6]) for (const v of [-6, 6]) a.box(u - 0.3, u + 0.3, v - 0.3, v + 0.3, 1, 5.4, WHITE);
  a.skirt(-7, 7, -7, 7, 5.4, 7.4, 3, TILE, WHITE); a.gable(-5, 5, 0, 3.4, 7, 10, TILE, WHITE); b.gable(-5, 5, 0, 3.4, 7, 10, TILE, WHITE);
  tower(m, [0, 0], 4, T, [[9, 1.5 * Q, WHITE], [11, 1.2 * Q, GOLD], [15, 0.05, GOLD]]);
  m.save("n1517831428", "Nonthaburi City Pillar Shrine", "A simple shape, because no page gives the year of this shrine. It stands on the Overture Maps outline at the spot on OpenStreetMap. No open picture of it was found, so the height of about 15 m, the roof and the colors are guesses.", { source: "https://docs.overturemaps.org/attribution/" });
}

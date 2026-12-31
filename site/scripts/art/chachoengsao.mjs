// Landmarks of Chachoengsao as light 3D models: the great hall of Wat Sothon, the old town hall, a part of the old city wall and the railway station.
// Outlines are from OpenStreetMap. The hall of Wat Sothon is from 1992 and later and the station has no year, so they are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/chachoengsao.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/chachoengsao/models/", import.meta.url);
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
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/chachoengsao.mjs. ${notes}` }) + "\n");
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

/** A window or door with a round top on the side of a house: a pale frame with a colored panel in it. `u` is the wall, looking outward. */
function arched(a, u, v, w, z0, z1, frame, color, out = 0.2) {
  const shape = (r, low, spring) => [[v - r, low], [v + r, low], ...Array.from({ length: 7 }, (_, i) => [v + r * cos((i * PI) / 6), spring + r * 0.8 * sin((i * PI) / 6)])];
  a.prism(shape(w + 0.22, z0 - 0.2, z1 - w * 0.8), u - 0.05, u + out, frame); a.prism(shape(w, z0, z1 - w * 0.8), u, u + out + 0.12, color);
}
/** An arch between two piers: the part above the opening, as wide as 2 * r. */
const over = (a, u0, u1, v, r, spring, rise, top, color) => { for (let i = 0; i < 6; i++) { const p = (k) => [v + r * cos((k * PI) / 6), spring + rise * sin((k * PI) / 6)], [v1, z1] = p(i), [v0, z0] = p(i + 1); a.prism([[v0, z0], [v1, z1], [v1, top], [v0, top]], u0, u1, color); } };


// The great hall of Wat Sothon, begun in 1992, a simple shape. Please keep it plain. A square middle under a tall pointed roof, with a wing on each of its four sides.
{
  const m = model([13.67372, 101.06724]), sides = [0, 1, 2, 3].map((i) => axis(m, [0, 0], deg(4.85) + (i * PI) / 2)), a = sides[0];
  const W = "#f0eee9", R = "#a9adb6", E = "#d9c894", G = "#6d7682", eight = (r0, z0, r1, z1, color) => tower(m, [0, 0], 8, a.turn, [[z0, r0, color], [z1, r1, color]]);
  a.box(-62, 62, -11.6, 11.6, -1, 1, SHADE); a.box(-16, 16, -23.6, 23.6, -1, 1, SHADE); a.box(-14.5, 14.5, -14.5, 14.5, 1, 18, W);
  // The wings: long ones in front and behind, short ones on the sides, each with a lower roof before it.
  for (const [i, s] of sides.entries()) {
    const long = i % 2 === 0, end = long ? 52 : 20, far = long ? 61 : 23.4, ridge = long ? 24 : 26, eave = long ? 13.5 : 16;
    s.box(10, end, -8.6, 8.6, 1, eave - 1.9, W); s.box(10, end, -6, 6, 1, eave, W); s.gable(6, end + 1, 0, 6.6, eave, ridge, R, W);
    for (const k of [1, -1]) { const p = [[k * 10.2, eave - 3.6], [k * 10.2, eave - 3.2], [k * 6, eave + 0.9], [k * 6, eave - 3.6]]; s.prism(k > 0 ? p : p.reverse(), 10, end + 0.6, R, W); }
    boards(s, end + 1, 6.6, eave, ridge, E, 0);
    s.box(end, far - 1.6, -6.6, 6.6, 1, 8.5, W); s.gable(end, far, 0, 7.4, 8.5, ridge - 7, R, W); boards(s, far, 7.4, 8.5, ridge - 7, E, 0);
    s.box(far - 1.6, far - 1.4, -1.6, 1.6, 1, 6, G); if (long) for (let u = 18; u < end - 2; u += 5) for (const k of [1, -1]) s.box(u - 0.8, u + 0.8, Math.min(k * 8.6, k * 8.85), Math.max(k * 8.6, k * 8.85), 3, 8, G);
    if (long) steps(s, 61, 66, 6, 0, 1, SHADE, 4);
  }
  // The tall roof: eight sides, in steps.
  eight(17.4, 18, 13, 25, R); eight(12.6, 25, 12.6, 29, W); eight(14, 29, 8.6, 38, R); eight(8.4, 38, 8.4, 39, W); eight(7, 39, 7, 44, W); eight(7.6, 44, 4, 56, R); eight(4.6, 56, 4.6, 57, W); eight(3.6, 57, 2.1, 65, R); eight(2.5, 65, 2.5, 65.8, E); eight(1.7, 65.8, 0.8, 76, R); eight(1, 76, 1, 76.6, E); eight(0.6, 76.6, 0.05, 85, R);
  for (const s of sides) { const c = axis(m, [0, 0], s.turn + PI / 4); for (const x of [s, c]) { x.box(11.4, 11.9, -2.6, 2.6, 26, 28, G); x.box(6.3, 6.7, -1.1, 1.1, 40, 43, G); } }
  m.save("w334736764", "Wat Sothon Wararam Worawihan", "A simple shape, because the hall was begun in 1992 (B.E. 2535). Its height of 85 m and its size of 44.5 by 123.5 m, with a square middle of 29 m, ridges of 24 and 26 m and a front toward the east, are from the culture ministry's page, http://www.m-culture.in.th/album/view/160871/. The place and direction are from OpenStreetMap. The steps of the tall roof and the colors are estimated from \"Wat Sothorn.jpg\" and \"View of Wat Sothonwararam.jpg\" on Wikimedia Commons. Its carving and gold are left out.");
}

// The old town hall from 1903, restored in its old form in 1997: one long floor with a porch of three arches toward the river.
{
  const m = model([13.6898, 101.0776]), a = axis(m, [0, 0], deg(28.6)), f = axis(m, [0, 0], deg(-61.4)), b = axis(m, [0, 0], deg(118.6));
  const Y = "#ead9a4", W = "#f3eedf", T = "#b13a2c", G = "#587a62", D = "#5b4a3a";
  a.box(-37.5, 37.4, -10.8, 9.6, -1, 0.9, SHADE); a.box(-29, 29, -6.2, 6.6, 0.9, 5, Y); for (const s of [1, -1]) a.box(Math.min(s * 29, s * 37), Math.max(s * 29, s * 37), -10.4, 9.2, 0.9, 5, Y);
  // A long roof with sloped ends, over a gallery of posts on both sides, and a higher roof in the middle.
  const hip = (u0, u1, v0, v1, z0, z1, run) => { const v = (v0 + v1) / 2; m.solid([a.flat(u0, v0), a.flat(u1, v0), a.flat(u1, v1), a.flat(u0, v1)], z0, [a.flat(u0 + run, v - 0.2), a.flat(u1 - run, v - 0.2), a.flat(u1 - run, v + 0.2), a.flat(u0 + run, v + 0.2)], z1, T); };
  a.box(-38.1, 38, -9.6, 9.6, 4.7, 5, G); hip(-38.2, 38.1, -9.8, 9.8, 5, 10.2, 9); hip(-12, 12, -11.6, 9.8, 5.1, 10.9, 9); for (const s of [1, -1]) hip(...(s > 0 ? [28, 38.3] : [-38.4, -28]), -11.6, 10.2, 4.9, 8.6, 4.6);
  for (const s of [f, b]) for (let i = -9; i <= 9; i++) { const v = i * 2.9; if (s === f && Math.abs(v) < 6.5) continue; s.box(8.5, 8.8, v - 0.15, v + 0.15, 0.9, 4.7, W); s.box(8.55, 8.75, v - 1.4, v + 1.4, 0.9, 1.7, W); }
  for (const s of [f, b]) for (let i = -9; i <= 9; i++) s.box(6.2, s === f ? 6.45 : 6.85, i * 2.9 + 0.8, i * 2.9 + 2.1, 0.9, 3.6, D);
  for (const s of [f, b]) for (const k of [33, -33]) for (const v of [k - 1.8, k + 1.8]) s.box(9, s === f ? 10.65 : 9.45, v - 0.6, v + 0.6, 1.7, 3.8, D);
  // The porch: three arches, a band and a stepped gable with a pointed top.
  f.box(6, 12.4, -5.5, 5.5, -0.5, 0.9, SHADE); f.box(8.4, 11.9, -5.3, 5.3, 5.6, 6.8, Y); f.box(9, 9.4, -5.2, 5.2, 0.9, 5.6, "#c9b888");
  for (const v of [-5, -1.75, 1.75, 5]) f.box(11.4, 12.2, v - 0.42, v + 0.42, 0.9, 5.6, Y, W); for (const v of [-3.375, 0, 3.375]) over(f, 11.5, 12.1, v, 1.35, 3.6, 1.3, 5.6, Y);
  for (const k of [1, -1]) for (const u of [9.4]) f.box(u, 11.4, Math.min(k * 4.6, k * 5.3), Math.max(k * 4.6, k * 5.3), 4.6, 5.6, Y);
  f.box(8.2, 12.5, -5.7, 5.7, 6.8, 7.2, W); f.box(11.4, 12.1, -2.5, 2.5, 7.2, 9.4, Y); for (const k of [1, -1]) { const p = [[k * 2.5, 7.2], [k * 4.6, 7.2], [k * 2.5, 8.6]]; f.prism(k > 0 ? p : p.reverse(), 11.4, 12, W); for (const v of [k * 5.2]) tower(m, f.flat(11.9, v), 4, f.turn, [[7.2, 0.5, W], [8, 0.35, W], [9, 0.05, W]]); }
  f.gable(11.2, 12.4, 0, 3.1, 9.4, 11, W, W); tower(m, f.flat(11.8, 0), 4, f.turn, [[10.8, 0.4, W], [11.6, 0.3, W], [12.2, 0.04, W]]);
  m.save("w1326196679", "Old Town Hall", "The town hall of the old monthon, built in 1903 (B.E. 2446). It burned in 1984, and the Fine Arts Department brought back its old form in 1997, according to http://my8riew.blogspot.com/2017/05/blog-post.html. The outline is from OpenStreetMap. The height of about 12 m and the colors are estimated from \"ศาลากลางหลังเดิมฉะเชิงเทรา.JPG\" and \"ศาลากลางหลังเก่าฉะเชิงเทรา1.jpg\" on Wikimedia Commons. The emblem and the writing are left out.");
}

// The old city wall from 1834: a low white wall with a ledge, and long blocks on it with gaps for cannons.
{
  const line = [[13.6824882, 101.0721872], [13.6824612, 101.0722662], [13.6824653, 101.0723286], [13.6825084, 101.0724159], [13.6826229, 101.0725074], [13.6829543, 101.0726544], [13.6835429, 101.0728873], [13.6836076, 101.0728844], [13.6836257, 101.0728586], [13.6837953, 101.0726162]];
  const o = [13.68295, 101.07260], m = model(o), p = line.map(([la, lo]) => [(lo - o[1]) * 111320 * cos(deg(o[0])), (la - o[0]) * 110600]), B = "#d2cfc4", C = "#e0ddd3";
  for (let i = 0; i + 1 < p.length; i++) {
    const [x, y] = p[i], [q, r] = p[i + 1], L = Math.hypot(q - x, r - y), a = axis(m, [x, y], Math.atan2(r - y, q - x)), n = Math.max(1, Math.round(L / 5.6)), w = L / n;
    const slab = (u0, u1, v0, z0, v1, z1, color) => m.solid([a.flat(u0, -v0), a.flat(u1, -v0), a.flat(u1, v0), a.flat(u0, v0)], z0, [a.flat(u0, -v1), a.flat(u1, -v1), a.flat(u1, v1), a.flat(u0, v1)], z1, color);
    slab(-0.8, L + 0.8, 1.3, -1, 1, 1.5, B); slab(-0.8, L + 0.8, 1.2, 1.5, 1.2, 1.7, C); slab(-0.5, L + 0.5, 0.8, 1.7, 0.8, 1.9, B);
    for (let k = 0; k < n; k++) { slab(k * w + 0.5, (k + 1) * w - 0.5, 0.8, 1.9, 0.8, 2.9, B); slab(k * w + 0.5, (k + 1) * w - 0.5, 0.8, 2.9, 0.3, 3.2, C); }
  }
  m.save("w1241709852", "Old City Wall", "A part of the wall and fort from 1834 (B.E. 2377), according to Burapha University's page, https://east.lib.buu.ac.th/?page_id=8565. Its line is from OpenStreetMap. The height of about 3 m, the blocks on it and the colors are estimated from \"กำแพงเมืองเก่า ฉะเชิงเทรา.jpg\" and \"Old Chachoengsao City Wall 03.jpg\" on Wikimedia Commons. The cannons are left out.");
}

// The railway station, a simple shape. Please keep it plain.
{
  const m = model([13.69533, 101.05885]), a = axis(m, [0, 0], deg(-7.45)), W = "#efece4", T = "#b5573c", G = "#4f7f66", D = "#4b4a48";
  a.box(-60.8, 9, 1.8, 14.3, -0.5, 0.4, SHADE); a.box(-58, 7.4, 3.4, 10.4, 0.4, 4, W); a.gable(-60.8, 9, 8, 6.4, 4, 7, T, W);
  a.box(7.5, 57.4, 4.4, 20.9, -0.5, 0.4, SHADE); a.box(9.4, 55.6, 7.6, 17, 0.4, 4, W); a.gable(7.5, 57.4, 12.6, 8.2, 4, 7.4, T, W);
  for (let u = -36; u <= 4; u += 4) a.box(u - 0.7, u + 0.7, 3.2, 3.45, 1.3, 3, D); for (let u = 13; u <= 54; u += 4) a.box(u - 0.7, u + 0.7, 7.4, 7.65, 1.3, 3, D);
  // The open entrance hall, with its gable toward the town.
  const h = axis(m, a.flat(-44.6, 0), a.turn - PI / 2); h.box(-2, 26.2, -5.6, 5.6, -0.5, 0.3, SHADE); h.gable(-4, 26.6, 0, 6.4, 4.4, 7.8, T, W); h.box(25.4, 25.7, -5.4, 5.4, 3.4, 4.4, G);
  for (const u of [2, 8, 14, 20, 25.5]) for (const k of [1, -1]) h.box(u - 0.3, u + 0.3, k * 5.1 - 0.3, k * 5.1 + 0.3, 0.3, 4.4, W); h.box(-1, 6, -5.2, 5.2, 0.3, 4.2, W);
  m.save("w891534259", "Chachoengsao Junction", "A simple shape, because we found no year for the building. The outline is from OpenStreetMap. The height of about 8 m and the colors are estimated from \"Chachoengsao Station.jpg\" and \"Chachoengsao Railway Station.JPG\" on Wikimedia Commons.", { open: true });
}

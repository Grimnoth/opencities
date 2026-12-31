// Landmarks of Pattani as light 3D models: Krue Se Mosque, the central mosque, the shrine of Lim Ko Niao, the city pillar shrine and the skywalk.
// Only Krue Se Mosque is from before 1940. The others are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/pattani.mjs GITHUB_USERNAME
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";

const by = process.argv[2], models = new URL("../../../places/th/pattani/models/", import.meta.url);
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
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [...(color.includes(" ") ? color.split(" ") : [color, "plain"]), ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/pattani.mjs. ${notes}` }) + "\n");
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

/** A dome from its own outline: [part of the radius, part of the height], swelling a little before it closes, as on the central mosque. */
const ONION = [[0.9, 0], [1, 0.16], [1, 0.34], [0.9, 0.54], [0.68, 0.73], [0.4, 0.87], [0.14, 0.96], [0.02, 1]];
const onion = (m, c, r, low, high, green, red, n = 14) => { tower(m, c, n, 0, ONION.slice(0, 6).map(([p, h]) => [low + (high - low) * h, r * p, green])); tower(m, c, n, 0, ONION.slice(5).map(([p, h]) => [low + (high - low) * h, r * p, red])); };
const finial = (m, c, low, high) => { tower(m, c, 4, 0, [[low - 0.2, 0.09, SHADE], [high, 0.05, SHADE]]); };
/** The outline of an opening with a pointed arch, as [v, up] corners counterclockwise. */
const pointed = (v, w, low, spring, top, n = 5) => { const side = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [w * (1 - t ** 1.7), spring + (top - spring) * Math.sin((t * PI) / 2) ** 0.95]; }); return [[v - w, low], [v + w, low], ...side.map(([x, z]) => [v + x, z]), ...side.slice(0, -1).reverse().map(([x, z]) => [v - x, z])]; };
/** A flat shape on a wall that faces along `u`. */
const panel = (a, u, shape, color) => a.m.face(shape.map((p) => a.at(u, ...p)), color);

// Krue Se Mosque, an old brick ruin whose roof was never finished.
{
  const m = model([6.872998, 101.302803]), t = deg(-13.4), a = axis(m, [0, 0], t), B = "#a3745a stone", D = "#8a6250 stone", L = "#b3937c stone", F = "#97816f", W = "#d8d2c6", WOOD = "#5a3327", U = 8.4, V = 7;
  // u runs to the front, about east, with the brick terrace.
  a.box(-U - 0.5, U + 0.5, -V - 0.5, V + 0.5, -1, 1.1, D, F); a.box(U + 0.5, U + 15, -V + 0.1, V - 0.1, -1, 0.95, D, F); steps(a, U + 15, U + 16.4, 1.5, 0, 0.95, D, 4);
  for (const [u, v] of [[12, -3.6], [12, 3.6], [16, -3.6], [16, 3.6], [20, -3.6], [20, 3.6]]) a.box(u, u + 1.9, v - 0.6, v + 0.6, 0.95, 1.35, D);
  /** A wall across `b`, from its inner to its outer side, with [middle, half width, sill, spring, top] openings. The top edge follows `edge`. */
  const wall = (b, u0, u1, v0, v1, low, edge, holes, color) => {
    const cuts = new Set([v0, v1]); for (const [v, w] of holes) for (let i = 0; i <= 10; i++) cuts.add(v - w + (w * i) / 5); for (let v = Math.ceil(v0 * 2) / 2; v < v1; v += 0.5) cuts.add(v);
    const list = [...cuts].sort((p, q) => p - q).filter((v, i, all) => !i || v - all[i - 1] > 0.02);
    const arch = ([v, w, , spring, top], x) => spring + (top - spring) * (1 - Math.min(1, Math.abs(x - v) / w) ** 1.75) ** 0.8;
    for (let i = 0; i + 1 < list.length; i++) {
      const p = list[i], q = list[i + 1], mid = (p + q) / 2, h = holes.find(([v, w]) => Math.abs(mid - v) < w), up = edge(mid);
      if (!h) { b.prism([[p, low], [q, low], [q, up], [p, up]], u0, u1, color); continue; }
      if (h[2] > low) b.prism([[p, low], [q, low], [q, h[2]], [p, h[2]]], u0, u1, color);
      b.prism([[p, arch(h, p)], [q, arch(h, q)], [q, up], [p, up]], u0, u1, color);
    }
  };
  // The brick stands highest over the middle of the front, where the dome was begun.
  const front = (v) => 6.05 + (Math.abs(v) < 2.6 ? 0.55 : Math.abs(v) < 3.8 ? 0.3 : 0) + 0.1 * Math.sin(v * 2.3), side = (v) => 5.95 + 0.1 * Math.sin(v * 1.7);
  for (const [turn, u, v, edge] of [[0, U, V, front], [PI, U, V, side], [PI / 2, V, U, side], [-PI / 2, V, U, side]]) {
    const b = axis(m, [0, 0], t + turn), s = v / 7, holes = [-2.75, 0, 2.75].map((x) => [x * s, 1.12 * s, 1.1, 3.3, 5.1]);
    wall(b, u - 0.8, u, -v, v, 1.1, edge, [...holes, ...[-5.6, 5.6].map((x) => [x * s, 0.42, 3.4, 4.3, 4.95])], B);
    for (const x of [-4.2, 4.2]) b.box(u, u + 0.12, x * s - 0.16, x * s + 0.16, 1.1, 5.9, L);
    b.box(u, u + 0.1, -v, v, 5.5, 5.7, L);
    for (const x of [-1.375, 1.375]) { tower(m, b.flat(u - 0.4, x * s), 8, t, [[1.1, 0.42, W], [1.4, 0.34, W], [3, 0.42, W], [3.35, 0.42, W]]); }
  }
  // The hall inside the porches, open to the sky.
  for (const [turn, u, v, holes] of [[0, 5.2, 4.3, [[0, 0.75, 1.2, 3.1, 4.1], [-2.6, 0.45, 2.1, 3.5, 3.9], [2.6, 0.45, 2.1, 3.5, 3.9]]], [PI, 5.2, 4.3, []], [PI / 2, 4.3, 5.2, [[0, 0.7, 1.2, 3.1, 4]]], [-PI / 2, 4.3, 5.2, [[0, 0.7, 1.2, 3.1, 4]]]]) { const b = axis(m, [0, 0], t + turn); wall(b, u - 0.6, u, -v, v, 1.1, () => 5.6, holes, L); if (holes[0]) panel(b, u - 0.3, pointed(0, 0.72, 1.2, 3, 3.9), WOOD); }
  // The outside of the prayer niche, which looks through the western arches.
  tower(m, a.flat(-5.2, 0), 12, t, [[1.1, 1.25, L], [2.9, 1.2, L], [3.7, 0.85, L], [4.1, 0.35, L], [4.2, 0.02, L]]);
  m.save("w1563525127", "Krue Se Mosque", "The walls and the terrace follow OpenStreetMap. The arches, the porches, the niche, the broken edge of the brick and the heights of about 6.6 m are drawn after the photos by Amraam1, K.Phothiwijit and Oisamu on Wikimedia Commons (CC BY-SA), measured against the width of the front: https://commons.wikimedia.org/wiki/Category:Krue_Se_Mosque,_Pattani. The loudspeakers and the garden wall with its small domes are left out.");
}

// Pattani Central Mosque, built from 1954 on. A simple shape, please keep it plain.
{
  const m = model([6.862107, 101.255067]), t = deg(-15), a = axis(m, [0.3, 0], t), P = "#c98a72", W = "#efece4", C = "#e9dfc4", G = "#6f9455", R = "#b5493a", K = "#3f3a38", S = "#bdb6ab", M = "#cbc4ba";
  // u runs to the front, about east, where the pool is.
  a.box(-9, 9, -26.6, 26.6, -1, 1.1, S); a.box(-15, 15, -12, 12, -1, 1.1, S);
  a.box(-7.6, 7.6, -25.8, 25.8, 1.1, 8.2, P, C); a.box(-13.6, 13.6, -11, 11, 1.1, 8.6, P, C);
  a.box(-7.9, 7.9, -26.1, 26.1, 7.7, 8.4, W, C); a.box(-13.8, 13.8, -11.2, 11.2, 7.9, 8.8, W, C);
  for (const s of [0, PI]) {
    const b = axis(m, [0.3, 0], t + s);
    b.box(13.6, 17.1, -4.7, 4.7, -1, 10.9, P, C); b.box(13.5, 17.3, -4.9, 4.9, 10.3, 11, W, C);
    panel(b, 17.2, pointed(0, 3.2, 1.1, 4.6, 7.9), W); panel(b, 17.3, pointed(0, 2.6, 1.1, 4.4, 7.1), K);
    steps(b, 17.1, 20, 4.6, 0, 1.1, S, 5);
    for (const v of [-4.6, 4.6]) tower(m, b.flat(17, v), 6, t, [[-0.5, 0.5, W], [11.4, 0.42, W], [12.2, 0.3, W], [12.9, 0.05, W]]);
    // Plain dark openings between white posts along the front.
    for (const [u, list, w] of [[13.7, [-9.2, -6.4, 6.4, 9.2], 0.8], [7.7, [-24, -21, -18, -15, -12.6, 12.6, 15, 18, 21, 24], 0.75]]) for (const v of list) { panel(b, u, pointed(v, w + 0.3, 1.1, 3.3, 4.9), W); panel(b, u + 0.1, pointed(v, w, 1.1, 3, 4.3), K); }
    for (const [u, list] of [[13.6, [-11, -7.8, 7.8, 11]], [7.6, [-25.8, -22.5, -19.5, -16.5, -13.6, 13.6, 16.5, 19.5, 22.5, 25.8]]]) for (const v of list) b.box(u - 0.2, u + 0.3, v - 0.28, v + 0.28, 1.1, 9.3, W);
    for (const v of [-9.4, 9.4]) { b.box(9.8, 13.9, v - 2, v + 2, 8, 10.4, W, C); tower(m, b.flat(11.8, v), 12, t, [[10.4, 1.7, C], [10.9, 1.7, C]]); onion(m, b.flat(11.8, v), 1.9, 10.9, 13.9, G, R, 12); finial(m, b.flat(11.8, v), 13.9, 15.4); }
  }
  // A smaller dome over the portal, and the large one in the middle.
  tower(m, a.flat(12.6, 0), 14, t, [[10.9, 2.5, C], [12, 2.4, C]]); onion(m, a.flat(12.6, 0), 2.6, 12, 16.4, G, R); finial(m, a.flat(12.6, 0), 16.4, 18.6);
  a.box(-5.4, 5.4, -5.4, 5.4, 8.6, 11.6, W, C); tower(m, a.flat(0, 0), 18, t, [[11.6, 4.8, C], [13.2, 4.7, C]]); onion(m, a.flat(0, 0), 4.9, 13.2, 19.7, G, R, 18); finial(m, a.flat(0, 0), 19.7, 23);
  for (const u of [-4.8, 4.8]) for (const v of [-4.8, 4.8]) onion(m, a.flat(u, v), 0.8, 11.6, 13.2, G, R, 8);
  // Four minarets, each with two balconies.
  for (const p of [[16, 16.4], [5.3, -21.8], [-6.3, 21.8], [-16, -16]]) {
    tower(m, p, 10, t, [[-1, 1.75, P], [1.1, 1.7, M], [9.6, 1.4, M], [10, 1.45, W], [10.5, 2.35, W], [11.5, 2.35, W]]);
    tower(m, p, 10, t, [[10.6, 1.4, M], [17, 1.15, M], [17.3, 1.2, W], [17.8, 1.95, W], [18.7, 1.95, W]]); tower(m, p, 8, t, [[18, 0.85, W], [20.1, 0.85, W], [20.2, 1.15, W], [20.4, 1.15, W]]);
    onion(m, p, 1.1, 20.4, 22.3, G, R, 10); finial(m, p, 22.3, 23.6);
  }
  m.save("w1337106151", "Pattani Central Mosque", "A simple shape, because the mosque is from after 1954. The outline and the four minarets are from OpenStreetMap. The domes, the front, the colors and the heights, about 23 m for the middle dome and the minarets, are estimated from the photos at https://commons.wikimedia.org/wiki/Category:Pattani_Central_Mosque against the mapped width. The pierced screen, the round windows, the writing and the crescents are left out.", { replaces: ["w1337106162", "w1337106163", "w1337106164", "w1337106165"] });
}

// The shrine of Lim Ko Niao, also called Leng Chu Kiang. The age of what stands there isn't known, so it is a simple shape. Please keep it plain.
{
  const m = model([6.87134, 101.25821]), t = deg(-92), a = axis(m, [0, 0], t), R = "#a8322b", G = "#2f6b4f", Y = "#ead9a0", E = "#c9b25a", K = "#3a2622", S = "#bfb9ae";
  // u runs to the front, south, to the road.
  const roof = (u0, u1, w, eave, ridge) => {
    const mid = (u0 + u1) / 2, half = (u1 - u0) / 2, n = 8, lift = (v) => 0.75 * (Math.abs(v) / w) ** 3, k = (i) => -w + (2 * w * i) / n;
    for (let i = 0; i < n; i++) { const p = k(i), q = k(i + 1); for (const s of [1, -1]) { const low = (v) => a.at(mid + s * half, v, eave + lift(v) * 0.6), high = (v) => a.at(mid, v, ridge + lift(v)), f = [low(p), low(q), high(q), high(p)]; m.face(s > 0 ? f : f.reverse(), G); } a.prism([[p, ridge + lift(p) - 0.1], [q, ridge + lift(q) - 0.1], [q, ridge + lift(q) + 0.35], [p, ridge + lift(p) + 0.35]], mid - 0.2, mid + 0.2, E); }
    for (const v of [-w, w]) { const e = [a.at(mid + half, v, eave + 0.45), a.at(mid, v, ridge + 0.75), a.at(mid - half, v, eave + 0.45)]; m.face(v > 0 ? e : e.reverse(), R); }
  };
  a.box(-21, 1, -5.6, 5.6, -1, 0.35, S); a.box(-20.5, -2.4, -5, 5, 0.35, 4, R, R);
  for (const v of [-4.8, -1.8, 1.8, 4.8]) a.box(-0.4, -0.05, v - 0.18, v + 0.18, 0.35, 4, R);
  panel(a, -2.3, [[-1.6, 0.35], [1.6, 0.35], [1.6, 3.3], [-1.6, 3.3]], K); for (const v of [-3.4, 3.4]) panel(a, -2.3, [[v - 1, 0.9], [v + 1, 0.9], [v + 1, 3], [v - 1, 3]], E);
  a.box(-0.5, 0, -5, 5, 3.6, 4.1, R); roof(-6.4, 0.9, 5.6, 4, 6.4); roof(-13.6, -6.6, 5.4, 4.2, 7.1); roof(-20.9, -13.8, 5.4, 4.2, 7.5);
  // A wall with a red door and a stepped gable on each side.
  for (const s of [-1, 1]) {
    const k = (v0, v1) => (s > 0 ? [v0, v1] : [-v1, -v0]), [d0, d1] = k(5.1, 7.3), [w0, w1] = k(7.3, 13.2), c = (w0 + w1) / 2, w = (w1 - w0) / 2;
    a.box(-12, -1, d0, d1, -1, 2.9, R, S); panel(a, -0.9, [[(d0 + d1) / 2 - 0.55, 0.2], [(d0 + d1) / 2 + 0.55, 0.2], [(d0 + d1) / 2 + 0.55, 2.3], [(d0 + d1) / 2 - 0.55, 2.3]], K); a.box(-2, -0.4, d0, d1, 2.9, 3.4, G);
    a.prism([[w0, -1], [w1, -1], [w1, 2.6], [c + w * 0.5, 3.1], [c + w * 0.2, 4], [c - w * 0.2, 4], [c - w * 0.5, 3.1], [w0, 2.6]], -14, -1, Y); for (const [[p, x], [q, y]] of [[[w0, 2.6], [c - w * 0.5, 3.1]], [[c - w * 0.5, 3.1], [c - w * 0.2, 4]], [[c - w * 0.2, 4], [c + w * 0.2, 4]], [[c + w * 0.2, 4], [c + w * 0.5, 3.1]], [[c + w * 0.5, 3.1], [w1, 2.6]]]) a.prism([[p, x - 0.15], [q, y - 0.15], [q, y + 0.25], [p, x + 0.25]], -1.3, -0.8, G);
  }
  m.save("w1337111627", "Lim Ko Niao Shrine", "A simple shape, because no source says how old the halls are. That it faces the road is from OpenStreetMap. The three green roofs, the red front, the walls beside it and the height of about 8 m are estimated from the photos at https://commons.wikimedia.org/wiki/Category:Leng_Chu_Kiang_Shrine, against the people in them. How far back the halls go is a guess. The dragons, the lanterns, the painting and the stone figures are left out.");
}

// Pattani City Pillar Shrine, begun in 1951. A simple shape, please keep it plain.
{
  const m = model([6.868777, 101.252523]), t = deg(16), c = [0, 0], T = "#dcd7cd", K = "#2f2b2a", P = "#e3d3c6";
  // The terrace with its low walls, and the stairs on four sides, as OpenStreetMap draws them.
  const o = 1.7; tower(m, c, 8, t, [[-1, 13.4, P], [o, 13.2, T], [o, 13.2, T]]);
  for (let i = 0; i < 8; i++) { const b = axis(m, c, t + (i * PI) / 4), r = 13 * cos(PI / 8), w = 13 * sin(PI / 8); if (i % 2) b.box(r - 0.35, r, -w, w, o, o + 0.95, WHITE); else for (const s of [-1, 1]) b.box(r - 0.35, r, Math.min(s * w, s * 1.9), Math.max(s * w, s * 1.9), o, o + 0.95, WHITE); if (i % 2 === 0) { steps(b, r, r + 3.4, 1.8, 0, o, T, 6); for (const v of [-2.2, 1.8]) b.box(r, r + 3.4, v, v + 0.4, -1, 1.1, WHITE); } }
  tower(m, c, 8, t, [[o, 5.4, WHITE], [o + 0.35, 5.4, T]]); tower(m, c, 8, t, [[o + 0.3, 4.5, WHITE], [o + 4, 4.5, WHITE], [o + 4.1, 4.9, WHITE], [o + 4.4, 4.9, WHITE], [o + 6.4, 2.4, WHITE], [o + 6.5, 2.4, WHITE]]);
  for (let i = 0; i < 8; i++) {
    const b = axis(m, c, t + (i * PI) / 4), r = 4.5 * cos(PI / 8);
    b.box(r, r + 0.35, -1.2, 1.2, o + 0.3, o + 3.3, WHITE); panel(b, r + 0.45, [[-0.7, o + 0.35], [0.7, o + 0.35], [0.7, o + 2.9], [-0.7, o + 2.9]], K);
    b.prism([[-1.75, o + 3.2], [1.75, o + 3.2], [0, o + 5.9]], 2, r + 0.6, WHITE, GOLD); b.prism([[-1.2, o + 3.4], [1.2, o + 3.4], [0, o + 5.2]], 2, r + 0.64, WHITE);
    tower(m, axis(m, c, t + ((i + 0.5) * PI) / 4).flat(4.1, 0), 6, t, [[o + 4.3, 0.42, WHITE], [o + 5.4, 0.36, WHITE], [o + 5.7, 0.14, GOLD], [o + 7, 0.02, GOLD]]);
  }
  tower(m, c, 12, t, [[o + 6.4, 2.1, WHITE], [o + 7.2, 1.95, GOLD], [o + 7.4, 1.95, WHITE], [o + 8.4, 1.15, GOLD], [o + 8.6, 1.3, WHITE], [o + 9.4, 0.75, GOLD], [o + 9.55, 0.6, WHITE], [o + 10.6, 0.42, GOLD], [o + 10.8, 0.24, GOLD], [o + 13.2, 0.03, GOLD]]);
  m.save("w1337146202", "Pattani City Pillar Shrine", "A simple shape, because the shrine is from after 1951. Its round outline, the terrace and the stairs follow OpenStreetMap. The eight gables, the spire, the colors and the height of about 15 m are estimated from the photos at https://pattani.prd.go.th/th/content/category/detail/id/381/iid/60993, against the mapped width. The carving on the gables is left out.");
}

// The Pattani Skywalk over the mangroves, from about 2018. A simple shape, please keep it plain.
{
  const at = (e, n) => [6.89317 + n / 111320, 101.24298 + e / (111320 * cos(deg(6.89317)))], place = new URL("../", models), read = (f) => JSON.parse(readFileSync(new URL(f, place), "utf8"));
  const { center } = read("place.json"), scene = read("scene.json"), p = project(center), up = scene.hills ? groundFrom(scene.hills) : () => 0, height = ([e, n]) => { const [lat, lon] = at(e, n); return up(p.exact({ lat, lon })); };
  const line = [[89.5, 123.5], [-6, 146], [-48, 56.5], [-87.5, -35], [-117, -130]], base = Math.max(...line.map(height)), deck = Math.round((base + 12) * 10) / 10;
  const o = line[2], m = model(at(...o), deck - 0.2), I = "#b9c4c4", H = "#a3afb0", G = "#1f9a83", N = "#8f9a98", local = ([e, n]) => [e - o[0], n - o[1]];
  const bar = (p0, p1, w, color) => { const [e0, n0, z0] = p0, [e1, n1, z1] = p1, l = Math.hypot(e1 - e0, n1 - n0) || 1, x = (-(n1 - n0) / l) * w, y = ((e1 - e0) / l) * w, d = Math.hypot(e1 - e0, n1 - n0) < 0.05 ? [w, 0, 0, w] : null; if (d) { m.solid([[e0 - w, n0 - w], [e0 + w, n0 - w], [e0 + w, n0 + w], [e0 - w, n0 + w]], z0, [[e1 - w, n1 - w], [e1 + w, n1 - w], [e1 + w, n1 + w], [e1 - w, n1 + w]], z1, color); return; } for (const s of [1, -1]) { const f = [[e0 + s * x, n0 + s * y, z0 - w], [e1 + s * x, n1 + s * y, z1 - w], [e1 + s * x, n1 + s * y, z1 + w], [e0 + s * x, n0 + s * y, z0 + w]]; m.face(s > 0 ? f.reverse() : f, color); } m.face([[e0 + x, n0 + y, z0 + w], [e0 - x, n0 - y, z0 + w], [e1 - x, n1 - y, z1 + w], [e1 + x, n1 + y, z1 + w]], color); };
  for (let i = 0; i + 1 < line.length; i++) {
    const p0 = local(line[i]), p1 = local(line[i + 1]), l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), a = axis(m, p0, Math.atan2(p1[1] - p0[1], p1[0] - p0[0])), n = Math.round((l - 6) / 3), k = (j) => 3 + ((l - 6) * j) / n;
    a.box(3, l - 3, -0.9, 0.9, deck - 0.45, deck - 0.12, H);
    for (const v of [-0.95, 0.95]) { for (const z of [deck - 0.35, deck + 1.1]) a.box(3, l - 3, v - 0.06, v + 0.06, z - 0.07, z + 0.07, I); for (let j = 0; j < n; j++) { const up = j % 2; bar(a.at(k(j), v, up ? deck + 1.05 : deck - 0.3), a.at(k(j + 1), v, up ? deck - 0.3 : deck + 1.05), 0.05, I); } }
    // Posts that open like a Y under the deck.
    const s = Math.round(l / 24); for (let j = 1; j < s; j++) { const u = (l * j) / s, [e, q] = a.flat(u, 0), g = height([e + o[0], q + o[1]]); bar([e, q, g - 1], [e, q, deck - 4.6], 0.16, I); for (const x of [-1.5, 1.5]) for (const v of [-0.75, 0.75]) bar([e, q, deck - 4.8], a.at(u + x, v, deck - 0.4), 0.09, I); }
  }
  line.forEach((q, i) => {
    const c = local(q), r = line[Math.min(i + 1, 4)], b = line[Math.max(i - 1, 0)], a = axis(m, c, Math.atan2(r[1] - b[1], r[0] - b[0])), g = height(q), legs = [[-1.7, -1.7], [1.7, -1.7], [1.7, 1.7], [-1.7, 1.7]], z = [g - 0.2, g + 3.6, g + 7.4, deck - 0.5];
    for (const [u, v] of legs) bar(a.at(u, v, g - 1), a.at(u, v, deck - 0.4), 0.16, I);
    for (let f = 0; f < 3; f++) legs.forEach((s, j) => { const e = legs[(j + 1) % 4]; bar(a.at(...s, z[f]), a.at(...e, z[f + 1]), 0.08, H); bar(a.at(...e, z[f]), a.at(...s, z[f + 1]), 0.08, H); bar(a.at(...s, z[f + 1]), a.at(...e, z[f + 1]), 0.09, H); });
    a.box(-3.1, 3.1, -3.1, 3.1, deck - 0.45, deck - 0.12, N);
    for (const [u, v] of [[-2.8, -2.8], [2.8, -2.8], [2.8, 2.8], [-2.8, 2.8]]) bar(a.at(u, v, deck - 0.2), a.at(u, v, deck + 2.6), 0.08, I);
    for (const v of [-3, 3]) for (const h of [0.55, 1.1]) a.box(-3, 3, v - 0.05, v + 0.05, deck + h - 0.05, deck + h + 0.05, I);
    m.solid([a.flat(-3.7, -3.7), a.flat(3.7, -3.7), a.flat(3.7, 3.7), a.flat(-3.7, 3.7)], deck + 2.5, [a.flat(-0.1, -0.1), a.flat(0.1, -0.1), a.flat(0.1, 0.1), a.flat(-0.1, 0.1)], deck + 4.3, G); bar([...c, deck + 4.2], [...c, deck + 7.6], 0.05, I);
  });
  // The stairs at both ends.
  for (const [q, turn] of [[[99.5, 130], deg(100)], [[-112, -139], deg(-105)]]) {
    const a = axis(m, local(q), turn), g = height(q), n = 4, h = (deck - g) / n; for (const u of [-2.6, 2.6]) for (const v of [-1.6, 1.6]) bar(a.at(u, v, g - 1), a.at(u, v, deck + 1), 0.13, I);
    for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, z0 = g + h * i, k = 7; for (let j = 0; j < k; j++) { const u = -s * 2.6 + (s * 5.2 * (j + 0.5)) / k, y = z0 + (h * (j + 1)) / k; a.box(u - 0.38, u + 0.38, s > 0 ? 0.1 : -1.5, s > 0 ? 1.5 : -0.1, y - 0.12, y, N); } a.box(Math.min(s * 2.6, s * 4), Math.max(s * 2.6, s * 4), -1.6, 1.6, z0 + h - 0.15, z0 + h, N); }
  }
  bar([...local([91.5, 123.8]), deck - 0.25], [...local([98.5, 127]), deck - 0.25], 0.9, H); bar([...local([-116, -132]), deck - 0.25], [...local([-113, -137]), deck - 0.25], 0.9, H);
  m.save("w1337277037", "Pattani Skywalk", "A simple shape, because the walkway is from about 2018. Its line, its five shelters and the stairs are from OpenStreetMap. The height of 12 m is from https://mgronline.com/travel/detail/9610000075142, and the steel legs, the Y-shaped posts and the green roofs are estimated from the photos there.", { replaces: ["w1337277036", "w1337277038", "w1337277044", "w1337277045", "w1337277046"], open: true, road: { height: deck, width: 1.8, ends: [at(89.5, 123.5), at(-117, -130)], along: line.map((q) => [...at(...q), deck]) } });
}

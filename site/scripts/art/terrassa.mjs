// Terrassa's landmarks: twelve brick chimneys of its old mills and brickworks, the three churches of the Seu d'Ègara, Masia Freixa, the Vapor Aymerich, Amat i Jover, the castle of Vallparadís and the cathedral.
//   BY=your-github-username node site/scripts/art/terrassa.mjs FOLDER [name ...]
// Plans come from OpenStreetMap (ODbL). Heights come from the laser scan of the Institut Cartogràfic i Geològic de Catalunya (CC BY 4.0), read with `above` in builder/cities/es-terrassa.mjs.
// Fronts, openings and colors are estimated from openly licensed photos on Wikimedia Commons, which SOURCES.md lists.
import fs from "node:fs";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { cross, dot, glb, shape, sub } from "./tools.mjs";

const [, , folder, ...only] = process.argv, BY = process.env.BY;
if (!folder || !BY) { console.error("Name a folder for the models, and set BY to your GitHub username"); process.exit(1); }
const PLACE = new URL("../../../places/es/terrassa", import.meta.url).pathname, { PI, cos, sin, abs, max, min, hypot, round } = Math;
const range = (n) => Array.from({ length: n }, (_, i) => i), mixed = (a, b, t) => a + (b - a) * t;

/** Drawing in meters along a building's own walls: `u` along it, `v` to its left, `y` up. The frame is turned `angle` degrees from east toward north around (east, north). */
function frame(s, angle = 0, [east, north] = [0, 0]) {
  const c = cos((angle * PI) / 180), d = sin((angle * PI) / 180), P = ([u, v, y]) => [east + u * c - v * d, y, -(north + u * d + v * c)];
  /** A flat piece that faces away from `from`. */
  const face = (m, pts, from) => {
    const p = pts.map(P), f = P(from), n = cross(sub(p[1], p[0]), sub(p[2], p[0])), out = dot(n, sub(p[0], f)) >= 0;
    for (let i = 1; i + 1 < p.length; i++) if (out) s.tri(m, p[0], p[i], p[i + 1]); else s.tri(m, p[0], p[i + 1], p[i]);
  };
  const k = {
    P, face,
    box(m, u0, u1, v0, v1, y0, y1, top = m) {
      const f = [(u0 + u1) / 2, (v0 + v1) / 2, (y0 + y1) / 2], r = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
      r.forEach(([a, b], i) => { const [g, h] = r[(i + 1) % 4]; face(m, [[a, b, y0], [g, h, y0], [g, h, y1], [a, b, y1]], f); });
      face(top, r.map(([a, b]) => [a, b, y1]), f); face(m, r.map(([a, b]) => [a, b, y0]), f);
    },
    /** Walls and a roof with its ridge along u. `over` is how far the eaves reach out. */
    gable(wall, roof, u0, u1, v0, v1, eave, ridge, over = 0.35, base = -1.5) {
      const vm = (v0 + v1) / 2, f = [(u0 + u1) / 2, vm, eave / 2], drop = ((ridge - eave) / ((v1 - v0) / 2)) * over, t = 0.22;
      for (const v of [v0, v1]) face(wall, [[u0, v, base], [u1, v, base], [u1, v, eave], [u0, v, eave]], f);
      for (const u of [u0, u1]) face(wall, [[u, v0, base], [u, v1, base], [u, v1, eave], [u, vm, ridge], [u, v0, eave]], f);
      for (const [v, o] of [[v0, -over], [v1, over]]) {
        const a = [[u0 - over, v + o, eave - drop], [u1 + over, v + o, eave - drop], [u1 + over, vm, ridge], [u0 - over, vm, ridge]], up = a.map(([p, q, y]) => [p, q, y + t]);
        face(roof, up, f); face(roof, a, [f[0], v + o * 0.5, ridge + 50]);
        range(4).filter((i) => i !== 2).forEach((i) => face(roof, [a[i], a[(i + 1) % 4], up[(i + 1) % 4], up[i]], [f[0], vm, eave]));
      }
    },
    /** Walls and a roof that leans one way, from `low` at v0 to `high` at v1. */
    lean(wall, roof, u0, u1, v0, v1, low, high, base = -1.5) {
      const f = [(u0 + u1) / 2, (v0 + v1) / 2, low / 2];
      face(wall, [[u0, v0, base], [u1, v0, base], [u1, v0, low], [u0, v0, low]], f); face(wall, [[u0, v1, base], [u1, v1, base], [u1, v1, high], [u0, v1, high]], f);
      for (const u of [u0, u1]) face(wall, [[u, v0, base], [u, v1, base], [u, v1, high], [u, v0, low]], f);
      face(roof, [[u0, v0, low], [u1, v0, low], [u1, v1, high], [u0, v1, high]].map(([u, v, y]) => [u, v, y + 0.12]), f);
    },
    /** Rings of [radius, height] around a spot, with `n` sides. */
    turned(m, u, v, n, rings, { start = 0, cap = true, part = 1 } = {}) {
      const at = (r, i, y) => [u + r * cos(((start + (i * 360 * part) / n) * PI) / 180), v + r * sin(((start + (i * 360 * part) / n) * PI) / 180), y];
      for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < n; i++) {
        const [r, y] = rings[j], [q, z] = rings[j + 1], f = [u, v, (y + z) / 2 - (r - q === 0 ? 0 : abs(z - y) < 0.01 ? 5 : 0)];
        if (q < 0.01) face(m, [at(r, i, y), at(r, i + 1, y), [u, v, z]], [u, v, y - 1]); else if (r < 0.01) continue; else face(m, [at(r, i, y), at(r, i + 1, y), at(q, i + 1, z), at(q, i, z)], f);
      }
      const [r, y] = rings.at(-1); if (cap && r > 0.01) range(n).forEach((i) => face(m, [at(r, i, y), at(r, i + 1, y), [u, v, y]], [u, v, y - 1]));
    },
    /** A pyramid roof over a square. */
    tip(m, u, v, half, y0, y1, over = 0.35) {
      const h = half + over, r = [[u - h, v - h], [u + h, v - h], [u + h, v + h], [u - h, v + h]];
      r.forEach(([a, b], i) => { const [g, d2] = r[(i + 1) % 4]; face(m, [[a, b, y0], [g, d2, y0], [u, v, y1]], [u, v, y0 - 1]); });
      face(m, r.map(([a, b]) => [a, b, y0]), [u, v, y0 + 1]);
    },
    /** A flat panel just off a wall: a window or a door. The wall runs from a to b, and `side` is where the outside is. */
    panel(m, [au, av], [bu, bv], y0, y1, { arch = 0, off = 0.06, side } = {}) {
      const l = hypot(bu - au, bv - av), nu = (bv - av) / l, nv = -(bu - au) / l, g = side ? Math.sign((side[0] - au) * nu + (side[1] - av) * nv) : 1, o = off * g, pts = [[au, av, y0], [bu, bv, y0]];
      if (arch) for (const i of range(11)) { const t = (i / 10) * PI, w = (1 + cos(t)) / 2; pts.push([mixed(au, bu, w), mixed(av, bv, w), y1 - arch + arch * sin(t)]); } else pts.push([bu, bv, y1], [au, av, y1]);
      face(m, pts.map(([u, v, y]) => [u + nu * o, v + nv * o, y]), [(au + bu) / 2 - nu * g, (av + bv) / 2 - nv * g, (y0 + y1) / 2]);
    },
    /** A flat shape with holes, `deep` thick, standing on a line from a to b. Points are [along, up]. */
    cut(m, [au, av], [bu, bv], outer, holes, deep, edge = m) {
      const l = hypot(bu - au, bv - av), tu = (bu - au) / l, tv = (bv - av) / l, nu = tv, nv = -tu, at = ([a, y], o) => P([au + tu * a - nu * o, av + tv * a - nv * o, y]);
      const V = (r) => r.map(([a, b]) => new Vector2(a, b)), signed = (r) => ShapeUtils.area(V(r)), ccw = (r) => (signed(r) < 0 ? [...r].reverse() : r), o = ccw(outer), h = holes.map((q) => ccw(q).reverse()), all = [...o, ...h.flat()];
      for (const f of ShapeUtils.triangulateShape(V(o), h.map(V))) { const q = f.map((i) => all[i]), r = signed(q) < 0 ? q.reverse() : q; s.tri(m, ...r.map((p) => at(p, 0))); s.tri(m, ...[...r].reverse().map((p) => at(p, deep))); }
      for (const r of [o, ...h]) r.forEach((p, i) => { const q = r[(i + 1) % r.length]; s.quad(edge, at(p, deep), at(q, deep), at(q, 0), at(p, 0)); });
    },
    /** A curved roof: `y` gives the height over a grid of spots, and an edge hangs down `rim` meters. */
    sheet(m, u0, u1, v0, v1, nu, nv, y, rim = 0.3) {
      const g = range(nu + 1).map((i) => range(nv + 1).map((j) => { const u = mixed(u0, u1, i / nu), v = mixed(v0, v1, j / nv); return [u, v, y(u, v)]; })), low = [(u0 + u1) / 2, (v0 + v1) / 2, -50];
      for (const i of range(nu)) for (const j of range(nv)) { face(m, [g[i][j], g[i + 1][j], g[i + 1][j + 1]], low); face(m, [g[i][j], g[i + 1][j + 1], g[i][j + 1]], low); }
      const f = [(u0 + u1) / 2, (v0 + v1) / 2, 3], hang = (p, q) => face(m, [p, q, [q[0], q[1], q[2] - rim], [p[0], p[1], p[2] - rim]], [f[0], f[1], (p[2] + q[2]) / 2]);
      if (rim) { for (const i of range(nu)) { hang(g[i][0], g[i + 1][0]); hang(g[i][nv], g[i + 1][nv]); } for (const j of range(nv)) { hang(g[0][j], g[0][j + 1]); hang(g[nu][j], g[nu][j + 1]); } }
    },
  };
  return k;
}

const STONE = "stone #a97c5c", STONE2 = "stone #b98d6b", TILE = "tile #b5694a", DARK = "paint #2e2a27", WOOD = "paint #5b4030";

/** Sant Pere: a long nave with a bell gable on its west front, and an aisle on the north. */
function santPere(s) {
  const k = frame(s, 6.2, [-29.4, 14.3]);
  k.gable(STONE, TILE, 0, 25.6, 1.2, 11.6, 8.9, 11.4);
  k.lean(STONE, TILE, 0.4, 25.2, 17.4, 11.6, 5.7, 8.2);
  // The crossing, its small tower, the chapel on the south and the apse
  k.gable(STONE2, TILE, 25.6, 31.4, 0.4, 13.2, 10.6, 12.6); k.box(STONE2, 27.4, 31.2, 1.6, 5.2, 9, 13.9, TILE); k.tip(TILE, 29.3, 3.4, 1.9, 13.9, 15);
  k.gable(STONE, TILE, 26.4, 32, -4.6, 0.6, 5.2, 7);
  k.turned(STONE, 31.4, 7.2, 7, [[5.4, -1.5], [5.4, 7]], { start: -90, part: 0.5, cap: false }); k.turned(TILE, 31.4, 7.2, 7, [[5.8, 7], [0, 10.4]], { start: -90, part: 0.5, cap: false });
  // The bell gable, with two open arches under a small roof
  k.box(STONE, -0.6, 2.4, 1.4, 11.2, -1.5, 11.8);
  const arch = (c) => [[c - 1, 13], [c + 1, 13], ...range(9).map((i) => [c + cos((i / 8) * PI), 15.6 + sin((i / 8) * PI)])];
  k.cut(STONE, [0, 9.8], [0, 2.8], [[0, 11.8], [7, 11.8], [7, 17.1], [0, 17.1]], [arch(2.1), arch(4.9)], 1.7);
  k.gable(STONE, TILE, -0.1, 1.8, 2.6, 10, 17.1, 17.8, 0.35, 17);
  for (const v of [4.9, 7.7]) k.turned("metal #4b4a45", 0.9, v, 10, [[0.6, 14], [0.42, 14.5], [0.3, 15.1], [0, 15.2]]);
  for (const u of [5, 11, 17, 23]) k.panel(DARK, [u, 1.2], [u + 0.7, 1.2], 5.4, 7.6, { arch: 0.35, side: [u, -9] });
  k.panel(WOOD, [12.4, 1.2], [14.2, 1.2], 0, 3.2, { arch: 0.9, side: [12, -9] }); k.panel(DARK, [-0.6, 6], [-0.6, 6.9], 7, 8.6, { arch: 0.45, side: [-9, 6] });
}

/** Sant Miquel: a square with a Greek cross that rises out of it in steps, and a seven-sided apse. */
function santMiquel(s) {
  const k = frame(s, 4, [0, -0.6]), A = 6.1, B = 3;
  k.box(STONE2, -A, A, -A, A, -1.5, 5.1);
  // The four low corners, whose roofs climb toward the arms of the cross
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const c = [i * B, j * B], o = [i * (A + 0.35), j * (A + 0.35)], f = [i * 4.5, j * 4.5, 0]; k.face(TILE, [[o[0], o[1], 5.15], [c[0], o[1], 5.5], [c[0], c[1], 6.6]], f); k.face(TILE, [[o[0], o[1], 5.15], [o[0], c[1], 5.5], [c[0], c[1], 6.6]], f); }
  k.gable(STONE2, TILE, -A - 0.05, A + 0.05, -B, B, 7, 8.2, 0.35, 0);
  const q = frame(s, 94, [0, -0.6]); q.gable(STONE2, TILE, -A - 0.05, A + 0.05, -B, B, 7, 8.2, 0.35, 0);
  k.box(STONE2, -B, B, -B, B, 6, 9); k.tip(TILE, 0, 0, B, 9, 10.6);
  k.turned(STONE2, A, 0.2, 7, [[3.5, -1.5], [3.5, 4.6]], { start: -90, part: 0.5, cap: false }); k.turned(TILE, A, 0.2, 7, [[3.9, 4.6], [0, 6.6]], { start: -90, part: 0.5, cap: false });
  k.panel(WOOD, [-A - 0.05, -0.8], [-A - 0.05, 0.8], 0, 2.6, { side: [-20, 0] }); k.panel(DARK, [-A - 0.05, -0.45], [-A - 0.05, 0.45], 4.4, 6, { arch: 0.45, side: [-20, 0] });
  for (const f of [k, q]) for (const g of [-1, 1]) f.panel(DARK, [g * A * 1.01, -0.4], [g * A * 1.01, 0.4], 4.6, 6, { arch: 0.4, side: [g * 20, 0] });
}

/** Santa Maria: one nave, a cross, an eight-sided lantern and a bell tower on top of it. */
function santaMaria(s) {
  const k = frame(s, 5.4, [2.1, -24.4]);
  k.gable(STONE, TILE, 0, 11.5, -3.6, 7, 8, 10.4); k.lean(STONE, TILE, 0.4, 20, -7, -3.6, 5, 6.6);
  k.gable(STONE, TILE, 20, 26.3, -1.2, 9.4, 10, 11.6);
  const q = frame(s, 95.4, [2.1, -24.4]); q.gable(STONE, TILE, -5.6, 12.8, -19.8, -11.2, 7.6, 9.4);
  // The lantern stands on the crossing
  k.turned(STONE2, 15.4, 2.2, 8, [[5.4, 7], [5.4, 11.4]], { start: 22.5 }); k.turned(TILE, 15.4, 2.2, 8, [[5.9, 11.4], [2, 13.4]], { start: 22.5 });
  k.box(STONE2, 13.5, 17.3, 0.3, 4.1, 12, 18.4); k.tip(TILE, 15.4, 2.2, 1.9, 18.4, 20.4);
  for (const [a, b, o] of [[[13.5, 0.3], [17.3, 0.3], [15, -9]], [[13.5, 4.1], [17.3, 4.1], [15, 20]], [[13.5, 0.3], [13.5, 4.1], [0, 2]], [[17.3, 0.3], [17.3, 4.1], [40, 2]]]) for (const t of [0.28, 0.72]) { const e = (d) => [mixed(a[0], b[0], t + d), mixed(a[1], b[1], t + d)]; k.panel(DARK, e(-0.12), e(0.12), 15, 17.4, { arch: 0.45, side: o }); }
  // The west front: a round doorway, a window and shallow pilasters
  k.panel(STONE2, [0, 0.4], [0, 3], 0, 4, { arch: 1.3, side: [-9, 1], off: 0.05 }); k.panel(WOOD, [0, 0.8], [0, 2.6], 0, 3.4, { arch: 0.9, side: [-9, 1], off: 0.1 }); k.panel(DARK, [0, 1.25], [0, 2.15], 6.2, 7.9, { arch: 0.45, side: [-9, 1] });
  for (const v of [-3.6, 6.4]) k.box(STONE2, -0.18, 0.1, v, v + 0.6, -1, 8); for (const u of range(6).map((i) => 1.2 + i * 1.9)) k.box(STONE2, u, u + 0.4, 6.9, 7.16, -1, 7.8);
  for (const u of [3.2, 7.2]) k.panel(DARK, [u, 7], [u + 0.6, 7], 4.8, 6.6, { arch: 0.3, side: [u, 20] });
}

const WHITE = "paint #f1eee6", SHELL = "stone #cfcac0", GREEN = "paint #2f5a4a", BLIND = "tile #c9c2bd";
/** An arch in the shape of a parabola, as [along, up] from its left foot. */
const parabola = (c, half, top, foot = 0.05, n = 14) => range(n + 1).map((i) => { const t = 1 - (2 * i) / n; return [c + half * t, foot + (top - foot) * (1 - t * t)]; });

/** Masia Freixa: white walls and parabolic arches under a rolling shell, a taller hall across the middle, and a slender tower. */
function freixa(s) {
  const k = frame(s, -1.3, [-23.1, -9.6]), L = 42.9, N = 8, W = L / N, bay = (u) => abs(sin((PI * u) / W));
  // The body, set back behind the porch
  k.box(WHITE, 0.3, L - 0.3, 3.6, 15.6, -1, 5.4);
  k.sheet(SHELL, -0.1, L + 0.1, 3.4, 15.9, N * 8, 14, (u, v) => { const t = (v - 9.4) / 6.4; return 5.5 + 2.7 * max(0, 1 - t * t) + 0.35 * bay(u); }, 0.5);
  for (const u of [0.28, L - 0.28]) k.cut(WHITE, u < 9 ? [u, 15.7] : [u, 3.5], u < 9 ? [u, 3.5] : [u, 15.7], [[0, 5], [12.2, 5], ...range(13).map((i) => { const t = 1 - i / 6; return [6.1 + 6.1 * t, 5.4 + 2.7 * (1 - t * t)]; })], [], 0.3);
  // The porch: one arch for each bay, its feet leaning together into shared columns, and a shell over each that swells toward the front
  const crown = (u) => 5.1 + 1.5 * bay(u) ** 0.8;
  k.cut(WHITE, [0, 0], [L, 0], [[0, -1], [L, -1], ...range(N * 10 + 1).map((i) => { const u = L - (i * L) / (N * 10); return [u, crown(u)]; })], range(N).map((i) => parabola((i + 0.5) * W, W / 2 - 0.42, 4.7)), 0.55);
  for (const g of [0, L]) k.cut(WHITE, g ? [L, 0] : [0.5, 3.9], g ? [L, 3.9] : [0.5, 0], [[0, -1], [3.9, -1], [3.9, 5.3], [0, 5.3]], [parabola(1.95, 1.4, 4.3)], 0.5);
  k.sheet(SHELL, -0.25, L + 0.25, -0.3, 4.2, N * 10, 6, (u, v) => crown(u) + 0.12 + 0.35 * sin((PI * max(0, v)) / 4.2), 0.3);
  k.box("stone #cdbb9c", -0.3, L + 0.3, -0.3, 4, -1, 0.05);
  // Green shutters and a tiled dado behind the porch
  range(N).forEach((i) => { const c = (i + 0.5) * W; k.panel(BLIND, [c - W / 2 + 0.05, 3.6], [c + W / 2 - 0.05, 3.6], 0.05, 1.7, { side: [c, -9], off: 0.03 }); k.face(GREEN, parabola(c, 0.85, 3.7).map(([u, y]) => [u, 3.5, y]), [c, 9, 1.5]); });
  range(N - 1).forEach((i) => { if (i === 3) return; const c = (i + 0.6) * W; k.face(GREEN, parabola(c, 0.7, 4.2, 1.4).map(([u, y]) => [u, 15.72, y]), [c, 9, 2]); });
  // The hall across the middle
  const h0 = 18.6, h1 = 25.2, hm = (h0 + h1) / 2, hall = (u, v) => { const t = (u - hm) / ((h1 - h0) / 2); return 7.6 + (6.3 + 0.55 * abs(cos((PI * (v - 3)) / 4.4))) * max(0, 1 - t * t) ** 0.75; };
  k.box(WHITE, h0, h1, 3.2, 16, 4, 7.7); k.sheet(SHELL, h0 - 0.15, h1 + 0.15, 2.9, 16.3, 16, 18, (u, v) => hall(min(h1, max(h0, u)), v), 0.3);
  for (const v of [3, 16.2]) { const o = range(17).map((i) => { const u = mixed(h1, h0, i / 16); return [u - h0, hall(u, v) - 0.1]; }); k.cut(WHITE, v < 9 ? [h0, v] : [h1, v], v < 9 ? [h1, v] : [h0, v], [[0, 5], [h1 - h0, 5], ...o], [], 0.3); const e = v < 9 ? v - 0.05 : v + 0.05; k.face(GREEN, parabola(hm, 1.5, 11.6, 8).map(([u, y]) => [u, e, y]), [hm, 9.5, 9]); }
  k.box(WHITE, h0 + 0.6, h1 - 0.4, 15.9, 19.4, -1, 7); k.sheet(SHELL, h0 + 0.4, h1 - 0.2, 15.7, 19.7, 10, 4, (u) => 7 + 1.2 * max(0, 1 - ((u - hm - 0.1) / 3.2) ** 2), 0.3);
  // The round room at the east end, under its dome
  k.turned(WHITE, L + 0.2, 8.9, 20, [[3.2, -1], [3.2, 7.2]]); k.turned(SHELL, L + 0.2, 8.9, 20, [[3.45, 7], [3.3, 8], [2.7, 9.2], [1.6, 10.1], [0, 10.5]]);
  for (const a of [-50, -18, 14, 46]) { const u = L + 0.2 + 3.24 * cos((a * PI) / 180), v = 8.9 + 3.24 * sin((a * PI) / 180), t = [-sin((a * PI) / 180) * 0.62, cos((a * PI) / 180) * 0.62]; for (const [y0, y1] of [[0.9, 3.4], [4.6, 6.4]]) k.panel(GREEN, [u - t[0], v - t[1]], [u + t[0], v + t[1]], y0, y1, { arch: 0.6, side: [u * 2 - L, v * 2 - 8.9], off: 0.05 }); }
  // The tower: eight sides that flare out under a balcony, and a small dome
  const tu = 40.5, tv = 15.2, o = { start: 22.5 };
  k.turned(WHITE, tu, tv, 8, [[2.1, -1], [1.75, 2], [1.6, 9], [1.6, 15.4], [1.9, 16.8], [2.75, 18.2], [2.75, 18.5]], o); k.turned("paint #7d8590", tu, tv, 8, [[2.82, 18.3], [2.82, 18.5]], o);
  k.turned(WHITE, tu, tv, 8, [[2.62, 18.5], [2.62, 19.5]], { ...o, cap: false }); k.turned(WHITE, tu, tv, 8, [[2.72, 19.5], [2.72, 19.68]], o);
  k.turned(WHITE, tu, tv, 12, [[1.45, 18.5], [1.45, 21]]); k.turned(SHELL, tu, tv, 12, [[1.75, 21], [1.6, 21.9], [1.1, 22.8], [0.45, 23.4], [0, 23.6]]); k.turned("metal #555a5c", tu, tv, 5, [[0.05, 23.5], [0.03, 26]]);
  for (const a of range(8).map((i) => i * 45)) { const c = cos((a * PI) / 180), d = sin((a * PI) / 180), R = 1.5; for (const [y0, y1, r] of a % 90 ? [[19.4, 20.7, R]] : [[5, 6.6, 1.62], [11, 12.6, 1.5], [19.4, 20.7, R]]) k.panel(DARK, [tu + r * c + d * 0.25, tv + r * d - c * 0.25], [tu + r * c - d * 0.25, tv + r * d + c * 0.25], y0, y1, { arch: 0.25, side: [tu + 9 * c, tv + 9 * d], off: 0.08 }); }
}

const BRICK = "brick #b8755a", VAULT = "tile #c08a6c", GLASS = "glass #6d7f88";
/** The hall's plan along its own rows, 17 degrees from east toward north. */
const HALL = [[-33, 89.2], [29.8, 97.7], [30.5, 91.5], [29, 74.2], [27.9, 62.1], [26.4, 43.5], [26.1, 41], [27.3, 20.8], [28, -6.6], [28.7, -27.3], [29.1, -45.6], [30.7, -96.6], [-27.2, -98.5], [-30.7, -28.3], [-31.1, -12], [-31.2, 13.7], [-31.5, 25], [-31.8, 44.7]];
/** Where a line across the hall enters and leaves it. */
const across = (v) => { const u = HALL.flatMap(([a, b], i) => { const [c, d] = HALL[(i + 1) % HALL.length]; return b > v !== d > v ? [a + ((c - a) * (v - b)) / (d - b)] : []; }); return u.length > 1 ? [min(...u), max(...u)] : null; };
/** The Vapor Aymerich, Amat i Jover: rows of brick vaults that lean like the teeth of a saw, each with glass on its north side. */
function vapor(s) {
  const k = frame(s, 17), TEETH = 22, V0 = -96.4, V1 = 90.6, D = (V1 - V0) / TEETH, LOW = 4.4, SPRING = 5.2, CROWN = 7;
  for (const i of range(TEETH)) {
    const a = V0 + i * D, b = a + D, [l0, r0] = across(a + 0.05), [l1, r1] = across(b - 0.05), n = 6, f = [(l0 + r0) / 2, (a + b) / 2, 1];
    // Each row has six or seven shallow vaults side by side. Its north edge follows their arches, and its south edge is the gutter.
    const top = (t) => { const x = (t * n) % 1 || (t === 1 ? 1 : 0); return SPRING + (CROWN - SPRING) * (1 - (2 * x - 1) ** 2); }, STEPS = n * 10, at = (t, w, y) => [mixed(mixed(l0, l1, w), mixed(r0, r1, w), t), mixed(a, b, w), y];
    for (const j of range(STEPS)) {
      const t = j / STEPS, q = (j + 1) / STEPS, rise = (x, w) => mixed(LOW + (top(x) - SPRING) * 0.35, top(x), w);
      for (const w of range(3)) k.face(VAULT, [at(t, w / 3, rise(t, w / 3)), at(q, w / 3, rise(q, w / 3)), at(q, (w + 1) / 3, rise(q, (w + 1) / 3)), at(t, (w + 1) / 3, rise(t, (w + 1) / 3))], [f[0], f[1], -60]);
      // Glass under an edge of brick
      k.face(BRICK, [at(t, 1, top(t) - 0.35), at(q, 1, top(q) - 0.35), at(q, 1, top(q)), at(t, 1, top(t))], f); k.face(GLASS, [at(t, 0.99, LOW), at(q, 0.99, LOW), at(q, 0.99, top(q) - 0.35), at(t, 0.99, top(t) - 0.35)], f);
    }
    for (const j of range(n + 1)) { const p = at(j / n, 1, 0); k.box(BRICK, p[0] - 0.25, p[0] + 0.25, p[1] - 0.1, p[1] + 0.1, LOW, SPRING + 0.3); }
    // The outer walls step up with the roof. Each bay has an arched window.
    for (const [g, h] of [[l0, l1], [r0, r1]]) { const out = [g === l0 ? -200 : 200, (a + b) / 2]; k.face(BRICK, [[g, a, -1.5], [h, b, -1.5], [h, b, SPRING], [g, a, LOW]], f); const e = (w) => [mixed(g, h, w), mixed(a, b, w)]; for (const w of [0.3, 0.7]) k.panel(DARK, e(w - 0.09), e(w + 0.09), 1.2, 3.5, { arch: 0.5, side: out }); }
  }
  for (const [v, y] of [[V0, LOW + 0.65], [V1, LOW]]) { const [l, r] = across(v + (v < 0 ? 0.05 : -0.05)); k.face(BRICK, [[l, v, -1.5], [r, v, -1.5], [r, v, y], [l, v, y]], [(l + r) / 2, 0, 1]); range(12).forEach((i) => { const u = mixed(l, r, (i + 0.5) / 12); k.panel(DARK, [u - 0.8, v], [u + 0.8, v], 1.2, 3.6, { arch: 0.6, side: [u, v * 3] }); }); }
  { // The slanted end toward the northeast, past the last whole row
    const [l, r] = across(V1); k.lean(BRICK, VAULT, l + 0.1, r - 0.2, V1, V1 + 4.2, 5.8, 4.6);
  }
  // The engine house, the boiler room and the front with the gate, on the Rambla's side
  k.gable(BRICK, VAULT, -47.4, -31, -0.9, 13.2, 7.2, 9.4); k.box(BRICK, -47.6, -30.6, -12.1, -1, -1.5, 11, VAULT); k.gable(BRICK, VAULT, -47.6, -30.6, -12.1, -1, 10.6, 12.4); k.gable(BRICK, VAULT, -46.2, -30.8, -26, -12.1, 7.4, 9.6);
  for (const [v0, v1, y] of [[0.6, 12, 5.6], [-24.6, -13.2, 5.6]]) range(3).forEach((i) => { const c = mixed(v0, v1, (i + 0.5) / 3), u = v0 > 0 ? -47.4 : -46.2; k.panel(DARK, [u, c - 1.1], [u, c + 1.1], 1, y, { arch: 1.1, side: [-90, c] }); });
  k.panel("brick #cf9b7c", [-47.6, -9.3], [-47.6, -3.8], 0, 7.4, { arch: 2.75, side: [-90, -6], off: 0.06 }); k.panel(DARK, [-47.6, -8.6], [-47.6, -4.5], 0, 6.6, { arch: 2.05, side: [-90, -6], off: 0.14 });
}

const CASTLE = "stone #b08a68", CROWNED = "stone #bd9a78";
/** The castle of Vallparadís, later a charterhouse: four wings around a small cloister, plain square towers without battlements, a gallery over the outer court and a bridge to the gate. */
function castell(s) {
  const k = frame(s, -20), YARD = [-7.4, 0.4, -4.2, 3.6];
  // Wings: west, north, east and south of the yard. The cloister's own roofs slope inward.
  k.box(CASTLE, -18.6, -11.6, -3.8, 13.3, -2, 13.6, TILE); k.box(CASTLE, -11.6, 8.4, 6.6, 12.8, -2, 11.9, TILE); k.box(CASTLE, 3.8, 11, -11, 12.4, -2, 12, TILE); k.box(CASTLE, -11.7, 11, -11, -7.4, -2, 12.4, TILE);
  for (const [r, low] of [[[[-11.6, -7.4], [3.8, -7.4], [YARD[1], YARD[2]], [YARD[0], YARD[2]]]], [[[3.8, -7.4], [3.8, 6.6], [YARD[1], YARD[3]], [YARD[1], YARD[2]]]], [[[3.8, 6.6], [-11.6, 6.6], [YARD[0], YARD[3]], [YARD[1], YARD[3]]]], [[[-11.6, 6.6], [-11.6, -7.4], [YARD[0], YARD[2]], [YARD[0], YARD[3]]]]]) {
    const [a, b, c, d] = r; void low; k.face(TILE, [[...a, 12.6], [...b, 12.6], [...c, 11.4], [...d, 11.4]], [0, 0, -50]);
    const mid = [(YARD[0] + YARD[1]) / 2, (YARD[2] + YARD[3]) / 2], back = [d[0] * 2 - mid[0] + (c[0] - d[0]) / 2, d[1] * 2 - mid[1] + (c[1] - d[1]) / 2, 5];
    k.face(CASTLE, [[...d, 1], [...c, 1], [...c, 11.5], [...d, 11.5]], back);
    // Two rows of pointed arches around the yard
    range(4).forEach((i) => { const e = (t) => [mixed(d[0], c[0], t), mixed(d[1], c[1], t)]; for (const [y0, y1] of [[1.2, 5], [6.2, 9.4]]) k.panel(DARK, e((i + 0.22) / 4), e((i + 0.78) / 4), y0, y1, { arch: 0.9, side: mid }); });
  }
  k.face("stone #a39684", [[YARD[0], YARD[2], 1.05], [YARD[1], YARD[2], 1.05], [YARD[1], YARD[3], 1.05], [YARD[0], YARD[3], 1.05]], [-3, 0, -9]);
  // The outer court on the south, behind a lower wall
  k.box(CASTLE, -11.8, 6.6, -16.4, -15.4, -2, 6); k.box(CASTLE, -11.8, -10.7, -16.4, -11, -2, 9.4); k.box("stone #a39684", -10.8, 10.8, -15.6, -11, -2, 1.6); k.box(CASTLE, 9.8, 11, -16.4, -11, -2, 11);
  // The gallery of pointed arches above that court
  range(7).forEach((i) => { const u = -8.6 + i * 2; k.panel(DARK, [u, -11], [u + 1.4, -11], 8, 11, { arch: 0.9, side: [u, -50] }); });
  // Towers
  for (const [u0, u1, v0, v1, y] of [[-20.2, -15.7, 9.4, 14.4, 15.8], [8.6, 14, 9, 13.8, 13.4], [6.6, 11.8, -16.5, -12.4, 13.8], [10.4, 12.2, -4.1, 1.1, 13.3], [-5.3, -0.9, 12.4, 14.6, 12.6]]) { k.box(CASTLE, u0, u1, v0, v1, -2, y, CROWNED); }
  // The gate on the north, and its bridge over the moat
  k.box(CASTLE, -13.6, -10.8, 13.2, 25, 1.5, 2.3, "stone #a39684"); for (const u of [-13.6, -11.1]) k.box(CASTLE, u, u + 0.3, 13.2, 25, 2.3, 3); k.box(CASTLE, -13.6, -10.8, 13.2, 14.4, -2, 1.5); k.box(CASTLE, -13.6, -10.8, 21, 25, -2, 1.5);
  k.panel(CROWNED, [-13.4, 13.3], [-11.7, 13.3], 2.3, 5.8, { arch: 0.85, side: [-12, 60] }); k.panel(WOOD, [-13.2, 13.3], [-11.9, 13.3], 2.3, 5.4, { arch: 0.65, side: [-12, 60], off: 0.12 });
  // A few small windows, and arrow slits low in the walls
  for (const [v, y] of [[-0.6, 8.6], [5, 9]]) k.panel(DARK, [-18.6, v], [-18.6, v + 0.7], y, y + 1.1, { side: [-60, v] });
  for (const [u, y] of [[1, 8.6], [5.4, 8.8]]) k.panel(DARK, [u, 12.8], [u + 0.7, 12.8], y, y + 1.1, { side: [u, 60] });
  for (const [u, v, y] of [[12.2, -1.8, 9], [11.8, -14.6, 10], [11, 5, 7]]) k.panel(DARK, [u, v], [u, v + 0.8], y, y + 1.2, { side: [60, v] });
  k.panel(DARK, [8.8, -16.5], [9.6, -16.5], 10, 11.2, { side: [9, -60] }); for (const u of [7.6, 9.1, 10.6]) k.panel(DARK, [u, -16.5], [u + 0.15, -16.5], 4.4, 5.6, { side: [u, -60] });
}

const PALE = "ashlar #ddd6c8", GRAY = "stone #a99680", ROOF = "tile #a8694f";
/** The cathedral of Sant Esperit: a wide Gothic nave between buttresses, a front of white stone with three deep gates, and an eight-sided bell tower. */
function catedral(s) {
  const k = frame(s, 24, [-21.2, -7]), H = 7.9, E = 40;
  k.gable(GRAY, ROOF, 0, E, -H, H, 22, 24.2);
  // The many-sided end, a little taller
  const end = [[E - 12, -H], [E, -H], [E + 6, -H * 0.62], [E + 8.4, 0], [E + 6, H * 0.62], [E, H], [E - 12, H]], f = [E - 4, 0, 10];
  end.forEach((p, i) => { const q = end[(i + 1) % end.length]; k.face(GRAY, [[...p, -1.5], [...q, -1.5], [...q, 22.4], [...p, 22.4]], f); k.face(ROOF, [[...p, 22.4], [...q, 22.4], [E - 1, 0, 25.6]], [E - 1, 0, 0]); });
  for (const p of [[E + 3, -H * 0.81], [E + 3, H * 0.81], [E + 7.2, -H * 0.31], [E + 7.2, H * 0.31]]) k.panel(GLASS, [p[0] - (p[1] > 0 ? 0.4 : -0.4) * 0.8, p[1] - 0.7], [p[0] + (p[1] > 0 ? 0.4 : -0.4) * 0.8, p[1] + 0.7], 13, 20, { arch: 0.9, side: [p[0] + 9, p[1] * 3], off: 0.5 });
  // Chapels between the buttresses
  k.lean(GRAY, ROOF, 1, 40, 14.4, H, 10, 12.6); k.lean(GRAY, ROOF, 0.5, 38, -14.6, -H, 13.4, 15.4);
  for (const i of range(7)) { const u = 3 + i * 5.7; for (const g of [-1, 1]) { k.box(GRAY, u - 0.55, u + 0.55, min(g * H, g * 11.4), max(g * H, g * 11.4), 9, 18.6); k.box(GRAY, u - 0.55, u + 0.55, min(g * H, g * 9.4), max(g * H, g * 9.4), 18, 20.8); if (i < 6) k.panel(GLASS, [u + 1.7, g * H], [u + 4, g * H], 15.8, 20.6, { arch: 1.15, side: [u, g * 40] }); } }
  // The sacristy and the parish rooms
  k.box(GRAY, 12, 24, 13.8, 19, -1.5, 9.6, ROOF); k.box(GRAY, 40, 50, -14, -7, -1.5, 11.6, ROOF); k.box(GRAY, 26, 40, -13.6, -H, -1.5, 16.2, "stone #c9bfae");
  // The front is from 1917 and may still be protected, so it stays plain: a white wall, a taller block behind it and three pointed openings, without gables, frames or pinnacles.
  k.box(PALE, -9.6, -3.2, -18.4, 17.6, -1.5, 14.4); k.box(PALE, -3.2, 0.4, -9.4, 9.4, -1.5, 22.8);
  for (const v of [-10.6, 0, 10.6]) {
    const wide = v ? 2.75 : 3.25, tall = v ? 8.1 : 9.1, up = (t) => tall - wide * (3 ** 0.5 - (4 - (2 - t) ** 2) ** 0.5), u = -9.66;
    k.face(DARK, [[u, v - wide, 0], ...range(9).map((i) => [u, v - wide + (wide * i) / 8, up(i / 8)]), ...range(8).map((i) => [u, v + (wide * (i + 1)) / 8, up(1 - (i + 1) / 8)]), [u, v + wide, 0]], [0, v, 5]);
  }
  // The bell tower. The scan has its parapet at 45.5 m and the floor behind it at 43.4 m.
  const t = frame(s, 24, [18.3, 2]), o = { start: 22.5 };
  t.turned(PALE, 0, 0, 8, [[4.3, -1.5], [4.3, 33]], o); t.turned(PALE, 0, 0, 8, [[4.6, 33], [4.6, 33.6]], o); t.turned("paint #6b645a", 0, 0, 8, [[2.9, 33.5], [2.9, 41.4]], o);
  range(8).forEach((i) => { const a = ((22.5 + i * 45) * PI) / 180, c = [4 * cos(a), 4 * sin(a)]; t.turned(PALE, c[0], c[1], 6, [[0.72, 33.5], [0.72, 41.4]], { cap: false }); const b = ((i * 45) * PI) / 180, m = [3.75 * cos(b), 3.75 * sin(b)]; t.turned(PALE, m[0], m[1], 6, [[0.22, 33.5], [0.22, 41.4]], { cap: false }); });
  t.turned(PALE, 0, 0, 8, [[4.4, 41.2], [4.4, 43.4]], o); t.turned(PALE, 0, 0, 8, [[4.7, 43.2], [4.7, 43.6]], o); t.turned(PALE, 0, 0, 8, [[4.4, 43.4], [4.4, 45.5]], { ...o, cap: false }); t.turned("ashlar #cdc4b3", 0, 0, 8, [[4, 45.5], [4, 43.6]], { ...o, cap: false }); range(8).forEach((i) => { const a = ((22.5 + i * 45) * PI) / 180, b = a + PI / 4, p = (r, x) => [r * cos(x), r * sin(x), 45.5]; t.face(PALE, [p(4.4, a), p(4.4, b), p(4, b), p(4, a)], [0, 0, 0]); });
  for (const g of [-1.1, 1.1]) t.turned("metal #55534c", g, 0, 5, [[0.09, 43.5], [0.09, 47]], { cap: false }); t.box("metal #55534c", -1.2, 1.2, -0.08, 0.08, 46.9, 47.1); t.turned("metal #5c584c", 0, 0, 10, [[0.7, 45.4], [0.5, 46], [0.35, 46.7], [0, 46.9]]);
  for (const a of [0, 90, 180, 270]) { const b = (a * PI) / 180, R = 4.3 * cos(PI / 8); for (const y of [14, 22, 28]) t.panel(DARK, [R * cos(b) + 0.35 * sin(b), R * sin(b) - 0.35 * cos(b)], [R * cos(b) - 0.35 * sin(b), R * sin(b) + 0.35 * cos(b)], y, y + 2.4, { arch: 0.35, side: [20 * cos(b), 20 * sin(b)] }); }
}

/** A brick chimney: a square foot, a round shaft that narrows, and a collar at the top. `stairs` wind around the outside of the tallest. */
const chimney = (tall, stairs) => (s) => {
  const k = frame(s), r = min(2.9, max(1, tall * 0.055)), foot = tall * 0.13, thin = r * 0.58, at = (y) => mixed(r * 0.92, thin, (y - foot) / (tall - foot)), RED = "brick #a4634a";
  k.box(BRICK, -r, r, -r, r, -1.5, foot); k.box(RED, -r - 0.15, r + 0.15, -r - 0.15, r + 0.15, foot - 0.4, foot);
  k.turned(BRICK, 0, 0, 16, [[r * 0.92, foot], [at(tall - 1.8), tall - 1.8]], { cap: false }); k.turned(RED, 0, 0, 16, [[at(tall - 1.8), tall - 1.8], [thin + 0.35, tall - 1.3], [thin + 0.35, tall - 0.5], [thin + 0.1, tall]]); k.turned("paint #26211f", 0, 0, 16, [[thin - 0.15, tall + 0.01], [0, tall + 0.02]]);
  if (!stairs) return;
  const spot = (i) => { const y = foot + i * 0.27; return [at(y) - 0.05, i * 0.21, y]; };
  for (const i of range(round((tall - foot - 3) / 0.27))) {
    const [q, a, y] = spot(i), [, b] = spot(i + 1), w = [[q, a], [q + 0.6, a], [q + 0.6, b], [q, b]].map(([d, e]) => [d * cos(e), d * sin(e)]);
    k.face("brick #c98d70", w.map((p) => [...p, y + 0.2]), [0, 0, y - 5]); k.face(RED, [[...w[1], y], [...w[2], y], [...w[2], y + 0.2], [...w[1], y + 0.2]], [0, 0, y]); k.face(RED, w.map((p) => [...p, y]), [0, 0, y + 9]);
  }
};
/** Where the map has a spot for the chimney and an outline of its foot too, that outline is named, or a block would stand in the chimney. */
const CHIMNEYS = [
  ["bobila-almirall", "n480443389", "Xemeneia de la Bòbila Almirall", 41.557702, 1.99959, 61.8, "w171647200", true],
  ["bobila-almirall-2", "n1826480243", "Xemeneia de la Bòbila Almirall (2)", 41.554784, 1.997623, 42.2, "w171654693"],
  ["terrassa-industrial", "n1826450402", "Xemeneia de la Terrassa Industrial", 41.557081, 2.01604, 49.2],
  ["tintoreria-lanera", "n1826466376", "Xemeneia Tintoreria Lanera", 41.568476, 2.011974, 40.8],
  ["manufactura-auxiliar", "n1826532114", "Xemeneia Manufactura Auxiliar", 41.554995, 2.014272, 42, "w171659563"],
  ["manufactura-auxiliar-2", "w171659564", "Xemeneia Manufactura Auxiliar", 41.556085, 2.01538, 31.8],
  ["tipsa", "n1826562034", "Xemeneia de la TIPSA", 41.551021, 2.01537, 27.2],
  ["cal-guardiola", "n5469613178", "Xemeneia de Cal Guardiola", 41.565131, 2.017591, 31],
  ["vapor-aymerich-xemeneia", "w143358531", "Xemeneia del Vapor Aymerich, Amat i Jover", 41.564885, 2.007882, 42.2],
  ["saphil", "w168743684", "Xemeneia de la SAPHIL", 41.565234, 2.006119, 41.4],
  ["vapor-amat", "w171656266", "Xemeneia del Vapor Amat", 41.564046, 2.010251, 11.4],
  ["vapor-montset", "w171660719", "Xemeneia Vapor Montset", 41.567038, 2.007464, 23.6],
];

const SEU = [41.566878, 2.018615], SCAN = "The plan is from OpenStreetMap and the heights from the 2021 to 2023 laser scan of the Institut Cartogràfic i Geològic de Catalunya (CC BY 4.0).";
const MODELS = {
  "sant-pere": { draw: santPere, building: "w143245455", name: "Sant Pere", at: SEU, notes: `${SCAN} The belfry, windows and colors are estimated from open photos.` },
  "sant-miquel": { draw: santMiquel, building: "w143245871", name: "Sant Miquel", at: SEU, notes: `${SCAN} Windows, doors and colors are estimated from an open photo.` },
  "santa-maria": { draw: santaMaria, building: "w143246097", name: "Santa Maria", at: SEU, notes: `${SCAN} Windows, doors and colors are estimated from an open photo. The east end was drawn without a photo.` },
  "masia-freixa": { draw: freixa, building: "w168743667", name: "Masia Freixa", at: [41.563021, 2.004249], notes: `${SCAN} The scan has a gap where the tower's dome stands, so its top at 23.6 m, without the rod, is estimated from open photos, like the arches, shutters and colors. The north side was drawn without a photo.` },
  "vapor-aymerich": { draw: vapor, building: "w143358490", name: "Vapor Aymerich, Amat i Jover", at: [41.565315, 2.008193], notes: `${SCAN} The rows of vaults were counted in the institute's aerial photo and the scan. The glass and brick follow open photos from inside, and the outer walls and the front are estimated.` },
  "castell-vallparadis": { draw: castell, building: "w100770949", name: "Castell Cartoixa de Vallparadís", at: [41.564611, 2.019149], notes: `${SCAN} The gallery, windows and colors are estimated from open photos. The spot of the bridge is from OpenStreetMap.` },
  "catedral-sant-esperit": { draw: catedral, building: "w143361299", name: "Catedral del Sant Esperit", at: [41.562129, 2.01195], notes: `${SCAN} The belfry's openings, the bell frame and the colors are estimated from open photos. The front dates from 1917 and one of its architects died in 1949, so its design may still be protected. It is a plain wall with three pointed openings on purpose: please don't add its gables, frames, pinnacles or statues.` },
  ...Object.fromEntries(CHIMNEYS.map(([id, building, name, lat, lon, tall, outline, stairs]) => [id, { draw: chimney(tall, stairs), building, name, at: [lat, lon], ...(outline && { replaces: [outline] }), source: `https://www.openstreetmap.org/${building[0] === "n" ? "node" : "way"}/${building.slice(1)}`, notes: `The spot is from OpenStreetMap and the height from the 2021 to 2023 laser scan of the Institut Cartogràfic i Geològic de Catalunya (CC BY 4.0). Its width, foot, collar and color are estimated.${stairs ? " The stairs around its outside follow open photos, and the number of turns is estimated." : ""}` }])),
};
fs.mkdirSync(folder, { recursive: true });
for (const [id, { draw, ...o }] of Object.entries(MODELS)) {
  if (only.length && !only.includes(id)) continue;
  const s = shape(), file = `${folder}/${id}.glb`;
  draw(s); fs.writeFileSync(file, glb(s));
  await addLandmark(PLACE, file, { id, by: BY, source: `https://www.openstreetmap.org/way/${o.building.slice(1)}`, license: "ODbL-1.0", credit: "OpenStreetMap contributors", ...o }, console.log);
}

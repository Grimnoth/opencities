// Five landmarks of Khiva: Kalta Minor, the minarets of Islam Khodja and Juma Mosque, Pahlavan Mahmud Mausoleum and Muhammad Amin Khan Madrasa.
// Outlines come from OpenStreetMap. Heights are named in places/uz/khiva/buildings or on OpenStreetMap, and the rest is read from openly licensed photos, so smaller parts are estimated.
// Run with: node site/scripts/art/khiva-landmarks.mjs places/uz/khiva [id ...]
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { UP } from "./football-ground.mjs";
import { glb, mix } from "./tools.mjs";
import { kit } from "./walls-and-domes.mjs";

// Spots are [east, north, up] in meters from each model's own spot.
const { PI, cos, sin, hypot, abs, floor, min } = Math, TAU = 2 * PI, LOW = -2;
const range = (n) => Array.from({ length: n }, (_, i) => i), sides = (r) => r.map((a, i) => [a, r[(i + 1) % r.length]]);
const middle = (r) => [0, 1].map((i) => r.reduce((t, p) => t + p[i], 0) / r.length), len = (a, b) => hypot(b[0] - a[0], b[1] - a[1]);
/** The side of the wall from `a` to `b` that faces away from `c`. */
const away = (a, b, c) => { const n = [b[1] - a[1], a[0] - b[0]], l = hypot(...n), s = n[0] * ((a[0] + b[0]) / 2 - c[0]) + n[1] * ((a[1] + b[1]) / 2 - c[1]) < 0 ? -1 : 1; return [(s * n[0]) / l, (s * n[1]) / l]; };
/** The point on the other side of a wall, so that `away` faces into a courtyard. */
const across = (a, b, c) => [a[0] + b[0] - c[0], a[1] + b[1] - c[1]];
/** A pointed arch from the left foot over the top to the right foot, as [along, up]. */
const pointed = (w, z0, z1) => { const h = w / 2, rise = min(h * 1.25, (z1 - z0) * 0.6); return [[-h, z0], ...range(17).map((i) => { const x = i / 8 - 1; return [x * h, z1 - rise + rise * (1 - abs(x) ** 1.7) ** 0.75]; }), [h, z0]]; };

function drawing() {
  const k = kit({ turn: 0 }), { face, walls, solid, tube, ring } = k;
  /** A block with an open courtyard. */
  const court = (m, lid, outer, inner, z0, z1) => {
    walls([[m, z0, z1]], outer, { closed: true });
    for (const [a, b] of sides(inner)) { const n = away(a, b, middle(inner)); face(m, [[...a, z0], [...b, z0], [...b, z1], [...a, z1]], [-n[0], -n[1], 0]); }
    const all = [...outer, ...inner], v = (r) => r.map(([x, y]) => new Vector2(x, y));
    for (const t of ShapeUtils.triangulateShape(v(outer), [v(inner)])) face(lid, t.map((i) => [...all[i], z1]), UP);
  };
  /** Spots on the wall from `a` to `b`: meters along it from its middle, up, and out from it. */
  const on = (a, b, c) => { const n = away(a, b, c), l = len(a, b), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return { l, n, t, at: (s, z, o = 0) => [q[0] + t[0] * s + n[0] * o, q[1] + t[1] * s + n[1] * o, z] }; };
  /** A flat panel on a wall, from `s0` to `s1` meters from its middle. */
  const panel = (a, b, c, s0, s1, z0, z1, m, o = 0.08) => { const w = on(a, b, c); face(m, [w.at(s0, z0, o), w.at(s1, z0, o), w.at(s1, z1, o), w.at(s0, z1, o)], [...w.n, 0]); };
  /** A pointed arch drawn flat on a wall: a frame and a darker panel, `s` meters from its middle. */
  const arch = (a, b, c, s, w, z0, z1, m, frame, edge = 0.35) => { const f = on(a, b, c); for (const [mat, pts, o] of [[frame, pointed(w + edge * 2, z0, z1 + edge), 0.08], [m, pointed(w, z0, z1), 0.16]]) for (let i = 1; i + 1 < pts.length; i++) face(mat, [pts[0], pts[i], pts[i + 1]].map(([x, z]) => f.at(s + x, z, o)), [...f.n, 0]); };
  /** A row of arches along a wall. */
  const arches = (a, b, c, every, w, z0, z1, m, frame, edge) => { const l = len(a, b), n = floor(l / every); for (let i = 0; i < n; i++) arch(a, b, c, ((i + 0.5) / n - 0.5) * l, w, z0, z1, m, frame, edge); };
  /** A tall portal: a slab `thick` meters deep behind the wall from `a` to `b`, with a deep arched niche, a frame of tiles and a door. */
  const portal = (a, b, c, thick, top, { m, tile, niche = m, spandrel = tile, door = "plain #4d3a2a", w, h, deep = thick * 0.6, foot = 0.4, small = 0.45 }) => {
    const f = on(a, b, c), { l, n, t, at } = f, L = l / 2, back = [...n.map((x) => -x), 0], P = pointed(w, foot, h);
    for (const [s, d] of [[-L, -1], [L, 1]]) face(m, [at(s, LOW), at(s, LOW, -thick), at(s, top, -thick), at(s, top)], [t[0] * d, t[1] * d, 0]);
    face(m, [at(-L, LOW, -thick), at(L, LOW, -thick), at(L, top, -thick), at(-L, top, -thick)], back); face(m, [at(-L, top), at(L, top), at(L, top, -thick), at(-L, top, -thick)], UP);
    const front = (mat, q) => face(mat, q.map(([s, z]) => at(s, z)), [...n, 0]);
    front(m, [[-L, LOW], [L, LOW], [L, foot], [-L, foot]]); front(m, [[-L, foot], [-w / 2, foot], [-w / 2, top], [-L, top]]); front(m, [[w / 2, foot], [L, foot], [L, top], [w / 2, top]]);
    const crest = Math.max(...P.map((p) => p[1])), over = min(top - 0.6, crest + (top - crest) * 0.35);
    for (let i = 1; i + 2 < P.length; i++) front(spandrel, [P[i], P[i + 1], [P[i + 1][0], over], [P[i][0], over]]);
    front(m, [[-w / 2, over], [w / 2, over], [w / 2, top], [-w / 2, top]]);
    for (let i = 0; i + 1 < P.length; i++) { const [p, q] = [P[i], P[i + 1]], x = (p[0] + q[0]) / 2, z = (p[1] + q[1]) / 2 - h * 0.4; face(niche, [at(...p), at(...q), at(...q, -deep), at(...p, -deep)], [-t[0] * x, -t[1] * x, i === 0 || i + 2 === P.length ? 0 : -z]); }
    for (let i = 1; i + 1 < P.length; i++) face(niche, [P[0], P[i], P[i + 1]].map((p) => at(...p, -deep)), [...n, 0]);
    face(m, [at(-w / 2, foot), at(w / 2, foot), at(w / 2, foot, -deep), at(-w / 2, foot, -deep)], UP);
    const inner = [at(-w / 2, 0, -deep), at(w / 2, 0, -deep)].map((p) => p.slice(0, 2)); arch(...inner, c, 0, w * 0.32, foot, foot + (h - foot) * small, door, tile, 0.4);
    if (small < 0.5) arch(...inner, c, 0, w * 0.2, h * 0.58, h * 0.76, door, tile, 0.3);
    // Tiles in bands around the arch.
    const e = (L - w / 2) * 0.32; for (const d of [-1, 1]) panel(a, b, c, d * (L - e * 0.45), d * (w / 2 + e * 0.6), foot + 1, top - e * 0.8 - 0.3, tile); panel(a, b, c, -L + e * 0.45, L - e * 0.45, top - (top - over) * 0.75, top - 0.4, tile);
  };
  /** A dome that swells above its foot and closes in a point. `ribs` makes it fluted. */
  const bulb = (m, c, r, z0, z1, { ribs = 0, dark = m, n = ribs ? ribs * 4 : 40, rows = 14, swell = 1.07 } = {}) => {
    const R = (j) => { const u = j / rows; return r * (u < 0.22 ? mix(1, swell, sin((u / 0.22) * (PI / 2))) : swell * cos(((u - 0.22) / 0.78) * (PI / 2)) ** 0.72); }, Z = (j) => mix(z0, z1, (j / rows) ** 0.92);
    const p = (i, j) => { const a = (i / n) * TAU, q = R(j) * (ribs ? 1 - 0.075 * (1 + cos(ribs * a)) / 2 : 1); return [c[0] + q * cos(a), c[1] + q * sin(a), Z(j)]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const a = ((i + 0.5) / n) * TAU, o = [cos(a), sin(a), j / rows], mat = ribs && (i % 4 === 0 || i % 4 === 3) ? dark : m; face(mat, [p(i, j), p(i + 1, j), p(i + 1, j + 1)], o); if (j + 1 < rows) face(mat, [p(i, j), p(i + 1, j + 1), p(i, j + 1)], o); }
    tube("gold #c9a548", [...c, z1 - 0.1], [...c, z1 + r * 0.22], 0.1, 0.04, 5);
  };
  /** A round tower from [height, radius, material] steps. Each material runs up to the next step. */
  const tower = (c, list, n = 24) => { for (let i = 0; i + 1 < list.length; i++) { const [z, r, m] = list[i], [y, s] = list[i + 1]; if (y - z > 0.01) tube(m, [...c, z], [...c, y], r, s, n); else if (r > s) solid(m, ring(c, r, n), z - 0.05, z); } const [z, r, m] = list.at(-1); solid(m, ring(c, r, n), z - 0.05, z); };
  return { ...k, court, on, panel, arch, arches, portal, bulb, tower };
}

const BRICK = "brick #b0905f", SHADE = "brick #93764b", PALE = "brick #c2a676", ROOF = "concrete #a48b63", BLUE = "paint #3f77a5", TEAL = "paint #3f9c97", GREEN = "paint #4f9f86", WHITE = "paint #d9dcd2", HOLE = "plain #66553f";

/** 29 m high and 14.2 m wide at its foot (Wikipedia). The bands follow photos. */
function kalta() {
  const k = drawing(), at = (z) => 7.1 - 1.3 * (z / 29) ** 1.3, list = [[LOW, 7.4, BRICK], [0.8, 7.1, "paint #2f7f7d"], [4, 0, WHITE], [4.4, 0, GREEN], [6.4, 0, WHITE], [6.8, 0, TEAL], [9.6, 0, PALE], [10.2, 0, GREEN], [12.6, 0, WHITE], [13, 0, BRICK], [16.6, 0, WHITE], [17, 0, TEAL], [19.4, 0, PALE], [20, 0, GREEN], [22.6, 0, WHITE], [23, 0, BLUE], [25.4, 0, WHITE], [25.8, 0, TEAL], [28.2, 0, GREEN], [29, 0, BRICK]];
  k.tower([0, 0], list.map(([z, r, m]) => [z, r || at(z), m]), 48);
  // Small diamonds of glazed brick on the wide bands.
  for (const [z0, z1, m] of [[7, 9.4, BLUE], [10.4, 12.4, WHITE], [13.2, 16.4, TEAL], [17.2, 19.2, WHITE], [20.2, 22.4, BLUE]]) for (const row of [0, 1]) for (const i of range(28)) { const a = ((i + row / 2) / 28) * TAU, h = (z1 - z0) / 4, z = z0 + h * (1 + 2 * row), d = 0.018 * TAU / 2, p = (t, y) => [(at(y) + 0.07) * cos(a + t), (at(y) + 0.07) * sin(a + t), y]; k.face(m, [p(-d, z), p(0, z - h * 0.8), p(d, z), p(0, z + h * 0.8)], [cos(a), sin(a), 0]); }
  return k.g;
}
/** 56.6 m high and 9.5 m wide at its foot (uzbekistan.travel). */
function islam() {
  const k = drawing(), neck = 45, at = (z) => mix(4.75, 2.3, (z / neck) ** 0.85), c = [0, 0], N = 9, step = (neck - 4) / N;
  k.tower(c, [[LOW, 4.9, BRICK], [1, 4.75, BRICK], ...range(N).flatMap((i) => { const z = 4 + i * step; return [[z, at(z), WHITE], [z + 0.4, at(z + 0.4), i > 6 ? TEAL : BLUE], [z + 1.3 + i * 0.16, at(z + 1.5), WHITE], [z + 1.7 + i * 0.16, at(z + 1.9), i > 6 ? GREEN : BRICK]]; }), [neck, 2.3, TEAL], [46.2, 2.9, WHITE], [46.6, 2.9, BRICK]], 32);
  k.tower(c, [[46.6, 1.7, HOLE], [49.4, 1.7, BRICK]], 16); for (const i of range(8)) { const a = (i / 8) * TAU, q = [2.3 * cos(a), 2.3 * sin(a)]; k.tube(GREEN, [...q, 46.6], [...q, 49.4], 0.36, 0.36, 6); }
  k.tower(c, [[49.4, 2.5, GREEN], [50.6, 2.9, WHITE], [51, 3, BRICK]], 32); k.tower(c, [[51, 1.4, TEAL], [52, 1.4, WHITE]], 20); k.bulb(GREEN, c, 1.35, 52, 54.2, { n: 20, rows: 8 }); k.tube("gold #c9a548", [0, 0, 54], [0, 0, 56.6], 0.22, 0.05, 6);
  return k.g;
}
/** 32.5 m high and 6.2 m wide at its foot (turkestantravel.com). */
function juma() {
  const k = drawing(), at = (z) => mix(3.1, 1.75, z / 28.5), c = [0, 0];
  k.tower(c, [[LOW, 3.2, BRICK], [0.6, 3.1, BRICK], ...range(7).flatMap((i) => { const z = 6 + i * 3.1; return [[z, at(z), TEAL], [z + 0.35, at(z + 0.35), BRICK]]; }), [28.5, 1.75, PALE], [29.6, 2.3, BRICK]], 28); k.tower(c, [[29.6, 1.2, HOLE], [31, 1.2, BRICK]], 12);
  for (const i of range(8)) { const a = (i / 8) * TAU, q = [1.8 * cos(a), 1.8 * sin(a)]; k.tube(BRICK, [...q, 29.6], [...q, 31], 0.3, 0.3, 6); } k.tower(c, [[31, 2.2, BRICK], [31.5, 2.2, BRICK]], 28); k.dome(TEAL, c, 1, 31.5, 32.5, 14, 4);
  return k.g;
}
/** The green dome of the mausoleum. Its place and heights are estimated from photos. */
function pahlavan() {
  const k = drawing(), outer = [[-18, -19.8], [-23.6, -18.2], [-20, -5], [-17, -5.8], [-12.3, 11.5], [-1.8, 8.7], [1.9, 22.3], [9, 20.4], [10.1, 24.6], [22.9, 23], [19.5, 10.6], [11.8, 12.7], [4.7, -13], [2, -25.4]], yard = [[-3.1, 3.9], [2.3, 2.5], [2.9, -6], [-4.8, -2.6]];
  k.court(BRICK, ROOF, outer, yard, LOW, 5.5); for (const [a, b] of sides(outer)) if (len(a, b) > 7) k.arches(a, b, away(a, b, [-6, -10])[0] ? [-6, -10] : [0, 0], 5, 2.4, 0.6, 4, SHADE, PALE);
  const c = [-7.5, -15.2], q = [[-15.2, -20.2], [-1.6, -23.9], [1.6, -11.8], [-12, -8.1]], m = middle(q); k.solid(BRICK, q, 5.5, 10.5, ROOF); for (const [a, b] of sides(q)) { const l = len(a, b) / 2; k.panel(a, b, m, -l + 0.5, l - 0.5, 9.4, 10.2, BLUE); k.arches(a, b, m, 3.2, 1.9, 6.4, 8.9, BLUE, WHITE, 0.2); }
  k.tower(m, [[10.5, 5, BRICK], [11.4, 5, BLUE], [12.2, 5.1, WHITE]], 32); k.bulb("paint #2f8f72", m, 5, 12.2, 18, { swell: 1.02 }); k.tower(m, [[17.9, 0.5, "gold #c9a548"], [18.5, 0.7, "gold #c9a548"], [19.1, 0.3, "gold #c9a548"]], 12);
  k.portal([10.1, 24.6], [22.9, 23], [10, 5], 4, 9.5, { m: BRICK, tile: BLUE, w: 4, h: 6.8 });
  return k.g;
}
/** A madrasa of two floors. Its height is scaled to Kalta Minor beside it in photos. */
function muhammad() {
  const k = drawing(), outer = [[-15.4, 43.2], [39.4, 22.9], [15, -43.2], [-39.8, -22.9]], inner = [[-12.2, 16.8], [23.4, 3.3], [10.1, -31.9], [-25.5, -18.4]], c = middle(outer), mid = middle(inner);
  k.court(BRICK, ROOF, outer, inner, LOW, 10); const front = [outer[0], outer[1]];
  for (const z of [0.5, 5.3]) k.arches(...front, c, 4.9, 3.6, z, z + 4, HOLE, BLUE, 0.3); for (const [a, b] of sides(outer).slice(1)) k.arches(a, b, c, 6, 2.8, 1, 7.6, SHADE, PALE); for (const [a, b] of sides(outer)) { const l = len(a, b) / 2; k.panel(a, b, c, -l, l, 9.4, 9.9, TEAL); }
  for (const [a, b] of sides(inner)) for (const z of [0.3, 5]) k.arches(a, b, across(a, b, mid), 4.4, 3.1, z, z + 4, HOLE, BLUE, 0.25);
  const f = k.on(...front, c); k.portal(f.at(-8, 0, 1).slice(0, 2), f.at(8, 0, 1).slice(0, 2), c, 8, 18, { m: BRICK, tile: BLUE, w: 8.4, h: 13.4, deep: 4.5 });
  for (const [a, b] of sides(inner)) { const e = k.on(a, b, across(a, b, mid)); k.portal(e.at(-4.4, 0, 0.2).slice(0, 2), e.at(4.4, 0, 0.2).slice(0, 2), across(a, b, mid), 3, 13, { m: BRICK, tile: BLUE, w: 4.6, h: 9.8 }); }
  for (const s of [-13, -4.5, 4.5, 13]) { const d = f.at(s * 0.9, 0, -14).slice(0, 2); k.tower(d, [[10, 2.6, BRICK], [11, 2.6, BRICK]], 20); k.dome(BRICK, d, 2.6, 11, 13.2, 20, 5); }
  for (const p of outer) { k.tower(p, [[LOW, 2.2, BRICK], [7, 1.9, TEAL], [7.5, 1.9, BRICK], [10.4, 1.7, TEAL], [11, 1.7, BRICK], [13, 1.8, GREEN], [13.4, 1.9, BRICK]], 18); k.dome(GREEN, p, 1.6, 13.4, 15, 18, 5); }
  return k.g;
}

const OSM = "https://www.openstreetmap.org/copyright", own = { by: "Nuruddinjr", source: OSM, license: "ODbL-1.0", credit: "OpenStreetMap contributors" }, drawn = "Drawn in site/scripts/art/khiva-landmarks.mjs from the outline on OpenStreetMap and open photos. Patterns in brick and tile are simplified.";
const LANDMARKS = {
  "kalta-minor": [kalta, { name: "Kalta Minor", building: "w178606424", at: [41.37835, 60.35798], notes: `${drawn} Wider than on OpenStreetMap, as the sources say.` }],
  "islam-khodja-minaret": [islam, { name: "Islam Khodja Minaret", building: "w185036985", at: [41.37659, 60.36012], notes: `${drawn} OpenStreetMap has 45 m, which is the height of the platform.` }],
  "juma-mosque-minaret": [juma, { name: "Juma Mosque Minaret", building: "w979663515", at: [41.3777, 60.36017], notes: `${drawn} Wikipedia gives 42 m. The other sources say 32.5 or 33 m.` }],
  "pahlavan-mahmud-mausoleum": [pahlavan, { name: "Pahlavan Mahmud Mausoleum", building: "r2469174", at: [41.37698, 60.35948], notes: `${drawn} Where the dome stands in the outline, and all heights, are estimated.` }],
  "muhammad-amin-khan-madrasa": [muhammad, { name: "Muhammad Amin Khan Madrasa", building: "r2466228", at: [41.37805, 60.35756], notes: `${drawn} Heights are scaled to Kalta Minor beside it. OpenStreetMap has a single floor, and photos show two.` }],
};

const [folder, ...only] = process.argv.slice(2), dir = mkdtempSync(join(tmpdir(), "landmarks-"));
for (const [id, [draw, o]] of Object.entries(LANDMARKS)) {
  if (only.length && !only.includes(id)) continue;
  const file = join(dir, `${id}.glb`);
  writeFileSync(file, glb(draw()));
  await addLandmark(folder, file, { ...own, ...o, id }, console.log);
}
rmSync(dir, { recursive: true });

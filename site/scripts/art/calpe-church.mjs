// Nuestra Señora de las Nieves in Calpe: the white modern church with its leaning tower with a cross, and the old church beside it with its belfry, standing on the town wall.
// The outline is OpenStreetMap's (https://www.openstreetmap.org/way/371564413). Shapes and colors are read by eye from openly licensed photos in https://commons.wikimedia.org/wiki/Category:Church_of_Mare_de_D%C3%A9u_de_les_Neus,_Calp.
// That the two churches stand side by side, and that the old one ends in the town wall, comes from https://macma.org/tourism/heritage/esglesia-de-la-mare-de-deu-de-les-neus. All heights are estimated, with the doors as the scale.
// The mosaic over the porch may still be protected, so one plain panel in a single color stands in its place.
// Run with: node --experimental-strip-types site/scripts/art/calpe-church.mjs. Run it again after the map's ground changes.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { glb, mix, shape } from "./tools.mjs";

const { PI, cos, hypot, max, sin } = Math, folder = new URL("../../../places/es/calpe/", import.meta.url).pathname;
const read = (f) => JSON.parse(readFileSync(folder + f, "utf8")), { center } = read("place.json"), { hills } = read("scene.json"), { to } = project(center), land = groundFrom(hills);

/** Spots are meters east and north of `AT`, which stands on the church square in front of the doors. */
const AT = [38.64485, 0.0443], KX = 87080, KY = 111010, HERE = to({ lat: AT[0], lon: AT[1] }).map((v) => v / 2), base = land(HERE.map((v) => v * 2)), ground = ([x, y]) => land([(HERE[0] + x) * 2, (HERE[1] + y) * 2]) - base;
const spot = ([lat, lon]) => [(lon - AT[1]) * KX, (lat - AT[0]) * KY];
const WHITE = "paint #f1ede4", ROOF = "stone #b9aa97", SHADE = "paint #d9d4ca", STONE = "cliff #b39a7a", BEIGE = "paint #d9b78c", TRIM = "paint #e6cba6", TILE = "brick #b0704f", WOOD = "paint #6b3a20", GLASS = "glass #2b3440", STEP = "stone #d8d2c6", PLINTH = "paint #dcae78", BELL = "metal #4b4a3c", DARK = "plain #2c2622", CROSS = "metal #a5813f", RAIL = "metal #b9bdbf";

const s = shape(), v = ([x, y], z) => [x, z, -y];
const left = (r) => (r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + x * b - a * y; }, 0) < 0 ? [...r].reverse() : r);
/** A level or sloping surface over an outline, seen from above. */
const top = (m, ring, z) => { const h = typeof z === "function" ? z : () => z, r = left(ring); for (const t of ShapeUtils.triangulateShape(r.map((q) => new Vector2(...q)), [])) s.tri(m, ...left(t.map((i) => r[i])).map((q) => v(q, h(q)))); };
const under = (m, ring, z) => { const r = left(ring); for (const t of ShapeUtils.triangulateShape(r.map((q) => new Vector2(...q)), [])) s.tri(m, ...left(t.map((i) => r[i])).reverse().map((q) => v(q, z))); };
/** Upright walls around an outline. Heights can differ from corner to corner. */
const walls = (m, ring, z0, z1) => { const a = typeof z0 === "function" ? z0 : () => z0, b = typeof z1 === "function" ? z1 : () => z1, r = left(ring); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; s.quad(m, v(p, a(p)), v(q, a(q)), v(q, b(q)), v(p, b(p))); }); };
const block = (m, ring, z0, z1, cap = m) => { walls(m, ring, z0, z1); top(cap, ring, z1); };
/** A flat roof behind a low parapet. */
const flat = (m, ring, z0, z1) => { walls(m, ring, z0, z1); top(ROOF, ring, z1 - 0.02); const r = left(ring); r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * 0.25, (q[0] - p[0]) / l * 0.25], a = p.map((c, k) => c + n[k]), b = q.map((c, k) => c + n[k]); block(m, [p, q, b, a], z1 - 0.02, z1 + 0.4); }); };
/** A wall seen from outside: `u` meters from its left end, and `d` meters out. */
const face = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { l, at: (u, z, d = 0) => v([a[0] + t[0] * u + t[1] * d, a[1] + t[1] * u - t[0] * d], z), spot: (u, d = 0) => [a[0] + t[0] * u + t[1] * d, a[1] + t[1] * u - t[0] * d] }; };
const pane = (m, f, u0, u1, z0, z1, d = 0.04) => s.quad(m, f.at(u0, z0, d), f.at(u1, z0, d), f.at(u1, z1, d), f.at(u0, z1, d));
const slab = (m, f, u0, u1, z0, z1, d0, d1) => block(m, [f.spot(u0, d1), f.spot(u1, d1), f.spot(u1, d0), f.spot(u0, d0)], z0, z1);

// ---------------------------------------------------------------- the modern church
/** The front, from the left as seen from the square, and the wall with the doors behind it. */
const A = [8.7, 1.7], B = [17.2, -6.7], DA = [12.2, 5.2], DB = [20.7, -3.2], FLOOR = ground([12, -5]) + 0.95, z = (h) => FLOOR + h;
/** Walls start under the ground everywhere, because the hill falls away toward the town wall. */
const deep = (q) => ground(q) - 0.8;
flat(WHITE, [[24.7, 27.3], [39.8, 14.1], [24.3, -0.3], [9.2, 12.9]], deep, z(6.9));
flat(WHITE, [DA, DB, [21, -1], [23.3, 0.5], [24.3, -0.3], [9.2, 12.9]], deep, z(7.7));
flat(WHITE, [[5.8, 4.6], A, DA, [10.1, 8.7]], deep, z(8.3));
{
  // The box over the porch, with a plain panel where the mosaic is.
  const f = face(A, B), box = [A, B, DB, DA], Z0 = 3.9, Z1 = 7.35; walls(WHITE, box, z(Z0), z(Z1)); under(SHADE, box, z(Z0)); top(ROOF, box, z(Z1));
  slab(PLINTH, f, 0, f.l, z(Z1), z(Z1 + 0.12), -0.2, 0.12);
  slab("paint #d3bf9a", f, 0.05 * f.l, 0.95 * f.l, z(mix(Z0, Z1, 0.07)), z(mix(Z0, Z1, 0.93)), 0, 0.05);
}
{
  // Doors and tall windows, and the steps down to the square.
  const f = face(DA, DB); const w = 3.3, m = 5.2;
  slab(SHADE, f, m - w / 2 - 0.15, m + w / 2 + 0.15, z(0), z(3.25), 0, 0.06); slab(WOOD, f, m - w / 2, m + w / 2, z(0), z(3.1), 0.06, 0.14);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) slab("paint #7d4726", f, m - w / 2 + 0.07 + i * 0.55, m - w / 2 + 0.48 + i * 0.55, z(0.1 + j * 0.6), z(0.58 + j * 0.6), 0.14, 0.18);
  slab(DARK, f, m - 0.015, m + 0.015, z(0), z(3.1), 0.14, 0.19);
  for (const u of [m - 2.75, m + 2.75]) { slab(DARK, f, u - 0.6, u + 0.6, z(0.15), z(3.2), 0, 0.05); pane("paint #3f5a78", f, u - 0.52, u + 0.52, z(0.25), z(3.1), 0.06); slab("paint #b5a14e", f, u - 0.05, u + 0.05, z(1.7), z(2.9), 0.06, 0.07); slab("paint #b5a14e", f, u - 0.28, u + 0.28, z(2.35), z(2.45), 0.06, 0.07); slab(DARK, f, u - 0.52, u + 0.52, z(1.5), z(1.56), 0.06, 0.08); }
  const g = face(A, B), low = Math.min(ground(A), ground([13, -8]), ground([17, -10])) - 0.6;
  for (let k = 0; k < 7; k++) block(STEP, [DA, g.spot(-0.1, k * 0.38), g.spot(g.l - 0.2 + k * 0.1, k * 0.38), DB], low, z(-k * 0.15));
  for (const u of [2.6, 7.2]) { const p = (d, h) => g.at(u, z(h), d); s.bar(RAIL, p(0, 0.9), p(2.4, -0.05), 0.045); s.bar(RAIL, p(0, 0), p(0, 0.9), 0.045); s.bar(RAIL, p(2.4, -1), p(2.4, -0.05), 0.045); }
}
{
  // The tower: a wedge that is highest at its front corner and leans in.
  const P = [B[0], -7.9], Q = [20.3, -8.2], R = [21, -1], T = [DB[0], DB[1]], foot = [P, Q, R, T], head = [[17.3, -7.6], [19.75, -7.8], [20.95, -1.2], [20.7, -3]], up = [11.6, 10.8, 7.7, 7.9].map(z);
  foot.forEach((p, i) => { const j = (i + 1) % 4; s.quad(WHITE, v(p, deep(p)), v(foot[j], deep(foot[j])), v(head[j], up[j]), v(head[i], up[i])); });
  s.quad(WHITE, ...head.map((p, i) => v(p, up[i])));
  const f = face(P, Q), lean = (h) => -0.3 * (h / 11), bar = (u0, u1, h0, h1) => slab(CROSS, f, u0, u1, z(h0), z(h1), lean(h1) - 0.1, lean(h0) + 0.05), c = 1.45;
  bar(c - 0.07, c + 0.07, 7, 9.9); bar(c - 0.55, c + 0.55, 8.95, 9.1);
  // The ocher foot of the tower and of the long side wall.
  slab(PLINTH, f, -0.05, f.l + 0.05, deep(Q), z(0), 0, 0.06);
  const e = face([24.3, -0.3], [39.8, 14.1]); s.quad(PLINTH, e.at(0, deep([24.3, -0.3]), 0.05), e.at(e.l, deep([39.8, 14.1]), 0.05), e.at(e.l, ground([39.8, 14.1]) + 1, 0.05), e.at(0, ground([24.3, -0.3]) + 1, 0.05));
}

// ---------------------------------------------------------------- the old church
{
  // One nave under a tiled roof, whose end is part of the town wall, and the parish house in front of it.
  const N = [18.2, 40], E = [26.9, 29.1], S = [7.6, 11.7], W = [-1.1, 22.6], mid = (a, b) => a.map((q, i) => (q + b[i]) / 2), eave = z(6.6), ridge = z(8.9), back = mid(N, E), front = mid(S, W);
  const inward = (a, b, d) => { const l = hypot(b[0] - a[0], b[1] - a[1]); return a.map((q, i) => q + ((b[i] - q) * d) / l); }, NI = inward(N, W, 5), EI = inward(E, S, 5), BI = mid(NI, EI);
  walls(BEIGE, [EI, NI, W, S], deep, eave); for (const [a, b, c] of [[W, S, front], [EI, NI, BI]]) s.tri(BEIGE, v(a, eave), v(b, eave), v(c, ridge));
  for (const [a, b, c, d] of [[S, EI, BI, front], [NI, W, front, BI]]) s.quad(TILE, v(a, eave), v(b, eave), v(c, ridge), v(d, ridge));
  // The end in the town wall is of rubble stone, a little higher than the eaves.
  block(STONE, [N, E, EI, NI].reverse(), Math.min(deep(N), deep(E)), z(7.2), ROOF);
  const house = [[-10.9, 13.8], [1.1, 3.8], [2.9, 5.5], [4.6, 3.8], [5.8, 4.6], S, W]; flat(WHITE, house, deep, z(6));
  const h = face([-10.9, 13.8], [1.1, 3.8]), g = ground([-5, 8]); for (const [u, w, lo, hi, m] of [[3, 1.1, 0.1, 2.3, WOOD], [6.5, 1, 1, 2.3, GLASS], [10.5, 1, 1, 2.3, GLASS], [13.5, 1, 1, 2.3, GLASS], [3, 1, 3.7, 5.2, GLASS], [6.5, 1, 3.7, 5.2, GLASS], [10.5, 1, 3.7, 5.2, GLASS], [13.5, 1, 3.7, 5.2, GLASS]]) { slab(TRIM, h, u - w / 2 - 0.12, u + w / 2 + 0.12, g + lo - 0.1, g + hi + 0.12, 0, 0.05); pane(m, h, u - w / 2, u + w / 2, g + lo, g + hi, 0.07); }
}
{
  // The belfry: ocher plaster with a round arch on each side, a molded edge and a small ball on every corner.
  const mid = [18.6, 34.6], turn = 0.735, r = 1.85, ring = (q) => [[-q, -q], [q, -q], [q, q], [-q, q]].map(([x, y]) => [mid[0] + x * cos(turn) - y * sin(turn), mid[1] + x * sin(turn) + y * cos(turn)]), Z = 13.6;
  walls(BEIGE, ring(r), z(5), z(Z));
  ring(r).forEach((p, i, all) => {
    const f = face(p, all[(i + 1) % 4]), c = f.l / 2, w = 0.55, sill = 10.3, spring = 11.7, arch = (d, q, m, y = 0) => { const pts = [[-q, sill + y], [q, sill + y], ...Array.from({ length: 11 }, (_, k) => [q * cos((k / 10) * PI), spring + q * sin((k / 10) * PI)])], o = f.at(c, z(spring), d); pts.forEach((a, k) => { const b = pts[(k + 1) % pts.length]; s.tri(m, o, f.at(c + a[0], z(a[1]), d), f.at(c + b[0], z(b[1]), d)); }); };
    arch(0.05, w + 0.17, TRIM, -0.17); arch(0.07, w, DARK);
    const bell = [[0.34, 10.75], [0.27, 10.9], [0.21, 11.2], [0.16, 11.4], [0.03, 11.5]]; for (let k = 0; k + 1 < 5; k++) { const [a, y] = bell[k], [b, y2] = bell[k + 1]; s.quad(BELL, f.at(c - a, z(y), 0.12), f.at(c + a, z(y), 0.12), f.at(c + b, z(y2), 0.12), f.at(c - b, z(y2), 0.12)); }
  });
  [[0.1, Z - 0.75, Z - 0.6], [0.12, Z, Z + 0.18], [0.24, Z + 0.18, Z + 0.42], [0.08, Z + 0.42, Z + 0.62]].forEach(([d, a, b]) => { under(TRIM, ring(r + d), z(a)); block(TRIM, ring(r + d), z(a), z(b)); });
  for (const p of ring(r - 0.1)) { const o = (q, h) => Array.from({ length: 8 }, (_, i) => v([p[0] + q * cos((i / 8) * 2 * PI), p[1] + q * sin((i / 8) * 2 * PI)], z(h))); s.skin(TRIM, [o(0.08, Z + 0.62), o(0.17, Z + 0.78), o(0.14, Z + 0.95), o(0.03, Z + 1.05)]); }
}

const dir = mkdtempSync(join(tmpdir(), "church-")), file = join(dir, "church.glb"); writeFileSync(file, glb(s));
await addLandmark(folder, file, {
  id: "nuestra-senora-de-las-nieves", building: "w371564413", name: "Parroquia de Nuestra Señora de las Nieves", by: "journeysbyjoke", at: AT,
  source: "https://github.com/journeysbyjoke/opencities/blob/main/site/scripts/art/calpe-church.mjs", license: "MIT",
  notes: "Drawn for OpenCities. The outline is OpenStreetMap's. The shapes and colors of the modern church, its tower and the old belfry follow openly licensed photos on Wikimedia Commons (Category:Church of Mare de Déu de les Neus, Calp). All heights, the roofs, the parish house and where one building meets the next are estimated. The mosaic is left out, because it may still be protected: a plain panel stands in its place.",
}, console.log);
rmSync(dir, { recursive: true });

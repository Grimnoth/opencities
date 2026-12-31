// Landmarks of Ang Thong as light 3D models: Wat Sang Kratai, Wat Ton Son, Wat Ang Thong Worawihan, Wat Lo Sutthawat and the city pillar shrine.
// Outlines are from OpenStreetMap and Overture. The hall of Wat Sang Kratai is more than 400 years old and drawn with detail. The others are modern or undated, so they are simple shapes: please keep them plain.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/ang-thong.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/th/ang-thong/models/", import.meta.url);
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
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [color, "plain", ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/ang-thong.mjs. ${notes}` }) + "\n");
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


/** A round limb between two points [east, north, up], from radius `r0` to `r1`, for trunks, branches and roots. */
function limb(m, p, q, r0, r1, color, n = 5) {
  const d = q.map((v, i) => v - p[i]), l = Math.hypot(...d), w = d.map((v) => v / l), k = Math.abs(w[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const s = Math.hypot(...a); return a.map((v) => v / s); }, u = unit(cross(k, w)), v = cross(w, u);
  const ring = (c, r) => Array.from({ length: n }, (_, i) => { const t = (i * 2 * PI) / n; return c.map((x, j) => x + r * (cos(t) * u[j] + sin(t) * v[j])); }), a = ring(p, r0), b = ring(q, r1);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; m.face([a[i], a[j], b[j], b[i]], color); }
  m.face(b, color);
}

// Wat Sang Kratai: a ruined brick hall without a roof, more than 400 years old, held up by a fig tree at each corner.
{
  const m = model([14.603242, 100.438079]), a = axis(m, [0, 0], deg(11)), L = 10, W = 4.4, T = 0.45, BRICK = "#a0563f", OLD = "#cfc7b6", BARK = "#8d8779", tops = [4.6, 4.3, 4.7, 4.4, 4.2, 4.6, 4.3];
  a.box(-14, 14, -8, 8, -1, 0.12, "#b9b1a2"); a.box(-L - 0.5, L + 0.5, -W - 0.5, W + 0.5, 0, 0.45, BRICK);
  // The long walls, with four windows each and a ragged top.
  const windows = [-6.2, -2.1, 2.1, 6.2], hw = 0.5;
  for (const s of [1, -1]) {
    const v0 = s * W - T, v1 = s * W + T; let u = -L;
    windows.forEach((c, i) => { a.box(u, c - hw, v0, v1, 0.4, tops[(i + (s > 0 ? 0 : 3)) % 7], BRICK); a.box(c - hw, c + hw, v0, v1, 0.4, 1.35, BRICK); a.box(c - hw, c + hw, v0, v1, 2.95, tops[(i + 2) % 7] - 0.2, BRICK); a.box(c - hw - 0.12, c + hw + 0.12, v0 - 0.03, v1 + 0.03, 2.85, 3, DARK); u = c + hw; });
    a.box(u, L, v0, v1, 0.4, tops[s > 0 ? 4 : 1], BRICK);
    // What is left of the old plaster.
    const o0 = s > 0 ? v1 : v0 - 0.05, o1 = o0 + 0.05;
    for (const [x0, x1, z0, z1] of [[-5.4, -3.3, 2.2, 4], [-4.6, -2.9, 1, 2.2], [-1.3, 0.4, 2.6, 4.1], [0.2, 1.3, 1.1, 2.7], [3, 5.2, 3.1, 4]]) a.box(s * x0 < s * x1 ? s * x0 : s * x1, s * x0 < s * x1 ? s * x1 : s * x0, o0, o1, z0, z1, OLD);
  }
  // The end walls and the two walls between the three rooms, each with a door.
  for (const [c, h] of [[-L + T, 4.8], [L - T, 4.6], [-5, 4], [5, 4]]) { a.box(c - T, c + T, -W + T, -0.7, 0.4, h, BRICK); a.box(c - T, c + T, 0.7, W - T, 0.4, h - 0.3, BRICK); a.box(c - T, c + T, -0.7, 0.7, 2.7, h - 0.2, BRICK); }
  // The four trees: roots over the walls, a trunk on top, branches and a crown.
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([s, t], k) => {
    const big = k % 2 ? 0.8 : 1, at = (u, v, z) => a.at(s * u, t * v, z), top = at(L - 1.6, W, 4.9);
    for (let i = 0; i < 9; i++) { const e = i / 8, u = L - 5.6 * big + 6 * big * e, x = L - 2.6 + 1.9 * e; limb(m, at(u, W + 0.75, -0.2), at(x + (i % 2 ? 0.5 : -0.4), W + 0.62, 2.6), 0.2, 0.17, BARK, 4); limb(m, at(x + (i % 2 ? 0.5 : -0.4), W + 0.62, 2.5), at(L - 1.9 + 0.6 * e, W + 0.35, 4.9), 0.18, 0.24, BARK, 4); }
    for (const v of [0.6, 1.8, 3, 4]) { limb(m, at(L + 0.75, v - 0.6, -0.2), at(L + 0.55, v, 2.7), 0.2, 0.16, BARK, 4); limb(m, at(L + 0.55, v, 2.6), at(L - 1.2, W - 0.6, 5), 0.17, 0.24, BARK, 4); }
    limb(m, top, at(L - 1.3, W + 0.2, 7.2), 1.15 * big, 0.8 * big, BARK, 7);
    for (const [du, dv, z, r] of [[2.6, 1.6, 10.2, 3.1], [-2.6, 1.8, 10.6, 3], [0.3, -2.2, 11.4, 3.1], [0.4, 3.2, 9.4, 2.7], [0, 0.4, 13, 3.2]]) {
      const c = at(L - 1.3 + du, W + dv, z * (0.9 + 0.1 * big)); limb(m, at(L - 1.3, W + 0.2, 6.9), c, 0.45, 0.15, BARK, 4);
      tower(m, c.slice(0, 2), 8, k + du, [[c[2] - r * 0.62, r * 0.45, "#4c6638"], [c[2] - r * 0.25, r * 0.93, "#4c6638"], [c[2] + r * 0.2, r, "#5a7743"], [c[2] + r * 0.6, r * 0.66, "#5a7743"], [c[2] + r * 0.82, r * 0.15, "#5a7743"]]);
    }
  });
  m.save("w1314582906", "Wat Sang Kratai", `The hall is more than 400 years old, and four fig trees hold its walls, according to https://th.wikipedia.org/wiki/วัดสังกระต่าย. The spot is from OpenStreetMap, whose outline is larger than the walls. Their size, the height of about 4.7 m, the windows and the trees are estimated from "Ang Thong - Wat Sang Kratai - วัดสังกระต่าย อ่างทอง (2024) - img 22.jpg" and "img 05.jpg" on Wikimedia Commons. The Buddha images are left out.`, { open: true });
}

// The great hall of Wat Ton Son, built around a Buddha image begun in 1973: a simple shape. Please keep it plain, and leave the images out.
{
  const m = model([14.592975, 100.45899]), a = axis(m, [0, 0], deg(10)), ROOF = "#7d3a35", GREEN = "#55745a";
  a.box(-28.6, 28.6, -18, 18, -1, 1, SHADE); a.box(-27.4, 27.4, -16.6, 16.6, 1, 13.4, WHITE);
  for (let i = 0; i < 10; i++) { const u = -24.3 + i * 5.4; a.box(u - 1.7, u + 1.7, -16.66, 16.66, 1.6, 8, DARK); }
  for (const v of [-13.2, -7.9, 0, 7.9, 13.2]) a.box(-27.46, 27.46, v - 1.9, v + 1.9, 1.2, 8.2, DARK);
  a.box(-28, 28, -17.2, 17.2, 12.9, 13.4, WHITE); a.skirt(-28.8, 28.8, -18, 18, 13.8, 17, 6.4, ROOF, WHITE);
  a.box(-23, 23, -11.4, 11.4, 16.5, 18.2, GREEN); a.gable(-24, 24, 0, 12.4, 17.8, 28, ROOF, GREEN); a.gable(-27, 27, 0, 7.6, 17, 25, ROOF, GREEN);
  // The entrance porch, toward the river.
  a.box(28.6, 33, -3.6, 3.6, -1, 1, SHADE); for (const v of [-3, 3]) a.box(32, 32.6, v - 0.3, v + 0.3, 1, 6, GOLD); a.gable(27.4, 33.2, 0, 4, 6, 9.6, ROOF, GOLD); steps(a, 33, 35, 3.4, 0, 1, STONE, 4);
  m.save("w1315102651", "Wat Ton Son", `A simple shape of the great hall, because its Buddha image was begun in 1973 (B.E. 2516), according to https://www.lovethailand.org/travel/t/15-อ่างทอง/1266-วัดต้นสน.html. The outline is from OpenStreetMap. The image inside is 9 wa 2 sok 19 niu, or 19.4 m, high according to https://th.wikipedia.org/wiki/วัดต้นสน_(จังหวัดอ่างทอง), so the hall is higher. Its height of about 28 m, the roof and the colors are estimated from "Ang Thong (2024) Wat Ton Son วัดต้นสน อ่างทอง - img 10.jpg" on Wikimedia Commons. The images and carvings are left out.`);
}

// Wat Ang Thong Worawihan: the ordination hall of 1956 to 1957, a simple shape. Please keep it plain.
{
  const m = model([14.59025, 100.456308]), a = axis(m, [0, 0], deg(5)), ROOF = "#9d4236", W = "#e9d9a4";
  a.box(-12, 12, -6.3, 6.3, -1, 1, WHITE, SHADE); a.box(-9.6, 9.6, -4, 4, 1, 8, W);
  for (let i = 0; i < 7; i++) for (const s of [1, -1]) a.box(-10.8 + i * 3.6 - 0.28, -10.8 + i * 3.6 + 0.28, s * 5.2 - 0.28, s * 5.2 + 0.28, 1, 6.4, WHITE);
  for (let i = 0; i < 6; i++) a.box(-9 + i * 3.6 - 0.55, -9 + i * 3.6 + 0.55, -4.06, 4.06, 2.2, 4.6, DARK);
  a.box(-9.66, 9.66, -0.9, 0.9, 1, 4.6, DARK);
  a.skirt(-11.6, 11.6, -5.9, 5.9, 6.7, 8.2, 2.1, ROOF, WHITE); a.gable(-10.6, 10.6, 0, 4.6, 8.1, 13.4, ROOF, W); a.gable(-7.4, 7.4, 0, 4.7, 8.6, 14, ROOF, W);
  m.save("w1244099119", "Wat Ang Thong Worawihan", `A simple shape of the ordination hall, because it was built again in 1956 to 1957 (B.E. 2499 to 2500), according to https://th.wikipedia.org/wiki/วัดอ่างทองวรวิหาร. The outline is from Overture Maps, and that it belongs to this hall is our reading of where the photos were taken. The roof, the colors and the height of about 14 m are estimated from "Ang Thong (2024) Wat Ang Thong Worawihan วัดอ่างทองวรวิหาร - img 05.jpg" on Wikimedia Commons.`, { hollow: true, source: "https://docs.overturemaps.org/attribution/" });
}

// Wat Lo Sutthawat: a hall on top of a wide lower floor, a simple shape, because no page gives its year. Please keep it plain.
{
  const m = model([14.589112, 100.447191]), a = axis(m, [0, 0], deg(5)), ROOF = "#8f3d33";
  a.box(-17, 17, -11.4, 11.4, -1, 0.8, SHADE); a.box(-16, 16, -10.4, 10.4, 0.8, 5.6, GOLD); a.skirt(-16.8, 16.8, -11.2, 11.2, 5.9, 7.2, 3, ROOF, BRIGHT);
  for (let i = 0; i < 8; i++) a.box(-13.3 + i * 3.8 - 0.8, -13.3 + i * 3.8 + 0.8, -10.46, 10.46, 2, 4.4, DARK);
  for (const v of [-7, -3.5, 0, 3.5, 7]) a.box(-16.06, 16.06, v - 0.7, v + 0.7, v ? 2 : 0.8, 4.4, DARK);
  a.box(-13, 13, -7, 7, 6.6, 7.6, WHITE); a.box(-9.4, 9.4, -3.6, 3.6, 7.6, 15.4, WHITE);
  for (let i = 0; i < 5; i++) a.box(-7.2 + i * 3.6 - 0.5, -7.2 + i * 3.6 + 0.5, -3.66, 3.66, 9, 11.6, GOLD);
  for (const u of [-11.4, 11.4]) for (const v of [-4.2, -1.6, 1.6, 4.2]) a.box(u - 0.26, u + 0.26, v - 0.26, v + 0.26, 7.6, 14, WHITE);
  a.skirt(-12.1, 12.1, -5.8, 5.8, 14.2, 15.6, 2, ROOF, GOLD); a.gable(-11.4, 11.4, 0, 4.6, 15.5, 21, ROOF, GOLD); a.gable(-8, 8, 0, 4.7, 16, 21.6, ROOF, GOLD);
  m.save("w494500626", "Wat Lo Sutthawat", `A simple shape, because no page gives the year of this hall. The outline of the upper hall is from OpenStreetMap, which lacks the wider floor below. That floor's size, the roofs, the colors and the height of about 22 m are estimated from "Ang Thong (2024) - Wat Lo Sutthawat วัดโล่ห์สุทธาวาส - img 01.jpg" and "img 04.jpg" on Wikimedia Commons. The carvings and figures are left out.`);
}

// The city pillar shrine: a simple square tower, because no page gives its year. Please keep it plain.
{
  const m = model([14.58823, 100.453964]), T = deg(24.4), a = axis(m, [0, 0], T), b = axis(m, [0, 0], T + PI / 2), OCHRE = "#c89a45", BROWN = "#a8763a";
  a.box(-7.6, 7.6, -7.8, 7.8, -1, 1.6, WHITE, SHADE); for (const s of [1, -1]) { steps(a, s * 7.6, s * 9.4, 2, 0, 1.6, STONE); steps(b, s * 7.8, s * 9.6, 2, 0, 1.6, STONE); }
  a.box(-3.6, 3.6, -3.6, 3.6, 1.6, 7.4, OCHRE);
  for (const x of [a, b]) { x.box(-4.8, 4.8, -2.1, 2.1, 1.6, 6.4, OCHRE); x.box(-4.86, 4.86, -1.2, 1.2, 1.6, 5.4, DARK); x.gable(-5.1, 5.1, 0, 2.7, 6.4, 9.8, BROWN, OCHRE); }
  tower(m, [0, 0], 4, T, [[7.4, 4 * Q, BROWN], [7.9, 3.4 * Q, OCHRE], [9.4, 3.1 * Q, OCHRE], [9.41, 3.3 * Q, BROWN], [9.8, 2.7 * Q, OCHRE], [11.2, 2.4 * Q, OCHRE], [11.21, 2.6 * Q, BROWN], [11.6, 2 * Q, OCHRE], [13, 1.7 * Q, OCHRE], [13.01, 1.9 * Q, BROWN], [13.4, 1.3 * Q, OCHRE], [14.8, 0.9 * Q, BROWN], [15.8, 0.25, GOLD], [17.4, 0.05, GOLD]]);
  m.save("n8856722886", "Ang Thong City Pillar Shrine", `A simple shape, because no page gives the year of this shrine. Its spot is from OpenStreetMap, and the outline of its base is from Overture Maps. The tower, the colors and the height of about 17 m are estimated from "Ang Thong (2024) - Ang Thong City Pillar Shrine ศาลหลังเมืองอ่างทอง (กลางคืน).jpg" on Wikimedia Commons. The carvings and the statues in front are left out.`, { source: "https://docs.overturemaps.org/attribution/" });
}

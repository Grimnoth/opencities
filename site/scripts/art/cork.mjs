// Landmarks of Cork as light 3D models and buildings: Saint Fin Barre's Cathedral, St Anne's in Shandon, City Hall and the Quad of University College Cork.
// All four are from before 1940. Heights that no source gives are estimated from the openly licensed photos in places/ie/cork/SOURCES.md.
// Run after "npm run new", then run "npm run new" again: node site/scripts/art/cork.mjs GITHUB_USERNAME
import { mkdirSync, writeFileSync } from "node:fs";

const by = process.argv[2], models = new URL("../../../places/ie/cork/models/", import.meta.url);
if (!by) throw new Error("Give your GitHub username.");
mkdirSync(models, { recursive: true });
const { cos, sin, PI } = Math, deg = (d) => (d * PI) / 180;
const LIME = "#a9a79f", PALE = "#bcb9b0", SLATE = "#565b61", DARK = "#2c3034", RED = "#7d5348", COPPER = "#5f9a80";

/** A light model: corners in decimeters east, up and north of a spot, and faces by color. `zero` is the height that its own zero stands for. */
function model([lat, lon], zero = 0) {
  const corners = [], faces = new Map(), of = (color) => faces.get(color) ?? faces.set(color, []).get(color), put = ([e, n], up) => corners.push([e, up - zero, n].map((v) => Math.round(v * 10))) - 1;
  return {
    /** Corners as [east, north, up], counterclockwise as seen from outside. */
    face(points, color) { const p = points.map(([e, n, up]) => put([e, n], up)), f = of(color); for (let i = 1; i + 1 < p.length; i++) f.push(p[0], p[i], p[i + 1]); },
    /** A solid between two rings, counterclockwise from above, with a flat top. */
    solid(low, a, high, b, color, top = color) { const f = of(color), p = low.map((q) => put(q, a)), t = high.map((q) => put(q, b)), n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push(p[i], p[j], t[j], p[i], t[j], t[i]); } const g = of(top); for (let i = 1; i + 1 < n; i++) g.push(t[0], t[i], t[i + 1]); },
    save(id, name, notes, more = {}) {
      writeFileSync(new URL(`${id}.json`, models), JSON.stringify({ id, name, building: more.building ?? id, by, at: [lat, lon], corners: corners.flatMap((c, i) => c.map((n, k) => n - (corners[i - 1]?.[k] ?? 0))), faces: [...faces].map(([color, list]) => [...(color.includes(" ") ? color.split(" ") : [color, "plain"]), ...list]), source: "https://www.openstreetmap.org/copyright", license: "ODbL-1.0", near: false, replaces: [], ...more, notes: `Drawn in code by site/scripts/art/cork.mjs. ${notes}` }) + "\n");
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

// Saint Fin Barre's Cathedral, consecrated in 1870: https://en.wikipedia.org/wiki/Saint_Fin_Barre%27s_Cathedral. Its front looks west, and the apse is in the east.
{
  const m = model([51.89435, -8.480418]), turn = 0.04, a = axis(m, [0, 0], turn), F = -2.5;
  const roof = (u0, u1, v, w, eave, ridge) => { a.box(u0, u1, v - w - 0.25, v + w + 0.25, eave - 0.5, eave, PALE); a.gable(u0, u1, v, w + 0.2, eave, ridge, SLATE, LIME); };
  const north = axis(m, [0, 0], turn + PI / 2), south = axis(m, [0, 0], turn - PI / 2);
  // Nave with its aisles and choir.
  a.box(-29, 11.5, -5.6, 5.6, F, 16, LIME); roof(-29, 11.5, 0, 5.6, 16, 23);
  for (const [b, s] of [[north, 1], [south, -1]]) {
    b.box(5.6, 10.6, Math.min(s * -28, s * -6), Math.max(s * -28, s * -6), F, 7.4, LIME);
    m.face([b.at(10.9, s * -28, 7.4), b.at(10.9, s * -6, 7.4), b.at(5.6, s * -6, 10.6), b.at(5.6, s * -28, 10.6)].slice()[s > 0 ? "reverse" : "slice"](), SLATE);
    // Bays: buttresses, aisle windows and the clerestory's pairs.
    for (let i = 0; i < 5; i++) { const v = s * (-25.4 + i * 4.3); lancet(b, 10.66, v, 0.75, 1.6, 5.8); for (const d of [-0.8, 0.8]) lancet(b, 5.66, v + d, 0.55, 11.6, 14.9); b.box(10.6, 11.5, v + 2 - 0.35, v + 2 + 0.35, F, 6.2, PALE); }
    // The arms of the crossing.
    b.box(5, 17, -5, 5, F, 16, LIME); b.gable(5, 17, 0, 5.2, 16, 23, SLATE, LIME); b.box(17, 17.7, -5.2, -4.2, F, 15, PALE); b.box(17, 17.7, 4.2, 5.2, F, 15, PALE);
    rose(b, 17.06, 0, 14.4, 2.1, DARK); for (const v of [-2.4, 0, 2.4]) lancet(b, 17.06, v, 0.7, 3.4, 9.6);
  }
  // The round east end, with its lower walk.
  const half = (r) => Array.from({ length: 11 }, (_, i) => a.flat(11.5 + r * cos(-PI / 2 + (i * PI) / 10), r * sin(-PI / 2 + (i * PI) / 10)));
  m.solid(half(9.4), F, half(9.4), 7.2, LIME, PALE); m.solid(half(9.6), 7.2, half(5.6), 10.2, SLATE); m.solid(half(5.6), 10.2, half(5.6), 16, LIME, PALE); m.solid(half(5.8), 16, half(0.3), 22.6, SLATE);
  for (let i = 0; i < 9; i++) { const b = axis(m, a.flat(11.5, 0), turn - PI / 2 + ((i + 1) * PI) / 10); lancet(b, 9.36, 0, 0.62, 1.4, 5.6); if (i % 2 === 0) lancet(b, 5.6, 0, 0.55, 11.2, 14.8); }
  /** A square tower with windows, corner pinnacles and an eight-sided spire. */
  const spired = (c, w, wall, top, bells) => {
    const n = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([u, v]) => a.flat(c[0] + u, c[1] + v)), o = a.flat(...c);
    m.solid(n, F, n, wall, LIME, PALE); a.box(c[0] - w - 0.3, c[0] + w + 0.3, c[1] - w - 0.3, c[1] + w + 0.3, wall - 0.7, wall, PALE);
    for (const b of fronts(m, o, turn)) { for (const v of [-w * 0.42, w * 0.42]) lancet(b, w + 0.06, v, w * 0.23, bells, wall - 1.6); b.box(w * 0.5, w * 0.98, -0.9, 0.9, wall, wall + 3, PALE); b.gable(w * 0.45, w, 0, 1.2, wall + 3, wall + 5.4, SLATE, PALE); lancet(b, w + 0.03, 0, 0.5, wall + 0.4, wall + 3.1); }
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tower(m, a.flat(c[0] + u * w * 0.86, c[1] + v * w * 0.86), 8, turn, [[wall, w * 0.24, PALE], [wall + w * 0.9, w * 0.24, LIME], [wall + w * 2, 0.05, LIME]]);
    tower(m, o, 8, turn, [[wall, w * 0.95, LIME], [wall + (top - wall) * 0.33, w * 0.67, PALE], [wall + (top - wall) * 0.36, w * 0.62, LIME], [wall + (top - wall) * 0.66, w * 0.33, PALE], [wall + (top - wall) * 0.69, w * 0.3, LIME], [top, 0.08, LIME]]);
  };
  spired([0, 0], 5.4, 43, 73, 29); spired([-29.2, 7.4], 3.4, 34, 55, 25); spired([-29.2, -7.4], 3.4, 34, 55, 25);
  // The west front: a gable, the rose and three deep doors.
  const w = axis(m, [0, 0], turn + PI); w.box(29, 31.6, -4.2, 4.2, F, 21, LIME); w.gable(29, 31.6, 0, 4.2, 21, 26.4, SLATE, LIME); rose(w, 31.66, 0, 16.4, 3.2, PALE); rose(w, 31.72, 0, 16.4, 2.7, DARK);
  for (const [v, r, h] of [[0, 2.5, 8.2], [-7.4, 1.8, 6.6], [7.4, 1.8, 6.6]]) { const u = v ? 32.6 : 31.6; w.box(u, u + 1.5, v - r - 0.6, v + r + 0.6, F, h, PALE); w.gable(u, u + 1.5, v, r + 0.6, h, h + 3.2, SLATE, PALE); lancet(w, u + 1.56, v, r, 0, h + 0.6); }
  m.save("w129462199", "Saint Fin Barre's Cathedral", "The outline is from OpenStreetMap and the 73 m of the middle spire from the page in SOURCES.md. The other heights, the windows and the colors are estimated from openly licensed photos.");
}

// The Church of St Anne in Shandon, built from 1722: https://en.wikipedia.org/wiki/Church_of_St_Anne,_Shandon. Its tower has two sides of limestone and two of red sandstone.
{
  const m = model([51.903277, -8.476]), a = axis(m, [0, 0], 0), T = [-11.45, 0], F = -3;
  a.box(-7.3, 16.4, -7.2, 7.2, F, 10.2, RED, SLATE); a.box(-7.3, 16.7, -7.5, 7.5, 9.8, 10.2, PALE); a.gable(-7.3, 16.4, 0, 7.5, 10.2, 16.2, SLATE, RED); a.box(16.4, 20.4, -4, 4.5, F, 7.6, RED, SLATE);
  a.box(0.4, 9.6, 7, 12.2, F, 5.6, RED, SLATE);
  const n = axis(m, [0, 0], PI / 2), s = axis(m, [0, 0], -PI / 2), e = axis(m, [0, 0], 0);
  for (let i = 0; i < 5; i++) for (const [b, k] of [[n, -1], [s, 1]]) { const v = k * (-4.6 + i * 4.6); if (b === n && i > 0 && i < 4) { pane(b, 7.26, v, 0.8, 6.2, 9.2, DARK); continue; } pane(b, 7.24, v, 1.15, 2.6, 8.6, PALE); pane(b, 7.3, v, 0.85, 2.9, 8.3, DARK); }
  pane(e, 20.46, 0, 1.4, 2, 6.4, PALE); pane(e, 20.52, 0, 1.1, 2.3, 6.1, DARK); for (const [u, v] of [[16.4, -7.2], [16.4, 7.2]]) a.box(u - 0.5, u + 0.12, v - (v > 0 ? 0.5 : 0.12), v + (v > 0 ? 0.12 : 0.5), F, 9.8, PALE);
  // The tower narrows a little at each band. East and north are red, west and south pale.
  const sides = (low, r, high, q) => { const p = (k) => [[-k * 0.92, -k], [k * 0.92, -k], [k * 0.92, k], [-k * 0.92, k]].map(([x, y]) => [T[0] + x, y]), b = p(r), t = p(q); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; m.face([[...b[i], low], [...b[j], low], [...t[j], high], [...t[i], high]], i === 1 || i === 2 ? RED : PALE); } m.face(t.map((c) => [...c, high]), PALE); };
  sides(F, 4.75, 13, 4.6); sides(13, 4.45, 25, 4.3); sides(25, 4.15, 36.1, 4); for (const [z, r] of [[13, 4.7], [25, 4.4]]) a.box(T[0] - r * 0.92, T[0] + r * 0.92, -r, r, z - 0.35, z, LIME);
  a.box(T[0] - 4.1, T[0] + 4.1, -4.4, 4.4, 35.7, 36.5, PALE);
  for (const b of fronts(m, T, 0)) {
    const k = Math.abs(b.at(1, 0, 0)[0] - T[0]) > 0.5 ? 0.92 : 1, o = (z0, r0, z1, r1, z) => k * (r0 + ((r1 - r0) * (z - z0)) / (z1 - z0)) + 0.14;
    // A clock on each side, a louvered window above it and a plain one below.
    const c = 4.15 * k + 0.1; rose(b, c, 0, 28.4, 2.05, "#1d2022"); for (let i = 0; i < 12; i++) { const t = (i * PI) / 6, x = 1.72 * cos(t), y = 28.4 + 1.72 * sin(t); panel(b, c + 0.06, [[x - 0.16, y - 0.16], [x + 0.16, y - 0.16], [x + 0.16, y + 0.16], [x - 0.16, y + 0.16]], "#c9a545"); }
    panel(b, c + 0.06, [[-0.09, 28.4], [0.09, 28.4], [0.05, 29.8], [-0.05, 29.8]], "#c9a545"); panel(b, c + 0.06, [[0, 28.31], [1, 28.7], [1, 28.8], [0, 28.49]], "#c9a545");
    pane(b, c, 0, 0.85, 31.2, 34.6, DARK); pane(b, o(13, 4.45, 25, 4.3, 16), 0, 0.8, 16, 20.5, DARK); pane(b, o(F, 4.75, 13, 4.6, 3), 0, 0.9, 4, 8.6, DARK);
    // The pepper pot: three smaller floors, each with an opening.
    pane(b, 2.76, 0, 0.62, 38, 41, DARK); pane(b, 2.11, 0, 0.5, 42.9, 44.9, DARK); pane(b, 1.51, 0, 0.38, 46.4, 47.7, DARK);
  }
  for (const [z, r, h] of [[36.5, 2.7, 41.8], [41.8, 2.05, 45.6], [45.6, 1.45, 48.2]]) { a.box(T[0] - r, T[0] + r, -r, r, z, h, PALE); a.box(T[0] - r - 0.25, T[0] + r + 0.25, -r - 0.25, r + 0.25, h - 0.4, h, LIME); }
  tower(m, T, 12, 0, [[48.2, 1.4, LIME], [48.9, 1.2, LIME], [49.5, 0.75, LIME], [49.8, 0.2, LIME], [50.2, 0.5, "#c9a545"], [50.6, 0.2, "#c9a545"], [50.8, 0.06, DARK], [51, 0.06, DARK]]);
  // The salmon on top turns with the wind. Here it swims west.
  a.prism([[-0.08, 50.95], [0.08, 50.95], [0.08, 51.5], [-0.08, 51.5]], T[0] - 1.2, T[0] + 1, "#c9a545");
  m.save("w104004889", "St Anne Shandon", "The outline is from OpenStreetMap. The tower's 36.5 m and the 15 m of its pepper pot are from the page in SOURCES.md. The nave's height, the windows and the colors are estimated from openly licensed photos.");
}

/** Writes a building made of sections. */
const building = (id, name, notes, sections, shapeSources) => { const dir = new URL("../buildings/", models); mkdirSync(dir, { recursive: true }); writeFileSync(new URL(`${id}.json`, dir), JSON.stringify({ id, name, by, shapeSources: [`https://www.openstreetmap.org/way/${id.slice(1)}`, ...shapeSources], notes: `Written by site/scripts/art/cork.mjs. ${notes}`, sections }, null, 1) + "\n"); console.log(name, sections.length, "sections"); };
/** City Hall on OpenStreetMap (ODbL). */
const OUTLINES = { hall: [[51.8973387,-8.4654416],[51.8973613,-8.4654563],[51.8973480,-8.4655099],[51.8973338,-8.4655007],[51.8973046,-8.4656186],[51.8972852,-8.4656969],[51.8973015,-8.4657075],[51.8972870,-8.4657660],[51.8972649,-8.4657515],[51.8971854,-8.4660720],[51.8971719,-8.4660632],[51.8971621,-8.4661026],[51.8970494,-8.4660290],[51.8970379,-8.4660751],[51.8969437,-8.4660169],[51.8968677,-8.4659640],[51.8968753,-8.4659332],[51.8967676,-8.4658629],[51.8967887,-8.4657780],[51.8967712,-8.4657666],[51.8968271,-8.4655415],[51.8967784,-8.4655089],[51.8967640,-8.4655626],[51.8967802,-8.4655741],[51.8967756,-8.4655925],[51.8967358,-8.4657432],[51.8967433,-8.4657479],[51.8967341,-8.4657856],[51.8965331,-8.4656551],[51.8964925,-8.4658302],[51.8964651,-8.4658112],[51.8964618,-8.4658286],[51.8963831,-8.4657787],[51.8964127,-8.4656686],[51.8963697,-8.4656422],[51.8965613,-8.4648635],[51.8965772,-8.4648726],[51.8965780,-8.4648141],[51.8965556,-8.4648017],[51.8965588,-8.4647889],[51.8965417,-8.4647789],[51.8965288,-8.4648317],[51.8964453,-8.4647802],[51.8964349,-8.4648219],[51.8963919,-8.4647930],[51.8964029,-8.4647472],[51.8961480,-8.4645815],[51.8961619,-8.4645121],[51.8961643,-8.4645019],[51.8961733,-8.4644640],[51.8961813,-8.4644299],[51.8961893,-8.4643960],[51.8961975,-8.4643612],[51.8962053,-8.4643283],[51.8962128,-8.4642966],[51.8962206,-8.4642636],[51.8962283,-8.4642310],[51.8962359,-8.4641986],[51.8962407,-8.4641784],[51.8962503,-8.4641379],[51.8963066,-8.4641732],[51.8965786,-8.4643487],[51.8966180,-8.4643783],[51.8967186,-8.4644443],[51.8966818,-8.4645961],[51.8966427,-8.4645713],[51.8966380,-8.4646682],[51.8966206,-8.4646697],[51.8966216,-8.4649055],[51.8966896,-8.4649529],[51.8966859,-8.4649683],[51.8967538,-8.4650152],[51.8968225,-8.4647293],[51.8966919,-8.4646454],[51.8967355,-8.4644699],[51.8969936,-8.4646272],[51.8969521,-8.4648036],[51.8969815,-8.4648258],[51.8969225,-8.4650510],[51.8969494,-8.4650669],[51.8969945,-8.4648851],[51.8970006,-8.4648891],[51.8970077,-8.4648937],[51.8970270,-8.4648159],[51.8970336,-8.4648202],[51.8971402,-8.4648896],[51.8971470,-8.4648624],[51.8972312,-8.4649136],[51.8973116,-8.4649696],[51.8973038,-8.4650009],[51.8974123,-8.4650715],[51.8973950,-8.4651415],[51.8974106,-8.4651516]] };
const K = 111320, KX = K * cos(deg(51.895));
/** Rectangles in a building's own straight axes: `o` is [lat, lon], and `turn` the direction of `u` in degrees counterclockwise from east. */
const frame = ([lat, lon], turn) => (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => { const t = deg(turn), x = u * cos(t) - v * sin(t), y = u * sin(t) + v * cos(t); return [+(lat + y / K).toFixed(7), +(lon + x / KX).toFixed(7)]; });

// City Hall, opened in 1936: a long block of limestone around courts, a portico on the river and a clock tower with a copper dome.
{
  const ring = OUTLINES.hall, r = frame([51.897325, -8.465577], 23), wall = "#c3c1ba", more = { wall, roofColor: "#8d9092", windows: "none" };
  building("w120291202", "City Hall", "All heights and colors are estimated from openly licensed photos.", [
    { outline: ring, top: 16.5, wall, roofColor: "#7c8083", windows: "separate" },
    { outline: r(-9, 9, -6, 0.6), top: 18, ...more }, { outline: r(-9, 9, -0.2, 2.2), base: 13.4, top: 16.6, ...more },
    ...[-7.6, -4.6, -1.6, 1.6, 4.6, 7.6].map((u) => ({ outline: r(u - 0.55, u + 0.55, 0.8, 1.9), top: 13.4, ...more })),
    { outline: r(-5, 5, -17, -7), base: 16, top: 21.5, ...more }, { outline: r(-3.7, 3.7, -15.7, -8.3), base: 21.5, top: 29, ...more }, { outline: r(-4.1, 4.1, -16.1, -7.9), base: 28.4, top: 29.2, ...more },
    ...[[-1.1, 1.1, -8.4, -8.1], [-1.1, 1.1, -15.9, -15.6], [-3.9, -3.6, -13.1, -10.9], [3.6, 3.9, -13.1, -10.9]].map((q) => ({ outline: r(...q), base: 23, top: 27, ...more, wall: "#3a4044", roofColor: "#3a4044" })),
    { outline: r(-3, 3, -15, -9), base: 29.2, top: 31, ...more }, { outline: ringOf([0, 0], 1, 16, 0).map(([x, y]) => { const [p] = [frame([51.897325, -8.465577], 23)(x * 3, x * 3 + 1, y * 3 - 12, y * 3 - 11)]; return p[0]; }), base: 31, top: 34.5, roof: "dome", roofHeight: 3.4, wall, roofColor: COPPER, windows: "none" },
    { outline: r(-0.35, 0.35, -12.35, -11.65), base: 34.2, top: 36, ...more, wall: COPPER, roofColor: COPPER },
  ], ["https://commons.wikimedia.org/wiki/File:Cork_City_Hall_(2014).jpg", "https://commons.wikimedia.org/wiki/File:Cork_City_Hall_2017.jpg"]);
}

// The Quad of University College Cork, from 1849: three limestone wings around a lawn, with a gate tower near the northwest corner.
{
  const r = frame([51.89361, -8.4925682], 26), wall = "#9d9b92", W = { wall, roofColor: SLATE, windows: "separate" };
  const crown = (u0, u1, v0, v1, z) => { const t = []; for (let u = u0; u < u1 - 0.5; u += 1.8) for (const v of [v0, v1 - 0.5]) t.push([u, u + 0.9, v, v + 0.5]); for (let v = v0 + 1.4; v < v1 - 1; v += 1.8) for (const u of [u0, u1 - 0.5]) t.push([u, u + 0.5, v, v + 0.9]); return t.map((q) => ({ outline: r(...q), base: z, top: z + 0.9, wall, roofColor: wall, windows: "none" })); };
  const wing = (...q) => [{ outline: r(...q), top: 8.4, ...W, roofColor: wall }, { outline: r(q[0] + 0.7, q[1] - 0.7, q[2] + 0.7, q[3] - 0.7), base: 8.4, top: 12.6, roof: "gable", roofHeight: 4.1, ...W, windows: "none" }];
  building("w87427943", "The Quad / Aula Maxima", "The wings are straight blocks inside the map's outline. All heights and colors are estimated from openly licensed photos.", [
    ...wing(-8, 58, 0, 9.2), ...wing(-21, -8, -49, 9.2), ...wing(58, 68, -58, 31), ...wing(23, 57, 9.2, 28),
    { outline: r(0.8, 9.2, -1.2, 10.4), top: 21, wall, roofColor: "#7f8078", windows: "none" }, ...crown(0.8, 9.2, -1.2, 10.4, 21),
    { outline: r(-0.6, 2.2, -2.2, 0.6), top: 25, wall, roofColor: wall, windows: "none" }, { outline: r(7.4, 8.8, 7, 9), base: 21, top: 26, wall, roofColor: wall, windows: "none" },
    ...[[3.6, 6.4, 0, 4.6], [3.9, 6.1, 8, 11], [3.9, 6.1, 13.5, 16]].flatMap(([u0, u1, z0, z1]) => [[-1.35, -1.15], [10.35, 10.55]].map(([v0, v1]) => ({ outline: r(u0, u1, v0, v1), base: z0, top: z1, wall: DARK, roofColor: wall, windows: "none" }))),
    ...[13, 21, 29, 37, 45].map((u) => ({ outline: r(u, u + 1, 4.1, 5.1), base: 12, top: 14.6, wall, roofColor: wall, windows: "none" })), ...[-46, -36, -26, -16, -6].map((v) => ({ outline: r(-15, -14, v, v + 1), base: 12, top: 14.6, wall, roofColor: wall, windows: "none" })),
  ], ["https://commons.wikimedia.org/wiki/File:Uccquadrangle.jpg", "https://commons.wikimedia.org/wiki/File:The_Main_Quadrangle,_University_College,_Cork_-_geograph.org.uk_-_8158359.jpg", "https://commons.wikimedia.org/wiki/File:University-College-Cork-Panorama-2012.JPG"]);
}

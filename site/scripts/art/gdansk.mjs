// Landmarks of Gdańsk, drawn in code: the tower of the Museum of the Second World War, the medieval Crane (Żuraw), the Westerplatte Monument and the European Solidarity Centre as 3D models, and the Main Town Hall and St. Mary's Church as sections.
// Shapes and heights are measured from GUGiK's open surface model (NMPT, 0.5 m, read December 25, 2026). Plans follow OpenStreetMap. What a scan can't see, such as openings and undersides, is drawn by eye from openly licensed photos.
// Run with: node site/scripts/art/gdansk.mjs, after every `npm run new` for Gdańsk. To draw only some: node site/scripts/art/gdansk.mjs museum crane westerplatte solidarity hall mary heights measured
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { glb, mix, shape } from "./tools.mjs";

const { cos, sin, PI, max, min } = Math, PLACE = "places/pl/gdansk", BY = "pablo-mano", DAY = "2026-12-25", DAY2 = "2026-12-26";
const LASER = "https://www.geoportal.gov.pl/pl/dane/numeryczny-model-pokrycia-terenu-nmpt/", COMMONS = "https://commons.wikimedia.org/wiki/Category:", WIKI = "https://pl.wikipedia.org/wiki/", AERIAL = "https://commons.wikimedia.org/wiki/File:Bazylika_Mariacka,_widok_z_drona.jpg", TILES = "#b4573a";
/** A spot on Poland's grid, in meters east and north, as "lat, lon". */
const spot = (east, north) => fromGrid(east, north).reverse().map((v) => v.toFixed(6)).join(", ");
const area = (r) => r.reduce((n, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return n + x * b - a * y; }, 0) / 2;
/** A flat ring filled with triangles. `on` turns its two numbers into a corner, and `flip` turns it over. */
function fill(s, m, ring, on, flip = false, holes = []) {
  const all = [ring, ...holes].map((r) => r.map(([a, b]) => new Vector2(a, b))), pts = [ring, ...holes].flat();
  for (const t of ShapeUtils.triangulateShape(all[0], all.slice(1))) { const [a, b, c] = t.map((k) => pts[k]), left = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0; s.tri(m, ...(left !== flip ? [a, b, c] : [a, c, b]).map(on)); }
}

/** The leaning tower: a closed shape with eight corners, where the planes fitted to the scan meet. Beside it, the long low wing with its sloping roof. */
function museum() {
  const s = shape(), RED = "concrete #a9452f", DARK = "metal #3d3a3a", GLASS = "glass #6f8791", STEEL = "metal #a7b0b3", O = [96, -106], GROUND = 3.15;
  // Meters east and north of the corner of the scan, and above the sea.
  const q = ([e, n, h]) => [e - O[0], h - GROUND, -(n - O[1])], foot = -1.2 + GROUND;
  const T = [101.5, -72, foot], W0 = [82.5, -102.4, foot], S0 = [89.5, -126.7, foot], E0 = [114.8, -120.1, foot], A = [92.67, -110.1, 43.45], W1 = [80.2, -122.7, 32.2], S1 = [87.2, -142, 24], E1 = [109.45, -135.85, 24];
  const face = (m, ...r) => { for (let i = 1; i + 1 < r.length; i++) s.tri(m, q(r[0]), q(r[i]), q(r[i + 1])); };
  face(RED, T, W0, W1, A); face(RED, T, A, E1, E0); face(RED, W0, S0, S1, W1); face(RED, S0, E0, E1, S1); face(GLASS, A, W1, E1); face(GLASS, W1, S1, E1);
  // Steel bars over the glass, in two directions, and a rim along its edges.
  const at = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), up = (p) => { const c = q(p); c[1] += 0.06; return c; };
  for (const [a, b, c] of [[A, W1, E1], [S1, W1, E1]]) {
    for (let i = 1; i < 12; i++) s.bar(STEEL, up(at(a, b, i / 12)), up(at(a, c, i / 12)), 0.1);
    for (let i = 1; i < 14; i++) s.bar(STEEL, up(a), up(at(b, c, i / 14)), 0.08);
  }
  for (const [a, b] of [[A, W1], [A, E1], [W1, E1], [W1, S1], [S1, E1]]) s.bar(STEEL, up(a), up(b), 0.35);
  // Joints between the rows of panels, narrow windows and the door on the south front, a little in front of the wall.
  const front = (t, k, out) => { const p = q(at(at(S0, E0, t), at(S1, E1, t), k)); return [p[0] - out * 0.25, p[1], p[2] + out]; };
  for (let k = 1; k < 12; k++) s.quad("concrete #8e3a28", front(0.002, k / 12 - 0.003, 0.04), front(0.998, k / 12 - 0.003, 0.04), front(0.998, k / 12 + 0.003, 0.04), front(0.002, k / 12 + 0.003, 0.04));
  for (const [t, k, w] of [[0.5, 0.65, 0.09], [0.63, 0.63, 0.1], [0.83, 0.66, 0.09], [0.4, 0.45, 0.07], [0.6, 0.45, 0.11], [0.52, 0.25, 0.12], [0.86, 0.27, 0.11]]) s.quad(DARK, front(t, k, 0.08), front(t + w, k, 0.08), front(t + w, k + 0.028, 0.08), front(t, k + 0.028, 0.08));
  s.quad(DARK, front(0.55, 0.05, 0.08), front(0.69, 0.05, 0.08), front(0.67, 0.16, 0.08), front(0.57, 0.16, 0.08));
  // The wing: its plan from the map, and its roof as one plane fitted to the scan.
  const { wing, yard, roof } = JSON.parse(readFileSync(new URL("gdansk.json", import.meta.url), "utf8")), high = ([e, n]) => roof[0] * e + roof[1] * n + roof[2], ring = area(wing) > 0 ? wing : [...wing].reverse(), hole = area(yard) > 0 ? [...yard].reverse() : yard;
  fill(s, RED, ring, (p) => q([...p, high(p)]), false, [hole]);
  for (const r of [ring, hole]) r.forEach((a, i) => { const b = r[(i + 1) % r.length]; s.quad(RED, q([...a, foot]), q([...b, foot]), q([...b, high(b)]), q([...a, high(a)])); });
  return { s, at: spot(477839 + O[0], 721507 + O[1]), building: "r6808053", name: "Museum of the Second World War", notes: `Drawn by site/scripts/art/gdansk.mjs. The tower's faces and the wing's roof are planes fitted to GUGiK's open surface model, which puts the tip 40.3 m above the square. ${WIKI}Muzeum_II_Wojny_Światowej_w_Gdańsku gives 40.51 m. The foot follows OpenStreetMap. Windows, panels, bars and colors are drawn by eye from ${COMMONS}Museum_of_Second_World_War_in_Gdańsk. The trench around the tower is left out. Design: Studio Architektoniczne Kwadrat.` };
}

/** The Crane: a hoist house over the gate, between two round brick towers. s is meters along the house toward the river, w across it to the south, and y above the street. */
function crane() {
  const m = shape(), TURN = (18.97 * PI) / 180, BRICK = "brick #9c5b45", WOOD = "paint #55331f", BOARD = "paint #45281a", TILE = "concrete #b45a3c", DARK = "paint #211a17", STREET = 3, FOOT = -2.5;
  const p = (s, w, y) => [s * cos(TURN) - w * sin(TURN), y, s * sin(TURN) + w * cos(TURN)], h = (sea) => sea - STREET, EAVE = h(28), RIDGE = h(33.3), W = 3.75, BACK = -9.8;
  const block = (mat, s0, s1, w0, w1, y0, y1) => m.skin(mat, [y0, y1].map((y) => [p(s0, w1, y), p(s1, w1, y), p(s1, w0, y), p(s0, w0, y)]), { base: true });
  // The brick part of the house, open below where the gate leads through to the quay.
  block(BRICK, BACK, 0.5, -W, W, 5.2, EAVE); block(BRICK, BACK, 0.5, -W, -2.1, FOOT, 5.2); block(BRICK, BACK, 0.5, 2.1, W, FOOT, 5.2);
  // The timber front hangs out farther toward the river at each stage. The heights of the stages are read from a photo.
  block(WOOD, 0.5, 4.2, -2.9, 2.9, 5.6, 10); block(WOOD, 0.5, 5.5, -3.1, 3.1, 10, 20);
  const side = [[0.5, 20], [5.7, 20], [8.7, 22.8], [8.7, EAVE], [0.5, EAVE]];
  for (const w of [-3.45, 3.45]) fill(m, WOOD, side, ([a, y]) => p(a, w, y), w < 0);
  side.forEach((a, i) => { const b = side[(i + 1) % side.length]; m.quad(i === 1 ? BOARD : WOOD, p(a[0], 3.45, a[1]), p(b[0], 3.45, b[1]), p(b[0], -3.45, b[1]), p(a[0], -3.45, a[1])); });
  for (const [s1, w1, y0, y1] of [[4.2, 2.9, 5.6, 10], [5.5, 3.1, 10, 20], [5.7, 3.45, 20.1, EAVE]]) for (const g of [-1, 1]) for (let a = 1; a < s1; a += 0.6) m.bar(BOARD, p(a, g * w1, y0), p(a, g * w1, y1), 0.07);
  for (const [s1, w1, y0, y1] of [[4.2, 2.9, 5.6, 10], [5.5, 3.1, 10, 20], [8.7, 3.4, 22.8, EAVE]]) for (let w = -w1 + 0.4; w < w1; w += 0.6) if (Math.abs(w) > 0.9) m.bar(BOARD, p(s1, w, y0), p(s1, w, y1), 0.07);
  // The tall opening for the rope, with a beam at the foot of each stage.
  for (const [a, y0, y1] of [[4.25, 6.2, 9.6], [5.55, 10.8, 14], [5.55, 15, 19.4], [8.75, 23.3, 26.6]]) m.quad(DARK, p(a, 0.75, y0), p(a, -0.75, y0), p(a, -0.75, y1), p(a, 0.75, y1));
  for (const [a, w, y] of [[4.3, 3.05, 5.7], [5.6, 3.25, 10.1], [5.8, 3.55, 20.1]]) { m.bar(BOARD, p(a, -w, y), p(a, w, y), 0.35); for (const g of [-1, 1]) m.bar(BOARD, p(0.5, g * w, y), p(a, g * w, y), 0.3); }
  for (const w of [-2.6, 2.6]) for (const a of [1.2, 3.9]) { m.bar(WOOD, p(a, w, FOOT), p(a, w, 5.7), 0.42); m.bar(WOOD, p(a, w, 4.2), p(a - 1.2, w, 5.7), 0.25); }
  // The roof: a steep ridge, a full slope at the back and a short one over the river.
  const e = W + 0.35, b = BACK - 0.2, f = 9.1, low = EAVE - 0.3, r0 = p(-6, 0, RIDGE), r1 = p(6.9, 0, RIDGE), cut = 0.55, k0 = p(f, -e * cut, mix(RIDGE, low, cut)), k1 = p(f, e * cut, mix(RIDGE, low, cut));
  for (const g of [-1, 1]) { const c = [p(b, g * e, low), p(f, g * e, low), g < 0 ? k0 : k1, r1, r0], l = g > 0 ? c : [...c].reverse(); for (let i = 1; i < 4; i++) m.tri(TILE, l[0], l[i], l[i + 1]); }
  m.tri(TILE, p(b, -e, low), p(b, e, low), r0); m.tri(TILE, k1, k0, r1);
  m.quad(WOOD, p(f - 0.35, W, low), p(f - 0.35, -W, low), p(f - 0.35, -e * cut, mix(RIDGE, low, cut)), p(f - 0.35, e * cut, mix(RIDGE, low, cut)));
  m.quad(BOARD, p(b, -e, low), p(f, -e, low), p(f, e, low), p(b, e, low));
  // The two towers, on their plans from the map. Each roof has a short ridge that starts at the house.
  const TOWER = [[[-9.6, 3.7], [-9.6, 13.4], [-7, 13.4], [-5.1, 13.9], [-3.9, 14], [-2.4, 14.1], [-1.2, 14], [-0.3, 13.6], [0.6, 12.9], [1.3, 12], [1.7, 11.1], [1.9, 10.2], [1.8, 8.9], [1.3, 8], [0.7, 7.2], [0.6, 3.7]], [[-9.2, -3.7], [-9, -11.8], [-8.3, -13.6], [-6, -13.8], [-4.8, -14.6], [-3.6, -15], [-2.3, -15], [-1.1, -14.8], [0.1, -14.2], [0.8, -13.6], [1.2, -12.9], [1.7, -11.9], [1.9, -10.9], [1.4, -8.7], [0.6, -7.8], [0.3, -3.7]]];
  for (const [i, ring] of TOWER.entries()) {
    const g = i ? -1 : 1, top = h(18.2), peak = h(26.9), far = g * 9.4, quad = (mat, a, b, c, d) => (g > 0 ? m.quad(mat, d, c, b, a) : m.quad(mat, a, b, c, d));
    const wide = ring.map(([s, w]) => [-3.8 + (s + 3.8) * 1.09, w * (Math.abs(w) > 4 ? 1.035 : 1)]), ridge = ([, w]) => p(-3.9, g > 0 ? min(max(w, 3.7), far) : max(min(w, -3.7), far), peak);
    for (let k = 0; k + 1 < ring.length; k++) {
      const [a, b] = [ring[k], ring[k + 1]], [c, d] = [wide[k], wide[k + 1]];
      quad(BRICK, p(...a, top), p(...b, top), p(...b, FOOT), p(...a, FOOT)); quad(TILE, ridge(c), ridge(d), p(...d, top - 0.25), p(...c, top - 0.25)); quad(BOARD, p(...c, top - 0.25), p(...d, top - 0.25), p(...b, top - 0.25), p(...a, top - 0.25));
    }
    // Small deep windows, on the round side only.
    for (const [k, y] of [[8, 5], [10, 9.5], [5, 9.5], [12, 5], [9, 12.6], [6, 12.6]]) { const [a, b] = [ring[k], ring[k + 1]], w = (t, v) => { const s = mix(a[0], b[0], t), u = mix(a[1], b[1], t); return p(-3.8 + (s + 3.8) * 1.012, u * 1.006, v); }; quad(DARK, w(0.2, y + 1.1), w(0.8, y + 1.1), w(0.8, y), w(0.2, y)); }
  }
  return { s: m, at: spot(477745.674, 720772.258), building: "w96702317", name: "The Crane (Żuraw)", notes: `Drawn by site/scripts/art/gdansk.mjs. The plan follows OpenStreetMap, and the ridges, eaves and outline of the roofs follow GUGiK's open surface model: 30.3 m from the street to the main ridge. The weathervanes are left out, because no source gives their height. The stages of the timber front, its boards and openings, the windows and the colors are drawn by eye from ${COMMONS}Żuraw_in_Gdańsk.` };
}

/** The Westerplatte Monument: a granite shaft with two heavy arms, on a stepped base. p is meters toward the east-southeast, q toward the north-northeast, and y above the top of its mound. */
function westerplatte() {
  const s = shape(), TURN = (14 * PI) / 180, STONE = "ashlar #8b8c88", EDGE = "stone #7d7f7b", CARVED = "stone #92938e";
  const at = (p, q, y) => [p * cos(TURN) + q * sin(TURN), y, p * sin(TURN) - q * cos(TURN)];
  const block = (m, p0, p1, q0, q1, y0, y1, k = 0) => s.skin(m, [[y0, 0], [y1, k]].map(([y, i]) => [at(p0 + i, q0 + i, y), at(p1 - i, q0 + i, y), at(p1 - i, q1 - i, y), at(p0 + i, q1 - i, y)]), { base: true });
  // The base, with steps on its south and east sides.
  for (let i = 0; i < 6; i++) block(EDGE, -4.6, 8.4 - i * 0.5, -5.2 + i * 0.45, 4.5, i ? i * 0.5 : -3, (i + 1) * 0.5);
  // The body, and the shaft that narrows above it.
  block(STONE, -2.2, 3, -2.1, 2.2, 3, 9.3, 0.05); block(STONE, -2.1, 2.1, -2.1, 2.1, 9.3, 23.6, 0.2); block(STONE, -1.9, 1.3, -1.9, 1.7, 23.6, 24.9, 0.15);
  /** An arm, drawn from its side: points of [how far out, height], from one edge to the other. */
  const arm = (ring, a, b, on) => { const r = area(ring) > 0 ? ring : [...ring].reverse(), one = on(1, 0, 0), two = on(0, 1, 0), z = on(0, 0, 1), o = on(0, 0, 0), d = [one, two, z].map((v) => v.map((x, i) => x - o[i])), right = d[0][0] * (d[1][1] * d[2][2] - d[1][2] * d[2][1]) - d[0][1] * (d[1][0] * d[2][2] - d[1][2] * d[2][0]) + d[0][2] * (d[1][0] * d[2][1] - d[1][1] * d[2][0]) > 0; const [from, to] = right ? [a, b] : [b, a]; fill(s, STONE, r, ([u, y]) => on(u, y, to), !right); fill(s, STONE, r, ([u, y]) => on(u, y, from), right); r.forEach((c, i) => { const e = r[(i + 1) % r.length], k = [on(...c, to), on(...c, from), on(...e, from), on(...e, to)]; right ? s.quad(STONE, ...k) : s.quad(STONE, ...[...k].reverse()); }); };
  arm([[1.9, 4.4], [4, 4.6], [5.9, 6.9], [5.3, 8.3], [4.2, 9.1], [1.9, 9.3]], -2, 2.4, (u, y, v) => at(-u, v, y));
  arm([[1.9, 9.6], [4.9, 10.3], [5.3, 12.4], [1.9, 13.2]], -2.4, 1.2, (u, y, v) => at(v, u, y));
  // Carved figures, only as rough lumps: the soldier and sailor below, and the heads near the top.
  for (const [p0, p1, q0, q1, y0, y1] of [[2.8, 3.7, -1.9, -0.2, 4.4, 8.6], [2.8, 3.9, -0.1, 1.5, 5, 9], [2.8, 3.5, -1.2, 1, 4.1, 5.2], [1.7, 2.5, -1.2, 0.2, 18.4, 21.4], [1.7, 2.4, 0.3, 1.4, 19, 21], [1.8, 2.4, -1.5, 1.4, 17.2, 18.2]]) block(CARVED, p0, p1, q0, q1, y0, y1, 0.2);
  return { s, at: spot(478320 + 68.1, 727085 - 70.25), building: "n463564935", name: "Westerplatte Monument", notes: `Drawn by site/scripts/art/gdansk.mjs. The widths, the arms and the heights follow GUGiK's open surface model, which has the top 24.9 m above its mound. ${WIKI}Pomnik_Obrońców_Wybrzeża gives 25 m. The undersides of the arms are drawn by eye from ${COMMONS}Westerplatte_Monument. The carved figures and letters are only hinted at. Design: Adam Haupt, Franciszek Duszeńko and Henryk Kitowski.` };
}

/** The European Solidarity Centre: four long volumes side by side, whose thin steel walls stick out past their glass ends. u is meters along the building toward the east-southeast, v across it toward the shipyard, and y above the square. */
function solidarity() {
  const s = shape(), BEAR = (117.23 * PI) / 180, RUST = "concrete #86452b", DULL = "concrete #723a27", PALE = "concrete #955033", DARK = "metal #2c2d30", GLASS = "glass #7d9196", BLUE = "glass #4d6b85", STEEL = "metal #8f9492", SOLAR = "metal #2b3340", ROOF = "stone #8a877f", GREEN = "paint #6f7f49", FOOT = -1;
  const at = (u, v, y) => [u * sin(BEAR) - v * cos(BEAR), y, -u * cos(BEAR) - v * sin(BEAR)], line = ([v0, u0], [v1, u1]) => (v) => mix(u0, u1, (v - v0) / (v1 - v0)), right = line([-34, 44], [11, 53.8]);
  const block = (m, ring, y0, y1) => s.skin(m, [y0, y1].map((y) => ring.map(([u, v]) => at(u, v, y))), { base: true }), rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  /** A strip of the plan from one end of the building to the other, cut short by `k` meters at both ends. */
  const strip = (left, v0, v1, k = 0) => [[left(v0) + k, v0], [right(v0) - k, v0], [right(v1) - k, v1], [left(v1) + k, v1]];
  /** One volume: its body with glass ends, and a steel wall along each side that is higher and longer. */
  const volume = (left, v0, v1, roof, wall, sides = [v0, v1 - 0.6]) => {
    const [a, b, c, d] = strip(left, v0 + 0.1, v1 - 0.1, 1), p = ([u, v], y) => at(u, v, y);
    s.quad(ROOF, p(a, roof), p(b, roof), p(c, roof), p(d, roof));
    for (const [q, r] of [[b, c], [d, a]]) {
      s.quad(GLASS, p(q, FOOT), p(r, FOOT), p(r, roof), p(q, roof));
      const out = q === b ? 0.12 : -0.12, on = (t, y) => at(mix(q[0], r[0], t) + out, mix(q[1], r[1], t), y), n = Math.round(Math.abs(r[1] - q[1]) / 1.3);
      for (let i = 0; i <= n; i++) s.bar(STEEL, on(i / n, 0.2), on(i / n, roof), 0.14);
      for (let y = 1.5; y < roof; y += 1.5) s.bar(STEEL, on(0, y), on(1, y), 0.1);
      s.bar(DARK, on(0, roof - 0.2), on(1, roof - 0.2), 0.5);
    }
    for (const v of sides) block(RUST, strip(left, v, v + 0.6), FOOT, wall);
  };
  const rear = line([28, -48.3], [11.8, -58.3]), second = line([10.3, -59.2], [-3, -66.9]), third = line([-4.6, -64], [-19, -51.6]), front = line([-20.4, -50.9], [-35, -39]);
  volume(rear, 13.8, 28, 28, 30.1); volume(second, -3, 11.2, 18.9, 19.8, [-3]); block(RUST, strip(second, 10.6, 11.2), FOOT, 30.1);
  volume(third, -18.2, -4.6, 18.9, 19.8); volume(front, -34.2, -20.2, 18.9, 19.8);
  // The dark joints between the volumes, set back from their ends.
  for (const [left, v0, v1, y] of [[rear, 11.1, 13.9, 28], [third, -4.7, -2.9, 18.8], [front, -20.3, -18.1, 18.8]]) block(DARK, strip(left, v0, v1, 5), FOOT, y);
  /** Darker and paler panels, and narrow windows, on a wall. `on` turns meters along the wall, height and distance in front of it into a spot. */
  const panels = (on, u0, u1, y0, y1, slits) => {
    let n = 7; const next = () => (n = (n * 16807) % 2147483647) / 2147483647, put = (m, a, b, c, d, out) => s.quad(m, on(a, c, out), on(b, c, out), on(b, d, out), on(a, d, out));
    for (let y = y0; y < y1 - 1; y += 1.9) for (let u = u0, w; u < u1 - 1; u += w) { w = min(3 + next() * 4, u1 - u); const k = next(); if (k < 0.4) put(k < 0.24 ? DULL : PALE, u, u + w, y, min(y + 1.9, y1), 0.04); }
    for (const [u, y, w, h = 0.55] of slits) put(DARK, u, u + w, y, y + h, 0.08);
  };
  // The front, in two parts. The western one stands upright, and the eastern one leans back and hangs over the water, with a lower step beside the joint.
  block(RUST, rect(-34.6, -4, -39.4, -34.1), 2.6, 19.8); block(DARK, rect(-34, -4.6, -38.9, -34.1), FOOT, 2.6);
  panels((u, y, o) => at(u, -39.4 - o, y), -34.6, -4, 2.6, 19.8, [[-32, 15.6, 3], [-20, 13.6, 7], [-31, 8, 5], [-20, 7.4, 5.5], [-14, 16.8, 4], [-9, 10.6, 3.4]]);
  const lean = (y) => -39.1 + ((y - 1.6) * 2.2) / 18.2, slab = (u0, u1, top) => s.skin(RUST, [1.6, top].map((y) => [[u0, lean(y)], [u1, lean(y)], [u1, -34.1], [u0, -34.1]].map(([u, v]) => at(u, v, y))), { base: true });
  slab(8.3, 43.6, 19.8); slab(-0.3, 8.3, 11.1); block(DARK, rect(0.5, 42.5, -37.4, -34.1), FOOT, 1.6); block(BLUE, rect(-4, 8.3, -35.8, -34.1), FOOT, 14); block(RUST, rect(-4, 8.3, -35, -34.1), 14, 19.8);
  const tilted = (u, y, o) => at(u, lean(y) - o, y);
  panels(tilted, 8.3, 43.6, 1.6, 19.8, [[12, 15.4, 5.5], [15, 17.6, 3.6], [28, 17.3, 6], [34.5, 17.2, 4.6], [21, 16.2, 3], [24, 8.6, 5.6], [32.5, 8.7, 5], [33, 5, 3], [21, 2, 3, 2.6], [36, 2, 3, 2.6]]); panels(tilted, -0.3, 8.3, 1.6, 11.1, [[0.8, 7.6, 3], [4.8, 7.4, 3]]);
  // The stairs down to the two doors.
  for (const u of [22.5, 37.5]) for (let i = 0; i < 5; i++) block(STEEL, rect(u - 1.5, u + 1.5, -40 - i * 0.8, -39.1 - i * 0.8), FOOT, 1.7 - i * 0.4);
  // The high wall that looks over the front roofs, with its band of windows.
  const back = (u, y, o) => at(u, 10.6 - o, y);
  panels(back, -58, 53, 23, 30, [[-30, 27.2, 6], [20, 27.2, 5], [32, 27.4, 6], [10, 25, 4]]);
  for (const [u0, u1, y0, y1] of [[-34, -26, 19.4, 22], [-24, -15, 19.4, 22], [-6, 2, 19.4, 26], [37, 46, 19.4, 22]]) s.quad(BLUE, back(u0, y0, 0.06), back(u1, y0, 0.06), back(u1, y1, 0.06), back(u0, y1, 0.06));
  // The back: three towers, and two low terraces with grass between them.
  for (const [u0, u1, top] of [[-46, -34.6, 30.4], [-5.5, 6.4, 29.2], [35, 47, 30.4]]) { block(RUST, rect(u0, u1, 27.9, 31.9), FOOT, top); panels((u, y, o) => at(u1 + u0 - u, 31.9 + o, y), u0, u1, 0, top - 1, []); }
  for (const [u0, u1] of [[-34.6, -5.5], [6.4, 35]]) {
    block(RUST, rect(u0, u1, 27.9, 31.9), FOOT, 6.6); block(GREEN, rect(u0 + 0.8, u1 - 0.8, 28.5, 31.2), 6.5, 6.9);
    const wall = (u, y, o) => at(u, 28 + o, y), pane = (m, a, b, c, d, o) => s.quad(m, wall(b, c, o), wall(a, c, o), wall(a, d, o), wall(b, d, o));
    pane(DARK, u0 + 1, u1 - 1, 22.6, 24.2, 0.06); pane(DARK, u0 + 2, u1 - 3, 9.6, 11, 0.06);
    for (const k of [0.14, 0.42, 0.72]) { const a = mix(u0, u1, k), b = a + 5; block(RUST, rect(a, b, 27.9, 29.4), 14.6, 19.2); s.quad(BLUE, at(b - 0.5, 29.45, 15.1), at(a + 0.5, 29.45, 15.1), at(a + 0.5, 29.45, 18.7), at(b - 0.5, 29.45, 18.7)); }
  }
  for (const u of [-39.5, 38.5]) for (const k of [0, 2.2]) block(DARK, rect(u + k, u + k + 1.6, 29, 30.8), 30.4, 32.2);
  // On the roofs: the plant room, the wall between the two terraces, steel frames over the machines, a duct, solar panels and grass.
  block(DARK, rect(-3.2, 4, 11.4, 26), 28, 31.2); block(DARK, rect(-3.2, 4, 11.4, 18.4), 31.2, 33.1); block(RUST, rect(-21, 53.5, 15.4, 16), 28, 30.1); block(RUST, rect(-21.4, -20.8, 11.2, 27.4), 28, 30.1);
  for (const [u0, u1, v0, v1] of [[-52, -37, -0.8, 9.6], [-51, -37, -16.6, -5.6], [16.4, 34.6, -0.8, 9.6], [16.4, 34.6, -16.6, -5.2], [16.4, 34.8, -32.2, -21.4]]) {
    for (let u = u0; u <= u1 + 0.1; u += (u1 - u0) / 6) { s.bar(STEEL, at(u, v0, 23.3), at(u, v1, 23.3), 0.2); for (const v of [v0, v1]) s.bar(STEEL, at(u, v, 18.9), at(u, v, 23.3), 0.18); }
    for (let v = v0; v <= v1 + 0.1; v += (v1 - v0) / 8) s.bar(STEEL, at(u0, v, 23.4), at(u1, v, 23.4), 0.14);
    block(STEEL, rect(u0 + 2, u1 - 2, v0 + 2, v1 - 2), 18.9, 21.6);
  }
  block(STEEL, rect(11.6, 15.2, -27, 9), 19.9, 22.3);
  for (const [u0, u1, v0, v1] of [[-46, 9, -1, 0.6], [-34, 9, -17.4, -15.4], [18, 42, -19.9, -18.4], [-32, 8, -33.4, -31.6], [-33, -5, -38.6, -35], [10, 42, -36, -34.6], [-14, -5, -31, -22], [-10, 0, -15, -6]]) block(SOLAR, rect(u0, u1, v0, v1), 18.7, 20.1);
  for (const [u0, u1, v0, v1, y] of [[-36, -16, -30, -22, 18.9], [-4, 8, -30, -22, 18.9], [-34, -13, -14, -6, 18.9], [-34, -6, 2, 9, 18.9], [36.5, 43, -14, -6, 18.9], [36.5, 46, 2, 9, 18.9], [7, 20, 17.5, 25.5, 28], [22, 34, 17.5, 25.5, 28], [36, 49, 17.5, 25.5, 28], [-19, -5, 17.5, 25.5, 28]]) block(GREEN, rect(u0, u1, v0, v1), y - 0.1, y + 0.25);
  return { s, at: spot(477223, 721976), building: "w179780270", name: "European Solidarity Centre", notes: `Drawn by site/scripts/art/gdansk.mjs. The plan, walls, roofs, leaning front, rear towers and terraces are measured from GUGiK's open surface model, whose walls end 19.8 m and 30.1 m above the square, and the roof plant room at 33.1 m. The windows, panels, stairs, glass bars, roof machines, solar panels, grass and colors are drawn by eye from ${COMMONS}European_Solidarity_Centre. Small sunken parts of the rear roof are left out. Design: FORT.` };
}

/** The map's own sections of a building, ready to be changed and saved again. */
function fromMap(id) {
  const scene = JSON.parse(readFileSync(`${PLACE}/scene.json`, "utf8")), { center: [LAT, LON] } = JSON.parse(readFileSync(`${PLACE}/place.json`, "utf8")), KX = 111320 * cos((LAT * PI) / 180);
  const geo = ([x, y]) => [LAT + y / 111320, LON + x / KX].map((v) => Math.round(v * 1e7) / 1e7), pairs = (l) => Array.from({ length: l.length / 2 }, (_, i) => [l[i * 2] / 2, l[i * 2 + 1] / 2]);
  const parts = scene.parts.filter((p) => p[9] === id).map(([top, base, roof, rise, turn, look, wall, roofColor, , , ...l]) => ({ ring: pairs(l), base: base / 2, top: top / 2, roof: ["flat", "pointed", "dome", "gable", "slope"][roof], rise: rise / 2, turn, look: ["auto", "glass", "bands", "none"][look], wall, roofColor }));
  const section = (p) => ({ outline: p.ring.map(geo), ...(p.base && { base: p.base }), top: p.top, ...(p.roof !== "flat" && { roof: p.roof, roofHeight: p.rise }), ...(p.roof === "slope" && { slopeToward: ((p.turn % 360) + 360) % 360 }), ...(p.roof === "gable" && p.turn && { ridge: "short" }), windows: p.look, wall: p.wall, roofColor: p.roofColor });
  /** Eight corners around a spot in the map's meters. */
  const round = (r, [x, y]) => Array.from({ length: 8 }, (_, i) => geo([x + r * cos(((i + 0.5) * PI) / 4), y + r * sin(((i + 0.5) * PI) / 4)]));
  return { parts, section, round, local: (east, north) => { const [lon, lat] = fromGrid(east, north); return [(lon - LON) * KX, (lat - LAT) * 111320]; } };
}
function save(out) {
  const { sections, ...rest } = out, head = JSON.stringify(rest, null, 2);
  mkdirSync(`${PLACE}/buildings`, { recursive: true });
  writeFileSync(`${PLACE}/buildings/${out.id}.json`, sections ? `${head.slice(0, -2)},\n  "sections": [\n${sections.map((q) => `    ${JSON.stringify(q)}`).join(",\n")}\n  ]\n}\n` : `${head}\n`);
  console.log(`${out.name}: ${sections?.length ?? 0} sections`);
}

/** The Main Town Hall. The map's sections stop at 72 m, with a short cone for its tall spire. */
function hall() {
  const id = "w60064065", { parts, section, round } = fromMap(id), GREEN = "#6f8f80", GOLD = "#c9a24a", BRICK = "#97604e";
  const shaft = parts.find((p) => p.base === 0 && p.top === 46), rest = parts.filter((p) => p !== shaft && p.base === 0);
  if (!shaft) throw new Error("The Town Hall's tower has changed on the map. Look at it again.");
  const mid = [0, 1].map((i) => shaft.ring.reduce((n, q) => n + q[i], 0) / shaft.ring.length);
  const sections = rest.map((p) => section({ ...p, wall: p.wall || BRICK, roofColor: TILES }));
  sections.push({ ...section(shaft), top: 49, windows: "none", wall: BRICK, roofColor: GREEN });
  // [foot, top, half its width], read from rings around the middle of the spire in the scan.
  for (const [base, top, r] of [[49, 53.3, 3.8], [53.3, 58.8, 3.2], [58.8, 64.4, 2.6], [64.4, 67, 2.1], [67, 70.4, 1.7], [70.4, 73.8, 1.15], [73.8, 80, 0.7]]) sections.push({ outline: round(r, mid), base, top, windows: "none", wall: GREEN, roofColor: GREEN });
  sections.push({ outline: round(0.45, mid), base: 80, top: 83.45, roof: "pointed", roofHeight: 1.5, windows: "none", wall: GOLD, roofColor: GOLD });
  for (const k of [0, 1, 2, 3]) { const a = (k * PI) / 2 + (28 * PI) / 180 + PI / 4; sections.push({ outline: round(0.9, [mid[0] + 5 * cos(a), mid[1] + 5 * sin(a)]), base: 47, top: 56.7, roof: "pointed", roofHeight: 4.5, windows: "none", wall: GREEN, roofColor: GREEN }); }
  save({ id, name: "Main Town Hall", by: BY, facts: { height: { value: 83.45, source: `${WIKI}Ratusz_Głównego_Miasta_w_Gdańsku`, checked: DAY } }, shapeSources: ["https://www.openstreetmap.org/way/60064065", LASER, AERIAL], notes: "The wings and the plan of the tower are from OpenStreetMap. The stages of the spire are read from GUGiK's open surface model, whose highest point is 81.6 m above the street. A scan often misses the last meters of a thin tip, so the top follows the published height. The gilded king on the tip is only a small gold piece, and the four small corner turrets are drawn by eye.", sections });
}

/** St. Mary's Church. The map's sections are good, but have gray walls and a purple roof, and lack the slim spires at the corners. */
function mary() {
  const id = "w46426385", { parts, section, round, local } = fromMap(id), BRICK = "#8d5140", GREEN = "#7fa394", GROUND = 6;
  if (parts.length !== 44) throw new Error("St. Mary's Church has changed on the map. Look at it again.");
  const sections = parts.map((p) => section({ ...p, wall: p.wall === "#cfc3ac" ? BRICK : p.wall, roofColor: ["#442c3d", "#9c4a3c"].includes(p.roofColor) ? TILES : p.roofColor }));
  // Each spire's middle on Poland's grid, and its tip above the sea, from the scan.
  for (const [east, north, tip] of [[477504.8, 720699.2, 67.6], [477451.2, 720694.2, 65], [477412.2, 720682.2, 65.5], [477499.2, 720668.8, 68.9], [477449.8, 720663.2, 73], [477479.8, 720656.2, 72.8]]) {
    const at = local(east, north), top = Math.round((tip - GROUND) * 10) / 10;
    sections.push({ outline: round(2, at), top: 44, windows: "none", wall: BRICK, roofColor: BRICK }, { outline: round(1.8, at), base: 44, top, roof: "pointed", roofHeight: Math.floor((top - 44) * 10) / 10, windows: "none", wall: GREEN, roofColor: GREEN });
  }
  save({ id, name: "St. Mary's Church", by: BY, shapeSources: ["https://www.openstreetmap.org/way/46426385", LASER, AERIAL], notes: "The walls, roofs and tower are OpenStreetMap's own sections, with their colors changed to brick and tile. The six slim spires stand where GUGiK's open surface model has them, with its heights. Their widths, and where the brick ends and the green metal begins, are drawn by eye. No height is given, because sources disagree on what they measure.", sections });
}

/** Buildings whose height or shape on the map disagreed with the scan. Each was checked by itself in GUGiK's 0.5 m surface model, flown between May and October 2024, against the ground around it. */
function measured() {
  const from = "Measured from GUGiK's open surface model (0.5 m, flown in 2024), above the ground around it.", way = (id) => `https://www.openstreetmap.org/way/${id.slice(1)}`;
  const fix = (id, name, height, notes, sections, source = LASER, more = []) => save({ id, name, by: BY, ...(height && { facts: { height: { value: height, source, checked: DAY2 } } }), shapeSources: [way(id), LASER, ...more], notes, sections });
  /** Turns meters along and across a building into a spot. `east` and `north` are its middle on Poland's grid, and `turn` is how far its long side is turned from east toward north. */
  const frame = (east, north, turn) => { const a = (turn * PI) / 180; return (ring) => ring.map(([u, v]) => fromGrid(east + u * cos(a) - v * sin(a), north + u * sin(a) + v * cos(a)).reverse()); };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ring = (r, u = 0, v = 0, n = 8) => Array.from({ length: n }, (_, i) => [u + r * cos(((i + 0.5) * 2 * PI) / n), v + r * sin(((i + 0.5) * 2 * PI) / n)]);

  // The map's own sections, 3 m higher, with the three tall gables that stand on the walls.
  let at = frame(477623.7, 720483.1, -22.4); const gate = fromMap("w60064091"), gable = (r) => ({ outline: at(r), base: 17, top: 27.6, roof: "gable", roofHeight: 9.6, ridge: "short", windows: "none", wall: "#b98d72", roofColor: TILES });
  fix("w60064091", "Green Gate", 27.7, `${from} The map said 0.1 m. The ridge is at 24 m, and the gables on the walls reach 27.7 m. Their width and colors are drawn by eye.`, [...gate.parts.map((p) => ({ ...gate.section(p), ...(p.top === 21 && { top: 24 }), ...(!p.wall && { wall: "#b98d72" }), ...(!p.roofColor && { roofColor: TILES }) })), gable(rect(-0.7, 0.1, -3.4, 4.8)), gable(rect(9.8, 10.6, -3.4, 4.8)), gable(rect(0.6, 9.4, 17.1, 17.9))]);

  // A steep hipped roof: a gable between two pyramids whose slopes match it.
  at = frame(477081.8, 720553.6, 36.66); const old = { windows: "none", wall: "#8d5140", roofColor: TILES };
  fix("w372264341", "Baszta Narożna", 24.4, `${from} The map said 1 m, which is only the low remains beside the tower. The eaves are at 17 m. Colors are typical for the city's brick towers.`, [{ outline: at([[5.2, 5], [-3, 3.1], [-3.9, 1.9], [-3.3, 0.2], [-6.4, -0.6], [-7.4, -3.6], [-6.4, -5.6], [-4.5, -6.4], [-1.8, -5.3], [5.2, -2.5]]), top: 1.2, ...old, roofColor: "#9a8f84" }, { outline: at(rect(5.2, 12.4, -1.8, 11.2)), top: 17, ...old }, { outline: at(rect(5.2, 12.4, 1.8, 7.6)), base: 17, top: 24.4, roof: "gable", roofHeight: 7.3, ridge: "short", ...old }, ...[[-1.8, 5.4], [4, 11.2]].map(([a, b]) => ({ outline: at(rect(5.2, 12.4, a, b)), base: 17, top: 24.4, roof: "pointed", roofHeight: 7.3, ...old }))]);

  const small = JSON.parse(readFileSync(`${PLACE}/scene.json`, "utf8")).buildings.find((b) => b[0] === "w611781301").slice(2), { center: [LAT, LON] } = JSON.parse(readFileSync(`${PLACE}/place.json`, "utf8")), KX = 111320 * cos((LAT * PI) / 180);
  fix("w611781301", "T-1866", 4, `${from} The map gives it four floors, which belong to the taller building beside it.`, [{ outline: Array.from({ length: small.length / 2 }, (_, i) => [LAT + small[i * 2 + 1] / 2 / 111320, LON + small[i * 2] / 2 / KX].map((v) => Math.round(v * 1e7) / 1e7)), top: 4, windows: "none" }]);

  at = frame(476266.3, 723168, 33.94);
  fix("w151584184", "Former Northern Shipyard offices", 31.6, `${from} The map drew one block of seven floors. It is a long bent tower on a wide low base. The tower's edge is at 28.6 m, and frames on its roof reach 31.6 m, which are left out.`, [{ outline: at(rect(-27.9, 27.9, -48.8, 49)), top: 9.6, windows: "bands" }, { outline: at(rect(-22, -2, 21, 48.5)), base: 9.6, top: 12.9, windows: "none" }, { outline: at([[-19.3, -54.6], [-4.4, -54.6], [-4.4, -12], [6, -12], [6, -6.5], [18.9, -6.5], [18.9, 54.4], [4.5, 54.4], [4.5, 7], [-19.3, 7]]), top: 28.6, windows: "bands" }]);

  at = frame(476479.6, 724787.7, 35.41);
  fix("w95389246", "Izba Administracji Skarbowej", 15.4, `${from} The map drew all of it four floors high, but only the western wing is. Its roof is at 13.5 m, and small vents reach 15.4 m, which are left out.`, [{ outline: at(rect(-29.3, 2, -10.4, 2)), top: 13.5, windows: "separate" }, { outline: at([[2, -5.8], [6.4, -5.9], [6.3, -0.4], [31, -0.8], [31.1, 10.7], [0.8, 11], [0.8, 2], [2, 2]]), top: 4.5, windows: "separate" }, { outline: at(rect(-29.2, -10.6, 2, 3.5)), top: 4, windows: "none" }]);

  at = frame(471683.8, 728203.9, -14.76);
  fix("w142169291", "Hala Widowiskowo-Sportowa AWFiS", 15.9, `${from} The map gives it one floor of 4 m. The hall's roof slopes from 8 m at the walls to 15.5 m, with low wings around it.`, [{ outline: at(rect(-25, 24.6, -42, 12)), top: 15.5, roof: "gable", roofHeight: 7.5, windows: "none" }, { outline: at(rect(-31.8, -25, -44, 12)), top: 4.3, windows: "bands" }, { outline: at([[-29.2, 12], [25.3, 12], [25.3, 17.8], [21.6, 17.8], [21.6, 23.4], [23, 23.4], [23, 30], [22, 33], [16.4, 33], [11.6, 30], [11.6, 28.6], [4.9, 28.6], [4.9, 25.5], [-9.4, 25.5], [-13.2, 24.4], [-13.2, 22.3], [-29.2, 22.3]]), top: 4.8, windows: "bands" }]);

  at = frame(480293.4, 726238.3, 22.2); const WHITE = "#e4e5e2", NAVY = "#5b7bb0", BLACK = "#2d3032", oct = (r, base, top, wall, more = {}) => ({ outline: at(ring(r, -1.8, 0)), base, top, windows: "none", wall, roofColor: BLACK, ...more });
  fix("w262213450", "Kapitanat Portu Północnego", 61, "The map drew only its two-floor offices. The tower stands in the notch of their outline, and GUGiK's 2024 surface model shows it there, about as tall as published, but too blurred to measure its parts. The control room's width follows that model. An article puts it 50 to 56 m up: https://www.trojmiasto.pl/wiadomosci/Kapitanat-Portu-Gdansk-Port-Polnocny-n161565.html. The rest of its shape and its colors are drawn by eye from the photo.", [{ outline: at([[8.2, -12.4], [8.2, 12.5], [-4.8, 12.5], [-5, 2.9], [1.5, 2.9], [1.5, -2.9], [-4.6, -2.9], [-4.8, -12.4]]), top: 7.5, windows: "separate", wall: WHITE }, { outline: at(rect(-4.7, 1.2, -2.8, 2.8)), top: 47, windows: "none", wall: NAVY, roofColor: NAVY }, oct(6.6, 45.5, 48, WHITE), oct(7.3, 48, 50.5, WHITE, { windows: "bands" }), oct(7.8, 50.5, 55.2, WHITE, { windows: "bands" }), oct(8.4, 55.2, 56, BLACK), oct(2.4, 56, 58, BLACK), oct(0.25, 58, 61, "#c9ccca")], "https://en.wikipedia.org/wiki/Gda%C5%84sk_Port_P%C3%B3%C5%82nocny_Lighthouse", ["https://commons.wikimedia.org/wiki/File:Gda%C5%84sk,_Kapitanat_Portu_-_Port_P%C3%B3%C5%82nocny_-_fotopolska.eu_(304857).jpg"]);

  at = frame(472390.3, 725967.1, 29.96);
  fix("w88488458", "Biblioteka Główna UG", 25.8, `${from} The map said 14 m. The roof is flat at 22.6 m, with three raised skylights. Its plan is a little wider at the south end than the map's, and vents up to 25.8 m are left out.`, [{ outline: at([[-25, -30], [25.4, -30], [22, 55.2], [-20.4, 55.2]]), top: 22.6, windows: "bands" }, ...[[29, 37], [13, 21], [-2.5, 5.8]].map(([a, b]) => ({ outline: at(rect(-7.8, 9, a, b)), base: 22.6, top: 24.6, windows: "none" }))]);

  at = frame(476389.4, 723917.1, 42.56);
  fix("w92119906", "Dwór Młyniska", 14.6, `${from} The map gives it one floor of 4 m. The eaves are at 9.2 m and the ridge at 13 m, with two chimneys. Two attic bays are drawn from the scan.`, [{ outline: at(rect(-6.1, 6.1, -9.4, 9.3)), top: 13, roof: "gable", roofHeight: 3.8, windows: "separate", roofColor: TILES }, { outline: at(rect(-6.1, -2.2, -2, 1.6)), top: 11.6, windows: "separate", roofColor: TILES }, ...[-2.6, 2].map((v) => ({ outline: at(rect(-0.6, 0.6, v - 0.6, v + 0.6)), base: 12, top: 14.6, windows: "none", wall: "#8d5140" }))]);

  at = frame(474371.4, 723738, -35.15);
  fix("w168136128", "Apartment tower", 0, `${from} OpenStreetMap's 55 m is right for the tower, but the map drew its low wings just as tall. They are 8.2 m.`, [{ outline: at(rect(-4.4, 13.7, 4.4, 37.2)), top: 55, windows: "separate" }, { outline: at([[-21.3, 11], [-4.4, 11], [-4.4, 24.4], [-21.3, 23.7]]), top: 8.2, windows: "bands" }, { outline: at([[-3.6, 4.4], [-3.2, -15.8], [6.7, -15.8], [6.8, -20.5], [8.3, -20.5], [8.3, -42.6], [7.1, -42.6], [7.2, -54.2], [16.6, -54], [16.5, -42.4], [14.7, -42.4], [14.7, -20.5], [15.8, -20.4], [15.7, -8.8], [14, -8.6], [14, 4.4]]), top: 8.2, windows: "bands" }]);

  at = frame(473013.6, 727109.8, 0); const plain = { windows: "none", wall: "#c9c4ba", roofColor: "#8e9290" };
  fix("w435610195", "Church bell tower", 0, `${from} OpenStreetMap's 83 m is right for the tip, but the map drew a column that tall. The shaft ends at 57.4 m, and a slim spire with a cross stands on it. Colors are typical.`, [{ outline: at(ring(3.4)), top: 57.4, ...plain }, { outline: at(ring(2.3, 0, 0.2)), base: 57.4, top: 78, roof: "pointed", roofHeight: 20.6, ...plain }, { outline: at(rect(-0.25, 0.25, -0.05, 0.45)), base: 70, top: 83, ...plain }, { outline: at(rect(-0.25, 0.25, -1.9, 2.3)), base: 80.6, top: 81.2, ...plain }]);
}

/** Published heights for the two landmarks that are 3D models. */
function heights() {
  save({ id: "r6808053", name: "Museum of the Second World War", by: BY, facts: { height: { value: 40.51, source: `${WIKI}Muzeum_II_Wojny_Światowej_w_Gdańsku`, checked: DAY } } });
  save({ id: "n463564935", name: "Westerplatte Monument", by: BY, facts: { height: { value: 25, source: `${WIKI}Pomnik_Obrońców_Wybrzeża`, checked: DAY } } });
}

const MODELS = { museum, crane, westerplatte, solidarity }, asked = process.argv.slice(2), dir = mkdtempSync(join(tmpdir(), "gdansk-"));
for (const [k, make] of Object.entries(MODELS)) {
  if (asked.length && !asked.includes(k)) continue;
  const { s, at, building, name, notes } = make(), file = join(dir, `${k}.glb`);
  writeFileSync(file, glb(s));
  console.log(`${k}: ${Math.round([...s.sets.values()].reduce((n, l) => n + l.length / 9, 0))} triangles at ${at}`);
  console.log(execFileSync("npm", ["run", "-s", "landmark", "--", PLACE, file, "--building", building, "--name", name, "--by", BY, "--at", at, "--license", "ODbL-1.0", "--source", LASER, "--notes", notes], { encoding: "utf8" }).trim());
}
for (const [k, make] of Object.entries({ hall, mary, heights, measured })) if (!asked.length || asked.includes(k)) make();

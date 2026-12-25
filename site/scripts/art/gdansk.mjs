// Landmarks of Gdańsk, drawn in code: the tower of the Museum of the Second World War, the medieval Crane (Żuraw) and the Westerplatte Monument as 3D models, and the Main Town Hall and St. Mary's Church as sections.
// Shapes and heights are measured from GUGiK's open surface model (NMPT, 0.5 m, read December 25, 2026). Plans follow OpenStreetMap. What a scan can't see, such as openings and undersides, is drawn by eye from openly licensed photos.
// Run with: node site/scripts/art/gdansk.mjs, after every `npm run new` for Gdańsk. To draw only some: node site/scripts/art/gdansk.mjs museum crane westerplatte hall mary heights
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { glb, mix, shape } from "./tools.mjs";

const { cos, sin, PI, max, min } = Math, PLACE = "places/pl/gdansk", BY = "pablo-mano", DAY = "2026-12-25";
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

/** Published heights for the two landmarks that are 3D models. */
function heights() {
  save({ id: "r6808053", name: "Museum of the Second World War", by: BY, facts: { height: { value: 40.51, source: `${WIKI}Muzeum_II_Wojny_Światowej_w_Gdańsku`, checked: DAY } } });
  save({ id: "n463564935", name: "Westerplatte Monument", by: BY, facts: { height: { value: 25, source: `${WIKI}Pomnik_Obrońców_Wybrzeża`, checked: DAY } } });
}

const MODELS = { museum, crane, westerplatte }, asked = process.argv.slice(2), dir = mkdtempSync(join(tmpdir(), "gdansk-"));
for (const [k, make] of Object.entries(MODELS)) {
  if (asked.length && !asked.includes(k)) continue;
  const { s, at, building, name, notes } = make(), file = join(dir, `${k}.glb`);
  writeFileSync(file, glb(s));
  console.log(`${k}: ${Math.round([...s.sets.values()].reduce((n, l) => n + l.length / 9, 0))} triangles at ${at}`);
  console.log(execFileSync("npm", ["run", "-s", "landmark", "--", PLACE, file, "--building", building, "--name", name, "--by", BY, "--at", at, "--license", "ODbL-1.0", "--source", LASER, "--notes", notes], { encoding: "utf8" }).trim());
}
for (const [k, make] of Object.entries({ hall, mary, heights })) if (!asked.length || asked.includes(k)) make();

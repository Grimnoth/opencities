// Landmarks of Gdańsk, drawn in code: the tower of the Museum of the Second World War, the medieval Crane (Żuraw), the Westerplatte Monument, the European Solidarity Centre and St. Mary's Church as 3D models, and the Main Town Hall as sections.
// Shapes and heights are measured from GUGiK's open surface model (NMPT, 0.5 m, read December 25, 2026). Plans follow OpenStreetMap. What a scan can't see, such as openings and undersides, is drawn by eye from openly licensed photos.
// Run with: node site/scripts/art/gdansk.mjs, after every `npm run new` for Gdańsk. To draw only some: node site/scripts/art/gdansk.mjs museum crane westerplatte solidarity mary hall heights measured
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ShapeUtils, Vector2 } from "three";
import { fromGrid } from "../../../packages/opencities/src/builder/poland.mjs";
import { crane } from "./gdansk-crane.mjs";
import { church } from "./gdansk-mary.mjs";
import { solidarity } from "./gdansk-solidarity.mjs";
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

/** The Crane. */
function zuraw() {
  return { s: crane(), at: spot(477745.674, 720772.258), building: "w96702317", name: "The Crane (Żuraw)", notes: `Drawn by site/scripts/art/gdansk-crane.mjs. The plan follows OpenStreetMap, and the ridges, eaves and outline of the roofs follow GUGiK's open surface model: 30.3 m from the street to the main ridge. The weathervanes are left out, because no source gives their height. The stages of the timber front, its boards and openings, the windows, niches and bands, and the colors after the renovation are drawn by eye from ${COMMONS}Żuraw_in_Gdańsk.` };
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

/** The European Solidarity Centre. */
function centre() {
  return { s: solidarity(), at: spot(477223, 721976), building: "w179780270", name: "European Solidarity Centre", notes: `Drawn by site/scripts/art/gdansk-solidarity.mjs. The plan, roofs, leaning front, rear towers and terraces are measured from GUGiK's open surface model, whose walls end 19.8 m and 30.1 m above the square, and the roof plant room at 33.1 m. How far the west ends lean and their undersides, which a scan can't see, are estimated. They, the plates, slits, louvers, windows, roof machines and colors are drawn by eye from ${COMMONS}European_Solidarity_Centre. Design: FORT.` };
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

/** St. Mary's Church. */
function mary() {
  const { s, east, north } = church();
  return { s, at: spot(east, north), building: "w46426385", name: "St. Mary's Church", notes: `Drawn by site/scripts/art/gdansk-mary.mjs. The plan, the crossing roofs, the tower's steps and the spires are measured from GUGiK's open surface model, with the square at 6 m above the sea. Windows, tracery, gables, niches, the clock, the turrets' details and the colors are drawn by eye from ${COMMONS}Church_of_St._Mary_in_Gdańsk. The south side of the nave is drawn like the north side, because no open photo shows it.` };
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

const MODELS = { mary, museum, crane: zuraw, westerplatte, solidarity: centre }, asked = process.argv.slice(2), dir = mkdtempSync(join(tmpdir(), "gdansk-"));
for (const [k, make] of Object.entries(MODELS)) {
  if (asked.length && !asked.includes(k)) continue;
  const { s, at, building, name, notes } = make(), file = join(dir, `${k}.glb`);
  writeFileSync(file, glb(s));
  console.log(`${k}: ${Math.round([...s.sets.values()].reduce((n, l) => n + l.length / 9, 0))} triangles at ${at}`);
  console.log(execFileSync("npm", ["run", "-s", "landmark", "--", PLACE, file, "--building", building, "--name", name, "--by", BY, "--at", at, "--license", "ODbL-1.0", "--source", LASER, "--notes", notes], { encoding: "utf8" }).trim());
}
for (const [k, make] of Object.entries({ hall, heights, measured })) if (!asked.length || asked.includes(k)) make();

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
import { george } from "./gdansk-george.mjs";
import { golden } from "./gdansk-golden.mjs";
import { church } from "./gdansk-mary.mjs";
import { MIDDLE, museum } from "./gdansk-museum.mjs";
import { solidarity } from "./gdansk-solidarity.mjs";
import { monument } from "./gdansk-westerplatte.mjs";
import { goldenHouse } from "./gdansk-golden-house.mjs";
import { artusCourt, neptune } from "./gdansk-artus.mjs";
import { prisonNeck, prisonTower, tortureHouse } from "./gdansk-prison.mjs";
import { upland } from "./gdansk-upland.mjs";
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

/** The Museum of the Second World War. */
function war() {
  const { wing, yard, roof } = JSON.parse(readFileSync(new URL("gdansk.json", import.meta.url), "utf8"));
  return { s: museum({ wing, yard, roof }), at: spot(477839 + MIDDLE[0], 721507 + MIDDLE[1]), building: "r6808053", name: "Museum of the Second World War", notes: `Drawn by site/scripts/art/gdansk-museum.mjs. The tower's faces and the wing's roof are planes fitted to GUGiK's open surface model, which puts the tip 40.3 m above the square. ${WIKI}Muzeum_II_Wojny_Światowej_w_Gdańsku gives 40.51 m. The foot and the wing follow OpenStreetMap. Panels, windows, glass bars, porch and colors are drawn by eye from ${COMMONS}Museum_of_Second_World_War_in_Gdańsk. The open trench is only a dark strip. Design: Studio Architektoniczne Kwadrat.` };
}

/** The Crane. */
function zuraw() {
  return { s: crane(), at: spot(477745.674, 720772.258), building: "w96702317", name: "The Crane (Żuraw)", notes: `Drawn by site/scripts/art/gdansk-crane.mjs. The plan follows OpenStreetMap, and the ridges, eaves and outline of the roofs follow GUGiK's open surface model: 30.3 m from the street to the main ridge. The weathervanes are left out, because no source gives their height. The stages of the timber front, its boards and openings, the windows, niches and bands, and the colors after the renovation are drawn by eye from ${COMMONS}Żuraw_in_Gdańsk.` };
}

/** The Westerplatte Monument. */
async function westerplatte() {
  return { s: await monument(), at: spot(478320 + 68.1, 727085 - 70.25), building: "n463564935", name: "Westerplatte Monument", notes: `Drawn by site/scripts/art/gdansk-westerplatte.mjs. The base, the arms and the heights follow GUGiK's open surface model, which has the top 24.9 m above its mound. ${WIKI}Pomnik_Obrońców_Wybrzeża gives 25 m. The undersides of the arms, slabs, figures, letters and colors are drawn by eye from ${COMMONS}Westerplatte_Monument. The figures are simplified, and the carvings on three sides are only a pattern. Design: Adam Haupt, Franciszek Duszeńko and Henryk Kitowski.` };
}

/** The European Solidarity Centre. */
function centre() {
  return { s: solidarity(), at: spot(477223, 721976), building: "w179780270", name: "European Solidarity Centre", notes: `Drawn by site/scripts/art/gdansk-solidarity.mjs. The plan, roofs, leaning front, rear towers and terraces are measured from GUGiK's open surface model, whose walls end 19.8 m and 30.1 m above the square, and the roof plant room at 33.1 m. How far the west ends lean and their undersides, which a scan can't see, are estimated. They, the plates, slits, louvers, windows, roof machines and colors are drawn by eye from ${COMMONS}European_Solidarity_Centre. Design: FORT.` };
}

/** The Golden Gate. */
async function goldenGate() {
  return { s: await golden(), at: spot(477128.63 + 0.14, 720676.92 + 0.34), building: "w144731963", name: "Golden Gate", notes: `Drawn by site/scripts/art/gdansk-golden.mjs. The plan follows OpenStreetMap, and the ledges, the railing at 15.3 m and the feet of the statues follow GUGiK's open surface model. Columns, windows, gilding, words and figures are drawn by eye from ${COMMONS}Golden_Gate_in_Gdańsk. The eight statues are simplified, about 2.1 m tall by the photos, and the leaves are only a pattern. The end walls and the inside of the passages are plain.` };
}

/** A spot measured along the street and across it from the Golden Gate's middle, as "lat, lon". */
const beside = (u, v, a = (-22.6 * PI) / 180) => spot(477128.63 + u * cos(a) - v * sin(a), 720676.92 + u * sin(a) + v * cos(a));

/** The mansion of the Brotherhood of St. George. */
async function mansion() {
  return { s: await george(), at: beside(-5.4, 14.3), building: "w60064083", name: "St. George's mansion", notes: `Drawn by site/scripts/art/gdansk-george.mjs. The plan follows OpenStreetMap, and the parapet at 13.9 m, the turrets, the roof and the lantern follow GUGiK's open surface model. Its highest point is 30.8 m, but a scan often misses thin figures, so St. George ends at 31.8 m by the photos. Panels, windows, brickwork and colors are drawn by eye from ${COMMONS}Mansion_of_the_Society_of_Saint_George_in_Gdańsk. The ivy is left out, and the low wing to the north is the map's.` };
}

/** Artus Court. */
async function artus() {
  const a = (-20.98 * Math.PI) / 180, [u, v] = [-1.25, -7.5]; return { s: await artusCourt(), at: spot(477481 + u * Math.cos(a) - v * Math.sin(a), 720585 + u * Math.sin(a) + v * Math.cos(a)), building: "w60064071", name: "Artus Court", notes: `Drawn by site/scripts/art/gdansk-artus.mjs. The plan follows OpenStreetMap. The roof, the railing at 21.2 m, the terrace and its steps follow GUGiK's open surface model. The front, its figures, the portal and the back gable are drawn by eye from ${COMMONS}Artus_Court_in_Gdańsk. The figures and the openwork band are simplified, and the side walls are plain.` };
}
/** Neptune's Fountain. The map has the outline of its basin, as [east, north] from its middle. */
const BASIN = [[1.85, 1.93], [1.88, 2.29], [1.78, 2.61], [1.54, 2.88], [1.23, 3.02], [0.88, 3.03], [0.55, 2.88], [0.31, 2.62], [-1.26, 3.24], [-1.93, 1.55], [-2.14, 1.64], [-2.39, 1.68], [-2.67, 1.62], [-2.86, 1.41], [-2.95, 1.12], [-2.92, 0.83], [-2.78, 0.57], [-2.57, 0.41], [-3.21, -1.07], [-1.71, -1.71], [-1.86, -2.04], [-1.82, -2.40], [-1.64, -2.71], [-1.38, -2.91], [-1.00, -3.01], [-0.65, -2.93], [-0.35, -2.72], [-0.20, -2.38], [1.25, -3.02], [1.89, -1.55], [2.19, -1.69], [2.48, -1.62], [2.73, -1.44], [2.89, -1.16], [2.92, -0.88], [2.83, -0.59], [2.56, -0.32], [3.28, 1.29]];
async function fountain() { return { s: await neptune(BASIN), at: spot(477466.37, 720550.18), building: "w240120228", name: "Neptune's Fountain", notes: `Drawn by site/scripts/art/gdansk-artus.mjs. The basin's plan follows OpenStreetMap. The open surface model was flown while the fountain was away for repair, so all heights are estimated from photos: 4.5 m to the rim of the bowl and about 7.6 m to the top of the trident. Drawn by eye from ${COMMONS}Neptune_Monument_in_Gdańsk. The sea creatures and the ironwork are simplified.` }; }

/** The Golden House, from the two ends of its front on Poland's grid. */
async function goldenhouse() {
  const [a, b] = [[477496.94, 720556.19], [477504.44, 720553.15]], h = [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2], l = Math.hypot(...h);
  return { s: await goldenHouse(h, 18.7), at: spot((a[0] + b[0]) / 2 - (h[1] / l) * 9, (a[1] + b[1]) / 2 + (h[0] / l) * 9), building: "w96744314", name: "Golden House", notes: `Drawn by site/scripts/art/gdansk-golden-house.mjs. The plan follows OpenStreetMap. The railing at 23.2 m, the ridge at 26 m, the chimney and the figure on the roof follow GUGiK's open surface model. Floors, pilasters, windows, busts, scenes, words and statues are drawn by eye from ${COMMONS}Golden_House_in_Gdańsk. The carved scenes are crowds of simple figures rather than the real stories, and the back is typical.` };
}

/** The Prison Tower, the Torture House and the walls between them. */
const PRISON = "Drawn by site/scripts/art/gdansk-prison.mjs. The plan follows OpenStreetMap, and the roofs, ridges and eaves follow GUGiK's open surface model.";
const behind = (u, v) => { const a = (-18.2 * Math.PI) / 180; return spot(477090.6 + u * Math.cos(a) - v * Math.sin(a), 720692.4 + u * Math.sin(a) + v * Math.cos(a)); };
async function tower() { return { s: prisonTower(), at: behind(-0.6, -0.4), building: "w256592643", name: "Prison Tower", notes: `${PRISON} The weathervane at the very top is estimated from photos. Arcades, plaster, windows and the lantern are drawn by eye from ${COMMONS}Gaol_Tower_in_Gdańsk. The carved plaster is a simpler pattern, and the row of arches on the west side is only partly visible in photos.` }; }
async function torture() { return { s: await tortureHouse(), at: behind(-28.4, -1.4), building: "w374156466", name: "Torture House", notes: `${PRISON} Gables, windows, the gate and the figures are drawn by eye from ${COMMONS}House_of_tortures_in_Gdańsk. All four gables share one drawing, though the real ones differ in their carvings.` }; }
async function neck() { return { s: prisonNeck(), at: behind(-14.7, -5.5), building: "w374156470", name: "Prison courtyard", notes: `${PRISON} Walls, arches and the wooden gallery are drawn by eye from ${COMMONS}House_of_tortures_in_Gdańsk. How many arches and windows there are is estimated.` }; }

/** The Upland Gate. */
async function uplandGate() {
  return { s: await upland(), at: spot(477031.55 - 0.06, 720706.55 - 0.35), building: "w39518679", name: "Upland Gate", notes: `Drawn by site/scripts/art/gdansk-upland.mjs. The plan follows OpenStreetMap, and the ledges at 8.5 and 12.3 m, the roof and the feet of the lions follow GUGiK's open surface model. Its two highest points are thin weathervanes, whose height is estimated. Stones, arms, figures, words and gilding are drawn by eye from ${COMMONS}High_Gate_in_Gdańsk. The figures and the leaf pattern of the stones are simplified, and the end walls are plain.` };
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

/** The stone terraces before the houses on Długi Targ. The map drew them as buildings three floors high. */
function terraces() {
  const way = (id) => `https://www.openstreetmap.org/way/${id.slice(1)}`, STONE = "#b9b1a1", cut = (r) => r.map(([e, n]) => fromGrid(477000 + e, 720000 + n).reverse());
  const lay = (id, name, top, rings, walls, more = "") => save({ id, name, by: BY, facts: { height: { value: top, source: LASER, checked: DAY2 } }, shapeSources: [way(id), LASER], notes: `The map drew this terrace about 8 m tall. GUGiK's open surface model (0.5 m, flown in 2024) shows its floor ${top} m above the square.${more} The low stone wall along its edge is drawn by eye from photos on Wikimedia Commons.`,
    sections: [...rings.map((r) => ({ outline: cut(r), top, windows: "none", wall: STONE, roofColor: "#a59f93" })), ...walls.map(([[a, b], [c, d], gap = 0.16]) => { const l = Math.hypot(c - a, d - b), x = (-(d - b) / l) * gap, y = ((c - a) / l) * gap; return { outline: cut([[a, b], [c, d], [c + x, d + y], [a + x, b + y]]), base: top - 0.05, top: top + 0.85, windows: "none", wall: "#c4bcab", roofColor: "#cdc5b5" }; })] });
  // Artus Court's model has its own terrace and steps, so only the two ends beside it are drawn here.
  lay("w713925939", "Terrace beside Artus Court", 1, [[[460, 571.5], [457.9, 566.4], [462.6, 564.4], [464.7, 569.3], [462.7, 570.2]], [[487.7, 560.2], [485.6, 555.9], [489.4, 554.5], [491.3, 558.6]]], [[[457.9, 566.4], [462.6, 564.4]], [[485.6, 555.9], [489.4, 554.5]]], " Its middle part belongs to the model of Artus Court.");
  lay("w713949445", "Terrace on Dlugi Targ, north side", 0.7, [[[491.3, 558.6], [489.4, 554.5], [501, 549.6], [502.6, 548.9], [504.4, 548.3], [520.9, 541.3], [522.6, 545.3], [515.8, 548.3], [508.9, 551.4], [504.2, 553.3], [496.8, 556.3]]], [[[489.4, 554.5], [496, 551.7]], [[498.4, 550.7], [510, 545.9]], [[512.6, 544.8], [520.9, 541.3]]]);
  lay("w713949444", "Terrace on Dlugi Targ, by numbers 14 to 16", 0.8, [[[514.7, 502.6], [515.5, 505.3], [535.2, 499.1], [537.2, 499.1], [535.9, 495.6]]], [[[523.5, 502.8], [515.5, 505.3]], [[534.8, 499.2], [526, 502]]]);
  lay("w713949443", "Terrace on Dlugi Targ, by numbers 17 and 18", 0.7, [[[537.2, 499.1], [535.9, 495.6], [552.2, 490], [553.5, 493.5]]], [[[544, 496.7], [537.2, 499.1]], [[553.5, 493.5], [546.5, 495.9]]]);
  lay("w713949441", "Terrace on Dlugi Targ, by number 19", 0.7, [[[552.2, 490], [553.5, 493.5], [569.6, 488], [568, 484.6]]], [[[560, 491.3], [553.5, 493.5]], [[569.6, 488], [562.8, 490.3]]]);
  lay("w713949440", "Terrace on Dlugi Targ, by numbers 20 to 23", 0.7, [[[569.6, 488], [568, 484.6], [582.7, 479.3], [583, 479.8], [580.8, 480.5], [581.1, 481.2], [578.8, 482], [579.8, 484.3], [576.3, 485.6], [576.7, 486.9], [573.8, 488], [573.8, 486.5]]], []);
}

/** Published heights for the two landmarks that are 3D models. */
function heights() {
  save({ id: "r6808053", name: "Museum of the Second World War", by: BY, facts: { height: { value: 40.51, source: `${WIKI}Muzeum_II_Wojny_Światowej_w_Gdańsku`, checked: DAY } } });
  save({ id: "n463564935", name: "Westerplatte Monument", by: BY, facts: { height: { value: 25, source: `${WIKI}Pomnik_Obrońców_Wybrzeża`, checked: DAY } } });
}

const MODELS = { mary, museum: war, crane: zuraw, westerplatte, solidarity: centre, golden: goldenGate, george: mansion, upland: uplandGate, prison: tower, torture, neck, artus, fountain, goldenhouse }, asked = process.argv.slice(2), dir = mkdtempSync(join(tmpdir(), "gdansk-"));
for (const [k, make] of Object.entries(MODELS)) {
  if (asked.length && !asked.includes(k)) continue;
  const { s, at, building, name, notes } = await make(), file = join(dir, `${k}.glb`);
  writeFileSync(file, glb(s));
  console.log(`${k}: ${Math.round([...s.sets.values()].reduce((n, l) => n + l.length / 9, 0))} triangles at ${at}`);
  console.log(execFileSync("npm", ["run", "-s", "landmark", "--", PLACE, file, "--building", building, "--name", name, "--by", BY, "--at", at, "--license", "ODbL-1.0", "--source", LASER, "--notes", notes], { encoding: "utf8" }).trim());
}
for (const [k, make] of Object.entries({ hall, heights, measured, terraces })) if (!asked.length || asked.includes(k)) make();

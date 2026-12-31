// Cologne's landmarks, drawn from published sizes, OpenStreetMap's outlines and the city's aerial photo of 2022 (Datenlizenz Deutschland Zero 2.0).
// The looks come from openly licensed photos. Run with: node site/scripts/art/cologne.mjs [name ...]
// It puts each model on the map of places/de/cologne. After the bridge, run: npm run roads, and then cologne-rails.mjs beside this file.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { checkModel, lowestOf, outlinesOf } from "../../../packages/opencities/src/check.mjs";
import { packNear } from "../../../packages/opencities/src/builder/detail.mjs";
import { readGlb } from "../../../packages/opencities/src/builder/glb.mjs";
import { addToScene, saveModel } from "../../../packages/opencities/src/builder/landmark.mjs";
import { cathedral } from "./cologne-cathedral.mjs";
import { hohenzollern, LINE } from "./cologne-hohenzollern.mjs";
import { martin } from "./cologne-martin.mjs";
import { HALL, station } from "./cologne-station.mjs";

const folder = new URL("../../../places/de/cologne/", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
const osm = (id) => `https://www.openstreetmap.org/${id[0] === "r" ? "relation" : "way"}/${id.slice(1)}`;
/** The bridge's deck in meters above the map's zero, level with the railway's banks on both sides. */
const DECK = 17.3, SPOT = [50.9414, 6.9655], TILT = -0.25;
/** A spot on the bridge's middle line, `x` meters east of its own spot. */
const on = (x, v = 4.6) => { const a = (TILT * Math.PI) / 180, [e, n] = [x * Math.cos(a) - v * Math.sin(a), x * Math.sin(a) + v * Math.cos(a)]; return [SPOT[0] + n / 111320, SPOT[1] + e / (111320 * Math.cos((SPOT[0] * Math.PI) / 180))].map((q) => Math.round(q * 1e6) / 1e6); };

/** Whether a post at a spot in meters from the middle of the station's hall stands clear of the tracks, which cologne-rails.mjs lays. */
function clear([e, n]) {
  if (!existsSync(`${folder}rails.json`)) return true;
  const { center } = read("place.json"), x = e + (HALL[1] - center[1]) * 111320 * Math.cos((center[0] * Math.PI) / 180), y = n + (HALL[0] - center[0]) * 111320;
  return read("rails.json").tracks.every(([, ...t]) => { let a = 0, b = 0; for (let i = 0; i < t.length; i += 3) { const c = a + t[i] / 10, d = b + t[i + 1] / 10, long = (c - a) ** 2 + (d - b) ** 2, u = i && long ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / long)) : 1; if (Math.hypot(x - a - (c - a) * u, y - b - (d - b) * u) < 2.4) return false; a = c; b = d; } return true; });
}

/** `turn` is how many degrees the long axis is turned counterclockwise from due east. */
const MODELS = {
  "cologne-cathedral": { draw: cathedral, turn: 1.26, name: "Cologne Cathedral", building: "w4532022", at: [50.941323, 6.958218], replaces: ["w645732604", "w416846436"],
    notes: "Drawn in code by site/scripts/art/cologne-cathedral.mjs. The heights of the towers, the crossing tower, the roof and the transept, and the lengths, are the ones the cathedral publishes. The plan is from OpenStreetMap and the city's aerial photo of 2022. The levels between those heights, the windows, buttresses, pinnacles, open stonework and all colors are estimated from openly licensed photos on Wikimedia Commons. Statues and carving are left out." },
  "great-st-martin": { draw: martin, turn: 3.1, name: "Great St. Martin", building: "w25270980", at: [50.938556, 6.961774],
    notes: "Drawn in code by site/scripts/art/cologne-martin.mjs. The plan and most levels are read from two measured drawings of the 1800s that are out of copyright, and checked against OpenStreetMap's outline. The heights of the tower and the nave are published. The windows, arches, moldings and all colors are estimated from openly licensed photos on Wikimedia Commons." },
  "cologne-central-station": { draw: (far) => station(far, clear), turn: 0, name: "Cologne Central Station", building: "w461757215", at: HALL, open: true,
    // The hall's side roofs, the viaduct, and the small shops and lifts on the platforms, which the map would draw as towers without a roof over them.
    replaces: ["w461757217", "w191250682", "w461758801", "w463029278", "w463029280", "w463030316", "w477170108", "w477170109", "w477170110", "w477170111", "w477170112", "w504625900", "w501468975", "w463029277", "w463029714", "w463031624", "w501468974"],
    notes: "Drawn in code by site/scripts/art/cologne-station.mjs. The outlines of the roofs and the viaduct are from OpenStreetMap. The hall's length of 255 m and span of 64 m are published. The height of about 24 m, the windows in the roof, the arches of the viaduct and all colors are estimated from openly licensed photos and the city's aerial photo of 2022. The pyramids over the platforms are kept simple." },
  "hohenzollern-bridge": { draw: hohenzollern, turn: TILT, name: "Hohenzollern Bridge", building: "r5460390", at: SPOT, open: true,
    road: { height: DECK, width: 42, ends: [on(LINE.west), on(LINE.east)], along: [LINE.west - 40, LINE.west, 0, LINE.east, LINE.east + 40].map((x) => [...on(x), DECK]) },
    notes: "Drawn in code by site/scripts/art/cologne-hohenzollern.mjs. The three spans are published. The piers, the three parts and the paths are from OpenStreetMap. The height of the arches is measured in an openly licensed photo, with the main span as its scale. The deck is level with the railway's banks in the state's ground heights. The bars, the love locks, the lamps and all colors are estimated from openly licensed photos. The four riders on the corners are left out." },
};

/** The light shape as a model file keeps it, in whole decimeters. The far drawing is already simple, so nothing is taken away. */
function light(soup) {
  const at = new Map(), corners = [], groups = new Map();
  for (let t = 0; t < soup.kind.length; t++) {
    const three = [0, 1, 2].map((k) => { const p = soup.position.slice(t * 9 + k * 3, t * 9 + k * 3 + 3), q = [p[0] * 10, p[1] * 10, -p[2] * 10].map(Math.round), key = q.join(); if (!at.has(key)) { at.set(key, corners.length); corners.push(q); } return at.get(key); });
    if (new Set(three).size < 3) continue;
    const color = `#${soup.color[t * 3].toString(16).padStart(6, "0")}`, key = `${color} ${soup.lamp.has(color) ? "lit" : "plain"}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(...three);
  }
  return { corners: corners.flatMap((c, i) => (i ? c.map((v, j) => v - corners[i - 1][j]) : c)), faces: [...groups].map(([k, f]) => [...k.split(" "), ...f]) };
}

const names = process.argv.slice(2);
for (const [id, { draw, turn, ...about }] of Object.entries(MODELS)) {
  if (names.length && !names.includes(id)) continue;
  const [near, far] = [false, true].map((q) => { const g = draw(q); g.turn(turn); return g; }), [full, plain] = await Promise.all([near, far].map((g) => readGlb(g.save())));
  plain.soup.lamp = new Set([...(far.s ?? far).sets.keys()].filter((m) => m.startsWith("lamp ")).map((m) => m.split(" ")[1]));
  const place = read("place.json"), scene = read("scene.json"), facts = read("facts.json"), outlines = outlinesOf(scene), source = osm(about.building);
  if (!outlines.has(about.building)) outlines.set(about.building, []);
  const model = { id, name: about.name, building: about.building, by: "trxphxle", at: about.at, source, license: "ODbL-1.0", near: true, replaces: about.replaces ?? [], ...(about.open && { open: true }), ...(about.road && { road: about.road }), notes: about.notes, ...light(plain.soup) };
  const bad = checkModel(model, `${id}.json`, { center: place.center, reach: scene.reach, outlines, low: lowestOf(scene.hills) });
  if (bad.length) throw new Error(`${id}: ${bad.join("\n")} (${Math.round(JSON.stringify(model).length / 1024)} KB)`);
  // Thin open stonework and steel would fall apart when it is simplified for a phone, so phones get the far drawing with shading.
  const big = await packNear(full.soup, full), small = await packNear(plain.soup, plain);
  for (const f of ["models", "near"]) mkdirSync(folder + f, { recursive: true });
  writeFileSync(`${folder}near/${id}.bin`, big.full);
  writeFileSync(`${folder}near/${id}-small.bin`, small.full);
  saveModel(folder, model);
  writeFileSync(`${folder}scene.json`, JSON.stringify(addToScene(scene, model, place.center)));
  facts[about.building] = { ...facts[about.building], name: about.name };
  writeFileSync(`${folder}facts.json`, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
  if (!place.sources.some((q) => source.startsWith(q.url))) { place.sources.push({ name: "OpenStreetMap contributors", license: "ODbL-1.0", url: source, used: `Plan of ${about.name}` }); writeFileSync(`${folder}place.json`, `${JSON.stringify(place, null, 2)}\n`); }
  console.log(`${about.name}: ${big.faces.toLocaleString("en")} triangles and ${Math.round(big.full.length / 1024)} KB up close, ${small.faces.toLocaleString("en")} and ${Math.round(small.full.length / 1024)} KB on a phone, ${plain.soup.kind.length.toLocaleString("en")} and ${Math.round(JSON.stringify(model).length / 1024)} KB from far away.`);
}

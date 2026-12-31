import { readdirSync } from "node:fs";
import { area, boxOf, inside, METERS, middle, project, simplify, tidy } from "../geo.mjs";
import { getJson, RECENT } from "../net.mjs";
import { speciesShape } from "../plants.mjs";
import { unmapped } from "../rio.mjs";
import { LEVEL, rowOf, solemn, STONE } from "../sections.mjs";
import { floorsAround, metersOf, SPAIN_FLOORS, spainFloors } from "../spain-floors.mjs";
import { SPAIN, spainGround } from "../spain.mjs";
import { distance, readGrid } from "../pnoa.mjs";
import { EMPTY, readTiles } from "../pnoa-laz.mjs";

/** Outlines that are left out, as [latitude, longitude, meters around]. The survey took three open tanks at two sewage works for houses, and a block in a pool of the aquarium. */
const LEFT_OUT = [
  [39.453959, -0.414197, 40], [39.431609, -0.345357, 25], [39.431093, -0.343922, 25], [39.452472, -0.347003, 5],
];
export const stays = ({ ring }) => { const n = ring.length, x = ring.reduce((s, q) => s + q[0], 0) / n, y = ring.reduce((s, q) => s + q[1], 0) / n, k = Math.cos((y * Math.PI) / 180); return !LEFT_OUT.some(([lat, lon, m]) => Math.hypot((x - lon) * k, y - lat) * METERS < m); };

/** The colors of roofs in the city's `style.json`. */
const ROOFS = ["#b0755d", "#a86f5a", "#b99480", "#a9a39a", "#bd8a70"];
const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** Published heights of towers whose sections give only floors, in meters. The usual 3.4 m a floor made the first 8 m too tall and the next two 8 m too low. */
const TOWERS = {
  298794518: 115, // Torre de Francia: https://www.skyscrapercenter.com/building/torre-de-francia/4857
  23761819: 117, // Meliá, once the Hilton: https://www.skyscrapercenter.com/city/valencia/buildings
  1016221146: 114, // Torre Ikon: https://es.wikipedia.org/wiki/Anexo:Edificios_m%C3%A1s_altos_de_Valencia
  626283125: 90, 178089476: 90, // Torres Llaves de Oro, same page
};
/** Gives the sections of towers heights that end at the known top, each by its share of the floors. The top is a published one, or else the height that the map gives for the whole building, unless that is more than a quarter off what the floors say. */
export function stretch(buildings, sections) {
  const parts = sections.filter((q) => q.tags?.["building:levels"] || q.tags?.height).map((q) => [q, lineOf(q)]).filter(([, l]) => l.length > 3).map(([q, l]) => [q, middle(l)]);
  for (const b of buildings) {
    const known = b.type === "way" ? TOWERS[b.id] : undefined, top = known ?? parseFloat(b.tags?.height), line = top >= 15 ? lineOf(b) : [];
    if (line.length < 4) continue;
    const xs = line.map((q) => q[0]), ys = line.map((q) => q[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const within = parts.filter(([, [x, y]]) => x > x0 && x < x1 && y > y0 && y < y1 && inside([x, y], line)).map(([q]) => q), mine = within.filter((q) => Number(q.tags["building:levels"]) > 0 && !q.tags.height), most = Math.max(...mine.map((q) => Number(q.tags["building:levels"])));
    if (!mine.length || (!known && (within.some((q) => q.tags.height) || Math.abs(top / (most * LEVEL) - 1) > 0.25))) continue;
    for (const q of mine) q.tags = { ...q.tags, height: ((Number(q.tags["building:levels"]) / most) * top).toFixed(1) };
  }
}

/** The map draws only the low base of Blasco Ibáñez Garden as sections, so its whole site stood 75 m tall. The tower is the rest of the site: along the inner edge of that base, and back by the corner of the site across from it. */
export function gardenTower(buildings, sections) {
  const site = buildings.find((b) => b.type === "way" && b.id === 391550332)?.geometry, base = sections.find((q) => q.id === 1280061887)?.geometry, same = (a) => (b) => a.lat === b.lat && a.lon === b.lon;
  const shared = base?.map((c, i) => (site?.some(same(c)) ? i : -1)).filter((i) => i >= 0) ?? [], ring = site?.slice(1) ?? [];
  // The inner edge is the longest stretch of the base between two corners of the site. Nothing is added if the map has changed since.
  const at = shared.reduce((most, _, i) => (shared[i + 1] - shared[i] > shared[most + 1] - shared[most] ? i : most), 0), edge = base?.slice(shared[at], shared[at + 1] + 1) ?? [], ends = [edge[0], edge.at(-1)];
  const far = edge.length > 5 && ring.find((c, i) => { const next = [ring.at(i - 1), ring[(i + 1) % ring.length]]; return !base.some(same(c)) && ends.every((e) => next.some(same(e))); });
  if (!far) return [];
  return [{ type: "way", id: -391550332, tags: { "building:part": "yes", "building:levels": "21" }, geometry: [...edge, far, edge[0]] }];
}

const KX = METERS * Math.cos((39.464 * Math.PI) / 180);
const spotOf = (line, floors) => { const [x, y] = middle(line); return { x: x * KX, y: y * METERS, size: metersOf(line), floors }; };
/** The middle count of floors of the nine known buildings closest in place and size. Hiding the known floors of 4,000 buildings here, it missed by 1.5 floors on average for wide buildings and 0.9 for small ones. The usual height for a size missed by 2.5 and 1.6. */
let around = () => null;

/** Kinds that are low wherever they stand. */
const LOW = { greenhouse: 1, roof: 1, carport: 1, shed: 1, service: 1, hut: 1, kiosk: 1, industrial: 2, warehouse: 2, farm_auxiliary: 1 };
/** Most wide buildings with known floors here are tall flats, so an unknown hall or school came out 24 m tall. Where the buildings around it say otherwise, they are followed. It stays an estimate and shows no height. */
function typicalRoof({ t, n, size, ring, how, height }, projection) {
  if (how || solemn(t) || t["roof:shape"] || t.min_height || t["building:min_level"]) return;
  const [x, y] = middle(ring), { lat, lon } = projection.from([x, y]), floors = LOW[t.building] ?? around(lon * KX, lat * METERS, size) ?? 2, up = Math.min(27, floors * LEVEL + 0.6);
  if (Math.abs(up - height) < 3) return;
  const row = rowOf(t, ring, up);
  // Without a color of its own the row would be dropped, and with it the height.
  row[7] ||= ROOFS[n % ROOFS.length];
  return row;
}

/** OpenStreetMap lacks about one building in eight here, mostly in the garden villages and the port. The national survey has them, many with their floors. */
async function roofs(buildings, box, { drawn, say }) {
  // The stairs on top of w789942327 say 29 floors, while the rest of it ends at 18, as its whole twin does.
  for (const q of drawn) if (q.id === 949323935 && q.tags["building:levels"] === "29") q.tags = { ...q.tags, "building:levels": "19" };
  // The map draws the towers of Sky Homes as sections and leaves most of the low base between them undrawn, so the whole site stood 75 m tall. This is that base.
  const site = buildings.find((b) => b.type === "relation" && b.id === 17297170), edge = site?.members.find((m) => m.role === "outer")?.geometry;
  if (edge) drawn.push({ type: "way", id: -17297170, tags: { "building:part": "yes", "building:levels": "1" }, geometry: edge });
  drawn.push(...gardenTower(buildings, drawn));
  // The tower of Santa Caterina is drawn as slim sections without a color, so it came out as red as a block of flats.
  const church = lineOf(buildings.find((b) => b.type === "way" && b.id === 135638445) ?? {});
  if (church.length > 3) for (const q of drawn) { const l = lineOf(q); if (l.length > 3 && inside(middle(l), church)) q.tags = { "building:colour": STONE, ...q.tags }; }
  stretch(buildings, drawn);
  const lines = buildings.map((b) => [lineOf(b), Number(b.tags?.["building:levels"])]).filter(([l]) => l.length > 3), pieces = unmapped(await spainFloors(box, say), lines.map(([l]) => l));
  around = floorsAround([...lines, ...pieces.map((q) => [q.ring, q.floors])].filter(([, f]) => f > 0).map(([l, f]) => spotOf(l, f)));
  // Huts in the fields without a count of floors would stand two floors tall.
  return { added: 0, houses: pieces.filter((q) => q.floors || metersOf(q.ring) >= 60).filter(stays) };
}

// Only name trees already on the map. The inventory includes stumps and empty pits.
// Keep them as unnamed points so a nearby tree cannot lend its species to one.
const survey = {
  source: { name: "Ajuntament de València, Arbratge", license: "CC BY 4.0", url: "https://opendata.vlci.valencia.es/es/dataset/arbratge-arbolado", used: "Tree shapes in Benimaclet from the species in the municipal inventory" },
  async read() {
    const url = "https://geoportal.valencia.es/server/rest/services/OPENDATA/MedioAmbiente/MapServer/151/query";
    const list = [];
    let last = 0;
    for (;;) {
      const query = new URLSearchParams({ where: "barrio='141 - BENIMACLET'", outFields: "objectid,nom_botanico,estado_gral", outSR: "4326", orderByFields: "objectid", resultRecordCount: "2000", resultOffset: String(list.length), f: "geojson" });
      const page = await getJson(url + "?" + query, { maxAge: RECENT });
      if (!page.features?.length) throw new Error("Missing page of Benimaclet's tree inventory");
      for (const { properties: t, geometry } of page.features) {
        const [lon, lat] = geometry?.coordinates ?? [];
        if (!(t.objectid > last) || !Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error("Invalid or repeated tree in Benimaclet");
        last = t.objectid;
        const live = ["Bueno", "Regular", "Malo"].includes(t.estado_gral);
        // Heights are bands. With no measured height, the survey matcher requires a mutual nearest pair within 3 m.
        list.push({ lat, lon, shape: live ? speciesShape(t.nom_botanico) : 0 });
      }
      if (!page.exceededTransferLimit && !page.properties?.exceededTransferLimit) return list;
    }
  },
};

// Valencia, flat land by the sea. `hilly` keeps the old bed of the Turia, a park some meters below the streets.
export default {
  box: [39.39, -0.45, 39.487, -0.28], ground: spainGround, groundSource: SPAIN, hilly: true, calm: true, roofs, typicalRoof, survey,
  // May 21, 2026, in full leaf and without a cloud.
  greenery: { day: "S2A_MSIL2A_20260521T104651_R051_T30SYJ_20260521T192218", cover: "ESA_WorldCover_10m_2021_v200_N39W003", dry: true, source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
  source: SPAIN_FLOORS,
};

// The 2023 flight uses one-kilometre tiles in ETRS89 / UTM zone 30N.
// Filenames give the northwest corner. Elevations are metres above sea level.
export async function readValenciaTiles(directory) {
  const files = [];
  for (const name of readdirSync(directory).sort()) {
    const match = /^PNOA_2023_VAL_(\d{3})-(\d{4})_H30_NPC02\.laz$/.exec(name);
    if (match) files.push({ name, west: Number(match[1]) * 1000, north: Number(match[2]) * 1000 });
  }
  if (!files.length) throw new Error("No 2023 Valencia NPC02 tiles");
  return readTiles(directory, files, { minElevation: -20, maxElevation: 200 });
}

function quantile(a, p) {
  return a[Math.floor((a.length - 1) * p)];
}

/** For plain roofs use the median interior roof elevation less the median
 * nearby ground elevation. Require a consistent street and one main roof. */
export function localHeight(cell, ring) {
  const [a, b, c, d] = boxOf(ring);
  if (!cell(Math.floor((a + c) / 2), Math.floor((b + d) / 2))) return null;
  const roof = [], ground = [];
  let interior = 0;
  for (let x = Math.floor(a) - 12; x < c + 12; x++) for (let y = Math.floor(b) - 12; y < d + 12; y++) {
    const q = [x + 0.5, y + 0.5], within = inside(q, ring);
    let dist = Infinity;
    for (let k = 0; k < ring.length; k++) dist = Math.min(dist, distance(q, ring[k], ring.at(k - 1)));
    if (within ? dist < 1 : dist > 12) continue;
    if (within) interior++;
    const sample = cell(x, y);
    if (!sample) continue;
    if (within && sample[0] !== EMPTY) roof.push(sample[0]);
    if (!within && sample[1] !== EMPTY) ground.push(sample[1]);
  }
  if (roof.length < 12 || roof.length < 0.7 * interior || ground.length < 15) return null;
  roof.sort((x, y) => x - y);
  ground.sort((x, y) => x - y);
  if (quantile(roof, 0.9) - quantile(roof, 0.1) > 30 || quantile(ground, 0.9) - quantile(ground, 0.1) > 15) return null;
  const h = (quantile(roof, 0.5) - quantile(ground, 0.5)) / 10;
  return h >= 3 && h <= 60 ? Math.round(h * 2) / 2 : null;
}

/** A typical roof height in metres, or null for sparse, stepped or missing roofs. Ring in the grid's projected CRS. */
export function roofHeight({ rows, west, north, step }, ring) {
  const [x0, y0, x1, y1] = boxOf(ring), samples = [];
  let cells = 0;
  for (let j = Math.floor((north - y1) / step); j <= Math.floor((north - y0) / step); j++) {
    for (let i = Math.floor((x0 - west) / step); i <= Math.floor((x1 - west) / step); i++) {
      const p = [west + (i + 0.5) * step, north - (j + 0.5) * step];
      if (!inside(p, ring) || ring.some((q, k) => distance(p, q, ring.at(k - 1)) < step / 2)) continue;
      cells++;
      const h = rows[j]?.[i];
      if (h > 0) samples.push(h);
    }
  }
  if (samples.length < 8 || samples.length < 0.85 * cells) return null;
  samples.sort((a, b) => a - b);
  const at = (p) => samples[Math.floor((samples.length - 1) * p)];
  if (at(0.9) - at(0.1) > 3) return null;
  const h = at(0.5);
  return h >= 3 && h <= 45 ? Math.round(h * 2) / 2 : null;
}

/** Allow large changes only when both flights put the roof within 2 m
 * of the same height. A building's construction year is a lower bound. */
export function chooseRoof(before, older, recent, start) {
  const year = start ? Number(/^([0-9]{4})(?:-|$)/.exec(start)?.[1]) : 0;
  if (!(year < 2023)) return null;
  if (year >= 2009) older = null;
  const height = recent ?? older;
  if (!height || (before !== null && Math.abs(height - before) > 12 && !(recent && older && Math.abs(recent - older) <= 2))) return null;
  return { height, survey: recent ? 2023 : 2009 };
}

/** Apply the two surveys only to plain, untagged roofs on the original scene. */
export async function measureRoofs(place, scene, facts, extract, asc, directory) {
  const { default: proj4 } = await import("proj4");
  const { readExtract } = await import("../extract.mjs");
  const cell = await readValenciaTiles(directory), p = project(place.center);
  const grid = await readGrid(asc), utm = proj4("EPSG:4326", "+proj=utm +zone=30 +ellps=GRS80 +units=m +no_defs");
  const [ways] = readExtract(extract, [['way["building"]']], [39.42, -0.42, 39.51, -0.31]);
  const map = new Map(ways.map((w) => ["w" + w.id, w]));
  const seen = new Set(), multiple = new Set();
  for (const id of [...scene.buildings.map((b) => b[0]), ...scene.parts.map((b) => b[9])]) {
    if (seen.has(id)) multiple.add(id);
    seen.add(id);
  }

  // Catastro covers at least 80% of these outlines with a single count of
  // floors. Its implied height differs by over 4 m and the two flights do
  // not confirm one another within 2 m. Keep the existing drawing for now.
  const review = new Set([493771518, 495257682, 495706864, 498882828, 502935262, 692509761, 807759850, 809977111, 810033238, 810285709, 1258371257, 1329988439, 1461428024, 1465668931, 1530188269]);
  const changes = [], checks = [], differences = [];
  function measure(row, key, top, start) {
    const id = row[key], way = map.get(id);
    if (!way || multiple.has(id) || way.geometry.some((q) => !q)) return;
    const t = way.tags;
    if (t.height || t.min_height || t["building:min_level"] || t["building:part"] || t["roof:height"] || t["roof:levels"] || t["roof:shape"] || t.construction || t.demolished || t.historic) return;
    if (!/^(yes|apartments|house|residential|detached|terrace|commercial|retail|office|warehouse|industrial|school)$/.test(t.building)) return;
    // Only a whole, plain outline identical to the one in this extract.
    const ring = tidy(simplify(way.geometry.slice(0, -1).map(p.to), 0.7));
    if (!ring || area(ring) > 3000 || JSON.stringify(ring.flat()) !== JSON.stringify(row.slice(start))) return;
    const outline = way.geometry.slice(0, -1).map(({ lon, lat }) => utm.forward([lon, lat]));
    const older = roofHeight(grid, outline), recent = localHeight(cell, outline);
    if (recent && older && !t.start_date) differences.push(Math.abs(recent - older));
    if (t["building:levels"]) {
      const n = Number(t["building:levels"]), height = chooseRoof(null, older, recent, t.start_date)?.height;
      if (height && n > 0 && n <= 40) checks.push(Math.abs(height - (3.4 * n + 0.6)));
      return;
    }
    if (facts[id]?.height || review.has(way.id)) return;
    const before = row[top] / 2, result = chooseRoof(before, older, recent, t.start_date);
    if (!result) return;
    changes.push({ id, before, ...result });
    row[top] = result.height * 2;
  }

  for (const row of scene.buildings) measure(row, 0, 1, 2);
  for (const row of scene.parts) if (!row[1] && !row[2] && !row[3]) measure(row, 9, 0, 10);
  return { changes, checks, differences };
}

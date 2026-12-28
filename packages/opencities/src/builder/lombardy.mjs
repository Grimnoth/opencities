// Buildings, roofs and ground heights from the topographic database (DBGT 2.0) of Italy's Lombardy region, under CC BY 4.0.
// The region joins the surveys of its towns into one, and anyone may ask its map server for a box. A volume has a flat top, as in Lazio's survey.
import { inside, middle } from "./geo.mjs";
import { groundOf } from "./lazio.mjs";
import { getBytes } from "./net.mjs";
import { doubtful, filesIn } from "./poland.mjs";

export const DBGT = { name: "Regione Lombardia, Database Geo-Topografico (DBGT 2.0), edited by OpenCities", license: "CC BY 4.0", url: "https://geodati.gov.it/resource/id/r_lombar:0092b7ba-c697-433b-b5f2-9f9d9b8694e3" };
const SERVER = "https://www.cartografia.servizirl.it/arcgis5/rest/services/BaseMap";
/** The layers that are read, each with the fields it needs. Heights on roofs (0302) and water (02) aren't ground. */
const VOLUMES = { layer: "DBGT_Tema0201_Edificato/MapServer/0", fields: "OBJECTID,UN_VOL_AV,UN_VOL_QE,UN_VOL_EX,UN_VOL_POR,CEDIUV,COD_CONS" };
const COVERS = { layer: "DBGT_Tema0201_Edificato/MapServer/12", fields: "OBJECTID,ELE_CP_TY" };
// Every third spot is one for each 25 m or so, closer than the ground of the map.
const SPOTS = { layer: "DBGT_Strato05_Orografia/MapServer/32", fields: "OBJECTID,PT_QUO_Q", where: "PT_QUO_SED IN ('01','0101','0301') AND MOD(OBJECTID,3)=0" };

/** Everything in one square of [west, south, east, north] degrees. The server sends at most 2,000 at once, so a fuller square is asked for in quarters. */
async function square({ layer, fields, where = "1=1" }, [w, s, e, n], ask) {
  const url = `${SERVER}/${layer}/query?${new URLSearchParams({ f: "json", where, geometry: [w, s, e, n].map((v) => v.toFixed(6)).join(","), geometryType: "esriGeometryEnvelope", inSR: "4326", outSR: "4326", spatialRel: "esriSpatialRelIntersects", outFields: fields, geometryPrecision: "7" })}`;
  const got = JSON.parse((await ask(url)).toString("utf8"));
  if (!got.exceededTransferLimit) return got.features;
  const x = (w + e) / 2, y = (s + n) / 2;
  return (await Promise.all([[w, s, x, y], [x, s, e, y], [w, y, x, n], [x, y, e, n]].map((q) => square({ layer, fields, where }, q, ask)))).flat();
}
/** The server reports its failures inside a normal answer, and those are never kept. */
const whole = (b) => b.length > 20 && !b.subarray(0, 200).toString().includes('"error"');
/** Everything of a layer in a box of [south, west, north, east], each once. It asks for four squares at a time. */
export async function layerIn(layer, [south, west, north, east], ask = (url) => getBytes(url, { whole, timeout: 90_000 })) {
  const STEP = 0.01, waiting = [], seen = new Map();
  let busy = 0;
  // Four questions at once, whichever square they belong to.
  const polite = async (url) => { if (busy >= 4) await new Promise((go) => waiting.push(go)); else busy++; try { return await ask(url); } finally { const next = waiting.shift(); if (next) next(); else busy--; } };
  const jobs = [];
  for (let j = Math.floor(south / STEP); j * STEP < north; j++) for (let i = Math.floor(west / STEP); i * STEP < east; i++) jobs.push(square(layer, [i * STEP, j * STEP, (i + 1) * STEP, (j + 1) * STEP], polite));
  for (const list of await Promise.all(jobs)) for (const f of list) seen.set(f.attributes.OBJECTID, f);
  return [...seen.values()];
}

/** The outlines in one shape, each with its courtyards. The server draws outlines clockwise and courtyards the other way, and one shape can hold several. */
export function partsOf(rings) {
  const open = rings.map((r) => r.slice(0, -1)).filter((r) => r.length > 2), turn = (r) => r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + (x - r[0][0]) * (v - r[0][1]) - (u - r[0][0]) * (y - r[0][1]); }, 0);
  const outer = open.filter((r) => turn(r) < 0).map((ring) => ({ ring, holes: [] }));
  for (const h of open.filter((r) => turn(r) > 0)) (outer.length === 1 ? outer[0] : outer.find((o) => inside(h[0], o.ring)))?.holes.push(h);
  return outer;
}

const UNDERGROUND = "08", ON_THE_GROUND = "01";
/** Every volume of a building: how high its top is above the ground, its outline and courtyards, and which building it belongs to. A volume over a passage or a portico gives only its own height, so its top is counted from the ground under its neighbors. */
export function volumesOf(features) {
  const all = features.map(({ attributes: a, geometry }) => ({ own: a.UN_VOL_AV, top: a.UN_VOL_EX === "01" && a.UN_VOL_QE > 0 ? a.UN_VOL_QE : null, kind: a.UN_VOL_POR, home: a.CEDIUV?.trim() ? `${a.COD_CONS} ${a.CEDIUV.trim()}` : 0, rings: geometry?.rings ?? [] })).filter((q) => q.kind !== UNDERGROUND && q.own > 0);
  const feet = new Map();
  for (const q of all) if (q.home && q.top && q.kind === ON_THE_GROUND) (feet.get(q.home) ?? feet.set(q.home, []).get(q.home)).push(q.top - q.own);
  for (const [home, list] of feet) feet.set(home, list.sort((a, b) => a - b)[list.length >> 1]);
  return all.flatMap(({ own, top, kind, home, rings }) => {
    const foot = feet.get(home), m = kind !== ON_THE_GROUND && top && foot !== undefined ? Math.max(own, top - foot) : own;
    return m >= 2 && m <= 260 ? partsOf(rings).map((q) => ({ m: Math.round(m * 10) / 10, ...q, home })) : [];
  });
}

const PITCHED = "01", KY = 111320;
/** Says how much of an outline lies under sloping roofs, from 0 to 1, or null where the survey has too few roofs to tell. */
export function slopesOf(features) {
  const CELL = 0.0005, grid = new Map(), cells = ([a, b, c, d], on) => { for (let i = Math.floor(a / CELL); i <= Math.floor(c / CELL); i++) for (let j = Math.floor(b / CELL); j <= Math.floor(d / CELL); j++) on(i * 1e6 + j); };
  const boxOf = (r) => { const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
  for (const { attributes, geometry } of features) for (const { ring, holes } of partsOf(geometry?.rings ?? [])) { const q = { ring, holes, slopes: attributes.ELE_CP_TY === PITCHED, box: boxOf(ring) }; cells(q.box, (k) => (grid.get(k) ?? grid.set(k, []).get(k)).push(q)); }
  return (line) => {
    const box = boxOf(line), near = new Set();
    cells(box, (k) => { for (const q of grid.get(k) ?? []) if (q.box[0] <= box[2] && q.box[2] >= box[0] && q.box[1] <= box[3] && q.box[3] >= box[1]) near.add(q); });
    let all = 0, found = 0, slopes = 0;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
      const p = [box[0] + ((i + 0.5) / 8) * (box[2] - box[0]), box[1] + ((j + 0.5) / 8) * (box[3] - box[1])];
      if (!inside(p, line)) continue;
      all++;
      const over = [...near].filter((q) => p[0] >= q.box[0] && p[0] <= q.box[2] && p[1] >= q.box[1] && p[1] <= q.box[3] && inside(p, q.ring) && !q.holes.some((h) => inside(p, h)));
      if (over.length) { found++; if (over.some((q) => q.slopes)) slopes++; }
    }
    return found && found >= all / 2 ? slopes / found : null;
  };
}

const isChurch = (tags) => /^(church|chapel|basilica|cathedral)$/.test(tags?.building ?? "") || tags?.amenity === "place_of_worship";
const HALL = /^(industrial|warehouse|hangar|retail|supermarket|commercial|train_station|transportation|sports_centre|sports_hall|parking|garages?)$/;
const sizeOf = (line) => { const kx = KY * Math.cos((line[0][1] * Math.PI) / 180); return Math.abs(line.reduce((s, [x, y], i) => { const [u, v] = line[(i + 1) % line.length]; return s + (x - line[0][0]) * kx * (v - line[0][1]) - (u - line[0][0]) * kx * (y - line[0][1]); }, 0) * KY) / 2; };
/** What the region's height means for the roof. It stops at the gutter, so where the survey saw slopes a typical tiled roof goes on top. The survey doesn't say what a roof is made of, so wide halls, whose slopes are mostly metal or cement, stay flat. */
export function roofOn(tags, line, m, slopes) {
  const church = isChurch(tags), hall = !church && (HALL.test(tags?.building ?? "") || sizeOf(line) > 4000);
  return { eaves: m, roof: (slopes ?? (church ? 1 : 0)) >= 0.5 && !hall ? "tile" : "flat", wall: null, year: null, ...(church && { church }) };
}

/** What a city's entry needs to read its buildings. The roofs are kept beside the volumes, because both come from one box. */
export function lombardBuildings() {
  let slopes = () => null;
  return {
    async outlines(box, say = () => {}) {
      say("Reading buildings and roofs from the Lombardy region's own map...");
      const [volumes, covers] = await Promise.all([layerIn(VOLUMES, box), layerIn(COVERS, box)]);
      slopes = slopesOf(covers);
      return volumesOf(volumes);
    },
    roof: (tags, line, m) => roofOn(tags, line, m, slopes(line)),
  };
}

/** The bare ground of a box, from the region's spot heights on open ground, roads and the foot of buildings. */
export async function lombardGround(box, say = () => {}) {
  say("Reading ground heights from the Lombardy region's own map...");
  const more = 0.006, spots = (await layerIn(SPOTS, [box[0] - more, box[1] - more, box[2] + more, box[3] + more])).filter((f) => f.attributes.PT_QUO_Q > 0 && f.geometry).map((f) => [f.geometry.x, f.geometry.y, f.attributes.PT_QUO_Q]);
  return spots.length ? groundOf(spots) : null;
}

/** Palaces have far taller floors than homes, so their floors never count against the region's height. Milan was flown over in the spring of 2020. */
export const newerThan = (year) => (tags, m) => tags?.building !== "palace" && doubtful(tags, m, year);

/** The first file with this ending in a zip from an open data portal that runs CKAN, found by the name of its dataset, because the file's address changes with each edition. */
export async function fileFrom(portal, dataset, ending) {
  const { result } = JSON.parse((await getBytes(`${portal}/api/3/action/package_show?id=${dataset}`)).toString("utf8")), file = result.resources.find((r) => r.format?.toLowerCase() === ending);
  if (!file) throw new Error(`${dataset} has no ${ending} file`);
  const found = filesIn(await getBytes(file.url)).find((f) => f.name.endsWith(`.${ending}`));
  if (!found) throw new Error(`The ${ending} file of ${dataset} is empty`);
  return found.read().toString("utf8");
}

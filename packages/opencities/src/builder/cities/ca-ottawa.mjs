import { above, canada, HRDEM } from "../canada.mjs";
import { METERS } from "../geo.mjs";
import { remeasured, trusted, withoutTrees } from "../lidarbc.mjs";
import { getJson } from "../net.mjs";
import { shapeOf } from "../plants.mjs";
import { CONE, ROUND, USUAL } from "../../engine/tree-shapes.mjs";

// Ottawa, and Gatineau across the river. The national mosaic uses the City's survey of May 2020 on the Ottawa side and Quebec's of November 2020 on the other, and sees everything on this map. Parliament Hill stands about 40 m above the river, so the ground heights are kept.
// `moved` was measured on the walls of 5,245 buildings spread over the map. By neighborhood it runs from 0.75 m west to 0.25 m east and from 0.25 to 1.3 m north.
const BOX = [45.36, -75.8, 45.48, -75.6], DRAWN = [45.385, -75.751, 45.459, -75.645], MOVED = [-0.17, 0.67], scan = canada({ moved: MOVED });
// One in eight of the trees on the City's list here is a spruce, a pine or another conifer, so a treetop that nobody named gets a cone that often. Which ones is a guess.
const roll = (n) => { const x = Math.sin((n % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };

const TREES = "https://maps.ottawa.ca/arcgis/rest/services/Forestry/MapServer/0/query";
/** The City writes the kind of tree first, as in "Maple Norway". The catalog of plants knows the Latin names. */
const KINDS = { alder: "Alnus", apple: "Malus", ash: "Fraxinus", aspen: "Populus", basswood: "Tilia", beech: "Fagus", birch: "Betula", butternut: "Juglans", catalpa: "Catalpa", cherry: "Prunus", crabapple: "Malus", elm: "Ulmus", fir: "Abies", ginkgo: "Ginkgo", hackberry: "Celtis", hawthorn: "Crataegus", hemlock: "Tsuga", hickory: "Carya", honeylocust: "Gleditsia", horsechestnut: "Aesculus", ironwood: "Ostrya", juniper: "Juniperus", larch: "Larix", lilac: "Syringa", linden: "Tilia", locust: "Robinia", magnolia: "Magnolia", maple: "Acer", oak: "Quercus", pine: "Pinus", poplar: "Populus", serviceberry: "Amelanchier", spruce: "Picea", tamarack: "Larix", walnut: "Juglans", willow: "Salix" };
const WHOLE = { "dawn redwood": "Metasequoia glyptostroboides", "london plane tree": "Platanus acerifolia", "cedar eastern white": "Thuja occidentalis", "cedar eastern red": "Juniperus virginiana", "maple norway": "Acer platanoides", "maple sugar": "Acer saccharum", "maple silver": "Acer saccharinum", "maple red": "Acer rubrum", "oak english": "Quercus robur", "poplar lombardy": "Populus nigra 'Italica'", "willow weeping": "Salix babylonica" };
export const shapeIn = (name) => { const key = (name ?? "").toLowerCase().trim(), latin = WHOLE[key] ?? KINDS[key.split(/[ /]/)[0]]; return latin ? shapeOf(latin) : USUAL; };
/** The City's own list of the trees along its streets and in its parks, with the kind of each. The Gatineau side isn't in it. */
async function cityList([south, west, north, east] = DRAWN) {
  const out = [];
  for (let at = 0; ; at += 1000) {
    const page = await getJson(`${TREES}?${new URLSearchParams({ where: "1=1", geometry: [west, south, east, north].join(), geometryType: "esriGeometryEnvelope", inSR: 4326, outSR: 4326, outFields: "SPECIES", orderByFields: "OBJECTID", resultOffset: at, resultRecordCount: 1000, f: "json" })}`);
    if (!page.features) throw new Error("Ottawa's list of trees came back in another form");
    for (const { attributes, geometry } of page.features) if (Number.isFinite(geometry?.x)) out.push({ lat: geometry.y, lon: geometry.x, shape: shapeIn(attributes.SPECIES) });
    if (page.features.length < 1000) return out;
  }
}

/**
 * Towers finished after the scan, by map id, with their heights in meters. The map gives most of them only floors, and 3.4 m for each came out about 10% too tall.
 * The place's SOURCES.md says where each is from: the City's planning files and the press where they give one, and otherwise https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Ottawa%E2%80%93Gatineau. Heights that the list marks as measured in Google Earth are left out on purpose.
 */
const NEWER = new Map([[1232068661, 102.1], [1055115991, 98.6], [1298616535, 96.5], [1334848838, 95.5], [1228470399, 95.5], [1454824477, 84.7], [1228470395, 84.6], [747946883, 84.3], [1011572423, 84.2], [1455598142, 83], [1144573698, 82.5], [1144573699, 82.5], [1161110547, 80.2]]);
const cornersOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean);
/** Gives those towers and their sections the listed height. A lower section keeps its share of the floors. */
export function newer(buildings, drawn, heights = NEWER, fitted = []) {
  for (const b of buildings) {
    const tall = heights.get(b.id);
    if (!tall) continue;
    const ring = cornersOf(b), inside = ({ lat, lon }) => ring.reduce((c, p, i) => { const q = ring[(i || ring.length) - 1]; return p.lat > lat !== q.lat > lat && lon < ((q.lon - p.lon) * (lat - p.lat)) / (q.lat - p.lat) + p.lon ? !c : c; }, false);
    const own = drawn.filter((p) => { const r = cornersOf(p); return r.length && inside({ lat: r.reduce((n, c) => n + c.lat, 0) / r.length, lon: r.reduce((n, c) => n + c.lon, 0) / r.length }); });
    const floors = Math.max(0, ...own.map((p) => parseFloat(p.tags["building:levels"]) || 0));
    b.tags.height = String(tall);
    delete b.official;
    // Where the scan saw a crane or a half-built floor.
    for (const p of fitted) if (Math.floor(p.id / 100) === b.id && parseFloat(p.tags.height) > tall) p.tags.height = String(tall);
    if (floors) for (const p of own) if (parseFloat(p.tags["building:levels"]) > 0) p.tags.height = ((parseFloat(p.tags["building:levels"]) / floors) * tall).toFixed(1);
  }
}

/** Trees hang over the houses, and the scan sees the leaves of May. */
async function roofs(buildings, box, options) {
  const { center, drawn = [] } = options, grid = { ...(await above(center, Math.ceil(((box[2] - box[0]) * METERS) / 2) + 40, MOVED)), center };
  remeasured(drawn, grid);
  const back = trusted(buildings, grid), fitted = await scan.roofs(buildings, box, options);
  back(fitted.sections);
  newer(buildings, drawn, NEWER, fitted.sections);
  return { ...fitted, sections: withoutTrees(fitted.sections, buildings, grid) };
}

export default {
  box: BOX, mostTrees: 60000, ground: scan.ground, whole: true, step: 16, hilly: true, joins: true, roofs,
  source: { ...HRDEM, used: "Bare ground, and heights and shapes of roofs, from the surveys of 2020" },
  trees: { source: { ...HRDEM, used: "Positions and heights of trees" }, read: async (box) => (await scan.trees({ most: 60000 })(box)).map((t, k) => ({ ...t, shape: roll(k * 7 + 3) < 0.12 ? CONE : ROUND })), every: true },
  survey: { source: { name: "City of Ottawa, Tree Inventory", license: "Open Government Licence – City of Ottawa", url: "https://open.ottawa.ca/datasets/13092822f69143b695bdb916357d421b", notice: "Contains information licensed under the Open Government Licence – City of Ottawa.", used: "Kinds of the trees that the City looks after, matched to treetops" }, read: cityList },
};

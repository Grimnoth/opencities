import { area, METERS } from "../geo.mjs";
import { remeasured, trusted, withoutTrees } from "../lidarbc.mjs";
import { getBytes } from "../net.mjs";
import { overturePieces } from "../overture.mjs";
import { speciesShape } from "../plants.mjs";
import { fitRoofs } from "../prague.mjs";
import { LIDARQC, quebec } from "../quebec.mjs";
import { unmapped } from "../rio.mjs";
import { lowered } from "../scotland.mjs";
import { CONE, ROUND } from "../../engine/tree-shapes.mjs";

// Quebec City, and Lévis across the river. The province flew the whole map in June 2025, and the national mosaic still has the survey of 2017. A cliff of about 50 m parts the upper town from the lower, so the ground heights are kept. One every 16 m follows the cliff to about 0.6 m, and one every 10 m nearly doubled the longest freeze on a first visit.
// `moved` was measured on the walls of 1,742 buildings in five neighborhoods, from Lévis to Limoilou. They run from 0.17 to 0.5 m west and from 0 to 1.25 m north.
const BOX = [46.72, -71.36, 46.9, -71.08], WEST = METERS * Math.cos((46.8135 * Math.PI) / 180);
// Dufferin Terrace is a boardwalk on a frame along the cliff, so the survey leaves its deck out of the ground. The scan has it at 56.1 to 56.2 m above the sea.
const TERRACE = { height: 56.2, ring: [[46.812763, -71.204293], [46.812377, -71.204227], [46.811973, -71.204188], [46.811703, -71.204175], [46.811479, -71.204135], [46.811299, -71.204083], [46.810895, -71.20407], [46.810625, -71.204109], [46.810356, -71.204096], [46.810104, -71.204057], [46.809952, -71.203925], [46.809682, -71.203899], [46.809413, -71.203873], [46.809116, -71.203899], [46.809116, -71.204109], [46.809413, -71.204109], [46.809682, -71.204188], [46.809817, -71.204214], [46.809952, -71.204293], [46.810131, -71.204398], [46.810356, -71.204437], [46.810625, -71.20449], [46.810895, -71.204516], [46.811299, -71.204542], [46.811569, -71.204582], [46.811703, -71.204595], [46.811973, -71.204542], [46.812108, -71.204555], [46.812242, -71.204647], [46.812377, -71.204687], [46.812763, -71.204687]] };
const scan = quebec({ floors: [TERRACE], survey: { folder: "2025_Capitalenationalechaudiereappalaches_Lidar_Den2p5_DonneesClassifiees/Mtm7/Laz", before: "25_", after: "_DC" }, zone: 7, moved: [-0.35, 1], area: { center: [46.8135, -71.2165], half: 4240 } });
const roll = (n) => { const x = Math.sin((n % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };

const OPEN = "https://www.donneesquebec.ca/recherche/dataset";
/** The City's own list of the trees along its streets and in its parks, with the species of each. No Latin name on it holds a comma. */
async function cityList() {
  const lines = (await getBytes(`${OPEN}/34103a43-3712-4a29-92e1-039e9188e915/resource/13a51853-a5b5-4add-8791-02ccba5c1be7/download/vdq-arbrerepertorie.csv`)).toString("utf8").split(/\r?\n/), out = [];
  if (!lines[0].includes("ID,TYPE_LIEU,NOM_LATIN,")) throw new Error("Quebec City's list of trees came back in another form");
  for (const line of lines.slice(1)) {
    const name = line.split(",")[2], [, lat, lon] = /,(4\d\.\d+),(-7\d\.\d+),/.exec(line) ?? [];
    if (lat > BOX[0] && lat < BOX[2] && lon > BOX[1] && lon < BOX[3]) out.push({ lat: Number(lat), lon: Number(lon), shape: speciesShape(name) });
  }
  return out;
}

/** The City's own outlines of its buildings. Pools and tanks aren't houses. */
async function cityOutlines([south, west, north, east]) {
  const lines = (await getBytes(`${OPEN}/d2a34f6d-3750-44e9-9a6d-aa9494a34df7/resource/0920b952-b349-4ddd-a7e3-eebf6f6b6336/download/vdq-batiments.csv`)).toString("utf8").split(/\r?\n/), out = [];
  if (!lines[0].includes("ID,SOURCE_CAPTAGE,TYPE_BATIMENT,GEOMETRIE")) throw new Error("Quebec City's outlines of buildings came back in another form");
  for (const line of lines.slice(1)) {
    const [, corners] = /\(\(([^()]+)\)/.exec(line) ?? [];
    if (!corners || /Piscine|Réservoir/.test(line)) continue;
    const ring = corners.split(",").map((p) => p.trim().split(" ").map(Number)).slice(0, -1), [lon, lat] = ring[0];
    if (ring.length > 2 && lat > south && lat < north && lon > west && lon < east) out.push({ ring, main: true });
  }
  return out;
}
/** The middle of the St. Lawrence, as [latitude, longitude]. Lévis lies east of it, and the City's outlines end there. */
const RIVER = [[46.72, -71.29], [46.777, -71.234], [46.79, -71.213], [46.812, -71.192], [46.9, -71.1]];
const inLevis = ([lon, lat]) => RIVER.some(([a, b], i) => { const [c, d] = RIVER[i + 1] ?? []; return c && lat >= a && lat < c && lon > b + ((d - b) * (lat - a)) / (c - a); });

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);
/** Roofs for the map's buildings, and for the houses that OpenStreetMap lacks, about three in ten. Those come from the City, and in Lévis from Overture. Where the laser saw nothing stand, there is no house. A shed is left out. */
async function roofs(buildings, box, { drawn = [], say = () => {} } = {}) {
  say("Reading roofs from Quebec's laser scan...");
  const { center, half } = scan.around(box), grid = { ...(await scan.above(center, half, say)), center }, size = (ring) => Math.abs(area(ring.map(([lon, lat]) => [lon * WEST * 2, lat * METERS * 2])));
  const taken = buildings.map(lineOf).filter((l) => l.length > 3), found = [...(await cityOutlines(box)), ...(await overturePieces(box, say)).filter((q) => inLevis(q.ring[0]))];
  const pieces = unmapped(await scan.settled(found, box), taken).filter((q) => size(q.ring) >= 45);
  const houses = pieces.map(({ ring }, i) => ({ type: "way", id: i + 1, tags: { building: "house" }, geometry: [...ring, ring[0]].map(([lon, lat]) => ({ lat, lon })) }));
  say(`${houses.length} buildings that OpenStreetMap doesn't have`);
  remeasured(drawn, grid);
  const back = trusted(buildings, grid), all = [...buildings, ...houses], fitted = lowered(all, fitRoofs(all, { ...grid, drawn, say, paint: () => "", whose: "laser scan", newer: true, stepped: true }));
  back(fitted.sections);
  const own = new Set(buildings.map((b) => b.id));
  return {
    ...fitted, sections: withoutTrees(fitted.sections.filter((s) => own.has(Math.floor(s.id / 100))), buildings, grid),
    houses: pieces.flatMap((q, i) => (houses[i].official?.rise || Number(houses[i].tags.height) >= 2.2 ? [{ ring: q.ring, m: Number(houses[i].tags.height) || undefined, official: houses[i].official }] : [])),
  };
}

export default {
  box: BOX, mostTrees: 60000, ground: scan.ground, whole: true, step: 16, hilly: true, roofs, bridges: scan.decks,
  groundSource: { ...LIDARQC, used: "Bare ground, and heights and shapes of roofs, from the survey of June 2025" },
  source: { name: "Ville de Québec, Empreintes des bâtiments, and in Lévis Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "CC-BY-4.0 (Ville de Québec); ODbL-1.0 (Microsoft)", url: "https://www.donneesquebec.ca/recherche/dataset/empreintes-des-batiments", used: "Outlines of buildings that OpenStreetMap doesn't have" },
  // One in ten of the trees on the City's list is a conifer, so a treetop that nobody named gets a cone that often. Which ones is a guess.
  trees: { source: { ...LIDARQC, used: "Positions and heights of trees" }, read: async (box) => (await scan.trees({ most: 60000 })(box)).map((t, k) => ({ ...t, shape: roll(k * 7 + 3) < 0.11 ? CONE : ROUND })), every: true },
  survey: { source: { name: "Ville de Québec, Arbres répertoriés", license: "CC-BY-4.0", url: "https://www.donneesquebec.ca/recherche/dataset/vque_26", used: "Species of the trees that the City looks after, matched to treetops" }, read: cityList },
};

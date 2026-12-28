import { canada, HRDEM } from "../canada.mjs";
import { area, METERS } from "../geo.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";
import { CONE, ROUND } from "../../engine/tree-shapes.mjs";

// St. John's. Its harbor lies behind the Narrows, between Signal Hill and the Southside Hills, and downtown climbs a steep bank above it. So the ground needs a height every 10 m or so, and bare rock. Canada's laser scan measures its roofs, bare ground and trees.
// `moved` was measured on the walls of 999 free-standing buildings. The outlines on the map lie this far east and north of the same roofs in the scan on the whole, and up to 2 m from it in some neighborhoods. Mount Pearl, Paradise, the Goulds and Torbay lie within a meter of the same answer.
const scan = canada({ moved: [0.5, 1] }), WEST = METERS * Math.cos((47.5665 * Math.PI) / 180);
/** How far a spot is from another, in meters. */
const away = (lat, lon, [a, b]) => Math.hypot((lon - b) * WEST, (lat - a) * METERS), roll = (n) => { const x = Math.sin((n % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };

/** The painted clapboard of the old town. No map records who painted what, so these are typical colors, picked by the building's number, and only for small houses near the harbor that the map gives no color. The style's own walls are calmer, because they are also for the hospitals and offices. */
const PAINT = ["#ecebe2", "#8f2f2b", "#e3d2a6", "#2d5378", "#d9b563", "#a0a8a8", "#2f7473", "#96493a", "#8fb8a0", "#546270", "#e9e4d8", "#b9793f"], TOWN = [47.5665, -52.7085];
function paint(tags, line, id = 0) {
  if (!/^(yes|house|detached|residential|terrace|semidetached_house)$/.test(tags.building) || tags["building:colour"] || line.length < 4 || away(line[0][1], line[0][0], TOWN) > 1700) return undefined;
  const p = line.map(([lon, lat]) => [(lon - TOWN[1]) * WEST, (lat - TOWN[0]) * METERS]), size = Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
  if (size < 220) tags["building:colour"] = PAINT[(id * 7919) % PAINT.length];
  return undefined;
}

/** The hills are spruce and fir, and the streets were planted with trees that have leaves. The scan can't tell them apart, so two in three within the built-up parts get a round crown. That share is a guess. Each part is a spot and how far it goes, in meters. */
const STREETS = [
  [47.5665, -52.7285, 3300], [47.605, -52.72, 1700], [47.519, -52.806, 1900], [47.53, -52.875, 2200], [47.47, -52.775, 1300], // St. John's, its north, Mount Pearl, Paradise and the Goulds
  [47.66, -52.735, 1300], [47.627, -52.86, 900], [47.592, -52.885, 1000], [47.765, -52.765, 700], // Torbay, Portugal Cove, St. Philip's and Pouch Cove
  [47.527, -52.94, 1200], [47.513, -52.975, 1200], [47.495, -53.02, 1200], [47.483, -53.045, 1200], [47.466, -53.078, 1000], [47.387, -53.13, 900], // Along Conception Bay South, and Holyrood
];
const built = (lat, lon) => STREETS.some(([a, b, far]) => away(lat, lon, [a, b]) < far), kinds = (trees) => trees.map((t, k) => ({ ...t, shape: built(t.lat, t.lon) && roll(k * 7 + 3) < 0.65 ? ROUND : CONE }));
/** Woods cover most of a wide map, so it gets more trees, and those along the streets count three times. */
const most = ([south, , north]) => (north - south > 0.15 ? 150000 : 60000);

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);
/** Roofs for the map's buildings, and for the houses that Microsoft found in aerial photos and the map lacks, more than half of them in some suburbs. Where the laser saw nothing stand, there is no house. A shed is left out. */
async function roofs(buildings, box, options) {
  // `area` takes half meters and gives square meters.
  const size = (ring) => Math.abs(area(ring.map(([lon, lat]) => [lon * WEST * 2, lat * METERS * 2]))), taken = buildings.map(lineOf).filter((l) => l.length > 3), found = await scan.settled(await overturePieces(box, options.say), box, options.center), pieces = unmapped(found, taken).filter((q) => size(q.ring) >= 45);
  const houses = pieces.map(({ ring }, i) => ({ type: "way", id: i + 1, tags: { building: "house" }, geometry: [...ring, ring[0]].map(([lon, lat]) => ({ lat, lon })) }));
  const got = await scan.roofs([...buildings, ...houses], box, options), own = new Set(buildings.map((b) => b.id));
  return { ...got, sections: got.sections.filter((s) => own.has(Math.floor(s.id / 100))), houses: pieces.flatMap((q, i) => (houses[i].official?.rise || Number(houses[i].tags.height) >= 2.2 ? [{ ring: q.ring, m: Number(houses[i].tags.height) || undefined, official: houses[i].official }] : [])) };
}

export default {
  box: [47.2, -53.3, 47.9, -52.5], mostTrees: 150000, ground: scan.ground, whole: true, mountains: true, step: 10, hilly: true, roofs, clay: paint,
  groundSource: { ...HRDEM, used: "Bare ground, and heights and shapes of roofs" },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
  trees: { source: { ...HRDEM, used: "Positions and heights of trees" }, read: async (box) => kinds(await scan.trees({ most: most(box), worth: (lat, lon) => (built(lat, lon) ? 3 : 1) })(box)), every: true },
};

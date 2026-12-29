import { HYOGO, hyogo } from "../hyogo.mjs";
import { smoked } from "../kyoto.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const scan = hyogo(), METERS = 111320;
const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean);
/** How wide a building is in meters, as if it were square. */
const widthOf = (line) => {
  const [lat, lon] = [line[0].lat, line[0].lon], sum = line.reduce((s, p, i) => { const q = line[(i + 1) % line.length]; return s + (p.lon - lon) * (q.lat - lat) - (q.lon - lon) * (p.lat - lat); }, 0);
  return Math.sqrt((Math.abs(sum) / 2) * METERS ** 2 * Math.cos((lat * Math.PI) / 180));
};
/** A little shrine under trees got the height of the treetops, up to 21 m on a base of 1.6 m, and a shed under a tower the tower's 179 m. A height far beyond a small building's width is dropped, and the builder guesses instead. */
function grounded(buildings, given = new Set()) {
  let dropped = 0;
  for (const b of buildings) {
    const line = lineOf(b), m = parseFloat(b.tags?.height);
    if (line.length < 4 || given.has(b) || b.tags.man_made || !(m > 6)) continue;
    const wide = widthOf(line);
    if (wide < 8 && m > wide * (wide < 4 ? 2 : 3)) { delete b.tags.height; dropped++; }
  }
  return dropped;
}
/** Roofs for the map's buildings, and for those that the map lacks in Hyogo and Nada wards, where whole neighborhoods had streets and no houses. Overture has them from photos. Where the laser saw nothing stand, there is no house. */
async function roofs(buildings, box, options) {
  const given = new Set(buildings.filter((b) => parseFloat(b.tags?.height) > 0)), taken = buildings.map(lineOf).filter((l) => l.length > 3).map((l) => l.map((p) => [p.lon, p.lat]));
  const pieces = unmapped(await scan.settled(await overturePieces(box, options.say), box, options.center), taken);
  const houses = pieces.map(({ ring }, i) => ({ type: "way", id: i + 1, tags: { building: "house" }, geometry: [...ring, ring[0]].map(([lon, lat]) => ({ lat, lon })) })).map((b) => (widthOf(b.geometry) < 5 ? null : b));
  const found = houses.filter(Boolean), got = await scan.roofs([...buildings, ...found], box, options), own = new Set(buildings.map((b) => b.id));
  got.added -= grounded(buildings, given);
  grounded(found);
  return { ...got, sections: got.sections.filter((s) => own.has(Math.floor(s.id / 100))), houses: pieces.flatMap((q, i) => (houses[i] && (houses[i].official?.rise || Number(houses[i].tags.height) >= 2.2) ? [{ ring: q.ring, m: Number(houses[i].tags.height) || undefined, official: houses[i].official }] : [])) };
}

// Kobe, a narrow strip between the harbor and the steep Rokko mountains. Hyogo Prefecture's laser scan gives the ground, the roofs and the trees. `joins` turns the small houses into blocks.
export default {
  box: [34.6, 135.1, 34.78, 135.3], mountains: true, joins: true, clay: smoked, mostTrees: 60000,
  ground: scan.ground, groundSource: { ...HYOGO, used: "Bare ground, and heights and shapes of roofs" }, whole: true, roofs,
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
  trees: { source: { ...HYOGO, used: "Positions and heights of trees" }, read: scan.trees({ most: 60000 }), every: true },
};

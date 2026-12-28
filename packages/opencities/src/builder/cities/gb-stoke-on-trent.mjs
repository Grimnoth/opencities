import { EA, englandGround, englandRoofs, englandTrees } from "../england.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** Roofs for the map's buildings, and for the houses that Microsoft found in aerial photos and the map lacks. Where the laser saw nothing stand, there is no house. */
async function roofs(buildings, box, options) {
  const pieces = unmapped(await overturePieces(box, options.say), buildings.map(lineOf).filter((l) => l.length > 3));
  const houses = pieces.map(({ ring }, i) => ({ type: "way", id: i + 1, tags: { building: "house" }, geometry: [...ring, ring[0]].map(([lon, lat]) => ({ lat, lon })) }));
  const got = await englandRoofs([...buildings, ...houses], box, options), own = new Set(buildings.map((b) => b.id));
  // A bottle kiln that stands in a works is not a tower of the works. It has a model of its own, from site/scripts/art/stoke-kilns.mjs.
  const mid = (b) => { const l = lineOf(b); return [0, 1].map((k) => l.reduce((a, q) => a + q[k], 0) / l.length); }, kilns = buildings.filter((b) => b.tags?.kiln === "bottle_kiln" && lineOf(b).length).map(mid);
  const inKiln = (s) => { const [x, y] = mid(s); return kilns.some(([lon, lat]) => Math.hypot((x - lon) * 67000, (y - lat) * 111320) < 5); };
  // The towers and wings of these houses have no map id to belong to.
  return { ...got, sections: got.sections.filter((s) => own.has(Math.floor(s.id / 100)) && !inKiln(s)), houses: pieces.flatMap((q, i) => (houses[i].official?.rise || houses[i].tags.height ? [{ ring: q.ring, m: Number(houses[i].tags.height) || undefined, official: houses[i].official }] : [])) };
}

// Stoke-on-Trent, six pottery towns in a line along the upper Trent, with Newcastle-under-Lyme to the west and Barlaston to the south. Every roof, bottle kiln and tree is measured. The map lacks more than half of the houses.
// Ground heights 24 m apart, so the grid is about 630 on a side. Koh Samui showed that phones freeze near 840.
export default {
  box: [52.92, -2.3, 53.08, -2.05], ground: englandGround, whole: true, hilly: true, joins: true, step: 24, roofs,
  groundSource: { ...EA, used: "Ground heights, and heights and shapes of roofs" },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have" },
  trees: { source: { ...EA, used: "Positions and heights of trees" }, read: englandTrees },
};

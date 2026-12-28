import { EA, englandGround, englandRoofs, englandTrees } from "../england.mjs";

/** The ruins of Kirkstall Abbey, the grounds at Elland Road and Headingley, and the roof of the station, as [lat, lon, radius in meters]. The laser took ruined walls and the edges of roofs for trees. */
const NO_TREES = [[53.820955, -1.606195, 45], [53.777811, -1.572164, 100], [53.81626, -1.5822, 85], [53.7945, -1.5478, 78]];
const trees = async (box) => (await englandTrees(box)).filter((t) => !NO_TREES.some(([lat, lon, r]) => Math.hypot((t.lat - lat) * 111320, (t.lon - lon) * 65750) < r));

/** The map calls the hall over the station's platforms a bare roof, which isn't drawn. Here it counts as a building, so its file in `buildings/` can give it a plain shape. */
const roofs = (buildings, box, o) => { const shed = buildings.find((b) => b.type === "way" && b.id === 27478966); if (shed) shed.tags = { ...shed.tags, building: "train_station" }; return englandRoofs(buildings, box, o); };

// Leeds. The scan is from late December 2019, so towers finished since keep the map's heights. Mappers drew 130,000 buildings here, most of them single houses in terraces.
export default {
  box: [53.72, -1.72, 53.9, -1.36], ground: englandGround, whole: true, joins: true, rails: true, roofs,
  source: { ...EA, used: "Bare ground, and heights and shapes of roofs" },
  trees: { source: { ...EA, used: "Positions and heights of trees" }, read: trees },
};

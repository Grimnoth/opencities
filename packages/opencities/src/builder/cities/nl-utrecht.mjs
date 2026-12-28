import { AHN, BAG3D, dutchRoofs, dutchTrees } from "../netherlands.mjs";

// Utrecht. In the old town each house is drawn in its measured levels, because most have a lower house behind the one in front.
const OLD_TOWN = [[52.0925, 5.1185], [52.0885, 5.1215], [52.0845, 5.1225], [52.0955, 5.1165]];
// The photo is a little green here, so clay roofs came out gray. The slate roofs of five old churches were measured in it, and this makes them nearly neutral.
export const CAST = [1, 0.91, 0.92];
const BRICK = "#8d7966";
/** Nearly every church in the city is brick, and the builder would draw one without a recorded color in pale stone. Returns the churches it painted. */
export function brick(buildings) {
  return buildings.filter(({ tags: t = {} }) => /^(church|cathedral|chapel)$/.test(t.building) && !t["building:colour"] && !t["building:material"]).map((b) => { b.tags["building:colour"] = BRICK; return b.id; });
}
export default {
  box: [52.01, 5.0, 52.17, 5.24], joins: true, square: true,
  // The canals of the old town lie at 0.58 m above the sea.
  roofs: async (buildings, box, more) => {
    const churches = new Set(brick(buildings)), found = await dutchRoofs(buildings, box, { ...more, focus: OLD_TOWN, near: 550, water: 0.6, cast: CAST });
    // The towers that the scan adds to a church are sections of their own, numbered after it.
    for (const s of found.sections) if (churches.has(Math.floor(s.id / 100))) s.tags["building:colour"] ??= BRICK;
    return found;
  },
  source: { ...BAG3D, used: "Heights, levels and shapes of roofs" },
  trees: { source: { ...AHN, used: "Positions and heights of trees" }, read: (box) => dutchTrees(box, { most: 40000 }), every: true },
};

import { AHN, BAG3D, dutchRoofs, dutchTrees } from "../netherlands.mjs";

// Hoorn. In the old town around the harbor each house is drawn in its measured levels,
// because most have a lower house behind the one in front.
const OLD_TOWN = [[52.6405, 5.0585], [52.6425, 5.0605], [52.6385, 5.0615], [52.6395, 5.0565]];
// The photo is a little green here, so some clay roofs came out gray. This cast comes from
// Delft's file, which uses the same national photo service; it was not measured in Hoorn.
const CAST = [1, 0.93, 0.95];

export default {
  box: [52.583, 4.977, 52.681, 5.133], joins: true, square: true,
  roofs: (buildings, box, more) => dutchRoofs(buildings, box, { ...more, focus: OLD_TOWN, near: 450, water: -0.3, cast: CAST }),
  source: { ...BAG3D, used: "Heights, levels and shapes of roofs" },
  trees: { source: { ...AHN, used: "Positions and heights of trees" }, read: (box) => dutchTrees(box, { most: 40000 }), every: true },
};

import { EA, englandDecks, englandGround, englandRoofs, englandTrees, withPoints } from "../england.mjs";

/** The composite's roofs are from about 2020. The agency flew the northeast half of the city center again in March 2024, so the towers around Eastside, Aston and Snow Hill come from there. */
const SCAN = withPoints({ SP0585: 2024 });
const NEWER = { ...EA, name: "Environment Agency, LIDAR Composite 1 m (2022) and LIDAR Point Cloud (2024), edited by OpenCities", notice: "© Environment Agency copyright and/or database right 2022 and 2024. All rights reserved." };

/** Many heights on the map were guessed from old aerial photos, or are the highest point of each building in an older scan. The newer scan knows better, so those are left out before it is read. */
const guessed = (t) => /emuanalytics|estimate/i.test(t["source:height"] ?? "") || /cities_revealed|estimate|bing/i.test(t.source ?? "");
/** These were finished well before the scan, which shows them at about half the height that the map gives, or twice. */
const WRONG = new Set(["relation 3417219", "relation 3417220", "way 371625591", "way 93418835", "way 110491692", "way 449737365"]);
const roofs = (buildings, box, options) => {
  for (const { type, id, tags } of buildings) if (tags?.height && (guessed(tags) || WRONG.has(`${type} ${id}`))) delete tags.height;
  return englandRoofs(buildings, box, { ...options, scan: SCAN });
};

// Birmingham, which stands on a ridge above the valleys of the Rea and the Tame.
export default {
  box: [52.37, -2.02, 52.58, -1.78], ground: englandGround, whole: true, hilly: true, joins: true, rails: true, roofs,
  bridges: (box, say) => englandDecks(box, say, { scan: SCAN }),
  source: { ...NEWER, used: "Ground heights, and heights and shapes of roofs" },
  trees: { source: { ...NEWER, used: "Positions and heights of trees" }, read: (box) => englandTrees(box, { scan: SCAN }) },
};

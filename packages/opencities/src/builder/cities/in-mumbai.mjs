import { GEDTM, townGround } from "../gedtm.mjs";
import { addTops, openTops } from "../openbuildings.mjs";

/** Only one building in seven has a height or floors on the map, and those are mostly towers. Google's satellite heights of 2023 fill in the rest. For 1,801 buildings of 250 to 900 square meters with both, they are 1.9 m lower at the middle and 7 m off either way. */
async function roofs(buildings, box, { say }) {
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  return addTops(buildings, await openTops({ manifest: "3b_EPSG_32643_2023_06_30.json", zone: 43 }, box));
}

export default {
  // Mumbai's island city. The usual heights flatten Malabar Hill and hold the tops of buildings elsewhere. `hilly`: so much of the map is sea that its hills, up to 55 m, would count as flat.
  box: [18.88, 72.76, 19.32, 73.0], ground: townGround, groundSource: GEDTM, hilly: true, roofs,
  source: { name: "Google Research, Open Buildings 2.5D Temporal (2023)", license: "CC BY 4.0, also offered under ODbL-1.0", url: "https://sites.research.google/gr/open-buildings/temporal/", used: "Heights that nobody recorded" },
};

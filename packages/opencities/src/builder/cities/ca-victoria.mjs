import { LIDARBC, lidarbc } from "../lidarbc.mjs";
import { HRDEM } from "../canada.mjs";
import { getJson } from "../net.mjs";
import { speciesShape } from "../plants.mjs";
import { CONE, ROUND } from "../../engine/tree-shapes.mjs";

// Victoria. LidarBC flew it in November 2023, all but a strip along the west in Esquimalt, where the national mosaic's survey of 2019 fills in.
// `moved` was measured on the walls of 5,601 buildings spread over the whole map: OpenStreetMap lies this far east and north of the same roofs in the scan. By neighborhood it runs from 0.5 m east to 1.75 m west.
const scan = lidarbc({ zone: 10, moved: [-1, 0.25], mosaicMoved: [-0.75, 0.25] });
const roll = (n) => { const x = Math.sin((n % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };

/** The City's list has 34,953 trees with a known species. The taller a tree there, the more often it is a conifer, mostly Douglas fir: about 9% under 10 m, and two in three over 25 m. So a treetop that nobody named gets a cone that often. Which ones is a guess. */
const conifer = (tall) => (tall < 10 ? 0.09 : tall < 15 ? 0.16 : tall < 20 ? 0.22 : tall < 25 ? 0.34 : 0.69);

const TREES = "https://maps.victoria.ca/server/rest/services/OpenData/OpenData_Parks/MapServer/15/query";
/** The City's own list of the trees it looks after, with the species of each. */
async function cityList() {
  const out = [];
  for (let last = 0; ; ) {
    const { features } = await getJson(`${TREES}?${new URLSearchParams({ where: `OBJECTID>${last}`, orderByFields: "OBJECTID", outFields: "OBJECTID,BotanicalName,Height", outSR: "4326", resultRecordCount: "2000", f: "json" })}`);
    if (!features) throw new Error("Victoria's list of trees couldn't be read");
    if (!features.length) return out;
    for (const { attributes: a, geometry: g } of features) if (Number.isFinite(g?.x) && Number.isFinite(g?.y)) out.push({ lat: g.y, lon: g.x, tall: Number(a.Height) || undefined, shape: speciesShape(a.BotanicalName) });
    last = features.at(-1).attributes.OBJECTID;
  }
}

export default {
  box: [48.36, -123.47, 48.51, -123.24], mostTrees: 60000, ground: scan.ground, whole: true, step: 16, hilly: true, roofs: scan.roofs,
  groundSource: { ...LIDARBC, used: "Bare ground, and heights and shapes of roofs, from the survey of November 2023" },
  source: { ...HRDEM, used: "Ground, roofs and trees along the western edge, which LidarBC's survey of 2023 leaves out" },
  trees: { source: { ...LIDARBC, used: "Positions and heights of trees" }, read: async (box) => (await scan.trees({ most: 60000 })(box)).map((t, k) => ({ ...t, shape: roll(k * 7 + 3) < conifer(t.tall) ? CONE : ROUND })), every: true },
  survey: { source: { name: "City of Victoria, Tree Species", license: "Open Government Licence – City of Victoria", url: "https://opendata.victoria.ca/datasets/36e90771770542baaa89afddce69195a_15", used: "Species of the trees that the City looks after, matched to treetops" }, read: cityList },
};

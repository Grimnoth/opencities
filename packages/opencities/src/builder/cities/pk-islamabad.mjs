import { readFileSync } from "node:fs";
import { middle } from "../geo.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

// Overture pieces have no OSM id. Match the mean of the source corners before
// rounding or joining, so a change of map centre or file order doesn't move a fix.
function checkedHouses(houses) {
  const fixes = JSON.parse(readFileSync(new URL("./pk-islamabad-houses.json", import.meta.url), "utf8"));
  const omit = new Set(fixes.omit.map(String)), separate = new Set(fixes.separate.map(String));
  return houses.filter((house) => {
    const key = middle(house.ring).map((x) => +x.toFixed(6)).join();
    // The source house can be clear of a street even though a joined block isn't.
    if (separate.has(key)) house.own = true;
    return !omit.has(key);
  });
}

/** OpenStreetMap leaves large parts of Islamabad unmapped; Overture fills the gaps and Google's 2023 satellite heights fill missing heights. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "39_EPSG_32643_2023_06_30.json", zone: 43 }, box);
  const added = addTops(buildings, at);
  // The satellite grid picked up the adjacent ISE and Ufone towers and
  // The Centaurus. Keep the previous estimates, never override surveyed data.
  const lower = new Map([[1596766752, 15.5], [1596766503, 26.5]]);
  for (const b of buildings) {
    if (b.type === "way" && lower.has(b.id) && b.middle === "rough" && Number(b.tags.height) > 90) b.tags.height = String(lower.get(b.id));
  }
  return { added, houses: checkedHouses(withTops(pieces, at)) };
}

// Islamabad: lush post-monsoon satellite greenery fills unmapped gardens, green sectors, Shakarparian Forest, and the Margalla Hills foothills.
// September 26, 2026 was almost completely cloud-free (0.16%) over tile 43SCT covering the Islamabad map.
export default {
  box: [33.68, 72.98, 33.78, 73.15],
  mostTrees: 100000,
  roofs,
  joins: true,
  lawns: true,
  greenery: {
    day: "S2C_MSIL2A_20260926T054641_R048_T43SCT_20260926T085113",
    cover: "ESA_WorldCover_10m_2021_v200_N33E072",
    source: {
      name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium",
      license: "CC BY 4.0",
      url: "https://esa-worldcover.org/en/data-access",
      used: "Where the ground is green and trees stand, and where there is farmland",
    },
  },
  source: {
    name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)",
    license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)",
    url: "https://docs.overturemaps.org/attribution/",
    used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded",
  },
};

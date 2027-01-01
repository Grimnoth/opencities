import { readFileSync } from "node:fs";
import { getJson } from "../net.mjs";
import { shapeOf } from "../plants.mjs";

const CHERRIES = "https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/T2021_CherryTree_Selection/FeatureServer/0";
const LIST = "https://maps2.dcgis.dc.gov/dcgis/rest/services/DCGIS_DATA/Urban_Tree_Canopy/MapServer/23";

/** The city's laser scan gives most crowns a height, in feet: it agrees with the trees we measured ourselves. The others get one from their trunk's width in inches, as in New York. */
const tall = ({ MAX_CROWN_HEIGHT: feet, DBH: trunk }) => Math.round(10 * Math.min(36, Math.max(3, feet > 6 && feet < 130 ? feet * 0.3048 : 3 + 3.2 * Math.sqrt(Math.min(40, Math.max(0, trunk || 4)))))) / 10;

/** Whether a tree stands there. The list also has dead trees, spots whose tree is gone, and spots that are empty or only planned. */
const stands = ({ TBOX_STAT: spot, CONDITION: health }) => health !== "Dead" && !["Retired", "Proposed", "Open", "Delete"].includes(spot);

/** One page after another of a list, as [attributes, spot]. */
async function* rowsOf(list, where, outFields, [s, w, n, e]) {
  for (let after = 0; ;) {
    const { features, error } = await getJson(`${list}/query?${new URLSearchParams({ where: `OBJECTID>${after} AND ${where}`, geometry: [w, s, e, n].join(","), geometryType: "esriGeometryEnvelope", inSR: "4326", outSR: "4326", outFields: `OBJECTID,${outFields}`, orderByFields: "OBJECTID", resultRecordCount: 2000, f: "json" })}`);
    if (!features) throw new Error(error?.message ?? "no trees came back");
    if (!features.length) return;
    for (const { attributes, geometry } of features) if (geometry) yield [attributes, geometry];
    after = features.at(-1).attributes.OBJECTID;
  }
}

/** The National Park Service's cherries at the Tidal Basin and in the parks around it. Most have no species, so those are flowering cherries and nothing more. */
export const cherries = {
  source: { name: "National Park Service, Cherry Trees, National Mall and Memorial Parks", license: "Public domain", url: "https://irma.nps.gov/DataStore/Reference/Profile/2308309", used: "Positions, heights and kinds of the cherry trees in the parks" },
  async read(box) {
    const out = [];
    for await (const [a, g] of rowsOf(CHERRIES, "1=1", "SCI_NM,CMMN_NM,CONDITION,TreeHeight,TreeNotes", box)) {
      if (/dead|stump/i.test(a.CONDITION ?? "") || /^\s*(dead|missing|stump)\b/i.test(a.TreeNotes ?? "")) continue;
      // Some rows have only a common name, and "Prunus" alone is one of the park's cherries.
      const said = (a.SCI_NM ?? "").trim(), garden = `${said} ${a.CMMN_NM ?? ""}`.match(/kwanzan|okame/i)?.[0], name = garden ? `Prunus '${garden}'` : /^prunus \S/i.test(said) ? said : "Flowering cherry";
      out.push({ lon: g.x, lat: g.y, tall: Math.round(10 * Math.min(15, Math.max(3, (a.TreeHeight || 18) * 0.3048))) / 10, shape: shapeOf(name) });
    }
    return out;
  },
};

/** The trees within the White House fence, which are on no open list of the city. `site/scripts/art/white-house-grounds.mjs` puts them on the map without building it again. */
export const grounds = {
  center: [38.897682706, -77.036559331],
  trees() {
    const { center: [lat, lon], trees } = JSON.parse(readFileSync(new URL("./data/us-washington-white-house-trees.json", import.meta.url), "utf8")), up = 111320, along = up * Math.cos((lat * Math.PI) / 180);
    return trees.map(([east, north, tall, species]) => ({ lon: lon + east / along, lat: lat + north / up, tall, shape: shapeOf(species) }));
  },
};

export default {
  // The city's trees along its streets. The National Park Service looks after the Mall and the Tidal Basin, so their trees aren't on this list.
  box: [38.79, -77.081, 38.93, -76.9], mostTrees: 145000,
  trees: {
    source: { name: "DC Urban Forestry, Street Trees", license: "CC BY 4.0", url: LIST, used: "Positions, heights and species of street trees" },
    async read(box) {
      const [s, w, n, e] = box, out = grounds.trees().filter((t) => t.lat > s && t.lat < n && t.lon > w && t.lon < e);
      for await (const [a, g] of rowsOf(LIST, "SCI_NM IS NOT NULL AND SCI_NM<>'No Tree'", "SCI_NM,DBH,MAX_CROWN_HEIGHT,TBOX_STAT,CONDITION", box)) if (stands(a)) out.push({ lon: g.x, lat: g.y, tall: tall(a), shape: shapeOf(a.SCI_NM) });
      return out;
    },
  },
};

import { speciesShape } from "../plants.mjs";
import { BANYAN, EVERGREEN } from "../../engine/tree-shapes.mjs";
import { getJson } from "../net.mjs";

/** Street figs here are mostly clipped Indian laurels. Draw them all with dense dark crowns, without the hanging roots of a banyan in Hawaiʻi. */
const shapeHere = (name) => { const shape = speciesShape(name); return shape === BANYAN ? EVERGREEN : shape; };

export default {
  box: [37.7, -122.53, 37.87, -122.35],
  trees: {
    source: { name: "San Francisco Public Works, Street Tree List", license: "Open Data Commons Public Domain Dedication and License", url: "https://data.sf.gov/d/tkzw-k3nq", used: "Positions and species of street trees. Their heights are estimated from the trunk size" },
    shapeSource: "Species of street trees",
    async read([s, w, n, e]) {
      const rows = await getJson(`https://data.sf.gov/resource/tkzw-k3nq.json?${new URLSearchParams({ $select: "species,mapdbh,latitude,longitude", $limit: "200000", $where: `planttype='Tree' and latitude between ${s} and ${n} and longitude between ${w} and ${e}` })}`);
      // The list includes empty planting sites. The trunk width, as in New York, is in inches.
      const trees = [];
      for (const row of rows) {
        const name = row.species?.split("::")[0].trim();
        if (!name || /^(planting |potential |pave|landscape |stump|shrub|basin)/i.test(name)) continue;
        trees.push({ lat: Number(row.latitude), lon: Number(row.longitude), tall: Math.min(24, 3 + 3.4 * Math.sqrt(Math.max(0, Number(row.mapdbh) || 4)) * 0.95), shape: shapeHere(name) });
      }
      return trees;
    },
  },
};

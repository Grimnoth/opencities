import { shapeOf } from "../../engine/tree-shapes.mjs";
import { AUSTRALIA, australiaGround } from "../australia.mjs";
import { getJson } from "../net.mjs";

export default {
  // Greater Sydney. The City of Sydney's trees cover only its own council area, around the center.
  box: [-34.1, 150.7, -33.6, 151.35], ground: australiaGround, groundSource: AUSTRALIA,
  trees: {
    source: { name: "City of Sydney, Trees", license: "CC BY 4.0", url: "https://services1.arcgis.com/cNVyNtjGVZybOQWZ/arcgis/rest/services/Trees/FeatureServer", used: "Positions, heights and species of trees in the City of Sydney council area" },
    async read([s, w, n, e]) {
      const out = [], PAGE = 2000;
      for (let from = 0; ; from += PAGE) {
        const { features, error, exceededTransferLimit } = await getJson(`https://services1.arcgis.com/cNVyNtjGVZybOQWZ/arcgis/rest/services/Trees/FeatureServer/0/query?${new URLSearchParams({ where: "Tree_Status='Tree'", geometry: [w, s, e, n].join(","), geometryType: "esriGeometryEnvelope", inSR: "4326", outSR: "4326", outFields: "TreeHeight,SpeciesName", orderByFields: "OBJECTID", resultOffset: from, resultRecordCount: PAGE, f: "json" })}`);
        if (!features) throw new Error(error?.message ?? "no trees came back");
        for (const { attributes: a, geometry: g } of features) if (g) out.push({ lon: g.x, lat: g.y, tall: a.TreeHeight > 1 && a.TreeHeight <= 45 ? Math.max(3, a.TreeHeight) : 6, shape: shapeOf(a.SpeciesName) });
        if (!exceededTransferLimit && features.length < PAGE) return out;
      }
    },
  },
};

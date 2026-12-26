import { shapeOf } from "../../engine/tree-shapes.mjs";
import { boxOf } from "../geo.mjs";
import { getJson } from "../net.mjs";

export default {
  box: [40.49, -74.26, 40.92, -73.7], tag: "nycdoitt:bin",
  source: { name: "NYC Office of Technology and Innovation, Building Footprints", license: "No restrictions (NYC Administrative Code 23-502)", url: "https://data.cityofnewyork.us/d/5zhs-2jue", used: "Heights of buildings that the map has no height for" },
  async read(numbers) {
    const out = new Map();
    for (let i = 0; i < numbers.length; i += 300) {
      const rows = await getJson(`https://data.cityofnewyork.us/resource/5zhs-2jue.json?${new URLSearchParams({ $select: "bin,height_roof", $limit: "5000", $where: `bin in (${numbers.slice(i, i + 300).map((n) => `'${n}'`).join(",")})` })}`);
      for (const r of rows) { const m = Number(r.height_roof) * 0.3048; if (m > 2) out.set(r.bin, Math.max(out.get(r.bin) ?? 0, m)); }
    }
    return out;
  },
  /** Large buildings by where they stand, for those the map gives no number. */
  async large([s, w, n, e]) {
    const rows = await getJson(`https://data.cityofnewyork.us/resource/5zhs-2jue.json?${new URLSearchParams({ $select: "height_roof,the_geom", $limit: "50000", $where: `shape_area > 1500 and within_box(the_geom,${n},${w},${s},${e})` })}`, { timeout: 60_000 });
    return rows.flatMap((r) => { const ring = r.the_geom?.coordinates?.[0]?.[0], m = Number(r.height_roof) * 0.3048; return ring && m > 2 ? [{ ring, box: boxOf(ring), m }] : []; });
  },
  trees: {
    source: { name: "NYC Parks, Forestry Tree Points", license: "No restrictions (NYC Administrative Code 23-502)", url: "https://data.cityofnewyork.us/d/hn5i-inap", used: "Positions and species of trees. Their heights are estimated from the trunk size" },
    async read([s, w, n, e]) {
      const rows = await getJson(`https://data.cityofnewyork.us/resource/hn5i-inap.json?${new URLSearchParams({ $select: "dbh,genusspecies,location", $limit: "400000", $where: `tpstructure='Full' and within_box(location,${n},${w},${s},${e})` })}`);
      // Trunk width in inches. City trees grow quickly at first, then mostly wider.
      return rows.filter((r) => r.location).map((r) => ({ lon: r.location.coordinates[0], lat: r.location.coordinates[1], tall: Math.min(24, 3 + 3.4 * Math.sqrt(Math.max(0, Number(r.dbh) || 4)) * 0.95), shape: shapeOf(r.genusspecies) }));
    },
  },
};

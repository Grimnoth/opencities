import { shapeOf } from "../plants.mjs";
import { boxOf } from "../geo.mjs";
import { getJson, RECENT } from "../net.mjs";

/** What the front of a listed row house is made of, in the words of houses.json. `other` is a building that the city lists as something else, such as a tenement. */
export const frontOf = (type = "", material = "") => (!/^(row|town) ?house|rowhouse/i.test(type) ? "other" : /brownstone|sandstone/i.test(material) ? "brownstone" : /limestone/i.test(material) ? "limestone" : /(buff|roman|tan|yellow|light).*brick/i.test(material) ? "pale-brick" : /brick/i.test(material) ? "brick" : /wood|frame|clapboard/i.test(material) ? "wood" : "row");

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
  years: [
    // The Landmarks Preservation Commission looked up every building in its historic districts. It also names owners, which are never asked for.
    {
      source: { name: "NYC Landmarks Preservation Commission", license: "No restrictions (NYC Administrative Code 23-502)", url: "https://data.cityofnewyork.us/d/gpmc-yuvp" },
      async read([s, w, n, e]) {
        const rows = await getJson(`https://data.cityofnewyork.us/resource/gpmc-yuvp.json?${new URLSearchParams({ $select: "date_low,date_high,circa,build_type,mat_prim,the_geom", $limit: "100000", $where: `within_box(the_geom,${n},${w},${s},${e})` })}`, { maxAge: RECENT });
        return rows.flatMap((r) => (r.the_geom?.coordinates ?? []).map(([ring]) => ({ year: Number(r.date_high), about: r.circa === "1" || r.date_high - r.date_low > 2, front: frontOf(r.build_type, r.mat_prim), ring })));
      },
    },
    // The city says that years before 2002 are right to about a decade: https://github.com/CityOfNewYork/nyc-geo-metadata/blob/master/Metadata/Metadata_BuildingFootprints.md
    {
      source: { name: "NYC Building Footprints", license: "No restrictions (NYC Administrative Code 23-502)", url: "https://data.cityofnewyork.us/d/5zhs-2jue" }, rough: 2002,
      async read([s, w, n, e]) {
        // In 16 pieces, because the whole of Manhattan in one answer takes minutes.
        const x = (i) => (w + ((e - w) * i) / 4).toFixed(6), y = (j) => (s + ((n - s) * j) / 4).toFixed(6), found = new Map();
        await Promise.all([0, 1, 2, 3].map(async (i) => { for (let j = 0; j < 4; j++) {
          const edge = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1], [i, j]].map(([a, b]) => `${x(a)} ${y(b)}`).join(",");
          for (const r of await getJson(`https://data.cityofnewyork.us/resource/5zhs-2jue.json?${new URLSearchParams({ $select: "doitt_id,construction_year,the_geom", $limit: "100000", $where: `construction_year > 0 and feature_code in ('2100','5110') and intersects(the_geom,'POLYGON((${edge}))')` })}`, { maxAge: RECENT })) found.set(r.doitt_id, r);
        } }));
        return [...found.values()].flatMap((r) => (r.the_geom?.coordinates ?? []).map(([ring]) => ({ year: Number(r.construction_year), ring })));
      },
    },
  ],
  trees: {
    source: { name: "NYC Parks, Forestry Tree Points", license: "No restrictions (NYC Administrative Code 23-502)", url: "https://data.cityofnewyork.us/d/hn5i-inap", used: "Positions and species of trees. Their heights are estimated from the trunk size" },
    async read([s, w, n, e]) {
      const rows = await getJson(`https://data.cityofnewyork.us/resource/hn5i-inap.json?${new URLSearchParams({ $select: "dbh,genusspecies,location", $limit: "400000", $where: `tpstructure='Full' and within_box(location,${n},${w},${s},${e})` })}`);
      // Trunk width in inches. City trees grow quickly at first, then mostly wider.
      return rows.filter((r) => r.location).map((r) => ({ lon: r.location.coordinates[0], lat: r.location.coordinates[1], tall: Math.min(24, 3 + 3.4 * Math.sqrt(Math.max(0, Number(r.dbh) || 4)) * 0.95), shape: shapeOf(r.genusspecies) }));
    },
  },
};

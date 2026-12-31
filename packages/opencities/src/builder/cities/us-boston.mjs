import { getBytes, getJson, RECENT } from "../net.mjs";
import { filesIn } from "../poland.mjs";

/** The fronts of row houses, in the words of houses.json. `other` is a building that the city lists as something else, such as a warehouse, and `flats` a small block of flats, often a row house that was divided. */
export const frontOf = (type = "", outside = "") => (/^(RM|RE|TH) /.test(type) ? (/brick|stone|brck/i.test(outside) ? "brick" : /frame|wood|vinyl|alum|asbestos|asphalt|shingle/i.test(outside) ? "wood" : "row") : /^11[12] /.test(type) ? "flats" : !type || /vacant|nobld/i.test(type) ? undefined : "other");
/** Years that stand for "unknown". Three of four row houses in the Back Bay have 1899 or 1900, though most are from the 1870s and 1880s, and 1999 comes up ten times as often as the years around it. */
const UNKNOWN = new Set([1899, 1900, 1999]);
const TAXES = "ee73430d-96c0-423e-ad21-c4cfb54c8961", LAND = "https://data.boston.gov/dataset/d0fe512c-80bd-4ed7-8582-c6ec38aedfa0/resource/905e3f0a-1b17-4105-a4dd-c6c3f04690cd/download/parcels_2025_geojson.zip", PAGE = 32000;

/** What the assessors say about each piece of land, by its number. Two flats on one piece that disagree by more than three years give none. */
export function byLand(rows) {
  const all = new Map();
  for (const r of rows) { const own = all.get(r.land); if (own) own.push(r); else all.set(r.land, [r]); }
  return new Map([...all].map(([land, own]) => {
    const years = own.map((r) => Number(r.year)).filter((y) => y && !UNKNOWN.has(y)), fronts = new Set(own.map((r) => frontOf(r.type ?? "", r.outside ?? "")).filter(Boolean));
    return [land, { year: years.length && Math.max(...years) - Math.min(...years) <= 3 ? years[0] : 0, front: fronts.size === 1 ? [...fronts][0] : undefined }];
  }));
}

export default {
  box: [42.22, -71.13, 42.4, -70.98],
  years: [
    // Most years are round numbers that the assessors estimated, so all of them are shown as "about". The table also names owners, which are never asked for.
    {
      source: { name: "City of Boston, Property Assessment", license: "Open Data Commons Public Domain Dedication and License", url: "https://data.boston.gov/dataset/property-assessment" }, rough: 9999,
      async read([s, w, n, e]) {
        const rows = [];
        for (let from = 0; from % PAGE === 0; ) {
          const sql = `SELECT "GIS_ID" AS land, "YR_BUILT" AS year, "BLDG_TYPE" AS type, "EXT_FNISHED" AS outside FROM "${TAXES}" GROUP BY 1, 2, 3, 4 ORDER BY 1, 2, 3, 4 LIMIT ${PAGE} OFFSET ${from}`;
          const page = (await getJson(`https://data.boston.gov/api/3/action/datastore_search_sql?${new URLSearchParams({ sql })}`, { maxAge: RECENT })).result.records;
          rows.push(...page); from += page.length;
          if (!page.length) break;
        }
        const known = byLand(rows), out = [];
        for (const { properties, geometry } of JSON.parse(filesIn(await getBytes(LAND))[0].read().toString("utf8")).features) {
          const said = known.get(properties.MAP_PAR_ID);
          if (!said || !geometry) continue;
          for (const [ring] of geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates) if (ring.some(([x, y]) => x > w && x < e && y > s && y < n)) out.push({ ...said, ring });
        }
        return out;
      },
    },
  ],
};

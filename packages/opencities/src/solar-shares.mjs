// How many houses have solar panels, from public figures. The map misses most panels in many countries, so `engine/solar-plan.ts` puts up the rest on ordinary houses, as an estimate.
// Each figure is for houses, not flats, unless `about` says otherwise. To add a country or a city, add its share with the page that says it. A place without one shows only the panels on the map.
const SCOUT = { source: "https://scoutdata.com/guides/homes-with-solar-by-state", checked: "2026-12-30", about: "Single-family homes whose roof shows panels from the air" };
const HECO = { source: "https://www.hawaiianelectric.com/nearly-half-of-all-oahu-single-family-homes-now-have-rooftop-solar-as-installations-continue-at-steady-pace", checked: "2026-12-30", about: "Single-family homes, September 2025" };
const BAYREN = { source: "https://www.bayren.org/sites/default/files/documents/2025/BayREN%20Detailed%20Building%20Characteristics%20Report_Final.pdf", checked: "2026-12-30", about: "All residential buildings of the county, table 6" };
const of = (from, shares) => Object.fromEntries(Object.entries(shares).map(([k, share]) => [k, { share, ...from }]));

/** Places with a figure of their own, which comes before their state's or country's. */
export const PLACES = {
  ...of(HECO, { "us/honolulu": 0.49, "us/laie": 0.49 }),
  ...of(BAYREN, { "us/san-francisco": 0.08 }),
  "nl/amsterdam": { share: 0.09, source: "https://www.zonneplan.nl/blog/zonnepanelen-per-gemeente-2026", checked: "2026-12-30", about: "All homes. The page says only that it is below 10%" },
};
/** States, by the country's code and the name in `region`. */
export const REGIONS = {
  us: of(SCOUT, {
    California: 0.2444, Nevada: 0.1825, Arizona: 0.153, "District of Columbia": 0.152, Connecticut: 0.1025, Massachusetts: 0.1, Colorado: 0.0978, Utah: 0.0925, "New Mexico": 0.0834, Florida: 0.0772, "New Jersey": 0.0769, "Rhode Island": 0.074,
    Maryland: 0.0617, "New York": 0.0522, Oregon: 0.0464, Texas: 0.0402, Vermont: 0.0369, Delaware: 0.035, "New Hampshire": 0.0296, Idaho: 0.0295, Illinois: 0.0278, Washington: 0.0256, Virginia: 0.0235, Montana: 0.0222, "South Carolina": 0.0206,
  }),
};
export const COUNTRIES = {
  au: { share: 0.4, source: "https://www.energycouncil.com.au/analysis/twenty-five-years-of-rooftop-solar-who-were-the-pioneers/", checked: "2026-12-30", about: "All dwellings, April 2025" },
  de: { share: 0.34, source: "https://www.kfw.de/PDF/Download-Center/Konzernthemen/Research/PDF-Dokumente-KfW-Energiewendebarometer/KfW-Energiewendebarometer-2025.pdf", checked: "2026-12-30", about: "Owners of houses with one or two homes, in a survey of 2025" },
  jp: { share: 0.117, source: "https://www.env.go.jp/earth/ondanka/kateico2tokei/energy/detail/03/", checked: "2026-12-30", about: "Detached houses, 2023" },
  nl: { share: 0.37, source: "https://www.zonneplan.nl/blog/zonnepanelen-per-gemeente-2026", checked: "2026-12-30", about: "All homes, 2025, from figures of CBS" },
};
/** The figure for a place, or nothing. */
export const shareOf = ({ id, region }) => PLACES[id] ?? REGIONS[id.split("/")[0]]?.[region] ?? COUNTRIES[id.split("/")[0]];

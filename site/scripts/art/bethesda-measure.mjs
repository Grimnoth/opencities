// The laser scans of Bethesda, Maryland. Three meet on its map: Montgomery County's of 2018, Virginia's of 2022 across the Potomac, and Washington, DC's of 2014.
// Run with: node site/scripts/art/bethesda-measure.mjs, in place of `npm run measure -- places/us/bethesda`, with BBBike's extract of Washington after it: .cache/WashingtonDC.osm.pbf. Another place in the county goes last, such as places/us/rockville.
// `npm run measure` by itself would take Maryland's newer scan of 2023, whose server lets nobody read 12.6 GB in less than a day. NOAA's store has the county's scan in small pieces.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import proj4 from "proj4";
import { measure } from "../../../packages/opencities/src/builder/measure.mjs";
import { cacheDir, getJson } from "../../../packages/opencities/src/builder/net.mjs";
import { refreshRoads } from "../../../packages/opencities/src/builder/refresh.mjs";
import { roadsIn } from "../../../packages/opencities/src/builder/streets.mjs";
import { addTrains } from "../../../packages/opencities/src/builder/trains.mjs";
import { covered, filesNear } from "../../../packages/opencities/src/builder/usgs.mjs";

const US = { name: "US Geological Survey 3DEP", license: "Public domain", url: "https://www.usgs.gov/3d-elevation-program" };
const COUNTY = { name: "Maryland-National Capital Park and Planning Commission, by NOAA", license: "No restrictions", url: "https://www.fisheries.noaa.gov/inport/item/64278" };
const STORE = "https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/entwine/geoid18/9235/", UTM = "+proj=utm +zone=18 +ellps=GRS80 +units=m +no_defs";
/** At depth 10 its points are 0.7 m apart. The few pieces above depth 6 are too wide to place with straight lines, and hold one point in a hundred. */
const FROM = 6, TO = 10;
/** Over Chevy Chase the scan has a band of echoes 450 m up, higher than anything stands here. Pieces that start above this many meters hold only those. */
const SKY = 340;

/** The pieces of the county's scan that a square map needs, as the plain files that the reader knows. */
async function piecesFor([lat, lon], half, say) {
  const kept = join(cacheDir, `noaa-9235-${lat}-${lon}-${half}.json`);
  if (!existsSync(kept)) {
    const { bounds } = await getJson(`${STORE}ept.json`), size = bounds[3] - bounds[0], [cx, cy] = proj4("WGS84", UTM).forward([lon, lat]), found = [], reach = half + 100;
    const boxOf = (key) => { const [d, x, y] = key.split("-").map(Number), wide = size / 2 ** d; return [bounds[0] + x * wide, bounds[1] + y * wide, bounds[0] + (x + 1) * wide, bounds[1] + (y + 1) * wide]; };
    for (let pages = ["0-0-0-0"]; pages.length; ) {
      const more = [];
      for (const page of await Promise.all(pages.map((p) => getJson(`${STORE}ept-hierarchy/${p}.json`)))) for (const [key, count] of Object.entries(page)) {
        const [w, s, e, n] = boxOf(key), depth = Number(key.split("-")[0]), low = bounds[2] + (Number(key.split("-")[3]) * size) / 2 ** depth;
        if (depth > TO || w > cx + reach || e < cx - reach || s > cy + reach || n < cy - reach) continue;
        if (count === -1) more.push(key); else if (count > 0 && depth >= FROM && low < SKY) found.push({ url: `${STORE}ept-data/${key}.laz`, box: [w, s, e, n] });
      }
      pages = more;
    }
    say(`Finding the sizes of ${found.length} pieces of the county's scan...`);
    const queue = [...found];
    await Promise.all(Array.from({ length: 32 }, async () => {
      for (let f; (f = queue.pop()); ) for (let tries = 0; !f.size; tries++) {
        const r = await fetch(f.url, { method: "HEAD", signal: AbortSignal.timeout(30_000) }).catch(() => null);
        if (r?.ok) f.size = Number(r.headers.get("content-length")); else if (tries > 4) throw new Error(`${f.url} answered ${r?.status}`); else await new Promise((d) => setTimeout(d, 1000 * 2 ** tries));
      }
    }));
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(kept, JSON.stringify(found));
  }
  const near = filesNear(JSON.parse(readFileSync(kept, "utf8")), UTM, [lat, lon], half);
  say(`The county's scan covers ${Math.round(covered(near, half) * 100)}% of the map.`);
  return near.map((f) => ({ ...f, up: 1 }));
}
const folder = process.argv[3] ?? "places/us/bethesda", extract = process.argv[2];
/** Only Bethesda reaches past Maryland. */
const others = folder.endsWith("/bethesda");
const scansFor = async (center, half, say) => [
  { name: "MNCPPC_Montgomery_PG_2018", year: 2018, source: COUNTY, files: await piecesFor(center, half, say) },
  ...(others ? [{ name: "VA_NorthernVA_1_B22", year: 2022, source: US }, { name: "USGS_LPC_MD_VA_Sandy_NCR_2014_LAS_2015", year: 2014, source: US }] : []),
];
const made = await measure(folder, console.log, { scansFor });
made.save();
// The credit that it wrote names the first scan only.
const file = join(folder, "place.json"), place = JSON.parse(readFileSync(file, "utf8")), used = "Building heights, ground heights and trees from the";
place.sources = [...place.sources.filter((s) => s.url !== COUNTY.url && s.url !== US.url), { ...COUNTY, used: `${used} 2018 laser scan` }, ...(others ? [{ ...US, used: `${used} 2022 and 2014 laser scans, for Virginia and Washington, DC` }] : [])];
writeFileSync(file, `${JSON.stringify(place, null, 2)}\n`);
await refreshRoads(folder, console.log, extract && roadsIn(extract));
await addTrains(folder, console.log, { extract });
console.log(JSON.stringify(made.counts), "Probably built since the scan:", made.newer.map((n) => n.map((v) => (typeof v === "number" ? Math.round(v) : v)).join(" ")).join(", "), "Open ground in the scan:", made.empty.join(", "));

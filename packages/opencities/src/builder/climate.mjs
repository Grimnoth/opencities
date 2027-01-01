// The usual weather of any spot on land, for how its wild grass looks: the averages of 1991 to 2020 from ERA5, in squares of a quarter of a degree, as the World Bank shares them.
import { getBytes } from "./net.mjs";

const FILES = "https://wbg-cckp.s3.amazonaws.com/data/era5-x0.25";
/** The credit for it. */
export const CLIMATE = { name: "World Bank Climate Change Knowledge Portal, ERA5 0.25 degree (contains modified Copernicus Climate Change Service information)", license: "CC BY 4.0", url: "https://datacatalog.worldbank.org/search/dataset/0065626/climate-change-knowledge-portal-observed-climate-data-era5-0-25-degree", used: "Average rain and warmth, for how wild grass looks" };
/** How the numbers lie in a file: for each month 8 bytes with its date, then 721 rows from the south pole up, each with 1,440 columns from 180° west. */
const ROWS = 721, COLUMNS = 1440, MONTH = ROWS * COLUMNS * 4;

/** Where the numbers start, from the top of a file. Its list of contents gives the size of a month, and then the place of the first. */
export function startOf(head) {
  const size = Buffer.alloc(4), at = (size.writeUInt32BE(MONTH), head.indexOf(size));
  if (head.toString("latin1", 0, 4) !== "CDF\x01" || at < 0) throw new Error("The climate file came in another form.");
  return head.readUInt32BE(at + 4);
}

/** How far the number of one month and spot is from there. */
export const placeOf = (month, lat, lon) => month * (MONTH + 8) + 4 * (Math.round((lat + 90) * 4) * COLUMNS + (Math.round((lon + 180) * 4) % COLUMNS));

/** Average millimeters of rain and degrees Celsius of each month from January to December. `get` reads some bytes of an address. */
export async function climateOf([lat, lon], get = (url, range) => getBytes(url, { range, timeout: 60_000 })) {
  const year = async (kind) => {
    const url = `${FILES}/${kind}/era5-x0.25-historical/climatology-${kind}-monthly-mean_era5-x0.25_era5-x0.25-historical_climatology_mean_1991-2020.nc`;
    const start = startOf(await get(url, [0, 8192]));
    return Promise.all(Array.from({ length: 12 }, async (_, m) => (await get(url, [start + placeOf(m, lat, lon), 4])).readFloatBE(0)));
  };
  const [rain, warm] = [await year("pr"), await year("tas")];
  if (![...rain, ...warm].every((n) => Math.abs(n) < 5000)) throw new Error("The climate file has no numbers for this spot.");
  return { rain: rain.map((n) => Math.max(0, Math.round(n))), warm: warm.map((n) => Math.round(n * 10) / 10) };
}

// Building heights from Google's Open Buildings 2.5D Temporal, which works them out from Sentinel-2 satellite pictures for most of Africa, South and Southeast Asia and Latin America, one picture for each year from 2016 to 2023.
// They are good to a few meters at best and stop at 100 m, so they only fill in what the map doesn't say. Compare them with known heights before using them for a city: in Addis Ababa the middle of 131 buildings of about 14 m reads 15 m, but in Lagos four floors came out at 8.5 m.
import { inflateSync } from "node:zlib";
import proj4 from "proj4";
import { heightsIn } from "./copernicus.mjs";
import { unpack } from "./gedtm.mjs";
import { METERS } from "./geo.mjs";
import { getBytes, getJson } from "./net.mjs";
import { levelsOf } from "./newzealand.mjs";

const BUCKET = "https://storage.googleapis.com/open-buildings-temporal-data/v1/manifests/";
/** Meters in a pixel. The files have half a meter, but the satellite saw about 4 m. */
const CELL = 2;
/** Fewer spots than this say too little about a roof, and below this height, in meters, nothing stood there in 2023. */
const FEW = 5, NOTHING = 2;
/** From about three floors up, a house shapes its street, so it isn't joined into a block. */
const TALL = 10;

/** The addresses of the files that reach into a box of [west, south, east, north], in meters on the manifest's grid. */
export const filesIn = ({ uriPrefix, tilesets }, [w, s, e, n]) => tilesets.flatMap((t) => t.sources).filter(({ affineTransform: a, dimensions: d }) => a.translateX < e && a.translateX + d.width * a.scaleX > w && a.translateY > s && a.translateY + d.height * a.scaleY < n).map((f) => (uriPrefix + f.uris[0]).replace("gs://", "https://storage.googleapis.com/"));

/** The height of a roof from all heights inside its outline, sorted. A quarter from the top, because the edges blur into the street. Null where that says nothing. */
export function topOf(all) {
  const m = all.length < FEW ? 0 : all[Math.floor(all.length * 0.75)];
  return m < NOTHING ? null : Math.round(m * 10) / 10;
}

/** What the heights from 2023 can't know: ruins, bare roofs, and what was built later. */
const unsure = (t) => /^(ruins|construction|roof|carport)$/.test(t.building ?? "") || Boolean(t.ruins || t.historic === "ruins") || parseInt(t.start_date?.match(/\d{4}/)?.[0] ?? "0", 10) >= 2023;

/** Gives a height to buildings that have neither a height nor floors on the map. The shape uses it, and the panel doesn't show it. Returns how many got one. */
export function addTops(buildings, at) {
  let added = 0;
  for (const b of buildings) {
    const t = b.tags ?? {}, ring = (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((p) => [p.lon, p.lat]);
    if (parseFloat(t.height) > 0 || parseFloat(t["building:levels"]) > 0 || unsure(t) || ring.length < 4) continue;
    const m = topOf(heightsIn(ring, at, CELL));
    if (m === null) continue;
    b.tags = { ...t, height: String(m) };
    b.middle = "rough";
    added++;
  }
  return added;
}

/** The same for houses from elsewhere, as `overturePieces` gives them. */
export const withTops = (pieces, at) => pieces.map((q) => { const m = topOf(heightsIn(q.ring, at, CELL)); return m === null ? q : { ...q, m, ...(m >= TALL && { own: true }) }; });

/** The grid of a UTM zone, in meters. `south` is for places south of the equator. */
export const gridOf = ({ zone, south }) => proj4("WGS84", `+proj=utm +zone=${zone} ${south ? "+south " : ""}+datum=WGS84 +units=m +no_defs`);

/** Reads the heights inside a box of [south, west, north, east], as a function of latitude and longitude. `manifest` names the list of files for one part of the world and one year, `zone` is its UTM zone, and `south` says that it lies south of the equator. */
export async function openTops({ manifest, zone, south }, [s, w, n, e]) {
  const grid = gridOf({ zone, south }), corners = [[w, s], [e, s], [w, n], [e, n]].map((c) => grid.forward(c)), xs = corners.map((c) => c[0]), ys = corners.map((c) => c[1]);
  const box = [Math.min(...xs) - 50, Math.min(...ys) - 50, Math.max(...xs) + 50, Math.max(...ys) + 50], files = [], jobs = [];
  for (const url of filesIn(await getJson(BUCKET + manifest), box)) {
    const piece = (at, long) => getBytes(url, { range: [at, long], timeout: 60_000 }), levels = await levelsOf(await piece(0, 65536), piece);
    const l = levels.reduce((a, b) => (Math.abs(b.cell - CELL) < Math.abs(a.cell - CELL) ? b : a)), row = Math.ceil(l.width / l.tile), each = row * Math.ceil(l.height / l.tile), tiles = new Map();
    if (l.packing !== 8 && l.packing !== 32946) throw new Error(`Google's heights are packed in a way that can't be read here (${l.packing}).`);
    files.push({ ...l, row, tiles });
    for (let i = 0; i < each; i++) {
      const size = l.cell * l.tile, a = l.west + (i % row) * size, b = l.north - Math.floor(i / row) * size, k = each + i;
      // The second of its three layers holds the heights.
      if (l.sizes[k] && a < box[2] && a + size > box[0] && b > box[1] && b - size < box[3]) jobs.push(async () => { tiles.set(i, unpack(inflateSync(await piece(l.starts[k], l.sizes[k])), l.tile, { predictor: 3, bytes: 4, float: true })); });
    }
  }
  // Six at a time, to be polite.
  await Promise.all(Array.from({ length: 6 }, async () => { for (let job; (job = jobs.pop()); ) await job(); }));
  return (lat, lon) => {
    const [x, y] = grid.forward([lon, lat]);
    for (const f of files) {
      const c = Math.floor((x - f.west) / f.cell), r = Math.floor((f.north - y) / f.cell);
      if (c < 0 || r < 0 || c >= f.width || r >= f.height) continue;
      const v = f.tiles.get(Math.floor(r / f.tile) * f.row + Math.floor(c / f.tile))?.[(r % f.tile) * f.tile + (c % f.tile)];
      if (v > -90) return v;
    }
    return null;
  };
}

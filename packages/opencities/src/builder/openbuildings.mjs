// Building heights from Google's Open Buildings 2.5D Temporal, which works them out from Sentinel-2 satellite pictures for most of Africa, South and Southeast Asia and Latin America, one picture for each year from 2016 to 2023.
// They are good to a few meters at best and stop at 100 m, so they only fill in what the map doesn't say. Compare them with known heights before using them for a city: in Addis Ababa the middle of 131 buildings of about 14 m reads 15 m, but in Lagos four floors came out at 8.5 m.
import { inflateSync } from "node:zlib";
import proj4 from "proj4";
import { heightsIn } from "./copernicus.mjs";
import { unpack } from "./gedtm.mjs";
import { METERS } from "./geo.mjs";
import { getBytes, getJson } from "./net.mjs";
import { levelsOf } from "./newzealand.mjs";

const BUCKET = "https://storage.googleapis.com/open-buildings-temporal-data/v1/manifests/", LIST = "https://storage.googleapis.com/storage/v1/b/open-buildings-temporal-data/o?prefix=v1/manifests/&maxResults=1000&fields=items(name),nextPageToken";
/** The newest year. */
const YEAR = "2023_06_30";
export const GOOGLE_TOPS = { name: "Google Research, Open Buildings 2.5D Temporal (2023)", license: "CC BY 4.0, also offered under ODbL-1.0", url: "https://sites.research.google/gr/open-buildings/temporal/", used: "Heights that nobody recorded" };
/** Meters in a pixel. The files have half a meter, but the satellite saw about 4 m. */
const CELL = 2;
/** Fewer spots than this say too little about a roof, and below this height, in meters, the satellite saw a yard, a building site or nothing. Where it reads less over a building whose height is known, that is usually 6 m or more (tested in Santiago, Kathmandu, Lagos and Singapore). */
const FEW = 5, NOTHING = 3;
/** From about three floors up, a house shapes its street, so it isn't joined into a block. */
const TALL = 10;

/** The addresses of the files that reach into a box of [west, south, east, north], in meters on the manifest's grid. */
export const filesIn = ({ uriPrefix, tilesets }, [w, s, e, n]) => tilesets.flatMap((t) => t.sources).filter(({ affineTransform: a, dimensions: d }) => a.translateX < e && a.translateX + d.width * a.scaleX > w && a.translateY > s && a.translateY + d.height * a.scaleY < n).map((f) => (uriPrefix + f.uris[0]).replace("gs://", "https://storage.googleapis.com/"));

/** The height of a roof from all heights inside its outline, sorted. A quarter from the top, because the edges blur into the street. Null where that says nothing. */
export function topOf(all) {
  const m = all.length < FEW ? 0 : all[Math.floor(all.length * 0.75)];
  return m < NOTHING ? null : Math.round(m * 10) / 10;
}

/** Below this size, in square meters, a building may only stand beside a tower and read the tower's height. So it gets at most three times its own width, or 10 m. */
const SMALL = 250, SLIM = 3, LOW = 10;
const sizeOf = (ring) => { const [x0, y0] = ring[0], k = Math.cos((y0 * Math.PI) / 180); return (Math.abs(ring.reduce((sum, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return sum + (x - x0) * (b - y0) - (a - x0) * (y - y0); }, 0)) / 2) * k * METERS ** 2; };

/** A height that a building of this size may have. */
const limited = (m, size) => (size >= SMALL ? m : Math.min(m, Math.round(Math.max(LOW, Math.sqrt(size) * SLIM) * 10) / 10));

/** The height of the roof over an outline of [longitude, latitude] corners, or null. `at` gives the satellite's height at a spot. */
export function topIn(ring, at) {
  const m = topOf(heightsIn(ring, at, CELL));
  return m === null ? null : limited(m, sizeOf(ring));
}

/** Where the sizes of buildings change, in square meters, how many known heights it takes to correct a size, by how much at most, and what share of the error that must take away. */
const SIZES = [250, 900], ENOUGH = 100, LEAST = 0.75, MOST = 1.65, WORTH = 0.95;
const classOf = (size) => SIZES.filter((s) => size >= s).length, middleOf = (list) => list.sort((a, b) => a - b)[list.length >> 1];
/** The satellite reads too low over the narrow houses of Kathmandu and too high among the towers of Santiago. So where enough heights are known, the middle of how far off it is there corrects the rest. `known` lists `{ ring, m }`. Gives a function like `topIn`.
 *  Tested on December 30, 2026 with half of the known heights in 26 cities against the other half: in Kathmandu the average error of small houses fell from 3.9 to 3.2 m, and of middle-sized buildings in Santiago from 4.8 to 3.2 m. */
export function corrected(known, at) {
  const lists = [[], [], []];
  for (const { ring, m } of known) { const top = topIn(ring, at); if (top !== null) lists[classOf(sizeOf(ring))].push([m, top]); }
  const ways = lists.map((l) => {
    const same = { k: 1, to: (m) => m };
    if (l.length < ENOUGH) return same;
    // A tower is read too low by about as many meters as an ordinary house there, and not by as large a share.
    const k = Math.min(MOST, Math.max(LEAST, middleOf(l.map(([m, top]) => m / top)))), usual = middleOf(l.map(([, top]) => top)), to = (m) => (k > 1 ? m + Math.min(m, usual) * (k - 1) : m * k);
    const off = (way) => l.reduce((sum, [m, top]) => sum + Math.abs(m - way(top)), 0);
    return off(to) < off(same.to) * WORTH ? { k, to } : same;
  });
  return Object.assign((ring) => {
    const m = topIn(ring, at), size = sizeOf(ring);
    return m === null ? null : limited(Math.max(NOTHING, Math.round(ways[classOf(size)].to(m) * 10) / 10), size);
  }, { by: ways.map((w) => w.k) });
}

/** What the heights from 2023 can't know: ruins, bare roofs, and what was built later. */
const unsure = (t) => /^(ruins|construction|roof|carport)$/.test(t.building ?? "") || Boolean(t.ruins || t.historic === "ruins") || parseInt(t.start_date?.match(/\d{4}/)?.[0] ?? "0", 10) >= 2023;

/** These have at least two floors, so a satellite that reads less, in meters, saw their building site. */
const STORIED = /^(apartments|office|hotel|hospital|dormitory)$/, TWO = 6;

/** Gives a height to buildings that have neither a height nor floors on the map. The shape uses it, and the panel doesn't show it. Returns how many got one. */
export function addTops(buildings, at, top = (ring) => topIn(ring, at)) {
  let added = 0;
  for (const b of buildings) {
    const t = b.tags ?? {}, ring = (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((p) => [p.lon, p.lat]);
    if (parseFloat(t.height) > 0 || parseFloat(t["building:levels"]) > 0 || unsure(t) || ring.length < 4) continue;
    const m = top(ring);
    if (m === null || (m < TWO && STORIED.test(t.building ?? ""))) continue;
    b.tags = { ...t, height: String(m) };
    b.middle = "rough";
    added++;
  }
  return added;
}

/** The same for houses from elsewhere, as `overturePieces` gives them. */
export const withTops = (pieces, at, top = (ring) => topIn(ring, at)) => pieces.map((q) => { const m = top(q.ring); return m === null ? q : { ...q, m, ...(m >= TALL && { own: true }) }; });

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

/** The box of a place on a manifest's grid, as [west, south, east, north] in meters. */
const boxOn = (grid, [s, w, n, e]) => { const c = [[w, s], [e, s], [w, n], [e, n]].map((q) => grid.forward(q)), xs = c.map((q) => q[0]), ys = c.map((q) => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };

/** The manifests that may cover a box of [south, west, north, east], with the zone that each counts in. Their names say so, as `31_EPSG_32647_2023_06_30.json` does for zone 47 north of the equator. */
export function manifestsFor(names, [s, w, n, e]) {
  const zones = new Set([w, e].map((lon) => Math.floor((lon + 180) / 6) + 1));
  return names.flatMap((manifest) => {
    const [, half, zone] = manifest.match(new RegExp(`_EPSG_32([67])(\\d\\d)_${YEAR}\\.json$`)) ?? [], south = half === "7";
    return zones.has(Number(zone)) && (south ? s < 0 : n > 0) ? [{ manifest, zone: `${Number(zone)}${south ? " +south" : ""}` }] : [];
  });
}

/** Reads the heights inside a box anywhere that Google has looked, or gives null elsewhere. It covers most of Africa, South and Southeast Asia, Latin America and the Caribbean. */
export async function topsHere(box) {
  const names = [], found = [];
  for (let next = ""; next !== undefined; ) { const page = await getJson(LIST + (next && `&pageToken=${encodeURIComponent(next)}`)); names.push(...page.items.map((o) => o.name.split("/").at(-1))); next = page.nextPageToken; }
  for (const m of manifestsFor(names, box)) if (filesIn(await getJson(BUCKET + m.manifest), boxOn(gridOf(m), box)).length) found.push(await openTops(m, box));
  return found.length ? (lat, lon) => { for (const at of found) { const v = at(lat, lon); if (v !== null) return v; } return null; } : null;
}

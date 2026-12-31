// Towns in the wooded valleys of British Columbia, measured in Canada's laser scan: Fernie, Squamish and Whistler use it. Tall conifers lean over their houses, and the scan reaches only part of the way up the slopes.
import sharp from "sharp";
import { above, canada, heights, HRDEM } from "./canada.mjs";
import { withoutGone } from "./cities/ca-saint-john.mjs";
import { decksIn } from "./england.mjs";
import { area, METERS, project, tidy } from "./geo.mjs";
import { remeasured, trusted, withoutTrees } from "./lidarbc.mjs";
import { cells } from "./measure.mjs";
import { getBytes } from "./net.mjs";
import { overturePieces } from "./overture.mjs";
import { fitRoofs } from "./prague.mjs";
import { unmapped } from "./rio.mjs";
import { EMPTY, lowered, roughness } from "./scotland.mjs";
import { CONE, ROUND } from "../engine/tree-shapes.mjs";

const roll = (n) => { const x = Math.sin((n % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };
const outer = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean);
const lineOf = (b) => outer(b).map((q) => [q.lon, q.lat]);

/**
 * Takes the crowns that hang over roofs out of a scan, so a cabin under a spruce doesn't become a tower. A crown is uneven, and stands above the even part of the roof. Those spots get the height of the nearest even one.
 * A roof with less than a quarter of it in sight has no height at all, and keeps the usual one for its size. So has a house whose even part stands over 12 m high, unless the map says it is that tall. A large building only loses what stands over `tallest` meters, and one with a map id above `since` loses its height if most of what the laser saw there is leaves. Writes over `up`, and returns what puts it back, because the trees are read from the same grid.
 */
export function withoutCrowns(buildings, { up, n, half, center }, { largest = 3600, uneven = 3, since = Infinity, tallest = Infinity } = {}) {
  const { to } = project(center), before = new Map(), set = (k, v) => { if (!before.has(k)) before.set(k, up[k]); up[k] = v; };
  let cleared = 0, hidden = 0;
  for (const b of buildings) {
    const ring = tidy(outer(b).map(to));
    if (!ring || /^(church|cathedral|chapel)$/.test(b.tags?.building) || b.tags?.amenity === "place_of_worship") continue;
    const mine = new Set(), big = Math.abs(area(ring)) > largest;
    cells(ring, half, n, (k) => mine.add(k));
    const seen = [...mine].filter((k) => up[k] >= 20);
    if (seen.length < 6) continue;
    const even = seen.filter((k) => roughness(up, n, k) < uneven), low = even.map((k) => up[k]).sort((x, y) => x - y)[Math.floor(even.length * 0.4)];
    // The ground was still a forest when it was flown, and what stands there now is newer.
    if (big && b.id > since && even.length < seen.length * 0.5) { for (const k of mine) set(k, EMPTY); hidden++; continue; }
    const floors = parseFloat(b.tags?.["building:levels"]) || 0, tall = parseFloat(b.tags?.height) || floors * 3.4;
    // A house this tall is the wood over it.
    if (!big && low > Math.max(120, tall * 14)) { for (const k of mine) set(k, EMPTY); hidden++; continue; }
    const keep = new Set(big ? seen.filter((k) => up[k] <= tallest * 10) : even.filter((k) => up[k] <= low + 45)), crown = seen.filter((k) => !keep.has(k) && (big || even.length < 6 || up[k] > low + 15));
    if (!crown.length) continue;
    if (keep.size < Math.max(6, seen.length * 0.25)) { for (const k of mine) set(k, EMPTY); hidden++; continue; }
    cleared++;
    if (big) { for (const k of crown) set(k, low); continue; }
    // From the even roof outward, one meter at a time.
    const waiting = new Set(crown);
    for (let edge = [...keep]; edge.length && waiting.size; ) {
      const next = [];
      for (const k of edge) for (const d of [1, -1, n, -n]) if (waiting.delete(k + d)) { set(k + d, up[k]); next.push(k + d); }
      edge = next;
    }
    for (const k of waiting) set(k, low);
  }
  return Object.assign(() => { for (const [k, v] of before) up[k] = v; }, { cleared, hidden });
}

/**
 * Typical trees for the slopes that the scan leaves out, where a satellite sees a forest. `red` and `infrared` are how much light a spot reflects, from 0 to 1: leaves are dark in red and bright in infrared, and grass on a ski run is brighter still than needles. `known` says whether the scan covers a spot, and `near` how much a tree counts there. `most` are planted at the most.
 */
export function woodsBeyond({ size, red, infrared }, [south, west, north, east], known, near, most) {
  const spots = [];
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    const k = r * size + c, R = red[k], N = infrared[k];
    if (!(N > 0.08 && N < 0.31 && (N - R) / (N + R) > 0.6)) continue;
    const lat = north - ((r + roll(k * 3 + 1)) / size) * (north - south), lon = west + ((c + roll(k * 5 + 2)) / size) * (east - west);
    if (!known(lat, lon)) spots.push([lat, lon, near(lat, lon), k]);
  }
  let by = 1;
  while (by > 0.001 && spots.reduce((s, q) => s + Math.min(1, by * q[2]), 0) > most) by *= 0.95;
  return spots.filter((q) => roll(q[3] * 11 + 4) < by * q[2]).map(([lat, lon, , k]) => ({ lat, lon, tall: 12 + 14 * roll(k * 13 + 5) }));
}
/**
 * The scan's own trees from `seen`, which is given how many may be planted, and typical ones on the slopes it leaves out, marked `beyond`. `light` reads the satellite, and `box`, `known` and `near` are as in `woodsBeyond`. Where the satellite can't be read, the scan's trees stay and those slopes are bare.
 */
export async function withSlopes(seen, light, { box, known, near, most, say = () => {} }) {
  const far = await light().then((l) => woodsBeyond(l, box, known, near, most * 0.3)).catch((e) => (say(`Woods beyond the scan couldn't be read from the satellite, so none are planted there: ${e.message}`), []));
  return [...(await seen(most - far.length)), ...far.map((t) => ({ ...t, beyond: true }))];
}

/** Who to credit for the trees that `withSlopes` planted beyond the scan, on the day of the pictures in `day`. */
export const slopesCredit = (trees, day) => (trees.some((t) => t.beyond) ? [{ name: `Contains modified Copernicus Sentinel data ${day[0].match(/_(\d{4})\d{4}T/)[1]}`, license: "Copernicus Sentinel data terms (free, full and open)", url: "https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice", used: "Where trees stand beyond the laser scan" }] : []);

/** One day's red and infrared light from Sentinel-2 over a box, about 10 m in a pixel. */
async function lightOf(items, [s, w, n, e], size = 1300) {
  const red = new Float32Array(size * size), infrared = new Float32Array(size * size);
  for (const item of items) {
    const url = `https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/${[w, s, e, n].map((v) => v.toFixed(6)).join(",")}/${size}x${size}.png?${new URLSearchParams([["collection", "sentinel-2-l2a"], ["item", item], ["assets", "B04"], ["assets", "B08"], ["assets", "B08"], ["rescale", "1000,6000"], ["nodata", "0"], ["resampling", "bilinear"], ["reproject", "bilinear"]])}`;
    const { data, info } = await sharp(await getBytes(url)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let k = 0; k < size * size; k++) if (data[k * info.channels + 3] > 0) { red[k] = data[k * info.channels] / 510; infrared[k] = data[k * info.channels + 1] / 510; }
  }
  return { size, red, infrared };
}

export const OVERTURE = { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints", license: "ODbL-1.0", url: "https://docs.overturemaps.org/attribution/", used: "Buildings that OpenStreetMap doesn't have" };

/** Buildings of 45 m² or more that the map lacks: those in `seen`, whose outlines were read off the scan, and then those that Microsoft found in aerial photos, the only ones that `OVERTURE` credits. `settled` moves a piece onto its roof in the scan, or leaves it out where nothing stands. `houses` are to be fitted with roofs beside the map's own, and `standing` then gives those that have one. A piece of `seen` always keeps its own outline, and can give a `height` where a crane or an open frame misleads the scan. */
export async function lacking(buildings, box, { center, say, settled, seen = [], pieces = overturePieces }) {
  // `area` takes half meters and gives square meters.
  const west = METERS * Math.cos((center[0] * Math.PI) / 180), size = (ring) => Math.abs(area(ring.map(([lon, lat]) => [lon * west * 2, lat * METERS * 2])));
  const taken = buildings.map(lineOf).filter((l) => l.length > 3), own = unmapped(seen.map(({ outline, height }) => ({ ring: outline.map(([lat, lon]) => [lon, lat]), height, main: true })), taken);
  const all = [...own.map((q) => ({ ...q, own: true })), ...unmapped(await settled((await pieces(box, say)).filter((q) => q.found === "Microsoft"), box, center), [...taken, ...own.map((q) => q.ring)])].filter((q) => size(q.ring) >= 45);
  const houses = all.map(({ ring }, i) => ({ type: "way", id: i + 1, tags: { building: "house" }, geometry: [...ring, ring[0]].map(([lon, lat]) => ({ lat, lon })) }));
  const standing = () => all.flatMap(({ ring, height, own }, i) => {
    const { official, tags } = houses[i], m = height ?? (Number(tags.height) || undefined);
    return official?.rise || m >= 2.2 ? [{ ring, m, official: height ? undefined : official, ...(own && { own }) }] : [];
  });
  return { houses, standing };
}

/**
 * What a town's file in `cities/` gives the builder. `moved` is how many meters east and north the map lies from the scan. `streets` are its built-up parts, each a spot and how far it goes in meters: woods hold far more trees than a map has room for, so those along the streets count four times.
 * `flown` says when the scan was made. A building with a map id above `since` may be newer than that, because OpenStreetMap numbers its outlines in order. An older one where the laser saw bare ground was torn down. `tallest` is how many meters no roof in town reaches, so anything higher is a tree. `day` lists the Sentinel-2 pictures of one clear summer day, which show the woods beyond the scan. `conifers` is the share of them among the trees in town and outside it.
 */
export function valley({ box: BOX, moved, streets, flown, since, tallest, day, step = 12, conifers = [0.45, 0.9] }) {
  const scan = canada({ moved }), WEST = METERS * Math.cos((((BOX[0] + BOX[2]) / 2) * Math.PI) / 180);
  const built = (lat, lon) => streets.some(([a, b, far]) => Math.hypot((lon - b) * WEST, (lat - a) * METERS) < far), halfOf = (box) => Math.ceil(((box[2] - box[0]) * METERS) / 2) + 40;

  /** Roofs for the map's buildings, and for those that Microsoft found in aerial photos and the map lacks. Where the laser saw nothing stand, there is no building. A shed is left out. */
  async function roofs(buildings, box, options) {
    const { center, drawn = [], say = () => {} } = options, grid = { ...(await above(center, halfOf(box), moved)), center };
    say(`${withoutGone(buildings, grid, since)} buildings on the map were gone when the scan was made.`);
    const lacked = await lacking(buildings, box, { center, say, settled: scan.settled }), all = [...buildings, ...lacked.houses];
    const back = withoutCrowns(all, grid, { since, tallest });
    say(`Trees were taken off ${back.cleared} roofs, and hide ${back.hidden} more.`);
    remeasured(drawn, grid);
    const restore = trusted(buildings, grid), fitted = lowered(all, fitRoofs(all, { ...grid, drawn, say, paint: () => "", whose: "laser scan", newer: true, stepped: true })), own = new Set(buildings.map((b) => b.id));
    restore(fitted.sections);
    back();
    return {
      ...fitted, sections: withoutTrees(fitted.sections.filter((s) => own.has(Math.floor(s.id / 100))), buildings, grid),
      houses: lacked.standing(),
    };
  }

  /** How high raised roads stand, read from the scan where the map has a bridge. */
  async function bridges(box) {
    const center = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], half = halfOf(box), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
    const at = decksIn(await heights("ground", center, half, moved), await heights("top", center, half, moved), { half, low: 0, tallest: 45 });
    return (lat, lon, expected) => at((lon - center[1]) * kx, (lat - center[0]) * METERS, expected);
  }

  /** Treetops from the scan, and typical trees on the slopes that it leaves out, most of them close to the houses. */
  async function plant(box, say) {
    const MOST = 90000, center = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], half = halfOf(box), kx = METERS * Math.cos((center[0] * Math.PI) / 180), { up, n } = await heights("top", center, half, moved);
    const known = (lat, lon) => { const c = Math.floor((lon - center[1]) * kx + half), r = Math.floor(half - (lat - center[0]) * METERS); return c < 0 || r < 0 || c >= n || r >= n || up[r * n + c] !== EMPTY; };
    const seen = (most) => scan.trees({ most, worth: (lat, lon) => (built(lat, lon) ? 4 : 1) })(box);
    const all = await withSlopes(seen, () => lightOf(day, box), { box, known, near: (lat, lon) => (built(lat, lon) ? 1 : 0.12), most: MOST, say });
    return all.map((t, k) => ({ ...t, shape: roll(k * 7 + 3) < conifers[built(t.lat, t.lon) ? 0 : 1] ? CONE : ROUND }));
  }

  return {
    box: BOX, mostTrees: 90000, ground: scan.ground, mountains: true, peaks: true, falls: true, step, hilly: true, roofs, bridges,
    groundSource: { ...HRDEM, used: `Bare ground, and heights and shapes of roofs, ${flown}` },
    source: OVERTURE,
    // Conifers cover the slopes, and broad leaves are common in town and along the river. The scan can't tell them apart, so these shares are a guess.
    trees: { source: { ...HRDEM, used: "Positions and heights of trees" }, also: (trees) => slopesCredit(trees, day), read: plant, every: true },
  };
}

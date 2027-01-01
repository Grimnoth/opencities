// The photo around Kyoto. Japan's aerial photos are sharp, but over Kyoto they are pieced together from five flights of different colors, so square seams cross the city and its hills.
// One clear day from a satellite gives the color, and the aerial photos add only the fine detail that a satellite can't see, as around Mount Fuji.
import sharp from "sharp";
import { fromTiles, sharpen } from "./japan.mjs";
import { formOf } from "./lazio.mjs";
import { boxOf, inside, middle } from "./geo.mjs";
import { GROUNDS } from "./kyoto-grounds.mjs";
import { getBytes } from "./net.mjs";

/** Around Kyoto, [south, west, north, east]. */
export const KYOTO = [34.85, 135.6, 35.15, 135.9];
/** May 4, 2024: hardly a cloud, and every tree in fresh leaf. */
export const DAY = "S2A_MSIL2A_20240504T013651_R117_T53SNU_20240504T055007";
export const KYOTO_PHOTO = {
  name: "Contains modified Copernicus Sentinel data 2024, and GSI Japan photos edited by OpenCities",
  license: "Copernicus Sentinel data terms (free, full and open), and Public Data License 1.0 (Japan), compatible with CC BY 4.0", url: "https://maps.gsi.go.jp/development/ichiran.html",
};
/** An airplane crossed the hills in that picture, so another day fills this spot: the first corner is in the southwest. */
const PLANE = { day: "S2A_MSIL2A_20240514T013651_R117_T53SNU_20240514T051931", box: [135.793, 35.0415, 135.8085, 35.0475] };
/** The satellite sees about this much, in meters. Anything smaller comes from the aerial photo, which its server shares at these zoom levels. */
const SEES = 10, ZOOMS = [14, 17];

/** The satellite's picture of one square on one day, as red, green and blue. */
async function fromSpace(day, box, size) {
  const ask = new URLSearchParams([["collection", "sentinel-2-l2a"], ["item", day], ["assets", "B04"], ["assets", "B03"], ["assets", "B02"], ["rescale", "1000,4600"], ["nodata", "0"], ["resampling", "cubic"], ["color_formula", "Gamma RGB 1.8"]]);
  return sharp(await getBytes(`https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/${box.map((v) => v.toFixed(6)).join(",")}/${size}x${size}.png?${ask}`, { timeout: 90_000 })).toColourspace("srgb").removeAlpha().raw().toBuffer();
}

/** What makes one square photo between two corners, [west, south, east, north], with the color of `day`. `plane` is a spot that another day fills. */
export const photoOn = (day, plane = null) => async (box, size) => {
  const pixel = ((box[3] - box[1]) * 111320) / size, small = Math.max(256, Math.min(2048, Math.ceil((size * pixel) / 8))), raw = { raw: { width: size, height: size, channels: 3 } };
  const taken = await fromSpace(day, box, small), [w, sou, e, n] = box, [a, b, c, d] = plane?.box ?? [];
  if (plane && a < e && c > w && b < n && d > sou) {
    const x = ((a - w) / (e - w)) * small, y = ((n - d) / (n - sou)) * small, wide = ((c - a) / (e - w)) * small, high = ((d - b) / (n - sou)) * small, soft = Math.max(0.5, 60 / ((pixel * size) / small));
    const mask = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${small}" height="${small}"><rect width="100%" height="100%" fill="#000"/><rect x="${x}" y="${y}" width="${wide}" height="${high}" fill="#fff"/></svg>`)).blur(soft).toColourspace("b-w").raw().toBuffer(), other = await fromSpace(plane.day, box, small);
    for (let i = 0; i < mask.length; i++) if (mask[i]) for (let k = i * 3; k < i * 3 + 3; k++) taken[k] += ((other[k] - taken[k]) * mask[i]) / 255;
  }
  const base = await sharp(taken, { raw: { width: small, height: small, channels: 3 } }).resize(size, size, { kernel: "cubic", fit: "fill" }).modulate({ saturation: 0.72 }).linear([1.04, 1, 1], [0, 0, 0]).raw().toBuffer();
  // Past the map's edge a pixel is wider than anything the aerial photo would add.
  if (pixel > SEES * 0.8) return sharp(base, raw).png({ compressionLevel: 1 }).toBuffer();
  const fine = await fromTiles((z, x, y) => `https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/${z}/${x}/${y}.jpg`, box, size, ZOOMS), soft = await sharp(fine, raw).blur(Math.max(0.5, SEES / pixel)).raw().toBuffer();
  return sharp(sharpen(base, fine, soft), raw).png({ compressionLevel: 1 }).toBuffer();
};
export const kyotoPhoto = photoOn(DAY, PLANE);

/** How far inside the survey's edge the two grounds start to mix, in meters. */
const SEAM = 120, LOWEST = 11;
/** The city's survey of the bare ground stops at the border in the eastern hills. A gap means water to the builder, which made a cliff of 300 m there. Kyoto has no sea, so the world's heights fill every gap, and the two mix along the seam. */
export const filled = (known) => (lat, lon, world) => {
  const z = known(lat, lon);
  // Along the Katsura River the world's heights have pits below the sea. The lowest real ground here is about 11 m.
  if (z === null) return world < LOWEST ? LOWEST : undefined;
  const down = SEAM / 111320, over = down / Math.cos((lat * Math.PI) / 180), sides = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([i, j]) => known(lat + i * down, lon + j * over) !== null).length;
  return world + ((z - world) * (1 + sides)) / 5;
};

/** Smoked clay tiles, new and weathered. No map records the colors, so these are typical ones, picked by the building's number. */
const SMOKED = ["#565c61", "#62686c", "#4c5257", "#6a6c6c", "#5b6266"], WOOD = ["#8b6d55", "#a68f76", "#77604d", "#c3b39b"];
/** The wooden house of Kada no Azumamaro and the small shrine to him, beside the gate of Fushimi Inari. Both are just outside the grounds on the map. */
const HOUSE = [[34.96674, 135.7725], [34.96674, 135.7731], [34.967, 135.7731], [34.967, 135.7725]];
const HOLY = [...Object.values(GROUNDS), HOUSE].map((r) => ({ r, box: boxOf(r) }));
/** Whether a building, as [longitude, latitude] corners, stands in the grounds of a temple, a shrine or a palace. */
const inGrounds = (line) => { const [lon, lat] = middle(line); return HOLY.some(({ r, box: [s, w, n, e] }) => lat > s && lat < n && lon > w && lon < e && inside([lat, lon], r)); };
/** Leaves out heights that can't be a hall's. Under tall trees and on steep slopes the measurement from the air caught the treetops, so a shed of 40 m² came out 20 m tall. */
export const plausible = (list) => list.filter((q) => !q.m || !inGrounds(q.ring) || q.m <= tallest(formOf(q.ring).size));
/** The tallest that each building in the grounds can be, by its tags. */
const most = new WeakMap(), tallest = (size) => 5 + 0.75 * Math.sqrt(size);
/** Whether a height is another building's. The survey draws some temples as one outline, so 19 buildings of Chion-in all got the 21 m of its largest hall, a shed of 19 m² too. */
export const shared = (tags, m) => m > (most.get(tags) ?? Infinity);
/** Whether a building in the grounds serves the temple or shrine: the map gives it no use, or one such as an office, a ticket booth, a storehouse or toilets. Shops, hotels and museums aren't. */
const serves = (t) => /^(yes|house|detached|residential|terrace|semidetached_house|service|shed|hut|stable|warehouse|storehouse|toilets)$/.test(t.building) ? !t.shop && !/^(hotel|museum|guest_house|hostel)$/.test(t.tourism) && !/^(restaurant|cafe|school|kindergarten|hospital)$/.test(t.amenity) : t.office === "religion" || /^(ticket|religion)$/.test(t.shop) || (Boolean(t.religion) && !t.tourism);
/** The roof of a building that the map has no roof for. Halls of temples and shrines are wood under a tall hipped roof, and low houses have a tiled gable. Taller and larger buildings are concrete, so they stay flat. */
export function smoked(tags, line, id = 0) {
  if (!tags.building || line.length < 4) return null;
  // Mappers called some Buddhist halls shrines, Kiyomizu-dera's too. In English those are temples.
  if (tags.building === "shrine" && tags.religion === "buddhist") tags.building = "temple";
  const { size, full, wide } = formOf(line), color = SMOKED[(id * 7919) % SMOKED.length], given = tags["roof:shape"] || tags["roof:material"] || tags["roof:colour"], plain = /^(yes|house|detached|residential|terrace|semidetached_house)$/.test(tags.building);
  // Tiles are gray here, not the builder's red.
  if (tags["roof:material"] === "roof_tiles") tags["roof:colour"] ??= color;
  const holy = inGrounds(line);
  if (holy) most.set(tags, tallest(size));
  // Mappers drew many halls and sheds in the grounds as plain buildings, which would get an apartment block's windows.
  if (/(^|;)(temple|shrine|gatehouse|pagoda)($|;)/.test(tags.building) || (holy && size < 3000 && serves(tags))) {
    tags["building:colour"] ??= WOOD[(id * 7919) % WOOD.length];
    if (!given) tags["roof:colour"] = color;
    // Mappers call the roof of a great gate "hipped-and-gabled", which the builder doesn't know.
    if (tags["roof:shape"] === "hipped-and-gabled") delete tags["roof:shape"];
    // A hall with wings gets a roof that slopes in along every wall.
    if (size > 12) { tags["roof:shape"] ??= full > 0.6 ? "hipped" : "mansard"; if (tags["roof:shape"] !== "flat") tags["roof:height"] ??= Math.min(9, wide * 0.36).toFixed(1); }
    return { color, bare: true, keep: holy };
  }
  return { color, whole: !given && full > 0.72 && size < 1200 && plain, low: 3.5, high: 11, shape: size < 260 ? 3 : 1, rise: Math.min(3.2, wide * 0.2) };
}

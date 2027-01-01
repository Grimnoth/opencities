import { inside, METERS, middle, simplify, tidy } from "../geo.mjs";
import { tiers, tooTall } from "../lazio.mjs";
import { cut } from "../mansard.mjs";
import { byPlots, housesOf } from "../catasto.mjs";
import { unmapped } from "../rio.mjs";
import { beyondTown, flownIn, footOf, groundFrom, ISLAND, islandLevels, islandSea, islandSpots, oldGrid, roofIn, TOWNS, townLines, townSpots, townVolumes } from "../sicily.mjs";

/** Outlines that are left out, as [latitude, longitude, meters around]: at least nine tenths of each stands in water of this map, or it is a building that is drawn already. Regional maps and the map's own outlines have the same house there, or the shore lies elsewhere. Make the list again when the water or the outlines change. */
const LEFT_OUT = [
  [37.980162, 12.510604, 5], [38.019919, 12.564846, 3], [38.040057, 12.616632, 3], [37.978617, 12.562469, 2], [38.028543, 12.538979, 2], [38.034694, 12.537628, 2],
  [38.020604, 12.572382, 2], [37.976025, 12.562152, 2], [38.028491, 12.528368, 13], [38.01441, 12.496588, 13], [38.035235, 12.541129, 6], [38.055584, 12.607089, 3],
  [37.994454, 12.533337, 10], [38.00416, 12.528733, 6], [37.993515, 12.533993, 5], [38.00394, 12.526555, 5], [37.996067, 12.533369, 4], [37.998973, 12.531253, 3],
  [37.994405, 12.533677, 3],
  // The island's map gives this one a roof 77 m up, among houses of 3 to 10 m.
  [38.01222, 12.59039, 8],
];
export const stays = ({ ring }) => { const n = ring.length, x = ring.reduce((s, q) => s + q[0], 0) / n, y = ring.reduce((s, q) => s + q[1], 0) / n, k = Math.cos((y * Math.PI) / 180); return !LEFT_OUT.some(([lat, lon, m]) => Math.hypot((x - lon) * k, y - lat) * METERS < m); };

/** Italy's old grid is this far from UTM zone 33 here, in meters. It was found by laying the corners of the region's buildings over OpenStreetMap's, and lies 8.6 m east and 3.3 m north of the numbers that fit in Taormina. */
const turn = oldGrid([2019993.25, -3.7]);
/** The old towns of Trapani, on its spit of land, and of Erice inside its walls, drawn roughly by hand, as [longitude, latitude]. */
const TRAPANI = [[12.4960, 38.0200], [12.4985, 38.0190], [12.5030, 38.0185], [12.5100, 38.0190], [12.5150, 38.0205], [12.5180, 38.0190], [12.5170, 38.0135], [12.5100, 38.0130], [12.5020, 38.0135], [12.4950, 38.0170]];
const ERICE = [[12.5815, 38.0365], [12.5850, 38.0400], [12.5890, 38.0425], [12.5925, 38.0385], [12.5930, 38.0345], [12.5880, 38.0350]];
const usual = roofIn([TRAPANI, ERICE], "canal");
/** Always the same number from 0 to 1 for a house and a question about it. */
const roll = ([lon, lat], salt) => { const x = Math.sin(lon * 91733.7 + lat * 47911.3 + salt * 78.233) * 43758.5453; return x - Math.floor(x); };
const CANAL = ["#b39377", "#a7896e", "#bc9d82", "#a98a70"], RUBBLE = ["#c4b9a2", "#b9ae97", "#cfc4ad", "#d8cdb6"];
/** The usual typical roof is steep with windows in it, as in a large city. The houses here have a low gable of clay tiles instead, nearly all of them in Erice and fewer than half in Trapani, where the others have a terrace. Erice is built of bare gray stone. An outline far from a rectangle has no room for a ridge, so it stays flat. */
const roof = (tags, line, m) => {
  const q = usual(tags, line, m); if (q.roof !== "canal" || q.church) return q;
  const at = middle(line), up = inside(at, ERICE), flat = { ...q, roof: "flat" }, kx = METERS * Math.cos((at[1] * Math.PI) / 180), p = line.map(([x, y]) => [(x - at[0]) * kx, (y - at[1]) * METERS]);
  let long = 0, d = [1, 0], size = 0; p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % p.length], l = Math.hypot(u - x, v - y); size += (x * v - u * y) / 2; if (l > long) [long, d] = [l, [(u - x) / l, (v - y) / l]]; });
  const span = (a, b) => { const s = p.map(([x, y]) => x * a + y * b); return Math.max(...s) - Math.min(...s); }, l = span(d[0], d[1]), w = span(-d[1], d[0]), narrow = Math.min(l, w);
  if (m < 2.5 || narrow < 3 || narrow > 18 || Math.abs(size) < l * w * 0.66 || roll(at, 1) > (up ? 0.94 : 0.45)) return flat;
  return { eaves: m, rise: Math.round(Math.max(0.8, Math.min(2.6, narrow * 0.17)) * 2) / 2, shape: 3, across: 0, color: CANAL[Math.floor(roll(at, 2) * CANAL.length)], ...(up && roll(at, 3) < 0.75 && { walls: RUBBLE[Math.floor(roll(at, 4) * RUBBLE.length)] }), wall: null, year: null };
};

const reads = new Map();
/** The towns' map measures the ground at the foot of every building too. The island's map fills in the rest, and says where the sea begins. */
const ground = (box, say) => {
  const key = String(box);
  if (!reads.has(key)) reads.set(key, Promise.all([islandSea(box), townSpots(box, turn), townVolumes(box, turn, say).then(footOf), townLines(box, turn), islandSpots(box)]).then(([sea, ...lists]) => { const land = groundFrom([...lists.flat(), ...sea.line]); return (lat, lon) => (sea.wet(lat, lon) ? 0 : land(lat, lon)); }));
  return reads.get(key);
};
/** The same ground around one spot, for `finer`: from meters east and north of it. */
const close = async ([lat, lon], half) => {
  const dy = half / METERS, kx = METERS * Math.cos((lat * Math.PI) / 180), at = await ground([lat - dy, lon - half / kx, lat + dy, lon + half / kx]);
  return (x, y) => at(lat + y / METERS, lon + x / kx);
};
/** The survey counts a whole block from its lowest foot. On a slope it counts from the ground in the middle of each piece instead, as in Taormina. */
const uphill = (q, at) => { const [lon, lat] = middle(q.ring), up = at(lat, lon) - q.ground; return up > 1 ? { ...q, m: Math.max(3, Math.round((q.m - up) * 10) / 10) } : q; };
/** Where the land registry's sheets belong. The ones marked `true` fit as they are. The old town's old paper sheets lie up to 42 m off and slightly turned. The numbers were found by moving each sheet until its plots lay best on OpenStreetMap's blocks. The small insets 302 Y, 303 Y, 304 Y and 305 Z are left out, because it isn't certain where they belong. */
const SHEETS = {
  "0301||": { at: [38.016321, 12.504221], east: -14, north: -40, turn: 1.25 },
  "0301||Z": true,
  "0302||": { at: [38.015797, 12.507103], east: -7, north: -36, turn: 1.25 },
  "0302||Z": true,
  "0303||": { at: [38.016327, 12.513295], east: -3, north: -23, turn: 1.75 },
  "0303||Z": true,
  "0304||": { at: [38.016259, 12.517228], east: 1, north: -2, turn: 1.25 },
  "0305||": true,
  "0001||": true, "0002||": true, "0003|A|": true, "0003|B|": true, "0004||": true, "0005||": true, "0006||": true, "0008||": true, "0009||": true, "0011||": true, "0306||": true, "0307||": true, "0317||": true,
};
const REGISTRY = { region: "SICILIA", code: "L331", sheets: SHEETS };
/** The towns' own map, which has Erice and the newer town, and from the island's map what it leaves out: the old town of Trapani and the streets around the Annunziata. There the island's map often has a whole block as one shape, so the land registry cuts it into houses. */
const outlines = async (box, say) => { const town = await townVolumes(box, turn, say), at = await ground(box, say); return [...town.map((q) => uphill(q, at)), ...(await housesOf(await beyondTown(town, box, at), REGISTRY, [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], await islandLevels(ground)(box, say)))]; };
/** Whether the sides of an outline cross, which would draw a loose sheet over it. */
const crossed = (r) => { const side = (p, q, s) => (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]), n = r.length; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { const [a, b, c, d] = [r[i], r[(i + 1) % n], r[j], r[(j + 1) % n]]; if ((j + 1) % n !== i && side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true; } return false; };
/** An outline with its courtyards cut out, as one line in the builder's own half meters, so that what is checked here is what it draws. Without the courtyards where their edges would cross, and null where the outline itself does. */
const open = ({ ring, holes }) => {
  const [lon, lat] = middle(ring), kx = METERS * Math.cos((lat * Math.PI) / 180), to = (r) => r.map(([x, y]) => [Math.round((x - lon) * kx * 2), Math.round((y - lat) * METERS * 2)]);
  for (const yards of holes?.length ? [holes, []] : [[]]) { const out = tidy(simplify(to(ring), 0.7)), line = out && cut(out, yards.map(to)); if (line && !crossed(line)) return line.map(([x, y]) => [lon + x / 2 / kx, lat + y / 2 / METERS]); }
  return null;
};
/** Some houses are in the towns' map more than once, with the same outline and height. */
export const once = (pieces) => { const seen = new Set(); return pieces.filter(({ ring, m }) => { const k = JSON.stringify([ring, m]); return !seen.has(k) && seen.add(k); }); };
/** OpenStreetMap leaves out most of Erice, the villages and the newer streets, and much of the city. They come from the towns' map, and where that has nothing from the island's. A block of the island's that holds a building of OpenStreetMap stays out, or it would hide it. */
const houses = (pieces, taken) => {
  const CELL = 0.001, key = (x, y) => Math.floor(x / CELL) * 1e6 + Math.floor(y / CELL), spots = new Map();
  for (const r of taken) { const c = middle(r), k = key(...c); (spots.get(k) ?? spots.set(k, []).get(k)).push(c); }
  const holds = ({ ring }) => { const xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]); for (let x = Math.min(...xs); x < Math.max(...xs) + CELL; x += CELL) for (let y = Math.min(...ys); y < Math.max(...ys) + CELL; y += CELL) if (spots.get(key(x, y))?.some((c) => inside(c, ring))) return true; return false; };
  return once(unmapped(pieces.filter((q) => q.m >= 2.5 && !(q.island && holds(q))).map((q) => ({ ...q, main: true })), taken).flatMap((q) => { const ring = open(q); return ring ? [{ ...q, ring, official: roof({}, q.ring, q.m) }] : []; }).filter(stays));
};

/** A flat roof takes one of the pale plasters of the town, so that neighbors differ. */
const PLASTER = ["", "#e2d6bd", "#d9c7a3", "#e6dccb", "#d4bf9c", "#dccab4", "#cfc3ac"], plastered = (tags, line, m) => { const q = roof(tags, line, m), at = middle(line); return { ...q, walls: q.walls ?? PLASTER[Math.floor(roll(at, 5) * PLASTER.length)] }; };
const split = byPlots({ registry: REGISTRY, town: TRAPANI, level: islandLevels(ground), roof: plastered });

/** The salt pans lie up to 2 m below the sea. As the map's lowest ground, they would lift every shore above the water. */
export const settle = (up) => up.map((v) => Math.max(v, 0));

// Trapani with Erice on its mountain, 750 m above the salt pans. The heights stop at the gutter, so `roof` puts a typical one on top, and the panel never shows the total.
export default {
  box: [37.965, 12.465, 38.09, 12.63], outlines, sections: (pieces, ...rest) => tiers(pieces.filter((q) => !q.island), ...rest), houses, split, doubt: flownIn(2003), wrong: tooTall, towers: true, roof,
  // The salt works south of the town, with their windmills.
  mountains: true, salt: true,
  greenery: {
    day: "S2A_MSIL2A_20260426T100051_R122_T33STC_20260426T170004", cover: "ESA_WorldCover_10m_2021_v200_N36E012", dry: true,
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where there is farmland and where wild trees stand, and the colors of the country around the map" },
  },
  ground,
  settle,
  // Erice's castle stands on a crag that falls away on three sides, too steep for the usual heights.
  finer: { spots: [[38.0355, 12.5915, 170]], read: close },
  source: { ...TOWNS, used: "Ground heights, buildings that OpenStreetMap leaves out, and heights of buildings that the map has no height for, up to the gutter" },
  groundSource: { ...ISLAND, used: "Ground heights between the towns' own, and heights of the buildings in Trapani's old town" },
};

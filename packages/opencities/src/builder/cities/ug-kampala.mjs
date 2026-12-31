import { GEDTM, townGround } from "../gedtm.mjs";
import { area, inside, METERS } from "../geo.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

/** Outlines that are left out, as [latitude, longitude, meters around]: at least nine tenths of each stands in water of this map, or it is a building that is drawn already. A computer read these from pictures, and the map has water, a landmark or the same house there. Make the list again when the water or the outlines change. */
const LEFT_OUT = [
  [0.337491, 32.567014, 3], [0.318505, 32.60685, 17], [0.318586, 32.607319, 17], [0.318712, 32.60811, 17], [0.317695, 32.607863, 16], [0.317755, 32.608247, 16],
  [0.318195, 32.607789, 15], [0.349906, 32.600092, 11], [0.319289, 32.594006, 9], [0.33509, 32.569235, 7], [0.283195, 32.599908, 7], [0.322027, 32.580581, 6],
  [0.317937, 32.606722, 5], [0.326961, 32.625522, 5], [0.317897, 32.606704, 5], [0.279705, 32.55333, 5], [0.268144, 32.549382, 4], [0.344132, 32.61478, 4],
  [0.320729, 32.59042, 4], [0.344619, 32.614515, 4], [0.320774, 32.590361, 4], [0.261975, 32.635482, 4],
];
const stays = ({ ring }) => { const n = ring.length, x = ring.reduce((s, q) => s + q[0], 0) / n, y = ring.reduce((s, q) => s + q[1], 0) / n, k = Math.cos((y * Math.PI) / 180); return !LEFT_OUT.some(([lat, lon, m]) => Math.hypot((x - lon) * k, y - lat) * METERS < m); };

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** Against about 10,000 buildings with floors on the map, the satellite reads houses 1.5 m too high and towers about a third too high. A house that it sees at all keeps at least a low floor. */
const corrected = (v) => (v === null || v < 2 ? v : Math.max(2.5, (v > 12 ? 12 + 0.6 * (v - 12) : v) - 1.5));

/** The satellite sees about 4 m, so a small building beside a tower reads the tower's height. None may be taller than three times its width. */
const slender = (ring, m) => {
  if (!(m > 12)) return m;
  const [x0, y0] = ring[0], k = Math.cos((y0 * Math.PI) / 180), wide = Math.sqrt(Math.abs(area(ring.map(([x, y]) => [(x - x0) * k * METERS * 2, (y - y0) * METERS * 2]))));
  return Math.min(m, Math.round(Math.max(12, wide * 3) * 10) / 10);
};

/** Floors of the tallest part, and of the others from tall to low, where the map has none or only one number for two towers. From https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Kampala (December 28, 2026). */
const TOWERS = { w129195840: [20, 12], w148064684: [14] };
/** Meters in a floor. */
const FLOOR = 3.4;
/** Cells of the grid that a tower is looked for in, the narrowest part drawn, and how far a part stands above its base, all in meters. The last is as the satellite reads it. */
const CELL = 2, NARROW = 12, STEP = 12;
const share = (list, q) => { const l = [...list].sort((a, b) => a - b); return l[Math.min(l.length - 1, Math.floor(l.length * q))]; };

/** The part of an outline inside a box of [left, bottom, right, top]. */
const within = (ring, [a, d, e, f]) => [[0, a, 1], [1, d, 1], [0, e, -1], [1, f, -1]].reduce((r, [k, edge, way]) => r.flatMap((p, i) => {
  const q = r[(i + 1) % r.length], u = (p[k] - edge) * way, v = (q[k] - edge) * way, m = u / (u - v);
  return [...(u >= 0 ? [p] : []), ...(u * v < 0 ? [[p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m]] : [])];
}), ring);

/** Towers that stand on a wide, low base share one outline with it on the map, which would come out as one huge block. The satellite shows where they stand, so each becomes a rectangle along the building's longest wall, on a base as high as the rest. */
export function towersOn(b, read) {
  const t = b.tags ?? {}, line = lineOf(b).slice(0, -1), id = `${b.type[0]}${b.id}`;
  if (line.length < 4 || parseFloat(t.height) > 0 || /church|mosque|cathedral|temple|stadium|roof/.test(t.building ?? "")) return [];
  const [x0, y0] = line[0], kx = METERS * Math.cos((y0 * Math.PI) / 180), flat = line.map(([x, y]) => [(x - x0) * kx, (y - y0) * METERS]);
  if (Math.abs(area(flat)) * 4 < 1500) return [];
  const [, turn] = flat.map((p, i) => { const q = flat[(i + 1) % flat.length]; return [Math.hypot(q[0] - p[0], q[1] - p[1]), Math.atan2(q[1] - p[1], q[0] - p[0])]; }).sort((a, c) => c[0] - a[0])[0], [c, s] = [Math.cos(turn), Math.sin(turn)];
  const ring = flat.map(([x, y]) => [x * c + y * s, y * c - x * s]), xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), w = Math.min(...xs), n = Math.min(...ys), wide = Math.ceil((Math.max(...xs) - w) / CELL), high = Math.ceil((Math.max(...ys) - n) / CELL);
  const place = (u, v) => [y0 + (u * s + v * c) / METERS, x0 + (u * c - v * s) / kx], seen = [];
  const grid = Array.from({ length: high }, (_, j) => Array.from({ length: wide }, (_, i) => { const q = [w + (i + 0.5) * CELL, n + (j + 0.5) * CELL], v = inside(q, ring) ? read(...place(...q)) : null; if (v !== null) seen.push(v); return v; }));
  const top = seen.length ? share(seen, 0.97) : 0;
  if (top < 30) return [];
  const rest = seen.filter((v) => v < top / 2), base = rest.length ? share(rest, 0.6) : top;
  if (rest.length < seen.length * 0.2) return [];
  // Cuts the outline's box again and again where that tells high from low best.
  const values = ([a, d, e, f]) => { const l = []; for (let j = d; j < f; j++) for (let i = a; i < e; i++) l.push(grid[j][i] ?? base); return l; };
  const spread = (l) => { const m = l.reduce((x, y) => x + y, 0) / l.length; return l.reduce((x, y) => x + (y - m) ** 2, 0); }, least = NARROW / CELL;
  const cut = (r, deep) => {
    const [a, d, e, f] = r, was = spread(values(r)); let best = null;
    if (deep) { for (let i = a + least; i <= e - least; i++) { const v = [[a, d, i, f], [i, d, e, f]], k = v.reduce((x, q) => x + spread(values(q)), 0); if (!best || k < best[0]) best = [k, v]; } for (let j = d + least; j <= f - least; j++) { const v = [[a, d, e, j], [a, j, e, f]], k = v.reduce((x, q) => x + spread(values(q)), 0); if (!best || k < best[0]) best = [k, v]; } }
    return best && was - best[0] > seen.length * 12 ? best[1].flatMap((q) => cut(q, deep - 1)) : [r];
  };
  const parts = cut([0, 0, wide, high], 5).map((r) => { const l = values(r); return { r, mean: l.reduce((x, y) => x + y, 0) / l.length, m: share(l, 0.75) }; }).filter((q) => q.m > base + STEP && q.mean > base + STEP * 0.75).sort((x, y) => y.m - x.m);
  // Where towers fill most of the outline, the satellite only blurs its edges.
  if (!parts.length || parts.reduce((x, { r: [a, d, e, f] }) => x + (e - a) * (f - d), 0) > seen.length * 0.6) return [];
  // One that small belongs to the building next door.
  if (parts.reduce((x, { r: [a, d, e, f] }) => x + (e - a) * (f - d), 0) * CELL * CELL < 250) return [];
  // Parts that read nearly the same are one height.
  for (let i = 1, k = 0; i < parts.length; i++) if (parts[i].m > parts[k].m * 0.85) parts[i].m = parts[k].m; else k = i;
  const counts = TOWERS[id] ?? (parseFloat(t["building:levels"]) > 0 ? [parseFloat(t["building:levels"])] : []), first = corrected(parts[0].m);
  const tall = (q) => { const v = corrected(q.m); if (!counts.length) return v; const k = counts.length > 1 && q.m < parts[0].m * 0.9 ? 1 : 0; return counts.length > 1 ? counts[k] * FLOOR : (v / first) * counts[0] * FLOOR; };
  const part = (k, corners, m) => ({ type: "way", id: -(b.id * 10 + k), typical: true, tags: { "building:part": "yes", height: String(Math.round(m * 10) / 10) }, geometry: [...corners, corners[0]].map(([lat, lon]) => ({ lat, lon })) });
  const low = Math.max(4, Math.min(corrected(base), Math.min(...parts.map(tall)) - 3));
  return [part(0, line.map(([x, y]) => [y, x]), low), ...parts.slice(0, 8).map((q, k) => part(k + 1, within(ring, [w + q.r[0] * CELL, n + q.r[1] * CELL, w + q.r[2] * CELL, n + q.r[3] * CELL]).map((v) => place(...v)), tall(q)))];
}

/** OpenStreetMap has four in five houses here, and the rest come from Overture. Few have a height, so those come from Google's satellite heights of 2023. Floors and heights on the map always come first. */
async function roofs(buildings, box, { say, drawn }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const read = await openTops({ manifest: "17_EPSG_32636_2023_06_30.json", zone: 36 }, box), at = (lat, lon) => corrected(read(lat, lon));
  // A building whose parts are on the map keeps those. Where one of them is the tower, only the low base around it is added.
  const mapped = drawn.map((q) => [lineOf(q), parseFloat(q.tags?.height) || (parseFloat(q.tags?.["building:levels"]) || 0) * FLOOR]).filter(([l]) => l.length > 3), skip = new Set(["w376535279"]);
  const sections = buildings.filter((b) => !skip.has(`${b.type[0]}${b.id}`)).flatMap((b) => {
    const parts = towersOn(b, read), own = parts.length ? mapped.filter(([l]) => inside(l[0], lineOf(b))) : [];
    return !own.length ? parts : own.some(([, m]) => m > 30) ? parts.slice(0, 1) : [];
  });
  say(`Found towers on a lower base in ${new Set(sections.map((q) => Math.floor(-q.id / 10))).size} buildings.`);
  // A few mapped parts have the height of the whole tower as the height of their roof, which would double it.
  for (const { tags: t } of drawn) if (parseFloat(t?.["roof:height"]) > parseFloat(t?.height) - (parseFloat(t?.min_height) || 0)) t["roof:height"] = String(parseFloat(t.height) - (parseFloat(t.min_height) || 0));
  // The map also gives these two a roof 30 m high.
  for (const b of buildings) if (b.type === "way" && (b.id === 894642390 || b.id === 894642391)) { const { height, "roof:height": rise, ...rest } = b.tags; b.tags = rest; }
  // Parliament has two outlines on the map, and only the larger one is drawn. The block with the chamber is the other.
  const chamber = buildings.find((b) => b.type === "relation" && b.id === 21444199)?.members?.find((m) => m.ref === 1562493384);
  if (chamber?.geometry) buildings.push({ type: "way", id: chamber.ref, tags: { building: "public" }, geometry: chamber.geometry });
  const added = addTops(buildings, at);
  for (const b of buildings) if (b.middle === "rough") b.tags.height = String(slender(lineOf(b), parseFloat(b.tags.height)));
  return { added, sections, houses: withTops(pieces, at).map((q) => (q.m ? { ...q, m: slender(q.ring, q.m) } : q)).filter(stays) };
}

// Kampala, on hills between green swamps, just north of the equator.
export default {
  box: [0.24, 32.5, 0.392, 32.665], ground: townGround, groundSource: GEDTM, hilly: true, calm: true, roofs, joins: true, square: true, lawns: true,
  // Without the sheds and other blocks under 27 square meters, the shapes, ground and streets stay under the 250 MB of graphics memory allowed.
  lighter: { stray: 1, least: 27 },
  trueFloors: {
    // The low building at the foot of the Pearl of Africa Hotel has the tower's 24 floors on the map. The satellite reads 14 m.
    w376535279: 3,
    // Two low buildings have the 9 floors and 30 m of the tower beside them. The satellite reads 3 and 10 m.
    w894642390: 1, w894642391: 2,
    // A small house of 87 square meters with 9 floors on the map. The satellite reads 5 m.
    w573387921: 1,
    // The map has no floors for this one. From https://en.wikipedia.org/wiki/List_of_tallest_buildings_in_Kampala (December 28, 2026).
    // It stands beside the authority's old headquarters, w209082222.
    w612807060: 22,
    // Communications House in the same list, 16 floors.
    w302883790: 16,
  },
  // February 22, 2025, without a cloud over the city. It is the dry season, so lawns are pale, and the swamps and trees still stand out.
  greenery: { day: "S2C_MSIL2A_20250222T075951_R035_T36NVF_20250222T114412", cover: "ESA_WorldCover_10m_2021_v200_N00E030", source: { name: "Contains modified Copernicus Sentinel data 2025; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};

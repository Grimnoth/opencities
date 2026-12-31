import { outlineOf } from "../blocks.mjs";
import { heightsIn } from "../copernicus.mjs";
import { area, boxOf, inside, METERS, project } from "../geo.mjs";
import { openTops, topOf } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";
import { isUndrawn } from "../undrawn.mjs";

/** Outlines that are left out, as [latitude, longitude, meters around]: at least nine tenths of each stands in water of this map, or it is a building that is drawn already. A computer read these from pictures, and the map has water, a landmark or the same house there. Make the list again when the water or the outlines change. */
const LEFT_OUT = [
  [14.584221, 120.958806, 8], [14.583498, 120.958425, 7], [14.562845, 120.994318, 6], [14.583587, 120.958486, 6], [14.569958, 120.998023, 6], [14.596487, 120.963883, 5],
  [14.590444, 121.004939, 5], [14.583897, 120.958658, 5], [14.600851, 120.976707, 5], [14.57285, 120.998703, 5], [14.603409, 120.977679, 5], [14.583978, 120.958695, 4],
  [14.604188, 120.992025, 4], [14.605039, 120.978294, 4], [14.561601, 120.998863, 4], [14.567728, 120.99771, 4], [14.571476, 120.998764, 4], [14.56782, 120.997694, 4],
  [14.584418, 120.958903, 4], [14.571925, 120.998692, 4], [14.603247, 120.991788, 4], [14.583803, 120.958599, 4], [14.575494, 120.999829, 4], [14.572583, 120.998631, 4],
  [14.576015, 121.000337, 4], [14.57544, 120.999093, 4], [14.607932, 120.979589, 4], [14.573207, 120.998819, 4], [14.567645, 120.997703, 4], [14.574202, 120.999191, 4],
  [14.569888, 120.997933, 4], [14.592451, 121.003126, 4], [14.561687, 120.998789, 3], [14.582067, 121.005247, 3], [14.576113, 121.00075, 3], [14.604563, 120.978101, 3],
  [14.576109, 121.000706, 3], [14.576275, 121.001026, 3], [14.576401, 121.001767, 3], [14.589294, 121.003983, 3], [14.563497, 120.993491, 3], [14.576262, 121.000984, 3],
  [14.5884, 120.998576, 3],
];
export const stays = ({ ring }) => { const n = ring.length, x = ring.reduce((s, q) => s + q[0], 0) / n, y = ring.reduce((s, q) => s + q[1], 0) / n, k = Math.cos((y * Math.PI) / 180); return !LEFT_OUT.some(([lat, lon, m]) => Math.hypot((x - lon) * k, y - lat) * METERS < m); };

const CENTER = [14.585, 120.982], KX = METERS * Math.cos((CENTER[0] * Math.PI) / 180), P = project(CENTER);
const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);
const flat = ([lon, lat]) => [(lon - CENTER[1]) * KX, (lat - CENTER[0]) * METERS];
/** Square meters of an outline of [longitude, latitude] corners. */
const sizeOf = (ring) => Math.abs(area(ring.map((q) => flat(q).map((v) => v * 2))));

/** What the satellite says, brought closer to 9,779 buildings whose floors are on the map. It reads low houses too tall. Above 30 m it is left alone, because the same step makes real towers too low. */
export const truer = (v) => (v === null || v >= 30 ? v : Math.max(0, (v > 8 ? 8 + 0.8 * (v - 8) : v) - 0.5));

/** Meters around a tower where the satellite, which sees about 4 m, mixes it with the houses beside it. */
const BLUR = 8, TOWER = 30, SQUARE = 40;
/** Whether a spot stands on or right beside one of these outlines. */
function closeTo(rings) {
  const grid = new Map(), cell = (v) => Math.floor(v / SQUARE);
  for (const { id, ring } of rings) {
    const r = ring.map(flat), b = boxOf(r), q = { id, r, b: [b[0] - BLUR, b[1] - BLUR, b[2] + BLUR, b[3] + BLUR] };
    for (let i = cell(q.b[0]); i <= cell(q.b[2]); i++) for (let j = cell(q.b[1]); j <= cell(q.b[3]); j++) { const k = `${i},${j}`; (grid.get(k) ?? grid.set(k, []).get(k)).push(q); }
  }
  const off = ([x, y], [a, b], [c, d]) => { const l = (c - a) ** 2 + (d - b) ** 2, t = l ? Math.min(1, Math.max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / l)) : 0; return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)); };
  return (lat, lon, own) => { const p = flat([lon, lat]); return (grid.get(`${cell(p[0])},${cell(p[1])}`) ?? []).some(({ id, r, b }) => id !== own && p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3] && (inside(p, r) || r.some((q, i) => off(p, q, r[(i + 1) % r.length]) < BLUR))); };
}

/** Homes smaller than this many square meters are joined with the ones beside them, as many as the map has to save. */
const TINY = 45, MOST = 44200, SPARE = 500;

/** Where the outlines from pictures are containers, ships and tents, not houses, as [latitude, longitude] corners. The map has the real buildings there. */
const NOT_HOUSES = [
  [[14.59061, 120.96159], [14.58967, 120.96387], [14.59391, 120.96309], [14.59434, 120.96728], [14.59378, 120.96899], [14.58452, 120.97476], [14.58236, 120.97096], [14.57944, 120.96899], [14.58477, 120.96007]], // the container port, South Harbor
  [[14.60952, 120.95666], [14.60952, 120.96054], [14.60033, 120.96054], [14.60018, 120.95666]], // the piers of North Harbor
  [[14.58292, 120.97542], [14.58612, 120.98184], [14.58312, 120.98407], [14.57987, 120.97765], [14.57893, 120.97515], [14.58185, 120.97358]], // Rizal Park, Luneta
  [[14.5995, 120.98928], [14.5995, 120.98943], [14.59971, 120.98943], [14.59971, 120.98928]], // the open paving before the doors of San Sebastian Church, as a photo of August 2023 shows it
].map((l) => l.map(([lat, lon]) => [lon, lat]));

/** Heights or floors on the map that can't be right, so the satellite's are used. Quiapo Church has 4.5 m and one floor, and Manila Ocean Park has the ten floors of its hotel on the whole aquarium. The other seven have only the floors of a podium or half of a tower, with no section for the rest, where the satellite saw 44 to 90 m over most of the roof. The last two have the 28 floors of a plan, and the satellite saw 15 and 28 m. */
const WRONG = { way: [27086772, 29282233, 27650454, 824726514, 308674610, 267170870, 59342709, 183944619, 182955968, 542686799, 642781529] };

/** The map has a height or floors for one building in seven, and those always win. The others are read from Google's satellite heights of 2023. Overture adds the houses that the map lacks. */
async function roofs(buildings, box, { drawn = [], say }) {
  for (const b of buildings) if (WRONG[b.type]?.includes(b.id)) { const { height, "building:levels": floors, ...rest } = b.tags; b.tags = rest; }
  const mine = buildings.filter((b) => !isUndrawn(b.tags)), pieces = unmapped(await overturePieces(box, say), mine.map(lineOf).filter((l) => l.length > 3)).filter((q) => { const b = boxOf(q.ring), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; return !NOT_HOUSES.some((r) => inside(c, r)); });
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const seen = await openTops({ manifest: "33_EPSG_32651_2023_06_30.json", zone: 51 }, box), at = (lat, lon) => truer(seen(lat, lon));
  const known = (t = {}) => { const m = parseFloat(t.height), n = parseFloat(t["building:levels"]); return m > 0 ? m : n > 0 ? n * 3.4 : 0; };
  // Sections with a height of their own, by the building that holds them. The satellite must not lift the podium around them to the height of the tower.
  const sections = drawn.filter((e) => known(e.tags) > 0).map((e) => ({ ring: lineOf(e), m: known(e.tags) })).filter((q) => q.ring.length > 3), middleOf = (r) => { const b = boxOf(r); return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; };
  const all = [...mine.map((b) => ({ b, id: b.type[0] + b.id, ring: lineOf(b), m: known(b.tags) })), ...pieces.map((q, i) => ({ q, id: `p${i}`, ring: q.ring, m: 0 }))].filter((o) => o.ring.length > 2);
  for (const o of all) { o.size = sizeOf(o.ring); if (o.m) continue; o.read = topOf(heightsIn(o.ring, at, 2)); const x = boxOf(o.ring); o.holds = o.b ? sections.filter((s) => { const c = middleOf(s.ring); return c[0] > x[0] && c[0] < x[2] && c[1] > x[1] && c[1] < x[3] && inside(c, o.ring); }) : []; }
  // A small outline that reads tall is nearly always a house beside a tower, so it doesn't count as one.
  const tall = [...all.filter((o) => (o.m >= TOWER) || (!o.m && o.read >= TOWER && o.size >= 350 && !o.holds.length)), ...sections.filter((s) => s.m >= TOWER).map((s) => ({ id: "", ring: s.ring }))], beside = closeTo(tall);
  let added = 0, spared = 0;
  for (const o of all) {
    if (o.m || o.read === null) continue;
    let m = o.read;
    if (o.holds.length || (m >= 12 && !(m >= TOWER && o.size >= 350))) {
      const mixed = heightsIn(o.ring, (lat, lon) => (beside(lat, lon, o.id) ? 1 : null), 2).length, clear = !mixed ? null : topOf(heightsIn(o.ring, (lat, lon) => (beside(lat, lon, o.id) ? null : at(lat, lon)), 2));
      if (mixed) { spared++; m = clear === null ? null : Math.min(m, clear); }
    }
    // No outline is taller than a few times its width.
    if (m !== null) m = Math.min(m, Math.max(12, Math.sqrt(o.size) * (o.size < 300 ? 3 : 4)));
    if (m === null) continue;
    o.got = Math.round(m * 10) / 10; added++;
    if (o.q) o.q.m = o.got;
    else if (!/^(roof|carport)$/.test(o.b.tags?.building ?? "") && !(parseInt(o.b.tags?.start_date?.match(/\d{4}/)?.[0] ?? "0", 10) >= 2023)) { o.b.tags = { ...o.b.tags, height: String(o.got) }; o.b.middle = "rough"; }
  }
  say(`Kept ${spared} houses from taking the height of a tower beside them.`);
  // The map can draw 44,200 buildings. Leaving the smallest out would empty Tondo and Baseco, where homes of 10 to 20 square meters stand wall to wall, so the smallest are joined with their neighbors.
  const half = (box[2] - box[0]) / 2 * METERS / 1.05 * 0.985, on = all.filter((o) => { const c = flat(middleOf(o.ring)); return o.size >= 3 && Math.max(Math.abs(c[0]), Math.abs(c[1])) <= half; });
  const small = on.filter((o) => o.size < TINY && !Object.keys(o.b?.tags ?? {}).some((k) => /^(name|wikidata|historic|amenity|shop)$/.test(k))).sort((a, b) => a.size - b.size), over = on.length - (MOST - SPARE), typical = 5.5;
  if (over <= 0) return { added, houses: pieces.filter(stays) };
  // Joining four into one saves three.
  const left = joined(small.map((o) => ({ ring: o.ring.map(([lon, lat]) => P.to({ lat, lon })), height: o.got ?? (o.m || typical), o })), over), gone = new Set(left.used.map((h) => h.o)), ids = new Set([...gone].filter((o) => o.b).map((o) => o.b)), lost = new Set([...gone].filter((o) => o.q).map((o) => o.q));
  for (let i = buildings.length - 1; i >= 0; i--) if (ids.has(buildings[i])) buildings.splice(i, 1);
  say(`Joined ${gone.size} homes under ${TINY} square meters into ${left.blocks.length} outlines, which saves ${gone.size - left.blocks.length} of the ${over} that are too many.`);
  return { added, houses: [...pieces.filter((q) => !lost.has(q)), ...left.blocks.map((b) => ({ ring: b.ring.map((q) => { const { lat, lon } = P.from(q); return [lon, lat]; }), m: Math.round(b.height * 10) / 10, main: true }))].filter(stays) };
}

/** Joins the smallest homes, each with up to five others whose walls stand within about 1.5 m, until `over` outlines are saved. Rings are in half meters. */
export function joined(homes, over) {
  const NEAR = 3, grid = new Map(), cell = (v) => Math.floor(v / 30), key = (x, y) => `${cell(x)},${cell(y)}`, blocks = [], used = [];
  for (const h of homes) { h.box = boxOf(h.ring); h.c = [(h.box[0] + h.box[2]) / 2, (h.box[1] + h.box[3]) / 2]; const k = key(...h.c); (grid.get(k) ?? grid.set(k, []).get(k)).push(h); }
  const off = ([x, y], [a, b], [c, d]) => { const l = (c - a) ** 2 + (d - b) ** 2, t = l ? Math.min(1, Math.max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / l)) : 0; return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)); };
  const gap = (r, s) => Math.min(...[[r, s], [s, r]].flatMap(([p, q]) => p.flatMap((v) => q.map((w, i) => off(v, w, q[(i + 1) % q.length])))));
  let saved = 0;
  for (const h of homes) {
    if (saved >= over) break;
    if (h.taken) continue;
    const group = [h];
    h.taken = true;
    for (let i = 0; i < group.length && group.length < 6; i++) {
      const g = group[i];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const n of grid.get(key(g.c[0] + a * 30, g.c[1] + b * 30)) ?? []) if (!n.taken && group.length < 6 && Math.abs(n.height - h.height) < 4 && gap(g.ring, n.ring) < NEAR) { n.taken = true; group.push(n); }
    }
    if (group.length < 2) { h.taken = false; continue; }
    const [ring, ...more] = outlineOf(group.map((g) => g.ring), undefined, true);
    // Where the joined outline came out in pieces or far from the ground its homes cover, they stay as they are.
    const covers = group.reduce((s, g) => s + Math.abs(area(g.ring)), 0);
    if (!ring || more.length || area(ring) > covers * 1.6 || area(ring) < covers * 0.6) { for (const g of group) g.taken = false; continue; }
    blocks.push({ ring, height: group.map((g) => g.height).sort((a, b) => a - b)[group.length >> 1] }); used.push(...group); saved += group.length - 1;
  }
  return { blocks, used };
}

// Manila, on the flat shore of its bay, a few meters above the sea. The world's ground heights hold the tops of its towers, which look like hills.
export default {
  box: [14.53, 120.92, 14.64, 121.003], bare: true, flat: true, roofs, towers: true, square: true,
  // Both have a roof, although the map calls them stadiums.
  roofed: ["w22480442", "w22480443"],
  // November 17, 2026, without a cloud over the city.
  greenery: { day: "S2B_MSIL2A_20261117T021949_R003_T51PTS_20261117T043244", cover: "ESA_WorldCover_10m_2021_v200_N12E120", dry: true,
    // The middle of Rizal Park, from the monument to the great lawn, where the map has each tree and the satellite's 10 m squares filled the plaza with a wood.
    open: [[[14.58109, 120.97672], [14.58375, 120.98123], [14.58452, 120.98075], [14.58186, 120.97624]]], source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green and trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};

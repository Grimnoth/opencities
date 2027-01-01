// Building heights and trees that cities publish themselves. Heights are used only for buildings whose height the map doesn't have.
import { readdirSync } from "node:fs";
import { isUndrawn } from "./undrawn.mjs";
import { leavesStreets, overBridge } from "./paved.mjs";
import { addFrance } from "./france.mjs";
import { heightOf, LOCAL } from "./sections.mjs";
import { addTops, corrected, GOOGLE_TOPS, topsHere, withTops } from "./openbuildings.mjs";
import { boxOf, inside, METERS, middle } from "./geo.mjs";

/** Every city's own entry, from its file in `cities/`. Each covers a box of [south, west, north, east], and gives heights in meters by the city's own building number, which the map records in `tag`. No two boxes overlap, so their order doesn't matter. */
export const CITIES = (await Promise.all(readdirSync(new URL("./cities/", import.meta.url)).filter((f) => f.endsWith(".mjs")).sort().map((f) => import(new URL(`./cities/${f}`, import.meta.url))))).map((m) => m.default);
const cityAt = ([lat, lon]) => CITIES.find(({ box: [s, w, n, e] }) => lat > s && lat < n && lon > w && lon < e);

/** Whether the city's list holds far more trees than a map can draw, so a share of them is picked that stands evenly. */
export const spreadsTrees = (center) => Boolean(cityAt(center)?.trees?.spread);

/** The city's own list of trees inside a box, or null if it doesn't publish one we know of. One that is `whole` has every tree, so none are added in woods and parks. One that is `measured` holds every treetop in the built-up land, so typical trees only fill the woods beyond it. */
export async function cityTrees(center, box, shapesOnly = false, say) {
  const trees = cityAt(center)?.trees;
  if (!trees || (shapesOnly && trees.positionsOnly)) return null;
  const list = await trees.read(box, say);
  // `also` credits whoever else some of these trees come from.
  return { list, source: trees.source, also: trees.also?.(list) ?? [], shapeSource: trees.shapeSource, whole: Boolean(trees.whole), neat: Boolean(trees.neat), treeless: trees.treeless ?? [], measured: Boolean(trees.measured) };
}

/** A survey that names trees already on the map, without planting new ones. */
export const treeSurveyIn = (center) => cityAt(center)?.survey;

/** Whether a city's own data takes precedence over a shared inventory. */
export const hasCityTreeInventory = (center) => {
  const city = cityAt(center);
  return Boolean(city?.trees || city?.survey);
};

/** Whether mountains stand inside this city, so it needs finer ground and the country around it. */
export const hasMountains = (center) => Boolean(cityAt(center)?.mountains);

/** The mountains behind a city whose own map has none, as `backdropFor` in `backdrop.mjs` takes them. */
export const backdropIn = (center) => cityAt(center)?.backdrop;

/** Whether this city's summits are raised to the heights on the map, as a park's are. */
export const raisesPeaks = (center) => Boolean(cityAt(center)?.peaks) && cityAt(center).peaks !== "named";

/** Whether this city's summits are on its map. With `peaks: "named"` the ground stays as it was measured. */
export const namesPeaks = (center) => Boolean(cityAt(center)?.peaks);

/** Whether this city's waterfalls are drawn, as a park's are. */
export const drawsFalls = (center) => Boolean(cityAt(center)?.falls);

/** Whether only the buildings inside this city's border are drawn, for a wide map whose neighboring towns would take their places. The ground goes on past the border, where the photo is blurred. */
export const onlyOwn = (center) => Boolean(cityAt(center)?.own);

/** How far apart this city's ground heights are, in meters, where a cliff needs them closer than usual. */
export const groundStep = (center) => cityAt(center)?.step ?? null;
/** How far the country around a mountain map is drawn, in meters from its middle, for a place that is known for a summit farther away than usual, such as Etna seen from Taormina. */
export const farIn = (center) => cityAt(center)?.far;

/** Whether raised railways are drawn as well as raised roads. */
export const raisesRails = (center) => Boolean(cityAt(center)?.rails);

/** Where this city's ground is drawn finer, such as between quay walls, and what reads it. */
export const finerIn = (center) => cityAt(center)?.finer ?? null;

/** Whether tall trees lean over this city's homes, and its scan doesn't tell them from roofs. */
export const isWooded = (center) => Boolean(cityAt(center)?.wooded);

/** How large a building's low sections may be to be left out as light wells: `most` square meters, and `under` that share of its full height. Undefined keeps them all. */
export const lightWells = (center) => cityAt(center)?.wells;
/** How far, in half meters, a corner of a building's section may stand out from a straight wall and still be left out. 0 keeps every corner. */
export const slightCorners = (center) => cityAt(center)?.slight ?? 0;
/** Whether outlines of whole blocks go where the map also has each of their houses. */
export const leavesOldBlocks = (center) => Boolean(cityAt(center)?.oldBlocks);
/** Whether a downloaded map gives this city the addresses of buildings that stand across the map's edge. */
export const readsAcrossEdge = (center) => Boolean(cityAt(center)?.acrossEdge);
/** Whether the map already holds most of this city's street trees, so a treetop in the scan beside one is the same tree. */
export const matchesTrees = (center) => Boolean(cityAt(center)?.trees?.matched);
/** Buildings that a scan only sees as branches, by map id, where the map's own height is better. Only `npm run measure` uses it. */
export const underTreesIn = (center) => new Set(cityAt(center)?.underTrees);

/** How many of the trees at a spot are palms, from 0 to 1, for trees whose species nobody recorded. */
export const palmsIn = (center) => cityAt(center)?.palms ?? null;

/** The streets whose shops stand back under the floors above them. */
export const arcadesIn = (center) => cityAt(center)?.arcades ?? [];
/** Squares whose 3D model has its own benches and bins, as outlines of [latitude, longitude], so roaming doesn't add them again. */
export const furnishedIn = (center) => cityAt(center)?.furnished ?? [];
/** A city's own list of its litter bins, in place of the map's. */
export const binsIn = (center) => cityAt(center)?.bins ?? null;

/** Optional rules for seats already in models and missing bench bearings. */
export const furnitureIn = ({ center, id }, folder) => cityAt(center)?.furniture?.(folder, id);
/** Whether lawns that the map draws as a relation, with gaps for roads and buildings, are read too. */
export const lawnsIn = (center) => Boolean(cityAt(center)?.lawns);
/** Whether the ponds of a salt works are drawn, as water. */
export const saltIn = (center) => Boolean(cityAt(center)?.salt);

/** Dry docks that stay full of water, such as one with a museum ship in it, by map id. */
export const floodedIn = (center) => cityAt(center)?.flooded ?? [];

/** Parks that are really paved squares, by map id. They aren't drawn green, and the map draws each of their lawns by itself. */
export const bareParksIn = (center) => cityAt(center)?.bareParks ?? [];

/** The metro viaducts of a city that describes them, for `viaducts.mjs`. */
export const viaductsIn = (center) => cityAt(center)?.viaducts;

/** The usual heights of a small, a middle and a large building without a recorded one, in meters, where a place's homes are lower than most. They also win over the few known ones, because mappers count the floors of taller buildings first. */
export const usualHeightsIn = (center) => cityAt(center)?.usual;

/** More spots, as [lat, lon], around which a wide map keeps its woods full, besides its opening view. */
export const fullerIn = (center) => cityAt(center)?.fuller ?? [];

/** The widest any road is drawn at a place, in meters, or no limit. Without lanes on the map, a main road is drawn 11 to 13 m wide, with room for four lanes. */
export const widestIn = (center) => cityAt(center)?.widest ?? Infinity;

/** Local roof estimates for buildings without detailed sections. */
export const typicalRoofIn = (center) => cityAt(center)?.typicalRoof;

/** The longest tunnel that counts as a passage under a bridge, in meters. */
const PASSAGE = 40;
/** Short tunnels that a street with a bridge crosses. The street runs on at its own level below, as Rua Nova do Carvalho in Lisbon does under Rua do Alecrim. Left out, its two ends would look like side streets of the bridge and climb up to it. */
function underBridges([lat], ways) {
  const wide = METERS * Math.cos((lat * Math.PI) / 180), flat = (w) => w.geometry.map((q) => [q.lon * wide, q.lat * METERS]), legs = (l) => l.slice(1).map((q, i) => [l[i], q]), side = ([a, b], [c, d], [x, y]) => Math.sign((c - a) * (y - b) - (d - b) * (x - a));
  const whole = (w) => w.geometry?.length > 1 && w.geometry.every(Boolean), short = ways.filter((w) => w.tags?.tunnel === "yes" && whole(w) && legs(flat(w)).reduce((sum, [a, b]) => sum + Math.hypot(b[0] - a[0], b[1] - a[1]), 0) <= PASSAGE);
  if (!short.length) return new Set();
  const spans = ways.filter((w) => w.tags?.highway && !w.tags.loose && !w.tags.tunnel && w.tags.bridge && w.tags.bridge !== "no" && whole(w)).flatMap((w) => legs(flat(w)));
  return new Set(short.filter((w) => legs(flat(w)).some(([a, b]) => spans.some(([c, d]) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0))));
}

/** Mapped as tunnels, but actually at street level: under a raised building that a city lists, or under a bridge. */
export function surfacePassages(center, ways) {
  const passages = cityAt(center)?.passages, under = underBridges(center, ways);
  for (const way of ways) if ((passages?.has(way.id) && way.tags?.tunnel === "yes") || under.has(way)) {
    delete way.tags.tunnel;
    delete way.tags.layer;
  }
}

/** Streets that the map calls service roads and that this city draws all the same, by name, such as a university's main avenue. */
export const serviceStreetsIn = (center) => cityAt(center)?.serviceStreets ?? null;

/** The sizes of a sharper photo of the middle of this city, for computers and phones, in pixels. */
export const closerPhotoIn = (center) => cityAt(center)?.closerPhoto ?? null;

/** Footbridges whose line somebody measured, as [lat, lon, height], in place of the map's. They are 3 m wide, unless the line has a `width`. Only bridges with a name are read from the map, so a line with a `name` of its own adds the path that the map leaves nameless. */
export function measuredPaths(center, ways) {
  const lines = cityAt(center)?.footbridges;
  for (const [id, { name }] of Object.entries(lines ?? {})) if (name && !ways.some((w) => w.type === "way" && w.id === +id)) ways.push({ type: "way", id: +id, tags: { highway: "footway", bridge: "yes", name } });
  if (lines) for (const way of ways) if (lines[way.id] && way.type === "way") {
    way.geometry = lines[way.id].map(([lat, lon]) => ({ lat, lon }));
    way.tags = { ...way.tags, across: lines[way.id].width ?? 3, ...(lines[way.id].model && { surfaceKind: "model" }) };
    delete way.nodes;
  }
}

/** Whether walking streets and squares get paving where the map says they are paved with stones, and only there. */
export const pavesWalks = (center) => Boolean(cityAt(center)?.paved);
/** Adds the paving that a city's file gives in `surfaces`, by way id, where the map gives none or only says "paved". What the map says otherwise counts. */
export function surfacedIn(center) {
  const surfaces = cityAt(center)?.surfaces;
  return (way) => (surfaces?.[way.id] && way.type !== "relation" && /^(paved)?$/.test(way.tags?.surface ?? "") ? { ...way, tags: { ...way.tags, surface: surfaces[way.id] } } : way);
}

/** Tells which ways are no streets for cars there, because `street.json` paves them. It only tells, and the ways stay in the map, so the houses on the two sides of such a street stay apart.
 * They also stay among the roads, marked with `asWalked`, so a bridge over one is worked out as before.
 * `paved` may also be a list of map ids: walks that the map doesn't call paved with stones, but that would be asphalt inside a square it paves or through the arches of a model.
 * One that the roads raise as a bridge is still a street, also where only a contributed bridge says so. `known` are those bridges, and `p` is the map's projection. */
export function pavedWalkIn(center, known = [], p) {
  if (!pavesWalks(center)) return () => false;
  const bridged = overBridge(known, p), surfaced = surfacedIn(center), { paved } = cityAt(center), inside = new Set(Array.isArray(paved) ? paved : []);
  return (way) => (leavesStreets(surfaced(way).tags) || inside.has(way.id)) && !bridged(way);
}

/** The same footbridges for `heightsAlong`, as if each were a model with a measured road. `low` is the map's zero above the sea. */
export const pathsAlong = (center, low = 0) => Object.values(cityAt(center)?.footbridges ?? {}).map((l) => ({ road: { width: 4, ends: [l[0], l.at(-1)], along: l.map(([lat, lon, up]) => [lat, lon, up - low]) } }));

/** Stadiums with a roof that the map doesn't mention, by map id. */
export const roofedIn = (center) => cityAt(center)?.roofed ?? [];

/** Whether small houses are joined into blocks as soon as there are more buildings than can be drawn, for a city where mappers drew every house of each terrace. Leaving the smallest out would empty those streets. */
export const joinsHouses = (center) => Boolean(cityAt(center)?.joins);
/** Whether the smallest of those blocks keep four corners. Without it, some come out as thin triangles. */
export const squareBlocks = (center) => Boolean(cityAt(center)?.square);
/** How far those blocks may be made plainer, for a wide city that would take too much graphics memory. */
export const lighterBlocks = (center) => cityAt(center)?.lighter;

/** How many mapped trees are drawn, where that is more than usual. */
export const mostTreesIn = (center) => cityAt(center)?.mostTrees;
/** The same for the trees that a photo or a satellite adds. */
export const mostCanopyIn = (center) => cityAt(center)?.mostCanopy;

/** Whether a city's list of trees holds every tree there is, so none are made up for its parks and woods. */
export const everyTreeIn = (center) => Boolean(cityAt(center)?.trees?.every);

/** A city's own building stone: the usual colors for stone walls, and what to draw instead. Contributed buildings keep the colors that they give. */
export const stonesIn = (center) => cityAt(center)?.stones ?? null;

/** A canopy survey estimates crowns rather than locating individual trunks. */
export const treePlacementIn = (center) => cityAt(center)?.trees?.place;


/** How many floors a building has, by map id, where the map's own height is plainly a mistake. Null means that nobody knows, so it gets the usual height for its size. */
export const trueFloorsIn = (center) => cityAt(center)?.trueFloors ?? {};

/** The map ids of bridges that only people cross, where OpenStreetMap calls them roads. */
export const walkedBridgesIn = (center) => cityAt(center)?.walkedBridges ?? [];

/** Whether a building without a height is compared only with its own kind, as `towers` in `LOCAL` does for a whole country. */
export const comparesKinds = (center) => Boolean(cityAt(center)?.towers);

/** Whether trees also keep clear of the edges of rock walls. On a height every 10 m, a tree on the brink of a tall cliff would throw its shadow far up into the sky. */
export const clearsWalls = (center) => Boolean(cityAt(center)?.clearWalls);

/** The satellite picture that shows how green a city without open aerial photos is, or undefined. */
export const greeneryIn = (center) => cityAt(center)?.greenery;

/** Rivers the map lacks, shaped like the map's own, and where they come from. */
export function riversIn(center) {
  const own = cityAt(center)?.rivers;
  return own ? { ways: own.lines.map(({ name, width, line }, i) => ({ type: "way", id: -1 - i, tags: { waterway: "river", name, width: String(width) }, geometry: line.map(([lat, lon]) => ({ lat, lon })) })), source: own.source } : null;
}

/** Woods the map lacks at a place, with their credit, or null. `ground` keeps them off bare rock, steeper than about 60 degrees. */
export async function cityWoods(center, box, say, ground) {
  const city = cityAt(center), D = 15 / METERS;
  if (!city?.woods) return null;
  const wall = ground ? (lat, lon) => Math.hypot(ground(lat + D, lon) - ground(lat - D, lon), ground(lat, lon + D) - ground(lat, lon - D)) > 52 : undefined;
  return { ways: await city.woods(box, say, wall), source: city.woodsSource };
}

/** Whether cemeteries here are bare stone, without grass. */
export const stonyGraves = (center) => Boolean(cityAt(center)?.stony);

/** Puts surveyed levels into the world's ground heights, where a city has a few of them. */
export const settles = (center) => cityAt(center)?.settle ?? null;

/** Whether this city's hills are kept although they cover little of its map. */
export const keepsHills = (center) => Boolean(cityAt(center)?.hilly);

/** Whether nothing here lies below the sea, so the ground comes down to the water along the coast. */
export const countsFromSea = (center) => Boolean(cityAt(center)?.fromSea);

/** Whether a large lake runs past the map's edge, so its photo beyond it is painted in the map's water color. */
export const blueLakesIn = (center) => Boolean(cityAt(center)?.blueLakes);

/** A lake whose identified shore continues beyond the city's map. */
export const lakeShoreIn = (center) => cityAt(center)?.lakeShore;

/** Heights of surveyed sections of elevated roads, by OpenStreetMap way. */
export const roadSurveyIn = (center, projection, low) => cityAt(center)?.roadSurvey?.(projection, low);

/** The bare ground's height, where a city publishes it. Satellite heights include the tops of tall buildings, which look like hills. */
export async function cityGround(center, box, say, ways) { return (await cityAt(center)?.ground?.(box, say, ways)) ?? null; }
/** Measured heights of the roads on a city's bridges, as an answer for a point in meters east and north, in meters above the map's zero. Undefined where nobody measured them. `low` is how high that zero is above the sea. A city whose scan can also see a gap or the road above marks its answer with `doubt`, so only a height that fits its neighbors is kept. The answer is told what height was expected there, which helps where a scan also shows roofs. */
export async function cityBridges(center, box, p, low, say) {
  const at = await cityAt(center)?.bridges?.(box, say);
  return at && Object.assign((x, y, expected) => { const { lat, lon } = p.from([x * 2, y * 2]), up = at(lat, lon, expected + low); return up === null ? null : up - low; }, { sure: !at.doubt, doubt: Boolean(at.doubt), every: Boolean(at.every) });
}

/** Whom to credit for the bare ground, where that isn't already the source of the building heights. */
export const groundCredit = (center) => cityAt(center)?.groundSource ?? null;
/** Whether that ground covers the whole map, so the world's heights are used only beyond it. */
export const wholeGround = (center) => Boolean(cityAt(center)?.whole);
/** Whether wide rivers and lakes must be leveled although the bare ground is known, because its survey took ships for land. */
export const needsCalm = (center) => Boolean(cityAt(center)?.calm);
/** Whether a city's low ground is one even level, which is then drawn as sharply as a flat map. */
export const isLevel = (center) => Boolean(cityAt(center)?.level);
/** Whether a city stands in a lagoon, on islands with canals of their own. */
export const inLagoon = (center) => Boolean(cityAt(center)?.lagoon);
/** Whether streets for walking and cycling, and the bridges that carry them, are drawn. */
export const drawsPaths = (center) => Boolean(cityAt(center)?.paths);
/** Whether a coastal plain should stay flat so streets stay sharp instead of blurring across a wide terrain grid. */
export const isFlat = (center) => Boolean(cityAt(center)?.flat);
/** Whether tall buildings must be taken out of the world's ground heights here. A number is how tall they must be, in meters, for a city with ordinary houses on a real slope. */
export const needsBare = (center) => cityAt(center)?.bare ?? false;
/** Whether lakes must be levelled here, all but their islands, because steep shores in the world's ground heights reach into the water. */
export const levelsLakes = (center) => Boolean(cityAt(center)?.levelLakes);

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

const sizeOf = (r) => { const [x0, y0] = r[0]; return Math.abs(r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + (x - x0) * (b - y0) - (a - x0) * (y - y0); }, 0)); };

/** Looks up heights by where a building stands: the middle height over the ground it covers, when at least half of it is known. A shop at the foot of a tower can lie inside the tower's own outline, so a tall outline counts only for a building that fills a good part of it. */
export function heightsFrom(outlines) {
  const CELL = 0.0005, grid = new Map(), cells = ([a, b, c, d], on) => { for (let i = Math.floor(a / CELL); i <= Math.floor(c / CELL); i++) for (let j = Math.floor(b / CELL); j <= Math.floor(d / CELL); j++) on(i * 1e6 + j); };
  for (const o of outlines) { const q = { ...o, box: boxOf(o.ring), size: sizeOf(o.ring) }; cells(q.box, (k) => (grid.get(k) ?? grid.set(k, []).get(k)).push(q)); }
  return (line) => {
    const box = boxOf(line), size = sizeOf(line), near = new Set(), found = [];
    cells(box, (k) => { for (const q of grid.get(k) ?? []) if (q.box[0] <= box[2] && q.box[2] >= box[0] && q.box[1] <= box[3] && q.box[3] >= box[1] && (q.m < 25 || size > q.size * 0.35)) near.add(q); });
    if (!near.size) return null;
    let all = 0;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const p = [box[0] + ((i + 0.5) / 6) * (box[2] - box[0]), box[1] + ((j + 0.5) / 6) * (box[3] - box[1])];
      if (!inside(p, line)) continue;
      all++;
      let m = 0;
      for (const q of near) if (q.m > m && p[0] >= q.box[0] && p[0] <= q.box[2] && p[1] >= q.box[1] && p[1] <= q.box[3] && inside(p, q.ring)) m = q.m;
      if (m) found.push(m);
    }
    return all && found.length >= all / 2 ? found.sort((a, b) => a - b)[found.length >> 1] : null;
  };
}

/** Looks up the measured roof of a building, where the survey has one of about the same size and height in the same spot. A roof over part of a building says nothing about the rest. Surveys whose roofs are a set of tags have `addRoofs` for them. */
export function roofsFrom(outlines) {
  const CELL = 0.0005, grid = new Map(), key = ([x, y]) => Math.floor(x / CELL) * 1e6 + Math.floor(y / CELL);
  for (const o of outlines) if (typeof o.roof === "string") { const q = { ...o, size: sizeOf(o.ring) }, k = key(middle(o.ring)); (grid.get(k) ?? grid.set(k, []).get(k)).push(q); }
  return (line, m) => {
    const c = middle(line), size = sizeOf(line);
    for (const dx of [0, -CELL, CELL]) for (const dy of [0, -CELL, CELL]) for (const q of grid.get(key([c[0] + dx, c[1] + dy])) ?? []) if (Math.abs(q.m - m) < 0.5 && size > q.size * 0.7 && size < q.size * 1.4 && inside(middle(q.ring), line)) return q;
    return null;
  };
}

/** Cities often record a mall and the tower beside it as one building. A wide building with few floors can't be that tall, so its floors are the better guide. */
export function towers(tags, line, m) {
  const floors = parseFloat(tags?.["building:levels"]), wide = sizeOf(line) / 2 * METERS ** 2 * Math.cos((line[0][1] * Math.PI) / 180);
  return floors > 0 && wide > 3000 && m > floors * 8 + 40;
}

/** Adds the city's own heights to buildings without one, and then Google's satellite heights where it has looked, unless the city's file reads those by itself. Returns whom to credit and what else the city has, or null if nothing was added. `tops` gives the satellite's height of a roof, by its outline. `hidden` says which outlines lie inside a contributed shape, where the satellite saw that shape instead. */
export async function addRecords(buildings, center, box, country, say, drawn = [], ground = [], { look = topsHere, must = false, hidden = () => false } = {}) {
  const own = await cityRecords(buildings, center, box, country, say, drawn, ground);
  if (/2\.5D/.test(cityAt(center)?.source?.name)) return own;
  // A new place can do without them, so a lost connection only says so, unless they `must` be there.
  const at = await look(box).catch((e) => { if (must) throw e; say(`Google's satellite heights couldn't be read, so those buildings stay estimated: ${e.message}`); return null; });
  if (!at) return own;
  const known = buildings.flatMap((b) => { const [m, how] = heightOf(b.tags ?? {}, 0, LOCAL[country]?.home), ring = lineOf(b); return how && ring.length > 3 ? [{ ring, m }] : []; }), tops = corrected(known, at), added = addTops(buildings, at, (ring) => (hidden(ring) ? null : tops(ring)));
  if (tops.by.some((k) => k !== 1)) say(`The satellite's heights are multiplied by ${tops.by.map((k) => k.toFixed(2)).join(", ")} for small, middle-sized and large buildings, to agree with what is known here.`);
  if (added) say(`${added} more heights come from Google's satellite pictures of 2023.`);
  if (!own) return added ? { added, source: GOOGLE_TOPS, tops } : null;
  return { ...own, added: (own.added ?? 0) + added, also: [...(own.also ?? []), GOOGLE_TOPS], tops, ...(own.houses && { houses: own.houses.map((q) => (q.m || q.floors || q.official ? q : withTops([q], at, tops)[0])) }) };
}

/** Adds the city's height to buildings without one. Returns the city's credit line, or null if nothing was added. */
async function cityRecords(buildings, center, box, country, say, drawn = [], ground = []) {
  const city = cityAt(center);
  // A French town that measures its own roofs asks for the national map itself.
  if (country === "fr" && !city?.roofs) { const got = await addFrance(buildings, center, box); city?.houseRoofs?.(buildings); return got; }
  if (!city) return null;
  if (city.clay) for (const b of buildings) b.clay = city.clay(b.tags ?? {}, lineOf(b), b.id);
  // Heights measured inside each outline on the map.
  if (city.roofs) { const got = await city.roofs(buildings, box, { center, drawn, ground, say }); if (!got) return null; return { ...(typeof got === "number" ? { added: got } : got), source: city.source }; }
  if (city.outlines) {
    const pieces = await city.outlines(box, say), heightAt = heightsFrom(pieces.filter((q) => q.m)), differ = [];
    const roofAt = roofsFrom(pieces);
    let added = 0;
    for (const b of buildings) {
      const line = lineOf(b), m = line.length > 3 ? heightAt(line) : null; let said = parseFloat(b.tags?.height);
      if (!m || towers(b.tags, line, m)) continue;
      // Where a city counts floors and measures no heights, its count fills in for the map's.
      if (city.floors) { if (!(said > 0) && !(parseFloat(b.tags?.["building:levels"]) > 0)) { b.tags["building:levels"] = String(Math.round(m / city.floors)); added++; } continue; }
      // A height that can't be right makes way for the city's, or for the floors where those are the better guide.
      if (said > 0 && city.wrong?.(b.tags, said, m)) { delete b.tags.height; said = NaN; }
      if (!(said > 0)) { if (city.doubt?.(b.tags, m)) continue; if (city.roof) { b.official = city.roof(b.tags, line, m); added++; continue; } b.tags.height = m.toFixed(1); if (city.middle) b.middle = true; added++; const top = b.tags["roof:shape"] ? null : roofAt(line, m); if (top) { b.tags["roof:shape"] = top.roof; b.tags["roof:height"] ??= String(top.rise); if (top.colour && !b.tags["roof:material"]) b.tags["roof:colour"] ??= top.colour; } } else if (Math.abs(said - m) > Math.max(15, m * 0.3)) differ.push([Math.abs(said - m), `${b.type[0]}${b.id} ${b.tags["name:en"] ?? b.tags.name ?? ""} (map ${said} m, city ${m} m)`]);
    }
    // Where the map draws a whole block as one building, a city may know the houses in it.
    const split = await city.split?.(buildings, center, box, say);
    const extra = { sections: city.sections?.(pieces, buildings, drawn) ?? [], houses: city.houses?.(pieces, buildings.filter((b) => !isUndrawn(b.tags)).map(lineOf).filter((l) => l.length > 3), { center, ground }) ?? [] };
    return added || split?.houses || extra.houses.length ? { added, source: city.source, ...((split?.source || city.also) && { also: [...(split?.source ? [split.source] : []), ...(city.also ?? [])] }), ...extra, differ: differ.sort((a, b) => b[0] - a[0]).map(([, d]) => d) } : null;
  }
  if (!city.read) return null;
  // Numbers ending in 000000 stand for "not known" and are shared by many buildings.
  const missing = buildings.filter((b) => !b.tags?.height && /^\d{7}$/.test(b.tags?.[city.tag] ?? "") && !/000000$/.test(b.tags[city.tag]));
  const found = await city.read([...new Set(missing.map((b) => b.tags[city.tag]))].sort());
  let added = 0;
  for (const b of missing) { const m = found.get(b.tags[city.tag]); if (m) { b.tags.height = m.toFixed(1); added++; } }
  // A stadium's height on the map is often its field or its lowest stand.
  const low = (b) => b.tags?.building === "stadium" && !(parseFloat(b.tags.height) >= 16);
  const unknown = buildings.filter((b) => (!b.tags?.height && !b.tags?.["building:levels"]) || low(b)), large = city.large ? await city.large(box) : [];
  for (const b of unknown) {
    const line = lineOf(b);
    if (line.length < 4) continue;
    const c = middle(line), [x0, y0, x1, y1] = boxOf(line), size = (x1 - x0) * (y1 - y0);
    const same = large.find(({ ring, box: [a, d, f, g] }) => { const other = (f - a) * (g - d); return c[0] >= a && c[0] <= f && c[1] >= d && c[1] <= g && size > other * 0.6 && size < other * 1.6 && inside(c, ring); });
    if (same) { b.tags.height = same.m.toFixed(1); added++; }
  }
  return added ? { added, source: city.source } : null;
}

/** Whether trees that stand in a lane move to the curb, for a city whose trees are the tops of crowns that a laser scan found. */
export const curbsTreesIn = (center) => Boolean(cityAt(center)?.trees?.curb);

/** A city's own records of when its buildings were built, the best first. Before the year `rough`, a list is only right to about a decade. */
export const yearsIn = (center) => cityAt(center)?.years ?? null;

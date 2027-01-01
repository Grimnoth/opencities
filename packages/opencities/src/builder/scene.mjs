// Turns open map data into one scene file: buildings with their permanent map IDs, streets, water, parks and trees.
import { copenhagenWays, crossings, platforms } from "./copenhagen-streets.mjs";
import { mergeHouses } from "./blocks.mjs";
import { area, boxOf, inside, insideOf, middle, project, simplify, tidy } from "./geo.mjs";
import { groundFrom, knownBridges, roadHeights, roadWidths, shapeBridge } from "./bridges.mjs";
import { readExtract, wholeWater } from "./extract.mjs";
import { AEROWAYS } from "./airports.mjs";
// What only some cities ask for is looked up here, so a new option never touches the long lines below.
import { arcadesIn, drawsPaths, everyTreeIn, joinsHouses, lawnsIn, mostCanopyIn, mostTreesIn, raisesRails, serviceStreetsIn, squareBlocks, stonesIn, stonyGraves, treePlacementIn } from "./records.mjs";
import { lighterBlocks } from "./records.mjs";
import { lighter } from "./blocks.mjs";
import { floodedIn, roofedIn, saltIn } from "./records.mjs";
import { clearsWalls } from "./records.mjs";
import { greeneryIn } from "./records.mjs";
import { curbsTreesIn } from "./records.mjs";
import { keepOffRoads } from "./curbs.mjs";
import { comparesKinds, trueFloorsIn } from "./records.mjs";
import { fullerIn, surfacePassages, typicalRoofIn, usualHeightsIn, widestIn } from "./records.mjs";
import { countsFromSea, inLagoon } from "./records.mjs";
import { lagoonWater } from "./lagoon.mjs";
import { walkedBridgesIn } from "./records.mjs";
import { lakeShoreIn } from "./records.mjs";
import { roadSurveyIn } from "./records.mjs";
import { meetSea } from "./shore.mjs";
import { RAILS, railsIn } from "./roads.mjs";
import { fallsFrom } from "./falls.mjs";
import { drawsFalls } from "./records.mjs";
import { sinkSea } from "./ground.mjs";
import { PALM, withShape } from "../engine/tree-shapes.mjs";
import { palmsIn } from "./records.mjs";
import { shapeFrom } from "./plants.mjs";
import { overpass } from "./net.mjs";
import { arcadeRows, arcadesOf } from "./arcades.mjs";
import { isUndrawn } from "./undrawn.mjs";
import { isDriven } from "./piers.mjs";
import { layOut, levels, ROADS } from "./roads.mjs";
import { BEACHES, sandIn } from "./sand.mjs";
import { isWindowless } from "./windowless.mjs";
import { heightOf, isRuin, number, ROOFS, rowOf, solemn, STONE, underside } from "./sections.mjs";
import { cut, slits, piecesOf, roofRow, sharedWalls } from "./mansard.mjs";
import { cornersOf, coverOf, heightsAlong, heldBy, isOpen, overModels, placeModel, replacedBy, roadsOver, toMiddle } from "./models.mjs";
import { clip, clipLine, coastReach, join, landFrom } from "./shapes.mjs";
import { distantCoast } from "./shapes.mjs";
import { measuredPaths, pathsAlong } from "./records.mjs";
import { pavedWalkIn } from "./records.mjs";
import { asWalked } from "./paved.mjs";
import { spreadsTrees } from "./records.mjs";
import { lightWells, leavesOldBlocks, matchesTrees, slightCorners } from "./records.mjs";
import { withoutWells } from "./wells.mjs";
import { besideRoads, matched, withoutOldBlocks } from "./matched.mjs";
import { namesPeaks } from "./records.mjs";
import { bareParksIn } from "./records.mjs";
import { onRoads, standing, within } from "./standing.mjs";
import { asAccess, NAMED, namedStreets } from "./ways.mjs";
import { lowerUnder } from "./under.mjs";
import { hangFromMap, HUNG, hungTowers, takeHung } from "./hung.mjs";

/** Most green areas a map can hold before it opens too slowly. London has 9,800, and Warsaw's mappers drew every lawn, 32,000 in all. */
const LAWNS = 12000;
/** Leaves out the smallest lawns when there are too many, more of them farther from the center: under 100 square meters at 1 km, and under 600 at 6 km. `others` is how many green areas are there besides. */
export const fewLawns = (list, others = 0) => (list.length + others <= LAWNS ? list : list.filter((r) => area(r) > Math.hypot(...[0, 1].map((k) => r.reduce((s, q) => s + q[k], 0) / r.length)) / 20));

const BOAT = /^(boat|houseboat|ship)$/;
/** What the map says about named bridges that are closed to cars, for `bridgesIn`. */
export const CLOSED = ['way["highway"~"^(service|footway|cycleway)$"]["bridge"]["name"]', 'way["man_made"="bridge"]["name"]'];
const PATHS = { path: 1.6, footway: 1.6, track: 2.6, cycleway: 2 };
/** The most buildings a map draws. Past this, the smallest ones far from the center are left out. */
export const MOST = 26000;
/** The most trees taken from the map or a city's list, unless the city's own file has `mostTrees`. */
const MAPPED = 40000;
/** The most trees added from the photo, unless the city's own file has `mostCanopy`. */
const CANOPY = 60000;
/** Past this many times more buildings than can be drawn, there is no room to keep every house around the center itself. */
const DENSE = 10;
/** When a map has only this much more than it can draw, the smallest sheds and garages are left out, and every other house keeps its own shape. Much further over, those would be real homes and whole districts would stand empty, so they are joined into blocks. */
const SPARE = 0.2;
/** A mountain park has far more, on slopes that would look bare without them. */
const FOREST = 90000;
/** Maps that reach further than most may draw more, because they were asked for on purpose. */
export const mostFor = (reach) => Math.round(MOST * Math.min(1.7, Math.max(1, (reach / 6000) ** 2)));

/** Meters from the center to the side of the square the ground is drawn on. */
export const halfOf = (reach) => Math.round(reach * 1.05);

/** How much further than the map the coastline is drawn. */
const BEYOND = 2;
/** Half meters that the coastline beyond the edge may be off by. */
const ROUGH = 12;

/** Everything a place is made from, asked of the free service, or read from a downloaded `extract` when there is one. */
export async function readMap(center, reach, kind, { trees = true, extract, lush = false, leafy = false, access = false } = {}) {
  const p = project(center), k = reach * 2.2, a = p.from([-k, -k]), b = p.from([k, k]), box = [a.lat, a.lon, b.lat, b.lon].map((n) => Number(n.toFixed(5)));
  const paths = drawsPaths(center);
  const roads = Object.keys(ROADS).filter((k) => k !== "access").concat(kind === "park" ? Object.keys(PATHS) : []).join("|");
  // The ground is asked for in three parts, because a big city is too much for one.
  const questions = [
    ['way["building"]', 'relation["building"]'],
    ['way["building:part"]', 'relation["building:part"]'],
    [`way["highway"~"^(${roads})$"]`, ...(paths ? crossings : CLOSED)],
    ['way["natural"~"^(water|wood|coastline)$"]', 'relation["natural"~"^(water|wood)$"]', 'way["landuse"~"^(forest|grass|recreation_ground|cemetery|meadow)$"]', 'relation["landuse"~"^(forest|cemetery)$"]', 'way["leisure"~"^(park|golf_course|garden|pitch|stadium|swimming_pool)$"]', 'relation["leisure"~"^(park|golf_course|garden|stadium)$"]', 'way["man_made"="pier"]', 'relation["man_made"="pier"]', ...BEACHES, 'way["water"="reflecting_pool"]', 'way["waterway"~"^(river|stream)$"]', ...(kind === "park" || drawsFalls(center) ? ['node["waterway"="waterfall"]'] : []), ...(lush ? ['way["natural"~"^(scrub|heath|grassland|shrubbery)$"]', 'relation["natural"~"^(scrub|heath|grassland)$"]'] : []), ...(leafy ? ['way["natural"="scrub"]', 'relation["natural"="scrub"]', 'way["landuse"~"^(allotments|village_green)$"]', 'relation["landuse"~"^(allotments|village_green)$"]'] : [])],
    // Skipped where the city's own list of trees is used.
    ...(trees ? [['node["natural"~"^(tree|peak)$"]', 'way["amenity"~"^(university|college)$"]', 'relation["amenity"~"^(university|college)$"]', 'node["amenity"~"^(university|college)$"]']] : []),
  ];
  // Summits come with the trees above, and are asked for on their own where a city's list or a scan has those.
  if (!trees && (kind === "park" || namesPeaks(center))) questions[3].push('node["natural"="peak"]');
  if (raisesRails(center)) questions[2].push(RAILS);
  // Harbor docks are often mapped without being called water.
  questions[3].push('way["waterway"="dock"]', 'relation["waterway"="dock"]');
  questions[3].push(...HUNG);
  if (kind === "city") questions[3].push(AEROWAYS);
  if (inLagoon(center)) questions[3].push(...FIELDS);
  if (lawnsIn(center)) questions[3].push('relation["landuse"~"^(grass|recreation_ground|meadow)$"]');
  if (saltIn(center)) questions[3].push('way["landuse"="salt_pond"]', 'relation["landuse"="salt_pond"]');
  // Where the laser scan's trees are all there are, the wires over a railway must not be taken for trees.
  if (everyTreeIn(center)) questions[3].push('way["railway"="rail"]');
  // A downloaded map also shows the coast beyond the edge, so the city doesn't end in open sea.
  const c = p.from([-k * BEYOND, -k * BEYOND]), d = p.from([k * BEYOND, k * BEYOND]), answers = extract ? readExtract(extract, questions, box, [c.lat, c.lon, d.lat, d.lon]) : [];
  // One question at a time, as the free service asks.
  if (!extract) for (const parts of questions) answers.push(await overpass(`[out:json][timeout:180][maxsize:1000000000];(${parts.map((q) => `${q}(${box.map((n) => n.toFixed(5)).join(",")});`).join("")});out body geom;`));
  const [buildings, parts, ways, ...ground] = answers;
  surfacePassages(center, ways);
  measuredPaths(center, ways);
  if (extract) ground[0] = await wholeWater(ground[0], (ids) => overpass(`[out:json][timeout:180];relation(id:${ids.join(",")});out body geom;`));
  // Private and service roads, such as the one to a power station, only where a place asks for them. Driveways and the lanes of car parks stay out.
  if (access && !extract) ways.push(...asAccess(await overpass(`[out:json][timeout:180];way["highway"="service"][!"service"][!"tunnel"](${box.map((n) => n.toFixed(5)).join(",")});out body geom;`), ways));
  const named = serviceStreetsIn(center);
  if (named && !access && !extract) ways.push(...namedStreets(await overpass(`[out:json][timeout:180];${NAMED}(${box.map((n) => n.toFixed(5)).join(",")});out body geom;`), named));
  const { hung, ground: rest } = takeHung(ground[0]);
  ground[0] = rest;
  ground.unshift(paths ? copenhagenWays(ways) : bridgesIn(ways, kind, p));
  return { buildings, parts, ground: ground.flat(), hung, beyond: Boolean(extract) };
}

/**
 * The roads, and one deck for each named bridge that is closed to cars, as wide as its outline on the map.
 * Paths beside a road of the same name belong to that road's bridge.
 */
export function bridgesIn(ways, kind, p) {
  const { lat, lon } = p.from([0, 0]), walked = walkedBridgesIn([lat, lon]);
  if (walked.length) ways = ways.map((w) => (walked.includes(w.id) ? { ...w, tags: { ...w.tags, highway: "footway" } } : w));
  const isRoad = (w) => ROADS[w.tags.highway] || (kind === "park" && PATHS[w.tags.highway]), roads = ways.filter(isRoad);
  const open = new Set(roads.filter((w) => w.tags.bridge).map((w) => w.tags.name)), closed = new Map();
  const line = (w) => w.geometry.filter(Boolean).map((q) => p.to(q).map((v) => v / 2)), far = (l) => Math.hypot(l[0][0] - l.at(-1)[0], l[0][1] - l.at(-1)[1]);
  for (const w of ways) if (w.tags.highway && !isRoad(w) && w.tags.bridge && !open.has(w.tags.name) && line(w).length > 1) closed.set(w.tags.name, [...(closed.get(w.tags.name) ?? []), w]);
  const decks = [...closed].flatMap(([name, all]) => {
    const outline = ways.find((w) => w.tags.man_made === "bridge" && w.tags.name === name);
    if (!outline) return all.map((w) => ({ ...w, tags: { ...w.tags, highway: "pedestrian", loose: true } }));
    const ring = line(outline), middle = [0, 1].map((k) => (Math.min(...ring.map((q) => q[k])) + Math.max(...ring.map((q) => q[k]))) / 2);
    const longest = Math.max(...all.map((w) => far(line(w)))), whole = all.filter((w) => far(line(w)) > longest * 0.8);
    // Of the lanes and paths that cross all of it, the one nearest its middle stands for the bridge.
    const off = (w) => { const [a, b] = [line(w)[0], line(w).at(-1)]; return Math.abs((b[0] - a[0]) * (a[1] - middle[1]) - (a[0] - middle[0]) * (b[1] - a[1])) / far([a, b]); };
    const best = whole.sort((a, b) => off(a) - off(b))[0];
    // A bridge in pieces, or one with branches, keeps them all.
    if (far(ring.reduce((l, a) => { for (const b of ring) if (far([a, b]) > far(l)) l = [a, b]; return l; }, [ring[0], ring[0]])) > longest * 1.35) return all.map((w) => ({ ...w, tags: { ...w.tags, highway: "pedestrian", loose: true } }));
    return [{ ...best, tags: { ...best.tags, highway: "pedestrian", loose: true, across: Math.max(3, Math.min(40, Math.round((area(ring.map((q) => q.map((v) => v * 2))) / longest) * 2) / 2)) } }];
  });
  return [...roads, ...decks, ...railsIn(ways)];
}

/** A river's center line as a strip of water. */
const ribbon = ([w, ...l]) => {
  const p = [], left = [], right = [];
  for (let i = 0; i < l.length; i += 2) p.push([l[i], l[i + 1]]);
  p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (-(b[1] - a[1]) / d) * w, y = ((b[0] - a[0]) / d) * w; left.push([Math.round(q[0] + x), Math.round(q[1] + y)]); right.push([Math.round(q[0] - x), Math.round(q[1] - y)]); });
  const r = tidy([...right, ...left.reverse()]);
  return r ? [r.flat()] : [];
};

const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
/** A section with its courtyard cut out, so a hipped roof becomes one that slopes on each side. */
const yardRow = (t, ring, top, base) => {
  const row = rowOf(t, ring, top, base);
  if (row[2]) { row[2] = 5; row[3] = Math.min(row[3], 10); row[4] = slits(ring); }
  return row;
};
/** The same number from 0 to 1 every time for one building. */
const roll = (n, salt) => { const x = Math.sin((n % 100000) * 12.9898 + salt * 78.233) * 43758.5453; return x - Math.floor(x); };
/** Whether an ordinary house gets the typical roof that its city's file names in `clay`. */
export const takesRoof = (b) => b.clay?.whole && b.height >= (b.clay.low ?? 7) && b.height <= (b.clay.high ?? Infinity) && b.size >= 60 && b.size < 3500 && !ROOFS[b.t["roof:shape"]] && !solemn(b.t);
/** A typical roof inside the building's height, whether that is recorded or a guess. A city can name the shape and its rise, for houses that stand apart, and a wall color for houses without one. */
export function typicalRow(b, joined) {
  const row = rowOf(b.t, b.ring, b.height);
  row[2] = b.clay.shape ?? 5; row[3] = Math.round((b.clay.rise ?? 2.5) * 2 + roll(b.n, 6) * 2); row[4] = b.clay.shape ? 0 : joined(b); row[6] ||= b.clay.wall ?? ""; row[7] = b.clay.color;
  return row;
}

/** Boxes around every park and wood, where trees are looked for. */
export function parksIn(map, center) {
  const { to } = project(center);
  return map.ground.filter((e) => e.type !== "node" && isGreen(e.tags ?? {})).map((e) => boxOf((e.geometry ?? e.members.flatMap((m) => m.geometry ?? [])).filter(Boolean).map(to))).filter((b) => Number.isFinite(b[0]));
}
/** The stretches of a line, as [x, y, x, y, ...], whose corners lie on land, each ending at the coast to within half a meter. */
export function ashore(l, onLand) {
  const out = [], q = Array.from({ length: l.length / 2 }, (_, i) => [l[2 * i], l[2 * i + 1]]), dry = q.map(onLand);
  const coast = (a, b) => { let [near, far] = [a, b]; while (Math.hypot(far[0] - near[0], far[1] - near[1]) > 1) { const m = [(near[0] + far[0]) / 2, (near[1] + far[1]) / 2]; if (onLand(m)) near = m; else far = m; } return near.map(Math.round); };
  let run = [];
  q.forEach((p, i) => {
    if (dry[i]) { if (i && !dry[i - 1]) run.push(...coast(p, q[i - 1])); run.push(...p); }
    if (dry[i] && !(i + 1 < q.length && dry[i + 1])) { if (i + 1 < q.length) run.push(...coast(p, q[i + 1])); if (run.length > 3) out.push(run); run = []; }
  });
  return out;
}
/** A harbor dock full of water. A dry dock for repairing ships is empty most of the time, and a dock drawn as a line has no shape. */
export const isDock = ({ tags: t = {}, geometry: g }) => t.waterway === "dock" && t.natural !== "water" && !/^(dry|graving|floating)/.test(t.dock ?? "") && !/\b(graving|dry) ?docks?\b/i.test(t["name:en"] ?? t.name ?? "") && (!g || (g.length > 3 && g[0].lat === g.at(-1).lat && g[0].lon === g.at(-1).lon));
/** An indoor arena is often mapped as a stadium. Nobody plays these under the open sky in a large one. A stadium whose map entry gives a roof that only a covered one has, such as U.S. Bank Stadium's gable, is covered too, whatever the sport. */
export const hasRoof = (t) => /^(dome|gabled|hipped|round)$/.test(t["roof:shape"] ?? "") || (/basketball|hockey|volleyball|handball/.test(t.sport ?? "") || (!t.sport && /\b(arena|forum)\b/i.test(t["name:en"] ?? t.name ?? ""))) && !/field_hockey|soccer|football|baseball|softball|athletics|rugby|cricket|tennis/.test(t.sport);
/** One side of a stadium, drawn by itself on the map. The viewer would cut a field out of it. */
const isStand = (t) => /\b(grand)?stand\b/i.test(t["name:en"] ?? t.name ?? "");
/** Whether a spot lies in any of many rings, which are looked up by squares of 64 m. */
export function withinAny(rings, side = 640) {
  const squares = new Map();
  for (const r of rings) {
    const box = boxOf(r), one = [box, insideOf(r)], [x0, y0, x1, y1] = box.map((v) => Math.floor(v / side));
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const k = `${i},${j}`; if (squares.has(k)) squares.get(k).push(one); else squares.set(k, [one]); }
  }
  return (q) => (squares.get(`${Math.floor(q[0] / side)},${Math.floor(q[1] / side)}`) ?? []).some(([b, holds]) => q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3] && holds(q));
}
/** What is green in a lagoon besides its parks: salt marshes, thickets and fields. Mud that the tide covers isn't. */
const PLANTED = /^(farmland|orchard|vineyard|allotments|greenfield)$/;
const FIELDS = ["way", "relation"].flatMap((k) => [`${k}["wetland"~"^(saltmarsh|marsh|reedbed)$"]`, `${k}["natural"~"^(scrub|heath|grassland)$"]`, `${k}["landuse"~"^(farmland|orchard|vineyard|allotments|greenfield)$"]`]);
const HILLSIDE = /^(scrub|heath|grassland|shrubbery)$/;
const isGreen = (t) => t.natural === "wood" || t.natural === "scrub" || (t.leisure !== "stadium" && t.leisure !== "swimming_pool" && Boolean(t.leisure || t.landuse));

/** A stadium named after its dome, such as the Superdome, has a roof, whatever is played in it. */
export const isDome = (t) => /dome\b/i.test(t["name:en"] ?? t.name ?? "");

/** Whether the ground at a spot is a rock wall, steeper than about 48 degrees, where no tree stands. `up` takes half meters and gives meters. */
export const tooSteep = ([x, y], up) => Math.hypot(up([x + 20, y]) - up([x - 20, y]), up([x, y + 20]) - up([x, y - 20])) > 22;
/** Whether the ground anywhere within 10 m of a spot is steeper than about 40 degrees. It looks closer than `tooSteep`, for a map with a height every 10 m. */
export const besideWall = ([x, y], up) => [-20, 0, 20].some((i) => [-20, 0, 20].some((j) => Math.hypot(up([x + i + 8, y + j]) - up([x + i - 8, y + j]), up([x + i, y + j + 8]) - up([x + i, y + j - 8])) > 7));

/** Meters from the nearest road, plus two for each meter above the lowest ground. */
export function nearRoads(roads, up) {
  const CELL = 200, FAR = 15, seen = new Map(), queue = [];
  const key = (i, j) => i * 100003 + j;
  for (const l of roads) for (let i = 0; i + 1 < l.length; i++) { const [a, b] = [l[i], l[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / CELL)); for (let k = 0; k <= n; k++) { const c = Math.round((a[0] + ((b[0] - a[0]) * k) / n) / CELL), r = Math.round((a[1] + ((b[1] - a[1]) * k) / n) / CELL); if (!seen.has(key(c, r))) { seen.set(key(c, r), 0); queue.push([c, r]); } } }
  for (let q = 0; q < queue.length; q++) { const [i, j] = queue[q], d = seen.get(key(i, j)); if (d >= FAR) continue; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!seen.has(key(i + x, j + y))) { seen.set(key(i + x, j + y), d + 1); queue.push([i + x, j + y]); } }
  return ([x, y]) => ((seen.get(key(Math.round(x / CELL), Math.round(y / CELL))) ?? FAR * 2) * CELL) / 2 + 2 * up([x, y]);
}

/** A usual height for each kind and size of building, from those whose height is known. Mappers record towers first, so when the kind isn't known the lower quarter is a better guess than the middle. */
export function typicalBy(buildings, home) {
  const sizeOf = (b) => (b.size < 250 ? 0 : b.size < 900 ? 1 : 2), lists = new Map(), add = (k, v) => (lists.get(k) ?? lists.set(k, []).get(k)).push(v);
  for (const b of buildings) { const [v, how] = heightOf(b.t, 0, home); if (!how) continue; const kind = b.t.building; add(`${kind} ${sizeOf(b)}`, v); add(kind, v); if (!FLAT.test(kind)) add(`any ${sizeOf(b)}`, v); }
  for (const l of lists.values()) l.sort((a, b) => a - b);
  const at = (k, part) => { const l = lists.get(k); return l?.length >= 20 ? Math.max(3.5, l[Math.floor(l.length * part)]) : null; };
  return (b) => { const kind = b.t.building, known = kind !== "yes" && (at(`${kind} ${sizeOf(b)}`, 0.5) ?? at(kind, 0.5)); return known || (at(`any ${sizeOf(b)}`, 0.25) ?? 6.5); };
}

const FLAT = /^(apartments|residential|dormitory)$/;
/** The highest that a guess may be, in meters. With 15% variation it stays below the 28 m cutoff for towers built since a scan. */
export const HIGHEST = 24;
/** How far a guess is moved up or down, so that a street of guesses isn't one flat line. `n` is the number of the building on the map. */
export const varied = (height, n) => height * (0.85 + 0.3 * roll(n, 1));

/**
 * A usual height from the nearest buildings of about the same size: the fourth lowest of the nine closest whose height is known, or null with fewer than four within 400 m.
 * Mappers record towers first, so the middle one is too high. Flats say nothing about other buildings. `known` lists `{ c, size, height, flats }`, with `c` in half meters and `size` in square meters.
 * Scored on December 30, 2026 in Tokyo, Osaka, Kobe, Yokohama, Paris, Warsaw, Miami and Prague, where nearly every height is measured.
 */
export function nearbyHeight(known) {
  const FAR = 800, ALIKE = Math.log(3), NINE = 9, grid = new Map(), cell = (c, size, i = 0, j = 0, k = 0) => `${Math.floor(c[0] / FAR) + i},${Math.floor(c[1] / FAR) + j},${Math.floor(Math.log(size) / ALIKE) + k}`;
  for (const b of known) { const k = cell(b.c, b.size); (grid.get(k) ?? grid.set(k, []).get(k)).push(b); }
  const ROUND = [-1, 0, 1];
  return ({ c, size, flats }) => {
    const best = [];
    for (const i of ROUND) for (const j of ROUND) for (const k of ROUND) for (const o of grid.get(cell(c, size, i, j, k)) ?? []) {
      const d = Math.hypot(o.c[0] - c[0], o.c[1] - c[1]), unlike = Math.abs(Math.log(o.size / size));
      if (d > FAR || unlike > ALIKE || (o.flats && !flats)) continue;
      const far = d / 200 + unlike * 1.5;
      if (best.length === NINE && far >= best[NINE - 1][0]) continue;
      best.splice(best.findLastIndex((q) => q[0] <= far) + 1, 0, [far, o.height]);
      if (best.length > NINE) best.pop();
    }
    if (best.length < 4) return null;
    const heights = best.map((q) => q[1]).sort((a, b) => a - b);
    return Math.max(3.5, heights[Math.floor(heights.length * 0.35)]);
  };
}
/** What `nearbyHeight` wants to know about a building. */
export const forNearby = (b, height) => ({ c: middle(b.ring), size: b.size, height, flats: FLAT.test(b.t.building) });

/** Takes buildings off the map, with the sections that stand inside them. */
export function leaveOut(map, ids) {
  const lineOf = (b) => (b.geometry ?? b.members?.find((m) => m.role === "outer")?.geometry ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);
  const out = new Set(ids), rings = map.buildings.filter((b) => out.has(b.type[0] + b.id)).map(lineOf).filter((r) => r.length > 3);
  map.buildings = map.buildings.filter((b) => !out.has(b.type[0] + b.id));
  map.parts = map.parts.filter((b) => { const line = lineOf(b); return line.length < 4 || !rings.some((r) => inside(middle(line), r)); });
}

const PERSONAL = /^(name|(alt|int|loc|local|nat|official|old|reg|short|sorting)_name|addr|contact|phone|mobile|fax|email|website|url|operator|owner|wikidata|wikipedia|architect)(:|$)|:name$/;
const KEPT = "opencities:kept";
/** Whether a building stays itself on a crowded map: it has a name, or had one that is private. */
const keeps = (t) => Boolean(t.name || t.wikidata || t[KEPT]);
/** The same where small houses are joined into blocks. A houseboat stays itself too, or it would become a block of houses standing in the canal, and so does what the city's own rule for roofs keeps. */
const apart = (b) => keeps(b.t) || BOAT.test(b.t.building) || Boolean(b.clay?.keep);
/** Takes the name, address and contacts off private homes, listed by map id as "private" in place.json. Their buildings stay on the map. */
export function hidePrivate(map, ids) {
  const homes = new Set(ids);
  for (const b of map.buildings) if (b.tags && homes.has(b.type[0] + b.id)) b.tags = { ...Object.fromEntries(Object.entries(b.tags).filter(([k]) => !PERSONAL.test(k))), [KEPT]: "yes" };
}

/** Keeps every building that someone shaped by hand on a crowded map, however small it is. Otherwise its file in `buildings/` would have nothing to stand on. */
export function keepShaped(map, ids) {
  const shaped = new Set(ids);
  for (const b of map.buildings) if (b.tags && shaped.has(b.type[0] + b.id)) b.tags = { ...b.tags, [KEPT]: "yes" };
}

/** Draws buildings mapped as construction when their completion has been confirmed since the map was last checked. */
export function includeCompleted(map, ids) {
  const wanted = new Set(ids);
  for (const b of map.buildings) {
    if (!wanted.has(b.type[0] + b.id) || !b.tags) continue;
    const t = b.tags;
    if (t.building !== "construction" && !t.construction) continue;
    b.tags = { ...t, building: t.construction && t.construction !== "yes" ? t.construction : "apartments" };
    delete b.tags.construction;
  }
}

/** Keeps only the buildings and sections whose middle is inside a city's border, whose `rings` are lists of [lat, lon]. A second ring inside the first is a hole. */
export function keepInside(map, rings) {
  const lines = rings.map((r) => insideOf(r.map(([lat, lon]) => [lon, lat]), 0.002));
  const here = (b) => {
    const line = (b.geometry ?? b.members?.find((m) => m.role === "outer")?.geometry ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);
    return line.length > 0 && lines.filter((on) => on(middle(line))).length % 2 === 1;
  };
  map.buildings = map.buildings.filter(here);
  map.parts = map.parts.filter(here);
}

/** Whether a building's sections leave out its tall part, as where only the low wings of a hospital tower are drawn. The map then records it far taller than any section, and some of its ground has none. */
export const unfinished = (b, sections, share) => Boolean(b.how) && share < 0.9 && b.height > 15 && b.height > Math.max(...sections.map((m) => m.top)) * 1.6;

/** Meters from the ground to the top of a mapped tree. Few have a height on the map, so the rest get a usual one for a street. */
export const treeHeight = (e) => Math.min(30, Math.max(3, number(e.tags.height) ?? 6 + 5 * roll(e.id, 2)));

/** Says whether a spot on the map, in half meters, is where a place asks for every house to keep its own outline. `own` is `ownHouses` in place.json. */
export const ownSpots = (own, p) => { const spots = own.map(({ at: [lat, lon], reach }) => [...p.to({ lat, lon }), reach * 2]); return ([x, y]) => spots.some(([a, b, r]) => Math.hypot(x - a, y - b) <= r); };

/** `canopy` says whether a spot is under a treetop in the aerial photo. Without one, trees fill the mapped woods evenly. */
export function buildScene({ center, reach, kind, map, hills = null, bridges = [], models = [], planted = [], dryTrees = false, neatTrees = false, treeless = [], measured = false, canopy = null, leafy = false, most = mostFor(reach), beyond = null, fame = {}, home, towers = false, more = [], looked = [], treeline = Infinity, raised = null, own = [] }) {
  const p = project(center), half = halfOf(reach), h = half * 2, far = reach * 2, known = knownBridges([...bridges, ...roadsOver(models)], p);
  const line = (g) => (g ?? []).filter(Boolean).map(p.to);
  // On a wide map people look from a few spots, given as [lat, lon], and not from the middle.
  if (looked.length) looked = [...looked, ...fullerIn(center)];
  const eyes = looked.map(([lat, lon]) => p.to({ lat, lon })), fromEyes = ([x, y]) => eyes.reduce((n, q) => Math.min(n, Math.hypot(q[0] - x, q[1] - y)), Infinity) / 2;
  const outers = (e) => (e.type === "way" ? [line(e.geometry)] : join((e.members ?? []).filter((m) => m.type === "way" && m.role !== "inner").map((m) => line(m.geometry)))).filter((c) => c.length > 3 && c[0][0] === c.at(-1)[0] && c[0][1] === c.at(-1)[1]).map((c) => c.slice(0, -1));
  const holes = (e) => (e.type === "way" ? [] : join(e.members.filter((m) => m.type === "way" && m.role === "inner").map((m) => line(m.geometry)))).filter((c) => c.length > 3).map((c) => c.slice(0, -1));
  const idOf = (e) => e.type[0] + e.id;

  const coasts = map.ground.filter((e) => e.tags?.natural === "coastline").map((e) => line(e.geometry));
  if (!coasts.length) coasts.push(...(lakeShoreIn(center)?.(map.ground, line) ?? []));
  const wide = map.beyond ? coastReach(coasts, h, h * BEYOND) : h, shore = landFrom(coasts, wide);
  const land = shore && map.beyond ? distantCoast(shore, h, ROUGH) : shore;
  // A mountain city by the sea. Past what the download holds of the coast, the heights alone say where the sea is.
  const craggy = Boolean(beyond), shores = beyond && map.beyond && land?.map((r) => [boxOf(r), insideOf(r)]);
  if (shores?.length) beyond = sinkSea(beyond, hills.low, (q) => (Math.max(...q.map(Math.abs)) > wide ? null : shores.some(([b, on]) => q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3] && on(q))), saltIn(center));
  if (countsFromSea(center) && hills && shores?.length) hills = meetSea(hills, coasts, (q) => shores.some(([b, on]) => q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3] && on(q)));

  // Buildings.
  let found = [];
  const supports = bridges.flatMap((b) => b.towers.map((q) => p.to({ lat: q.at[0], lon: q.at[1] })));
  supports.push(...hungTowers(map.hung ?? [], p));
  // A contributed bridge brings its own towers. The map may draw them as supports, or as buildings named after the bridge.
  const isSupport = (e) => (e.tags?.["bridge:support"] || bridges.some((b) => e.tags?.name?.startsWith(b.name))) && supports.some((q) => Math.hypot(...middle(outers(e)[0] ?? [[1e9, 1e9]]).map((v, i) => v - q[i])) < 120);
  // A height that the map has plainly wrong is wrong for the building and for a section with the same id.
  const counted = trueFloorsIn(center);
  const tagsOf = (e) => { if (!(idOf(e) in counted)) return e.tags ?? {}; const { height, "building:levels": levels, ...rest } = e.tags ?? {}, n = counted[idOf(e)]; return n ? { ...rest, "building:levels": String(n) } : rest; };
  for (const e of map.buildings) {
    const t = tagsOf(e);
    if (isSupport(e)) continue;
    if (isUndrawn(t)) continue;
    const ring = tidy(simplify(outers(e).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))[0] ?? [], 0.7));
    if (!ring || area(ring) < 12) continue;
    const away = Math.hypot(...middle(ring));
    // The map is a square, like the ground it stands on.
    if (Math.max(...middle(ring).map(Math.abs)) > h * 0.985) continue;
    found.push({ id: idOf(e), n: e.id, t, official: e.official, usual: e.usual, middle: e.middle, clay: e.clay, ring: cut(ring, holes(e)), outer: ring, size: area(ring), away, box: boxOf(ring) });
  }
  // Some buildings are on the map twice, once as an outline and once as a group. The first one stays.
  const twins = new Map();
  found = found.filter((b) => {
    if (!b.t.name) return true;
    const same = twins.get(b.t.name) ?? [], c = middle(b.ring);
    if (same.some((o) => Math.hypot(c[0] - o.c[0], c[1] - o.c[1]) < 12 && Math.abs(o.size - b.size) < o.size * 0.2)) return false;
    twins.set(b.t.name, [...same, { c, size: b.size }]);
    return true;
  });
  if (leavesOldBlocks(center)) found = withoutOldBlocks(found, (b) => keeps(b.t));
  const mapped = found.length;
  const dense = more.length > 0 || found.length > most * (1 + SPARE) || (joinsHouses(center) && found.length > most);
  let houses = [];
  if (dense) {
    // The largest and tallest stay themselves, and so does everything with a name of its own, or close to a well-known sight.
    const sights = [[0, 0], ...found.filter((b) => b.t.wikidata && (b.t.tourism === "attraction" || b.t.historic)).map((b) => middle(b.ring))];
    const chosen = ownSpots(own, p), packed = more.length > 0 || joinsHouses(center) || mapped > most * DENSE;
    // People look at the middle of the map, or at a wide map's few spots, so the houses there stay themselves too.
    const keepsShape = (q) => chosen(q) || (!packed && (eyes.length ? fromEyes(q) <= 1400 : Math.hypot(...q) <= far * 0.4));
    const worth = (b) => { const [x, y] = middle(b.ring), d = sights.reduce((n, q) => Math.min(n, Math.hypot(q[0] - x, q[1] - y)), Infinity); return apart(b) || keepsShape([x, y]) ? Infinity : b.size * Math.max(1, (number(b.t.height) ?? 8) / 8) ** 1.5 * (1 + 3 * Math.exp(-((d / 500) ** 2))); };
    const rank = found.map((b) => [worth(b), b]).sort((a, b) => b[0] - a[0]).map(([, b]) => b), named = rank.findIndex((b) => worth(b) < Infinity);
    // Named buildings can use up the room, but large plain ones make the skyline too.
    houses = rank.slice(Math.max(most, named + Math.round(most / 4)));
    const joined = new Set(houses);
    found = found.filter((b) => !joined.has(b));
    // A landmark's own pieces go, because a joined block couldn't be taken away again.
    const gone = replacedBy(models);
    houses = houses.filter((b) => !gone.has(b.id));
    // Houses from the city's own file that the map doesn't have. They have no map id, so they are always joined. One under a landmark's model would show through its walls. A model of the land itself, such as Exmoor's Valley of Rocks, has houses standing on it.
    const landmarks = models.filter((m) => !m.road && !m.land), under = landmarks.map((m) => coverOf(m, center));
    for (const [i, q] of more.entries()) {
      const ring = tidy(simplify(q.ring.map(([lon, lat]) => p.to({ lat, lon })), 0.7));
      if (ring && area(ring) >= 12 && Math.max(...middle(ring).map(Math.abs)) <= h * 0.985 && !under.some((on) => on(middle(ring)))) houses.push({ id: 0, n: i, t: q.m ? { height: String(q.m) } : {}, ring, size: area(ring), box: boxOf(ring) });
    }
    // A statue on a wide, low terrace covers little ground, so a house drawn around its spot goes too.
    const spots = landmarks.map(({ at: [lat, lon] }) => p.to({ lat, lon }));
    houses = houses.filter((b) => b.id || !spots.some((q) => inside(q, b.ring)));
    const over = found.length + houses.length - most;
    if (more.length && over > 0 && over <= most * SPARE) {
      const drop = new Set([...found, ...houses].filter((b) => !keeps(b.t)).sort((a, b) => a.size - b.size).slice(0, over));
      found = found.filter((b) => !drop.has(b));
      houses = houses.filter((b) => !drop.has(b));
    }
  } else if (found.length > most) {
    // In a city split by water, the shore the map is centered on stays fullest. Elsewhere, small and far goes first.
    const home = land?.length > 1 ? land.find((r) => inside([0, 0], r)) : null, box = home && boxOf(home);
    const across = (b) => { if (!home) return false; const [x, y] = middle(b.ring); return !(x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] && inside([x, y], home)); };
    // Note: keep focus spots well covered even across canals or islands.
    const nearEye = (b) => eyes.length > 0 && fromEyes(middle(b.ring)) <= 1400;
    const loose = found.filter((b) => !keeps(b.t)).map((b) => ({ b, across: !eyes.length && across(b) })).filter(({ b, across }) => across || (eyes.length ? fromEyes(middle(b.ring)) > 1400 : b.away > far * 0.4));
    // The streets around a famous sight on another shore stay too, so it doesn't stand alone.
    const sights = found.filter((b) => (b.t.wikidata || b.t["building"] === "stadium") && (b.t.tourism === "attraction" || b.t.historic || (/^stadium$/.test(b.t.building) && b.size > 8000))).map((b) => middle(b.ring));
    const around = (b) => { const [x, y] = middle(b.ring); return sights.some((q) => Math.hypot(q[0] - x, q[1] - y) < 1600); };
    const worth = ({ b, across }) => (b.size * Math.max(1, (number(b.t.height) ?? 8) / 12)) / (across && !around(b) ? 1 + 3 * (b.away / far) ** 2 : 0.1) / (eyes.length ? 1 + (fromEyes(middle(b.ring)) / 4000) ** 2 : 1);
    const drop = new Set(loose.map((l) => [worth(l), l.b]).sort((a, b) => a[0] - b[0]).slice(0, found.length - most).map(([, b]) => b));
    found = found.filter((b) => !drop.has(b));
  }
  // Buildings with no recorded height get the usual one for their size here, never a made-up exact number.
  // A survey can count floors instead of measuring, and draw a house's true walls.
  for (const b of houses) if (!b.id) { const { floors, own, official } = more[b.n]; b.own = own; if (official) b.official = official; if (floors) b.t = { "building:levels": String(floors), building: "house" }; }
  // In a park, mappers count the floors of hotels first, so a few known heights say little about the rest.
  // Even with 15% variation, guesses must stay below the 28 m cutoff for towers built since a scan.
  const heights = usualHeightsIn(center), bands = [[0, 250, 6.5], [250, 900, 9], [900, Infinity, 12]].map(([lo, hi, usual], i) => {
    if (heights) return [hi, heights[i]];
    const these = [...found, ...houses].filter((b) => b.size >= lo && b.size < hi), known = these.map((b) => heightOf(b.t, 0, home)).filter(([, how]) => how).map(([v]) => v);
    return [hi, known.length >= 20 && !(kind === "park" && known.length < these.length * 0.05) ? Math.min(HIGHEST, Math.max(3.5, median(known))) : usual];
  });
  towers ||= comparesKinds(center);
  const typical = towers ? typicalBy([...found, ...houses], home) : null, parks = towers ? map.ground.filter((e) => /^(park|garden|pitch)$/.test(e.tags?.leisure ?? "")).flatMap(outers).map((r) => [boxOf(r), insideOf(r)]) : [];
  const inPark = ([x, y]) => parks.some(([b, r]) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && r([x, y]));
  const beside = kind === "park" || heights ? () => null : nearbyHeight([...found, ...houses].flatMap((b) => { const [height, how] = heightOf(b.t, 0, home); return how && !isRuin(b.t) ? [forNearby(b, height)] : []; }));
  const usual = (b) => (typical && b.size < 900 && inPark(middle(b.ring)) ? 4.5 : Math.min(HIGHEST, beside(forNearby(b)) ?? typical?.(b) ?? bands.find(([hi]) => b.size < hi)[1]));
  for (const b of [...found, ...houses]) { const known = heightOf(b.t, 0, home); [b.height, b.how] = known[1] ? known : [varied(b.usual ?? usual(b), b.n), 0]; }
  // Remains that nobody measured are low walls. In Rome, 343 of them stood as tall as the houses around.
  for (const b of found) if (!b.how && isRuin(b.t)) b.height = 3 + 2 * roll(b.n, 1);
  // A house that is joined into a block has no roof of its own, so it stands as high as the middle of its measured one.
  for (const b of houses) if (b.official?.rise && b.how < 2) [b.height, b.how] = [b.official.eaves + b.official.rise / 2, 2];
  // Huts above the tree line are one low story, to stand against wind and snow.
  if (hills && treeline < Infinity) { const high = groundFrom(hills); for (const b of found) if (!b.how && high(middle(b.ring)) + hills.low > treeline) b.height = 3.6 + 0.8 * roll(b.n, 1); }
  for (const b of found) if (BOAT.test(b.t.building)) { b.official = null; if (!number(b.t.height)) [b.height, b.how] = [b.t.leisure === "marina" ? 2.5 : 5.5, 0]; }
  // A roof measured at its middle is right for the shape, but its top is higher when it isn't flat, so the panel doesn't give it.
  for (const b of found) if (b.middle === "rough" || b.middle && (solemn(b.t) || ROOFS[b.t["roof:shape"]])) b.typical = true;
  for (const b of found) b.pieces = solemn(b.t) || ROOFS[b.t["roof:shape"]] ? [] : piecesOf(b);
  const joined = sharedWalls(found.flatMap((b) => (b.pieces.length ? b.pieces : [b])));
  for (const b of found) if (b.official) {
    // Official heights stop at the gutter, so the roof above it is a typical one.
    if (b.how < 2) { b.height = b.official.eaves; b.how = 2; b.typical = true; }
    b.row = ROOFS[b.t["roof:shape"]] || (solemn(b.t) && !b.official.church) ? null : roofRow(b, joined, roll(b.n, 6));
    // A church keeps its bare walls under such a roof.
    if (b.row && b.official.church) { b.row[5] = 3; b.row[6] ||= STONE; }
    if (b.row && b.typical) b.height = b.row[0] / 2;
  } else if (b.clay && ROOFS[b.t["roof:shape"]] && !solemn(b.t)) {
    b.row = rowOf(b.t, b.ring, b.height, 0, b.clay.bare); b.row[7] ||= b.clay.color;
  } else if (takesRoof(b)) b.row = typicalRow(b, joined);

  // Where there is room for every house, each keeps its own outline.
  const single = houses.length > 0 && found.length + houses.length <= most;
  // The share of the most buildings kept for single houses around the center, where a city's survey has them all.
  const OWN = 0.4;
  // Where a survey gives each house its true walls, the ones nearest the center keep them too, and only those further out are joined.
  const near = single ? [] : houses.filter((b) => b.own).map((b) => [Math.hypot(...middle(b.ring)), b]).sort((a, b) => a[0] - b[0]).slice(0, Math.round(most * OWN)).map(([, b]) => b), kept = new Set(near), rest = near.length ? houses.filter((b) => !kept.has(b)) : houses;
  const alone = (b) => ({ ring: b.ring, height: b.height, houses: 1, from: b });
  const blocks = single ? houses.map(alone) : houses.length ? [...near.map(alone), ...mergeHouses(rest, map.ground.filter((e) => e.type === "way" && ROADS[e.tags?.highway] && e.tags.tunnel !== "yes").map((e) => line(e.geometry)), h, most - near.length, hills ? groundFrom(hills) : null, squareBlocks(center))] : [];
  const plainer = lighterBlocks(center);
  if (plainer) { const left = lighter(blocks, plainer); blocks.length = 0; for (const b of left) blocks.push(b); }

  // Some mappers say in a note that they drew a section from Google's pictures. Nothing here may come from those.
  const closed = (t) => Object.entries(t).some(([k, v]) => /^(note|source|description|comment)/.test(k) && /google/i.test(v));
  // Real sections: setbacks, towers, domes and spires.
  const slight = slightCorners(center), straight = slight ? (r) => tidy(simplify([...r, r[0]], slight)) ?? r : (r) => r;
  const pieces = map.parts.flatMap((e) => {
    const t = tagsOf(e), drawn = tidy(outers(e)[0] ?? []), whole = drawn && straight(drawn), yards = whole ? holes(e).map(straight) : [], ring = whole && cut(whole, yards);
    if (!ring || area(ring) < 1.5 || t["building:part"] === "no" || isSupport(e)) return [];
    const [top, how] = heightOf(t, 0, home), base = number(t.min_height) ?? (number(t["building:min_level"]) ?? 0) * 3.4;
    if (!how || top - base < 0.4) return [];
    const row = ring.length > whole.length ? yardRow(t, ring, top, base) : rowOf(t, ring, top, base);
    // One slope of a house is as small as a chimney, but its walls still have windows.
    if (e.windows && row[5] === 3) row[5] = 0;
    // An old house has separate windows, however tall. Left to the viewer, a tall one may get the long bands of an office.
    if (e.separate && !row[5]) row[5] = 4;
    return [{ ring, box: boxOf(ring), size: area(ring), top, base, row, closed: closed(t), typical: e.typical, used: false }];
  });
  // A section around a courtyard slopes on every side, which a plain hip roof can't show.
  const CELL = 400, grid = new Map();
  for (const q of pieces) for (let i = Math.floor(q.box[0] / CELL); i <= Math.floor(q.box[2] / CELL); i++) for (let j = Math.floor(q.box[1] / CELL); j <= Math.floor(q.box[3] / CELL); j++) { const c = `${i},${j}`; if (!grid.has(c)) grid.set(c, []); grid.get(c).push(q); }
  const nearby = (box) => { const s = new Set(); for (let i = Math.floor(box[0] / CELL); i <= Math.floor(box[2] / CELL); i++) for (let j = Math.floor(box[1] / CELL); j <= Math.floor(box[3] / CELL); j++) for (const q of grid.get(`${i},${j}`) ?? []) s.add(q); return [...s]; };

  const replaced = replacedBy(models), wings = new Map(models.filter((m) => m.partly).map((m) => [m.building, coverOf(m, center)]));
  const buildings = [], parts = [], facts = {}, stadiums = [];
  // What only some cities have: streets with covered walkways, and a satellite's view of the green where no aerial photo shows trees.
  const arcades = arcadesIn(center);
  const typicalRoof = typicalRoofIn(center);
  const covers = roofedIn(center);
  const wells = lightWells(center);
  canopy ??= map.greenery;
  const covered = arcades.length ? arcadesOf([...found.filter((b) => !replaced.has(b.id) && !b.pieces.length && b.ring === b.outer), ...near], map.ground.filter((e) => arcades.includes(e.tags?.name) && ROADS[e.tags.highway]).map((e) => line(e.geometry))) : new Map();
  // A building keeps its number when a place is built again, because the viewer picks its walls and windows by it. So new roofs or a new house never repaint the whole town.
  const numbers = map.numbers ?? new Map(), given = new Set(numbers.values());
  let next = 0;
  const numberFor = (id) => { if (numbers.has(id)) return numbers.get(id); do next++; while (given.has(next)); return next; };
  let recorded = 0, floors = 0;
  for (const b of found) {
    const { id, t, ring, box } = b;
    if (b.how === 2) recorded++; else if (b.how === 1) floors++;
    const about = { name: t["name:en"] ?? t.name, height: b.how && !b.typical ? Math.round(b.height * 10) / 10 : undefined, year: t.start_date, architect: t.architect, use: t.building !== "yes" ? t.building : t.amenity ?? t.tourism ?? t.office, website: t.website, wikidata: t.wikidata };
    if (about.name || about.year || about.wikidata) facts[id] = Object.fromEntries(Object.entries(about).filter(([, v]) => v !== undefined));
    // A contributed model stands here instead.
    if (replaced.has(id)) continue;
    if ((t.building === "stadium" || t.leisure === "stadium") && !hasRoof(t) && !isDome(t) && !isStand(t) && !covers.includes(id) && b.size > 8000) { /* The viewer cuts the field out itself, so a stadium mapped as a ring needs only its outside. */ stadiums.push([Math.round(b.how && b.height >= 16 ? b.height : 26), ...b.outer.flat()]); continue; }
    let mine = pieces.length ? nearby(box).filter((q) => {
      if (q.used || q.box[0] > box[2] || q.box[2] < box[0] || q.box[1] > box[3] || q.box[3] < box[1]) return false;
      const c = middle(q.ring), pts = q.ring.map(([x, y]) => [x + (c[0] - x) * 0.06, y + (c[1] - y) * 0.06]);
      return pts.filter((v) => inside(v, ring)).length >= pts.length * 0.6;
    }) : [];
    // The other sections of such a building are usually the same mapper's work, so its plain outline is used.
    if (mine.some((m) => m.closed)) { for (const m of mine) m.used = true; mine = []; }
    let whole = false;
    // Sections where a contributed model of one wing stands are left out.
    const wing = wings.get(id);
    if (wing) mine = mine.filter((q) => { const c = middle(q.ring); return [c, ...q.ring.map(([x, y]) => [(x + c[0]) / 2, (y + c[1]) / 2])].filter(wing).length < q.ring.length / 2; });
    const group = numberFor(id);
    if (mine.length) {
      // The plain block goes only if its sections cover most of the ground it stood on.
      let all = 0, covered = 0;
      for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) {
        const q = [box[0] + ((i + 0.5) / 20) * (box[2] - box[0]), box[1] + ((j + 0.5) / 20) * (box[3] - box[1])];
        if (!inside(q, ring)) continue;
        all++;
        if (mine.some((m) => (m.base < 6 || m.row[3] > 120) && inside(q, m.ring))) covered++;
      }
      // A tower that is mapped as a building of its own, such as Hong Kong's Hopewell Centre on its podium, isn't missing.
      const drawn = () => found.some((o) => o !== b && o.how && o.size < b.size && o.height > b.height * 0.8 && inside(middle(o.ring), ring));
      whole = covered >= all * 0.65 && (!unfinished(b, mine, covered / all) || drawn());
      // Some cities map every light well inside a block. A well is a hole there anyway, so leaving it out changes little and saves a lot of memory.
      if (wells) { const kept = withoutWells(mine, wells); for (const m of mine) if (!kept.includes(m)) m.used = true; mine = kept; }
      for (const m of mine) { m.used = true; if (b.clay && m.row[2]) m.row[7] ||= b.clay.color; if (solemn(t) && !m.row[5]) { m.row[5] = 3; m.row[6] ||= STONE; } if (whole || wing || m.top > b.height + 1) parts.push([...m.row, group, id, ...m.ring.flat()]); }
      // A typical roof on top is no recorded height.
      if (whole) { const top = mine.reduce((a, m) => (m.top > a.top ? m : a)); if (facts[id] && !top.typical) facts[id].height = Math.round(top.top * 10) / 10; }
    }
    // Beside a model of one wing, the sections left stand for the rest of the building. Without any, its plain block does.
    if (whole || (wing && mine.length)) continue;
    if (b.pieces.length) { for (const q of b.pieces) parts.push([...(roofRow(q, joined, roll(b.n, 6)) ?? [Math.round(q.official.eaves * 2), 0, 0, 0, 0, 4, q.official.walls ?? STONE, q.official.color ?? ""]), group, id, ...q.ring.flat()]); continue; }
    const under = b.how ? underside(t, b.height) : 0, row = under ? rowOf(t, ring, b.height, under) : b.row ?? typicalRoof?.(b, p) ?? rowOf(t, ring, b.height);
    // A recorded roof or color is worth drawing even without sections. So is a flat roof, or the viewer would give a small house a typical pitched one.
    if (under || row[2] || row[6] || row[7]) parts.push([...row, group, id, ...ring.flat()]);
    else if (covered.has(b)) parts.push(...arcadeRows(b, covered.get(b), group, id));
    else if (t["roof:shape"] === "flat" || numbers.has(id)) parts.push([...row, group, id, ...ring.flat()]);
    else buildings.push([id, Math.round(b.height * 2), ...ring.flat()]);
  }

  // Blocks of small houses have no map id, because each stands for several.
  const joinedFrom = buildings.length;
  for (const b of near) if (covered.has(b)) parts.push(...arcadeRows(b, covered.get(b), numberFor(0), 0));
  // A house that keeps its own outline keeps its measured roof too.
  const roofed = new Set(single ? houses.filter((b) => b.official?.rise) : []);
  for (const b of roofed) parts.push([...roofRow({ ...b, how: 0 }, joined, roll(b.n, 6)), numberFor(0), 0, ...b.ring.flat()]);
  for (const b of blocks) if (!covered.has(b.from) && !roofed.has(b.from)) buildings.push([0, Math.round(b.height * 2), ...b.ring.flat()]);
  const stones = stonesIn(center);
  if (stones) for (const p of parts) p[6] = stones[p[6]] ?? p[6];

  // Ground.
  const meadows = new Set(), roads = [], green = [], slopes = [], woods = [], water = [], islands = [], piers = [], drivable = [], mappedTrees = [], peaks = [], streams = [], flows = [];
  /** The meadows and lakes that the map cuts out of a forest, by the forest's outline. */
  const clearings = new Map();
  const put = (list, e, least) => { for (const r of outers(e)) { const c = clip(simplify(tidy(r) ?? [], 1.5), h); if (c && area(c) > least) list.push(c); } };
  const flooded = new Set(floodedIn(center));
  const lagoon = inLagoon(center), shaped = (rings) => rings.flatMap((r) => { const c = clip(simplify(tidy(r) ?? [], 1.5), map.beyond ? h * BEYOND : h); return c ? [c] : []; });
  const bare = new Set(bareParksIn(center));
  // A walking street that `street.json` paves is no street for cars. It stays in the map, so the houses on its two sides stay apart, and among the roads as `walked`, so what crosses it keeps its height.
  const walked = pavedWalkIn(center, known, p);
  for (const e of map.ground.map((q) => (flooded.has(idOf(q)) ? { ...q, tags: { ...q.tags, natural: "water" } } : q))) {
    const t = e.tags ?? {};
    if (bare.has(idOf(e))) continue;
    if (e.type === "node") {
      const at = p.to(e);
      if (Math.max(...at.map(Math.abs)) > h) continue;
      if (t.natural === "tree") mappedTrees.push([...at, treeHeight(e), shapeFrom(t)]);
      else if (t.natural === "peak" && t.name) peaks.push([t["name:en"] ?? t.name, ...at, Math.round(number(t.ele) ?? 0), fame[t.wikidata] ?? 0]);
    } else if (t.natural === "coastline" || t.natural === "beach") continue;
    // Filled like islands in a pond, these would hide their own canals. The water reaches as far as the ground around the map does.
    else if (lagoon && t.natural === "water" && e.type === "relation" && holes(e).length) water.push(...lagoonWater(shaped(outers(e)), shaped(holes(e))));
    else if (t.natural === "water" || t.landuse === "salt_pond" || t.water === "reflecting_pool" || isDock(e)) { if (t.intermittent !== "yes") { put(water, e, 60); for (const r of holes(e)) { const c = clip(tidy(r) ?? [], h); if (c && area(c) > 300) islands.push(c); } } }
    else if (t.leisure === "swimming_pool") { if (t.location !== "indoor" && t.location !== "roof" && t.covered !== "yes") put(water, e, 150); }
    else if (t.natural === "wood" || t.landuse === "forest") {
      const from = woods.length, open = holes(e).map((r) => clip(tidy(r) ?? [], h)).filter((c) => c && area(c) > 300);
      put(woods, e, 200);
      if (open.length) for (const r of woods.slice(from)) clearings.set(r, open);
    }
    else if (t.leisure === "stadium" || (t.landuse === "cemetery" && stonyGraves(center))) continue;
    else if (lagoon && (t.natural === "wetland" || PLANTED.test(t.landuse ?? ""))) put(slopes, e, 80);
    else if (t.leisure || t.landuse) { const n = green.length; put(green, e, 80); if (t.landuse === "meadow") for (const r of green.slice(n)) meadows.add(r); }
    else if (leafy && t.natural === "scrub") put(woods, e, 1600);
    else if (HILLSIDE.test(t.natural ?? "")) put(slopes, e, 80);
    else if (t.man_made === "pier" && (!isDriven(t) || outers(e).length)) { if (!holes(e).length) put(piers, e, 20); }
    else if (t.waterway) { if (t.tunnel) continue; if (kind === "park" || drawsFalls(center)) flows.push(line(e.geometry)); const w = number(t.width) ?? (t.waterway === "river" ? 12 : 2.5); if (w > 5 || kind === "park") for (const l of clipLine(line(e.geometry), h)) streams.push([w, ...simplify(l, 2).flat()]); }
    else if (walked(e)) { if (isOpen(e, known, p)) drivable.push(asWalked(e)); }
    else if (t.highway && isOpen(e, known, p) && t.area !== "yes") { const w = ROADS[t.highway] ?? PATHS[t.highway]; if (ROADS[t.highway] || t.highway === "rail") { if (t.highway !== "rail" || !replaced.has(`w${e.id}`)) drivable.push(e); continue; } for (const l of clipLine(line(e.geometry), h)) roads.push([w, ...simplify(l, 1.2).flat()]); }
  }
  // Where a river meets the sea the map often draws it twice. The sea already shows outside the land, so only water inside the land is kept.
  const dry = (land ?? []).map((r) => [boxOf(r), r]), onLand = (q) => !land || dry.some(([b, r]) => q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3] && inside(q, r));
  if (land) {
    for (let i = water.length - 1; i >= 0; i--) {
      const [x0, y0, x1, y1] = boxOf(water[i]);
      let all = 0, ashore = 0;
      for (let a = 0; a < 24; a++) for (let b = 0; b < 24; b++) { const q = [x0 + ((a + 0.5) / 24) * (x1 - x0), y0 + ((b + 0.5) / 24) * (y1 - y0)]; if (inside(q, water[i])) { all++; if (onLand(q)) ashore++; } }
      if (all && ashore < all / 2) water.splice(i, 1);
    }
  }
  // A river drawn as an area, or one that is part of the sea, doesn't also need its center line.
  const wet = water.map((r) => [boxOf(r), insideOf(r)]), isWet = (q) => wet.some(([b, r]) => q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3] && r(q)), wetAt = (q) => isWet(q) || !onLand(q);
  // A river that runs on into the sea ends at the coast.
  const rivers = streams.flatMap(([w, ...l]) => (land ? ashore(l, onLand).map((q) => [w, ...q]) : [[w, ...l]])).filter(([, ...l]) => { const m = Math.floor(l.length / 4) * 2; return !wetAt([l[m], l[m + 1]]); });

  // Every road's height, worked out from what it crosses.
  const up = groundFrom(hills);
  const lines = [...models, ...pathsAlong(center, hills?.low)], surveyedRoads = roadSurveyIn(center, p, hills?.low ?? 0);
  const seen = raised ? Object.assign((x, y, expected) => (Math.max(Math.abs(x), Math.abs(y)) * 2 > h ? undefined : raised(x, y, expected)), { sure: raised.sure, doubt: raised.doubt, every: raised.every }) : undefined;
  const twice = (f) => ([x, y]) => f([x * 2, y * 2]), solved = levels(overModels(drivable, models, p), { to: (q) => p.to(q).map((v) => v / 2), ground: twice(up), shown: twice(groundFrom(hills, true)), built: twice(withinAny([...found, ...blocks].map((b) => b.ring))), wet: twice(wetAt), known, told: heightsAlong(lines, p), seen, surveyed: surveyedRoads });
  toMiddle(solved.V, models, p);
  const { roads: paved, decks, banks, posts, deckPaths, oneWay } = layOut(solved, { wet: twice(wetAt), h, clip: clipLine, simplify, held: heldBy(lines, p) });
  for (const r of [...paved, ...decks]) r[0] = Math.min(r[0], widestIn(center));
  // Paths come first in the list.
  oneWay.roads = oneWay.roads.map((i) => i + roads.length);
  platforms(decks, deckPaths, models);
  roads.push(...paved);
  // A guessed height never puts a house through the road above it. A satellite sees the road there, not the house.
  const plain = { buildings, parts, decks, hills };
  lowerUnder(plain, new Set(found.filter((b) => !b.how || b.middle === "rough").map((b) => b.id)));
  const heightAt = roadHeights([...decks]);
  const deckColors = decks.map(() => ""), beams = [];
  for (const b of bridges) {
    const made = shapeBridge(b, center, heightAt);
    beams.push(...made.beams);
    for (const c of made.cables) { decks.push(c); deckColors.push(b.color); }
  }
  // The other bridges that hang from cables, as far as the map knows their towers.
  const described = [...bridges.flatMap((b) => (b.towers.length > 1 ? [b.towers[0], b.towers.at(-1)] : [b.towers[0]]).map((t) => p.to({ lat: t.at[0], lon: t.at[1] }))), ...models.filter((m) => m.road).map((m) => p.to({ lat: m.at[0], lon: m.at[1] }))];
  const { drawn: hung, bare: unhung } = hangFromMap(map.hung ?? [], p, center, { heightAt, widthAt: roadWidths([...decks]), ground: up }, described);
  for (const b of hung) {
    beams.push(...b.beams);
    for (const c of b.cables) { decks.push(c); deckColors.push(b.color); }
  }

  const shapes = models.map((m) => placeModel(m, center, up));
  const falls = hills && (kind === "park" || drawsFalls(center)) ? fallsFrom(map.ground.filter((e) => e.type === "node" && e.tags?.waterway === "waterfall"), flows.filter((f) => f.length > 1), { to: p.to, ground: up, h, fame }) : [];

  // The map often names only one part of a landmark, or gives the height of its lowest roof.
  for (const m of models) {
    const f = (facts[m.building] = { ...facts[m.building], name: m.name }), tall = Math.max(...cornersOf(m).map((c) => c[1])) / 10;
    if (f.height && Math.abs(f.height - tall) > tall * 0.1) delete f.height;
  }

  // Trees: the mapped ones, then typical ones where the photo or the map shows woods and parks.
  const told = houses.filter((b) => b.how === 2).length;
  const counts = single ? { drawn: found.length + houses.length, recorded: recorded + told, guessed: found.length - recorded - floors + houses.length - told } : houses.length ? { joined: houses.length - near.length, blocks: blocks.length } : {};
  const taken = new Set(), spot = (x, y) => `${Math.round(x / 12)},${Math.round(y / 12)}`;
  // On a wide map of a town, forest stands further from the roads, or its treetops would hide them from above.
  const verge = eyes.length && kind !== "park" ? 16 : 4;
  const mark = (x, y, r) => { for (let i = -r; i <= r; i += 10) for (let j = -r; j <= r; j += 10) taken.add(spot(x + i, y + j)); };
  for (const [w, ...l] of roads) if (w > 3) for (let i = 0; i + 3 < l.length; i += 2) { const d = Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]); for (let s = 0; s <= d; s += 10) mark(l[i] + ((l[i + 2] - l[i]) * s) / (d || 1), l[i + 1] + ((l[i + 3] - l[i + 1]) * s) / (d || 1), w + verge); }
  for (const [w, ...l] of decks) if (w > 3) for (let i = 0; i + 5 < l.length; i += 3) { const d = Math.hypot(l[i + 3] - l[i], l[i + 4] - l[i + 1]); for (let s = 0; s <= d; s += 10) mark(l[i] + ((l[i + 3] - l[i]) * s) / (d || 1), l[i + 1] + ((l[i + 4] - l[i + 1]) * s) / (d || 1), w + 4); }
  // Nor do trees stand in a river that is only a line on the map.
  for (const [w, ...l] of rivers) for (let i = 0; i + 3 < l.length; i += 2) { const d = Math.hypot(l[i + 2] - l[i], l[i + 3] - l[i + 1]); for (let s = 0; s <= d; s += 10) mark(l[i] + ((l[i + 2] - l[i]) * s) / (d || 1), l[i + 1] + ((l[i + 3] - l[i + 1]) * s) / (d || 1), w + 2); }
  const everyTree = everyTreeIn(center);
  // Real trees near the center first, and never more than a phone can draw.
  const placeTrees = planted.length && treePlacementIn(center);
  const crowns = placeTrees && planted;
  if (crowns) planted = [];
  // The masts and wires over a raised railway look like leaves to a laser. Only railways and the cables of bridges are decks under 4 m wide.
  const wired = new Set(planted.some((t) => t.scanned) ? decks.filter(([w]) => w < 4).flatMap(([, ...l]) => { const out = []; for (let i = 0; i + 5 < l.length; i += 3) { const d = Math.hypot(l[i + 3] - l[i], l[i + 4] - l[i + 1]); for (let s = 0; s <= d; s += 6) for (const x of [-8, 0, 8]) for (const y of [-8, 0, 8]) out.push(spot(l[i] + ((l[i + 3] - l[i]) * s) / (d || 1) + x, l[i + 1] + ((l[i + 4] - l[i + 1]) * s) / (d || 1) + y)); } return out; }) : []);
  if (everyTree) for (const e of map.ground.filter((e) => e.tags?.railway === "rail" && e.tags.tunnel !== "yes")) line(e.geometry).forEach(([x, y], i, l) => { const [u, v] = l[i + 1] ?? [x, y], d = Math.hypot(u - x, v - y); for (let s = 0; s <= d; s += 6) for (const a of [-8, 0, 8]) for (const b of [-8, 0, 8]) wired.add(spot(x + ((u - x) * s) / (d || 1) + a, y + ((v - y) * s) / (d || 1) + b)); });
  // A tree that only a laser scan saw may be a glass roof, a mast or a crane, so none is planted on a building or in a dock.
  const underRoof = planted.some((t) => t.scanned) ? withinAny([...found, ...blocks].map((b) => b.ring)) : () => false, landmarks = planted.some((t) => t.scanned) ? models.map((m) => coverOf(m, center)) : [];
  const onRoof = (q) => underRoof(q) || landmarks.some((on) => q[0] >= on.box[0] && q[0] <= on.box[2] && q[1] >= on.box[1] && q[1] <= on.box[3] && on(q));
  const survey = spreadsTrees(center) ? planted : [];
  if (survey.length) planted = [];
  // Some lists put a tree of the bank in the water, because the map draws the shore a little differently. It moves up to 3 m onto dry land, or goes. None leans over the edge of the map.
  const isles = neatTrees ? islands.map((r) => [boxOf(r), insideOf(r)]) : [], swims = (q) => isWet(q) && !isles.some(([b, r]) => q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3] && r(q)), built = neatTrees ? withinAny([...found, ...blocks].map((b) => b.ring)) : () => false;
  const ashoreAt = (q) => { if (!swims(q)) return q; for (const far of [2, 4, 6]) for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, o = [Math.round(q[0] + far * Math.cos(a)), Math.round(q[1] + far * Math.sin(a))]; if (!swims(o) && !built(o)) return o; } return null; };
  // Squares that a city keeps free of trees, as [south, west, north, east] boxes.
  const treeFree = treeless.map(([s, w, n, e]) => [p.to({ lat: s, lon: w }), p.to({ lat: n, lon: e })].flat()), isTreeFree = ([x, y]) => treeFree.some((b) => x > Math.min(b[0], b[2]) && x < Math.max(b[0], b[2]) && y > Math.min(b[1], b[3]) && y < Math.max(b[1], b[3]));
  const neat = (q, tall) => { if (isTreeFree(q)) return null; const at = ashoreAt(q.map(Math.round)); return at && Math.max(...at.map(Math.abs)) <= h - 4 - tall * 0.7 ? at : null; };
  if (neatTrees) { planted = planted.flatMap((t) => { const at = neat(p.to(t), t.tall); return at ? [{ ...t, at }] : []; }); const kept = mappedTrees.flatMap(([x, y, tall, ...more]) => { const at = neat([x, y], tall); return at ? [[...at, tall, ...more]] : []; }); mappedTrees.length = 0; for (const q of kept) mappedTrees.push(q); }
  const fromMap = mappedTrees.length;
  for (const t of planted) { const at = t.at ?? p.to(t); if (Math.max(...at.map(Math.abs)) <= h && !(t.scanned && (onRoof(at) || wetAt(at) || wired.has(spot(...at)))) && !(dryTrees && isWet(at))) mappedTrees.push([...at, t.tall, t.shape]); }
  if (matchesTrees(center)) { const pairs = matched(mappedTrees.slice(0, fromMap), mappedTrees.slice(fromMap)), wide = roads.filter(([w]) => w > 3).map(([w, ...l]) => [w, Array.from({ length: l.length / 2 }, (_, i) => l.slice(i * 2, i * 2 + 2))]), closed = (q) => onRoof(q) || wetAt(q), own = besideRoads(pairs.slice(0, fromMap), wide, { closed, most: 2, keep: true }); mappedTrees.length = 0; for (const t of [...own, ...besideRoads(pairs.slice(fromMap), wide, { standing: own, closed })]) mappedTrees.push(t); }
  // The city's list and the map often hold the same tree.
  if (planted.length && !matchesTrees(center)) { const seen = new Set(); for (let i = mappedTrees.length - 1; i >= 0; i--) { const k = spot(mappedTrees[i][0], mappedTrees[i][1]); if (i < fromMap && seen.has(k)) mappedTrees.splice(i, 1); else seen.add(k); } }
  if (planted.length) mappedTrees.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
  // Where the list is a whole survey, only as many trees are drawn as the map has room for, and all of them stand evenly apart.
  const surveyed = () => {
    const all = survey.map((t) => [...p.to(t), t.tall]).filter((q) => Math.max(Math.abs(q[0]), Math.abs(q[1])) <= h), seen = new Set(all.flatMap(([x, y]) => [-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => (Math.floor(x / 8) + i) * 100003 + Math.floor(y / 8) + j))));
    // A tree that only the map knows is still too small for the survey, or was planted since.
    all.push(...mappedTrees.filter(([x, y]) => !seen.has(Math.floor(x / 8) * 100003 + Math.floor(y / 8))));
    const house = within(found.map((b) => b.ring)), street = onRoads([[roads, 2], [decks, 3]].flatMap(([list, step]) => list.filter(([w]) => w > 3).map(([w, ...l]) => [w, Array.from({ length: l.length / step }, (_, i) => l.slice(i * step, i * step + 2))])));
    const closed = ([x, y]) => [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => house([x + a, y + b])) || street([x, y]) || wetAt([x, y]);
    return standing(all, { room: FOREST, closed, away: (q) => (eyes.length ? fromEyes(q) : Math.hypot(q[0], q[1]) / 2) });
  };
  // A list of every treetop leaves no room for typical trees, and treetops that hang over a roof don't grow through it.
  if (measured) { const cells = new Map(), key = (x, y) => Math.floor(x / 100) * 1e5 + Math.floor(y / 100); for (const b of found) for (let x = Math.floor(b.box[0] / 100); x <= Math.floor(b.box[2] / 100); x++) for (let y = Math.floor(b.box[1] / 100); y <= Math.floor(b.box[3] / 100); y++) { const k = x * 1e5 + y; (cells.get(k) ?? cells.set(k, []).get(k)).push(b); } const open = ([x, y]) => !(cells.get(key(x, y)) ?? []).some((b) => x >= b.box[0] && x <= b.box[2] && y >= b.box[1] && y <= b.box[3] && inside([x, y], b.outer ?? b.ring)); const free = mappedTrees.filter(open); mappedTrees.length = 0; for (const t of free) mappedTrees.push(t); }
  let trees = (craggy && hills ? mappedTrees.filter((q) => !tooSteep(q, up)) : mappedTrees).slice(0, mostTreesIn(center) ?? (everyTree ? 90000 : measured ? 85000 : MAPPED));
  if (survey.length) trees = surveyed();
  for (const [x, y] of trees) taken.add(spot(x, y));
  // Trees that only fill a park evenly stay off a landmark's own terrace. Real ones may stand there.
  const terraces = models.map((m) => coverOf(m, center, false, 5)), terraced = ([x, y]) => terraces.some((on) => x >= on.box[0] && x <= on.box[2] && y >= on.box[1] && y <= on.box[3] && on([x, y]));
  const listed = measured && new Set(trees.map(([x, y]) => `${Math.floor(x / 200)},${Math.floor(y / 200)}`));
  const spread = (all, apart, tall, room) => {
    // Where every treetop is known, typical trees only fill woods that the list doesn't reach.
    const rings = listed ? all.filter((r) => { const [x0, y0, x1, y1] = boxOf(r); for (let x = Math.floor(x0 / 200); x <= Math.floor(x1 / 200); x++) for (let y = Math.floor(y0 / 200); y <= Math.floor(y1 / 200); y++) if (listed.has(`${x},${y}`)) return false; return true; }) : all;
    const total = rings.reduce((s, r) => s + area(r), 0), step = Math.max(apart, Math.sqrt(total / Math.max(1, room))) * 2;
    let n = 1;
    for (const r of rings) {
      const [x0, y0, x1, y1] = boxOf(r);
      for (let x = x0; x < x1; x += step) for (let y = y0; y < y1; y += step) {
        n++;
        const q = [Math.round(x + roll(n, 3) * step), Math.round(y + roll(n, 4) * step)];
        if (inside(q, r) && !taken.has(spot(...q)) && !wetAt(q) && !(craggy && tooSteep(q, up)) && !terraced(q)) trees.push([...q, tall * (0.65 + 0.6 * roll(n, 5))]);
      }
    }
  };
  // Trees never grow through a building.
  for (const b of [...found, ...blocks.map((b) => ({ box: boxOf(b.ring) }))]) for (let x = b.box[0]; x <= b.box[2]; x += 10) for (let y = b.box[1]; y <= b.box[3]; y += 10) taken.add(spot(x, y));
  // Nor on a sports pitch, or on a court or stadium that someone built.
  const clear = map.ground.filter((e) => e.tags?.leisure === "pitch").flatMap(outers).map((r) => Object.assign(insideOf(r), { box: boxOf(r) })).concat(models.filter((m) => !m.road).map((m) => coverOf(m, center, true)));
  for (const on of clear) for (let x = on.box[0]; x <= on.box[2]; x += 6) for (let y = on.box[1]; y <= on.box[3]; y += 6) if (on([x, y])) taken.add(spot(x, y));
  if (crowns) {
    trees = placeTrees(crowns, {
      p, h, wetAt, trees, models, green: [...woods, ...green], roads: roads.concat(rivers), decks,
      pitches: map.ground.filter((e) => e.tags?.leisure === "pitch").flatMap(outers),
      buildings: [...found, ...blocks], roll, limits: { canopy: CANOPY, forest: FOREST },
    });
  } else if (survey.length) counts.surveyed = survey.length;
  else if (canopy && !everyTree) {
    // Under every treetop in the photo, so lawns, ballfields and paths stay open.
    const APART = 15, spots = new Map();
    // A photo that shows single trees counts in streets and gardens too. Woods on the map stay woods there, also in the shade.
    const fields = canopy.fields ?? [], whole = canopy.everywhere ? [[[-h, -h], [h, -h], [h, h], [-h, h]]] : [];
    for (const [nth, r] of [...woods, ...green, ...fields, ...whole].entries()) {
      const [x0, y0, x1, y1] = boxOf(r).map((v) => Math.floor(v / APART)), holds = insideOf(r), wood = canopy.everywhere && nth < woods.length, lawns = woods.length + green.length, garden = nth >= lawns + fields.length;
      const grows = wood ? canopy.grows ?? (() => true) : nth < lawns || garden ? canopy : canopy.wild;
      for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
        const n = i * 7919 + j, q = [Math.round((i + 0.15 + 0.7 * roll(n, 3)) * APART), Math.round((j + 0.15 + 0.7 * roll(n, 4)) * APART)];
        if (!spots.has(n) && grows(q) && !taken.has(spot(...q)) && holds(q) && !isWet(q)) spots.set(n, [...q, (kind === "park" ? 19 : garden ? 10 : 13) * (0.65 + 0.6 * roll(n, 5))]);
      }
    }
    // When there are too many to draw, they thin out little by little away from the center. A hard edge left large woods and cemeteries 3 km out almost bare.
    // A park's own order is by how far a tree is from a road, and how far above the valley, because that is where people look from.
    const rank = kind === "park" && drivable.length ? nearRoads(drivable.map((e) => line(e.geometry)), up) : null;
    if (rank) {
      const all = [...spots.values()].filter((q) => !tooSteep(q, up)).map((q) => [rank(q), q]).sort((a, b) => a[0] - b[0]);
      for (const [, q] of all.slice(0, FOREST)) trees.push(q);
      counts.canopy = spots.size;
    }
    // Around the sights that a city names, the woods stay as full as the photo shows them.
    const all = rank ? [] : [...spots].map(([n, q]) => [-Math.log(1 - roll(n, 7)) * (1 + (Math.hypot(q[0], q[1]) / 4000) ** 3) * (canopy.thins?.(q) ?? 1), q]);
    const full = mostCanopyIn(center) ?? CANOPY;
    if (all.length > full) all.sort((a, b) => a[0] - b[0]);
    for (const [, q] of all.slice(0, full)) trees.push(q);
    counts.canopy ??= spots.size;
  } else if (eyes.length && !everyTree) {
    // Forest covers more of a wide map than can be drawn, so it is full where people look from and thins out from there. A town's own parks and graveyards come first. Its meadows stay open, as the photo shows them.
    const APART = 24, spots = new Map(), before = trees.length;
    if (kind !== "park") spread(green.filter((r) => !meadows.has(r)), 22, 9, 9000);
    for (const r of woods) {
      const [x0, y0, x1, y1] = boxOf(r).map((v) => Math.floor(v / APART)), holds = insideOf(r), open = (clearings.get(r) ?? []).map((c) => [boxOf(c), insideOf(c)]), bare = (q) => open.some(([b, on]) => q[0] >= b[0] && q[1] >= b[1] && q[0] <= b[2] && q[1] <= b[3] && on(q));
      for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
        const n = i * 7919 + j;
        if (spots.has(n)) continue;
        const q = [Math.round((i + 0.15 + 0.7 * roll(n, 3)) * APART), Math.round((j + 0.15 + 0.7 * roll(n, 4)) * APART)], key = -Math.log(1 - roll(n, 7)) * (1 + (fromEyes(q) / 1200) ** 2);
        if (key < 12 && holds(q) && !bare(q) && !taken.has(spot(...q)) && !wetAt(q) && !tooSteep(q, up) && up(q) + (hills?.low ?? 0) < treeline) spots.set(n, [key, ...q, (kind === "park" ? 19 : 17) * (0.65 + 0.6 * roll(n, 5))]);
      }
    }
    for (const [, ...q] of [...spots.values()].sort((a, b) => a[0] - b[0]).slice(0, FOREST - (trees.length - before))) trees.push(q);
  } else if (!everyTree) {
    spread(woods, 7, kind === "park" ? 19 : 12, 45000);
    if (kind !== "park") spread(green, 22, 9, 9000);
  }
  if (curbsTreesIn(center)) trees = keepOffRoads(trees, roads, decks, [...found, ...blocks]);
  if (clearsWalls(center)) trees = trees.filter((q) => !besideWall(q, up));
  const list = new Int16Array(trees.length * 3);
  const palms = palmsIn(center);
  if (palms) trees = trees.map(([x, y, t, shape], i) => { const q = p.from([x, y]); return [x, y, t, shape || (roll(i, 9) < palms(q.lat, q.lon) ? PALM : shape)]; });
  trees.forEach(([x, y, t, shape], i) => list.set([x, y, withShape(Math.round(t * 10), shape)], i * 3));

  // Keep the trees the satellite saw, even where the ground beneath is paved.
  if (canopy?.fields && greeneryIn(center)?.offStreets) canopy = { ...canopy, fields: greeneryIn(center).offStreets(canopy.fields, roads) };
  const flat = (rings) => rings.map((r) => r.flat()), sand = sandIn(map.ground, p, h);
  return {
    scene: { reach, buildings, ...(blocks.length && { joinedFrom }), ...(plain.gone && { gone: plain.gone }), parts, stadiums, roads, green: flat([...woods, ...slopes, ...fewLawns(green, woods.length + slopes.length), ...(canopy?.fields ?? [])]), ...(canopy?.plots?.length && { fields: canopy.plots }), water: [...flat(water), ...rivers.flatMap(ribbon)], islands: flat(islands), land: land ? flat(land) : [], piers: flat(piers), ...(sand.length && { sand: flat(sand) }), ...(hills && { hills }), ...(beyond && { beyond }), ...(falls.length && { falls }), ...(decks.length && { decks, deckColors, deckPaths }), ...(banks.length && { banks }), ...(posts.length && { posts }), ...(oneWay.roads.length + oneWay.decks.length > 0 && { oneWay }), ...(beams.length && { beams }), ...(unhung.length && { unhung }), ...(shapes.length && { models: shapes }), ...(peaks.length && { peaks: peaks.sort((a, b) => b[4] - a[4] || b[3] - a[3]) }) },
    half,
    facts,
    trees: Buffer.from(list.buffer),
    counts: { mapped, drawn: found.length, recorded, floors, guessed: found.length - recorded - floors, sections: parts.length, bridges: decks.length, trees: trees.length, mappedTrees: mappedTrees.length, ...counts },
    hung, unhung,
    windowless: found.filter((b) => isWindowless(b.t)).map((b) => b.id),
  };
}

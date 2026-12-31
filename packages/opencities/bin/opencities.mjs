#!/usr/bin/env node
// opencities new "Portland, Maine"       build a place
// opencities measure [folder]             measure its heights with a public laser scan
// opencities houses [folder]              add the houses that a finished map left out
// opencities roads [folder]               read its roads again, with overpasses at their right heights
// opencities road-facts [folder]         read what the map says about its streets again
// opencities one-way [folder]            find which of its main roads are one-way, and change nothing else
// opencities trains [folder]             lay its railways again, with their trains
// opencities tracks [folder]             read only what kind of tracks they are again
// opencities woods [folder]              give its mountain woods the plants that `woods` in place.json names
// opencities backdrop [folder]           draw the mountains behind a city whose map ends before them, where its file in builder/cities/ describes them
// opencities viaducts [folder]           put its metro viaducts at the right height again
// opencities beaches [folder]            read its sandy beaches again
// opencities street [folder]             read its shops and introductions again, for street level
// opencities furniture [folder]          read hydrants, bins, benches and planters again
// opencities signs [folder]              read street and station signs again
// opencities landmark [folder] model.glb   put your own 3D model on the map, with full detail up close
// opencities border [folder]             read the city's real border again
// opencities elevation [folder]          work out how high above the sea its zero is
// opencities check [folder]               check places before you open a pull request
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";

const HELP = `OpenCities: build our cities in 3D, together.

  opencities new "Portland, Maine"       Build a city, town or national park from open map data
      --at "Yosemite Village"             Center the map on a spot, or on "lat, lon"
      --name London                       Call it this, if the map's name isn't the usual one
      --within "New York"                 The city that it is a part of, or "none" if it stands alone
      --reach 3000                        Meters from the center to the edge (1000 to 15000)
      --extract city.osm.pbf              Read a downloaded map file instead of asking the free service
      --most 40000                        Draw up to this many buildings, for a dense city (at most 44200)
      --photo-year 2021                   Use an older aerial photo (France only)
      --approved "issue link"             Add something else than a city, a town, a village or a major park, once a maintainer has agreed
  opencities measure places/us/portland  Measure its heights, ground and trees with a public laser scan (US and Turku)
      --extract city.osm.pbf              Read its roads from a downloaded map file instead of asking the free service
  opencities houses places/us/portland   Add the houses that a finished map left out, joined into blocks ("new" already does this)
  opencities beaches places/us/honolulu  Read its sandy beaches again
      --extract city.osm.pbf              Read them from a downloaded map file instead of asking the free service
  opencities sites places/gb/london      Read construction sites again, optionally with --extract city.osm.pbf
  opencities roads places/us/portland    Read its roads again, with overpasses and interchanges at their right heights
      --extract city.osm.pbf              Read a downloaded map file instead of asking the free service
  opencities road-facts places/us/portland
                                         Read what the map says about its streets: names, directions, lanes, speed limits, sidewalks and bike lanes ("new" and "roads" already do this)
      --extract city.osm.pbf              Read a downloaded map file instead of asking the free service
  opencities one-way places/us/portland  Find which of its main roads are one-way, without drawing them again ("new" and "roads" already do this)
      --extract city.osm.pbf              Read a downloaded map file instead of asking the free service
  opencities trains places/us/portland   Lay its railways again, with their platforms, lines and trains ("new" already does this)
  opencities airports places/us/boise    Read paved runways, taxiways and aprons again ("new" already does this)
      --extract city.osm.pbf              Read the pavement from a downloaded map file instead of asking the free service
  opencities airports all                Refresh every city, in batches
  opencities airports coverage           List 500 scheduled airports by total paved runway length and the maps they need
  opencities tracks places/us/portland   Read only what kind each track is again, such as its gauge ("trains" already does this)
  opencities woods places/kr/seoul       Give its mountain woods the plants that "woods" in place.json names
  opencities backdrop places/kr/seoul    Draw the mountains behind a city again, as its file in builder/cities/ describes them
  opencities lifts places/us/portland    Read its cable cars and gondolas again ("new" already does this)
  opencities viaducts places/fr/paris    Put its metro viaducts at the right height again after the ground changed ("trains" already does this)
      --extract city.osm.pbf              Read a downloaded map file instead of asking the free service
  opencities street places/us/portland   Read its shops and introductions again, for street level ("new" already does this)
  opencities furniture places/us/boston      Read its street furniture again ("new" already does this)
  opencities signs places/us/san-francisco   Read its street and station signs again ("new" already does this)
      --areas                             Restyle existing corners without asking the map
      --stations                          Refresh station entrances without re-reading street corners
      --extract city.osm.pbf              Read a downloaded map file instead of asking the free service
  opencities postboxes places/us/portland
                                         Read where its postboxes stand ("new" already does this)
  opencities pools places/us/portland    Read its splash pools and fountains ("new" already does this)
  opencities gardens places/us/portland  Read its hedges, shrubs, flower beds and tall grass ("new" already does this)
  opencities stairs places/us/portland   Read its outdoor stairs ("new" already does this)
  opencities fences places/us/portland   Read its fences and walls again ("new" already does this)
  opencities solar places/us/portland    Read its solar panels ("new" already does this)
      --extract city.osm.pbf              Read a downloaded map file instead of asking the free service
      --extract city.osm.pbf              Read a downloaded map file instead of asking the free service
  opencities footpaths places/us/portland  Read its footpaths, bike paths and squares ("new" already does this)
  opencities piers places/us/portland    Read its piers, floating docks and marinas ("new" already does this)
      --extract city.osm.pbf              Read a downloaded map file instead of asking the free service
  opencities years places/us/new-york    Read when its buildings were built, in cities that publish it ("new" already does this)
  opencities about places/us/portland    Read what the building panel says: address, hours, record, website ("new" already does this)
      --extract city.osm.pbf              Read a downloaded map file instead of asking the free service
  opencities areas places/jp/tokyo        Find the neighborhood of each named building, where streets have no names ("new" already does this)
  opencities guesses places/kr/seoul     Guess the heights that nobody recorded again, and change nothing else
      --under                             Only lower the guesses that reach through a raised road
  opencities sights places/us/yosemite   Read what each named peak and waterfall in a park says when tapped ("new" already does this)
  opencities tree-shapes places/us/portland  Give each tree the shape of its species, from the city's own list or the map ("new" already does this)
  opencities famous-trees places/jp/kyoto    Name and plant only the trees listed as "famousTrees" in its place.json
  opencities languages places/us/portland  Add names in the languages it doesn't have yet, and change nothing else
  opencities border places/us/portland   Read its real border, where roaming changes to the next city ("new" already does this)
  opencities elevation places/us/chicago Work out how high above the sea the map's zero is, for a map whose heights don't say ("new" already does this)
  opencities landmark places/us/portland model.glb
                                         Put your own 3D model on the map. Its full detail loads only up close
      --building w123456                  The map id of the building it replaces
      --name "Example Tower"  --by your-github-username
      --source "https://..."  --license MIT
      --at "lat, lon"                     Where the model's own origin goes (the building's middle if left out)
      --turn 30  --scale 1                Turn it clockwise in degrees, or resize it
      --replaces w1,w2  --partly          Other blocks it stands in for, or that it covers only one wing
      --houses                            Keep the name and page of every house it stands in for, as in a row
      --open                             People walk through it, such as a canopy over a street
      --hollow                            Other buildings stand inside its outline, so only the shape itself is clicked
      --gate "4, 4.5, lat, lon, lat, lon"   A way through it on foot: width and height in meters, then its two ends. Repeat it for more
      --credit "Project name"  --notes "What was estimated"
  opencities check [places/us/portland]   Check one place, or all of them
`;
const { values, positionals: [command, target, file, ...others] } = parseArgs({ allowPositionals: true, options: { at: { type: "string" }, reach: { type: "string" }, extract: { type: "string" }, approved: { type: "string" }, near: { type: "string" }, mid: { type: "string" }, most: { type: "string" }, "photo-year": { type: "string" }, name: { type: "string" }, within: { type: "string" }, ...Object.fromEntries(["building", "by", "source", "license", "turn", "scale", "replaces", "credit", "notes"].map((k) => [k, { type: "string" }])), partly: { type: "boolean" }, hollow: { type: "boolean" }, open: { type: "boolean" }, under: { type: "boolean" }, houses: { type: "boolean" }, areas: { type: "boolean" }, stations: { type: "boolean" }, gate: { type: "string", multiple: true }, help: { type: "boolean", short: "h" } } });
const say = (...m) => console.log(...m);

async function create(query) {
  const { fameOf, FURTHEST, lookUp, namesOf, qualifies, reachOf, slug, spot } = await import("../src/builder/places.mjs");
  const { styleFor } = await import("../src/builder/starting-style.mjs");
  const { buildScene, halfOf, hidePrivate, includeCompleted, leaveOut, mostFor, parksIn, readMap } = await import("../src/builder/scene.mjs");
  const { beyondFor, endsAtBorder, hillsFor, photoKey, photosAt, photosFor, stepFor } = await import("../src/builder/ground.mjs");
  const { elevationOf } = await import("../src/builder/elevation.mjs");
  const { islandsOf, tallSpots, wideWater } = await import("../src/builder/bare.mjs");
  const { insideOf, project } = await import("../src/builder/geo.mjs");
  const { canopyFor } = await import("../src/builder/canopy.mjs");
  const { LOCAL, TREELINE } = await import("../src/builder/sections.mjs");
  const { addRecords, cityBridges, cityGround, cityTrees, groundCredit, groundStep, hasMountains, isFlat, keepsHills, levelsLakes, needsBare, needsCalm, raisesPeaks, wholeGround } = await import("../src/builder/records.mjs");
  const { isLevel, settles } = await import("../src/builder/records.mjs");
  const place = await lookUp(query, Boolean(values.approved));
  if (!place) throw new Error(`Nothing called "${query}" was found. Try adding the state or country.`);
  if (place.whole) say(`The map's entry for ${place.name} (https://www.openstreetmap.org/${place.osm}) looks like a whole district, not a town, so its people and names would be the district's. Search for the town or municipality itself, such as "${place.name} Municipality".`);
  if (values.name) place.name = values.name;
  const id = `${place.code}/${slug(place.name)}`, folder = join("places", id);
  const old = existsSync(join(folder, "place.json")) ? JSON.parse(readFileSync(join(folder, "place.json"), "utf8")) : null;
  // One rule for every place: its article says whether it is part of a city. Asked before the long work starts.
  const { answerOf, introOf, placesIn } = await import("../src/within.mjs"), { getJson } = await import("../src/builder/net.mjs"), { placeFolders } = await import("../src/check.mjs");
  const unasked = place.kind === "city" && !values.within && !old, intro = values.within || unasked ? await introOf(place.wikidata, getJson) : null;
  const part = await answerOf(values.within, place, old, { find: lookUp, intro, today: new Date().toISOString().slice(0, 10), all: values.within ? placesIn(placeFolders()) : [] });
  if (unasked) say(`Is ${place.name} part of a city?${intro ? ` Its Wikipedia article starts: "${intro.text}" (${intro.source})` : " No Wikipedia article was found."}${place.around ? ` The map puts it in ${place.around}.` : ""}\nThe build goes on without an answer. If it is part of one, stop the build with Ctrl+C and run it again with --within "the city". If the city is unclear, or it is a town of its own, let it finish. See "Is it part of a city?" in AGENTS.md.`);
  // Only places made by this command have a "built" date. The first four hold laser scan detail it can't make again.
  if (old && !old.built) throw new Error(`${place.name} was made with laser scans, and rebuilding it here would replace them with estimates. Improve its buildings instead, as described in AGENTS.md.`);
  const center = (values.at ? await spot(values.at) : place.center).map((n) => Math.round(n * 1e5) / 1e5);
  const reach = Math.min(FURTHEST, Math.max(1000, Number(values.reach) || reachOf(place)));
  const most = Math.min(mostFor(FURTHEST), Number(values.most) || old?.most || mostFor(reach));
  // On a wide map, the sharper photos can show the sights instead of whatever lies in the middle.
  const spots = { ...old?.photoSpots };
  for (const k of ["near", "mid"]) if (values[k]) spots[k] = await spot(values[k]);
  const looked = Object.keys(spots).length ? [...Object.values(spots), ...[old?.view?.at, old?.walk?.at].filter(Boolean)] : [];
  const rule = qualifies(place);
  if (!rule.ok && !values.approved) throw new Error(rule.why);
  say(`${place.name}, ${place.country}. Reading the map, which can take a few minutes for a big city...`);
  const near = halfOf(reach), dLat = near / 111320, dLon = dLat / Math.cos((center[0] * Math.PI) / 180);
  const box = [center[0] - dLat, center[1] - dLon, center[0] + dLat, center[1] + dLon], own = await cityTrees(center, box, false, say).catch((e) => (say(`The city's list of trees couldn't be read: ${e.message}`), null));
  const map = await readMap(center, reach, place.kind, { trees: !own || Boolean(values.extract), extract: values.extract, lush: LOCAL[place.code]?.lush, leafy: LOCAL[place.code]?.leafy, access: old?.access });
  // Buildings checked again after the map's construction tags were last updated.
  if (old?.completed?.length) includeCompleted(map, old.completed.map((c) => c.id));
  // Towers the map draws before they are finished, listed by hand in place.json.
  if (old?.unfinished) leaveOut(map, old.unfinished.map((u) => u.id));
  say(rule.ok ? rule.why : `Approved in ${values.approved}.`);

  mkdirSync(folder, { recursive: true });
  const records = await addRecords(map.buildings, center, box, place.code, say, map.parts, map.ground);
  map.parts.push(...(records?.sections ?? []));
  const { everyTreeIn, greeneryIn, riversIn } = await import("../src/builder/records.mjs"), rivers = riversIn(center);
  map.ground.push(...(rivers?.ways ?? []));
  if (records?.added) say(`Added ${records.added} heights from official records.`);
  if (records?.differ?.length) say(`${records.differ.length} heights on the map are far from the official ones, so check these by hand: ${records.differ.slice(0, 25).join(", ")}`);
  const contributed = (kind) => { const from = join(folder, kind); return existsSync(from) ? readdirSync(from).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(readFileSync(join(from, f), "utf8"))) : []; };
  if (looked.length) looked.push(...contributed("buildings").flatMap((b) => (b.sections?.length ? [b.sections[0].outline[0]] : [])));
  const bridges = contributed("bridges"), models = contributed("models");
  // People look at a landmark's surroundings too, so its woods stay full.
  if (looked.length) looked.push(...models.flatMap((m) => (m.at ? [m.at] : [])));
  const park = place.kind === "park", mountains = park || hasMountains(center), aerial = photosAt(place.code, center);
  const known = await cityGround(center, box, say, map.ground.filter((e) => e.tags?.highway)).catch((e) => (say(`The country's own ground heights couldn't be read, so coarser ones are used: ${e.message}`), null)), surveyor = (known || settles(center)) && groundCredit(center);
  const { cityWoods } = await import("../src/builder/records.mjs");
  const forest = await cityWoods(center, box, say, known).catch((e) => (say(`Woods that the map lacks couldn't be read: ${e.message}`), null));
  if (forest) map.ground.push(...forest.ways);
  // Summits whose height the map knows, for ground heights that blur them.
  const raise = raisesPeaks(center), peaks = park || raise ? map.ground.filter((e) => e.type === "node" && e.tags?.natural === "peak" && Number(e.tags.ele) > 0).map((e) => ({ lat: e.lat, lon: e.lon, height: Number(e.tags.ele) })) : [];
  const { hills: usual, relief, survey, flat } = await hillsFor(center, halfOf(reach), stepFor(halfOf(reach), groundStep(center) ?? (mountains ? 20 : 32)), { keep: keepsHills(center), forceFlat: isFlat(center), level: isLevel(center), survey: park && place.code === "us", say, known, peaks, raise, settle: settles(center), tall: needsBare(center) ? tallSpots([...map.buildings, ...map.parts], needsBare(center) === true ? undefined : needsBare(center)) : null, lakes: needsBare(center) || needsCalm(center) || levelsLakes(center) ? wideWater(map.ground, center) : [], islands: levelsLakes(center) ? islandsOf(map.ground) : null });
  const { finerIn } = await import("../src/builder/records.mjs"), { finerGround, waterIn } = await import("../src/builder/finer.mjs"), { heightsAlong } = await import("../src/builder/models.mjs"), finer = usual && finerIn(center);
  const hills = finer ? await finerGround(usual, center, finer.spots, finer.read, { water: waterIn(map.ground), basins: finer.basins, roads: heightsAlong(models, project(center)), rough: finer.rough }) : usual;
  // Mountains don't stop at the map's edge, so the country around a park, or a city like Rio de Janeiro, is drawn too.
  const { backdropIn } = await import("../src/builder/records.mjs"), { backdropCredit, backdropFor } = await import("../src/builder/backdrop.mjs"), behind = hills && backdropIn(center);
  const beyond = behind ? await backdropFor(center, hills, folder, behind, say) : hills && (hasMountains(center) || (park && relief > 250)) ? await beyondFor(center, hills).catch((e) => (say(`The country beyond the map couldn't be read: ${e.message}`), null)) : null;
  // No photo reaches past the city that took it.
  if (beyond && endsAtBorder(aerial)) beyond.bare = true;
  const photo = { country: place.code, year: values["photo-year"] ?? old?.photoYear, at: spots };
  const { blueLakesIn, closerPhotoIn } = await import("../src/builder/records.mjs");
  photo.closer = closerPhotoIn(center);
  photo.lakes = blueLakesIn(center);
  const canopy = own?.whole ? () => false : aerial?.leaves ? await canopyFor(center, halfOf(reach), parksIn(map, center), photo).catch((e) => (say(`Treetops couldn't be read from the aerial photo: ${e.message}`), null)) : null;
  // Without the counts, every peak and fall that Wikidata has is taken as equally known.
  const sights = park ? map.ground.filter((e) => e.type === "node" && (e.tags?.natural === "peak" || e.tags?.waterway === "waterfall") && e.tags.wikidata).map((e) => e.tags.wikidata) : [];
  // Without an aerial photo that shows trees, a satellite can still say how green the city is.
  if (!canopy && !aerial?.leaves && greeneryIn(center)) map.greenery = await (await import("../src/builder/greenery.mjs")).greeneryFor(center, halfOf(reach), greeneryIn(center)).catch((e) => (say(`Greenery couldn't be read from the satellite: ${e.message}`), null));
  // Where every tree is known already, it only says which ground is green.
  if (everyTreeIn(center) && map.greenery) map.greenery = Object.assign(() => false, { wild: () => false, fields: map.greenery.fields });
  const fame = await fameOf(sights).catch((e) => (say(`How well known each peak is couldn't be read, so they all count the same: ${e.message}`), Object.fromEntries(sights.map((q) => [q, 2]))));
  // The numbers that buildings had before, so their walls stay the same.
  if (existsSync(join(folder, "scene.json"))) map.numbers = new Map((JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")).parts ?? []).filter((r) => r[9]).map((r) => [r[9], r[8]]));
  // After the official records, which can add names of their own.
  if (old?.private) hidePrivate(map, old.private);
  const raised = await cityBridges(center, box, project(center), hills?.low ?? 0, say).catch((e) => (say(`The measured heights of bridges couldn't be read, so they are worked out: ${e.message}`), null));
  const { scene, half, facts, trees, counts, hung, unhung, windowless } = buildScene({ center, reach, kind: place.kind, map, hills, bridges, models, planted: own?.list, dryTrees: own?.whole, neatTrees: own?.neat, treeless: own?.treeless, measured: own?.measured, canopy, beyond, fame, most, looked, treeline: TREELINE[id], leafy: LOCAL[place.code]?.leafy, home: LOCAL[place.code]?.home, towers: LOCAL[place.code]?.towers, more: records?.houses, raised, own: old?.ownHouses });
  if (hills) {
    // Hills are drawn only where there is land.
    if (!scene.land.length) { const h = half * 2; scene.inland = true; scene.land = [[-h, -h, h, -h, h, h, -h, h]]; }
  }
  // Photos from last time still fit when the map covers the same ground. Delete far.webp to get new ones.
  const same = old?.photos && old.reach === reach && String(old.center) === String(center) && old.photoYear === photo.year && JSON.stringify(old.photoSpots ?? {}) === JSON.stringify(spots) && ["near", "mid", "far", ...(beyond && !endsAtBorder(aerial) ? ["beyond"] : [])].every((n) => existsSync(join(folder, `${n}.webp`)));
  const within = (rings) => { const all = (rings ?? []).map((r) => { const ring = Array.from({ length: r.length / 2 }, (_, i) => [r[i * 2], r[i * 2 + 1]]), xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), insideOf(ring)]; }); return (q) => all.some(([a, b, c, d, on]) => q[0] >= a && q[1] >= b && q[0] <= c && q[1] <= d && on(q)); }, onLand = within(scene.land), wooded = within(scene.green);
  let photos = same ? old.photos : null;
  const paths = same || !aerial?.paths ? [] : await aerial.paths(center, reach * 1.05).catch((e) => (say(`Paths couldn't be read, so the photos show them as they are: ${e.message}`), []));
  // Lawns among the houses keep the green that the viewer gives them, where a photo is too coarse to show them.
  if (aerial?.lawns) photo.lawns = { scene, color: (await import("../src/look.mjs")).withLook(folder, {}).look?.green };
  if (!same && aerial) photos = await photosFor(center, reach, folder, { ...photo, country: photoKey(place.code, center), beyond, onLand, wooded, roads: scene.roads, paths }).catch((e) => (say(`No aerial photo: ${e.message}`), null));
  const names = old?.names ?? (await namesOf(place.osm).catch(() => null));
  const today = new Date().toISOString().slice(0, 10);
  const about = {
    id, name: place.name, region: old?.region ?? place.region, country: place.country, ...(names && { names }), kind: place.kind, center, reach, ...(flat && { elevation: elevationOf(flat.up, flat, scene) }), ...(old?.completed && { completed: old.completed }),
    population: place.population, populationSource: place.populationSource, qualifies: rule.ok ? rule.why : `Approved in ${values.approved}`,
    osm: place.osm, wikidata: place.wikidata ?? old?.wikidata ?? null, ...part, style: old?.style ?? (place.kind === "park" ? "park" : styleFor(place.code, old?.region ?? place.region)), maintainers: old?.maintainers ?? [], photos, ...(photos && photo.year && { photoYear: photo.year }), ...(looked.length && { photoSpots: spots }), ...(most !== mostFor(reach) && { most }), counts, relief: Math.round(relief), built: today, added: old ? old.added : today, ...(old?.access && { access: old.access }), ...(old?.blossoms && { blossoms: old.blossoms }), ...(old?.famousTrees && { famousTrees: old.famousTrees }), ...(old?.view && { view: old.view }), ...(old?.walk && { walk: old.walk }), ...(old?.rock && { rock: old.rock }), ...(old?.woods && { woods: old.woods }), ...(old?.mappedSidewalks && { mappedSidewalks: old.mappedSidewalks }), ...(old?.landmarks && { landmarks: old.landmarks }), ...(old?.named && { named: old.named }), ...(old?.tallGrass && { tallGrass: old.tallGrass }), ...(old?.wildGrass && { wildGrass: old.wildGrass }), ...(old?.unfinished && { unfinished: old.unfinished }), ...(old?.private && { private: old.private }), ...(old?.ownHouses && { ownHouses: old.ownHouses }),
    sources: [
      { name: "OpenStreetMap contributors", license: "ODbL-1.0", url: "https://www.openstreetmap.org/copyright", used: "Buildings, streets, water, parks" },
      // A city whose own ground covers the whole map uses none of these, unless mountains stand around it.
      ...(surveyor && known && wholeGround(center) && !beyond ? [] : [{ name: "Terrain Tiles (Mapzen, hosted by AWS)", license: "Various open licenses", url: "https://github.com/tilezen/joerd/blob/master/docs/attribution.md", used: survey || (surveyor && wholeGround(center)) ? "The mountains beyond the map" : surveyor && known ? "Ground heights along the water" : "Ground heights" }]),
      ...(survey ? [{ name: "US Geological Survey 3DEP", license: "Public domain", url: "https://www.usgs.gov/3d-elevation-program", used: "Ground heights" }] : []),
      ...(surveyor ? [surveyor] : []),
      ...(records ? [records.source] : []),
      ...(records?.also ?? []),
      ...(forest ? [forest.source] : []),
      ...(own ? [own.source, ...own.also] : []),
      ...(rivers ? [rivers.source] : []),
      ...(map.greenery?.fields ? [greeneryIn(center).source] : []),
      // Projects that contributed models came from stay credited.
      ...(old?.sources ?? []).filter((s) => s.url !== records?.source.url && models.some((m) => m.source.startsWith(s.url))),
      ...backdropCredit(behind || {}),
      ...(photos ? [{ ...aerial.source, used: canopy && !own?.whole ? "Aerial photos, and where trees stand in parks" : "Aerial photos" }] : []),
      ...(photos && aerial.pathsSource ? [aerial.pathsSource] : []),
    ].filter((s, i, all) => all.findIndex((q) => q.url === s.url && q.used === s.used) === i),
  };
  const save = (name, data) => writeFileSync(join(folder, name), data);
  save("place.json", JSON.stringify(about, null, 2) + "\n");
  save("scene.json", JSON.stringify(scene));
  await (await import("../src/builder/sites.mjs")).refreshSites(folder, say, values.extract).catch((e) => say(`Construction sites couldn't be read (${e.message}). To try again: npm run sites -- ${folder}`));
  // A landmark that isn't a building, such as a bridge, isn't in the new map, so its facts are kept.
  const before = old?.landmarks && existsSync(join(folder, "facts.json")) ? JSON.parse(readFileSync(join(folder, "facts.json"), "utf8")) : {};
  for (const l of old?.landmarks ?? []) if (l.shape && before[l.id]) facts[l.id] = before[l.id];
  // So is the name of one that the map leaves nameless, because its page needs it.
  for (const l of old?.landmarks ?? []) if (facts[l.id] && !facts[l.id].name && before[l.id]?.name) facts[l.id] = { ...facts[l.id], name: before[l.id].name, ...(before[l.id].wikidata && { wikidata: before[l.id].wikidata }) };
  save("facts.json", `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`);
  save("trees.bin", trees);
  if (place.kind === "city") await (await import("../src/builder/airports.mjs")).airports(folder, say, { ways: map.ground.filter((w) => w.type === "way" && w.tags?.aeroway) })
    .catch((e) => say(`Airport pavement couldn't be refreshed (${e.message}). To try again: npm run airports -- ${folder}`));
  (await import("../src/builder/windowless.mjs")).saveWindowless(folder, windowless);
  say(`Built ${folder}: ${counts.drawn} buildings (${counts.recorded} with a recorded height, ${counts.floors} from their floors, ${counts.guessed} estimated)${counts.blocks ? `, ${counts.joined} small houses joined into ${counts.blocks} blocks` : ""}, ${counts.trees} trees, ${Math.round(relief)} m from low to high ground.`);
  await addBorder(folder).catch((e) => say(`Its border couldn't be read (${e.message}). To try again: npm run border -- ${folder}`));
  await (await import("../src/builder/street.mjs")).addStreet(folder, say, { extract: values.extract });
  await (await import("../src/builder/postboxes.mjs")).addPostboxes(folder, say, { extract: values.extract }).catch((e) => say(`Its postboxes couldn't be read (${e.message}). To try again: npm run postboxes -- ${folder}`));
  await (await import("../src/builder/gardens.mjs")).addGardens(folder, say, { extract: values.extract }).catch((e) => say(`Its gardens couldn't be read (${e.message}). To try again: npm run gardens -- ${folder}`));
  await (await import("../src/builder/pools.mjs")).addPools(folder, say, { extract: values.extract }).catch((e) => say(`Its splash pools couldn't be read (${e.message}). To try again: npm run pools -- ${folder}`));
  await (await import("../src/builder/solar.mjs")).addSolar(folder, say, { extract: values.extract }).catch((e) => say(`Its solar panels couldn't be read (${e.message}). To try again: npm run solar -- ${folder}`));
  await (await import("../src/builder/stairs.mjs")).addStairs(folder, say).catch((e) => say(`Its stairs couldn't be read (${e.message}). To try again: npm run stairs -- ${folder}`));
  await (await import("../src/builder/fences.mjs")).addFences(folder, say, { extract: values.extract }).catch((e) => say(`Its fences couldn't be read (${e.message}). To try again: npm run fences -- ${folder}`));
  await (await import("../src/builder/footpaths.mjs")).addFootpaths(folder, say).catch((e) => say(`Its footpaths couldn't be read (${e.message}). To try again: npm run footpaths -- ${folder}`));
  await (await import("../src/builder/piers.mjs")).addPiers(folder, say, { extract: values.extract }).catch((e) => say(`Its piers couldn't be read (${e.message}). To try again: npm run piers -- ${folder}`));
  // The streets are still here from reading the map, so nothing is asked twice.
  if (place.kind === "city") await (await import("../src/builder/road-facts.mjs")).addRoadFacts(folder, say, { ways: map.ground }).catch((e) => say(`The map is saved, but not what is known about its streets (${e.message}). To try again: npm run road-facts -- ${folder}`));
  await (await import("../src/builder/lifts.mjs")).addLifts(folder, say, { extract: values.extract }).catch((e) => say(`Its aerial lifts couldn't be read (${e.message}). To try again: npm run lifts -- ${folder}`));
  await (await import("../src/builder/trains.mjs")).addTrains(folder, say, { extract: values.extract }).catch((e) => say(`The map is saved, but not its trains (${e.message}). To try again: npm run trains -- ${folder}`));
  if (place.kind === "city") await import("../src/builder/furniture.mjs").then((m) => m.addFurniture(folder, say, true)).catch((e) => say(`Street furniture couldn't be read (${String(e.message ?? e).replace(/\s+/g, " ")}). To try again: npm run furniture -- ${folder}`));
  if (place.kind === "city") await (await import("../src/builder/signs.mjs")).addSigns(folder, say, true);
  await (await import("../src/builder/famous.mjs")).addFamousTrees(folder, say).catch((e) => say(`The trees it is known for couldn't be named (${e.message}). To try again: npm run famous-trees -- ${folder}`));
  await (await import("../src/builder/years.mjs")).addYears(folder, () => {}).catch((e) => say(`The map is saved, but not when its buildings were built (${e.message}). To try again: npm run years -- ${folder}`));
  await (await import("../src/builder/about.mjs")).addAbout(folder, say, { extract: values.extract }).catch((e) => say(`The building panel still works, with less to say (${e.message}). To try again: npm run about -- ${folder}`));
  if (place.kind === "park") await (await import("../src/builder/sights.mjs")).addSights(folder, say).catch((e) => say(`Peaks and waterfalls have no page yet (${e.message}). To try again: npm run sights -- ${folder}`));
  if (!old?.landmarks) say(`Next, list its top five landmarks for the tour, as "landmarks" in ${folder}/place.json. AGENTS.md says how, under "List its five landmarks".`);
  if (hung.length) say(`Drew the towers and cables of ${hung.map((b) => b.name || b.id).join(", ")}. Heights that the map doesn't have are estimated, so check them, and correct one by writing it in ${folder}/bridges.`);
  if (unhung.length) say(`These bridges hang from cables, but the map doesn't say where their towers stand, so they are still plain roads: ${unhung.map(([bridge, name]) => name || bridge).join(", ")}. Describe the well-known ones in ${folder}/bridges, then run: npm run bridges -- ${folder}`);
  say("See it with: npm run dev");
}

/** Keeps a city's real border beside its map. Parks have none, because nobody lives on their other side. */
async function addBorder(folder) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8"));
  if (place.kind !== "city") return;
  if (!place.osm) throw new Error(`${folder}/place.json needs "osm", such as "relation/170683"`);
  const border = await (await import("../src/builder/places.mjs")).borderOf(place.osm, place);
  if (!border) return say(`OpenStreetMap has no border for ${place.name}, so roaming changes cities halfway into the overlap.`);
  writeFileSync(join(folder, "border.json"), JSON.stringify(border) + "\n");
  say(`${place.name}: a border of ${border.rings.reduce((n, r) => n + r.length, 0)} points.`);
}

async function refresh(folder) {
  const { refreshRoads } = await import("../src/builder/refresh.mjs"), { roadsIn } = await import("../src/builder/streets.mjs");
  return refreshRoads(folder, say, values.extract && roadsIn(values.extract));
}

try {
  if (values.help || !command) say(HELP);
  else if (command === "new" && target) await create(target);
  else if (command === "measure" && target) {
    const { counts, newer, empty, save } = await (await import("../src/builder/measure.mjs")).measure(target, say);
    save();
    // Bridges now have measured heights, so the roads that join and cross them are worked out again.
    await refresh(target.replace(/\/$/, "")).catch((e) => say(`Roads kept their shape: ${e.message}`));
    // The tracks lay on the ground as it was before.
    if (existsSync(join(target, "rails.json"))) await (await import("../src/builder/trains.mjs")).addTrains(target.replace(/\/$/, ""), say, { extract: values.extract }).catch((e) => say(`Its tracks still lie on the old ground (${e.message}). To try again: npm run trains -- ${target}`));
    say(`Measured ${counts.city + counts.scan + counts.sections} buildings (${counts.city} from city records and the scan, ${counts.scan} from the scan alone, ${counts.sections} that the map already drew in sections). ${counts.kept} kept their old height, and ${counts.split} are newly split into sections.`);
    if (newer.length) say(`Probably built since the scan, so check these by hand: ${newer.map(([id, was, now]) => `${id} (map ${Math.round(was)} m, scan ${Math.round(now)} m)`).join(", ")}`);
    if (empty.length) say(`The scan shows open ground at these. Each was built since, torn down or is below the street, so look at its history on OpenStreetMap. If it isn't there, list it under "unfinished" in place.json: ${empty.join(", ")}`);
  } else if (command === "roads" && target) await refresh(target.replace(/\/$/, ""));
  else if (command === "sites" && target) await (await import("../src/builder/sites.mjs")).refreshSites(target, say, values.extract);
  else if (command === "road-facts" && target) await (await import("../src/builder/road-facts.mjs")).addRoadFacts(target.replace(/\/$/, ""), say, { extract: values.extract });
  else if (command === "one-way" && target) await (await import("../src/builder/one-way.mjs")).addOneWay(target.replace(/\/$/, ""), say, { extract: values.extract });
  else if (command === "trains" && target) await (await import("../src/builder/trains.mjs")).addTrains(target.replace(/\/$/, ""), say, { extract: values.extract });
  else if (command === "airports" && target) {
    const { airports, allAirports } = await import("../src/builder/airports.mjs");
    if (target === "all" || target === "coverage") await allAirports((await import("../src/check.mjs")).placeFolders(), say, target === "coverage");
    else await airports(target, say, { extract: values.extract });
  }
  else if (command === "tracks" && target) await (await import("../src/builder/trains.mjs")).addTracks(target.replace(/\/$/, ""), say, { extract: values.extract });
  else if (command === "backdrop" && target) {
    const folder = target.replace(/\/$/, ""), { center } = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), options = (await import("../src/builder/records.mjs")).backdropIn(center);
    if (!options) throw new Error(`${folder} has no \`backdrop\` in its file in builder/cities/.`);
    const { across } = await (await import("../src/builder/backdrop.mjs")).addBackdrop(folder, options, say);
    say(`Drew the country past the edge from ${across} by ${across} heights.`);
  }
  else if (command === "viaducts" && target) (await import("../src/builder/trains.mjs")).addViaducts(target.replace(/\/$/, ""), say);
  else if (command === "guesses" && target) await (await import("../src/builder/guesses.mjs")).addGuesses(target.replace(/\/$/, ""), say, { under: values.under });
  else if (command === "bridges" && target) (await import("../src/builder/hang.mjs")).hangBridges(target.replace(/\/$/, ""), say, file ? [file, ...others] : []);
  else if (command === "beaches" && target) {
    const { beachesIn, refreshBeaches } = await import("../src/builder/refresh.mjs");
    await refreshBeaches(target.replace(/\/$/, ""), say, values.extract && beachesIn(values.extract));
  }
  else if (command === "border" && target) await addBorder(target.replace(/\/$/, ""));
  else if (command === "elevation" && target) await (await import("../src/builder/elevation.mjs")).addElevation(target.replace(/\/$/, ""), say);
  else if (command === "street" && target) await (await import("../src/builder/street.mjs")).addStreet(target.replace(/\/$/, ""), say, { extract: values.extract });
  else if (command === "pools" && target) await (await import("../src/builder/pools.mjs")).addPools(target.replace(/\/$/, ""), say, { extract: values.extract });
  else if (command === "houses" && target) await (await import("../src/builder/houses.mjs")).addHouses(target.replace(/\/$/, ""), say);
  else if (command === "gardens" && target) await (await import("../src/builder/gardens.mjs")).addGardens(target.replace(/\/$/, ""), say, { extract: values.extract });
  else if (command === "solar" && target) await (await import("../src/builder/solar.mjs")).addSolar(target.replace(/\/$/, ""), say, { extract: values.extract });
  else if (command === "stairs" && target) await (await import("../src/builder/stairs.mjs")).addStairs(target.replace(/\/$/, ""), say);
  else if (command === "fences" && target) await (await import("../src/builder/fences.mjs")).addFences(target.replace(/\/$/, ""), say, { extract: values.extract });
  else if (command === "lifts" && target) await (await import("../src/builder/lifts.mjs")).addLifts(target.replace(/\/$/, ""), say, { extract: values.extract });
  else if (command === "footpaths" && target) await (await import("../src/builder/footpaths.mjs")).addFootpaths(target.replace(/\/$/, ""), say);
  else if (command === "piers" && target) await (await import("../src/builder/piers.mjs")).addPiers(target.replace(/\/$/, ""), say, { extract: values.extract });
  else if (command === "postboxes" && target) await (await import("../src/builder/postboxes.mjs")).addPostboxes(target.replace(/\/$/, ""), say, { extract: values.extract });
  else if (command === "furniture" && target) await (await import("../src/builder/furniture.mjs")).addFurniture(target.replace(/\/$/, ""), say);
  else if (command === "signs" && target && values.areas) (await import("../src/builder/signs.mjs")).restyleSigns(target.replace(/\/$/, ""), say);
  else if (command === "signs" && target) await (await import("../src/builder/signs.mjs")).addSigns(target.replace(/\/$/, ""), say, false, values.stations);
  else if (command === "years" && target) await (await import("../src/builder/years.mjs")).addYears(target.replace(/\/$/, ""), say);
  else if (command === "about" && target) await (await import("../src/builder/about.mjs")).addAbout(target.replace(/\/$/, ""), say, { extract: values.extract });
  else if (command === "sights" && target) await (await import("../src/builder/sights.mjs")).addSights(target.replace(/\/$/, ""), say);
  else if (command === "areas" && target) await (await import("../src/builder/about.mjs")).addAreas(target.replace(/\/$/, ""), say);
  else if (command === "woods" && target) await (await import("../src/builder/woods.mjs")).plantWoods(target.replace(/\/$/, ""), say);
  else if (command === "famous-trees" && target) await (await import("../src/builder/famous.mjs")).addFamousTrees(target.replace(/\/$/, ""), say);
  else if (command === "tree-shapes" && target) await (await import("../src/builder/tree-shapes.mjs")).addTreeShapes(target.replace(/\/$/, ""), say);
  else if (command === "languages" && target) {
    const folder = target.replace(/\/$/, "");
    await (await import("../src/builder/about.mjs")).addLanguages(folder, say);
    await (await import("../src/builder/tour.mjs")).nameLandmarks(folder, say);
    if (existsSync(join(folder, "sights.json"))) await (await import("../src/builder/sights.mjs")).addSights(folder, say);
  }
  else if (command === "landmark" && target && file) {
    const at = values.at?.split(",").map(Number), number = (k, usual) => { const n = values[k] === undefined ? usual : Number(values[k]); if (!Number.isFinite(n)) throw new Error(`--${k} must be a number.`); return n; };
    if (at && !(at.length === 2 && at.every(Number.isFinite))) throw new Error("--at must be \"lat, lon\".");
    const gates = values.gate?.map((g) => { const [width, height, a, b, c, d] = g.split(",").map(Number); return { width, height, ends: [[a, b], [c, d]] }; });
    await (await import("../src/builder/landmark.mjs")).addLandmark(target.replace(/\/$/, ""), file, { ...values, at, gates, turn: number("turn", 0), scale: number("scale", 1), replaces: values.replaces?.split(",").map((s) => s.trim()) }, say);
  } else if (command === "check") process.exitCode = (await (await import("../src/check.mjs")).check(target)) ? 0 : 1;
  else { say(HELP); process.exitCode = 1; }
} catch (e) {
  console.error(`\n${e.message}`);
  process.exitCode = 1;
}

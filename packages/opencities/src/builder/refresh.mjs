// Works out a place's roads again, for places built before their heights were, or when the map changes. Everything else stays as it is.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundFrom } from "./bridges.mjs";
import { platforms } from "./copenhagen-streets.mjs";
import { readExtract } from "./extract.mjs";
import { boxOf, inside, project, simplify } from "./geo.mjs";
import { heightsAlong, heldBy, isOpen, overModels, replacedBy, toMiddle } from "./models.mjs";
import { overpass, RECENT } from "./net.mjs";
import { writeRoadFacts } from "./road-facts.mjs";
import { layOut, levels, RAILS, railsIn } from "./roads.mjs";
import { BEACHES, sandIn } from "./sand.mjs";
import { clipLine } from "./shapes.mjs";
import { readStreets } from "./streets.mjs";

const pairs = (f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2], f[i * 2 + 1]]);

/** Reads beaches from a downloaded map file instead of asking the free service. */
export const beachesIn = (file) => async (query, filters, box) => readExtract(file, [filters], box)[0];

/** Reads a place's sandy beaches again. Everything else on its map stays as it is. */
export async function refreshBeaches(folder, say = () => {}, read = (q) => overpass(q, { maxAge: RECENT })) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), scene = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
  const p = project(place.center), k = place.reach * 1.1, a = p.from([-k * 2, -k * 2]), b = p.from([k * 2, k * 2]), box = [a.lat, a.lon, b.lat, b.lon];
  const found = await read(`[out:json][timeout:180];(${BEACHES.map((q) => `${q}(${box.map((n) => n.toFixed(5)).join(",")});`).join("")});out body geom;`, BEACHES, box);
  const sand = sandIn(found, p, Math.round(scene.reach * 1.05) * 2).map((r) => r.flat());
  if (sand.length) scene.sand = sand; else delete scene.sand;
  writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
  say(`Beaches of ${folder}: ${sand.length} of sand.`);
}

/** The box of [south, west, north, east] this many meters around the middle. */
export const boxAround = (p, k) => { const a = p.from([-k * 2, -k * 2]), b = p.from([k * 2, k * 2]); return [a.lat, a.lon, b.lat, b.lon]; };

export async function refreshRoads(folder, say = () => {}, read) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), scene = JSON.parse(readFileSync(join(folder, "scene.json"), "utf8"));
  if (place.kind !== "city") throw new Error("Only a city's roads can be read again.");
  const { p, known, models, ask, found } = await readStreets(folder, place, read), ways = overModels(found.filter((w) => isOpen(w, known, p) && w.tags.area !== "yes"), models, p);
  // Read here, because the list of cities itself needs this file.
  const { cityBridges, drawsPaths, pathsAlong, raisesRails, roadSurveyIn, widestIn } = await import("./records.mjs"), paths = drawsPaths(place.center);
  // A model of a viaduct can bring its own tracks. It names the ones it stands in for.
  if (raisesRails(place.center)) { const own = replacedBy(models); ways.push(...railsIn(await ask(RAILS)).filter((w) => !own.has(`w${w.id}`))); }
  // Heights from a scan are better than worked out ones, and those read again better than those that the map already has.
  const old = scene.decks ?? [], seen = (await cityBridges(place.center, boxAround(p, scene.reach * 1.05), p, scene.hills?.low ?? 0, say)) ?? (/scan|lidar/i.test(place.heights ?? "") && old.length ? heightsOf(old) : undefined);
  const surveyed = roadSurveyIn(place.center, p, scene.hills?.low ?? 0);
  const lines = [...models, ...pathsAlong(place.center, scene.hills?.low)], { roads, decks, banks, posts, deckPaths, oneWay, counts } = roadsOf(ways, scene, p, { known, seen, along: heightsAlong(lines, p), held: heldBy(lines, p), middle: (points) => toMiddle(points, models, p), surveyed }), thin = old.map((d, i) => [d, scene.deckColors?.[i] ?? ""]).filter(([d]) => d[0] < 2);
  for (const r of [...roads, ...decks]) r[0] = Math.min(r[0], widestIn(place.center));
  if (paths) platforms(decks, deckPaths, models);
  // Some places leave the color of a bridge with cables to the viewer, which knows it. An empty color here would paint over that.
  const plain = !scene.deckColors && thin.length > 0;
  Object.assign(scene, { roads, decks: [...decks, ...thin.map(([d]) => d)], deckColors: plain ? undefined : [...decks.map(() => ""), ...thin.map(([, c]) => c)], banks, posts, deckPaths, oneWay, drives: undefined });
  writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
  if (paths && place.counts && place.counts.bridges !== decks.length) {
    place.counts.bridges = decks.length;
    const { withLandmarks } = await import("./tour.mjs");
    const text = JSON.stringify(place, null, 2) + "\n";
    writeFileSync(join(folder, "place.json"), place.landmarks ? withLandmarks(text, place.landmarks) : text);
  }
  say(`Roads of ${folder}: ${counts.cleared} of ${counts.crossings} overpasses clear the road beneath, with ${decks.length} raised roads and ${posts.length} supports. ${oneWay.roads.length + oneWay.decks.length} main roads are one-way.`);
  // The facts belong to the roads by their order, so new roads need new facts.
  try { writeRoadFacts(folder, place, scene, { ways, known }, say); } catch (e) { say(`The roads are saved, but not what the map says about them (${e.message}). To try again: npm run road-facts -- ${folder}`); }
}

/** A scene's roads from the map's ways. */
export function roadsOf(ways, scene, p, { known = [], seen, along, held, middle, surveyed } = {}) {
  const h = Math.round(scene.reach * 1.05) * 2, areas = (list) => (list ?? []).map((f) => { const r = pairs(f); return [boxOf(r), r]; }), within = (list, q) => list.some(([b, r]) => q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3] && inside(q, r));
  const water = areas(scene.water), land = scene.inland ? [] : areas(scene.land), islands = areas(scene.islands), built = areas([...scene.buildings.map((b) => b.slice(2)), ...(scene.parts ?? []).map((b) => b.slice(10))]), ground = groundFrom(scene.hills), shown = groundFrom(scene.hills, true);
  const wet = ([x, y]) => { const q = [x * 2, y * 2]; return !within(islands, q) && (within(water, q) || (land.length > 0 && !within(land, q))); };
  const measured = seen && Object.assign((x, y, expected) => (Math.max(Math.abs(x), Math.abs(y)) * 2 > h ? undefined : seen(x, y, expected)), { sure: seen.sure, doubt: seen.doubt, every: seen.every });
  const solved = levels(ways, { to: (q) => p.to(q).map((v) => v / 2), ground: ([x, y]) => ground([x * 2, y * 2]), shown: ([x, y]) => shown([x * 2, y * 2]), built: ([x, y]) => within(built, [x * 2, y * 2]), wet, known, told: along, seen: measured, surveyed });
  middle?.(solved.V);
  return { ...layOut(solved, { wet, h, clip: clipLine, simplify, held }), counts: solved.counts };
}
/** Looks up the height of some raised roads at a point, picking the closest to what was expected where there are several. */
export function heightsOf(decks) {
  const squares = new Map(), size = 60;
  for (const [w, ...f] of decks) if (w >= 2) for (let i = 0; i + 5 < f.length; i += 3) { const s = f.slice(i, i + 6); for (let x = Math.floor((Math.min(s[0], s[3]) - 8) / size); x <= Math.floor((Math.max(s[0], s[3]) + 8) / size); x++) for (let y = Math.floor((Math.min(s[1], s[4]) - 8) / size); y <= Math.floor((Math.max(s[1], s[4]) + 8) / size); y++) { const k = `${x},${y}`; squares.has(k) ? squares.get(k).push(s) : squares.set(k, [s]); } }
  return (east, north, expected) => {
    const x = east * 2, y = north * 2;
    let best = null;
    for (const [ax, ay, az, bx, by, bz] of squares.get(`${Math.floor(x / size)},${Math.floor(y / size)}`) ?? []) {
      const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), up = (az + (bz - az) * t) / 2;
      if (Math.hypot(ax + dx * t - x, ay + dy * t - y) < 6 && (best === null || Math.abs(up - expected) < Math.abs(best - expected))) best = up;
    }
    return best;
  };
}

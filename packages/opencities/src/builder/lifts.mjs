// Where the real aerial lifts of a place run: cable cars and gondolas. `npm run new` runs this, and `npm run lifts` reads them again. It writes only lifts.json, so nothing else about a place changes.
// The lines, their supports and how many people a cabin holds are OpenStreetMap's. Chairlifts and ski tows are left out, because nobody has drawn them yet.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groundOf } from "../engine/hills.ts";
import { inside, METERS, project } from "./geo.mjs";
import { overpass, RECENT } from "./net.mjs";

/**
 * What the map doesn't say about a line, by its way. `shuttle` is how many cabins on each rope go back and forth, and 0 means that they go around, `group` of them in a row. `up` is how high the rope is over the ground at each support, null where nobody says. A line that is null is left out.
 */
export const KNOWN = {
  // The models of the Sugarloaf cable car, by site/scripts/art/rio.mjs, already have its ropes and cabins.
  29189291: null, 29189293: null,
  // One rope around a triangle in Lisbon's zoo, which can't be drawn as a line there and back.
  40706144: null,
  // https://en.wikipedia.org/wiki/Roosevelt_Island_Tramway gives the tallest tower, at York Avenue, as 76 m. The other two are estimated.
  22886820: { paint: "#b3322c", up: [null, 60, 74, 50, null] },
  // https://en.wikipedia.org/wiki/Portland_Aerial_Tram : a tower of 60 m, and an upper station 42.7 m above the ground.
  180623086: { paint: "#c8ced2", up: [null, 58, 42] },
  // https://en.wikipedia.org/wiki/Singapore_Cable_Car gives the rope above the sea at each support, and the color of the cabins.
  28755868: { holds: 8, paint: "#2c2f33", above: [47, 88, 69, 80, 93] },
  364599223: { holds: 8, speed: 4 },
  // https://en.wikipedia.org/wiki/Port_Vell_Aerial_Tramway : towers of 107 and 86 m, at 3 m/s. How high the rope is on the taller one is estimated.
  935146158: { speed: 3, paint: "#b3322c", up: [null, 78, null] },
  // https://en.wikipedia.org/wiki/Grenoble-Bastille_cable_car : round cabins for six that go around in groups of five.
  342018458: { shuttle: 0, holds: 6, group: 5, paint: "#c9d3d8" },
  // https://www.remontees-mecaniques.net/bdd/reportage-15.html : groups of small cabins for six.
  225935724: { shuttle: 0, holds: 6, group: 4 },
  // https://en.wikipedia.org/wiki/Table_Mountain_Aerial_Cableway
  913810869: { holds: 65, speed: 10 },
  // The map has only a guess for the height of its lower station.
  61855801: { up: [null, null, null, 14] },
  // https://en.wikipedia.org/wiki/Ocean_Park_Hong_Kong
  949698608: { holds: 6 },
  // https://en.wikipedia.org/wiki/Santorini_Cable_Car : six cabins of six people in a row on each rope.
  627462333: { shuttle: 6, holds: 6 },
  // The red that these cabins had before this file.
  90045540: { paint: "#c44532" }, 1352261427: { paint: "#c44532" }, 1290509258: { paint: "#c44532" },
};
export const ASKED = ['way["aerialway"~"^(gondola|cable_car|mixed_lift)$"]', 'node["aerialway"]'];
/** A line shorter than this is a lift between two floors, not one to look at. Two lines closer than this are the two ropes of one. Both in meters. */
const LEAST = 120, SAME = 25;
/** A station this far past the edge of the map still counts, so that a line isn't cut just before its end. */
const PAST = 40;
/** A tower closer to a station than this stands in its hall. In meters. */
const HALL = 10;
/** A station house up to this high is too low for the cabins, so the station gets a hall over it. In meters. */
const LOW = 9;
/** A small cable car with this many supports is really a gondola, whatever the map calls it. */
const ROUND = { holds: 12, supports: 6 };
const { hypot, max, min, abs, round } = Math;

/** The lifts as `lifts.json` lists them. `held` tells how high a building at a spot is, or gives 0. `ground` is the height of the ground above the map's zero. */
export function liftsFrom(elements, { center, reach }, held = () => 0, ground = () => 0) {
  const { exact, from } = project(center), flat = (p) => exact(p).map((v) => v / 2), key = (p) => `${p.lat.toFixed(7)},${p.lon.toFixed(7)}`;
  const marks = new Map(elements.filter((e) => e.type === "node").map((e) => [key(e), e.tags ?? {}])), out = [];
  for (const way of elements) {
    const t = way.tags ?? {}; if (way.type !== "way" || !way.geometry || KNOWN[way.id] === null || /^(disused|abandoned|construction)$/.test(t["aerialway:status"] ?? "") || t.disused === "yes" || t.abandoned === "yes") continue;
    const line = way.geometry.map((p) => { const [x, y] = flat(p), tag = marks.get(key(p)) ?? {}; return { x, y, kind: tag.aerialway, high: Number.parseFloat(tag.height) || 0, on: max(abs(x), abs(y)) < reach + PAST }; });
    // Supports are the towers and stations that the map marks, both ends, and every bend, because a rope can't turn without one.
    const marked = line.filter(({ kind }) => kind === "pylon").length > 0;
    let points = line.flatMap((p, i) => {
      const a = line[i - 1], b = line[i + 1], end = !a || !b, bend = !end && abs(Math.sin(Math.atan2(p.x - a.x, p.y - a.y) - Math.atan2(b.x - p.x, b.y - p.y))) > 0.06;
      if (!(end || /^(pylon|station)$/.test(p.kind ?? "") || (bend && !marked))) return [];
      return [{ ...p, station: p.kind === "pylon" ? 0 : p.kind === "station" || end ? 1 : 0 }];
    });
    // A rope that the map draws there and back in one line is a lift as far as its far end.
    const [start, end] = [line[0], line.at(-1)];
    if (hypot(start.x - end.x, start.y - end.y) < SAME) { const away = points.map((p) => hypot(p.x - start.x, p.y - start.y)), far = away.indexOf(max(...away)); points = points.slice(0, far + 1).map((p, i) => (i && i < far ? p : { ...p, station: 1 })); }
    const [first, last] = [points.findIndex((p) => p.on), points.findLastIndex((p) => p.on)];
    if (first < 0) continue;
    // What lies outside the map is left out. A line that leaves it ends at its last tower here.
    const cut = first > 0 || last < points.length - 1;
    // A tower right at a station is part of it.
    points = points.slice(first, last + 1).reduce((kept, p) => { const q = kept.at(-1); if (!q || hypot(p.x - q.x, p.y - q.y) > (p.station === q.station ? 4 : HALL)) return [...kept, p]; return p.station && !q.station ? [...kept.slice(0, -1), p] : kept; }, []);
    const long = points.reduce((s, p, i) => (i ? s + hypot(p.x - points[i - 1].x, p.y - points[i - 1].y) : 0), 0);
    if (points.length < 2 || long < LEAST) continue;
    const holds = Number.parseInt(t["aerialway:occupancy"], 10) || undefined, more = KNOWN[way.id] ?? {}, small = (holds ?? 99) <= ROUND.holds && points.length >= ROUND.supports;
    const shuttle = more.shuttle ?? (t.aerialway === "cable_car" && !small ? 1 : 0);
    if (shuttle && cut) continue;
    // The map often draws a line for each rope. They are one lift.
    const ends = [points[0], points.at(-1)], twin = out.find((o) => { const e = [o.points[0], o.points.at(-1)], d = (p, q) => hypot(p.x - q.x, p.y - q.y); return min(max(d(ends[0], e[0]), d(ends[1], e[1])), max(d(ends[0], e[1]), d(ends[1], e[0]))) < SAME; });
    if (twin) continue;
    const { shuttle: _, up = [], above = [], ...facts } = more, k = (i) => (i === points.length - 1 ? -1 : i);
    out.push({ id: way.id, name: t["name:en"] ?? t.name, ...(shuttle && { shuttle }), ...(holds && { holds }), ...facts, points: points.map((p, i) => {
      const roof = p.station ? held(p.x, p.y) : 0;
      return { ...p, up: up.at(k(i)) ?? (above.length ? max(6, above.at(k(i)) - ground(p.x, p.y)) : undefined) ?? (p.station ? (roof > LOW ? roof - 1 : 0) : p.high) };
    }) });
  }
  return out.sort((a, b) => a.id - b.id).map((l) => ({ ...l, points: l.points.map(({ x, y, station, up }) => { const { lat, lon } = from([x * 2, y * 2]); return [round(lat * 1e6) / 1e6, round(lon * 1e6) / 1e6, station, ...(up ? [round(up * 10) / 10] : [])]; }) }));
}

/** Writes `lifts.json`. `extract` is a downloaded map, which saves asking at all. */
export async function addLifts(folder, say, { extract, read } = {}) {
  const [place, scene] = ["place.json", "scene.json"].map((f) => JSON.parse(readFileSync(join(folder, f), "utf8"))), file = join(folder, "lifts.json"), [lat, lon] = place.center;
  const dLat = (place.reach * 1.05) / METERS, dLon = dLat / Math.cos((lat * Math.PI) / 180), edges = [lat - dLat, lon - dLon, lat + dLat, lon + dLon], box = `(${edges.map((n) => n.toFixed(5)).join(",")});`;
  const found = read ? await read(edges) : extract ? (await import("./extract.mjs")).readExtract(extract, [ASKED], edges)[0] : await overpass(`[out:json][timeout:180];(${ASKED.map((q) => q + box).join("")});out geom;`, { maxAge: RECENT });
  // A station inside a building needs no hall of its own, and its rope comes out just under the roof.
  const on = (ring, x, y) => ring.length > 5 && abs(ring[0] / 2 - x) < 300 && abs(ring[1] / 2 - y) < 300 && inside([x, y], Array.from({ length: ring.length / 2 }, (_, i) => [ring[i * 2] / 2, ring[i * 2 + 1] / 2]));
  const held = (x, y) => max(0, ...scene.buildings.filter(([, , ...ring]) => on(ring, x, y)).map((b) => b[1] / 2), ...(scene.parts ?? []).filter((p) => on(p.slice(10), x, y)).map((p) => p[0] / 2));
  const under = groundOf(scene.hills), groundAt = (x, y) => under(x, -y);
  const lifts = liftsFrom(found, { center: place.center, reach: place.reach }, held, groundAt);
  if (!lifts.length) { if (existsSync(file)) rmSync(file); return say(`Aerial lifts: the map has none in ${place.name}.`); }
  writeFileSync(file, `{"source":"OpenStreetMap contributors","license":"ODbL","read":"${new Date().toISOString().slice(0, 10)}","lifts":[\n${lifts.map((l) => JSON.stringify(l)).join(",\n")}\n]}\n`);
  say(`Aerial lifts: ${lifts.length} in ${place.name}.`);
}

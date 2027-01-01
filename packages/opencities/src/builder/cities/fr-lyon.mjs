import { franceBridges, franceGround, franceTrees, LIDAR } from "../france.mjs";
import { METERS } from "../geo.mjs";
import { getJson } from "../net.mjs";
import { shapeOf } from "../plants.mjs";
import { isUndrawn } from "../undrawn.mjs";

/** Usual colors of barges, because no source records them. */
const HULLS = ["#474c50", "#5a4a3e", "#3f5260", "#d9d6cc", "#6b3f38", "#566256"];
/** The most trees this map draws, and the room in it for those that only OpenStreetMap has. The builder cuts what is over from the edge inwards, so the corners stay bare if the two lists alone fill it. */
const TREES = 150000, MAPPED = 20000;
const WFS = "https://data.grandlyon.com/geoserver/metropole-de-lyon/ows";

/** Whether the city's answer holds every tree it counted, so a list that was cut off is asked for again and never kept. */
export const whole = (bytes) => { const { features, numberMatched } = JSON.parse(bytes.toString("utf8")); return features.length === numberMatched; };

/** The trees of the city's own list that still stand. It also holds empty spots (0) and stumps (1), and a height of 0 means that nobody measured it. */
export const standing = (features) => features.filter((f) => f.geometry && f.properties.codegenre === 2).map(({ geometry: { coordinates: [lon, lat] }, properties: { essence, hauteurtotale_m: m } }) => ({ lon, lat, tall: m > 1 && m <= 45 ? Math.max(3, m) : 6, shape: shapeOf(essence ?? "") }));

/** The trees of a laser scan that no list has, the ones near the middle of the box first and then the tallest, `room` at most. A plane tree's crown is wide, so nothing within 12 m of a listed one counts, and 5 m of any other. */
export function others(found, listed, [s, w, n, e], room) {
  const kx = METERS * Math.cos((((s + n) / 2) * Math.PI) / 180), WIDE = 12, plane = shapeOf("Platanus"), grid = new Map(), cell = (t) => [Math.floor((t.lon * kx) / WIDE), Math.floor((t.lat * METERS) / WIDE)];
  for (const t of listed) { const k = cell(t).join(); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); }
  const free = (t) => { const [x, y] = cell(t); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of grid.get(`${x + i},${y + j}`) ?? []) if (Math.hypot((o.lon - t.lon) * kx, (o.lat - t.lat) * METERS) < (o.shape === plane ? WIDE : 5)) return false; return true; };
  const rank = (t) => (Math.hypot((t.lon - (w + e) / 2) * kx, (t.lat - (s + n) / 2) * METERS) < 1500 ? 100 : 0) + t.tall;
  return found.filter(free).sort((a, b) => rank(b) - rank(a)).slice(0, Math.max(0, room)).map((t) => ({ ...t, shape: shapeOf("") }));
}

/** The buildings that are on the map twice: they share three quarters of their ground or more with others that lie in them, or have no name and stand inside a larger one that has the same height in the national map. A tower on a low hall is neither, and a shop with a name inside a mall stays. Of two that are the same, the one with a Wikidata entry stays, then the one with a name, then the smaller one, because the larger is often the same house with its courtyard filled in. A relation that only groups buildings always goes, because they are on the map themselves. */
export function twice(buildings) {
  const SIDE = 2, MOST = 0.75, { lat: lat0, lon: lon0 } = buildings.flatMap((b) => linesOf(b)[0]?.[0] ?? [])[0] ?? {}, kx = METERS * Math.cos((lat0 * Math.PI) / 180), at = new Map(), gone = new Set([...buildings.keys()].filter((n) => /^(building|site)$/.test(buildings[n].tags.type)));
  const rank = ({ tags: t }) => (t.wikidata ? 2 : t.name ? 1 : 0);
  const spots = buildings.map((b, n) => {
    if (gone.has(n) || isUndrawn(b.tags)) return [];
    // Every wall that a row of spots crosses turns it from outside to inside or back, so courtyards stay open.
    const list = [], walls = linesOf(b).flatMap((l) => l.slice(1).map((q, i) => [l[i], q].map(({ lat, lon }) => [((lon - lon0) * kx) / SIDE, ((lat - lat0) * METERS) / SIDE]))), ys = walls.flat().map((q) => q[1]), end = ys.reduce((a, v) => Math.max(a, v), -Infinity);
    for (let y = Math.ceil(ys.reduce((a, v) => Math.min(a, v), Infinity)); y <= end; y++) {
      const xs = walls.filter(([p, q]) => p[1] <= y !== q[1] <= y).map(([p, q]) => p[0] + ((y - p[1]) * (q[0] - p[0])) / (q[1] - p[1])).sort((a, c) => a - c);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i]); x < xs[i + 1]; x++) { const k = y * 1e5 + x; list.push(k); if (at.has(k)) at.get(k).push(n); else at.set(k, [n]); }
    }
    return list;
  });
  // Under 20 m² there are too few spots to tell.
  const order = [...buildings.keys()].filter((n) => spots[n].length >= 5).sort((a, c) => rank(buildings[a]) - rank(buildings[c]) || spots[c].length - spots[a].length);
  for (const n of order) {
    const size = spots[n].length, shared = new Map(), up = buildings[n].official?.eaves;
    for (const k of spots[n]) for (const o of at.get(k)) if (o !== n && !gone.has(o)) shared.set(o, (shared.get(o) ?? 0) + 1);
    const same = [...shared].reduce((sum, [o, m]) => sum + (m >= spots[o].length * MOST ? m : 0), 0) >= size * MOST;
    if (same || (!rank(buildings[n]) && [...shared].some(([o, m]) => m >= size * MOST && up !== undefined && buildings[o].official?.eaves === up))) gone.add(n);
  }
  return [...gone].map((n) => buildings[n]);
}
const linesOf = (b) => (b.geometry ? [b.geometry] : (b.members ?? []).filter((m) => m.type === "way" && /^(outer|inner)$/.test(m.role) && m.geometry).map((m) => m.geometry)).map((l) => l.filter(Boolean));

const BOX = [45.69, 4.75, 45.82, 4.93];

export default {
  // Lyon. Fourvière and the Croix-Rousse rise about 130 m and 90 m over the Saône and the Rhône, and the laser scan has their bare ground and the road of every bridge. A height every 16 m keeps the quays as high as the ends of the bridges, and both rivers are leveled.
  box: BOX, ground: franceGround, groundSource: LIDAR, bridges: franceBridges, whole: true, calm: true, step: 16, rails: true, mostTrees: TREES,
  // The hills make the engine paint the ground as one picture, so the middle needs a sharper photo.
  closerPhoto: [3072, 1536],
  // The lanes of the old town are cobbled on the map, and the walking streets of the Presqu'île have slabs.
  paved: true,
  trees: {
    // The laser scan has every tree of the parks, the slopes and the gardens, so none are made up.
    every: true,
    source: { name: "Métropole de Lyon, Arbres d'alignement", license: "Licence Ouverte 2.0", url: "https://data.grandlyon.com/portail/fr/jeux-de-donnees/arbres-alignement-metropole-lyon/info", used: "Positions, heights and species of the city's own trees. Trees in parks, private gardens and on the slopes come from IGN's LiDAR HD (Licence Ouverte 2.0)" },
    // "npm run tree-shapes" asks without a box, and only needs the trees whose species the city knows.
    async read(box) {
      const [s, w, n, e] = box ?? BOX;
      const { features } = await getJson(`${WFS}?${new URLSearchParams({ SERVICE: "WFS", VERSION: "2.0.0", REQUEST: "GetFeature", TYPENAME: "metropole-de-lyon:abr_arbres_alignement.abrarbre", OUTPUTFORMAT: "application/json", SRSNAME: "EPSG:4326", PROPERTYNAME: "essence,hauteurtotale_m,codegenre,the_geom", BBOX: `${s},${w},${n},${e},urn:ogc:def:crs:EPSG::4326` })}`, { whole });
      const listed = standing(features);
      return !box ? listed : [...listed, ...others(await franceTrees([s, w, n, e]), listed, [s, w, n, e], TREES - MAPPED - listed.length)];
    },
  },
  houseRoofs(buildings) {
    for (const b of twice(buildings)) b.tags.building = "no";
    for (const { id, tags, official: o } of buildings) {
      // Lyon lies south of the line where roofs turn from slate to clay, and its hollow tiles are redder than Bordeaux's.
      for (const k of ["roof", "likely"]) if (o?.[k] === "canal") o[k] = "terracotta";
      // The seats of the Odeon and the walls of an old temple are in the scan's bare ground already, so their blocks would stand on top of themselves.
      if (tags.building === "tier" || tags.surface === "grass" || (tags.ruins === "yes" && Number(tags.layer) < 0)) { tags.building = "no"; continue; }
      // The barges along both rivers count as buildings on the map, and would get plaster walls and a clay roof.
      if (/^(boat|houseboat|ship)$/.test(tags.building)) { tags["building:colour"] ??= HULLS[id % HULLS.length]; tags["roof:colour"] ??= "#8f9290"; tags["roof:shape"] ??= "flat"; }
    }
  },
};

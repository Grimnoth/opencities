import { above, canada, HRDEM } from "../canada.mjs";
import { METERS } from "../geo.mjs";
import { remeasured, trusted, withoutTrees } from "../lidarbc.mjs";
import { CONE, ROUND } from "../../engine/tree-shapes.mjs";

// London, Ontario. The national mosaic uses Ontario's survey of May 2017 here, before the trees had all their leaves. Ontario's survey of 2025 ends just east and north of the city.
// `moved` was measured on the walls of 5,256 buildings spread over the map. By neighborhood it runs from 0.5 to 0.1 m west and from 0.25 to 0.75 m north.
const BOX = [42.9, -81.38, 43.08, -81.12], MOVED = [-0.17, 0.67], scan = canada({ moved: MOVED });
const roll = (n) => { const x = Math.sin((n % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };

/**
 * Towers finished after the scan, by map id, with their heights in meters: Centro South and 131 King Street from the Skyscraper Center, Azure's top floor from its rezoning application and SOHOSQ from its elevation drawings, both as SkyscraperPage credits them.
 * Heights that SkyscraperPage measured in Google Earth are left out on purpose. SOURCES.md has every page.
 */
const NEWER = new Map([[140559754, 135.3], [1320094891, 103.6], [702443255, 96.3], [1559195498, 83.2]]);
/**
 * Buildings to which the map gives far more floors than stand there. Two scans of 2017, the national one and Ontario's own at half a meter, both show a finished flat roof over the whole outline, such as 14 m where the map says 23 floors.
 * The builder would take them for towers newer than the scan, so their floors are left out and the scan's height counts.
 */
const MISCOUNTED = new Set([140559679, 122068701, 122068706, 144650431, 144650433, 144650439, 133298498, 142436452, 142436453, 142570793, 142570797, 129805078, 129805090, 118770507, 138202047, 150033723]);
/** Takes the map's word about their floors and height away from those buildings. */
export function recounted(buildings, ids = MISCOUNTED) {
  for (const b of buildings) if (ids.has(b.id)) { delete b.tags["building:levels"]; delete b.tags.height; }
}
const cornersOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean);
/** Gives those towers and their sections the listed height. A lower section keeps its share of the floors. */
export function newer(buildings, drawn, heights = NEWER, fitted = []) {
  for (const b of buildings) {
    const tall = heights.get(b.id);
    if (!tall) continue;
    const ring = cornersOf(b), inside = ({ lat, lon }) => ring.reduce((c, p, i) => { const q = ring[(i || ring.length) - 1]; return p.lat > lat !== q.lat > lat && lon < ((q.lon - p.lon) * (lat - p.lat)) / (q.lat - p.lat) + p.lon ? !c : c; }, false);
    const own = drawn.filter((p) => { const r = cornersOf(p); return r.length && inside({ lat: r.reduce((n, c) => n + c.lat, 0) / r.length, lon: r.reduce((n, c) => n + c.lon, 0) / r.length }); });
    const floors = Math.max(0, ...own.map((p) => parseFloat(p.tags["building:levels"]) || 0));
    b.tags.height = String(tall);
    delete b.official;
    // Where the scan saw a crane or a half-built floor.
    for (const p of fitted) if (Math.floor(p.id / 100) === b.id && parseFloat(p.tags.height) > tall) p.tags.height = String(tall);
    if (floors) for (const p of own) if (parseFloat(p.tags["building:levels"]) > 0) p.tags.height = ((parseFloat(p.tags["building:levels"]) / floors) * tall).toFixed(1);
  }
}

/** Trees hang over the houses. */
async function roofs(buildings, box, options) {
  const { center, drawn = [] } = options, grid = { ...(await above(center, Math.ceil(((box[2] - box[0]) * METERS) / 2) + 40, MOVED)), center };
  recounted(buildings);
  remeasured(drawn, grid);
  const back = trusted(buildings, grid), fitted = await scan.roofs(buildings, box, options);
  back(fitted.sections);
  newer(buildings, drawn, NEWER, fitted.sections);
  return { ...fitted, sections: withoutTrees(fitted.sections, buildings, grid) };
}

export default {
  box: BOX, mostTrees: 60000, ground: scan.ground, whole: true, step: 16, hilly: true, joins: true, roofs,
  source: { ...HRDEM, used: "Bare ground, and heights and shapes of roofs, from the survey of May 2017" },
  trees: { source: { ...HRDEM, used: "Positions and heights of trees" }, read: async (box) => (await scan.trees({ most: 60000 })(box)).map((t, k) => ({ ...t, shape: roll(k * 7 + 3) < 0.12 ? CONE : ROUND })), every: true },
};

import { above, canada, HRDEM } from "../canada.mjs";
import { METERS, project, tidy } from "../geo.mjs";
import { remeasured, trusted, withoutTrees } from "../lidarbc.mjs";
import { cells } from "../measure.mjs";
import { EMPTY, roughness } from "../scotland.mjs";
import { CONE, ROUND } from "../../engine/tree-shapes.mjs";

// Kitchener and Waterloo, Ontario, two cities on one map. The national mosaic uses Ontario's survey of 2018 here. Its survey of 2025 only reaches the farms and new streets along the west and northwest edge.
// `moved` was measured on 28,656 walls spread over the map. By neighborhood it runs from 0.4 to 0.6 m west and from 0.8 to 1 m north.
const BOX = [43.38, -80.62, 43.54, -80.41], MOVED = [-0.53, 0.89], scan = canada({ moved: MOVED });
const roll = (n) => { const x = Math.sin((n % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };

/**
 * Towers finished after the scan, by map id, with their heights in meters: TEK Tower from the Skyscraper Center and the taller of the Union Towers from UrbanToronto. SOURCES.md has every page.
 * Hespeler House and Elora House have as many floors as Fergus House beside them, so they take the height that the scan has for it.
 * The other new towers have no published height that may be used, so they are drawn from their floors.
 */
const NEWER = new Map([[1533139139, 144.5], [1160751386, 93.6], [760268547, 65], [1061535234, 65]]);
/** A mast or hoist on the roof of Kings Tower, and the edge of the tower beside The Cooperage's shops, which came out as blocks of 33 and 41 m. */
const FALSE_TOPS = new Set([67691620, 301721571]);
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

/** Trees hang over the sheds and houses, and the scan then sees the crown and not the roof. Where a small building without a name stands too tall for its size under something as rough as leaves, or is far too small to be so tall, it gets one floor as a shed and two as a house. Returns the ids. */
export function underTrees(buildings, { up, n, half, center }) {
  const { to } = project(center), found = new Set();
  for (const b of buildings) {
    const t = b.tags ?? {}, tall = parseFloat(t.height) || (b.official ? b.official.eaves + b.official.rise : 0);
    if (!(tall > 5) || t.name || t.amenity || t["building:levels"] || !/^(yes|house|detached|semidetached_house|residential|shed|garage|garages|hut|roof|carport|cabin)$/.test(t.building)) continue;
    const ring = tidy(cornersOf(b).map(to)), rough = [];
    if (ring) cells(ring, half, n, (k) => { if (up[k] !== EMPTY) rough.push(roughness(up, n, k)); });
    const shed = rough.length < 60;
    if (!rough.length || rough.length >= 300 || tall <= (shed ? 5 : 10.5) || rough.sort((x, y) => x - y)[rough.length >> 1] < (rough.length < 35 ? 0 : shed ? 2 : 3.5)) continue;
    found.add(b.id);
    delete b.official; delete t.height;
    t["building:levels"] = shed ? "1" : "2";
  }
  return found;
}

/** Trees hang over the houses. */
async function roofs(buildings, box, options) {
  const { center, drawn = [] } = options, grid = { ...(await above(center, Math.ceil(((box[2] - box[0]) * METERS) / 2) + 40, MOVED)), center };
  remeasured(drawn, grid);
  // The flats behind Victoria School are clad in metal, which the builder takes for a windowless shed below 30 m.
  for (const p of drawn) if (p.id === 995768935) { delete p.tags["building:material"]; p.tags["building:colour"] = "#9aa3aa"; }
  const back = trusted(buildings, grid), fitted = await scan.roofs(buildings, box, options);
  back(fitted.sections);
  const hidden = underTrees(buildings, grid);
  options.say?.(`${hidden.size} small buildings stand under trees, so they get a usual height`);
  fitted.sections = fitted.sections.filter((s) => { const id = Math.floor(s.id / 100); return !hidden.has(id) && !FALSE_TOPS.has(id); });
  newer(buildings, drawn, NEWER, fitted.sections);
  return { ...fitted, sections: withoutTrees(fitted.sections, buildings, grid) };
}

/** The scan's tree list has the clock tower in Victoria Park and both towers of St. Mary's church as trees. */
const TOWERS = [[43.44851, -80.49386], [43.452337, -80.490673], [43.452422, -80.490591]], isTower = (t) => TOWERS.some(([lat, lon]) => Math.hypot((t.lat - lat) * METERS, (t.lon - lon) * METERS * Math.cos((lat * Math.PI) / 180)) < 5);

export default {
  box: BOX, mostTrees: 60000, ground: scan.ground, whole: true, step: 16, hilly: true, joins: true, roofs,
  source: { ...HRDEM, used: "Bare ground, and heights and shapes of roofs, from the surveys of 2018 and, along the west edge, 2025" },
  trees: { source: { ...HRDEM, used: "Positions and heights of trees" }, read: async (box) => (await scan.trees({ most: 60000 })(box)).filter((t) => !isTower(t)).map((t, k) => ({ ...t, shape: roll(k * 7 + 3) < 0.12 ? CONE : ROUND })), every: true },
};

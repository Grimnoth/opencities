// Melbourne's buildings, trees and aerial photo from the City of Melbourne's open data (CC BY 4.0). They cover the council's own area: the center, Docklands, Southbank, Carlton, Parkville, East Melbourne and the parks along the Yarra.
// Each building is a stack of footprints, such as a podium, a tower and its setbacks, with the lowest and highest point of each above the sea. So every step of a tower is real.
import sharp from "sharp";
import { australiaGround } from "./australia.mjs";
import { area, METERS, project, tidy } from "./geo.mjs";
import { getBytes } from "./net.mjs";
import { shapeOf } from "./plants.mjs";

const PORTAL = "https://data.melbourne.vic.gov.au/api/explore/v2.1/catalog/datasets", PAGE = "https://data.melbourne.vic.gov.au/explore/dataset";
const CITY = { license: "CC BY 4.0" };
export const FOOTPRINTS = { name: "City of Melbourne, 2023 Building Footprints, edited by OpenCities", ...CITY, url: `${PAGE}/2023-building-footprints/information/`, used: "Heights, steps and kinds of roofs of buildings in the council's area" };
export const TREES = { name: "City of Melbourne, Trees with species and dimensions (Urban Forest), edited by OpenCities", ...CITY, url: `${PAGE}/trees-with-species-and-dimensions-urban-forest/information/`, used: "Positions and species of the trees that the city looks after. Their heights are worked out from the trunk's width and age" };
export const CANOPIES = { name: "City of Melbourne, Tree Canopies 2021 (Urban Forest), edited by OpenCities", ...CITY, url: `${PAGE}/tree-canopies-2021-urban-forest/information/`, used: "Where other trees stand in the council's area" };

const whole = (b) => b.length > 100 && /[\]}]\s*$/.test(b.subarray(-20).toString());

/** One of the city's footprints: its lowest and highest point above the sea, the foot of its building, its kind of roof, and its rings as [longitude, latitude] corners, the outer one first. */
export function piecesOf({ properties: p, geometry: g }) {
  const top = p?.footprint_max_elevation, base = p?.footprint_min_elevation, foot = p?.structure_min_elevation;
  // Bridges, jetties and tram stops are in the same list.
  if (p?.footprint_type !== "Structure" || !g || !(top > base) || !Number.isFinite(foot)) return [];
  return (g.type === "Polygon" ? [g.coordinates] : g.coordinates).map((rings) => ({ own: p.structure_id, top, base, foot, roof: p.roof_type, rings: rings.map((r) => r.slice(0, -1)) }));
}

/** Calls `on` for each square meter of a map `half` meters to each side whose middle lies inside the rings, given in half meters. */
function fill(rings, half, on) {
  const n = half * 2, edges = rings.flatMap((r) => r.map((a, i) => [a, r[(i + 1) % r.length]])), ys = rings[0].map((p) => p[1] / 2);
  for (let r = Math.max(0, Math.floor(half - Math.max(...ys))); r <= Math.min(n - 1, Math.ceil(half - Math.min(...ys))); r++) {
    const y = (half - r - 0.5) * 2, cross = [];
    for (const [[x0, y0], [x1, y1]] of edges) if (y0 > y !== y1 > y) cross.push((x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)) / 2);
    cross.sort((a, b) => a - b);
    for (let k = 0; k + 1 < cross.length; k += 2) for (let c = Math.max(0, Math.ceil(cross[k] + half - 0.5)); c <= Math.min(n - 1, Math.floor(cross[k + 1] + half - 0.5)); c++) on(r * n + c);
  }
}

const ROOF = { Hip: "hipped", Gable: "gabled", Pyramid: "pyramidal" };
/** Businesses that the map draws as a building of their own inside a tower: the data center in the Rialto Towers. */
const WITHIN = new Set([474646359]);
/** The South Wharf car park, which the map gives the floors of the hotel above it. */
const SHARED = new Set([810212107]);
/** Walls and roofs of buildings that brick would not suit, by their number on the map. The colors are estimated from open photos. */
const PAINT = {
  // Federation Square.
  ...Object.fromEntries([22963243, 22963268, 22963353, 46330906, 46330935, 406695495, 420153509, 778486279, 778551496, 800163541, 1290599791].map((id) => [id, ["#b0a596", "#a9abab"]])),
  // Hamer Hall, the HWT Tower, Quay West Suites, Southgate and NGV International with its two small neighbors.
  22664488: ["#b9a98c", "#a7a5a0"], 27165313: ["#c3b7a4", "#a7a5a0"], 272740130: ["#cfc3ae", "#a7a5a0"], 33841005: ["#c9bda8", "#a7a5a0"], 1245720294: ["#6f7378", "#8d9194"], 518551116: ["#6f7378", "#8d9194"], 518551120: ["#6f7378", "#8d9194"],
  // Eureka Tower: blue glass, with its highest ten floors gold.
  13307317: ["#6f8fae", "#8b9196", { from: 262, wall: "#c9a24a" }],
};
/** The two tall masts of Collins Street, which the footprints leave out: where they stand, how wide they are and their top above the sea, all measured in the city's Digital Surface Model of 2018. */
const MASTS = { 66210449: { at: [-37.813842, 144.969513], wide: 4.6, top: 289.3 }, 140834631: { at: [-37.814922, 144.970659], wide: 5.6, top: 261.9 } };
const OLD = /^(church|cathedral|chapel|basilica)$/;
/** What the city measured of each building on the map. One level gives a building its height, and several become sections, so a tower keeps its podium and setbacks. `ground` gives the bare ground's height above the sea. */
export function fitPieces(buildings, pieces, { center, half, ground = () => null, drawn = [], say = () => {} }) {
  const p = project(center), n = half * 2, line = (g) => tidy((g ?? []).filter(Boolean).map(p.to));
  const outer = (b) => (b.geometry ? [b.geometry] : (b.members ?? []).filter((m) => m.role === "outer").map((m) => m.geometry)).map(line).filter(Boolean).sort((a, b) => area(b) - area(a))[0];
  const yards = (b) => (b.members ?? []).filter((m) => m.role === "inner").map((m) => line(m.geometry)).filter(Boolean);
  for (const b of buildings) { const [wall, roof] = PAINT[b.id] ?? []; if (wall) b.tags = { ...b.tags, "building:colour": wall, "roof:colour": roof }; }
  for (const b of buildings) if (WITHIN.has(b.id)) b.tags = { ...b.tags, building: "no" };
  // Which piece is on top of each square meter, and which building of the map stands there. 0 is none.
  const above = new Uint32Array(n * n), mine = new Uint32Array(n * n), all = pieces.map((q) => ({ ...q, rings: q.rings.map((r) => tidy(r.map(([lon, lat]) => p.to({ lat, lon })))).filter(Boolean) })).filter((q) => q.rings.length).sort((a, b) => a.top - b.top);
  all.forEach((q, i) => { q.n = i; fill(q.rings, half, (k) => { above[k] = i + 1; }); });
  const known = buildings.filter((b) => b.tags?.building !== "no").map((b) => ({ b, ring: outer(b) }));
  // The largest first, so a small building inside a large outline stays on top.
  const order = known.map((q, i) => [i, q.ring ? area(q.ring) : 0]).sort((a, b) => b[1] - a[1]);
  for (const [i] of order) if (known[i].ring) fill([known[i].ring, ...yards(known[i].b)], half, (k) => { mine[k] = i + 1; });
  // Every piece belongs to the building that holds most of it.
  const owned = new Map();
  all.forEach((q) => {
    const seen = new Map();
    q.size = 0;
    fill(q.rings, half, (k) => { q.size++; if (mine[k]) seen.set(mine[k], (seen.get(mine[k]) ?? 0) + 1); });
    const [to, much] = [...seen].sort((a, b) => b[1] - a[1])[0] ?? [];
    if (much >= q.size * 0.6) { q.within = to - 1; (owned.get(to - 1) ?? owned.set(to - 1, []).get(to - 1)).push(q); }
  });
  const spots = drawn.map((e) => [e, outer(e)]).filter(([, r]) => r).map(([e, r]) => [e, r.reduce((s, q) => [s[0] + q[0] / r.length, s[1] + q[1] / r.length], [0, 0])]).filter(([, [x, y]]) => Math.max(Math.abs(x), Math.abs(y)) < half * 2).map(([e, [x, y]]) => [e, mine[Math.floor(half - y / 2) * n + Math.floor(x / 2 + half)] - 1]);
  const partsOf = Map.groupBy(spots, ([, i]) => i), sections = [], differ = [];
  let added = 0, id = 7e12;
  known.forEach(({ b, ring }, i) => {
    if (!ring) return;
    const t = (b.tags ??= {}), seen = new Map();
    let cells = 0, met = 0;
    fill([ring, ...yards(b)], half, (k) => { if (mine[k] !== i + 1) return; cells++; if (above[k]) { met++; seen.set(above[k] - 1, (seen.get(above[k] - 1) ?? 0) + 1); } });
    if (cells < 6 || met < cells * 0.5) return;
    const list = [...seen].map(([k, size]) => ({ q: all[k], size })).sort((a, c) => c.q.top - a.q.top);
    const foot = list.reduce((s, { q, size }) => s + q.foot * size, 0) / met, levels = [...ring.filter((_, k) => k % Math.ceil(ring.length / 24) === 0)].map((q) => { const { lat, lon } = p.from(q); return ground(lat, lon); }).filter((v) => v !== null);
    const mean = levels.length ? levels.reduce((s, v) => s + v, 0) / levels.length : foot;
    // Under some towers the ground was a pit when it was measured, and a small house on a slope can stand lower than the ground around it.
    const peak = Math.max(...list.map(({ q }) => q.top)), zero = Math.abs(mean - foot) > 6 || peak - mean < (peak - foot) * 0.6 ? foot : mean;
    // The edge of the tower next door can lie inside the map's outline, so a piece counts only where a good part of it does.
    const up = (q) => Math.max(2, q.top - zero), high = list.filter(({ q, size }) => size >= Math.max(4, met * 0.004) && (size >= q.size * 0.3 || size >= met * 0.3)), most = up((high[0] ?? list[0]).q), main = [...list].sort((a, c) => c.size - a.size)[0];
    const floors = SHARED.has(b.id) ? NaN : parseFloat(t["building:levels"]), told = parseFloat(t.height), said = told > floors * 9 && told > 20 ? NaN : told;
    // A building finished after the survey stands on what was there before.
    if (Math.max(said || 0, (floors || 0) * 3) * 0.6 > most) { differ.push([Math.max(said || 0, floors * 3 || 0) - most, `${b.type[0]}${b.id} ${t.name ?? ""} (map ${said || `${floors} floors`}, city ${most.toFixed(1)} m)`]); return; }
    if (said > 0 && Math.abs(said - most) > Math.max(10, most * 0.25)) differ.push([Math.abs(said - most), `${b.type[0]}${b.id} ${t.name ?? ""} (map ${said} m, city ${most.toFixed(1)} m)`]);
    added++;
    const own = (owned.get(i) ?? []).filter((q) => seen.has(q.n) || q.size > 30), big = area(ring) >= 250 || most >= 12 || OLD.test(t.building ?? "");
    const spread = high.length > 1 && most - up(high.at(-1).q) >= 2;
    // A chimney or a lift is not the height of a house.
    const typical = main.size >= met * 0.4 ? up(main.q) : (() => { let left = met / 2; for (const { q, size } of list) if ((left -= size) <= 0) return up(q); return most; })(), holy = OLD.test(t.building ?? "") || t.amenity === "place_of_worship";
    let held = 0;
    for (const { q, size } of list) if (q.within === i) held += size;
    if (big && spread && own.length > 1 && held >= met * 0.75) {
      const use = own.filter((q) => q.size >= Math.max(10, met * 0.004) || (q.size >= 4 && up(q) > most - 1)).sort((a, c) => c.size - a.size).slice(0, 60);
      for (const [e] of partsOf.get(i) ?? []) e.tags = { ...e.tags, "building:part": "no" };
      const paint = Object.fromEntries(["building:colour", "building:material", "roof:colour"].filter((k) => t[k]).map((k) => [k, t[k]]));
      for (const q of use) {
        const base = q.base - zero, rise = up(q) - Math.max(0, base), shape = ROOF[q.roof], corners = (r) => [...r, r[0]].map(p.from), holes = q.rings.slice(1).filter((r) => area(r) >= 6), wide = Math.sqrt(area(q.rings[0]));
        const spire = holy && q.size < 260 && up(q) > typical * 1.6 && up(q) > wide * 2.6;
        const tags = { "building:part": "yes", height: up(q).toFixed(1), ...(base > 2.5 && { min_height: base.toFixed(1) }), ...paint, ...(shape && q.size > 25 && rise > 2 && { "roof:shape": shape, "roof:height": Math.min(rise * 0.6, wide * 0.3).toFixed(1) }) };
        // A needle such as the steel spire of the Arts Centre: under 60 square meters, and far taller than wide.
        if (q.size < 60 && rise > 60) Object.assign(tags, { "roof:shape": "pyramidal", "roof:height": (rise * 0.95).toFixed(1), "building:colour": "#c4c8ca", "building:material": "metal", "roof:colour": "#c4c8ca" });
        // Only the point of a spire is measured. Most stand on a tower for about half their height.
        else if (spire) Object.assign(tags, { "roof:shape": "pyramidal", "roof:height": (up(q) * 0.5).toFixed(1) });
        const crown = PAINT[b.id]?.[2], add = (tags) => sections.push(holes.length ? { type: "relation", id: id++, tags, members: [{ type: "way", role: "outer", geometry: corners(q.rings[0]) }, ...holes.map((r) => ({ type: "way", role: "inner", geometry: corners(r) }))] } : { type: "way", id: id++, tags, geometry: corners(q.rings[0]) });
        if (crown && up(q) > crown.from) {
          if (base < crown.from - 1) add({ ...tags, height: `${crown.from}` });
          add({ ...tags, min_height: Math.max(base, crown.from).toFixed(1), "building:colour": crown.wall });
        } else add(tags);
      }
      const mast = MASTS[b.id], tall = mast ? mast.top - zero : most;
      if (mast) {
        const [x, y] = p.to({ lat: mast.at[0], lon: mast.at[1] }), r = mast.wide / 2, line = [[-r, -r], [r, -r], [r, r], [-r, r], [-r, -r]].map(([u, v]) => p.from([x + u, y + v]));
        sections.push({ type: "way", id: id++, tags: { "building:part": "yes", height: tall.toFixed(1), min_height: most.toFixed(1), "building:colour": "#c4c8ca", "building:material": "metal", "roof:shape": "pyramidal", "roof:height": ((tall - most) * 0.5).toFixed(1) }, geometry: line });
      }
      t.height = tall.toFixed(1);
      return;
    }
    t.height = typical.toFixed(1);
    if (ROOF[main.q.roof] && !t["roof:shape"] && area(ring) < main.q.size * 1.6 && ring.length <= 12) t["roof:shape"] = ROOF[main.q.roof];
    else if (main.q.roof === "Flat" && !t["roof:shape"]) t["roof:shape"] = "flat";
  });
  if (differ.length) say(`${differ.length} heights on the map are far from the city's, so check these by hand: ${differ.sort((a, b) => b[0] - a[0]).slice(0, 40).map(([, d]) => d).join(", ")}`);
  return { added, sections };
}

/** Where the country's ground heights have two holes, over Collingwood and Carlton North: [south, west, north, east]. They say 0 m there, so the streets fell into a trench 25 m deep. */
const HOLES = [-37.8135, 144.945, -37.77, 144.998];
/** Fills places where the ground is missing or exactly at zero inside a box, evenly from the heights around them. `read` answers for a latitude and longitude. */
export function fillHoles(read, [s, w, n, e], step = 0.0002) {
  const rows = Math.round((n - s) / step) + 1, across = Math.round((e - w) / step) + 1, up = new Float64Array(rows * across), gone = new Uint8Array(rows * across), bad = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < across; i++) { const v = read(s + j * step, w + i * step); if (v === null || Math.abs(v) < 0.01) gone[j * across + i] = 1; else up[j * across + i] = v; }
  // The rim of a hole is half missing, so its heights are too low.
  const rim = gone.slice();
  for (let j = 0; j < rows; j++) for (let i = 0; i < across; i++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (gone[(j + a) * across + i + b] && i + b >= 0 && i + b < across && j + a >= 0 && j + a < rows) rim[j * across + i] = 1;
  const near = (k) => [k % across ? k - 1 : -1, k % across < across - 1 ? k + 1 : -1, k - across, k + across].filter((q) => q >= 0 && q < rows * across);
  let sum = 0, all = 0;
  for (let k = 0; k < rim.length; k++) if (rim[k]) bad.push([k, near(k)]); else { sum += up[k]; all++; }
  if (!bad.length || !all) return read;
  for (const [k] of bad) up[k] = sum / all;
  for (let turn = 0, most = 1; turn < 3000 && most > 0.002; turn++) { most = 0; for (const [k, list] of bad) { const to = list.reduce((v, q) => v + up[q], 0) / list.length, by = (to - up[k]) * 1.8; up[k] += by; most = Math.max(most, Math.abs(by)); } }
  return (lat, lon) => {
    const y = (lat - s) / step, x = (lon - w) / step, j = Math.floor(y), i = Math.floor(x);
    if (i < 0 || j < 0 || i >= across - 1 || j >= rows - 1) return read(lat, lon);
    const k = j * across + i, four = [k, k + 1, k + across, k + across + 1], u = x - i, v = y - j;
    if (!four.some((q) => rim[q])) return read(lat, lon);
    return (up[four[0]] * (1 - u) + up[four[1]] * u) * (1 - v) + (up[four[2]] * (1 - u) + up[four[3]] * u) * v;
  };
}
/** The country's bare ground, without its two holes. */
export async function melbourneGround(box, say) {
  const read = await australiaGround(box, say), [s, w, n, e] = HOLES;
  return fillHoles(read, [Math.max(s, box[0]), Math.max(w, box[1]), Math.min(n, box[2]), Math.min(e, box[3])]);
}

/** Every footprint of the council's area. */
export async function footprints() {
  const { features } = JSON.parse((await getBytes(`${PORTAL}/2023-building-footprints/exports/geojson`, { whole, timeout: 400_000 })).toString("utf8"));
  if (!(features?.length > 10_000)) throw new Error("Melbourne's building footprints came back in another form");
  return features.flatMap(piecesOf);
}
export async function melbourneRoofs(buildings, box, { center, drawn, say }) {
  say("Reading the City of Melbourne's building footprints...");
  const half = Math.ceil(((box[2] - box[0]) * METERS) / 2) + 40;
  return fitPieces(buildings, await footprints(), { center, half, drawn, say, ground: await melbourneGround(box, say) });
}

const roll = (n, k) => { const x = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
/** A tree of the city's list. Nobody recorded how tall it is, so its height comes from the width of its trunk in centimeters, or else from its age. */
export function treeOf({ scientific_name: name, diameter_breast_height: wide, age_description: age, latitude: lat, longitude: lon }, i = 0) {
  if (!(lat < 0 && lon > 0) || age === "Planter box") return null;
  const usual = wide > 0 ? 1.5 + 27 * (1 - Math.exp(-0.022 * Math.min(150, wide))) : { Mature: 11, "Semi-mature": 7 }[age] ?? 3.5;
  return { lat, lon, tall: Math.round(Math.min(32, Math.max(3, usual * (0.85 + 0.3 * roll(i, 1)))) * 10) / 10, shape: shapeOf(name) };
}
/** The city's own trees, and one for each other crown in its survey of treetops, such as those in back yards and the Royal Botanic Gardens. */
export async function melbourneTrees([s, w, n, e], say = () => {}) {
  say("Reading the City of Melbourne's trees...");
  const list = JSON.parse((await getBytes(`${PORTAL}/trees-with-species-and-dimensions-urban-forest/exports/json?select=scientific_name,diameter_breast_height,age_description,latitude,longitude`, { whole, timeout: 300_000 })).toString("utf8"));
  const inBox = ({ lat, lon }) => lat > s && lat < n && lon > w && lon < e, own = list.map(treeOf).filter((t) => t && inBox(t));
  const crowns = (await getBytes(`${PORTAL}/tree-canopies-2021-urban-forest/exports/csv?select=geo_point_2d`, { timeout: 300_000 })).toString("utf8").split(/\r?\n/).map((l) => l.replace(/"/g, "").split(",").map(Number)).filter(([lat, lon]) => lat < 0 && lon > 0).map(([lat, lon]) => ({ lat, lon })).filter(inBox);
  if (own.length < 1000 || crowns.length < 1000) throw new Error("Melbourne's trees came back in another form");
  return [...own, ...awayFrom(crowns, own, 7).map((t, i) => ({ ...t, tall: Math.round((5 + 6 * roll(i, 2)) * 10) / 10, scanned: true }))];
}
/** The spots that have nothing of `others` within `far` meters. */
export function awayFrom(spots, others, far) {
  const kx = METERS * Math.cos((37.81 * Math.PI) / 180), at = ({ lat, lon }) => [lon * kx, lat * METERS], key = (x, y) => `${Math.floor(x / far)},${Math.floor(y / far)}`, near = new Map();
  for (const o of others) { const q = at(o), k = key(...q); (near.get(k) ?? near.set(k, []).get(k)).push(q); }
  return spots.filter((o) => { const [x, y] = at(o); for (const a of [-far, 0, far]) for (const b of [-far, 0, far]) if (near.get(key(x + a, y + b))?.some((q) => Math.hypot(q[0] - x, q[1] - y) < far)) return false; return true; });
}

/** Around the center, [south, west, north, east]. */
export const MELBOURNE = [-37.95, 144.8, -37.7, 145.1];
const TILES = "https://tiles.arcgis.com/tiles/KGdHCCUjGBpOPPac/arcgis/rest/services/Imagery_2018/MapServer/tile", TILE = 256, WORLD = 20037508.342789244;
const mercator = (lat, lon) => [(lon / 180) * WORLD, (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / Math.PI) * WORLD];
/** The photo is from May, when the planes and elms were orange and red, and long shadows were nearly black. This turns those colors into the green of summer, brightens dark lawns and lifts deep shade to a dull gray. Roof tiles, sand and rails keep their color. */
export function summer(r, g, b) {
  const high = Math.max(r, g, b), low = Math.min(r, g, b), wide = high - low, soft = (v, from, to) => Math.min(1, Math.max(0, (v - from) / (to - from))), light = (r + g + b) / 3;
  let much = 0;
  if (high === r && wide > 8) {
    // Red counts below 0, so purple shade is far from orange.
    const hue = (60 * (g - b)) / wide, full = wide / high;
    // Bright orange, and dark red, which no roof has.
    const orange = soft(hue, 17, 24) * (1 - soft(hue, 48, 56)) * soft(full, 0.36, 0.5) * (1 - soft(high, 185, 215)), red = soft(hue, -22, -10) * (1 - soft(hue, 30, 48)) * soft(full, 0.5, 0.62) * soft(high, 24, 40) * (1 - soft(high, 135, 165));
    much = Math.max(orange, red);
  }
  const shade = 0.75 * (1 - soft(light, 12, 72)), gray = 60 + light * 0.3, leaf = Math.max(high, 58), own = [r, g, b], green = [leaf * 0.6, leaf * 0.7, leaf * 0.38], dull = [gray, gray, gray * 1.03];
  // Grass and leaves in the low sun of May are nearly black, and here they are as bright as on a summer's day.
  const lawn = high === g && wide > 3 ? soft((60 * (b - r)) / wide + 120, 58, 72) * (1 - soft((60 * (b - r)) / wide + 120, 140, 165)) * soft(wide / high, 0.12, 0.28) * (1 - soft(high, 95, 120)) : 0, up = 62 + high * 0.5, fresh = [up * 0.74, up * 0.88, up * 0.48].map((v, q) => (v + (own[q] * up) / Math.max(1, high)) / 2);
  return own.map((v, q) => { const dim = v + (dull[q] - v) * shade, lit = dim + (fresh[q] - dim) * lawn; return Math.round(lit + (green[q] - lit) * much); });
}
/** From so high up, streets and roofs run together into brown, like bare earth. Its bright and dark spots also look like small hills. This takes half of the color and half of the contrast out of all that isn't green. */
export function suburb(r, g, b) {
  const gray = r * 0.3 + g * 0.59 + b * 0.11, park = Math.min(1, Math.max(0, (g - Math.max(r, b)) / 12)), keep = 0.5 + 0.5 * park, even = gray + (112 - gray) * 0.5 * (1 - park);
  return [r, g, b].map((v) => Math.round(even + (v - gray) * keep));
}
/** What the photo shows in the water and shouldn't, as corners of [latitude, longitude]. First Central Pier and its platforms in Victoria Harbour, which are gone since then. Then the middles of Queens, Kings, Evan Walker, Sandridge, Princes, Seafarers and Swan Street Bridge, which would shine through the river beside the raised roads. */
const GONE = [
  [[-37.81723, 144.94116], [-37.81627, 144.94257], [-37.81535, 144.94459], [-37.81603, 144.94503], [-37.81648, 144.94512], [-37.81697, 144.94388], [-37.81755, 144.94366], [-37.81778, 144.94158]],
  [[-37.820882, 144.961614], [-37.820199, 144.961603], [-37.820203, 144.961164], [-37.820886, 144.961175]],
  [[-37.821661, 144.957745], [-37.822556, 144.957838], [-37.822517, 144.958439], [-37.821622, 144.958346]],
  [[-37.819581, 144.964944], [-37.81999, 144.964874], [-37.820027, 144.965214], [-37.819617, 144.965284]],
  [[-37.81985, 144.963007], [-37.820508, 144.962232], [-37.820674, 144.962459], [-37.820017, 144.963233]],
  [[-37.819159, 144.967972], [-37.819767, 144.968252], [-37.819639, 144.968699], [-37.819031, 144.968419]],
  [[-37.823563, 144.95182], [-37.82407, 144.952051], [-37.824019, 144.952228], [-37.823512, 144.951997]],
  [[-37.823358, 144.976829], [-37.823414, 144.977644], [-37.823081, 144.977681], [-37.823024, 144.976866]],
].map((ring) => ({ ring, box: [0, 1].flatMap((k) => [Math.min, Math.max].map((f) => f(...ring.map((q) => q[k])))) }));
const inside = (ring, y, x) => ring.reduce((is, [y0, x0], i) => { const [y1, x1] = ring[(i + 1) % ring.length]; return y0 > y !== y1 > y && x < x0 + ((x1 - x0) * (y - y0)) / (y1 - y0) ? !is : is; }, false);
/** Whether a spot of the photo shows something that has to be water. */
export const isGone = (lat, lon) => GONE.some(({ ring, box: [s, n, w, e] }) => lat > s && lat < n && lon > w && lon < e && inside(ring, lat, lon));
const WATER = [38, 46, 53];
/** How much of the city's photo shows at each pixel, from 0 to 1. It is white outside the council's area, so it melts into the picture below over `soft` pixels. White roofs are small, and stay. */
export function photoShare(rgba, size, soft) {
  const step = Math.max(1, Math.round(size / 512)), m = Math.ceil(size / step), empty = new Uint8Array(m * m), out = new Float32Array(m * m), far = Math.max(2, Math.ceil(soft / step));
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const k = (Math.min(size - 1, y * step) * size + Math.min(size - 1, x * step)) * 4; empty[y * m + x] = rgba[k + 3] < 128 || (rgba[k] > 250 && rgba[k + 1] > 250 && rgba[k + 2] > 250) ? 1 : 0; }
  // Only wide white ground is a gap. Sums over squares make this quick.
  const sums = new Float64Array((m + 1) * (m + 1));
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) sums[(y + 1) * (m + 1) + x + 1] = empty[y * m + x] + sums[y * (m + 1) + x + 1] + sums[(y + 1) * (m + 1) + x] - sums[y * (m + 1) + x];
  for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) {
    const [a, b, c, d] = [Math.max(0, x - far), Math.max(0, y - far), Math.min(m, x + far + 1), Math.min(m, y + far + 1)], share = (sums[d * (m + 1) + c] - sums[b * (m + 1) + c] - sums[d * (m + 1) + a] + sums[b * (m + 1) + a]) / ((c - a) * (d - b));
    out[y * m + x] = Math.min(1, Math.max(0, (0.45 - share) * 3));
  }
  return (x, y) => { const u = Math.min(m - 1.001, x / step), v = Math.min(m - 1.001, y / step), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return (out[j * m + i] * (1 - a) + out[j * m + i + 1] * a) * (1 - b) + (out[(j + 1) * m + i] * (1 - a) + out[(j + 1) * m + i + 1] * a) * b; };
}
/** The city's aerial photo, in which buildings don't lean, laid over a satellite's picture of the rest. `around` gives the address of the satellite's picture. */
export const melbournePhoto = (around) => async ([w, s, e, n], size) => {
  const [x0, y0] = mercator(s, w), [x1, y1] = mercator(n, e), pixel = (x1 - x0) / size, z = Math.min(20, Math.max(12, Math.ceil(Math.log2((2 * WORLD) / TILE / pixel)))), side = (2 * WORLD) / 2 ** z;
  const [a, b, c, d] = [(x0 + WORLD) / side, (WORLD - y1) / side, (x1 + WORLD) / side, (WORLD - y0) / side], [i0, j0, i1, j1] = [Math.floor(a), Math.floor(b), Math.floor(c), Math.floor(d)], spots = [];
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) spots.push([i, j]);
  const layers = [];
  await Promise.all(Array.from({ length: 8 }, async () => { for (let q; (q = spots.pop()); ) { const [i, j] = q, input = await getBytes(`${TILES}/${z}/${j}/${i}`, { timeout: 60_000 }).catch((err) => { if (/404/.test(err.message)) return null; throw err; }); if (input) layers.push({ input, left: (i - i0) * TILE, top: (j - j0) * TILE }); } }));
  const wide = (i1 - i0 + 1) * TILE, tall = (j1 - j0 + 1) * TILE;
  const sheet = await sharp({ create: { width: wide, height: tall, channels: 4, background: "#0000" } }).composite(layers).png({ compressionLevel: 1 }).toBuffer();
  const cut = { left: Math.round((a - i0) * TILE), top: Math.round((b - j0) * TILE), width: Math.round((c - a) * TILE), height: Math.round((d - b) * TILE) };
  const own = await sharp(sheet).extract({ ...cut, width: Math.min(cut.width, wide - cut.left), height: Math.min(cut.height, tall - cut.top) }).resize(size, size, { fit: "fill" }).raw().toBuffer();
  const meters = ((n - s) * METERS) / size, small = Math.min(size, Math.ceil(((n - s) * METERS) / 10)), [address] = around([w, s, e, n], small);
  const out = await sharp(await getBytes(address, { timeout: 120_000 })).removeAlpha().resize(size, size, { kernel: "cubic", fit: "fill" }).raw().toBuffer(), share = photoShare(own, size, 60 / meters);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const much = share(x, y), k = y * size + x;
    if (much < 1) suburb(out[k * 3], out[k * 3 + 1], out[k * 3 + 2]).forEach((v, q) => { out[k * 3 + q] = v; });
    if (much && own[k * 4 + 3] > 127) (isGone(n - ((n - s) * y) / size, w + ((e - w) * x) / size) ? WATER : summer(own[k * 4], own[k * 4 + 1], own[k * 4 + 2])).forEach((v, q) => { out[k * 3 + q] = Math.round(out[k * 3 + q] * (1 - much) + v * much); });
  }
  // A touch softer. The grain of roofs and leaves made the three photos 9 MB, and nobody sees the difference.
  return sharp(out, { raw: { width: size, height: size, channels: 3 } }).blur(0.7).png({ compressionLevel: 1 }).toBuffer();
};
export const MELBOURNE_PHOTO = { name: "City of Melbourne, 2018 Aerial Imagery (True Ortho), edited by OpenCities. Outside the council's area, contains modified Copernicus Sentinel data 2026", license: "CC BY 4.0; Copernicus Sentinel data terms (free, full and open)", url: `${PAGE}/2018-aerial-imagery-true-ortho/information/` };

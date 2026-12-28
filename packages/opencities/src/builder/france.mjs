// France's national map, BD TOPO, by the mapping agency IGN: how high each building's gutter is, and what its roof and walls are made of.
import sharp from "sharp";
import { topsOf } from "./bavaria.mjs";
import { boxOf, inside, METERS } from "./geo.mjs";
import { getBytes, getJson } from "./net.mjs";

const SERVICE = "https://data.geopf.fr/wfs/ows", PAGE = 5000, CELL = 60;
export const TOPO = { name: "IGN, BD TOPO", license: "Licence Ouverte 2.0", url: "https://geoservices.ign.fr/bdtopo", used: "Heights of buildings up to the gutter, and what their roofs and walls are made of" };

/** Bare ground from the national laser scan, LiDAR HD, on a grid of 50 cm. It needs no account. */
export const LIDAR = { name: "IGN, LiDAR HD", license: "Licence Ouverte 2.0", url: "https://www.data.gouv.fr/datasets/mnt-lidar-hd", used: "Ground heights" };
const E = 0.0818191910428158, RAD = Math.PI / 180, iso = (lat) => Math.log(Math.tan(Math.PI / 4 + lat / 2) * ((1 - E * Math.sin(lat)) / (1 + E * Math.sin(lat))) ** (E / 2)), wide = (lat) => Math.cos(lat) / Math.sqrt(1 - (E * Math.sin(lat)) ** 2);
const N = Math.log(wide(44 * RAD) / wide(49 * RAD)) / (iso(49 * RAD) - iso(44 * RAD)), C = ((6378137 * wide(44 * RAD)) / N) * Math.exp(N * iso(44 * RAD)), TOP = C * Math.exp(-N * iso(46.5 * RAD));
/** France's own grid, Lambert 93, as [east, north] in meters. Its north is 2.6° away from true north in Bordeaux, so the scan is read on this grid and never asked for in another one. */
export const lambert93 = (lat, lon) => { const r = C * Math.exp(-N * iso(lat * RAD)), turn = N * (lon - 3) * RAD; return [700000 + r * Math.sin(turn), 6600000 + TOP - r * Math.cos(turn)]; };

/** The bare ground inside a box of [south, west, north, east], as a function of latitude and longitude. The middle of nine spots 4 m apart, and undefined where the scan has nothing. */
export const franceGround = (box, say) => laser(box, "MNT", 4, say);
/** The same for what the scan saw from above, such as the road of a bridge: the middle of nine spots 2 m apart. */
export const franceSurface = (box, say) => laser(box, "MNS", 2, say);
/** How high the roads on bridges are, from the same scan, or null where it saw nothing. */
export const franceBridges = async (box, say) => { const at = await franceSurface(box, say); return (lat, lon) => at(lat, lon) ?? null; };

async function laser([s, w, n, e], model, CELL, say = () => {}) {
  const SIZE = 1000, WIDE = CELL * SIZE, corners = [[s, w], [s, e], [n, w], [n, e], [(s + n) / 2, w], [(s + n) / 2, e], [s, (w + e) / 2], [n, (w + e) / 2]].map((q) => lambert93(...q)), [x0, y0, x1, y1] = boxOf(corners), tiles = new Map(), wanted = [];
  for (let i = Math.floor((x0 - 40) / WIDE); i <= Math.floor((x1 + 40) / WIDE); i++) for (let j = Math.floor((y0 - 40) / WIDE); j <= Math.floor((y1 + 40) / WIDE); j++) wanted.push([i, j]);
  say(`Reading ${wanted.length} squares of ${model === "MNT" ? "bare ground" : "rooftops and bridges"} from France's laser scan...`);
  await Promise.all([0, 1, 2].map(async () => {
    for (let t; (t = wanted.pop()); ) {
      const [i, j] = t, b = await getBytes(`https://data.geopf.fr/wms-r?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: `IGNF_LIDAR-HD_${model}_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93`, STYLES: "", CRS: "EPSG:2154", BBOX: [i * WIDE, j * WIDE, (i + 1) * WIDE, (j + 1) * WIDE].join(","), WIDTH: SIZE, HEIGHT: SIZE, FORMAT: "image/x-bil;bits=32" })}`, { timeout: 90_000 });
      if (b.length !== SIZE * SIZE * 4) throw new Error("France's ground heights came back in another form.");
      tiles.set(t.join(), new DataView(b.buffer, b.byteOffset, b.length));
    }
  }));
  const at = (c, r) => { const i = Math.floor(c / SIZE), j = Math.floor(r / SIZE), v = tiles.get(`${i},${j}`)?.getFloat32(((SIZE - 1 - (r - j * SIZE)) * SIZE + c - i * SIZE) * 4, true); return v > -50 && v < 5000 ? v : null; };
  return (lat, lon) => {
    const [x, y] = lambert93(lat, lon), c = Math.floor(x / CELL), r = Math.floor(y / CELL), seen = [];
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const v = at(c + i, r + j); if (v !== null) seen.push(v); }
    return seen.length ? seen.sort((a, b) => a - b)[seen.length >> 1] : undefined;
  };
}

/** Every tree of a box that the laser scan shows above the ground, with its real height. A treetop is the highest spot around, and the scan's own class map marks it as a tall plant, not a building. */
export async function franceTrees([s, w, n, e]) {
  const SIZE = 2000, [x0, y0, x1, y1] = boxOf([[s, w], [s, e], [n, w], [n, e]].map((q) => lambert93(...q))).map(Math.floor), wide = x1 - x0, tall = y1 - y0, up = new Float32Array(wide * tall), wanted = [];
  for (let i = 0; i < wide; i += SIZE) for (let j = 0; j < tall; j += SIZE) wanted.push([i, j]);
  const layer = (i, j, name, format) => getBytes(`https://data.geopf.fr/wms-r?${new URLSearchParams({ SERVICE: "WMS", VERSION: "1.3.0", REQUEST: "GetMap", LAYERS: name, STYLES: "", CRS: "EPSG:2154", BBOX: [x0 + i, y0 + j, x0 + i + SIZE, y0 + j + SIZE].join(","), WIDTH: SIZE, HEIGHT: SIZE, FORMAT: format })}`, { timeout: 90_000 });
  await Promise.all([0, 1].map(async () => {
    for (let t; (t = wanted.pop()); ) {
      const [i, j] = t, grid = "ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93", [top, ground, kinds] = await Promise.all([layer(i, j, `IGNF_LIDAR-HD_MNS_${grid}`, "image/x-bil;bits=32"), layer(i, j, `IGNF_LIDAR-HD_MNT_${grid}`, "image/x-bil;bits=32"), layer(i, j, "IGNF_LIDAR-HD_CLASS", "image/png").then((b) => sharp(b).removeAlpha().raw().toBuffer())]);
      if (top.length !== SIZE * SIZE * 4 || ground.length !== top.length) throw new Error("France's heights came back in another form.");
      const [a, b] = [top, ground].map((q) => new DataView(q.buffer, q.byteOffset, q.length));
      for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
        const x = i + c, y = j + SIZE - 1 - r, k = r * SIZE + c, h = a.getFloat32(k * 4, true) - b.getFloat32(k * 4, true), [red, green, blue] = [kinds[k * 3], kinds[k * 3 + 1], kinds[k * 3 + 2]];
        // The class map draws plants over 50 cm in one bright green.
        if (x < wide && y < tall && h > 0 && h < 60 && green > red + 50 && green > blue + 50) up[y * wide + x] = h;
      }
    }
  }));
  // Back from the survey's grid, in small steps that end within a centimeter.
  const back = (x, y) => { let lat = (s + n) / 2, lon = (w + e) / 2; for (let i = 0; i < 4; i++) { const [a, b] = lambert93(lat, lon), turn = N * (lon - 3) * RAD, dx = x - a, dy = y - b; lat += (dy * Math.cos(turn) - dx * Math.sin(turn)) / METERS; lon += (dx * Math.cos(turn) + dy * Math.sin(turn)) / (METERS * Math.cos(lat * RAD)); } return [lat, lon]; };
  return topsOf(up, wide, tall).map(([x, y, m]) => { const [lat, lon] = back(x0 + x + 0.5, y0 + y + 0.5); return { lat, lon, tall: Math.round(m * 10) / 10 }; }).filter((q) => q.lat > s && q.lat < n && q.lon > w && q.lon < e);
}

/** The tax office's codes, up to two for each building. */
const ROOFS = { 1: "tile", 2: "slate", 3: "zinc", 4: "flat" }, WALLS = { 1: "stone", 2: "millstone", 3: "concrete", 4: "brick", 5: "plaster", 6: "wood" };
const first = (codes, names) => names[[...(codes ?? "")].find((c) => names[c])] ?? null;

/** One building of the national map, in meters from the center, or null when it has no height. */
export function readBuilding({ geometry, properties: p }, to) {
  if (!(p.hauteur > 1.5) || !geometry) return null;
  const ring = (geometry.type === "MultiPolygon" ? geometry.coordinates[0] : geometry.coordinates)[0].map(([lon, lat]) => to(lon, lat));
  const holes = (geometry.type === "MultiPolygon" ? geometry.coordinates[0] : geometry.coordinates).slice(1).map((h) => h.map(([lon, lat]) => to(lon, lat)));
  return { ring, holes, box: boxOf(ring), eaves: p.hauteur, roof: first(p.materiaux_de_la_toiture, ROOFS), wall: first(p.materiaux_des_murs, WALLS), year: parseInt(p.date_d_apparition) || null };
}

const size = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + x * b - a * y; }, 0)) / 2;
/** How much of one outline lies inside another, from 0 to 1. */
const share = (ring, other) => {
  const [x0, y0, x1, y1] = boxOf(ring);
  let all = 0, both = 0;
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const q = [x0 + ((i + 0.5) / 9) * (x1 - x0), y0 + ((j + 0.5) / 9) * (y1 - y0)]; if (inside(q, ring)) { all++; if (inside(q, other)) both++; } }
  return all ? both / all : 0;
};

/** Gives each building of the map the national map's record that covers most of it, as `official`. */
export function match(buildings, records, to) {
  const grid = new Map(), known = new Map(), key = (x, y) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
  for (const r of records) for (let x = Math.floor(r.box[0] / CELL); x <= Math.floor(r.box[2] / CELL); x++) for (let y = Math.floor(r.box[1] / CELL); y <= Math.floor(r.box[3] / CELL); y++) { const k = `${x},${y}`; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(r); }
  let added = 0;
  for (const b of buildings) {
    const line = (b.geometry ?? b.members?.filter((m) => m.role === "outer").sort((p, q) => (q.geometry?.length ?? 0) - (p.geometry?.length ?? 0))[0]?.geometry ?? []).filter(Boolean).map((q) => to(q.lon, q.lat));
    if (line.length < 4) continue;
    const [x0, y0, x1, y1] = boxOf(line), n = Math.min(14, Math.max(5, Math.round(Math.max(x1 - x0, y1 - y0) / 2))), hits = new Map();
    let all = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const q = [x0 + ((i + 0.5) / n) * (x1 - x0), y0 + ((j + 0.5) / n) * (y1 - y0)];
      if (!inside(q, line)) continue;
      all++;
      const r = grid.get(key(...q))?.find((r) => q[0] >= r.box[0] && q[0] <= r.box[2] && q[1] >= r.box[1] && q[1] <= r.box[3] && inside(q, r.ring));
      if (r) hits.set(r, (hits.get(r) ?? 0) + 1);
    }
    const ranked = [...hits].sort((p, q) => q[1] - p[1]), covered = ranked.reduce((s, [, v]) => s + v, 0);
    if (!all || covered < all * 0.4) continue;
    // Where several records share one building, the height that half of it reaches is used.
    let left = covered / 2, eaves = ranked[0][0].eaves;
    for (const [r, v] of [...ranked].sort((p, q) => p[0].eaves - q[0].eaves)) { left -= v; if (left <= 0) { eaves = r.eaves; break; } }
    const { roof, wall, year } = ranked[0][0];
    b.official = { eaves, roof, wall, year };
    // A palace is one building on the map, and several of different heights in the national one. Its courtyards count as not covered.
    const pieces = [...hits.keys()];
    if (size(line) > 3000 && covered > all * 0.55 && pieces.length > 1 && Math.max(...pieces.map((r) => r.eaves)) - Math.min(...pieces.map((r) => r.eaves)) > 3) b.official.pieces = records.filter((r) => r.box[0] < x1 && r.box[2] > x0 && r.box[1] < y1 && r.box[3] > y0 && share(r.ring, line) > 0.6);
    added++;
    const at = [(x0 + x1) / 2, (y0 + y1) / 2];
    b.official.at = at;
    if (roof) { const k = key(...at); if (!known.has(k)) known.set(k, []); known.get(k).push(b.official); }
  }
  // A roof nobody recorded is most often like its neighbors'. Buildings from after the war mostly have flat ones.
  for (const { official: o } of buildings) {
    if (!o || o.roof) continue;
    if (o.year >= 1945) { o.roof = "flat"; continue; }
    const votes = {}, [i, j] = o.at.map((v) => Math.floor(v / CELL));
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of known.get(`${i + a},${j + b}`) ?? []) votes[q.roof] = (votes[q.roof] ?? 0) + 1;
    o.likely = Object.entries(votes).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  }
  for (const b of buildings) if (b.official) delete b.official.at;
  return added;
}

export async function addFrance(buildings, [lat0, lon0], [s, w, n, e]) {
  const kx = METERS * Math.cos((lat0 * Math.PI) / 180), to = (lon, lat) => [(lon - lon0) * kx, (lat - lat0) * METERS], records = new Map(), across = Math.max(1, Math.ceil(((n - s) * METERS) / 1200)), boxes = [];
  for (let i = 0; i < across; i++) for (let j = 0; j < across; j++) boxes.push([s + ((n - s) * i) / across, w + ((e - w) * j) / across, s + ((n - s) * (i + 1)) / across, w + ((e - w) * (j + 1)) / across]);
  await Promise.all([0, 1, 2].map(async () => {
    for (let box; (box = boxes.pop()); ) for (let from = 0; ; from += PAGE) {
      const page = await getJson(`${SERVICE}?${new URLSearchParams({ SERVICE: "WFS", VERSION: "2.0.0", REQUEST: "GetFeature", TYPENAMES: "BDTOPO_V3:batiment", OUTPUTFORMAT: "application/json", SRSNAME: "EPSG:4326", SORTBY: "cleabs", COUNT: String(PAGE), STARTINDEX: String(from), BBOX: `${box.map((v) => v.toFixed(6)).join(",")},urn:ogc:def:crs:EPSG::4326` })}`);
      for (const f of page.features) { const r = records.has(f.id) ? null : readBuilding(f, to); if (r) records.set(f.id, r); }
      if (page.features.length < PAGE) break;
    }
  }));
  // The south has pale, half-round canal tiles instead of the north's dark flat ones. Their colors were measured in Bordeaux, in the photo of BD ORTHO.
  // Around Toulouse they are redder: these were measured on 549 tiled roofs in the same photo, with its blue haze taken off.
  const south = lat0 < 44.4 && lon0 > 0.6 && lon0 < 2.4 ? "terracotta" : "canal";
  if (lat0 < 46.3) for (const r of records.values()) if (r.roof === "tile") r.roof = south;
  const added = match(buildings, [...records.values()], to);
  return added ? { added, source: TOPO } : null;
}

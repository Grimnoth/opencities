// Buildings and ground from the Sicilian region's own maps, under CC BY 4.0. The map of its towns (CART 2000, 1:2,000) gives each volume the height of its gutter
// and of the ground at its foot. The map of the whole island (CTR 2012-2013, 1:10,000) gives only how high above the sea each corner of a roof is.
import { boxOf, inside, middle } from "./geo.mjs";
import { fromUtm33, readShapes, readTable, tooTall } from "./lazio.mjs";
import { getBytes } from "./net.mjs";
import { doubtful, filesIn } from "./poland.mjs";

const KY = 111320;
const LICENSE = "CC BY 4.0", PAGES = "https://www.sitr.regione.sicilia.it/download", FILES = "https://www.sitr.regione.sicilia.it/wp-content/uploads";
export const TOWNS = { name: "Regione Siciliana, SITR: Carta Tecnica 1:2.000 (CART 2000), edited by OpenCities", license: LICENSE, url: `${PAGES}/download-carta-tecnica-2000/cart2000-shape/` };
export const ISLAND = { name: "Regione Siciliana, SITR: Carta Tecnica Regionale 1:10.000 (2012-2013), edited by OpenCities", license: LICENSE, url: `${PAGES}/download-carta-tecnica-regionale-10000/ata1213-shape/` };

/** Open roofs on posts. What they cover isn't a building. */
const CANOPY = "B007";

const zips = new Map();
/** Opens one layer of a map. Each file holds the whole island, up to a gigabyte unpacked, so only the shapes near the city are kept. */
async function layer(zip, name) {
  if (!zips.has(zip)) zips.set(zip, getBytes(`${FILES}/${zip}.zip`, { timeout: 1_800_000 }).then(filesIn));
  const files = await zips.get(zip);
  return (ending) => { const f = files.find((q) => q.name.endsWith(`${name}.${ending}`)); if (!f) throw new Error(`${zip} has no ${name}.${ending}`); return f.read(); };
}

/** Whether a corner lies in a box of [south, west, north, east], or up to `more` degrees outside it. `turn` makes it [longitude, latitude]. */
const within = ([s, w, n, e], turn, more = 0) => (p) => { const [lon, lat] = turn(...p); return lat > s - more && lat < n + more && lon > w - more && lon < e + more; };

/** The height of every corner of a shape, in the order of its rings. A shapefile keeps them after all the corners. */
export function* readSolids(b, near = () => true) {
  for (let at = 100, row = 0; at < b.length; row++) {
    const q = at + 8, kind = b.readInt32LE(q);
    at = q + b.readInt32BE(at + 4) * 2;
    if ((kind !== 15 && kind !== 13) || !near([b.readDoubleLE(q + 4), b.readDoubleLE(q + 12)])) continue;
    const parts = b.readInt32LE(q + 36), points = b.readInt32LE(q + 40), first = q + 44 + parts * 4, up = first + points * 16 + 16, starts = Array.from({ length: parts }, (_, i) => b.readInt32LE(q + 44 + i * 4));
    yield [row, starts.map((s, i) => Array.from({ length: (starts[i + 1] ?? points) - s }, (_, j) => [b.readDoubleLE(first + (s + j) * 16), b.readDoubleLE(first + (s + j) * 16 + 8), b.readDoubleLE(up + (s + j) * 8)]))];
  }
}

/** The towns' map uses Italy's old grid (Monte Mario, zone 2). Over a single town it is the same as UTM zone 33 moved by a fixed distance, to about 0.2 m. */
export const oldGrid = ([east, north]) => (x, y) => fromUtm33(x - east, y - north);

/** Every volume of a town: its height up to the gutter, its outline and courtyards, and the ground at its foot. */
export async function townVolumes(box, turn, say = () => {}) {
  say("Reading buildings from Sicily's own map of its towns...");
  const open = await layer("SITR2K_CTN_B_Edificato", "B1_A"), field = readTable(open("dbf")), out = [];
  for (const [row, rings] of readShapes(open("shp"), within(box, turn, 0.003))) {
    const ground = Number(field(row, "quotaterra")), m = Number(field(row, "quotagrond")) - ground;
    if (!(m >= 2 && m <= 120) || field(row, "codice") === CANOPY) continue;
    const [ring, ...holes] = rings.map((r) => r.slice(0, -1).map((p) => turn(...p)));
    if (ring.length > 2) out.push({ m: Math.round(m * 10) / 10, ring, holes: holes.filter((h) => h.length > 2), home: 0, ground });
  }
  return out;
}

/** Spot heights on open ground in a town, as [longitude, latitude, height]. */
export async function townSpots(box, turn) {
  const open = await layer("SITR2K_CTN_H_Orografia", "H0_S"), field = readTable(open("dbf")), out = [];
  for (const [row, [[p]]] of readShapes(open("shp"), within(box, turn, 0.006))) { const z = Number(field(row, "quota")); if (z > -5 && z < 1000) out.push([...turn(...p), z]); }
  return out;
}

/** The ground at the foot of each volume. A room on a roof has that roof as its ground, so a foot at the height of another volume's top, inside its box, doesn't count. Neither does one more than 3 m above another within 20 m. */
export function footOf(volumes) {
  const CELL = 0.0003, key = (x, y) => x * 1e6 + y, at = (v) => Math.floor(v / CELL), feet = new Map(), roofs = new Map(), put = (map, k, v) => (map.get(k) ?? map.set(k, []).get(k)).push(v);
  for (const q of volumes) {
    const box = boxOf(q.ring), roof = { box, top: q.ground + q.m };
    put(feet, key(at(q.ring[0][0]), at(q.ring[0][1])), [...q.ring[0], q.ground]);
    for (let i = at(box[0]); i <= at(box[2]); i++) for (let j = at(box[1]); j <= at(box[3]); j++) put(roofs, key(i, j), roof);
  }
  return [...feet.values()].flat().filter(([x, y, z]) => {
    if (roofs.get(key(at(x), at(y)))?.some(({ box, top }) => Math.abs(top - z) < 1.5 && x > box[0] && x < box[2] && y > box[1] && y < box[3])) return false;
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const f of feet.get(key(at(x) + i, at(y) + j)) ?? []) if (f[2] < z - 3 && Math.hypot((f[0] - x) * 88800, (f[1] - y) * KY) < 20) return false;
    return true;
  });
}

/** Whether a contour line of the towns' map has a height. Where nobody filled it in, it says exactly 0, also halfway up a mountain. The shore comes from `islandSea` instead. */
export const isHeight = (z) => z !== 0 && z > -5 && z < 1500;

/** Leaves out the corners of a contour line whose height was mistyped, such as 18 among lines of 176 to 194 m: at least six corners of other lines lie within 40 m, and every one is over 60 m higher or lower. */
export function withoutTypos(corners) {
  const CELL = 0.0005, key = (i, j) => i * 1e6 + j, at = (v) => Math.floor(v / CELL), grid = new Map();
  for (const q of corners) { const k = key(at(q[1]), at(q[0])); (grid.get(k) ?? grid.set(k, []).get(k)).push(q); }
  return corners.filter(([x, y, z]) => {
    let others = 0;
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const q of grid.get(key(at(y) + i, at(x) + j)) ?? []) if (q[2] !== z && Math.hypot((q[0] - x) * KY * Math.cos((y * Math.PI) / 180), (q[1] - y) * KY) < 40) { if (Math.abs(q[2] - z) <= 60) return true; others++; }
    return others < 6;
  });
}

/** The corners of a town's contour lines, about every 10 m, as [longitude, latitude, height, true]. */
export async function townLines(box, turn) {
  const near = within(box, turn, 0.006), out = [];
  for (const [, rings] of readSolids((await layer("SITR2K_CTN_H_Orografia", "H1_L"))("shp"), within(box, turn, 0.03))) for (const line of rings) {
    let last;
    for (const [x, y, z] of line) if (!last || Math.hypot(x - last[0], y - last[1]) > 10) { last = [x, y]; if (isHeight(z) && near([x, y])) out.push([...turn(x, y), z, true]); }
  }
  return withoutTypos(out);
}

/** The island's spot heights, and the corners of its contour lines about every 20 m, as [longitude, latitude, height, which line]. */
export async function islandSpots(box) {
  const open = await layer("CTR_ATA_2012_2013_H_Orografia", "_1_S"), field = readTable(open("dbf")), near = within(box, fromUtm33, 0.006), out = [];
  for (const [row, [[p]]] of readShapes(open("shp"), near)) { const z = Number(field(row, "QUOTA")); if (z > -5 && z < 1500) out.push([...fromUtm33(...p), z]); }
  for (const half of ["parte1", "parte2"]) for (const [, rings] of readSolids((await layer("CTR_ATA_2012_2013_H_Orografia", `_1_L_${half}`))("shp"), within(box, fromUtm33, 0.12))) for (const line of rings) {
    let last;
    for (const [x, y, z] of line) if (!last || Math.hypot(x - last[0], y - last[1]) > 20) { last = [x, y]; if (z > -5 && z < 1500 && near([x, y])) out.push([...fromUtm33(x, y), z, true]); }
  }
  return out;
}

/** What `islandSea` makes of the sea's outlines, as rings of [longitude, latitude]. `on` says which spots of the shore to keep. */
export function shoreOf(list, on = () => true) {
  const rings = list.map((ring) => ({ ring, box: boxOf(ring) })), line = [];
  for (const { ring } of rings) for (let i = 1; i < ring.length; i++) {
    const [[ax, ay], [bx, by]] = [ring[i - 1], ring[i]], l = Math.hypot((bx - ax) * Math.cos((ay * Math.PI) / 180), by - ay) * KY, n = Math.ceil(l / 8);
    // A longer side is the edge of a sheet of the map, not a shore.
    if (l < 150) for (let k = 0; k < n; k++) { const p = [ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]; if (on(p)) line.push([...p, 0, true]); }
  }
  return { line, wet: (lat, lon) => rings.some(({ ring, box: q }) => lon >= q[0] && lon <= q[2] && lat >= q[1] && lat <= q[3] && inside([lon, lat], ring)) };
}

/** Whether a water shape on the island's map is the sea. The same layer holds ponds (C004) and rivers (C006), and the coast (C005) of small islands, which have another name or none. */
export const isSea = ({ code, name, area }) => code === "C005" && (/^mar/i.test(name) || area > 200_000);

/** The edge of a pond or a salt pan, every 8 m, as [longitude, latitude, height, true]. Its corners carry the height of the water. */
export function poolEdge(ring) {
  const out = [];
  for (let i = 1; i < ring.length; i++) {
    const [[ax, ay, az], [bx, by, bz]] = [ring[i - 1], ring[i]], n = Math.max(1, Math.ceil(Math.hypot((bx - ax) * Math.cos((ay * Math.PI) / 180), by - ay) * KY / 8));
    for (let k = 0; k < n; k++) out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, Math.round((az + ((bz - az) * k) / n) * 10) / 10, true]);
  }
  return out;
}

/** The water on the island's map. `line` is the shore, every 8 m at a height of 0, for `groundFrom`. The survey has no heights at sea, so without it a steep coast goes on rising offshore. The edges of ponds and salt pans follow at their own heights. `wet` says whether a spot lies in the sea. */
export async function islandSea(box) {
  const near = ([x, y]) => { const [lon, lat] = fromUtm33(x, y); return lat > box[0] - 0.2 && lat < box[2] + 0.2 && lon > box[1] - 0.2 && lon < box[3] + 0.2; }, on = within(box, (lon, lat) => [lon, lat], 0.006), rings = [], pools = [];
  const open = await layer("CTR_ATA_2012_2013_C_Acque", "_2_A"), field = readTable(open("dbf")), size = (r) => Math.abs(r.reduce((t, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return t + (x - r[0][0]) * (b - r[0][1]) - (a - r[0][0]) * (y - r[0][1]); }, 0) / 2);
  for (const [row, list] of readSolids(open("shp"), near)) for (const r of list) {
    const code = field(row, "CODICE"), ring = r.map(([x, y, z]) => [...fromUtm33(x, y), z]);
    if (isSea({ code, name: (field(row, "TOPONIMO") ?? "").trim(), area: size(r) })) rings.push(ring.map(([lon, lat]) => [lon, lat]));
    else if (code !== "C005") pools.push(...poolEdge(ring).filter(on));
  }
  const sea = shoreOf(rings, on);
  return { ...sea, line: [...sea.line, ...pools] };
}

/** The ground between spot heights and contour lines, as a function of latitude and longitude. A contour line has hundreds of corners of one height, so only its nearest corner counts, or every slope would turn into steps. Undefined where nothing is within `far` meters. */
export function groundFrom(spots, far = 600) {
  const CELL = 0.0005, KX = KY * Math.cos((spots[0][1] * Math.PI) / 180), rings = Math.ceil(far / (CELL * KX)), grid = new Map(), key = (i, j) => i * 1e6 + j;
  for (const q of spots) { const k = key(Math.floor(q[1] / CELL), Math.floor(q[0] / CELL)); (grid.get(k) ?? grid.set(k, []).get(k)).push(q); }
  return (lat, lon) => {
    const i = Math.floor(lat / CELL), j = Math.floor(lon / CELL), near = [], lines = new Map();
    for (let r = 0, more = 1; r <= rings && more >= 0; r++) {
      for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r) for (const q of grid.get(key(i + a, j + b)) ?? []) {
        const d = Math.hypot((q[1] - lat) * KY, (q[0] - lon) * KX);
        if (d > far) continue;
        if (!q[3]) near.push([d, q[2]]); else if (!(lines.get(q[2]) <= d)) lines.set(q[2], d);
      }
      // One ring more than the first with enough heights, because one in the next square can be closer.
      if (near.length + lines.size >= 8) more--;
    }
    const all = [...near, ...[...lines].map(([z, d]) => [d, z])].sort((a, b) => a[0] - b[0]).slice(0, 10);
    if (!all.length) return undefined;
    let sum = 0, whole = 0;
    for (const [d, z] of all) { const w = 1 / (d * d + 30); sum += z * w; whole += w; }
    return sum / whole;
  };
}

const isChurch = (tags) => /^(church|chapel|basilica|cathedral)$/.test(tags?.building ?? "") || tags?.amenity === "place_of_worship";
const HALL = /^(industrial|warehouse|hangar|retail|supermarket|commercial|train_station|transportation|sports_centre|sports_hall|parking|garages?)$/;
/** What a height up to the gutter means for the roof. The region records no roofs, so a typical one goes on top: clay tiles of the kind `tile` in `mansard.mjs` on churches and low houses inside `oldTown`, a list of outlines, and a terrace elsewhere. */
export const roofIn = (oldTown, tile = "terracotta") => (tags, line, m) => {
  const church = isChurch(tags), at = middle(line), old = !HALL.test(tags?.building ?? "") && m < 24 && oldTown.some((r) => inside(at, r));
  return { eaves: m, roof: church || old ? tile : "flat", wall: null, year: null, ...(church && { church }) };
};

/** Whether the floors on the map are the better guide, or the building is newer than the flight. */
export const flownIn = (year) => (tags, m) => tags?.building !== "palace" && doubtful(tags, m, year);

/** How far a corner is from an outline, both in meters. */
const away = ([x, y], ring) => { let best = Infinity; ring.forEach(([ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length], l = (bx - ax) ** 2 + (by - ay) ** 2, t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0; best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))); }); return best; };

/** Drops a corner that stands more than 5 m from the height of every other corner of its shape. A few blocks have one corner tens of meters too high. */
export const steady = (rings) => {
  const all = rings.flat();
  return rings.map((r) => r.filter((p) => all.some((q) => q !== p && Math.abs(q[2] - p[2]) <= 5)));
};

/** Looks up how high above the sea the roof of an outline is. The region often draws a whole block as one shape, whose corners stand at the heights of their own houses. So the corners beside an outline decide, and only without any do the others in the block. Null where the region has no roof over at least half of it. */
export function roofLevels(solids) {
  const CELL = 0.0005, grid = new Map(), cells = ([a, b, c, d], on) => { for (let i = Math.floor(a / CELL); i <= Math.floor(c / CELL); i++) for (let j = Math.floor(b / CELL); j <= Math.floor(d / CELL); j++) on(i * 1e6 + j); };
  for (const o of solids) { const q = { ...o, box: boxOf(o.ring) }; cells(q.box, (k) => (grid.get(k) ?? grid.set(k, []).get(k)).push(q)); }
  return (line) => {
    const box = boxOf(line), near = new Set(), KX = KY * Math.cos((line[0][1] * Math.PI) / 180), flat = ([x, y]) => [(x - line[0][0]) * KX, (y - line[0][1]) * KY], hits = new Map();
    cells(box, (k) => { for (const q of grid.get(k) ?? []) if (q.box[0] <= box[2] && q.box[2] >= box[0] && q.box[1] <= box[3] && q.box[3] >= box[1]) near.add(q); });
    let all = 0, found = 0;
    if (near.size) for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
      const p = [box[0] + ((i + 0.5) / 7) * (box[2] - box[0]), box[1] + ((j + 0.5) / 7) * (box[3] - box[1])];
      if (!inside(p, line)) continue;
      all++;
      const over = [...near].filter((q) => inside(p, q.ring) && !q.holes.some((h) => inside(p, h)));
      if (over.length) found++;
      for (const q of over) hits.set(q, (hits.get(q) ?? 0) + 1);
    }
    if (!found || found < all / 2) return null;
    const ring = line.map(flat), corners = [...hits].filter(([, n]) => n >= all * 0.12).flatMap(([q]) => [q.ring, ...q.holes].flat()).map((p) => [away(flat(p), ring), p[2]]);
    if (!corners.length) return null;
    const beside = corners.filter(([d]) => d < 3), mid = (l) => l.map((c) => c[1]).sort((a, b) => a - b)[l.length >> 1];
    if (beside.length > 1) return mid(beside);
    let sum = 0, whole = 0;
    for (const [d, z] of corners) { const w = 1 / (d * d + 4); sum += z * w; whole += w; }
    return sum / whole;
  };
}

const solidsOf = new Map();
/** Every building on the island's map, with how high above the sea each corner of its roof is. A shape is often a whole block. */
async function islandSolids(box) {
  if (!solidsOf.has(String(box))) {
    const open = await layer("CTR_ATA_2012_2013_B_Edificato", "B_Edificato_1_A"), field = readTable(open("dbf")), out = [], turn = (r) => r.slice(0, -1).map(([x, y, z]) => [...fromUtm33(x, y), z]);
    for (const [row, rings] of readSolids(open("shp"), within(box, fromUtm33, 0.003))) if (field(row, "CODICE") !== CANOPY) { const [ring, ...holes] = steady(rings.map(turn)); if (ring.length > 2) out.push({ ring, holes: holes.filter((h) => h.length > 2) }); }
    solidsOf.set(String(box), out);
  }
  return solidsOf.get(String(box));
}

/** Buildings that only the island's map has, for a town whose own map leaves some out. Each stands as high as the middle corner of its roof, and is marked `island`, because it can be a whole block. */
export async function beyondTown(volumes, box, ground) {
  const CELL = 0.0005, key = (x, y) => Math.floor(x / CELL) * 1e6 + Math.floor(y / CELL), grid = new Map(), out = [];
  for (const q of volumes) { const [a, b, c, d] = boxOf(q.ring); for (let x = Math.floor(a / CELL); x <= Math.floor(c / CELL); x++) for (let y = Math.floor(b / CELL); y <= Math.floor(d / CELL); y++) { const k = x * 1e6 + y; (grid.get(k) ?? grid.set(k, []).get(k)).push(q.ring); } }
  for (const { ring, holes } of await islandSolids(box)) {
    const [a, b, c, d] = boxOf(ring), spots = Array.from({ length: 36 }, (_, i) => [a + (((i % 6) + 0.5) / 6) * (c - a), b + ((Math.floor(i / 6) + 0.5) / 6) * (d - b)]).filter((p) => inside(p, ring));
    if (spots.some((p) => (grid.get(key(...p)) ?? []).some((r) => inside(p, r)))) continue;
    const [lon, lat] = middle(ring), low = ground(lat, lon), ups = ring.map((p) => p[2]).sort((p, q) => p - q), m = low === undefined ? NaN : Math.round((ups[ups.length >> 1] - low) * 10) / 10;
    if (m >= 2 && m <= 120) out.push({ m, ring: ring.map(([x, y]) => [x, y]), holes: holes.map((h) => h.map(([x, y]) => [x, y])), home: 0, island: true });
  }
  return out;
}

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);
/** Heights from the island's map, for a city's file: a roof above the sea, less the ground below it. `ground` gives the ground, and `roof` and `doubt` are as elsewhere. */
export const islandRoofs = ({ ground, roof, doubt }) => async (buildings, box, { say = () => {} } = {}) => {
  say("Reading buildings from Sicily's own map of the island...");
  const levelOf = roofLevels(await islandSolids(box)), under = await ground(box, say), differ = [];
  let added = 0;
  for (const b of buildings) {
    const line = lineOf(b), top = line.length > 3 ? levelOf(line) : null;
    if (top === null) continue;
    const [lon, lat] = middle(line), low = under(lat, lon), m = low === undefined ? NaN : Math.round((top - low) * 10) / 10;
    if (!(m >= 2 && m <= 120)) continue;
    let said = parseFloat(b.tags?.height);
    if (said > 0 && tooTall(b.tags, said, m)) { delete b.tags.height; said = NaN; }
    if (said > 0) { if (Math.abs(said - m) > Math.max(15, m * 0.3)) differ.push([Math.abs(said - m), `${b.type[0]}${b.id} ${b.tags.name ?? ""} (map ${said} m, region ${m} m)`]); continue; }
    if (doubt?.(b.tags, m)) continue;
    b.official = roof(b.tags, line, m);
    added++;
  }
  return { added, differ: differ.sort((a, b) => b[0] - a[0]).map(([, d]) => d) };
};

/** How high an outline stands above the ground around it by the island's map, for `byPlots`. Null where the map has no roof there, or one that can't be right. */
export const islandLevels = (ground) => async (box, say) => {
  const levelOf = roofLevels(await islandSolids(box)), under = await ground(box, say);
  return (line) => { const top = levelOf(line), [lon, lat] = middle(line), low = under(lat, lon), m = top === null || low === undefined ? NaN : Math.round((top - low) * 10) / 10; return m >= 3 && m <= 40 ? m : null; };
};

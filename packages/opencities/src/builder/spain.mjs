// Ground and buildings of Spain from the national laser scan, PNOA-LiDAR (Instituto Geográfico Nacional, CC BY 4.0).
// The bare ground is read from the copy that Mapterhorn, an open terrain project, shares as map tiles. The heights of buildings come from the agency's own service.
// Any Spanish place can use them. Give its file in `cities/` a `box`, as `es-barcelona.mjs` does for the ground and `es-seville.mjs` for both.
import { inside } from "./geo.mjs";
import { getBytes } from "./net.mjs";
import { gridOf } from "./openbuildings.mjs";
import { ringsOf } from "./areas.mjs";
import { mapterhornGround } from "./portugal.mjs";
import { heightOf, LEVEL } from "./sections.mjs";
import { landFrom } from "./shapes.mjs";

export const SPAIN = { name: "Instituto Geográfico Nacional, PNOA-LiDAR, CC BY 4.0 scne.es, through Mapterhorn", license: "CC BY 4.0", url: "https://centrodedescargas.cnig.es/CentroDescargas/", used: "Ground heights on land" };
export const spainGround = (box, say) => mapterhornGround(box, say, "Spain");

/** How high each building stands above the ground, in whole meters every 2.5 m, from the first flights, between 2009 and 2015. What was built later isn't in it. */
export const SPAIN_TOPS = { name: "Instituto Geográfico Nacional, MDSn Edificación (PNOA-LiDAR, first coverage), CC BY 4.0 scne.es, edited by OpenCities", license: "CC BY 4.0", url: "https://wcs-mds.idee.es/mds?service=WCS&request=GetCapabilities", used: "Heights of buildings that the map has no height for, and rough outlines of buildings that it lacks" };
const SHEET = 2000;
/** The service has one grid for the whole country, in meters of UTM zone 30 (EPSG:3042), also where another zone would be usual, such as Girona or Vigo. */
const GRID = gridOf({ zone: 30 });
/** A building that the map dates from this year on may have been built after its flight. */
const NEWER = 2010;
/** Lower than this, in meters, is a wall, a car or a hedge. */
const LEAST = 2;

/** Reads one sheet of whole meters, and where its northwest corner lies on the agency's grid. */
export function readSheet(b) {
  const bad = () => new Error("The building heights came back in another form.");
  if (b.length < 8 || b.toString("latin1", 0, 2) !== "II" || b.readUInt16LE(2) !== 42) throw bad();
  const tags = new Map(), from = b.readUInt32LE(4);
  for (let i = 0; i < b.readUInt16LE(from); i++) {
    const at = from + 2 + i * 12, kind = b.readUInt16LE(at + 2), count = b.readUInt32LE(at + 4), size = { 3: 2, 4: 4, 12: 8 }[kind];
    if (!size) continue;
    const start = size * count > 4 ? b.readUInt32LE(at + 8) : at + 8;
    tags.set(b.readUInt16LE(at), Array.from({ length: count }, (_, k) => (size === 2 ? b.readUInt16LE(start + k * 2) : size === 4 ? b.readUInt32LE(start + k * 4) : b.readDoubleLE(start + k * 8))));
  }
  const one = (tag, usual) => tags.get(tag)?.[0] ?? usual, width = one(256), height = one(257), rows = one(278, height), starts = tags.get(273), [cell] = tags.get(33550) ?? [], place = tags.get(33922);
  if (one(259, 1) !== 1 || one(258) !== 16 || one(339, 1) !== 2 || !starts || !cell || !place) throw bad();
  const up = new Int16Array(width * height);
  starts.forEach((start, s) => { for (let k = s * rows * width, at = start; k < Math.min(up.length, (s + 1) * rows * width); k++, at += 2) up[k] = b.readInt16LE(at); });
  return { width, height, cell, west: place[3], north: place[4], up };
}

/** Whether all of a sheet arrived. Its last rows lie at the end of the file, so reading them all tells. */
export function wholeSheet(b) {
  try { return readSheet(b).up.length > 0; } catch { return false; }
}

/** The southwest corners of the sheets that cover a box of [south, west, north, east], in meters on the agency's grid. */
export function sheetsFor([s, w, n, e]) {
  const c = [[w, s], [e, s], [w, n], [e, n]].map((p) => GRID.forward(p)), out = [];
  const [x0, y0] = [0, 1].map((k) => Math.floor((Math.min(...c.map((p) => p[k])) - 20) / SHEET)), [x1, y1] = [0, 1].map((k) => Math.floor((Math.max(...c.map((p) => p[k])) + 20) / SHEET));
  for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) out.push([i * SHEET, j * SHEET]);
  return out;
}

/** Joins sheets into one way to ask for heights. `flat` and `spot` turn [longitude, latitude] into meters on the grid and back. */
export function topsFrom(sheets) {
  const by = new Map(sheets.map((s) => [`${Math.floor((s.west + 1) / SHEET)},${Math.floor((s.north - 1) / SHEET)}`, s]));
  /** The height at a spot, or undefined where there is no sheet. */
  const known = (x, y) => {
    const s = by.get(`${Math.floor(x / SHEET)},${Math.floor(y / SHEET)}`);
    return s?.up[Math.min(s.height - 1, Math.max(0, Math.floor((s.north - y) / s.cell))) * s.width + Math.min(s.width - 1, Math.max(0, Math.floor((x - s.west) / s.cell)))];
  };
  const over = (x, y) => known(x, y) ?? 0;
  return { sheets, known, over, flat: (p) => GRID.forward(p), spot: (x, y) => GRID.inverse([x, y]) };
}

/** Reads one of the agency's layers in a box of [south, west, north, east], a sheet at a time. */
async function sheetsOf(box, service, layer) {
  const wanted = sheetsFor(box), sheets = [];
  await Promise.all(Array.from({ length: 3 }, async () => {
    for (let q; (q = wanted.pop()); ) {
      const [x, y] = q, ask = `service=WCS&version=2.0.1&request=GetCoverage&CoverageId=${layer}&format=image/tiff&subset=x(${x},${x + SHEET})&subset=y(${y},${y + SHEET})`;
      sheets.push(readSheet(await getBytes(`${service}?${ask}`, { timeout: 90_000, whole: wholeSheet })));
    }
  }));
  return topsFrom(sheets);
}

/** Reads the heights of all buildings in a box of [south, west, north, east]. */
export async function spainTops(box, say = () => {}) {
  say(`Reading ${sheetsFor(box).length} sheets of building heights from Spain's laser scan...`);
  return sheetsOf(box, "https://wcs-mds.idee.es/mds", "mdsn_e025");
}

/** The scan's ground, but the agency's own where that lies 2 m or more lower, because the scan left many roofs of large sheds in its bare ground. Between 1 and 2 m it blends the two. `own` is that model, in whole meters every 5 m, from an older edition than the one that Mapterhorn shares. Where it has 0 or less it shows the sea, so quays stay. */
export const lowerGround = (scan, own) => (lat, lon) => {
  const z = scan(lat, lon);
  if (z === null || z === undefined) return z;
  // Between the middles of the four cells around the spot, so whole meters don't become steps.
  const [x, y] = own.flat([lon, lat]), cell = own.sheets[0]?.cell ?? 5, a = x / cell - 0.5, b = y / cell - 0.5, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j;
  const [p, q, r, s] = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([c, d]) => own.known((i + c + 0.5) * cell, (j + d + 0.5) * cell));
  if ([p, q, r, s].some((h) => !(h > 0))) return z;
  const low = (p * (1 - u) + q * u) * (1 - v) + (r * (1 - u) + s * u) * v;
  // A false hill stands on level ground. Where the agency's own ground is uneven within 20 m, it may have kept part of a road's bank or bridge.
  const near = [-4, 0, 4].flatMap((c) => [-4, 0, 4].map((d) => own.known((i + c + 0.5) * cell, (j + d + 0.5) * cell))).filter((h) => h > 0), uneven = Math.max(...near) - Math.min(...near), level = Math.min(1, Math.max(0, 3 - uneven / 2));
  return z - (z - low) * level * Math.min(1, Math.max(0, z - low - 1));
};

/** Keeps each patch where `low` lies lower than `scan` only if its edges get flatter with it: that is a roof on a false hill. A patch that gets walls instead is land that was dug or filled between the two flights. */
export function onlyRoofs(scan, low, [south, west, north, east], step = 15) {
  const dy = step / 111320, dx = dy / Math.cos((((south + north) / 2) * Math.PI) / 180), wide = Math.ceil((east - west) / dx) + 1, high = Math.ceil((north - south) / dy) + 1;
  const old = new Float32Array(wide * high).fill(NaN), now = new Float32Array(wide * high).fill(NaN), patch = new Int32Array(wide * high), flatter = [0];
  for (let k = 0; k < old.length; k++) { const lat = south + Math.floor(k / wide) * dy, lon = west + (k % wide) * dx, z = scan(lat, lon); if (z === null || z === undefined) continue; old[k] = z; now[k] = low(lat, lon) ?? z; }
  const beside = (k) => [k % wide ? k - 1 : -1, (k + 1) % wide ? k + 1 : -1, k - wide, k + wide < old.length ? k + wide : -1].filter((q) => q >= 0);
  for (let from = 0; from < old.length; from++) {
    if (patch[from] || !(old[from] - now[from] > 1)) continue;
    const id = flatter.length, open = [from]; patch[from] = id; let gain = 0;
    for (let k; (k = open.pop()) !== undefined; ) for (const q of beside(k)) {
      if (old[q] - now[q] > 1) { if (!patch[q]) { patch[q] = id; open.push(q); } } else if (now[q] === now[q]) gain += Math.abs(old[k] - old[q]) - Math.abs(now[k] - now[q]);
    }
    flatter.push(gain);
  }
  return (lat, lon) => {
    const z = low(lat, lon), a = (lon - west) / dx, b = (lat - south) / dy, i = Math.round(a), j = Math.round(b);
    if (z === null || z === undefined || i < 0 || j < 0 || i >= wide || j >= high) return z;
    // The edge of a patch falls between two spots, so the spots around count too, the nearest first.
    const k = j * wide + i, id = patch[k] || beside(k).map((q) => patch[q]).find(Boolean);
    return id && flatter[id] <= 0 ? scan(lat, lon) : z;
  };
}

/** `spainGround` without the roofs that the agency's own model of the ground doesn't have. */
export async function spainOpenGround(box, say = () => {}) {
  say(`Reading ${sheetsFor(box).length} sheets of bare ground from Spain's mapping agency...`);
  const [scan, own] = await Promise.all([spainGround(box, say), sheetsOf(box, "https://servicios.idee.es/wcs-inspire/mdt", "Elevacion25830_5")]);
  return onlyRoofs(scan, lowerGround(scan, own), box);
}

const ringOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((p) => [p.lon, p.lat]);
const median = (l) => l.sort((a, b) => a - b)[l.length >> 1];
const STEP = 2.5;

/** The heights inside an outline in meters on the grid, with 0 for open ground. */
function within(ring, over) {
  const out = [], [xs, ys] = [0, 1].map((k) => ring.map((p) => p[k])), x1 = Math.max(...xs), y1 = Math.max(...ys);
  for (let y = Math.min(...ys) + STEP / 2; y < y1; y += STEP) for (let x = Math.min(...xs) + STEP / 2; x < x1; x += STEP) if (inside([x, y], ring)) out.push(over(x, y));
  return out;
}

/** What the flights can't tell: bare roofs, ruins, tents, and what was built since. */
const unsure = (t) => /^(roof|carport|ruins|construction|tent)$/.test(t.building ?? "") || Boolean(t.ruins || t.historic === "ruins") || parseInt(t.start_date?.match(/\d{4}/)?.[0] ?? "0", 10) >= NEWER;

/** Gives buildings without a height the middle one measured inside their outline. Returns how many got one. */
export function addMeasured(buildings, tops) {
  let added = 0;
  for (const b of buildings) {
    const t = b.tags ?? {}, line = ringOf(b);
    if (parseFloat(t.height) > 0 || unsure(t) || line.length < 4) continue;
    const all = within(line.map(tops.flat), tops.over), built = all.filter((m) => m >= LEAST);
    if (!built.length || built.length < all.length / 2) continue;
    const m = median(built);
    // Far more floors than the flights saw belong to a newer building on the same spot.
    if (parseFloat(t["building:levels"]) * 3 * 0.6 > m) continue;
    b.tags = { ...t, height: String(m) };
    b.middle = true;
    added++;
  }
  return added;
}

/** Lowers rooms and tanks on a roof onto the roof that was measured. The map often gives only their floor, which would leave them in the air above it. */
export function onRoofs(parts, buildings) {
  const from = (t) => parseFloat(t.min_height) || (parseFloat(t["building:min_level"]) || 0) * LEVEL, middle = (r) => [0, 1].map((k) => r.slice(1).reduce((s, p) => s + p[k], 0) / (r.length - 1));
  const all = parts.map((p) => ({ p, ring: ringOf(p) })).filter(({ ring }) => ring.length > 3).map((q) => ({ ...q, at: middle(q.ring) })).sort((a, b) => from(a.p.tags) - from(b.p.tags));
  for (const b of buildings) {
    if (!b.middle) continue;
    const ring = ringOf(b), [w, e, s, n] = [0, 1].flatMap((k) => [Math.min(...ring.map((p) => p[k])), Math.max(...ring.map((p) => p[k]))]);
    const mine = all.filter(({ at }) => at[0] >= w && at[0] <= e && at[1] >= s && at[1] <= n && inside(at, ring));
    for (const { p, at } of mine) {
      const t = p.tags, base = from(t), under = Math.max(parseFloat(b.tags.height), ...mine.filter((q) => q.p !== p && from(q.p.tags) < base && inside(at, q.ring)).map((q) => heightOf(q.p.tags, 0)[0]));
      if (t.height || t.min_height || base - under < 1) continue;
      p.tags = { ...t, min_height: String(under), height: String(Math.round((under + heightOf(t, 0)[0] - base) * 10) / 10) };
    }
  }
}

/** The smallest building to add, in squares of the survey: 60 square meters. */
const SMALL = 10;

/** Outlines of buildings that the survey saw and the map lacks. They follow squares of 2.5 m, so walls are good to about 2 m, and houses that touch come as one. */
export function missingFrom(tops, buildings) {
  const sheets = tops.sheets, [{ cell }] = sheets, west = Math.min(...sheets.map((s) => s.west)), north = Math.max(...sheets.map((s) => s.north)), wide = Math.ceil((Math.max(...sheets.map((s) => s.west + s.width * s.cell)) - west) / cell), tall = Math.ceil((north - Math.min(...sheets.map((s) => s.north - s.height * s.cell))) / cell);
  const up = new Int16Array(wide * tall), taken = new Uint8Array(wide * tall);
  for (let r = 0; r < tall; r++) for (let c = 0; c < wide; c++) up[r * wide + c] = tops.over(west + (c + 0.5) * cell, north - (r + 0.5) * cell);
  // The map's outlines, two squares wider, because the survey sees the eaves and the two can lie a little apart.
  for (const b of buildings) {
    const ring = ringOf(b).map(tops.flat).map(([x, y]) => [(x - west) / cell, (north - y) / cell]);
    if (ring.length < 4) continue;
    const [c0, c1, r0, r1] = [0, 1].flatMap((k) => [Math.min(...ring.map((p) => p[k])), Math.max(...ring.map((p) => p[k]))]);
    for (let r = Math.max(0, Math.floor(r0)); r <= Math.min(tall - 1, r1); r++) for (let c = Math.max(0, Math.floor(c0)); c <= Math.min(wide - 1, c1); c++) if (inside([c + 0.5, r + 0.5], ring)) taken[r * wide + c] = 1;
  }
  for (let round = 0; round < 2; round++) { const was = taken.slice(); for (let k = wide; k < was.length - wide; k++) if (was[k - 1] || was[k + 1] || was[k - wide] || was[k + wide]) taken[k] = 1; }
  const free = (k) => up[k] > LEAST && !taken[k], solid = new Uint8Array(up.length), seen = new Uint8Array(up.length), out = [];
  // Only what is at least three squares across is a building, and not the rim of one.
  for (let r = 1; r < tall - 1; r++) for (let c = 1; c < wide - 1; c++) { const k = r * wide + c; let all = true; for (let i = -1; i < 2 && all; i++) for (let j = -1; j < 2; j++) if (!free(k + i * wide + j)) { all = false; break; } if (all) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) solid[k + i * wide + j] = 1; }
  for (let start = 0; start < solid.length; start++) {
    if (!solid[start] || seen[start]) continue;
    const mine = [start], stack = [start];
    seen[start] = 1;
    // A step of more than 3 m in the roofs is where one building ends and another begins.
    while (stack.length) { const k = stack.pop(); for (const q of [k - 1, k + 1, k - wide, k + wide]) if (solid[q] && !seen[q] && Math.abs(up[q] - up[k]) <= 3) { seen[q] = 1; stack.push(q); mine.push(q); } }
    if (mine.length < SMALL) continue;
    const ring = around(mine, wide);
    if (ring.length >= 4) out.push({ ring: ring.map(([c, r]) => tops.spot(west + c * cell, north - r * cell)), m: median(mine.map((k) => up[k])), main: true });
  }
  return out;
}

/** The outer edge of a group of squares, with its stairs made straight. */
function around(mine, wide) {
  const on = new Set(mine), next = new Map(), add = (a, b, c, d) => { const k = `${a},${b}`; (next.get(k) ?? next.set(k, []).get(k)).push([c, d]); };
  for (const k of mine) { const c = k % wide, r = Math.floor(k / wide); if (!on.has(k - wide)) add(c, r, c + 1, r); if (!on.has(k + 1)) add(c + 1, r, c + 1, r + 1); if (!on.has(k + wide)) add(c + 1, r + 1, c, r + 1); if (!on.has(k - 1)) add(c, r + 1, c, r); }
  let best = [], most = 0;
  for (const [from] of next) while (next.get(from)?.length) {
    const line = [];
    for (let k = from; ; ) { const q = next.get(k)?.pop(); if (!q) break; line.push(q); k = q.join(); if (k === from) break; }
    const size = Math.abs(line.reduce((s, [x, y], i) => { const [a, b] = line[(i + 1) % line.length]; return s + x * b - a * y; }, 0));
    if (size > most) [best, most] = [line, size];
  }
  // Courtyards are smaller than the edge around them, so the largest line is the outer one.
  const far = best.reduce((n, p, i) => (Math.hypot(p[0] - best[0][0], p[1] - best[0][1]) > Math.hypot(best[n][0] - best[0][0], best[n][1] - best[0][1]) ? i : n), 0);
  const corner = (line) => { let off = 0, at = 0; const [a, b] = [line[0], line.at(-1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; line.forEach((p, i) => { const d = Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / long; if (d > off) [off, at] = [d, i]; }); return off > 1.1 ? [...corner(line.slice(0, at + 1)).slice(0, -1), ...corner(line.slice(at))] : [a, b]; };
  const ring = [...corner(best.slice(0, far + 1)).slice(0, -1), ...corner([...best.slice(far), best[0]]).slice(0, -1)];
  // The walk can start in the middle of a wall.
  return ring.filter((p, i) => { const a = ring.at(i - 1), b = ring[(i + 1) % ring.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / long > 0.3; });
}

/** How far the edge of a road's bridge can lie from the middle of the road, in meters. */
const DECK = 12;

/** What the map draws as water, as `scene.mjs` does: also docks and open-air pools, and not what is dry for part of the year. */
const isWater = (t = {}) => ((t.natural === "water" || t.water === "reflecting_pool") && t.intermittent !== "yes") || (t.waterway === "dock" && !/^(dry|graving|floating)/.test(t.dock ?? "")) || (t.leisure === "swimming_pool" && t.location !== "indoor" && t.location !== "roof" && t.covered !== "yes");

/** The squares of 2 m inside an outline of [longitude, latitude], as their middles. */
function squares(ring) {
  const [w, e, s, n] = [0, 1].flatMap((k) => [Math.min(...ring.map((p) => p[k])), Math.max(...ring.map((p) => p[k]))]), up = 2 / 111320, side = up / Math.cos((s * Math.PI) / 180), out = [];
  for (let y = s + up / 2; y < n; y += up) for (let x = w + side / 2; x < e; x += side) if (inside([x, y], ring)) out.push([x, y]);
  return out;
}

/** Whether a spot of [longitude, latitude] lies in the sea, which the map draws only by its coastline. `box` is the map's own. Null where no coast reaches it. */
function seaIn(ground, [s, w, n, e]) {
  const half = ((n - s) * 111320) / 2, to = ([lon, lat]) => [((2 * (lon - w)) / (e - w) - 1) * half, ((2 * (lat - s)) / (n - s) - 1) * half];
  const land = landFrom(ground.filter((g) => g.tags?.natural === "coastline" && g.geometry).map((g) => g.geometry.filter(Boolean).map((p) => to([p.lon, p.lat]))), half);
  return land?.length ? (q) => { const p = to(q); return p.every((v) => Math.abs(v) < half) && !land.some((ring) => inside(p, ring)); } : null;
}

/** Leaves out boats, cranes and bridges, which the survey took for buildings, and whatever else lies more than half in the water. `ground` is the map's own water, coast and roads. */
export function ashore(houses, ground, box) {
  const lines = (list) => list.map((l) => l.filter(Boolean).map((p) => (Array.isArray(p) ? p : [p.lon, p.lat]))).filter((l) => l.length > 1).map((line) => ({ line, box: [0, 1].flatMap((k) => [Math.min(...line.map((p) => p[k])), Math.max(...line.map((p) => p[k]))]) }));
  const areas = ground.filter((e) => isWater(e.tags)), members = areas.flatMap((e) => e.members ?? []);
  const wet = lines([...areas.filter((e) => e.geometry).map((e) => e.geometry), ...areas.filter((e) => e.members).flatMap((e) => ringsOf(e.members))]);
  const dry = lines(ringsOf(members.filter((m) => m.role === "inner").map((m) => ({ ...m, role: "outer" }))));
  const sea = box ? seaIn(ground, box) : null, piers = sea ? lines(ground.filter((e) => e.tags?.man_made === "pier").flatMap((e) => (e.members ? ringsOf(e.members) : e.geometry ? [e.geometry] : []))).filter(({ line }) => line[0].join() === line.at(-1).join()) : [];
  const roads = lines(ground.filter((e) => e.geometry && e.tags?.bridge && e.tags.bridge !== "no" && (e.tags.highway || e.tags.railway)).map((e) => e.geometry));
  const holds = (list, q) => list.some(({ line, box: [w, e, s, n] }) => q[0] >= w && q[0] <= e && q[1] >= s && q[1] <= n && inside(q, line));
  const near = ([lon, lat]) => {
    const wide = 111320 * Math.cos((lat * Math.PI) / 180), spare = DECK / 80000;
    return roads.some(({ line, box: [w, e, s, n] }) => lon > w - spare && lon < e + spare && lat > s - spare && lat < n + spare && line.some((b, i) => {
      if (!i) return false;
      const [ax, ay, bx, by] = [line[i - 1], b].flatMap((p) => [(p[0] - lon) * wide, (p[1] - lat) * 111320]), dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(ax + dx * t, ay + dy * t) < DECK;
    }));
  };
  const swims = (ring) => {
    const [w, e, s, n] = [0, 1].flatMap((k) => [Math.min(...ring.map((p) => p[k])), Math.max(...ring.map((p) => p[k]))]), by = wet.filter(({ box: [a, b, c, d] }) => a < e && b > w && c < n && d > s);
    if (!by.length && !sea) return false;
    const all = squares(ring);
    return all.filter((q) => (holds(by, q) && !holds(dry, q)) || (sea?.(q) && !holds(piers, q))).length > all.length / 2;
  };
  return houses.filter(({ ring }) => !swims(ring) && !near([0, 1].map((k) => ring.reduce((t, p) => t + p[k], 0) / ring.length)));
}

/** Heights for the map's buildings, and the buildings it lacks, as `roofs` in a place's file in `cities/`. */
export const spainRoofs = async (buildings, box, { drawn = [], ground = [], say } = {}) => {
  const tops = await spainTops(box, say), houses = ashore(missingFrom(tops, buildings), ground, box);
  say?.(`The laser scan has ${houses.length} buildings here that OpenStreetMap lacks.`);
  const added = addMeasured(buildings, tops);
  onRoofs(drawn, buildings);
  return { added, houses };
};

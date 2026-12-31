// Auckland's ground, roofs and trees from the city's laser scan of 2024, and its aerial photos of 2024 and 2025. Toitū Te Whenua LINZ keeps both as public files (CC BY 4.0), in the same form as Fiordland's.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { decksIn } from "./england.mjs";
import { boxOf, insideOf, METERS, middle, project, simplify, tidy } from "./geo.mjs";
import { remeasured, trusted, withoutTrees } from "./lidarbc.mjs";
import { folds } from "./mansard.mjs";
import { cells, towersOf } from "./measure.mjs";
import { cacheDir, getBytes } from "./net.mjs";
import { levelsOf, nztm, openSurvey, sheetAt, unpackTile } from "./newzealand.mjs";
import { fitRoofs } from "./prague.mjs";
import { EMPTY, lowered, roughness, treesIn } from "./scotland.mjs";
import { solemn } from "./sections.mjs";
import { clipBox } from "./shapes.mjs";

/** Around the center, [south, west, north, east]. */
export const AUCKLAND = [-36.95, 174.64, -36.76, 174.9];
const HEIGHTS = "https://nz-elevation.s3-ap-southeast-2.amazonaws.com/auckland/auckland-part-1_2024", LAYERS = { ground: "dem_1m", top: "dsm_1m" };
export const SCAN = { name: "Toitū Te Whenua LINZ, Auckland Part 1 LiDAR 1 m (2024), by Woolpert and Regional Software Holdings Limited, edited by OpenCities", license: "CC BY 4.0", url: "https://github.com/linz/elevation" };

const IMAGES = "https://nz-imagery.s3-ap-southeast-2.amazonaws.com", PHOTO = { from: `${IMAGES}/auckland/auckland_2024_0.075m/rgb/2193`, scale: 1000, cell: 0.075, photo: true };
export const AUCKLAND_PHOTO = { name: "Auckland Council and Toitū Te Whenua LINZ, Auckland 0.075 m Urban Aerial Photos (2024-2025), by Aerial Surveys, with the country beyond from the LINZ 10 m Satellite Imagery (2024-2025), edited by OpenCities", license: "CC BY 4.0", url: "https://github.com/linz/imagery" };

/** Runs jobs a few at a time, to be polite. */
async function politely(jobs, at = 6) { const list = [...jobs]; await Promise.all(Array.from({ length: at }, async () => { for (let job; (job = list.shift()); ) await job(); })); }
/** A piece of a file, or null when there is no such file, as out at sea. A piece that was cut off is asked for again, and never kept. */
export const pieceOf = (url) => (from, long) => getBytes(url, { range: [from, long], timeout: 60_000, tries: 6, whole: (b) => b.length === long });
async function headOf(url) {
  // The smallest files are shorter than this.
  try { return await getBytes(url, { range: [0, 65_536], timeout: 60_000, tries: 6 }); } catch (e) { if (/answered 404/.test(e.message)) return null; throw e; }
}

/** Where a grid is kept on disk. */
export const gridFile = (layer, center, half) => join(cacheDir, `auckland-${createHash("sha256").update(JSON.stringify([layer, center, half])).digest("hex").slice(0, 20)}.bin`);
/** Heights in decimeters above the sea on a square grid around a center, a spot every meter, row by row from the northwest. The grid is kept on disk, because unpacking it takes a while. */
export async function heights(layer, center, half) {
  const n = half * 2, file = gridFile(layer, center, half);
  if (existsSync(file)) { const b = readFileSync(file); if (b.length === n * n * 2) return { up: new Int16Array(b.buffer, b.byteOffset, n * n), n, half }; }
  // The two grids are turned against each other by a degree, and hardly curved over 100 m, so only every 100 m is worked out in full.
  const kx = METERS * Math.cos((center[0] * Math.PI) / 180), STEP = 100, wide = Math.ceil(n / STEP) + 1, knots = Array.from({ length: wide * wide }, (_, k) => nztm(center[0] + (half - Math.floor(k / wide) * STEP - 0.5) / METERS, center[1] + ((k % wide) * STEP + 0.5 - half) / kx));
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [e, f] of knots) { x0 = Math.min(x0, e); x1 = Math.max(x1, e); y0 = Math.min(y0, f); y1 = Math.max(y1, f); }
  x0 = Math.floor(x0) - 2; y1 = Math.ceil(y1) + 2;
  const across = Math.ceil(x1) + 2 - x0, down = y1 - Math.floor(y0) + 2, sheet = new Int16Array(across * down).fill(EMPTY), names = new Set();
  for (let e = x0; e < x0 + across + 4800; e += 4800) for (let f = y1; f > y1 - down - 7200; f -= 7200) names.add(sheetAt(Math.min(e, x0 + across), Math.max(f, y1 - down), 10_000));
  await politely([...names].map((name) => async () => {
    const url = `${HEIGHTS}/${LAYERS[layer]}/2193/${name}.tiff`, head = await headOf(url), piece = pieceOf(url);
    if (!head) return;
    const [l] = await levelsOf(head, piece), row = Math.ceil(l.width / l.tile);
    if (l.cell !== 1) throw new Error("Auckland's laser scan came back in another form.");
    await politely(l.starts.map((start, i) => async () => {
      const left = l.west + (i % row) * l.tile - x0, top = y1 - l.north + Math.floor(i / row) * l.tile;
      if (!l.sizes[i] || left >= across || top >= down || left + l.tile <= 0 || top + l.tile <= 0) return;
      const up = await unpackTile(await piece(start, l.sizes[i]), l.packing);
      for (let y = Math.max(0, -top); y < l.tile && top + y < down; y++) for (let x = Math.max(0, -left); x < l.tile && left + x < across; x++) { const v = up[y * l.tile + x]; if (!Number.isNaN(v)) sheet[(top + y) * across + left + x] = Math.round(v * 10); }
    }), 3);
  }), 3);
  const out = new Int16Array(n * n).fill(EMPTY);
  let known = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const c = Math.floor(i / STEP), r = Math.floor(j / STEP), u = (i - c * STEP) / STEP, v = (j - r * STEP) / STEP, k = r * wide + c, on = (m) => (knots[k][m] * (1 - u) + knots[k + 1][m] * u) * (1 - v) + (knots[k + wide][m] * (1 - u) + knots[k + wide + 1][m] * u) * v;
    const z = sheet[Math.floor(y1 - on(1)) * across + Math.floor(on(0) - x0)];
    if (z !== EMPTY) { out[j * n + i] = z; known++; }
  }
  if (!known) throw new Error("Auckland's laser scan has nothing here.");
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, Buffer.from(out.buffer));
  return { up: out, n, half };
}

/** The last grids, because the ground, the roofs and the trees are all read from the same ones. */
const kept = new Map();
const once = (key, make) => { if (!kept.has(key)) kept.set(key, make()); return kept.get(key); };
const around = ([s, w, n, e]) => ({ center: [(s + n) / 2, (w + e) / 2], half: Math.ceil(((n - s) * METERS) / 2) + 40 });
const groundOf = (center, half) => once(`ground ${center} ${half}`, () => heights("ground", center, half)), topOf = (center, half) => once(`top ${center} ${half}`, () => heights("top", center, half));
/** What stands above the ground on a square meter grid around a center, in decimeters. Where either grid has nothing, as over water, this has nothing. */
export const above = (center, half) => once(`above ${center} ${half}`, async () => {
  const { up: ground, n } = await groundOf(center, half), { up: top } = await topOf(center, half), up = new Int16Array(top.length);
  for (let k = 0; k < up.length; k++) up[k] = top[k] === EMPTY || ground[k] === EMPTY ? EMPTY : Math.max(0, top[k] - ground[k]);
  return { up, n, half };
});

/** The bare ground's height above the sea, for `ground` in a city's file. Null over water. */
export async function aucklandGround(box, say = () => {}) {
  say("Reading bare ground from Auckland's laser scan...");
  const { center, half } = around(box), { up, n } = await groundOf(center, half), kx = METERS * Math.cos((center[0] * Math.PI) / 180);
  return (lat, lon) => {
    const c = Math.floor((lon - center[1]) * kx + half), r = Math.floor(half - (lat - center[0]) * METERS), seen = [];
    for (let j = r - 2; j <= r + 2; j += 2) for (let i = c - 2; i <= c + 2; i += 2) if (i >= 0 && j >= 0 && i < n && j < n && up[j * n + i] !== EMPTY) seen.push(up[j * n + i]);
    return seen.length ? Math.max(0, seen.sort((a, b) => a - b)[seen.length >> 1] / 10) : null;
  };
}
/** How high raised roads stand, for `bridges` in a city's file: the laser scan sees the top of each. The Harbour Bridge's deck is 46 m above the sea, so more than the usual height still counts as a bridge. A crown or the road above can hide one, which `doubt` says. */
export async function aucklandDecks(box, say = () => {}) {
  say("Reading the heights of raised roads from Auckland's laser scan...");
  const { center, half } = around(box), kx = METERS * Math.cos((center[0] * Math.PI) / 180), at = decksIn(await groundOf(center, half), await topOf(center, half), { half, low: 0, tallest: 48 });
  return Object.assign((lat, lon, expected) => at((lon - center[1]) * kx, (lat - center[0]) * METERS, expected), { doubt: true });
}
/** The same ground around one spot, for `finer` in a city's file: from meters east and north of it. */
export async function aucklandFine(center, half) {
  const { up, n, half: wide } = await heights("ground", center, Math.ceil(half) + 4);
  return (x, y) => { const c = Math.floor(x + wide), r = Math.floor(wide - y), v = c >= 0 && r >= 0 && c < n && r < n ? up[r * n + c] : EMPTY; return v === EMPTY ? undefined : Math.max(0, v / 10); };
}

/** The colors that iron roofs are painted here, and those of clay and concrete tiles. The photo says which one is nearest. */
const PAINTS = ["#e4e4df", "#c3c5c3", "#a2a5a5", "#7f8385", "#5c6165", "#454a4f", "#9c4a3c", "#b0654a", "#7d4438", "#5f7a66", "#86988a", "#8d7c69", "#6b7f92"].map((hex) => ({ hex, rgb: [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) }));
/** The nearest of those colors. How strongly a roof is colored counts more than how bright it is, because brightness depends on where the sun stood. */
export function paintOf([r, g, b]) {
  const light = (r + g + b) / 3, far = ([x, y, z]) => { const l = (x + y + z) / 3; return Math.abs(l - light) * 0.6 + Math.hypot(x - l - (r - light), y - l - (g - light), z - l - (b - light)) * 1.6; };
  return PAINTS.reduce((best, p) => (far(p.rgb) < far(best.rgb) ? p : best)).hex;
}
/** What gives a roof its color, from the photo at one spot every 2 m. The sunny half of a roof has its real color. */
async function painter([lat0, lon0], half) {
  const n = half, kx = METERS * Math.cos((lat0 * Math.PI) / 180), box = [lat0 - half / METERS, lon0 - half / kx, lat0 + half / METERS, lon0 + half / kx], at = await openSurvey(PHOTO, box, 1.2), photo = new Uint8Array(n * n * 3);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const own = at(...nztm(lat0 + (half - r * 2 - 1) / METERS, lon0 + (c * 2 + 1 - half) / kx)); if (own) photo.set(own, (r * n + c) * 3); }
  return (spots) => {
    const seen = spots.map(([c, r]) => { const k = ((r >> 1) * n + (c >> 1)) * 3; return [photo[k], photo[k + 1], photo[k + 2]]; }).filter(([r, g, b]) => r + g + b > 30).sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]), sunny = seen.slice(seen.length >> 1);
    return sunny.length ? paintOf([0, 1, 2].map((k) => sunny.reduce((s, q) => s + q[k], 0) / sunny.length)) : "";
  };
}

/** Buildings that OpenStreetMap maps a second time, under or inside the one that stays: an unnamed block, a car park, a bicycle room below a school, a house, a second congregation in the same church, a bandstand and the room below it, a pharmacy below flats, a café in a university building, and a silo on its base. */
const TWICE = new Set(["w331970451", "w756441006", "w1351407777", "w1376627923", "w681023714", "w221116595", "w1220615032", "w676700633", "w1007204918"]);
/** Podiums, and an old mill, whose tower is a building of its own on the map. The scan would give them the tower's height, so this is the height of their roof beside the tower, in meters. The first is the tower itself, whose crown starts at the height that the map gives. */
const PODIUMS = { w911415559: 97, w147110875: 23, w154089923: 15.2, w355454632: 5.9, w911415561: 24 };
/** Outlines on the map where the scan and the photo both show open ground: yards, lanes, lawns, open car parks, building sites and roofs of rooms below the street. */
const OPEN = new Set(["w489564821", "w435120518", "w810172301", "w1323814079", "w1323814080", "w1085497991", "w154089924", "w332103873", "w329763866", "w1428889273", "w1594184656", "w965462505", "w605697527", "w130123054", "w976923470", "w978894496", "w983755679", "w331964316", "w331964331", "w1190302431", "w989238221", "w174389180", "w974947963"]);
/** Parking decks and roofs that the scan took for the ground, so the map's ground already rises to them. What stands above that, in meters: a low wall around a deck. */
const DECKS = { r12738128: 1, w316742569: 1, w147112326: 1, w1064269868: 1, w1526009755: 1, w260084109: 1, w147112329: 4 };
const keyOf = (b) => b.type[0] + b.id;
/** What was finished after the scan, which was flown until June 2024. OpenStreetMap doesn't say when the one named here was. */
const LATER = new Set(["w1595202534"]), isLater = (b) => LATER.has(keyOf(b)) || b.tags?.building === "construction" || parseInt(b.tags?.start_date ?? b.tags?.opening_date) >= 2024;
/** Leaves off what is mapped twice or isn't there, and gives podiums and decks their own height. Returns the buildings that still need the scan. */
export function undoubled(buildings) {
  const own = { ...PODIUMS, ...DECKS };
  for (let i = buildings.length - 1; i >= 0; i--) if (TWICE.has(keyOf(buildings[i])) || OPEN.has(keyOf(buildings[i]))) buildings.splice(i, 1);
  for (const b of buildings) if (own[keyOf(b)]) { b.tags.height = String(own[keyOf(b)]); b.middle = "rough"; delete b.tags["building:levels"]; }
  return buildings.filter((b) => !own[keyOf(b)]);
}
/** The outline of a building or a section, in half meters east and north, and what the scan saw inside it in meters, lowest first. A courtyard doesn't count. */
const ringsOf = (b, role) => (b.geometry ? (role === "outer" ? [b.geometry] : []) : (b.members ?? []).filter((m) => m.role === role).map((m) => m.geometry ?? []));
const outlineOf = (b, to) => tidy(ringsOf(b, "outer").flat().filter(Boolean).map(to));
function spotsIn(b, ring, { up, n, half, center }) {
  const { to } = project(center), spots = new Map();
  if (ring) cells(ring, half, n, (k, c, r) => { if (up[k] !== EMPTY) spots.set(k, [(c + 0.5 - half) * 2, (half - r - 0.5) * 2, up[k] / 10, k]); });
  for (const line of ringsOf(b, "inner")) { const yard = tidy(line.filter(Boolean).map(to)); if (yard) cells(yard, half, n, (k) => spots.delete(k)); }
  return [...spots.values()].sort((p, q) => p[2] - q[2]);
}
const at = (spots, share) => spots[Math.min(spots.length - 1, Math.floor(spots.length * share))][2];

/** Whether a building was finished after the scan, which saw only the ground, a building site or a crane there. Many towers already stood at their full height, so the scan still measures those. */
export function unseen(b, grid) {
  if (!isLater(b)) return false;
  const { to } = project(grid.center), spots = spotsIn(b, outlineOf(b, to), grid);
  return !spots.length || at(spots, 0.25) < 5 || at(spots, 0.5) < (parseFloat(b.tags?.["building:levels"]) || 0) * 2.4;
}

/** Takes away heights on the map that the scan shows to be wrong, as for a house of 8 m that is said to be 2 m tall. A roof drawn on top of a tower comes down to the highest point that the scan saw there. Any other section gets its measured height: the middle of a flat one, and the ridge of one with a roof. On a small turret the middle counts there too, because its edge may belong to the tower beside it. */
export function corrected(buildings, sections, grid) {
  const { to } = project(grid.center), seenIn = (b) => { const seen = spotsIn(b, outlineOf(b, to), grid); return seen.length < 40 ? null : seen; };
  for (const b of buildings) { const t = b.tags ?? {}, said = parseFloat(t.height), seen = said && seenIn(b); if (seen && at(seen, 0.5) > said * 1.6 + 1.5) delete t.height; }
  for (const b of sections) {
    const t = b.tags ?? {}, said = parseFloat(t.height);
    if (t["building:part"] === "roof") {
      const seen = said && seenIn(b), top = seen && seen.at(-1)[2];
      if (seen && said > top + 8) { t.min_height = String(Math.max(0, Math.min(parseFloat(t.min_height) || 0, top - (parseFloat(t["roof:height"]) || 0)))); t.height = top.toFixed(1); }
      continue;
    }
    const drawn = said || (parseFloat(t["building:levels"]) || 0) * 3.4, shaped = t["roof:shape"] && t["roof:shape"] !== "flat";
    if (!drawn || t["building:part"] === "no" || t["building:part"] === "steps" || isLater(b)) continue;
    const seen = spotsIn(b, outlineOf(b, to), grid);
    if (seen.length < 20) continue;
    const top = at(seen, shaped && seen.length > 60 ? 0.9 : 0.5), base = parseFloat(t.min_height) || (parseFloat(t["building:min_level"]) || 0) * 3.4;
    if (Math.abs(top - drawn) > 2 && top > base + 2) { t.height = top.toFixed(1); delete t["building:levels"]; }
  }
}

/** A crown stands on its tower again where the scan found the tower lower than the map says, and would otherwise float a few meters above it. */
export function landed(sections, center) {
  const { to } = project(center), all = sections.map((b) => ({ tags: b.tags, ring: outlineOf(b, to) })).filter((s) => s.tags && s.ring);
  for (const { tags: t, ring } of all) {
    const from = t["building:part"] === "roof" ? parseFloat(t.min_height) : 0;
    if (!from) continue;
    const mid = middle(ring), tops = all.filter((o) => o.tags !== t && parseFloat(o.tags.height) <= from && insideOf(o.ring)(mid)).map((o) => parseFloat(o.tags.height)), top = Math.max(...tops);
    if (from - top < 8) t.min_height = String(top);
  }
}

/** How high a measured roof stands on average, over its gutter. On an outline with many corners the site draws a steep roof lower, or flat, so that its slopes don't cross. */
function heightOver(ring, { rise, shape }) {
  if (shape !== 5) return rise / 2;
  const shown = [1, 0.7, 0.45, 0.25].map((k) => rise * k).find((r) => r > 1 && !folds(ring, 0, r));
  return shown ? shown * 0.6 : rise * 0.4;
}
/** How far a drawing is from the scan, in meters: the average over all spots, where one that is over 25 m off counts as 25. */
const missOf = (spots, drawn) => spots.reduce((s, q) => s + Math.min(25, Math.abs(q[2] - drawn(q))), 0) / spots.length;

/** A tower on a building: its outline, cut to that of the building, and the roof that fits its spots better, flat or with one ridge along it. A church gets the ridge more readily. */
function towerOf(ring, r, spots, church) {
  const [o, p, , q] = r, long = Math.hypot(p[0] - o[0], p[1] - o[1]), wide = Math.hypot(q[0] - o[0], q[1] - o[1]), a = [(p[0] - o[0]) / long, (p[1] - o[1]) / long];
  const turned = ([x, y]) => [(x - o[0]) * a[0] + (y - o[1]) * a[1], (y - o[1]) * a[0] - (x - o[0]) * a[1]], back = ([u, v]) => [Math.round(o[0] + u * a[0] - v * a[1]), Math.round(o[1] + u * a[1] + v * a[0])];
  const whole = clipBox(ring.map(turned), [0, 0, long, wide]), line = whole && tidy(whole.map(back)), on = line && insideOf(line), mine = line ? spots.filter(on) : [];
  if (mine.length < 40) return null;
  const top = at(mine, 0.5), ridge = at(mine, 0.95), rise = Math.min(ridge - at(mine, 0.1), Math.min(long, wide) * 0.45), [n, half] = long >= wide ? [1, wide / 2] : [0, long / 2];
  const slope = (s) => ridge - (rise * Math.abs(turned(s)[n] - half)) / half;
  return rise > (church ? 2 : 3) && missOf(mine, slope) < missOf(mine, () => top) * (church ? 0.95 : 0.75) ? { line, on, top: ridge, rise, tall: slope } : { line, on, top, tall: () => top };
}

/** Compares each building with the scan, spot by spot, and draws it anew where that is much closer. There are five things to mend:
 * - A tower drawn as wide as its podium becomes a low building with the tower on it as sections.
 * - Where the map draws that tower as a section itself, only the podium comes down.
 * - A strip of the tower next door no longer lifts a whole roof.
 * - A flat roof at a wrong height gets the height of its middle.
 * - A steep roof that the site has to lower, as on most churches, gets a higher gutter, so that the building keeps its height.
 * A page gives none of these heights, because they are not the building's top. Returns the sections, with the new ones. */
export function settled(buildings, sections, drawn, grid) {
  const { to, from } = project(grid.center), { up, n } = grid, own = new Map(), CELL = 80, cell = ([x, y]) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;
  for (const s of sections) { const id = Math.floor(s.id / 100); own.set(id, [...(own.get(id) ?? []), s]); }
  // The map's own sections, as far as they have a height and so are drawn.
  const mapped = new Map();
  for (const p of drawn) {
    const t = p.tags ?? {}, top = parseFloat(t.height) || (parseFloat(t["building:levels"]) || 0) * 3.4, ring = top && t["building:part"] !== "no" ? outlineOf(p, to) : null;
    if (ring) { const m = middle(ring); mapped.set(cell(m), [...(mapped.get(cell(m)) ?? []), { m, ring, on: insideOf(ring), top }]); }
  }
  const gone = new Set(), added = [];
  for (const b of buildings) {
    const t = b.tags ?? {}, said = parseFloat(t.height) || (parseFloat(t["building:levels"]) || 0) * 3.4, { official } = b, ring = outlineOf(b, to);
    if (!ring || /^(roof|carport|bridge|houseboat|grandstand)$/.test(t.building) || !(official?.rise || said)) continue;
    const spots = spotsIn(b, ring, grid), pieces = own.get(b.id) ?? [];
    // Where most of it is open ground, there is no roof to measure.
    if (spots.length < 40 || at(spots, 0.65) < 2) continue;
    const [x0, y0, x1, y1] = boxOf(ring), on = insideOf(ring), theirs = [];
    for (let x = Math.floor(x0 / CELL); x <= Math.floor(x1 / CELL); x++) for (let y = Math.floor(y0 / CELL); y <= Math.floor(y1 / CELL); y++) for (const s of mapped.get(`${x},${y}`) ?? []) if (on(s.m) && s.ring.filter(([a, b]) => on([a + (s.m[0] - a) * 0.06, b + (s.m[1] - b) * 0.06])).length >= s.ring.length * 0.6) theirs.push(s);
    // A podium's height isn't that of the tower on it, and neither is one that has no room for its floors.
    const tallest = official?.rise ? official.eaves + official.rise : parseFloat(t.height) || 0;
    if (theirs.some((s) => s.top > tallest + 3) || tallest < (parseFloat(t["building:levels"]) || 0) * 2.4) b.middle ??= "rough";
    const rest = theirs.length ? spots.filter((q) => !theirs.some((s) => s.on(q))) : spots;
    // Drawn in sections nearly everywhere, it has no block of its own.
    if (rest.length < Math.max(40, spots.length * 0.2)) continue;
    const outline = tidy(simplify(ring, 0.7)) ?? ring, over = official?.rise ? heightOver(outline, official) : 0, flat = official?.rise ? (t["roof:shape"] ? official.eaves : official.eaves + over) : said;
    const topOn = (list) => (q) => list.reduce((h, s) => (s.top > h && s.on(q) ? Math.max(h, s.tall?.(q) ?? s.top) : h), 0), onTheirs = new Map(spots.map((q) => [q, topOn(theirs)(q)]));
    const standing = topOn(pieces.map((s) => ({ on: insideOf(outlineOf(s, to)), top: parseFloat(s.tags.height) }))), miss = missOf(spots, (q) => Math.max(flat, onTheirs.get(q), standing(q)));
    if (miss < 3) continue;
    const mid = at(rest, 0.5), choices = [{ miss: missOf(spots, (q) => Math.max(mid, onTheirs.get(q))), low: mid }];
    // Two levels, split where that explains the most.
    let sum = 0, best = 0, cut = 0;
    const all = rest.reduce((s, q) => s + q[2], 0), m = rest.length;
    for (let i = 1; i < m; i++) { sum += rest[i - 1][2]; const gap = (all - sum) / (m - i) - sum / i, score = i * (m - i) * gap * gap; if (score > best) [best, cut] = [score, i]; }
    const low = rest[cut >> 1][2], high = rest.slice(cut), rough = high.map((q) => roughness(up, n, q[3])).sort((a, b) => a - b);
    // Leaves are uneven, and a roof isn't.
    if (rest[(cut + m) >> 1][2] - low > 6 && rough[rough.length >> 1] < 3.5) {
      const towers = towersOf(ring, high).map((r) => towerOf(ring, r, high, solemn(t))).filter(Boolean);
      if (towers.length) choices.push({ miss: missOf(spots, (q) => Math.max(low, onTheirs.get(q), topOn(towers)(q))), low, towers });
    }
    const pick = choices.sort((a, b) => a.miss - b.miss)[0];
    if (pick.miss > miss * 0.75) continue;
    for (const s of pieces) if (pick.towers || theirs.length || parseFloat(s.tags.height) < pick.low + 2) gone.add(s); else if (parseFloat(s.tags.min_height) > pick.low) s.tags.min_height = Math.max(0, pick.low - 1).toFixed(1);
    b.middle = "rough";
    // Its own roof stays, at the right height, where one level is enough for it and the scan sees a slope.
    const spread = at(spots, 0.9) - at(spots, 0.1);
    if (!pick.towers && !theirs.length && official?.rise && !t["roof:shape"] && spread > official.rise * 0.3 && spread < official.rise + 8 && Math.abs(over - (official.shape === 5 ? official.rise * 0.4 : 0)) > 0.01) { official.eaves = Math.max(2, pick.low - over); delete t.height; continue; }
    const height = Math.max(2, pick.low).toFixed(1), extra = (tags, shape, k) => added.push({ ...shape, id: b.id * 100 + k, typical: true, tags: { "building:part": "yes", ...tags } }), towers = pick.towers ?? [];
    delete b.official; delete t["building:levels"]; t.height = height;
    towers.forEach(({ line, top, rise }, k) => extra({ height: top.toFixed(1), ...(rise && { "roof:shape": "gabled", "roof:height": rise.toFixed(1) }) }, { type: "way", geometry: [...line, line[0]].map(from) }, 50 + k));
    // Sections that cover most of a building replace it, so its podium becomes one too.
    if (spots.filter((q) => onTheirs.get(q) || topOn(towers)(q)).length > spots.length * 0.5) extra({ height }, { type: b.type, geometry: b.geometry, members: b.members }, 99);
  }
  return [...sections.filter((s) => !gone.has(s)), ...added];
}

/** Every building's height and roof from the laser scan, and its roof's color from the photo. Trees that hang over a house don't become spires. */
export async function aucklandRoofs(all, box, { center, drawn = [], say = () => {} }) {
  say("Reading roofs from Auckland's laser scan...");
  const { half } = around(box), grid = { ...(await above(center, half)), center }, paint = await painter(center, half);
  const buildings = undoubled(all).filter((b) => !unseen(b, grid));
  corrected(buildings, drawn, grid);
  remeasured(drawn, grid);
  landed(drawn, center);
  const back = trusted(buildings, grid), fitted = lowered(buildings, fitRoofs(buildings, { ...grid, drawn, say, paint, whose: "laser scan", newer: true, stepped: true }));
  back(fitted.sections);
  return { ...fitted, sections: settled(buildings, withoutTrees(fitted.sections, buildings, grid), drawn, grid) };
}

/** The map itself, for whoever asks for the trees without a box. All of `AUCKLAND` would need too much memory. */
const MAP = [-36.888, 174.7245, -36.812, 174.8195];
/** Treetops in the laser scan. */
export async function aucklandTrees(box = MAP, options) { const { center, half } = around(box); return treesIn(await above(center, half), center, options); }

const SEA = [70, 96, 98];
/** How bright land is on average in the satellite's photo. */
const MIDDLE = 123;
/** The satellite's colors, as soft as those of the council's photo of the same ground: half as strong, and with less between light and dark. */
export const softened = (c) => { const l = (c[0] + c[1] + c[2]) / 3; return c.map((v) => MIDDLE + (l - MIDDLE) * 0.6 + (v - l) * 0.5); };
/** One photo of a box of [west, south, east, north], for `read` in `PHOTOS`. The widest, of the country beyond the map, comes from the satellite. Where nothing was photographed is the sea. */
export async function aucklandPhoto([w, s, e, n], size) {
  const tall = (n - s) * METERS, cell = tall / size, wide = tall > 25_000, at = await openSurvey(wide ? "satellite" : PHOTO, [s, w, n, e], cell), color = (v) => (v && wide ? softened(v) : v ?? SEA), out = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) out.set(color(at(...nztm(n - ((y + 0.5) / size) * (n - s), w + ((x + 0.5) / size) * (e - w)))).map((v) => Math.min(255, Math.max(0, Math.round(v)))), (y * size + x) * 3);
  return sharp(out, { raw: { width: size, height: size, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
}

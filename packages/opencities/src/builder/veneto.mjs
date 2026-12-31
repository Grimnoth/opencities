// Buildings and footbridges from the topographic database (1:2,000, surveyed from photos of 2010) of Italy's Veneto region, under the IODL 2.0.
// Each building is cut into volumes. A volume says how high above the sea its foot, its gutter and the top of its roof are, so a roof's rise is measured too.
import { area, boxOf, inside, middle, project, tidy } from "./geo.mjs";
import { formOf, readShapes, readTable } from "./lazio.mjs";
import { getBytes } from "./net.mjs";
import { filesIn } from "./poland.mjs";
import { solemn } from "./sections.mjs";
import { isUndrawn } from "./undrawn.mjs";

export const DBGT = { name: "Regione del Veneto – L.R. n. 28/76 – Formazione della Carta Tecnica Regionale, edited by OpenCities", license: "IODL 2.0", url: "https://idt2.regione.veneto.it/geoportal/rest/document?id=r_veneto:c0101101_LOTTI_DBGT" };
const fileOf = (lot) => `https://idt2.regione.veneto.it/idt/download/layerDownload/downloadGeoDBT?${new URLSearchParams({ lotto: lot, rif: "ETRF2000", type: "aree" })}`;
/** The list of files stands at the very end of a zip, so one that was cut short has none. The server also answers a wrong question with a page of text. */
export const isWhole = (zip) => zip.length > 1e6 && zip.readUInt32LE(0) === 0x04034b50 && zip.subarray(-70_000).includes(Buffer.from([0x50, 0x4b, 5, 6]));

const lots = new Map();
/** Opens one layer of a lot, such as the volumes of buildings, as its shapes and a function for their fields. A layer that lost its end stops with an error. */
async function layer(lot, name, say) {
  if (!lots.has(lot)) {
    say("Reading buildings and bridges from the Veneto region's own map...");
    lots.set(lot, getBytes(fileOf(lot), { whole: isWhole, timeout: 1_800_000 }).then(filesIn));
  }
  const files = await lots.get(lot), open = (ending) => { const f = files.find((q) => q.name.endsWith(`/${name}.${ending}`)); if (!f) throw new Error(`The Veneto region's file has no ${name}.${ending}`); return f.read(); };
  return opened(open("shp"), open("dbf"), name);
}
/** The two files of a layer, once both are as long as they say. */
export function opened(shapes, table, name = "layer") {
  if (shapes.length < 100 || shapes.readInt32BE(24) * 2 !== shapes.length || table.length < table.readUInt16LE(8) + table.readUInt32LE(4) * table.readUInt16LE(10)) throw new Error(`The Veneto region's ${name} was cut short`);
  return { shapes, field: readTable(table) };
}
const within = ([s, w, n, e]) => ([lon, lat]) => lat > s && lat < n && lon > w && lon < e;
/** Also a long bridge that starts outside the map, such as one from the mainland. */
export const touches = ([s, w, n, e]) => ([x0, y0], [x1, y1]) => y1 > s && y0 < n && x1 > w && x0 < e;
const open = (r) => r.slice(0, -1).map(([x, y]) => [x, y]);

/** What stands low or open on the map, and gets no roof from the survey. */
const FLAT_ONES = /^(roof|ship|boat|houseboat|bridge|portal|column|carport|greenhouse)$/;
/** The biggest lantern or spire that a church can miss, in square meters. */
const SMALL = 60;
/** Above this many meters the viewer gives some houses long bands of windows. */
const TALL = 18;
/** What a volume stands on. Anything else hangs over an alley, a portico or a loggia, so its foot is not the ground. */
const ON_THE_GROUND = "01", UNDERGROUND = "08", CELL = 0.0004;
/** Every volume in a box: the heights of its gutter (`m`) and its top above the ground, its outline and its courtyards. A volume over a passage counts from the ground under its neighbors. */
export function volumesIn({ shapes, field }, box) {
  const all = [], feet = new Map(), key = ([x, y], a = 0, b = 0) => (Math.floor(x / CELL) + a) * 1e6 + Math.floor(y / CELL) + b;
  for (const [row, rings] of readShapes(shapes, within(box))) {
    const kind = field(row, "UN_VOL_POR"), [foot, gutter, top] = ["UN_VOL_QB", "UN_VOL_QG", "UN_VOL_QE"].map((k) => Number(field(row, k))), [ring, ...holes] = rings.map(open);
    if (kind === UNDERGROUND || !(ring?.length > 2) || ![foot, gutter, top].every(Number.isFinite)) continue;
    const q = { kind, foot, gutter, top: Math.max(gutter, top), ring, holes: holes.filter((h) => h.length > 2) }, at = middle(ring);
    all.push(q);
    if (kind === ON_THE_GROUND) { const k = key(at); (feet.get(k) ?? feet.set(k, []).get(k)).push([...at, foot]); }
  }
  const under = (q) => {
    if (q.kind === ON_THE_GROUND) return q.foot;
    const [x, y] = middle(q.ring), near = [];
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const [u, v, foot] of feet.get(key([x, y], a, b)) ?? []) near.push([Math.hypot((u - x) * 0.7, v - y), foot]);
    return near.length ? near.sort((a, b) => a[0] - b[0])[0][1] : q.foot;
  };
  const once = new Set();
  return all.flatMap((q) => {
    // The survey has a few volumes twice.
    const same = [q.gutter, q.top, ...q.ring.map(String).sort()].join();
    if (once.has(same)) return [];
    once.add(same);
    const ground = under(q), m = q.gutter - ground, top = q.top - ground;
    return top >= 2 && top <= 120 ? [{ m: tenth(Math.max(m, 0.5)), top: tenth(top), kind: q.kind, ring: q.ring, holes: q.holes }] : [];
  });
}
const tenth = (v) => Math.round(v * 10) / 10;

/** Everything the region's map says about the volumes of buildings in a box of [south, west, north, east]. */
export const venetoVolumes = async (lot, box, say = () => {}) => volumesIn(await layer(lot, "UN_VOL", say), box);

/** What a boat stop, a pier or a hut usually measures here, for those that the survey doesn't have: the middle value of the 3 stops and the 299 huts that it does have. A big hall that the map calls a hut is none. */
const usualFor = (t, size) => (t.man_made === "pier" || t.public_transport === "platform" || t.ferry === "yes" ? 3.5 : t.building === "hut" && size < 300 ? 3.3 : undefined);

/** Below this rise, in meters, a roof counts as flat. A roof without a simple shape gets a low rim of tiles this high. */
const FLAT = 0.7, LOW = 1.3;
const SHAPES = { hipped: 1, dome: 2, gabled: 3, mansard: 5 };
/** The roof of one volume: its shape, how far it rises, and how high its top is drawn. The survey measures the gutter and the top, and the outline says the rest: a round one is a dome, a small one with a high top a spire, and a house that fills most of its box gets a ridge along its longer side. */
export function roofOf({ m, top, ring, holes = [] }) {
  const rise = tenth(top - m);
  if (rise < FLAT) return { shape: "flat", rise: 0, top };
  const { size, round, full, wide, long } = formOf(ring), plain = !holes.length && ring.length <= 40 && full > (ring.length <= 10 ? 0.72 : 0.62);
  const drum = !holes.length && (round > 0.87 || (ring.length >= 12 && long < wide * 1.2 && full > 0.62 && full < 0.86));
  if (drum && size > 12 && rise > wide * 0.22) return { shape: "dome", rise, top };
  if (rise > 4.5 && size < 260 && long < wide * 1.6) return { shape: "hipped", rise, top };
  if (plain) return { shape: ring.length <= 10 && (size > 200 || long < wide * 1.15) ? "hipped" : "gabled", rise, top };
  return rise > LOW ? { shape: "mansard", rise: LOW, top: tenth((m + top + LOW) / 2) } : { shape: "mansard", rise, top };
}

/** The volumes under a building's outline, each with how many of its spots it covers, and the share of the outline that any covers. */
function volumesUnder(volumes) {
  const CELL = 0.0006, grid = new Map();
  for (const q of volumes) { q.box = boxOf(q.ring); q.at = middle(q.ring); for (let i = Math.floor(q.box[0] / CELL); i <= Math.floor(q.box[2] / CELL); i++) for (let j = Math.floor(q.box[1] / CELL); j <= Math.floor(q.box[3] / CELL); j++) { const k = i * 1e6 + j; (grid.get(k) ?? grid.set(k, []).get(k)).push(q); } }
  return (ring, holes) => {
    const box = boxOf(ring), near = new Set(), found = new Map(), N = 14;
    for (let i = Math.floor(box[0] / CELL); i <= Math.floor(box[2] / CELL); i++) for (let j = Math.floor(box[1] / CELL); j <= Math.floor(box[3] / CELL); j++) for (const q of grid.get(i * 1e6 + j) ?? []) near.add(q);
    let all = 0, hit = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const p = [box[0] + ((i + 0.5) / N) * (box[2] - box[0]), box[1] + ((j + 0.5) / N) * (box[3] - box[1])];
      if (!inside(p, ring) || holes.some((h) => inside(p, h))) continue;
      all++;
      // A volume over a passage lies above the open ground, and a higher one is what the sky sees.
      let best = null;
      for (const q of near) if (q.top > (best?.top ?? 0) && p[0] >= q.box[0] && p[0] <= q.box[2] && p[1] >= q.box[1] && p[1] <= q.box[3] && inside(p, q.ring) && !q.holes.some((h) => inside(p, h))) best = q;
      if (best) { hit++; found.set(best, (found.get(best) ?? 0) + 1); }
    }
    return { share: all ? hit / all : 0, found, within: [...near].filter((q) => inside(q.at, ring) && !holes.some((h) => inside(q.at, h))) };
  };
}
const half = (found, of) => { const list = [...found].map(([q, n]) => [of(q), n]).sort((a, b) => a[0] - b[0]), all = list.reduce((s, [, n]) => s + n, 0); let sum = 0; for (const [v, n] of list) if ((sum += n) * 2 >= all) return v; };
const linesOf = (e, role) => (e.type === "way" ? (role === "outer" ? [e.geometry] : []) : (e.members ?? []).filter((m) => m.type === "way" && (m.role === "inner") === (role === "inner")).map((m) => m.geometry)).map((l) => (l ?? []).filter(Boolean).map((q) => [q.lon, q.lat])).filter((l) => l.length > 3 && l[0][0] === l.at(-1)[0] && l[0][1] === l.at(-1)[1]).map((l) => l.slice(0, -1));
/** A corner of the survey that lies outside the map's outline moves onto its nearest wall. The two are often half a meter apart, and the builder leaves out a section with too many corners outside its house. */
export function onto(ring, q) {
  if (inside(q, ring)) return q;
  let best = q, far = Infinity;
  ring.forEach(([x, y], i) => {
    const [a, b] = ring[(i + 1) % ring.length], [dx, dy] = [a - x, b - y], t = Math.max(0, Math.min(1, ((q[0] - x) * dx + (q[1] - y) * dy) / (dx * dx + dy * dy || 1))), at = [x + dx * t, y + dy * t], d = Math.hypot(at[0] - q[0], at[1] - q[1]);
    if (d < far) { far = d; best = at.map(Math.round); }
  });
  return best;
}
/** How far a corner of the map's own section may move to its house's wall, in half meters. */
const NEAR = 4;
/**
 * Keeps the map's own bell towers. One without a height gets the survey's. One that stands outside every building becomes a building, because the builder draws a section only inside its house.
 * The builder also leaves out a section with too many corners outside its house, even by a few centimeters. Such corners move onto the wall.
 */
function standing(buildings, drawn, under, center, measured) {
  const { to, from } = project(center), houses = buildings.flatMap((b) => linesOf(b, "outer").map((r) => { const ring = r.map(([lon, lat]) => to({ lat, lon })); return { ring, box: boxOf(ring) }; }));
  for (const e of drawn) {
    const line = linesOf(e, "outer")[0], t = e.tags ?? {}, tower = t.man_made === "tower" || Boolean(t["tower:type"]);
    if (!line || e.type !== "way") continue;
    const ring = line.map(([lon, lat]) => to({ lat, lon })), [x, y] = middle(ring), home = houses.find(({ ring: r, box }) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] && inside([x, y], r));
    const levels = measured[e.id];
    if (levels) { const [foot, top, roof] = levels; t.height = String(top); if (foot) t.min_height = String(foot); if (roof) t["roof:height"] = String(roof); }
    if (tower && !(parseFloat(t.height) > 0)) { const top = half(under(line, []).found, (q) => q.top); if (top) t.height = String(top); }
    if (home) { const moved = ring.map((q) => { const w = onto(home.ring, q); return Math.hypot(w[0] - q[0], w[1] - q[1]) <= NEAR ? w : q; }); if (moved.some((q, i) => q !== ring[i])) e.geometry = [...moved, moved[0]].map(from); }
    else if (tower && parseFloat(t.height) > 0) buildings.push({ ...e, tags: { ...t, building: "tower" } });
  }
}
/** A building with a name, a Wikidata entry or a tower of its own. */
const known = (t) => Boolean(t.name || t.wikidata || t.man_made === "tower" || t["tower:type"]);
/**
 * Takes out buildings that the map draws twice, once as a line and once as a group, or that others fill completely. Otherwise the same roofs would stand in each other.
 * Of two copies, the known one stays. A known house inside a bigger one stays too, and is returned with that one, so each gets its own roofs.
 */
export function dropTwins(buildings) {
  const N = 16, all = buildings.flatMap((b) => {
    const t = b.tags ?? {}, ring = linesOf(b, "outer").sort((p, q) => formOf(q).size - formOf(p).size)[0];
    if (!ring || isUndrawn(t) || FLAT_ONES.test(t.building)) return [];
    const holes = linesOf(b, "inner"), box = boxOf(ring), spots = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = [box[0] + ((i + 0.5) / N) * (box[2] - box[0]), box[1] + ((j + 0.5) / N) * (box[3] - box[1])]; if (inside(q, ring) && !holes.some((h) => inside(q, h))) spots.push(q); }
    return [{ b, t, ring, holes, box, spots, size: formOf(ring).size, holds: (q) => q[0] >= box[0] && q[0] <= box[2] && q[1] >= box[1] && q[1] <= box[3] && inside(q, ring) && !holes.some((h) => inside(q, h)) }];
  }).sort((p, q) => q.size - p.size), gone = new Set(), within = new Map();
  const share = (spots, others) => (spots.length ? spots.filter((q) => others.some((o) => o.holds(q))).length / spots.length : 0);
  all.forEach((big, n) => {
    if (gone.has(big.b)) return;
    const small = all.slice(n + 1).filter((q) => !gone.has(q.b) && q.box[0] < big.box[2] && q.box[2] > big.box[0] && q.box[1] < big.box[3] && q.box[3] > big.box[1] && share(q.spots, [big]) > 0.85);
    if (!small.length) return;
    // Its own parts or a known copy say more than one plain outline around them all.
    if (!known(big.t) && share(big.spots, small) > 0.8 && (small.length > 1 || known(small[0].t))) { gone.add(big.b); return; }
    for (const q of small) if (!known(q.t)) gone.add(q.b);
    const kept = small.filter((q) => known(q.t));
    if (kept.length) within.set(big.b, kept);
  });
  // The builder gives a section to the first building around it, so the inner ones come first.
  const inner = new Set([...within.values()].flat().map((q) => q.b).filter((b) => !gone.has(b))), rest = buildings.filter((b) => !gone.has(b) && !inner.has(b));
  buildings.splice(0, buildings.length, ...inner, ...rest);
  return within;
}
const roll = (n) => { const x = Math.sin((n % 100003) * 12.9898) * 43758.5453; return x - Math.floor(x); };

/**
 * Gives every building its measured roof, for `roofs` in a city's file. The map often draws a row of houses as one building, and the survey cuts it into volumes, so a building whose volumes differ in height is drawn as those, each with its own roof.
 * `measured` corrects the map's own sections by id, each as [foot, top, height of the roof], where the survey says otherwise.
 * `walls` are typical colors for the houses in such a row, and `tiles` those of old roofs, which the map gives no colors for.
 */
export function placeRoofs(buildings, volumes, { center, drawn = [], walls = [], tiles = [], measured = {} } = {}) {
  const under = volumesUnder(volumes), { to, from } = project(center), sections = [], differ = [], lanterns = [];
  const nested = dropTwins(buildings), inmost = new Set([...nested.values()].flat().map((q) => q.b));
  standing(buildings, drawn, under, center, measured);
  const shown = drawn.filter((e) => parseFloat(e.tags?.height) > 0 || parseFloat(e.tags?.["building:levels"]) > 0).flatMap((e) => linesOf(e, "outer").slice(0, 1).map((r) => ({ e, at: middle(r) })));
  let added = 0;
  for (const b of buildings) {
    const t = (b.tags ??= {}), ring = linesOf(b, "outer").sort((p, q) => formOf(q).size - formOf(p).size)[0];
    if (!ring || isUndrawn(t) || FLAT_ONES.test(t.building)) continue;
    const holes = linesOf(b, "inner"), { share, found, within } = under(ring, holes);
    // Without a height, the builder would guess from the palaces beside it.
    if (share < 0.5) { b.usual = usualFor(t, formOf(ring).size); continue; }
    const m = half(found, (q) => q.m), top = half(found, (q) => q.top), said = parseFloat(t.height), church = solemn(t), own = shown.filter(({ at }) => inside(at, ring)), old = !church && !/^(industrial|parking|garages?|office|tower)$/.test(t.building);
    // Sections from the map get the windows of an old house too.
    if (old) for (const { e } of own) if (e.tags.man_made !== "tower") e.separate = true;
    if (said > 0) { if (Math.abs(said - top) > Math.max(6, top * 0.35)) differ.push([Math.abs(said - top), `${b.type[0]}${b.id} ${t.name ?? ""} (map ${said} m, survey ${top} m)`]); }
    const inner = nested.get(b) ?? [], pieces = within.filter((q) => formOf(q.ring).size >= 4 && !inner.some((o) => o.holds(q.at))), tops = pieces.map((q) => q.m), covers = pieces.reduce((s, q) => s + formOf(q.ring).size - q.holes.reduce((n, h) => n + formOf(h).size, 0), 0) / (formOf(ring).size - inner.reduce((n, o) => n + o.size, 0) - holes.reduce((n, h) => n + formOf(h).size, 0));
    // Somebody drew this church in sections, but left out its lantern or spire.
    if (church) for (const q of own.length ? pieces : []) {
      const size = formOf(q.ring).size, below = Math.max(0, ...own.filter(({ e }) => inside(q.at, linesOf(e, "outer")[0])).map(({ e }) => parseFloat(e.tags.height)));
      if (size > SMALL || !below || q.top < below + 4) continue;
      const roof = roofOf(q);
      sections.push({ type: "relation", id: 9e14 + sections.length, tags: { "building:part": "yes", min_height: String(tenth(Math.min(below, q.m) - 1)), height: String(q.top), ...(roof.rise && { "roof:shape": roof.shape, "roof:height": String(roof.rise), "roof:material": below > 15 || roof.shape === "dome" ? "metal" : "roof_tiles" }) }, members: [{ type: "way", role: "outer", geometry: [...q.ring, q.ring[0]].map(([lon, lat]) => ({ lat, lon })) }] });
      lanterns.push(`${b.type[0]}${b.id} ${t.name ?? ""} ${below} to ${q.top} m, ${Math.round(size)} m²`);
    }
    if (!own.length && pieces.length > 1 && share > 0.85 && covers > 0.8 && (church || pieces.length > 2 || Math.max(...tops) - Math.min(...tops) > 1)) {
      let k = 0;
      const outline = ring.map(([lon, lat]) => to({ lat, lon }));
      for (const q of pieces) {
        const at = tidy(q.ring.map(([lon, lat]) => onto(outline, to({ lat, lon }))));
        if (!at || area(at) < 3) continue;
        const roof = roofOf(q), line = (r) => [...r, r[0]].map((p) => from(p)), n = b.id * 100 + k++;
        const tags = { "building:part": "yes", height: String(roof.top), ...(roof.rise && { "roof:shape": roof.shape, "roof:height": String(roof.rise), "roof:material": roof.shape === "dome" ? "metal" : "roof_tiles", ...(roof.shape !== "dome" && tiles.length && { "roof:colour": tiles[Math.floor(roll(n + 7) * tiles.length)] }) }), ...(t["building:colour"] ? { "building:colour": t["building:colour"] } : !church && walls.length && { "building:colour": walls[Math.floor(roll(n) * walls.length)] }) };
        sections.push({ type: "relation", id: 9e14 + sections.length, tags, windows: !church && roof.top > 5, separate: !church, members: [{ type: "way", role: "outer", geometry: line(at) }, ...q.holes.map((h) => ({ type: "way", role: "inner", geometry: line(h.map(([lon, lat]) => to({ lat, lon }))) }))] });
      }
      if (k > 1) { if (!(said > 0)) { t.height = String(Math.max(...pieces.map((q) => q.top))); added++; } continue; }
    }
    // A known house that the survey doesn't tell from the bigger one around it is drawn a little higher, so the two roofs don't flicker.
    const lift = inmost.has(b) && !pieces.length ? 0.5 : 0, roof = roofOf({ m: m + lift, top: Math.max(m, top) + lift, ring, holes });
    if (!(said > 0)) { t.height = String(roof.top); added++; }
    if (roof.rise && !own.length) b.official = { eaves: tenth(roof.top - roof.rise), rise: roof.rise, shape: SHAPES[roof.shape], across: 0, color: roof.shape !== "dome" && tiles.length ? tiles[Math.floor(roll(b.id) * tiles.length)] : "", church, lowered: true };
    // Left to the viewer, a tall house with a flat roof may look like an office, so it becomes a section too.
    else if (old && !own.length && roof.top > TALL && !(said > 0)) sections.push({ type: "relation", id: 9e14 + sections.length, tags: { "building:part": "yes", height: String(roof.top), ...(t["building:colour"] && { "building:colour": t["building:colour"] }) }, separate: true, members: [...linesOf(b, "outer").map((r) => ["outer", r]), ...holes.map((r) => ["inner", r])].map(([role, r]) => ({ type: "way", role, geometry: [...r, r[0]].map(([lon, lat]) => ({ lat, lon })) })) });
  }
  return { added, sections, lanterns, differ: differ.sort((a, b) => b[0] - a[0]).map(([, d]) => d) };
}
/** The same, with the region's volumes for the box of a city. */
export const venetoRoofs = (lot, options = {}) => async (buildings, box, { center, drawn, say } = {}) => placeRoofs(buildings, await venetoVolumes(lot, box, say), { center, drawn, ...options });

/** The decks of the region's bridges for people on foot, each as an outline with how high every corner is above the sea. */
export async function venetoBridges(lot, box, say = () => {}) {
  const { shapes, field } = await layer(lot, "PONTE", say), out = [];
  for (const [row, rings, heights] of readHeights(shapes, within(box))) if (/^0[45]$/.test(field(row, "PONTE_USO"))) out.push({ ring: rings[0].slice(0, -1), up: heights[0].slice(0, -1) });
  return out;
}
/** How high the decks of the region's road bridges lie above the street, as an answer for a latitude and longitude, or undefined where there is none. For `bridges` in a city's file. */
export const venetoDecks = (lot) => async (box, say = () => {}) => {
  const { shapes, field } = await layer(lot, "PONTE", say);
  return decksAt([...readHeights(shapes, touches(box))].flatMap(([row, rings, up]) => (field(row, "PONTE_USO") === "02" ? [{ ring: rings[0].slice(0, -1), up: up[0].slice(0, -1) }] : [])));
};
/** The deck at a spot is as high as the nearest corner of its outline. Corners that are written as 0 lie at the water. */
export function decksAt(decks) {
  const list = decks.map((d) => ({ ...d, box: boxOf(d.ring) }));
  return (lat, lon) => {
    let best, far = Infinity;
    for (const { ring, up, box } of list) if (lon >= box[0] && lon <= box[2] && lat >= box[1] && lat <= box[3] && inside([lon, lat], ring)) ring.forEach(([x, y], i) => { const d = Math.hypot((x - lon) * 0.7, y - lat); if (up[i] > 0.5 && d < far) { far = d; best = up[i]; } });
    return best === undefined ? undefined : Math.max(0.3, best - STREET);
  };
}
/** Like `readShapes`, with the height of each corner. `near` is asked about the southwest and the northeast corner of a shape. */
export function* readHeights(b, near) {
  for (let at = 100, row = 0; at < b.length; row++) {
    const q = at + 8, long = b.readInt32BE(at + 4) * 2, kind = b.readInt32LE(q);
    at = q + long;
    if (kind !== 15 || !near([b.readDoubleLE(q + 4), b.readDoubleLE(q + 12)], [b.readDoubleLE(q + 20), b.readDoubleLE(q + 28)])) continue;
    const parts = b.readInt32LE(q + 36), points = b.readInt32LE(q + 40), first = q + 44 + parts * 4, z = first + points * 16 + 16, starts = Array.from({ length: parts }, (_, i) => b.readInt32LE(q + 44 + i * 4));
    const each = (read) => starts.map((s, i) => Array.from({ length: (starts[i + 1] ?? points) - s }, (_, j) => read(s + j)));
    yield [row, each((i) => [b.readDoubleLE(first + i * 16), b.readDoubleLE(first + i * 16 + 8)]), each((i) => b.readDoubleLE(z + i * 8))];
  }
}

/** Streets lie about this high above the sea, and most bridges stand this much higher, in meters. Both are the middle values of the survey. */
const STREET = 1.2, USUAL = 1.6;
/** Bridges climb this much for each meter of stairs at most. */
const STEEPEST = 0.55;
/** The longest flight of stairs beside a bridge that counts as its own, in meters. */
const FLIGHT = 14;
/**
 * The paths over footbridges, as lines of [latitude, longitude, meters above the street]. `ways` are the map's pieces of bridges, and `areas` their outlines, which say how wide they are.
 * `road` says how high a road bridge is at a spot, for a path that runs beside its cars.
 * A bridge starts and ends on the street, its stairs climb, and what lies between them is its deck. Pieces in a row become one line. Every line is told apart by a map id, and has a name when the map's own path has none, because the builder draws only paths with a name.
 */
export function bridgesIn(ways, areas, decks, p, road = () => undefined) {
  const flat = (q) => p.exact(q).map((v) => v / 2), away = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const fits = (w) => w.nodes?.length === w.geometry?.length && w.geometry.every(Boolean) && w.nodes.length > 1, isBridge = (w) => Boolean(w.tags.bridge) && w.tags.bridge !== "no", at = new Map(), met = new Map(), long = (w) => w.nodes.slice(1).reduce((s, n, i) => s + away(at.get(n), at.get(w.nodes[i])), 0);
  for (const w of ways) if (fits(w)) w.nodes.forEach((n, i) => at.set(n, flat(w.geometry[i])));
  const whole = ways.filter((w) => fits(w) && isBridge(w)), touched = new Set(whole.flatMap((w) => [w.nodes[0], w.nodes.at(-1)]));
  // Some mappers call only the deck a bridge, so a flight of stairs that starts at its end belongs to it.
  for (const w of ways) if (fits(w) && !isBridge(w) && w.tags.highway === "steps" && long(w) < FLIGHT && (touched.has(w.nodes[0]) || touched.has(w.nodes.at(-1)))) whole.push(w);
  for (const w of whole) for (const n of [w.nodes[0], w.nodes.at(-1)]) (met.get(n) ?? met.set(n, []).get(n)).push(w);
  // The pieces that meet are one bridge.
  const groups = [], seen = new Set();
  for (const w of whole) if (!seen.has(w)) { const g = [w]; seen.add(w); for (let n = 0; n < g.length; n++) for (const e of [g[n].nodes[0], g[n].nodes.at(-1)]) for (const o of met.get(e)) if (!seen.has(o)) { seen.add(o); g.push(o); } groups.push(g); }
  const outlines = decks.map(({ ring, up }) => ({ ring: ring.map(([lon, lat]) => flat({ lat, lon })), up })), shapes = areas.filter((a) => a.geometry?.length > 3).map((a) => a.geometry.filter(Boolean).slice(0, -1).map(flat));
  const climbs = (w) => long(w) * (w.tags.highway === "steps" ? 1 : 0.05), lines = {}, steepest = [];
  let measured = 0;
  for (const g of groups) {
    const spots = g.flatMap((w) => w.nodes.slice(1).map((n, i) => { const [a, b] = [at.get(n), at.get(w.nodes[i])]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; })), over = outlines.filter((o) => spots.some((q) => inside(q, o.ring)));
    // Corners at the water are written as 0, and a parapet can stand above the deck, so the second highest counts.
    const ups = over.flatMap((o) => o.up).filter((v) => v > 0.5).sort((a, b) => b - a), rise = ups.length > 3 ? Math.max(0.3, ups[1] - STREET) : USUAL;
    if (ups.length > 3) measured++;
    const ends = new Set(), level = new Set(), tips = (w) => [w.nodes[0], w.nodes.at(-1)];
    for (const w of g) for (const e of tips(w)) if (met.get(e).length === 1) ends.add(e);
    const spread = (from) => { const far = new Map([...from].map((e) => [e, 0])), q = [...from]; for (let n = 0; n < q.length; n++) for (const w of met.get(q[n])) { const o = w.nodes[0] === q[n] ? w.nodes.at(-1) : w.nodes[0], d = far.get(q[n]) + climbs(w); if (d < (far.get(o) ?? Infinity) - 0.01) { far.set(o, d); q.push(o); } } return far; };
    const down = spread(ends), climbed = (w) => tips(w).reduce((s, e) => s + (ends.has(e) ? -99 : down.get(e) ?? 0), 0);
    // The deck is the level piece that the most stairs lead up to. The others are landings on the way. Two flights can also meet at the top without one.
    const flats = g.filter((w) => w.tags.highway !== "steps" && climbed(w) > 0).sort((a, b) => climbed(b) - climbed(a)).slice(0, 1);
    for (let n = 0; n < flats.length; n++) for (const e of tips(flats[n])) if (!ends.has(e) && !level.has(e)) { level.add(e); for (const w of met.get(e)) if (w.tags.highway !== "steps" && !flats.includes(w) && !tips(w).some((o) => ends.has(o))) flats.push(w); }
    if (!level.size) { let top; for (const [e, d] of down) if (!ends.has(e) && !(d <= down.get(top))) top = e; if (top !== undefined) level.add(top); }
    const up = spread(level), high = (e) => (ends.has(e) ? 0 : level.has(e) ? rise : (rise * (down.get(e) ?? 0)) / ((down.get(e) ?? 0) + (up.get(e) ?? 0) || 1));
    // Pieces in a row, up to one that the map gives a name and no stairs, because the builder reads that one itself.
    const read = (w) => w.tags.highway !== "steps" && w.tags.highway !== "pedestrian" && Boolean(w.tags.name), used = new Set();
    for (const w of [...g].sort((a, b) => read(b) - read(a))) {
      if (used.has(w)) continue;
      used.add(w);
      const row = [w], nodes = [...w.nodes];
      for (const last of [true, false]) for (;;) {
        const e = last ? nodes.at(-1) : nodes[0], next = met.get(e).length === 2 && met.get(e).find((o) => !used.has(o) && !read(o));
        if (!next) break;
        used.add(next); row.push(next);
        const more = (next.nodes[0] === e) === last ? next.nodes : next.nodes.toReversed();
        if (last) nodes.push(...more.slice(1)); else nodes.unshift(...more.slice(0, -1));
      }
      // Heights are known where the pieces meet, and lie on a straight line in between. A bridge without stairs is an arch from end to end.
      const joints = new Set(row.flatMap((o) => [o.nodes[0], o.nodes.at(-1)])), far = [0];
      nodes.slice(1).forEach((n, i) => far.push(far[i] + away(at.get(n), at.get(nodes[i]))));
      const total = far.at(-1), known = nodes.flatMap((n, i) => (joints.has(n) ? [[far[i], high(n)]] : [])), arch = known.every(([, h]) => h < 0.1);
      const heightAt = (s) => { if (arch) return Math.min(rise, total * 0.16) * (1 - (2 * (s / total) - 1) ** 2); const j = Math.max(1, known.findIndex(([d]) => d >= s - 1e-6)), [[a, x], [b, y]] = [known[j - 1], known[j]]; return x + ((y - x) * (s - a)) / (b - a || 1); };
      const stops = [...new Set([...far, ...(arch ? [1, 2, 3, 4, 5, 6, 7].map((i) => (i / 8) * total) : [])])].sort((a, b) => a - b).filter((s, i, l) => !i || s - l[i - 1] > 0.05);
      const line = stops.map((s) => { const j = Math.max(1, far.findIndex((d) => d >= s - 1e-6)), [a, b] = [at.get(nodes[j - 1]), at.get(nodes[j])], t = (s - far[j - 1]) / (far[j] - far[j - 1] || 1), q = p.from([(a[0] + (b[0] - a[0]) * t) * 2, (a[1] + (b[1] - a[1]) * t) * 2]); return [q.lat, q.lon, heightAt(s), s]; });
      // No flight is steeper than a real one. A short one stays lower.
      for (const way of [1, -1]) for (let i = way > 0 ? 1 : line.length - 2; i >= 0 && i < line.length; i += way) if (i - way >= 0 && i - way < line.length) line[i][2] = Math.min(line[i][2], line[i - way][2] + STEEPEST * Math.abs(line[i][3] - line[i - way][3]) + (ends.has(way > 0 ? nodes[0] : nodes.at(-1)) ? 0 : 9));
      // A path beside the cars is as high as their bridge, and leaves it on a ramp.
      const lanes = line.flatMap(([lat, lon, , s]) => { const h = road(lat, lon); return h === undefined ? [] : [[s, h]]; });
      if (lanes.length) for (const q of line) {
        const on = lanes.findLast(([s]) => s <= q[3]), off = lanes.find(([s]) => s >= q[3]), [s, h] = on ?? off;
        q[2] = on && off ? h + ((off[1] - h) * (q[3] - s)) / (off[0] - s || 1) : Math.max(q[2], h - STEEPEST * Math.abs(s - q[3]));
      }
      const mid = line[line.length >> 1], width = widthAt(flat({ lat: mid[0], lon: mid[1] }), line.map(([lat, lon]) => flat({ lat, lon })), shapes) ?? 2.6;
      steepest.push([Math.max(...line.slice(1).map((q, i) => Math.abs(q[2] - line[i][2]) / (q[3] - line[i][3] || 1))), w.id]);
      const named = row.find((o) => o.tags.name)?.tags.name, own = read(w);
      lines[own ? w.id : `9${String(w.id).padStart(11, "0")}`] = { ...(!own && { name: named ?? "Footbridge" }), width, line: line.map(([lat, lon, h]) => [Number(lat.toFixed(6)), Number(lon.toFixed(6)), Math.round(h * 100) / 100]) };
    }
  }
  return { lines, bridges: groups.length, measured, steepest: steepest.sort((a, b) => b[0] - a[0]).slice(0, 8) };
}
/** How wide a bridge is across a spot of its path, by its outline on the map, in half meters rounded to meters, or null without one. */
function widthAt(q, line, shapes) {
  const ring = shapes.find((r) => inside(q, r));
  if (!ring) return null;
  const i = Math.max(1, line.findIndex((r, n) => n && Math.hypot(r[0] - q[0], r[1] - q[1]) < 1e-3)), a = line[i - 1], b = line[i] ?? line.at(-1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  const side = (s) => { let d = 0; while (d < 12 && inside([q[0] + n[0] * s * d, q[1] + n[1] * s * d], ring)) d += 0.1; return d; };
  return Math.min(12, Math.max(1.4, Math.round(Math.min(side(1), side(-1)) * 2 * 10) / 10));
}

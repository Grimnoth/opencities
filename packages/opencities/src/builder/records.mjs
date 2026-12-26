// Building heights and trees that cities publish themselves. Heights are used only for buildings whose height the map doesn't have.
import { readdirSync } from "node:fs";
import { isUndrawn } from "./undrawn.mjs";
import { addFrance } from "./france.mjs";
import { boxOf, inside, METERS, middle } from "./geo.mjs";

/** Every city's own entry, from its file in `cities/`. Each covers a box of [south, west, north, east], and gives heights in meters by the city's own building number, which the map records in `tag`. No two boxes overlap, so their order doesn't matter. */
export const CITIES = (await Promise.all(readdirSync(new URL("./cities/", import.meta.url)).filter((f) => f.endsWith(".mjs")).sort().map((f) => import(new URL(`./cities/${f}`, import.meta.url))))).map((m) => m.default);
const cityAt = ([lat, lon]) => CITIES.find(({ box: [s, w, n, e] }) => lat > s && lat < n && lon > w && lon < e);

/** The city's own list of trees inside a box, or null if it doesn't publish one we know of. One that is `whole` has every tree, so none are added in woods and parks. */
export async function cityTrees(center, box) {
  const trees = cityAt(center)?.trees;
  return trees ? { list: await trees.read(box), source: trees.source, whole: Boolean(trees.whole) } : null;
}

/** Whether mountains stand inside this city, so it needs finer ground and the country around it. */
export const hasMountains = (center) => Boolean(cityAt(center)?.mountains);

/** Whether this city's summits are raised to the heights on the map, as a park's are. */
export const raisesPeaks = (center) => Boolean(cityAt(center)?.peaks);

/** How far apart this city's ground heights are, in meters, where a cliff needs them closer than usual. */
export const groundStep = (center) => cityAt(center)?.step ?? null;

/** Whether raised railways are drawn as well as raised roads. */
export const raisesRails = (center) => Boolean(cityAt(center)?.rails);

/** The streets whose shops stand back under the floors above them. */
export const arcadesIn = (center) => cityAt(center)?.arcades ?? [];

/** The satellite picture that shows how green a city without open aerial photos is, or undefined. */
export const greeneryIn = (center) => cityAt(center)?.greenery;

/** Rivers the map lacks, shaped like the map's own, and where they come from. */
export function riversIn(center) {
  const own = cityAt(center)?.rivers;
  return own ? { ways: own.lines.map(({ name, width, line }, i) => ({ type: "way", id: -1 - i, tags: { waterway: "river", name, width: String(width) }, geometry: line.map(([lat, lon]) => ({ lat, lon })) })), source: own.source } : null;
}

/** Whether this city's hills are kept although they cover little of its map. */
export const keepsHills = (center) => Boolean(cityAt(center)?.hilly);

/** The bare ground's height, where a city publishes it. Satellite heights include the tops of tall buildings, which look like hills. */
export async function cityGround(center, box, say, ways) { return (await cityAt(center)?.ground?.(box, say, ways)) ?? null; }

/** Whom to credit for the bare ground, where that isn't already the source of the building heights. */
export const groundCredit = (center) => cityAt(center)?.groundSource ?? null;
/** Whether that ground covers the whole map, so the world's heights are used only beyond it. */
export const wholeGround = (center) => Boolean(cityAt(center)?.whole);
/** Whether wide rivers and lakes must be leveled although the bare ground is known, because its survey took ships for land. */
export const needsCalm = (center) => Boolean(cityAt(center)?.calm);
/** Whether a coastal plain should stay flat so streets stay sharp instead of blurring across a wide terrain grid. */
export const isFlat = (center) => Boolean(cityAt(center)?.flat);
/** Whether tall buildings must be taken out of the world's ground heights here. A number is how tall they must be, in meters, for a city with ordinary houses on a real slope. */
export const needsBare = (center) => cityAt(center)?.bare ?? false;

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

const sizeOf = (r) => { const [x0, y0] = r[0]; return Math.abs(r.reduce((s, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return s + (x - x0) * (b - y0) - (a - x0) * (y - y0); }, 0)); };

/** Looks up heights by where a building stands: the middle height over the ground it covers, when at least half of it is known. A shop at the foot of a tower can lie inside the tower's own outline, so a tall outline counts only for a building that fills a good part of it. */
export function heightsFrom(outlines) {
  const CELL = 0.0005, grid = new Map(), cells = ([a, b, c, d], on) => { for (let i = Math.floor(a / CELL); i <= Math.floor(c / CELL); i++) for (let j = Math.floor(b / CELL); j <= Math.floor(d / CELL); j++) on(i * 1e6 + j); };
  for (const o of outlines) { const q = { ...o, box: boxOf(o.ring), size: sizeOf(o.ring) }; cells(q.box, (k) => (grid.get(k) ?? grid.set(k, []).get(k)).push(q)); }
  return (line) => {
    const box = boxOf(line), size = sizeOf(line), near = new Set(), found = [];
    cells(box, (k) => { for (const q of grid.get(k) ?? []) if (q.box[0] <= box[2] && q.box[2] >= box[0] && q.box[1] <= box[3] && q.box[3] >= box[1] && (q.m < 25 || size > q.size * 0.35)) near.add(q); });
    if (!near.size) return null;
    let all = 0;
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const p = [box[0] + ((i + 0.5) / 6) * (box[2] - box[0]), box[1] + ((j + 0.5) / 6) * (box[3] - box[1])];
      if (!inside(p, line)) continue;
      all++;
      let m = 0;
      for (const q of near) if (q.m > m && p[0] >= q.box[0] && p[0] <= q.box[2] && p[1] >= q.box[1] && p[1] <= q.box[3] && inside(p, q.ring)) m = q.m;
      if (m) found.push(m);
    }
    return all && found.length >= all / 2 ? found.sort((a, b) => a - b)[found.length >> 1] : null;
  };
}

/** Cities often record a mall and the tower beside it as one building. A wide building with few floors can't be that tall, so its floors are the better guide. */
export function towers(tags, line, m) {
  const floors = parseFloat(tags?.["building:levels"]), wide = sizeOf(line) / 2 * METERS ** 2 * Math.cos((line[0][1] * Math.PI) / 180);
  return floors > 0 && wide > 3000 && m > floors * 8 + 40;
}

/** Adds the city's height to buildings without one. Returns the city's credit line, or null if nothing was added. */
export async function addRecords(buildings, center, box, country, say, drawn = []) {
  if (country === "fr") return addFrance(buildings, center, box);
  const city = cityAt(center);
  if (!city) return null;
  // Heights measured inside each outline on the map.
  if (city.roofs) { const got = await city.roofs(buildings, box, { center, drawn, say }); return { ...(typeof got === "number" ? { added: got } : got), source: city.source }; }
  if (city.outlines) {
    const pieces = await city.outlines(box, say), heightAt = heightsFrom(pieces.filter((q) => q.m)), differ = [];
    let added = 0;
    for (const b of buildings) {
      const line = lineOf(b), m = line.length > 3 ? heightAt(line) : null; let said = parseFloat(b.tags?.height);
      if (!m || towers(b.tags, line, m)) continue;
      // Where a city counts floors and measures no heights, its count fills in for the map's.
      if (city.floors) { if (!(said > 0) && !(parseFloat(b.tags?.["building:levels"]) > 0)) { b.tags["building:levels"] = String(Math.round(m / city.floors)); added++; } continue; }
      // A height that can't be right makes way for the city's, or for the floors where those are the better guide.
      if (said > 0 && city.wrong?.(b.tags, said, m)) { delete b.tags.height; said = NaN; }
      if (!(said > 0)) { if (city.doubt?.(b.tags, m)) continue; if (city.roof) { b.official = city.roof(b.tags, line, m); added++; continue; } b.tags.height = m.toFixed(1); if (city.middle) b.middle = true; added++; } else if (Math.abs(said - m) > Math.max(15, m * 0.3)) differ.push([Math.abs(said - m), `${b.type[0]}${b.id} ${b.tags["name:en"] ?? b.tags.name ?? ""} (map ${said} m, city ${m} m)`]);
    }
    const extra = { sections: city.sections?.(pieces, buildings, drawn) ?? [], houses: city.houses?.(pieces, buildings.filter((b) => !isUndrawn(b.tags)).map(lineOf).filter((l) => l.length > 3)) ?? [] };
    return added || extra.houses.length ? { added, source: city.source, ...extra, differ: differ.sort((a, b) => b[0] - a[0]).map(([, d]) => d) } : null;
  }
  if (!city.read) return null;
  // Numbers ending in 000000 stand for "not known" and are shared by many buildings.
  const missing = buildings.filter((b) => !b.tags?.height && /^\d{7}$/.test(b.tags?.[city.tag] ?? "") && !/000000$/.test(b.tags[city.tag]));
  const found = await city.read([...new Set(missing.map((b) => b.tags[city.tag]))].sort());
  let added = 0;
  for (const b of missing) { const m = found.get(b.tags[city.tag]); if (m) { b.tags.height = m.toFixed(1); added++; } }
  // A stadium's height on the map is often its field or its lowest stand.
  const low = (b) => b.tags?.building === "stadium" && !(parseFloat(b.tags.height) >= 16);
  const unknown = buildings.filter((b) => (!b.tags?.height && !b.tags?.["building:levels"]) || low(b)), large = city.large ? await city.large(box) : [];
  for (const b of unknown) {
    const line = lineOf(b);
    if (line.length < 4) continue;
    const c = middle(line), [x0, y0, x1, y1] = boxOf(line), size = (x1 - x0) * (y1 - y0);
    const same = large.find(({ ring, box: [a, d, f, g] }) => { const other = (f - a) * (g - d); return c[0] >= a && c[0] <= f && c[1] >= d && c[1] <= g && size > other * 0.6 && size < other * 1.6 && inside(c, ring); });
    if (same) { b.tags.height = same.m.toFixed(1); added++; }
  }
  return added ? { added, source: city.source } : null;
}

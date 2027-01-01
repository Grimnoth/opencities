// Hedges, shrubs, flower beds and tall grass. `npm run new` runs this, and `npm run gardens` reads them again. It writes gardens.json, and in scene.json only the paint under tall grass.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { LIMITS, pack, TALL, unpack, WILDS, wildIn } from "../engine/garden-kinds.mjs";
import { CLIMATE, climateOf } from "./climate.mjs";
import { area, project, simplify } from "./geo.mjs";
import { GRASSLAND, grassFrom } from "./landcover.mjs";
import { overpass, RECENT } from "./net.mjs";
import { clip, join as joined } from "./shapes.mjs";
import { within } from "./standing.mjs";
import { groundFrom } from "./bridges.mjs";

const FILTERS = ['way["barrier"="hedge"]', 'way["natural"="shrubbery"]', 'way["landuse"="flowerbed"]', 'node["natural"="shrub"]'];
/** Where tall grass can be on the map, for a downloaded one. */
const FIELDS = ["way", "relation"].flatMap((k) => [`${k}["landuse"="meadow"]`, `${k}["natural"="grassland"]`, `${k}["leisure"="garden"]`]);
/** Meters from a tag such as "1.5", "1,5 m" or "6 ft", or nothing when it says something else or makes no sense. */
export function metersIn(tag, [least, most]) {
  const [, n, unit] = String(tag ?? "").trim().replace(",", ".").match(/^(\d+(?:\.\d+)?)\s*(m|ft|')?$/) ?? [];
  if (!n) return undefined;
  const v = Number(n) * (unit && unit !== "m" ? 0.3048 : 1);
  return v >= least && v <= most ? Math.round(v * 100) / 100 : undefined;
}
/** A closed line is usually a hedge around something. A narrow one is the outline of the hedge itself, such as a strip 2 m wide. */
export function filled(ring, tags) {
  if (tags.area) return tags.area === "yes";
  const long = ring.reduce((s, p, i) => s + Math.hypot(p[0] - ring[(i + 1) % ring.length][0], p[1] - ring[(i + 1) % ring.length][1]), 0), size = Math.abs(ring.reduce((s, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return s + x * b - a * y; }, 0)) / 2;
  return size / long < (long > 16 ? 1.2 : 0.5);
}

/** What the map says is planted, in order of its map id: [id, kind, line, height, width]. The last two are left out when the map has neither. */
export function gardensFrom(elements, { center, reach }) {
  const { exact: to, from } = project(center), out = new Map(), on = ([x, y]) => Math.max(Math.abs(x), Math.abs(y)) <= reach * 2;
  for (const { type, id, lat, lon, geometry, tags: t = {} } of elements) {
    if (t.indoor === "yes" || /^(roof|indoor|underground)$/.test(t.location ?? "") || Number(t.layer) < 0 || t.tunnel) continue;
    const bed = t.landuse === "flowerbed", bush = t.natural === "shrubbery", key = `${type[0]}${id}`;
    if (type === "node") {
      if (t.natural === "shrub" && Number.isFinite(lat) && on(to({ lat, lon }))) { const high = metersIn(t.height, LIMITS.high); out.set(key, [key, "shrub", pack([[lat, lon]]), ...(high ? [high] : [])]); }
      continue;
    }
    if (type !== "way" || (!bed && !bush && t.barrier !== "hedge") || !(geometry?.length > 1) || !geometry.every(Boolean)) continue;
    const line = geometry.map((p) => to(p)).map(([x, y]) => [x / 2, y / 2]), first = line[0], last = line[line.length - 1], closed = line.length > 3 && first[0] === last[0] && first[1] === last[1];
    if (!line.some(([x, y]) => on([x * 2, y * 2]))) continue;
    const area = closed && (bed || bush || filled(line.slice(0, -1), t));
    if ((bed || bush) && !closed) continue;
    const kept = simplify(line, 0.12), corners = area ? kept.slice(0, -1) : kept;
    if (corners.length < (area ? 3 : 2)) continue;
    const high = bed ? undefined : metersIn(t.height, LIMITS.high), wide = area ? undefined : metersIn(t.width, LIMITS.wide);
    out.set(key, [key, bed ? "bed" : area ? "block" : "hedge", pack(corners.map(([x, y]) => { const p = from([x * 2, y * 2]); return [p.lat, p.lon]; })), ...(high || wide ? [high ?? 0] : []), ...(wide ? [wide] : [])]);
  }
  return [...out.values()].sort((a, b) => (a[0][0] === b[0][0] ? Number(a[0].slice(1)) - Number(b[0].slice(1)) : a[0][0] < b[0][0] ? -1 : 1));
}

/** The outlines of the tall grass that `place.json` lists: [id, kind, line, height]. Holes and separate parts are in the same line, which runs to each one and back, so whoever counts its crossings finds them. */
export function tallFrom(elements, list, { center }) {
  return list.map(({ id, kind, high }) => {
    const line = outlineOf(elements.find((e) => idOf(e) === id), project(center));
    if (!line) throw new Error(`the map has no outline ${id}, which "tallGrass" lists`);
    return [id, kind, line, high];
  });
}
/** The most corners of one plant. */
const MOST = 2000;
const idOf = (e) => `${e.type[0]}${e.id}`;
/** One line around every part and hole of a way or a relation. `half` cuts it to the map's square, in half meters. One with too many corners for `npm run check` is drawn again with fewer, `off` half meters from the real ones. */
function outlineOf(e, p, half, off = 4) {
  const { exact: to, from } = p;
  const lines = !e ? [] : e.type === "way" ? [e.geometry] : (e.members ?? []).filter((m) => m.type === "way" && m.geometry).map((m) => m.geometry);
  const rings = joined(lines.map((l) => l.filter(Boolean).map((p) => to(p)))).filter((r) => r.length > 3 && r[0].every((v, i) => v === r.at(-1)[i])).map((r) => simplify(r, off)).filter((r) => r.length > 3);
  const kept = half ? rings.map((r) => clip(r.slice(0, -1), half)).filter((r) => r && Math.abs(area(r)) > 100).map((r) => [...r, r[0]]) : rings;
  if (!kept.length) return null;
  const [start] = kept[0], line = kept.length > 1 ? kept.flatMap((r) => [...r, start]) : kept[0].slice(0, -1);
  if (line.length > MOST && off < 100) return outlineOf(e, p, half, off * 1.5);
  return pack(line.map((p) => { const q = from(p); return [q.lat, q.lon]; }));
}

/** Where grass is cut or looked after, so it never grows wild. Parks don't either, unless `place.json` lists them. */
const MOWN = { leisure: /^(golf_course|pitch|garden|playground|dog_park|recreation_ground|sports_centre|stadium|track|miniature_golf)$/, landuse: /^(grass|cemetery|recreation_ground|village_green|flowerbed|farmland|orchard|vineyard|religious|education)$/, amenity: /^(school|kindergarten|college|university|grave_yard)$/, golf: /./, landcover: /^grass$/ };
const isMown = (t) => Object.entries(MOWN).some(([k, v]) => v.test(t[k] ?? ""));
const WILD = [...["way", "relation"].flatMap((k) => [...Object.entries(MOWN).filter(([, v]) => v.source !== ".").map(([key, v]) => `${k}["${key}"~"${v.source}"]`), `${k}["leisure"="park"]`, `${k}["natural"="grassland"]`])];
/** How steep a hill must be for its grass to be wild, in meters up for each meter along. Flat grass that the map says nothing about is more often a lawn. */
const HILLY = 0.06;
/** How far wild grass stays from a building and from a lawn, in meters. */
const YARD = 18, HEM = 4;

/** The wild grass of a place: the open grassland on the map, and in climates where grass covers the `hills`, what satellites see as grass on slopes that nobody mows. `wildGrass` says which kind and how high, see `wildOf`. `up` is the ground's height at a spot in half meters, `homes` are the outlines of buildings, and `cover` reads the satellites' map. */
export async function wildFrom(elements, { center, reach, tallGrass = [], wildGrass }, { up = () => 0, homes = [], cover } = {}) {
  if (!wildGrass) return [];
  const { kind: sort = "wild", hills = true } = wildGrass, p = project(center), { exact: to } = p, listed = new Set(tallGrass.map((g) => g.id)), named = elements.filter((e) => e.tags && e.type !== "node");
  const known = named.filter((e) => e.tags.natural === "grassland" && !isMown(e.tags) && !listed.has(idOf(e))).map((e) => [idOf(e), sort, outlineOf(e, p, reach * 2), wildGrass.high]).filter(([, , line]) => line).sort(([a], [b]) => (a < b ? -1 : 1));
  if (!hills) return known;
  const rings = (some) => some.flatMap((e) => { const line = outlineOf(e, p); return line ? [unpack(line).map(([lat, lon]) => to({ lat, lon }))] : []; });
  const mown = within(rings(named.filter((e) => isMown(e.tags) || listed.has(idOf(e)) || (e.tags.leisure === "park" && !wildGrass.parks?.includes(idOf(e)))))), home = within(homes);
  const around = (test, [x, y], far) => test([x, y]) || [0, 1, 2, 3, 4, 5, 6, 7].some((i) => test([x + 2 * far * Math.cos((i * Math.PI) / 4), y + 2 * far * Math.sin((i * Math.PI) / 4)]));
  const keep = (at) => {
    const q = to(at), [x, y] = q, d = 40;
    if (Math.max(Math.abs(x), Math.abs(y)) > reach * 2) return false;
    const slope = Math.hypot(up([x + d, y]) - up([x - d, y]), up([x, y + d]) - up([x, y - d])) / d;
    return slope >= HILLY && !around(mown, q, HEM) && !around(home, q, YARD);
  };
  const dLat = reach / 111320, dLon = dLat / Math.cos((center[0] * Math.PI) / 180);
  const seen = await grassFrom([center[0] - dLat, center[1] - dLon, center[0] + dLat, center[1] + dLon], keep, cover);
  return [...known, ...seen.map((r) => { const ring = r.map((q) => to(q)), kept = clip(ring.map((q) => q.map(Math.round)), reach * 2); return kept && pack(kept.map((q) => { const s = p.from(q); return [s.lat, s.lon]; })); }).filter(Boolean).map((line, i) => [`s${i + 1}`, sort, line, wildGrass.high])];
}

/** Paints the ground under the tall grass in the color it has from afar, because its stems are only drawn close by. It stands in `fields` in `scene.json`, with the shade 3, and wild grass with the shade 4, or 5 in the tropics. Its color comes from `rain`, in millimeters a year. */
export function paintTall(scene, plants, center, rain) {
  const { exact: to } = project(center), kept = (scene.fields ?? []).filter(([shade]) => shade < 3);
  const { fields: _, rain: __, ...rest } = scene, same = (p, q) => p[0] === q[0] && p[1] === q[1];
  const turning = (r) => Math.sign(r.reduce((n, [x, y], i) => { const [a, b] = r[(i + 1) % r.length]; return n + x * b - a * y; }, 0));
  const holds = (r, [x, y]) => r.reduce((is, [ax, ay], i) => { const [bx, by] = r[(i + 1) % r.length]; return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !is : is; }, false);
  const tall = plants.filter(([, kind]) => TALL.includes(kind)).flatMap(([, kind, steps]) => {
    // The one line is cut into its rings again. A part and its holes make one outline, where each hole runs the other way around, or it is painted too.
    const line = unpack(steps).map(([lat, lon]) => to({ lat, lon }).map(Math.round)), rings = [];
    for (let i = 0; i < line.length;) {
      if (i && same(line[i], line[0])) { i++; continue; }
      const end = line.findIndex((p, k) => k > i && same(p, line[i])), ring = line.slice(i, end < 0 ? line.length : end);
      rings.push(ring); i = end < 0 ? line.length : end + 1;
    }
    // Which part each hole belongs to, and the shortest way there that crosses nothing.
    const deep = rings.map((r) => rings.filter((o) => o !== r && holds(o, r[0]))), sides = rings.flatMap((r) => r.map((p, i) => [p, r[(i + 1) % r.length]]));
    const off = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])), clear = (p, q) => !sides.some(([a, b]) => off(p, q, a) * off(p, q, b) < 0 && off(a, b, p) * off(a, b, q) < 0);
    return rings.flatMap((r, i) => {
      if (deep[i].length % 2) return [];
      let out = turning(r) > 0 ? r : r.toReversed(), left = rings.filter((_, k) => deep[k].length === deep[i].length + 1 && deep[k].includes(r)).map((h) => (turning(h) < 0 ? h : h.toReversed()));
      while (left.length) {
        const ways = left.flatMap((h) => h.flatMap((p, k) => out.map((q, n) => ({ h, k, n, long: Math.hypot(p[0] - q[0], p[1] - q[1]), p, q })))).sort((a, b) => a.long - b.long), way = ways.find(({ p, q }) => clear(p, q)) ?? ways[0], { h, k, n } = way;
        out = [...out.slice(0, n + 1), ...h.slice(k), ...h.slice(0, k + 1), ...out.slice(n)];
        left = left.filter((o) => o !== h);
      }
      return [[kind === "tropic" ? 5 : kind === "wild" ? 4 : 3, ...out.flat()]];
    });
  });
  return kept.length + tall.length ? { ...rest, fields: [...kept, ...tall], ...(tall.some(([shade]) => shade >= 4) && { rain }) } : rest;
}

/** How wild grass looks in a place: by its climate, and by what "wildGrass" in `place.json` says otherwise. With `false` there, none grows. */
export async function wildOf({ center, wildGrass }, climate = climateOf) {
  if (wildGrass === false) return null;
  const { rain, warm } = await climate(center), own = { ...wildGrass, rain: wildGrass?.rain ?? rain };
  return { ...wildIn({ rain: own.rain, warm }, center[0]), ...own };
}

/** Adds credits to the list in the text of a `place.json`, and leaves everything else in it as it was written. */
export function credit(text, credits) {
  const { sources = [] } = JSON.parse(text), missing = credits.filter(({ name }) => !sources.some((s) => s.name === name)), from = /"sources":\s*\[/.exec(text);
  if (!missing.length || !from) return text;
  // The list ends at the bracket where what is before it is whole.
  let end = from.index + from[0].length - 1;
  for (;;) { end = text.indexOf("]", end + 1); try { JSON.parse(text.slice(from.index + from[0].length - 1, end + 1)); break; } catch { if (end < 0) return text; } }
  const before = text.slice(0, end).trimEnd(), one = missing.map((c) => `\n    ${JSON.stringify(c)}`).join(",");
  return `${before}${sources.length ? "," : ""}${one}\n  ${text.slice(end)}`;
}

/** Writes `gardens.json`. `extract` is a downloaded map, which saves asking at all. */
export async function addGardens(folder, say, { extract, read, cover, climate } = {}) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), file = join(folder, "gardens.json"), [lat, lon] = place.center;
  const dLat = place.reach / 111320, dLon = dLat / Math.cos((lat * Math.PI) / 180), edges = [lat - dLat, lon - dLon, lat + dLat, lon + dLon], box = edges.map((n) => n.toFixed(5)).join(",");
  const tall = place.tallGrass ?? [], wildGrass = await wildOf(place, climate).catch((e) => { if (place.wildGrass) throw e; say(`Its climate couldn't be read (${e.message}), so it gets no wild grass. To try again: npm run gardens`); return null; }), wild = wildGrass ? WILD : [], filters = [...FILTERS, ...wild], named = tall.map(({ id }) => `${id[0] === "r" ? "relation" : "way"}(${id.slice(1)});`).join("");
  const found = read ? await read(edges) : extract ? (await import("./extract.mjs")).readExtract(extract, [[...filters, ...(tall.length ? FIELDS : [])]], edges)[0] : await overpass(`[out:json][timeout:180];(${filters.map((f) => `${f}(${box});`).join("")}${named});out ${named || wild.length ? "" : "tags "}geom;`, { maxAge: RECENT });
  const scene = wild.length && existsSync(join(folder, "scene.json")) ? JSON.parse(readFileSync(join(folder, "scene.json"), "utf8")) : null, height = groundFrom(scene?.hills);
  const homes = (scene?.buildings ?? []).map(([, , ...f]) => f.flatMap((x, i) => (i % 2 ? [] : [[x, f[i + 1]]])));
  const plants = [...gardensFrom(found, place), ...tallFrom(found, tall, place), ...(await wildFrom(found, { ...place, wildGrass }, { up: height, homes, cover }))];
  if (!plants.length) { if (existsSync(file)) rmSync(file); return say(`Gardens: the map has no hedges, shrubs, flower beds or tall grass in ${place.name}.`); }
  const grows = plants.some(([, kind]) => WILDS.includes(kind)), seen = plants.some(([id]) => id[0] === "s"), rain = grows || place.wildGrass?.rain ? wildGrass.rain.reduce((s, n) => s + n, 0) : undefined;
  const text = readFileSync(join(folder, "place.json"), "utf8"), credited = credit(text, [...(seen ? [GRASSLAND] : []), ...(grows && !place.wildGrass?.rain ? [CLIMATE] : [])]);
  if (credited !== text) writeFileSync(join(folder, "place.json"), credited);
  writeFileSync(file, `{"source":"OpenStreetMap contributors${seen ? "; ESA WorldCover 2021" : ""}","license":"ODbL","read":"${new Date().toISOString().slice(0, 10)}",${rain === undefined ? "" : `"rain":${rain},`}"plants":[\n${plants.map((p) => JSON.stringify(p)).join(",\n")}\n]}\n`);
  if (existsSync(join(folder, "scene.json"))) {
    const before = readFileSync(join(folder, "scene.json"), "utf8"), after = JSON.stringify(paintTall(JSON.parse(before), plants, place.center, rain));
    if (after !== before) writeFileSync(join(folder, "scene.json"), after);
  }
  const n = (k) => plants.filter((p) => p[1] === k).length;
  say(`Gardens: ${n("hedge") + n("block")} hedges, ${n("bed")} flower beds and ${n("shrub")} shrubs in ${place.name}${tall.length ? `, and tall grass in ${tall.length}` : ""}${wild.length ? `, and ${n("wild") + n("tropic")} patches of wild grass` : ""}.`);
}

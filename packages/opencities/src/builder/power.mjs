// Overhead electricity and telecommunications, where OpenStreetMap maps the
// supports and the line between consecutive supports.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { project } from "./geo.mjs";
import { overpass, RECENT } from "./net.mjs";

const SOURCE = "OpenStreetMap contributors", LICENSE = "ODbL";
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const NODE_ID = /^n\d{1,15}$/, WAY_ID = /^w\d{1,15}$/;
const MAX_ELEMENTS = 250_000, MAX_POLES = 100_000, MAX_SPANS = 200_000;
const MAX_HEIGHT = 300, MAX_SPAN = 5_000;
const KINDS = ["pole", "tower", "telecom"], SPANS = ["minor_line", "line", "telecom"];

/** OSM filters used by both Overpass and readExtract. */
export const ASKED = [
  'node["power"~"^(pole|tower|transformer)$"]',
  'node["telecom"="pole"]',
  'way["power"~"^(line|minor_line)$"]',
  'way["telecom"~"^(line|cable|communication_line)$"]',
];

const numberId = (id) => {
  const n = typeof id === "number" || typeof id === "bigint" ? id : String(id ?? "").replace(/^[nw]/, "");
  return /^\d+$/.test(String(n)) ? Number(n) : NaN;
};
const nodeId = (id) => {
  const n = numberId(id);
  return Number.isSafeInteger(n) && n > 0 ? `n${n}` : null;
};
const wayId = (id) => {
  const n = numberId(id);
  return Number.isSafeInteger(n) && n > 0 ? `w${n}` : null;
};
const finitePoint = (p) => p && Number.isFinite(p.lat) && Number.isFinite(p.lon) &&
  Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180;

function active(t) {
  if (["yes", "true"].includes(t.disused) || ["yes", "true"].includes(t.abandoned) ||
      ["yes", "true"].includes(t.proposed) || ["yes", "true"].includes(t.construction) ||
      ["yes", "true"].includes(t.demolished) || ["yes", "true"].includes(t.razed)) return false;
  if ([t.location, t["power:location"], t["telecom:location"]].some((v) => /^(underground|underwater|indoor|buried)$/.test(v)) ||
      ["yes", "true"].includes(t.tunnel) || ["yes", "true"].includes(t.covered) ||
      ["yes", "true"].includes(t.indoor)) return false;
  return !Object.keys(t).some((k) => /^(disused|abandoned|proposed|construction|demolished|razed):/.test(k));
}

function transformerSupport(t) {
  return t.transformer === "distribution" &&
    (t.support === "pole" || t["support:type"] === "pole" || t.location === "pole" ||
      t["pole:type"] !== undefined || t["transformer:mounting"] === "pole" || t.mounting === "pole");
}

function heightOf(t) {
  const said = t.height ?? t["pole:height"] ?? t["tower:height"];
  if (said === undefined || said === "") return 0;
  const m = String(said).trim().match(/^([0-9]+(?:\.[0-9]+)?)\s*(m|meter(?:s)?|metre(?:s)?|ft|feet)?$/i);
  if (!m) return 0;
  let n = Number(m[1]);
  if (m[2]?.toLowerCase().startsWith("ft") || m[2]?.toLowerCase() === "feet") n /= 3.280839895;
  return Number.isFinite(n) && n > 0 && n <= MAX_HEIGHT ? Math.round(n * 10) / 10 : 0;
}

function materialOf(t) {
  const value = String(t.material ?? t["pole:material"] ?? t["tower:material"] ?? "").trim().toLowerCase();
  if (/^(wood|wooden|timber)$/.test(value)) return "wood";
  if (/^(steel)$/.test(value)) return "steel";
  if (/^(concrete|reinforced_concrete)$/.test(value)) return "concrete";
  return "";
}

function supportOf(e) {
  const t = e.tags ?? {};
  if (!active(t)) return null;
  const power = t.power, telecom = t.telecom;
  if (power === "transformer" && !transformerSupport(t)) return null;
  const kind = power === "tower" ? "tower" : /^(pole|transformer)$/.test(power ?? "") ? "pole" : telecom === "pole" ? "telecom" : null;
  if (!kind || !finitePoint(e)) return null;
  const transformer = power === "transformer" || (power === "pole" && t.transformer === "distribution");
  return { id: nodeId(e.id), lat: e.lat, lon: e.lon, kind, height: heightOf(t), material: materialOf(t), flags: (transformer ? 1 : 0) | (t.highway === "street_lamp" ? 2 : 0) };
}

function spanKind(t) {
  if (t.power === "minor_line" || t.power === "line") return t.power;
  if (/^(line|cable|communication_line)$/.test(t.telecom ?? "")) return "telecom";
  return null;
}

function cablesOf(t) {
  if (t.cables === undefined || t.cables === "") return 0;
  const n = Number(t.cables);
  return Number.isInteger(n) && n >= 1 && n <= 12 ? n : null;
}

const rounded = (n) => Math.round(n * 1e6) / 1e6;
const compareId = (a, b) => numberId(a) - numberId(b) || String(a).localeCompare(String(b));

/**
 * Turn a permitted OSM answer into the compact power.json arrays.
 * Supports are only connected when their node ids occur on the same mapped
 * way; nearest-pole guesses are intentionally not made.
 */
export function powerFrom(input, { center, reach }) {
  if (!Array.isArray(input) || input.length > MAX_ELEMENTS) throw new RangeError("power elements are missing or too large");
  if (!Array.isArray(center) || center.length !== 2 || !center.every(Number.isFinite) || !(Number.isFinite(reach) && reach > 0)) {
    throw new TypeError("power needs a map center and reach");
  }
  const { exact: to } = project(center), limit = reach * 2;
  const on = (p) => p && Math.max(Math.abs(p[0]), Math.abs(p[1])) <= limit;
  const raw = new Map();
  for (const e of input) {
    if (e?.type !== "node") continue;
    const p = supportOf(e);
    if (!p?.id) continue;
    const xy = to(p), id = p.id;
    if (!Number.isFinite(xy[0]) || !Number.isFinite(xy[1])) continue;
    raw.set(id, { ...p, xy, inMap: on(xy) });
  }
  const bySpot = new Map(), aliases = new Map(), supports = [...raw.values()].filter((p) => p.inMap).sort((a, b) => compareId(a.id, b.id));
  const priority = { telecom: 1, pole: 2, tower: 3 };
  for (const p of supports) {
    const spot = `${rounded(p.lat)},${rounded(p.lon)}`, old = bySpot.get(spot);
    if (!old) {
      const made = { ...p };
      bySpot.set(spot, made);
    } else {
      if (priority[p.kind] > priority[old.kind]) old.kind = p.kind;
      old.height = Math.max(old.height, p.height);
      old.material ||= p.material;
      old.flags |= p.flags;
    }
    aliases.set(p.id, bySpot.get(spot));
  }
  const poles = [...bySpot.values()].sort((a, b) => compareId(a.id, b.id));
  if (poles.length > MAX_POLES) throw new RangeError("power map has too many supports");
  const index = new Map(poles.map((p, i) => [p.id, i]));
  const edgeMap = new Map();
  for (const e of input) {
    if (!e || e.type !== "way" || !Array.isArray(e.nodes) || !active(e.tags ?? {})) continue;
    const kind = spanKind(e.tags ?? {}), cables = cablesOf(e.tags ?? {}), id = wayId(e.id);
    if (!kind || cables === null || !id) continue;
    if (e.tags.telecom === "cable" && e.tags.location !== "overhead" && e.tags["telecom:location"] !== "overhead") continue;
    for (let i = 1; i < e.nodes.length; i++) {
      const a = aliases.get(nodeId(e.nodes[i - 1])), b = aliases.get(nodeId(e.nodes[i]));
      if (!a || !b || a === b) continue;
      if ([e.geometry?.[i - 1], e.geometry?.[i]].some((p) => finitePoint(p) && !on(to(p)))) continue;
      const length = Math.hypot(a.xy[0] - b.xy[0], a.xy[1] - b.xy[1]) / 2;
      if (!length || length > MAX_SPAN) continue;
      const from = index.get(a.id), end = index.get(b.id), lo = Math.min(from, end), hi = Math.max(from, end);
      const key = `${lo}:${hi}`, old = edgeMap.get(key);
      if (!old || compareId(id, old[0]) < 0 || (id === old[0] && cables > old[4])) edgeMap.set(key, [id, lo, hi, kind, cables]);
    }
  }
  if (edgeMap.size > MAX_SPANS) throw new RangeError("power map has too many spans");
  const spans = [...edgeMap.values()].sort((a, b) => compareId(a[0], b[0]) || a[1] - b[1] || a[2] - b[2] || a[3].localeCompare(b[3]));
  return {
    poles: poles.map(({ id, lat, lon, kind, height, material, flags }) => [id, rounded(lat), rounded(lon), kind, height, material, flags]),
    spans,
  };
}

function validDay(value) {
  return DAY.test(value ?? "") && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

/** Validate a power.json object without throwing, including malformed input. */
export function checkPower(file, { center, reach }) {
  const bad = [], say = (message) => bad.push(message);
  if (!file || typeof file !== "object" || Array.isArray(file)) return ["must be made with npm run power"];
  const { source, license, read, poles, spans, ...more } = file;
  if (source !== SOURCE || license !== LICENSE || !validDay(read) || Object.keys(more).length || !Array.isArray(poles) || !Array.isArray(spans)) {
    return ["must be made with npm run power"];
  }
  if (!Array.isArray(center) || center.length !== 2 || !center.every(Number.isFinite) || !(Number.isFinite(reach) && reach > 0)) return ["needs a valid map center and reach"];
  const { exact: to } = project(center), limit = reach * 2, ids = new Set(), spots = new Set();
  if (poles.length > MAX_POLES || spans.length > MAX_SPANS) say("has too much mapped utility");
  for (const [i, row] of poles.entries()) {
    if (!Array.isArray(row) || row.length !== 7) { say(`pole ${i + 1} is malformed`); continue; }
    const [id, lat, lon, kind, height, material, flags] = row, p = Number.isFinite(lat) && Number.isFinite(lon) ? to({ lat, lon }) : null;
    if (!NODE_ID.test(id ?? "") || ids.has(id)) say(`pole ${i + 1} needs its own node id`);
    ids.add(id);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || !p || Math.max(...p.map(Math.abs)) > limit + 10) say(`${id}: is outside this map`);
    const spot = p && `${rounded(lat)},${rounded(lon)}`;
    if (spot && spots.has(spot)) say(`${id}: duplicates another pole`); else if (spot) spots.add(spot);
    if (!KINDS.includes(kind) || !(height === 0 || (Number.isFinite(height) && height > 0 && height <= MAX_HEIGHT)) ||
        !["", "wood", "steel", "concrete"].includes(material) || !Number.isInteger(flags) || flags < 0 || flags > 3) say(`${id}: has an unsupported kind, height, material or flags`);
  }
  const edgeKeys = new Set();
  for (const [i, row] of spans.entries()) {
    if (!Array.isArray(row) || row.length !== 5) { say(`span ${i + 1} is malformed`); continue; }
    const [id, from, toIndex, kind, cables] = row;
    if (!WAY_ID.test(id ?? "") || !Number.isInteger(from) || !Number.isInteger(toIndex) || from < 0 || toIndex < 0 || from >= poles.length || toIndex >= poles.length || from === toIndex ||
        !SPANS.includes(kind) || !Number.isInteger(cables) || cables < 0 || cables > 12) { say(`span ${i + 1} has unsupported data`); continue; }
    const key = `${Math.min(from, toIndex)}:${Math.max(from, toIndex)}`;
    if (edgeKeys.has(key)) say(`${id}: overlaps another span`); else edgeKeys.add(key);
    const a = poles[from], b = poles[toIndex];
    if (!Array.isArray(a) || a.length !== 7 || !Array.isArray(b) || b.length !== 7 ||
        !Number.isFinite(a[1]) || !Number.isFinite(a[2]) || !Number.isFinite(b[1]) || !Number.isFinite(b[2])) {
      say(`${id}: has malformed endpoints`);
      continue;
    }
    const pa = to({ lat: a[1], lon: a[2] }), pb = to({ lat: b[1], lon: b[2] });
    if (!pa.every(Number.isFinite) || !pb.every(Number.isFinite) || Math.hypot(pa[0] - pb[0], pa[1] - pb[1]) / 2 > MAX_SPAN) say(`${id}: is too long`);
  }
  return bad;
}

/** Writes power.json, leaving an existing file untouched if reading/checking fails. */
export async function addPower(folder, say, { extract, read, day = new Date().toISOString().slice(0, 10) } = {}) {
  const place = JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), file = join(folder, "power.json"), [lat, lon] = place.center;
  const dLat = (place.reach * 1.05) / 111320, dLon = dLat / Math.cos((lat * Math.PI) / 180);
  const edges = [lat - dLat, lon - dLon, lat + dLat, lon + dLon], box = `(${edges.map((n) => n.toFixed(5)).join(",")})`;
  const found = read ? await read(edges) : extract ? (await import("./extract.mjs")).readExtract(extract, [ASKED], edges)[0]
    : await overpass(`[out:json][timeout:180];(${ASKED.map((q) => `${q}${box};`).join("")});out body geom;`, { maxAge: RECENT });
  const made = powerFrom(found, place);
  if (!made.poles.length && !made.spans.length) {
    if (existsSync(file)) { rmSync(file); return say(`Overhead utilities: the map has none in ${place.name}. Removed power.json.`); }
    return say(`Overhead utilities: the map has none in ${place.name}.`);
  }
  const data = { source: SOURCE, license: LICENSE, read: day, ...made };
  if (checkPower(data, place).length) throw new Error("power data did not pass its own check");
  writeFileSync(file, `${JSON.stringify(data)}\n`);
  say(`Overhead utilities: ${made.poles.length} supports and ${made.spans.length} spans in ${place.name}.`);
}

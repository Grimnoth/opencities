// Keep just the mapped outlines. At preparation time the fences and cranes become ordinary light models in their own squares.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readExtract } from "./extract.mjs";
import { area, boxOf, inside, project, simplify, tidy } from "./geo.mjs";
import { cornersOf } from "./models.mjs";
import { overpass, RECENT } from "./net.mjs";
import { siteModel } from "./site-model.mjs";

const filters = ['way["building"="construction"]', 'way["landuse"="construction"]'];
const FINISH = ["opening_date", "end_date", "completion_date", "construction:end_date", "construction:opening_date", "construction:completion_date", "construction_end_expected"];
const read = (folder, file) => JSON.parse(readFileSync(join(folder, file), "utf8"));
const day = (date) => new Date(date).toISOString().slice(0, 10);

function fullDate(text) {
  const m = typeof text === "string" && text.match(/^(\d{4}-\d\d-\d\d)(?:[T ]((?:[01]\d|2[0-3]):\d\d(?::\d\d(?:\.\d+)?)?)(Z|[+-]\d\d:?\d\d)?)?$/i);
  // JavaScript rolls 31 February into March. Don't take that for a date.
  if (!m || !Number.isFinite(Date.parse(m[1])) || day(m[1]) !== m[1]) return null;
  if (!m[2]) return m[1];
  const at = Date.parse(`${m[1]}T${m[2]}${m[3] ?? "Z"}`);
  return Number.isFinite(at) ? day(at) : null;
}

function passed(text, today) {
  if (typeof text !== "string") return false;
  // Compare a quarter by its last month, and a year or month only to the same part of today.
  const q = text.replace(/^Q([1-4]) (\d{4})$/i, "$2 Q$1").match(/^(\d{4})[ -]Q([1-4])$/i);
  if (q) text = `${q[1]}-${String(3 * q[2]).padStart(2, "0")}`;
  if (/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(text)) return text < today.slice(0, text.length);
  const end = fullDate(text);
  return end !== null && end < today;
}

export function whyNot({ timestamp, tags }, today) {
  const edited = fullDate(timestamp);
  if (!edited) return "undated";
  const now = day(today), since = (Number(now.slice(0, 4)) - 2) + now.slice(4).replace("-02-29", "-02-28");
  if (edited < since) return "old";
  return FINISH.some((key) => passed(tags?.[key], now)) ? "over" : null;
}

export async function refreshSites(folder, say, extract, today) {
  const place = read(folder, "place.json"), p = project(place.center), k = place.reach * 2;
  const a = p.from([-k, -k]), b = p.from([k, k]), box = [a.lat, a.lon, b.lat, b.lon];
  const ways = extract ? readExtract(extract, [filters], box)[0] :
    await overpass(`[out:json][timeout:90];(${filters.map((q) => `${q}(${box.map((n) => n.toFixed(5)).join(",")});`).join("")});out meta geom;`, { maxAge: RECENT });
  if (!Array.isArray(ways)) throw new Error("OpenStreetMap didn't return a list of construction sites.");
  saveSites(folder, place, read(folder, "scene.json"), ways, say, today);
}

export function saveSites(folder, place, scene, ways, say, today = new Date()) {
  const p = project(place.center), candidates = [], left = { undated: 0, old: 0, over: 0 };
  for (const way of ways) {
    const { type, id, tags: t, geometry } = way;
    if (type !== "way" || !(t?.building === "construction" || t?.landuse === "construction")) continue;
    if (t.location === "underground" || t.highway || t.railway || /rail|road|service|widening|renovation|demolition|tunnel|motorway|unclassified|park|recreation_ground/i.test(t.construction ?? "")) continue;
    if (!geometry?.length || geometry.some((v) => !v)) continue;
    const line = geometry.map(p.to);
    if (line[0][0] !== line.at(-1)[0] || line[0][1] !== line.at(-1)[1]) continue;
    const ring = tidy(simplify(line.slice(0, -1), 1));
    if (!ring || !fits(ring, place.reach)) continue;
    const reason = whyNot(way, today);
    if (reason) { left[reason]++; continue; }
    candidates.push([`w${id}`, ring]);
  }
  // Take the entire yard before the planned buildings inside it.
  candidates.sort((a, b) => area(b[1]) - area(a[1]) || a[0].localeCompare(b[0]));
  const sites = vacant(place, scene, candidates), file = join(folder, "sites.json");
  if (sites.length) writeFileSync(file, JSON.stringify({ checked: day(today), sites }) + "\n");
  else rmSync(file, { force: true });
  const { undated, old, over } = left, reasons = [undated && `${undated} undated`, old && `${old} last edited more than 2 years ago`, over && `${over} past their finish or opening date`].filter(Boolean);
  say(`Kept ${sites.length} construction site${sites.length === 1 ? "" : "s"} in ${folder}.${reasons.length ? ` Left out ${reasons.join(", ")}.` : ""}`);
}

// Very long, thin works tend to be transport corridors. Bound the number of fence panels too.
const fits = (ring, reach) => Array.isArray(ring) && ring.length >= 3 && ring.length <= 48 &&
  ring.every((q) => Array.isArray(q) && q.length === 2 && q.every((n) => Number.isInteger(n) && Math.abs(n) <= reach * 2)) &&
  new Set(ring.map(String)).size === ring.length && area(ring) >= 180 &&
  ring.reduce((sum, [x, y], i) => sum + Math.hypot(x - ring.at(i - 1)[0], y - ring.at(i - 1)[1]), 0) <= 1000;

const pairs = (row, start) => Array.from({ length: (row.length - start) / 2 }, (_, i) => row.slice(start + i * 2, start + i * 2 + 2));
const side = ([x, y], [a, b], [u, v]) => (a - x) * (v - y) - (b - y) * (u - x);
function overlaps(r, s) {
  if (r.some((p) => inside(p, s)) || s.some((p) => inside(p, r))) return true;
  return r.some((a, i) => {
    const b = r[(i + 1) % r.length];
    return s.some((c, j) => {
      const d = s[(j + 1) % s.length];
      return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
    });
  });
}

/** Recheck when preparing a map: a new landmark or a corrected building can arrive between two site surveys. */
export function vacant(place, scene, candidates) {
  if (!candidates.length) return [];
  const used = new Set([...(place.completed ?? []), ...(place.unfinished ?? [])].map((b) => b.id)), held = new Map(), sites = [];
  // Only index streets and buildings in the 250 m cells that contain a candidate.
  function cells([w, s, e, n], visit) {
    for (let x = Math.floor(w / 500); x <= Math.floor(e / 500); x++) {
      for (let y = Math.floor(s / 500); y <= Math.floor(n / 500); y++) visit(`${x},${y}`);
    }
  }
  for (const [, ring] of candidates) cells(boxOf(ring), (key) => held.set(key, []));
  const hold = (id, ring) => {
    if (id) used.add(id);
    const box = boxOf(ring);
    cells(box, (key) => held.get(key)?.push({ box, ring }));
  };
  for (const b of scene.buildings) hold(b[0], pairs(b, 2));
  for (const p of scene.parts ?? []) hold(p[9], pairs(p, 10));
  for (const m of scene.models ?? []) {
    const [a, b, c, d] = boxOf(cornersOf(m).map(([x, , y]) => [x / 5, y / 5]));
    hold(m.id, [[a, b], [c, b], [c, d], [a, d]]);
  }
  const roads = (rows, stride) => {
    for (const row of rows ?? []) for (let i = 1; i + stride + 1 < row.length; i += stride) {
      const x = row[i], y = row[i + 1], a = row[i + stride], b = row[i + stride + 1];
      const k = row[0] / (Math.hypot(a - x, b - y) || 1), u = (b - y) * k, v = (x - a) * k;
      hold(null, [[x + u, y + v], [a + u, b + v], [a - u, b - v], [x - u, y - v]]);
    }
  };
  roads(scene.roads, 2);
  roads(scene.decks, 3);
  for (const [id, ring] of candidates) {
    if (used.has(id)) continue;
    const box = boxOf(ring), [w, s, e, n] = box;
    let taken = false;
    cells(box, (key) => {
      taken ||= held.get(key).some(({ box: [a, b, c, d], ring: other }) => a < e && b < n && c > w && d > s && overlaps(ring, other));
    });
    if (taken) continue;
    hold(id, ring);
    sites.push([id, ring]);
  }
  return sites;
}

export function addSites(folder, place, scene, groundOf) {
  if (!existsSync(join(folder, "sites.json"))) return 0;
  const { sites, checked } = read(folder, "sites.json");
  if (!/^\d{4}-\d\d-\d\d$/.test(checked) || !Array.isArray(sites) ||
    !sites.every(([id, ring]) => /^w\d+$/.test(id) && fits(ring, place.reach))) throw new Error("Invalid construction outlines. Run npm run sites again.");
  const ground = groundOf(scene.hills);
  const models = vacant(place, scene, sites).map(([id, ring]) => siteModel(id, ring, ground));
  if (models.length) (scene.models ??= []).push(...models);
  return models.length;
}

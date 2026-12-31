// Writes places/au/brisbane/houses.json: how common Brisbane's old timber houses are, estimated from the council's own map of its character areas.
// The map is "Traditional building character overlay", © Brisbane City Council, CC BY 4.0. SOURCES.md credits it and says what was changed.
//   node site/scripts/art/brisbane-houses.mjs
// The council draws an outline around every block of streets whose houses of 1946 and before are kept. Those outlines are far too many for the viewer, so this counts, in squares of 250 m, how many of the small, low buildings on our map have their middle inside one. Squares in a row with about the same share become one rule. The council counts no houses and says nothing here about a single one.
import { readFileSync, writeFileSync } from "node:fs";
import { numbersOf } from "../../../packages/opencities/src/engine/squares.ts";
import { HOUSES } from "../../../packages/opencities/src/engine/houses.ts";
import { getJson } from "../../../packages/opencities/src/builder/net.mjs";
import { insideOf, project } from "../../../packages/opencities/src/builder/geo.mjs";

const folder = new URL("../../../places/au/brisbane/", import.meta.url), read = (name) => JSON.parse(readFileSync(new URL(name, folder), "utf8"));
const DATA = "cp14-traditional-building-character-overlay", PAGE = `https://data.brisbane.qld.gov.au/explore/dataset/${DATA}/`;
/** Half a square's side in the map's half meters, the fewest houses that say anything, and the steps in which shares are written. */
const SIDE = 500, LEAST = 4, STEP = 0.1;
// A joined outline often stands for two cottages. Keep the smaller limit for a single house.
const SINGLE = HOUSES.queenslander.single, BLOCK = 720;
const { center } = read("place.json"), { buildings, gone, joinedFrom = Infinity } = read("scene.json"), p = project(center);

const { features } = await getJson(`https://data.brisbane.qld.gov.au/api/explore/v2.1/catalog/datasets/${DATA}/exports/geojson`);
const areas = features.flatMap(({ geometry: g }) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates)).map(([outer]) => {
  const ring = outer.map(([lon, lat]) => p.to({ lat, lon })), xs = ring.map((q) => q[0]), ys = ring.map((q) => q[1]);
  return { holds: insideOf(ring), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
});
const cells = new Map(), key = (x, y) => `${Math.floor(x / SIDE)},${Math.floor(y / SIDE)}`;
for (const a of areas) for (let x = Math.floor(a.box[0] / SIDE); x <= Math.floor(a.box[2] / SIDE); x++) for (let y = Math.floor(a.box[1] / SIDE); y <= Math.floor(a.box[3] / SIDE); y++) { const k = `${x},${y}`; cells.set(k, [...(cells.get(k) ?? []), a]); }

const seen = new Map(), numbers = numbersOf(buildings.length, gone);
for (const [i, [, height, ...line]] of buildings.entries()) {
  if (height < 6 || height > 19) continue;
  let x = 0, y = 0, size = 0;
  for (let k = 0; k < line.length; k += 2) { const [a, b] = [line[k], line[k + 1]], [c, d] = [line[(k + 2) % line.length], line[(k + 3) % line.length]]; x += a; y += b; size += a * d - c * b; }
  x /= line.length / 2; y /= line.length / 2; size = Math.abs(size) / 8;
  if (size < 60 || size > (numbers[i] >= joinedFrom ? BLOCK : SINGLE)) continue;
  const k = key(x, y), own = seen.get(k) ?? { all: 0, old: 0 };
  own.all++; if (cells.get(k)?.some((a) => a.holds([x, y]))) own.old++;
  seen.set(k, own);
}
const shares = new Map([...seen].filter(([, s]) => s.old >= LEAST).map(([k, s]) => [k, Math.min(1, Math.ceil(s.old / s.all / STEP) * STEP)]));
const spot = (x, y) => { const { lat, lon } = p.from([x, y]); return [+lat.toFixed(5), +lon.toFixed(5)]; };
// Rows of squares first, then rows of the same length that lie on top of each other.
let rows = [];
for (const [k, share] of [...shares].map(([k, s]) => [k.split(",").map(Number), s]).sort(([a], [b]) => a[1] - b[1] || a[0] - b[0])) {
  const last = rows.at(-1);
  if (last && last.y0 === k[1] && last.x1 === k[0] && Math.abs(last.share - share) < STEP * 1.5) { last.x1++; last.sum += share; last.n++; last.share = last.sum / last.n; } else rows.push({ x0: k[0], x1: k[0] + 1, y0: k[1], y1: k[1] + 1, share, sum: share, n: 1 });
}
for (let again = true; again; ) {
  again = false;
  for (const a of rows) { const b = rows.find((b) => b !== a && b.x0 === a.x0 && b.x1 === a.x1 && b.y0 === a.y1 && Math.abs(a.share - b.share) < STEP * 1.5); if (b) { a.y1 = b.y1; a.share = (a.share + b.share) / 2; rows = rows.filter((r) => r !== b); again = true; break; } }
}
const rules = rows.map((r) => ({ style: "queenslander", height: [3, 9.5], size: [60, BLOCK], ...(r.share < 0.95 && { share: +r.share.toFixed(2) }), area: [spot(r.x0 * SIDE, r.y0 * SIDE), spot(r.x1 * SIDE, r.y0 * SIDE), spot(r.x1 * SIDE, r.y1 * SIDE), spot(r.x0 * SIDE, r.y1 * SIDE)], source: PAGE, checked: "2026-12-31" }));
writeFileSync(new URL("houses.json", folder), `{\n  "about": "We estimated how common Queenslanders are from the share of small, low buildings whose middle falls in one of the council's areas of traditional building character. We count single houses up to 420 square metres and joined blocks up to 720. Nearby squares of 250 m with about the same share are one rule. The style, paint and stairs of any one house are estimates.",\n  "rules": [\n    ${rules.map((r) => JSON.stringify(r)).join(",\n    ")}\n  ]\n}\n`);
console.log(`${features.length} character areas, ${[...seen.values()].reduce((n, s) => n + s.old, 0)} of ${[...seen.values()].reduce((n, s) => n + s.all, 0)} single houses and joined blocks stand in one, ${rules.length} rules.`);

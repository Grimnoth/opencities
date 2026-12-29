// Surrey's railways: OpenStreetMap's tracks, platforms and lines, as `npm run trains` lays them everywhere, with SkyTrain and the viaduct at New Westminster at the heights that surrey-decks.mjs measured.
// Usage, from the main folder: node site/scripts/art/surrey-rails.mjs [places/ca/surrey]
// The map doesn't say how high a viaduct is, so the command would run the trains 7 m up, about 40 m below the cables of SkyBridge.
// The file has no `made`, so `npm run trains` leaves it alone. Run this again instead, after `npm run roads` or a change of the ground.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { overpass, RECENT } from "../../../packages/opencities/src/builder/net.mjs";
import { ASKED, layRails } from "../../../packages/opencities/src/builder/trains.mjs";

const { abs, cos, hypot, max, min, PI } = Math, read = (f) => JSON.parse(readFileSync(f, "utf8"));
const [folder = "places/ca/surrey"] = process.argv.slice(2), place = read(`${folder}/place.json`), scene = read(`${folder}/scene.json`), { center: [lat, lon], reach } = place, KX = METERS * cos((lat * PI) / 180);
const { tracks, roads } = read("packages/opencities/src/builder/cities/ca-surrey-decks.json"), flat = (l) => l.map(([a, b, up]) => [(b - lon) * KX, (a - lat) * METERS, up - scene.hills.low]), decks = tracks.map(flat);

const d = (reach * 1.1) / METERS, e = d / abs(cos((lat * PI) / 180)), at = `(${[lat - d, lon - e, lat + d, lon + e].map((n) => n.toFixed(5)).join(",")});`;
const elements = await Promise.all(ASKED.map((l, i) => overpass(`[out:json][timeout:180][maxsize:1000000000];(${l.map((f) => f + at).join("")});out body${i === 1 ? "" : " geom"};`, { maxAge: RECENT })));
const railways = elements[0].filter((w) => w.geometry).map((w) => ({ heights: w.tags?.railway === "subway" ? decks : roads[w.id] ? [flat(roads[w.id])] : [], line: w.geometry.map((g) => [(g.lon - lon) * KX, (g.lat - lat) * METERS]) }));
const offLine = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return [hypot(a[0] + dx * t - x, a[1] + dy * t - y), t]; };
/** The measured height at a spot of a railway, or null where nobody measured that railway. An ordinary track that runs beside or under SkyTrain never gets SkyTrain's height. */
function measured(x, y) {
  let own = [Infinity, []], best = [6, null];
  for (const { heights, line } of railways) for (let i = 1; i < line.length; i++) { const [off] = offLine(x, y, line[i - 1], line[i]); if (off < own[0]) own = [off, heights]; }
  for (const line of own[1]) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], [off, t] = offLine(x, y, a, b);
    if (off < best[0]) best = [off, a[2] + (b[2] - a[2]) * t];
  }
  return best[1];
}
// Tracks on a bridge that hangs from cables have no posts under them.
const models = readdirSync(`${folder}/bridges`).map((f) => ({ road: { along: read(`${folder}/bridges/${f}`).ends } }));
if (existsSync(`${folder}/models`)) for (const f of readdirSync(`${folder}/models`).filter((f) => f.endsWith(".json"))) models.push(read(`${folder}/models/${f}`));
writeFileSync(`${folder}/rails.json`, `${JSON.stringify(layRails(elements, place, scene, console.log, { measured, models }))}\n`);

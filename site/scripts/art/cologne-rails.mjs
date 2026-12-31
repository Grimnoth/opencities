// The railways of Cologne. `npm run trains` lays them everywhere else, and this script uses its code. The tracks, platforms, lines and stops are OpenStreetMap's.
// It corrects what the command can't know: how high the tracks lie on the Hohenzollern Bridge, on two bridges with a street on both sides of the tracks, and through Cologne Central Station.
// The command takes a long bridge for a viaduct 7 m above the ground. But the railway through the old town already lies on a bank in the state's ground heights, level with the bridge.
// Run with: node site/scripts/art/cologne-rails.mjs [a downloaded map, .osm.pbf]. Run it again after `npm run roads`. It writes places/de/cologne/rails.json.
import { readFileSync, writeFileSync } from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { readExtract } from "../../../packages/opencities/src/builder/extract.mjs";
import { METERS } from "../../../packages/opencities/src/builder/geo.mjs";
import { overpass, RECENT } from "../../../packages/opencities/src/builder/net.mjs";
import { seatRails } from "../../../packages/opencities/src/builder/seat.mjs";
import { ASKED, layRails } from "../../../packages/opencities/src/builder/trains.mjs";

const { max, min, abs, round, hypot, ceil } = Math;
const folder = new URL("../../../places/de/cologne/", import.meta.url).pathname, read = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
const place = read("place.json"), scene = read("scene.json"), bridge = read("models/hohenzollern-bridge.json"), { center: [lat, lon], reach } = place, KX = METERS * Math.cos((lat * Math.PI) / 180);
const flat = ([a, b]) => [(b - lon) * KX, (a - lat) * METERS], under = groundFrom(scene.hills), ground = (x, y) => under([x * 2, y * 2]);

// 1. The map's own data.
const d = (reach * 1.1) / METERS, e = (reach * 1.1) / KX, box = [lat - d, lon - e, lat + d, lon + e], at = `(${box.map((n) => n.toFixed(5)).join(",")});`, file = process.argv[2];
const elements = file ? readExtract(file, ASKED, box) : await Promise.all(ASKED.map((l, i) => overpass(`[out:json][timeout:180][maxsize:1000000000];(${l.map((f) => f + at).join("")});out body${i === 1 ? "" : " geom"};`, { maxAge: RECENT })));

// 2. Bridges. Tracks take the height of a deck they lie on, so the model's deck counts as one, and the two halves of a street reach the tracks between them.
const over = ([, ...p]) => { const x = p.filter((_, i) => i % 3 === 0).map((v) => v / 2), y = p.filter((_, i) => i % 3 === 1).map((v) => v / 2); return min(...x) < 420 && max(...x) > 700 && max(...y) < -300; };
const decks = [...scene.decks.map((r) => (over(r) ? [30, ...r.slice(1)] : r)), [44, ...bridge.road.along.flatMap(([a, b, up]) => [...flat([a, b]).map((v) => round(v * 2)), up * 2])]];
const rails = layRails(elements, place, { ...scene, decks }, console.log);

// 3. From the yard north of the station to the bridge, the tracks are level. East and north are in meters from the map's center.
const HALL = 18.7, DECK = 17.65, FALL = [147, 315];
/** How high the rails are, and how much that counts: all of it in the station, and nothing at the yard, where the ground is right. */
function level(x, y) {
  const share = (v) => max(0, min(1, v)), own = x > -650 && x < FALL[1] && y > -60 && y < 1050 ? share((1040 - y) / 130) * share((x + 650) / 120) : 0;
  return [HALL - (HALL - DECK) * share((x - FALL[0]) / (FALL[1] - FALL[0])), own];
}
const lift = (p, more = 0) => { const [up, own] = level(p.x, p.y); return own && p.up > ground(p.x, p.y) - 0.5 ? { ...p, up: p.up + (up + more - p.up) * own, own } : p; };
const open = (list, from = 0) => { const out = []; let x = 0, y = 0, up = 0; for (let i = from; i < list.length; i += 3) out.push({ x: (x += list[i]) / 10, y: (y += list[i + 1]) / 10, up: (up += list[i + 2]) / 10 }); return out; };
const packed = (line) => { let last = [0, 0, 0]; return line.flatMap((p) => { const v = [p.x, p.y, p.up].map((n) => round(n * 10)), step = v.map((q, i) => q - last[i]); last = v; return step; }); };
/** The same line with a point at least every 12 m where the heights change. */
const fine = (line) => line.flatMap((p, i) => { const q = line[i + 1]; if (!q) return [p]; const n = level(p.x, p.y)[1] || level(q.x, q.y)[1] ? ceil(hypot(q.x - p.x, q.y - p.y) / 12) || 1 : 1; return Array.from({ length: n }, (_, k) => ({ x: p.x + ((q.x - p.x) * k) / n, y: p.y + ((q.y - p.y) * k) / n, up: p.up + ((q.up - p.up) * k) / n })); });
/** Leaves out the points that lie on the line between their neighbors. */
function thin(line) {
  const out = [line[0]];
  for (let i = 1, from = 0; i < line.length; i++) {
    const a = line[from], b = line[i + 1], off = b && line.slice(from + 1, i + 1).some((p) => { const long = hypot(b.x - a.x, b.y - a.y) || 1, t = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / long ** 2; return abs((p.x - a.x) * (b.y - a.y) - (p.y - a.y) * (b.x - a.x)) / long > 0.08 || abs(p.up - a.up - (b.up - a.up) * t) > 0.06; });
    if (!b || off) { out.push(line[i]); from = i; }
  }
  return out;
}
rails.tracks = rails.tracks.flatMap((t) => {
  const line = fine(open(t, 1)).map((p) => lift(p)), wired = t[0] % 2 === 0, parts = [];
  if (!line.some((p) => p.own)) return [t];
  // Over a street or beside the bank, the tracks lie on a bridge. Inside the station's model its own floor carries them.
  const kindOf = (p, q) => { if (!(p.own > 0.5)) return t[0]; const x = (p.x + q.x) / 2, y = (p.y + q.y) / 2; return p.up - min(ground(x, y), ground(p.x, p.y), ground(q.x, q.y)) > (y < 360 ? 1.1 : 3) ? (wired ? 4 : 5) : wired ? 0 : 1; };
  line.slice(0, -1).forEach((p, i) => { const q = line[i + 1], kind = kindOf(p, q), last = parts.at(-1); if (last?.kind === kind) last.line.push(q); else parts.push({ kind, line: [p, q] }); });
  return parts.map(({ kind, line: l }) => [kind, ...packed(thin(l))]);
});
rails.routes = rails.routes.map((r) => ({ ...r, line: packed(thin(fine(open(r.line)).map((p) => lift(p)))) }));
rails.platforms = rails.platforms.map((p) => packed(open(p).map((q) => lift(q, 0.76))));
let was = [0, 0, 0], now = [0, 0, 0];
rails.masts = Array.from({ length: rails.masts.length / 4 }, (_, i) => rails.masts.slice(i * 4, i * 4 + 4)).flatMap(([x, y, up, turn]) => { was = [was[0] + x, was[1] + y, was[2] + up]; const p = lift({ x: was[0] / 10, y: was[1] / 10, up: was[2] / 10 }), v = [was[0], was[1], round(p.up * 10)], step = v.map((q, k) => q - now[k]); now = v; return [...step, turn]; });
writeFileSync(`${folder}rails.json`, `${JSON.stringify(rails)}\n`);
// The trams on the Mülheimer Brücke run level with its road.
seatRails(folder);
console.log(`places/de/cologne: ${rails.tracks.length} tracks, ${rails.platforms.length} platforms, ${rails.trips.length} trains.`);

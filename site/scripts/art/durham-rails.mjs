// Durham's railway: OpenStreetMap's tracks, platforms and lines, as `npm run trains` lays them everywhere, moved onto the viaduct that durham-bridges.mjs draws.
// Usage, from the main folder: node site/scripts/art/durham-rails.mjs places/gb/durham [extract.osm.pbf]
// The map doesn't say how high a viaduct is, so the command would run the trains 4 m too low, through the arches. The laser scan measured the deck. OpenStreetMap's two tracks also run up to 2.5 m to one side of it.
// The file has no `made`, so `npm run trains` leaves it alone. Run this again instead, after durham-bridges.mjs or a change of the ground.
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { addTrains } from "../../../packages/opencities/src/builder/trains.mjs";

const { abs, hypot, max, min, round } = Math;
const [place = "places/gb/durham", extract] = process.argv.slice(2), file = `${place}/rails.json`, read = (f) => JSON.parse(readFileSync(`${place}/${f}`, "utf8"));
rmSync(file, { force: true });
await addTrains(place, console.log, { extract });

// The deck's middle line, as [east, north, height, meters from its start].
const { along } = read("models/durham-viaduct.json").road, p = project(read("place.json").center), deck = [];
for (const [lat, lon, up] of along) { const [x, y] = p.exact({ lat, lon }).map((v) => v / 2), q = deck.at(-1); deck.push([x, y, up, q ? q[3] + hypot(x - q[0], y - q[1]) : 0]); }
/** Where a spot is beside the deck: how far along it, how far to its left, and how high the deck is there. The line goes on straight past both ends. */
function beside(x, y) {
  let best;
  for (let i = 1; i < deck.length; i++) {
    const [a, b] = [deck[i - 1], deck[i]], dx = b[0] - a[0], dy = b[1] - a[1], long = hypot(dx, dy), t = max(i > 1 ? 0 : -Infinity, min(i < deck.length - 1 ? 1 : Infinity, ((x - a[0]) * dx + (y - a[1]) * dy) / long ** 2)), off = hypot(a[0] + dx * t - x, a[1] + dy * t - y);
    if (!best || off < abs(best.off)) best = { at: a[3] + long * t, off: off * ((y - a[1]) * dx - (x - a[0]) * dy < 0 ? -1 : 1), up: a[2] + (b[2] - a[2]) * max(0, min(1, t)), side: [-dy / long, dx / long] };
  }
  return best;
}
/** Reads a list of [spot, value] at any spot along it. */
const between = (list) => (u) => { if (u <= list[0][0]) return list[0][1]; for (let i = 1; i < list.length; i++) if (u <= list[i][0]) { const [[a, v], [b, w]] = [list[i - 1], list[i]]; return v + ((w - v) * (u - a)) / (b - a); } return list.at(-1)[1]; };
// How far the middle of the map's two tracks lies to the left of the deck's, and how much of the deck's height the tracks take: all of it on the viaduct, and less and less on the banks.
const drift = between([[-80, 0], [14, 2.5], [58, 1.65], [107, 0.4], [146, -0.3], [188, -0.45], [227, -0.8], [248, -0.9], [256, -0.8], [320, 0]]), share = between([[-80, 0], [10, 1], [252, 1], [320, 0]]), RAIL = 0.3;
const moved = ([x, y, up]) => { const b = beside(x, y); if (b.at < -80 || b.at > 320 || abs(b.off) > 16) return [x, y, up]; const d = -drift(b.at), k = share(b.at); return [x + b.side[0] * d, y + b.side[1] * d, up + (b.up + RAIL - up) * k]; };

const unpack = (list) => { const out = []; let at = [0, 0, 0]; for (let i = 0; i + 2 < list.length; i += 3) out.push((at = at.map((v, j) => v + list[i + j] / 10))); return out; };
const pack = (line) => { let last = [0, 0, 0]; return line.flatMap((q) => { const now = q.map((v) => round(v * 10)), d = now.map((v, j) => v - last[j]); last = now; return d; }); };
/** Points every few meters on and near the viaduct, so a line bends with it. */
const finer = (line) => line.flatMap((a, i) => { const b = line[i + 1]; if (!b) return [a]; const n = [a, b].some((q) => { const { at, off } = beside(...q); return at > -200 && at < 440 && abs(off) < 40; }) ? max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 10)) : 1; return Array.from({ length: n }, (_, k) => a.map((v, j) => v + ((b[j] - v) * k) / n)); });
const bent = (list) => pack(finer(unpack(list)).map(moved));

const { made, ...rails } = read("rails.json");
// The viaduct has piers of its own, so the tracks on it get none.
rails.tracks = rails.tracks.map(([kind, ...line]) => [kind > 1 && kind < 4 && unpack(line).every(([x, y]) => { const { at, off } = beside(x, y); return at > 0 && at < 262 && abs(off) < 14; }) ? kind + 2 : kind, ...bent(line)]);
for (const r of rails.routes) r.line = bent(r.line);
const masts = []; { let at = [0, 0, 0]; for (let i = 0; i < rails.masts.length; i += 4) { at = at.map((v, j) => v + rails.masts[i + j] / 10); masts.push([moved(at), rails.masts[i + 3]]); } }
const spots = pack(masts.map(([q]) => q)); rails.masts = masts.flatMap(([, turn], i) => [...spots.slice(i * 3, i * 3 + 3), turn]);
writeFileSync(file, `${JSON.stringify(rails)}\n`);
console.log(`${file} runs over the viaduct, without its \`made\`.`);

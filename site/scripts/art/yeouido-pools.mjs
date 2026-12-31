// The water of Yeouido Hangang Park: Mulbit Plaza, a shallow pool that people walk through, and the canal that runs down to it.
// Run it with `node site/scripts/art/yeouido-pools.mjs` after `npm run pools -- places/kr/yeouido`, which keeps what this wrote.
// The outlines of the plaza, its wooden deck, the paved ground and the canal come from OpenStreetMap. The depth and the lamps in the floor come from the text of the park's own page.
// Nothing here follows a photo. The jets stand in plain rows, because the map calls it a splash pad and doesn't say where they are. The width and the banks of the canal are guesses.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { clearTrees } from "../../../packages/opencities/src/builder/pools.mjs";

const folder = process.argv[2] ?? "places/kr/yeouido", file = join(folder, "pools.json"), checked = "2026-12-30";
// Every spot below is in meters east and north of here.
const ZERO = [37.5301, 126.928], KY = 111320, KX = KY * Math.cos((ZERO[0] * Math.PI) / 180), round = (n) => Math.round(n * 1e6) / 1e6, cm = (n) => Math.round(n * 100) / 100;
const at = ([x, y]) => [round(ZERO[0] + y / KY), round(ZERO[1] + x / KX)];
/** A slanted sheet to draw on: `u` meters along it from its first corner, and `v` meters across it to the right. */
function sheet(from, along, across, wide) {
  const long = Math.hypot(along[0] - from[0], along[1] - from[1]), e = [(along[0] - from[0]) / long, (along[1] - from[1]) / long], f = [(across[0] - from[0]) / wide, (across[1] - from[1]) / wide], g = [e[1], -e[0]];
  const spot = (u, v) => [from[0] + e[0] * u + f[0] * v, from[1] + e[1] * u + f[1] * v];
  return { long, wide, spot, turn: (Math.atan2(e[0], e[1]) * 180) / Math.PI, box: (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => at(spot(u, v))),
    // A block with square corners around a spot, turned a little.
    block: (u, v, a, b, turned = 0) => { const [x, y] = spot(u, v), t = (turned * Math.PI) / 180; return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, q]) => { const c = p * Math.cos(t) - q * Math.sin(t), d = p * Math.sin(t) + q * Math.cos(t); return at([x + e[0] * c + g[0] * d, y + e[1] * c + g[1] * d]); }); } };
}
const LIGHT = "#dad4c6", DECK = "#8d5a48", PATH = "#8b8880";

// The plaza. The long pool runs from the city toward the river, and the wide one goes on from there. Both are square to OpenStreetMap's outlines.
const pool = sheet([2.9, 33.5], [97.4, 109.8], [38.9, 11.6], 39.6), field = sheet([97.4, 116.6], [142.1, 153.5], [139, 92.1], 47), stones = [], jets = [];
const basins = [[pool, 0.15], [field, 0.05]].map(([p, depth]) => ({ ring: p.box(0.5, 0.5, p.long - 0.5, p.wide - 0.5), depth, rim: 0.05, floor: "granite" }));
/** Rows of jets that stand straight up, `gap` meters apart and centered in a pool. Every other one is lower. */
const rows = (p, from, to, gap, high) => { const across = Math.floor((p.wide - 8) / gap), along = Math.floor((to - from) / gap); for (let i = 0; i <= along; i++) for (let k = 0; k <= across; k++) jets.push([...at(p.spot((from + to) / 2 + (i - along / 2) * gap, p.wide / 2 + (k - across / 2) * gap)), (i + k) % 2 ? high * 0.6 : high]); };
rows(pool, 58, 92, 6, 1.8); rows(field, 20, 38, 6, 1.2);
// The wooden deck along the pool.
stones.push({ ring: [[-4.9, 34.1], [4.9, 27.8], [15.3, 21.6], [36.6, 9.7], [38.9, 11.6], [2.9, 33.5], [97.4, 109.8], [91.8, 112.9], [33.3, 65.2]].map(at), top: 0.1, paint: DECK, wood: true });
// The paved ground around the pools, with its lawns. The canal passes under it on its way to the pool, so without it the canal would end in the grass.
const { areas, lawns } = JSON.parse(readFileSync(new URL("yeouido-paving.json", import.meta.url), "utf8"));
for (const [, ring] of areas) stones.push({ ring, top: 0.07, paint: PATH });
// Its edge follows a curve that our square field leaves, so a strip fills the gap on both sides.
for (const [v0, v1] of [[-2, -0.2], [field.wide + 0.2, field.wide + 2]]) stones.push({ ring: field.box(-0.4, v0, field.long + 0.3, v1), top: 0.06, paint: PATH });
for (const [, ring] of lawns) stones.push({ ring, top: 0.16, grass: true });

const sources = [
  { url: "https://hangang.seoul.go.kr/archives/639", checked, used: "Its text: the depth and the lamps in the floor" },
  { url: "https://www.openstreetmap.org/relation/6033901", checked, used: "Where the plaza lies" },
];
const notes = "The outlines come from OpenStreetMap. The number, places and height of the jets are estimated, and so is the depth of the pool by the river. The real steps, seats and terraces are missing, because we have no open photo of them. The real water runs from April to October. Here it runs all year.";
const plaza = { id: "mulbit-plaza", name: "Mulbit Plaza", by: "andyszy", replaces: ["r6033901", ...areas.map(([id]) => id)], sources, notes, basins, stones, jets };

/** A canal along a line. Our ground is flat, so the water stands on it between two banks that slope down to the lawn. */
function canal(id, way, line) {
  const HALF = 2.5, UP = 0.02, DEEP = 0.15, top = 0.3;
  // The two directions at a corner, joined into one, so the sides stay as far apart there.
  const dir = (k) => { const a = line[Math.max(0, k - 1)], b = line[Math.min(line.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const spot = (k, v) => { const [x, y] = dir(k); return at([line[k][0] + y * v, line[k][1] - x * v]); }, ends = line.map((_, k) => k);
  const basins = [{ ring: [...ends.map((k) => spot(k, -HALF)), ...ends.reverse().map((k) => spot(k, HALF))], depth: DEEP, up: UP, rim: 0.1, floor: "stone" }];
  const stones = line.slice(1).flatMap((_, k) => [-1, 1].map((side) => ({ ring: [[k, HALF + 0.34], [k + 1, HALF + 0.34], [k + 1, HALF + 3.2], [k, HALF + 3.2]].map(([i, v]) => spot(i, v * side)), top: [top, top, 0.02, 0.02], grass: true })));
  return { id, name: "Mulbit Plaza canal", by: "andyszy", sources: [{ url: `https://www.openstreetmap.org/way/${way}`, checked, used: "Where the canal runs" }], notes: "Its width, depth and banks are estimated.", basins, stones };
}
const upper = canal("mulbit-canal-upper", 1430203317, [[421.6, -256.7], [413.6, -249.6], [402.2, -237.9], [388.5, -221.4], [378.9, -209.7], [364.6, -192.2], [358.1, -183.5], [344.1, -163.3], [330.8, -139.5], [320.2, -118], [313.4, -103.8], [307.3, -91.1], [296.7, -69.9], [289.4, -57.3]]);
const lower = canal("mulbit-canal-lower", 1430203318, [[286.5, -52.4], [283.7, -48], [268.8, -26.6], [239.4, 11.9], [225.5, 26.8], [206, 44.3], [193.7, 54.9], [181.7, 64.2], [167.4, 73.7], [165.1, 75.2]]);
// The wall where the water goes under the promenade, on its way to the pool.
const mouth = sheet([164.6, 75.5], [163.9, 76], [163, 73], 3);
lower.stones.push({ ring: mouth.block(0, 0, 0.35, 3.3), top: 0.45, paint: LIGHT });

const mine = [plaza, upper, lower], { pools = [], ...rest } = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { read: checked };
const kept = pools.filter((p) => !mine.some((m) => m.id === p.id || m.replaces?.includes(p.id)));
writeFileSync(file, `{"source":"OpenStreetMap contributors","license":"ODbL","read":"${rest.read}","pools":[\n${[...mine, ...kept].map((p) => JSON.stringify(p)).join(",\n")}\n]}\n`);
for (const p of mine) console.log(`${p.name}: ${p.basins.length} pools, ${p.stones.length} stones and ${p.jets?.length ?? 0} jets.`);
clearTrees(folder, console.log);

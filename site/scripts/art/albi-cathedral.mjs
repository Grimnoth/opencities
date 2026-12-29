// Sainte-Cécile Cathedral in Albi: its brick nave with half-round buttresses, the bell tower, the stone canopy on the south stairs and the sacristy.
//   BY=your-github-username node site/scripts/art/albi-cathedral.mjs FOLDER
// The plan comes from OpenStreetMap, and the heights from IGN's laser scan, LiDAR HD (Licence Ouverte 2.0). The buttresses stand where IGN's aerial photo shows them.
// The stages of the tower, the windows and the colors follow openly licensed photos on Wikimedia Commons, which SOURCES.md lists. The canopy is simplified.
import fs from "node:fs";
import { groundFrom } from "../../../packages/opencities/src/builder/bridges.mjs";
import { addLandmark } from "../../../packages/opencities/src/builder/landmark.mjs";
import { zeroOf } from "../../../packages/opencities/src/engine/sea.mjs";
import { box, masonry, sides } from "./masonry.mjs";

const folder = process.argv[2], BY = process.env.BY; if (!folder || !BY) { console.error("Name a folder for the model, and set BY to your GitHub username"); process.exit(1); }
const PLACE = new URL("../../../places/fr/albi", import.meta.url).pathname, json = (f) => JSON.parse(fs.readFileSync(`${PLACE}/${f}.json`, "utf8"));
const { cos, sin, hypot, PI } = Math, K = 111320, AT = [43.92845, 2.14285], { center } = json("place");
/** The map's ground at the model's own spot, in meters above the sea. Heights below are above the sea too, as in the scan. */
const { hills } = json("scene"), FOOT = zeroOf(hills, json("place")) + groundFrom(hills)([(AT[1] - center[1]) * K * cos((center[0] * PI) / 180) * 2, (AT[0] - center[0]) * K * 2]);
/** How far France's grid is turned from true north here, in degrees. */
const TURN = 0.7256 * (3 - AT[1]);
const BRICK = "brick #b9755c", NEW = "brick #c28067", DEEP = "brick #9c5f4a", STONE = "stone #d9ccb4", TILE = "tile #a5694f", GLASS = "glass #3d4850", DARK = "glass #2f363b", LEAD = "lead #93969a", CAP = "stone #a99c88", DOOR = "wood #4a3528";
const k = masonry(), { s } = k, LOW = 165;
const circle = (x, y, r, n = 16, from = 0) => Array.from({ length: n }, (_, i) => { const a = from + (i / n) * 2 * PI; return [x + r * cos(a), y + r * sin(a)]; });
const pane = (m) => (h, e) => { const f = h.f; k.pane(m, f, h.u0, h.u1, h.y0, h.y1, e); };
/** A pointed window with its dark glass, a stone bar up the middle and louvers when it is a belfry's. */
const opening = (f, u, wide, y0, y1, { deep = 0.7, glass = GLASS, bar = 0, louvers = 0 } = {}) => ({ f, u0: u - wide / 2, u1: u + wide / 2, y0, y1, deep, arch: true, rise: wide * 0.85, fill(h, e) {
  pane(glass)(h, e);
  if (bar) k.block(STONE, f, u - bar / 2, u + bar / 2, y0, y1 - wide * 0.35, e, e + 0.25);
  for (let i = 1; i <= louvers; i++) { const y = y0 + ((y1 - y0 - wide * 0.8) * i) / (louvers + 1); k.block(DEEP, f, u - wide / 2, u + wide / 2, y, y + 0.14, e, e + 0.45); }
} });
/** A pierced stone railing around a plan. */
function railing(plan, y, high = 1.15, out = 0.15) {
  k.ledge(STONE, plan, [[-0.05, y - 0.55], [out + 0.25, y - 0.2], [out + 0.25, y], [-0.3, y]]);
  for (const f of sides(plan)) {
    const h = f.long / 2 + out * 0.4;
    k.block(STONE, f, -h, h, y + high - 0.2, y + high, out - 0.22, out);
    k.block(STONE, f, -h, h, y, y + 0.18, out - 0.22, out);
    if (f.long > 1) k.row(STONE, f, -h, h, 0.62, 0.24, y + 0.18, y + high - 0.2, out - 0.18, out - 0.04);
  }
}
/** A slim stone spire with a knob. */
const pinnacle = (x, y, z, tall, r = 0.28) => k.turned(STONE, x, y, [[r, z], [r, z + tall * 0.35], [r * 1.5, z + tall * 0.38], [r * 0.8, z + tall * 0.45], [r * 0.35, z + tall * 0.8], [r * 0.75, z + tall * 0.86], [0, z + tall]], 6);

// The nave: a straight body and a rounded east end, on a base that slopes outward.
const NAVE = [[-63, -11.5], [18.2, -11.8], [28.1, -9], [33.7, -2], [33.6, 7.2], [28, 14.2], [18.6, 17.3], [-63, 17.7]], TOP = 205.6, RIM = 206.9;
const SOUTH = [-56.5, -49.4, -42.3, -35.2, -28.1, -21, -13.9, -7.2, -0.9, 6, 12.5, 18.2], NORTH = [-56, -49, -42, -34.8, -27.6, -20.6, -13.6, -7, -0.5, 6.3, 12.7, 18.6], EAST = NAVE.slice(2, 6);
k.ledge(BRICK, NAVE, [[1.6, LOW], [1.6, 172.6], [0, 176]]);
sides(NAVE).forEach((f, i) => {
  if (i === 7) return; // The tower stands before the west wall.
  const long = f.long / 2, holes = [], posts = i === 0 ? [-63, ...SOUTH].map((x) => x - f.mid[0]) : i === 6 ? [-63, ...NORTH].map((x) => f.mid[0] - x).reverse() : [-long, long];
  posts.forEach((a, j) => {
    const b = posts[j + 1]; if (b === undefined) return;
    const u = (a + b) / 2, room = b - a - 3.75;
    // The canopy covers the lower part of one bay, and the sacristy that of three.
    const x = f.at(u, 0)[0], low = i === 0 && x > -29 && x < -20 ? 190 : i === 6 && x > -1 ? 191.5 : 183;
    holes.push(opening(f, u, 1.55, low, 199.2, { deep: 1, bar: 0.16 }));
    // Small arches in a row carry the wall walk.
    const n = Math.max(2, Math.round(room / 1.05)), step = room / n;
    for (let q = 0; q < n; q++) holes.push({ f, u0: u - room / 2 + step * q + 0.13, u1: u - room / 2 + step * (q + 1) - 0.13, y0: 201.3, y1: 204, deep: 0.35, arch: true, fill: pane(DEEP) });
  });
  // Light is worked out at each corner of a wall. A corner inside a buttress is black, so each bay also has corners in the open, just beside its buttresses.
  posts.forEach((a, j) => { const b = posts[j + 1]; if (b === undefined) return; for (const [p, q] of [[a, a + 1.84], [a + 1.84, b - 1.84], [b - 1.84, b]]) {
    const mine = holes.filter((h) => h.u0 >= p && h.u1 <= q);
    k.wall(BRICK, f, p, q, 176, 183, 0); k.wall(BRICK, f, p, q, 183, 200.4, 0, mine.filter((h) => h.y1 < 200.4)); k.wall(NEW, f, p, q, 200.4, RIM, 0, mine.filter((h) => h.y0 > 200.4));
    k.pane(NEW, { at: (u, y, d) => f.at(-u, y, d) }, -q, -p, TOP + 0.02, RIM, -0.6);
  } });
  k.block(STONE, f, -long, long, 200.3, 200.55, -0.1, 0.14);
  k.block(STONE, f, -long, long, RIM, RIM + 0.22, -0.6, 0.14);
});
for (const [x, y] of [...SOUTH.map((x) => [x, -11.55 - (x + 63) * 0.0035]), ...EAST, ...NORTH.map((x) => [x, 17.6 - (x + 63) * 0.0045])]) {
  k.turned(BRICK, x, y, [[3.1, LOW], [3.1, 172.6], [1.8, 176.4], [1.8, 200.4]], 18);
  k.turned(NEW, x, y, [[1.8, 200.4], [1.8, 207.6]], 18);
  k.turned(STONE, x, y, [[1.8, 200.3], [1.95, 200.35], [1.95, 200.55], [1.8, 200.6]], 18);
  k.turned(CAP, x, y, [[1.8, 207.55], [1.95, 207.65], [1.95, 207.9]], 18);
}
// The low tiled roof inside the wall walk.
k.lid(TILE, NAVE, TOP);
{
  const S = -7.6, N = 14.9, W = -62.6, E = 19.5, mid = 3.7, y = TOP + 0.05, ridge = 209.4, eave = [[E, S], [27, -4.6], [30.6, 0.6], [30.6, 6.2], [27, 11.4], [E, N]], p = ([x, n], h) => [x, h, -n];
  s.quad(TILE, p([W, S], y), p([E, S], y), p([E, mid], ridge), p([W, mid], ridge));
  s.quad(TILE, p([E, N], y), p([W, N], y), p([W, mid], ridge), p([E, mid], ridge));
  for (let i = 0; i + 1 < eave.length; i++) s.tri(TILE, p(eave[i], y), p(eave[i + 1], y), p([E, mid], ridge));
}
/** A round stair turret that ends in a lantern with a small pointed roof. */
function turret(x, y, from, r, body, lantern, tip) {
  k.turned(NEW, x, y, [[r, from], [r, body]], 16);
  k.turned(STONE, x, y, [[r, body - 0.3], [r + 0.3, body], [r + 0.3, body + 0.3], [r * 0.8, body + 0.35]], 16);
  const eight = circle(x, y, r * 0.86, 8, PI / 8);
  for (const f of sides(eight)) k.wall(NEW, f, -f.long / 2, f.long / 2, body + 0.3, lantern, 0, [opening(f, 0, f.long * 0.5, body + 1.1, lantern - 0.7, { deep: 0.25, glass: DARK })]);
  k.ledge(STONE, eight, [[0, lantern - 0.2], [0.3, lantern], [0.3, lantern + 0.15], [-0.2, lantern + 0.2]]);
  s.skin(TILE, [[r * 1.06, lantern + 0.12], [0.12, tip - 0.9]].map(([q, h]) => circle(x, y, q, 8, PI / 8).map(([a, b]) => [a, h, -b])));
  k.turned(STONE, x, y, [[0.12, tip - 0.95], [0.26, tip - 0.6], [0.08, tip - 0.4], [0, tip]], 6);
}
turret(-0.9, -11.7, 207.5, 1.7, 209.2, 212.2, 215.4);
turret(-0.5, 17.4, 207.5, 1.7, 209.2, 212.2, 215.4);
turret(33.7, -2, 207.5, 1.7, 209.2, 212.2, 215.4);
for (const [x, y] of [[-65.4, 17.2], [-65.6, -9.7]]) {
  k.turned(BRICK, x, y, [[4.8, LOW], [4.8, 173.5], [3.6, 178], [3.6, 200.4]], 24); k.turned(NEW, x, y, [[3.6, 200.4], [3.6, 207.7]], 24);
  k.turned(STONE, x, y, [[3.6, 207.5], [3.8, 207.6], [3.8, 207.9]], 24);
  turret(x, y, 207.8, 2.3, 212, 216.6, 221.2);
}

// The bell tower, from its broad foot to the eight-sided belfry.
const BASE = box(-77.2, -63.4, -3, 10.3), corners = [[-76.2, -1.7], [-64.8, -1.7], [-64.8, 9], [-76.2, 9]];
k.ledge(BRICK, BASE, [[1.8, LOW], [1.8, 174], [0, 178.5]]);
/** A stage with a wide blind arch on each side and a slit in it. */
function arches(plan, y0, y1, wide, spring) {
  for (const f of sides(plan)) {
    const h = f.long / 2;
    k.wall(BRICK, f, -h, h, y0, y1, 0, [{ f, u0: -wide / 2, u1: wide / 2, y0: spring, y1: y1 - 0.9, deep: 0.8, arch: true, fill(q, e) { pane(BRICK)(q, e); k.block(DARK, f, -0.22, 0.22, y1 - 6, y1 - 3.2, e, e + 0.03); } }]);
    k.hoop(DEEP, f, [0, y1 - 0.9 - wide / 2], [[wide / 2 + 0.45, 0.02], [wide / 2 + 0.45, 0.14], [wide / 2, 0.14], [wide / 2, 0]], 20, 0, 0.5);
  }
  k.lid(LEAD, plan, y1);
}
arches(BASE, 178.5, 209.4, 6.6, 184);
for (const [x, y] of corners) { k.turned(BRICK, x, y, [[4.4, LOW], [4.4, 174], [3, 179], [3, 209.2]], 20); k.turned(STONE, x, y, [[3, 208.9], [3.35, 209.3], [3.35, 209.6], [2.2, 209.6]], 20); }
railing(box(-77.6, -63, -3.4, 10.7), 209.6);
for (const [x, y] of corners.filter(([x]) => x < -70)) k.turned(STONE, x, y, [[3.35, 210.55], [3.35, 210.8], [3.1, 210.8]], 20);
const SECOND = box(-76.8, -63.8, -2.6, 9.9); arches(SECOND, 209.4, 217.4, 6, 210.8);
for (const [x, y] of corners) k.turned(BRICK, x, y, [[1.95, 209.4], [1.95, 217.3]], 16);
railing(box(-77, -63.6, -2.8, 10.1), 217.6);
const THIRD = box(-76.3, -64.2, -2.2, 9.6);
for (const f of sides(THIRD)) {
  const h = f.long / 2, holes = [-0.95, 0.95].map((u) => opening(f, u, 1.15, 220.6, 225, { glass: DARK, louvers: 5 })), n = 11, step = (2 * h - 0.6) / n;
  for (let i = 0; i < n; i++) { const u = -h + 0.3 + step * i; if (u + step < -1.6 || u > 1.6) holes.push({ f, u0: u + 0.12, u1: u + step - 0.12, y0: 225.4, y1: 227.2, deep: 0.3, arch: true, fill: pane(DEEP) }); }
  k.wall(BRICK, f, -h, h, 217.4, 228.5, 0, holes);
  k.block(STONE, f, -1.9, 1.9, 220.2, 220.5, 0, 0.3); k.row(STONE, f, -1.8, 1.8, 0.6, 0.25, 219.3, 220.2, 0, 0.14);
}
k.lid(LEAD, THIRD, 228.5); railing(box(-76.5, -64, -2.4, 9.8), 228.8);
const EIGHT = circle(-70.3, 3.7, 4.85 / cos(PI / 8), 8, PI / 8);
for (const f of sides(EIGHT)) {
  const h = f.long / 2;
  k.wall(BRICK, f, -h, h, 228.5, 243.9, 0, [-0.72, 0.72].flatMap((u) => [opening(f, u, 0.95, 230.6, 235.2, { glass: DARK, louvers: 6 }), opening(f, u, 0.95, 236.9, 242.6, { glass: DARK, louvers: 7 })]));
  k.block(STONE, f, -h, h, 235.8, 236.05, 0, 0.16);
}
k.lid(LEAD, EIGHT, 244.1); railing(EIGHT, 244.1, 1.1);
for (const [x, y] of EIGHT) { k.turned(BRICK, x, y, [[0.5, 228.5], [0.5, 243.6]], 8); pinnacle(x, y, 244.1, 3, 0.24); }
// The two stair turrets on the east side go up past the belfry.
for (const [x, y] of [[-64.6, 9], [-64.7, -1.7]]) {
  k.turned(BRICK, x, y, [[1.95, 217.3], [1.95, 246]], 18);
  for (const h of [228.4, 236]) k.turned(STONE, x, y, [[1.95, h], [2.1, h + 0.08], [2.1, h + 0.25], [1.95, h + 0.33]], 18);
  k.turned(STONE, x, y, [[1.95, 245.7], [2.15, 245.9], [2.15, 246.9], [1.7, 246.9], [1.7, 246.2]], 18);
}
// On the west corners, slim piers lean on the belfry with small flying arches.
for (const [x, y, a, b] of [[-75.8, -1.7, -73.6, 0.4], [-75.8, 9.1, -73.6, 7]]) {
  k.square(BRICK, x, y, [[0.55, 228.5], [0.55, 239.6]]); pinnacle(x, y, 239.6, 4, 0.4);
  s.bar(BRICK, [x, 235, -y], [a, 237.4, -b], 0.4, 0.6); s.bar(BRICK, [x, 238, -y], [a, 240.4, -b], 0.4, 0.6);
}

// The stone canopy over the south door, on a terrace at the top of the stairs.
const FLOOR = 174.1, PORCH = [[-28.8, -20.6], [-20.9, -20.6], [-20.9, -13.4], [-28.8, -13.4]];
s.skin(STONE, [LOW, FLOOR].map((y) => box(-37.4, -18.4, -21.6, -11.4).map(([x, n]) => [x, y, -n])));
for (let i = 0; i < 24; i++) { const x = -18.4 + i * 0.88, y = FLOOR - (i + 1) * 0.19; s.skin(STONE, [LOW, y].map((h) => box(x, x + 0.88, -20.8, -13).map(([a, n]) => [a, h, -n]))); }
sides(PORCH).forEach((f, i) => {
  const h = f.long / 2; if (i === 2) return;
  k.wall(STONE, f, -h, h, FLOOR, 188, 0, [{ f, u0: -h + 1.3, u1: h - 1.3, y0: FLOOR, y1: 184.8, deep: 0.9, arch: true, rise: 3.6, open: true }]);
  k.slab(STONE, f, [[-h + 1.2, 188], [h - 1.2, 188], [0, 191.4]], -0.5, 0);
  k.row(STONE, f, -h, h, 0.7, 0.28, 188, 188.8, -0.25, 0);
});
k.lid(LEAD, PORCH, 188.05);
for (const [x, y] of PORCH) { k.turned(STONE, x, y, [[1.05, FLOOR], [1.05, 176], [0.85, 176.3], [0.8, 188.2]], 8); pinnacle(x, y, 188.2, 7, 0.75); }
{ const f = sides(NAVE)[0], u = -24.8 - f.mid[0]; k.block(STONE, f, u - 2.6, u + 2.6, FLOOR, 181.5, 1.5, 1.75); for (const a of [-1.15, 1.15]) k.block(DOOR, f, u + a - 0.95, u + a + 0.95, FLOOR, 178, 1.75, 1.8); }

// The gate at the foot of the stairs, between the nave and a round brick tower.
const GATE = box(3, 8.6, -19, -11.6);
sides(GATE).forEach((f, i) => { const h = f.long / 2; k.wall(i % 2 ? STONE : BRICK, f, -h, h, LOW, 180.8, 0, i % 2 ? [{ f, u0: -1.9, u1: 1.9, y0: LOW, y1: 175.6, deep: 2.75, arch: true, rise: 2.7, open: true }] : []); if (i % 2) k.row(STONE, f, -h, h, 1.1, 0.6, 180.8, 181.7, -0.4, 0); });
k.lid(TILE, GATE, 180.8);
k.turned(BRICK, 5.2, -20.8, [[3, LOW], [3, 180.6]], 20); k.turned(STONE, 5.2, -20.8, [[3, 180.4], [3.3, 180.8], [3.3, 181.1]], 20); k.turned(BRICK, 5.2, -20.8, [[3.1, 181.1], [3.1, 182], [2.7, 182]], 20);

// The sacristy on the north side.
const ANNEX = box(-0.8, 18.6, 17, 41);
for (const f of sides(ANNEX).slice(1)) { const h = f.long / 2; k.wall(BRICK, f, -h, h, LOW, 188.9, 0, [-0.5, 0, 0.5].map((q) => opening(f, q * h * 1.1, 1.1, 178, 183.5, { deep: 0.5 }))); k.mould(BRICK, f, -h, h, [[0, 188.2], [0.35, 188.6], [0.35, 188.9]]); }
s.skin(TILE, [[0.4, 188.9], [0, 189], [-6, 190.4]].map(([e, y]) => box(-0.8 - e, 18.6 + e, 17, 41 + e).map(([x, n]) => [x, y, -n])));
for (const [x, y] of [[17.9, 40.1], [0, 40.2]]) k.turned(BRICK, x, y, [[1.4, LOW], [1.4, 190.4], [1.6, 190.6], [0, 193]], 12);

k.move(0, -FOOT, 0); k.turn(TURN);
fs.mkdirSync(folder, { recursive: true }); const file = `${folder}/albi-cathedral.glb`; fs.writeFileSync(file, k.save());
await addLandmark(PLACE, file, { building: "w260816263", name: "Cathédrale Sainte-Cécile", by: BY, at: AT, source: "https://www.openstreetmap.org/way/260816263", license: "ODbL-1.0", credit: "OpenStreetMap contributors",
  notes: "Drawn in code by site/scripts/art/albi-cathedral.mjs. The plan comes from OpenStreetMap, and the heights are measured in IGN's laser scan, LiDAR HD. The windows, the stages of the tower and the colors are estimated from openly licensed photos on Wikimedia Commons. The stone canopy, the gate, the sacristy and the small arches are simplified." }, console.log);

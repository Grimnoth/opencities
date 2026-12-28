// Makes Kraków lighter, so nothing freezes for long while the map opens. Lawns and streets are cut into triangles in one go, and all trees are planted in one go, so their number sets the longest freeze.
// Every street stays, and so does every lawn that can be seen. One that lies inside a larger lawn has the same color, so it goes. The map paints the ground into one picture with a dot every 3.8 m, so corners closer than that to a straight line can't be seen. Within 1 km of the spots people look from ("photoSpots" in place.json) they stay within 2 m, and streets there keep every corner.
// All mapped trees stay. The forest trees that go are the last in the builder's own order, which thins woods far from those spots first.
// Run it again after `npm run new` or `refresh` rebuilds places/pl/krakow. krakow-rebuild.mjs does.
//   node site/scripts/art/krakow-light.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { area, inside, simplify, tidy } from "../../../packages/opencities/src/builder/geo.mjs";

// `SQUARE` is the engine's own square of trees, in half meters.
const TREES = +(process.env.TREES ?? 82000), SQUARE = 1600, url = (f) => new URL(`../../../places/pl/krakow/${f}`, import.meta.url), scene = JSON.parse(readFileSync(url("scene.json"), "utf8"));
const text = readFileSync(url("place.json"), "utf8"), { center: [lat, lon], photoSpots } = JSON.parse(text);
// Half meters, as in the file.
const eyes = Object.values(photoSpots).map(([a, b]) => [(b - lon) * 222640 * Math.cos((lat * Math.PI) / 180), (a - lat) * 222640]), away = ([x, y]) => Math.min(...eyes.map(([a, b]) => Math.hypot(a - x, b - y))) / 2;
const spots = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], flat[i * 2 + 1]]);
const lawns = () => scene.green.reduce((n, r) => n + r.length / 2, 0), streets = () => scene.roads.reduce((n, r) => n + (r.length - 1) / 2, 0), before = [lawns(), streets()];
const boxes = scene.green.map((flat) => { const r = spots(flat), xs = r.map((q) => q[0]), ys = r.map((q) => q[1]); return { flat, r, size: area(r), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; });
/** Whether a lawn lies wholly in a larger one. Sides that only touch count as inside. */
const turn = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), next = (r, i) => r[(i + 1) % r.length];
const beside = ([x, y], a, b) => { const u = b[0] - a[0], v = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v || 1))); return Math.hypot(a[0] + t * u - x, a[1] + t * v - y) <= 2; };
const within = (p, q) => p.r.every((c) => inside(c, q.r) || q.r.some((a, i) => beside(c, a, next(q.r, i)))) && !p.r.some((a, i) => q.r.some((c, j) => { const b = next(p.r, i), d = next(q.r, j); return turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0; }));
scene.green = boxes.filter((p) => !boxes.some((q) => q.size > p.size && q.box[0] <= p.box[0] && q.box[1] <= p.box[1] && q.box[2] >= p.box[2] && q.box[3] >= p.box[3] && within(p, q))).map(({ flat, r: ring }) => {
  const gap = away(ring[0]), off = gap < 1000 ? 4 : gap < 3000 ? 7 : 8;
  // The two halves are done apart, because a ring has no ends. They meet at the corner farthest from the first one.
  const far = ring.reduce((m, [x, y], i) => (Math.hypot(x - ring[0][0], y - ring[0][1]) > Math.hypot(ring[m][0] - ring[0][0], ring[m][1] - ring[0][1]) ? i : m), 0);
  const light = tidy([...simplify(ring.slice(0, far + 1), off).slice(0, -1), ...simplify([...ring.slice(far), ring[0]], off).slice(0, -1)]);
  return light && light.length > 2 ? light.flat() : flat;
});
scene.roads = scene.roads.map(([wide, ...line]) => [wide, ...(away(line) < 1000 ? line : simplify(spots(line), 2).flat())]);
writeFileSync(url("scene.json"), JSON.stringify(scene));
// A square where trees of several shapes stand takes twice as long to plant. So all of Kraków's trees keep the usual round shape, as they did before the map grew, and lie in the file square by square.
const trees = readFileSync(url("trees.bin")), list = new Int16Array(trees.buffer, trees.byteOffset, trees.length / 2), square = (i) => Math.floor(list[i * 3] / SQUARE) * 1e4 + Math.floor(-list[i * 3 + 1] / SQUARE);
const order = Array.from({ length: Math.min(TREES, list.length / 3) }, (_, i) => i).sort((a, b) => square(a) - square(b) || a - b), kept = Buffer.from(Int16Array.from(order.flatMap((i) => [list[i * 3], list[i * 3 + 1], list[i * 3 + 2] % 1000])).buffer);
writeFileSync(url("trees.bin"), kept);
writeFileSync(url("place.json"), text.replace(/"trees": ?\d+/, `"trees": ${kept.length / 6}`));
console.log(`${scene.green.length} lawns, ${before[0]} corners before, ${lawns()} now\n${scene.roads.length} streets, ${before[1]} corners before, ${streets()} now\n${trees.length / 6} trees before, ${kept.length / 6} now`);

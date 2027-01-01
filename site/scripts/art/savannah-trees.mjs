// The trees of Savannah's old town, from the river to the far end of Forsyth Park, with the shade that its live oaks give.
// All of them are from the 2018 USGS laser scan. `npm run measure` takes any treetop over a road for something else, and here the crowns meet over the narrow streets, so this reads the same plants again.
// A trunk that would stand on a drawn road moves to the curb.
// The live oak's shape is an estimate: nobody recorded the species. In a historic square, Forsyth Park or Emmet Park, or along the green middle of Oglethorpe Avenue and Liberty Street, a tree has it when the scan measures its crown as wide and low.
// Openly licensed photos show such crowns there, for example https://commons.wikimedia.org/wiki/File:Monterey_Square_panoramic.jpg, https://commons.wikimedia.org/wiki/File:Calhoun_Square,_Savannah,_Georgia.jpg and https://commons.wikimedia.org/wiki/File:Tree_Lined_Walk.jpg
// Run once after `npm run measure`, from the main folder: node site/scripts/art/savannah-trees.mjs. It needs the scan that measuring leaves in .cache, or reads it again.
import { readFileSync, writeFileSync } from "node:fs";
import { project } from "../../../packages/opencities/src/builder/geo.mjs";
import { readScan } from "../../../packages/opencities/src/builder/scan.mjs";
import { LIVEOAK, PALM, shapeIn, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";

const { hypot, round, max, min, floor } = Math, folder = new URL("../../../places/us/savannah/", import.meta.url).pathname, json = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
const place = json("place.json"), scene = json("scene.json"), p = project(place.center), half = round(place.reach * 1.05), EMPTY = -32768;
/** The old town, counterclockwise: from the river west of Franklin Square to the south end of Forsyth Park. The map counts in half meters. */
const TOWN = [[32.0822, -81.0985], [32.0745, -81.1012], [32.0618, -81.1035], [32.0600, -81.0935], [32.0725, -81.0832], [32.0797, -81.0828]].map(([lat, lon]) => p.to({ lat, lon }));
const inside = ([x, y], ring) => { let on = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) on = !on; } return on; };
const pairs = (l) => Array.from({ length: l.length >> 1 }, (_, i) => [l[i * 2], l[i * 2 + 1]]);
/** Where live oaks shade the old town: the squares and two parks, with outlines from OpenStreetMap, and the middle of two wide streets. */
const SHADY = [
  [[32.07233, -81.09727], [32.07213, -81.09656], [32.0715, -81.0968], [32.07169, -81.09752]], // Chatham Square
  [[32.0762, -81.0936], [32.07592, -81.09251], [32.07549, -81.09266], [32.07536, -81.09271], [32.07566, -81.09381]], // Chippewa Square
  [[32.07714, -81.08804], [32.07705, -81.08768], [32.07651, -81.08788], [32.0766, -81.08824]], // Columbia Square
  [[32.07448, -81.08699], [32.07438, -81.08663], [32.07411, -81.08673], [32.07384, -81.08682], [32.07393, -81.08718]], // Crawford Square
  [[32.07719, -81.09746], [32.07669, -81.09765], [32.07671, -81.09772], [32.07721, -81.09753]], // Elbert Square
  [[32.0809, -81.0941], [32.0807, -81.09334], [32.08017, -81.09353], [32.08038, -81.09429]], // Ellis Square
  [[32.08004, -81.08767], [32.08017, -81.08756], [32.08023, -81.08744], [32.08024, -81.08738], [32.0802, -81.08718], [32.0803, -81.08697], [32.08027, -81.08659], [32.08013, -81.08608], [32.07999, -81.08554], [32.07978, -81.08489], [32.07948, -81.08479], [32.07937, -81.08479], [32.0793, -81.08483]], // Emmet Park
  [[32.07041, -81.09628], [32.06987, -81.09421], [32.06809, -81.09489], [32.0647, -81.09618], [32.06523, -81.09822]], // Forsyth Park
  [[32.08136, -81.09595], [32.08086, -81.09613], [32.08078, -81.09582], [32.08128, -81.09563]], // Franklin Square
  [[32.07665, -81.08618], [32.07656, -81.08584], [32.07602, -81.08604], [32.07611, -81.08638]], // Greene Square
  [[32.07982, -81.09225], [32.08035, -81.09205], [32.08007, -81.09098], [32.07953, -81.09117]], // Johnson Square
  [[32.07335, -81.09203], [32.07315, -81.09129], [32.07258, -81.0915], [32.07278, -81.09224]], // Lafayette Square
  [[32.07391, -81.09423], [32.07372, -81.0935], [32.07335, -81.09364], [32.07321, -81.09369], [32.07339, -81.09441]], // Madison Square
  [[32.07173, -81.09505], [32.07153, -81.09433], [32.07119, -81.09447], [32.07093, -81.09456], [32.07113, -81.09528]], // Monterey Square
  [[32.07774, -81.09036], [32.07754, -81.08961], [32.077, -81.08981], [32.0772, -81.09056]], // Oglethorpe Square
  [[32.0767, -81.0956], [32.07619, -81.09578], [32.07608, -81.09532], [32.07604, -81.09518], [32.07654, -81.09499]], // Orleans Square
  [[32.07448, -81.09646], [32.0743, -81.09576], [32.07376, -81.09595], [32.07394, -81.09665]], // Pulaski Square
  [[32.07969, -81.08956], [32.07951, -81.08889], [32.07898, -81.08908], [32.07916, -81.08975]], // Reynolds Square
  [[32.07111, -81.09278], [32.07096, -81.09215], [32.07043, -81.09233], [32.07059, -81.09295]], // Susie King Taylor Square
  [[32.07891, -81.09481], [32.07873, -81.09409], [32.07818, -81.09428], [32.07836, -81.09501]], // Telfair Square
  [[32.07274, -81.08964], [32.0722, -81.08982], [32.07212, -81.08951], [32.07266, -81.08933]], // Troup Square
  [[32.07908, -81.08733], [32.07899, -81.087], [32.07882, -81.08706], [32.0785, -81.08718], [32.07858, -81.0875]], // Warren Square
  [[32.07808, -81.08568], [32.07862, -81.08549], [32.07851, -81.08509], [32.07849, -81.08508], [32.07798, -81.08527]], // Washington Square
  [[32.07053, -81.09057], [32.07001, -81.09076], [32.06991, -81.09038], [32.07044, -81.09019]], // Whitefield Square
  [[32.07832, -81.09257], [32.07814, -81.0919], [32.07798, -81.09196], [32.07761, -81.0921], [32.07779, -81.09277]], // Wright Square
].map((ring) => ring.map(([lat, lon]) => p.to({ lat, lon })));
/** The cathedral is a model, so it isn't among the buildings, and the scan takes a part of its roof for a tree. */
const CATHEDRAL = [[32.07355, -81.09124], [32.07332, -81.09133], [32.07325, -81.09099], [32.07322, -81.091], [32.07318, -81.09087], [32.07321, -81.09085], [32.07318, -81.09067], [32.07315, -81.09066], [32.07311, -81.09051], [32.0733, -81.09044], [32.07332, -81.09052], [32.07328, -81.09053], [32.0733, -81.09067], [32.07335, -81.09065], [32.07338, -81.09066], [32.07341, -81.09078], [32.07345, -81.09077], [32.07348, -81.09091], [32.07345, -81.09092], [32.07351, -81.09116], [32.07353, -81.09116]].map(([lat, lon]) => p.to({ lat, lon }));
const AVENUES = [
  [[32.0796, -81.1025], [32.0769, -81.0927], [32.0744, -81.0832]], // Oglethorpe Avenue
  [[32.0758, -81.099], [32.0747, -81.0936], [32.0723, -81.084]], // Liberty Street
].map((line) => line.map(([lat, lon]) => p.to({ lat, lon })));

const { n, plant, ground } = await readScan({ name: "GA_Statewide_B5_2018" }, place.center, half, { say: console.log });
const [xs, ys] = [0, 1].map((i) => TOWN.map((q) => q[i])), c0 = max(8, floor(min(...xs) / 2 + half)), c1 = min(n - 8, floor(max(...xs) / 2 + half)), r0 = max(8, floor(half - max(...ys) / 2)), r1 = min(n - 8, floor(half - min(...ys) / 2));
/** The street under a crown: the middle one of the ground heights around it. */
const floorAt = (r, c) => { for (const d of [3, 6, 12]) { const l = []; for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) { const v = ground[(r + j) * n + c + i]; if (v !== undefined && v !== EMPTY) l.push(v); } if (l.length > 5) return l.sort((a, b) => a - b)[l.length >> 1]; } return EMPTY; };

// Buildings and roads by squares of 32 m.
const walls = new Map(), roads = new Map(), into = (m, [x0, y0, x1, y1], v) => { for (let x = floor(x0 / 64); x <= floor(x1 / 64); x++) for (let y = floor(y0 / 64); y <= floor(y1 / 64); y++) { const k = `${x},${y}`; if (!m.has(k)) m.set(k, []); m.get(k).push(v); } }, at = (m, [x, y]) => m.get(`${floor(x / 64)},${floor(y / 64)}`) ?? [];
for (const [, , ...l] of scene.buildings) { const ring = pairs(l.filter(Number.isFinite)); if (ring.length > 2) into(walls, [min(...ring.map((q) => q[0])), min(...ring.map((q) => q[1])), max(...ring.map((q) => q[0])), max(...ring.map((q) => q[1]))], ring); }
for (const [w, ...l] of scene.roads) if (w > 5) for (let i = 0; i + 3 < l.length; i += 2) { const [a, b, c, d] = l.slice(i, i + 4), e = w + 6; into(roads, [min(a, c) - e, min(b, d) - e, max(a, c) + e, max(b, d) + e], [w, a, b, c, d]); }
const built = (q) => inside(q, CATHEDRAL) || at(walls, q).some((ring) => inside(q, ring));
/** The worst road under a spot: how far to go, and which way, to stand 2 m past its drawn edge, where the curb is. */
const onRoad = ([x, y]) => { let worst; for (const [w, a, b, c, d] of at(roads, [x, y])) { const dx = c - a, dy = d - b, t = max(0, min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))), ex = x - a - t * dx, ey = y - b - t * dy, far = hypot(ex, ey), go = w / 2 + 4 - far; if (go > 0 && (!worst || go > worst.go)) { const l = hypot(dx, dy) || 1; worst = { go, way: far > 0.3 ? [ex / far, ey / far] : [-dy / l, dx / l] }; } } return worst; };

/** Meters from a spot to the nearest of these lines. */
const toLines = ([x, y], line) => { let best = Infinity; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = line[i], dx = line[i + 1][0] - a, dy = line[i + 1][1] - b, t = max(0, min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); best = min(best, hypot(x - a - t * dx, y - b - t * dy) / 2); } return best; };
/** In one of the squares or parks, or up to 6 m outside, where a trunk at its edge has its top. Or within 14 m of the middle of an avenue. */
const shady = (q) => SHADY.some((ring) => inside(q, ring) || toLines(q, [...ring, ring[0]]) < 6) || AVENUES.some((line) => toLines(q, line) < 14);
/** How wide the crown under a top is, in meters: in 16 directions, how far the leaves go before they are lower than half its height. The middle one counts, and touching crowns count as one, up to 30 m. */
const spread = (r, c, base, tall) => { const far = []; for (let k = 0; k < 16; k++) { let d = 1, gap = 0; for (; d <= 15; d++) { const h = plant[round(r + d * Math.sin((k * Math.PI) / 8)) * n + round(c + d * Math.cos((k * Math.PI) / 8))]; if (h === EMPTY || h - base < tall * 5) { if (++gap > 1) break; } else gap = 0; } far.push(min(15, d - gap)); } return 2 * far.sort((a, b) => a - b)[8]; };

// Every top of a crown: the highest plant within 2 m, with enough leaves around it to be a tree.
const tops = [];
for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
  const v = plant[r * n + c]; if (v === EMPTY) continue;
  const q = [(c + 0.5 - half) * 2, (half - r - 0.5) * 2]; if (!inside(q, TOWN)) continue;
  let top = true; for (let j = -2; j <= 2 && top; j++) for (let i = -2; i <= 2; i++) { const o = plant[(r + j) * n + c + i]; if (o > v || (o === v && (j < 0 || (!j && i < 0)))) { top = false; break; } }
  if (!top) continue;
  const base = floorAt(r, c); if (base === EMPTY) continue; const tall = (v - base) / 10; if (tall < 4 || tall > 32) continue;
  let leaves = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const o = plant[(r + j) * n + c + i]; if (o !== EMPTY && o - base > tall * 5 && hypot(i, j) <= 3) leaves++; }
  if (leaves < 14) continue;
  tops.push({ q, tall, oak: tall >= 8 && tall <= 22 && shady(q) && spread(r, c, base, tall) >= tall });
}
// The highest crowns first. Each keeps the others off by about half of its own width.
tops.sort((a, b) => b.tall - a.tall);
const kept = [], squares = new Map(), near = ([x, y], gap) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of squares.get(`${floor(x / 32) + i},${floor(y / 32) + j}`) ?? []) if (hypot(o[0] - x, o[1] - y) < gap) return true; return false; };
let moved = 0, oaks = 0;
for (const { q: first, tall, oak } of tops) {
  const gap = 2 * max(4.5, min(9, tall * 0.5)); let q = first;
  for (let i = 0; i < 5; i++) { const road = onRoad(q); if (!road) break; q = [q[0] + road.way[0] * (road.go + 0.4), q[1] + road.way[1] * (road.go + 0.4)]; }
  if (onRoad(q) || built(q) || hypot(q[0] - first[0], q[1] - first[1]) > 16 || near(q, gap)) continue;
  if (q !== first) moved++; if (oak) oaks++;
  const k = `${floor(q[0] / 32)},${floor(q[1] / 32)}`; if (!squares.has(k)) squares.set(k, []); squares.get(k).push(q);
  kept.push([round(q[0]), round(q[1]), withShape(round(min(28, tall) * 10), oak ? LIVEOAK : 0)]);
}
// These take the place of the trees that measuring put in the old town. Palms stay.
const bytes = readFileSync(folder + "trees.bin"), old = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), out = []; let gone = 0;
for (let i = 0; i < old.length; i += 3) { const t = [old[i], old[i + 1], old[i + 2]]; if (inside(t, TOWN) && shapeIn(t[2]) !== PALM) gone++; else out.push(t); }
const all = [...out, ...kept].sort((a, b) => hypot(a[0], a[1]) - hypot(b[0], b[1]));
writeFileSync(folder + "trees.bin", Buffer.from(Int16Array.from(all.flat()).buffer));
writeFileSync(folder + "place.json", readFileSync(folder + "place.json", "utf8").replace(/"trees": \d+/, `"trees": ${all.length}`));
console.log(`Old town: ${tops.length} treetops, ${kept.length} trees planted, ${oaks} of them with the live oak's shape. ${moved} moved to the curb, ${gone} replaced, ${all.length} in all`);

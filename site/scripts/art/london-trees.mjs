// London's trees, from the councils' own lists and from OpenStreetMap, without building the map again. The map was built with only the 40,000 that were mapped first, and the center stood nearly bare.
// The winter laser scans of the Environment Agency check the typical trees in parks and woods, so none stands on a lawn or a playing field, and give a height to trees whose council recorded none.
// Run with: node site/scripts/art/london-trees.mjs, from the main folder, and again after a model or the map changes. The first run downloads about 600 MB.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import london from "../../../packages/opencities/src/builder/cities/gb-london.mjs";
import { boxOf, insideOf, project } from "../../../packages/opencities/src/builder/geo.mjs";
import { cornersOf, coverOf } from "../../../packages/opencities/src/builder/models.mjs";
import { getBytes, overpass, RECENT } from "../../../packages/opencities/src/builder/net.mjs";
import { shapeFrom } from "../../../packages/opencities/src/builder/plants.mjs";
import { filesIn } from "../../../packages/opencities/src/builder/poland.mjs";
import { halfOf } from "../../../packages/opencities/src/builder/scene.mjs";
import { SHAPES, withShape } from "../../../packages/opencities/src/engine/tree-shapes.mjs";

const folder = new URL("../../../places/gb/london/", import.meta.url).pathname, json = (f) => JSON.parse(readFileSync(folder + f, "utf8"));
const place = json("place.json"), scene = json("scene.json"), p = project(place.center), h = halfOf(place.reach) * 2;
const [a, b] = [p.from([-h, -h]), p.from([h, h])], box = [a.lat, a.lon, b.lat, b.lon], onMap = (q) => Math.max(Math.abs(q[0]), Math.abs(q[1])) <= h;
/** The same number from 0 to 1 every time for one spot. */
const roll = (x, y) => { const v = Math.sin((x % 9973) * 12.9898 + (y % 9967) * 78.233) * 43758.5453; return v - Math.floor(v); };

// How high plants stand, meter by meter. Tiles are 5 km wide and named after their southwest corner. The newest flight of each was in the winter named here.
const SCAN = "https://environment.data.gov.uk/tiles/collections/survey/national_lidar_programme_vom";
const FLOWN = { 2020: ["2575", "2580", "2585", "3075", "3080", "3085", "3575", "3580", "3585"], 2021: ["2075", "2080", "2085"], 2018: ["2070", "2570", "3070", "3570"] }, WIDE = 5000, plants = new Map();
for (const [year, tiles] of Object.entries(FLOWN)) for (const t of tiles) {
  const tif = filesIn(await getBytes(`${SCAN}/${year}/1/TQ${t}`, { timeout: 900_000 })).find((f) => /VOM_TQ\d+_.*\.tif$/.test(f.name)).read();
  const { data } = await sharp(tif).extractChannel(0).raw({ depth: "float" }).toBuffer({ resolveWithObject: true }), up = new Float32Array(data.buffer, data.byteOffset, data.length / 4), kept = new Uint8Array(WIDE * WIDE);
  for (let i = 0; i < kept.length; i++) if (up[i] > 0 && up[i] < 60) kept[i] = Math.round(up[i] * 4);
  plants.set(t, kept);
}
/** A spot in Britain's National Grid. These curves follow OSTN15 to within 10 cm over this map, and nowhere else. */
const gridOf = ([x, y]) => { const u = x / 2000, v = y / 2000; return [30296.11 + 1001.5462 * u - 25.6092 * v - 0.0006 * u * u - 0.1974 * u * v - 0.0022 * v * v, 80175.36 + 25.6751 * u + 998.9334 * v + 0.0999 * u * u - 0.0013 * u * v + 0.0009 * v * v].map(Math.floor); };
/** The highest plant within 3 m of a spot, in meters. */
const plantAt = (q) => {
  const [e, n] = gridOf(q);
  let most = 0;
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j < 10) {
    const x = e + i, y = n + j, tile = plants.get(`${Math.floor(x / WIDE) * 5}${Math.floor(y / WIDE) * 5}`);
    if (tile) most = Math.max(most, tile[(WIDE - 1 - (y % WIDE)) * WIDE + (x % WIDE)]);
  }
  return most / 4;
};
/** Bare twigs let the laser through, so trees that the councils measured read about a fifth lower in these scans. */
const LEAFLESS = 1.25, SEEN = 2.5;

/** Trees by squares of 8 m, to find those close to a spot. */
const spread = (trees = []) => {
  const squares = new Map(), key = (i, j) => i * 65536 + j;
  const put = (q) => { const k = key(q[0] >> 4, q[1] >> 4), l = squares.get(k); if (l) l.push(q); else squares.set(k, [q]); };
  trees.forEach(put);
  return { put, inside([x0, y0, x1, y1], test) { for (let i = x0 >> 4; i <= x1 >> 4; i++) for (let j = y0 >> 4; j <= y1 >> 4; j++) for (const q of squares.get(key(i, j)) ?? []) if (test(q)) return true; return false; }, near([x, y], m) { return this.inside([x - m * 2, y - m * 2, x + m * 2, y + m * 2], (q) => Math.hypot(q[0] - x, q[1] - y) < m * 2); } };
};
/** Rows of east, north, height and shape, tallest first, so that of two trees at one spot the taller stays. */
const rowsOf = (trees) => {
  const kept = spread();
  return trees.filter((t) => onMap(t.at)).map(({ at, tall, guess, shape }) => { const seen = guess ? plantAt(at) : 0; return [...at, Math.round(Math.min(35, Math.max(3, seen > SEEN ? seen * LEAFLESS : tall)) * 10), shape]; })
    .sort((q, r) => r[2] - q[2] || q[0] - r[0] || q[1] - r[1]).filter((q) => !kept.near(q, 2) && (kept.put(q), true));
};
const councils = rowsOf((await london.trees.read(box)).map((t) => ({ ...t, at: p.to(t) }))), listed = spread(councils);
const mapped = (await overpass(`[out:json][timeout:180][maxsize:1000000000];node["natural"="tree"](${box.map((n) => n.toFixed(5)).join(",")});out body;`, { maxAge: RECENT })).map((e) => ({ at: p.to(e), tall: parseFloat(e.tags.height) || 6 + 5 * roll(...p.to(e)), guess: !(parseFloat(e.tags.height) > 0), shape: shapeFrom(e.tags) }));
// The two often hold the same tree a few meters apart.
const others = rowsOf(mapped).filter((q) => !listed.near(q, 5)), all = [...councils, ...others];

// Some stand inside a building or a landmark, or on a street, which the map may draw wider than it is. Those up to 2.5 m in move to the curb, and the rest stay out.
const pairs = (l) => Array.from({ length: l.length >> 1 }, (_, i) => [l[i * 2], l[i * 2 + 1]]), wrong = new Set(), moved = new Map(), where = spread(all);
const drawn = readdirSync(`${folder}buildings`).flatMap((f) => json(`buildings/${f}`).sections ?? []).filter((s) => !(s.base > 4)).map((s) => s.outline.map(([lat, lon]) => p.to({ lat, lon })));
// Buildings drawn in sections are in a list of their own, in half meters.
const solid = [...[...scene.buildings.map((r) => r.slice(2)), ...scene.parts.filter((r) => !(r[1] > 8)).map((r) => r.slice(10)), ...scene.stadiums.map((r) => r.slice(1))].map((l) => pairs(l.filter(Number.isFinite))), ...drawn].filter((r) => r.length > 2).map((r) => [boxOf(r), insideOf(r)]);
for (const [square, holds] of solid) where.inside(square, (q) => { if (holds(q)) wrong.add(q); });
const covers = scene.models.map((m) => [boxOf(cornersOf(m).map(([x, , y]) => [x / 5, y / 5])), coverOf(json(`models/${m.name}.json`), place.center)]), streets = [];
const underModel = ([x, y]) => covers.some(([[x0, y0, x1, y1], c]) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && c([x, y]));
for (const [w, ...l] of scene.roads) if (w > 3) for (let i = 0; i + 3 < l.length; i += 2) {
  const [ax, ay, bx, by] = l.slice(i, i + 4);
  streets.push({ w, ax, ay, dx: bx - ax, dy: by - ay, square: [Math.min(ax, bx) - w, Math.min(ay, by) - w, Math.max(ax, bx) + w, Math.max(ay, by) + w] });
}
/** How far a spot is from the middle of a street, and the way out from there. */
const off = ({ ax, ay, dx, dy }, [x, y]) => { const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), ox = x - ax - t * dx, oy = y - ay - t * dy, d = Math.hypot(ox, oy); return [d, d ? ox / d : 1, d ? oy / d : 0]; };
for (const s of streets) where.inside(s.square, (q) => {
  const [d, ox, oy] = off(s, q);
  if (d >= s.w) return;
  if (s.w - d > 5 || moved.has(q)) wrong.add(q); else moved.set(q, [Math.round(q[0] + ox * (s.w - d + 1)), Math.round(q[1] + oy * (s.w - d + 1)), q[2], q[3]]);
});
// A moved tree may have landed in a building, on the next street or on a railway.
const landed = new Map([...moved].filter(([q]) => !wrong.has(q)).map(([q, m]) => [m, q])), again = spread([...landed.keys()]);
for (const [square, holds] of solid) again.inside(square, (m) => { if (holds(m)) wrong.add(landed.get(m)); });
for (const s of streets) again.inside(s.square, (m) => { if (off(s, m)[0] < s.w - 0.5) wrong.add(landed.get(m)); });
// Tracks are in tenths of a meter, each point counted from the one before it, and their beds are 3.8 m wide.
const rails = [];
for (const [, ...l] of json("rails.json").tracks) for (let i = 0, x = 0, y = 0; i < l.length; i += 3) {
  const [ax, ay] = [x, y];
  x += l[i] / 5; y += l[i + 1] / 5;
  if (i) rails.push({ ax, ay, dx: x - ax, dy: y - ay, square: [Math.min(ax, x) - 4, Math.min(ay, y) - 4, Math.max(ax, x) + 4, Math.max(ay, y) + 4] });
}
const onRails = (trees, tree = (q) => q) => { for (const r of rails) trees.inside(r.square, (q) => { if (off(r, q)[0] < 4) wrong.add(tree(q)); }); };
onRails(where, (q) => (moved.has(q) ? null : q));
onRails(again, (m) => landed.get(m));
const good = all.filter((q) => !wrong.has(q)).map((q) => moved.get(q) ?? q).filter((q) => !underModel(q));

// A phone can't draw them all. Near the center nearly every tree stays, and farther out they thin out little by little, the smallest first.
const real = good.map((q) => [(-Math.log(1 - roll(q[0], q[1])) * (1 + (Math.hypot(q[0], q[1]) / 6000) ** 3)) / (q[2] / 80) ** 1.5, q]).sort((q, r) => q[0] - r[0]).slice(0, london.mostTrees).map(([, q]) => q);

// The typical trees that the map came with, in parks and woods. One stays where a scan saw a plant and no tree on a list stands.
const file = `${folder}trees.bin`, bytes = readFileSync(file), old = new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), full = spread(good), typical = [];
for (let i = (place.counts.listedTrees ?? Math.min(40000, place.counts.mappedTrees)) * 3; i < old.length; i += 3) typical.push([old[i], old[i + 1], old[i + 2]]);
const bare = spread(typical);
for (const [square, holds] of solid) bare.inside(square, (q) => { if (holds(q)) wrong.add(q); });
onRails(bare);
const kept = typical.filter((q) => !wrong.has(q) && plantAt(q) > SEEN && !full.near(q, 6) && !underModel(q));
writeFileSync(file, Buffer.from(Int16Array.from([...real.map(([x, y, tall, shape]) => [x, y, withShape(tall, shape)]), ...kept].flat()).buffer));

const text = readFileSync(`${folder}place.json`, "utf8").replace(/"trees": \d+/, `"trees": ${real.length + kept.length}`).replace(/"mappedTrees": \d+(,\s*"listedTrees": \d+)?/, `"mappedTrees": ${mapped.length},\n    "listedTrees": ${real.length}`);
writeFileSync(`${folder}place.json`, text);
console.log(`Trees: ${councils.length} on the councils' lists and ${others.length} more on OpenStreetMap. ${all.length - good.length} left out in buildings and on streets, ${[...moved.keys()].filter((q) => !wrong.has(q)).length} moved to the curb. ${real.length} drawn, with ${kept.length} of ${typical.length} typical ones, ${real.length + kept.length} in all`);
console.log(`Shapes: ${SHAPES.map((name, i) => `${real.filter((q) => q[3] === i).length} ${name}`).join(", ")}`);

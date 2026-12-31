// Adds the houses that a finished map left out. Before December 30, 2026 a map with more buildings than it could draw dropped the smallest and farthest ones, so whole districts stood empty. `npm run new` now joins them into blocks, and this does the same for a map that is already there, without changing anything else on it.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lighter, mergeHouses } from "./blocks.mjs";
import { groundFrom } from "./bridges.mjs";
import { area, boxOf, inside, middle, project, simplify, tidy } from "./geo.mjs";
import { cells } from "./measure.mjs";
import { mappedBuildings } from "./overture.mjs";
import { mostFor, ownSpots } from "./scene.mjs";
import { EMPTY } from "./scan.mjs";

const pairs = (f) => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2], f[i * 2 + 1]]);
const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
/** Square meters. Anything smaller is a shed. */
const SHED = 20;

/** Says whether a point in half meters is inside any of these rings. */
export function within(rings) {
  const SIDE = 100, grid = new Map();
  for (const ring of rings) { const box = boxOf(ring); for (let x = Math.floor(box[0] / SIDE); x <= box[2] / SIDE; x++) for (let y = Math.floor(box[1] / SIDE); y <= box[3] / SIDE; y++) { const k = `${x},${y}`; (grid.get(k) ?? grid.set(k, []).get(k)).push([box, ring]); } }
  return ([x, y]) => (grid.get(`${Math.floor(x / SIDE)},${Math.floor(y / SIDE)}`) ?? []).some(([b, r]) => x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && inside([x, y], r));
}

/** The triangles on the ground of every landmark that stands higher than 4 m, so that no house comes back under one. */
const footprints = (models) => models.flatMap((m) => { const at = [0, 0, 0], c = []; for (let i = 0; i < m.corners.length; i += 3) c.push([0, 1, 2].map((j) => (at[j] += m.corners[i + j]))); return m.faces.flatMap(([, , ...f]) => Array.from({ length: f.length / 3 }, (_, i) => [0, 1, 2].map((j) => c[f[i * 3 + j]]))).filter((t) => Math.max(...t.map((q) => q[1])) > (m.foot ?? 0) + 40).map((t) => t.map(([x, , y]) => [x / 5, y / 5])); });

/** The buildings in `all` that the scene doesn't show, as outlines in half meters. `skip` holds map ids that must stay out. */
export function missing(scene, all, { center, half, skip = [] }) {
  const p = project(center), drawn = [...scene.buildings.map((b) => [b[0], pairs(b.slice(2))]), ...(scene.parts ?? []).map((q) => [q[9], pairs(q.slice(10))])], models = scene.models ?? [];
  const ids = new Set([...drawn.map(([id]) => id), ...models.map((m) => m.id), ...skip].filter(Boolean)), taken = within([...drawn.map(([, r]) => r), ...(scene.stadiums ?? []).map((s) => pairs(s.slice(1)))]), covered = within(footprints(models)), found = [];
  for (const b of all) {
    if (ids.has(b.id)) continue;
    const ring = tidy(simplify(b.ring.map(([lon, lat]) => p.to({ lat, lon })), 0.7)), size = ring ? Math.abs(area(ring)) : 0;
    if (size < SHED) continue;
    const c = middle(ring);
    if (Math.max(...c.map(Math.abs)) > half * 2 * 0.985 || [c, ...ring.map((q) => q.map((v, j) => v + (c[j] - v) * 0.3))].some((q) => taken(q) || covered(q))) continue;
    found.push({ ...b, ring, c, size });
  }
  // Some houses are on the map twice, one inside the other. The larger one stays.
  const out = [], grid = new Map(), key = (c, dx = 0, dy = 0) => `${Math.floor(c[0] / 60) + dx},${Math.floor(c[1] / 60) + dy}`;
  for (const b of found.sort((a, b) => b.size - a.size)) {
    if ([-1, 0, 1].some((x) => [-1, 0, 1].some((y) => (grid.get(key(b.c, x, y)) ?? []).some((o) => inside(b.c, o.ring))))) continue;
    out.push(b);
    (grid.get(key(b.c)) ?? grid.set(key(b.c), []).get(key(b.c))).push(b);
  }
  return out;
}

/** What `measured` gives for a house, or else what the map says, or else the usual height of the drawn buildings of its size nearby. A house that `measured` finds gone is left out. */
export function withHeights(houses, scene, measured = () => undefined) {
  const SIDE = 1000, near = new Map(), usual = [], band = (size) => (size < 250 ? 0 : size < 900 ? 1 : 2), key = (c, k) => `${Math.floor(c[0] / SIDE)},${Math.floor(c[1] / SIDE)},${k}`;
  for (const b of scene.buildings) if (b[0]) { const ring = pairs(b.slice(2)), k = band(Math.abs(area(ring))), at = key(middle(ring), k); (near.get(at) ?? near.set(at, []).get(at)).push(b[1] / 2); (usual[k] ??= []).push(b[1] / 2); }
  const middles = new Map(), typical = (b) => { const k = band(b.size), at = key(b.c, k); if (!middles.has(at)) { const some = near.get(at) ?? []; middles.set(at, some.length >= 8 ? median(some) : usual[k]?.length >= 20 ? median(usual[k]) : [6.5, 9, 12][k]); } return middles.get(at); };
  const counts = { measured: 0, known: 0, guessed: 0, gone: 0 }, out = [];
  for (const b of houses) {
    const told = b.m ?? (b.floors ? b.floors * 3.3 : undefined), high = measured(b, told);
    if (high) { counts.measured++; out.push({ ...b, height: high }); }
    else if (told) { counts.known++; out.push({ ...b, height: told }); }
    else if (high === null) counts.gone++;
    else { counts.guessed++; out.push({ ...b, height: Math.min(24, typical(b)) }); }
  }
  return { houses: out, counts };
}

/** How high each house stands in a laser scan. Undefined where the scan saw nothing at all, and null where it saw no house. Without the `hills` of a map that was measured itself, a house stands on the ground that the scan saw around it. */
export function roofsFrom({ roof, ground, half, n }, hills) {
  const up = hills && groundFrom(hills);
  // The bare ground beside a wall: the lower half of what lies up to 6 m outside each corner.
  const around = (b) => {
    const seen = [];
    for (const q of b.ring) { const long = Math.max(1, Math.hypot(q[0] - b.c[0], q[1] - b.c[1])); for (const out of [3, 6, 9, 12]) { const [x, y] = q.map((v, j) => v + ((v - b.c[j]) / long) * out), c = Math.floor(x / 2 + half), r = Math.floor(half - y / 2), k = r * n + c; if (c >= 0 && r >= 0 && c < n && r < n && ground[k] !== EMPTY) seen.push(ground[k] / 10); } }
    return seen.length > 2 ? seen.sort((x, y) => x - y)[seen.length >> 2] : undefined;
  };
  return (b, told = 0) => {
    const seen = [], inner = b.ring.map((q) => q.map((v, j) => v + (b.c[j] - v) * Math.min(0.3, 1.6 / Math.max(1, Math.hypot(q[0] - b.c[0], q[1] - b.c[1])))));
    let bare = 0;
    cells(inner, half, n, (k) => { if (roof[k] !== EMPTY) seen.push(roof[k] / 10); else if (ground[k] !== EMPTY) bare++; });
    if (!seen.length && !bare) return undefined;
    seen.sort((x, y) => x - y);
    const street = up ? b.ring.reduce((t, q) => t + up(q), 0) / b.ring.length : around(b);
    if (street === undefined) return undefined;
    let high = seen.length >= Math.max(4, b.size * 0.2) ? seen[Math.floor(seen.length * 0.6)] - street : 0;
    // A tree over a small house can hide it. The lower part of what the scan saw is then the roof.
    if (high > 16 && b.size < 300 && told < high * 0.7) high = Math.max(6, seen[Math.floor(seen.length * 0.2)] - street);
    return high >= 2 ? high : null;
  };
}

/** The rows of `buildings` that no street runs through: `roads` are rows of a width and a line, and the middle of a street wider than 3 m never enters a house. */
export function offStreets(rows, roads) {
  const CELL = 100, squares = new Map(), hit = new Set();
  rows.forEach((row, i) => {
    let [w, s, e, n] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let k = 2; k < row.length; k += 2) { w = Math.min(w, row[k]); e = Math.max(e, row[k]); s = Math.min(s, row[k + 1]); n = Math.max(n, row[k + 1]); }
    for (let x = Math.floor(w / CELL); x <= e / CELL; x++) for (let y = Math.floor(s / CELL); y <= n / CELL; y++) { const at = `${x},${y}`; (squares.get(at) ?? squares.set(at, []).get(at)).push(i); }
  });
  const rings = rows.map(([, , ...ring]) => pairs(ring));
  for (const [width, ...line] of roads) if (width > 3) for (let k = 0; k + 3 < line.length; k += 2) {
    const [x, y, u, v] = line.slice(k, k + 4), long = Math.hypot(u - x, v - y);
    for (let t = 0; t < long; t += 6) { const q = [x + ((u - x) * t) / long, y + ((v - y) * t) / long]; for (const i of squares.get(`${Math.floor(q[0] / CELL)},${Math.floor(q[1] / CELL)}`) ?? []) if (!hit.has(i) && inside(q, rings[i])) hit.add(i); }
  }
  return rows.filter((_, i) => !hit.has(i));
}

/** Puts houses into a scene: those that `alone` picks with their own outline, and the rest joined into about `wanted` blocks. */
export function putIn(scene, houses, { half, wanted, alone = () => false, square = false, plainer, gap = 1 }) {
  const row = (id, high, ring) => [id, Math.max(4, Math.round(high * 2)), ...ring.flat()], own = houses.filter((b) => alone(b.c)), rest = houses.filter((b) => !alone(b.c)), streets = scene.roads.filter(([w]) => w > 3).map(([, ...l]) => pairs(l));
  const joined = rest.length ? mergeHouses(rest.map(({ ring, height, size }) => ({ ring, height, size })), streets, half * 2, wanted, scene.hills?.steps ? groundFrom(scene.hills) : null, square, gap) : [];
  const blocks = plainer ? lighter(joined, plainer) : joined;
  // Where this command began, so it can run again.
  scene.filled = scene.buildings.length;
  const single = offStreets(own.map((b) => row(b.id, b.height, b.ring)), scene.roads), many = offStreets(blocks.map((b) => row(0, b.height, b.ring)), scene.roads);
  scene.buildings.push(...single);
  // It counts every number that was ever given out, also those of buildings that a landmark took the place of.
  scene.joinedFrom = scene.buildings.length + (scene.gone?.length ?? 0);
  scene.buildings.push(...many);
  return { own: single.length, joined: rest.length, blocks: many.length };
}

/** How to join the houses of a map that would grow too heavy, a little plainer each time: the share of its usual number of blocks, how far an outline may stray in meters, the smallest block in square meters, and how wide a gap between two houses may be closed, in steps of 5 m, and how much of a rectangle an outline must fill to become one. */
const PLAINER = [[1], [0.8, 0.75, 20], [0.6, 1, 30], [0.6, 1, 30, 2], [0.4, 1.5, 40, 2], [0.25, 2, 50, 2], [0.25, 2, 50, 2, 0.8], [0.2, 2.5, 80, 3, 0.7], [0.15, 3, 150, 3, 0.6]];
/** The share of each limit that a map may use, so that it can still grow a little. */
const FULL = 0.97;

/** The most squares that a map may have whose squares load as the camera moves, so that all of them arrive within about 22 round trips. */
export const SQUARES = 66;

/** How much of its limits a place with this scene takes, for memory or for what opening it downloads, whichever is more. */
async function loadOf(folder, scene) {
  const { MOST, sizeOfPlace } = await import("../weight.mjs"), { comesLater, DOWNLOAD, downloadOf } = await import("../check.mjs"), { addSites } = await import("./sites.mjs"), { groundOf } = await import("../engine/hills.ts");
  const files = readdirSync(folder, { withFileTypes: true }).filter((f) => f.isFile() && !/^(SOURCES|LESSONS)\.md$|^scene\.json$/.test(f.name) && !comesLater(f.name));
  let bytes = files.reduce((sum, { name }) => sum + downloadOf(name, readFileSync(join(folder, name))), downloadOf("scene.json", JSON.stringify(scene)));
  // The shapes of building sites load with the city too, and `npm run check` counts them.
  const drawn = { ...scene, models: [...(scene.models ?? [])] }, sites = addSites(folder, JSON.parse(readFileSync(join(folder, "place.json"), "utf8")), drawn, groundOf);
  if (sites) bytes += downloadOf("sites.json", JSON.stringify(drawn.models.slice(-sites)));
  return Math.max(bytes / DOWNLOAD, (await sizeOfPlace(folder, scene)) * 1e6 / MOST, (await squaresOf(folder, scene)) / SQUARES);
}

/** Into how many squares the site cuts a place that loads as the camera moves, or 0 for one that loads whole. */
export async function squaresOf(folder, scene) {
  const open = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), mapped = open("place.json"), { STREAMED } = await import("../streamed.mjs");
  if (!STREAMED.has(mapped.id)) return 0;
  const { cut } = await import("../engine/squares.ts"), { applyEdits } = await import("../engine/data.ts"), { lookOf } = await import("../engine/styles.ts"), { withLook } = await import("../look.mjs"), { tilesOf } = await import("../engine/house-roofs.ts"), { addSites } = await import("./sites.mjs"), { groundOf } = await import("../engine/hills.ts");
  const kept = join(folder, "buildings"), edits = (existsSync(kept) ? readdirSync(kept).filter((f) => f.endsWith(".json")) : []).map((f) => open(join("buildings", f))), drawn = { ...scene, models: [...(scene.models ?? [])] };
  addSites(folder, mapped, drawn, groundOf);
  return cut(applyEdits(drawn, { buildings: Object.fromEntries(edits.map((b) => [b.id, b])), businesses: [] }, mapped.center), mapped.center, tilesOf(lookOf(withLook(folder, mapped))), undefined, true).spots.length;
}

/** The trees of a place, six bytes each, without those inside one of these rings. */
export function clearTrees(trees, rings) {
  const built = within(rings), kept = [];
  for (let i = 0; i < trees.length; i += 6) if (!built([trees.readInt16LE(i), trees.readInt16LE(i + 2)])) kept.push(trees.subarray(i, i + 6));
  return Buffer.concat(kept);
}

/** Adds the missing houses to a place's files. */
export async function addHouses(folder, say = console.log, { read = mappedBuildings, scan, load = loadOf } = {}) {
  const open = (f) => JSON.parse(readFileSync(join(folder, f), "utf8")), place = open("place.json"), scene = open("scene.json"), { center, reach } = place, half = Math.round(reach * 1.05), p = project(center);
  if (scene.joinedFrom && scene.filled === undefined) throw new Error(`${place.name} already has all its houses. Those that didn't fit are joined into blocks.`);
  if (scene.filled !== undefined) { scene.buildings.length = scene.filled; delete scene.filled; delete scene.joinedFrom; }
  // What a landmark's model stands in for.
  const kept = join(folder, "models"), stands = (existsSync(kept) ? readdirSync(kept).filter((f) => f.endsWith(".json")) : []).map((f) => open(join("models", f))).flatMap((m) => [m.building, ...(m.replaces ?? [])]);
  const { squareBlocks } = await import("./records.mjs"), a = p.from([-half * 2, -half * 2]), b = p.from([half * 2, half * 2]);
  const all = await read([a.lat, a.lon, b.lat, b.lon], say), found = missing(scene, all, { center, half, skip: [...(place.unfinished ?? []).map((u) => u.id), ...stands] }), before = scene.buildings.length;
  say(`OpenStreetMap has ${all.length} buildings here. ${before} are on the map, and ${found.length} are missing.`);
  if (!found.length) return null;
  const seen = place.country === "United States" ? await (scan ?? (await import("./scan.mjs")).roofScan)(center, half, say) : null;
  const { houses, counts } = withHeights(found, scene, seen ? roofsFrom(seen, place.measured ? scene.hills : undefined) : undefined);
  const wanted = place.most ?? mostFor(reach), alone = ownSpots(place.ownHouses ?? [], p), square = squareBlocks(center);
  let put, most = Infinity, fits = false;
  const corners = () => scene.buildings.slice(before + put.own).reduce((sum, b) => sum + b.length / 2 - 1, 0);
  for (const [k, [share, stray, least, gap, box]] of PLAINER.entries()) {
    scene.buildings.length = before;
    put = putIn(scene, houses, { half, wanted: wanted * share, alone, square, gap, ...(stray && { plainer: { stray, least, box } }) });
    // Measuring a large map takes minutes, so only a step that may be plain enough is measured.
    if (k < PLAINER.length - 1 && corners() > most * 1.05) continue;
    const full = await load(folder, scene);
    if (full <= FULL) { fits = true; break; }
    say(`${put.blocks} blocks are too heavy for this map${k < PLAINER.length - 1 ? ", so their houses are joined more plainly" : ""}.`);
    if (k) continue;
    // What the map takes without any block tells how many corners there is room for.
    const bare = await load(folder, { ...scene, buildings: scene.buildings.slice(0, before + put.own) });
    if (bare > FULL - 0.02) { say(`This map takes ${Math.round(bare * 100)}% of its limits without any of them, so it has no room for these houses and stays as it is.`); return null; }
    most = corners() * (FULL - bare) / (full - bare);
  }
  if (!fits) { say("Even the plainest blocks are too heavy, so this map stays as it is."); return null; }
  say(`${put.own} keep their own outline, and ${put.joined} are joined into ${put.blocks} blocks. ${counts.measured} heights come from the laser scan, ${counts.known} from the map, and ${counts.guessed} are estimated.${counts.gone ? ` ${counts.gone} are left out, because the scan saw no house there.` : ""}`);
  const file = join(folder, "trees.bin"), now = { ...place.counts, joined: put.joined, blocks: put.blocks };
  now.drawn += put.own - (place.counts?.ownHouses ?? 0);
  if (put.own) now.ownHouses = put.own; else delete now.ownHouses;
  if (existsSync(file)) {
    // Trees that the map knows come first in the file, and `mappedTrees` says how many they are.
    const trees = readFileSync(file), rings = scene.buildings.slice(before).map((r) => pairs(r.slice(2))), known = (now.mappedTrees ?? 0) * 6, mapped = clearTrees(trees.subarray(0, known), rings), left = Buffer.concat([mapped, clearTrees(trees.subarray(known), rings)]);
    say(`${(trees.length - left.length) / 6} trees stood inside one of them and are gone.`);
    now.trees = left.length / 6;
    if (known) now.mappedTrees = mapped.length / 6;
    writeFileSync(file, left);
  }
  // People write in place.json too, so only the counts change in its text.
  const text = readFileSync(join(folder, "place.json"), "utf8");
  if (place.counts) writeFileSync(join(folder, "place.json"), text.replace(/"counts": \{[^}]*\}/, () => `"counts": ${JSON.stringify(now, null, 2).replace(/\n/g, "\n  ")}`));
  writeFileSync(join(folder, "scene.json"), JSON.stringify(scene));
  return { ...put, ...counts };
}

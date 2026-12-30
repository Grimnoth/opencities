// Draws the towers and cables of a place's contributed bridges on the map it already has, so one more bridge doesn't need the whole place built again.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { roadHeights, shapeBridge } from "./bridges.mjs";
import { project } from "./geo.mjs";
import { fingerprint } from "../engine/road-facts.ts";

/** How far along a bridge, and how far beside it, a point in half meters is, both in meters. */
const beside = (b, to) => {
  const [p, q] = b.ends.map(([lat, lon]) => to({ lat, lon })), long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, go = [(q[0] - p[0]) / long, (q[1] - p[1]) / long];
  return ([x, y]) => [((x - p[0]) * go[0] + (y - p[1]) * go[1]) / 2, Math.abs((x - p[0]) * go[1] - (y - p[1]) * go[0]) / 2, long / 2];
};
const pairs = (f, step = 2) => Array.from({ length: Math.floor(f.length / step) }, (_, i) => [f[i * step], f[i * step + 1]]);

/** Whether a point lies inside a ring. */
const holds = (ring, [x, y]) => ring.reduce((inside, [a, b], i) => { const [c, d] = ring.at(i - 1); return b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a ? !inside : inside; }, false);

/** A road that hangs this much lower than its bridge says, in meters, was only a guess. */
const LOW = 8;
/** Bridges count their heights from the map's lowest ground. After `npm run measure`, everything on a map counts from the sea, so this is how high its lowest ground is then, in meters. */
export function floorOf(hills) {
  if (hills?.low !== 0) return 0;
  let up = 0, least = Infinity;
  for (const step of hills.steps) { up += step; if (up < least) least = up; }
  return Math.max(0, least / 10);
}
/** The steepest that a road comes down from a bridge that was raised. */
const SLOPE = 0.04;
/** Lifts the roads of a bridge that a map without heights drew too low, as over a deep valley or a wide river. They come down again beyond both ends. */
export function liftRoads(scene, b, center) {
  const { to } = project(center), at = beside(b, to), [, , long] = at([0, 0]), mid = b.ends.map(([lat, lon]) => to({ lat, lon })).reduce((p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
  const high = b.deck + floorOf(scene.hills), road = roadHeights(scene.decks ?? [])(mid, b.width / 2 + 20);
  if (road === null || road > high - LOW) return 0;
  let lifted = 0;
  for (const d of scene.decks) {
    const points = Array.from({ length: (d.length - 1) / 3 }, (_, i) => at([d[1 + i * 3], d[2 + i * 3]]));
    // Its own road runs along most of it. One that passes below it doesn't.
    const own = points.slice(1).reduce((n, [s, m], i) => { const [r, k] = points[i]; return Math.max(m, k) < b.width / 2 + 20 ? n + Math.max(0, Math.min(long, Math.max(r, s)) - Math.max(0, Math.min(r, s))) : n; }, 0);
    if (d[0] < 2 || own < long / 2) continue;
    points.forEach(([s], i) => { const z = Math.round((high - Math.max(0, -s, s - long) * SLOPE) * 2); if (z > d[3 + i * 3]) d[3 + i * 3] = z; });
    lifted++;
  }
  return lifted;
}

/** The scene with these bridges drawn on it. What stood there for them goes: their old cables and ropes, and the plain blocks of their towers. */
export function hang(scene, bridges, center) {
  for (const b of bridges) liftRoads(scene, b, center);
  const { to } = project(center), floor = floorOf(scene.hills), roads = roadHeights(scene.decks ?? []), heightAt = (q, within) => { const z = roads(q, within); return z === null ? null : z - floor; }, made = bridges.map((b) => shapeBridge(b, center, heightAt)), counts = { ropes: 0, blocks: 0 };
  const over = bridges.map((b) => { const at = beside(b, to), wide = Math.max(b.width, b.towerWidth ?? 0) / 2 + 8; return (q) => { const [s, m, long] = at(q); return s > -30 && s < long + 30 && m < wide; }; });
  // One old cable can run over two bridges in a row, with an anchorage between them.
  const mine = (points) => points.filter((q) => over.some((on) => on(q))).length > points.length * 0.8;
  const colors = scene.deckColors ?? scene.decks.map(() => ""), keep = scene.decks.map((d) => d[0] >= 2 || !mine(pairs(d.slice(1), 3)));
  counts.kept = keep;
  // Other lists name a road by its place in this one, so they move with it.
  const moved = new Map();
  keep.forEach((k, i) => k && moved.set(i, moved.size));
  const again = (list) => list.filter((i) => moved.has(i)).map((i) => moved.get(i));
  if (scene.banks) scene.banks = again(scene.banks);
  if (scene.oneWay?.decks) scene.oneWay.decks = again(scene.oneWay.decks);
  if (scene.deckPaths) scene.deckPaths = Object.fromEntries(Object.entries(scene.deckPaths).flatMap(([i, kind]) => (moved.has(Number(i)) ? [[moved.get(Number(i)), kind]] : [])));
  scene.decks = scene.decks.filter((_, i) => keep[i]);
  scene.deckColors = colors.filter((_, i) => keep[i]);
  scene.beams = (scene.beams ?? []).filter((r) => !mine([[r[2], r[3]], [r[5], r[6]]]));
  // Small and right where a tower stands, so it is that tower.
  const towers = bridges.filter((b) => b.legs !== 0).flatMap((b) => b.towers.map((t) => ({ at: to({ lat: t.at[0], lon: t.at[1] }), top: t.top, wide: (b.towerWidth ?? b.width) + 16 })));
  const isTower = (ring) => towers.some(({ at, wide }) => ring.every(([x, y]) => Math.hypot(x - at[0], y - at[1]) < wide));
  if (scene.parts) { const before = scene.parts.length; scene.parts = scene.parts.filter((r) => !isTower(pairs(r.slice(10)))); counts.blocks = before - scene.parts.length; }
  // The map can also have a tower as a building of its own, about as high as the real one.
  const ids = new Set((scene.buildings ?? []).filter((r) => r[0] !== 0 && towers.some(({ at, top, wide }) => r[1] / 2 > top * 0.8 && r[1] / 2 < top * 1.2 && pairs(r.slice(2)).every(([x, y]) => Math.hypot(x - at[0], y - at[1]) < wide))).map((r) => r[0]));
  if (ids.size) { scene.buildings = scene.buildings.filter((r) => !ids.has(r[0])); if (scene.parts) scene.parts = scene.parts.filter((r) => !ids.has(r[9])); counts.blocks += ids.size; counts.ids = [...ids]; }
  // A laser scan can draw an anchorage as a tall block without a name, and the viewer gives it office windows.
  const spots = bridges.flatMap((b) => (b.clear ?? []).map(([lat, lon]) => to({ lat, lon })));
  if (spots.length) { const before = scene.buildings.length; scene.buildings = scene.buildings.filter((r) => r[0] !== 0 || !spots.some((q) => holds(pairs(r.slice(2)), q))); counts.blocks += before - scene.buildings.length; }
  // No longer plain roads.
  if (scene.unhung) scene.unhung = scene.unhung.filter(([, , lat, lon]) => !over.some((on) => on(to({ lat, lon }))));
  if (!scene.unhung?.length) delete scene.unhung;
  const raise = Math.round(floor * 20) / 10;
  made.forEach((m, i) => {
    for (const r of m.beams) { r[4] = Math.round((r[4] + raise) * 10) / 10; r[7] = Math.round((r[7] + raise) * 10) / 10; }
    for (const c of m.cables) for (let k = 3; k < c.length; k += 3) c[k] = Math.round(c[k] + raise);
    scene.beams.push(...m.beams);
    for (const c of m.cables) { scene.decks.push(c); scene.deckColors.push(bridges[i].color); }
    counts.ropes += m.beams.length;
  });
  return counts;
}

export function hangBridges(folder, say = () => {}) {
  const from = join(folder, "bridges");
  if (!existsSync(from)) throw new Error(`${folder} has no bridges folder. AGENTS.md says how to write one, under "Add a famous bridge".`);
  const read = (f) => JSON.parse(readFileSync(f, "utf8")), bridges = readdirSync(from).filter((f) => f.endsWith(".json")).sort().map((f) => read(join(from, f)));
  const place = read(join(folder, "place.json")), file = join(folder, "scene.json"), scene = read(file), listed = join(folder, "road-facts.json"), about = existsSync(listed) ? read(listed) : null, fits = about?.fits === fingerprint(scene), counts = hang(scene, bridges, place.center);
  writeFileSync(file, JSON.stringify(scene));
  // The facts of each street are listed in the order of the roads. The cables have none.
  if (fits) {
    for (const k of ["name", "kind"]) { const old = about.decks[k].filter((_, i) => counts.kept[i]); about.decks[k] = scene.decks.map((_, i) => old[i] ?? 0); }
    writeFileSync(listed, `${JSON.stringify({ ...about, fits: fingerprint(scene) })}\n`);
  }
  // Nothing on the map has these any more, so the search must not find them.
  const known = join(folder, "facts.json");
  if (counts.ids && existsSync(known)) { const facts = read(known); for (const id of counts.ids) delete facts[id]; writeFileSync(known, `{\n${Object.entries(facts).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`).join(",\n")}\n}\n`); }
  say(`Bridges of ${folder}: ${bridges.length}, with ${counts.ropes} towers, ropes and bars. ${counts.blocks} plain blocks of their towers are gone.`);
}
